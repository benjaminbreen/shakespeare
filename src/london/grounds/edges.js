// The edges: laystalls outside the gates and by the river, the town ditch
// at Houndsditch with its plank bridges, pumps at street corners, the
// scaffold and gallows on Tower Hill and the gunners' yard by the Spital.
// See notes/grounds.md.
import { colour, note, patch, mound, post, railing, shade, sides, tub, cord } from './kit.js'
import { pump } from './markets.js'
import { circuit } from '../plan.js'

const { sin, cos, PI, floor, hypot, atan2, abs, max, min } = Math

const notes = {
  laystall: note('Refuse', 'A laystall', 'The common dunghill where the rakers of the wards tipped the street refuse. The laystalls stood outside the gates and by the river, and the dung went off by cart and boat to the market gardens.'),
  ditch: note('Water', 'Houndsditch', 'The town ditch outside the wall. Stow says it was called Houndsditch from the filth, dead dogs among it, thrown there; in his time it was much stopped up, and part had been enclosed and built on.'),
  bridge: note('Water', 'A plank bridge', 'Planks laid across the ditch for people going to the fields.'),
  scaffold: note('Justice', 'The scaffold on Tower Hill', 'Traitors of rank were beheaded on Tower Hill before the crowd. The City kept the scaffold, and a gallows stood near it.'),
  gallows: note('Justice', 'A gallows', 'Two posts and a beam. Felons were hanged at Tyburn; the Tower Hill gallows served the liberty.'),
  artillery: note('Archery', 'The gunners’ yard', 'Stow tells how the gunners of the Tower came weekly to the Artillery Yard by the Spital, the old Tasel Close, to shoot great and small pieces at a butt of earth.'),
  pump: note('Water', 'A pump', 'A bored elm trunk with a leather valve inside, worked by a handle. Several of the City’s old wells had lately been fitted with pumps.'),
  sewer: note('Water', 'A sewer mouth', 'A brick or timber outfall where a street channel ran down to the Thames, flushed only by the rain and the tide.'),
}

