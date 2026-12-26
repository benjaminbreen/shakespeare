// What people and animals let fall when they are knocked or startled. The
// town makes one of these for every place.
//
// Whether a thing goes depends on how hard the knock was, on what was held
// and on the person. What goes is drawn with the same shapes it had in the
// hand (players/carried.js, town/wares.js), falls as a body of its own
// (things/rolling.js), and its owner looks, says a word, stoops and
// gathers it up. Will may pick a piece up and hand it back.
//
// The record of one spill sits on the person as `s.dropped`, and everything
// that draws them reads it: `mask` says which things are not in their hands.
// Nothing here is saved, and nothing costs anything while nothing is loose.
import * as T from 'three'
import { physical } from '../things/physical.js'
import { prepare, rollStep, settled, lowest } from '../things/rolling.js'
import { DT } from '../lab/encounter.js'
import { forWork } from './folk.js'
import { hand } from '../london/loose/hand.js'
import { stir } from '../london/stir.js'
import { measure } from '../players/measure.js'
import { shapes, shapeMaterial, milkMaterial, waterMaterial, setts } from './drop-shapes.js'
import { warm } from '../world/chunks.js'
import { contact } from '../inn.js'
import { hold } from '../lab/performance.js'

const { sin, cos, hypot, min, max, abs, floor, PI } = Math

// Which hands are empty.
export const HAND = 1, AID = 2, WARE = 4, BOOKS = 8, LOAD = 16

// For each thing carried: the force below which it is never let go, the
// chance at a hard knock, and what is said over it. Will walking head-on into
// someone comes to about 0.7, running into them to 1; a shoulder brushed in
// passing is under 0.4.
const odds = {
  basket: [0.58, 1], books: [0.57, 1], bread: [0.6, 0.95], apple: [0.58, 1],
  pail: [0.62, 0.95], ballad: [0.55, 0.9], bowl: [0.58, 0.9], mercer: [0.68, 0.7],
  apothecary: [0.68, 0.7], goldsmith: [0.72, 0.55], book: [0.68, 0.65], lantern: [0.68, 0.7],
  sweep: [0.72, 0.55], carrier: [0.82, 0.4], porter: [0.9, 0.3], bundle: [0.88, 0.25],
  tankard: [0.94, 0.2], knot: [0.98, 0.12], stick: [0.88, 0.22], staff: [0.92, 0.15],
  oar: [0.98, 0.12], bill: [1.08, 0.08],
}
const cries = {
  apple: ['My apples! All over the street!', 'There go my apples.'],
  onion: ['My onions! In the dirt!', 'There go my onions.'],
  egg: ['My eggs! God help me, my eggs!', 'Broken! All that I had to sell.'],
  loaf: ['My bread! Look upon it now!', 'Those loaves are for supper!'],
  fish: ['My fish, in the kennel!', 'Catch them, they are paid for!'],
  books: ['My books! Out of the mire!', 'Have a care, they are none of mine!'],
  book: ['My book!', 'Not in the mire!'],
  pail: ['The milk! All the milk!', 'A whole morning’s milk, gone.'],
  ballad: ['My ballads! Catch them!', 'A penny a sheet, and there they go.'],
  lantern: ['My lantern!', 'There is a horn cracked, I warrant you.'],
  mercer: ['That is silk!', 'My mistress’s silk, on the stones!'],
  goldsmith: ['The cup! If it be bruised…', 'God’s mercy, the cup!'],
  apothecary: ['The physic! Is it whole?', 'That pot is bespoke!'],
  stick: ['My stick.', 'Give an old body room.'],
  other: ['See what you have done now.', 'O, for pity’s sake.'],
}
const thanks = ['God a mercy.', 'I thank you, sir.', 'That is kindly done.', 'God reward you.']
const lost = ['Let the dogs have it.', 'It is marred now.', 'I cannot stay for it.']
// What the neighbours call it, and the food it makes on the ground.
const called = {
  apple: 'a basket of apples', onion: 'a basket of onions', egg: 'a basket of eggs', loaf: 'a basket of loaves',
  fish: 'a basket of fish', books: 'an armful of books', book: 'a book', pail: 'a pail of milk', ballad: 'a sheaf of ballads',
}
const foods = { apple: 'apples', onion: 'onions', egg: 'eggs', loaf: 'bread', fish: 'fish', pail: 'milk' }

const SPILLS = 4, PIECES = 56

