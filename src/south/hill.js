import { tavernNeighbour } from '../world/parcels.js'
// The named buildings of Paul's Chain and Paul's Wharf Hill. Each keeps the
// plan, the solid ground plan and the height of the blockout's mass, and
// takes its looks from the kit. See "How the buildings look" in Route.md
// for what each follows and what is invented.
import { fall, axis, fronts, paulsHead as tavern } from './plan.js'
import { tone, hall, facade, pierced, course, framing, strip, both } from './kit.js'
import { building, frontage } from '../places/building.js'
import { tavernDoor } from './tavern-door.js'
import { tint } from '../players/geometry.js'
const { PI, floor, sin, cos } = Math

// Doctors' Commons: "one other great house builded of stone" (Stow) on the
// west side below Knightrider Street, four ranges round a court. Rubble
// walls with dressed quoins and windows, a gateway under a hood mould and a
// parapet over lead roofs.
export function doctorsCommons(b, solid) {
  const x0 = -197.5,
    x1 = -167.6,
    z0 = -227,
    z1 = fronts.hillWest
  const stone = { wall: tone.rag, skin: 'stone', quoins: tone.ashlar, parapet: true, roof: { flat: true }, cornice: tone.ashlar }
  const gate = -183
  // The street front: two storeys of mullioned windows, the gateway in the middle length.
  const street = (f) => {
    const out = []
    const bays = f.i === 1 ? [0.16, 0.84] : [0.22, 0.5, 0.78]
    for (const t of bays) {
      const u = f.len * t
      out.push({ u, y: f.floor + 1.5, w: 1.5, h: 1.6, lights: 2, label: true, depth: 0.36 })
      out.push({ u, y: f.floor + 5.2, w: 2.2, h: 2.4, lights: 3, label: true, depth: 0.36 })
    }
    if (f.i === 1) {
      const u = f.at(gate)
      out.push({ u, y: fall(gate), w: 3.1, h: 3.9, head: 'four', fill: 'gate', label: true, depth: 0.7 })
      out.push({ u, y: f.floor + 5.4, w: 1.5, h: 2.2, lights: 2, label: true, depth: 0.36 })
    }
    return out
  }
  const end = (f) => [{ u: f.len / 2, y: f.floor + 5.2, w: 2.2, h: 2.4, lights: 3, label: true }]
  hall(b, [x0, x1, z1 - 8.5, z1], 10.4, {
    ...stone,
    ridge: 'x',
    skip: ['w'],
    faces: { e: street, n: end },
    dress: (side, f) => {
      if (side !== 'e') return
      course(b, 0, f.len, f.floor + 4.3, tone.ashlar)
      // A panel with a blank shield over the gate.
      if (f.i === 1) {
        const u = f.at(gate)
        b.box(u, fall(gate) + 4.55, 0.05, 1.1, 0.5, 0.1, tone.ashlar, null, 'stone')
      }
    },
    chimneys: [
      [-174, z1 - 6.5, 1.4, { c: 0xe9dcc6, shafts: 2 }],
      [-193, z1 - 6.5, 1.4, { c: 0xe9dcc6, shafts: 3 }],
    ],
  })
  // The walls round the court are out of sight and left out.
  hall(b, [x0, x1, z0, z0 + 8], 9.6, { ...stone, ridge: 'x', skip: ['e'] })
  hall(b, [x1 - 8, x1, z0 + 8, z1 - 8.5], 9.6, { ...stone, ridge: 'z', skip: ['s'], faces: { n: (f) => [0.25, 0.75].map((t) => ({ u: f.len * t, y: f.floor + 4.9, w: 2, h: 2.2, lights: 3, label: true })) } })
  hall(b, [x0, x0 + 8, z0 + 8, z1 - 8.5], 9.6, { ...stone, ridge: 'z', skip: ['n'] })
  solid([x0, x1, z0, z1])
}

