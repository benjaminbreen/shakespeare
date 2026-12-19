// St Helen's, Bishopsgate. See Church.md. The common wall line starts
// at (0, 0) on the west front. East is +X, south is +Z.
import { DoubleSide, MeshPhongMaterial } from 'three'
import { Frame, texture, mul } from '../places/craft.js'
import { rng } from '../motion.js'

const { PI, sin, cos, abs, floor, max, sqrt } = Math
const trim = 0xf4e3be,
  edge = 0xffefcf,
  worn = 0xcbba9e,
  dirt = 0x89765e,
  stone = 0xe3d8c5,
  shadow = 0x574940,
  iron = 0x332f2e,
  lead = 0x52616b
const sides = [-1, 1]

// Small, irregular stones in pale mortar. Vary the height of adjacent
// courses and split some blocks along a seam. Wrap at the ends of each row.
function* rubble() {
  const r = rng(1093)
  const map = texture(768, 768, (g, n) => {
    g.fillStyle = '#beb099'
    g.fillRect(0, 0, n, n)
    function lay(x, y, w, h) {
      const k = 3 + 4 * r()
      const points = [
        [k, 1],
        [w - k, 1],
        [w - 1, k],
        [w - 1, h - k],
        [w - k, h - 1],
        [k, h - 1],
        [1, h - k],
        [1, k],
      ]
      for (const p of points) {
        p[0] += 5 * r() - 2.5
        p[1] += 4 * r() - 2
      }
      const color = [
        '#aa9f90',
        '#b5ac9c',
        '#adb0a5',
        '#817f76',
        '#b4a18a',
        '#a7a190',
        '#9a948b',
        '#c6b8a6',
        '#cfbaa5',
      ][floor(r() * 9)]
      for (const left of [x, x + n]) {
        if (left >= n) continue
        g.beginPath()
        for (const p of points) g.lineTo(p[0] + left, p[1] + y)
        g.closePath()
        g.fillStyle = color
        g.fill()
        g.lineWidth = 1.25
        g.strokeStyle = '#48382796'
        g.stroke()
        const shade = g.createLinearGradient(0, y, 0, y + h)
        shade.addColorStop(0, '#fff9d997')
        shade.addColorStop(0.21, '#fff1e023')
        shade.addColorStop(0.79, '#63493517')
        shade.addColorStop(1, '#3422227b')
        g.fillStyle = shade
        g.fill()
      }
    }
    let y = 0
    while (y < n) {
      let h = 28 + 25 * r()
      if (n - y - h < 25) h = n - y
      const left = -15 - r() * 31
      let x = left
      while (x < n + left) {
        let w = 33 + 69 * r()
        if (n + left - x - w < 25) w = n + left - x
        if (h > 38 && r() < 0.3) {
          lay(x, y, w, 0.48 * h)
          lay(x, y + 0.48 * h, w, 0.52 * h)
        } else lay(x, y, w, h)
        x += w
      }
      y += h
    }
  })
  yield
  // Evaluate the lime wash in thin strips. Its repeating terms have a
  // whole number of cycles across each row, so they can share a table.
  const g = map.image.getContext('2d'), n = map.image.width
  const image = g.getImageData(0, 0, n, n), data = image.data
  const wave = new Float64Array(n), chalk = new Float64Array(n)
  const grain = new Float64Array(n), mortar = new Float64Array(n)
  for (let col = 0; col < n; col++) {
    const x = (col * 2 * PI) / n
    wave[col] = sin(x)
    chalk[col] = sin(1.6 * sin(4 * x))
    grain[col] = cos(1.6 * sin(4 * x))
    mortar[col] = cos(x)
  }
  for (let row = 0, i = 0; row < n; row++) {
    if (row % 32 === 0) yield
    const y = (row * 2 * PI) / n
    const a = sin(y * 3), b = cos(y * 3)
    const c = sin(0.6 * cos(y * 11)), d = cos(0.6 * cos(y * 11))
    for (let col = 0; col < n; col++, i += 4) {
      const x5 = (col * 5) % n
      const wash =
        0.49 * (a * grain[col] + b * chalk[col]) +
        0.43 * (wave[x5] * d + mortar[x5] * c) +
        wave[(18 * row + 21 * col) % n] * 0.08
      const lime = max(0, wash - 0.28)
      const grit = (r() - 0.5) * 26 + 4 * mortar[(132 * col + 111 * row) % n]
      for (let j = 0; j < 3; j++) data[i + j] += (220 - data[i + j]) * lime + grit
    }
  }
  g.putImageData(image, 0, 0)
  return new MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.032,
    side: DoubleSide,
    vertexColors: true,
    specular: 0x11100f,
  })
}

