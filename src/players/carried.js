// Things people carry in the street: what is held in the left hand, the
// stick or staff in the right, and loads borne on the back or shoulder.
// Each is drawn in the frame of the bone that carries it: for a hand, the
// grip, with the arm hanging; for an aid, a frame kept upright by the
// figure's update; for a load, the spine. `holds` says how each arm is
// held, which the figure's update and the gait read through `bearing`.
import { tau, tint } from './geometry.js'
import { sheet, rings, sweep } from './sculpt.js'
import { kinds as K } from './surface.js'

const { sin, cos, PI, abs } = Math
const wood = 0x7a5a3a,
  darkWood = 0x4e3826,
  iron = 0x5d5a57,
  willow = 0xa88a58,
  horn = 0xe8cf94,
  linen = 0xe3d6b8

// How each arm is held for an item: 'hang' (straight, little swing),
// 'offer' (forearm forward, palm up), 'shoulder' (hand up at the
// shoulder), 'stick' (a walking stick, swinging), 'crutch' (close in).
export const holds = {
  basket: 'hang',
  pail: 'hang',
  lantern: 'hang',
  bowl: 'offer',
  book: 'hang',
  bundle: 'hang',
  oar: 'stick',
  tankard: 'shoulder',
  knot: 'hang',
  stick: 'stick',
  staff: 'stick',
  crutch: 'crutch',
  bill: 'shoulder',
}

