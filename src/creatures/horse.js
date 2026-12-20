// A horse, built from cross-sections on a skeleton of rigid bones. It is
// modelled once at a height of 1.55 m at the withers and scaled to size;
// the joints and the walk are worked out in that frame, metres at 1.55 m.
// +Z is forward, +Y up, and the root stands on the ground under the middle
// of the barrel. See README.md for what is modelled and on what basis.
import * as T from 'three'
import { loft, card, tint } from './rig.js'
import { rng } from '../motion.js'

const { sin, cos, PI, abs, max, min, sqrt, hypot, atan2, exp, floor, sign } = Math
const tau = PI * 2
const sides = [-1, 1]
const unit = (x) => min(1, max(0, x))
const ease = (x) => unit(x) ** 2 * (3 - 2 * unit(x))
const lerp = (a, b, t) => a + (b - a) * t
const pick = (r, list) => list[floor(r() * list.length)]

// Coats. `points` is the mane, tail and lower legs; `skin` the bare muzzle.
const coatTable = {
  bay: { body: 0x7b4123, dark: 0x5a2c17, belly: 0x9a5a33, points: 0x1c1512, mane: 0x1a1411, skin: 0x2e2522 },
  darkbay: { body: 0x4f2b18, dark: 0x3a1e11, belly: 0x6e4126, points: 0x17110e, mane: 0x15100d, skin: 0x2a2120 },
  chestnut: { body: 0x9a5224, dark: 0x7c3f1a, belly: 0xb06a36, points: 0x8a4a22, mane: 0x8c4b22, skin: 0x3a2b26 },
  flaxen: { body: 0x9c5a27, dark: 0x7e451d, belly: 0xb37140, points: 0x91512a, mane: 0xd9bb84, skin: 0x3a2b26 },
  grey: { body: 0xb8b3a9, dark: 0x8c877e, belly: 0xcfcac0, points: 0x6e6a64, mane: 0xd6d1c6, skin: 0x3b3534, dapple: true },
  whitegrey: { body: 0xd8d3c8, dark: 0xbcb6aa, belly: 0xe4dfd4, points: 0xc4beb3, mane: 0xe9e4da, skin: 0x4a3f3c },
  black: { body: 0x211b18, dark: 0x171210, belly: 0x2c2420, points: 0x141010, mane: 0x110d0c, skin: 0x221c1b },
  dun: { body: 0xb38d58, dark: 0x9a7646, belly: 0xc6a473, points: 0x241b15, mane: 0x2a1f17, skin: 0x2c2422, stripe: 0x4a3424 },
}
const white = 0xeee9df,
  horn = 0x3a3330,
  paleHorn = 0xa99a7c,
  leather = 0x3d2618,
  darkLeather = 0x24160f,
  brass = 0xb08a3e,
  iron = 0x4a423c,
  wood = 0x7a5534,
  straw = 0xc9a560

// What a seed makes: kind is 'heavy' (cart), 'light' (pack or riding) or 'pony'.
export function horseKind(seed, use = 'cart') {
  const r = rng(seed * 7919 + 17)
  r()
  const kind = use === 'cart' ? (r() < 0.8 ? 'heavy' : 'light') : use === 'pack' ? (r() < 0.55 ? 'pony' : 'light') : use
  const coats =
    kind === 'heavy'
      ? ['bay', 'bay', 'darkbay', 'black', 'black', 'grey', 'chestnut', 'dun']
      : kind === 'pony'
        ? ['bay', 'dun', 'dun', 'chestnut', 'grey', 'black', 'flaxen', 'darkbay']
        : ['bay', 'chestnut', 'grey', 'whitegrey', 'black', 'darkbay', 'flaxen', 'dun']
  const coat = pick(r, coats)
  const face = pick(r, ['none', 'none', 'star', 'stripe', 'blaze', 'blaze', 'snip'])
  // Socks to the fetlock or stockings to the knee, more often behind.
  const socks = [0, 1, 2, 3].map((i) => (r() < (i > 1 ? 0.3 : 0.18) ? (r() < 0.6 ? 1 : 2) : 0))
  const height =
    kind === 'heavy' ? 1.48 + r() * 0.1 : kind === 'pony' ? 1.2 + r() * 0.1 : 1.4 + r() * 0.1
  return { seed, kind, coat, face, socks, height, side: r() < 0.5 ? -1 : 1, age: r() }
}

// Leg geometry at the reference size. S is the point of the shoulder (fore)
// or the hip joint (hind), in the trunk's frame at rest.
const fore = { S: [0.62, -0.02], upper: 0.34, lower: 0.45, cannon: 0.27, x: 0.17, home: 0.55, lift: 0.17 }
const hind = { S: [-0.52, 0.0], upper: 0.33, lower: 0.42, cannon: 0.36, x: 0.19, home: -0.6, lift: 0.12 }
// From the fetlock joint to the middle of the sole, and its slope at rest.
const pastern = { len: 0.286, slope: 0.512 }
const trunkY = 1.12
// Footfalls in a four-beat walk: left hind, left fore, right hind, right fore.
const order = [
  { side: -1, fore: false, at: 0 },
  { side: -1, fore: true, at: 0.25 },
  { side: 1, fore: false, at: 0.5 },
  { side: 1, fore: true, at: 0.75 },
]
export const walk = { stride: 1.42, duty: 0.6 }

