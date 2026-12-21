// Places a Londoner of 1593 would know, outside the markets and churchyards:
// Bethlem's gate and yard, a brewhouse with a horse mill by St Katharine's,
// ale-stakes at Holborn and in Southwark, and the Lock, the lazar house at
// the end of Kent Street. See notes/grounds.md for the evidence.
import { colour, note, patch, blot, mound, shade, sides, tub, cord, shed, trestle } from './kit.js'
import { walls } from './fields.js'

const { sin, cos, PI, floor, hypot, atan2, max, min } = Math

const notes = {
  bethlem: note('Hospital', 'Bethlem', 'The hospital of St Mary of Bethlehem, outside Bishopsgate, where the City kept the distracted. Stow describes it as a house for lunatics, given to the City by Henry VIII.'),
  cells: note('Hospital', 'The cells', 'A low range of small chambers, each with one barred light. Visitors came to look and gave money at the gate.'),
  alms: note('Hospital', 'The poor box', 'A box at the gate for alms from passers-by and visitors.'),
  brewhouse: note('Trade', 'A beer brewhouse', 'Stow says that the beer brewers kept their great brewhouses by the river, east of the Tower about St Katharine’s, where water and carriage were near.'),
  mill: note('Trade', 'A horse mill', 'A horse walked round and round in harness, turning a great wheel that drove the stones to grind the malt.'),
  casks: note('Goods', 'Beer barrels', 'Beer went out in barrels by dray and by lighter; a great part of it was shipped abroad.'),
  malt: note('Goods', 'Malt', 'Barley malt, brought down the river from the malting towns, waiting for the mill.'),
  alestake: note('Sign', 'The ale-stake', 'A pole put out over the street with a bush of greenery at its end: the sign that ale was sold within. The City’s ordinances limited how far it might reach.'),
  bench: note('Object', 'The ale bench', 'A bench by the door where drinkers sat in fair weather.'),
  lock: note('Hospital', 'The Lock', 'The lazar house at the far end of Kent Street, one of the lazar houses outside London. By this date it was run with St Bartholomew’s Hospital and took in the poor with the foul disease.'),
  clapper: note('Object', 'The beggar’s box', 'A box on a post by the road, where an inmate with a clapper and dish asked travellers for alms.'),
}

// The nearest road to a point, for facing things on to the street.
function nearest(plan, x, z, reach = 14) {
  let best = null, dist = Infinity
  for (const road of plan.roads) {
    const p = road.points
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i]
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
      if (!l2) continue
      const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l2))
      const px = ax + dx * t, pz = az + dz * t
      const d = hypot(x - px, z - pz) - road.width / 2
      if (d < dist) { dist = d; best = { x: px, z: pz, road, d } }
    }
  }
  return best && best.d < reach ? best : null
}

// A footprint near (x, z) whose +z faces the nearest street.
function facing(g, plan, x, z, w, d, reach = 16, backed = null) {
  plan = { roads: plan.roads.filter((q) => q.points.some(([px, pz]) => hypot(px - x, pz - z) < reach + 160)) }
  for (let ring = 0; ring <= reach; ring += 2)
    for (let t = 0; t < 2 * PI; t += ring ? 2 / ring : 7) {
      const px = x + ring * cos(t), pz = z + ring * sin(t)
      const near = nearest(plan, px, pz, 6)
      if (!near) continue
      const f = { x: px, z: pz, a: atan2(near.x - px, near.z - pz), w, d }
      // An ale bench stands before a house: something solid behind it.
      if (backed && ![2.5, 4, 5.5].some((k) => backed(px - sin(f.a) * k, pz - cos(f.a) * k, 0.3))) continue
      if (g.fits(f, 0.25, 0.4)) return f
    }
  return null
}

