// The foot of the hill and the river front: St Benet's and St Peter's,
// Huntington House and Scrope's Inn either side of the wharf, the river wall
// and the common stair, and Baynard's Castle. Each keeps the plan and the
// solid of the blockout's mass. See "How the buildings look" in Route.md.
import { fall, stair, wharfEdge, axis, fronts, water } from './plan.js'
import { tone, hall, facade, hole, opening, pierced, buttress, course, plinth, parapet, quad, plane, kentish, oriel, framing, chimney, both } from './kit.js'
import { landings, landingHalf, bridgeZ, bridgeHalf, shoreHeight } from '../bridge/plan.js'
import { tint } from '../players/geometry.js'
import { rng } from '../motion.js'
import { wall, foreshore, dressing, mix } from './riverwall.js'
const { PI, max, min, floor, sin, cos } = Math

// St Benet's at the corner of the hill and Thames Street (Stow). Its form
// before the Fire is not recorded. A ragstone church of the common City
// kind: a nave with a great east window on the hill, a lower south aisle on
// Thames Street, and a tower on the corner of the two streets.
export function stBenet(b, solid) {
  const x0 = -233.8,
    x1 = -219.2,
    z0 = -216,
    z1 = fronts.hillWest
  const t = 5.4
  const rag = { wall: tone.rag, skin: 'stone', quoins: tone.dressing, plinth: tone.rag }
  hall(b, [x0 + t, x1, z0, z1], 8.6, {
    ...rag,
    ridge: 'z',
    roof: { c: tone.lead, skin: 'plaster', pitch: 0.55, ends: 'coped', eave: 0.2 },
    faces: {
      e: (f) => [{ u: f.len / 2, y: f.floor + 2.4, w: 4.2, h: 5.4, lights: 5, head: 'point', label: true, depth: 0.5 }],
      n: (f) => [0.3, 0.7].map((k) => ({ u: f.len * k, y: f.floor + 2.8, w: 2.2, h: 3.6, lights: 3, head: 'point', label: true })),
    },
    dress: (side, f) => {
      if (side === 'e') for (const u of [0.4, f.len - 0.4]) buttress(b, u, 6.4, 0.8, 0.9, tone.rag)
      if (side === 'n') for (const k of [0, 0.5, 1]) buttress(b, f.len * k, 6, 0.7, 0.8, tone.rag)
    },
  })
  hall(b, [x0, x0 + t, z0, z1 - t], 5.8, {
    ...rag,
    ridge: 'z',
    roof: { c: tone.lead, skin: 'plaster', pitch: 0.3, ends: 'coped', eave: 0.2 },
    faces: {
      s: (f) => [
        { u: f.len * 0.25, y: f.floor + 1.8, w: 2.2, h: 3.1, lights: 3, head: 'four', label: true },
        { u: f.len * 0.58, y: f.ground(f.len * 0.58) + 0.02, w: 1.3, h: 2.7, head: 'point', fill: 'door', label: true, depth: 0.5 },
        { u: f.len * 0.85, y: f.floor + 1.8, w: 2.2, h: 3.1, lights: 3, head: 'four', label: true },
      ],
    },
    dress: (side, f) => {
      if (side === 's') {
        for (const k of [0.42, 0.72]) buttress(b, f.len * k, 4.6, 0.6, 0.7, tone.rag)
        course(b, 0, f.len, f.top + 0.05, tone.dressing, 0.2, 0.18)
      }
    },
  })
  kentish(b, x0 + t / 2, z1 - t / 2, t, 18, { c: tone.rag, turret: 'nw', windows: ['s', 'e'], door: 's' })
  solid([x0, x1, z0, z1])
}

