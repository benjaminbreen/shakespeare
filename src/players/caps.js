import { tint, tau } from './geometry.js'
import { rings, sheet, sweep } from './sculpt.js'
import { kinds as K } from './surface.js'
import { S } from '../settings.js'

const { sin, cos, max, abs, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
const ss = (x) => {
  const t = max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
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
function brim(b, cloth, flat, fine, width = 0.076, roll = 1) {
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
      const r = flat ? 0.109 + span * (0.021 + 0.042 * front) : 0.111 + width * span
      const x = sin(t) * r
      const y = flat
        ? 0.124 + 0.049 * x - 0.01 * span * front + 0.004 * span * sin(t * 2)
        : 0.14 + roll * 0.017 * span * span * (0.26 - cos(2 * t)) * (width / 0.076) ** 2 + 0.004 * sin(t)
      return [x, y + dy, cos(t) * r * 1.11 - 0.014, tone]
    },
    cloth,
    { wrap: true },
  )
}

// A close linen coif follows the skull, covers the ears and is drawn in
// at the nape. Points on the skull are given by azimuth a (0 at the face)
// and polar angle t from the crown.
const skull = (a, t, grow = 0) => [
  // Measured over the dressed hair, not the bare scalp.
  (0.104 + grow) * sin(t) * sin(a),
  0.093 + (0.124 + grow) * cos(t),
  (0.125 + grow) * sin(t) * cos(a) - 0.016,
]
function coif(b, d, grow = 0.013, setBack = 0) {
  b.kind = K.linen
  const c = 0xeee2c6
  // How far down the cap comes at each azimuth: the hairline in front,
  // below the ear at the sides, the nape behind.
  const reach = (a) => {
    const x = abs(a)
    return x < 0.92 ? 0.98 + setBack + 0.08 * x * x : x < 1.38 ? mix(1.05 + setBack, 1.97, ss((x - 0.92) / 0.46)) : mix(1.97, 2.16, ss((x - 1.38) / 1.76))
  }
  const point = (u, v, pad = 0) => {
    const a = PI * (2 * u - 1)
    const t = v * reach(a)
    const back = max(0, -cos(a))
    // Drawn in by a string at the nape: small gathers low at the back.
    const gather = 0.0035 * back * ss((v - 0.6) / 0.4) * sin(26 * a)
    const p = skull(a, t, grow + pad + gather + 0.006 * back * sin(PI * v))
    return [...p, 0.9 + 0.1 * cos(t) - 6 * gather]
  }
  sheet(b, 56, 12, (u, v) => point(u, v), c, { wrap: true })
  // A narrow turned hem along the edge.
  sheet(b, 56, 1, (u, v) => point(u, 0.965 + 0.035 * v, 0.0025), tint(c, 1.04), { wrap: true })
  // The seam over the crown from brow to nape.
  sweep(
    b,
    Array.from({ length: 11 }, (_, i) => [...skull(PI, (i / 10) * 2.1 - 0.15, grow + 0.002), 0.0016]),
    tint(c, 0.86),
    4,
  )
}
// A triangle of linen across the brow, worn under or with the coif.
function foreheadCloth(b) {
  b.kind = K.linen
  sheet(
    b,
    24,
    3,
    (u, v) => {
      const a = 1.1 * (2 * u - 1)
      const point = 0.12 * (1 - abs(2 * u - 1)) ** 2
      const t = mix(0.9, 1.1 + point, v)
      return [...skull(a, t, 0.0185 + 0.002 * sin(PI * v)), 0.95 - 0.08 * v]
    },
    0xf4ead3,
  )
}

