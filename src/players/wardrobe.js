// Local measurements are in metres. The rig grades all the pattern pieces,
// including their topstitching, to the wearer before binding the mesh.
import { Color } from 'three'
import { tau, tint } from './geometry.js'
import { sheet, rings, sweep } from './sculpt.js'
import { kinds as K } from './surface.js'
import { S } from '../settings.js'

const { sin, cos, abs, max, min, PI } = Math
const sides = [-1, 1]
const mix = (a, b, s) => a + (b - a) * s
const lerp = (a, b, s) => new Color(a).lerp(new Color(b), s)
const linen = 0xf3e5c5,
  gold = 0xe6b76a,
  leather = 0x4a2a1a,
  cord = 0xd0ae78,
  pewter = 0xada590
const stain = (color, d) => lerp(color, 0x80613a, d.wear * 0.2)
const stripe = (b, y, x, z, h, color, off = 0) =>
  rings(
    b,
    28,
    [
      [y - h / 2, x, z, 0, off, 0.8],
      [y, x + 0.0015, z + 0.0015, 0, off],
      [y + h / 2, x, z, 0, off, 1.1],
    ],
    color,
  )
const seedAngle = (d) => Math.sin(d.seed * 121.48) * 6.29

// Sections are [height, half width, depth, forward offset, shade].
// Sample the same cut for the seams, fastenings, and oversewn panels.
function pattern(profile, folds, depth, seed, wear) {
  return function at(a, y, pad = 0) {
    let i = 0
    while (i < profile.length - 2 && profile[i + 1][0] < y) i++
    const [h, x, z = x, o = 0, c = 1] = profile[i],
      [k, u, v = u, w = 0, d = 1] = profile[i + 1]
    const t = max(0, min(1, (y - h) / (k - h)))
    const f = sin(folds * a + 0.41 * sin(7 * y + seed) + seed) * 0.75 + 0.25 * sin(a * (folds + 3) + 17 * y)
    const q = 1 + depth * f
    const scuff = sin(a * 5 + seed + 9 * y) * cos(27 * y + seed + a * 3)
    const smudge = Math.max(0, sin(3 * a + seed + 4 * y) * cos(2 * a + 21 * y))
    const intensity = mix(c, d, t) * (1 + f * depth * 3.2 + scuff * wear * 0.18 - smudge * wear * 0.22)
    return [(mix(x, u, t) * q + pad) * sin(a), y, (mix(z, v, t) * q + pad) * cos(a) + mix(o, w, t), intensity]
  }
}
function cut(b, d, profile, color, folds = 9, depth = 0.015, n = 36) {
  const at = pattern(profile, folds, depth, seedAngle(d), d.wear)
  sheet(b, n, profile.length - 1, (u, v, i, j) => at(u * tau, profile[j][0]), color, { wrap: true })
  return at
}
// Add shallow rings where cloth bunches at a joint: above the elbow, below
// it and at the wrist. Each ring is a ridge with a shaded valley beside it.
function gather(profile, from, to, count, depth) {
  if (!S.figures.folds) return profile
  const at = (y) => {
    let i = 0
    while (i < profile.length - 2 && profile[i + 1][0] < y) i++
    const [h, x, z = x, o = 0, c = 1] = profile[i],
      [k, u, v = u, w = 0, d = 1] = profile[i + 1]
    const t = max(0, min(1, (y - h) / (k - h)))
    return [mix(x, u, t), mix(z, v, t), mix(o, w, t), mix(c, d, t)]
  }
  const rows = profile.filter(([y]) => y < from - 0.004 || y > to + 0.004)
  for (let k = 0; k <= 2 * count; k++) {
    const y = mix(from, to, k / (2 * count))
    const [x, z, o, c] = at(y)
    const ridge = k % 2 ? 1 + depth : 1 - 0.5 * depth
    rows.push([y, x * ridge, z * ridge, o, c * (k % 2 ? 1.07 : 0.74)])
  }
  return rows.sort((a, b) => a[0] - b[0])
}
function seam(b, at, angle, ys, color, r = 0.002, offset = 0.0024) {
  const path = ys.map((y, i) => {
    const a = typeof angle === 'function' ? angle(y, i) : angle
    const [x, h, z] = at(a, y, offset)
    return [x, h, z, r]
  })
  sweep(b, path, color, 5)
}
function line(b, at, y, width, col, span = PI, start = 0, off = 0.003) {
  sheet(
    b,
    max(8, Math.ceil(14 * span)),
    2,
    (u, v) => at(start + span * (2 * u - 1), y + width * (v - 0.5), off),
    col,
  )
}
function patch(b, at, a, y, w, h, color) {
  // Uneven darn and running stitch.
  const point = (u, v) => at(a + w * (u - 0.5), y + h * (v - 0.5) + 0.004 * (u - 0.5), 0.004)
  sheet(b, 6, 5, point, color)
  for (let i = 0; i < 5; i++)
    for (const side of [0, 1]) {
      const f = 0.065 + i * 0.19,
        z = side ? 0.95 : 0.05
      for (const [u, v, p, q] of [
        [f, z, f + 0.09, z],
        [z, f, z, f + 0.09],
      ]) {
        const A = point(u, v).slice(0, 3),
          B = point(p, q).slice(0, 3)
        b.rod(A, B, 0.0013, cord, 4)
      }
    }
}
function neck(b, d, at) {
  const white = stain(linen, d)
  b.kind = K.skin
  rings(
    b,
    22,
    [
      [0.505, 0.068, 0.058],
      [0.545, 0.058, 0.056, 0, 0.008, 0.94],
      [0.565, 0.053, 0.054, 0, 0.012, 0.84],
      [0.591, 0.05, 0.052, 0, 0.016, 0.66],
      [0.623, 0.053, 0.054, 0, 0.018, 0.55],
      [0.656, 0.051, 0.058, 0, 0.02, 0.52],
    ],
    d.skin,
    ([x, y, z, c]) => [
      x * (1 + (0.125 * d.weight + 0.056 * d.jaw + 0.041 * d.faceWidth) * min(1, (y - 0.505) / 0.059)),
      y,
      z * (1 + 0.088 * d.weight),
      c,
    ],
  )
  b.kind = K.linen
  if (d.collar === 'ruff') {
    rings(
      b,
      22,
      [
        [0.521, 0.072, 0.068],
        [0.558, 0.068, 0.073, 0, 0.006],
        [0.582, 0.062, 0.065, 0, 0.01],
      ],
      white,
    )
    const dress = d.outfit === 'velvet' || d.outfit === 'gown'
    if (S.figures.ruff === 'setts') {
      // A starched ruff is a long band set in figure-of-eight folds. Two
      // layers, half a fold apart, give the edge its depth.
      const outer = dress ? 0.122 : 0.096,
        n = dress ? 19 : 14
      // Rounded crests with steep sides read as tubes of linen side by side.
      const crest = (t) => {
        const w = sin(t)
        return Math.sign(w) * abs(w) ** 0.6
      }
      const bin = () => b.bins.get('base')
      for (const [lift, phase, tone, reach] of [
        [-0.0085, 0, 0.9, 1],
        [0.0085, PI, 1, 0.97],
      ]) {
        const first = bin()?.norm.length || 0,
          around = []
        sheet(
          b,
          n * 14,
          6,
          (u, v) => {
            const a = u * tau,
              t = a * n + phase,
              open = v ** 0.75
            // Each sett curls back on itself at top and bottom.
            const angle = a + (0.5 * sin(2 * t) * open) / n
            const radius = mix(0.06, outer * reach, v) + 0.003 * cos(2 * t) * open
            around.push(sin(a), cos(a))
            return [
              sin(angle) * radius,
              0.574 + lift * (0.3 + 0.7 * v) + 0.0105 * crest(t) * open - 0.012 * cos(a) - 0.01 * v,
              cos(angle) * radius + 0.01,
              (0.6 + 0.36 * v) * (0.86 + 0.14 * crest(t) * open) * tone,
            ]
          },
          white,
          { wrap: true },
        )
        // Starched linen scatters light. Turn the normals most of the way
        // toward a plain collar so the folds shade softly, not as facets.
        const normal = bin().norm
        for (let k = first, i = 0; k < normal.length; k += 3, i += 2) {
          const x = mix(normal[k], 0.8 * around[i], 0.62),
            y = mix(normal[k + 1], 0.6, 0.62),
            z = mix(normal[k + 2], 0.8 * around[i + 1], 0.62)
          const l = Math.hypot(x, y, z) || 1
          normal[k] = x / l
          normal[k + 1] = y / l
          normal[k + 2] = z / l
        }
      }
      return
    }
    const r = dress ? 0.139 : 0.099,
      n = dress ? 31 : 20
    sheet(
      b,
      n * 7,
      4,
      (u, v) => {
        const a = u * tau,
          t = a * n
        const radius = mix(0.062, r, v) + 0.003 * cos(t)
        const angle = a + (0.65 * sin(t * 2)) / n
        return [
          sin(angle) * radius,
          0.576 + 0.021 * sin(t) * (0.86 + 0.14 * v) - 0.012 * cos(a) - 0.008 * v,
          cos(angle) * radius + 0.01,
          0.74 + 0.17 * v + 0.087 * sin(t),
        ]
      },
      white,
      { wrap: true },
    )
    return
  }
  if (d.collar === 'band') {
    rings(
      b,
      28,
      [
        [0.524, 0.078, 0.071],
        [0.56, 0.069, 0.07, 0, 0.011],
        [0.573, 0.063, 0.066, 0, 0.01],
      ],
      white,
    )
    sheet(
      b,
      44,
      5,
      (u, v) => {
        const a = mix(0.025, tau - 0.025, u)
        const tail = max(0, 1 - min(u, 1 - u) * 12)
        const r = mix(0.067, 0.103 + tail * 0.03, v)
        return [sin(a) * r, 0.563 - (0.036 + tail * 0.042) * v, cos(a) * r + 0.012, 0.83 + 0.14 * v]
      },
      white,
      { reverse: true },
    )
    for (const s of sides) {
      sweep(
        b,
        [
          [s * 0.004, 0.545, 0.093, 0.0026],
          [s * 0.007, 0.48, 0.145, 0.0026],
          [s * 0.017, 0.419, 0.153, 0.0022],
        ],
        cord,
        4,
      )
      b.ball(s * 0.017, 0.419, 0.153, 0.008, 0.017, 0.007, cord)
    }
    return
  }
  // Open neckline with a narrow facing and soft folded corners.
  if (d.outfit === 'shirt' || d.outfit === 'jerkin') {
    const start = d.outfit === 'shirt' ? 0.401 : 0.439
    b.kind = K.skin
    sheet(
      b,
      12,
      9,
      (u, v) => at((u - 0.5) * (0.021 + 0.84 * v), mix(start, 0.543, v), 0.005),
      tint(d.skin, 0.76),
    )
    b.kind = d.outfit === 'shirt' ? K.linen : K.cloth
    for (const s of sides) {
      sheet(
        b,
        6,
        9,
        (u, v) => {
          const a = s * (0.018 + 0.42 * v + u * 0.31 * (0.16 + 0.84 * v))
          return at(a, mix(start - 0.005 + 0.024 * u, 0.543, v), 0.008 + 0.004 * sin(u * PI))
        },
        d.outfit === 'shirt' ? tint(d.colors[0], 1.17) : stain(d.colors[1], d),
        { reverse: s < 0 },
      )
      const [x, y, z] = at(s * 0.051, start, 0.009)
      b.rod([x, y, z], at(-s * 0.121, start + 0.026, 0.011).slice(0, 3), 0.0028, leather, 5)
    }
    return
  }
  // The shirt shows between the open fronts. Two turned-back points fall
  // from the standing band and slope away from its laced opening.
  const throat = (y) => 0.04 + (0.29 * (y - 0.375)) / 0.168
  sheet(
    b,
    12,
    14,
    (u, v) => {
      const y = mix(0.37, 0.543, v)
      return at((2 * u - 1) * (throat(y) + 0.031), y, 0.009)
    },
    stain(0xd7c6a5, d),
  )
  b.kind = K.skin
  sheet(
    b,
    12,
    9,
    (u, v) =>
      at((u - 0.5) * (0.026 + 0.623 * v), mix(0.459, 0.557, v), 0.014 - 0.028 * max(0, (v - 0.86) / 0.14)),
    tint(d.skin, 0.8),
  )
  b.kind = K.linen
  sheet(
    b,
    36,
    3,
    (u, v) => {
      const a = mix(0.464, tau - 0.464, u)
      const r = mix(0.079, 0.061, v)
      return [sin(a) * r, mix(0.524, 0.561, v), cos(a) * r + 0.009, 0.78 + 0.17 * v]
    },
    white,
  )
  for (const s of sides) {
    const edge = (u, v) => {
      const y = mix(0.447 - 0.038 * u, 0.556 - 0.025 * u, v)
      const a = s * mix(throat(y), 0.413 + 0.62 * v, u)
      const p = at(a, y, 0.014 + 0.007 * sin(PI * u) + 0.005 * (1 - v))
      p[3] *= 0.84 + 0.16 * u + 0.11 * sin(PI * u)
      return p
    }
    sheet(b, 9, 12, edge, white, { reverse: s < 0 })
    sheet(
      b,
      1,
      12,
      (u, v) => {
        const p = edge(0.91 + 0.079 * u, v)
        p[2] += 0.0015
        return p
      },
      stain(0xd1ba93, d),
      { reverse: s < 0 },
    )
    seam(b, at, (y) => s * throat(y), [0.372, 0.396, 0.414, 0.437, 0.45], white, 0.004, 0.012)
    for (let j = 0; j < 3; j++) {
      const y = 0.386 + 0.022 * j,
        a = throat(y)
      b.rod(
        at(s * a, y, 0.017).slice(0, 3),
        at(-s * (a + 0.024), y + 0.017, 0.018).slice(0, 3),
        0.0024,
        leather,
        5,
      )
    }
  }
}