export function plan(g, add, context) {
  const { plan, bank } = context
  // Ale-stakes and their benches by the road.
  const stakes = bank
    ? [['Kent Street', 0.35], ['Blackman Street', 0.3], ['Long Lane', 0.2], ['Long Southwark', 0.85], ['Kent Street', 0.7]]
    : [[null, 173, -449], [null, 163, -561], [null, 150, -700]]
  let n = 0
  for (const [road, x0, z0] of stakes) {
    let x = x0, z = z0
    if (road) {
      const p = plan.roads.find((r) => r.name === road)?.points
      if (!p) continue
      ;[x, z] = p[floor(p.length * x0)]
    }
    const f = facing(g, plan, x, z, 3.4, 2.2, 18, context.solid)
    if (!f) continue
    g.take(f, 0.5)
    add({
      ...f, id: 'alestake-' + n++, name: 'An alehouse bench', kind: 'alestake', range: 90, build: alestake,
      solid: [{ x: f.x, z: f.z, a: f.a, w: 1.3, d: 0.6, off: [0.6, -0.5] }, { x: f.x, z: f.z, a: f.a, w: 0.5, d: 0.5, off: [-1.3, -0.6] }],
      spots: [{ kind: 'alehouse', x: f.x, z: f.z, a: f.a, r: 2 }],
    })
  }
  if (bank) {
    // The Lock, at the far end of Kent Street.
    const p = plan.roads.find((r) => r.name === 'Kent Street')?.points
    const end = p?.[p.length - 1]
    const f = end && facing(g, plan, end[0], end[1], 13, 10, 30)
    if (f) {
      g.take(f, 0.8)
      add({
        ...f, id: 'lock', name: 'The Lock', kind: 'hospital', range: 140, build: lock, door: true,
        solid: [...walls(f, 2.2), { x: f.x, z: f.z, a: f.a, w: 8, d: 4.2, off: [0, -f.d / 2 + 2.6], top: 6 }],
        spots: [{ kind: 'hospital', lazar: true, x: f.x, z: f.z, a: f.a, r: max(f.w, f.d) / 2 }],
      })
    }
    return
  }
  // Bethlem, beside the New Churchyard outside Bishopsgate.
  {
    const f = g.seek({ x: 214, z: 96, a: 0, w: 15, d: 11 }, { reach: 24, shrink: [1, 0.85, 0.7], turns: [0, PI / 2, PI, -PI / 2] })
    if (f) {
      g.take(f, 0.8)
      add({
        ...f, id: 'bethlem', name: 'Bethlem', kind: 'hospital', range: 150, build: bethlem, door: true,
        solid: [...walls(f, 2.6), { x: f.x, z: f.z, a: f.a, w: f.w - 1, d: 3.6, off: [0, -f.d / 2 + 2.1], top: 5 }, ...sides.map((e) => ({ x: f.x, z: f.z, a: f.a, w: 1.2, d: 1.6, off: [e * 1.9, f.d / 2], top: 6 }))],
        cover: [{ x: f.x, z: f.z, a: f.a, w: 5, d: 1.8, off: [0, f.d / 2], top: 6 }],
        spots: [{ kind: 'hospital', bethlem: true, x: f.x, z: f.z + 1, a: f.a, r: max(f.w, f.d) / 2 }],
      })
    }
  }
  // A brewhouse with its horse mill, by the river at St Katharine's.
  {
    const f = g.seek({ x: -205, z: 420, a: 0, w: 18, d: 14 }, { reach: 30, shrink: [1, 0.85], turns: [0, PI / 2] })
    if (f) {
      g.take(f, 0.8)
      const mill = { u: f.w / 2 - 5, v: 1.5 }
      const at = (u, v) => [f.x + u * cos(f.a) + v * sin(f.a), f.z - u * sin(f.a) + v * cos(f.a)]
      const [mx, mz] = at(mill.u, mill.v)
      add({
        ...f, id: 'brewhouse', name: 'A beer brewhouse', kind: 'brewhouse', range: 160, build: brewhouse, mill,
        solid: [
          { x: f.x, z: f.z, a: f.a, w: 9.4, d: 6.4, off: [-f.w / 2 + 5, -f.d / 2 + 3.4], top: 7.5 },
          { x: f.x, z: f.z, a: f.a, w: 3.4, d: 3.4, off: [mill.u, mill.v], top: 6 },
          { x: f.x, z: f.z, a: f.a, w: 3.2, d: 1.4, off: [-f.w / 2 + 3, f.d / 2 - 1.6] },
          { x: f.x, z: f.z, a: f.a, w: 2.2, d: 2.2, off: [-2, f.d / 2 - 2.5] },
        ],
        spots: [
          { kind: 'brewhouse', x: f.x, z: f.z, a: f.a, r: max(f.w, f.d) / 2 },
          // The ring a mill horse walks, for whoever brings one.
          { kind: 'horsemill', x: mx, z: mz, a: f.a, r: 3.6, walk: 3 },
        ],
      })
    }
  }
}

