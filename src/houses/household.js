import { Group } from 'three'
import { save } from '../world/save.js'
import { clock } from '../world/clock.js'
import { streetSound, readAloud } from '../sound.js'
import { doors } from './doors.js'
import { housePropSteps } from './props.js'
import { servantSteps, eyes } from './staff.js'
import { errands } from './errands.js'
import { octoberEvening } from './day.js'
import { court } from './court.js'

const { abs, hypot, cos, sin, min } = Math
const records = save.section('households')
const range = (p, [x, y, z]) => (abs(p.y - y) > 1.35 ? Infinity : hypot(p.x - x, p.z - z))

export function openHouse(district, game) {
  const job = openHouseSteps(district, game)
  for (;;) {
    const step = job.next()
    if (step.done) return step.value
  }
}

// A caller can pause at 'ready' or finish the district for a preview.
// Calling return() before completion cancels the unfinished work.
export function* openHouseSteps(district, game) {
  const { root, id, house, recipe } = district
  const windsor = id === 'windsor'
  const a = house.anchors
  const pending = new Group()
  const state = {}
  let staff, props, entering = false
  try {
    staff = yield* servantSteps({ root: pending, house }, windsor, state)
    props = yield* housePropSteps(pending, a, windsor)
    yield 'ready'
    entering = true
  } finally {
    if (!entering) {
      // Nothing in this group has been drawn. Release the private meshes,
      // keeping shared materials and the contact texture in use elsewhere.
      props?.dispose()
      pending.traverse((o) => {
        o.geometry?.dispose()
        o.skeleton?.dispose()
        if (o.isMesh && o.parent === pending) o.material.dispose()
      })
      pending.clear()
    }
  }
  Object.assign(state, {
    doors: {},
    coat: false,
    linen: 'stand',
    pan: 'stand',
    round: 0,
    known: {},
    heard: {},
    ...records.read(id),
  })
  if (windsor && document.body.dataset.audience && !state.position) {
    state.admitted = true
    state.doors.gallery = true
    state.doors.presence = true
  }
  const leaves = doors(root, house, windsor, state.doors)
  const [ax, ay, az, turn, width, height] = a.arras
  house.box(ax, az, width, 0.086, ay, ay + height, 'cloth')
  house.box(a.coat[0], a.coat[2] - 0.13, 0.56, 0.49, a.coat[1], 1.74, 'furniture')
  // The neighbouring district may be on screen before the first step
  // here. Wait to show the correct porter and place the hand props.
  pending.visible = false
  root.add(pending)
  const { cast } = staff
  let current,
    listener = 0,
    pause = 0,
    rustle = false,
    speaker,
    noticed = 0
  const active = (p) =>
    windsor || !!house.roomAt(p.x, p.z) || (p.x > -56.25 && p.x < -44.7 && p.z > 15 && p.z < 32.4)
  function remember(g) {
    state.position = active(g.p) ? [g.p.x, g.p.z, g.yaw, g.pitch, house.level] : null
    records.write(state, id)
  }
  function store() {
    remember(current)
  }
  function swing(door) {
    door.toggle(current.p, game.say)
    store()
  }
  const castle = windsor ? court(district, game, state, store) : null
  const people = castle ? staff.all.slice() : staff.all
  const jobs = errands(game, state, cast, windsor, store, swing)
  const behind = (p) =>
    abs(p.y - ay) < 0.55 && abs(p.x - ax) < width / 2 && (p.z - az) * cos(turn) < 0 && abs(p.z - az) < 1.1
  // The opening is at the loose end of the actual cloth. Lean just far
  // enough to see the speakers. Moving or releasing the cloth ends the look.
  let lean = 0,
    exposure = 0
  const edge = (p) => behind(p) && abs(p.x - ax) > width / 2 - 0.78
  function peek() {
    if (!lean) return null
    const x = ax + lean * (width / 2 + 0.11)
    const z = az - cos(turn) * 0.118
    if (castle?.privateTalk()) {
      return { eye: [x + lean * 0.28, ay + 1.53, az - 0.228], aim: [-20.04, ay + 1.3, -2.12], fov: 51 }
    }
    const centre = (a.clerk[0] + a.man[0]) / 2
    return {
      eye: [x, ay + 1.31, windsor ? az - 0.14 : z],
      aim: [centre, ay + 1.36, (a.clerk[2] + a.man[2]) / 2],
      fov: 57,
    }
  }
  function drawBack() {
    lean = exposure = 0
    streetSound('bump', 0.63, 0)
  }
  const scene = () => (!windsor ? 'seal' : clock.minutes >= octoberEvening ? 'answer' : 'bed')
  const words = {
    seal: ['He paid you to burn the letter.', 'I burnt another in the place of it. I have his letter yet.'],
    answer: ['The Queen said that Mr Bacon might have the place.', 'No. She said that my lord might ask for it again.'],
    bed: ['You told him that you lay with my lord.', 'So I did. I lay across his door.'],
    work: ['A little more rosemary.', 'It is enough. You may go down.'],
    court: ['There is a man behind you.', 'Then say no more till he is gone.'],
  }
  function keep(g, key, index) {
    const part = key + '-' + index
    if (state.heard[part]) return
    const role = index ? 'clerk' : 'man'
    const voice = state.known[role] ? cast[role].name : index ? 'A second voice' : 'A voice'
    g.writing.houseEntry({
      id: 'house-' + part,
      kind: 'voice',
      witness: voice,
      title: voice + ' · ' + (windsor ? 'Windsor' : 'Crosby Place'),
      text: words[key][index],
      place: windsor ? 'Long Gallery' : 'Crosby Place',
      tags: ['overheard', windsor ? 'court' : 'letter'],
      rarity: index ? 'rare' : 'common',
      source: 'Imagined conversation · October 1593',
    }, !!g.sense)
    state.heard[part] = true
    store()
  }
  function clue(text, progress = 0) {
    house.message = text
    house.progress = progress
  }
  let last = ''
  // What can be overheard from behind the hanging, for src/ideas/listen.js:
  // this house's own talk first, then other secrets, one a visit.
  let telling = ''
  const face = (m) => () => ({ x: m.root.position.x, y: m.root.position.y + 1.54, z: m.root.position.z })
  const seated = (m) => (m.said ??= { name: m.name, d: m.profile, actor: m, face3: face(m) })
  function talks(g) {
    const { p } = g
    if (g.mode || !house.active || lean) return []
    const hidden = behind(p)
    if (castle?.privateTalk() || !hidden) return castle?.talks(hidden && pause <= 0) || []
    const from = eyes(p, 1.4)
    if (pause > 0 || ['man', 'clerk'].some((k) => cast[k].absent || !cast[k].root.visible || house.perception(from, eyes(cast[k].root.position)).sound !== 'clear')) return []
    const key = scene()
    return [{
      choices: [{ seal: 'seal', bed: 'across', answer: 'place' }[key], 'reckoning', 'trial', 'brownpaper'],
      two: [seated(cast.man), seated(cast.clerk)],
      names: ['man', 'clerk'].map((k, i) => (state.known[k] ? cast[k].name : i ? 'A second voice' : 'A voice')),
      sheltered: true, reach: 5.4, ok: () => behind(p),
      said(i, w, talk) {
        telling = w ? 'clerk' : 'man'
        // The first two lines of the house's own talk are wanted elsewhere.
        if (i < 2 && talk.by) keep(g, key, i)
      },
      caught() {
        telling = ''
        state.exposed = true
        pause = 4
        store()
      },
    }]
  }
  function listen(g, dt) {
    const { p, moving, yaw } = g
    if (g.sense) {
      speaker = telling
      return true
    }
    telling = ''
    const quiet = g.writing?.field.crouching() && moving < 1.25 && !g.walker.motion.air
    const hidden = behind(p)
    house.concealed = hidden
    const near = range(p, a.clerk)
    const hem = abs(abs(p.x - ax) - width / 2) < 0.53 && abs(p.z - az) < 0.61 && abs(p.y - ay) < 0.7
    if (hem && !rustle) {
      streetSound('bump', quiet ? 0.46 : 1, 0)
      if (!quiet) pause = 2.5
    }
    rustle = hem
    speaker = null
    pause = Math.max(0, pause - dt)
    if (lean) {
      exposure += dt
      speaker = exposure > 1.48 ? 'watching' : 'clerk'
      if (exposure > 0.42) state.known.man = state.known.clerk = true
      const limit = state.informant ? 4.5 : 2.6
      if (exposure > limit) {
        if (castle?.privateTalk()) {
          drawBack()
          castle.caught()
          return true
        }
        state.exposed = true
        drawBack()
        pause = 4
        listener = 0
        store()
      } else {
        if (
          castle?.privateTalk() &&
          quiet &&
          exposure < limit * 0.65 &&
          castle.listen(dt, hidden, true, moving, clue)
        ) {
          house.progress = exposure / limit
          return true
        }
        clue(
          castle?.privateTalk()
            ? exposure < limit * 0.65
              ? 'Essex and the Queen · The guard is watching.'
              : 'Let the hanging fall!'
            : exposure < 1.48
              ? 'The clerk has his back to the light.'
              : 'He looks straight at you.',
          exposure / limit,
        )
        return true
      }
    }
    if (castle?.privateTalk()) {
      listener = 0
      return castle.listen(dt, hidden, quiet && pause <= 0, moving, clue)
    }
    if (near > 6.4) {
      listener = 0
      return false
    }
    const from = eyes(p, quiet ? 1.22 : 1.52)
    let seen = false,
      clear = true,
      faint = false
    for (const key of ['man', 'clerk']) {
      const v = cast[key].root.position
      const { sight, sound } = house.perception(from, eyes(v))
      seen ||= staff.sees(cast[key], p, 5.85)
      if (
        sight &&
        near < 4.6 &&
        sin(yaw) * (v.x - p.x) - cos(yaw) * (v.z - p.z) > 0.8 * hypot(v.x - p.x, v.z - p.z)
      )
        state.known[key] = true
      clear &&= sound === 'clear'
      faint ||= sound === 'muffled'
    }
    if (!clear) {
      listener = 0
      if (faint) clue('Two voices through the oak. The words run together.')
      return faint
    }
    if (hidden && state.pan === 'carried') {
      state.smoke = true
      pause = 2
      listener = 0
      clue('“Does the tapestry smoke?”   Set the pan by the hearth.')
      return true
    }
    if (!quiet && moving > 1.3 && near < 3.7) pause = 1.65
    if (pause > 0) {
      listener = 0
      if (state.exposed && pause > 2.5) clue('“Come out, sir. We have seen your nose.”')
      else clue(hem || hidden ? 'The cloth stirs. They break off.' : 'They hear your steps.')
      return true
    }
    if (quiet && moving > 0.25 && near <= 4.6) {
      listener = 0
      clue(hidden ? 'Stand still to listen.' : 'Their voices drop.')
      return true
    }
    if (!quiet || near > 4.6) {
      listener = 0
      clue(
        hidden
          ? 'They don’t know that you are here.'
          : seen
            ? 'They can see you. One end of the arras hangs loose.'
            : 'Z · Creep around the end of the hanging.',
      )
      return true
    }
    const key = seen ? (windsor ? 'court' : 'work') : scene()
    if (last !== key) listener = 0
    last = key
    listener += dt
    const part = listener > 2.65 ? 1 : 0
    if (listener > 6) {
      clue(
        state.heard[scene() + '-1']
          ? 'In your notebook · At home you can give the words to someone else.'
          : 'They speak guardedly in company.',
      )
      return true
    }
    speaker = part ? 'clerk' : 'man'
    if (listener - dt <= 0 || (part && listener - dt <= 2.65)) readAloud(words[key][part], { voice: part ? 'clerk' : 'gentle' })
    clue('“' + words[key][part] + '”', min(1, listener / 4.8))
    if (listener > (part ? 4.8 : 2.2)) keep(g, key, part)
    return true
  }
  function update(t, dt, g) {
    current = g
    pending.visible = true
    const { p } = g
    house.active = active(p)
    if (lean && (!edge(p) || g.moving > 0.18 || g.mode)) drawBack()
    house.night?.(g.period === 2, p)
    props.update(t, dt, state, p, lean * cos(turn), g.will)
    for (const q of leaves) q.update(dt)
    castle?.update(t, dt, g)
    staff.update(t, dt, g, speaker, castle?.service)
    if (g.mode) return
    clue('')
    if (!house.active) {
      listener = noticed = 0
      speaker = null
      return
    }
    const room = house.roomAt(p.x, p.z)?.key
    if (
      !windsor &&
      !state.trusted &&
      p.z > 25 &&
      p.z < 28.6 &&
      p.x > -45 &&
      p.x < -36.4 &&
      staff.sees(cast.keeper, p, 5)
    ) {
      noticed += dt
      clue('“Your business in the hall?”', min(1, noticed / 1.1))
      if (noticed > 1.1 || p.z < 25.45) {
        noticed = 0
        game.place(-43.18, 29.72, 1.5, 0.05)
        jobs.keeper(g)
      }
      return
    }
    noticed = 0
    if (listen(g, dt)) return
    if (!windsor && state.coat && staff.sees(cast.porter, p, 4)) state.porterSaw = cast.porter.name
    if (windsor && room === 'closet' && state.service) {
      const at = (state.closetTime ??= 0)
      state.closetTime = at + dt
      if (at > 15) clue('“Are you writing a book in there?”', min(1, (at - 15) / 8))
      if (at > 23) {
        game.place(-15, -0.56, 0, 0.06, 4.2)
        state.doors.closet = false
        state.closetTime = 0
        game.say('Barnaby shows you out of the closet.')
      }
    } else state.closetTime = 0
    if (windsor) {
      if (room === 'kitchen-court' && castle.privateTalk())
        clue('Essex has come. Read the list in the east range. Take the west stair.')
      else if (room === 'kitchen-court' && !state.list && !state.commission && p.z > 15.5)
        clue('The day’s orders are on the table by the gate.')
      else if (room === 'gallery' && state.linen === 'delivered' && p.x < -24)
        clue('The used linen is on a bench in the last window bay.')
      else if (room === 'kitchen-court' && state.linen === 'foul')
        clue('Return the bundle to Mistress Kent in the east lodging.')
      else if (
        room === 'kitchen-court' &&
        state.list &&
        state.linen === 'stand' &&
        clock.minutes < octoberEvening
      )
        clue('The porter can arrange a bed in town until Saturday the 13th.')
      else if (room === 'kitchen-court' && state.linen === 'carried')
        clue('The stair is through the west door.')
      else if (room === 'landing' && !state.admitted) clue('Linen to the left. Visitors straight ahead.')
      else if (room === 'work' && !state.list) clue('A paper beside the bed bears three names.')
      else if (room === 'chamberers') clue('Through to the Presence Chamber. The gallery lies west.')
    } else if (room === 'passage' && !state.trusted && cast.keeper.root.position.x > -39)
      clue('Agnes keeps the hall. Speak to her, or wait for her to go to the kitchen.')
    else if (room === 'foregate' && !state.coat) clue('A coat hangs beside a pan of hot coals.')
    else if (room === 'hall' && state.pan === 'carried')
      clue('Set the pan down by the hearth, opposite the bay.')
    else if ((room === 'stair' || room === 'greatChamber') && state.pan === 'carried') {
      state.keeperSaw = true
      state.trusted = false
      clue('“Live coals on my stair! Down with you.”')
    }
  }

  function offers(g, offer) {
    const { p, yaw } = g
    if (!active(p)) return false
    if (edge(p) && state.pan !== 'carried' && !(castle?.service.n === 13 && castle.service.now < 1080)) {
      offer(lean ? 'Let it fall' : 'Lift the edge and peep', () => {
        if (lean) return drawBack()
        lean = Math.sign(p.x - ax)
        streetSound('bump', 0.46, 0)
      })
      return true
    }
    let best = Infinity,
      choice
    function add(at, label, action, reach = 1.84, priority = 0) {
      const d = range(p, at)
      if (d > reach) return
      if (
        at !== a.arras &&
        !leaves.some((q) => q.at === at) &&
        house.perception(eyes(p), { x: at[0], z: at[2], y: p.y + 1.46 }).sound !== 'clear'
      )
        return
      const facing = ((at[0] - p.x) * sin(yaw) - (at[2] - p.z) * cos(yaw)) / Math.max(0.01, d)
      const score = d - 0.71 * facing + priority
      if (score < best) {
        best = score
        choice = [label, action]
      }
    }
    castle?.offers(add, behind(p))
    for (const q of leaves) {
      const open = state.doors[q.id]
      add(
        q.at,
        !open && q.id === 'service' && !state.admitted
          ? 'Speak through the door'
          : (open ? 'Close · ' : 'Open · ') + q.name,
        () => {
          if (!open && q.id === 'service') return jobs.service(g, q)
          if (!open && q.id === 'presence') return jobs.presence(g, q)
          if (!open && q.id === 'closet' && !state.service)
            return game.say('“Only the chamberers may come in.”')
          swing(q)
        },
        1.85,
        open ? 0.3 : 0,
      )
    }
    for (const role of ['porter', 'keeper', 'watch', 'guest', 'chamberer']) {
      const m = cast[role]
      if (
        !m ||
        p.distanceTo(m.root.position) > 2.6 ||
        !house.perception(eyes(p), eyes(m.root.position)).sight
      )
        continue
      add(
        m.root.position.toArray(),
        'Talk to ' + m.name,
        () => jobs[role](g),
        2.38,
        role === 'watch' ? 1.5 : 0,
      )
    }
    add(a.coat, state.coat ? 'Return to the coat peg' : 'Examine the coat', jobs.dress, 2.12)
    if (windsor) {
      if (state.linen === 'delivered') add(a.washing, 'Gather the used linen', jobs.washing, 1.85)
      if (state.linen === 'stand' || state.linen === 'carried')
        add(a.linen, state.linen === 'carried' ? 'Put the linen back' : 'Take up the linen', jobs.linen, 1.96)
      add(a.letter, 'Read the lodging list', jobs.paper, 2.04)
      add(a.bed, 'Examine the shared bed', jobs.paper, 1.66)
      add(a.closet, 'Look at the writing table', () => jobs.closet(g), 2.26)
      add(
        [-6.85, 4.2, 4.38],
        g.period === 2 ? 'Examine the pallet' : 'Look at the folded bedding',
        jobs.bedding,
        1.74,
      )
      add(a.hearth, 'Examine the royal cipher', jobs.history, 2.35)
      add([-31.88, 4.2, -5.82], 'Read about the gallery', () => game.record(recipe), 1.4, 0.83)
    } else {
      if (state.pan !== 'stand')
        add(a.hearth, state.pan === 'carried' ? 'Set the pan by the fire' : 'Lift the pan', jobs.pan, 2.28)
      add(
        [-45.9, 0.04, 18.05],
        'Look up into the bay',
        () =>
          game.record({
            subject: 'The bay at the high end',
            text: 'Five faces of an octagon project into the court. Look up where the ribs meet for the helm. Some of the window lights were blind. The tomb of Sir John Crosby supplies the arms we have painted on the end wall.',
            url: 'https://upload.wikimedia.org/wikipedia/commons/8/85/Monograph_%281-16%29_%28IA_monograph05comm%29.pdf#page=131',
            credit: 'Survey of London · Crosby Place, plates 33–34',
          }),
        1.58,
      )
      add(a.kitchen, 'Ask about the work', jobs.kitchen, 1.6)
      add(a.lodging, 'Look between the beds', jobs.lodging, 1.88)
      add(
        a.upstairs,
        'Read about the great chamber',
        () =>
          game.record({
            subject: 'Above the parlour',
            text: 'A stair leads from the parlour to the great chamber. The turn in this stair is a guess. A deed of 1566 describes a loft above it.',
            url: 'https://upload.wikimedia.org/wikipedia/commons/8/85/Monograph_%281-16%29_%28IA_monograph05comm%29.pdf#page=85',
            credit: 'Survey of London · Crosby Place, pp. 49–50',
          }),
        2.8,
      )
    }
    if (
      !castle?.privateTalk() &&
      !behind(p) &&
      state.heard[scene() + '-1'] &&
      range(p, a.clerk) < 2.05 &&
      house.perception(eyes(p), eyes(cast.clerk.root.position)).sight
    )
      add(a.clerk, 'Try the clerk’s answer on him', () => jobs.answer(g), 2.05, -1)
    if (!behind(p)) add(a.arras, 'Examine the hanging', jobs.history, 2.15)
    if (choice) offer(...choice)
    return true
  }
  return {
    starts: windsor
      ? {
          court: a.start,
          linen: [25.7, 14, 1.44, 0.1],
          ...(document.body.dataset.audience ? { audience: [-17.71, -2.92, -1.957, 0.15, 4.2] } : {}),
        }
      : { crosby: a.start },
    resume: () => state.position,
    free(x, z, r) {
      // The single-room lodging in the Close has its own floor above
      // street level, independent of the stair and storeys at Crosby.
      if (!windsor && district.rooms.some((q) => q.has(x, z))) return true
      return house.permits(x, z, r) && staff.free(x, z, r) && (!castle || castle.free(x, z, r))
    },
    offers,
    talks,
    update,
    remember,
    peek,
    // The back of the hanging, for a camera looking at Will before it.
    veiled: (e, p) => behind({ x: e.x, y: ay, z: e.z }) && e.y > ay - 0.1 && e.y < ay + height && !behind(p),
    get people() {
      if (castle) {
        const roster = castle.people
        for (let i = 0; i < roster.length; i++) people[staff.all.length + i] = roster[i]
        people.length = staff.all.length + roster.length
      }
      return people
    },
    get speaker() {
      return current?.mode === 'speech' && current.focus?.eyeHeight ? current.focus : null
    },
    inSight(p, m) {
      return house.perception(eyes(p), eyes(m.root.position)).sight
    },
    orders: castle?.orders,
    dispose: () => props.dispose(),
    debug: (p) => ({
      room: house.roomAt(p.x, p.z)?.key,
      level: house.level,
      behind: behind(p),
      msg: house.message,
      peeking: !!lean,
      progress: house.progress,
      active: house.active,
      court: castle?.debug(),
      state,
      actors: Object.fromEntries(Object.entries(cast).map(([k, m]) => [k, m.root.position.toArray()])),
    }),
  }
}