function belt(b, d, at) {
  const c = d.outfit === 'coat' ? 0x3e2a24 : leather
  const width = d.outfit === 'jerkin' ? 0.046 : 0.035
  b.kind = K.leather
  line(b, at, 0.09, width, c, PI, 0, 0.008)
  line(b, at, 0.088 - width * 0.31, 0.0024, tint(c, 1.8), PI, 0, 0.009)
  const z = at(0, 0.09, 0.012)[2]
  const clasp = d.outfit === 'velvet' ? gold : pewter
  b.kind = K.metal
  b.box(0, 0.09, z, 0.055, width * 0.94, 0.008, clasp)
  b.box(0.011, 0.09, z + 0.008, 0.028, 0.004, 0.004, clasp)
  b.kind = K.leather
  b.box(0, 0.09, z + 0.005, 0.044, width * 0.64, 0.005, c)
  if (d.kind === 'will' || d.apron !== 'none' || d.outfit === 'shirt') return
  const s = d.seed % 3 === 1 ? -1 : 1
  const p = at(s * 0.878, 0.088, 0.008)
  // Drawstring purse from the belt.
  b.local(p[0], p[1], p[2], s * 0.84, () => {
    b.rod([0, 0.012, 0.006], [0, -0.068, 0.042], 0.006, c, 6)
    b.lathe(
      0,
      -0.107,
      0.045,
      [
        [-0.073, 0],
        [-0.065, 0.039],
        [-0.036, 0.056],
        [0.004, 0.049],
        [0.042, 0.022],
        [0.06, 0.032],
      ],
      tint(c, 1.61),
      16,
      0.61,
      0.21,
    )
    stripe(b, -0.06, 0.028, 0.018, 0.009, cord, 0.045)
    for (const f of sides) b.rod([0, -0.061, 0.062], [0.031 * f, -0.122, 0.084], 0.0024, cord, 4)
  })
}
export function top(b, d) {
  const [body, sleeveColor, , trim] = d.colors
  const shirt = d.outfit === 'shirt',
    jerkin = d.outfit === 'jerkin',
    coat = d.outfit === 'coat',
    gown = d.outfit === 'gown'
  const fine = d.outfit === 'velvet' || gown,
    kirtle = d.outfit === 'kirtle',
    jacket = d.outfit === 'waistcoat'
  const prim = d.female ? 0.142 : 0.154
  const fullness = shirt ? 0.019 : coat ? 0.015 : 0
  const stuff = fine ? K.velvet : shirt ? K.linen : K.cloth
  b.kind = shirt ? K.cloth : stuff
  const profile = [
    [-0.019, 0.14, 0.108, 0.003, 0.57],
    [0.027, 0.166, 0.116, 0.004, 0.9],
    [0.069, prim + 0.013, 0.121, 0.012],
    [0.105, prim, 0.109, 0.012, 0.79],
    [0.135, prim + 0.005 + fullness, 0.119 + fullness, 0.01],
    [0.19, prim + 0.009 + fullness, 0.123 + fullness, 0.009],
    [0.268, 0.17 + fullness, 0.126 + fullness * 0.47, 0.01],
    [0.343, 0.183 + fullness * 0.42, d.female ? 0.15 : 0.135, 0.003],
    [0.401, 0.196, 0.129, 0.001],
    [0.45, 0.201, 0.112, 0, 0.98],
    [0.481, 0.181, 0.096, 0, 0.93],
    [0.505, 0.146, 0.079, 0, 0.86],
    [0.524, 0.103, 0.069, 0, 0.82],
    [0.543, 0.064, 0.064, 0.007, 0.7],
  ]
  if (shirt) {
    profile.splice(0, 2, [0.067, 0.142, 0.096, 0, 0.63])
    // Bring the top of the breeches under the belt. Leave enough overlap
    // at the hips for a bent torso and independently turning legs.
    rings(
      b,
      28,
      [
        [-0.069, 0.136, 0.098],
        [-0.029, 0.172, 0.112],
        [0.018, 0.172, 0.111],
        [0.054, 0.16, 0.105],
        [0.081, 0.143, 0.094],
        [0.102, 0.129, 0.082],
      ],
      d.colors[2],
    )
  }
  const tailored = S.figures.build === 'tailored'
  if (tailored && !d.female && !shirt && !coat) {
    // A padded front that swells over the belt and comes to a point there.
    const swell = [
      [2, 0.006, 0.017],
      [3, 0.011, 0.029],
      [4, 0.014, 0.032],
      [5, 0.012, 0.025],
      [6, 0.006, 0.013],
      [7, 0.002, 0.004],
    ]
    for (const [row, deep, forward] of swell) {
      profile[row][2] += deep
      profile[row][3] = (profile[row][3] || 0) + forward
    }
  }
  b.kind = stuff
  const at = cut(b, d, profile, body, shirt ? 15 : 10, shirt ? 0.036 : coat ? 0.021 : 0.008, shirt ? 48 : 34)
  if (d.wear > 0.39) {
    const s = d.seed % 2 === 0 ? 1 : -1
    patch(b, at, PI + s * 0.53, 0.232, 0.37, 0.068, lerp(body, 0x302416, 0.32))
    if (shirt || coat) patch(b, at, -s * 0.73, 0.245, 0.41, 0.073, lerp(body, 0x554132, 0.34))
  }
  const heights = profile.map((row) => row[0])
  if (kirtle || gown) {
    // Square-necked outer bodice over the linen smock.
    b.kind = K.linen
    sheet(
      b,
      28,
      9,
      (u, v) => at((u - 0.5) * 2.16, mix(0.37 + 0.018 * abs(2 * u - 1), 0.543, v), 0.004),
      stain(linen, d),
    )
    b.kind = stuff
    for (const s of sides) {
      const cordColor = gown ? trim : tint(body, 1.75)
      seam(b, at, s * 1.067, heights.slice(7), cordColor, 0.004, 0.007)
      seam(b, at, s * 0.116, heights.slice(3, 8), cordColor, 0.0032, 0.005)
      for (let j = 0; j < 6; j++) {
        const h = 0.134 + j * 0.036
        const [x, y, z] = at(0.116 * s, h, 0.007)
        b.ball(x, y, z, 0.008, 0.008, 0.008, cordColor)
        b.rod([x, y, z], at(-s * 0.116, h + 0.027, 0.006).slice(0, 3), 0.0028, cord, 5)
      }
    }
    sheet(
      b,
      28,
      2,
      (u, v) => at((u - 0.5) * 2.18, 0.366 + 0.018 * abs(2 * u - 1) + 0.013 * v, 0.008),
      gown ? trim : tint(body, 0.63),
    )
  } else if (!shirt) {
    const to = d.collar === 'open' ? 0.352 : 0.505
    for (const s of sides) {
      seam(
        b,
        at,
        s * (coat ? 0.18 : 0.073),
        heights.filter((y) => y > 0.09 && y <= to),
        coat ? sleeveColor : fine ? trim : tint(body, 0.56),
        coat ? 0.006 : 0.003,
      )
      if (jerkin || fine || jacket) {
        seam(b, at, (y) => s * (1.31 - 0.15 * cos(y * 11)), heights.slice(3, 11), tint(body, 0.53), 0.003)
        seam(b, at, s * 2.81, heights.slice(2, 11), tint(body, 1.47))
      }
    }
    const count = jerkin ? 5 : coat ? 4 : fine ? 11 : 8
    for (let i = 0; i < count; i++) {
      const y = mix(0.138, to, i / (count - 1))
      const r = coat ? 0.019 : fine ? 0.014 : 0.011
      if (coat) line(b, at, y, 0.006, trim, 0.26, 0, 0.004)
      b.kind = fine || jerkin ? K.metal : stuff
      b.ball(0, y, at(0, y, 0.006)[2], r, r, r * 0.92, fine ? gold : jerkin ? pewter : trim)
      b.kind = stuff
    }
  }
  if (!d.female && (fine || jerkin || d.outfit === 'doublet')) {
    const pieces = jerkin ? 8 : 14
    for (let i = 0; i < pieces; i++) {
      const a = (tau * i) / pieces
      if (d.apron !== 'none' && cos(a) > 0.33) continue
      sheet(
        b,
        6,
        4,
        (u, v) => {
          const angle = a + ((u - 0.5) * tau * 0.951) / pieces
          const y = 0.085 * v - (0.032 + 0.02 * sin(PI * u) + 0.024 * max(0, cos(a)) ** 6) * (1 - v)
          const radius = mix(0.24, 0.173, v)
          return [
            radius * sin(angle),
            y,
            0.005 + radius * 0.765 * cos(angle),
            0.74 + v * 0.22 + 0.09 * sin(u * PI),
          ]
        },
        i % 2 ? body : tint(body, 1.15),
      )
    }
  }
  if (!d.female && d.apron === 'none') belt(b, d, at)
  neck(b, d, at)
}