export function plan(g, add, context) {
  const bank = context.bank
  // Laystalls outside the gates and on the river bank.
  const lay = bank
    ? [['laystall-kent', 'Kent Street'], ['laystall-bermondsey', 'Bermondsey Street']]
    : [['laystall-aldersgate', 158, -48], ['laystall-cripplegate', 228, 40], ['laystall-aldgate', 32, 432],
        ['laystall-holborn', 190, -440], ['laystall-eastsmithfield', -160, 420], ['laystall-billingsgate', -258, 67], ['laystall-tower', -248, 205]]
  for (const [id, x, z] of lay) {
    let f
    if (typeof x === 'string') {
      const road = context.plan.roads.find((r) => r.name === x)
      const p = road?.points[road.points.length - 2]
      f = p && g.seek({ x: p[0], z: p[1], a: 0, w: 5.5, d: 4.5 }, { reach: 30, shrink: [1, 0.8] })
    } else f = g.seek({ x, z, a: 0.3, w: 5.5, d: 4.5 }, { reach: 18, shrink: [1, 0.8, 0.65] })
    if (!f) continue
    g.take(f, 0.8)
    add({
      ...f, id, name: 'A laystall', kind: 'laystall', range: 110, build: laystall,
      solid: [{ x: f.x, z: f.z, a: f.a, w: f.w * 0.75, d: f.d * 0.75 }],
      spots: [{ kind: 'laystall', x: f.x, z: f.z, a: f.a, r: max(f.w, f.d) / 2 + 1 }],
    })
  }
  if (bank) return
  // Houndsditch: the town ditch outside the wall from Bishopsgate to Aldgate.
  {
    const wall = circuit[6]
    const pieces = []
    let run = 0
    for (let i = 1; i < wall.length; i++) {
      const [x0, z0] = wall[i - 1], [x1, z1] = wall[i]
      const len = hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len
      // Outward, away from the City, is to the left going east.
      const nx = dz, nz = -dx
      const out = nx * (x0 - 60) + nz * (z0 - 300) > 0 ? 1 : -1
      for (let t = 1.5; t < len - 1.5; t += 3) {
        run += 3
        const x = x0 + dx * t + nx * out * 6.5, z = z0 + dz * t + nz * out * 6.5
        const f = { x, z, a: atan2(dx, dz), w: 4, d: 3.2 }
        if (!g.fits(f, 0.1, 0.6)) continue
        pieces.push({ ...f, bridge: run % 27 < 3 })
      }
    }
    if (pieces.length) {
      const cx = pieces.reduce((s, p) => s + p.x, 0) / pieces.length, cz = pieces.reduce((s, p) => s + p.z, 0) / pieces.length
      let spread = 0
      for (const p of pieces) { g.take(p, 0.2); spread = max(spread, hypot(p.x - cx, p.z - cz) + 3) }
      add({
        x: cx, z: cz, a: 0, w: 2 * spread, d: 2 * spread, id: 'houndsditch', name: 'Houndsditch', kind: 'ditch',
        range: 120, pieces, build: ditch,
        solid: pieces.filter((p) => !p.bridge).map((p) => ({ x: p.x, z: p.z, a: p.a, w: 3.0, d: 3.25 })),
        spots: pieces.filter((p) => p.bridge).map((p) => ({ kind: 'bridge', x: p.x, z: p.z, a: p.a, r: 2 }))
          // The ditch itself, every few pieces: refuse was thrown in all along it.
          .concat(pieces.filter((p, i) => !p.bridge && i % 4 === 0).map((p) => ({ kind: 'ditch', x: p.x, z: p.z, a: p.a, r: 2.5 }))),
        spread: true,
      })
    }
  }
  // The scaffold and gallows on Tower Hill.
  {
    const f = g.seek({ x: -150, z: 318, a: 0.4, w: 8, d: 6.5 }, { reach: 20, shrink: [1, 0.85] })
    if (f) {
      g.take(f, 0.8)
      add({ ...f, id: 'tower-hill', name: 'Tower Hill, the scaffold', kind: 'scaffold', range: 160, build: scaffold,
        solid: [{ x: f.x, z: f.z, a: f.a, w: 4.6, d: 4.6, off: [-f.w / 2 + 2.6, 0], top: 3.4 }, { x: f.x, z: f.z, a: f.a, w: 0.4, d: 0.4, off: [f.w / 2 - 1.2, -1.5] }, { x: f.x, z: f.z, a: f.a, w: 0.4, d: 0.4, off: [f.w / 2 - 1.2, 1.5] }],
        spots: [{ kind: 'scaffold', x: f.x, z: f.z, a: f.a, r: 5 }] })
    }
  }
  // The gunners' yard by the Spital.
  {
    const f = g.seek({ x: 235, z: 300, a: 0, w: 34, d: 12 }, { reach: 30, shrink: [1, 0.8], turns: [0, PI / 2, 0.4] })
    if (f) {
      g.take(f, 0.8)
      add({ ...f, id: 'artillery', name: 'The Artillery Yard', kind: 'butts', range: 160, build: artillery,
        solid: [{ x: f.x, z: f.z, a: f.a, w: 3, d: 5, off: [f.w / 2 - 1.6, 0] }],
        spots: [{ kind: 'butts', guns: true, x: f.x, z: f.z, a: f.a, r: f.w / 2, ends: [[f.x + cos(f.a) * (f.w / 2 - 2), f.z - sin(f.a) * (f.w / 2 - 2)], [f.x - cos(f.a) * (f.w / 2 - 3), f.z + sin(f.a) * (f.w / 2 - 3)]] }] })
    }
  }
  // Pumps at a few street corners.
  for (const [id, x, z] of [['pump-fenchurch', -92, 160], ['pump-markl', -198, 182], ['pump-oldbailey', 88, -302], ['pump-aldgate', 46, 418], ['pump-holborn', 160, -452], ['pump-crutched', -55, 352], ['pump-bevis', 60, 312]]) {
    const f = g.seek({ x, z, a: 0, w: 1.6, d: 1.8 }, { reach: 10, step: 1, turns: [0, PI / 2] })
    if (!f) continue
    g.take(f, 0.6)
    add({ ...f, id, name: 'A pump', kind: 'pump', range: 80, build: pumpSite,
      solid: [{ x: f.x, z: f.z, a: f.a, w: 1.2, d: 1.4 }],
      spots: [{ kind: 'conduit', pump: true, x: f.x, z: f.z, a: f.a, r: 1.2 }] })
  }
}