// --- Building -------------------------------------------------------------

function* alestake(S, r) {
  const b = S.b, y = S.y(0, 0)
  // The stake leans out over the street with the bush tied at its end.
  b.rod([-1.3, y, -0.6], [-1.3, y + 3.2, -0.1], 0.07, colour.oakGrey, 6)
  b.rod([-1.3, y + 3.0, -0.2], [-1.3, y + 3.3, 1.6], 0.05, colour.oakGrey, 5)
  for (let k = 0; k < 7; k++) b.oval(-1.3 + (r() - 0.5) * 0.5, y + 2.95 + (r() - 0.5) * 0.5, 1.75 + (r() - 0.5) * 0.6, 0.4 + r() * 0.2, 0.38, 0.4 + r() * 0.2, shade(k % 2 ? 0x5e6a34 : 0x7a6a3a, 0.8 + 0.35 * r()), [r(), r() * 3, 0])
  b.rod([-1.3, y + 3.3, 1.6], [-1.3, y + 2.5, 1.7], 0.015, colour.hemp, 3)
  // A bench and a cask on a stand, pots and a jug on the board.
  const top = trestle(S, 0.6, -0.5, 0, 1.3, 0.55, 0.72, 0x8a6a48)
  b.box(0.6, y + 0.42, 0.15, 1.5, 0.06, 0.3, 0x8a6a48, null, 'wood')
  for (const x of [0, 1.2]) b.box(x, y + 0.2, 0.15, 0.08, 0.4, 0.26, colour.oakGrey, null, 'wood')
  b.cyl(0.3, top + 0.07, -0.5, 0.05, 0.06, 0.14, 0x9a9890, 8)
  b.cyl(0.85, top + 0.1, -0.45, 0.06, 0.09, 0.2, 0x7a5a3a, 8)
  tub(S, 1.6, y + 0.35, -0.7, 0.24, 0.5, 0x6e5136)
  b.box(1.6, y + 0.17, -0.7, 0.5, 0.35, 0.5, colour.oakGrey, null, 'wood')
  blot(S, 0.4, 0.4, 1.6, 1.0, 0x6b5a42, 0.016, r, 10)
  S.mark(-1.3, y + 3.1, 1.6, 0.7, notes.alestake, 1)
  S.mark(0.6, y + 0.5, 0.15, 0.8, notes.bench)
  yield
}