// The barrel from the point of the buttock to the chest, in the trunk's
// frame: [z, y, half width, half height, squareness].
const barrel = [
  [-0.905, 0.15, 0.02, 0.02],
  [-0.885, 0.13, 0.13, 0.19, 0.9],
  [-0.8, 0.12, 0.24, 0.29, 0.82],
  [-0.66, 0.1, 0.29, 0.35, 0.78],
  [-0.48, 0.08, 0.31, 0.355, 0.8],
  [-0.28, 0.05, 0.32, 0.345, 0.85],
  [-0.05, 0.04, 0.335, 0.335, 0.9],
  [0.2, 0.06, 0.33, 0.33, 0.9],
  [0.42, 0.08, 0.29, 0.33, 0.86],
  [0.6, 0.07, 0.24, 0.32, 0.82],
  [0.74, 0.02, 0.18, 0.26, 0.86],
  [0.83, -0.02, 0.12, 0.16, 0.9],
  [0.87, -0.03, 0.02, 0.02],
]
// A point on the barrel's surface at z, a turn `a` round from the top
// (positive to the right, +X), pushed out by `off`. In the trunk's frame.
export function surface(model, z, a, off = 0) {
  let i = 1
  while (i < barrel.length - 1 && barrel[i][0] < z) i++
  const p = barrel[i - 1],
    q = barrel[i]
  const f = unit((z - p[0]) / (q[0] - p[0] || 1))
  const y = lerp(p[1], q[1], f),
    w = lerp(p[2], q[2], f) * model.wide,
    h = lerp(p[3], q[3], f),
    k = lerp(p[4] ?? 1, q[4] ?? 1, f)
  // Clear of the muscle over the shoulder and quarters too.
  off += 0.012
  const sa = sin(a),
    ca = cos(a)
  const px = w * sign(sa) * abs(sa) ** k,
    py = h * sign(ca) * abs(ca) ** k
  const n = hypot(px / (w * w || 1), py / (h * h || 1)) || 1
  return [px + (off * px) / (w * w * n || 1), y + py + (off * py) / (h * h * n || 1), z]
}