function* laystall(S, r) {
  const { s } = S
  const W = s.w / 2, D = s.d / 2
  patch(S, -W - 1, W + 1, -D - 1, D + 1, 0x5e4f3a, 0.016, 2, 'ground', 0.3)
  for (let i = 0; i < 6; i++) {
    const u = (r() - 0.5) * W, v = (r() - 0.5) * D
    mound(S, u, v, 2 + r() * 2, 0.7 + r() * 0.8, 1.8 + r() * 1.5, i % 2 ? colour.dung : 0x5d4c38, r(), 'ground')
  }
  // Straw, broken pots, oyster shells, bones, old rushes.
  for (let i = 0; i < 40; i++) {
    const t = r() * 2 * PI, d = r() * W, u = cos(t) * d, v = sin(t) * d * (D / W)
    const y = S.y(u, v) + 0.2 + r() * 0.6 * (1 - d / W)
    const k = r()
    if (k < 0.5) S.b.box(u, y, v, 0.5, 0.02, 0.06, r() < 0.5 ? colour.straw : 0x8c774a, [0.2, r() * 3, 0.1], 'straw')
    else if (k < 0.7) S.b.box(u, y, v, 0.12, 0.03, 0.08, r() < 0.5 ? 0xa9643d : 0x9a8a6a, [r(), r() * 3, 0], 'base')
    else if (k < 0.85) S.b.oval(u, y, v, 0.09, 0.02, 0.07, 0xd8d2c4, [0, r() * 3, 0])
    else S.b.box(u, y, v, 0.3, 0.04, 0.04, 0xe2d8c0, [0, r() * 3, 0], 'base')
  }
  S.b.rod([W - 0.5, S.y(W, 0) + 0.3, 0], [W - 0.2, S.y(W, 0) + 1.5, 0.3], 0.022, colour.ash)
  S.mark(0, S.y(0, 0) + 0.6, 0, max(W, D), notes.laystall)
  yield
}

function* ditch(S, r) {
  const { s } = S
  for (const p of s.pieces) {
    const u0 = p.x - s.x, v0 = p.z - s.z
    const y = S.y(u0, v0)
    S.flat.local(u0, y, v0, p.a, () => {
      const L = 1.6, w = p.w / 2
      // Sloping banks of mud and the foul water in the bottom.
      for (const sd of sides) S.flat.face([sd * w, 0.02, -L], [sd * w, 0.02, L], [sd * 0.9, -0.55, L], [sd * 0.9, -0.55, -L], shade(0x4f4130, 0.9 + 0.2 * r()), 'ground', [1, 1])
      S.flat.face([-0.9, -0.45, -L], [-0.9, -0.45, L], [0.9, -0.45, L], [0.9, -0.45, -L], 0x2e3326, 'glaze', [1, 1])
      if (r() < 0.4) S.flat.box((r() - 0.5) * 1.2, -0.42, (r() - 0.5) * 2, 0.4, 0.06, 0.2, r() < 0.5 ? 0x5a4a3a : 0x8c774a, [0, r() * 3, 0], 'base')
    })
    if (p.bridge) {
      S.b.local(u0, y, v0, p.a, () => {
        for (const k of [-0.3, 0, 0.3]) S.b.box(0, 0.08, k, p.w + 1.2, 0.07, 0.28, shade(colour.oakGrey, 0.9 + 0.1 * r()), [0, 0, (r() - 0.5) * 0.03], 'wood')
        for (const x of [-p.w / 2 - 0.3, p.w / 2 + 0.3]) S.b.box(x, 0.55, 0.55, 0.08, 1.1, 0.08, colour.oakGrey, null, 'wood')
        S.b.box(0, 1.0, 0.55, p.w + 0.6, 0.06, 0.06, colour.oakGrey, null, 'wood')
      })
      S.mark(u0, y + 0.3, v0, 1.2, notes.bridge)
    }
  }
  const p = s.pieces[floor(s.pieces.length / 2)]
  S.mark(p.x - s.x, S.y(p.x - s.x, p.z - s.z), p.z - s.z, 2, notes.ditch)
  yield
}