function* bethlem(S, r) {
  const { s } = S
  const w = s.w / 2, d = s.d / 2
  patch(S, -w, w, -d, d, colour.trodden, 0.013, 3, 'ground', 0.2)
  blot(S, 0, d - 3, 1.6, 2.6, 0x8a7a58, 0.02, r, 10)
  yield
  // A brick wall round the yard, a gatehouse with a room over the arch.
  for (const [p, q] of [[[-w, -d], [w, -d]], [[-w, -d], [-w, d]], [[w, -d], [w, d]], [[-w, d], [-1.3, d]], [[1.3, d], [w, d]]]) {
    const len = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, Math.ceil(len / 2.4)), along = p[0] === q[0]
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, u = p[0] + (q[0] - p[0]) * t, v = p[1] + (q[1] - p[1]) * t
      S.b.box(u, S.y(u, v) + 1.2, v, along ? 0.4 : len / n + 0.02, 2.4, along ? len / n + 0.02 : 0.4, colour.brick, null, 'brick')
    }
  }
  const yg = S.y(0, d)
  S.b.local(0, yg, d, 0, () => {
    for (const x of [-1.9, 1.9]) S.b.box(x, 2.3, 0, 1.2, 4.6, 1.6, 0xa9a08c, null, 'stone')
    S.b.box(0, 3.85, 0, 2.6, 1.5, 1.6, 0xd9ccb0, null, 'plaster')
    for (const x of [-0.6, 0.6]) S.b.box(x, 3.9, 0.82, 0.5, 0.6, 0.04, 0x8a9a96, null, 'lattice')
    for (const e of sides) S.b.face([-2.6, 4.6, e * 0.95], [2.6, 4.6, e * 0.95], [2.6, 5.8, 0], [-2.6, 5.8, 0], colour.tile, 'tiles', [2.4, 0.8])
    for (const e of sides) S.b.face([e * 2.5, 4.6, -0.8], [e * 2.5, 4.6, 0.8], [e * 2.5, 5.75, 0], [e * 2.5, 5.75, 0], 0xd9ccb0, 'plaster')
    // A painted board over the arch and the poor box by the gate.
    S.b.box(0, 2.95, 0.83, 1.6, 0.36, 0.05, 0x2f3d2c, null, 'wood')
    S.b.box(0, 2.95, 0.86, 1.2, 0.08, 0.02, 0xd9b14a, null, 'base')
    S.b.box(2.9, 0.6, 1.1, 0.14, 1.2, 0.14, colour.oakGrey, null, 'wood')
    S.b.box(2.9, 1.3, 1.1, 0.32, 0.3, 0.28, 0x5e4632, null, 'wood')
  })
  S.mark(0, yg + 3, d, 1.6, notes.bethlem, 1.5)
  S.mark(2.9, yg + 1.3, d + 1.1, 0.4, notes.alms)
  yield
  // The cells: a low plastered range along the back wall, a door and a
  // barred light to each, and a pentice over the doors.
  const yb = S.y(0, -d + 2.1)
  S.b.local(0, yb, -d + 2.1, 0, () => {
    const L = s.w - 1
    S.b.box(0, 1.5, -0.4, L, 3.0, 2.8, 0xd9ccb0, null, 'plaster')
    for (const e of sides) S.b.face([-L / 2 - 0.2, 2.9, e * 1.8 - 0.4], [L / 2 + 0.2, 2.9, e * 1.8 - 0.4], [L / 2 + 0.2, 4.0, -0.4], [-L / 2 - 0.2, 4.0, -0.4], colour.tile, 'tiles', [L / 2.33, 1])
    for (let x = -L / 2 + 1; x < L / 2 - 0.5; x += 1.8) {
      S.b.box(x, 0.95, 1.01, 0.75, 1.8, 0.05, 0x3a2c20, null, 'wood')
      S.b.box(x + 0.75, 1.9, 1.01, 0.4, 0.35, 0.04, 0x1e1914, null, 'base')
      for (const t of [-0.1, 0.05]) S.b.box(x + 0.75 + t, 1.9, 1.04, 0.03, 0.4, 0.03, colour.iron, null, 'base')
    }
    S.b.box(0, 0.12, 1.1, L, 0.24, 0.1, 0x8a7d68, null, 'stone')
  })
  S.mark(0, yb + 2, -d + 3.5, 2, notes.cells, 1)
  // A well, a bench and a bucket.
  const wu = w - 2, wv = 0.5, yw = S.y(wu, wv)
  S.b.cyl(wu, yw + 0.4, wv, 0.6, 0.62, 0.8, 0xa59b88, 10, null, 'stone')
  S.b.cyl(wu, yw + 0.81, wv, 0.5, 0.5, 0.02, colour.water, 10)
  for (const e of sides) S.b.box(wu + e * 0.6, yw + 1.1, wv, 0.1, 1.4, 0.1, colour.oakGrey, null, 'wood')
  S.b.rod([wu - 0.65, yw + 1.75, wv], [wu + 0.65, yw + 1.75, wv], 0.06, colour.oakGrey, 6)
  tub(S, wu + 0.9, yw, wv + 0.7, 0.18, 0.28)
  S.b.box(-w + 1.5, S.y(-w + 1.5, 1) + 0.42, 1, 0.35, 0.06, 2.4, 0x8a6a48, null, 'wood')
  yield
}