// These two houses stand on their own stone foundations outside a row.
// Set the floor at the level of the paving under the offset door.
function dwelling(b, register, seed, x, z, a, width, depth, levels) {
  const design = { seed, district: 'city', width, depth, levels, trade: 'house', quality: 'near' }
  const entry = frontage(design)
  const y = fall(x + cos(a) * entry.doorX)
  const low = fall(x - width / 2) - 0.2
  b.local(x, y, z, a, () => {
    building(b, { ...design, entry })
    b.box(0, (low - y) / 2, -depth / 2, width + 0.08, y - low, depth + 0.08, 0x8a8073, null, 'stone')
  })
  register({ ...design, ...entry, x, z, y, a })
}

// Two storeys so the cathedral tower shows over the roofs from Carter
// Lane. The tavern itself is an open shop in walk.js. Keep the neighbouring
// house, gate and the foundations of both gables here.
export function paulsHead(b, solid, register) {
  const { x, z: front, y, width, depth } = tavern
  const south = x - width / 2
  function plinth(centre, level, span) {
    const base = fall(centre - span / 2) - 0.2
    b.box(centre, (level + base) / 2, front + depth / 2, span + 0.08, level - base, depth + 0.08, 0x8a8073, null, 'stone')
  }
  plinth(x, y, width)
  b.local(x, y, front, PI, () => tavernDoor(b))
  for (const s of [-1, 1]) {
    const u = x + 1.29 * s
    solid([u - 0.43, u + 0.43, front - 0.31, front])
  }
  dwelling(b, register, 59377, ...tavernNeighbour, 2)
  // The slit between the two houses is closed by a boarded gate.
  b.local(-122.6, fall(south), front + 0.25, PI / 2, () => {
    b.box(0, 1.2, 0, 0.42, 2.4, 0.06, tone.oak, null, 'wood')
  })
  solid([-122.8, south, front, front + depth])
}

// Paul's Bakehouse, "one other great building, ouer against Powles
// Brewhouse" (Stow), which by 1598 was the Paul's Head. Brick with dark headers in a lozenge diaper, a cart door under a
// flat arch, a loft door with a hoist beam, and a great oven stack.
export function bakehouse(b, solid) {
  const plan = [-131.6, -111.6, -212, fronts.chainWest]
  hall(b, plan, 8.4, {
    ridge: 'x',
    wall: tone.brick,
    skin: 'brick',
    plinth: tone.rag,
    quoins: 0xf4e6cf,
    roof: { c: tone.oldTile, pitch: 1 },
    faces: {
      e: (f) => {
        const out = []
        if (f.i === 1) {
          const u = f.len * 0.42
          out.push({ u, y: f.ground(u) + 0.02, w: 2.6, h: 3.2, head: 'four', fill: 'door', label: true, depth: 0.5 })
          out.push({ u: f.len * 0.82, y: f.floor + 1.2, w: 1.3, h: 1.3, lights: 2, label: true })
          out.push({ u, y: f.floor + 4.4, w: 1.2, h: 2.0, fill: 'door', depth: 0.3, dress: 0xece0cc, label: true })
        } else {
          for (const t of [0.25, 0.7]) out.push({ u: f.len * t, y: f.floor + 1.2, w: 1.3, h: 1.3, lights: 2, label: true })
          out.push({ u: f.len * 0.48, y: f.ground(f.len * 0.48) + 0.02, w: 1.1, h: 2.2, head: 'four', fill: 'door', label: true, depth: 0.4 })
        }
        for (const t of f.i === 1 ? [0.12, 0.72] : [0.25, 0.7]) out.push({ u: f.len * t, y: f.floor + 4.8, w: 1.1, h: 1.3, lights: 2, label: true })
        return out
      },
      s: (f) => [0.3, 0.7].flatMap((t) => [
        { u: f.len * t, y: f.floor + 1.2, w: 1.3, h: 1.3, lights: 2, label: true },
        { u: f.len * t, y: f.floor + 4.8, w: 1.1, h: 1.3, lights: 2, label: true },
      ]),
    },
    dress: (side, f) => {
      if (side === 'e' || side === 's') diaper(b, f, 2.2)
      course(b, 0, f.len, f.floor + 3.9, 0xd9b59c, 0.14, 0.08)
      // A hoist beam over the loft door.
      if (side === 'e' && f.i === 1) {
        const u = f.len * 0.42,
          y = f.floor + 7.0
        b.box(u, y, 0.6, 0.22, 0.22, 1.4, tone.oak, null, 'wood')
        b.beam([u, y - 0.9, 0.02], [u, y - 0.1, 0.9], 0.12, 0.12, tone.oak, 'wood')
        b.cyl(u, y - 0.2, 1.15, 0.15, 0.15, 0.08, tone.iron, 10, [PI / 2, 0, 0], 'metal')
        b.beam([u, y - 0.25, 1.15], [u + 0.02, f.floor + 3.4, 1.2], 0.025, 0.025, 0x8a7a5c)
      }
    },
    chimneys: [[-123, -205.5, 1.3]],
  })
  // The oven stack at the back, broad and sooted at the head.
  const y = fall(-116)
  b.box(-116, y + 7, -209, 1.9, 14, 1.9, tone.brick, null, 'brick')
  b.box(-116, y + 14.05, -209, 2.1, 0.2, 2.1, tone.darkBrick, null, 'brick')
  b.box(-116, y + 14.2, -209, 1.5, 0.1, 1.5, tone.soot)
  solid(plan)
}
// Dark headers set in lozenges over the upper wall, kept clear of the windows.
function diaper(b, f, from) {
  const s = 1.1,
    y0 = f.floor + from,
    y1 = f.top - 0.6
  for (let y = y0 + s / 2, row = 0; y + s / 2 < y1; y += s / 2, row++)
    for (let u = s / 2 + ((row % 2) * s) / 2; u + s / 2 < f.len; u += s) {
      if (f.holes.some((h) => h.u1 > u - s / 2 - 0.1 && h.u0 < u + s / 2 + 0.1 && h.y1 > y - s / 2 && h.y0 < y + s / 2)) continue
      const pts = [
        [u - s / 2, y],
        [u, y + s / 2],
        [u + s / 2, y],
        [u, y - s / 2],
      ]
      for (let i = 0; i < 4; i++) {
        const [p, q] = [pts[i], pts[(i + 1) % 4]]
        strip(b, p, q, 0.075, 0.006, 0xa8705c, 'brick')
      }
    }
}

