import { tint, tau } from './geometry.js'
import { rings, sheet, sweep } from './sculpt.js'
import { kinds as K } from './surface.js'
import { S } from '../settings.js'

const { sin, cos, min, max, abs, PI } = Math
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
// Every hat is made on one block, the size of the dressed head: half its
// width and depth where the band sits, the height of the band, and how much
// lower it is behind than before. A hat over a coif is cut that much larger.
const block = (over) => ({ x: 0.1085 + over, z: 0.1275 + over, y: 0.117, back: -0.0145, tilt: 0.1 })
const seat = (h, y, z) => y + h.tilt * (z - h.back)
// A folded edge carries light around the brim and shades the underside.
// The first and last rows meet the hatband inside the crown. `lie` gives the
// height of the brim's edge at each angle from the face.
function brim(b, cloth, h, fine, width, lie) {
  const section = [
    [0, -0.003, 0.46],
    [0.3, -0.003, 0.55],
    [0.65, -0.003, 0.66],
    [0.95, -0.003, 0.77],
    [1, -0.001, 0.9],
    [1, 0.001, 1.14],
    [0.98, 0.003, 1.19],
    [0.94, 0.003, 0.92],
    [0.65, 0.002, 0.83],
    [0.3, 0.002, 0.72],
    [0, 0.002, 0.47],
  ]
  sheet(
    b,
    fine ? 56 : 36,
    section.length - 1,
    (u, v, i, j) => {
      const t = u * tau
      const [span, dy, tone] = section[j]
      const wide = typeof width === 'function' ? width(t) : width
      const z = cos(t) * (h.z - 0.002 + wide * span) + h.back
      return [sin(t) * (h.x - 0.002 + wide * span), seat(h, h.y + dy, z) + lie(t) * span * span, z, tone]
    },
    cloth,
    { wrap: true },
  )
}
// An ostrich feather set in the band on the left, lying back round the crown.
function plume(b, h, color) {
  const rib = (v) => {
    const a = 0.8 + 1.9 * v
    const out = 0.008 + 0.05 * v * v
    const z = cos(a) * (h.z + out) + h.back
    return [sin(a) * (h.x + out), seat(h, h.y + 0.022 + 0.115 * sin(PI * 0.62 * v) - 0.035 * v ** 4, z), z]
  }
  b.kind = K.cloth
  for (const side of [-1, 1])
    sheet(
      b,
      5,
      26,
      (u, v) => {
        const p = rib(v)
        const barb = 0.037 * sin(PI * min(1, 0.1 + 0.9 * v)) ** 0.6 * (0.86 + 0.14 * sin(v * 61 + side)) * (v > 0.9 ? 1 - 4 * (v - 0.9) : 1)
        const curl = u * u
        return [p[0] + 0.45 * barb * curl, p[1] + side * barb * u - 0.4 * barb * curl, p[2] - 0.35 * barb * u, 0.78 + 0.26 * u + 0.1 * sin(v * 61 + side)]
      },
      color,
    )
  sweep(b, Array.from({ length: 9 }, (_, i) => [...rib(i / 8), 0.0022 * (1 - i / 11)]), tint(color, 1.12), 4)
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
function coif(b, d, grow = 0.007, setBack = 0) {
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
      return [...skull(a, t, 0.0115 + 0.002 * sin(PI * v)), 0.95 - 0.08 * v]
    },
    0xf4ead3,
  )
}

