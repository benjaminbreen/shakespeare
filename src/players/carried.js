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

// Held in the left hand, drawn hanging below the grip. `loose` draws the
// vessel alone, as it lies when let fall (town/drops.js).
export function held(b, item, d, loose = false) {
  // The bow runs along the row of curled fingers. A short straight
  // section spreads the weight across all four.
  if (item === 'basket' || item === 'pail') {
    b.local(-0.01, 0, 0, PI / 2, () => article(b, item, d, loose))
  } else article(b, item, d, loose)
}

function article(b, item, d, loose) {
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
    if (!loose) sheet(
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
    for (const y of [-0.201, -0.19, -0.3]) {
      const w = y < -0.25 ? 0.104 : 0.142
      sweep(b, Array.from({ length: 25 }, (_, i) => {
        const a = tau * i / 24
        return [w * sin(a), y, 0.01 + w * 0.72 * cos(a), 0.0045]
      }), tint(willow, 0.74), 5, [0, 1, 0])
    }
    sweep(
      b,
      [[-0.14, -0.2], [-0.129, -0.105], [-0.096, -0.04], [-0.067, -0.011],
        [-0.042, 0], [0.042, 0], [0.067, -0.011], [0.096, -0.04], [0.129, -0.105], [0.14, -0.2]]
        .map(([x, y]) => [x, y, 0.01, 0.008]),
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
    if (!loose) rings(b, 14, [[-0.225, 0.09, 0.09, 0, 0.01], [-0.224, 0, 0, 0, 0.01]], 0xf2ecdc)
    sweep(
      b,
      [[-0.098, -0.213], [-0.093, -0.093], [-0.081, -0.032], [-0.068, -0.012],
        [-0.044, 0], [0.044, 0], [0.068, -0.012], [0.081, -0.032], [0.093, -0.093], [0.098, -0.213]]
        .map(([x, y]) => [x, y, 0.01, 0.005]),
      iron,
      5,
    )
    b.rod([-0.049, 0, 0.01], [0.049, 0, 0.01], 0.009, darkWood, 8)
    return
  }
  if (item === 'lantern') {
    // A horn lantern: a short cylinder of horn panes with a pierced cone.
    b.kind = K.metal
    sweep(b, [[0, -0.078, -0.023, 0.004], [0, -0.012, -0.034, 0.004], [0, 0, -0.027, 0.004],
      [0, 0, 0.032, 0.004], [0, -0.012, 0.044, 0.004], [0, -0.078, 0.036, 0.004]], iron, 6, [1, 0, 0])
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
        [-0.03, 0, 0],
        [-0.029, 0.04, 0.04],
        [-0.023, 0.054, 0.054],
        [-0.008, 0.07, 0.07],
        [0.0, 0.075, 0.075],
        [0.004, 0.07, 0.07],
        [-0.016, 0.047, 0.047, 0, 0, 0.72],
        [-0.021, 0.0, 0.0, 0, 0, 0.54],
      ],
      darkWood,
    )
    return
  }
  if (item === 'book') {
    b.kind = K.leather
    for (const side of [-1, 1]) b.box(0.013 * side, -0.089, 0, 0.004, 0.2, 0.15, 0x682f20)
    b.cyl(0, -0.089, -0.068, 0.015, 0.015, 0.2, 0x682f20, 10)
    b.kind = K.linen
    b.box(0, -0.089, 0.005, 0.023, 0.19, 0.131, 0xe6dbbf)
    b.kind = K.metal
    for (const y of [-0.018, -0.047, -0.131, -0.16]) b.cyl(0, y, -0.068, 0.016, 0.016, 0.002, 0xbc8942, 10)
    for (const y of [-0.041, -0.137]) b.box(0, y, 0.073, 0.031, 0.009, 0.006, 0xd1a05d)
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
        [0.0, 0.012, 0.013],
        [0.014, 0, 0],
      ],
      cloth,
      ([x, y, z, l], a) => [x * (1 + 0.08 * sin(5 * a)), y, z * (1 + 0.08 * sin(5 * a)), l * (0.88 + 0.12 * sin(5 * a))],
    )
    for (const s of [-1, 1]) b.ball(0.03 * s, -0.04, 0.02, 0.035, 0.02, 0.025, cloth, null, 6)
    return
  }
}

