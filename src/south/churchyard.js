// The buildings of the south churchyard: St Paul's School, the porch of the
// south transept door, the cloister with the chapter house and St Gregory's,
// and the wall that closes the yard by St Michael's. Each keeps the plan and
// the solid of the blockout's mass. See "How the buildings look" in Route.md.
import { fall } from './plan.js'
import { tone, hall, facade, hole, opening, pierced, buttress, course, plinth, parapet, kentish } from './kit.js'
const { PI, max } = Math

// St Paul's School, refounded by Colet in 1512 at the east end of the
// churchyard. Its outside is not recorded before the Fire. Here the school
// room is one high storey of brick with stone dressings and tall windows,
// its gable to the way from Cheapside, and the master's house behind it.
export function school(b, solid) {
  const brick = { wall: tone.brick, skin: 'brick', plinth: tone.rag, quoins: tone.dressing }
  const tall = (f, n, from = 0.12) =>
    Array.from({ length: n }, (_, k) => ({ u: f.len * (from + ((1 - 2 * from) * k) / max(1, n - 1)), y: f.floor + 1.9, w: 2.1, h: 3.6, lights: 3, head: 'four', label: true, depth: 0.42 }))
  hall(b, [-68, -44, -60, -49], 8.2, {
    ...brick,
    ridge: 'x',
    roof: { c: tone.tile, pitch: 1 },
    faces: {
      w: (f) => tall(f, 5),
      n: (f) => [
        { u: f.len / 2, y: f.floor + 3.0, w: 3.4, h: 4.6, lights: 5, head: 'four', label: true, depth: 0.45 },
        { u: f.len / 2, y: f.floor + 9.2, w: 1.2, h: 1.4, lights: 2, label: true },
      ],
      s: (f) => [{ u: f.len / 2, y: f.floor + 2.4, w: 2.6, h: 3.8, lights: 4, head: 'four', label: true, depth: 0.42 }],
    },
    dress: (side, f) => {
      if (side === 'w') for (const t of [0.215, 0.405, 0.595, 0.785]) buttress(b, f.len * t, 6.8, 0.7, 0.6, tone.darkBrick, 'brick')
      if (side === 'n') course(b, 0, f.len, f.floor + 8.1, tone.dressing, 0.18, 0.14)
    },
    chimneys: [[-62, -49.6, 1.2]],
  })
  hall(b, [-68, -44, -49, -42], 6.6, {
    ...brick,
    ridge: 'x',
    roof: { c: tone.oldTile, pitch: 0.95 },
    faces: {
      n: (f) => [
        { u: f.len * 0.5, y: f.ground(f.len * 0.5) + 0.02, w: 1.3, h: 2.5, head: 'four', fill: 'door', label: true, depth: 0.4 },
        { u: f.len * 0.5, y: f.floor + 4.1, w: 1.6, h: 1.4, lights: 3, label: true },
      ],
      s: (f) => [{ u: f.len * 0.5, y: f.floor + 1.3, w: 1.6, h: 1.4, lights: 3, label: true }],
    },
    chimneys: [[-52, -44.6, 1.0]],
  })
  solid([-68, -44, -60, -42])
}

