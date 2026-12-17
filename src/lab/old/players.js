// London, 1593. Distances in metres. The company share a single cut of
// clothing, tailored at each joint. A single batch drives the whole costume.
import * as T from 'three'
import { Batch, group, tau, tint, raw } from './players/geometry.js'
import { rings, sweep, sheet } from './players/sculpt.js'
import { likeness, lockMaterial } from './players/likeness.js'
import { portrait } from './players/portrait.js'
import { random } from './players/random.js'

const { sin, cos, PI, abs, pow, min, max } = Math
const lerp = (a, b, t) => a + (b - a) * t
const sides = [-1, 1]
const linen = 0xffefcc,
  brass = 0xe0aa52,
  boot = 0x3f2521,
  sole = 0x201722,
  saddle = 0xb26733
const materials = { base: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }) }
const dressMaterial = materials.base.clone()
dressMaterial.side = T.DoubleSide
const clothes = {
  will: [0x382338, 0x912e40, 0x241f34, 0xb97748, 0x393042],
  player: [0x183d55, 0x316869, 0x1d2342, 0xe5b864, 0x31364b],
  woman: [0x76332e, 0x9a3a2c, 0x244846, 0xc49549, 0x3a343a],
  porter: [0x566343, 0x90734b, 0x42332a, 0xb28a50, 0x8c785e],
  waterman: [0x8f3e24, 0xbe7831, 0x532d26, 0xdfa857, 0x55453c],
}

// Rings of cloth with tailored piping and sewn-on bands.
function band(b, y, x, z, h, c, offset = 0) {
  rings(
    b,
    20,
    [
      [y - h / 2, x, z, 0, offset],
      [y, x + 0.001, z + 0.001, 0, offset],
      [y + h / 2, x, z, 0, offset],
    ],
    c,
  )
}
function carved(b, c, levels, count = 12, folds = 6, depth = 0.03) {
  rings(b, count, levels, c, ([x, y, z, l], a, s, k, j, v) => {
    const f = sin(folds * a + v * 1.3)
    return [x * (1 + f * depth), y, z * (1 + f * depth), l * (0.94 + 0.08 * f)]
  })
}
function neckwear(b, fine, actor, female) {
  rings(
    b,
    18,
    [
      [0.505, 0.07],
      [0.558, 0.067],
      [0.586, 0.066],
      [0.601, 0.053],
    ],
    linen,
  )
  const r = actor ? 0.154 : fine ? 0.121 : 0.104,
    n = actor ? 38 : fine ? 30 : 20
  // A continuous strip of starched linen, folded in a figure of eight.
  sheet(
    b,
    n * 8,
    3,
    (u, v) => {
      const a = u * tau,
        t = a * n
      const radius = lerp(0.066, r, v) + 0.002 * cos(t),
        w = a + (0.64 * sin(t * 2)) / n
      return [
        sin(w) * radius,
        0.571 + 0.022 * sin(t) * (0.76 + 0.24 * v) - 0.014 * cos(a) - 0.009 * v,
        radius * cos(w) + 0.011,
        0.71 + 0.22 * v + 0.11 * cos(t),
      ]
    },
    linen,
    { wrap: true },
  )
  if (fine || female) {
    rings(
      b,
      24,
      [
        [0.541, 0.091, 0.09, 0, 0.009],
        [0.552, 0.097, 0.094, 0, 0.009],
        [0.566, 0.08, 0.079, 0, 0.01],
      ],
      0xe4cfac,
    )
    for (const d of sides) b.rod([0, 0.548, 0.109], [d * 0.037, 0.48, 0.123], 0.003, linen)
  }
}