// Sleeves are cut separately from the body. A detached sleeve has no
// padded wing to widen the shoulder; linen gathers at the elbow.
export function sleeve(b, d, fore, side) {
  const [body, accent, , trim] = d.colors
  const shirt = d.outfit === 'shirt'
  const jerkin = d.outfit === 'jerkin'
  const blouse = shirt || jerkin || d.outfit === 'kirtle'
  const coat = d.outfit === 'coat'
  const fine = d.outfit === 'velvet' || d.outfit === 'gown'
  const rolled =
    shirt || (blouse && (d.seed % 3 !== 0 || d.wear > 0.55)) || (d.outfit === 'waistcoat' && d.seed % 2 === 1)
  const pale = stain(linen, d)
  const color = shirt ? body : coat ? lerp(body, accent, 0.18) : accent
  const stuff = fine ? K.velvet : blouse ? K.linen : K.cloth
  b.kind = stuff
  if (!fore) {
    const tailored = S.figures.build === 'tailored'
    const sw = fine ? (tailored ? 0.068 : 0.078) : coat ? (tailored ? 0.071 : 0.076) : blouse ? 0.071 : 0.065
    const rx = blouse ? 0.072 : fine ? 0.068 : 0.064
    const shaft = gather([
      [-0.355, 0.002],
      [-0.343, 0.035],
      [-0.319, 0.052],
      [-0.291, rx * 0.9],
      [-0.269, rx],
      [-0.244, rx * 0.97],
      [-0.224, rx * 1.08],
      [-0.163, sw],
      [-0.09, sw * 1.03],
      [-0.035, sw],
      [0, sw * 0.928],
      [0.027, sw * 0.741],
      [0.047, sw * 0.45],
      [0.055, 0.003],
    ], -0.292, -0.205, 3, blouse ? 0.06 : 0.045)
    const at = cut(b, d, shaft, color, 8, blouse ? 0.055 : 0.019, 24)
    if (fine || jerkin || d.outfit === 'waistcoat') {
      const w = tailored ? (fine ? 0.076 : 0.072) : fine ? 0.089 : 0.079
      cut(
        b,
        d,
        [
          [-0.079, w],
          [-0.063, w * 1.025],
          [-0.019, w],
          [0.018, w * 0.875],
          [0.049, w * 0.6],
          [0.061, w * 0.27],
          [0.064, 0.003],
        ],
        body,
        9,
        fine ? 0.032 : 0.014,
        28,
      )
      stripe(b, -0.073, w * 1.018, w * 1.018, 0.009, fine ? trim : tint(body, 0.66))
      if (fine) {
        stripe(b, -0.057, w * 1.032, w * 1.032, 0.003, trim)
        for (let i = 0; i < 10; i++) {
          const a = (tau * i) / 10
          sheet(
            b,
            4,
            5,
            (u, v) => {
              const y = mix(-0.275, -0.079, v)
              const p = at(a + (u - 0.5) * 0.34 + 0.115 * v, y, 0.002 + 0.005 * sin(PI * u))
              p[3] *= 0.69 + 0.42 * sin(u * PI)
              return p
            },
            i % 2 ? tint(body, 1.23) : body,
          )
          b.kind = K.metal
          b.ball(1.034 * w * sin(a), -0.049, 1.034 * w * cos(a), 0.009, 0.009, 0.009, gold)
          b.kind = stuff
        }
      }
    }
    if (d.wear > 0.53 && (d.seed % 2 === 0) === (side === 1))
      patch(b, at, side * 2.22, -0.247, 1.15, 0.098, lerp(color, 0x4d3b30, 0.48))
    if (rolled) {
      const rim = shirt ? lerp(color, accent, 0.55) : tint(color, 1.21)
      cut(
        b,
        d,
        [
          [-0.331, 0.061],
          [-0.32, 0.074],
          [-0.31, 0.076],
          [-0.301, 0.067],
          [-0.296, 0.073],
          [-0.28, 0.076],
          [-0.265, 0.075],
          [-0.261, 0.066],
        ],
        rim,
        8,
        0.033,
        24,
      )
      stripe(b, -0.302, 0.075, 0.075, 0.004, tint(color, 0.64))
    }
  } else if (rolled) {
    b.kind = K.skin
    rings(
      b,
      16,
      [
        [-0.267, 0.028],
        [-0.204, 0.028, 0.032],
        [-0.137, 0.04, 0.043],
        [-0.071, 0.047, 0.051],
        [-0.022, 0.045, 0.048],
        [0.017, 0.042],
        [0.032, 0.015],
      ],
      d.skin,
    )
    b.kind = stuff
    cut(
      b,
      d,
      [
        [-0.047, 0.053],
        [-0.042, 0.06],
        [-0.023, 0.064],
        [-0.012, 0.063],
        [0.011, 0.054],
      ],
      color,
      8,
      0.027,
      24,
    )
  } else {
    const broad = coat || blouse
    const at = cut(
      b,
      d,
      gather(
        gather(
          [
            [-0.261, 0.029],
            [-0.237, 0.037],
            [-0.214, broad ? 0.057 : 0.041],
            [-0.191, broad ? 0.059 : 0.043],
            [-0.137, broad ? 0.066 : 0.049],
            [-0.076, broad ? 0.07 : 0.057],
            [-0.026, broad ? 0.066 : 0.056],
            [0.012, 0.054],
            [0.045, 0.031],
            [0.049, 0.003],
          ],
          -0.062,
          -0.006,
          2,
          broad ? 0.055 : 0.045,
        ),
        -0.196,
        -0.15,
        2,
        broad ? 0.05 : 0.04,
      ),
      color,
      9,
      blouse ? 0.054 : 0.024,
      24,
    )
    if (coat) {
      cut(
        b,
        d,
        [
          [-0.258, 0.039],
          [-0.24, 0.067],
          [-0.21, 0.064],
          [-0.18, 0.067],
          [-0.16, 0.067],
        ],
        accent,
        9,
        0.014,
        18,
      )
      stripe(b, -0.165, 0.069, 0.069, 0.008, tint(accent, 0.52))
    } else {
      const cuff = fine || blouse ? pale : tint(color, 1.22)
      const w = blouse ? 0.061 : 0.045
      b.kind = fine || blouse ? K.linen : stuff
      cut(
        b,
        d,
        [
          [-0.27, 0.031],
          [-0.26, w],
          [-0.251, w],
          [-0.233, w * 0.98],
          [-0.21, w],
          [-0.204, w * 0.93],
        ],
        cuff,
        9,
        0.025,
        22,
      )
      stripe(b, -0.254, w * 1.026, w * 1.026, 0.006, fine ? trim : tint(cuff, 0.68))
      if (fine) {
        for (let i = 0; i < 4; i++) {
          const [x, y, z] = at((side * PI) / 2, -0.195 + i * 0.027, 0.004)
          b.kind = K.metal
          b.ball(x, y, z, 0.008, 0.008, 0.008, gold)
        }
        b.kind = K.linen
        cut(
          b,
          d,
          [
            [-0.291, 0.033],
            [-0.283, 0.054],
            [-0.271, 0.055],
            [-0.26, 0.038],
          ],
          pale,
          15,
          0.091,
          45,
        )
      } else if (d.wear > 0.72 && side < 0) patch(b, at, side * 1.23, -0.105, 1.2, 0.082, tint(color, 0.64))
    }
  }
}