// The moulding profile is a run of offsets from the opening, each paired
// with a depth from the wall. Use the same section for the straight jambs.
function mould(b, x, y, r, h, profile, round = false, n = 9) {
  function point(s, t, d, z) {
    const a = (t * PI) / 2
    return [
      x + s * (r + d) * (round ? cos(a) : 1 - t * t),
      y + (h + d) * (round ? sin(a) : t * (1.32 - 0.32 * t)),
      z,
    ]
  }
  for (const s of sides) {
    for (let j = 1; j < profile.length; j++) {
      const [a, z] = profile[j - 1],
        [e, u, c] = profile[j]
      for (let i = 0; i < n; i++) {
        const p = point(s, i / n, a, z),
          q = point(s, (i + 1) / n, a, z)
        const v = point(s, i / n, e, u),
          w = point(s, (i + 1) / n, e, u)
        b.face(p, q, w, v, i % 3 === 1 ? mul(c, 0.9) : c, 'base')
      }
    }
  }
}
function surround(b, x, y0, y, r, h, profile, round = false) {
  mould(b, x, y, r, h, profile, round)
  for (const s of sides) {
    for (let i = 1; i < profile.length; i++) {
      const [a, z] = profile[i - 1],
        [e, u, c] = profile[i]
      b.wall([x + s * (r + a), z], [x + s * (r + e), u], y0, y, c, 'base', [0.79, 0.79, 1, 1])
    }
  }
}
const reveal = [
  [0, 0.022],
  [0.054, 0.126, shadow],
  [0.13, 0.169, worn],
  [0.178, 0.198, edge],
  [0.224, 0.123, trim],
  [0.286, 0.144, trim],
  [0.286, -0.012, worn],
]
const drip = [
  [0.25, 0.146],
  [0.275, 0.223, shadow],
  [0.342, 0.245, trim],
  [0.394, 0.159, edge],
  [0.394, -0.009, dirt],
]

