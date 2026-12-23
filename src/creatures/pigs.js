// Pigs. livestock.js moves them; pigPose bends them. One body is sculpted
// and shared (net.js); each pig gets its own size, ears and coat.
import * as T from 'three'
import { finishBuild } from '../world/build.js'
import { sides, smooth, clamp, wave, template, bones, clothe } from './body.js'
import { mesh } from './net.js'
import { jawed, lining, chinned, lid } from './near.js'
import { along, chance, weighted, clay, limbs, stem, eye, ear, lock, nostril, mark, graze, legs, vectors } from './hoofed.js'

const { sin, cos, PI, max, abs, floor } = Math
const { unit, plus } = vectors
const C = (c) => new T.Color(c)

// Pigs of the time were long-legged, long-snouted and bristled, more like a
// wild boar than a modern pig, and came in many colours. Town pigs foraged
// in lanes and yards. `odds` are a judgement.
const pigCoats = [
  { odds: 3, body: 0x625045, dark: 0x3a2e27, light: 0x837163 }, // rusty
  { odds: 1.5, body: 0x7d6e5c, dark: 0x4f4439, light: 0x9b8c79 }, // sandy
  { odds: 2, body: 0x5f5043, dark: 0x352c25, light: 0x7b6959, brindle: true },
  { odds: 2, body: 0x37302d, dark: 0x1f1b19, light: 0x544941 }, // black
  { odds: 2, body: 0x90836f, dark: 0x665a4c, light: 0xa39581, spot: 0x322b28, pink: true },
  { odds: 1.5, body: 0x3b332f, dark: 0x211c1a, light: 0x57493f, belt: 0x9c8b79, pink: true },
]

