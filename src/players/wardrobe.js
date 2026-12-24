// Local measurements are in metres. The rig grades all the pattern pieces,
// including their topstitching, to the wearer before binding the mesh.
import { Color, MathUtils } from 'three'
import { tau, tint } from './geometry.js'
import { sheet, rings, sweep } from './sculpt.js'
import { kinds as K } from './surface.js'
import { S } from '../settings.js'
import { hanging } from './folds.js'
import { pleated, kerchief, partlet, keys, knife, penner, tools, purse, badge } from './layers.js'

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
// Shirt or smock sleeves rolled to the elbow. A recipe saved before the
// choice was recorded uses the old rule.
export function rolledSleeves(d) {
  const blouse = ['shirt', 'jerkin', 'kirtle'].includes(d.outfit)
  if (d.outfit === 'shirt') return true
  if (d.sleeves) return d.sleeves === 'rolled' && (blouse || d.outfit === 'waistcoat')
  return (blouse && (d.seed % 3 !== 0 || d.wear > 0.55)) || (d.outfit === 'waistcoat' && d.seed % 2 === 1)
}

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
function cut(b, d, profile, color, folds = 9, depth = 0.015, n = 36, shape) {
  const flat = pattern(profile, folds, depth, seedAngle(d), d.wear)
  const at = shape ? (a, y, pad) => shape(flat(a, y, pad), a, y) : flat
  sheet(b, n, profile.length - 1, (u, v, i, j) => at(u * tau, profile[j][0]), color, { wrap: true })
  return at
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
  // The throat turns under the chin sooner than the nape meets the skull.
  const drop = d.neckDrop ?? 0
  const width = d.neckWidth ?? 1
  const bell = (t) => Math.exp(-t * t)
  b.kind = K.skin
  rings(
    b,
    d.fine ? 44 : 24,
    [
      [0.505, 0.065, 0.058],
      [0.541, 0.058, 0.056, 0, 0.007],
      [0.557, 0.054, 0.055, 0, 0.008],
      [0.571, 0.05, 0.054, 0, 0.009],
      [0.582, 0.048, 0.053, 0, 0.01],
      [0.592, 0.047, 0.053, 0, 0.011],
      [0.602, 0.047, 0.054, 0, 0.012],
      [0.612, 0.048, 0.056, 0, 0.013],
      [0.621, 0.051, 0.059, 0, 0.014],
      [0.632, 0.055, 0.061, 0, 0.015],
      [0.644, 0.059, 0.062, 0, 0.015],
      [0.66, 0.063, 0.064, 0, 0.015],
      [0.676, 0.058, 0.06, 0, 0.017],
      [0.695, 0.046, 0.05, 0, 0.019],
    ],
    d.skin,
    ([x, y, z], a, s, c) => {
      const up = min(1, (y - 0.505) / 0.127)
      const front = max(0, c)
      const back = max(0, -c)
      const scale = mix(1, d.neckScale ?? 1, min(1, up * 1.6))
      // Muscle running from the collarbone to just behind the ear.
      const path = c - (0.68 - (y - 0.557) * 11)
      const strength = bell((y - 0.602) / 0.053)
      const tendon = strength * (bell(path / 0.23) - 0.32 * bell((path + 0.28) / 0.21))
      const throat = (d.female ? 0.0014 : 0.004) * bell((y - 0.578) / 0.013) * front ** 15
      const hollow = 0.055 * strength * bell((path + 0.27) / 0.27)
      const underJaw = bell((y - 0.617) / 0.022) * front ** 3
      return [
        x * scale * mix(1, width, up) + s * (0.0026 * tendon + 0.0037 * underJaw),
        y - drop * up + (0.011 * back - 0.012 * front) * up * up,
        z * scale * (1 + 0.055 * d.weight) + 0.0026 * c * tendon + throat + 0.005 * front ** 5 * up ** 6,
        1 - 0.09 * up * front - hollow + 0.045 * tendon,
      ]
    },
  )
  b.kind = K.linen
  // Cut a little lower in front of a long chin. Keep the bottom edge
  // sewn to the shirt, and give the pleats the same slope as the band.
  const ruff = pleated(d)
  const clearance = min(0.029, max(0, (ruff ? 0.588 : 0.579) - (d.chinY ?? 0.59)))
  const lower = (c) => clearance * (0.2 + 0.8 * max(0, c))
  const band = ([x, y, z, l], a, s, c, j, v) => [x, y - v * lower(c), z, l]
  // Only the shirt's band shows inside a hood closed under the chin.
  if (d.collar === 'kerchief' || d.collar === 'partlet' || (d.hooded && !ruff)) {
    // The smock's standing band, then the kerchief or partlet over it.
    rings(
      b,
      28,
      [
        [0.524, 0.078, 0.071],
        [0.56, 0.069, 0.07, 0, 0.011],
        [0.573, 0.063, 0.066, 0, 0.01],
      ],
      white,
      band,
    )
    if (d.collar === 'kerchief') kerchief(b, at, d)
    else if (d.collar === 'partlet') partlet(b, at, d)
    return
  }
  const small = d.collar === 'small'
  if (ruff) {
    rings(
      b,
      22,
      [
        [0.521, 0.072, 0.068],
        [0.558, 0.068, 0.073, 0, 0.006],
        [0.582, 0.062, 0.065, 0, 0.01],
      ],
      white,
      band,
    )
    const dress = d.outfit === 'velvet' || d.outfit === 'gown'
    // A broad ruff leaves room in front for a hand lifting a cup.
    const reachAt = (a) => small ? 0.082 : dress ? 0.119 - 0.006 * max(0, cos(a)) ** 3 : 0.098
    // Between chin and coat, narrow the pleats to the available space.
    // Move the centre of each fold first so the crests stay rounded.
    function foldHeight(a, reach, centre, depth, wave) {
      const c = cos(a), front = max(0, c)
      const bottom = 0.545 - 0.004 * front * reach
      const top = 0.616 - 0.031 * front - lower(c)
      const height = min(depth, (top - bottom) / 2)
      return min(top - height, max(bottom + height, centre - lower(c))) + height * wave
    }
    if (S.figures.ruff === 'setts') {
      // One gathered ribbon curls back on itself at each crest. Its outer
      // hem catches more light than the linen inside the hollow folds.
      const n = small ? 12 : dress ? 18 : 14
      const rows = [0, 0.21, 0.56, 0.87, 0.95, 0.99, 1, 0.991, 0.96]
      const rim = [0, 0, 0, 0, -0.0006, 0.0003, 0.0016, 0.0028, 0.0034]
      const edge = [0.61, 0.75, 0.88, 0.96, 0.85, 1.06, 1.21, 1.04, 0.76]
      sheet(
        b,
        n * (d.fine ? 22 : 14),
        rows.length - 1,
        (u, v, i, j) => {
          const a = tau * u
          const t = a * n + 0.17 * sin(3 * a)
          const reach = rows[j]
          const open = 0.19 + 0.81 * reach
          const angle = a - (0.395 * open * sin(2 * t)) / n
          const r =
            mix(0.058, reachAt(a), reach) +
            open * (0.001 * cos(2 * t) + 0.002 * sin(4 * a))
          const fold = sin(t) * (1 + 0.13 * cos(t) ** 2)
          const y = 0.573 - 0.013 * cos(a) - 0.008 * reach + 0.002 * sin(3 * a)
          const depth = (small ? 0.009 : dress ? 0.018 : 0.014) * open + rim[j]
          return [
            sin(angle) * r,
            foldHeight(a, reach, y, depth, fold),
            cos(angle) * r + 0.009,
            edge[j] * (0.89 + 0.11 * fold),
          ]
        },
        white,
        { wrap: true, reverse: true },
      )
      return
    }
    const n = small ? 15 : dress ? 31 : 20
    sheet(
      b,
      n * 7,
      4,
      (u, v) => {
        const a = u * tau,
          t = a * n
        const radius = mix(0.062, reachAt(a), v) + 0.003 * cos(t)
        const angle = a + (0.65 * sin(t * 2)) / n
        return [
          sin(angle) * radius,
          foldHeight(a, v, 0.576 - 0.012 * cos(a) - 0.008 * v, (small ? 0.011 : 0.021) * (0.86 + 0.14 * v), sin(t)),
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
      band,
    )
    sheet(
      b,
      44,
      5,
      (u, v) => {
        const a = mix(0.025, tau - 0.025, u)
        const tail = max(0, 1 - min(u, 1 - u) * 12)
        const r = mix(0.067, 0.103 + tail * 0.03, v)
        const y = 0.563 - (0.036 + tail * 0.042) * v - (1 - v) * lower(cos(a))
        return [sin(a) * r, y, cos(a) * r + 0.012, 0.83 + 0.14 * v]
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
  if (d.outfit === 'shirt' || (d.outfit === 'jerkin' && rolledSleeves(d))) {
    const start = d.outfit === 'shirt' ? 0.401 : 0.439
    // Continue the linen facing around the nape of the neck.
    sheet(
      b,
      42,
      4,
      (u, v) => {
        const a = mix(0.41, tau - 0.41, u)
        const lift = (1 - cos(a)) * 0.006
        const p = at(a, mix(0.526, 0.552 + lift, v), 0.004 + 0.0015 * sin(v * PI))
        p[3] = 0.66 + 0.39 * v
        return p
      },
      stain(d.colors[1], d),
    )
    b.kind = K.skin
    sheet(
      b,
      12,
      9,
      (u, v, i, j) => {
        const rise = min(1, j / 7)
        const a = (u - 0.5) * (0.025 + 0.87 * rise)
        const p = at(a, mix(start, 0.543, rise), 0.005)
        // Clear the shirt's top edge before turning back into the throat.
        // Turning below that seam leaves a dark crescent across the skin.
        const turn = max(0, (j - 7) / 2)
        p[1] += 0.029 * turn
        p[2] = mix(p[2], 0.012 + 0.039 * cos(a), turn)
        p[3] = 0.83 + 0.14 * v - 0.14 * (2 * u - 1) ** 2
        return p
      },
      d.skin,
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
      const facing = d.outfit === 'shirt' ? tint(d.colors[0], 1.16) : stain(d.colors[1], d)
      seam(
        b,
        at,
        (h) => s * (0.028 + (0.414 * (h - start)) / (0.543 - start)),
        [start, start + 0.027, 0.488, 0.509, 0.526, 0.543],
        tint(facing, 0.68),
        0.0021,
        0.009,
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
  const c = d.outfit === 'coat' ? 0x3e2a24 : [leather, 0x2b211d, 0x5b3a22, leather][d.seed % 4]
  const width = d.outfit === 'jerkin' ? 0.046 : 0.035
  b.kind = K.leather
  line(b, at, 0.09, width, c, PI, 0, 0.008)
  line(b, at, 0.088 - width * 0.31, 0.0024, tint(c, 1.8), PI, 0, 0.009)
  const z = at(0, 0.09, 0.012)[2]
  const clasp = d.outfit === 'velvet' ? gold : pewter
  // A plain frame buckle with its tongue across it.
  b.kind = K.metal
  for (const s of sides) b.box(s * 0.02, 0.09, z + 0.002, 0.005, width * 0.95, 0.006, clasp)
  for (const s of sides) b.box(0, 0.09 + s * width * 0.45, z + 0.002, 0.045, 0.005, 0.006, clasp)
  b.box(0.004, 0.09, z + 0.006, 0.034, 0.004, 0.004, clasp)
  b.kind = K.leather
}
// Things hung at the belt: a purse, an eating knife, keys, a penner and
// inkhorn, or tools. Under a work apron they hang at the side instead.
export function gear(b, d, at, y = 0.088) {
  const kit = d.gear ?? (d.kind === 'will' || d.apron !== 'none' || d.outfit === 'shirt' || d.letterPouch ? 'none' : 'purse')
  if (kit === 'none' || d.letterPouch) return
  const s = d.seed % 3 === 1 ? -1 : 1
  const covered = d.apron !== 'none'
  const front = covered ? 1.42 : 0.878
  const second = covered ? 1.62 : 1.18
  const color = d.outfit === 'coat' ? 0x3e2a24 : leather
  const bag = (a) => purse(b, at, a, y, color)
  if (kit === 'purse') bag(s * front)
  if (kit === 'knife') knife(b, at, s * front, y)
  if (kit === 'keys') {
    keys(b, at, -s * second, y + 0.02)
    bag(s * front)
  }
  if (kit === 'penner') {
    penner(b, at, -s * second, y)
    bag(s * front)
  }
  if (kit === 'tools') {
    tools(b, at, -s * second, y)
    knife(b, at, s * front, y)
  }
  if (kit === 'sword') bag(s > 0 ? front : second)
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
  const prim = d.female ? 0.142 : 0.152
  const fullness = shirt ? 0.018 : coat ? 0.015 : 0
  const stuff = fine ? K.velvet : shirt ? K.linen : K.cloth
  b.kind = shirt ? K.cloth : stuff
  const profile = [
    [-0.019, 0.14, 0.108, 0.003, 0.57],
    [0.027, 0.166, 0.116, 0.004, 0.9],
    [0.069, prim + 0.013, 0.121, 0.012],
    [0.105, prim, 0.109, 0.012, 0.79],
    [0.135, prim + 0.002 + fullness, 0.114 + fullness, 0.01],
    [0.19, prim + 0.004 + fullness, 0.12 + fullness, 0.009],
    [0.268, 0.172 + fullness * 0.76, 0.124 + fullness * 0.47, 0.011],
    [0.343, 0.19 + fullness * 0.43, d.female ? 0.146 : 0.136, d.female ? 0.014 : 0.006],
    [0.401, 0.203, 0.134, 0.002],
    [0.45, 0.211, 0.119, -0.003, 0.98],
    [0.481, 0.196, 0.1, -0.003, 0.96],
    [0.505, 0.16, 0.081, -0.002, 0.93],
    [0.524, 0.111, 0.07, 0, 0.88],
    [0.543, 0.064, 0.064, 0.007, 0.7],
  ]
  if (shirt) {
    // Keep the tucked edge within the leather belt, even at the back.
    profile.splice(0, 3, [0.081, prim + 0.013, 0.121, 0.012, 0.78])
    // The two legs disappear under the waistband. Continue the front
    // and its closure down the centre so the hip joint stays covered.
    const front = [
      [-0.103, 0.052, 0.046],
      [-0.078, 0.099, 0.061],
      [-0.043, 0.159, 0.079],
      [-0.014, 0.176, 0.094],
      [0.022, 0.179, 0.108, 0.002],
      [0.056, 0.169, 0.118, 0.006],
      [0.075, 0.159, 0.114, 0.009],
      [0.096, 0.144, 0.099, 0.009],
    ]
    const waist = cut(b, d, front, d.colors[2], 11, 0.017, 36)
    seam(b, waist, (y) => 0.054 + 0.6 * y, front.slice(1, -1).map(([y]) => y), tint(d.colors[2], 0.59), 0.0024)
  }
  const tailored = S.figures.build === 'tailored'
  const will = d.kind === 'will'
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
    // Will wears a close-cut doublet. Keep a small point over the belt
    // and let the rib cage carry the fullest part of the front.
    const padding = fine ? 1 : jerkin ? 0.47 : 0.67
    for (const [row, deep, forward] of swell) {
      profile[row][2] += deep * (will ? 0.21 : padding)
      profile[row][3] += forward * (will ? 0.13 : padding)
    }
  }
  b.kind = stuff
  // The front is stretched over the ribs. At the back the shoulder
  // blades lift the cloth either side of the centre seam. Gather the
  // shirt into the belt. Seams, buttons and the bag strap use this cut.
  const phase = seedAngle(d)
  const chest = (p, a, y) => {
    const front = cos(a), side = sin(a)
    const ribs = max(0, 1 - ((y - (d.female ? 0.338 : 0.371)) / 0.142) ** 2) ** 2
    const blade = max(0, 1 - ((y - 0.394) / 0.132) ** 2) ** 2
    const panels = max(0, 1 - ((abs(side) - 0.51) / 0.46) ** 2) ** 2
    p[2] += max(0, front) * ribs * (0.003 + 0.009 * panels)
    p[2] += max(0, -front) * blade * (0.005 - 0.016 * panels)
    if (shirt && y > 0.11 && y < 0.315) {
      const fold = sin(13 * a + phase + 12 * y) * max(0, 1 - ((y - 0.158) / 0.138) ** 2)
      p[0] += 0.005 * side * fold
      p[2] += 0.005 * front * fold
      p[3] *= 1 + 0.14 * fold
    }
    return p
  }
  const at = cut(b, d, profile, body, shirt ? 15 : 10, shirt ? 0.031 : coat ? 0.021 : 0.008, shirt ? 48 : 40, chest)
  if (d.wear > 0.39) {
    const s = d.seed % 2 === 0 ? 1 : -1
    patch(b, at, PI + s * 0.53, 0.232, 0.37, 0.068, lerp(body, 0x302416, 0.32))
    if (shirt || coat) patch(b, at, -s * 0.73, 0.245, 0.41, 0.073, lerp(body, 0x554132, 0.34))
  }
  const heights = profile.map((row) => row[0])
  if (!shirt) {
    // Two curved back seams run out from the waist to the armholes.
    const back = heights.filter((y) => y >= 0.105 && y <= 0.481)
    for (const s of sides) {
      const sideBack = (y) => PI + s * (0.39 + 0.59 * MathUtils.smoothstep(y, 0.18, 0.51))
      seam(b, at, sideBack, back, tint(body, 0.54), 0.0026)
      if (fine) seam(b, at, (y) => sideBack(y) + s * 0.026, back, tint(body, 1.8), 0.0014)
    }
  }
  if (kirtle || gown) {
    // Square-necked outer bodice over the linen smock.
    b.kind = K.linen
    sheet(
      b,
      48,
      12,
      (u, v) => {
        const a = (u - 0.5) * 2.16
        const fold = cos(39 * a + 0.31 * sin(8 * a + 3 * v)) * sin(PI * v)
        const p = at(a, mix(0.37 + 0.018 * abs(a) ** 2, 0.543, v), 0.0055 + 0.0023 * fold)
        p[3] *= 0.98 + 0.105 * fold
        return p
      },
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
      (u, v) => at((u - 0.5) * 2.18, 0.366 + 0.018 * ((u - 0.5) * 2.18) ** 2 + 0.013 * v, 0.008),
      gown ? trim : tint(body, 0.63),
    )
  } else if (!shirt) {
    const to = d.collar === 'open' ? (jerkin ? 0.409 : 0.352) : 0.505
    for (const s of sides) {
      seam(
        b,
        at,
        s * (coat ? 0.18 : 0.073),
        heights.filter((y) => y > 0.09 && y < to).concat(to),
        fine ? trim : tint(body, 0.56),
        coat ? 0.0035 : 0.003,
      )
      if (jerkin || fine || jacket) {
        seam(b, at, (y) => s * (1.31 - 0.15 * cos(y * 11)), heights.slice(3, 9), tint(body, 0.53), 0.003)
      }
    }
    // Close-set buttons down the front. A coat has more of them and smaller.
    const count = jerkin ? 5 : coat ? 10 : fine ? 11 : 8
    for (let i = 0; i < count; i++) {
      const y = mix(0.138, to, i / (count - 1))
      const r = coat ? 0.0095 : fine ? 0.014 : 0.011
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
      const tab = (u, v) => {
        const angle = a + ((u - 0.5) * tau * 0.956) / pieces
        const scallop = sin(PI * u)
        const y = 0.084 * v - (0.021 + 0.017 * scallop ** 0.53 + 0.027 * max(0, cos(a)) ** 6) * (1 - v)
        // Flare over the two lobes of the breeches, then fold into the belt.
        const curve = (1 - v) ** 0.74
        const fullness = d.breeches === 'trunk' ? (will ? 0.04 : 0.072) : d.breeches === 'plain' ? 0.041 : 0.058
        const width = 0.17 + fullness * curve + 0.005 * scallop
        const depth = 0.126 + (will ? 0.019 : d.breeches === 'plain' ? 0.028 : 0.041) * curve + 0.012 * sin(angle) ** 2 + 0.006 * scallop
        return [width * sin(angle), y, 0.012 + depth * cos(angle), 0.7 + v * 0.15 + 0.23 * scallop]
      }
      sheet(b, 8, 5, tab, i % 2 ? body : tint(body, 1.15))
      if (fine || jerkin) {
        sheet(
          b,
          8,
          2,
          (u, v) => {
            const p = tab(u, 0.046 + 0.018 * v)
            p[0] *= 1.008
            p[2] *= 1.008
            return p
          },
          fine ? lerp(body, trim, 0.17) : tint(body, 0.5),
        )
      }
    }
  }
  if (!d.female && d.apron === 'none') belt(b, d, at)
  if (!d.female) gear(b, d, at)
  neck(b, d, at)
  return at
}

// Measure both pieces from the elbow. The two rings at zero coincide
// through the bend. Each change of fabric also shares a cut edge.
export function sleeve(b, d, fore, side) {
  const [body, accent, , trim] = d.colors
  const shirt = d.outfit === 'shirt'
  const jerkin = d.outfit === 'jerkin'
  const coat = d.outfit === 'coat'
  const fine = d.outfit === 'velvet' || d.outfit === 'gown'
  const rolled = rolledSleeves(d)
  // A jerkin is worn over a doublet whose sleeves show, unless the doublet
  // is off and the shirt sleeves are rolled for work.
  const blouse = shirt || d.outfit === 'kirtle' || (jerkin && rolled)
  const color = shirt ? body : coat ? lerp(body, accent, 0.18) : accent
  const stuff = fine ? K.velvet : blouse ? K.linen : K.cloth
  const broad = coat || blouse
  const wing = fine || jerkin || d.outfit === 'waistcoat' || (d.outfit === 'doublet' && !rolled)
  const padded = S.figures.build === 'padded'
  const folds = S.figures.folds
  const n = fine ? 32 : 24
  const phase = seedAngle(d) + side * 0.78
  const elbow = [0, broad && !rolled ? 0.05 : 0.046, broad && !rolled ? 0.056 : 0.052, -0.005, 0.92]
  const bell = (t) => Math.exp(-t * t)
  // Bow the outside of the sleeve over the biceps. The heavier cloth
  // hangs low at the back and gathers diagonally on the inside of the arm.
  function panel(rows, col, texture = 0) {
    const cutAt = pattern(rows, 6, 0, phase, b.kind === K.skin ? 0 : d.wear * 0.45)
    function at(a, h, pad = 0) {
      const p = cutAt(a, h, pad)
      if (rolled && h === -0.254) return [p[0], h, p[2], 1]
      const front = cos(a),
        out = side * sin(a)
      const muscle = bell((h - 0.152) / 0.093)
      const lower = bell((h + 0.082) / 0.071)
      const lift = (0.015 * out + 0.008 * front) * bell((h - 0.236) / 0.08)
      const crease = (0.014 * sin(a + phase) + 0.007 * front) * bell((h - 0.065) / 0.056)
      const pinch = (0.012 * out - 0.008 * front) * bell((h + 0.163) / 0.052)
      const tuck = (0.015 * front - 0.009 * out) * bell((h + 0.047) / 0.041)
      const wave = sin(6 * a + phase + 0.8 * sin(19 * h)) + 0.35 * sin(4 * a + h * 32)
      const pleat = texture * wave * min(1, (h - rows[0][0]) * 35, (rows.at(-1)[0] - h) * 35)
      p[0] = p[0] * (1 + pleat) + side * (0.004 * muscle + 0.004 * lower - 0.61 * max(0, h - 0.293))
      const slack = min(1, abs(h) * 16, max(0, (0.365 - h) * 30))
      const gather = crease + (rolled ? 0 : pinch + tuck)
      p[1] += slack * (lift + (folds ? gather : 0)) - (fore ? 0 : 0.309)
      // Leave room inside the elbow for the cloth to double back on itself.
      p[2] *= (1 + pleat) * (1 - 0.19 * max(0, front) * bell(h / 0.095))
      if (h > 0) {
        // The front of the sleeve rounds over the biceps. The long
        // muscle behind starts higher and reaches down to the elbow.
        p[2] += 0.005 * muscle * max(0, front) - 0.007 * bell((h - 0.193) / 0.098) * max(0, -front)
        p[2] -= 0.005 * MathUtils.smoothstep(h, 0.23, 0.32)
      }
      p[3] *= 1 + 2.7 * pleat
      return p
    }
    sheet(b, n, rows.length - 1, (u, v, i, j) => at(tau * u, rows[j][0]), col, { wrap: true })
    return at
  }
  // Match the braid to the fabric, including its slant and folds.
  function braid(at, h, width, col, pad = 0.0013) {
    sheet(b, n, 2, (u, v) => at(tau * u, h + (v - 0.5) * width, pad + 0.001 * sin(PI * v)), col, {
      wrap: true,
    })
  }
  b.kind = stuff
  if (!fore) {
    const breadth = (fine ? 0.065 : blouse ? 0.065 : coat ? 0.061 : 0.056) + (padded ? 0.008 : 0)
    const roll = [0.057, 0.054, 0.06, -0.002, 0.65]
    const rows = [rolled ? roll : elbow]
    if (!rolled) {
      if (folds) rows.push([0.019, 0.049, 0.056, -0.004, 0.84], [0.031, 0.055, 0.059, -0.002, 1.1])
      rows.push([0.045, 0.051, 0.056, -0.001, 0.8])
    }
    if (blouse && folds) {
      rows.push([0.069, breadth * 0.9, breadth * 1.01, 0.003], [0.087, breadth * 0.92, breadth * 1.03, 0.003])
    } else rows.push([0.067, breadth * 0.79, breadth * 0.91, 0.001], [0.087, breadth * 0.89, breadth, 0.004])
    rows.push(
      [0.121, breadth * 0.938, breadth * 1.04, 0.006],
      [0.163, breadth, breadth * 1.11, 0.007],
      [0.199, breadth * 0.994, breadth * 1.09, 0.005],
      [0.241, breadth * 0.985, breadth * 1.075, 0.002],
      // The head is set into the armhole and follows the slope of the shoulder.
      [0.272, breadth * 0.985, breadth * 1.07],
      [0.299, breadth * 0.95, breadth * 1.02],
      [0.322, breadth * 0.84, breadth * 0.92],
      [0.341, breadth * 0.62, breadth * 0.71],
      [0.353, breadth * 0.33, breadth * 0.4],
      [0.357, 0],
    )
    const at = panel(rows, color, blouse ? 0.056 : fine ? 0.011 : 0.032)
    if (fine) {
      // Velvet panes twist as they rise. Use every row of the puff beneath
      // so a fold can't cut a hole across a pane.
      const puff = rows.filter(([h]) => h >= 0.045)
      for (let i = 0; i < 8; i++) {
        sheet(
          b,
          5,
          puff.length - 1,
          (u, v, k, j) => {
            const h = puff[j][0]
            const t = (h - 0.045) / 0.196
            const a = (tau * i) / 8 + side * (0.26 * t - 0.14) + (u - 0.5) * (0.59 - 0.24 * sin(PI * t))
            const p = at(a, h, 0.002 + 0.006 * sin(PI * u) * sin(PI * t))
            p[3] *= 0.54 + 0.77 * sin(PI * u)
            return p
          },
          i % 2 ? tint(body, 1.22) : body,
        )
      }
      braid(at, 0.046, 0.006, trim, 0.0034)
    }
    if (wing) {
      // A wing: a stiffened welt sewn into the armhole that stands over the
      // head of the sleeve, deepest at the outside and gone at the armpit.
      b.kind = fine ? K.velvet : K.cloth
      const deep = fine ? 0.058 : jerkin ? 0.054 : 0.042
      const lift = fine ? 0.72 : 0.5
      const brim = [[0, -0.002, 0.35], [0.03, 0.009, 0.7], [0.1, 0.0125, 1.05], [0.3, 0.012, 1], [0.6, 0.009, 1], [0.85, 0.0045, 0.94], [1, 0, 0.7]]
      const cap = (u, j, pad = 0) => {
        const a = mix(-1.95, 1.95, u) + (side * PI) / 2
        const reach = sin(PI * u) ** 1.15
        const [v, off, l] = brim[j]
        const p = at(a, 0.345 - deep * reach * (1 - v) - 0.012 * (1 - reach), 0.002 + off * lift * (0.1 + 0.9 * reach) + pad)
        p[3] *= l
        return p
      }
      sheet(b, 28, brim.length - 1, (u, v, i, j) => cap(u, j), body)
      const bind = (v0, v1, col) =>
        sheet(b, 28, 1, (u, v) => {
          const [p, q] = [cap(u, 2, 0.0014), cap(u, 3, 0.0014)], t = mix(v0, v1, v)
          return p.map((n, k) => mix(n, q[k], t))
        }, col)
      bind(0.05, 0.55, fine ? trim : tint(body, 0.62))
      if (fine) {
        b.kind = K.metal
        for (let i = 1; i < 8; i++) {
          const [x, y, z] = cap(i / 8, 4, 0.002)
          b.ball(x, y, z, 0.006, 0.006, 0.006, gold, null, 6)
        }
      }
      b.kind = stuff
    }
    if (d.wear > 0.53 && (d.seed % 2 === 0) === (side === 1))
      patch(b, at, side * 2.22, 0.126, 1.07, 0.085, lerp(color, 0x4d3b30, 0.48))
    if (d.badge === 'badge' && side < 0) badge(b, at)
    if (rolled) {
      const rim = panel(
        [
          elbow,
          [0.005, 0.057, 0.061, -0.004, 0.71],
          [0.014, 0.064, 0.068, -0.004],
          [0.025, 0.065, 0.069, -0.004],
          [0.029, 0.06, 0.064, -0.003, 0.62],
          [0.035, 0.067, 0.071, -0.003],
          [0.049, 0.068, 0.072, -0.002],
          [0.055, 0.064, 0.068, -0.002],
          roll,
        ],
        shirt ? lerp(color, accent, 0.55) : tint(color, 1.2),
        0.022,
      )
      braid(rim, 0.046, 0.003, tint(color, 0.7))
    }
  } else if (rolled) {
    // A full forearm on the thumb side, then a long taper to the wrist.
    b.kind = K.skin
    panel(
      [
        [-0.254, 0.024, 0.029, 0, 1],
        [-0.239, 0.026, 0.032],
        [-0.215, 0.028, 0.032],
        [-0.171, 0.032, 0.038, 0.002],
        [-0.127, 0.039, 0.045, 0.004],
        [-0.079, 0.045, 0.05, 0.005],
        [-0.043, 0.047, 0.053, 0.004],
        [-0.023, 0.046, 0.052, 0, 0.89],
        elbow,
      ],
      d.skin,
    )
  } else {
    const wrist = [coat ? -0.166 : -0.207, broad ? 0.043 : 0.035, broad ? 0.048 : 0.039, 0, 0.79]
    const w = broad ? 0.057 : 0.0475
    const rows = [wrist]
    if (!coat) {
      if (folds) rows.push([-0.196, w * 0.82, w * 0.9], [-0.184, w * 0.76, w * 0.84, 0, 0.76])
      rows.push([-0.169, w * 0.82, w * 0.93])
    }
    rows.push(
      [-0.142, w * 0.86, w, 0.002],
      [-0.109, w * 0.94, w * 1.05, 0.004],
      [-0.079, w, w * 1.12, 0.004],
      [-0.057, w, w * 1.1, 0.002],
    )
    if (folds) rows.push([-0.042, w * 0.95, w, 0, 0.82], [-0.027, w, w * 1.07, -0.002])
    rows.push([-0.015, w * 0.92, w, -0.004], elbow)
    const at = panel(rows, color, blouse ? 0.057 : 0.019)
    if (coat) {
      // A plain sleeve end with the shirt cuff showing below it.
      const cuff = panel(
        [
          [-0.24, 0.03, 0.035, 0, 0.12],
          [-0.258, 0.036, 0.039, 0, 0.45],
          [-0.262, 0.04, 0.043, 0, 0.92],
          [-0.249, 0.041, 0.044],
          [-0.236, 0.042, 0.046],
          [-0.2, 0.047, 0.052],
          [-0.176, 0.048, 0.053],
          wrist,
        ],
        color,
      )
      braid(cuff, -0.245, 0.006, stain(linen, d))
      braid(cuff, -0.19, 0.004, tint(color, 0.62))
    } else {
      if (fine) {
        const angle = (h) => side * (1.37 + 1.7 * h)
        const ys = rows.slice(0, 7).map(([h]) => h)
        seam(b, at, angle, ys, tint(body, 0.9), 0.0037, 0.001)
        b.kind = K.metal
        for (const h of [-0.19, -0.161, -0.13, -0.097]) {
          const [x, y, z] = at(angle(h), h, 0.005)
          b.ball(x, y, z, 0.009, 0.009, 0.009, gold, null, 6)
        }
      } else if (d.wear > 0.72 && side < 0) patch(b, at, side * 1.23, -0.105, 1.2, 0.082, tint(color, 0.64))
      const cuffColor = fine || blouse ? stain(linen, d) : tint(color, 1.22)
      const r = blouse ? 0.055 : 0.045
      b.kind = fine || blouse ? K.linen : stuff
      // The edge turns up inside, so the wrist goes into a dark opening.
      const cuff = panel(
        [
          [-0.24, 0.031, 0.036, 0, 0.12],
          [-0.257, 0.86 * r, 0.9 * r, 0, 0.45],
          [-0.2615, 0.97 * r, 1.01 * r, 0, 0.92],
          [-0.254, r * 1.04, r * 1.08],
          [-0.243, r, r * 1.04],
          [-0.218, r * 1.02, r * 1.06],
          [-0.212, r, r * 1.04],
          wrist,
        ],
        cuffColor,
      )
      braid(cuff, -0.251, 0.005, fine ? trim : tint(cuffColor, 0.68))
      if (fine)
        rings(
          b,
          48,
          [
            [-0.254, 0.032, 0.036, 0, 0, 0.3],
            [-0.276, 0.04, 0.042, 0, 0, 0.7],
            [-0.287, 0.052],
            [-0.279, 0.055],
            [-0.2635, 0.0435],
            [-0.254, 0.038, 0.04],
          ],
          cuffColor,
          ([x, y, z, light], a, s, c, j) => {
            const pleat = cos(12 * a) * sin((PI * j) / 5)
            return [x * (1 + 0.1 * pleat), y + 0.003 * pleat, z * (1 + 0.1 * pleat), light * (0.92 + 0.19 * pleat)]
          },
        )
    }
  }
  return rolled
}

// Both halves of the stocking meet at this section. The smaller return
// rings sit inside it so distant walkers can also bend a rigid shin.
export const kneeSection = [0.054, 0.056, 0, 0.007]

export function hose(b, d, side) {
  const [body, , cloth, trim, stocking] = d.colors
  // Turn the stocking inside the lower edge of each cut of breeches.
  if (d.female) return
  const canions = d.breeches === 'canions'
  const trunk = d.breeches === 'trunk' || canions,
    baggy = d.breeches === 'loose'
  const leg = [
    [-0.486, 0],
    [-0.463, 0.043, 0.046],
    [-0.438, ...kneeSection],
    [-0.421, 0.054, 0.056, 0, 0.006],
  ]
  if (canions) leg.push([-0.41, 0.056, 0.06], [-0.4, 0])
  else if (trunk) {
    leg.push(
      [-0.401, 0.054, 0.056, -0.001 * side, 0.003],
      [-0.379, 0.058, 0.061, -0.003 * side, 0.002],
      [-0.354, 0.062, 0.067, -0.004 * side, 0.003],
      [-0.327, 0.064, 0.07, -0.003 * side, 0.004],
      [-0.307, 0.065, 0.07, -0.002 * side, 0.004],
      [-0.285, 0.06],
      [-0.267, 0],
    )
  } else leg.push([-0.404, 0.054, 0.056], [-0.38, 0.048], [-0.35, 0])
  b.kind = d.shoes === 'boots' ? K.leather : stocking === d.skin ? K.skin : K.knit
  rings(b, 20, leg, d.shoes === 'boots' ? 0x57331e : stocking, ([x, y, z], a, s, c) => {
    // The inner head of the quadriceps comes down to the kneecap.
    const muscle = Math.exp(-(((y + 0.37) / 0.041) ** 2)) * MathUtils.smoothstep(y, -0.438, -0.406)
    const inside = max(0, 0.7 * (c - side * s)) ** 5 * muscle
    return [x - side * 0.004 * inside, y, z + 0.005 * inside, 1 + 0.055 * inside]
  })
  const costly = d.outfit === 'velvet'
  b.kind = costly ? K.velvet : K.cloth
  const levels = trunk
    ? [
        [-0.308, 0.067],
        [-0.288, 0.079],
        [-0.268, 0.093],
        [-0.237, 0.109],
        [-0.194, 0.123],
        [-0.161, 0.128],
        [-0.127, 0.13],
        [-0.098, 0.129],
        [-0.072, 0.126],
        [-0.047, 0.122],
        [-0.02, 0.116],
        [0.006, 0.108],
        [0.053, 0.092],
        [0.079, 0.066],
        [0.083, 0],
      ]
    : baggy
      ? [
          [-0.425, 0.062],
          [-0.403, 0.07],
          [-0.39, 0.081],
          [-0.372, 0.092],
          [-0.342, 0.097],
          [-0.286, 0.103],
          [-0.223, 0.115],
          [-0.11, 0.123],
          [-0.022, 0.117],
          [0.051, 0.088],
          [0.075, 0.051],
          [0.078, 0],
        ]
      : [
          [-0.396, 0.058],
          [-0.37, 0.066],
          [-0.352, 0.068],
          [-0.317, 0.072],
          [-0.259, 0.08],
          [-0.197, 0.089],
          [-0.127, 0.098],
          [-0.084, 0.104],
          [-0.039, 0.106],
          [0.015, 0.106],
          [0.056, 0.088],
          [0.075, 0.049],
          [0.078, 0],
        ]
  // Canions: short trunks over close-fitting extensions to the knee.
  if (canions) for (const row of levels) row[0] = 0.083 - (0.083 - row[0]) * 0.72
  // Return the upper edges of the breeches behind the doublet's tabs.
  for (const row of levels) row[1] *= 1 - 0.19 * max(0, min(1, row[0] / 0.052))
  // Bring Will's gathered hose back under the tabs. Keep the band at
  // the knee and the overlap under the belt, with less puff at the seat.
  if (d.kind === 'will' && trunk) {
    for (const row of levels) {
      const fullness = MathUtils.smoothstep(row[0], -0.288, -0.223)
      const gather = 1 - MathUtils.smoothstep(row[0], -0.225, -0.105)
      row[2] = row[1] * (1 - (0.16 + 0.055 * gather) * fullness)
      row[1] *= 1 - (0.19 + 0.078 * gather) * fullness
    }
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
  // Round the cloth over the quadriceps and cut it fuller at the seat
  // than at the knee. Between the legs the fabric pulls up and in.
  const close = d.apron !== 'none' || d.outfit === 'coat'
  const shape = (p, a, y) => {
    const inner = max(0, -side * sin(a))
    const rise = MathUtils.smoothstep(y, -0.268, -0.095) * (1 - MathUtils.smoothstep(y, -0.041, 0.045))
    const fullness = max(0, 1 - ((y + 0.234) / 0.133) ** 2) ** 2
    if (!close) {
      if (!trunk) {
        p[2] *= 1 + 0.11 * fullness + (0.075 + 0.21 * inner) * rise
        p[2] += 0.009 * fullness - 0.007 * rise
        if (d.outfit === 'shirt') {
          const seat = MathUtils.smoothstep(y, -0.17, -0.06) * (1 - MathUtils.smoothstep(y, -0.008, 0.06))
          p[0] -= side * 0.009 * inner * seat
          p[2] *= 1 + (0.035 + 0.1 * inner) * seat
        }
      }
      p[1] += (trunk ? 0.009 : 0.026) * inner ** 2 * rise
      p[0] -= side * 0.008 * inner * rise
    }
    p[3] *= 1 - 0.32 * inner ** 3 * rise
    return p
  }
  const at = cut(b, d, levels, cloth, baggy ? 11 : 9, baggy ? 0.056 : trunk ? 0.042 : 0.024, 32, shape)
  if (canions) {
    // Fitted to the thigh, often of a second cloth, tied below the knee.
    const canion = costly ? tint(body, 0.85) : d.seed % 2 ? tint(cloth, 0.8) : lerp(cloth, body, 0.5)
    b.kind = costly ? K.velvet : K.cloth
    rings(
      b,
      24,
      [
        [-0.43, 0.06, 0.064, 0, 0.001],
        [-0.418, 0.064, 0.068, 0, 0.001],
        [-0.36, 0.07, 0.074, -0.002 * side, 0.002],
        [-0.29, 0.079, 0.082, -0.002 * side, 0.002],
        [-0.22, 0.088, 0.09],
        [-0.19, 0.082, 0.084],
        [-0.17, 0],
      ],
      canion,
    )
    stripe(b, -0.415, 0.067, 0.071, 0.012, costly ? trim : tint(canion, 0.6), 0.001)
    for (const t of sides) b.rod([side * 0.068, -0.418, 0], [side * 0.075, -0.46, 0.012 * t], 0.0032, costly ? trim : tint(canion, 1.3), 4)
  }
  const h = levels[0][0] + 0.016,
    rad = levels[1][1] + 0.004
  stripe(b, h, rad, rad, 0.028, costly ? body : tint(cloth, 0.72))
  stripe(b, h - 0.009, rad + 0.001, rad + 0.001, 0.004, costly ? trim : lerp(tint(cloth, 1.25), trim, 0.37))
  if (trunk) {
    for (let i = 0; i < 11; i++) {
      const a = (i * tau) / 11
      const pane = (u, j, pad = 0) => {
        const t = j / (levels.length - 4)
        const s = a + (0.346 - 0.081 * sin(PI * t)) * (u - 0.5) + side * 0.215 * t
        const p = at(s, levels[1 + j][0], pad + 0.003 + 0.008 * sin(PI * u) * sin(PI * t))
        p[3] *= 0.75 + 0.46 * sin(PI * u)
        return p
      }
      sheet(
        b,
        5,
        levels.length - 4,
        (u, v, k, j) => pane(u, j),
        costly ? body : tint(cloth, i % 2 ? 1.41 : 0.76),
      )
      if (costly) {
        const [x, y, z] = pane(0.5, 0, 0.004)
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
    [0.064, -0.008, 0.55],
    [0.0625, pad - 0.003, 0.75],
    [0.066, pad, 1],
    [0.08, pad + 0.001, 1.03],
    [0.092, pad, 1],
    [0.0955, pad - 0.003, 1.06],
    [0.0965, -0.044, 0.8],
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
  waistband(b, at, hide ? leather : cloth, d.female ? 0.012 : 0.02)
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
    let coatSurface
    if (coat) {
      // The skirts stand clear of full breeches, which would push through.
      const full = { loose: 1.2, trunk: 1.12, canions: 1.08 }[d.breeches] || 1
      const plain = pattern(
        [
          [-0.286, 0.26 * full, 0.211 * full, 0, 0.94],
          [-0.089, 0.225 * full, 0.17 * full],
          [0.023, 0.216 * mix(1, full, 0.6), 0.15 * mix(1, full, 0.6)],
          [0.088, 0.163, 0.116, 0, 0.8],
        ],
        0,
        0,
        phase,
        d.wear,
      )
      // Pleated into the waist at the sides and behind.
      const fold = hanging('gown', { flip: d.seed % 2 > 0 })
      coatSurface = (a, y, pad = 0) => {
        const u = (((a / tau) % 1) + 1) % 1, down = (0.088 - y) / 0.374
        const [out, , light] = fold(u, 0.62 * down)
        const some = 0.5 * MathUtils.smoothstep(sin(PI * u), 0.15, 0.6)
        const p = plain(a, y, pad + out * some)
        p[3] *= mix(1, mix(0.3, 1.1, light), 0.75 * min(1, 2 * some))
        return p
      }
      const pt = (u, v, pad = 0) => {
        const slit = 0.036 + 0.45 * (1 - v) ** 1.47
        return coatSurface(mix(slit, tau - slit, u), mix(-0.278, 0.088, v), pad)
      }
      sheet(b, 88, 10, (u, v) => pt(u, v), body)
      sheet(b, 88, 1, (u, v) => pt(u, 0.016 + 0.038 * v, 0.003), tint(body, 0.52))
      for (let s of [0, 0.983]) sheet(b, 3, 10, (u, v) => pt(s + 0.017 * u, v, 0.004), sleeve)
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
      // Take the larger measurement at each angle. Wide coat skirts can
      // stand well outside the breeches. The apron falls straight past
      // their hem before its own folds widen out.
      const overCoat = (a, y, pad = 0) => {
        const [x, , z, light] = at(a, y, pad)
        const [cx, , cz] = coatSurface(a, y, pad + 0.004)
        return [abs(cx) > abs(x) ? cx : x, y, abs(cz) > abs(z) ? cz : z, light]
      }
      apron(b, d, coat ? overCoat : at, d.apron === 'leather' ? -0.431 : -0.498)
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
  // The cloth is pleated into the band and falls in folds of its own.
  const fold = hanging('skirt', { closed: true, turn: phase * 1.7, flip: d.seed % 2 > 0 })
  const plain = pattern(profile, 0, 0, phase, d.wear)
  const top = profile.at(-1)[0], size = width / 0.346
  const at = (a, y, pad = 0) => {
    const [out, round, light] = fold(a / tau, (top - y) / (top - hem))
    const p = plain(a, y, pad + out * size)
    const s = size * round / max(0.1, Math.hypot(p[0], p[2]))
    p[0] += p[2] * s
    p[2] -= p[0] * s
    p[3] *= mix(0.18, 1.1, light)
    return p
  }
  // An apron or an overskirt bridges the folds beneath it instead of following
  // each one.
  const bridge = (a, y, pad = 0) => {
    let out = -1
    for (let k = -5; k <= 5; k++) out = max(out, fold(a / tau + 0.0085 * k, (top - y) / (top - hem))[0] - 0.00045 * k * k)
    const p = plain(a, y, pad + (out + 0.002) * size)
    return p
  }
  const columns = 120, rows = 20
  sheet(b, columns, rows, (u, v) => at(u * tau, mix(hem, top, v)), cloth, { wrap: true })
  // Align the woven borders to the pleats so their edges follow the cloth.
  for (const [y, width, color] of [
    [0.043, 0.028, tint(skirtColor, 0.59)],
    [0.074, 0.009, tint(skirtColor, 1.39)],
  ]) {
    const half = gown && !covered ? 10 : columns / 2
    sheet(
      b,
      half * 2,
      1,
      (u, v) => at(((2 * u - 1) * tau * half) / columns, hem + y + (v - 0.5) * width, 0.005),
      gown ? trim : color,
    )
  }
  if (d.wear > 0.67) patch(b, at, 1.72, -0.595, 0.27, 0.131, tint(skirtColor, 0.65))
  // With an apron, the visible skirt is continuous below the covered panel.
  if (gown && !covered) {
    // The overskirt opens to show the decorated forepart of the petticoat.
    function over(u, v, off = 0) {
      const aperture = 0.47 * (1 - v) + 0.094
      const a = mix(aperture, tau - aperture, u), y = mix(hem + 0.023, 0.079, v), down = (top - y) / (top - hem)
      // It lies over the folds beneath and has some of its own.
      const [own, , light] = fold(a / tau + 0.37, down)
      const p = bridge(a, y, 0.007 + (0.02 + 0.6 * own) * size * min(1, 5 * down) + off)
      p[3] *= mix(0.35, 1.08, light)
      return p
    }
    sheet(b, 112, 26, (u, v) => over(u, v), body)
    for (let s of [0, 0.981]) sheet(b, 3, 26, (u, v) => over(s + u * 0.019, v, 0.005), trim)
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
  if (covered) apron(b, d, bridge, hem + 0.103)
  else waistband(b, at, lerp(body, trim, 0.27), gown ? 0.016 : 0.01)
  // A woman's knife, purse or keys hang from her girdle over the skirt.
  gear(b, { ...d, gear: d.gear ?? 'none' }, (a, y, pad = 0) => at(a, y, pad + 0.03), 0.07)
  return profile
}

// The rows of a woman's petticoat, for a gown worn over it.
export function petticoat(d) {
  const gown = d.outfit === 'gown'
  const hem = gown ? -0.898 : -0.86 + 0.03 * sin(seedAngle(d))
  const width = gown ? 0.478 : d.outfit === 'waistcoat' ? 0.374 : 0.346
  return [
    [hem, width, width * 0.933],
    [-0.49, width * 0.861, width * 0.802],
    [-0.29, width * 0.754, width * 0.714],
    [-0.12, gown ? 0.286 : 0.22, gown ? 0.274 : 0.201],
    [0.002, gown ? 0.24 : 0.203, gown ? 0.199 : 0.158],
    [0.06, 0.178, 0.138],
    [0.086, 0.155, 0.122],
  ]
}