// Held in the left hand, drawn hanging below the grip.
export function held(b, item, d) {
  if (item === 'basket') {
    // A round wicker basket with a bow handle, a cloth over the goods.
    b.kind = K.cloth
    const weave = (u, v) => 0.92 + 0.08 * sin(40 * u * tau + 6 * v) * sin(9 * v * PI)
    rings(
      b,
      24,
      [
        [-0.31, 0, 0, 0, 0.01],
        [-0.305, 0.1, 0.075, 0, 0.01],
        [-0.27, 0.125, 0.092, 0, 0.01],
        [-0.2, 0.14, 0.1, 0, 0.01],
        [-0.19, 0.145, 0.104, 0, 0.01],
      ],
      willow,
      ([x, y, z, l], a, s, c, j, v) => [x, y, z, l * weave(a / tau, v)],
    )
    sheet(
      b,
      12,
      4,
      (u, v) => {
        const a = u * tau
        return [0.12 * v * sin(a), -0.19 + 0.025 * (1 - v * v), 0.01 + 0.088 * v * cos(a), 0.95]
      },
      d.basketCloth || linen,
      { wrap: true },
    )
    sweep(
      b,
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 8) * PI
        return [-0.14 * cos(a), -0.19 + 0.17 * sin(a), 0.01, 0.007]
      }),
      tint(willow, 0.85),
      5,
    )
    return
  }
  if (item === 'pail') {
    b.kind = K.cloth
    rings(
      b,
      18,
      [
        [-0.37, 0, 0, 0, 0.01],
        [-0.365, 0.085, 0.085, 0, 0.01],
        [-0.2, 0.1, 0.1, 0, 0.01],
        [-0.205, 0.09, 0.09, 0, 0.01],
        [-0.34, 0.08, 0.08, 0, 0.01, 0.9],
      ],
      0x8a6a44,
      ([x, y, z, l], a) => [x, y, z, l * (0.86 + 0.14 * abs(sin(9 * a)))],
    )
    b.kind = K.metal
    for (const y of [-0.34, -0.23])
      rings(b, 18, [[y, 0.093, 0.093, 0, 0.01], [y + 0.012, 0.096, 0.096, 0, 0.01]], iron)
    // The milk.
    b.kind = K.linen
    rings(b, 14, [[-0.225, 0.09, 0.09, 0, 0.01], [-0.224, 0, 0, 0, 0.01]], 0xf2ecdc)
    sweep(
      b,
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 8) * PI
        return [-0.098 * cos(a), -0.2 + 0.19 * sin(a), 0.01, 0.0045]
      }),
      iron,
      5,
    )
    return
  }
  if (item === 'lantern') {
    // A horn lantern: a short cylinder of horn panes with a pierced cone.
    b.kind = K.metal
    b.rod([0, 0, 0.01], [0, -0.06, 0.01], 0.004, iron, 5)
    rings(b, 8, [[-0.08, 0.008, 0.008, 0, 0.01], [-0.075, 0.045, 0.045, 0, 0.01], [-0.11, 0.06, 0.06, 0, 0.01]], iron)
    b.kind = K.linen
    rings(b, 8, [[-0.25, 0.055, 0.055, 0, 0.01, 1.2], [-0.115, 0.057, 0.057, 0, 0.01, 1.3]], horn)
    b.kind = K.metal
    rings(b, 8, [[-0.27, 0.062, 0.062, 0, 0.01], [-0.25, 0.062, 0.062, 0, 0.01], [-0.25, 0, 0, 0, 0.01]], iron)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * tau + PI / 4
      b.rod([0.058 * sin(a), -0.25, 0.01 + 0.058 * cos(a)], [0.058 * sin(a), -0.11, 0.01 + 0.058 * cos(a)], 0.003, iron, 4)
    }
    return
  }
  if (item === 'bowl') {
    // A wooden dish held out, palm up.
    b.kind = K.cloth
    rings(
      b,
      18,
      [
        [-0.03, 0, 0, 0, 0.02],
        [-0.028, 0.05, 0.05, 0, 0.02],
        [0.0, 0.075, 0.075, 0, 0.02],
        [0.004, 0.07, 0.07, 0, 0.02],
        [-0.018, 0.0, 0.0, 0, 0.02, 0.6],
      ],
      darkWood,
    )
    return
  }
  if (item === 'book') {
    b.kind = K.leather
    b.box(0, -0.12, 0.015, 0.035, 0.2, 0.15, 0x5a3424)
    b.kind = K.linen
    b.box(0, -0.12, 0.015 + 0.002, 0.03, 0.19, 0.142, 0xe6dbbf)
    return
  }
  if (item === 'bundle') {
    // Belongings tied up in a cloth, knotted at the top.
    b.kind = K.cloth
    const cloth = d.colors?.[2] ? tint(d.colors[2], 0.95) : 0x8a7a5e
    rings(
      b,
      16,
      [
        [-0.32, 0, 0, 0, 0.02],
        [-0.31, 0.09, 0.08, 0, 0.02],
        [-0.22, 0.13, 0.11, 0, 0.02],
        [-0.14, 0.1, 0.09, 0, 0.02],
        [-0.09, 0.03, 0.03, 0, 0.02],
        [-0.04, 0.02, 0.02, 0, 0.02],
      ],
      cloth,
      ([x, y, z, l], a) => [x * (1 + 0.08 * sin(5 * a)), y, z * (1 + 0.08 * sin(5 * a)), l * (0.88 + 0.12 * sin(5 * a))],
    )
    for (const s of [-1, 1]) b.ball(0.03 * s, -0.04, 0.02, 0.035, 0.02, 0.025, cloth, null, 6)
    return
  }
}