// Derby House, where the heralds kept their office: three sides of a
// quadrangle with a gateway in the west range on the street and the hall in
// the south range (Survey of London, monograph 16). Brick under tile, which
// the 1630 contract to retile "from the hall west and northwards" bears
// out for the roofs. Shields carved or painted on the front "betwene the
// pillars" are recorded about 1608–16; here two stone shafts flank the gate
// with blank shields between them.
export function derbyHouse(b, solid) {
  const x0 = -195.5,
    x1 = -167.6,
    z0 = -163,
    z1 = fronts.hillEast
  const brick = { wall: tone.brick, skin: 'brick', plinth: tone.rag, quoins: 0xf4e6cf, roof: { c: tone.tile, pitch: 0.95 } }
  const gx = -181.5
  const west = (f) => {
    const out = []
    const n = Math.max(2, Math.round(f.len / 4))
    for (let k = 0; k < n; k++) {
      const u = (f.len * (k + 0.5)) / n
      out.push({ u, y: f.floor + 1.3, w: 1.4, h: 1.5, lights: 2, label: true })
      out.push({ u, y: f.floor + 4.9, w: 1.8, h: 2.0, lights: 3, label: true })
    }
    return out
  }
  hall(b, [x0, gx - 2.2, z1, z1 + 7.5], 9, { ...brick, ridge: 'x', skip: ['e'], faces: { w: west }, chimneys: [[-190, z1 + 5.5, 1.2]] })
  hall(b, [gx + 2.2, x1, z1, z1 + 7.5], 9, { ...brick, ridge: 'x', skip: ['e'], faces: { w: west } })
  // The gatehouse, a little higher than the ranges either side.
  hall(b, [gx - 2.2, gx + 2.2, z1, z1 + 7.5], 9.6, {
    ...brick,
    ridge: 'x',
    skip: ['e'],
    faces: {
      w: (f) => [
        { u: f.at(gx), y: fall(gx), w: 3.0, h: 4.0, head: 'four', fill: 'gate', label: true, depth: 0.9, leaf: 0x5a3a28 },
        { u: f.at(gx), y: f.floor + 6.4, w: 1.9, h: 2.0, lights: 3, label: true },
      ],
    },
    dress: (side, f) => {
      if (side !== 'w') return
      const u = f.at(gx),
        g = fall(gx)
      for (const s of both) {
        b.box(u + s * 1.95, g + 2.9, 0.16, 0.42, 5.8, 0.32, tone.ashlar, null, 'stone')
        b.cyl(u + s * 1.95, g + 6.0, 0.18, 0.2, 0.26, 0.45, tone.dressing, 8, null, 'stone')
      }
      course(b, u - 2.2, u + 2.2, g + 4.85, tone.ashlar, 0.18, 0.2)
      for (const s of both) shield(b, u + s * 0.75, g + 5.45, 0.1)
    },
  })
  // The north range, its end on Knightrider Street, and the hall to the south.
  hall(b, [x1 - 7, x1, z1 + 7.5, z0], 8.6, {
    ...brick,
    ridge: 'z',
    skip: ['s'],
    faces: { n: (f) => [0.3, 0.7].flatMap((t) => [{ u: f.len * t, y: f.floor + 1.3, w: 1.4, h: 1.5, lights: 2, label: true }, { u: f.len * t, y: f.floor + 4.6, w: 1.8, h: 2.0, lights: 3, label: true }]) },
    chimneys: [[x1 - 3.5, -170, 1.2]],
  })
  hall(b, [x0, x0 + 8, z1 + 7.5, z0], 10.2, {
    ...brick,
    ridge: 'z',
    skip: ['n'],
    // The hall's windows look into the court, out of sight from the street.
    chimneys: [[x0 + 4, -168, 1.4]],
  })
  const wy = fall(x0)
  facade(b, [x0, z0 + 0.05], [x1, z0 + 0.05], (len) => {
    pierced(b, len, wy + 3.2, [], tone.brick, 'brick')
    b.box(len / 2, wy + 3.25, -0.25, len, 0.16, 0.6, tone.dressing, null, 'stone')
  })
  solid([x0, x1, z1, z0 + 0.6])
  solid([x0, x1, z1 + 7.5, z0])
}
// A blank shield of arms, painted.
function shield(b, u, y, z) {
  b.box(u, y, z, 0.62, 0.55, 0.08, tone.dressing, null, 'stone')
  b.box(u, y + 0.04, z + 0.05, 0.46, 0.42, 0.02, 0xece4d6)
  b.box(u, y - 0.2, z + 0.05, 0.3, 0.2, 0.02, 0xece4d6, [0, 0, PI / 4])
  b.box(u, y + 0.02, z + 0.065, 0.46, 0.08, 0.01, 0x9a2a22)
  b.box(u, y - 0.02, z + 0.065, 0.08, 0.5, 0.01, 0x9a2a22)
}

