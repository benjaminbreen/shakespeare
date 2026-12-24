// Adapted from the Plague Simulator V2 portrait renderer.
import * as T from 'three'
import { group, tau } from './geometry.js'
import { random } from './random.js'
import { S } from '../settings.js'

const { sin, cos, PI, pow, abs, min, max } = Math
const ss = (x) => {
  const t = max(0, min(1, x))
  return t * t * (3 - 2 * t)
}

// Dimensions here are in the portrait's local frame, before the head is
// graded. Fit the roots to the skull and leave the ends free to move.
export function coiffure(b, panel, cubic, parent, mats, traits, kit, fine, shape) {
  const { hairStyle: style, grey, id, will } = traits
  const { bare, veil } = kit
  const base = new T.Color(traits.hair),
    curl = style === 'curl' || style === 'coil',
    coil = style === 'coil',
    thin = style === 'recede',
    braid = style === 'braid',
    straight = style === 'straight'
  const crown = traits.hairline || 0
  const locks = traits.locks || 0
  const loose = []
  const stranded = S.figures.hair === 'strands'
  const fall = group(parent)
  fall.name = 'Hair'

  // A lock has one continuous surface. The broad face carries a few curved
  // ridges, with the fine fibres supplied by the material. Keep the seam
  // under the lock. Carry the frame around bends in the tips of curls.
  function lock(pts, depth, seed, pale = 1, freedom = 1) {
    const cols = fine ? (stranded ? 12 : 9) : 6
    const rowSize = 3 * (cols + 1)
    const roll = random(id + seed * 739)
    const tone = base.clone().multiplyScalar(pale * (0.92 + roll() * 0.2))
    if (roll() < (abs(pts.at(-1)[0]) > 0.13 ? grey : grey * 0.2))
      tone.lerp(new T.Color(0xb7a998), grey * (0.44 + roll() * 0.22))
    const rows = fine ? max(16, 2 * (pts.length - 1)) : max(7, pts.length - 1)
    const points = Array.from({ length: rows + 1 }, (_, j) => cubic(pts, j / rows))
    const start = b.bins.get('hair').pos.length
    let right
    const frames = points.map(([x, y, z], j) => {
      const dir = new T.Vector3(...points[min(rows, j + 1)])
        .sub(new T.Vector3(...points[max(0, j - 1)]))
        .normalize()
      const out = new T.Vector3(x, y - 0.175, z + 0.024).normalize()
      const across = new T.Vector3().crossVectors(dir, out)
      if (right) {
        const prev = right.clone().projectOnPlane(dir).normalize()
        across.lerp(prev, 0.46 + 0.49 * ss(0.68 - across.dot(prev)))
      }
      right = across.normalize()
      const v = j / rows
      const w = freedom * ss((v - 0.48) / 0.52) * (bare ? 1 : ss((0.23 - y) / 0.11))
      if (w) loose.push([start + j * rowSize, w, v, sin(seed), rowSize])
      return [new T.Vector3().crossVectors(right, dir), right]
    })
    panel(
      cols,
      rows,
      (u, v, i, j) => {
        const [up, lateral] = frames[j],
          [x, y, z, r] = points[j]
        const a = (u - 0.5) * tau
        const h = cos(a),
          s = sin(a)
        const ridge = stranded ? sin(a * 5 + 1.5 * v + seed) + 0.45 * cos(3 * a - 2 * v) : 0
        const D = r * depth * (h + 0.071 * ridge + 0.12 * sin(3 * v + seed) * s),
          W = r * s * (stranded ? 1 : 1.04)
        const light = (0.83 + 0.33 * h + 0.08 * ridge) * (0.65 + 0.43 * sin(PI * v))
        return [
          x + up.x * D + lateral.x * W,
          y + up.y * D + lateral.y * W,
          z + up.z * D + lateral.z * W,
          tone,
          light,
          u,
          v + 0.07 * sin(seed),
        ]
      },
      'hair',
      false,
      true,
    )
    if (!stranded || !fine || !freedom) return
    const nape = seed >= 11 && seed <= 25 && !braid
    if (!nape && seed % 3 === 0) return

    // The outer locks pass behind the ears. Comb their wisps back into
    // the parent lock so the sky doesn't show a second hairline down
    // either side of the head. Keep the free tips across the nape.
    const behindEar = nape ? ss((abs(points[rows][0]) - 0.062) / 0.054) : 0
    const count = nape && seed % 3 ? 2 : 1
    for (let strandNo = 0; strandNo < count; strandNo++) {
      const first = Math.floor(rows * (0.33 + 0.17 * roll()))
      const side = (seed % 2 ? 1 : -1) * (strandNo ? -1 : 1)
      const tip = (0.004 + 0.011 * roll()) * freedom
      const strand = b.bins.get('hair').pos.length
      const hue = tone.clone().multiplyScalar(0.86 + 0.51 * roll())
      panel(
        3, rows - first,
        (u, v, i, j) => {
          const k = j + first, f = k / rows
          const [up, lateral] = frames[k]
          const [x, y, z, r] = points[k]
          const tucked = behindEar * ss((v - 0.05) / 0.61)
          const open = ss((v - 0.36) / 0.64) * (1 - tucked)
          const arc = sin(v * PI)
          const width = 0.00022 + (strandNo ? 0.0067 : 0.0048) * arc * (0.4 + 0.6 * f)
          const ridge = 1 - (2 * u - 1) ** 2
          const across = (2 * u - 1) * width + side *
            (r * (0.51 + 0.26 * sin(v * 4 + seed)) + (strandNo ? 0.023 : 0.012) * open * sin(seed * 4.7 + 3 * v))
          const out = depth * r * (0.78 + 0.31 * arc - 0.42 * tucked) + open * (0.004 + tip) + 0.55 * ridge * width
          // Comb back the short hair that would otherwise spear the ear.
          const ear = ss((abs(x) - 0.145) / 0.024) * ss((0.19 - y) / 0.074) * ss((0.047 - z) / 0.055)
          if (!i) {
            const weight = freedom * (1.32 * open + tucked * ss((f - 0.48) / 0.52)) * (bare ? 1 : ss((0.23 - y) / 0.11))
            const phase = T.MathUtils.lerp(cos(seed + strandNo), sin(seed), tucked)
            if (weight) loose.push([strand + j * 12, weight, f, phase, 12])
          }
          return [
            x + lateral.x * across + up.x * out,
            y + lateral.y * across + up.y * out - tip * open,
            z + lateral.z * across + up.z * out - 0.032 * ear,
            hue, (0.64 + 0.61 * ridge) * (1 - 0.21 * v), u * 0.12, f,
          ]
        }, 'hair',
      )
    }
  }

  // The underlayer turns into the skin along the hairline. Leave a wider
  // brow on Will and an open crown above the temples on a receding cut.
  const part = braid || veil ? 0 : (will ? 0.058 : straight ? 0.062 : 0.026) + 0.018 * crown
  const high = (will ? 0.051 : straight ? -0.009 : 0) + 0.018 * crown
  panel(
    fine ? 64 : 32,
    fine ? 16 : 10,
    (u, v) => {
      const a = thin ? 1.07 + (tau - 2.14) * u : tau * u
      const c = cos(a),
        s = sin(a)
      const front = max(0, c)
      const edge = 2.058 - 0.78 * c - high * 5.7 * front + 0.028 * sin(5 * a) + 0.014 * sin(9 * a) +
        front * (0.018 * cos(14 * a + locks) + 0.013 * sin(23 * a))
      const start = thin ? 1.12 + 0.13 * c + 0.033 * sin(8 * a) : 0
      const t = start + v * (edge - start)
      const tuck = max(ss((v - 0.91) / 0.09), thin ? ss((0.19 - v) / 0.19) : 0)
      const r = sin(t) * (1 + 0.006 * sin(a * 10 - 2 * v) - 0.14 * tuck)
      const brow = 0.022 * tuck * front + (thin ? 0.027 * ss((0.17 - v) / 0.17) : 0)
      return [
        0.185 * r * s,
        0.172 + 0.211 * cos(t) - brow + 0.014 * tuck * max(0, -c),
        0.22 * r * c - 0.022,
        base,
        0.67 + 0.05 * cos(13 * a - v * 5) - 0.23 * tuck,
      ]
    },
    'hair',
    true,
    !thin,
  )

  // Fan from the crown behind the ears. Neighbouring locks turn together
  // through the wave, then split into shorter and longer points at the nape.
  const nape = fine ? 15 : 10
  if (!veil)
    for (let i = 0; i < nape; i++) {
      const angle = 1.49 + ((tau - 2.98) * i) / (nape - 1)
      const side = cos(angle)
      const roll = random(id + 191 + i)
      const start = thin ? 0.96 + 0.18 * side : bare ? 0.06 + 0.12 * roll() : 0.77
      const end = 2.13 - 0.49 * side + 0.18 * (roll() - 0.5)
      const length = (will ? 0.032 : straight ? -0.008 + 0.032 * locks : 0.02 * locks) + (roll() - 0.5) * 0.05
      const wave = (straight || braid ? 0.063 : 0.136) * (0.8 + roll() * 0.4)
      const radius = (fine ? 0.041 : 0.054) * (0.8 + 0.32 * roll())
      const rows = bare && curl ? 14 : 9
      const points = []
      for (let j = 0; j <= rows; j++) {
        const v = j / rows
        const t = start + (end - start) * v
        const bend = v * (coil ? 13 : curl ? 10 : will ? 8.2 : 6) + angle * 2.2 + 0.35 * i
        const a = angle + wave * sin(bend) + sin(angle) * (0.55 * v - 0.31)
          + ss((v - 0.69) / 0.31) * (straight ? 0.065 : 0.145) * cos(2.7 * i + v * 4)
        const tuck = thin ? 0.053 * ss(1 - 3 * v) : 0
        const lift = (curl ? 0.014 : will ? 0.011 : 0.008) * cos(bend) + 0.003 - tuck
        const tip = ss((v - 0.58) / 0.42)
        const r = sin(t) + tip * (0.035 + length * 1.55)
        // The first locks at the nape part company with the temple curls
        // above the ear. Carry them back behind the rim as they turn down.
        const tuckEar = ss((0.45 - abs(side)) / 0.3) * ss((t - 1.31) / 0.34)
        points.push([
          (0.184 * r + lift - 0.011 * tuckEar) * sin(a) + part * (1 - v) ** 3,
          0.172 + (0.212 + lift) * cos(t) - length * tip + 0.012 * sin(2.3 * i) * v,
          (0.216 * r + lift) * cos(a) - 0.024 - 0.036 * tuckEar,
          0.0005 + radius * pow(sin(PI * v), 0.87 + 0.16 * cos(i * 2.85)),
        ])
      }
      lock(points, 0.53, i + 11, 0.92)
    }

  if (bare && !thin) {
    lock(
      [
        [part, 0.338, 0.093, 0.003],
        [part, 0.373, 0.058, 0.028],
        [part * 0.8, 0.389, -0.023, 0.043],
        [0, 0.381, -0.088, 0.04],
        [-0.019, 0.342, -0.156, 0.027],
        [-0.042, 0.282, -0.202, 0.001],
      ],
      0.46,
      35,
      0.98,
      0,
    )
    // Sweep each side from the part to the temple. The largest lock hangs
    // over the forehead. The following locks roll back towards the ears.
    for (const d of [-1, 1]) {
      const count = fine ? 7 : 4
      for (let i = 0; i < count; i++) {
        const u = straight ? 0.24 + 0.76 * i / (count - 1) : i / (count - 1)
        const roll = random(id + 332 + 46 * d + i)
        const height = high + 0.012 * (roll() - 0.5)
        const sweep = d < 0 ? 1 : 0
        const lift = (straight || braid ? 0.004 : curl ? 0.022 : 0.012) * (0.73 + 0.44 * roll())
        const breadth = (fine ? 0.033 : 0.048) * (0.81 + 0.33 * roll())
        const fall = (0.024 * (roll() - 0.5) - (curl ? 0.008 : 0)) * (1 - u)
        const points = []
        for (let j = 0; j <= 10; j++) {
          const v = j / 10,
            bow = sin(PI * v)
          const tuckEar = ss((v - 0.65) / 0.29) * ss((u - 0.25) / 0.24)
          const yaw = 0.044 + 1.28 * u + v * (1.12 - 0.35 * u) - (straight ? 0.44 : 0.29) * bow * sweep +
            0.13 * tuckEar + 0.073 * sin(7 * v + 3.2 * i + d) * bow
          const t0 = 0.58 - 0.65 * u
          const t = t0 + (1.5 + 0.48 * u - t0) * v + 0.12 * bow * (1 - u)
          const wave = v * (coil ? 10 : curl ? 7 : 4) + 2.2 * u + d
          const ripple = (curl ? 0.015 : straight || braid ? 0.002 : 0.01) * sin(wave) * bow
          const radius = 0.181 + lift * bow + ripple
          points.push([
            d * radius * sin(t) * sin(yaw) + part * (1 - v),
            0.174 + (0.209 + lift) * cos(t) + height * bow * (1 - u) + ripple - 0.042 * v * u - fall * bow,
            (0.217 + lift + ripple) * sin(t) * cos(yaw) - 0.018,
            0.0004 + breadth * pow(bow, 0.78),
          ])
        }
        lock(points, 0.55, 50 + i + 9 * d, 1.04, 0.64)
      }
    }
    if (straight) {
      // A side part falls over the brow in overlapping lengths. Each
      // lock leaves the same part, then separates near its tip.
      const count = fine ? 9 : 6
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1)
        const seed = random(id + 271 * i)
        const end = 0.196 + 0.028 * u + 0.013 * locks + 0.031 * seed()
        const span = 0.012 + 0.194 * u
        const radius = (fine ? 0.024 : 0.036) * (0.81 + 0.41 * seed())
        const points = []
        for (let j = 0; j <= 9; j++) {
          const v = j / 9, arc = sin(v * PI)
          const x = part - span * v + 0.023 * arc * sin(v * 5 + u)
          const y = 0.354 - (0.354 - end) * v + 0.021 * arc * u
          const z = 0.21 * Math.sqrt(max(0, 1 - (x / 0.192) ** 2 - ((y - 0.17) / 0.209) ** 2)) - 0.014
          points.push([x, y, z + 0.026 * arc + 0.005 * u, 0.00048 + radius * arc ** 0.76])
        }
        lock(points, 0.45, 81 + i, 1.08 - 0.21 * u, 0.51)
      }
    } else if (!braid) {
      // A stray wave drops from the part and turns back on itself.
      const drop = 0.012 + 0.008 * locks - high * (will ? 1.24 : 0.64)
      const pts = [
        [part, 0.343, 0.081, 0.001],
        [part + 0.007, 0.35, 0.137, 0.023],
        [part - 0.013, 0.327 - 0.32 * drop, 0.173, 0.036],
        [-0.016, 0.286 - 0.74 * drop, 0.199, will ? 0.029 : 0.04],
        [-0.058, 0.259 - drop, 0.209, will ? 0.024 : 0.034],
      ]
      if (curl) {
        pts.push(
          [-0.066, 0.236 - drop, 0.215, 0.024],
          [-0.051, 0.219 - drop, 0.214, 0.017],
          [-0.023, 0.217 - drop, 0.209, 0.011],
          [-0.006, 0.231 - drop, 0.205, 0.005],
          [-0.009, 0.244 - drop, 0.203, 0.0003],
        )
      } else {
        pts.push(
          [-0.105, 0.257 - drop, 0.183, 0.022],
          [-0.139, 0.247 - drop, 0.133, 0.011],
          [-0.17, 0.211 - drop, 0.101, 0.0003],
        )
      }
      lock(pts, 0.47, 88, 1.09, 0.54)
      // A finer strand traces the opposite edge of the part.
      lock(
        [
          [part, 0.341, 0.109, 0.001],
          [part + 0.006, 0.328, 0.156, 0.016],
          [part + 0.005, 0.293 + high * 0.4, 0.175, 0.019],
          [0.067, 0.266 + high * 0.6, 0.177, 0.018],
          [0.102, 0.246 + high * 0.56, 0.154, 0.012],
          [0.134, 0.223 + high * 0.3, 0.111, 0.0005],
        ],
        0.61,
        89,
        0.94,
        0.52,
      )
    }
    // Short curls turn back above the temples. A wave has a higher,
    // more open hairline with a few wisps drawn away from the part.
    if (curl || (fine && !braid && !straight)) {
      const count = coil ? 9 : curl ? 5 : 3
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1)
        const angle = (u - 0.5) * 2.19
        const roll = random(id ^ (193 + i))
        const dip = (curl ? 0.019 : 0.004) * roll()
        const radius = coil ? 0.013 : curl ? 0.02 : 0.006
        const points = []
        for (let j = 0; j <= 12; j++) {
          const v = j / 12, arc = sin(PI * v)
          const a = angle + (curl ? 0.13 * sin(7.7 * v) : 0.43 * v * (u < 0.6 ? -1 : 1))
          const t = 0.75 + 0.63 * v + (curl ? 0.22 * sin(v * 5.5 - 2.25) : 0.04 * sin(v * 4))
          const r = sin(t) + (curl ? 0.09 : 0.042) * arc
          points.push([
            0.188 * r * sin(a), 0.174 + 0.208 * cos(t) + high - dip * v,
            0.221 * r * cos(a) - 0.02, 0.00032 + arc ** 0.76 * radius,
          ])
        }
        lock(points, 0.69, 155 + i, 0.86 + roll() * 0.33, 0.42)
      }
    }
  }

  // The cap and locks at the nape can both cross the hollow of
  // the ear. Comb them against the scalp before fitting the whole head.
  const hair = b.bins.get('hair')
  const earHeight = 0.048 + (traits.earSize || 0) + 0.006 * (traits.weather || 0)
  for (let k = 0; k < hair.pos.length; k += 3) {
    const x = hair.pos[k], y = hair.pos[k + 1], z = hair.pos[k + 2]
    if (abs(x) < 0.142 || abs(y - 0.094) > 0.091 || abs(z) > 0.078) continue
    const h = (y - 0.094) / earHeight
    const distance = Math.hypot(h, (z - 0.007 + 0.009 * h) / 0.035)
    const tuck = ss((1.62 - distance) / 0.65) * ss((0.222 - abs(x)) / 0.023)
    hair.pos[k] = x - Math.sign(x) * tuck * (abs(x) - 0.142)
  }

  // Shorter locks bridge the hairline and ear. Keep a little of the
  // temple visible below hats even when the crown is tucked away.
  for (const d of [-1, 1]) {
    if (stranded && !veil && fine) {
      const dip = 0.012 * sin(id + d) - (will ? 0.017 : 0)
      lock([
        [d * 0.136, 0.243, 0.093, 0.0006],
        [d * 0.152, 0.193, 0.103, 0.012],
        [d * 0.163, 0.157, 0.083, 0.013],
        [d * 0.17, 0.127, 0.064, 0.009],
        [d * 0.165, 0.105 + dip, 0.051, 0.006],
        [d * 0.154, 0.092 + dip, 0.066, 0.0003],
      ], 0.56, 129 + d, 0.83, 0.35)
    }
    const count = veil ? 1 : 2
    for (let u = 0; u < count; u++) {
      const fore = (thin ? 0.025 : 0.09) + 0.042 * u
      lock(
        [
          [d * 0.112, 0.29, fore * 0.55, 0.002],
          [d * 0.153, 0.245, fore * 0.76, 0.024],
          [d * 0.171, 0.203, 0.049 + 0.04 * u, 0.024],
          [d * (0.181 - 0.014 * u), 0.168, 0.035 + 0.035 * u, 0.018],
          [d * 0.171, 0.125 + 0.012 * u, 0.053 + 0.016 * u, 0.009],
          [d * 0.155, 0.108 + 0.029 * u, 0.073 - 0.006 * u, 0.0005],
        ],
        0.58,
        101 + u + 8 * d,
        0.86,
        0.37,
      )
    }
  }
  if (bare && braid) {
    for (const d of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const points = []
        // Alternate over and under the other two strands and draw
        // the ends together above the collar.
        for (let k = 0; k <= 30; k++) {
          const v = k / 30,
            a = tau * (v * 2.7 + j / 3),
            taper = 1 - ss((v - 0.84) / 0.16),
            r = 0.019 * (1 - 0.49 * v) * taper
          points.push([
            d * (0.127 + 0.056 * ss(v * 2.4) + 0.011 * sin(PI * v) + r * cos(a)),
            0.157 - (kit.collar === 'ruff' ? 0.246 : 0.318) * v,
            -0.122 + 0.069 * ss(v) + 0.6 * r * sin(2 * a),
            0.0004 + (0.015 - 0.005 * v) * taper,
          ])
        }
        lock(points, 0.94, j, 1.16)
      }
  }
  if (veil && !thin) {
    for (const d of [-1, 1])
      for (let i = 0; i < 2; i++) {
        const points = []
        for (let j = 0; j <= 8; j++) {
          const f = j / 8
          const a = f * 1.15
          const y = 0.29 - 0.117 * f - 0.015 * i + 0.014 * sin(PI * f + d * 0.32)
          const r = 0.183 + 0.009 * sin(PI * f) - 0.018 * ss(1 - 4 * f)
          points.push([d * r * sin(a), y, r * cos(a) - 0.012, 0.001 + 0.021 * pow(sin(f * PI), 0.42)])
        }
        lock(points, 0.57, 77 + i, 1.03 - i * 0.18, 0.18)
      }
  }
  if (shape) shape(hair)
  b.finish(fall, { hair: kit.hairMat })
  const pos = fall.children[0].geometry.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  // The wardrobe can put a cap on the existing figure at any time.
  // Compress only the crown and let the loose ends keep moving below it.
  function tuckCrown(coords) {
    for (let k = 0; k < coords.length; k += 3) {
      const x = coords[k],
        y = coords[k + 1],
        z = coords[k + 2] + 0.023
      const w = ss((y - 0.085 - 0.29 * z) / 0.078)
      const reach = Math.hypot(x / 0.196, z / 0.221)
      const limit = 1 - 0.5 * ss((y - 0.254) / 0.16)
      const fit = 1 - w * (1 - min(1, limit / max(0.001, reach)))
      coords[k] = x * fit
      coords[k + 1] = y - 0.039 * ss((y - 0.253) / 0.15)
      coords[k + 2] = z * fit - 0.023
    }
    return coords
  }
  if (!bare) tuckCrown(pos.array)
  const natural = pos.array.slice()
  let rest = natural,
    tucked
  fall.fitHat = (worn) => {
    if (worn && bare) tucked ??= tuckCrown(natural.slice())
    rest = worn && bare ? tucked : natural
    pos.array.set(rest)
    pos.needsUpdate = true
  }
  let previous, trailing = 0, drift = 0
  return (time, stride, pose) => {
    // A short damped recovery after turning. Reset discontinuities between
    // a portrait preview, a distant actor and the active street.
    const dt = time - previous
    previous = time
    if (!(dt > 0 && dt < 0.17) || pose?.preview) trailing = drift = 0
    else {
      const target = pose?.turn || 0
      const x = trailing - target
      const fall = Math.exp(-12 * dt), wave = sin(15 * dt), rest = cos(15 * dt)
      trailing = target + fall * (x * rest + (drift + 12 * x) / 15 * wave)
      drift = fall * (drift * rest - (369 * x + 12 * drift) / 15 * wave)
    }
    const wet = pose?.wet || 0,
      run = (pose?.run || 0) * stride,
      air = pose?.air,
      across = air?.headX || 0,
      back = air?.headZ || 0,
      drag = 0.012 * back - 0.009 * (air?.drive || 0) - 0.021 * (air?.nod || 0),
      wind = time * 2.8 + (id % 30),
      step = pose?.phase ?? time * 5
    // The tips trail a turn and lift a little after each footfall.
    for (const [first, w, v, offset, size] of loose) {
      const phase = step - v * 0.76 + 0.38 * offset
      const breeze = 0.0027 * sin(wind - v + offset) + 0.0016 * sin(0.64 * wind + 4 * offset)
      const sway = (0.003 * stride + 0.006 * run) * sin(phase)
      const dx = w * (0.019 * across + breeze + sway - 0.036 * trailing) * (1 - wet)
      const dy = w * ((0.003 * stride + 0.006 * run) * cos(phase * 2) - 0.012 * wet)
      const dz = w * (drag * (1 - wet) - 0.004 * stride - 0.007 * run)
      const shrink = 1 - wet * 0.043 * w
      for (let k = first; k < first + size; k += 3) {
        pos.array[k] = rest[k] * shrink + dx
        pos.array[k + 1] = rest[k + 1] + dy
        pos.array[k + 2] = rest[k + 2] * shrink + dz
      }
    }
    pos.needsUpdate = true
  }
}