function doublet(b, job, palette, skin) {
  const [body, sleeve, hose, braid] = palette
  const will = job === 'will',
    actor = job === 'player',
    female = job === 'woman',
    fine = will || actor
  // Padded breast narrowing to a point below the waist.
  const section = [
    [-0.014, 0.165, 0.116, 0, 0.008, 0.61],
    [0.035, 0.179, 0.125, 0, 0.012, 0.91],
    [0.1, 0.148, 0.106, 0, 0.011, 0.76],
    [0.15, 0.145, 0.116, 0, 0.016],
    [0.265, 0.163, 0.131, 0, 0.012],
    [0.341, 0.183, female ? 0.151 : 0.133, 0, 0.003],
    [0.407, 0.202, 0.125],
    [0.459, 0.216, 0.108],
    [0.492, 0.193, 0.089],
    [0.516, 0.138, 0.078],
    [0.535, 0.087, 0.068],
    [0.542, 0.06, 0.06],
  ]
  function pointed([x, y, z, l], a, s, c) {
    const t = max(0, 1 - y / 0.2)
    return [x, y - 0.085 * t * pow(max(c, 0), 4), z, l * (0.955 + 0.045 * cos(16 * a))]
  }
  rings(b, 32, section, body, pointed)
  if (fine) {
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      sheet(
        b,
        6,
        3,
        (u, v) => {
          const t = a + 0.495 * (u - 0.5),
            f = sin(t),
            k = cos(t)
          return [
            (0.202 - 0.052 * v) * f,
            0.106 * v - 0.026 - 0.025 * sin(PI * u) - 0.04 * max(0, k) ** 4,
            (0.155 - 0.04 * v) * k + 0.008,
            0.73 + v * 0.22 + 0.07 * sin(u * PI),
          ]
        },
        i % 2 ? body : tint(body, 1.28),
      )
      b.ball(
        0.194 * sin(a),
        -0.021 - 0.04 * max(0, cos(a)) ** 4,
        0.151 * cos(a) + 0.009,
        0.011,
        0.011,
        0.009,
        braid,
      )
    }
  }
  // Double seams follow the front and back panels.
  for (const d of sides)
    for (const q of [0, 0.09, PI - 0.17]) {
      const points = section.slice(2, -1).map(([y, x, z, _, off = 0]) => {
        const a = q === 0 ? 0.073 : q + 0.39 * y
        return [d * (x + 0.002) * sin(a), y, (z + 0.002) * cos(a) + off, 0.0026]
      })
      sweep(b, points, q === 0 ? braid : tint(sleeve, 1.14), 4)
    }
  for (let i = 0; i < 10; i++) {
    const y = 0.133 + 0.04 * i
    let j = 2
    while (section[j + 1][0] < y) j++
    const p = section[j],
      q = section[j + 1],
      z = lerp(p[2] + (p[4] || 0), q[2] + (q[4] || 0), (y - p[0]) / (q[0] - p[0]))
    b.ball(0, y, z + 0.006, 0.014, 0.014, 0.011, fine ? brass : braid)
  }
  if (actor) {
    for (const d of sides)
      for (let i = 0; i < 7; i++) {
        const a = 0.092 + i * 0.022
        b.ball(d * a, 0.445 - 0.084 * sin((i * PI) / 7), 0.118 - 0.37 * a * a * 3, 0.012, 0.012, 0.012, brass)
      }
  }
  rings(
    b,
    28,
    [
      [0.069, 0.171, 0.124, 0, 0.013],
      [0.085, 0.166, 0.12, 0, 0.013],
      [0.112, 0.16, 0.116, 0, 0.013],
    ],
    boot,
  )
  band(b, 0.075, 0.172, 0.126, 0.004, 0x9a5b35, 0.013)
  b.box(0, 0.089, 0.139, 0.063, 0.04, 0.009, brass)
  b.box(0, 0.089, 0.145, 0.047, 0.026, 0.008, boot)
  b.box(0.013, 0.089, 0.149, 0.031, 0.005, 0.004, brass)
  rings(
    b,
    16,
    [
      [0.517, 0.065, 0.059],
      [0.589, 0.058, 0.057, 0, 0.012],
      [0.667, 0.063, 0.066, 0, 0.026],
    ],
    skin,
  )
  neckwear(b, fine, actor, female)
}