// What a person has in their hands just now, as [name, which hands].
export function carried(s) {
  const out = []
  const d = forWork(s.d, s.job, s.carry)
  if (s.carry) out.push(['books', BOOKS])
  else if (s.loaded && s.job !== 'water' && ['bread', 'apple', 'porter', 'carrier', 'mercer', 'goldsmith', 'apothecary', 'sweep', 'ballad'].includes(s.job))
    out.push([s.job, WARE])
  if (d.carry && d.carry !== 'none') out.push([d.carry, d.carry === 'knot' || d.carry === 'tankard' ? LOAD : HAND])
  if (d.aid && d.aid !== 'none') out.push([d.aid, AID])
  return out
}

const chance = (a, b) => {
  const v = sin(a * 127.1 + b * 311.7) * 43758.5453
  return v - floor(v)
}

export function dropField({ group, world, ground, free, swimmable, water = 0, paved = false, effect, seen, figureOf, stackOf }) {
  const { sim } = world
  const loose = [], spills = [], marks = [], queue = []
  let dirty = false, serial = 0, sweepAt = 0
  const draw = shapes(group)
  // The one material all these are drawn with is built with the place.
  warm(group, shapeMaterial(), { cast: true })
  warm(group, milkMaterial())
  warm(group, waterMaterial())
  const shade = contact(group, 1, 1, 0, 96)
  shade.name = 'Shadows under fallen things'
  shade.count = 0
  shade.frustumCulled = shade.matrixAutoUpdate = false
  shade.visible = false
  warm(group, shade.material)

  const off = stir.on((e) => {
    if (queue.length > 11 || e.by === 'drop' || world.will.away) return
    if ((e.kind === 'noise' && e.loud >= 0.65) || e.kind === 'drop') {
      if (hypot(e.x - world.will.x, e.z - world.will.z) > 45) return
      // A thing out of a mouth or a pannier is wanted back by its owner at once.
      if (e.kind === 'drop') e.piece = fall(e)
      else queue.push(e)
    }
  })

  const passable = (x, z, r) => !!swimmable?.(x, z) || free(x, z, r)
  const rand = () => chance(++serial, 7.31)
  const say = (s, lines, k, action = 'scold') => world.speak(s, lines[k % lines.length], 'neighbours', action, 2.4, 7, world.will)

  // One thing let go at a point, with its speed and spin.
  function piece(shape, x, y, z, vx, vy, vz, scale, yaw, extra) {
    if (loose.length >= PIECES && !clearOne()) return null
    const look = draw.get(shape)
    const kind = look.kind
    const type = physical[kind].loose
    const half = [look.half[0] * scale, look.half[1] * scale, look.half[2] * scale]
    const round = type.roll === 'ball'
    const r = round ? max(half[0], half[2]) : max(half[0], half[1], half[2])
    const p = {
      id: 'drop/' + ++serial, kind, type, shape, scale, half, can: look.can, r, h: half[1] * 2,
      mass: 0.004 + 4 * half[0] * half[1] * half[2] * 8, x, z, vx, vz, vy, yaw, ground, x0: x, z0: z,
      water: swimmable ? (x, z) => (swimmable(x, z) ? water : null) : null,
      event: heard, mode: 'air', q: [0, sin(yaw / 2), 0, cos(yaw / 2)], av: [0, 0, 0], age: 0, sounded: -1,
      ...extra,
    }
    prepare(p)
    p.q[0] = 0
    p.q[1] = sin(yaw / 2)
    p.q[2] = 0
    p.q[3] = cos(yaw / 2)
    const base = ground(x, z)
    p.lift = max(0, y - base - (round ? p.r : 0))
    p.y = base + p.lift
    p.pvx = p.vx
    p.pvz = p.vz
    if (!round) {
      p.av[0] = (rand() - 0.5) * 9
      p.av[1] = (rand() - 0.5) * 5
      p.av[2] = (rand() - 0.5) * 9
    }
    p.mx = x
    p.mz = z
    loose.push(p)
    look.take(p)
    dirty = true
    return p
  }
  function remove(p) {
    const i = loose.indexOf(p)
    if (i < 0) return
    p.gone = true
    loose.splice(i, 1)
    draw.get(p.shape).give(p)
    dirty = true
  }
  // Make room: the oldest thing nobody is after and nobody is looking at.
  function clearOne() {
    for (const p of loose) {
      if (p.held || (p.spill && p.spill.s.dropped === p.spill) || seen(p.x, p.z)) continue
      remove(p)
      return true
    }
    return false
  }

  // Flat marks that dry up: milk and broken egg lie on the stones; water
  // only darkens them.
  function mark(shape, x, z, size, life = 40) {
    if (shape === 'milk' || shape === 'water') setts.value = paved ? 1 : 0
    if (shape !== 'ring' && swimmable?.(x, z)) return
    if (marks.length > 13) unmark(0)
    const m = { x, z, y: ground(x, z), size, life, age: 0, shape, yaw: rand() * 6 }
    if (shape !== 'damp') draw.get(shape).take(m)
    marks.push(m)
    dirty = true
  }
  function unmark(i) {
    const [m] = marks.splice(i, 1)
    if (m.shape !== 'damp') draw.get(m.shape).give(m)
    dirty = true
  }

  // What a falling thing does besides fall: noises, spills and breakages.
  function heard(p, kind, amount) {
    if (kind === 'splash') {
      effect('swim', p, min(0.6, 0.15 + amount))
      mark('ring', p.x, p.z, 0.3, 1.4)
      return
    }
    if (kind !== 'bounce') return
    if (p.milk) {
      mark('milk', p.x, p.z, 1, 45)
      mark('damp', p.x, p.z, 0.9, 80)
      p.milk = false
    }
    if (p.wet) {
      mark('damp', p.x, p.z, 1.3, 70)
      p.wet = false
    }
    if (sim.clock - p.sounded < 0.22) return
    p.sounded = sim.clock
    // A round thing reports its weight with the blow, which is next to none.
    effect(p.type.sound || 'wood', p, p.type.roll === 'ball' ? 0.12 : min(0.5, 0.08 + amount * 0.09))
    // A book may land open on its face or its back.
    if (p.opens && amount > 1.6) {
      draw.get(p.shape).give(p)
      p.shape = p.opens
      p.opens = null
      const look = draw.get(p.shape)
      for (let i = 0; i < 3; i++) p.half[i] = look.half[i] * p.scale
      look.take(p)
    }
  }

  // Where the thing is just before it goes: in the hand of the figure, if
  // there is one on show, and otherwise about where a hand would be.
  const at = new T.Vector3()
  const bones = { [HAND]: ['Held', 'Oar'], [AID]: ['Aid'], [LOAD]: ['Load'] }
  function start(s, bit, height) {
    const actor = s.close && figureOf(s)
    if (actor) {
      for (const name of bones[bit] || []) {
        const bone = actor.root.getObjectByName(name)
        if (!bone) continue
        actor.root.updateWorldMatrix(true, true)
        bone.getWorldPosition(at)
        group.worldToLocal(at)
        if (bit === LOAD) at.y += 0.3 * height
        return at
      }
    }
    const side = bit === HAND ? -0.16 : bit === AID ? 0.17 : 0
    const ahead = bit === WARE || bit === BOOKS ? 0.19 : bit === LOAD ? -0.14 : 0.04
    const up = bit === HAND ? 0.34 : bit === AID ? 0.42 : bit === LOAD ? 0.82 : 0.66
    const c = cos(s.angle), n = sin(s.angle)
    return at.set(
      s.x + (side * c + ahead * n) * height,
      ground(s.x, s.z) + up * height,
      s.z + (ahead * c - side * n) * height,
    )
  }

  // What comes out of a carrier's hands, one thing at a time.
  function letGo(spill, what, bit, knock) {
    const { s } = spill
    const height = measure(s.d).height
    const { nx, nz, force, speed } = knock
    const from = start(s, bit, height)
    const x0 = from.x, y0 = from.y, z0 = from.z
    // Thrown by the difference of their speeds, a little more for some.
    const push = min(2.3, 0.25 + 0.34 * speed)
    const one = (shape, spread, scale = height, extra) => {
      const a = rand() * 2 * PI, q = spread * (0.4 + rand())
      let x = x0 + sin(a) * 0.08 * spread, z = z0 + cos(a) * 0.08 * spread
      if (!passable(x, z, 0.05)) {
        x = s.x
        z = s.z
      }
      const p = piece(shape, x, y0 + rand() * 0.06, z,
        (s.vx || 0) * 0.45 + nx * push * (0.5 + 0.6 * rand()) + sin(a) * q,
        0.5 + force * 0.9 + rand() * 0.7,
        (s.vz || 0) * 0.45 + nz * push * (0.5 + 0.6 * rand()) + cos(a) * q,
        scale, s.angle + (spread ? rand() - 0.5 : 0), { spill, bit, ...extra })
      if (p) spill.pieces.push(p)
      return p
    }
    const many = (shape, n, spread, extra) => {
      for (let i = 0; i < n; i++) one(shape, spread, 1, extra)
    }
    const d = s.d
    if (what === 'basket') {
      // What is under the cloth is the seller's trade, or luck.
      const trade = s.street?.kind || s.job
      const fill = trade === 'apples' || trade === 'apple' ? 'apple' : trade === 'bread' ? 'loaf'
        : trade === 'fishwife' || trade === 'oysters' ? 'fish'
          : ['apple', 'onion', 'egg', 'loaf'][floor(chance((d.seed ?? d.slot) % 997, 3.7) * 4)]
      const main = one('basket:' + (d.basketCloth || 'linen'), 0.1, height, { main: true })
      if (main) main.full = fill
      one('cloth', 0.6, 1)
      many(fill, fill === 'loaf' || fill === 'fish' ? 3 : fill === 'egg' ? 6 : 7, 0.9)
      spill.thing = fill
    } else if (what === 'apple' || what === 'bread') {
      one('tray:' + what, 0.1, height, { main: true })
      many(what === 'apple' ? 'apple' : 'loaf', what === 'apple' ? 7 : 4, 0.85)
      spill.thing = what === 'apple' ? 'apple' : 'loaf'
    } else if (what === 'books') {
      for (let i = 0; i < 3; i++) {
        const p = one('book' + i, 0.35 + 0.25 * i, height, { main: i === 0, opens: rand() < 0.4 ? 'open' + i : null })
        if (p) p.lift += i * 0.07 * height
      }
      spill.thing = 'books'
    } else if (what === 'ballad') {
      one('ware:ballad', 0.3, height, { main: true })
      many('sheet', 4, 1)
      spill.thing = 'ballad'
    } else {
      const key = bit === WARE ? 'ware:' + what : bit === AID ? 'aid:' + what : bit === LOAD ? 'load:' + what + (what === 'knot' ? ':' + (Math.round((d.age || 0) + (d.height || 0)) % 3) : '')
        : what === 'oar' ? 'aid:oar' : 'held:' + what + (what === 'bundle' ? ':' + (d.colors?.[2] || '') : '')
      const p = one(key, 0.15, height, { main: true, wet: what === 'tankard', milk: what === 'pail' })
      // A stick only topples from the hand.
      if (p && bit === AID) {
        p.vy *= 0.4
        p.av[0] = nz * 2.5
        p.av[1] = 0
        p.av[2] = -nx * 2.5
      }
      spill.thing ??= what === 'staff' ? 'stick' : what
    }
    spill.what.push(what)
  }

  // A knock or a fright: `nx, nz` the way it pushes, `force` as the bump
  // gives it, `speed` how fast the two came together, `by` who did it.
  function jolt(s, nx, nz, force, speed, by) {
    if (!s?.index || s.away || s.gone || s.busy || s.storey || s.dropped || speed < 1.1) return false
    let firm = (s.firm ? 0.45 : 1) * ((s.d.age || 30) > 58 ? 1.2 : 1)
    let spill = null
    const list = carried(s)
    for (let i = 0; i < list.length; i++) {
      const [what, bit] = list[i]
      const row = odds[what]
      if (!row) continue
      const p = row[1] * min(1, max(0, (force - row[0]) / 0.35)) * firm
      if (chance(s.index + 1.3 * i, (s.serial || 0) + 0.17 * (s.d.seed % 101 || 0)) >= p) continue
      if (!spill) {
        if (spills.filter((q) => q.s.dropped === q).length >= SPILLS) return false
        spill = {
          s, by, t: sim.clock, pieces: [], what: [], thing: null, mask: 0, stoop: 0, peer: 0, cradle: false,
          phase: 'start', cur: null, best: 0, since: 0, held: 0, said: false, thanked: false, plan: false,
          goal: { x: s.x, z: s.z }, face: { x: s.x, z: s.z }, action: 'startle',
        }
      }
      letGo(spill, what, bit, { nx, nz, force, speed })
      spill.mask |= bit
    }
    if (!spill || !spill.pieces.length) return false
    spills.push(spill)
    s.dropped = spill
    spill.face.x = s.x + nx
    spill.face.z = s.z + nz
    const x = s.x, z = s.z, t = sim.clock
    stir.emit({ kind: 'noise', x, z, t, loud: 0.35, r: 10, by: 'drop' })
    if (foods[spill.thing]) stir.emit({ kind: 'spill', x: x + nx * 0.8, z: z + nz * 0.8, t, food: foods[spill.thing], until: t + 40, r: 14, by: 'drop' })
    if (by === 'will') world.deed?.({ what: 'spill', who: s, thing: called[spill.thing] || (spill.thing && 'a ' + spill.thing) })
    return true
  }

  // Something let go by a beast (stir 'drop'): a bone or a fish from the
  // mouth, a few things out of a pannier.
  function fall(e) {
    let first = null
    for (let i = 0; i < e.items.length; i++) {
      // In the sim's own axes, as the other things on the ground are.
      at.set(e.x, e.y, e.z)
      const a = rand() * 2 * PI
      const p = piece(e.items[i], at.x + sin(a) * 0.05 * i, at.y, at.z + cos(a) * 0.05 * i,
        (e.vx || 0) + sin(a) * 0.5, (e.vy ?? 0.8) + rand() * 0.5, (e.vz || 0) + cos(a) * 0.5,
        e.size || 1, e.a || 0, { beast: true })
      first ??= p
    }
    return first
  }

  // ---- Will's hand ----------------------------------------------------------
  const grip = hand({
    // Nothing of the town's own to offer while his hand is empty.
    offer: () => null,
    bodies: () => loose,
    wall: (x, z, r) => !passable(x, z, r),
    toRoot: (v) => group.worldToLocal(v),
    draw: () => (dirty = true),
    lift(p) {
      p.held = true
      p.gone = false
    },
    place(p, x, y, z, vx, vy, vz) {
      const base = ground(x, z)
      p.held = false
      p.x = x
      p.z = z
      p.vx = vx
      p.vz = vz
      p.vy = vy
      p.pvx = vx
      p.pvz = vz
      p.lift = max(0, y - base - (p.type.roll === 'ball' ? p.r : 0))
      p.y = base + p.lift
      p.mode = 'air'
      p.clock = 0
      p.pinned = false
      p.av && (p.av[0] = p.av[1] = p.av[2] = 0)
      dirty = true
    },
    eat: (p) => remove(p),
    bowled: () => {},
    // What Will may do with a piece that belongs to someone near.
    give(p, will) {
      const spill = p.spill, s = spill?.s
      if (!s || s.dropped !== spill || s.away || hypot(s.x - will.x, s.z - will.z) > 2) return null
      return ['Give it back to ' + s.name, (q) => {
        q.held = false
        collect(spill, q)
        spill.since = sim.clock
        if (!spill.thanked) {
          spill.thanked = true
          say(s, thanks, s.index, 'bow')
          world.deed?.({ what: 'returned', who: s, thing: called[spill.thing] || (spill.thing && 'a ' + spill.thing) })
        }
      }]
    },
  })

  // ---- Gathering ------------------------------------------------------------
  // A piece goes back to its owner: into the basket, the arms or the hand.
  function collect(spill, p) {
    p.collected = true
    if (spill.mask & BOOKS && p.bit === BOOKS) {
      // Books ride in the crook of the arms until the last is up.
      p.ride = spill.pieces.filter((q) => q.ride != null).length
      spill.cradle = true
      dirty = true
      return
    }
    if (p.main) spill.mask &= ~p.bit
    if (p.main && p.full) draw.get(p.shape).give(p)
    remove(p)
  }
  // Nobody goes into the river after a thing, or down to the foot of a quay.
  const wanted = (p) => !p.gone && !swimmable?.(p.x, p.z) && abs(ground(p.x, p.z) - ground(p.spill.s.x, p.spill.s.z)) < 0.7 && !p.collected && !p.skip && !p.held && p.mode !== 'sink' && p.mode !== 'float'
  // The vessel or the thing itself first, then whatever is nearest.
  function choose(spill) {
    const { s } = spill
    let best = null, near = 1e9
    for (const p of spill.pieces) {
      if (!wanted(p) || p.kind === 'egg') continue
      const d = hypot(p.x - s.x, p.z - s.z) - (p.main ? 20 : 0)
      if (d < near) {
        near = d
        best = p
      }
    }
    return best
  }
  // Hands full again, or not; what is left lies until nobody is looking.
  function finish(spill, whole) {
    const { s } = spill
    for (let i = spill.pieces.length - 1; i >= 0; i--) {
      const p = spill.pieces[i]
      if (p.ride != null) remove(p)
    }
    spill.cradle = false
    spill.stoop = spill.peer = 0
    spill.plan = false
    if (whole) {
      spill.mask = 0
      spill.phase = 'done'
      if (s.dropped === spill) s.dropped = null
    } else spill.phase = 'gave'
  }
  function tend(spill, dt) {
    const { s } = spill
    const t = sim.clock - spill.t
    if (s.gone || s.away) {
      if (s.dropped === spill) s.dropped = null
      spill.phase = 'done'
      spill.mask = 0
      return
    }
    if (spill.phase === 'gave') {
      // Out of Will's sight they are whole again.
      if (hypot(s.x - world.will.x, s.z - world.will.z) > 22 || (t > 20 && !seen(s.x, s.z))) {
        spill.mask = 0
        s.dropped = null
        spill.phase = 'done'
      }
      return
    }
    const main = spill.pieces.find((p) => p.main && !p.collected && !p.gone)
    const eye = spill.cur || main || spill.pieces[0]
    spill.plan = true
    spill.face.x = eye.x
    spill.face.z = eye.z
    spill.goal.x = s.x
    spill.goal.z = s.z
    if (t < 1.8) {
      // A start, then a long look at it and a word.
      spill.action = t < 0.6 ? 'startle' : 'listen'
      spill.peer = min(1, max(0, (t - 0.45) * 2.4))
      if (t > 0.8 && !spill.said) {
        spill.said = true
        say(s, cries[spill.thing] || cries.other, s.index)
      }
      spill.phase = 'look'
      spill.since = sim.clock
      return
    }
    // Talking with Will, or being bumped again, waits its turn.
    if (s.stay > sim.clock || (s.react && s.clock - s.react.time < 1)) {
      spill.stoop = max(0, spill.stoop - dt * 3)
      spill.since += dt
      spill.t += dt
      return
    }
    // While Will has a piece of theirs they wait for him, if he stays near.
    let waiting = false
    for (const p of spill.pieces) if (p.held) waiting = hypot(p.spill.s.x - world.will.x, p.spill.s.z - world.will.z) < 6
    if (t > 40) return finish(spill, !spill.pieces.some((p) => p.main && !p.collected))
    if (spill.phase !== 'stoop') {
      const p = choose(spill)
      if (p !== spill.cur) {
        spill.cur = p
        spill.best = 1e9
        spill.since = sim.clock
      }
      if (!p) {
        if (spill.stoop > 0) {
          spill.stoop = max(0, spill.stoop - dt * 2.6)
          return
        }
        if (waiting) {
          spill.action = 'listen'
          spill.face.x = world.will.x
          spill.face.z = world.will.z
          return
        }
        const gone = spill.pieces.some((q) => q.main && !q.collected)
        if (gone) say(s, lost, s.index)
        return finish(spill, !gone)
      }
      spill.stoop = max(0, spill.stoop - dt * 2.6)
      spill.phase = 'walk'
      const d = hypot(p.x - s.x, p.z - s.z)
      if (d < 0.66 && p.pinned !== false) {
        spill.phase = 'stoop'
        spill.held = 0
        return
      }
      if (d < spill.best - 0.08) {
        spill.best = d
        spill.since = sim.clock
      } else if (sim.clock - spill.since > 4.5) p.skip = true
      // Stop just short of it, so as to stoop and not to stand on it.
      const k = max(0, d - 0.42) / (d || 1)
      spill.goal.x = s.x + (p.x - s.x) * k
      spill.goal.z = s.z + (p.z - s.z) * k
      spill.action = d > 0.5 ? 'walk' : 'gather'
      spill.peer = 1
      return
    }
    spill.action = 'gather'
    spill.peer = 1
    const p = spill.cur
    if (!p || !wanted(p) || hypot(p.x - s.x, p.z - s.z) > 1.05) {
      spill.phase = 'walk'
      return
    }
    spill.stoop = min(1, spill.stoop + dt * 2.4)
    if (spill.stoop < 1) return
    spill.held += dt
    if (spill.held < 0.45) return
    // All that lies within reach, in one go.
    for (let i = spill.pieces.length - 1; i >= 0; i--) {
      const q = spill.pieces[i]
      if (q === p || (wanted(q) && q.kind !== 'egg' && hypot(q.x - s.x, q.z - s.z) < 0.8)) collect(spill, q)
    }
    spill.phase = 'walk'
    spill.cur = null
  }

  // ---- The step -------------------------------------------------------------
  function move(p) {
    const x = p.x, z = p.z, falling = p.vy
    rollStep(p, DT, still)
    // An egg does not bounce.
    if (p.kind === 'egg' && falling < -1.3 && p.lift <= 0 && p.mode !== 'sink') {
      mark('yolk', p.x, p.z, 1, 70)
      p.gone = true
      effect('bump', p, 0.15)
    }
    p.mx = p.x
    p.mz = p.z
    // A wall, a stall or a post: off it, losing most of the speed.
    if (p.mode !== 'sink' && p.mode !== 'float' && !passable(p.x, p.z, min(p.r, 0.14)) && passable(x, z, min(p.r, 0.14))) {
      const r = min(p.r, 0.14)
      if (passable(x, p.z, r)) {
        p.x = x
        p.vx *= -0.3
      } else if (passable(p.x, z, r)) {
        p.z = z
        p.vz *= -0.3
      } else {
        p.x = x
        p.z = z
        p.vx *= -0.3
        p.vz *= -0.3
      }
      p.pvx = p.vx
      p.pvz = p.vz
      p.y = ground(p.x, p.z) + p.lift
    }
    dirty = true
  }
  function step(dt = DT) {
    if (queue.length) {
      const e = queue.shift()
      for (const s of sim.people) {
        const dx = s.x - e.x, dz = s.z - e.z, d = hypot(dx, dz)
        if (d < 2.2 && d > 0.05) jolt(s, dx / d, dz / d, 0.82, 1.8, e.by === 'will' ? 'will' : 'thing')
      }
    }
    if (!loose.length && !spills.length && !marks.length) return
    const will = world.will
    for (let i = loose.length - 1; i >= 0; i--) {
      const p = loose[i]
      if (p.gone && !p.held) {
        remove(p)
        continue
      }
      p.age += dt
      if (p.held || p.collected) continue
      // Will's feet send the small things on.
      const wx = p.x - will.x, wz = p.z - will.z
      if (will.speed > 0.7 && !will.away && abs(wx) < 0.5 && abs(wz) < 0.5 && hypot(wx, wz) < 0.22 + min(p.r, 0.15) && p.mass < 0.12 && p.age > 0.6) {
        const v = 1.15
        p.vx = will.vx * v + wx
        p.vz = will.vz * v + wz
        p.vy = p.type.roll === 'ball' ? 0 : 0.7
        p.mode = p.type.roll === 'ball' ? 'roll' : 'air'
        p.pinned = false
        p.clock = 0
      }
      // A thing at rest costs nothing.
      if (p.pinned && !p.vx && !p.vz && p.age > 0.3 && settled(p)) continue
      move(p)
    }
    for (let i = spills.length - 1; i >= 0; i--) {
      const spill = spills[i]
      if (spill.s.dropped === spill) tend(spill, dt)
      else if (spill.phase !== 'done') spill.phase = 'done'
      if (spill.cradle) dirty = true
      if (spill.phase === 'done' && !spill.pieces.some((p) => !p.gone)) spills.splice(i, 1)
    }
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i]
      m.age += dt
      if (m.age > m.life) unmark(i)
      else if (m.shape === 'ring' || m.age > m.life * 0.5) dirty = true
    }
    // Every second or so, what is left lying out of sight is swept away.
    if ((sweepAt += dt) > 1) {
      sweepAt = 0
      for (let i = loose.length - 1; i >= 0; i--) {
        const p = loose[i]
        if (p.held || (p.spill && p.spill.s.dropped === p.spill && p.spill.phase !== 'gave')) continue
        const d = hypot(p.x - will.x, p.z - will.z)
        if (d > 32 || (p.age > 18 && d > 9 && !seen(p.x, p.z)) || p.age > 240) remove(p)
      }
    }
  }
  const still = () => {}

  // ---- Drawing --------------------------------------------------------------
  const place = new T.Vector3(), turn = new T.Quaternion(), size = new T.Vector3(), matrix = new T.Matrix4()
  const up = new T.Vector3(0, 1, 0)
  function render() {
    if (!dirty) return
    dirty = false
    let shades = 0
    const under = (x, y, z, yaw, w, d) => {
      if (shades >= 96) return
      place.set(x, y + 0.012, z)
      turn.setFromAxisAngle(up, yaw)
      size.set(w, 1, d)
      shade.setMatrixAt(shades++, matrix.compose(place, turn, size))
    }
    for (const p of loose) {
      const round = p.type.roll === 'ball'
      if (p.held) place.set(p.handX ?? p.x, p.handY ?? p.y, p.handZ ?? p.z)
      else if (p.ride != null) {
        const s = p.spill.s
        const height = measure(s.d).height
        // Where their own stack will be, if they are near enough to have one.
        const stack = s.close && stackOf?.(s)
        if (stack) {
          stack.updateWorldMatrix(true, false)
          stack.getWorldPosition(place)
          group.worldToLocal(place)
          place.y += (0.03 + 0.055 * p.ride) * height
        } else {
          const low = (s.dropped?.stoop || 0) * 0.26
          place.set(s.x + sin(s.angle) * (0.19 + 0.2 * low) * height, ground(s.x, s.z) + (0.63 - low + 0.055 * p.ride) * height, s.z + cos(s.angle) * (0.19 + 0.2 * low) * height)
        }
        turn.setFromAxisAngle(up, s.angle + 0.12 * p.ride)
      } else {
        place.set(p.x, round ? p.y + p.r : p.y, p.z)
        turn.set(p.q[0], p.q[1], p.q[2], p.q[3])
      }
      size.setScalar(p.scale)
      draw.get(p.shape).set(p, matrix.compose(place, turn, size))
      if (p.held || p.ride != null || p.mode === 'sink' || p.mode === 'float') continue
      const floorY = ground(p.x, p.z)
      const high = max(0, place.y - floorY - p.half[1])
      const k = 1 / (1 + high * 1.6)
      const wide = max(0.07, hypot(p.half[0], p.half[2]) * 2) * k
      under(p.x, floorY, p.z, p.yaw, wide, wide)
    }
    for (const m of marks) {
      // A mark dries by drawing in from its edges.
      const gone = max(0, (m.age / m.life - 0.5) * 2)
      const k = m.shape === 'ring' ? m.size * (1 + m.age * 2.4) : m.size * min(1, 0.35 + m.age * 2.6) * (1 - gone * gone)
      if (m.shape === 'damp') {
        under(m.x, m.y, m.z, m.yaw, k, k * 0.8)
        continue
      }
      place.set(m.x, (m.shape === 'ring' ? water : m.y) + 0.007, m.z)
      turn.setFromAxisAngle(up, m.yaw)
      size.set(k, 1, k)
      draw.get(m.shape).set(m, matrix.compose(place, turn, size))
    }
    shade.count = shades
    shade.visible = shades > 0
    shade.instanceMatrix.needsUpdate = true
    draw.flush()
  }

  // ---- The person ------------------------------------------------------------
  // What the town's solver is to do with someone who has dropped something.
  function mind(s, plan) {
    const r = s.dropped
    if (!r.plan || s.stay > sim.clock) return
    plan.goal = r.goal
    plan.facing = r.face
    plan.action = r.action
    plan.pace = min(1.15, s.pace || 1.1)
    plan.crying = false
  }
  // Their arms reach down for it, after all else has posed them.
  const target = new T.Vector3()
  function stoop(f, s) {
    const r = s.dropped
    const p = r?.cur
    if (!r?.stoop || !p) return
    const { actor } = f
    actor.root.updateWorldMatrix(true, true)
    for (const limb of actor.limbs) {
      // The hand that holds something keeps it; the other goes down.
      if (actor.holds[limb.d]) continue
      target.set(p.x + cos(s.angle) * 0.07 * limb.d, p.y + 0.09, p.z - sin(s.angle) * 0.07 * limb.d)
      group.localToWorld(target)
      actor.spine.worldToLocal(target)
      hold(limb, target.x, target.y, target.z, r.stoop * 0.95)
      limb.grasp?.(0.5, 0.2)
    }
  }
  function clear() {
    for (const spill of spills) if (spill.s.dropped === spill) spill.s.dropped = null
    spills.length = 0
    for (let i = loose.length - 1; i >= 0; i--) if (!loose[i].held) remove(loose[i])
    while (marks.length) unmark(0)
    queue.length = 0
    render()
  }
  function debug() {
    return {
      spills: spills.map((q) => ({
        name: q.s.name, what: q.what, thing: q.thing, by: q.by, phase: q.phase, mask: q.mask, stoop: q.stoop,
        owner: q.s.dropped === q,
      })),
      pieces: loose.map((p) => ({
        id: p.id, kind: p.kind, shape: p.shape, x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz,
        // How far its lowest point stands off the ground.
        off: (p.type.roll === 'ball' ? p.y : lowest(p)) - ground(p.x, p.z),
        rest: !!p.pinned, wall: !passable(p.x, p.z, 0.02), held: !!p.held, collected: !!p.collected,
        main: !!p.main, mode: p.mode, owner: p.spill?.s.name ?? null,
      })),
      marks: marks.map((m) => ({ shape: m.shape, x: m.x, z: m.z, age: m.age })),
    }
  }
  function dispose() {
    off()
    clear()
    draw.dispose()
    shade.removeFromParent()
    shade.geometry.dispose()
    shade.material.dispose()
    shade.dispose()
  }
  return { jolt, step, render, mind, stoop, mark, hand: grip, clear, debug, dispose }
}