// St Peter's, Paul's Wharf, where Peter's Hill meets Thames Street, seen
// along the street. Excavation found chalk walls (Schofield, no. 100); its
// form above ground is not recorded. A small church and a low tower under a
// lead cap.
export function stPeter(b, solid) {
  const x0 = -233.6,
    x1 = -224,
    t = 4.8
  const chalk = 0xeee6d2
  hall(b, [x0, x1, -153 + t, -134], 7.5, {
    wall: chalk,
    skin: 'stone',
    quoins: tone.dressing,
    ridge: 'z',
    roof: { c: tone.oldTile, pitch: 0.85, ends: 'coped' },
    faces: {
      s: (f) => [
        { u: f.len * 0.3, y: f.floor + 2.2, w: 1.9, h: 3.2, lights: 2, head: 'point', label: true },
        { u: f.len * 0.72, y: f.floor + 2.2, w: 1.9, h: 3.2, lights: 2, head: 'point', label: true },
      ],
    },
    dress: (side, f) => {
      if (side === 's') buttress(b, f.len * 0.5, 5.5, 0.6, 0.7, tone.rag)
    },
  })
  const top = kentish(b, x0 + t / 2, -153 + t / 2, t, 15.5, { c: chalk, turret: 'ne', windows: ['s', 'w'], crown: 'plain', inset: 0.6 })
  const cx = x0 + t / 2,
    cz = -153 + t / 2,
    h = t / 2 - 0.25
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    const c = [cos(a) - sin(a), sin(a) + cos(a)],
      d = [cos(a + PI / 2) - sin(a + PI / 2), sin(a + PI / 2) + cos(a + PI / 2)]
    b.face([cx + d[0] * h, top + 0.9, cz + d[1] * h], [cx + c[0] * h, top + 0.9, cz + c[1] * h], [cx, top + 3.6, cz], [cx, top + 3.6, cz], tone.lead, 'plaster')
  }
  b.beam([cx, top + 3.5, cz], [cx, top + 4.6, cz], 0.05, 0.05, tone.iron, 'metal')
  b.box(cx, top + 4.4, cz, 0.6, 0.18, 0.03, tone.iron, null, 'metal')
  solid([x0, x1, -153, -134])
}

// Huntington House on the east side of the wharf (Stow). Its form is not
// recorded. A brick front range on the landing with a timber oriel over the
// door, and a timber-framed back range with its gables to Thames Street and
// the river.
export function huntington(b, solid) {
  const plan = [wharfEdge, fronts.thames[0], -184, -162]
  hall(b, [wharfEdge, fronts.thames[0], -184, -176], 10.2, {
    wall: tone.brick,
    skin: 'brick',
    quoins: tone.dressing,
    plinth: tone.rag,
    ridge: 'x',
    roof: { c: tone.tile, pitch: 0.95 },
    faces: {
      w: (f) => {
        const out = []
        for (const k of [0.14, 0.36, 0.64, 0.86]) {
          out.push({ u: f.len * k, y: f.floor + 1.4, w: 1.6, h: 1.6, lights: 3, label: true })
          if (k !== 0.36) out.push({ u: f.len * k, y: f.floor + 5.0, w: 1.6, h: 1.8, lights: 3, label: true })
        }
        out.push({ u: f.len * 0.5, y: f.ground(f.len * 0.5) + 0.02, w: 1.5, h: 2.7, head: 'four', fill: 'door', label: true, depth: 0.45 })
        return out.filter((o) => !(o.y < f.floor + 2 && o.y > f.floor + 1 && Math.abs(o.u - f.len * 0.5) < 2))
      },
    },
    dress: (side, f) => {
      if (side !== 'w') return
      course(b, 0, f.len, f.floor + 3.9, tone.dressing, 0.16, 0.12)
      oriel(b, f.len * 0.43, f.floor + 4.6, 2.6, 2.4, 0.75)
    },
    chimneys: [[-246, -177, 1.3]],
  })
  hall(b, [wharfEdge, fronts.thames[0], -176, -162], 9.4, {
    wall: tone.lime,
    skin: 'plaster',
    base: 0.7,
    plinth: tone.brick,
    ridge: 'z',
    roof: { c: tone.oldTile, pitch: 1.05 },
    faces: {
      s: (f) => [0.3, 0.7].flatMap((k) => [
        { u: f.len * k, y: f.floor + 1.5, w: 2.0, h: 1.4, lights: 4, timber: true, dress: tone.oak, skin: 'wood', depth: 0.16 },
        { u: f.len * k, y: f.floor + 5.0, w: 2.0, h: 1.4, lights: 4, timber: true, dress: tone.oak, skin: 'wood', depth: 0.16 },
      ]),
      n: (f) => [0.3, 0.7].flatMap((k) => [{ u: f.len * k, y: f.floor + 5.0, w: 1.6, h: 1.4, lights: 3, timber: true, dress: tone.oak, skin: 'wood', depth: 0.16 }]),
    },
    dress: (side, f) => {
      if (side === 's' || side === 'n') framing(b, 0, f.len, f.floor + 0.7, f.top - 0.05, { storeys: [f.floor + 3.6, f.floor + 6.8], holes: f.holes, studs: 0.7 })
    },
    chimneys: [[-250, -165, 1.1]],
  })
  solid(plan)
}

