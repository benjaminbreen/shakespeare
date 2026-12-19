import { tint, tau } from './geometry.js'
import { rings, sheet, sweep } from './sculpt.js'
import { kinds as K } from './surface.js'
import { S } from '../settings.js'

const { sin, cos, max } = Math
// Pass a smooth curve through the rows of a crown so it rounds over
// without visible bands.
function round(profile, steps) {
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
// A folded edge carries light around the brim and shades the underside.
// The first and last rows meet the hatband inside the crown.
function brim(b, cloth, flat, fine) {
  const section = [
    [0, -0.003, 0.46],
    [0.54, -0.003, 0.62],
    [0.95, -0.003, 0.77],
    [1, -0.001, 0.9],
    [1, 0.001, 1.14],
    [0.98, 0.003, 1.19],
    [0.94, 0.003, 0.92],
    [0.84, 0.002, 0.88],
    [0.53, 0.002, 0.79],
    [0, 0.002, 0.47],
  ]
  sheet(
    b,
    fine ? 56 : 36,
    section.length - 1,
    (u, v, i, j) => {
      const t = u * tau
      const [span, dy, tone] = section[j]
      const front = max(0, cos(t))
      const r = flat ? 0.109 + span * (0.021 + 0.042 * front) : 0.111 + 0.076 * span
      const x = sin(t) * r
      const y = flat
        ? 0.124 + 0.049 * x - 0.01 * span * front + 0.004 * span * sin(t * 2)
        : 0.14 + 0.017 * span * span * (0.26 - cos(2 * t)) + 0.004 * sin(t)
      return [x, y + dy, cos(t) * r * 1.11 - 0.014, tone]
    },
    cloth,
    { wrap: true },
  )
}

export function headwear(b, d) {
  const { hat, hatColor, colors, fine } = d
  const crown = (rows) => round(rows, fine ? 3 : 2)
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
      y + (0.081 + 0.034 * k) * (1 - v) * k,
      z,
      l * (0.91 + 0.055 * sin(a * 20)),
    ]
    rings(
      b,
      48,
      crown([
        [0.026, 0.095, 0.117, 0, -0.034, 0.73],
        [0.043, 0.107, 0.125, 0, -0.034, 1.04],
        [0.064, 0.113, 0.129, 0, -0.035],
        [0.096, 0.118, 0.134, 0, -0.036],
        [0.151, 0.117, 0.132, 0, -0.032],
        [0.192, 0.089, 0.115, 0, -0.03],
        [0.222, 0.041, 0.054, 0, -0.031],
        [0.227, 0, 0, 0, -0.031],
      ]),
      c,
      panel,
    )
    b.ball(0, 0.059, hat === 'hood' ? -0.126 : -0.142, 0.149, 0.141, 0.117, 0xd5c5a9, null, 20)
    for (const side of [-1, 1]) {
      sweep(
        b,
        [
          [side * 0.078, 0.022, -0.119, 0.009],
          [side * 0.055, 0.012, -0.158, 0.01],
          [side * 0.018, 0.01, -0.183, 0.012],
          [0, 0.015, -0.188, 0.014],
          [side * 0.012, -0.004, -0.184, 0.009],
          [side * 0.023, -0.018, -0.176, 0.008],
          [side * 0.029, -0.036, -0.174, 0.006],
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
          const tuck = v ** 5 * max(0, -cos(a))
          const width = 0.16 - 0.035 * v - 0.033 * tuck
          const fold = 1 + 0.062 * sin(14 * a + 2 * v) * (1 - v)
          return [
            sin(a) * width * fold,
            -0.181 + 0.345 * v - 0.041 * cos(a) - 0.032 * tuck,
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
        crown([
          [0.054, 0.124, 0.145, 0, -0.037],
          [0.113, 0.134, 0.158, 0, -0.036],
          [0.17, 0.133, 0.159, 0, -0.037],
          [0.217, 0.108, 0.135, 0, -0.036],
          [0.251, 0.065, 0.088, 0, -0.035],
          [0.264, 0.016, 0.021, 0, -0.04],
          [0.264, 0, 0, 0, -0.04],
        ]),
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
    brim(b, cloth, false, fine)
    rings(
      b,
      36,
      crown([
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
        [0.146, 0.12, 0.138, 0, -0.014, 0.68],
        [0.147, 0.125, 0.142, 0, -0.014, 1.07],
        [0.15, 0.126, 0.143, 0, -0.014],
        [0.172, 0.125, 0.141, 0, -0.014],
        [0.175, 0.124, 0.14, 0, -0.014, 1.07],
        [0.176, 0.118, 0.134, 0, -0.014, 0.74],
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
      crown([
        [0.076, 0.088, 0.112, 0, -0.014],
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
        [0.085, 0.094, 0.12, 0, -0.012, 0.58],
        [0.087, 0.111, 0.131, 0, -0.012, 0.79],
        [0.091, 0.116, 0.134, 0, -0.012, 0.96],
        [0.099, 0.118, 0.136, 0, -0.012],
        [0.132, 0.12, 0.137, 0, -0.012],
        [0.138, 0.119, 0.136, 0, -0.012, 1.08],
        [0.14, 0.115, 0.132, 0, -0.012, 0.88],
        [0.139, 0.105, 0.123, 0, -0.012, 0.75],
      ],
      tint(cloth, 0.82),
      ([x, y, z, l], a, s, k) => [x, y + 0.032 * k, z, l],
    )
    return
  }
  // The soft crown spills over a close band. The cloth gathers where
  // the pleats are sewn in, then relaxes over the top of the cap.
  if (d.outfit === 'velvet') b.kind = K.velvet
  rings(
    b,
    fine ? 64 : 40,
    crown([
      [0.127, 0.109, 0.122, 0, -0.014, 0.52],
      [0.14, 0.129, 0.146, 0, -0.015, 0.72],
      [0.149, 0.151, 0.163, 0.006, -0.014, 0.85],
      [0.169, 0.162, 0.172, 0.012, -0.013],
      [0.193, 0.159, 0.17, 0.018, -0.014],
      [0.212, 0.142, 0.153, 0.022, -0.016],
      [0.225, 0.096, 0.111, 0.024, -0.018],
      [0.23, 0.051, 0.059, 0.023, -0.018],
      [0.232, 0, 0, 0.023, -0.018],
    ]),
    cloth,
    ([x, y, z, l], a, s, c, j, v) => {
      const crease = (0.5 + 0.5 * sin(8 * a + 2.2 * v + 0.68 * cos(3 * a))) ** 4
      const fold = crease * sin(v * Math.PI) * (1 - v)
      const pinch = 0.01 * fold
      return [
        x - s * pinch,
        y + x * (0.072 + 0.063 * v) + 0.005 * sin(4 * a) * sin(v * Math.PI) - pinch * v,
        z - c * pinch,
        l * (0.96 - 0.22 * fold),
      ]
    },
  )
  brim(b, cloth, true, fine)
  b.kind = K.cloth
  rings(
    b,
    fine ? 48 : 32,
    [
      [0.117, 0.093, 0.104, 0, -0.014, 0.48],
      [0.116, 0.11, 0.126, 0, -0.014, 0.79],
      [0.118, 0.117, 0.134, 0, -0.014, 1.4],
      [0.121, 0.12, 0.136, 0, -0.014, 1],
      [0.131, 0.124, 0.14, 0, -0.014, 1],
      [0.133, 0.126, 0.142, 0, -0.014, 1.5],
      [0.135, 0.126, 0.142, 0, -0.014, 1.43],
      [0.138, 0.126, 0.141, 0, -0.014, 0.8],
      [0.143, 0.126, 0.14, 0, -0.014, 0.48],
    ],
    edge,
    ([x, y, z, l]) => [x, y + 0.056 * x, z, l],
  )
  if (d.outfit === 'velvet' || d.outfit === 'doublet') {
    // A brass button pins the folded band at one temple.
    b.kind = K.metal
    b.ball(0.099, 0.138, 0.071, 0.026, 0.026, 0.026, colors[3], null, 16)
    b.ball(0.105, 0.138, 0.076, 0.013, 0.013, 0.013, tint(colors[3], 0.56), null, 12)
  }
}