// Woodmongers' Hall, on the east side below Derby House (Stow): low,
// timber-framed over a brick plinth, with a cart way through to the yard
// where billets and boards are stacked.
export function woodmongers(b, solid) {
  const plan = [-228.5, -212.2, fronts.hillEast, -180]
  hall(b, plan, 5.4, {
    ridge: 'x',
    wall: tone.wash,
    skin: 'plaster',
    base: 0.6,
    plinth: tone.brick,
    roof: { c: tone.oldTile, pitch: 1.05 },
    faces: {
      w: (f) => {
        if (f.i === f.n - 1) {
          const u = f.len * 0.55
          return [
            { u, y: f.ground(u) + 0.01, w: 2.8, h: 3.0, fill: 'dark', depth: 4.5, dress: 0x6e5a48, skin: 'wood', label: false },
            { u: f.len * 0.15, y: f.floor + 3.4, w: 1.2, h: 1.1, lights: 3, timber: true, dress: tone.oak, skin: 'wood', depth: 0.18 },
          ]
        }
        return [
          { u: f.len * 0.35, y: f.floor + 1.0, w: 3.2, h: 1.6, lights: 5, timber: true, dress: tone.oak, skin: 'wood', depth: 0.18, transom: false },
          { u: f.len * 0.8, y: f.ground(f.len * 0.8) + 0.02, w: 1.05, h: 2.15, fill: 'door', dress: tone.oak, skin: 'wood', depth: 0.22 },
          { u: f.len * 0.35, y: f.floor + 3.4, w: 1.8, h: 1.1, lights: 4, timber: true, dress: tone.oak, skin: 'wood', depth: 0.18 },
        ]
      },
    },
    dress: (side, f) => {
      if (side !== 'w' && side !== 's' && side !== 'n') return
      framing(b, 0, f.len, f.floor + 0.6, f.top - 0.05, { storeys: [f.floor + 3.0], holes: f.holes, studs: 0.72 })
      // Billets stacked inside the cart way.
      if (side === 'w' && f.i === f.n - 1) {
        const u = f.len * 0.55,
          g = f.ground(u)
        for (let k = 0; k < 4; k++)
          for (let j = 0; j < 5 - k; j++) b.cyl(u - 1.0 + j * 0.2 + k * 0.1, g + 0.1 + k * 0.17, -2.6, 0.09, 0.09, 1.6, 0x9c7a52, 6, [PI / 2, 0, 0], 'wood')
        b.box(u + 0.8, g + 0.7, -3.2, 0.9, 1.4, 1.6, 0x8a6a48, null, 'wood')
      }
    },
    chimneys: [[-216, -183.5, 0.9]],
  })
  // The yard behind, with timber in stacks.
  for (let i = 0; i < 5; i++) {
    const x = -226 + i * 3,
      y = fall(x)
    for (let j = 0; j < 4; j++) b.box(x, y + 0.12 + j * 0.24, -178.5, 2.6, 0.06, 0.3 + (j % 2) * 0.1, 0x9a7a55, null, 'wood')
    for (let j = 0; j < 3; j++) b.cyl(x - 0.8 + j * 0.8, y + 1.15, -178.5, 0.12, 0.12, 2.2, 0x8a6a48, 6, [PI / 2, 0, 0], 'wood')
  }
  solid(plan)
  solid([-228, -213, -180, -177])
}