// A porch before the south transept door: two stages of ashlar between
// buttresses, a deep pointed arch with the door at its back, an empty niche
// and a coped gable with a cross. Its form is an analogy with the great
// church porches of the time; the cathedral's own south porch is not recorded.
export function southDoor(b, solid) {
  const x = -79.6,
    z = -158
  const plan = [x - 1.9, x + 0.4, z - 3.7, z + 3.7]
  hall(b, plan, 6.4, {
    wall: tone.ashlar,
    skin: 'stone',
    ridge: 'x',
    base: 0.5,
    roof: { c: tone.lead, skin: 'plaster', pitch: 0.95, ends: 'coped', eave: 0.15 },
    faces: {
      s: (f) => [
        { u: f.len / 2, y: 0.02, w: 2.6, h: 4.3, head: 'point', fill: 'door', label: true, depth: 1.7, leaf: 0x4a2e1f },
        // An empty niche over the arch, its image long since taken down.
        { u: f.len / 2, y: 4.95, w: 0.7, h: 1.3, head: 'point', fill: 'dark', depth: 0.3, sill: false },
      ],
    },
    dress: (side, f) => {
      if (side !== 's') return
      for (const u of [0.35, f.len - 0.35]) buttress(b, u, 7.2, 0.7, 1.0)
      course(b, 0.7, f.len - 0.7, 4.7, tone.dressing, 0.18, 0.16)
      b.box(f.len / 2, 4.88, 0.12, 1.0, 0.14, 0.3, tone.dressing, null, 'stone')
    },
  })
  // A cross on the gable.
  const top = 6.4 + 3.7 * 0.95
  b.box(x - 1.9, top + 1.25, z, 0.16, 1.1, 0.16, tone.dressing, null, 'stone')
  b.box(x - 1.9, top + 1.45, z, 0.16, 0.14, 0.62, tone.dressing, null, 'stone')
  solid([x - 2.2, x, z - 4.3, z + 4.3])
}

// The chapter house and its two-storey cloister, built in 1332 in the angle
// of the nave and the south transept, with St Gregory's against the nave
// further west (Route.md, after Stow and Benham). Hollar's view in Dugdale
// (1658) shows the octagon rising from the middle of the cloister. The
// cloister's plan and the window patterns here are invented.
export function cloister(b, solid) {
  const x0 = -96,
    x1 = -52,
    z0 = -240,
    z1 = -178
  const walk = {
    wall: tone.ashlar,
    skin: 'stone',
    parapet: true,
    roof: { flat: true },
    plinth: tone.rag,
  }
  // The upper walk has windows over a blind lower wall, between buttresses.
  const upper = (f) => {
    const n = Math.max(2, Math.round(f.len / 4.4))
    return Array.from({ length: n }, (_, k) => ({ u: (f.len * (k + 0.5)) / n, y: f.floor + 4.4, w: 1.7, h: 2.4, lights: 2, head: 'point', label: true }))
  }
  const bays = (side, f) => {
    const n = Math.max(2, Math.round(f.len / 4.4))
    for (let k = 0; k <= n; k++) buttress(b, (f.len * k) / n, 7.2, 0.6, 0.7)
    course(b, 0, f.len, f.floor + 3.9, tone.dressing, 0.16, 0.14)
  }
  hall(b, [x0, x1, z1 - 8, z1], 8, { ...walk, ridge: 'x', faces: { e: upper }, dress: bays })
  hall(b, [x0, x1, z0, z0 + 8], 8, { ...walk, ridge: 'x', faces: { w: upper }, dress: bays })
  hall(b, [x0, x0 + 8, z0 + 8, z1 - 8], 8, { ...walk, ridge: 'z', faces: { s: upper }, dress: bays })
  // The chapter house in the garth: eight walls of tall traceried windows
  // between buttresses, over the cloister roof, under a lead roof.
  const cx = -74,
    cz = -209,
    r = 9.5,
    g = fall(cx),
    top = g + 17
  const side = 2 * r * Math.tan(PI / 8)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    const ox = cx + r * Math.cos(a),
      oz = cz + r * Math.sin(a)
    const tx = -Math.sin(a),
      tz = Math.cos(a)
    // From one corner to the next, looking outward.
    const p = [ox + (tx * side) / 2, oz + (tz * side) / 2],
      q = [ox - (tx * side) / 2, oz - (tz * side) / 2]
    facade(b, p, q, (len) => {
      const w = hole({ u: len / 2, y: g + 8.6, w: 4.6, h: 7.4, lights: 4, head: 'point', label: true, depth: 0.5 })
      pierced(b, len, top, [w], tone.ashlar, 'stone', () => g)
      opening(b, w)
      course(b, -0.05, len + 0.05, g + 8.3, tone.dressing, 0.18, 0.16)
      parapet(b, -0.05, len + 0.05, top, 0.9)
      buttress(b, 0, 16.4, 0.9, 1.3, tone.ashlar, 'stone', g)
      b.box(0, top + 1.6, 0.65, 0.5, 2.6, 0.5, tone.dressing, null, 'stone')
      b.cyl(0, top + 3.4, 0.65, 0.02, 0.3, 1.1, tone.dressing, 4, null, 'stone')
    })
  }
  // A low pyramid of lead and a small lantern.
  const lead = 3.6
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 - PI / 8,
      e = a + PI / 4,
      R = r / Math.cos(PI / 8)
    b.face([cx + R * Math.cos(e), top + 0.2, cz + R * Math.sin(e)], [cx + R * Math.cos(a), top + 0.2, cz + R * Math.sin(a)], [cx, top + lead, cz], [cx, top + lead, cz], tone.lead, 'plaster')
  }
  b.cyl(cx, top + lead + 0.6, cz, 0.7, 0.8, 1.4, tone.lead, 8, null, 'plaster')
  b.cyl(cx, top + lead + 1.7, cz, 0.04, 0.85, 0.9, tone.lead, 8, null, 'plaster')
  // St Gregory's, the petty canons' parish church against the nave: rubble
  // walls, a steep tiled roof and a small tower, all invented.
  hall(b, [-72, -52, -254, -240], 9, {
    wall: tone.rag,
    skin: 'stone',
    ridge: 'z',
    quoins: tone.dressing,
    roof: { c: tone.oldTile, pitch: 0.9, ends: 'coped' },
    faces: {
      s: (f) => [0.3, 0.7].map((t) => ({ u: f.len * t, y: f.floor + 2.6, w: 1.8, h: 3.4, lights: 2, head: 'point', label: true })),
      e: (f) => [{ u: f.len * 0.5, y: f.floor + 3, w: 2.6, h: 4.2, lights: 3, head: 'point', label: true }],
    },
  })
  kentish(b, -70.2, -251.8, 4.8, 17, { c: tone.rag, turret: 'se', windows: ['s'] })
  solid([x0, x1, z0, z1])
  solid([-73, -52, -255, -240])
}

