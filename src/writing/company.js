import { Box3, Euler, Quaternion, Vector3 } from 'three'
import { roll, schemes } from '../people.js'
import { deck } from '../rose/plan.js'
import { freeHand, gallery, holding, move, perform, performer, walk } from './company/acting.js'
import { dressed } from './company/dress.js'
import { disposeProps, makeFurniture, makeThing, things as makers } from './company/props.js'
import { rehearsalRoom, removeMesh } from './company/rose.js'
import { handbill } from './company/sheet.js'
import { costumeFor } from './costumes.js'
import { doors } from './staging.js'

// Fictional casting choices and performance ratings for the writing game.
// Burbage's clothes, appearance and casting in this rehearsal are invented.
export const cast = [
  { id: 'constable', name: 'John', skill: 'Dry comedy', rating: 0.71 },
  { id: 'alice', name: 'Alice', skill: 'Quick wit', rating: 0.78 },
  { id: 'burbage', name: 'Richard Burbage', skill: 'Leading parts', rating: 0.96 },
  { id: 'ned', name: 'Ned', skill: 'Ballads', rating: 0.67 },
  { id: 'bess', name: 'Bess', skill: 'Asides', rating: 0.64 },
  { id: 'hal', name: 'Hal', skill: 'Physical comedy', rating: 0.83 },
  { id: 'kit', name: 'Kit', skill: 'Lovers', rating: 0.57 },
  { id: 'anne', name: 'Anne', skill: 'Courtly verse', rating: 0.73 },
]

// A role, its marks and its clothes belong to the script (costumes.js). Face,
// build and amplitude belong to the individual, and so do the clothes here,
// which they wear for a part with no costume of its own.
const players = {
  constable: [
    3,
    1,
    {
      height: 172,
      collar: 'ruff',
      hat: 'flat',
      hatColor: '#28272b',
      outfit: 'doublet',
      beard: 'full',
      skin: '#e4a77a',
      hair: '#643520',
      colors: ['#49354b', '#753237', '#2b2537', '#dfae59', '#4b4058'],
      apron: 'none',
      breeches: 'trunk',
    },
  ],
  alice: [4, 1, { height: 162, colors: ['#1d4746', '#386668', '#873226', '#ba8956', '#5e4033'] }],
  burbage: [
    10,
    1.08,
    {
      name: 'Richard Burbage',
      age: 26,
      height: 176,
      shoulders: 0.33,
      weight: 0.13,
      skin: '#e6b287',
      hair: '#39231e',
      hairStyle: 'curl',
      beard: 'pointed',
      hat: 'none',
      collar: 'ruff',
      outfit: 'velvet',
      colors: schemes('velvet')[0],
      breeches: 'trunk',
    },
  ],
  ned: [7, 1.09, { height: 156, colors: schemes('velvet')[2], hat: 'bonnet', hatColor: '#71322e' }],
  bess: [6, 0.84, { hat: 'coif' }],
  hal: [8, 1.18, { hat: 'bonnet', hatColor: '#755329', outfit: 'jerkin', colors: schemes('jerkin')[1] }],
  kit: [13, 0.93, { height: 182 }],
  anne: [12, 0.87, { colors: schemes('gown')[1] }],
}

// People of the town who have joined (src/town/feelings.js), as they were
// dressed when they were asked.
export function enlist(joined = []) {
  for (const { id, name, skill, rating, spirit, look } of joined) {
    if (players[id]) continue
    players[id] = [null, spirit, look]
    cast.push({ id, name, skill, rating })
  }
}
const ownClothes = (id) => ({ ...roll[players[id][0]], ...players[id][2] })
// `wears` is a costume, or null for their own clothes, and what the scene will put
// on them besides, for which the head or the shoulders are left bare.
function player(id, wears) {
  const actor = dressed(ownClothes(id), wears.costume, wears)
  return Object.assign(performer(id, players[id][1], actor), { key: wears.key, crownAt: actor.crownAt })
}