function windowBay(b, x, y, w, h, lights, blind = false) {
  const r = w / 2,
    pitch = w / lights,
    top = w * 0.348,
    spring = y + h - top
  const head = (v) => {
    const t = sqrt(max(0, 1 - abs(v) / r))
    return spring + top * t * (1.32 - 0.32 * t)
  }
  const skin = blind ? 'stone' : 'glass'
  const glass = blind ? 0xcfc1af : 0x809fa6
  // Unroll the leaded quarries straight up through the pointed head, so
  // successive pieces share one lattice rather than restarting at each rib.
  const count = blind ? 8 : lights * 4
  for (let i = 0; i < count; i++) {
    const point = (u) => r * (u * u - 1)
    const edgeAt = (j) => (j < count / 2 ? point((j * 2) / count) : -point(((count - j) * 2) / count))
    const a = edgeAt(i),
      e = edgeAt(i + 1)
    const bottom = blind ? 0.88 : 0.74 + 0.13 * sin((i * PI) / 2)
    b.face(
      [x + a, y, 0.026],
      [x + e, y, 0.026],
      [x + e, head(e), 0.026],
      [x + a, head(a), 0.026],
      glass,
      skin,
      [1, 1],
      [bottom, bottom, 0.84, 0.84],
    )
    const uv = b.bins.get(skin).uv
    const offset = uv.length - 8
    const u0 = (a + r) / 1.1,
      u1 = (e + r) / 1.1
    uv[offset] = uv[offset + 6] = u0
    uv[offset + 2] = uv[offset + 4] = u1
    uv[offset + 5] = (head(e) - y) / 1.34
    uv[offset + 7] = (head(a) - y) / 1.34
  }
  surround(b, x, y, spring, r, top, reveal)
  mould(b, x, spring, r, top, drip)
  b.box(x, y - 0.097, 0.109, w + 0.69, 0.19, 0.37, trim, [-0.14, 0, 0])
  b.box(x, y - 0.24, 0.055, w + 0.51, 0.095, 0.22, dirt)
  for (const s of sides) b.box(x + s * (r + 0.31), spring, 0.126, 0.22, 0.27, 0.32, worn, null, 'stone')
  if (blind) return
  const small = [
    [0, 0.061],
    [0.029, 0.135, worn],
    [0.069, 0.179, edge],
    [0.069, 0.041, dirt],
  ]
  for (let i = 0; i < lights; i++) {
    const a = -r + pitch * i,
      m = x + a + pitch * 0.5
    const jamb = head(a) - 0.01
    if (i) {
      b.box(x + a, (jamb + y) * 0.5, 0.086, 0.154, jamb - y, 0.124, worn)
      b.box(x + a, (jamb + y) * 0.5, 0.16, 0.079, jamb - y, 0.071, edge)
      b.box(x + a, y + 0.151, 0.117, 0.193, 0.298, 0.21, trim)
    }
    const height = pitch * 0.415
    const base = spring - 0.106
    mould(b, m, base, pitch * 0.426, height, small, false, 5)
    if (lights > 2) {
      // Thin paired panels above each light.
      const high = head(m - x) - 0.022
      b.box(m, (base + height + high) * 0.5, 0.105, 0.068, high - base - height + 0.032, 0.099, trim)
    }
    const barCount = floor((base - y) / 0.78)
    for (let j = 1; j <= barCount; j++) {
      const level = y + j * ((spring - y) / (barCount + 1))
      b.box(m, level, 0.053, pitch, 0.022, 0.024, iron)
    }
    if ((i + lights) % 3 === 0) continue
    const colour = i % 3 === 1 ? 0xaf643c : 0x6b3031
    b.box(m, spring - 0.325, 0.072, 0.186, 0.186, 0.017, colour, [0, 0, PI * 0.25])
    b.box(m, spring - 0.325, 0.088, 0.092, 0.092, 0.018, 0xd6b254, [0, 0, PI * 0.25], 'metal')
  }
}

