// Adapted from the Plague Simulator V2 portrait renderer.
import * as T from 'three'
import { group, Batch, tint, tau } from './geometry.js'
import { sheet, sweep } from './sculpt.js'
import { random } from './random.js'
import { complexion } from './likeness.js'
import { coiffure } from './coiffure.js'
import { S } from '../settings.js'
import { look } from './surface.js'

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
  const ageLines = traits.weather ?? age / 3
  const exposure = traits.exposure ?? 0.5
  const noseDrop = traits.noseDrop || 0
  const hair = col(traits.hair),
    skin = col(traits.skin)
  const rand = random(id + 221),
    b = new Batch()
  const warmth = Math.min(1, skin.r * 1.63)
  const blush = skin.clone().lerp(col(0xb84835), 0.18 + 0.57 * warmth)
  const undertone = new T.Color(skin.r * 0.62, skin.g * 0.44, skin.b * 0.49)
  const lipUpper = skin
    .clone()
    .lerp(col(0x852a28), 0.34 + 0.34 * warmth)
    .multiplyScalar(0.66 + 0.32 * warmth)
  const lipLower = lipUpper.clone().lerp(skin, 0.47).multiplyScalar(1.08)
  const browColor = tint(hair, 0.75)
  const softHair = S.figures.faceHair === 'soft'
  const crevice = tint(undertone, 0.62)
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
            if (pupil) pupils.push([(k / 3) * 2, tu, tv, x > 0 ? 1 : -1, 2 * u - 1, v])
          }
          const corner = ss((0.084 - dx) / 0.035) * ss((0.05 - abs(y - line(x))) / 0.035)
          const jaw = ss((0.026 - y) / 0.066)
          const opening =
            part === 'mouth'
              ? 1 - v
              : part === 'upperLip'
                ? 0
                : part === 'lowerLip'
                  ? 1
                  : ss((line(x) + 0.003 - y) / 0.007)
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
  // Warp the complete facial surface, its expression anchors and the hairline
  // together. Above the temples the crown returns to the standard hat block.
  const width = traits.faceBreadth || 0
  function warp(x, y, z) {
    const breadth = width * (1 - ss((y - 0.1) / 0.17))
    const length = (traits.faceLength || 0) * min(0, y - 0.169)
    const shift = (traits.asymmetry || 0) * 0.0044 * gauss((y - 0.063) / 0.069) * ss(z / 0.14)
    return [x * (1 + breadth) + shift, y + length, z]
  }
  function shape(bin) {
    const verts = bin.pos
    for (let i = 0; i < verts.length; i += 3) {
      const x = verts[i],
        y = verts[i + 1],
        z = verts[i + 2]
      const p = warp(x, y, z)
      const w = 1 + width * (1 - ss((y - 0.1) / 0.17))
      const a = bin.norm[i] / w,
        b = bin.norm[i + 1] / (y < 0.169 ? 1 + (traits.faceLength || 0) : 1),
        c = bin.norm[i + 2]
      const l = Math.hypot(a, b, c) || 1
      bin.norm[i] = a / l
      bin.norm[i + 1] = b / l
      bin.norm[i + 2] = c / l
      verts[i] = p[0]
      verts[i + 1] = p[1]
      verts[i + 2] = p[2]
    }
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
      p[1] *
        (1 +
          chin * ss((0.112 - y) / 0.167) +
          traits.cheekWidth * gauss((y - 0.085) / 0.055) +
          (traits.jowls || 0) * gauss((y + 0.008) / 0.042)),
      p[2] + traits.chinDepth * gauss((y + 0.047) / 0.034),
      p[3],
    ]
    cache.set(y, row)
    return row
  }
  function line(x) {
    let q = x / mouth
    return 0.015 + (traits.rest ?? 0.0046) * q * q + 0.0011 * cos(2 * PI * q) + skew * q
  }
  function nose(x, y) {
    y += noseDrop * ss((0.142 - y) / 0.056)
    x /= noseWidth
    const u = abs(x),
      g = gauss
    return (
      bridge * g(x / 0.023, (y - 0.119) / 0.061) +
      (traits.ridge || 0) * g(x / 0.015, (y - 0.11) / 0.023) +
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
        (traits.browDepth ?? 0.008) * g((u - eye) / 0.052, (y - 0.171) / 0.023) -
        0.013 * g((u - eye) / 0.038, (y - 0.135) / 0.022) -
        (0.004 - (traits.fullness || 0)) * g((u - 0.107) / 0.034, (y - 0.039) / 0.048) +
        ageLines * 0.005 * g((u - eye) / 0.039, (y - 0.109) / 0.01) -
        ageLines * 0.004 * g((u - 0.047 + 0.43 * (y - 0.053)) / 0.009, (y - 0.038) / 0.029) +
        nose(x, y) +
        0.009 * g(x / 0.063, (y - 0.027) / 0.04) +
        0.00115 * g((u - 0.01) / 0.005, (y - 0.04) / 0.015) -
        0.003 * g(x / 0.009, (y - 0.045) / 0.02) +
        0.004 * g(x / 0.049, (y + 0.052) / 0.018) -
        0.0029 * g(x / 0.031, (y + 0.018) / 0.008) -
        0.004 * g((u - 0.055) / 0.009, (y - 0.016) / 0.009) +
        traits.lipFullness *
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
    // Extra colour over the plain complexion: 0 leaves the face as it was.
    const more = S.figures.skinDetail,
      soft = min(1, more)
    if (c > 0) {
      const w = ss(c * 2.5)
      const cheek = g((u - 0.092) / 0.055, (y - 0.088) / 0.033)
      const socket = g((u - eye) / 0.044, (y - 0.14) / 0.025)
      const wing = g((u - 0.024) / 0.018, (y - 0.075) / 0.019)
      k +=
        w *
        (0.095 * cheek -
          (0.34 - 0.12 * soft) * socket -
          0.25 * g(x / (0.036 * noseWidth), (y - 0.06 + noseDrop) / 0.007) -
          0.14 * g((u - 0.051) / 0.012, (v - 0.001) / 0.009) -
          0.16 * g(x / 0.036, (y + 0.006) / 0.007) -
          (0.12 - (0.065 * traits.cheekWidth) / 0.079) * g((u - 0.095) / 0.032, (y - 0.035) / 0.034) -
          (0.41 - 0.13 * soft) * ss((y - 0.145) / 0.081) * g(x / 0.194))
      k -=
        w *
        (0.39 * ageLines * g((u - eye) / 0.037, (y - 0.11) / 0.011) +
          0.19 * ageLines * g((u - 0.048 + 0.42 * (y - 0.057)) / 0.008, (y - 0.036) / 0.032) +
          0.08 * exposure * g((u - 0.127) / 0.026, (y - 0.096) / 0.082))
      const trimmed = traits.beard === 'pointed' || traits.beard === 'moustache'
      if (traits.beard !== 'clean' && (!trimmed || softHair)) {
        const shadow =
          ss((0.022 - y + 0.055 * (u / 0.14) ** 2) / 0.037) * ss((abs(x) + abs(v) - 0.021) / 0.04)
        // A shaved jaw still shows where the beard grows.
        color.lerp(hair, (trimmed ? 0.16 : traits.beard === 'shadow' ? 0.61 : 0.47) * shadow)
      }
      if (ageLines > 0.21) {
        k -= 0.054 * w * gauss((y - 0.208 - 0.002 * cos(x * 49)) / 0.003, x / 0.092)
        k -= 0.042 * w * gauss((y - 0.219 - 0.002 * cos(x * 38)) / 0.003, x / 0.087)
      }
      const red =
        ((0.178 + traits.sun + 0.07 * more) * cheek +
          0.16 * wing +
          (0.17 + 0.09 * more) * g(x / 0.027, (y - 0.084) / 0.019) +
          0.06 * more * g(x / 0.05, (y + 0.05) / 0.022) +
          0.14 * socket) *
        w
      color.lerp(blush, red)
      color.lerp(undertone, (0.19 + 0.07 * more) * g((u - 0.056) / 0.066, (y + 0.026) / 0.05))
      // A paler brow and bridge, where the skin lies close over bone.
      k += 0.05 * more * w * g(x / 0.07, (y - 0.2) / 0.03) + 0.04 * more * w * g(x / 0.012, (y - 0.115) / 0.03)
      const lipW = 0.84 * ss((1 - abs(q)) / 0.34) * w
      const lip =
        ss((0.0135 * traits.lipFullness + 0.003 * g((u - 0.015) / 0.01) - 0.006 * q * q - abs(v)) / 0.006) *
        lipW
      color.lerp(v > 0 ? lipUpper : lipLower, lip)
      k -= 0.53 * g(v / 0.0017) * lipW
    }
    // Ears run redder than the cheek.
    if (more) color.lerp(blush, 0.2 * more * g((u - 0.172) / 0.03, (y - 0.105) / 0.045))
    return [color, max(0.17, k) * (0.68 + 0.32 * ss((y + 0.09) / 0.073))]
  }
  // Each crease follows the local curvature, including the lid bags and
  // the crease from the wing of the nose to the corner of the mouth.
  function crease(track, strength, thickness = 0.003) {
    if (strength < 0.04) return
    panel(
      fine ? 23 : 13,
      3,
      (u, v) => {
        const [px, py, nx = 0, ny = 1] = track(u)
        const w = sin(PI * u)
        const x = px + nx * (v - 0.5) * thickness * w
        const y = py + ny * (v - 0.5) * thickness * w
        const [color, value] = tone(x, y, 1)
        const f = v < 0.52 ? -0.48 : 0.08
        return [x, y, surface(x, y) + 0.00114, color, value * (1 + strength * w * f)]
      },
      'base',
      false,
    )
  }
  function furrows() {
    if (ageLines < 0.11) return
    const wear = ageLines * (0.81 + 0.13 * (traits.asymmetry || 0))
    part = 'cheek'
    // Transverse forehead lines vary with the height and arch of the brows.
    for (let i = 0; i < 3; i++) {
      const width = 0.067 + 0.022 * cos(i * 2.31 + id) + 0.02 * wear
      crease(
        (u) => {
          const x = (2 * u - 1) * width,
            arch = cos(53 * x + id * 0.03 + i * 0.28)
          return [x, 0.204 + i * 0.0121 + 0.0029 * arch + 0.0013 * sin(x * 120)]
        },
        wear * (1.32 - i * 0.27),
        0.0048,
      )
    }
    for (const d of [-1, 1]) {
      crease((u) => [d * (0.014 + 0.008 * u), 0.161 + 0.047 * u, -1, 0], wear, 0.0043)
      crease(
        (u) => {
          const a = d > 0 ? u : 1 - u
          const x = d * (eye + (a - 0.5) * 0.081)
          return [x, 0.116 + 0.015 * (a - 0.48) ** 2 - 0.011 * sin(a * PI) - wear * 0.004]
        },
        wear * 0.95,
        0.0046,
      )
      // The tangent points up on either cheek, so the offset is to the left.
      crease(
        (u) => {
          const edge = 0.036 * noseWidth + (0.014 + mouth * 0.21) * Math.pow(1 - u, 0.82)
          return [d * (edge + 0.006 * sin(PI * u)), 0.001 + u * (0.061 - noseDrop), -1, 0]
        },
        wear * 0.88,
        0.006,
      )
      crease(
        (u) => [d * (mouth + 0.008 - 0.011 * u + 0.0028 * sin(PI * u)), -0.01 + 0.025 * u, -1, 0],
        wear * 0.66,
        0.0049,
      )
    }
  }
  function head() {
    const resolution = fine ? 70 : 46,
      rows = Array.from({ length: resolution + 1 }, (_, i) => cubic(skull, i / resolution)[0])
    panel(
      fine ? 79 : 53,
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
        // Broad, soft mottling in place of a different brightness at every point.
        const speck = 0.988 + 0.025 * rand(),
          mottle = 1 + 0.016 * sin(x * 83 + id) * sin(y * 71 + 1.7 * id) + 0.01 * sin(x * 37 - y * 53 + id)
        return [x, y, z, h, k * mix(speck, mottle, min(1, S.figures.skinDetail))]
      },
      'base',
      false,
      true,
    )
    // Separate upper and lower lip surfaces keep a clear bow and a soft
    // highlight as the lips part. Both follow the animated mouth corners.
    for (const d of [-1, 1]) {
      const upper = d > 0
      part = upper ? 'upperLip' : 'lowerLip'
      panel(
        fine ? 30 : 16,
        fine ? 7 : 4,
        (u, v) => {
          const q = u * 2 - 1,
            x = q * mouth,
            taper = pow(max(0, 1 - q * q), 0.78)
          const bow = 0.0039 * gauss((abs(q) - 0.32) / 0.23) * (1 + 0.46 * (traits.cupid || 0))
          const height = taper * traits.lipFullness * (upper ? 0.009 + bow : 0.013 - 0.003 * q * q)
          const y = line(x) + d * v * height
          const projection = (1 - ss(v)) * (0.0049 + 0.0019 * sin(PI * v)) * (0.48 + 0.52 * taper)
          const color = (upper ? lipUpper : lipLower).clone().lerp(skin, 0.13 + 0.8 * ss((v - 0.58) / 0.42))
          const glint = upper ? 0.07 : 0.24
          return [
            x,
            y,
            surface(x, y) + projection + 0.00042,
            color,
            0.76 + glint * taper * sin(PI * v) + 0.15 * v,
          ]
        },
        'base',
        !upper,
      )
    }
    part = 'mouth'
    panel(
      fine ? 32 : 16,
      4,
      (u, v) => {
        const x = (u - 0.5) * mouth * 1.96,
          y = line(x) + (v - 0.5) * 0.004 * max(0.03, 1 - (x / mouth) ** 2)
        return [x, y, surface(x, y) + (fine ? 0.0064 : 0.0068), crevice, S.figures.skinDetail ? 0.36 : 0.57]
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
            y =
              0.0673 -
              noseDrop -
              0.001 * sin(PI * u) +
              0.0029 * u +
              (v - 0.53) * 0.0032 * pow(sin(PI * u), 0.56)
          return [x, y, surface(x, y) + 0.002, crevice, 0.63 + 0.14 * v]
        },
        'base',
        d < 0,
      )
      b.ball(
        0.164 * d,
        0.094,
        -0.003,
        0.053,
        0.103 + 0.012 * (traits.ears || 0) + ageLines * 0.016,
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
      for (let j = 0; j < (fine ? traits.freckles : Math.floor(traits.freckles * 0.55)); j++) {
        let X = d * (0.04 + freckles() * 0.078),
          Y = 0.084 + freckles() * 0.039,
          R = 0.0007 + freckles() * (0.0016 + 0.0019 * ageLines)
        panel(
          5,
          1,
          (u, v) => {
            const x = X + cos(tau * u) * v * R,
              y = Y + sin(tau * u) * v * R * 0.84
            return [x, y, surface(x, y) + 0.0013, tint(skin, 0.43 + 0.37 * v)]
          },
          'base',
          true,
        )
      }
      if (fine || ageLines > 0.22) {
        // The small folds follow the surface of the cheek even with a wide jaw.
        for (let i = 0; i < Math.round(ageLines * 3); i++) {
          panel(
            12,
            2,
            (u, v) => {
              const x = d * (eye + traits.eyeWidth - 0.002 + u * 0.035),
                y =
                  0.129 +
                  0.004 * i +
                  u * (0.01 * i - 0.015) +
                  (v - 0.5) * (0.0016 + 0.0023 * ageLines) * sin(PI * u)
              return [x, y, surface(x, y) + 0.00075, skin, 0.91 - 0.32 * ageLines * sin(PI * v) * sin(PI * u)]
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
    // The eyeball is a ball that faces forward. Lying it along the slope of
    // the cheek turns each iris outward and the pair looks wall-eyed. Only
    // the corners follow the face, so the lids still meet the skin.
    const forward = S.figures.eyes === 'forward',
      ballRadius = 0.027,
      apex = surface(d * eye, mid) + 0.013
    const globe = (t, y) => {
      const lying = surface(d * (eye + t * w), y) + p(t) * (0.013 - 0.004 * pow((y - lid(t)) / 0.014, 2))
      if (!forward) return lying
      const ball =
        apex - ballRadius + sqrt(max(1e-6, ballRadius ** 2 - (t * w) ** 2 - (y - lid(t)) ** 2))
      return mix(ball, lying, pow(abs(t), 3))
    }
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
          h.lerp(undertone, 0.33 * f * (1 - v))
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
          return [x, y, globe(t, Y) + 0.0008, top ? 0x391d18 : tint(skin, 0.64)]
        },
        'base',
        sign * d < 0,
      )
    }
    part = 'brow'
    panel(
      fine ? 23 : 12,
      softHair ? (fine ? 6 : 4) : fine ? 4 : 2,
      (u, v) => {
        const x = d * (eye - 0.038 + u * 0.093),
          y =
            0.163 +
            traits.brow * sin(u * PI * 0.91) +
            (traits.browTilt || 0) * (u - 0.25) -
            0.005 * u ** 3 +
            0.0014 * d +
            (traits.browWeight || 1) * (v - 0.5) * 0.012 * pow(sin(PI * u), 0.48) * (1.42 - 0.87 * u)
        const shade = 0.74 + v * 0.32 + 0.18 * cos(u * 38 - v * 2)
        if (!softHair) return [x, y, surface(x, y) + 0.00185 + 0.002 * sin(PI * v), browColor, shade]
        // Fade the brow into the skin at its edges and toward the temple.
        const [under, k] = tone(x, y, 1)
        // Full through the middle, soft at the upper and lower edge, and
        // thinner toward the temple.
        const thick = ss(min(v, 1 - v) / 0.2) * ss(u / 0.1) * (1 - 0.4 * ss((u - 0.6) / 0.4))
        return [
          x,
          y,
          surface(x, y) + 0.00185 + 0.002 * sin(PI * v),
          under.multiplyScalar(k).lerp(browColor.clone().multiplyScalar(0.8 + 0.2 * v + 0.1 * cos(u * 38 - v * 2)), 0.95 * thick),
          1,
        ]
      },
      'base',
      d < 0,
    )
    for (let i = 0; i < (fine ? (softHair ? 30 : 17) : 0); i++) {
      const u = rand() * 0.95,
        t = eye - 0.038 + 0.092 * u,
        y =
          0.163 +
          traits.brow * sin(u * PI * 0.91) +
          (traits.browTilt || 0) * (u - 0.25) -
          0.005 * u ** 3 +
          0.0014 * d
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

  // A moustache lies against the upper lip, with the outer tips lifted
  // away from the face. The chin hair moves with the lower jaw.
  function beard() {
    const long = traits.beard === 'full',
      pointed = traits.beard === 'pointed'
    const whiskers = traits.beard === 'moustache'
    if (!pointed && !long && !whiskers && traits.beard !== 'short') return
    const color = tint(traits.whiskers ?? hair, 0.83)
    const len = traits.beardLength || 0
    const greyTip = col(0xd8c7b7)
    const cols = fine ? 32 : 20
    part = 'cheek'
    for (const d of [-1, 1]) {
      const curl = whiskers ? 0.026 + 0.019 * len : pointed ? 0.017 : -0.004 + len * 0.009
      const spread = mouth + (whiskers ? 0.035 : pointed ? 0.024 : 0.016)
      panel(
        cols,
        7,
        (u, v) => {
          const t = sin(u * PI) ** 0.59
          const x = d * (0.001 + spread * u)
          const y =
            0.041 -
            0.023 * u -
            0.45 * noseDrop +
            curl * u ** 3 +
            (0.004 * sin(PI * u) + (v - 0.53) * (long ? 0.035 : 0.025) * (softHair ? 0.8 : 1)) * t +
            0.0007 * sin(17 * u + d)
          const z =
            surface(x, y) +
            0.0028 +
            (softHair ? 0.0068 : 0.009) * sin(v * PI) * t +
            max(0, curl) * u ** 5 * 0.62
          const light = softHair
            ? 0.9 + 0.08 * sin(37 * u - v * 5) + 0.06 * cos(13 * u + v * 5) + 0.07 * sin(PI * v)
            : 0.88 + 0.19 * sin(37 * u - v * 5) + 0.12 * cos(13 * u + v * 5)
          return [x, y, z, color, light]
        },
        'base',
        d < 0,
      )
    }
    if (whiskers) return
    const density = long ? 0.024 : pointed ? 0.015 : 0.008
    const extension = long ? 0.079 + 0.031 * len : pointed ? 0.07 + 0.014 * len : 0.014
    // Radiating sections hug the jaw at the sideburns. The bottom of a full
    // beard sits just ahead of the collar, meeting the top of the ruff.
    const tuft = (a, v) => {
      const s = sin(a),
        c = cos(a),
        side = abs(s)
      const y0 = pointed
        ? -0.005 + 0.009 * c * c + 0.002 * sin(17 * a)
        : 0.003 + 0.004 * c + 0.088 * side ** 3 - 0.009 * sin(side * PI)
      const chinY = pointed ? -0.068 : -0.078 + 0.061 * (1 - c)
      const onFace = mix(y0, chinY, v)
      const [w, f, r] = cross(onFace)
      const front = (f + r) * 0.5 + c * (f - r) * 0.5
      const skinz = pointed ? surface(s * 0.047, onFace) : front + detail(s * w, onFace, c)
      const y = onFace - extension * v * v * (pointed ? 1 : 0.39 + 0.61 * c)
      const mass = ss(v * 1.38)
      const reach = w + 0.005 + density * mass
      const x = pointed ? s * mix(0.046, 0.006, v * v) : s * reach * (1 - 0.072 * v * v)
      const z = skinz + 0.003 + mass * density * c + v * v * (pointed ? 0.012 : long ? 0.005 * c : -0.005)
      return [x, y, z]
    }
    const span = pointed ? 1.24 : 1.65
    panel(
      fine ? 64 : 40,
      fine ? 20 : 13,
      (u, v) => {
        const a = (u - 0.5) * span * 2
        const [x, y, z] = tuft(a, v)
        const fibre = (softHair ? 0.45 : 1) * (0.13 * cos(58 * a + v * 3) + 0.071 * sin(28 * a - 2 * v))
        const wiggle = 0.0017 * cos(23 * a + id * 0.03)
        const light = 0.88 + fibre + 0.095 * sin(v * PI)
        if (!softHair) return [x, y + wiggle * (1 + v * 2), z + fibre * 0.013, color, light]
        // Thin the top of the beard into the skin, so it grows from the jaw
        // and does not sit on it like a mask.
        const [under, k] = tone(x, y, 1)
        const rooted = ss(v / 0.3) * (0.55 + 0.45 * ss(v / 0.7))
        return [
          x,
          y + wiggle * (1 + v * 2),
          z + fibre * 0.013 - 0.002 * (1 - ss(v / 0.25)),
          under.multiplyScalar(k).lerp(color.clone().multiplyScalar(light), 0.25 + 0.75 * rooted),
          1,
        ]
      },
      'base',
      true,
    )
    // Turn the beard below the chin to give it a solid silhouette in profile.
    panel(
      fine ? 54 : 38,
      5,
      (u, v) => {
        const a = (u - 0.5) * span * 2
        const [x, y, z] = tuft(a, 1)
        return [
          x * (1 - 0.57 * v),
          mix(y, -0.038 + abs(sin(a)) * 0.056, v),
          mix(z, pointed ? 0.115 : 0.027, v),
          color,
          0.72 - 0.45 * v,
        ]
      },
      'base',
      true,
    )
    // Tapered locks give the beard a broken lower edge in profile.
    const count = pointed ? 12 : long ? 31 : 24
    for (let i = 0; i < count; i++) {
      const a = span * ((2 * (i + 0.5)) / count - 1)
      const start = 0.29 + 0.48 * rand()
      const tipY = long ? 0.008 + 0.017 * rand() : pointed ? 0.006 + 0.008 * rand() : 0.002 + 0.003 * rand()
      const tone =
        rand() < grey * grey * 0.83
          ? color.clone().lerp(greyTip, grey * 0.65)
          : tint(color, 0.84 + 0.52 * rand())
      const radius = (pointed ? 0.0055 : 0.0114) * (1 - (0.55 * abs(a)) / span)
      panel(
        fine ? 8 : 5,
        6,
        (s, v) => {
          const wave = 0.032 * sin(v * 4 + i) * v
          const ang = a + wave
          const [x, y, z] = tuft(ang, start + (1 - start) * v)
          const f = sin(PI * (0.045 + v * 0.955)) ** 0.68
          return [
            x + sin(tau * s) * radius * f,
            y - tipY * v * v,
            z + 0.001 + cos(tau * s) * radius * f + 0.0035 * sin(PI * v),
            tone,
            0.78 + 0.21 * cos(tau * s),
          ]
        },
        'base',
        true,
        true,
      )
    }
  }
  head()
  furrows()
  beard()
  shape(b.bins.get('base'))
  for (const point of moving) {
    const k = point[0],
      pos = b.bins.get('base').pos
    point[1] = pos[k]
    point[2] = pos[k + 1]
    point[3] = pos[k + 2]
  }
  b.finish(base, { base: complexion(mats) })
  const { position, uv, color } = base.children[0].geometry.attributes
  position.setUsage(T.DynamicDrawUsage)
  uv.setUsage(T.DynamicDrawUsage)
  // The iris moves with the gaze. The catchlight and the shade of the upper
  // lid stay where they are, so each eye keeps its place on the ball: the
  // unmoved iris coordinate, how far along the eye, and how far up it.
  const rest = new Float32Array(uv.count * 4)
  for (const [k, u, v, , along, up] of pupils) rest.set([u, v, along, up], k * 2)
  base.children[0].geometry.setAttribute('eyeRest', new T.BufferAttribute(rest, 4))
  cache.clear()
  const hairMotion = coiffure(b, panel, cubic, parent, mats, traits, kit, fine, shape)
  const wear = group(parent)
  wear.name = 'Headwear'

  if (traits.woman && traits.earrings) {
    for (const d of [-1, 1]) {
      b.ball(d * 0.173, 0.055, 0.023, 0.016, 0.022, 0.016, 0xd9a452, null, 8)
      b.ball(d * 0.173, 0.038, 0.024, 0.018, 0.026, 0.017, kit.cut % 2 ? 0x489994 : 0xfbe1b0, null, 8)
    }
  }
  if (b.bins.has('base')) shape(b.bins.get('base'))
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
  // Each person keeps their own lid height, from heavy to wide awake.
  const ownLid = 0.7 + 0.6 * (((Math.sin((traits.id || 1) * 12.9898) * 43758.5453) % 1) + 1) % 1
  const ivory = S.figures.skinDetail ? [0.78, 0.7, 0.57] : [0.55, 0.38, 0.26]

  return (t, blink, gaze, brow, speak, smile, close, emotion, pose, stride) => {
    if (!close && !wasClose) return
    wasClose = close
    const tired = emotion === 'weary' || emotion === 'grief',
      wary = emotion === 'wary',
      joy = emotion === 'warm'
    const dt = t - lastTime
    lastTime = t
    const response = dt > 0 && dt < 0.2 && !pose?.preview ? 1 - exp(-dt * 11) : 1
    // At rest the upper lid covers a little of the iris. It drops further
    // when the eyes look down and lifts when they look up.
    const up = pose?.up || 0
    const rest = 0.018 + S.motion.lids * ownLid * (1 - 0.6 * max(0, up) / 0.6) + 0.42 * max(0, -up)
    narrow += (max(tired ? 0.31 : wary ? 0.18 : joy ? 0.135 : 0, rest) - narrow) * response
    browLift += ((tired ? 0.007 : wary ? -0.009 : joy ? 0.005 : 0) - browLift) * response
    expressionWeight += (smile - expressionWeight) * response
    const shut = close ? blink + (1 - blink) * narrow : 0
    const raise = close ? brow * 0.004 + browLift : 0
    const open = close ? speak * 0.013 : 0
    const grin = close ? expressionWeight * 0.007 : 0
    const showTeeth = open > 0.005
    if (showTeeth !== lastOpen) {
      for (const [i, k] of teeth.entries()) {
        if (showTeeth) color.setXYZ(k / 3, ...ivory)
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
    const inward = 0.3 * look.eyesIn.value
    for (const [k, x, y, side] of pupils) {
      uv.array[k] = x - glance + side * inward
      uv.array[k + 1] = y + down - 0.62 * up - 0.18 * raise * 60 - 0.16 * shut
    }
    uv.clearUpdateRanges()
    uv.addUpdateRange(pupils[0][0], pupils.at(-1)[0] + 2 - pupils[0][0])
    uv.needsUpdate = true
    hairMotion(t, stride, pose)
  }
}