const { sin, max, hypot, exp } = Math
const grip = new Vector3(), aim = new Vector3(), turned = new Quaternion(), wrist = new Quaternion(), angles = new Euler()
const low = new Set(['down', 'bow', 'dance', 'stamp', 'stumble'])
const quarter = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0))

// The stage plays what staging.js worked out: `load` takes a scene that has
// been directed, and `play` starts one of its lines. A line that follows on
// carries on from where everybody is. Any other line first puts the players
// where that line would find them. `noise(name, x)` is told what can be heard.
export function createStage(container, noise = () => {}) {
  const room = rehearsalRoom(container)
  let pair = [], named = [], plan = null, at = -1
  // Seconds since the stage was made, and the cues still to come.
  let time = 0, queue = [], later = []
  let within = null
  let things = new Map(), furniture = []
  let last, frame = 0, width = 0, height = 0
  let paused = false, disposed = false

  // --- Things
  const wayOf = (id) => (id === 'sheet' ? 'face' : makers[id].way)
  function thing(id) {
    let t = things.get(id)
    if (t) return t
    const mesh = id === 'sheet' ? handbill() : makeThing(id)
    room.place(mesh)
    mesh.visible = false
    // A coat is one shape over an arm and another on a back.
    const cloak = id === 'coat' ? makeThing('cloak') : null
    if (cloak) {
      room.place(cloak)
      cloak.visible = false
    }
    const box = new Box3().setFromObject(mesh)
    things.set(id, (t = { id, mesh, cloak, way: wayOf(id), base: -box.min.y, flame: mesh.getObjectByName('flame'), by: null, k: 1 }))
    return t
  }
  // Who has it now: a hand, a head, a place on the boards, or nobody.
  function have(id, by) {
    const t = thing(id)
    for (const p of pair) {
      for (const d of [-1, 1]) if (p.hands[d] === id) p.hands[d] = null
      if (p.worn === id) p.worn = null
    }
    if (by?.p) {
      if (by.d) by.p.hands[by.d] = id
      else by.p.worn = id
    }
    // Seen to pass from one to the other, if it could be seen before.
    t.k = t.by && by ? 0 : 1
    t.grow = t.by ? 1 : 0.3
    t.from = t.mesh.position.clone()
    t.turn = t.mesh.quaternion.clone()
    t.by = by
  }
  function follow(t, dt, bodies) {
    const { by, mesh } = t
    mesh.visible = !!by && (!by.p || by.p.on)
    if (t.cloak) {
      const back = mesh.visible && by.p && !by.d && by.p
      t.cloak.visible = !!back
      if (back) {
        mesh.visible = false
        const { spine, head } = back.actor
        spine.updateWorldMatrix(true, false)
        spine.getWorldQuaternion(t.cloak.quaternion)
        spine.localToWorld(t.cloak.position.set(0, head.position.y - 0.045, 0))
        // For when it is taken off again.
        mesh.position.copy(t.cloak.position)
        return
      }
    }
    if (!mesh.visible) return
    if (by.at) {
      const flat = t.way === 'hand' || t.way === 'face'
      aim.set(by.at[0], deck + by.at[1] + (flat ? 0.014 : t.base), by.at[2])
      turned.setFromEuler(angles.set(flat ? Math.PI / 2 : 0, 0.5, 0, 'YXZ'))
    } else if (by.d) {
      const { p, d } = by, b = bodies[pair.indexOf(p)]
      const limb = p.actor.limbs.find((l) => l.d === d)
      limb.wrist.updateWorldMatrix(true, false)
      limb.wrist.localToWorld(aim.set(-0.016 * d, -0.083, 0.006))
      const shown = b?.shown || 0
      if (t.way === 'hand') limb.wrist.getWorldQuaternion(turned).multiply(quarter)
      else if (t.way === 'face') {
        const read = b && b.gaze === 'paper' ? 1 : 0
        t.tilt = (t.tilt ?? 0.8) + ((shown ? 0.05 : read ? 0.5 : 0.95) - (t.tilt ?? 0.8)) * (1 - exp(-9 * dt))
        turned.setFromEuler(angles.set(t.tilt, p.yaw, 0, 'YXZ'))
        // Held up, it is turned about for the yard to see.
        if (shown) turned.slerp(wrist.setFromEuler(angles.set(-0.05, Math.PI + 0.3 * p.yaw, 0, 'YXZ')), shown)
      } else {
        const swing = t.way === 'hang' ? 0.07 * sin(time * 5) * Math.min(1, p.v) : 0
        turned.setFromEuler(angles.set(swing - (b?.tip || 0) * 1.05, p.yaw, swing * 0.6, 'YXZ'))
      }
    } else {
      const { p } = by, { head } = p.actor
      head.updateWorldMatrix(true, false)
      head.getWorldQuaternion(turned)
      const { y = 0, z = 0 } = makers[t.id].worn || {}
      aim.set(0, y, z).applyQuaternion(turned).negate()
      head.localToWorld(grip.set(0, p.crownAt, -0.008))
      aim.add(grip)
    }
    if (t.k < 1) {
      t.k = Math.min(1, t.k + dt / 0.22)
      const k = t.k * t.k * (3 - 2 * t.k)
      mesh.position.lerpVectors(t.from, aim, k)
      mesh.quaternion.slerpQuaternions(t.turn, turned, k)
    } else {
      mesh.position.copy(aim)
      mesh.quaternion.copy(turned)
    }
    t.grow = Math.min(1, (t.grow ?? 1) + dt / 0.18)
    mesh.scale.setScalar(t.grow)
    if (t.flame && t.id === 'candle') t.flame.scale.set(1, 1 + 0.13 * sin(time * 17) + 0.09 * sin(time * 41), 1)
  }

  // --- Cues
  const soon = (after, run) => later.push({ at: time + after, run })
  function act(p, other, c) {
    const id = c.thing
    const hand = id ? holding(p, id) || freeHand(p) || 1 : 0
    const a = { act: c.act, t: time, s: c.s, thing: id, hand, at: c.at, pulse: c.pulse }
    p.acts.push(a)
    const both = (name, after = 0, more = {}) => other.on && other.acts.push({ act: name, t: time + after, s: c.s, hand: 0, ...more })
    if (c.out) soon(0.28, () => have(id, { p, d: hand }))
    if (c.act === 'give' && c.to != null) {
      const d = freeHand(other) || 1
      both('take', 0.08, { hand: d })
      soon(c.s * 0.52, () => have(id, { p: other, d }))
    }
    if (c.act === 'take') {
      if (c.from != null) both('give', 0.05, { hand: holding(other, id) })
      soon(c.s * 0.5, () => have(id, { p, d: hand }))
    }
    if (c.act === 'hide') soon(c.s * 0.5, () => have(id, null))
    if (c.act === 'down') soon(c.s * 0.52, () => have(id, { at: c.at }))
    if (c.act === 'wear') soon(c.s * 0.5, () => have(id, { p }))
    if (c.act === 'doff') soon(c.s * 0.45, () => have(id, { p, d: hand }))
    if (c.act === 'whisper') both('attend')
    if (c.act === 'hand' || c.act === 'embrace') both(c.act)
    if (c.act === 'strike') both('start', 0.36, { s: 1.5 })
    // What it sounds like.
    const sound = {
      knock: [0.4, 0.82, 1.24].map((t) => [t, 'knock']), stamp: [[0.42, 'stamp'], [0.85, 'stamp']],
      stumble: [[0.24, 'stumble'], [0.7, 'step']], bow: [[0.4, 'bow']], strike: [[0.42, 'slap']], count: [[0.5, 'coins'], [1.4, 'coins']],
      read: [[0.15, 'page']], start: [[0.12, 'step']], draw: [[0.4, 'blade']], down: [[c.s * 0.52, 'set']],
    }[c.act] || []
    if (['give', 'take', 'show'].includes(c.act)) {
      if (id === 'purse' || id === 'coin') sound.push([0.9, 'coins'])
      if (['letter', 'will', 'book', 'sheet'].includes(id)) sound.push([0.4, 'page'])
      if (id === 'spoon' || id === 'key') sound.push([0.5, 'clink'])
    }
    for (const [t, name] of sound) soon(t, () => noise(name, p.x))
  }
  function fire(c) {
    const p = pair[c.who], other = pair[1 - c.who]
    if (c.does === 'enter') {
      const door = doors[c.way]
      Object.assign(p, { on: true, above: c.way === 'above', way: c.way, x: door.out[0], z: door.out[1], v: 0, sit: 0, kneel: 0, pose: 'stand', seat: null, from: null, stands: false, walk: null, faced: null })
      p.yaw = Math.atan2(door.in[0] - door.out[0], door.in[1] - door.out[1]) || 0
      p.body = {}
      if (p.above) walk(p, [door.out, door.in], 0.9)
      soon(0.25, () => noise(c.way === 'curtain' ? 'cloth' : 'door', p.x))
    } else if (c.does === 'walk' || c.does === 'exit') {
      const exit = c.does === 'exit'
      if (p.pose !== 'stand') p.pose = 'stand'
      p.stands = false
      const to = c.path.at(-1)
      walk(p, c.path, c.speed, {
        exit, way: c.way, face: c.face, watch: c.watch,
        then: () => {
          p.way = null
          // In the doorway, with a leaf held open.
          const door = Object.keys(doors).find((w) => hypot(doors[w].at[0] * 1.012 - to[0], doors[w].at[1] - 0.16 - to[1]) < 0.05)
          if (!exit && door) Object.assign(p, { way: door, stands: true })
          p.ready?.()
          p.ready = null
        },
      })
      if (exit) {
        p.way = c.way
        const left = p.walk.long / c.speed
        soon(max(0.1, left - 1.1), () => noise(c.way === 'curtain' ? 'cloth' : 'door', p.x))
      }
    } else if (c.does === 'pose') {
      const set = () => {
        p.pose = c.pose
        if (c.seat) Object.assign(p, { seat: c.seat, from: [p.x, p.z] })
        if (c.pose === 'kneel') soon(0.75, () => noise('knee', p.x))
      }
      if (p.walk && c.pose !== 'stand') p.ready = set
      else set()
    } else if (c.does === 'act') act(p, other, c)
    else if (c.does === 'say') {
      p.say = { line: { text: beat().text, seconds: c.s }, t: time, s: c.s }
      if (within === p) within = null
    } else if (c.does === 'watch') p.watch = c.at
    else if (c.does === 'within') {
      within = p
      p.within = doors[c.way].at
      p.door = c.way
    } else if (c.does === 'noise') [0, 0.36, 0.72].forEach((t) => soon(t, () => noise('knock', 3)))
  }
  const beat = () => plan?.beats[at] || {}

  // Puts everyone where a line would find them.
  function settle(start) {
    later = []
    queue = []
    within = null
    room.shut()
    for (const t of things.values()) t.by = null
    pair.forEach((p, n) => {
      const s = start[n]
      Object.assign(p, {
        on: s.on, above: !!s.above, x: s.x, z: s.z, v: 0, walk: null, pose: s.pose, sit: +(s.pose === 'sit'), kneel: +(s.pose === 'kneel'),
        seat: null, from: null, watch: s.watch, faced: s.faced ?? null, hands: { [-1]: null, 1: null }, worn: null, acts: [], say: null, body: {}, way: null,
        within: null, stands: false, ready: null,
      })
      if (s.seat) {
        const f = s.seat, raise = f.kind === 'chair' ? 0.06 : 0
        const [x, z] = f.kind === 'bed' ? [s.x, s.z] : [f.x + raise * sin(f.yaw), f.z + raise * Math.cos(f.yaw)]
        Object.assign(p, { seat: [x, z, f.yaw, f.kind], from: [x + 0.5 * sin(f.yaw), z + 0.5 * Math.cos(f.yaw)], yaw: f.yaw })
      }
      s.holds.forEach((id, i) => have(id, { p, d: i ? 1 : -1 }))
      if (s.worn) have(s.worn, { p })
    })
    for (const l of start.laid || []) have(l.thing, { at: l.at })
    // Facing the right way at once.
    for (const [p, q] of [pair, [pair[1], pair[0]]]) {
      if (!p.seat) for (let i = 0; i < 90; i++) move(p, q, time, 0.03)
      const s = start[pair.indexOf(p)]
      if (!p.seat) Object.assign(p, { x: s.x, z: s.z })
    }
    // Let the knees and the cloth come to rest before anybody sees them.
    const [a, b] = pair
    for (let i = 0; i < 14; i++) {
      perform(a, b, (time += 0.03), 0.03)
      perform(b, a, time, 0.03)
    }
  }

  // --- Each frame
  function subjects() {
    const list = [], c = beat()
    let close = 0.45
    for (const p of pair) {
      if (p.on) {
        // Look a little ahead of somebody walking.
        const w = p.walk, end = w && !w.exit ? w.points.at(-1) : null
        const x = end ? p.x + (end[0] - p.x) * 0.5 : p.x, z = end ? p.z + (end[1] - p.z) * 0.5 : p.z
        list.push({ x, z, y: p.above ? gallery : deck, speaks: p === pair[c.speaker], high: p.sit > 0.5 ? 1.45 : 1.82 })
      } else if (p === within) list.push({ x: p.within[0] * 0.94, z: p.within[1], y: deck, high: 1.9 })
    }
    if (!list.length) return [[{ x: -1.9, z: -3, y: deck, high: 2.1 }, { x: 1.9, z: -3, y: deck, high: 2.1 }], 0]
    const [a, b] = pair
    // Nearer for a speech to the yard and for close talk, as long as nobody is
    // walking far, sitting or getting down to the floor.
    const still = !pair.some((p) => p.on && ((p.walk && p.walk.long > 1.4) || p.sit > 0.1 || p.kneel > 0.1 || p.acts.some((q) => low.has(q.act))))
    if (list.length === 1) close = c.say > 4 ? (still ? 1 : 0.6) : 0.45
    else if (a.on && b.on && !a.above && !b.above && hypot(a.x - b.x, a.z - b.z) < 1.8) close = still ? 1 : 0.6
    return [list, close]
  }
  function draw(dt, cut, seen = true) {
    if (!width || !height || !pair.length) return
    // The walk divides by the time that has passed, so there is always some.
    dt = max(dt, 0.001)
    time += dt
    for (const c of queue) c.t -= dt
    while (queue.length && queue[0].t <= 0) fire(queue.shift())
    for (const l of later.filter((l) => l.at <= time)) {
      later.splice(later.indexOf(l), 1)
      l.run()
    }
    const [a, b] = pair
    move(a, b, time, dt)
    move(b, a, time, dt)
    const heard = (p) => noise('step', p.x)
    const bodies = [perform(a, b, time, dt, heard), perform(b, a, time, dt, heard)]
    for (const t of things.values()) follow(t, dt, bodies)
    room.openFor(pair.filter((p) => p.way && (p.on || p.stands)), dt, time)
    const [list, close] = subjects()
    room.follow(list, close, dt, cut)
    if (seen) room.draw(time)
  }
  function run() {
    if (!frame && !disposed && !paused && width && height && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function tick(now) {
    frame = 0
    const elapsed = last === undefined ? 0 : max(0, (now - last) * 0.001)
    // Long gaps are taken in small steps, or feet and doors would jump.
    if (last === undefined || elapsed >= 1 / 62) {
      if (elapsed > 0.5) draw(0.05)
      else {
        const n = Math.max(1, Math.ceil(elapsed / 0.05))
        for (let i = 1; i <= n; i++) draw(elapsed / n, false, i === n)
      }
      last = now
    }
    run()
  }
  function wake() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    last = undefined
    run()
  }
  function refit() {
    room.frame(width, height)
    draw(0, true)
    wake()
  }
  function clear() {
    for (const t of things.values()) {
      removeMesh(t.mesh)
      if (t.cloak) removeMesh(t.cloak)
    }
    for (const f of furniture) removeMesh(f)
    things = new Map()
    furniture = []
  }
  function setCast(ids) {
    if (disposed) return
    named = [0, 1].map((i) => (Object.hasOwn(players, ids?.[i]) ? ids[i] : cast[i].id))
    const next = named.map((id, n) => {
      const costume = costumeFor(plan?.parts[n], { situation: plan?.situation, side: 'ab'[n], female: ownClothes(id).kind === 'woman' })
      const puts = (coat) => !!plan?.beats.some((b) => (b.start[n].worn && (b.start[n].worn === 'coat') === coat) || b.cues.some((c) => c.who === n && c.act === 'wear' && (c.thing === 'coat') === coat))
      const crown = puts(false), coat = puts(true)
      return { costume, crown, coat, key: [id, costume?.id, crown, coat].join() }
    })
    if (pair.length && pair.every(({ key }, i) => key === next[i].key)) return
    const former = pair.slice()
    pair = next.map((wears, i) => {
      const index = former.findIndex((entry) => entry.key === wears.key)
      return index === -1 ? player(named[i], wears) : former.splice(index, 1)[0]
    })
    for (const p of former) removeMesh(p.floor)
    for (const p of pair) {
      p.wayOf = wayOf
      if (!p.floor.parent) room.place(p.floor)
    }
    ease()
    refit()
  }
  // Before the play: the two of them stand talking at the front.
  function ease() {
    at = -1
    const stand = (x, watch) => ({ on: true, x, z: -1.25, pose: 'stand', holds: [], worn: null, watch })
    settle([stand(0.42, 'other'), stand(-0.62, 'other')])
  }
  function load(next, sheet) {
    if (disposed) return
    plan = next
    clear()
    for (const { kind, x, z, yaw } of plan?.set.furniture || []) {
      const mesh = makeFurniture(kind)
      mesh.position.set(x, deck, z)
      mesh.rotation.y = yaw
      room.place(mesh)
      furniture.push(mesh)
    }
    setCast(named)
    if (sheet) for (const b of plan.beats) if (!b.start[1].holds.length) b.start[1].holds = ['sheet']
    ease()
  }

  function resize() {
    if (disposed) return
    const w = container.clientWidth, h = container.clientHeight
    if (width === w && height === h) return
    width = w
    height = h
    refit()
  }
  const observer = new ResizeObserver(resize)
  setCast(cast.slice(0, 2).map((p) => p.id))
  resize()
  observer.observe(container)
  document.addEventListener('visibilitychange', wake)
  return {
    setCast,
    load,
    rest() {
      if (disposed) return
      ease()
      draw(0, true)
    },
    play(i) {
      const next = plan?.beats[i]
      if (disposed || !next) return
      const on = at >= 0 && i === at + 1
      at = i
      if (!on) {
        settle(next.start)
        container.firstElementChild?.animate([{ opacity: 0.1 }, { opacity: 1 }], 320)
      }
      // What the last line left to do is still done, unless this one moves them.
      const moved = new Set(next.cues.filter((c) => ['walk', 'exit', 'pose'].includes(c.does)).map((c) => c.who))
      const left = on ? queue.filter((c) => c.does !== 'watch' && !(c.does === 'pose' && moved.has(c.who))) : []
      queue = [...left, ...next.cues.map((c) => ({ ...c }))].sort((a, b) => a.t - b.t)
      if (!on || paused) draw(0, !on)
    },
    pause(value) {
      if (disposed) return
      paused = !!value
      wake()
    },
    // For looking at the stage from a test.
    peek: () => ({ time, at, pair, things, room, queue }),
    step(seconds) {
      for (let t = 0; t < seconds; t += 1 / 30) draw(1 / 30)
    },
    dispose() {
      if (disposed) return
      disposed = true
      wake()
      observer.disconnect()
      document.removeEventListener('visibilitychange', wake)
      room.dispose()
      disposeProps()
      pair.length = queue.length = later.length = 0
    },
  }
}