// Doors are closed, with two leaves of vertical oak boarding. The carved
// seventeenth-century case and the clock turret are deliberately absent.
function door(b, x, r, spring, rise, round = false) {
  const cap = (v) => {
    const u = abs(v) / r
    const t = sqrt(max(0, 1 - u))
    return spring + rise * (round ? sqrt(max(0, 1 - u * u)) : t * (1.32 - 0.32 * t))
  }
  b.box(x, 0.045, 0.31, 2 * r + 0.93, 0.1, 0.91, worn, null, 'stone')
  b.box(x, 0.117, 0.165, 2 * r + 0.51, 0.072, 0.53, trim, null, 'stone')
  const outer = [
    [0, 0.039],
    [0.087, 0.163, shadow],
    [0.139, 0.212, worn],
    [0.171, 0.237, edge],
    [0.202, 0.177, worn],
    [0.237, 0.133, dirt],
    [0.279, 0.161, trim],
    [0.32, 0.207, trim],
    [0.364, 0.126, edge],
    [0.364, -0.019, worn],
  ]
  surround(b, x, 0.12, spring, r, rise, outer, round)
  mould(
    b,
    x,
    spring,
    r,
    rise,
    [
      [0.302, 0.21],
      [0.342, 0.28, dirt],
      [0.42, 0.324, edge],
      [0.479, 0.168, trim],
      [0.479, -0.014, worn],
    ],
    round,
  )
  b.wall([x - r, 0.021], [x + r, 0.021], 0.107, spring, 0x231a1c, 'base')
  for (let i = 0; i < 12; i++) {
    const a = ((i - 6) * r) / 6,
      e = ((i - 5) * r) / 6
    const oak = [0x955c33, 0x834627, 0x955433, 0x9a613b][i % 4]
    b.face(
      [x + a, 0.121, 0.031],
      [x + e, 0.121, 0.031],
      [x + e, cap(e), 0.031],
      [x + a, cap(a), 0.031],
      oak,
      'wood',
      [0.43, 2.53],
      [0.57, 0.57, 0.98, 0.98],
    )
    if (i) b.box(x + a, cap(a) * 0.5 + 0.07, 0.05, i === 6 ? 0.049 : 0.012, cap(a) - 0.14, 0.029, 0x422319)
  }
  for (const s of sides) {
    b.box(x + s * (r + 0.24), 0.29, 0.128, 0.39, 0.322, 0.31, worn, null, 'stone')
    b.box(x + s * (r + 0.24), 0.464, 0.158, 0.42, 0.075, 0.352, trim)
    b.box(x + s * (r + 0.24), spring, 0.149, 0.451, 0.122, 0.393, trim)
    b.box(x + s * (r + 0.35), spring - 0.105, 0.171, 0.21, 0.159, 0.23, dirt)
    for (const level of [0.465, 1.485, spring - 0.11]) {
      b.box(x + s * r * 0.657, level, 0.077, 0.7 * r, 0.076, 0.052, iron, null, 'metal')
      b.box(x + s * r * 0.31, level, 0.084, 0.12, 0.12, 0.046, iron, [0, 0, PI / 4], 'metal')
      for (let j = 0; j < 4; j++)
        b.cyl(
          x + s * r * (0.327 + j * 0.19),
          level,
          0.12,
          0.018,
          0.023,
          0.033,
          0x917145,
          6,
          [PI / 2, 0, 0],
          'metal',
        )
    }
  }
  b.box(x - 0.17, 1.031, 0.069, 0.23, 0.26, 0.053, iron, [0, 0, PI / 4], 'metal')
  b.cyl(x - 0.17, 1.077, 0.12, 0.05, 0.06, 0.074, 0xb18a4a, 7, [PI / 2, 0, 0], 'metal')
  const ring = (i) => [x - 0.17 + 0.081 * cos((i * PI) / 5), 0.989 + 0.081 * sin((i * PI) / 5), 0.162]
  for (let i = 0; i < 10; i++) b.rod(ring(i), ring(i + 1), 0.016, 0x98743b, 5)
}