const pigHead = along([0, 0.622, 0.355], 0.5)
// `near`: with a mouth that opens, for a close look (near.js).
export function pigShape(near = false) {
  const { shapes, ell, cone } = clay()
  const b = {
    trunk: [null, 0, 0.44, 0],
    neck: ['trunk', 0, 0.44, 0.19],
    head: ['neck', 0, 0.535, 0.36],
    tail: ['trunk', 0, 0.575, -0.405],
    earL: ['head', 0.04, 0.6, 0.38],
    earR: ['head', -0.04, 0.6, 0.38],
  }
  if (near) b.jaw = ['head', ...pigHead.at(0, -0.1, 0.06)]
  limbs(b, [
    ['F', [0.075, 0.51, 0.16], [0.07, 0.2, 0.188], [0.07, 0.072, 0.178]],
    ['H', [0.075, 0.51, -0.27], [0.072, 0.253, -0.372], [0.072, 0.074, -0.348]],
  ])
  // Narrow and flat-sided under an arched ridge of a back.
  const w = { k: 0.024 }
  ell([0, 0.495, 0.05], [0.103, 0.165, 0.25], 'trunk', 'body', w)
  ell([0, 0.43, -0.05], [0.096, 0.115, 0.22], 'trunk', 'belly', w)
  ell([0, 0.49, 0.17], [0.092, 0.16, 0.13], 'trunk', 'body', w)
  ell([0, 0.55, -0.17], [0.08, 0.1, 0.17], 'trunk', 'body', w)
  ell([0, 0.52, -0.29], [0.085, 0.115, 0.115], 'trunk', 'body', w)
  const ridge = { k: 0.018, sx: 0.55 }
  cone([0, 0.645, 0.21], [0, 0.672, 0.02], 0.038, 0.04, 'trunk', 'back', ridge)
  cone([0, 0.672, 0.02], [0, 0.652, -0.19], 0.04, 0.042, 'trunk', 'back', ridge)
  cone([0, 0.652, -0.19], [0, 0.565, -0.385], 0.042, 0.034, 'trunk', 'back', { k: 0.018, sx: 0.8 })
  // A deep neck running straight into the head.
  cone([0, 0.525, 0.19], [0, 0.535, 0.345], 0.125, 0.088, 'neck', 'neck', { k: 0.022, sx: 0.72 })
  cone([0, 0.635, 0.2], [0, 0.6, 0.35], 0.036, 0.03, 'neck', 'neck', { k: 0.016, sx: 0.7 })
  ell([0, 0.445, 0.34], [0.05, 0.05, 0.075], 'neck', 'neck', { k: 0.018 })
  const H = pigHead
  const h = (c, r, tag, o = {}) => ell(H.at(...c), r, 'head', tag, { rot: H.rot, k: 0.01, ...o })
  const hc = (a, z, ra, rb, tag, o = {}) => cone(H.at(...a), H.at(...z), ra, rb, 'head', tag, { k: 0.01, ...o })
  h([0, -0.05, 0.03], [0.053, 0.05, 0.07], 'head', { k: 0.014 })
  h([0, -0.03, 0.085], [0.04, 0.026, 0.055], 'head')
  hc([0, -0.062, 0.09], [0, -0.066, 0.25], 0.051, 0.0345, 'face', { sx: 0.88 })
  hc([0, -0.043, 0.12], [0, -0.05, 0.275], 0.024, 0.02, 'face', { k: 0.008 })
  // The cheek comes forward over the hinge of the jaw.
  if (near) for (const s of sides) h([s * 0.031, -0.1, 0.1], [0.02, 0.036, 0.05], 'cheek')
  hc([0, -0.067, 0.25], [0, -0.066, 0.292], 0.0335, 0.034, 'muzzle', { k: 0.006 })
  h([0, -0.064, 0.306], [0.04, 0.0365, 0.0095], 'nose', { k: 0.003, rot: [H.rot[0] - 0.12, 0, 0] }) // the disc
  if (!near) hc([0, -0.127, 0.08], [0, -0.108, 0.24], 0.033, 0.0155, 'jaw', { k: 0.007 })
  else {
    cone(H.at(0, -0.128, 0.09), H.at(0, -0.1175, 0.235), 0.027, 0.0165, 'jaw', 'jaw', { k: 0.008, sx: 1.05 })
    ell(H.at(0, -0.1135, 0.238), [0.0175, 0.0125, 0.024], 'jaw', 'jaw', { rot: H.rot, k: 0.006 })
    for (const s of sides) ell(H.at(s * 0.018, -0.12, 0.125), [0.012, 0.02, 0.05], 'jaw', 'jaw', { rot: H.rot, k: 0.01 })
  }
  for (const s of sides) {
    h([s * 0.034, -0.092, 0.055], [0.028, 0.052, 0.064], 'cheek')
    h([s * 0.038, -0.028, 0.115], [0.015, 0.013, 0.026], 'head', { k: 0.006 }) // brow
    h([s * 0.0525, -0.043, 0.128], [0.009, 0.009, 0.012], 'head', { k: 0.004, cut: true })
  }
  for (const [s, side] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const u = side + 'Fu',
      l = side + 'Fl',
      f = side + 'Ff',
      U = side + 'Hu',
      L = side + 'Hl',
      G = side + 'Hf'
    const fine = { k: 0.007 }
    // Shoulder, elbow, forearm, knee, cannon.
    cone([s * 0.062, 0.575, 0.14], [s * 0.074, 0.43, 0.205], 0.06, 0.056, u, 'shoulder', { k: 0.02, sx: 0.66 })
    cone([s * 0.074, 0.43, 0.2], [s * 0.074, 0.36, 0.155], 0.052, 0.042, u, 'shoulder', { k: 0.016, sx: 0.76 })
    cone([s * 0.074, 0.37, 0.165], [s * 0.07, 0.23, 0.187], 0.043, 0.0245, u, 'leg', { k: 0.012, sx: 0.78 })
    ell([s * 0.07, 0.203, 0.19], [0.0235, 0.029, 0.0235], l, 'leg', fine)
    cone([s * 0.07, 0.185, 0.188], [s * 0.07, 0.09, 0.182], 0.018, 0.0165, l, 'shank', fine)
    ell([s * 0.07, 0.074, 0.178], [0.021, 0.021, 0.021], f, 'shank', fine)
    // Ham, stifle, gaskin, hock.
    cone([s * 0.056, 0.525, -0.285], [s * 0.076, 0.41, -0.215], 0.092, 0.055, U, 'haunch', { k: 0.02, sx: 0.66 })
    cone([s * 0.046, 0.51, -0.36], [s * 0.066, 0.36, -0.325], 0.038, 0.034, U, 'haunch', { k: 0.018, sx: 0.8 })
    cone([s * 0.076, 0.4, -0.235], [s * 0.072, 0.275, -0.355], 0.047, 0.023, U, 'leg', { k: 0.012, sx: 0.66 })
    cone([s * 0.07, 0.37, -0.335], [s * 0.072, 0.285, -0.388], 0.018, 0.011, U, 'leg', { k: 0.008 })
    ell([s * 0.072, 0.278, -0.392], [0.012, 0.018, 0.011], L, 'leg', { k: 0.006 })
    ell([s * 0.072, 0.253, -0.373], [0.0195, 0.029, 0.0215], L, 'leg', fine)
    cone([s * 0.072, 0.235, -0.371], [s * 0.072, 0.092, -0.352], 0.0175, 0.0165, L, 'shank', { ...fine, sx: 0.9 })
    ell([s * 0.072, 0.076, -0.348], [0.021, 0.021, 0.021], G, 'shank', fine)
    for (const [bone, x0, z] of [
      [f, 0.07, 0.178],
      [G, 0.072, -0.348],
    ])
      for (const e of sides) {
        const x = s * x0 + e * 0.0125
        cone([x, 0.06, z + 0.004], [x, 0.042, z + 0.014], 0.0125, 0.0125, bone, 'shank', { k: 0.004 })
        cone([x, 0.025, z + 0.01], [x - e * 0.002, 0.01, z + 0.042], 0.0135, 0.008, bone, 'hoof', { k: 0.003, sx: 0.84 })
        cone([x, 0.011, z + 0.002], [x, 0.008, z + 0.034], 0.0115, 0.008, bone, 'hoof', { k: 0.003, sx: 0.9 })
        // Dewclaws: longer than a cow's and set out to the sides.
        cone([s * x0 + e * 0.016, 0.062, z - 0.018], [s * x0 + e * 0.019, 0.042, z - 0.022], 0.007, 0.005, bone, 'hoof', { k: 0.003 })
      }
  }
  const snout = H.at(0, -0.09, 0.312)
  return {
    bones: b,
    shapes,
    k: 0.022,
    mesh: near ? jawed : mesh,
    jaw: { most: [1300], cell: () => 0.0052, finest: 0.0052 },
    finest: 0.0066,
    cell: (x, y, z) => (y < 0.09 ? 0.0066 : z > 0.43 ? 0.0066 : y < 0.32 || z > 0.36 ? 0.0132 : 0.0264),
    care: (x, y, z) => (z > 0.36 ? 7 : y < 0.3 ? 4 : 1),
    most: near ? [5200] : [1950, 1950],
    soft: (x, y) => (y > 0.36 ? 0.022 : 0.011),
    head: H,
    gait: { stride: 0.7, duty: 0.6, lift: 0.045, foot: 0.7, root: graze(b, snout, [1.4, -0.62], 0.004) },
  }
}