function sleeve(b, fore, job, palette, d) {
  const [body, accent, hose, trim] = palette
  const fine = job === 'will' || job === 'player'
  if (!fore) {
    carved(
      b,
      accent,
      [
        [-0.347, 0.018],
        [-0.335, 0.048],
        [-0.302, 0.057],
        [-0.265, 0.057],
        [-0.226, 0.068],
        [-0.157, 0.075],
        [-0.078, 0.085],
        [-0.025, 0.086],
        [0.031, 0.063],
        [0.056, 0.03],
        [0.063, 0],
      ],
      24,
      8,
      0.056,
    )
    // Wing at the shoulder with a contrasting rolled edge.
    rings(
      b,
      24,
      [
        [-0.098, 0.09, 0.096],
        [-0.068, 0.098, 0.104],
        [-0.015, 0.099, 0.107],
        [0.039, 0.078, 0.09],
        [0.066, 0.044, 0.049],
        [0.074, 0],
      ],
      body,
    )
    band(b, -0.085, 0.096, 0.102, 0.009, trim)
    if (fine) {
      band(b, -0.067, 0.099, 0.106, 0.004, trim)
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8
        sweep(
          b,
          [
            [0.059, -0.266, 0.001],
            [0.076, -0.189, 0.007],
            [0.086, -0.1, 0.001],
          ].map(([r, y, w]) => [sin(a) * r, y, cos(a) * r, w]),
          tint(body, 1.2),
          5,
        )
        b.ball(0.098 * sin(a), -0.035, 0.107 * cos(a), 0.009, 0.009, 0.009, brass)
      }
    }
    band(b, -0.29, 0.061, 0.061, 0.014, body)
  } else {
    carved(
      b,
      accent,
      [
        [-0.263, 0.03],
        [-0.239, 0.038],
        [-0.165, 0.045],
        [-0.079, 0.058],
        [-0.038, 0.056],
        [0.011, 0.052],
        [0.038, 0.032],
        [0.046, 0],
      ],
      16,
    )
    band(b, -0.227, 0.043, 0.043, 0.031, body)
    band(b, -0.218, 0.044, 0.044, 0.006, trim)
    if (fine)
      for (let i = 0; i < 4; i++)
        b.ball(d * (0.042 + 0.002 * i), -0.23 + 0.027 * i, 0.002, 0.009, 0.009, 0.009, brass)
    carved(
      b,
      linen,
      [
        [-0.281, 0.031],
        [-0.276, 0.056],
        [-0.252, 0.047],
        [-0.244, 0.036],
      ],
      24,
      12,
      0.078,
    )
  }
}

function palm(b, d, skin) {
  carved(
    b,
    skin,
    [
      [-0.099, 0.018, 0.032],
      [-0.074, 0.024, 0.044],
      [-0.034, 0.025, 0.036],
      [0.008, 0.024, 0.03],
      [0.029, 0.017, 0.018],
    ],
    10,
  )
  for (let i = 0; i < 4; i++) {
    const z = 0.031 - 0.02 * i,
      h = 0.156 - 0.008 * abs(i - 1) - 0.009 * (i === 3)
    sweep(
      b,
      [
        [0, -0.076, z, 0.011],
        [0.001, -0.1, z, 0.011],
        [-d * 0.008, -0.129, z - 0.002, 0.01],
        [-d * 0.021, -h, z - 0.004, 0.008],
        [-d * 0.026, -h - 0.002, z - 0.004, 0.002],
      ],
      skin,
      6,
    )
  }
  sweep(
    b,
    [
      [-d * 0.009, -0.029, 0.017, 0.017],
      [-d * 0.018, -0.045, 0.037, 0.016],
      [-d * 0.023, -0.071, 0.048, 0.013],
      [-d * 0.028, -0.086, 0.043, 0.01],
      [-d * 0.03, -0.089, 0.043, 0.004],
    ],
    skin,
    7,
  )
}

