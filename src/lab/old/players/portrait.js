// Adapted from the Plague Simulator V2 portrait renderer.
import * as T from 'three'
import { group, Batch, tint, tau } from './geometry.js'
import { sheet, sweep } from './sculpt.js'
import { random } from './random.js'
import { complexion } from './likeness.js'
import { coiffure } from './coiffure.js'

const { sin, cos, sqrt, exp, pow, abs, min, max, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
const gauss = (x, y = 0) => exp(-x * x - y * y)
const sat = (t) => min(1, max(0, t))
const ss = (t) => sat(t) ** 2 * (3 - 2 * sat(t))
const col = (h) => new T.Color(h)
function cubic(pts, t) {
  let f = sat(t) * (pts.length - 1),
    i = Math.min(Math.floor(f), pts.length - 2),
    r = f - i
  return pts[i].map((p, k) => {
    const q = pts[i + 1][k],
      m = (q - pts[Math.max(i - 1, 0)][k]) * 0.5,
      n = (pts[Math.min(i + 2, pts.length - 1)][k] - p) * 0.5
    return p + (m + (3 * (q - p) - 2 * m - n + (2 * (p - q) + m + n) * r) * r) * r
  })
}
const skull = [
  [-0.085, 0.006, 0.094, 0.074],
  [-0.077, 0.053, 0.148, 0.04],
  [-0.055, 0.089, 0.166, -0.008],
  [-0.034, 0.115, 0.164, -0.066],
  [-0.014, 0.131, 0.165, -0.105],
  [0.012, 0.14, 0.174, -0.134],
  [0.043, 0.145, 0.177, -0.15],
  [0.078, 0.153, 0.176, -0.167],
  [0.107, 0.16, 0.175, -0.184],
  [0.135, 0.164, 0.171, -0.193],
  [0.158, 0.165, 0.172, -0.194],
  [0.181, 0.164, 0.181, -0.19],
  [0.222, 0.17, 0.174, -0.185],
  [0.257, 0.164, 0.162, -0.17],
  [0.294, 0.145, 0.136, -0.154],
  [0.325, 0.115, 0.103, -0.125],
  [0.349, 0.072, 0.06, -0.093],
  [0.361, 0.001, -0.015, -0.016],
]

export function portrait(parent, mats, traits, kit, fine) {
  const { age, eye, chin, skew, mouth, noseWidth, bridge, iris, id, grey } = traits
  const hair = col(traits.hair),
    skin = col(traits.skin)
  const rand = random(id + 221),
    b = new Batch()
  const blush = col(0xcb5947),
    undertone = col(0x905f47),
    lipUpper = col(0x963d36),
    lipLower = col(0xd36055)
  const freckles = random(id + 41)
  const base = group(parent)
  base.name = 'Expression'
  // Store deformation weights only for features which move. One indexed
  // mesh handles the eyes, cheeks, lips, brows and beard in a single draw.
  const moving = [],
    pupils = [],
    teeth = []
  let part = 'cheek',
    top = false
  function panel(n, m, fn, material = 'base', reverse = false, wrap = false) {
    const start = b.bins.get(material)?.color.length || 0
    const hues = []
    sheet(
      b,
      n,
      m,
      (u, v, i, j) => {
        const [x, y, z, h, c = 1, tu = u, tv = v] = fn(u, v, i, j)
        const rgb = typeof h === 'number' ? col(h) : h
        if (material === 'base' && (part !== 'cheek' || (z > 0.04 && y < 0.21))) {
          const k = start + hues.length,
            dx = abs(x),
            q = x / mouth
          if (part === 'mouth' && v === 0.75 && abs(q) < 0.58 && !(traits.gap && u > 0.47 && u < 0.58))
            teeth.push(k)
          const pupil = part === 'eye',
            edge = part === 'rim',
            lid = part === 'lid',
            brow = part === 'brow'
          let blink = 0
          if (pupil || edge || lid) {
            const axis = 0.131 + (x > 0 ? 0.001 : 0) + (traits.tilt * (dx - eye)) / traits.eyeWidth
            blink = (axis - y) * (lid ? 1 - ss(v) : 1)
            if (edge) blink += (v - 0.35) * (top ? 0.0026 : -0.001) * sin(PI * u)
            if (pupil) pupils.push([(k / 3) * 2, tu, tv])
          }
          const corner = ss((0.084 - dx) / 0.035) * ss((0.05 - abs(y - line(x))) / 0.035)
          const jaw = ss((0.026 - y) / 0.066)
          const opening = part === 'mouth' ? 1 - v : ss((line(x) + 0.003 - y) / 0.007)
          const lip = ss(1 - q * q) * ss((0.058 - abs(y - line(x))) / 0.037)
          const arch = brow ? 1 : part === 'cheek' ? 0.8 * gauss((dx - eye) / 0.05, (y - 0.173) / 0.017) : 0
          const cheek = gauss((dx - 0.085) / 0.036, (y - 0.093) / 0.029)
          moving.push([
            k,
            x,
            y,
            z,
            blink,
            arch * (0.48 + 0.52 * ss((0.114 - dx) / 0.08)),
            jaw,
            corner * q * q,
            opening * lip,
            cheek,
            pupil ? 1 : 0,
          ])
        }
        hues.push(rgb.r * c, rgb.g * c, rgb.b * c)
        return [x, y, z, 1, tu, tv]
      },
      0xffffff,
      { material, reverse, wrap },
    )
    const arr = b.bins.get(material).color
    for (let i = 0; i < hues.length; i++) arr[start + i] = hues[i]
  }
  const cache = new Map()
  function cross(y) {
    if (cache.has(y)) return cache.get(y)
    let i = 0
    while (i < skull.length - 2 && y > skull[i + 1][0]) i++
    const p = cubic(
      skull,
      (i + sat((y - skull[i][0]) / (skull[i + 1][0] - skull[i][0]))) / (skull.length - 1),
    )
    const row = [
      p[1] * (1 + chin * ss((0.104 - y) / 0.16) + traits.cheekWidth * gauss((y - 0.089) / 0.057)),
      p[2] + traits.chinDepth * gauss((y + 0.047) / 0.034),
      p[3],
    ]
    cache.set(y, row)
    return row
  }
  function line(x) {
    let q = x / mouth
    return 0.015 + 0.0046 * q * q + 0.0011 * cos(2 * PI * q) + skew * q
  }
  function nose(x, y) {
    x /= noseWidth
    const u = abs(x),
      g = gauss
    return (
      bridge * g(x / 0.023, (y - 0.119) / 0.061) +
      (0.035 + traits.tip) * g(x / 0.024, (y - 0.079) / 0.021) +
      0.017 * g(x / 0.009, (y - 0.063) / 0.013) +
      0.018 * g((u - 0.026) / 0.0135, (y - 0.073) / 0.012) -
      0.002 * g((u - 0.017) / 0.008, (y - 0.066) / 0.004)
    )
  }
  function surface(x, y) {
    const [w, f, r] = cross(y),
      c = sqrt(sat(1 - (x / w) ** 2))
    return (f + r) / 2 + (c * (f - r)) / 2 + detail(x, y, c)
  }
  function detail(x, y, c) {
    const u = abs(x),
      g = gauss,
      D = y - line(x),
      q = x / mouth
    return (
      ss(c * 3) *
      (traits.cheek * g((u - 0.096) / 0.041, (y - 0.094) / 0.035) +
        0.008 * g((u - 0.073) / 0.052, (y - 0.171) / 0.023) -
        0.013 * g((u - eye) / 0.038, (y - 0.135) / 0.022) -
        0.004 * g((u - 0.102) / 0.025, (y - 0.034) / 0.033) +
        nose(x, y) +
        0.009 * g(x / 0.063, (y - 0.027) / 0.04) +
        0.00115 * g((u - 0.01) / 0.005, (y - 0.04) / 0.015) -
        0.003 * g(x / 0.009, (y - 0.045) / 0.02) +
        0.004 * g(x / 0.049, (y + 0.052) / 0.018) -
        0.0029 * g(x / 0.031, (y + 0.018) / 0.008) -
        0.004 * g((u - 0.055) / 0.009, (y - 0.016) / 0.009) +
        (0.008 * g((D - 0.006) / 0.006) + 0.0098 * g((D + 0.006) / 0.0074) - 0.002 * g(D / 0.0016)) *
          ss(1.2 - abs(q) ** 2) +
        0.003 * g((u - 0.017) / 0.008, (D - 0.009) / 0.005))
    )
  }
  function tone(x, y, c) {
    const g = gauss,
      u = abs(x),
      v = y - line(x),
      q = x / mouth
    let k = 0.98 + 0.055 * sin(y * 9 + x * 4)
    let color = skin.clone()
    if (c > 0) {
      const w = ss(c * 2.5)
      const cheek = g((u - 0.092) / 0.055, (y - 0.088) / 0.033)
      const socket = g((u - eye) / 0.044, (y - 0.14) / 0.025)
      const wing = g((u - 0.024) / 0.018, (y - 0.075) / 0.019)
      k +=
        w *
        (0.095 * cheek -
          0.34 * socket -
          0.25 * g(x / 0.036, (y - 0.06) / 0.007) -
          0.14 * g((u - 0.051) / 0.012, (v - 0.001) / 0.009) -
          0.16 * g(x / 0.036, (y + 0.006) / 0.007) -
          0.12 * g((u - 0.095) / 0.032, (y - 0.035) / 0.034) -
          0.41 * ss((y - 0.145) / 0.081) * g(x / 0.194))
      k -=
        w *
        (0.1 * age * g((u - eye) / 0.035, (y - 0.112) / 0.01) +
          0.045 * age * g((u - 0.04 + 0.47 * (y - 0.063)) / 0.005, (y - 0.04) / 0.032))
      if (traits.beard !== 'clean') {
        const shadow =
          ss((0.022 - y + 0.055 * (u / 0.14) ** 2) / 0.037) * ss((abs(x) + abs(v) - 0.021) / 0.04)
        color.lerp(hair, 0.47 * shadow)
      }
      if (age > 1) {
        k -= 0.054 * w * gauss((y - 0.208 - 0.002 * cos(x * 49)) / 0.003, x / 0.092)
        k -= 0.042 * w * gauss((y - 0.219 - 0.002 * cos(x * 38)) / 0.003, x / 0.087)
      }
      const red =
        ((0.178 + traits.sun) * cheek +
          0.16 * wing +
          0.17 * g(x / 0.027, (y - 0.084) / 0.019) +
          0.14 * socket) *
        w
      color.lerp(blush, red)
      color.lerp(undertone, 0.19 * g((u - 0.056) / 0.066, (y + 0.026) / 0.05))
      const lipW = 0.84 * ss((1 - abs(q)) / 0.34) * w
      const lip =
        ss((0.0135 * traits.lipFullness + 0.003 * g((u - 0.015) / 0.01) - 0.006 * q * q - abs(v)) / 0.006) *
        lipW
      color.lerp(v > 0 ? lipUpper : lipLower, lip)
      k -= 0.53 * g(v / 0.0017) * lipW
    }
    return [color, k * (0.68 + 0.32 * ss((y + 0.09) / 0.073))]
  }
  function head() {
    const resolution = fine ? 58 : 32,
      rows = Array.from({ length: resolution + 1 }, (_, i) => cubic(skull, i / resolution)[0])
    panel(
      fine ? 69 : 42,
      resolution,
      (u, v) => {
        const a = (u - 0.5) * tau,
          ang = a - 0.665 * sin(a),
          c = cos(ang)
        const y = rows[Math.round(v * resolution)],
          [w, f, r] = cross(y),
          x = sin(ang) * w
        const z = (f + r) / 2 + (c * (f - r)) / 2 + (c > 0 ? detail(x, y, c) : 0)
        const [h, k] = tone(x, y, c)
        return [x, y, z, h, k * (0.988 + 0.025 * rand())]
      },
      'base',
      false,
      true,
    )
    part = 'mouth'
    panel(
      fine ? 32 : 16,
      4,
      (u, v) => {
        const x = (u - 0.5) * mouth * 1.96,
          y = line(x) + (v - 0.5) * 0.0032 * max(0.03, 1 - (x / mouth) ** 2)
        return [x, y, surface(x, y) + (fine ? 0.0034 : 0.0043), 0x69261d, 0.7]
      },
      'base',
    )
    part = 'cheek'
    for (const d of [-1, 1]) {
      panel(
        fine ? 13 : 6,
        2,
        (u, v) => {
          const x = d * (0.009 + 0.019 * u) * noseWidth,
            y = 0.0673 - 0.001 * sin(PI * u) + 0.0029 * u + (v - 0.53) * 0.0032 * pow(sin(PI * u), 0.56)
          return [x, y, surface(x, y) + 0.002, 0x6c3225, 0.63 + 0.14 * v]
        },
        'base',
        d < 0,
      )
      b.ball(
        0.164 * d,
        0.094,
        -0.003,
        0.053,
        0.103,
        0.051,
        tint(skin, 0.89),
        [0.12, 0, -d * 0.285],
        fine ? 14 : 8,
      )
      b.ball(
        0.17 * d,
        0.091,
        0.01,
        0.028,
        0.061,
        0.032,
        tint(skin, 0.49),
        [0.11, 0.18 * d, -d * 0.28],
        fine ? 10 : 6,
      )
      const ear = [
        [0.15, 0.12, 0.016, 0.002],
        [0.169, 0.14, 0.016, 0.006],
        [0.182, 0.135, 0.012, 0.007],
        [0.186, 0.111, 0.014, 0.007],
        [0.181, 0.095, 0.017, 0.006],
        [0.165, 0.067, 0.018, 0.003],
        [0.158, 0.055, 0.015, 0.001],
      ]
      if (fine)
        sweep(
          b,
          Array.from({ length: 12 }, (_, i) => {
            let [x, y, z, r] = cubic(ear, i / 11)
            return [x * d, y, z, r]
          }),
          tint(skin, 0.93),
          6,
        )
      for (let j = 0; j < (fine ? traits.freckles : 2); j++) {
        let X = d * (0.04 + freckles() * 0.078),
          Y = 0.084 + freckles() * 0.039,
          R = 0.0006 + freckles() * 0.00135
        panel(
          5,
          1,
          (u, v) => {
            const x = X + cos(tau * u) * v * R,
              y = Y + sin(tau * u) * v * R * 0.84
            return [x, y, surface(x, y) + 0.0013, tint(skin, 0.45 + 0.43 * v)]
          },
          'base',
          true,
        )
      }
      if (fine) {
        // The small folds follow the surface of the cheek even with a wide jaw.
        for (let i = 0; i < age; i++) {
          panel(
            12,
            2,
            (u, v) => {
              const x = d * (0.095 + u * 0.036),
                y = 0.129 + 0.004 * i + u * (0.01 * i - 0.015) + (v - 0.5) * 0.0017 * sin(PI * u)
              return [x, y, surface(x, y) + 0.00075, skin, 0.96 - 0.29 * sin(PI * v) * sin(PI * u)]
            },
            'base',
            d < 0,
          )
        }
        if (d === 1 && traits.scar)
          panel(18, 3, (u, v) => {
            const x = 0.079 + 0.029 * u + (v - 0.5) * 0.004 * sin(u * PI),
              y = 0.099 - 0.046 * u
            return [x, y, surface(x, y) + 0.00097, skin, 0.66 + v * 0.67]
          })
      }
      eyes(d)
      part = 'cheek'
    }
  }
  function eyes(d) {
    const w = traits.eyeWidth,
      mid = 0.134 + (d > 0 ? 0.001 : 0),
      p = (t) => sat(1 - t * t)
    const lid = (t) => mid + traits.tilt * t
    const upper = (t) => lid(t) + 0.0119 * traits.lid * pow(p(t), 0.82) * (1 - 0.17 * t)
    const lower = (t) => lid(t) - 0.0083 * traits.lid * pow(p(t), 0.88) * (1 + 0.14 * t)
    const globe = (t, y) =>
      surface(d * (eye + t * w), y) + p(t) * (0.013 - 0.004 * pow((y - lid(t)) / 0.014, 2))
    part = 'eye'
    panel(
      fine ? 22 : 10,
      fine ? 8 : 4,
      (u, v) => {
        const t = 2 * u - 1,
          x = d * (eye + t * w),
          y = mix(lower(t), upper(t), v)
        const dx = x - d * (eye - 0.0014),
          dy = y - mid - 0.0007
        return [x, y, globe(t, y) + 0.0005, iris, 1, 10 + dx / 0.0157, dy / 0.0151]
      },
      'base',
      d < 0,
    )
    for (top of [true, false]) {
      part = 'lid'
      const sign = top ? 1 : -1
      panel(
        fine ? 22 : 10,
        fine ? 7 : 3,
        (u, v) => {
          const t = 2 * u - 1,
            Y = top ? upper(t) : lower(t),
            X = d * (eye + w * t),
            x = X + d * t * 0.011 * v,
            y = Y + sign * (top ? 0.022 : 0.019) * v
          const z =
            surface(x, y) +
            (globe(t, Y) - surface(X, Y)) * (1 - ss(v)) +
            0.0025 * sin(2 * PI * v) * p(t) * (1 - v)
          let [h, k] = tone(x, y, 1)
          const f = sin(PI * u)
          k -= (top ? 0.29 : 0.105) * gauss((v - 0.56) / 0.11) * f
          h.lerp(col(0xc17352), 0.33 * f * (1 - v))
          return [x, y, z + 0.00033, h, k + 0.1 * f * sin(v * PI * 2)]
        },
        'base',
        d * sign < 0,
      )
      part = 'rim'
      panel(
        fine ? 22 : 10,
        1,
        (u, v) => {
          const t = u * 2 - 1,
            x = d * (eye + w * t),
            Y = top ? upper(t) : lower(t),
            y = Y + (v - 0.35) * sign * (top ? 0.003 : 0.0014) * pow(p(t), 0.43)
          return [x, y, globe(t, Y) + 0.0008, top ? 0x391d18 : 0xc78b70]
        },
        'base',
        sign * d < 0,
      )
    }
    part = 'brow'
    panel(
      fine ? 23 : 12,
      fine ? 4 : 2,
      (u, v) => {
        const x = d * (0.022 + u * 0.093),
          y =
            0.163 +
            traits.brow * sin(u * PI * 0.91) -
            0.005 * u ** 3 +
            0.0014 * d +
            (v - 0.5) * 0.0107 * pow(sin(PI * u), 0.48) * (1.42 - 0.87 * u)
        return [
          x,
          y,
          surface(x, y) + 0.0013 + 0.002 * sin(PI * v),
          hair,
          0.74 + v * 0.32 + 0.18 * cos(u * 38 - v * 2),
        ]
      },
      'base',
      d < 0,
    )
    for (let i = 0; i < (fine ? 17 : 0); i++) {
      const u = rand() * 0.95,
        t = 0.022 + 0.091 * u,
        y = 0.163 + traits.brow * sin(u * PI * 0.91) - 0.005 * u ** 3 + 0.0014 * d
      const h = (1.2 - u) * 0.0066
      const first = b.bins.get('base').pos.length
      sweep(
        b,
        [
          [d * t, y - h * 0.58, surface(d * t, y - h * 0.58) + 0.002, 0.00012],
          [d * (t + 0.004), y + h * 0.15, surface(d * (t + 0.004), y + h * 0.15) + 0.004, 0.00044],
          [d * (t + 0.009), y + h * 0.88, surface(d * (t + 0.009), y + h * 0.88) + 0.002, 0.00018],
        ],
        hair,
        4,
      )
      const a = b.bins.get('base').pos
      for (let k = first; k < a.length; k += 3) {
        const arch = 0.48 + 0.52 * ss((0.114 - abs(a[k])) / 0.08)
        moving.push([k, a[k], a[k + 1], a[k + 2], 0, arch, 0, 0, 0, 0, 0])
      }
    }
  }

  // Jaw hairs grow out of the same surface, moving with the lower lip.
  function beard() {
    const long = traits.beard === 'full'
    const pointed = traits.beard === 'pointed'
    if (!pointed && !long && traits.beard !== 'short') return
    const beardColor = tint(hair, 0.87)
    part = 'cheek'
    for (const d of [-1, 1]) {
      panel(
        fine ? 28 : 12,
        fine ? 12 : 5,
        (u, v) => {
          const y =
            0.003 +
            u * u * (pointed ? 0.006 : 0.079) -
            0.008 * sin(u * PI) +
            0.002 * sin(18 * u) -
            (0.109 + 0.012 * u) * v
          const x = d * u * (pointed ? 0.05 - 0.038 * v * v : cross(max(-0.073, y))[0] * 0.989)
          const z = surface(x, max(-0.072, y))
          return [
            x,
            y - (pointed ? 0.038 : long ? 0.044 : 0) * v * v,
            z + 0.002 + 0.01 * sin(PI * v) + (pointed ? 0.019 : -0.017) * v * v,
            beardColor,
            0.69 + 0.34 * v + 0.17 * cos(u * 69 + v * 3),
          ]
        },
        'base',
        d > 0,
      )
      panel(
        fine ? 18 : 9,
        5,
        (u, v) => {
          const x = d * (0.001 + (pointed ? 0.075 : 0.064) * u),
            y =
              0.041 -
              0.029 * u +
              (pointed ? 0.018 : -0.009) * u ** 4 +
              (0.026 * v - 0.014) * sin(PI * u) ** 0.51
          return [x, y, surface(x, y) + 0.005 + 0.006 * sin(v * PI), hair, 0.78 + 0.2 * sin(u * 24 - v)]
        },
        'base',
        d < 0,
      )
      if (fine && !pointed)
        for (let i = 0; i < 21; i++) {
          const u = (i + 0.5) / 21,
            len = 0.019 + rand() * 0.023
          const h = rand() < grey ? tint(0xc7baab, 0.83) : tint(hair, 0.85 + rand() * 0.53)
          panel(
            5,
            5,
            (s, v) => {
              const y = -0.046 + 0.065 * u * u - len * v
              const x =
                d *
                (u * cross(max(-0.071, y))[0] * 0.97 +
                  0.003 * sin(v * 4 + i) +
                  0.007 * cos(tau * s) * (1 - v * v))
              return [
                x,
                y - (long ? 0.033 : 0) * v,
                surface(x, max(-0.072, y)) + 0.018 + 0.006 * sin(tau * s) * (1 - v),
                h,
                0.8 + 0.19 * sin(tau * s),
              ]
            },
            'base',
            d > 0,
            true,
          )
        }
    }
  }
  head()
  beard()
  b.finish(base, { base: complexion(mats) })
  const { position, uv, color } = base.children[0].geometry.attributes
  position.setUsage(T.DynamicDrawUsage)
  uv.setUsage(T.DynamicDrawUsage)
  cache.clear()
  const hairMotion = coiffure(b, panel, cubic, parent, mats, traits, kit, fine)
  const wear = group(parent)
  wear.name = 'Headwear'

  if (traits.woman) {
    for (const d of [-1, 1]) {
      b.ball(d * 0.173, 0.055, 0.023, 0.016, 0.022, 0.016, 0xd9a452, null, 8)
      b.ball(d * 0.173, 0.038, 0.024, 0.018, 0.026, 0.017, kit.cut % 2 ? 0x489994 : 0xfbe1b0, null, 8)
    }
  }
  b.finish(wear, {
    base: mats.headwear || mats.textile || mats.base,
    cloth: mats.headwear || mats.textile || mats.base,
  })
  let wasClose = true,
    lastOpen = false,
    expressionWeight = 0,
    browLift = 0,
    narrow = 0.018,
    lastTime
  const toothColor = teeth.map((k) => color.array.slice(k, k + 3))

  return (t, blink, gaze, brow, speak, smile, close, emotion, pose, stride) => {
    if (!close && !wasClose) return
    wasClose = close
    const tired = emotion === 'weary' || emotion === 'grief',
      wary = emotion === 'wary',
      joy = emotion === 'warm'
    const dt = t - lastTime
    lastTime = t
    const response = dt > 0 && dt < 0.2 && !pose?.preview ? 1 - exp(-dt * 11) : 1
    narrow += ((tired ? 0.31 : wary ? 0.18 : joy ? 0.135 : 0.018) - narrow) * response
    browLift += ((tired ? 0.007 : wary ? -0.009 : joy ? 0.005 : 0) - browLift) * response
    expressionWeight += (smile - expressionWeight) * response
    const shut = close ? blink + (1 - blink) * narrow : 0
    const raise = close ? brow * 0.004 + browLift : 0
    const open = close ? speak * 0.013 : 0
    const grin = close ? expressionWeight * 0.007 : 0
    const showTeeth = open > 0.005
    if (showTeeth !== lastOpen) {
      for (const [i, k] of teeth.entries()) {
        if (showTeeth) color.setXYZ(k / 3, 0.55, 0.38, 0.26)
        else color.array.set(toothColor[i], k)
      }
      color.needsUpdate = true
      lastOpen = showTeeth
    }
    const pos = position.array
    for (let i = 0; i < moving.length; i++) {
      const [k, x, y, z, fold, arch, jaw, corner, lip, cheek, pupil] = moving[i]
      pos[k] = x + grin * corner * Math.sign(x) * 0.54
      pos[k + 1] = y + fold * shut + arch * raise + grin * (corner + 0.21 * cheek) - open * (0.61 * jaw + lip)
      pos[k + 2] = z - open * 0.25 * jaw + grin * (0.26 * cheek - 0.22 * corner) - shut * pupil * 0.0025
    }
    position.needsUpdate = true
    const glance = close ? gaze * 0.58 : 0,
      down = tired ? 0.38 : 0
    for (const [k, x, y] of pupils) {
      uv.array[k] = x - glance
      uv.array[k + 1] = y + down - 0.18 * raise * 60 - 0.16 * shut
    }
    uv.clearUpdateRanges()
    uv.addUpdateRange(pupils[0][0], pupils.at(-1)[0] + 2 - pupils[0][0])
    uv.needsUpdate = true
    hairMotion(t, stride, pose)
  }
}