function buttress(b, x, h, w = 0.645) {
  let y = 0
  for (const [portion, width, depth] of [
    [0.31, 1.14, 0.74],
    [0.38, 0.98, 0.55],
    [0.31, 0.82, 0.37],
  ]) {
    const rise = h * portion
    b.box(x, y + rise / 2, depth * 0.47, w * width, rise, depth, stone, null, 'stone')
    y += rise
    b.box(x, y - 0.176, depth * 0.49, w * width + 0.075, 0.096, depth + 0.102, dirt)
    b.box(x, y - 0.107, depth * 0.49, w * width + 0.106, 0.077, depth + 0.136, edge)
    b.box(x, y + 0.056, depth * 0.49, w * width + 0.047, 0.149, depth * 1.18, trim, [0.42, 0, 0])
  }
}
function baseCourse(b, span, doorX, r = 1.3) {
  for (const [start, end] of doorX == null
    ? [[0, span]]
    : [
        [0, doorX - r],
        [doorX + r, span],
      ]) {
    const mid = 0.5 * (start + end),
      d = end - start
    b.box(mid, 0.295, 0.053, d, 0.59, 0.17, 0xb5b09f, null, 'stone')
    b.box(mid, 0.637, 0.074, d, 0.122, 0.224, worn, [0.25, 0, 0])
  }
}
function elevation(b, w, h, crenels) {
  b.wall([0, 0], [w, 0], 0, h, 0xffffff, 'rubble', [0.65, 0.65, 1.08, 1.08], [w / 3.47, h / 3.47])
  b.box(w * 0.5, h - 0.54, 0.04, w, 0.174, 0.199, dirt, null, 'stone')
  b.box(w * 0.5, h - 0.456, 0.078, w, 0.084, 0.235, edge)
  b.box(w * 0.5, h - 0.208, 0.03, w, 0.41, 0.17, stone, null, 'stone')
  b.box(w * 0.5, h, 0.061, w, 0.102, 0.231, trim)
  for (let i = 0; i < crenels; i++) {
    const mid = (w * (i + 0.5)) / crenels,
      W = (w * 0.55) / crenels
    b.box(mid, h + 0.248, -0.046, W, 0.42, 0.332, stone, null, 'stone')
    b.box(mid, h + 0.475, -0.046, W + 0.051, 0.078, 0.394, trim)
  }
  for (const s of sides) {
    for (let i = 0; i * 0.41 < h - 0.86; i++) {
      const width = i % 2 ? 0.424 : 0.291
      b.box(
        s < 0 ? width / 2 : w - width / 2,
        0.26 + i * 0.41,
        0.007,
        width,
        0.39,
        0.065,
        i % 3 ? stone : worn,
        null,
        'stone',
      )
    }
  }
}

// The lead rolls run down each shallow slope from ridge to gutter.
function leadRoof(b, span, length, h, rise) {
  const y = h - 0.22
  for (const s of sides) {
    const x = span * (1 + s) * 0.5
    const slope = (z) => [x, y, z],
      peak = (z) => [span * 0.5, y + rise, z]
    b.face(slope(0), peak(0), peak(-length), slope(-length), lead, 'metal')
    for (let i = 1; i < length / 0.91; i++) {
      const z = -i * 0.91
      b.beam(slope(z), peak(z), 0.047, 0.034, 0x77848b, 'metal')
    }
    for (const z of [0, -length]) {
      const q = [span * 0.5, y, z]
      b.face(q, peak(z), slope(z), slope(z), stone, 'stone', [0.7, 1.7])
      b.beam(slope(z), peak(z), 0.176, 0.381, trim, 'base')
    }
  }
  b.box(span / 2, y + rise, -length / 2, 0.127, 0.097, length, 0x8b9796, null, 'metal')
}

// Semi-octagonal casing for the circular stair documented at the south
// end of the arcade between the transept and the two former chapels.
function stair(b, x, h) {
  const R = 0.865
  const point = (i, r) => [x + r * cos((i * PI) / 4), r * sin((i * PI) / 4)]
  for (let i = 0; i < 4; i++) {
    const p = point(i + 1, R),
      q = point(i, R)
    b.wall(p, q, 0.03, h, 0xe1d4b9, 'stone', [0.73, 0.73, 1, 1])
    b.along(p, q, 0, (w) => {
      for (const [y, d, col] of [
        [0.62, 0.129, worn],
        [h - 0.18, 0.108, worn],
        [h, 0.154, trim],
      ]) {
        b.box(0, y, 0, w + 0.078, d, 0.154, col)
      }
      for (const [y, side] of [
        [1.5, 1],
        [4.4, 3],
        [7.3, 2],
      ]) {
        if (i !== side) continue
        b.box(0, y, 0.019, 0.173, 0.682, 0.039, shadow)
        for (const k of sides) b.box(0.122 * k, y, 0.041, 0.061, 0.737, 0.1, trim)
        b.box(0, y - 0.366, 0.039, 0.369, 0.079, 0.126, trim)
        b.box(0, y + 0.366, 0.039, 0.355, 0.081, 0.116, trim)
      }
    })
  }
  b.cyl(x, h + 0.207, 0, 0.04, R + 0.065, 0.398, lead, 8, null, 'metal')
}
function squint(b, x, y) {
  b.box(x, y, 0.026, 0.203, 0.393, 0.066, 0x342e29)
  for (const side of sides) {
    b.box(x + 0.163 * side, y, 0.026, 0.124, 0.492, 0.124, worn, null, 'stone')
    b.box(x, y + 0.239 * side, 0.032, 0.472, 0.103, 0.154, trim)
  }
}