// Held in the right hand and kept upright by the figure's update. The
// grip is at the origin; the ground is about 0.8 below.
export function aid(b, item, d, reach = 0.8) {
  b.kind = K.cloth
  if (item === 'stick') {
    b.rod([0, 0.04, 0], [0, -reach, 0], 0.011, darkWood, 6)
    b.ball(0, 0.045, 0, 0.026, 0.022, 0.026, darkWood, null, 6)
    return
  }
  if (item === 'staff' || item === 'oar') {
    // A plain staff, head-high; an oar stood on its blade-end handle up.
    if (item === 'oar') {
      b.rod([0, 0.75, 0], [0, -reach, 0], 0.016, wood, 6)
      sheet(b, 2, 6, (u, v) => [0, -reach + 0.02 + 0.55 * v, (u - 0.5) * 0.13 * (0.6 + 0.4 * sin(PI * v)), 0.9], tint(wood, 1.1))
      return
    }
    b.rod([0, 0.62, 0], [0, -reach, 0], 0.015, wood, 6)
    return
  }
  if (item === 'crutch') {
    // Held under the arm: a crosspiece in the armpit and a grip.
    b.rod([0, 0.42, -0.01], [0, -reach, 0], 0.014, wood, 6)
    b.rod([0, 0.42, -0.07], [0, 0.42, 0.06], 0.016, darkWood, 6)
    b.rod([0, 0.0, -0.03], [0, 0.0, 0.04], 0.012, darkWood, 5)
    return
  }
  if (item === 'bill') {
    // A watchman's bill: a long ash shaft with a hooked blade and a spike,
    // carried sloped over the shoulder.
    b.rod([0, -0.45, 0], [0, 1.55, 0], 0.015, wood, 6)
    b.kind = K.metal
    sheet(
      b,
      3,
      8,
      (u, v) => {
        const y = 1.45 + 0.3 * v
        const hook = 0.06 * sin(PI * v) + 0.05 * (1 - v) ** 3
        return [0, y, (u - 0.2) * 0.09 + hook, 1]
      },
      iron,
    )
    b.rod([0, 1.72, 0.01], [0, 1.9, 0.0], 0.006, iron, 4)
    b.rod([0, 1.55, -0.01], [0, 1.6, -0.09], 0.006, iron, 4)
  }
}

// Borne on the back and shoulders, in the spine's frame.
export function load(b, item, d, side = -1) {
  if (item === 'knot') {
    // A porter's knot: a padded roll over the shoulders and round the back
    // of the neck, with a bale corded on the back below it.
    b.kind = K.leather
    sweep(
      b,
      Array.from({ length: 11 }, (_, i) => {
        const a = PI * (i / 10 - 0.5) * 1.5
        return [0.12 * sin(a), 0.53, -0.07 - 0.05 * cos(a), 0.034]
      }),
      0x6a4a30,
      7,
    )
    b.kind = K.cloth
    b.box(0, 0.33, -0.25, 0.4, 0.34, 0.22, 0xa08a62, [0.12, 0, 0])
    b.kind = K.leather
    for (const x of [-0.11, 0.11]) b.box(x, 0.33, -0.25, 0.02, 0.35, 0.226, 0x4a3422, [0.12, 0, 0])
    b.box(0, 0.33, -0.25, 0.405, 0.02, 0.226, 0x4a3422, [0.12, 0, 0])
    return
  }
  if (item === 'tankard') {
    // A water-bearer's tankard: a tall hooped wooden vessel narrowing to
    // the top, carried on the shoulder.
    b.kind = K.cloth
    b.local(side * 0.15, 0.48, -0.17, 0, () => {
      const tilt = (p) => {
        const [x, y, z, l] = p
        const c = cos(0.28),
          s = sin(0.28)
        return [x, y * c - z * s, y * s + z * c, l]
      }
      rings(
        b,
        14,
        [
          [-0.42, 0, 0],
          [-0.42, 0.11, 0.11],
          [0.0, 0.095, 0.095],
          [0.35, 0.055, 0.055],
          [0.36, 0, 0],
        ],
        0x7d6040,
        (p, a) => tilt([p[0], p[1], p[2], p[3] * (0.86 + 0.14 * abs(sin(7 * a)))]),
      )
      b.kind = K.metal
      for (const y of [-0.36, -0.12, 0.15, 0.3]) {
        const r = 0.11 - (y + 0.42) * 0.07
        rings(b, 14, [[y, r + 0.004, r + 0.004], [y + 0.016, r + 0.004, r + 0.004]], iron, (p) => tilt(p))
      }
    })
  }
}