// The body, neck, head, tail and four legs as bones under `parent`.
export function horse(rig, parent, spec) {
  const { joint } = rig
  const c = coatTable[spec.coat] || coatTable.bay
  const heavy = spec.kind === 'heavy',
    pony = spec.kind === 'pony'
  const wide = heavy ? 1.12 : pony ? 1.07 : 0.96
  const bone = heavy ? 1.2 : pony ? 1.1 : 0.96
  const hair = heavy ? 1.25 : pony ? 1.45 : 1
  const headSize = pony ? 1.1 : heavy ? 1.05 : 1
  const r = rng(spec.seed * 31 + 5)
  r()
  // Coat shading: darker along the top line and lighter under the belly.
  // A grey is dappled; a dun has a dark stripe down the back.
  const coat = (z, x, y) => {
    let col = new T.Color(c.body)
    if (y > 0.55) col.lerp(new T.Color(c.dark), (y - 0.55) * 1.4)
    if (y < -0.5) col.lerp(new T.Color(c.belly), (-0.5 - y) * 1.6)
    if (c.dapple) {
      const d = sin(z * 41 + x * 9) * sin(z * 23 - y * 17) * cos(x * 13 + y * 11)
      col.lerp(new T.Color(d > 0.12 ? c.belly : c.dark), abs(d) * 0.9)
    }
    return col
  }
  const root = joint(parent)
  root.scale.setScalar(spec.height / 1.55)
  const trunk = joint(root, 0, trunkY, 0, (b) => {
    const body = barrel.map(([z, y, w, h, k]) => [z, y, w * wide, h, k])
    loft(b, body, coat, 28)
    // The withers, the points of the hips and the big muscles of the
    // shoulder and the quarters, laid over the barrel.
    b.ball(0, 0.375, 0.44, 0.12 * wide, 0.12, 0.42, c.body, null, 12)
    for (const s of sides) {
      b.ball(s * 0.16 * wide, 0.04, 0.56, 0.16 * wide, 0.5, 0.26, c.body, [-0.6, 0, -s * 0.1], 14)
      b.ball(s * 0.23 * wide, 0.3, -0.44, 0.09 * wide, 0.08, 0.12, c.body, null, 10)
      b.ball(s * 0.17 * wide, 0.06, -0.68, 0.16 * wide, 0.42, 0.34, c.body, [0.3, 0, s * 0.05], 14)
    }
    // Tail head.
    b.ball(0, 0.35, -0.84, 0.1, 0.09, 0.14, c.dark, null, 10)
    // A dun's dark stripe down the back, from the withers to the tail.
    if (c.stripe) {
      const m = { wide }
      for (let z = 0.4; z > -0.86; z -= 0.1) {
        const p = surface(m, z, 0, -0.012),
          q = surface(m, z - 0.1, 0, -0.012)
        const pitch = Math.atan2(q[1] - p[1], p[2] - q[2])
        b.box(0, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 0.045, 0.008, 0.104, c.stripe, [pitch, 0, 0])
      }
    }
  })
  // The neck in two parts, then the head.
  const neckA = joint(trunk, 0, 0.3, 0.6, (b) => {
    loft(
      b,
      [
        [-0.16, -0.02, 0.23, 0.36, 0.9],
        [0.0, -0.01, 0.2, 0.32, 0.9],
        [0.18, 0.01, 0.165, 0.26, 0.92],
        [0.36, 0.03, 0.13, 0.2, 0.95],
        [0.46, 0.03, 0.115, 0.18, 0.95],
      ].map(([z, y, w, h, k]) => [z, y, w * wide, h * (heavy ? 1.08 : 1), k]),
      coat,
      16,
    )
    mane(b, -0.1, 0.44, (z) => 0.36 - (z + 0.16) * 0.33)
  })
  const neckB = joint(neckA, 0, 0.0, 0.4, (b) => {
    loft(
      b,
      [
        [-0.04, 0.03, 0.125, 0.19, 0.95],
        [0.1, 0.035, 0.105, 0.165, 1],
        [0.24, 0.03, 0.09, 0.145, 1],
        [0.36, 0.02, 0.085, 0.13, 1],
        [0.42, 0.01, 0.08, 0.12, 1],
      ].map(([z, y, w, h, k]) => [z, y, w * wide, h * (heavy ? 1.08 : 1), k]),
      coat,
      16,
    )
    mane(b, 0.0, 0.38, (z) => 0.2 - z * 0.15)
  })
  function mane(b, z0, z1, top) {
    const col = new T.Color(c.mane)
    const fall = spec.side
    for (let z = z0; z <= z1; z += 0.028) {
      const y = top(z) * (heavy ? 1.08 : 1) + 0.005
      const len = (0.14 + 0.06 * r()) * hair
      const a = [0, y, z],
        e = [fall * (0.05 + 0.05 * r()) * hair, y - len, z + 0.02 - 0.03 * r()]
      card(b, a, e, 0.05 * hair, 0.025, tint(col, 0.8 + 0.35 * r()), [1, 0, 0])
      card(b, [0, y + 0.01, z], [-fall * 0.02, y - len * 0.35, z], 0.04, 0.03, tint(col, 0.75 + 0.3 * r()), [1, 0, 0])
    }
    b.ball(0, top((z0 + z1) / 2) + 0.004, (z0 + z1) / 2, 0.035, 0.03, z1 - z0 + 0.06, c.mane, null, 6)
  }
  const head = joint(neckB, 0, 0.02, 0.38, (b) => {
    const s = headSize
    const markOn = (z, x, y) => {
      if (spec.face === 'blaze' && y > 0.35 && abs(x) < 0.45 && z > 0.06 * s) return white
      if (spec.face === 'stripe' && y > 0.55 && abs(x) < 0.22 && z > 0.12 * s && z < 0.45 * s) return white
      if (spec.face === 'star' && y > 0.6 && abs(x) < 0.3 && z > 0.08 * s && z < 0.17 * s) return white
      if (spec.face === 'snip' && y > 0.4 && abs(x) < 0.35 && z > 0.5 * s && z < 0.58 * s) return white
      if (z > 0.5 * s) return new T.Color(c.skin).lerp(new T.Color(c.body), 0.35)
      return coat(z, x, y)
    }
    loft(
      b,
      [
        [-0.07, -0.03, 0.07, 0.11],
        [0.0, -0.05, 0.1, 0.16, 0.85],
        [0.1, -0.04, 0.108, 0.16, 0.8],
        [0.2, -0.01, 0.092, 0.115, 0.85],
        [0.32, 0.0, 0.078, 0.092, 0.85],
        [0.44, -0.01, 0.074, 0.088, 0.9],
        [0.53, -0.02, 0.08, 0.092, 0.95],
        [0.6, -0.035, 0.066, 0.076],
        [0.635, -0.04, 0.02, 0.03],
      ].map(([z, y, w, h, k]) => [z * s, y * s, w * s * (heavy ? 1.08 : 1), h * s, k]),
      markOn,
      18,
    )
    for (const e of sides) {
      // Eye, lid and brow; the bony ridge above makes the hollow.
      b.ball(e * 0.098 * s, 0.065 * s, 0.13 * s, 0.05 * s, 0.042 * s, 0.06 * s, 0x1a110c, [0, e * 0.5, 0], 10)
      b.ball(e * 0.104 * s, 0.072 * s, 0.13 * s, 0.03 * s, 0.022 * s, 0.03 * s, 0x3a2414, null, 8)
      b.oval(e * 0.1 * s, 0.094 * s, 0.13 * s, 0.07 * s, 0.025 * s, 0.07 * s, c.body, [0, e * 0.4, 0])
      // Nostril and the soft muzzle round it.
      b.oval(e * 0.045 * s, -0.015 * s, 0.598 * s, 0.022 * s, 0.04 * s, 0.03 * s, 0x150e0c, [0, 0, e * 0.4])
      b.ball(e * 0.04 * s, -0.025 * s, 0.57 * s, 0.07 * s, 0.09 * s, 0.07 * s, tint(c.skin, 1.3), null, 8)
      // The round flat cheek of the lower jaw.
      b.ball(e * 0.06 * s, -0.085 * s, 0.07 * s, 0.07 * s, 0.17 * s, 0.17 * s, c.body, null, 10)
    }
    // Mouth and chin.
    b.box(0, -0.072 * s, 0.57 * s, 0.11 * s, 0.006, 0.09 * s, 0x1a1210, [0.15, 0, 0])
    b.ball(0, -0.1 * s, 0.53 * s, 0.07 * s, 0.05 * s, 0.07 * s, tint(c.skin, 1.2), null, 8)
    // Forelock.
    for (let k = -2; k <= 2; k++)
      card(
        b,
        [k * 0.012, 0.115 * s, -0.04 * s],
        [k * 0.02 + 0.01 * r(), 0.105 * s, (0.1 + 0.04 * r()) * s * hair],
        0.03 * hair,
        0.012,
        tint(c.mane, 0.8 + 0.3 * r()),
        [0, 1, 0],
      )
  })
  const ears = sides.map((e) =>
    joint(head, e * 0.055 * headSize, 0.11 * headSize, -0.005, (b) => {
      const s = headSize * (pony ? 0.95 : 1)
      loft(
        b,
        [
          [0, 0, 0.032, 0.026],
          [-0.05, 0.004, 0.034, 0.024],
          [-0.11, 0.006, 0.022, 0.016],
          [-0.15, 0.004, 0.004, 0.004],
        ].map(([t, z, w, d]) => [t * s, z * s, w * s, d * s, 0.9]),
        (z, x, y) => (y > 0.3 ? new T.Color(c.dark).lerp(new T.Color(0x110c0a), 0.5) : y < -0.6 && z < -0.03 ? c.points : c.body),
        10,
        'y',
      )
    }),
  )
  // The tail: a dock and two lengths of hair that swing.
  const dock = joint(trunk, 0, 0.35, -0.87, (b) => {
    loft(
      b,
      [
        [0, 0, 0.055, 0.06],
        [0.1, 0.0, 0.05, 0.055],
        [0.22, 0.0, 0.04, 0.045],
        [0.26, 0.0, 0.03, 0.03],
      ],
      c.mane,
      10,
      'y',
    )
  })
  const tailA = joint(dock, 0, -0.22, 0, (b) => tailHair(b, 0, 0.32, 0.07, 0.1))
  const tailB = joint(tailA, 0, -0.3, 0, (b) => tailHair(b, 0, 0.38 * (pony ? 1.1 : 1), 0.1, 0.07))
  function tailHair(b, t0, t1, w0, w1) {
    loft(
      b,
      [
        [t0 - 0.02, 0, w0 * 0.8 * hair, w0 * 0.7 * hair],
        [(t0 + t1) * 0.5, -0.005, ((w0 + w1) / 2) * hair, ((w0 + w1) / 2) * 0.75 * hair],
        [t1, -0.01, w1 * hair, w1 * 0.7 * hair],
        [t1 + 0.03, -0.01, w1 * 0.3, w1 * 0.25],
      ],
      (z, x, y) => tint(c.mane, 0.85 + 0.25 * sin(x * 9 + y * 5)),
      10,
      'y',
    )
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * tau
      card(
        b,
        [sin(a) * w0 * 0.7, -t0, cos(a) * w0 * 0.6],
        [sin(a) * w1 * 1.2 * hair, -t1 - 0.04, cos(a) * w1 * hair],
        0.045,
        0.02,
        tint(c.mane, 0.75 + 0.3 * r()),
        [cos(a), 0, -sin(a)],
      )
    }
  }
  // Each leg is four bones hung from the root and set every frame.
  const legs = order.map((o, i) => leg(o, i))
  function leg(o, i) {
    const L = o.fore ? fore : hind
    const s = o.side
    const sock = spec.socks[i]
    const lowCol = (h) => (sock === 2 || (sock === 1 && h < 0.3) ? white : c.points)
    // Bay, black and dun legs are dark from the knee down; others keep the coat.
    const pointy = ['bay', 'darkbay', 'black', 'dun'].includes(spec.coat)
    const leg = (h) => (sock === 2 && h < 0.55) || (sock === 1 && h < 0.3) ? white : pointy && h < 0.55 ? c.points : c.body
    const upper = joint(root, 0, 0, 0, (b) => {
      if (o.fore)
        loft(
          b,
          [
            [-0.1, 0.03, 0.12, 0.16],
            [0.04, 0.0, 0.14, 0.17],
            [0.2, -0.03, 0.12, 0.13],
            [0.36, -0.02, 0.09, 0.1],
          ].map(([t, z, w, d]) => [t, z, w * wide, d, 0.9]),
          coat,
          12,
          'y',
        )
      else
        loft(
          b,
          [
            [-0.12, -0.08, 0.13, 0.2],
            [0.04, -0.06, 0.15 * wide, 0.25],
            [0.2, -0.03, 0.13 * wide, 0.19],
            [0.36, 0.0, 0.08, 0.1],
          ].map(([t, z, w, d]) => [t, z, w, d, 0.85]),
          coat,
          12,
          'y',
        )
    })
    const lower = joint(root, 0, 0, 0, (b) => {
      const g = bone
      const rings = o.fore
        ? [
            [-0.04, -0.01, 0.085, 0.105],
            [0.06, 0.0, 0.085 * g, 0.11 * g],
            [0.2, 0.005, 0.065 * g, 0.08 * g],
            [0.36, 0.0, 0.048 * g, 0.058 * g],
            [0.46, 0.0, 0.045 * g, 0.055 * g],
          ]
        : [
            [-0.04, 0.0, 0.08, 0.1],
            [0.08, -0.03, 0.08 * g, 0.13 * g],
            [0.22, -0.035, 0.06 * g, 0.1 * g],
            [0.36, -0.01, 0.044 * g, 0.064 * g],
            [0.44, -0.01, 0.044 * g, 0.06 * g],
          ]
      loft(b, rings.map(([t, z, w, d]) => [t, z, w, d, 0.92]), (z) => (o.fore ? coat(0, 0, 0) : leg(0.6 + z)), 12, 'y')
      // Knee or hock joint at the foot of the bone.
      const end = rings.at(-1)[0]
      b.ball(0, -end, 0.0, 0.11 * g, 0.12, 0.12 * g, o.fore ? leg(0.5) : leg(0.6), null, 10)
      if (!o.fore) b.ball(0, -end + 0.03, -0.075, 0.06 * g, 0.12, 0.07, leg(0.6), null, 8)
    })
    const cannon = joint(root, 0, 0, 0, (b) => {
      const g = bone
      const n = L.cannon
      loft(
        b,
        [
          [0, 0.0, 0.048 * g, 0.06 * g],
          [0.08, -0.008, 0.038 * g, 0.054 * g],
          [n - 0.05, -0.012, 0.038 * g, 0.056 * g],
          [n + 0.01, -0.01, 0.045 * g, 0.062 * g],
        ].map(([t, z, w, d]) => [t, z, w, d, 0.85]),
        (z, x, y) => leg(0.45 - ((-z) / n) * 0.2),
        10,
        'y',
      )
      // The fetlock joint.
      b.ball(0, -n - 0.01, -0.01, 0.1 * g, 0.1, 0.12 * g, lowCol(0.25), null, 10)
    })
    const foot = joint(root, 0, 0, 0, (b) => {
      const g = bone
      const saved = b.frame
      b.frame = new T.Matrix4().makeTranslation(0, -pastern.len, 0).multiply(new T.Matrix4().makeRotationX(pastern.slope))
      // The pastern, from the fetlock down to the coronet, in the ground's frame
      // with the middle of the sole at the origin.
      const F = [0.249, -0.14],
        K = [0.085, -0.025]
      const steps = 4
      const rings = []
      for (let k = 0; k <= steps; k++) {
        const f = k / steps
        rings.push([-(lerp(F[0], K[0], f) + 0.0), lerp(F[1], K[1], f), (0.046 - 0.006 * f) * g, (0.052 - 0.004 * f) * g, 0.9])
      }
      loft(b, rings, lowCol(0.15), 10, 'y')
      // The hoof, wider at the sole, the wall sloping at the toe.
      const hoofCol = sock ? paleHorn : horn
      loft(
        b,
        [
          [-0.092, -0.027, 0.05 * g, 0.054 * g],
          [-0.06, -0.017, 0.056 * g, 0.062 * g],
          [-0.02, -0.006, 0.064 * g, 0.072 * g],
          [-0.002, -0.002, 0.066 * g, 0.074 * g],
          [0.0, -0.002, 0.0, 0.0],
        ],
        (z) => (z < -0.085 ? lowCol(0.1) : hoofCol),
        14,
        'y',
      )
      // Heavy horses carry long hair, feather, over the pastern and coronet: a
      // flared skirt reads as hair at a few metres and costs one shape.
      if (heavy) {
        const hair = tint(sock ? 0xe4ddd0 : c.mane, 0.9 + 0.15 * r())
        b.rod([0, 0.035, -0.035], [0, 0.22, -0.12], 0.1 * g, hair, 9, 0.055 * g)
      }
      b.frame = saved
    })
    return {
      ...o,
      L,
      upper,
      lower,
      cannon,
      foot,
      // World position of the hoof while it stands, and the swing.
      planted: true,
      wx: 0,
      wz: 0,
      u: 0,
      from: new T.Vector3(),
      lastLift: -99,
      toe: 0,
      rest: 0,
    }
  }
  return { root, trunk, neckA, neckB, head, ears, dock, tailA, tailB, legs, spec, wide, headSize, heavy, pony }
}