export function headwear(b, d) {
  const { hat, hatColor, colors, fine } = d
  const crown = (rows) => round(rows, fine ? 3 : 2)
  const under = d.under || 'none'
  if (['coif', 'hood', 'rail', 'mantle', 'kerchief'].includes(hat) || under !== 'none') coif(b, d)
  if (under === 'forehead') foreheadCloth(b)
  if (hat === 'none' || hat === 'coif') return
  const cloth = hatColor
  const edge = tint(cloth, 0.59)
  b.kind = K.cloth

  if (hat === 'hood' || hat === 'rail' || hat === 'mantle') {
    // Three soft coverings drawn the same way over the coif: a cloth hood
    // set back from the brow with a short cape; a linen rail laid over the
    // head and falling loose to the shoulders; and a cloak drawn up over
    // the head, which comes forward and meets the cloak at the neck.
    const rail = hat === 'rail',
      mantle = hat === 'mantle'
    b.kind = rail ? K.linen : K.cloth
    const front = mantle ? 0.7 : rail ? 0.78 : 0.86
    const reach = (a) => {
      const x = abs(a)
      return x < 1.0 ? front + 0.05 * x : mix(front + 0.05, 2.2, ss((x - 1.0) / 0.5))
    }
    const grow = mantle ? 0.04 : rail ? 0.034 : 0.03
    sheet(
      b,
      48,
      10,
      (u, v) => {
        const a = PI * (2 * u - 1)
        const t = v * reach(a)
        const back = max(0, -cos(a))
        const p = skull(a, t, grow + (rail ? 0.02 : 0.012) * back * v + (rail ? 0.004 : 0.002) * sin(9 * a) * v)
        return [...p, 0.86 + 0.1 * cos(t)]
      },
      cloth,
      { wrap: true },
    )
    // The cape: from below the ears out over the shoulders.
    const drop = mantle ? -0.17 : rail ? -0.2 : -0.11
    const spread = mantle ? 0.22 : rail ? 0.23 : 0.19
    sheet(
      b,
      48,
      8,
      (u, v) => {
        const a = mix(rail ? 0.85 : 1.02, tau - (rail ? 0.85 : 1.02), u)
        const fold = 1 + (rail ? 0.08 : 0.05) * sin((rail ? 9 : 13) * a + 3 * v) * v
        const top = skull(a, reach(1.6), grow - 0.002)
        const x = sin(a) * mix(abs(top[0]) / max(0.01, abs(sin(a))), spread, v) * fold
        const z = cos(a) * mix(0.13, 0.17, v) * fold - 0.03
        return [mix(top[0], x, ss(v * 1.4)), mix(top[1], drop, v), mix(top[2], z, ss(v * 1.4)), 0.84 + 0.12 * (fold - 1) * 10]
      },
      cloth,
    )
    // A folded edge round the face.
    if (!rail)
      sheet(
        b,
        30,
        2,
        (u, v) => {
          const a = mix(-1.25, 1.25, u)
          return [...skull(a, reach(a) * (0.94 + 0.06 * v), grow + 0.003), 1.05]
        },
        mantle ? tint(cloth, 0.8) : edge,
      )
    return
  }
  if (hat === 'kerchief') {
    // A linen kerchief over the coif, folded to a triangle, its point
    // hanging at the nape and its ends tied under the chin.
    b.kind = K.linen
    const reach = (a) => {
      const x = abs(a)
      return x < 1.0 ? 0.9 + 0.06 * x : mix(0.96, 2.05, ss((x - 1.0) / 0.6))
    }
    sheet(
      b,
      44,
      9,
      (u, v) => {
        const a = PI * (2 * u - 1)
        const t = v * reach(a)
        const back = max(0, -cos(a))
        const p = skull(a, t, 0.026 + 0.004 * sin(7 * a + 2 * v) * v + 0.006 * back * v)
        return [...p, 0.9 + 0.08 * cos(t)]
      },
      cloth,
      { wrap: true },
    )
    // The point behind.
    sheet(
      b,
      10,
      4,
      (u, v) => {
        const a = PI + (2 * u - 1) * mix(0.9, 0.02, v)
        const p = skull(a, reach(PI), 0.03)
        return [p[0], p[1] - 0.07 * v, p[2] - 0.012 * v, 0.85]
      },
      cloth,
    )
    // The ends, tied under the chin.
    for (const side of [-1, 1])
      sweep(
        b,
        [
          [...skull(side * 1.45, 1.9, 0.03).slice(0, 3), 0.008],
          [side * 0.05, -0.02, 0.06, 0.007],
          [side * 0.012, -0.035, 0.085, 0.006],
        ],
        tint(cloth, 0.95),
        5,
      )
    return
  }
  if (hat === 'square') {
    // A minister's square cap: a close black cap rising to a flat top
    // with four corners, to the front, back and sides.
    b.kind = K.cloth
    rings(
      b,
      40,
      crown([
        [0.12, 0.112, 0.124, 0, -0.014],
        [0.135, 0.12, 0.134, 0, -0.014],
        [0.2, 0.124, 0.138, 0, -0.014],
        [0.236, 0.13, 0.142, 0, -0.014],
        [0.246, 0.13, 0.142, 0, -0.014],
        [0.25, 0, 0, 0, -0.014],
      ]),
      cloth,
      ([x, y, z, l], a) => {
        const corner = abs(cos(2 * a)) ** 3
        const k = y > 0.18 ? 1 + 0.32 * corner * ss((y - 0.18) / 0.05) : 1
        return [x * k, y + 0.006 * corner * ss((y - 0.2) / 0.04), z * k + (k - 1) * 0.014, l * (0.9 + 0.1 * corner)]
      },
    )
    return
  }
  if (hat === 'felt' || hat === 'copotain' || hat === 'broad') {
    // Felt with a shaped crown and a cord or ribbon band. The crown height,
    // brim and band vary from hat to hat; the copotain has a tall crown.
    const k = Math.abs(Math.sin((d.seed || 1) * 7.31))
    const tall = hat === 'copotain',
      broad = hat === 'broad'
    // A broad hat has a low crown and a wide brim against sun and rain.
    const height = tall ? 0.31 + 0.04 * k : broad ? 0.2 + 0.02 * k : 0.215 + 0.05 * k
    const top = 0.056 + 0.01 * k
    const width = tall ? 0.07 + 0.02 * ((d.seed * 3) % 2) : broad ? 0.125 + 0.02 * k : [0.058, 0.076, 0.098][d.seed % 3]
    brim(b, cloth, false, fine, width, broad ? 0.12 : 0.35)
    const h = (y) => 0.146 + (y - 0.146) * ((height - 0.146) / (0.256 - 0.146))
    // The copotain narrows like a sugarloaf to a small rounded top; the
    // lower felt has a gently domed crown.
    const rows = tall
      ? [
          [0.133, 0.113, 0.125],
          [0.146, 0.122, 0.139],
          [h(0.18), 0.11, 0.124],
          [h(0.215), 0.094, 0.106],
          [h(0.24), 0.077, 0.087],
          [h(0.256) - 0.004, top + 0.018, (top + 0.018) * 1.1],
          [h(0.256), top, top * 1.1],
          [h(0.256) + 0.004, top * 0.55, top * 0.6],
          [h(0.256) + 0.005, 0, 0],
        ]
      : [
          [0.133, 0.113, 0.125],
          [0.146, 0.122, 0.139],
          [h(0.17), 0.121, 0.137],
          [h(0.222), 0.114, 0.128],
          [h(0.25), 0.108, 0.121],
          [h(0.256), 0.1, 0.112],
          [h(0.256) + 0.003, 0.07, 0.078],
          [h(0.256) + 0.004, 0, 0],
        ]
    rings(
      b,
      36,
      crown(rows.map(([y, x, z]) => [y, x, z, 0, -0.014])),
      cloth,
    )
    if (d.seed % 2) {
      // A twisted cord band.
      b.kind = K.cloth
      for (let i = 0; i < 2; i++)
        sweep(
          b,
          Array.from({ length: 49 }, (_, j) => {
            const a = (j / 48) * tau
            const r = 0.006 * (i ? 1 : -1)
            const tw = 18 * a + i * PI
            return [sin(a) * (0.1235 + 0.002 * cos(tw)), 0.153 + r * 0.3 + 0.002 * sin(tw), cos(a) * (0.1395 + 0.002 * cos(tw)) - 0.014, 0.0028]
          }),
          tint(colors[3], 0.8),
          4,
        )
    } else {
      // A plain ribbon band, its ends knotted at the side.
      rings(
        b,
        36,
        [
          [0.146, 0.12, 0.138, 0, -0.014, 0.68],
          [0.147, 0.125, 0.142, 0, -0.014, 1.07],
          [0.15, 0.126, 0.143, 0, -0.014],
          [0.168, 0.125, 0.141, 0, -0.014],
          [0.171, 0.124, 0.14, 0, -0.014, 1.07],
          [0.172, 0.118, 0.134, 0, -0.014, 0.74],
        ],
        tint(cloth, 0.45),
      )
      b.ball(-0.124, 0.158, -0.02, 0.012, 0.022, 0.018, tint(cloth, 0.4), null, 8)
    }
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