function trunk(b, job, colors) {
  const [body, accent, hose, trim, stocking] = colors
  const fine = job === 'will' || job === 'player'
  carved(b, stocking, [
    [-0.469, 0],
    [-0.447, 0.045],
    [-0.412, 0.059],
    [-0.343, 0.068],
    [-0.244, 0.08],
    [-0.095, 0.088],
    [0.037, 0.072],
    [0.071, 0],
  ])
  const pleats = [
    [-0.372, 0.066],
    [-0.351, 0.077],
    [-0.321, 0.089],
    [-0.277, 0.103],
    [-0.201, 0.113],
    [-0.1, 0.115],
    [-0.029, 0.112],
    [0.028, 0.092],
    [0.071, 0.048],
    [0.078, 0],
  ]
  carved(b, hose, pleats, 32, 8, 0.047)
  band(b, -0.351, 0.08, 0.08, 0.026, body)
  band(b, -0.358, 0.081, 0.081, 0.005, trim)
  if (fine)
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      // Separate panes over the short padded hose.
      sheet(
        b,
        4,
        pleats.length - 1,
        (u, v, k, j) => {
          const [y, r] = pleats[j],
            s = a + (u - 0.5) * 0.355 + 0.09 * v,
            w = r + 0.003 + 0.009 * sin(PI * u)
          return [w * sin(s), y, w * cos(s), 0.74 + 0.24 * sin(PI * u)]
        },
        i % 2 ? tint(accent, 0.65) : tint(body, 1.37),
      )
    }
}
function calf(b, c) {
  rings(
    b,
    14,
    [
      [-0.446, 0.031],
      [-0.377, 0.034],
      [-0.324, 0.038],
      [-0.24, 0.05, 0.061, 0, -0.011],
      [-0.156, 0.057, 0.072, 0, -0.013],
      [-0.093, 0.055, 0.063, 0, -0.008],
      [-0.049, 0.052],
      [0.004, 0.055],
      [0.042, 0.031],
      [0.054, 0],
    ],
    c,
  )
  band(b, -0.072, 0.058, 0.064, 0.017, tint(c, 0.77), -0.005)
}
function shoe(b) {
  rings(
    b,
    18,
    [
      [-0.079, 0, 0, 0, 0.049],
      [-0.079, 0.054, 0.133, 0, 0.057],
      [-0.063, 0.057, 0.136, 0, 0.057],
      [-0.059, 0.056, 0.135, 0, 0.057],
    ],
    sole,
  )
  rings(
    b,
    18,
    [
      [-0.062, 0.056, 0.135, 0, 0.057],
      [-0.036, 0.055, 0.131, 0, 0.057],
      [-0.022, 0.052, 0.099, 0, 0.034],
      [0.009, 0.047, 0.072, 0, 0.011],
      [0.035, 0.042, 0.047, 0, -0.003],
      [0.039, 0.033, 0.043],
    ],
    boot,
  )
  band(b, 0.026, 0.045, 0.053, 0.011, 0x66382a)
  for (const d of sides) b.rod([0, 0.005, 0.076], [d * 0.038, 0.013, 0.089], 0.007, 0x795037)
  b.ball(0, 0.007, 0.076, 0.019, 0.019, 0.02, 0xb98946)
}

function skirt(b, colors) {
  const [body, sleeve, hem, trim] = colors
  const folds = ([x, y, z, l], a, s, c, j, v) => {
    const f = sin(a * 21 + v * 0.6),
      w = 1 + (0.046 - 0.024 * v) * f
    return [x * w, y, z * w, l * (0.86 + 0.13 * f)]
  }
  rings(
    b,
    96,
    [
      [-0.841, 0.374, 0.333],
      [-0.82, 0.37, 0.332],
      [-0.77, 0.368, 0.324],
      [-0.541, 0.318, 0.289],
      [-0.276, 0.267, 0.224],
      [-0.069, 0.239, 0.18],
      [0.035, 0.178, 0.145],
      [0.091, 0.149, 0.117],
    ],
    hem,
    folds,
  )
  for (const [y, r, h, c] of [
    [-0.804, 0.376, 0.021, body],
    [-0.775, 0.373, 0.006, trim],
  ]) {
    rings(
      b,
      96,
      [
        [y, r, r * 0.898],
        [y + h, r - 0.002, (r - 0.002) * 0.898],
      ],
      c,
      folds,
    )
  }
  sheet(
    b,
    32,
    8,
    (u, v) => {
      const a = (u - 0.5) * (1.34 - 0.2 * v),
        r = 1 + 0.027 * sin(13 * PI * u + v)
      return [
        (0.353 - 0.18 * v) * sin(a) * r,
        -0.72 + 0.801 * v + 0.018 * cos(PI * (u - 0.5)),
        (0.34 - 0.2 * v) * cos(a) * r + 0.028,
        0.81 + 0.12 * sin(13 * PI * u),
      ]
    },
    0xd8b893,
  )
}