// The vestry specified a wall-supported clock house in 1568. Its dial,
// colours and location on this particular corner are a reconstruction.
function clock(b) {
  const oak = 0x694225,
    gold = 0xf2c46a,
    brass = 0xb38a42,
    dark = 0x192f41
  b.box(0, 0, 0.325, 1.56, 1.59, 0.57, oak, null, 'wood')
  b.box(0, 0, 0.621, 1.672, 1.648, 0.184, iron, null, 'wood')
  b.box(0, 0, 0.705, 1.607, 1.59, 0.077, 0x762f21)
  b.box(0, -0.851, 0.419, 1.827, 0.113, 0.914, oak, null, 'wood')
  b.box(0, 0.854, 0.421, 1.922, 0.122, 1.071, lead, [0.25, 0, 0], 'metal')
  for (const s of sides) {
    b.beam([s * 0.57, -1.515, 0.02], [s * 0.57, -0.883, 0.723], 0.128, 0.121, oak)
    for (const t of sides)
      b.box(s * 0.671, t * 0.664, 0.749, 0.131, 0.131, 0.073, gold, [0, 0, PI / 4], 'metal')
  }
  const circle = (r, d, z, c) => b.cyl(0, 0, z, r, r, d, c, 36, [PI / 2, 0, 0])
  circle(0.771, 0.065, 0.765, brass)
  circle(0.742, 0.023, 0.808, dark)
  circle(0.521, 0.033, 0.811, gold)
  circle(0.487, 0.015, 0.833, dark)
  const roman = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  for (const [i, num] of roman.entries()) {
    const theta = (i * PI) / 6
    const point = (x, y, z) => [x * cos(theta) + y * sin(theta), -x * sin(theta) + y * cos(theta), z]
    let cursor = -0.5 * Array.from(num).reduce((sum, v) => sum + (v === 'I' ? 0.043 : 0.094), 0)
    for (const letter of num) {
      const width = letter === 'I' ? 0.043 : 0.094
      const line = (low, high) => {
        b.face(
          point(low - 0.009, 0.546, 0.835),
          point(low + 0.009, 0.546, 0.835),
          point(high + 0.009, 0.697, 0.835),
          point(high - 0.009, 0.697, 0.835),
          gold,
          'base',
        )
      }
      const mid = cursor + width / 2
      if (letter === 'I') line(mid, mid)
      else for (const s of sides) line(letter === 'V' ? mid : mid - 0.035 * s, mid + 0.035 * s)
      cursor += width
    }
    b.box(...point(0, 0.435, 0.854), 0.034, 0.057, 0.022, brass, [0, 0, -theta])
  }
  // The time-of-day presets change the light. The hand stays at half
  // past two, an illustrative afternoon hour.
  const angle = PI / 12
  b.box(0.187 * cos(angle), 0.187 * sin(angle), 0.891, 0.769, 0.055, 0.043, gold, [0, 0, angle], 'metal')
  b.box(
    0.405 * cos(angle),
    0.405 * sin(angle),
    0.891,
    0.123,
    0.123,
    0.047,
    gold,
    [0, 0, angle + PI / 4],
    'metal',
  )
  circle(0.099, 0.048, 0.927, brass)
  circle(0.065, 0.035, 0.964, gold)
}