// ---- Movement.

const v = new T.Vector3(),
  w = new T.Vector3(),
  m4 = new T.Matrix4(),
  inv = new T.Matrix4()

// Two bones from A to B with lengths l1 and l2, the joint pushed towards
// +Z (bend 1) or -Z (bend -1). Points are [y, z]. Returns the joint.
function knee(A, B, l1, l2, bend) {
  const dy = B[0] - A[0],
    dz = B[1] - A[1]
  let d = hypot(dy, dz)
  const reach = (l1 + l2) * 0.999
  if (d > reach) d = reach
  if (d < abs(l1 - l2) + 1e-3) d = abs(l1 - l2) + 1e-3
  const D = hypot(dy, dz) || 1
  const uy = dy / D,
    uz = dz / D
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const h = sqrt(max(0, l1 * l1 - a * a))
  // The perpendicular with a positive z part when bend is 1.
  let py = -uz,
    pz = uy
  if (pz * bend < 0) {
    py = -py
    pz = -pz
  }
  return [A[0] + uy * a + py * h, A[1] + uz * a + pz * h]
}
// Point a bone at (Y, Z) from (y, z), its geometry drawn down -Y.
function aim(part, x, y, z, X, Y, Z) {
  part.position.set(x, y, z)
  const d = hypot(Y - y, Z - z) || 1
  part.rotation.set(atan2(z - Z, y - Y), 0, atan2(X - x, d) * -1, 'XZY')
}