// Scrope's Inn on the west side of the wharf (Stow). Its form is not
// recorded. A stone house with a storehouse open to the landing, goods
// stacked inside, and a timber crane on its river yard, after the timber
// cranes Stow describes on the Vintry wharf.
export function scropes(b, solid) {
  const plan = [wharfEdge, fronts.thames[0], -226, -204]
  const yard = -256
  const stone = { wall: tone.ashlar, skin: 'stone', quoins: tone.dressing, plinth: tone.rag }
  hall(b, [yard, fronts.thames[0], -212, -204], 9.6, {
    ...stone,
    ridge: 'x',
    roof: { c: tone.oldTile, pitch: 0.9 },
    faces: {
      e: (f) => [
        { u: f.len * 0.3, y: f.ground(f.len * 0.3) + 0.02, w: 3.4, h: 3.4, head: 'four', fill: 'dark', depth: 4.0, dress: tone.dressing, label: true },
        { u: f.len * 0.68, y: f.ground(f.len * 0.68) + 0.02, w: 1.2, h: 2.4, head: 'four', fill: 'door', label: true, depth: 0.4 },
        { u: f.len * 0.88, y: f.floor + 1.4, w: 1.4, h: 1.5, lights: 2, label: true },
        ...[0.3, 0.68].map((k) => ({ u: f.len * k, y: f.floor + 5.2, w: 1.8, h: 2.0, lights: 3, label: true })),
      ],
      s: (f) => [{ u: f.len / 2, y: f.floor + 5.2, w: 1.6, h: 2.0, lights: 3, label: true }],
    },
    dress: (side, f) => {
      if (side !== 'e') return
      course(b, 0, f.len, f.floor + 4.4, tone.dressing, 0.16, 0.14)
      // Goods stacked in the storehouse: bales, casks and a pile of boards.
      const u = f.len * 0.3,
        g = f.ground(u)
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2 - (i > 1); j++) b.box(u - 1.1 + i * 0.75, g + 0.33 + j * 0.62, -2.6 - (i % 2) * 0.3, 0.7, 0.6, 1.0, 0xb6a483, [0, 0.1 * (i - 1), 0], 'cloth')
      for (let i = 0; i < 3; i++) b.cyl(u + 0.9, g + 0.42, -1.6 - i * 0.85, 0.36, 0.36, 0.84, 0x7a5638, 10, [0, 0, 0], 'wood')
      b.cyl(u + 0.9, g + 1.24, -2.0, 0.36, 0.36, 0.84, 0x7a5638, 10, [0, 0, 0], 'wood')
      for (let j = 0; j < 6; j++) b.box(u - 0.4, g + 0.05 + j * 0.06, -3.6, 2.2, 0.05, 0.3, 0x9a7a55, null, 'wood')
    },
    chimneys: [[-246, -207.5, 1.2]],
  })
  hall(b, [yard, fronts.thames[0], -226, -212], 9.2, {
    ...stone,
    ridge: 'z',
    roof: { c: tone.oldTile, pitch: 0.9 },
    faces: {
      s: (f) => [0.3, 0.7].flatMap((k) => [
        { u: f.len * k, y: f.floor + 1.6, w: 1.6, h: 1.6, lights: 2, label: true },
        { u: f.len * k, y: f.floor + 5.2, w: 1.8, h: 2.0, lights: 3, label: true },
      ]),
    },
  })
  // The river yard: a boarded fence and gate to the landing, a wall at the
  // far end, and the crane.
  const g = fall(wharfEdge)
  facade(b, [wharfEdge, -204.05], [yard, -204.05], (len) => {
    for (let u = 0.1; u < len; u += 0.21) b.box(u, g + 1.1, 0.02, 0.2, 2.2 - (floor(u * 7) % 3) * 0.04, 0.04, tint(tone.greyOak, 0.9 + (floor(u * 13) % 4) * 0.04), null, 'wood')
    for (const y of [0.5, 1.8]) b.box(len / 2, g + y, -0.04, len, 0.14, 0.06, tone.greyOak, null, 'wood')
    for (const u of [0.08, len - 0.08]) b.box(u, g + 1.2, 0, 0.18, 2.4, 0.18, tone.oak, null, 'wood')
  })
  facade(b, [yard, -225.95], [wharfEdge, -225.95], (len) => {
    pierced(b, len, g + 2.6, [], tone.rag, 'stone')
    b.box(len / 2, g + 2.68, -0.2, len, 0.16, 0.5, tone.dressing, null, 'stone')
  })
  // A post crane on the river edge, its jib over the water, a bale on the hook.
  const cx = -258.4,
    cz = -214
  b.cyl(cx, g + 3.4, cz, 0.22, 0.26, 6.8, tone.greyOak, 8, null, 'wood')
  b.box(cx, g + 0.25, cz, 1.6, 0.5, 1.6, tone.greyOak, null, 'wood')
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ])
    b.beam([cx + dx * 0.8, g + 0.45, cz + dz * 0.8], [cx + dx * 0.15, g + 2.2, cz + dz * 0.15], 0.14, 0.14, tone.greyOak, 'wood')
  const tip = [cx - 6.2, g + 6.3, cz]
  b.beam([cx + 0.6, g + 6.6, cz], tip, 0.2, 0.22, tone.greyOak, 'wood')
  b.beam([cx, g + 3.4, cz], [cx - 3.4, g + 6.4, cz], 0.14, 0.16, tone.greyOak, 'wood')
  b.beam([cx + 0.6, g + 6.6, cz], [cx + 0.7, g + 1.4, cz + 0.3], 0.02, 0.02, 0x8a7a5c)
  b.beam(tip, [tip[0], g - 0.4, cz], 0.025, 0.025, 0x8a7a5c)
  b.box(tip[0], g - 0.9, cz, 0.9, 0.8, 0.8, 0xb6a483, [0, 0.4, 0], 'cloth')
  // The windlass at the foot of the post.
  b.cyl(cx + 0.7, g + 1.1, cz, 0.22, 0.22, 1.0, tone.greyOak, 10, [PI / 2, 0, 0], 'wood')
  for (const s of both) b.box(cx + 0.7, g + 0.6, cz + s * 0.55, 0.12, 1.2, 0.12, tone.greyOak, null, 'wood')
  solid(plan)
}