// Two numbers from the flock's own run of chance, whatever the pig needs, so
// that a change here does not move the rest of the flock.
export const pig = (rig, r) => finishBuild(pigSteps(rig, floor((r() + r()) * 5e8)))
export function* pigSteps(rig, seed, near = false) {
  const t = near ? yield* template('pig, near', () => pigShape(true)) : yield* template('pig', () => pigShape())
  const r = chance(seed, 3), other = chance(seed, 11)
  // Two in three have slept in the road, all on the one side.
  const lain = other() < 0.66 ? (other() < 0.5 ? 1 : -1) : 0
  const c = weighted(r, pigCoats)
  // About 0.65 to 0.75 m at the shoulder.
  const size = 0.93 + r() * 0.14
  const { root, named, at } = bones(rig, rig.top, t)
  root.scale.setScalar(size)
  const body = C(c.body).multiplyScalar(0.9 + 0.2 * r()),
    dark = C(c.dark),
    light = C(c.light),
    spot = c.spot ? C(c.spot) : null,
    belt = c.belt ? C(c.belt) : null,
    skin = C(c.pink ? 0x9c7a6c : 0x6b554a),
    mud = C(0x5c4e3d),
    disc = C(c.pink ? 0xa27f73 : 0x5b4a44),
    horn = C(0x342c26),
    col = C(0)
  const off = r() * 10
  const mucky = 0.5 + 0.5 * r()
  const from = 0.0 + 0.05 * r(),
    wide = 0.1 + 0.08 * r()
  const H = t.head
  // How thick the road lies on it here: over the whole of that side, with a
  // broken edge along the back and down the middle of its face.
  const caked = (x, y, z) => {
    if (!lain) return 0
    const m = wave(x * 0.6 + off, y, z, 26), n = wave(x + off, y, z, 90)
    return smooth(-0.004, 0.012, lain * x - (z > 0.36 ? 0.004 : 0.012) + 0.011 * m + 0.006 * n) * smooth(0.69, 0.655, y + 0.02 * m + 0.008 * n)
  }
  const road = C(0x7d6a50), wet = C(0x4d3f2e)
  const paint = (x, y, z, tag, nx, ny) => {
      if (tag === 'hoof') return col.copy(horn).lerp(mud, 0.5 * smooth(0.03, 0, y))
      if (tag === 'nose') return col.copy(disc)
      const m = wave(x + off, y, z, 17)
      col.copy(body)
      if (belt) col.lerp(belt, smooth(0.03, 0.012, abs(z - from - 0.1 - 0.012 * m) - wide * 0.5))
      if (spot) col.lerp(spot, smooth(0.3, 0.42, wave(x * 0.7 + off, y, z, 13) + 0.12 * wave(x, y, z + off, 60)))
      // Bristle thick and dark along the back, thin on the belly and behind
      // the elbows, where the skin shows.
      col.lerp(dark, 0.6 * smooth(0.58, 0.68, y) * smooth(0.45, 0.36, z) + 0.1 * m)
      col.lerp(light, 0.3 * smooth(0.1, -0.6, ny))
      col.lerp(skin, 0.45 * smooth(-0.1, -0.8, ny) + (tag === 'muzzle' ? 0.5 : tag === 'face' ? 0.2 : 0))
      const low = smooth(0.36, 0.08, y + 0.04 * m) + 0.5 * smooth(0.45, 0.34, y + 0.03 * m)
      col.lerp(mud, clamp(low * mucky) * 0.85)
      const k = caked(x, y, z)
      if (k > 0.01) {
        const thick = wave(x + 3, y + off, z, 21) + 0.5 * wave(x, y + 1, z + off, 52), fine = wave(x, y, z + off, 150)
        // Close to, the mud itself lies over this (pelt.js), and this is what
        // shows in the cracks.
        col.lerp(near ? wet : road.clone().lerp(wet, clamp(0.4 + 0.5 * thick + 0.12 * fine)), k * (tag === 'nose' ? 0.5 : 0.97))
      }
      return col
    }
  const cover = (tag, y, x, z) => (tag === 'nose' ? 'wet' : caked(x, y, z) > 0.5 ? 'bare' : c.brindle && y > 0.3 && tag !== 'muzzle' ? 'brindle' : tag === 'back' || tag === 'neck' ? 'fur' : 'hair')
  const maw = near && { H, v: -0.1, half: 0.0225, from: 0.1, to: 0.262 }
  const inside = near && lining(H, maw)
  clothe(rig, t, named, near ? inside.lined(paint) : paint, cover)
  if (near) chinned(rig, t, named, paint, cover, { ...maw, ...inside, tongue: { wide: 0.0125, high: 0.007, to: 0.245, color: c.pink ? 0xa5645a : 0x7a4d48 }, teeth: { n: 6, half: 0.0115, tall: 0.0085, back: 0.006, round: 0.006, color: 0xb7a274 } })
  const lids = []
  const black = C(0x0c0807)
  // Pricked or half falling, both ears much the same.
  const fall = r() < 0.55 ? 0.05 + 0.15 * r() : 0.5 + 0.35 * r()
  for (const s of sides) {
    nostril(rig, named.head, t, H.at(s * 0.0145, -0.06, 0.318), H.way(0, 0.12, 1), H.way(s * 0.2, 1, 0), 0.0102, 0.0062, black)
    ear(rig, named[s > 0 ? 'earL' : 'earR'], H.at(s * 0.036, -0.006, 0.015), H.way(s * 0.62, 0.95 - 0.55 * fall, 0.18 + 0.75 * fall), H.way(s * 0.45, -0.25 - fall, 0.85 - 0.4 * fall), { long: 0.115 + 0.03 * fall, wide: 0.04, cup: 0.55, hang: 0.55 * fall, back: s === lain ? road.clone().lerp(wet, 0.6) : body.clone().lerp(dark, 0.45), inside: skin, pointed: 1.15, kind: 'hair' })
    eye(rig, named.head, H.at(s * 0.037, -0.043, 0.128), H.way(s, 0.26, 0.14), H.way(0, -0.1, 1), 0.0112, { wide: 0.95, iris: C(near ? 0x6b4425 : 0x2a1a10), pupil: near ? C(0x070504) : null, lid: caked(s, 0.5, 0.42) > 0.5 ? wet : body.clone().lerp(dark, 0.5).lerp(skin, 0.3), open: near ? 0.62 : 0.5, fine: near })
    if (near) lids.push(lid(rig, named.head, at.head, H.at(s * 0.037, -0.043, 0.128), H.way(s, 0.26, 0.14), H.way(0, -0.1, 1), 0.0112, { color: caked(s, 0.5, 0.42) > 0.5 ? wet : body.clone().lerp(dark, 0.4).lerp(skin, 0.3), wide: 1.05, open: 0.62, reach: 1.09 }))
    const line = [0.278, 0.238, 0.198, 0.16].map((u, i) => [u, -0.1 + 0.001 * i])
    if (!near) mark(rig, named.head, t, [0.0016, -0.0016].map((q) => line.map(([u, v]) => H.at(s * 0.075, v + q, u))), H.way(-s, 0, 0), black.clone().lerp(dark, 0.4), { kind: 'bare', flip: s > 0 })
  }
  // The mane: bristles from the poll to the loins, each row lying back over
  // the next. They bend with the neck.
  const mane = 88
  for (let i = 0; i < mane; i++) {
    const f = (i + r() * 0.8) / mane
    const z = 0.375 - 0.72 * f ** 1.1
    const x = (r() - 0.5) * 0.04
    const p = t.f.cast(x, 0.85, z, 0, -1, 0, 0.5)
    const long = (0.05 + 0.04 * r()) * (1 - 0.5 * smooth(0.55, 1, f))
    const d = unit([x * 9, 0.62 - 0.3 * f + 0.3 * r(), -1])
    const move = t.hold(...p).map(([n, w]) => [named[n], w])
    lock(rig, null, plus(p, [0, -0.006, 0]), plus(p, d, long), 0.009 + 0.006 * r(), col.copy(dark).lerp(body, 0.45 * r()).multiplyScalar(0.85 + 0.3 * r()), {
      face: [1, 0, 0.1],
      sag: [0, -0.3 * long, 0],
      tip: 0.1,
      dark: 0.75,
      on: () => move,
    })
  }
  // The tail: slim, with a loose bend or nearly straight, and a tuft.
  const curl = r() < 0.4 ? 1 : 0.25
  const pts = Array.from({ length: 6 }, (_, i) => {
    const f = i / 5
    return [0.03 * curl * sin(f * 5), 0.578 - 0.2 * f + 0.05 * curl * sin(f * PI), -0.398 - 0.035 * sin(f * PI * 0.8) - 0.02 * curl * sin(f * 4)]
  })
  stem(rig, named.tail, pts, (f) => 0.0115 - 0.006 * f, (f) => col.copy(body).lerp(skin, 0.3 * (1 - f)).lerp(dark, 0.4 * f), { n: 5, kind: 'hair' })
  const end = pts[5]
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2
    lock(rig, named.tail, plus(end, [0.003 * sin(a), 0.035, 0.003 * cos(a)]), plus(end, [0.016 * sin(a), -0.05 - 0.02 * r(), 0.016 * cos(a)]), 0.014, dark, { face: [sin(a), 0, cos(a)], tip: 0.2, steps: 1 })
  }
  const stand = {}
  for (const n of ['LF', 'RF', 'LH', 'RH']) stand[n] = (r() - 0.5) * 0.07
  return {
    kind: 'pig',
    pose: pigPose,
    root,
    named,
    at,
    body: named.trunk,
    head: named.head,
    legs: ['LFu', 'RFu', 'LHu', 'RHu'].map((n) => named[n]),
    gait: { ...t.gait },
    pace: t.gait,
    stand,
    size,
    low: at.trunk[1],
    speed: 0.45,
    run: 2.2,
    reach: 0.5,
    // Which side the mud is on: 1 its left, -1 its right, 0 neither.
    lain,
    mud: lain ? caked : null,
    // In the head's own frame: the disc of its snout, and between its lips.
    nose: H.at(0, -0.066, 0.318).map((v, i) => v - at.head[i]),
    lips: H.at(0, -0.106, 0.25).map((v, i) => v - at.head[i]),
    lids,
    again: (rig) => pigSteps(rig, seed, true),
  }
}