export function* church({ root, block }) {
  const b = new Frame(root)
  b.material('rubble', yield* rubble())
  const len = 39,
    parish = 8.6,
    nuns = 9.5,
    width = parish + nuns,
    height = 10.24
  const transept = 24.4,
    end = 18.45,
    breadth = len - transept,
    projection = end - parish
  block(len * 0.5, (parish - nuns) * 0.5, len, width)
  block((transept + len) * 0.5, (end + parish) * 0.5, breadth, projection)
  yield
  b.local(0, 0, -nuns, -PI / 2, () => {
    elevation(b, width, height, 14)
    b.local(width - 0.768, 7.552, 0, 0, () => clock(b))
    let offset = 0
    for (const span of [nuns, parish]) {
      b.local(offset, 0, 0, 0, () => {
        const north = span === nuns
        const mid = north ? 5.28 : 4.3,
          r = north ? 0.845 : 0.95
        leadRoof(b, span, len, height, 1.19)
        baseCourse(b, span, mid, r + 0.25)
        door(b, mid, r, north ? 1.964 : 2.065, north ? 0.635 : 0.92)
        windowBay(b, mid, 3.882, north ? 4.51 : 4.167, 5.335, 5)
      })
      offset += span
    }
    for (const x of [0.346, nuns, width - 0.35]) {
      buttress(b, x, 9.066)
      block(-0.366, x - nuns, 0.79, 0.79)
    }
  })
  yield
  b.local(0, 0, parish, 0, () => {
    elevation(b, transept, height, 18)
    baseCourse(b, transept, 12.2, 1.17)
    for (const x of [4.54, 12.2, 19.86]) windowBay(b, x, 3.764, 3.245, 5.35, 3)
    door(b, 12.2, 0.842, 1.924, 0.806, true)
    for (const x of [0.36, 8.37, 16.03]) {
      buttress(b, x, 8.864)
      block(x, parish + 0.357, 0.8, 0.783)
    }
  })
  yield
  b.local(len, 0, parish, PI / 2, () => {
    elevation(b, width, height, 14)
    baseCourse(b, width)
    for (const x of [parish * 0.5, parish + nuns * 0.5]) windowBay(b, x, 2.64, 4.129, 6.566, 5)
    buttress(b, parish, 9)
    block(len + 0.369, 0, 0.783, 0.79)
  })
  yield
  b.local(len, 0, -nuns, PI, () => {
    elevation(b, len, height, 0)
    baseCourse(b, len)
    // Vary the sill height to clear the former cloister.
    for (const [i, x] of [4.3, 11.4, 18.24, 33.47].entries())
      windowBay(b, x, i === 3 ? 4.961 : 5.696, 2.218, i === 3 ? 4.015 : 3.343, 2)
  })

  // The south transept and the chapels immediately east of it.
  const low = 8.77
  yield
  b.local(transept, 0, end, 0, () => {
    elevation(b, breadth, low, 11)
    baseCourse(b, breadth)
    leadRoof(b, breadth, projection, low, 1.192)
    windowBay(b, 3.48, 2.675, 3.088, 5.063, 3)
    for (const x of [8.88, 12.48]) windowBay(b, x, 2.163, 2.224, 4.93, 2)
    stair(b, 6.693, low + 0.75)
    block(transept + 6.693, end + 0.423, 1.727, 0.87)
    for (const x of [0.325, breadth - 0.354]) {
      buttress(b, x, 7.877)
      block(transept + x, end + 0.357, 0.795, 0.792)
    }
  })
  yield
  b.local(transept, 0, parish, -PI / 2, () => {
    elevation(b, projection, low, 7)
    baseCourse(b, projection)
    for (const x of [4.329, 7.526]) windowBay(b, x, 2.641, 1.168, 4.451, 1, true)
    for (const level of [1.489, 4.41]) squint(b, 1.329, level)
  })
  yield
  b.local(len, 0, end, PI / 2, () => {
    elevation(b, projection, low, 7)
    baseCourse(b, projection)
    for (const x of [2.49, 7.36]) windowBay(b, x, 2.26, 2.42, 4.84, 2)
  })
  yield
  b.complete()
}
