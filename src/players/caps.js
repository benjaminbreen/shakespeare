import { tint, tau } from './geometry.js'
import { rings, sheet, sweep } from './sculpt.js'
import { kinds as K } from './surface.js'
import { S } from '../settings.js'

const { sin, cos, max, PI } = Math
// Pass a smooth curve through the rows of a crown so it rounds over
// without visible bands.
function round(profile, steps = 3) {
  if (S.figures.hats !== 'smooth') return profile
  const rows = profile.map(([y, x, z = x, o = 0, w = 0, l = 1]) => [y, x, z, o, w, l])
  const out = []
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[Math.max(0, i - 1)],
      p = rows[i],
      q = rows[i + 1],
      c = rows[Math.min(rows.length - 1, i + 2)]
    // Keep the closing point of a crown exact.
    const n = q[1] === 0 ? Math.max(steps, 4) : steps
    for (let k = 0; k < n; k++) {
      const t = k / n
      out.push(
        p.map((v, j) => {
          const m = (q[j] - a[j]) * 0.5,
            e = (c[j] - v) * 0.5
          return v + (m + (3 * (q[j] - v) - 2 * m - e + (2 * (v - q[j]) + m + e) * t) * t) * t
        }),
      )
    }
  }
  out.push(rows.at(-1))
  for (const row of out) row[1] = Math.max(0, row[1])
  return out
}
export function headwear(b, d) {
  const { hat, hatColor, colors } = d
  if (hat === 'none') return
  const cloth = hat === 'coif' ? 0xe5d7b7 : hatColor
  const edge = tint(cloth, 0.59)
  b.kind = hat === 'coif' ? K.linen : K.cloth

  if (hat === 'coif' || hat === 'hood') {
    // Fitted linen front with gathered fabric at the nape. The hood
    // hangs over this linen layer and widens behind the jaw.
    const c = 0xf1e4c9
    b.kind = K.linen
    const panel = ([x, y, z, l], a, s, k, j, v) => [
      x * (1 + 0.021 * (1 - v) * sin(20 * a)),
      y + 0.089 * (1 - v) * k,
      z,
      l * (0.91 + 0.055 * sin(a * 20)),
    ]
    rings(
      b,
      48,
      [
        [0.004, 0.102, 0.116, 0, -0.054],
        [0.072, 0.115, 0.127, 0, -0.042],
        [0.151, 0.117, 0.132, 0, -0.032],
        [0.192, 0.089, 0.115, 0, -0.03],
        [0.222, 0.041, 0.054, 0, -0.031],
        [0.227, 0],
      ],
      c,
      panel,
    )
    b.ball(0, 0.058, hat === 'hood' ? -0.126 : -0.144, 0.149, 0.146, 0.117, 0xd5c5a9)
    for (const side of [-1, 1]) {
      sweep(
        b,
        [
          [side * 0.063, 0.018, -0.097, 0.012],
          [side * 0.021, -0.008, -0.155, 0.013],
          [0, 0.008, -0.18, 0.014],
          [side * 0.043, -0.048, -0.168, 0.006],
        ],
        c,
        6,
      )
    }
    if (hat === 'hood') {
      b.kind = K.cloth
      sheet(
        b,
        48,
        10,
        (u, v) => {
          const a = 0.69 + (tau - 1.38) * u
          const width = 0.16 - 0.035 * v
          const fold = 1 + 0.062 * sin(14 * a + 2 * v) * (1 - v)
          return [
            sin(a) * width * fold,
            -0.181 + 0.345 * v - 0.041 * cos(a),
            cos(a) * width * 1.18 * fold - 0.031,
            0.8 + 0.105 * sin(14 * a + 2 * v),
          ]
        },
        cloth,
      )
      const hood = ([x, y, z, l], a, s, k, j, v) => [
        x,
        y + 0.082 * (1 - v) * k + 0.006 * sin(4 * a) * (1 - v),
        z,
        l * (0.96 + 0.03 * sin(17 * a)),
      ]
      rings(
        b,
        44,
        [
          [0.054, 0.124, 0.145, 0, -0.037],
          [0.113, 0.134, 0.158, 0, -0.036],
          [0.17, 0.133, 0.159, 0, -0.037],
          [0.217, 0.108, 0.135, 0, -0.036],
          [0.251, 0.065, 0.088, 0, -0.035],
          [0.264, 0.016, 0.021, 0, -0.04],
          [0.264, 0, 0, 0, -0.04],
        ],
        cloth,
        hood,
      )
      rings(
        b,
        44,
        [
          [0.056, 0.125, 0.146, 0, -0.037],
          [0.067, 0.13, 0.152, 0, -0.037],
        ],
        edge,
        ([x, y, z, l], a, s, k) => [x, y + 0.082 * k + 0.006 * sin(4 * a), z, l],
      )
    }
    return
  }
  if (hat === 'felt') {
    // Shallow curling brim, narrower crown, stitched ribbon and small buckle.
    sheet(
      b,
      52,
      6,
      (u, v) => {
        const t = u * tau,
          r = 0.105 + 0.082 * v
        return [
          sin(t) * r,
          0.141 + 0.017 * v * v * (0.26 - cos(2 * t)) + 0.004 * sin(t),
          cos(t) * r * 1.09 - 0.013,
          0.77 + 0.22 * v,
        ]
      },
      cloth,
      { wrap: true },
    )
    rings(
      b,
      36,
      round([
        [0.133, 0.113, 0.125, 0, -0.012],
        [0.146, 0.122, 0.139, 0, -0.014],
        [0.165, 0.122, 0.138, 0, -0.014],
        [0.236, 0.105, 0.117, 0, -0.015],
        [0.251, 0.094, 0.105, 0, -0.015],
        [0.256, 0.082, 0.091, 0, -0.015],
        [0.248, 0.025, 0.026, 0, -0.015],
        [0.246, 0, 0, 0, -0.015],
      ]),
      cloth,
    )
    rings(
      b,
      36,
      [
        [0.143, 0.125, 0.141, 0, -0.013],
        [0.175, 0.124, 0.14, 0, -0.013],
      ],
      tint(colors[2], 0.72),
    )
    b.kind = K.metal
    b.box(0.094, 0.162, 0.084, 0.035, 0.026, 0.008, colors[3], [0, 0.76, 0])
    b.box(0.097, 0.162, 0.088, 0.024, 0.014, 0.008, edge, [0, 0.76, 0])
    return
  }
  if (hat === 'bonnet') {
    rings(
      b,
      44,
      round([
        [0.074, 0.088, 0.112, 0, -0.014],
        [0.098, 0.111, 0.129, 0, -0.014],
        [0.135, 0.116, 0.131, 0, -0.01],
        [0.173, 0.11, 0.125, 0, -0.012],
        [0.215, 0.078, 0.088, 0, -0.014],
        [0.232, 0.042, 0.05, 0, -0.018],
        [0.239, 0, 0, 0, -0.018],
      ]),
      cloth,
      ([x, y, z, l], a, s, k, j, v) => [
        x * (1 + 0.013 * sin(a * 16)),
        y + 0.039 * (1 - v) * k,
        z,
        l * (0.98 + 0.042 * sin(a * 16)),
      ],
    )
    rings(
      b,
      36,
      [
        [0.092, 0.114, 0.133, 0, -0.012],
        [0.099, 0.117, 0.135, 0, -0.012],
        [0.136, 0.119, 0.135, 0, -0.011],
        [0.14, 0.116, 0.134, 0, -0.011],
      ],
      tint(cloth, 0.82),
      ([x, y, z, l], a, s, k) => [x, y + 0.032 * k, z, l],
    )
    return
  }
  rings(
    b,
    44,
    round([
      [0.114, 0.109, 0.119, 0, -0.012],
      [0.138, 0.137, 0.149, 0, -0.012],
      [0.15, 0.158, 0.175, 0.006, -0.012],
      [0.18, 0.164, 0.18, 0.013, -0.013],
      [0.201, 0.149, 0.164, 0.021, -0.015],
      [0.217, 0.097, 0.113, 0.023, -0.014],
      [0.224, 0, 0, 0.023, -0.014],
    ]),
    cloth,
    ([x, y, z, l], a, s, k, j, v) => [
      x,
      y + x * 0.118 + 0.006 * sin(6 * a) * v,
      z,
      l * (0.91 + 0.057 * sin(9 * a)),
    ],
  )
  rings(
    b,
    34,
    [
      [0.116, 0.119, 0.135, 0, -0.008],
      [0.14, 0.13, 0.148, 0, -0.008],
    ],
    edge,
  )
  sheet(
    b,
    24,
    3,
    (u, v) => {
      const t = (u - 0.5) * PI,
        r = 0.115 + 0.073 * v * (1 - 0.6 * Math.abs(u - 0.5))
      return [
        r * sin(t),
        0.126 + 0.01 * sin(t) - 0.014 * v * cos(t),
        r * 1.157 * cos(t) - 0.011,
        0.75 + 0.25 * v,
      ]
    },
    cloth,
  )
}