function* brewhouse(S, r) {
  const { s } = S
  const w = s.w / 2, d = s.d / 2
  patch(S, -w, w, -d, d, 0x8a7a5a, 0.013, 3, 'ground', 0.25)
  yield
  // The brewhouse: a long timber house with a louvre in the roof for the steam.
  const bu = -w + 5, bv = -d + 3.4
  shed(S, bu, bv, 0, 9, 6, 4.2, { wall: 0x7a6650, door: true })
  const yb = S.y(bu, bv)
  S.b.local(bu, yb, bv, 0, () => {
    S.b.box(0, 7.2, 0, 1.4, 0.9, 1.4, 0x5e4c3a, null, 'wood')
    for (const e of sides) S.b.face([-0.9, 7.6, e * 0.9], [0.9, 7.6, e * 0.9], [0.9, 8.2, 0], [-0.9, 8.2, 0], colour.tile, 'tiles', [1, 0.5])
    // A brick chimney from the copper.
    S.b.box(3.6, 5.6, -1.6, 0.9, 3.2, 0.9, colour.brick, null, 'brick')
  })
  S.mark(bu, yb + 3, bv + 3, 3, notes.brewhouse, 2)
  yield
  // The horse mill: a post and wheel under a conical roof on four posts,
  // the sweep reaching out over the trodden ring.
  const { u, v } = s.mill, ym = S.y(u, v)
  blot(S, u, v, 3.9, 3.9, 0x6b5a42, 0.02, r, 16)
  blot(S, u, v, 2.2, 2.2, 0x8a7a5a, 0.024, r, 12)
  S.b.local(u, ym, v, 0, () => {
    S.b.cyl(0, 1.6, 0, 0.18, 0.2, 3.2, 0x6a5038, 8, null, 'wood')
    S.b.cyl(0, 2.2, 0, 1.2, 1.2, 0.18, 0x7a5e44, 12, null, 'wood')
    for (let k = 0; k < 12; k++) {
      const t = (k / 12) * 2 * PI
      S.b.box(1.2 * cos(t), 2.32, 1.2 * sin(t), 0.08, 0.1, 0.12, 0x5e4632, [0, -t, 0], 'wood')
    }
    S.b.rod([0, 1.0, 0], [3.0, 0.95, 0], 0.07, 0x6a5038, 6)
    S.b.rod([2.9, 0.95, 0], [3.0, 0.7, 0.1], 0.03, colour.iron, 4)
    // The stones in their case and the hopper above.
    S.b.cyl(0.9, 0.45, -1.1, 0.6, 0.62, 0.5, 0x5e4c3a, 10, null, 'wood')
    S.b.cyl(0.9, 0.95, -1.1, 0.12, 0.42, 0.5, 0x7a5e44, 4, [0, PI / 4, 0], 'wood')
    for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) S.b.box(x, 1.7, z, 0.16, 3.4, 0.16, colour.oakGrey, null, 'wood')
    S.b.cyl(0, 4.0, 0, 0.1, 2.6, 1.3, colour.tile, 8, [0, PI / 8, 0], 'tiles')
  })
  S.mark(u, ym + 2, v, 1.6, notes.mill, 1)
  yield
  // Casks stacked by the gate, malt in sacks, a dray.
  const cu = -w + 3, cv = d - 1.6
  for (let i = 0; i < 5; i++) {
    const x = cu - 1.2 + (i % 3) * 0.8 + (i > 2 ? 0.4 : 0), y = S.y(cu, cv) + 0.3 + (i > 2 ? 0.58 : 0)
    S.b.cyl(x, y, cv, 0.28, 0.28, 0.66, 0x6e5136, 10, [PI / 2, 0, 0], 'wood')
    for (const k of [-0.22, 0.22]) S.b.cyl(x, y, cv + k, 0.3, 0.3, 0.04, colour.iron, 10, [PI / 2, 0, 0])
  }
  S.mark(cu, S.y(cu, cv) + 0.6, cv, 1.4, notes.casks)
  const su = -2, sv = d - 2.5
  for (let i = 0; i < 5; i++) {
    const x = su - 0.7 + (i % 3) * 0.6, z = sv - 0.4 + floor(i / 3) * 0.7, y = S.y(x, z)
    S.b.cyl(x, y + 0.32, z, 0.24, 0.27, 0.64, shade(0xb39a70, 0.9 + 0.15 * r()), 8, [0, r(), 0], 'cloth')
    S.b.cyl(x, y + 0.7, z, 0.07, 0.22, 0.14, shade(0xb39a70, 0.9), 6, null, 'cloth')
  }
  mound(S, su + 1.5, sv - 1.6, 1.8, 0.5, 1.4, 0xb08a4a, 0.3, 'straw')
  S.mark(su, S.y(su, sv) + 0.6, sv, 1.2, notes.malt)
  yield
}