function bag(b) {
  // Saddle leather, a pressed flap, brass rivets, papers and a cut goose quill.
  b.box(0, 0, 0, 0.258, 0.208, 0.084, 0x874127)
  b.box(0, 0.087, -0.005, 0.234, 0.056, 0.053, 0xffedbc)
  b.box(0, 0.021, -0.049, 0.262, 0.151, 0.021, saddle)
  b.box(0, 0.086, 0, 0.261, 0.032, 0.092, saddle)
  b.box(0, -0.055, -0.065, 0.032, 0.091, 0.011, boot)
  for (const d of sides) {
    b.rod([d * 0.119, -0.048, -0.061], [d * 0.119, 0.093, -0.061], 0.0037, 0xf4bc75)
    b.ball(d * 0.115, -0.035, -0.064, 0.012, 0.012, 0.012, brass)
  }
  b.rod([-0.117, -0.044, -0.061], [0.117, -0.044, -0.061], 0.0035, 0xf4bc75)
  b.box(0, -0.059, -0.073, 0.041, 0.028, 0.009, brass)
  b.box(0, -0.059, -0.079, 0.028, 0.016, 0.006, boot)
  b.rod([-0.07, 0.061, -0.005], [-0.189, 0.448, -0.055], 0.0039, linen)
  for (const d of sides) {
    sheet(
      b,
      3,
      28,
      (u, v, i, j) => {
        const r = 0.028 * u * d * sin(PI * v) ** 0.66 * (j % 6 === 3 ? 0.64 : 1)
        return [
          -0.108 - 0.079 * v + r,
          0.181 + 0.267 * v + 0.31 * r + 0.022 * u,
          -0.02 - 0.035 * v + 0.022 * r + 0.006 * u,
          d === 1 ? 0.94 : 0.78,
        ]
      },
      0xfff4ca,
    )
  }
}

function strap(b) {
  for (const front of [1, -1]) {
    const path =
      front === 1
        ? [
            [0.168, 0.49, 0.051],
            [0.114, 0.401, 0.106],
            [0, 0.302, 0.155],
            [-0.1, 0.207, 0.129],
            [-0.149, 0.128, 0.088],
            [-0.176, 0.08, 0],
          ]
        : [
            [0.168, 0.49, 0.055],
            [0.16, 0.513, -0.023],
            [0.118, 0.419, -0.104],
            [0, 0.305, -0.143],
            [-0.134, 0.166, -0.077],
            [-0.18, 0.083, -0.023],
          ]
    const p = new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a)))
    sheet(
      b,
      6,
      24,
      (u, v, i) => {
        const t = p.getPoint(v),
          q = p.getTangent(v)
        const d = new T.Vector3(q.y, -q.x, 0).normalize().multiplyScalar((u - 0.5) * 0.045)
        t.add(d)
        return [t.x, t.y, t.z + front * 0.006, i === 1 || i === 5 ? 1.43 : 0.8]
      },
      saddle,
    )
  }
  b.box(0.065, 0.356, 0.147, 0.052, 0.035, 0.012, brass, [0, 0, 0.72])
  b.box(0.065, 0.356, 0.154, 0.04, 0.022, 0.005, boot, [0, 0, 0.72])
}
function cap(b, job, palette) {
  const female = job === 'woman',
    cloth = female ? linen : job === 'waterman' ? 0xa94628 : palette[2]
  if (female) {
    rings(
      b,
      28,
      [
        [0.004, 0.095, 0.086, 0, -0.062],
        [0.06, 0.108, 0.113, 0, -0.049],
        [0.144, 0.114, 0.127, 0, -0.035],
        [0.185, 0.092, 0.108, 0, -0.027],
        [0.215, 0.048, 0.054, 0, -0.028],
        [0.22, 0],
      ],
      linen,
      ([x, y, z, l], a, s, c, j, v) => [x, y + 0.075 * (1 - v) * c, z, l],
    )
    b.ball(0, 0.091, -0.133, 0.146, 0.153, 0.147, 0xd2bea3)
    return
  }
  if (job === 'will' || job === 'player') return
  carved(
    b,
    cloth,
    [
      [0.097, 0.095, 0.112],
      [0.116, 0.12, 0.147, 0, 0.009],
      [0.135, 0.139, 0.151, 0.005, 0.006],
      [0.164, 0.155, 0.162, 0.009, -0.002],
      [0.195, 0.135, 0.141, 0.021, -0.003],
      [0.216, 0.076, 0.096, 0.024, -0.005],
      [0.222, 0],
    ],
    28,
    7,
    0.018,
  )
  band(b, 0.116, 0.123, 0.149, 0.016, tint(cloth, 0.53), 0.009)
  b.ball(0.104, 0.135, 0.111, 0.019, 0.019, 0.015, brass)
}