// Moves one horse. `body` is { x, z, a, speed, ground(x, z) } and the
// horse keeps its own state for the gait and for what it does at rest.
export function rider(model) {
  const { root, trunk, neckA, neckB, head, ears, dock, tailA, tailB, legs, spec } = model
  const size = spec.height / 1.55
  const r = rng(spec.seed * 13 + 3)
  r()
  let cycle = 0,
    moving = 0,
    stood = 0,
    first = true
  // What it does standing: each is a level that rises and falls.
  const act = { rest: 0, restSide: r() < 0.5 ? -1 : 1, lower: 0, toss: 0, swish: 0, flick: [0, 0], shift: 0 }
  const timers = { rest: 4 + r() * 8, lower: 6 + r() * 10, toss: 3 + r() * 9, swish: 1 + r() * 4, flick: 1 + r() * 3, squaring: 0 }
  const want = { rest: 0, lower: 0 }
  let tossAt = -9,
    swishAt = -9,
    flickAt = [-9, -9],
    snortAt = -9
  const events = []
  const local = new T.Vector3()
  const pitchOf = { now: 0 }
  // Position the root on the ground under the body, pitched to the slope.
  function place(body) {
    const fx = body.x + sin(body.a) * 0.6 * size,
      fz = body.z + cos(body.a) * 0.6 * size
    const hx = body.x - sin(body.a) * 0.6 * size,
      hz = body.z - cos(body.a) * 0.6 * size
    const gf = body.ground(fx, fz),
      gh = body.ground(hx, hz)
    const pitch = -atan2(gf - gh, 1.2 * size)
    pitchOf.now = pitch
    root.position.set(body.x, (gf + gh) / 2, body.z)
    root.rotation.set(pitch, body.a, 0, 'YXZ')
    root.updateMatrix()
    root.updateMatrixWorld(true)
  }
  function toLocal(x, y, z) {
    inv.copy(root.matrixWorld).invert()
    return local.set(x, y, z).applyMatrix4(inv)
  }
  function toWorld(x, y, z) {
    return v.set(x, y, z).applyMatrix4(root.matrixWorld)
  }
  // Where a hoof stands at rest, in the root's frame.
  const home = (l) => [l.side * l.L.x * (l.fore ? 1 : 1.02), l.L.home]
  function update(t, dt, body, detail = 1) {
    events.length = 0
    place(body)
    const speed = body.speed / size
    moving = lerp(moving, unit(speed / 0.5), 1 - exp(-dt * 6))
    if (first) {
      for (const l of legs) {
        const [hx, hz] = home(l)
        const p = toWorld(hx, 0, hz)
        l.wx = p.x
        l.wz = p.z
      }
      first = false
    }
    const stride = walk.stride,
      duty = walk.duty
    cycle += (dt * speed) / stride
    if (speed < 0.05) stood += dt
    else stood = 0
    // Behaviour at rest.
    behave(t, dt, speed)
    // Trunk: heave twice a stride, roll and yaw once.
    const gait = tau * cycle
    const lean = sin(gait) * moving
    trunk.position.set(
      0.012 * sin(gait + 0.6) * moving + act.shift * 0.02,
      trunkY + 0.016 * cos(2 * gait) * moving - 0.035 * act.rest - 0.01 * act.lower,
      0,
    )
    trunk.rotation.set(
      0.012 * sin(2 * gait + 1.2) * moving,
      0.025 * sin(gait + 0.4) * moving,
      0.02 * lean - 0.045 * act.rest * act.restSide + 0.012 * act.shift,
    )
    trunk.updateMatrix()
    // Head and neck: a nod twice a stride as each fore hoof takes weight,
    // and the head lowered, tossed or turned at rest.
    const nod = sin(2 * gait - 0.9) * moving
    const toss = act.toss
    neckA.rotation.set(-0.86 + 0.045 * nod + 0.62 * act.lower - 0.3 * toss, 0.05 * sin(t * 0.21) * (1 - moving), 0)
    neckB.rotation.set(-0.08 + 0.05 * nod + 0.35 * act.lower - 0.1 * toss, 0.08 * sin(t * 0.33 + 1) * (1 - moving), 0)
    head.rotation.set(1.78 + 0.02 * nod - 0.1 * act.lower + 0.35 * toss + 0.03 * sin(t * 0.7), 0.06 * sin(t * 0.27) * (1 - moving), 0.04 * toss * sin(t * 14))
    for (const [i, e] of ears.entries()) {
      const s = i ? 1 : -1
      const flick = act.flick[i]
      e.rotation.set(-0.15 + 0.5 * flick - 0.2 * act.rest, s * (0.25 + 0.6 * flick + 0.2 * act.rest) + 0.15 * sin(t * 0.5 + i), -s * (0.12 + 0.3 * act.rest))
    }
    // Tail: hangs, sways with the stride, and swishes at flies.
    const sw = act.swish
    dock.rotation.set(-0.55 + 0.04 * cos(gait) * moving - 0.25 * sw, 0, 0.06 * lean)
    tailA.rotation.set(0.52 + 0.02 * sin(gait) * moving + 0.1 * sw, 0, 0.06 * sin(gait + 0.5) * moving + 0.7 * sw * sin(t * 9))
    tailB.rotation.set(0.05 + 0.1 * sw, 0, 0.05 * sin(gait + 1.2) * moving + 0.6 * sw * sin(t * 9 - 0.9))
    // Legs.
    if (detail < 1) return events
    for (const l of legs) stepLeg(l, t, dt, speed, cycle, duty, stride)
    return events
  }
  function stepLeg(l, t, dt, speed, cycle, duty, stride) {
    const [hx, hz] = home(l)
    const p = cycle - l.at,
      phase = p - floor(p),
      round = floor(p)
    const reach = (stride * duty) / 2
    // Lift: a standing hoof goes when its turn comes in the walk, or when
    // the body has left it too far behind, or to square up at a halt.
    if (l.planted) {
      const q = toLocal(l.wx, 0, l.wz)
      const behind = q.z < hz - reach - 0.16 || abs(q.x - hx) > 0.28
      const turn = speed > 0.05 && phase >= duty && round !== l.lastLift
      const square =
        speed <= 0.05 && stood > 0.3 && t > timers.squaring && (hypot(q.x - hx, q.z - hz - restReach(l)) > 0.13 || (l.rest > 0.5) !== (restOf(l) > 0.5))
      if (turn || behind || square) {
        l.planted = false
        l.u = 0
        l.lastLift = round
        l.from.set(l.wx, 0, l.wz)
        l.timed = !turn
        if (square) timers.squaring = t + 0.45
      }
    }
    let H, toe
    if (!l.planted) {
      // The swing follows the walk's phase while the horse goes, and its own
      // clock when it is stepping on the spot.
      const byPhase = speed > 0.05 && !l.timed ? unit((phase - duty) / (1 - duty)) : 0
      l.u = max(l.u + dt / 0.5, byPhase, l.timed ? 0 : l.u)
      if (!l.timed && speed <= 0.05) l.timed = true
      const u = min(1, l.u)
      const start = toLocal(l.from.x, 0, l.from.z).clone()
      const tz = hz + reach * unit(speed / 0.4) + restReach(l)
      const e = ease(u)
      const y = l.L.lift * sin(PI * u) ** 0.9 * (0.5 + 0.5 * unit(speed / 0.6) + (l.timed ? 0.2 : 0))
      H = [lerp(start.x, hx, e), y, lerp(start.z, tz, e)]
      toe = sin(PI * min(1, u * 1.15)) * (l.fore ? 1.25 : 0.9)
      if (u >= 1) {
        l.planted = true
        const g = toWorld(H[0], 0, H[2])
        l.wx = g.x
        l.wz = g.z
        events.push(l)
      }
    }
    if (l.planted) {
      const q = toLocal(l.wx, 0, l.wz)
      // Height of the ground under the hoof, in the root's frame.
      const yW = bodyGround(l.wx, l.wz)
      const q2 = toLocal(l.wx, yW, l.wz)
      H = [q.x, q2.y, q.z]
      // Breakover: the heel comes up as the hoof is left behind.
      const back = unit((hz - reach * 0.55 - q.z) / (reach * 0.6))
      toe = 0.6 * back * unit(speed / 0.3)
      H[1] += 0.06 * back * unit(speed / 0.3)
    } else {
      const yW = bodyGround(...toWorld(H[0], 0, H[2]).toArray().filter((_, i) => i !== 1))
      H[1] += toLocal(0, yW, 0).y - toLocal(0, 0, 0).y
    }
    // A resting hind hoof stands tipped on its toe with the hock let down.
    l.rest = lerp(l.rest, restOf(l), 1 - exp(-dt * 3))
    toe += 0.9 * l.rest
    pose(l, H, toe)
  }
  const restOf = (l) => (!l.fore && l.side === act.restSide && want.rest ? 1 : 0)
  const restReach = (l) => (restOf(l) ? 0.06 : 0)
  let bodyGround = () => 0
  // Solve the leg from the hoof up and set its four bones.
  function pose(l, H, toe) {
    const L = l.L
    // Shoulder or hip in the root's frame, carried by the trunk.
    const sZ = L.S[0] + (l.fore ? -0.05 * unit((L.home - H[2]) / 0.4) : 0)
    const S = w.set(l.side * L.x, L.S[1], sZ).applyMatrix4(trunk.matrix)
    // The pastern from the sole up: its slope at rest plus the toe's turn.
    const slope = pastern.slope + toe * (l.fore ? 1 : -1) * 0 + toe
    const F = [H[1] + pastern.len * cos(slope), H[2] - pastern.len * sin(slope)]
    // The cannon leans with the whole leg in stance and folds in the swing.
    const leanAll = atan2(S.z - H[2], S.y - H[1]) - atan2(L.S[0] - L.home, trunkY + L.S[1])
    let theta = leanAll * 0.85
    if (l.fore) theta += 1.15 * max(0, toe - 0.35) * 1.2
    else theta += -0.5 * max(0, toe - 0.3) + 0.55 * l.rest
    const C = [F[0] + L.cannon * cos(theta), F[1] + L.cannon * sin(theta)]
    const E = knee([S.y, S.z], C, L.upper, L.lower, l.fore ? -1 : 1)
    const x = S.x,
      X = H[0]
    const xa = lerp(x, X, 0.4),
      xb = lerp(x, X, 0.75),
      xc = lerp(x, X, 0.9)
    aim(l.upper, x, S.y, S.z, xa, E[0], E[1])
    aim(l.lower, xa, E[0], E[1], xb, C[0], C[1])
    aim(l.cannon, xb, C[0], C[1], xc, F[0], F[1])
    aim(l.foot, xc, F[0], F[1], X, H[1], H[2])
  }
  function behave(t, dt, speed) {
    const still = speed < 0.05 && stood > 1.2
    if (!still) {
      want.rest = 0
      want.lower = 0
      timers.rest = t + 5 + r() * 10
      timers.lower = t + 4 + r() * 8
    } else {
      if (t > timers.rest) {
        want.rest = want.rest ? 0 : r() < 0.7 ? 1 : 0
        if (want.rest) act.restSide = r() < 0.5 ? -1 : 1
        timers.rest = t + (want.rest ? 8 + r() * 14 : 5 + r() * 9)
      }
      if (t > timers.lower) {
        want.lower = want.lower ? 0 : r() < 0.6 ? 1 : 0
        timers.lower = t + (want.lower ? 3 + r() * 5 : 5 + r() * 10)
      }
      if (t > timers.toss) {
        tossAt = t
        timers.toss = t + 6 + r() * 14
        if (r() < 0.5) {
          snortAt = t
          events.push('snort')
        }
      }
    }
    if (t > timers.swish) {
      swishAt = t
      timers.swish = t + 2 + r() * (still ? 6 : 12)
    }
    if (t > timers.flick) {
      const i = r() < 0.5 ? 0 : 1
      flickAt[i] = t
      timers.flick = t + 0.8 + r() * 3.5
    }
    const k = 1 - exp(-dt * 1.6)
    act.rest = lerp(act.rest, want.rest, k)
    act.lower = lerp(act.lower, want.lower, 1 - exp(-dt * 1.1))
    const a = t - tossAt
    act.toss = a > 0 && a < 0.9 ? sin(PI * (a / 0.9)) * (1 - 0.5 * (a / 0.9)) : 0
    const b = t - swishAt
    act.swish = b > 0 && b < 1.3 ? sin(PI * (b / 1.3)) : 0
    act.flick = flickAt.map((f) => {
      const c = t - f
      return c > 0 && c < 0.45 ? sin(PI * (c / 0.45)) : 0
    })
    act.shift = sin(t * 0.13 + spec.seed) * (still ? 1 : 0)
    void snortAt
  }
  return {
    update(t, dt, body, detail) {
      bodyGround = body.ground
      return update(t, dt, body, detail)
    },
    get cycle() {
      return cycle
    },
    // Snap the hooves under a horse that has been moved by more than a step.
    reset() {
      first = true
      for (const l of legs) l.planted = true
    },
    root,
    head,
    trunk,
  }
}

// The point on the horse where the bridle rings are, in world space, for a
// leader's hand.
export function bridle(model, out = new T.Vector3(), side = 1) {
  model.head.updateWorldMatrix(true, false)
  return out.set(side * 0.085, -0.04, 0.42).applyMatrix4(model.head.matrixWorld)
}
void m4