// The wall that closes the yard behind the houses south of Cheapside from
// the churchyard. The precinct was walled under the licence of 1285 (Stow);
// this stretch, its height and its small gate are invented.
export function yardWall(b) {
  const x = -32.8,
    z0 = -69.3,
    z1 = -41
  const h = 3.1
  for (const [p, q] of [
    [
      [x - 0.35, z0],
      [x - 0.35, z1],
    ],
    [
      [x + 0.35, z1],
      [x + 0.35, z0],
    ],
  ])
    facade(b, p, q, (len) => {
      const gate = hole({ u: len * 0.42, y: 0.02, w: 1.3, h: 2.35, head: 'four', fill: 'door', depth: 0.35, leaf: 0x5a3c28 })
      pierced(b, len, h, [gate], tone.rag, 'stone')
      opening(b, gate)
      plinth(b, 0, len, 0.4, tone.rag, 0.1)
      for (let k = 1; k < 6; k++) if (k !== 2) buttress(b, (len * k) / 6, 2.4, 0.5, 0.45, tone.rag)
    })
  // The coping, and the ends of the wall.
  b.box(x, h + 0.09, (z0 + z1) / 2, 0.92, 0.18, z1 - z0 + 0.1, tone.dressing, null, 'stone')
  b.box(x, h + 0.23, (z0 + z1) / 2, 0.4, 0.12, z1 - z0 + 0.1, tone.dressing, [0, 0, 0], 'stone')
  for (const z of [z0, z1]) b.box(x, h / 2 - 0.2, z, 0.7, h + 0.4, 0.04, tone.rag, null, 'stone')
  // Weeds along the foot and in the coping.
  for (let i = 0; i < 18; i++) {
    const z = z0 + 1 + ((i * 7.31) % (z1 - z0 - 2)),
      s = i % 2 ? 1 : -1
    b.box(x + s * 0.42, 0.12, z, 0.12, 0.24 + (i % 3) * 0.08, 0.5 + (i % 4) * 0.15, tone.green, null, 'base')
  }
}