// Walking on four beats, or at a trot when it bolts. Feeding: rooting, with
// the snout on the ground and pushing. `swing` runs -1 to 1 with the steps
// livestock.js counts and `k` 0 to 1 with the pace; the hooves here go by the
// distance walked, which a.phase counts in lengths of 0.32 m.
function pigPose(a, t, swing, k) {
  const g = a.pace,
    N = a.named
  const fast = clamp((a.v - 0.9) / 0.7)
  const stride = g.stride * (1 + 0.6 * fast)
  a.gait.stride = stride
  a.gait.lift = g.lift * (1 + 0.7 * fast)
  a.walked = (a.walked ?? a.seed) + ((a.phase - (a.was ?? a.phase)) * 0.32) / stride
  a.was = a.phase
  const go = clamp(a.v / 0.2)
  const s = a.seed * 9
  const d = a.dip * a.dip * (3 - 2 * a.dip)
  const beat = a.walked * PI * 4
  const up = go * (0.006 + 0.014 * fast) * sin(beat) - 0.006 * go - 0.012 * d
  N.trunk.position.y = a.low + up
  N.trunk.rotation.z = 0.03 * go * sin(beat / 2)
  legs(a, a.walked, go, { gait: a.gait, trot: fast, stand: a.stand, up })
  // Rooting comes in bouts of short pushes.
  const push = d * max(0, sin(t * 0.8 + s)) * sin(t * 6 + s)
  N.neck.rotation.x = g.root[0] * d - 0.03 * push + (1 - d) * (0.05 + 0.04 * go * sin(beat + 1) - 0.1 * fast)
  N.neck.rotation.y = d * 0.22 * sin(t * 0.9 + s * 0.6) + (1 - d) * 0.12 * (1 - go) * sin(t * 0.5 + s)
  N.head.rotation.x = g.root[1] * d + 0.07 * push + 0.05 * (1 - d) * sin(t * 0.9 + s)
  N.head.rotation.y = 0.12 * d * sin(t * 1.7 + s)
  N.earL.rotation.x = 0.1 * go * sin(beat) + 0.06 * push
  N.earR.rotation.x = 0.1 * go * sin(beat + 0.5) + 0.06 * push
  N.tail.rotation.z = 0.35 * sin(t * 3.1 + s) * (0.3 + 0.7 * max(0, sin(t * 0.37 + s)))
  N.tail.rotation.x = 0.4 * fast
}