export function hose(b, d, side) {
  const [body, , cloth, trim, stocking] = d.colors
  // Turn the stocking inside the lower edge of each cut of breeches.
  if (d.female) return
  const trunk = d.breeches === 'trunk',
    baggy = d.breeches === 'loose'
  const leg = [
    [-0.486, 0],
    [-0.463, 0.046, 0.05],
    [-0.429, 0.055, 0.059, 0, 0.001],
  ]
  if (trunk) {
    leg.push(
      [-0.399, 0.056, 0.06],
      [-0.36, 0.063, 0.066, -0.002 * side, 0.002],
      [-0.326, 0.065, 0.069, -0.002 * side, 0.002],
      [-0.307, 0.062, 0.063],
      [-0.285, 0.056],
      [-0.267, 0],
    )
  } else leg.push([-0.404, 0.054, 0.056], [-0.38, 0.048], [-0.35, 0])
  b.kind = d.shoes === 'boots' ? K.leather : K.knit
  rings(b, 16, leg, d.shoes === 'boots' ? 0x57331e : stocking)
  const costly = d.outfit === 'velvet'
  b.kind = costly ? K.velvet : K.cloth
  const levels = trunk
    ? [
        [-0.308, 0.067],
        [-0.288, 0.079],
        [-0.249, 0.102],
        [-0.194, 0.123],
        [-0.127, 0.13],
        [-0.047, 0.124],
        [0.006, 0.111],
        [0.053, 0.092],
        [0.079, 0.066],
        [0.083, 0],
      ]
    : baggy
      ? [
          [-0.425, 0.062],
          [-0.403, 0.07],
          [-0.39, 0.087],
          [-0.354, 0.101],
          [-0.286, 0.111],
          [-0.223, 0.115],
          [-0.11, 0.123],
          [-0.022, 0.117],
          [0.051, 0.088],
          [0.075, 0.051],
          [0.078, 0],
        ]
      : [
          [-0.396, 0.058],
          [-0.37, 0.067],
          [-0.331, 0.073],
          [-0.218, 0.085],
          [-0.127, 0.094],
          [-0.039, 0.105],
          [0.015, 0.106],
          [0.056, 0.088],
          [0.075, 0.049],
          [0.078, 0],
        ]
  // Return the upper edges of the breeches behind the doublet's tabs.
  if (d.outfit !== 'shirt') {
    for (const row of levels) row[1] *= 1 - 0.19 * max(0, min(1, row[0] / 0.052))
  }
  // Cloth bound under a work apron is compressed across the upper thigh.
  if (d.apron !== 'none' || d.outfit === 'coat') {
    for (const row of levels) {
      const fit = max(0, min(1, (row[0] + 0.39) / 0.19))
      const scale = 1 - fit * (trunk ? 0.185 : baggy ? 0.139 : 0.048)
      row[1] *= scale
      row[2] = row[1] * (1 - 0.098 * fit)
    }
  }
  const at = cut(b, d, levels, cloth, baggy ? 11 : 9, baggy ? 0.056 : trunk ? 0.042 : 0.018, 32)
  const h = levels[0][0] + 0.016,
    rad = levels[1][1] + 0.004
  stripe(b, h, rad, rad, 0.028, costly ? body : tint(cloth, 0.72))
  stripe(b, h - 0.009, rad + 0.001, rad + 0.001, 0.004, costly ? trim : lerp(tint(cloth, 1.25), trim, 0.37))
  if (trunk) {
    for (let i = 0; i < 11; i++) {
      const a = (i * tau) / 11
      sheet(
        b,
        5,
        6,
        (u, v, k, j) => {
          const y = levels[1 + j][0],
            s = a + 0.324 * (u - 0.5) + v * 0.173
          const [x, h, z, l] = at(s, y, 0.003 + 0.008 * sin(PI * u))
          return [x, h, z, l * (0.74 + 0.27 * sin(PI * u))]
        },
        costly ? body : tint(cloth, i % 2 ? 1.41 : 0.76),
      )
      if (costly) {
        const [x, y, z] = at(a, -0.285, 0.004)
        b.kind = K.metal
        b.ball(x, y, z, 0.007, 0.007, 0.007, gold)
        b.kind = K.velvet
      }
    }
  } else {
    seam(
      b,
      at,
      side * 1.47,
      levels.slice(1, -3).map((p) => p[0]),
      tint(cloth, 0.52),
    )
    // Tied outer knee band.
    for (const t of sides) {
      const x = side * (rad + 0.004)
      b.rod([x, h, 0], [x + side * 0.009, h - 0.054, 0.014 * t], 0.0036, tint(cloth, 1.41), 4)
    }
    if (d.wear > 0.62 && side > 0) patch(b, at, 0.27, -0.309, 1, 0.122, tint(cloth, 1.55))
  }
}