function* lock(S, r) {
  const { s } = S
  const w = s.w / 2, d = s.d / 2
  patch(S, -w, w, -d, d, colour.turf, 0.013, 3, 'ground', 0.2)
  blot(S, 0, d - 2.5, 1.2, 2.4, colour.trodden, 0.02, r, 10)
  yield
  // A ragstone wall and gate.
  for (const [p, q] of [[[-w, -d], [w, -d]], [[-w, -d], [-w, d]], [[w, -d], [w, d]], [[-w, d], [-1.1, d]], [[1.1, d], [w, d]]]) {
    const len = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, Math.ceil(len / 2.4)), along = p[0] === q[0]
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, u = p[0] + (q[0] - p[0]) * t, v = p[1] + (q[1] - p[1]) * t
      S.b.box(u, S.y(u, v) + 0.8, v, along ? 0.45 : len / n + 0.02, 1.6, along ? len / n + 0.02 : 0.45, 0xa59b88, null, 'stone')
    }
  }
  // The house: a small hall with a bell-cote at the gable, its chapel end.
  const hv = -d + 2.6, yh = S.y(0, hv)
  shed(S, 0, hv, 0, 8, 4.2, 3.2, { wall: 0xb9ad98, door: true })
  S.b.local(0, yh, hv, 0, () => {
    // An open bell-cote on the gable: two piers, a bell between, a cap.
    for (const z of [-0.36, 0.36]) S.b.box(-4.0, 5.05, z, 0.3, 1.1, 0.18, 0xb9ad98, null, 'stone')
    S.b.box(-4.0, 4.55, 0, 0.3, 0.12, 0.9, 0xb9ad98, null, 'stone')
    for (const e of sides) S.b.face([-4.2, 5.6, e * 0.5], [-3.8, 5.6, e * 0.5], [-3.8, 6.0, 0], [-4.2, 6.0, 0], colour.tile, 'tiles', [0.4, 0.4])
    S.b.cyl(-4.0, 5.05, 0, 0.07, 0.17, 0.26, 0x7a6a40, 8)
    S.b.rod([-4.0, 5.2, 0], [-4.0, 5.6, 0], 0.015, colour.iron, 3)
    for (const x of [-2.2, 2.2]) S.b.box(x, 1.8, 2.12, 0.6, 0.8, 0.04, 0x8a9a96, null, 'lattice')
  })
  S.mark(0, yh + 2.5, hv + 2.2, 3, notes.lock, 1.5)
  yield
  // Beds of herbs, a bench, and the box on its post by the road.
  for (const e of sides) patch(S, e * (w - 2.2) - 1.3, e * (w - 2.2) + 1.3, 0.5, d - 1.5, 0x5e4f3a, 0.02, 1.5, 'ground', 0.2)
  for (let k = 0; k < 10; k++) {
    const e = k % 2 ? 1 : -1, u = e * (w - 2.2) + (r() - 0.5) * 2, v = 0.8 + r() * (d - 2.6)
    S.b.oval(u, S.y(u, v) + 0.12, v, 0.3, 0.22, 0.3, shade(0x5f7d36, 0.8 + 0.4 * r()), [0, r() * 3, 0])
  }
  const pu = 2.2, pv = d + 0.45, yp = S.y(pu, pv)
  S.b.box(pu, yp + 0.6, pv, 0.14, 1.2, 0.14, colour.oakGrey, null, 'wood')
  S.b.box(pu, yp + 1.3, pv, 0.34, 0.26, 0.26, 0x5e4632, null, 'wood')
  S.b.box(pu + 0.1, yp + 1.2, pv + 0.17, 0.08, 0.2, 0.03, 0x8a6a48, [0, 0, 0.4], 'base')
  S.mark(pu, yp + 1.3, pv, 0.4, notes.clapper)
  yield
}