// Distance from the grip to the end that meets the street.
export const shaftLength = { stick: 0.96, staff: 0.99, crutch: 0.833 }
export function aid(b, item, d, reach = shaftLength[item] ?? 0.8) {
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
    // The grip crosses a fork. Leave the hand room between the uprights.
    b.rod([0, -0.21, 0], [0, -reach, 0], 0.014, wood, 7)
    for (const s of [-1, 1]) {
      sweep(b, [[0, -0.23, 0, 0.012], [0, -0.156, s * 0.026, 0.011],
        [0, -0.093, s * 0.057, 0.011], [0, 0.42, s * 0.063, 0.012]], wood, 7, [1, 0, 0])
    }
    b.rod([0, 0.42, -0.082], [0, 0.42, 0.082], 0.019, darkWood, 9)
    b.rod([0, 0, -0.06], [0, 0, 0.06], 0.01, darkWood, 8)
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
    // A porter's knot: a padded roll, stuffed and bound with cord, bent
    // round the back of the neck and down over both shoulders, on which the
    // load rests. The load rides high on the back: a sack, a corded bale or
    // a small chest, by the porter.
    b.kind = K.leather
    const pad = 0x6b5038,
      cord = 0x8f7a55
    const roll = Array.from({ length: 13 }, (_, i) => {
      const a = PI * (i / 12 - 0.5) * 1.45
      return [0.15 * sin(a), 0.535 + 0.012 * cos(a), -0.05 - 0.075 * cos(a), 0.036 - 0.008 * abs(sin(a))]
    })
    sweep(b, roll, pad, 8)
    // Cord wound round the roll.
    b.kind = K.cloth
    for (let i = 1; i < 12; i += 2) {
      const [x, y, z] = roll[i]
      rings(b, 8, [[-0.004, 0.039, 0.039], [0.004, 0.039, 0.039]], cord, (p) => [p[0] + x, p[1] + y, p[2] + z, p[3]])
    }
    const kind = Math.round((d.age || 0) + (d.height || 0)) % 3
    // The load stands on the back, its top tipped forward onto the pad.
    const lean = (p, y0 = 0.08, z0 = -0.18) => {
      const [x, y, z, l] = p
      const c = cos(0.15),
        s2 = sin(0.15)
      return [x, y0 + y * c + z * s2, z0 - y * s2 + z * c, l]
    }
    if (kind === 0) {
      // A sack of coarse cloth, full and lumpy, tied at the neck.
      b.kind = K.cloth
      rings(
        b,
        18,
        [
          [0.0, 0.0, 0.0],
          [0.03, 0.16, 0.11],
          [0.12, 0.2, 0.14],
          [0.3, 0.21, 0.15],
          [0.45, 0.17, 0.13],
          [0.53, 0.06, 0.05],
          [0.56, 0.035, 0.03],
          [0.62, 0.05, 0.045],
          [0.63, 0.0, 0.0],
        ],
        0xb39d76,
        (p, a, si, co, j) => {
          const lump = 1 + 0.07 * sin(3 * a + j) * (j > 0 && j < 5 ? 1 : 0)
          return lean([p[0] * lump, p[1], p[2] * lump, p[3] * (0.85 + 0.15 * sin(5 * a + 2 * j))])
        },
      )
      rings(b, 8, [[0.54, 0.038, 0.033], [0.57, 0.038, 0.033]], cord, (p) => lean(p))
    } else if (kind === 1) {
      // A bale wrapped in canvas and corded both ways.
      b.kind = K.cloth
      const w = 0.42,
        h = 0.5,
        t = 0.26
      rings(
        b,
        24,
        [
          [0, 0, 0],
          [0, w / 2 - 0.02, t / 2 - 0.02],
          [0.02, w / 2, t / 2],
          [h - 0.02, w / 2, t / 2],
          [h, w / 2 - 0.02, t / 2 - 0.02],
          [h, 0, 0],
        ],
        0xa8946c,
        (p, a) => {
          // Square the round section into a soft-cornered block.
          const k = 1 / Math.max(abs(sin(a)), abs(cos(a))) ** 0.85
          return lean([p[0] * k, p[1], p[2] * k, p[3] * (0.9 + 0.1 * cos(4 * a))])
        },
      )
      const bind = (pts) => sweep(b, pts.map((q) => [...lean([...q, 1]).slice(0, 3), 0.006]), cord, 5)
      for (const x of [-0.11, 0.11]) bind([[x, -0.003, t / 2 + 0.004], [x, h + 0.004, t / 2 + 0.004], [x, h + 0.004, -t / 2 - 0.004], [x, -0.003, -t / 2 - 0.004]])
      for (const y of [0.14, 0.36]) bind([[-w / 2 - 0.004, y, t / 2 + 0.004], [w / 2 + 0.004, y, t / 2 + 0.004], [w / 2 + 0.004, y, -t / 2 - 0.004], [-w / 2 - 0.004, y, -t / 2 - 0.004]])
    } else {
      // A small iron-bound chest.
      b.kind = K.cloth
      const w = 0.44,
        h = 0.32,
        t = 0.27
      b.local(0, 0, 0, 0, () => {
        const at = (x, y, z) => lean([x, y, z, 1]).slice(0, 3)
        const [x0, y0, z0] = at(0, h / 2, 0)
        b.box(x0, y0, z0, w, h, t, 0x6e4a2c, [-0.15, 0, 0])
        const [x1, y1, z1] = at(0, h + 0.03, 0)
        b.box(x1, y1, z1, w + 0.01, 0.06, t + 0.01, 0x5e3e24, [-0.15, 0, 0])
        b.kind = K.metal
        for (const x of [-0.15, 0, 0.15]) {
          const [x2, y2, z2] = at(x, h / 2 + 0.03, 0)
          b.box(x2, y2, z2, 0.025, h + 0.07, t + 0.014, 0x3d3a37, [-0.15, 0, 0])
        }
      })
    }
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