// The band folds over both edges of the gathered skirt. Its inner return
// must pass through the bodice so the camera never sees into the waist.
function waistband(b, at, color, pad) {
  const steps = [
    [0.059, -0.008, 0.68],
    [0.056, pad - 0.003, 0.81],
    [0.059, pad, 1],
    [0.081, pad, 1],
    [0.094, pad, 1],
    [0.098, pad - 0.003, 1.1],
    [0.099, -0.044, 0.85],
  ]
  sheet(
    b,
    92,
    steps.length - 1,
    (u, v, i, j) => {
      const [y, z, l] = steps[j]
      const [x, h, depth, c] = at(u * tau, y, z)
      return [x, h, depth, l * (0.75 + 0.25 * c)]
    },
    color,
    { wrap: true },
  )
}

function apron(b, d, at, hem) {
  const uv = b.bins.get('base').uv
  const from = uv.length
  const hide = d.apron === 'leather'
  const cloth = hide ? stain(0x8e5030, d) : stain(0xe0d3b6, d)
  b.kind = hide ? K.leather : K.linen
  const span = d.female ? 0.79 : 0.953
  const bias = seedAngle(d) * 0.01
  const yTop = 0.079
  function panel(u, v, z = 0) {
    const angle = (u - 0.5) * 2 * (span + v * 0.18) + bias * (1 - v)
    const y = mix(hem + 0.012 * sin(PI * u) + 0.012 * (u - 0.5), yTop, v)
    const w = sin(37 * u + v * 0.63) + 0.28 * sin(21 * u - v * 0.63)
    const [x, h, depth, l] = at(angle, y, 0.015 + 0.004 * abs(w) + z)
    return [x, h, depth, l * (0.94 + 0.073 * w) * (0.69 + 0.31 * v ** 0.52)]
  }
  sheet(b, 42, 30, (u, v) => panel(u, v), cloth)
  for (let i = 0; i < 2; i++)
    sheet(
      b,
      42,
      1,
      (u, v) => panel(u, 0.023 + 0.026 * i + 0.007 * v, 0.002),
      hide ? tint(cloth, 0.68) : lerp(cloth, d.colors[2], 0.6),
    )
  // Worn corners and a carefully stitched patch.
  if (d.wear > 0.4) {
    const from = (u, v) => panel(0.127 + u * 0.178, 0.18 + v * 0.125, 0.003)
    sheet(b, 11, 6, from, lerp(cloth, hide ? 0x3d2b1c : 0x705944, 0.32))
    for (let i = 0; i < 6; i++)
      for (let j of [0.08, 0.91]) {
        const s = i / 6 + 0.04
        b.rod(from(s, j).slice(0, 3), from(s + 0.094, j).slice(0, 3), 0.0018, hide ? cord : linen, 4)
      }
  }
  // Keep a separate UV island for the loose apron, including patch and thread.
  // The band and ties remain fixed to the garment underneath.
  for (let i = from; i < uv.length; i += 2) uv[i] += 2
  waistband(b, at, hide ? leather : cloth, 0.025)
  if (hide) {
    const z = at(0, 0.076, 0.031)[2]
    b.kind = K.metal
    b.box(0, 0.077, z, 0.048, 0.034, 0.01, pewter)
    b.kind = K.leather
    b.box(0, 0.077, z + 0.007, 0.037, 0.021, 0.008, leather)
  } else {
    for (let s of sides) {
      sheet(
        b,
        4,
        10,
        (u, v) => {
          const [x, y, z, l] = at(
            PI + s * (0.055 + v * 0.11) + 0.177 * (u - 0.5),
            0.073 - 0.255 * v,
            0.027 + 0.009 * sin(10 * v),
          )
          return [x, y, z, l * (0.75 + 0.25 * u)]
        },
        cloth,
      )
      b.ball(0.021 * s, 0.075, at(PI, 0.07, 0.024)[2], 0.062, 0.032, 0.049, cloth)
    }
  }
}