function* scaffold(S, r) {
  const { s } = S
  const u = -s.w / 2 + 2.6, y = S.y(u, 0)
  S.b.local(u, y, 0, 0, () => {
    const W = 4.4, H = 2.2
    for (const x of [-W / 2, 0, W / 2]) for (const z of [-W / 2, 0, W / 2]) S.b.box(x, H / 2, z, 0.22, H, 0.22, colour.oakGrey, null, 'wood')
    for (const sd of sides) {
      S.b.beam([-W / 2, 0.2, sd * W / 2], [W / 2, H - 0.2, sd * W / 2], 0.1, 0.1, colour.oakGrey)
      S.b.beam([sd * W / 2, 0.2, -W / 2], [sd * W / 2, H - 0.2, W / 2], 0.1, 0.1, colour.oakGrey)
    }
    for (let k = 0; k < 9; k++) S.b.box(-W / 2 + 0.25 + k * 0.49, H + 0.03, 0, 0.47, 0.06, W + 0.2, shade(0x8a7660, 0.9 + 0.08 * (k % 2)), null, 'wood')
    // A rail round the edge, the block and straw.
    for (const sd of sides) {
      S.b.box(0, H + 1.0, sd * (W / 2 + 0.05), W, 0.08, 0.08, colour.oakGrey, null, 'wood')
      S.b.box(sd * (W / 2 + 0.05), H + 1.0, 0, 0.08, 0.08, W, colour.oakGrey, null, 'wood')
      for (const t of [-1, 0, 1]) {
        S.b.box(t * W / 2, H + 0.5, sd * (W / 2 + 0.05), 0.08, 1, 0.08, colour.oakGrey, null, 'wood')
        S.b.box(sd * (W / 2 + 0.05), H + 0.5, t * W / 2, 0.08, 1, 0.08, colour.oakGrey, null, 'wood')
      }
    }
    S.b.box(0, H + 0.3, 0, 0.5, 0.5, 0.9, 0x6f5a45, null, 'wood')
    S.b.box(0.1, H + 0.07, 0.6, 1.4, 0.04, 1.2, colour.straw, [0, 0.3, 0], 'straw')
    // Steps up on the near side.
    for (let k = 0; k < 9; k++) S.b.box(W / 2 + 0.5 + (8 - k) * 0.28, 0.12 + k * 0.24, 0, 0.3, 0.06, 1.0, 0x8a7660, null, 'wood')
  })
  S.mark(u, y + 2.6, 0, 2.5, notes.scaffold, 1)
  // The gallows.
  const g = s.w / 2 - 1.2, Y = S.y(g, 0)
  for (const v of [-1.5, 1.5]) S.b.box(g, Y + 2.3, v, 0.24, 4.6, 0.24, 0x5e5144, null, 'wood')
  S.b.box(g, Y + 4.5, 0, 0.24, 0.24, 3.6, 0x5e5144, null, 'wood')
  for (const v of [-1.5, 1.5]) S.b.beam([g, Y + 3.7, v], [g, Y + 4.4, v - Math.sign(v) * 0.7], 0.12, 0.12, 0x5e5144)
  S.mark(g, Y + 3, 0, 1.5, notes.gallows, 2)
  yield
}

function* artillery(S, r) {
  const { s } = S
  const W = s.w / 2, D = s.d / 2
  patch(S, -W, W, -D, D, colour.turfDark, 0.012, 5, 'ground', 0.2)
  // A great butt of earth at the far end.
  const u = W - 1.6, y = S.y(u, 0)
  for (let k = 0; k < 5; k++) S.b.box(u + k * 0.15, y + 0.4 + k * 0.6, 0, 3 - k * 0.4, 0.62, 5 - k * 0.5, shade(colour.clay, 0.85 + 0.06 * k), null, 'ground')
  S.b.box(u - 1.45, y + 1.5, 0, 0.06, 1.2, 1.2, 0xe8e0cc, null, 'wood')
  S.b.cyl(u - 1.5, y + 1.5, 0, 0.3, 0.3, 0.02, 0x2b2520, 10, [0, 0, PI / 2])
  // A railed standing for the gunners and a field piece on its carriage.
  railing(S, [-W + 1, -D + 1], [-W + 1, D - 1], { h: 1, rails: 2 })
  const g = -W + 4, Y = S.y(g, 0)
  S.b.local(g, Y, 0, PI / 2, () => {
    for (const sd of sides) S.b.cyl(sd * 0.55, 0.55, 0, 0.55, 0.55, 0.1, 0x5e4a38, 12, [0, 0, PI / 2])
    S.b.box(0, 0.55, -0.4, 0.5, 0.3, 2.2, 0x6b5a48, [0.25, 0, 0], 'wood')
    S.b.cyl(0, 0.85, 0.4, 0.11, 0.15, 1.9, 0x6e5a3a, 10, [PI / 2 - 0.08, 0, 0])
  })
  for (let k = 0; k < 4; k++) S.b.ball(g + 0.6 + k * 0.25, Y + 0.08, 1.4, 0.14, 0.14, 0.14, 0x2e2a26, null, 6)
  S.mark(0, S.y(0, 0) + 1, 0, max(W, D), notes.artillery)
  yield
}

function* pumpSite(S, r) {
  pump(S, 0, 0, 0, r)
  yield
}