// The river front: a patchwork of private frontages and the foreshore
// below them (riverwall.js), and the common stair (Stow: "a large landing
// place, with a common staire vpon the Riuer of Thames"). The other public
// stairs are dressed each in its own way: worn stone, a timber stair and
// landing stage, or a water gate at the lane end.
export function wharf(b, solid) {
  const top = fall(wharfEdge),
    low = -15.5
  const segs = wall(b)
  foreshore(b, segs)
  dressing(b, segs)
  flight(b, solid, stair, axis, top, low, 'stone')
  const style = { 'Old Swan stairs': 'timber', 'Temple Stairs': 'timber', 'Blackfriars Stairs': 'gate', 'Tower Stairs': 'gate' }
  for (const { z, name } of landings) {
    flight(b, solid, { ...stair, low: shoreHeight(stair.foot, z), z: z - landingHalf, Z: z + landingHalf }, z, top, low, style[name] || 'stone')
  }
  // Mooring posts along the wharf edge, worn by ropes.
  for (const z of [-202, -198, -189, -186]) bollard(b, wharfEdge + 0.4, top, z, 0.9)
}

function flight(b, solid, stair, axis, top, low, style) {
  // Ten steps down to a landing at the water, worn in the middle.
  const steps = 10,
    run = (stair.x - stair.X) / steps,
    width = stair.Z - stair.z,
    half = width / 2
  const timber = style === 'timber'
  const r = rng(Math.round(axis * 17) + 3)
  for (let i = 0; i < steps; i++) {
    const x = stair.x - run * (i + 0.5),
      y = top + ((stair.low - top) * (i + 1)) / steps
    const wet = i > 6
    if (timber) {
      // Oak treads on raking bearers, the lowest green and slimy.
      const c = wet ? mix(0x6b5a45, 0x3c4630, (i - 6) / 4) : mix(0x8c7660, 0x6f5d4a, r())
      b.box(x, y - 0.05, axis, run + 0.04, 0.1, width, c, null, 'wood')
      b.box(x + run / 2 - 0.02, y - 0.2, axis, 0.05, 0.3, width - 0.1, shade(c, 0.7), null, 'wood')
      b.box(x + 0.02, y + 0.002, axis, run * 0.6, 0.006, width * 0.4, shade(c, 0.82), null, 'wood')
    } else {
      const c = wet ? mix(0xb9b29a, 0x5f6a48, (i - 6) / 5) : mix(0xd8ccb2, 0xc2b69c, r())
      b.box(x, (y + low) / 2, axis, run + 0.02, y - low, width, c, null, 'stone')
      // Hollowed by feet in the middle; the nosing chipped.
      b.box(x + 0.02, y + 0.004, axis + (r() - 0.5) * 0.3, run * 0.7, 0.01, width * 0.45, mix(0xa79d88, 0x6d6a52, wet ? 0.6 : 0.1), null, 'stone')
      b.box(x + run / 2 - 0.04, y - 0.03, axis, 0.08, 0.08, width, shade(c, 0.9), null, 'stone')
    }
  }
  const fx = (stair.X + stair.foot) / 2
  if (timber) {
    // The landing stage: planks across, on piles, with a stringer each side.
    for (let k = 0; k < 7; k++) {
      const x = stair.X - ((stair.X - stair.foot + 0.5) * (k + 0.5)) / 7
      b.box(x, stair.low - 0.05, axis, (stair.X - stair.foot + 0.5) / 7 - 0.02, 0.1, width + 0.4, mix(0x5f5242, 0x3f4a32, r() * 0.6), null, 'wood')
    }
    for (const s of both) {
      const z = axis + s * (half + 0.12)
      b.beam([stair.x, top - 0.25, z], [stair.foot - 0.2, stair.low - 0.25, z], 0.32, 0.12, 0x4a3e32, 'wood')
      for (const x of [stair.x - 1.6, stair.x - 3.4, stair.X, stair.foot - 0.1]) {
        const y = x > stair.X ? top + ((stair.low - top) * (stair.x - x)) / (stair.x - stair.X) : stair.low
        b.box(x, (y + 1.0 + low) / 2, z, 0.2, y + 1.0 - low, 0.2, mix(0x5a4c3d, 0x323b28, 0.3), null, 'wood')
      }
      // A rail to hold on the way down.
      b.beam([stair.x + 0.1, top + 1.0, z], [stair.X, stair.low + 1.0, z], 0.08, 0.08, 0x7a6650, 'wood')
      solid([stair.foot - 0.6, stair.x, z - 0.18 - 0.12 * s, z + 0.18 - 0.12 * s])
      bollard(b, stair.foot - 0.2, stair.low, axis + s * (half + 0.4), 1.5)
    }
    return
  }
  b.box(fx, (stair.low + low) / 2, axis, stair.X - stair.foot + 0.6, stair.low - low, width + 1.2, 0xa9a48c, null, 'stone')
  b.box(fx, stair.low + 0.005, axis, stair.X - stair.foot, 0.01, width, 0x55603e, null, 'stone')
  // Low walls either side of the flight, and posts to tie a boat.
  for (const s of both) {
    const z = axis + s * (half + 0.3)
    for (let i = 0; i < steps; i++) {
      const x = stair.x - run * (i + 0.5),
        y = top + ((stair.low - top) * (i + 1)) / steps
      b.box(x, (y + 0.55 + low) / 2, z, run + 0.02, y + 0.55 - low, 0.6, mix(tone.ashlar, 0xb8ad94, 0.3 + 0.2 * r()), null, 'stone')
      b.box(x, y + 0.6, z, run + 0.04, 0.1, 0.68, mix(tone.dressing, 0xa9a08a, (i / steps) * 0.6), null, 'stone')
    }
    // The weed line along the side walls.
    b.box((stair.x + stair.foot) / 2, water + 0.15, z + s * 0.31, stair.x - stair.foot, 0.5, 0.02, 0x3f4a33, null, 'stone')
    solid([stair.foot - 0.6, stair.x, z - 0.3, z + 0.3])
    bollard(b, stair.foot - 0.2, stair.low, axis + s * (half + 0.4), 1.0)
  }
  if (style === 'gate') {
    // A water gate across the head of the stair at the lane end.
    const x = stair.x + 0.35
    facade(b, [x, stair.z - 0.95], [x, stair.Z + 0.95], (len) => {
      const hl = hole({ u: len / 2, y: top + 0.02, w: width, h: 3.0, head: 'four', fill: 'none', sill: false, depth: 0.6, dress: tone.dressing, label: true })
      pierced(b, len, top + 4.2, [hl], mix(tone.ashlar, 0xc2b69c, 0.4), 'stone', () => top + 0.4)
      opening(b, hl)
      parapet(b, -0.1, len + 0.1, top + 4.2, 0.5)
      b.box(len / 2, top + 4.0, -0.3, len, 0.12, 0.72, tone.dressing, null, 'stone')
    })
    facade(b, [x + 0.6, stair.Z + 0.95], [x + 0.6, stair.z - 0.95], (len) => {
      const hl = hole({ u: len / 2, y: top + 0.02, w: width, h: 3.0, head: 'four', fill: 'none', sill: false, depth: 0.01 })
      pierced(b, len, top + 4.2, [hl], mix(tone.ashlar, 0xc2b69c, 0.4), 'stone', () => top + 0.4)
    })
    for (const s of both) b.box(x + 0.3, top + 2.1, axis + s * (half + 0.48), 0.6, 4.2, 0.95, mix(tone.ashlar, 0xc2b69c, 0.4), null, 'stone')
  }
}
function bollard(b, x, y, z, h) {
  b.cyl(x, y + h / 2, z, 0.17, 0.19, h, tone.greyOak, 8, null, 'wood')
  b.cyl(x, y + h + 0.04, z, 0.2, 0.18, 0.1, tint(tone.greyOak, 0.8), 8, null, 'wood')
  b.cyl(x, y + h * 0.62, z, 0.15, 0.15, 0.12, tint(tone.greyOak, 0.6), 8, null, 'wood')
  b.cyl(x, y + h * 0.62 + 0.02, z, 0.24, 0.24, 0.04, 0x7a6a4c, 8, null, 'base')
}
const shade = (c, k) => tint(c, k).getHex()