export function skirt(b, d) {
  const [body, sleeve, skirtColor, trim] = d.colors
  const coat = d.outfit === 'coat',
    gown = d.outfit === 'gown'
  const phase = seedAngle(d)
  b.kind = gown ? K.velvet : K.cloth
  if (!d.female) {
    if (coat) {
      const edge = pattern(
        [
          [-0.286, 0.26, 0.211, 0, 0.79],
          [-0.089, 0.225, 0.17],
          [0.023, 0.224, 0.156],
          [0.088, 0.163, 0.116, 0, 0.68],
        ],
        14,
        0.021,
        phase,
        d.wear,
      )
      const pt = (u, v, pad = 0) => {
        const slit = 0.036 + 0.45 * (1 - v) ** 1.47
        return edge(mix(slit, tau - slit, u), mix(-0.278, 0.088, v), pad)
      }
      sheet(b, 60, 8, (u, v) => pt(u, v), body)
      sheet(b, 60, 1, (u, v) => pt(u, 0.016 + 0.038 * v, 0.003), tint(body, 0.52))
      for (let s of [0, 0.983]) sheet(b, 3, 8, (u, v) => pt(s + 0.017 * u, v, 0.004), sleeve)
    }
    if (d.apron !== 'none') {
      const at = pattern(
        [
          [-0.52, 0.277, 0.257],
          [-0.29, 0.277, 0.244],
          [-0.145, 0.258, 0.204],
          [-0.073, 0.246, 0.19],
          [0.026, 0.216, 0.161],
          [0.061, 0.173, 0.128, 0.008],
          [0.11, 0.146, 0.106, 0.009],
        ],
        9,
        0.012,
        phase,
        d.wear,
      )
      apron(b, d, at, d.apron === 'leather' ? -0.431 : -0.498)
    }
    return
  }
  const hem = gown ? -0.898 : -0.86 + 0.03 * sin(phase)
  const width = gown ? 0.478 : d.outfit === 'waistcoat' ? 0.374 : 0.346
  const profile = [
    [hem, width, width * 0.933, 0, 0.67],
    [hem + 0.019, width * 0.998, width * 0.931],
    [hem + 0.12, width * 0.966, width * 0.907],
    [-0.49, width * 0.861, width * 0.802],
    [-0.29, width * 0.754, width * 0.714],
    [-0.12, gown ? 0.286 : 0.22, gown ? 0.274 : 0.201],
    [0.002, gown ? 0.24 : 0.203, gown ? 0.199 : 0.158],
    [0.06, 0.178, 0.138, 0, 0.68],
    [0.086, 0.155, 0.122, 0.009, 0.63],
  ]
  const covered = d.apron !== 'none'
  const cloth = covered && gown ? body : skirtColor
  const at = cut(b, d, profile, cloth, 21, covered ? 0.031 : 0.045, 92)
  // Align the woven borders to the pleats so their edges follow the cloth.
  for (const [y, width, color] of [
    [0.043, 0.028, tint(skirtColor, 0.59)],
    [0.074, 0.009, tint(skirtColor, 1.39)],
  ]) {
    const half = gown && !covered ? 8 : 46
    sheet(
      b,
      half * 2,
      1,
      (u, v) => at(((2 * u - 1) * tau * half) / 92, hem + y + (v - 0.5) * width, 0.005),
      gown ? trim : color,
    )
  }
  if (d.wear > 0.67) patch(b, at, 1.72, -0.595, 0.27, 0.131, tint(skirtColor, 0.65))
  // With an apron, the visible skirt is continuous below the covered panel.
  if (gown && !covered) {
    // The overskirt opens to show the decorated forepart of the petticoat.
    function over(u, v, off = 0) {
      const aperture = 0.47 * (1 - v) + 0.094
      return at(mix(aperture, tau - aperture, u), mix(hem + 0.023, 0.079, v), 0.016 + off)
    }
    sheet(b, 92, 40, (u, v) => over(u, v), body)
    for (let s of [0, 0.981]) sheet(b, 3, 40, (u, v) => over(s + u * 0.019, v, 0.008), trim)
    for (let j = 0; j < 5; j++) {
      const y = hem + 0.16 + 0.129 * j,
        span = 0.14 - 0.018 * j
      for (const s of sides)
        for (const k of sides) {
          sheet(b, 6, 1, (u, v) => at(s * span * u, y + k * (1 - u) * 0.048 + 0.009 * v, 0.013), trim)
        }
    }
  }
  b.kind = gown ? K.velvet : K.cloth
  if (covered) apron(b, d, at, hem + 0.103)
  else waistband(b, at, lerp(body, trim, 0.27), gown ? 0.03 : 0.013)
}