// Compile rigid joint clusters into one indexed skinned mesh. There are no
// downloaded models, weight maps or clip dependencies.
function rig(root) {
  const bones = [],
    indices = [],
    weights = [],
    b = new Batch()
  let last = 0
  function part(parent, x, y, z, name, draw) {
    const n = new T.Bone()
    n.position.set(x, y, z)
    n.name = name
    parent.add(n)
    const k = bones.push(n) - 1
    const pos = n.getWorldPosition(new T.Vector3())
    b.frame.makeTranslation(pos.x, pos.y, pos.z)
    draw(b)
    const count = (b.bins.get('base')?.pos.length || 0) / 3
    for (; last < count; last++) {
      indices.push(k, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    }
    return n
  }
  function finish() {
    const bin = b.bins.get('base')
    const geo = raw(bin.pos, bin.uv, bin.index, bin.norm)
    geo.setAttribute('color', new T.Float32BufferAttribute(bin.color, 3))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    const mesh = new T.SkinnedMesh(geo, dressMaterial)
    root.add(mesh)
    root.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(bones))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.25)
    mesh.name = 'Costume'
  }
  return { part, finish }
}

const L = 0.438
export function makePerson(kind, seed = 1) {
  const root = new T.Group()
  root.name = kind
  const will = kind === 'will',
    female = kind === 'woman',
    actor = kind === 'player',
    water = kind === 'waterman'
  const rng = random(seed + 286)
  const variations = {
    27: [0x355146, 0x657d74, 0x813630, 0xdebd81, 0x563833],
    49: [0x4e3a54, 0x765d55, 0xb07a44, 0xdbb26d, 0x39283b],
    94: [0x915227, 0x56583a, 0x33384c, 0xeac277, 0x412936],
    66: [0x584036, 0x9e7335, 0x5a3922, 0xedad66, 0x573426],
    105: [0x175352, 0x255042, 0x2f3035, 0xe6b773, 0x584636],
    157: [0x785143, 0xab6942, 0x403133, 0xab8d57, 0x574236],
    64: [0x464356, 0x36556a, 0x573737, 0xefc284, 0x46342e],
  }
  const colors = [...(variations[seed] || clothes[kind] || clothes.porter)]
  if (!will && !actor)
    colors.forEach(
      (c, i) => (colors[i] = new T.Color(c).offsetHSL((rng() - 0.5) * 0.087, 0, (rng() - 0.5) * 0.086)),
    )
  const custom = will
    ? {
        tone: 0x502a20,
        hair: 'wave',
        beard: 'pointed',
        skin: 0xdda17a,
        iris: 0x524932,
        nose: 25,
        spacing: -12,
        jaw: -13,
      }
    : actor
      ? {
          tone: seed === 4 ? 0x4f2918 : 0x453037,
          hair: seed === 4 ? 'curl' : 'wave',
          beard: seed === 4 ? 'shadow' : 'short',
          skin: 0xd59568,
          iris: 0x573e2a,
        }
      : female
        ? { hair: 'wave', beard: 'clean' }
        : water
          ? { beard: 'full', hair: 'straight' }
          : { beard: seed % 2 ? 'short' : 'shadow' }
  const traits = likeness(
    female ? 13 + (seed % 2) : will || actor ? 9 : 10,
    seed,
    will ? 913 : seed + 12,
    null,
    custom,
  )
  traits.will = will
  const skin = traits.skin
  const { part, finish } = rig(root)
  const hips = part(root, 0, 0.934, 0, 'Hips', (b) => {
    b.ball(0, 0.004, 0, 0.371, 0.243, 0.248, colors[2])
  })
  const spine = part(hips, 0, 0, 0, 'Doublet', (b) => {
    doublet(b, kind, colors, skin)
    if (will) strap(b)
  })
  const satchel = will && part(hips, -0.135, 0.016, -0.156, 'Satchel', bag)
  const gown = female && part(hips, 0, 0, 0, 'Skirt', (b) => skirt(b, colors))
  const head = part(spine, 0, 0.639, 0.023, 'Head', (b) => cap(b, kind, colors))
  const face = group(head)
  face.scale.set(0.505, 0.535, 0.525)
  const express = portrait(
    face,
    materials,
    traits,
    {
      bare: will || actor,
      hat: !will && !actor && !female,
      veil: female,
      cut: seed % 3,
      hairMat: lockMaterial(materials, false),
    },
    will,
  )
  const limbs = sides.map((d) => {
    const shoulder = part(spine, 0.196 * d, 0.454, 0, 'Shoulder', (b) => sleeve(b, false, kind, colors, d))
    const elbow = part(shoulder, 0, -0.309, 0, 'Elbow', (b) => sleeve(b, true, kind, colors, d))
    const wrist = part(elbow, 0, -0.254, 0, 'Wrist', (b) => palm(b, d, skin))
    const thigh = part(hips, d * 0.096, 0, 0, 'Thigh', (b) => trunk(b, kind, colors))
    const knee = part(thigh, 0, -L, 0, 'Knee', (b) => calf(b, colors[4]))
    const ankle = part(knee, 0, -L, 0, 'Ankle', shoe)
    return { d, shoulder, elbow, wrist, thigh, knee, ankle }
  })
  finish()
  const height = will ? 1 : actor ? 1.02 : female ? 0.912 + rng() * 0.05 : 0.949 + 0.071 * rng()
  root.scale.set(height, height, height)
  let phase = will ? 0 : rng() * tau,
    gait = 0,
    speech = 0,
    seated = 0,
    rowing = 0
  const offset = rng() * tau
  let previous = false,
    nextFace = 0
  function update(t, dt, speed = 0, action = 'idle') {
    const move = action === 'walk' || speed > 0.02
    const sit = action === 'sit' || action === 'row'
    const f = previous ? 1 - Math.exp(-14 * dt) : 1
    const run = Math.min(1, Math.max(0, (speed - 1.55) / 2.2))
    const walking = move && !sit
    seated = lerp(seated, +sit, f)
    speech = lerp(speech, +(action === 'talk'), f)
    rowing = lerp(rowing, +(action === 'row'), f)
    gait = lerp(gait, walking ? Math.min(1, Math.max(0.2, speed / 0.85)) : 0, f)
    const rate = walking ? min(2.1, 0.73 + speed * 0.269) : 0.925
    phase = (phase + dt * rate * tau) % tau
    const q = t + offset,
      rock = sin(q * 1.24),
      breath = sin(q * 2.32),
      stroke = t * 2.36
    const swing = sin(phase),
      step = cos(phase),
      hop = cos(phase * 2)
    const speaking = coast(q * 3.1) * speech,
      talk = sin(q * 5.6) * speech
    const smile = actor ? 0.52 : will ? 0.17 : 0.07
    const lift = seated * 0.414
    const hipY = 0.936 - lift + gait * (-0.022 + 0.021 * hop + run * (0.026 * hop - 0.054))
    hips.position.set((1 - seated) * (0.024 * gait * step + 0.009 * rock * (1 - gait)), hipY, 0)
    spine.rotation.set(
      0.012 + 0.012 * breath + gait * (0.048 + 0.174 * run) + 0.239 * rowing * cos(stroke) - 0.05 * seated,
      swing * gait * (0.107 + 0.12 * run) + 0.046 * rock * (1 - gait) + 0.066 * talk,
      0.025 * step * gait + 0.008 * breath + 0.044 * speaking,
    )
    head.rotation.set(
      -0.57 * spine.rotation.x + 0.016 * breath + 0.025 * gait * hop + 0.044 * talk,
      -0.84 * spine.rotation.y +
        (1 - 0.87 * gait) * (0.084 * sin(q * 0.87) + 0.065 * Math.tanh(5 * sin(q * 0.55))),
      -0.57 * spine.rotation.z + 0.021 * sin(q * 1.53) - 0.051 * speaking,
    )
    if (satchel)
      satchel.rotation.set(
        0.02 + 0.07 * gait * hop,
        0.52 - 0.066 * gait * swing,
        -0.117 + 0.067 * rock + 0.105 * gait * step,
      )
    if (gown) gown.rotation.set(0.065 * gait * (1 + step), swing * gait * 0.065, -0.034 * gait * step)
    for (const { d, shoulder, elbow, wrist, thigh, knee, ankle } of limbs) {
      const a = phase + (d < 0 ? PI : 0)
      const weight = sin(a),
        reach = cos(a)
      const length = min(0.414, speed / (rate * 4 * height))
      const air = max(0, sin(a))
      const z = lerp(gait * (-length * reach - 0.092 * run * air), 0.467, seated)
      const y = hipY - 0.08 - (0.128 + 0.161 * run) * air * air * gait
      const half = Math.acos(min(1, Math.hypot(z, y) / (2 * L)))
      thigh.rotation.x = -Math.atan2(z, y) - half
      knee.rotation.x = 2 * half
      ankle.rotation.x = -thigh.rotation.x - knee.rotation.x + gait * (0.43 + 0.352 * run) * air * reach
      ankle.rotation.y = d * 0.086
      const hand = d === 1 ? 1 : 0.52,
        say = speaking * hand
      shoulder.rotation.set(
        0.103 +
          weight * gait * (0.401 + 0.345 * run) -
          0.47 * say -
          0.268 * seated -
          0.056 * breath +
          rowing * (-0.464 - 0.51 * cos(stroke)),
        -d * (0.134 + 0.384 * say + 0.2 * seated),
        d * (0.167 + 0.055 * run + 0.29 * say + 0.069 * rowing + 0.02 * rock),
      )
      elbow.rotation.x =
        -0.245 -
        0.858 * say -
        0.907 * run * gait -
        0.506 * seated -
        0.032 * rock -
        0.46 * rowing * (1 - cos(stroke))
      wrist.rotation.set(0.094 + 0.13 * talk, d * (0.22 + 0.93 * say), -0.071 * d)
    }
    if (t >= nextFace || !previous) {
      const b = (q * traits.tempo) % 3.78
      const blink = b < 0.18 ? sin((PI * b) / 0.18) : 0
      express(
        t,
        blink,
        0.22 * sin(q * 1.37),
        0.65 * speech + talk,
        0.93 * speech * abs(sin(q * 12.7) * cos(q * 6)),
        smile,
        true,
        '',
        { run },
        gait,
      )
      nextFace = t + 1 / (will || speech > 0.1 ? 30 : 17)
    }
    previous = true
  }
  update(0, 0)
  previous = false
  return { root, update, head }
}

function coast(t) {
  return (0.5 + 0.5 * sin(t)) * (0.72 + 0.28 * cos(t * 0.47))
}