// Baynard's Castle, west of the wharf, its river front rising from the
// water. Henry VII rebuilt it from 1501, "not imbattoled" (Stow); the front
// had two polygonal corner towers with five rectangular towers between them
// (Wikipedia, after the prints that survive). Their detail is simplified
// and the depth of the house is not established; placed for the view up the river.
export function baynards(b, solid) {
  const x0 = -278,
    x1 = -242,
    z0 = -312,
    z1 = -258,
    low = -15
  const top = fall(x1) + 14
  const base = () => low
  const c = tone.ashlar
  // The river front, with a water gate in the middle.
  facade(b, [x0, z0], [x0, z1], (len) => {
    const holes = []
    for (let k = 0; k < 6; k++) {
      const u = len * ((k + 0.5) / 6)
      if (k === 2 || k === 3) continue
      holes.push(hole({ u, y: -4.8, w: 2.0, h: 2.2, lights: 3, label: true }), hole({ u, y: -0.8, w: 2.0, h: 2.2, lights: 3, label: true }))
    }
    holes.push(hole({ u: len / 2, y: -13.0, w: 3.4, h: 4.2, head: 'four', fill: 'dark', depth: 2.4, label: true }))
    pierced(b, len, top, holes, c, 'stone', base)
    for (const hl of holes) opening(b, hl)
    parapet(b, -0.1, len + 0.1, top, 1.0)
    course(b, 0, len, -6.4, tone.dressing, 0.2, 0.18)
    plane(b, 0, low, len / 2 - 1.9, -12.4, 0.02, 0x56604a, 'stone')
    plane(b, len / 2 + 1.9, low, len, -12.4, 0.02, 0x56604a, 'stone')
    // Steps down to the water from the gate.
    for (let i = 0; i < 5; i++) b.box(len / 2, -13.15 - i * 0.3, 0.4 + i * 0.4, 4.4, 0.3, 0.8, 0xc9bfa5, null, 'stone')
  })
  // The east end, seen from the wharf.
  facade(b, [x0, z1], [x1, z1], (len) => {
    const holes = []
    for (let k = 0; k < 4; k++) {
      const u = len * ((k + 0.5) / 4)
      holes.push(hole({ u, y: -0.8, w: 1.8, h: 2.2, lights: 3, label: true }))
      if (k < 2) holes.push(hole({ u, y: -4.8, w: 1.8, h: 2.2, lights: 3, label: true }))
    }
    pierced(b, len, top, holes, c, 'stone', base)
    for (const hl of holes) opening(b, hl)
    parapet(b, -0.1, len + 0.1, top, 1.0)
    course(b, 0, len, -6.4, tone.dressing, 0.2, 0.18)
  })
  // Five towers between the corner towers, standing out from the front, with
  // great bay windows in the upper floors.
  for (let i = 0; i < 5; i++) {
    const z = z0 + ((z1 - z0) * (i + 1)) / 6,
      w = 5.2,
      d = 2.6,
      h = top + 2.4
    facade(b, [x0 - d, z - w / 2], [x0 - d, z + w / 2], (len) => {
      const hl = [hole({ u: len / 2, y: -5.2, w: 3.4, h: 2.6, lights: 4, label: true }), hole({ u: len / 2, y: -1.2, w: 3.4, h: 2.8, lights: 4, label: true })]
      pierced(b, len, h, hl, c, 'stone', base)
      for (const x of hl) opening(b, x)
      parapet(b, -0.1, len + 0.1, h, 0.9)
      course(b, 0, len, -6.4, tone.dressing, 0.2, 0.18)
      plane(b, 0, low, len, -12.4, 0.02, 0x56604a, 'stone')
    })
    for (const s of both)
      facade(b, s < 0 ? [x0, z - w / 2] : [x0 - d, z + w / 2], s < 0 ? [x0 - d, z - w / 2] : [x0, z + w / 2], (len) => {
        pierced(b, len, h, [], c, 'stone', base)
        parapet(b, -0.1, len + 0.1, h, 0.9)
      })
    b.box(x0 - d / 2, h - 0.05, z, d, 0.1, w, tone.lead)
  }
  // The two corner towers, eight-sided.
  for (const z of [z0, z1]) {
    const h = top + 4
    b.cyl(x0, (h + low) / 2, z, 3.4, 3.4, h - low, c, 8, [0, PI / 8, 0], 'stone')
    b.cyl(x0, h + 0.45, z, 3.55, 3.55, 0.9, tint(c, 1.04), 8, [0, PI / 8, 0], 'stone')
    b.cyl(x0, h + 1.7, z, 0.1, 3.2, 2.4, tone.lead, 8, [0, PI / 8, 0], 'plaster')
    for (let k = 0; k < 8; k++) {
      const a = PI / 8 + (k * PI) / 4 + PI / 8
      for (const y of [-4.6, -0.6]) b.box(x0 + cos(a) * 3.2, y, z + sin(a) * 3.2, 0.1, 1.6, 0.9, tone.glass, [0, -a, 0], 'glass')
    }
  }
  // The ranges within, seen above the front: lead roofs and chimneys.
  for (const [a, e] of [
    [z0 + 6, z0 + 16],
    [z1 - 16, z1 - 6],
  ])
    hall(b, [x0 + 4, x1 - 6, a, e], top - fall(x1 - 6) + 0.2, { wall: c, skin: 'stone', ridge: 'x', base: 0, roof: { c: tone.lead, skin: 'plaster', pitch: 0.45, ends: 'coped' } })
  for (const z of [z0 + 9, z0 + 20, z1 - 20, z1 - 9]) chimney(b, x0 + 8, z, top - 1, top + 5.5, { shafts: 3, w: 1.4 })
  solid([x0, x1, z0, z1])
}