// The South Chain: posts each side of the carriageway with iron caps, and a
// chain of forged links slung between them, low enough to step over. The
// gaps either side are left for walkers. The form is invented.
export function southChain(b, solid) {
  const x = -111.5,
    y = fall(x)
  for (const z of [axis - 1.6, axis + 1.6]) {
    b.cyl(x, y + 0.62, z, 0.15, 0.17, 1.24, tone.oak, 8, [0, PI / 8, 0], 'wood')
    b.cyl(x, y + 1.27, z, 0.17, 0.17, 0.08, tone.iron, 8, [0, PI / 8, 0], 'metal')
    b.cyl(x, y + 1.36, z, 0.02, 0.15, 0.12, tone.iron, 8, [0, PI / 8, 0], 'metal')
    b.cyl(x, y + 0.08, z, 0.2, 0.22, 0.16, tone.rag, 8, null, 'stone')
    b.box(x, y + 1.0, z - Math.sign(z - axis) * 0.16, 0.06, 0.12, 0.05, tone.iron, null, 'metal')
    solid([x - 0.2, x + 0.2, z - 0.2, z + 0.2])
  }
  // Links, turned alternately, along a hanging curve.
  const n = 22
  const at = (k) => [axis - 1.45 + 2.9 * k, y + 1.0 - 0.42 * Math.sin(PI * k)]
  for (let i = 0; i < n; i++) {
    const [z, h] = at((i + 0.5) / n),
      [z1, h1] = at((i + 1) / n),
      [z0, h0] = at(i / n)
    const tilt = Math.atan2(h1 - h0, z1 - z0)
    b.box(x, h, z, i % 2 ? 0.02 : 0.07, 0.07, 0.17, tone.iron, [tilt, 0, 0], 'metal')
  }
}