export function headwear(b, d) {
  const { hat, hatColor, colors, fine } = d
  const crown = (rows) => round(rows, fine ? 3 : 2)
  const under = d.under || 'none'
  // A friar has no linen under his hood.
  if ((['coif', 'hood', 'rail', 'mantle', 'kerchief'].includes(hat) || under !== 'none') && !d.hooded) coif(b, d)
  if (under === 'forehead') foreheadCloth(b)
  if (hat === 'none' || hat === 'coif') return
  const cloth = hatColor
  const edge = tint(cloth, 0.59)
  const h = block(under !== 'none' ? 0.0085 : 0)
  // A crown on the block, from rows of [height over the band, width, depth],
  // the last two as shares of the band.
  const raise = (rows, deform, color = cloth, ease = true) => {
    const made = rows.map(([y, x, z = x, l = 1]) => [h.y + y, h.x * x, h.z * z, 0, h.back, l])
    rings(b, fine ? 48 : 36, ease ? crown(made) : made, color, (p, ...rest) => {
      const q = deform ? deform(p, ...rest) : p
      return [q[0], seat(h, q[1], q[2]), q[2], q[3]]
    })
  }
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
    const grow = mantle ? 0.026 : rail ? 0.019 : 0.017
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
    // The cape: from below the ears out over the shoulders. A friar's and a
    // fool's go round to the front and close under the chin.
    const cowl = d.hooded
    const drop = mantle ? -0.17 : rail ? -0.2 : cowl ? -0.155 : -0.11
    const spread = mantle ? 0.22 : rail ? 0.23 : cowl ? 0.2 : 0.19
    const start = rail ? 0.85 : cowl ? 0.04 : 1.02
    sheet(
      b,
      48,
      8,
      (u, v) => {
        const a = mix(start, tau - start, u)
        const fold = 1 + (rail ? 0.08 : 0.05) * sin((rail ? 9 : 13) * a + 3 * v) * v
        const top = skull(a, reach(1.6), grow - 0.002)
        const under = cowl ? 1 - ss((min(a, tau - a) - 0.75) / 0.65) : 0
        if (under) [0.082 * sin(a), -0.052, 0.074 * cos(a) + 0.004].forEach((q, i) => (top[i] = mix(top[i], q, under)))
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
        const p = skull(a, t, 0.015 + 0.004 * sin(7 * a + 2 * v) * v + 0.006 * back * v)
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
        const p = skull(a, reach(PI), 0.019)
        return [p[0], p[1] - 0.07 * v, p[2] - 0.012 * v, 0.85]
      },
      cloth,
    )
    // The ends, tied under the chin.
    for (const side of [-1, 1])
      sweep(
        b,
        [
          [...skull(side * 1.45, 1.9, 0.019).slice(0, 3), 0.008],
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
    raise(
      [
        [-0.014, 0.95],
        [0, 1.01],
        [0.055, 1.02],
        [0.096, 1.03],
        [0.108, 1.03],
        [0.113, 0],
      ],
      ([x, y, z, l], a) => {
        const corner = abs(cos(2 * a)) ** 3
        const up = ss((y - h.y - 0.04) / 0.06)
        const k = 1 + 0.2 * corner * up
        return [x * k, y + 0.006 * corner * up, z * k + (k - 1) * 0.014, l * (0.9 + 0.1 * corner)]
      },
    )
    return
  }
  if (hat === 'felt' || hat === 'copotain' || hat === 'broad') {
    // Felt with a shaped crown and a cord or ribbon band. The height, the
    // brim and the set of it vary from hat to hat; the copotain has the tall
    // crown, and a broad hat a wide brim against sun and rain.
    const seed = d.seed || 1
    const k = abs(sin(seed * 7.31))
    const tall = hat === 'copotain',
      broad = hat === 'broad'
    const width = tall ? 0.044 + 0.012 * k : broad ? 0.078 + 0.014 * k : [0.04, 0.05, 0.058][seed % 3]
    // Turned up at the sides, turned up on the left, or gone soft and down.
    const set = broad ? 2 : seed % 5 < 2 ? 0 : seed % 5 < 4 ? 1 : 2
    const lie = [
      (t) => 0.003 - 0.005 * cos(2 * t) + 0.003 * sin(3 * t + seed),
      (t) => 0.001 - 0.006 * cos(t) + 0.03 * max(0, sin(t)) ** 2,
      (t) => (broad ? -0.017 : -0.013) - 0.004 * cos(2 * t) + 0.003 * sin(3 * t),
    ][set]
    brim(b, cloth, h, fine, width, lie)
    const high = tall ? 0.158 + 0.02 * k : broad ? 0.116 : 0.126 + 0.02 * k
    // Felt that has been out in the rain: gathered a little where it goes
    // into the band, and leaning to one side at the top.
    const lean = 0.011 * sin(seed * 3.7), back = -0.006 - 0.006 * k
    raise(
      (tall
        ? [
            [-0.008, 0.97],
            [0.01, 1],
            [0.3, 0.9],
            [0.56, 0.76],
            [0.78, 0.63],
            [0.92, 0.51],
            [0.985, 0.36],
            [1, 0.16],
            [1, 0],
          ]
        : [
            [-0.008, 0.97],
            [0.01, 1],
            [0.3, 0.955],
            [0.58, 0.865],
            [0.8, 0.755],
            [0.93, 0.62],
            [0.99, 0.42],
            [0.995, 0.18],
            [0.985, 0],
          ]
      ).map(([y, x]) => [y < 0.02 ? y : y * high, x]),
      ([x, y, z, l], a) => {
        const up = max(0, (y - h.y) / high)
        const low = ss((up - 0.12) / 0.12) * (1 - ss((up - 0.3) / 0.45))
        const pleat = (0.5 + 0.5 * sin(11 * a + 2 * sin(2 * a + seed))) ** 3
        const w = 1 - 0.022 * pleat * low + 0.014 * sin(2 * a + seed) * up * (1 - up)
        return [
          x * w + lean * up * up,
          y + 0.005 * sin(a + seed) * ss((up - 0.6) / 0.4) + 0.002 * sin(3 * a + seed) * up,
          z * w + back * up * up,
          l * (1 - 0.16 * pleat * low),
        ]
      },
    )
    if (seed % 3) {
      // A twisted cord band.
      for (let i = 0; i < 2; i++)
        sweep(
          b,
          Array.from({ length: 49 }, (_, j) => {
            const a = (j / 48) * tau
            const tw = 18 * a + i * PI
            const z = cos(a) * (h.z + 0.002 + 0.002 * cos(tw)) + h.back
            return [sin(a) * (h.x + 0.002 + 0.002 * cos(tw)), seat(h, h.y + 0.009 + (i ? 0.0018 : -0.0018) + 0.002 * sin(tw), z), z, 0.0028]
          }),
          tint(colors[3], 0.8),
          4,
        )
    } else {
      // A narrow band of the same felt, its ends knotted at the side.
      raise(
        [
          [0.002, 0.99, 0.99, 0.68],
          [0.003, 1.02, 1.018, 1.07],
          [0.006, 1.026, 1.022],
          [0.013, 1.022, 1.019],
          [0.015, 1.012, 1.01, 1.07],
          [0.016, 0.97, 0.97, 0.74],
        ],
        null,
        tint(cloth, 0.66),
        false,
      )
      b.ball(-h.x - 0.001, h.y + 0.009, -0.02, 0.007, 0.012, 0.011, tint(cloth, 0.6), null, 8)
    }
    if (d.rank === 'gentry' && !broad) plume(b, h, [0xe9e0cb, 0xb9603a, 0x2f2b33, 0xd9b45e][(seed >> 2) % 4])
    return
  }
  if (hat === 'bonnet') {
    // A knitted cap, drawn down behind the ears, its edge turned up and a
    // button at the crown where the knitting was finished off.
    const down = ([x, y, z, l], a, share) => [x, y - 0.016 * (0.5 - 0.5 * cos(a)) * share, z, l]
    const stitch = (a, y) => 0.5 + 0.5 * sin(a * 40 + 1.5 * sin(y * 900))
    raise(
      [
        [-0.012, 0.96],
        [0.016, 1.01],
        [0.046, 0.99],
        [0.074, 0.86],
        [0.096, 0.6],
        [0.107, 0.32],
        [0.111, 0],
      ],
      ([x, y, z, l], a, c, k, j, v) => {
        const p = down([x, y, z, l], a, 1 - v)
        const n = stitch(a, y)
        return [p[0] * (1 + 0.006 * n), p[1], p[2], l * (0.93 + 0.09 * n)]
      },
    )
    raise(
      [
        [-0.018, 0.96, 0.96, 0.58],
        [-0.017, 1.03, 1.025, 0.79],
        [-0.013, 1.055, 1.045, 0.96],
        [0.012, 1.065, 1.055],
        [0.019, 1.055, 1.045, 1.08],
        [0.021, 1.02, 1.015, 0.85],
        [0.018, 0.97, 0.97, 0.7],
      ],
      ([x, y, z, l], a) => down([x, y, z, l * (0.93 + 0.1 * stitch(a, 0))], a, 1),
      tint(cloth, 0.86),
      false,
    )
    b.ball(0, seat(h, h.y + 0.112, h.back), h.back, 0.011, 0.006, 0.011, tint(cloth, 0.8), null, 8)
    return
  }
  // A flat cap: soft cloth gathered into a close band, spilling over it all
  // round, more on one side, with a narrow brim.
  if (d.outfit === 'velvet') b.kind = K.velvet
  raise(
    [
      [0.006, 0.97, 0.97, 0.52],
      [0.013, 1.09, 1.08, 0.7],
      [0.022, 1.2, 1.16, 0.85],
      [0.039, 1.25, 1.2],
      [0.06, 1.22, 1.17],
      [0.08, 1.05, 1.01],
      [0.095, 0.72, 0.72],
      [0.102, 0.36, 0.36],
      [0.104, 0],
    ],
    ([x, y, z, l], a, s, c, j, v) => {
      const crease = (0.5 + 0.5 * sin(8 * a + 2.2 * v + 0.68 * cos(3 * a))) ** 4
      const fold = crease * sin(v * PI) * (1 - v)
      const pinch = 0.009 * fold
      return [
        x - s * pinch + 0.008 * v * (1 - v) * 4,
        y - x * 0.11 * sin(v * PI) + 0.004 * sin(4 * a) * sin(v * PI) - pinch * v,
        z - c * pinch,
        l * (0.96 - 0.22 * fold),
      ]
    },
  )
  b.kind = K.cloth
  brim(b, edge, h, fine, (t) => 0.013 + 0.017 * max(0, cos(t)), (t) => -0.004 * cos(t))
  raise(
    [
      [-0.004, 0.96, 0.96, 0.48],
      [-0.003, 1.02, 1.015, 0.8],
      [0, 1.035, 1.03, 1],
      [0.012, 1.045, 1.04, 1],
      [0.015, 1.05, 1.045, 1.4],
      [0.018, 1.04, 1.035, 0.9],
      [0.021, 0.99, 0.99, 0.48],
    ],
    null,
    edge,
    false,
  )
  if (d.outfit === 'velvet' || d.outfit === 'doublet') {
    // A small brass button pins the folded band at one temple.
    const a = 0.95
    const at = [sin(a) * h.x * 1.06, h.y + 0.008, cos(a) * h.z * 1.05 + h.back]
    at[1] = seat(h, at[1], at[2])
    b.kind = K.metal
    b.ball(...at, 0.009, 0.009, 0.009, colors[3], null, 12)
  }
}
