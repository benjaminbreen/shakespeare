import { decks } from '../play/scaffold.js'
import { blocked } from '../places/place.js'
import { catAtCheap } from '../play/cat.js'
import { castGuide } from '../play/aim.js'
import { scuffs } from '../play/scuffs.js'
import { agility, actionPose } from '../play/agility.js'
import { streetProps } from '../play/props.js'
import { label } from './households.js'
import { distant } from './distant.js'
import * as T from 'three'
import { waterBearer } from '../west/water.js'
import { looseSheet } from '../west/sheet.js'
import { pose, performer } from '../lab/performance.js'
import { DT, delta, gestures, clamp } from '../lab/encounter.js'
import { notebook, pack, readFrame } from '../lab/memories.js'
import { community } from './clock.js'
import { heightAt } from '../world/ground.js'
import { distance, point } from './course.js'
import { market } from './market.js'
import { business } from './business.js'
import { chat, records } from './tales.js'
import { streetSound, footfall } from '../sound.js'
import { S } from '../settings.js'
import { creatures, wares } from '../things/catalogue.js'
const { sin, cos, hypot, abs, min, max, atan2 } = Math
const $ = (id) => document.getElementById(id)
const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
function purse() {
  const g = new T.Group()
  function add(geo, x, y, z, c) {
    const mesh = new T.Mesh(geo, new T.MeshPhongMaterial({ color: c, shininess: 24, specular: 0x482316 }))
    mesh.castShadow = true
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const gold = 0xf6c054
  add(new T.SphereGeometry(0.107, 13, 9), 0, 0, 0, 0xbc191e).scale.set(1.03, 1.11, 0.87)
  add(new T.CylinderGeometry(0.082, 0.055, 0.064, 10), 0, 0.107, 0, 0x9b1519)
  add(new T.CylinderGeometry(0.074, 0.077, 0.019, 12), 0, 0.089, 0, gold)
  add(new T.TorusGeometry(0.064, 0.009, 6, 13), 0, 0.157, 0, gold)
  add(new T.CylinderGeometry(0.006, 0.011, 0.24, 5), 0.072, -0.016, -0.067, gold).rotation.z = 0.14
  add(new T.CylinderGeometry(0.014, 0.039, 0.088, 9), 0.092, -0.168, -0.073, gold)
  return g
}
export function journal(say, clips = notebook(() => {}, say)) {
  return {
    memories: {},
    leaves: [],
    lines: [],
    clips,
    save(s, q) {
      if (!records[q.source] || this.lines.some((r) => r.line === q.line)) return
      this.lines.unshift({ name: s.name, title: s.title, line: q.line, source: q.source })
      this.lines.length = Math.min(64, this.lines.length)
    },
  }
}
export function street(place, actor, shadow, wardrobe, book, ui) {
  const { say, display, close } = ui
  const { clips } = book
  const group = new T.Group(),
    animals = new T.Group()
  place.root.add(group, animals)
  const life = market(animals, place.seed)
  let acc = 0,
    focus = null,
    film = null,
    selectTime = -99,
    bumped = '',
    lastHeard = -1,
    uiTime = 0
  const coin = purse()
  const world = community({
    seed: place.seed,
    player: actor.profile,
    wardrobe,
    memories: book.memories,
    solids: place.blocks,
    hear: (s, q) => book.save(s, q),
    record: (a) => clips.record(a),
    hit(sim, e) {
      const s = sim.people[e.source]
      clips.meet(sim, { ...e, cheapside: s.name })
      selectTime = sim.clock
      bumped = gestures[e.kind][0]
      effect('bump', s)
    },
    effect,
    announce: say,
  })
  const { sim, folk, score, will } = world
  life.attach(sim, effect)
  // Where Will may walk on past the edge of the market's rectangle.
  sim.beyond = place.open
  let restored = false
  if (ui.saved) {
    try {
      world.restore(ui.saved.world)
      restored = true
    } catch {
      say('This earlier save could not be opened.')
    }
  }
  const figures = [{ actor, shadow, soles: [{}, {}], body: {} }]
  const tabby = catAtCheap(animals)
  const trail = scuffs(animals)
  const aim = castGuide(animals, world, actor, ui)
  const props = streetProps(animals, world, actor, ui, effect, place.entries)
  const moves = agility(
    will,
    true,
    effect,
    () => !!place.roomAt(will.x, will.z) || (Math.abs(will.x) < 6 && Math.abs(will.z + 73.5) < 1.5),
  )
  moves.setCourse({
    decks: [...decks, ...place.entries.decks],
    scale: actor.height,
    heading: ui.heading,
    clear: (x, z) => !blocked(world.layout, x, z, 0.31, Infinity),
  })
  const leaf = looseSheet(animals, world, book, ui, effect)
  const farWalkers = distant(group, folk.length, heightAt)
  const detail = 21
  // Faces near enough to read are built at the same detail as Will's.
  const fineFaces = S.figures.streetFaces === 'fine' && S.picture.quality !== 'light'
  function fetchActor(s) {
    if (figures[s.index]) return figures[s.index]
    const f = performer(group, s.d, s.carry, fineFaces)
    f.task = s.job === 'water' ? waterBearer(f.actor) : business(f.actor, s.job, s.d.slot)
    f.hide()
    return (figures[s.index] = f)
  }
  function release(s) {
    const f = figures[s.index]
    if (!f) return
    if (coin.parent === f.actor.hips) coin.removeFromParent()
    f.task.dispose()
    f.dispose()
    figures[s.index] = null
    s.feet = null
  }
  const visibleFolk = () => folk.filter((s) => !s.away)
  let onStreet = visibleFolk()
  const pane = $('cheap'),
    banner = $('echo'),
    sign = $('finder'),
    job = $('hue'),
    collect = $('keepAct')
  pane.hidden = false
  document.body.classList.add('cheap')
  $('streetNotes').onclick = () => notes()
  $('whistle').onclick = () => world.whistle()
  collect.onclick = keep
  const inWest = () => will.z < -19 && score.stage !== 'return'
  job.onclick = () => (inWest() ? bookTrail() : brief())
  function effect(name, s) {
    if ((name === 'launch' || name === 'scuff' || name === 'land') && !place.roomAt(s.x, s.z))
      trail.strike(name, s)
    if (name === 'launch' || name === 'land' || name === 'scuff' || name === 'rung') {
      footfall(name, s)
      return
    }
    const d = distance(s, actor.root.position)
    const x = s.x - actor.root.position.x,
      z = s.z - actor.root.position.z
    const yaw = ui.heading()
    if (d < 17)
      streetSound(name, 1 / (1 + 0.188 * d), clamp((x * cos(yaw) + z * sin(yaw)) * 0.22, -0.89, 0.89), s)
  }
  function warp(x, z, a) {
    props.warp()
    moves.reset()
    world.warp(x, z, a)
    figures[0].body = {}
    const room = place.roomAt(x, z)
    actor.root.position.set(x, room?.street ? room.baseY + room.floor : (room ? 0.036 : 0.001) + heightAt(x, z), z)
    clips.reset()
    selectTime = -99
    acc = 0
  }
  // Will has left the City by the river, or come back. While he is away
  // the street keeps its people and leaves the page alone.
  let absent = false
  const caption = () => ($('county').textContent = ['Market morning', 'Sundown', 'Moonlight'][world.period])
  function day(period) {
    if (world.period !== period) {
      world.day(period)
      onStreet = visibleFolk()
      for (const s of folk) {
        if (s.away) release(s)
        else if (figures[s.index]) figures[s.index].body = {}
      }
    }
    place.booths.visible = period === 0
    if (!absent) caption()
    return world.layout
  }
  // Tilt a shadow into the plane of the ground under it, keeping its turn.
  // On level ground the tilt is zero and the shadow lies as it always has.
  function lie(shadow, s) {
    const gx = (heightAt(s.x + 0.3, s.z) - heightAt(s.x - 0.3, s.z)) / 0.6,
      gz = (heightAt(s.x, s.z + 0.3) - heightAt(s.x, s.z - 0.3)) / 0.6
    const n = Math.sqrt(1 + gx * gx + gz * gz),
      ax = Math.asin(-gz / n)
    shadow.rotation.set(ax, s.angle, Math.asin(clamp(gx / (n * Math.cos(ax)), -1, 1)), 'ZXY')
  }
  function dress(f, s, act, clock, elapsed, level = 1) {
    let phase = clock - (s.since || 0)
    s.face = f.task?.face(clock, act, phase)
    // Each shoe is set on the ground under it, so feet meet a slope.
    f.body.ground = heightAt
    const madeStep = pose(f, s)
    if (f.task) {
      f.task.setLoaded(s.loaded)
      const age = s.react ? (s.clock - s.react.time) * s.react.rate : 9
      f.task.pose(
        clock,
        elapsed,
        s.speed,
        act,
        phase,
        level * clamp((age - 0.76) * 1.59) * (1 - s.prep),
        s.index % 2 ? 1 : -1,
      )
    }
    const room = place.roomAt(s.x, s.z)
    const y = room?.street ? room.baseY + room.floor : (room ? 0.016 : 0.001) + heightAt(s.x, s.z)
    f.actor.root.position.y = y
    f.shadow.position.y = y + 0.007
    lie(f.shadow, s)
    if (madeStep && !s.index)
      footfall(
        'step',
        s,
        madeStep,
        f.body.feet.legs.find((leg) => leg.side === madeStep),
      )
    if (madeStep && s.index && s.speed > 0.22 && distance(s, will) < 4.29) effect('step', s)
    s.feet = f.body.feet
  }
  function equip() {
    const carrier = score.stage === 'chase' ? score.thief : score.stage === 'return' ? will : sim.byName.James
    const f = figures[carrier.index]
    if (!f) {
      coin.visible = false
      return
    }
    const hip = f.actor.hips
    if (coin.parent !== hip) hip.add(coin)
    coin.visible = !carrier.away && (!world.period || score.stage !== 'chase')
    const swinging = 0.083 * sin(sim.clock * 7.1) * clamp(carrier.speed)
    coin.position.set(0.21, -0.09, -0.114)
    coin.rotation.set(0.09 + swinging, 0.58, -0.18 + swinging)
  }
  const sources = [
    ['hammer', -7.7, -4, 4.3],
    ['water', -0.4, -46, 1.29],
    ['yard', -11, -105, 17],
  ]
  const lastSound = [-10, -10, -20]
  function run(dt, input, mode) {
    uiTime += dt
    if (film) {
      playFrame(dt)
      return
    }
    if (mode) {
      if (mode === 'speech' && focus) {
        const s = focus
        const q = {
          ...s,
          angle: atan2(will.x - s.x, will.z - s.z),
          dx: 0,
          dz: 0,
          speed: 0,
          react: null,
          run: 0,
          turn: 0,
          lean: 0,
          look: 0,
          brake: 0,
          clock: uiTime,
          since: 0,
          prep: 0,
        }
        dress(figures[s.index], q, 'talk', uiTime, dt)
      }
      return
    }
    if (focus) {
      figures[focus.index].body = {}
      focus = null
    }
    acc += dt
    let steps = 0
    while (acc >= DT) {
      acc -= DT
      steps++
      will.handsBusy = !!props.held
      will.carryingBarrel = props.held === 'barrel'
      const drag = will.carryingBarrel ? 0.67 : 1
      world.step({ x: input.x * drag, z: input.z * drag, drive: moves.drive })
      dress(figures[0], will, 'idle', sim.clock, DT)
      actor.root.position.y += will.y
      const ground = moves.floor()
      shadow.position.y += ground
      shadow.visible = !will.motion.climb && !will.motion.grip
      shadow.material.opacity = 0.89 / (1 + max(0, will.y - ground) * 2.47)
      actionPose(actor, will)
      props.step()
      trail.update(DT)
      tabby.update(sim.clock, DT, will, world.dog, will.props.items)
      townsfolk(will)
    }
    if (steps) {
      for (const [i, [sound, x, z, interval]] of sources.entries()) {
        if (
          sim.clock > lastSound[i] + interval &&
          hypot(x - will.x, z - will.z) < 15 &&
          (!world.period || sound !== 'hammer')
        ) {
          lastSound[i] = sim.clock
          effect(sound, { x, z })
        }
      }
      around(steps, will)
    }
  }
  // One step of the people on the street, drawn by how far each is from
  // `eye`: Will, or the boat he is watching from.
  function townsfolk(eye) {
    for (const s of onStreet) {
      const d = distance(s, eye)
      if (d >= detail) {
        if (d > 38) release(s)
        else figures[s.index]?.hide()
        continue
      }
      const f = fetchActor(s)
      if (d > 16 && Math.round(sim.clock / DT) % 3 !== s.index % 3 && f.body.feet) continue
      dress(f, s, s.action, sim.clock, DT)
    }
  }
  // What follows a frame's steps: the loose sheet, the walkers too far to
  // model, one more figure made ready, the purse, the birds.
  function around(steps, eye) {
    leaf.update()
    farWalkers(onStreet, eye, sim.clock, detail)
    const next = onStreet.find((s) => !figures[s.index] && distance(s, eye) < detail + 5)
    if (next) fetchActor(next)
    equip()
    life.update(sim.clock, DT * steps, will, world.dog, world.alarm, [...onStreet, tabby.c], world.period)
  }
  // Leaving puts the street's own panel out of sight, and coming back
  // shows it and the time of day again.
  function leave(on = true) {
    absent = on
    pane.hidden = on
    document.body.classList.toggle('cheap', !on)
    if (!on) caption()
    else {
      banner.hidden = sign.hidden = collect.hidden = true
      aim(false)
      if (focus) figures[focus.index].body = {}
      focus = null
    }
  }
  // A frame of the street while Will is away, seen from `eye` on the
  // river. The people go about their day. Will's own figure is not posed
  // here: he sits in the wherry or walks on Bankside.
  function apart(dt, eye) {
    if (film) return
    acc += dt
    let steps = 0
    while (acc >= DT) {
      acc -= DT
      steps++
      world.step({ x: 0, z: 0, drive: moves.drive })
      townsfolk(eye)
    }
    if (steps) around(steps, eye)
    for (const a of onStreet) {
      const f = figures[a.index]
      if (f) f.actor.root.visible = distance(a, eye) < detail && !!f.body.feet
    }
  }
  function near() {
    if (will.motion.climb || will.motion.air) return null
    const ladder = moves.ladder()
    if (ladder && !props.held) return ladder
    if (will.y > 1) return null
    const item = props.near()
    if (item) return item
    const sheet = leaf.near()
    if (sheet) return sheet
    let candidate = null,
      best = 2.38
    for (const s of onStreet) {
      let d = distance(will, s)
      if (d > 2.56 || !world.road.line(will, s, 0.018)) continue
      const angle = delta(atan2(s.x - will.x, will.z - s.z), ui.heading())
      d += 0.62 * (1 - cos(angle))
      if (s === leaf.peter && leaf.state.status === 'carry') d -= 1.08
      if (s === score.thief && world.active() && !world.period) d -= 1.48
      if (s === sim.byName.James && score.stage === 'return') d -= 1.09
      if (d < best) {
        candidate = s
        best = d
      }
    }
    if (!candidate) return null
    const s = candidate
    let text = 'Talk to ' + s.name
    if (world.active() && !world.period && s === score.thief) text = 'Call out the red purse'
    if (s === leaf.peter && leaf.state.status === 'carry') text = 'Give Peter his sheet'
    if (score.stage === 'return' && s.name === 'James') text = 'Return the purse'
    return [text, () => talk(s)]
  }
  function speak(s, line, choices, source = chat[s.name][0]) {
    focus = s
    ui.portrait(fetchActor(s).actor)
    const buttons = [...choices, ['Leave', close]]
    display(
      'speech',
      s.title,
      s.name,
      '<p>“' + esc(line) + '”</p><p class="aside">' + esc(label(s)) + '</p>',
      buttons,
    )
    book.save(s, { line, source })
  }
  function talk(s) {
    const mem = s.memory
    const [source, line, reply, comeback] = chat[s.name]
    const again = mem.visits++ > 0
    mem.greet = sim.clock + 37
    s.stay = sim.clock + 1.23
    const choices = []
    if (
      [
        'Agnes',
        'Kit',
        'Francis',
        'Dorcas',
        'Bet',
        'Ralph',
        'Luke',
        'Doll',
        'Matthew',
        'Gilbert',
        'Peter',
        'Edmund',
      ].includes(s.name)
    ) {
      choices.push([
        'Ask the way to the White Greyhound.',
        () =>
          speak(
            s,
            will.z > -55
              ? 'West, past the broken Cross. Go left of the conduit and keep the little church on your right. Then look across the yard for a white dog on red.'
              : 'Stand by the outdoor pulpit with the great church behind you. Look for a white dog on a red board across the yard.',
            [],
            'dedication',
          ),
      ])
    }
    if (s === leaf.peter && leaf.state.status === 'carry') {
      speak(
        s,
        'My Venus! You haven’t read the margins, have you?',
        [['Give it back. Why did you change the colour?', () => leaf.returnPage(s, speak)]],
        'firstLines',
      )
      return
    }
    const J = s.name === 'James'
    if (score.stage === 'return' && J) {
      speak(
        s,
        'There’s my tassel! You have it safe?',
        [
          [
            'Put the purse back in his hand.',
            () => {
              world.finish()
              speak(s, 'Every penny! If ever you need a witness, find James at the Cross.', [], 'singing')
            },
          ],
        ],
        'singing',
      )
      return
    }
    if (!world.period && world.active() && s === score.thief) {
      speak(
        s,
        'Softly, Will. You saw a purse. You never saw me take it.',
        [
          [
            'Ask for it quietly.',
            () => {
              world.resolve()
              mem.favour += 2
              speak(s, 'Then say you found it. The clerk waits by the singers.', [], 'singing')
            },
          ],
          [
            'Call the street to witness.',
            () => {
              world.resolve()
              mem.wrong++
              speak(s, 'Here! Take it. A dozen eyes upon me and not one saw how I came by it.', [], 'singing')
            },
          ],
        ],
        'singing',
      )
      return
    }
    if ((s.name === 'Miles' || s.name === 'Joan') && world.period < 2 && !world.row.decision) {
      choices.push([
        'Hear the quarrel over the shop door.',
        () => {
          speak(
            s,
            s.name === 'Joan'
              ? 'Miles says I must stand ten feet from his door. How am I to sell apples if I am to stand in the air?'
              : 'The goldsmiths want ten feet of clear ground. My customers must climb over Joan’s basket! What say you?',
            [
              ['Ask Joan to shift her basket.', () => settle('move')],
              ['Stand up for Joan’s place.', () => settle('stay')],
              ['Sell the apples on a silver dish together.', () => settle('share')],
            ],
            'fruit',
          )
        },
      ])
    }
    if (mem.wrong) {
      choices.push([
        'Offer an apology for the knock.',
        () => {
          mem.wrong = 0
          mem.favour++
          speak(s, 'There, we are even. Mind how you go.', [], 'neighbours')
        },
      ])
    }
    if (world.active() && !world.period) {
      const witness = ['Ned', 'Rose', 'James', 'Dick', 'Robin', 'Giles', 'Hodge', 'Miles', 'Tom'].includes(
        s.name,
      )
      choices.push([
        'Ask about the missing purse.',
        () => {
          speak(
            s,
            witness
              ? world.seek()
              : 'Ask the singers by the bookshop. Or whistle for the little spotted dog.',
            [],
            'singing',
          )
        },
      ])
      if (['Dick', 'Giles', 'Robin'].includes(s.name))
        choices.push([
          'Accuse ' + s.name + ' in front of the others.',
          () => {
            score.wrong++
            mem.wrong++
            speak(
              s,
              'Search me, then. Empty as a church on a wet Monday. I shall remember you.',
              [],
              'singing',
            )
          },
        ])
    }
    if (s.name === 'Ned' && score.stage === 'done' && !world.period) {
      choices.push([
        'Ask for another performance.',
        () => {
          world.again()
          close()
          say('The singers are gathering a new crowd.')
        },
      ])
    }
    choices.push([
      reply,
      () => {
        mem.favour++
        if (s.name === 'Ned') {
          mem.news = 1
          mem.shared = true
        }
        speak(s, comeback, [], source)
      },
    ])
    if (!mem.news && s.name !== 'Ned' && book.lines.some((q) => q.source === 'apparel')) {
      choices.push([
        'Pass on the tale of the pawned costumes.',
        () => {
          mem.news = 1
          mem.shared = true
          mem.favour++
          speak(s, 'A king in his shirt! Wait till I tell ' + s.friend + '.', [], 'apparel')
        },
      ])
    }
    function settle(choice) {
      const line = world.mediate(choice)
      const source = choice === 'stay' ? 'Miles' : 'Joan'
      const response =
        source === s.name
          ? line
          : choice === 'stay'
            ? 'Bless you, Will. I shall keep my place.'
            : choice === 'move'
              ? 'At last, a clear way to my counter.'
              : 'I have just the dish for it.'
      speak(s, response, [], 'fruit')
    }
    const welcome = mem.wrong
      ? 'You again. Keep your elbows to yourself. '
      : again && mem.favour
        ? 'Well met again, Will. '
        : again
          ? 'Back so soon? '
          : ''
    const verdict = world.row.decision
    if (verdict && ['Miles', 'Joan'].includes(s.name)) {
      const thanks =
        verdict === 'share'
          ? 'Apples and silver, Will! Our best day’s trade.'
          : verdict === 'move'
            ? s.name === 'Miles'
              ? 'I can see the street again. Thank you, Will.'
              : 'See how far my poor apples have to travel now.'
            : s.name === 'Joan'
              ? 'They have left me my place, Will. Have a pippin.'
              : 'A basket at my elbow all day. Thank you kindly.'
      speak(
        s,
        thanks,
        choices.filter((q) => q[0] !== reply),
        'fruit',
      )
    } else speak(s, welcome + line, choices)
  }
  function keep() {
    if (clips.latest && !clips.latest.keeping && sim.clock - selectTime < 8.6) {
      clips.collect()
      effect('pen', will)
    }
  }
  function file() {
    const data = new Blob([JSON.stringify(clips.saved.map(pack))], { type: 'application/json' })
    const a = document.createElement('a')
    const url = URL.createObjectURL(data)
    a.href = url
    a.download = 'Cheapside gestures.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 8000)
  }
  const uses = [
    [
      'Plot',
      'A poet leaves an unborn book his estate. His heirs must see it printed before they can contest the will.',
    ],
    [
      'Character',
      'A printer’s widow who knows every family secret in the city. She sets their pedigrees in type.',
    ],
    ['Dialogue', 'My father left me nothing but a name, and that he printed in another’s book.'],
  ]
  function dedication(apprentice) {
    display(
      'object',
      'The White Greyhound · 1593',
      'Venus <i>and</i> Adonis',
      '<p>Field’s anchor on the title page. Turn to the dedication and you find your own name beneath a promise to the Earl of Southampton.</p><blockquote class="heir">“first heire of my inuention”</blockquote><p class="aside">What might an heir inherit from a writer?</p>',
      [
        ...uses.map(([kind, idea]) => [
          'Try it as ' + (kind === 'Dialogue' ? 'dialogue' : 'a ' + kind.toLowerCase()),
          () => {
            display(
              'object',
              'Will’s invention · ' + kind,
              'A first heir',
              '<p>' + idea + '</p><p class="aside">An imagined use for the phrase in the dedication.</p>',
              [
                [
                  'Keep in my commonplace book',
                  () => {
                    if (!book.leaves.some((q) => q.kind === kind))
                      book.leaves.push({ kind, idea, source: 'dedication', id: 'greyhound.' + kind })
                    close()
                    effect('pen', will)
                    say(kind + ' saved · N opens the commonplace book')
                  },
                ],
                ['Try another use', () => dedication(apprentice)],
                ['Leave it', close],
              ],
            )
          },
        ]),
        ...(apprentice ? [['Ask the apprentice about the imprint', apprentice]] : []),
        ['Read the evidence', () => evidence('dedication')],
        ['Put down the poem', close],
      ],
    )
  }
  function bookTrail() {
    if (leaf.state.status === 'carry') {
      display(
        'evidence',
        'A sheet of verse',
        'Peter’s page',
        '<p>Peter is a scholar with books in his arms. Look for him in the churchyard, between the White Greyhound and the pulpit. A diamond points him out. He keeps to the house by moonlight.</p>',
        [
          ['Keep looking', close],
          ['Where the words came from', () => evidence('firstLines')],
          ['The ballad and the purse', brief],
        ],
      )
      return
    }
    display(
      'evidence',
      'Paul’s Churchyard · A bookseller’s sign',
      'The White Greyhound',
      '<p>Go west from the broken Cross. Pass to the left of the Little Conduit and St Michael’s. You can also take the right fork and cut through the arch under the tower.</p><p>In the churchyard, turn your back on the cathedral and look for a white greyhound on a red sign. Go inside and press E to read your dedication.</p>',
      [
        ['Look for the sign', close],
        ['Why this shop?', () => evidence('dedication')],
        ['The ballad and the purse', brief],
      ],
    )
  }
  function sermon() {
    const line = 'Oppression of the poore is another sinne that prouoketh GOD to plague vs.'
    display(
      'evidence',
      'Paul’s Cross · September 1593',
      'A voice in the yard',
      '<p>The pulpit stands empty. You recall a sentence from Adam Hill’s sermon.</p><blockquote class="heir">“' +
        line +
        '”</blockquote><p class="aside">Words from the 1595 printing. Will’s presence is imagined.</p>',
      [
        [
          'Remember these words',
          () => {
            book.save({ name: 'Adam Hill', title: 'Sermon at Paul’s Cross' }, { line, source: 'hill' })
            close()
            effect('pen', will)
            say('A sermon kept · N opens the commonplace book')
          },
        ],
        ['The printed sermon', () => evidence('hill')],
        ['About the pulpit', () => evidence('yard')],
        ['Leave', close],
      ],
    )
  }
  function evidence(id) {
    const [title, credit, body, url] = records[id]
    display(
      'evidence',
      'City of London · Evidence',
      title,
      '<p>' +
        body +
        '</p><div class="notes"><a target="_blank" rel="noopener noreferrer" href="' +
        url +
        '">' +
        credit +
        ' ↗</a></div>',
      [
        ['Back to the commonplace book', () => notes()],
        ['Return to the street', close],
      ],
    )
  }
  function notes(page) {
    if (film) leaveFilm()
    ui.openNotes(page)
  }
  function brief() {
    const stage = score.stage
    const line = world.period
      ? 'The purse story begins in the morning. Press T to change the light and return to the crowd.'
      : stage === 'tune'
        ? 'The singers have an audience by the stationer’s door. Linger within earshot. Watch the listeners when the chorus comes round.'
        : stage === 'chase'
          ? 'James the clerk has lost a red purse with a gold tassel. Ask a witness or press X to set Patch on the trail. Get close and press E to challenge the carrier. ' +
            (score.clue ? 'A witness remembers a ' + score.hat + '.' : '')
          : stage === 'return'
            ? 'You have the purse. Find James beside the two singers outside the stationer’s door. Press E to return it.'
            : 'James has his purse again. Ask Ned for another performance to try a different chase.'
    display(
      'evidence',
      'October 1593 · Street business',
      'The ballad and the purse',
      '<p>' +
        line +
        '</p><p class="aside">You can leave the business to the crowd. Nothing in the other streets depends on it.</p>',
      [
        ['Back to the street', close],
        ['How the story reached Cheap', () => evidence('singing')],
      ],
    )
  }
  function replay(item) {
    if (!item.done || item.frames.length < 2) {
      close()
      say('Let the gesture finish, then open your book.')
      return
    }
    const cast = item.cast.map((d, j) => performer(place.root, d, j === 1 && item.carry, fineFaces))
    const at = item.frames[item.first].map(readFrame)
    const origin = point((at[0].x + at[1].x) / 2, (at[0].z + at[1].z) / 2)
    const a = atan2(at[0].x - at[1].x, at[0].z - at[1].z)
    film = { item, cast, origin, a, last: -1, at: 0 }
    group.visible = animals.visible = actor.root.visible = shadow.visible = false
    display('playback', 'Gesture · Half speed', gestures[item.kind][0], '', [
      ['Back to gestures', () => notes('moves')],
    ])
    place.stream?.update({ x: 0, z: 23 }, true)
    playFrame(0)
  }
  function leaveFilm() {
    if (!film) return
    film.cast.forEach((f) => f.dispose())
    film = null
    place.stream?.update(will, true)
    group.visible = animals.visible = actor.root.visible = shadow.visible = true
  }
  function playFrame(dt) {
    film.at += (dt * 0.55) / DT
    const { cast, origin, item } = film
    if (film.at > item.frames.length + 17) {
      film.at = 0
      film.last = -1
      for (const f of cast) f.body = {}
    }
    while (film.last < min(item.frames.length - 1, Math.floor(film.at))) {
      item.frames[++film.last].forEach((row, i) => {
        const s = readFrame(row)
        s.x -= origin.x
        s.z += 23 - origin.z
        pose(cast[i], s)
      })
    }
  }
  function lens(cam) {
    if (!film) return false
    const a = film.a + 1.02
    cam.position.set(sin(a) * 3.63, 1.55, 23 + cos(a) * 3.63)
    cam.lookAt(0, 0.74, 23)
    cam.fov = 47 + max(0, 1.35 - cam.aspect) * 22
    cam.updateProjectionMatrix()
    return true
  }
  const projection = new T.Vector3()
  function anchor(el, s, h, cam) {
    projection.set(s.x, h, s.z).project(cam)
    const x = ((1 + projection.x) * innerWidth) / 2,
      y = ((1 - projection.y) * innerHeight) / 2
    const side = el.offsetWidth / 2 + 13
    const crowding =
      (y > innerHeight * 0.38 && Math.abs(x - innerWidth * 0.5) < el.offsetWidth * 0.5 + 63) ||
      (x > innerWidth - 185 && y < 246)
    const dock =
      crowding ||
      projection.z > 1 ||
      projection.z < 0 ||
      x < -15 ||
      x > innerWidth + 15 ||
      y < el.offsetHeight + 23 ||
      y > innerHeight * 0.77
    el.classList.toggle('docked', dock)
    el.style.left = (dock ? innerWidth / 2 : clamp(x, side, innerWidth - side)) + 'px'
    el.style.top =
      (dock
        ? innerHeight * (innerWidth < 600 ? 0.703 : 0.738)
        : clamp(y, el.offsetHeight + 16, innerHeight * 0.68)) + 'px'
    return !dock
  }
  // Whoever or whatever the errand leads to at this moment, or nothing.
  function goal() {
    return score.stage === 'return'
      ? sim.byName.James
      : world.active() && !world.period && world.dog.follow > sim.clock
        ? world.dog
        : leaf.target()
  }
  const goalName = (target) =>
    target === leaf.position ? 'Verse' : target === leaf.peter ? 'Peter' : target === world.dog ? 'Patch' : 'James'
  // For the map: where the errand leads, with a name to set beside it. By
  // night James has gone home, as on the street.
  function quest() {
    if (absent) return null
    const target = goal()
    // Until the purse is cut the errand is to hear the singers out.
    if (!target && score.stage === 'tune' && !inWest() && !world.period && sim.byName.James)
      return { x: sim.byName.James.x, z: sim.byName.James.z, name: 'The singers' }
    if (!target || (world.period > 0 && target === sim.byName.James)) return null
    return { x: target.x, z: target.z, name: goalName(target) }
  }
  function update(cam, mode, hidden, listening=false) {
    pane.hidden = !!mode || hidden
    aim(!pane.hidden)
    if (mode) return
    const s = world.caption()
    if (pane.hidden) return
    banner.hidden = !s||listening
    if (s) {
      if (s.speech.id !== lastHeard) {
        lastHeard = s.speech.id
        $('voice').textContent = s.name
        $('words').textContent = s.speech.line
      }
      anchor(banner, s, (2.04 * s.d.height) / 177.5 + 0.17, cam)
    }
    const step = score.stage
    const inTavern = place.roomAt(will.x, will.z)?.key === 'paulshead'
    job.hidden = inTavern || (world.period > 0 && !inWest())
    job.classList.toggle('bookQuest', inWest())
    const prompt = inWest()
      ? leaf.state.status === 'carry'
        ? 'Find Peter'
        : book.leaves.length
          ? 'The dedication'
          : 'White Greyhound'
      : step === 'chase'
        ? 'The missing purse'
        : step === 'return'
          ? 'Find James'
          : step === 'done'
            ? 'Purse restored'
            : 'The ballad singers'
    if ($('task').textContent !== prompt) $('task').textContent = prompt
    const target = goal()
    const paper = target === leaf.position
    sign.hidden =
      inTavern ||
      !target ||
      !!will.motion.climb ||
      !!props.held ||
      will.y > 0.6 ||
      (world.period > 0 && target === sim.byName.James) ||
      distance(will, target) < 2.13
    if (!sign.hidden) {
      const ok = anchor(sign, target, paper ? target.y + 0.39 : target === world.dog ? 0.75 : 2.19, cam)
      const angle = delta(atan2(target.x - will.x, will.z - target.z), ui.heading())
      sign.textContent = ok
        ? '◆'
        : (abs(angle) > 2.36 ? '↶' : angle < 0 ? '‹' : '›') + ' ' + goalName(target)
      if (!ok) {
        sign.style.top = '33%'
        sign.style.left =
          clamp(
            innerWidth * 0.5 + Math.sign(angle) * Math.min(153, innerWidth * 0.295),
            63,
            innerWidth - 63,
          ) + 'px'
      }
    }
    collect.hidden = !clips.latest || clips.latest.keeping || sim.clock - selectTime >= 8.6
    if (!collect.hidden) $('movement').textContent = bumped
    $('scraps').textContent = ui.countNotes() ?? 0
    for (const a of onStreet) {
      if (!figures[a.index]) continue
      const root = figures[a.index].actor.root
      root.visible =
        distance(a, will) < detail &&
        !!figures[a.index].body.feet &&
        hypot(a.x - cam.position.x, a.z - cam.position.z) > 0.59
    }
  }
  function debug() {
    return {
      props: props.debug(),
      motion: moves.debug(),
      sheet: { ...leaf.state, x: leaf.position.x, y: leaf.position.y, z: leaf.position.z },
      stage: score.stage,
      ideas: book.leaves,
      restored,
      choice: world.row.decision,
      clock: sim.clock,
      thief: score.thief.name,
      hat: score.hat,
      heard: book.lines.length,
      kept: clips.saved.length,
      models: figures.filter(Boolean).length,
      hits: sim.hits,
      dog: world.dog,
      playing: !!film,
      actors: onStreet.map((s) => ({
        name: s.name,
        id: s.id,
        house: s.resident.home.id,
        skin: s.d.skin,
        job: s.job,
        x: s.x,
        z: s.z,
        // Where the figure is drawn, if it is drawn, and its zone.
        y: figures[s.index]?.actor.root.visible ? figures[s.index].actor.root.position.y : null,
        zone: s.zone?.id || 'market',
        speech: s.speech?.until > sim.clock ? s.speech.line : null,
        a: s.angle,
        action: s.action,
        stop: s.stop,
        memory: s.memory,
        loaded: s.loaded,
      })),
    }
  }
  // The detailed figures currently on the street, for playtest cameras.
  const portraits = () =>
    onStreet.filter((s) => figures[s.index]).map((s) => [figures[s.index].actor, s.name, s.job, s.id])
  // What the pointer can name here that moves: the people, the dog, the
  // cat, the pigeons and the things Will can pick up.
  const cards = new Map()
  const proper = (s) => s.charAt(0).toUpperCase() + s.slice(1)
  const propNames = { barrel: wares.cask, broom: wares.besom, club: wares.cudgel }
  function things() {
    const out = []
    for (const s of onStreet) {
      const actor = figures[s.index]?.actor
      if (!actor?.root.visible || s.away) continue
      if (!cards.has(s))
        cards.set(s, { kind: proper(s.title || s.job || 'Londoner'), name: s.name, note: s.resident ? label(s) : '' })
      const h = actor.height
      out.push({ x: s.x, y: 0.86 * h, z: s.z, r: 0.3, tall: 0.82 * h, thing: cards.get(s) })
    }
    if (world.active() && !world.period)
      out.push({ x: world.dog.x, y: 0.3, z: world.dog.z, r: 0.34, thing: creatures.dog })
    if (tabby.c) out.push({ x: tabby.c.x, y: 0.16, z: tabby.c.z, r: 0.24, thing: creatures.cat })
    out.push(...life.things())
    for (const flock of life.flocks)
      if (flock.mesh.visible)
        for (const o of flock.birds) out.push({ x: o.x, y: (o.y || 0) + 0.09, z: o.z, r: 0.17, thing: creatures.pigeon })
    for (const item of will.props?.items || [])
      if (propNames[item.kind])
        out.push({ x: item.x, y: (item.y || 0) + 0.4, z: item.z, r: 0.36, tall: 0.2, thing: propNames[item.kind] })
    return out
  }
  function dispose() {
    if (film) leaveFilm()
    clips.reset()
    coin.removeFromParent()
    coin.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
    for (const s of folk) release(s)
    life.dispose()
    pane.hidden = true
    for (const el of [job, $('streetNotes'), $('whistle'), collect]) el.onclick = null
    document.body.classList.remove('cheap')
  }
  return {
    restored,
    dedication,
    sermon,
    evidence,
    world,
    moves,
    props,
    warp,
    day,
    run,
    near,
    // Trade and conversation can follow the same person through a crowd.
    // Never fetch a new actor for a resident who is out of range or at home.
    actorFor: (s) => (!s.away && distance(s, will) < detail ? figures[s.index]?.actor : null),
    talkTo(s) {
      if (onStreet.includes(s) && distance(s, will) <= 2.56 && world.road.line(s, will, 0.018)) talk(s)
    },
    keep,
    notes,
    leave,
    apart,
    replay,
    exportGestures: file,
    bookTrail,
    brief,
    quest,
    lens,
    update,
    leaveFilm,
    dispose,
    debug,
    portraits,
    things,
  }
}