// Closures where a cross street leaves the walk: a cart left across the way,
// a boarded gate, or a house standing across the end of a lane.
export function cart(b, solid, x, z, a = 0) {
  const y = fall(x)
  b.local(x, y, z, a, () => {
    const bed = 0x8a6446,
      side = 0x7a583c
    b.box(0, 0.95, 0, 3.0, 0.1, 1.5, bed, null, 'wood')
    for (const s of both) {
      // Side boards on stakes.
      b.box(0, 1.25, s * 0.72, 3.0, 0.34, 0.05, side, null, 'wood')
      for (const u of [-1.4, -0.5, 0.5, 1.4]) b.box(u, 1.2, s * 0.76, 0.07, 0.6, 0.06, 0x5e4430, null, 'wood')
      // A spoked wheel with an iron tyre.
      const wz = s * 0.9
      const R = 0.62
      for (let k = 0; k < 14; k++) {
        const t = (k / 14) * 2 * PI
        b.box(0.3 + Math.cos(t) * R, 0.62 + Math.sin(t) * R, wz, 0.3, 0.09, 0.09, 0x3c3530, [0, 0, t + PI / 2], 'metal')
      }
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * 2 * PI
        b.beam([0.3, 0.62, wz], [0.3 + Math.cos(t) * R, 0.62 + Math.sin(t) * R, wz], 0.045, 0.035, 0x6b4a32, 'wood')
      }
      b.cyl(0.3, 0.62, wz, 0.12, 0.12, 0.2, 0x5a3d28, 10, [PI / 2, 0, 0], 'wood')
      // The shafts, resting on the ground.
      b.beam([1.5, 0.95, s * 0.5], [3.4, 0.2, s * 0.55], 0.09, 0.09, 0x6e4e34, 'wood')
    }
    b.beam([0.3, 0.62, -0.9], [0.3, 0.62, 0.9], 0.07, 0.07, 0x5a3d28, 'wood')
    // A load: casks and a sack.
    for (let i = 0; i < 3; i++) b.cyl(-0.9 + i * 0.75, 1.32, 0, 0.32, 0.32, 0.72, 0x7a5638, 10, [0, 0, PI / 2], 'wood')
    b.box(0.6, 1.75, 0.15, 0.7, 0.4, 0.5, 0xb6a483, [0, 0.3, 0.1], 'cloth')
  })
  const c = cos(a),
    s = sin(a)
  const w = Math.abs(c) * 4.4 + Math.abs(s) * 1.8,
    d = Math.abs(s) * 4.4 + Math.abs(c) * 1.8
  solid([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
}
export function gate(b, solid, x0, x1, z) {
  const y = fall((x0 + x1) / 2)
  // Posts, a top rail, and two boarded leaves on ledges and braces.
  for (const px of [x0 + 0.15, x1 - 0.15]) {
    b.box(px, y + 1.3, z, 0.26, 2.6, 0.26, tone.oak, null, 'wood')
    b.box(px, y + 2.65, z, 0.32, 0.1, 0.32, tone.oak, null, 'wood')
  }
  const w = (x1 - x0 - 0.36) / 2
  for (const s of both) {
    const cx = (x0 + x1) / 2 + (s * w) / 2,
      g = fall(cx)
    for (let u = -w / 2 + 0.06; u < w / 2; u += 0.16) b.box(cx + u, g + 1.12, z, 0.15, 2.0 - (Math.abs(floor(u * 31)) % 3) * 0.03, 0.04, tint(tone.greyOak, 0.86 + (Math.abs(floor(u * 17)) % 4) * 0.05), null, 'wood')
    for (const s2 of both) {
      for (const yy of [0.4, 1.8]) b.box(cx, g + yy, z + s2 * 0.045, w - 0.1, 0.14, 0.05, tone.greyOak, null, 'wood')
      b.beam([cx - (s * (w - 0.2)) / 2, g + 0.48, z + s2 * 0.05], [cx + (s * (w - 0.2)) / 2, g + 1.72, z + s2 * 0.05], 0.12, 0.04, tone.greyOak, 'wood')
      for (const yy of [0.4, 1.8]) b.box(cx + (s * (w / 2 - 0.25)), g + yy, z + s2 * 0.07, 0.5, 0.05, 0.02, tone.iron, null, 'metal')
    }
  }
  solid([x0, x1, z - 0.3, z + 0.3])
}
export function blind(b, register, x0, x1, z0, z1) {
  dwelling(b, register, 77101, (x0 + x1) / 2, z1, 0, x1 - x0, z1 - z0, 3)
}
