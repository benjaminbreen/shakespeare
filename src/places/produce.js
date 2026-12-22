import { raw } from '../players/geometry.js'

// Rings for the equator, shoulder and crown of each fruit. Width is one
// diameter. A single mesh for each shape is stamped into the stall batch.
const { sin, cos, PI, min, max } = Math
function fruit(bottom, sections, crown) {
  const pos = [0, bottom, 0], index = [], tints = [0.42, 0.26, 0.22]
  const n = 10
  const point = (i, j) => 1 + j * n + (i % n)
  for (let j = 0; j < sections.length; j++) {
    const [y, radius, lean, light] = sections[j]
    for (let i = 0; i < n; i++) {
      const a = 2 * PI * i / n
      const r = radius * (1 + 0.052 * sin(a * 3.0 + y))
      pos.push(lean + r * sin(a), y + 0.018 * sin(3 * a + 0.7), r * cos(a))
      // A warm cheek and a patch of green where the light falls away.
      const blush = max(0, cos(a - 0.74))
      tints.push(light * (1.12 - 0.29 * blush), light * (0.64 + 1.48 * blush), light * (0.89 - 0.43 * blush))
      const u = point(i, j), v = point(i + 1, j)
      if (j === 0) index.push(u, 0, v)
      else index.push(u - n, v - n, v, u - n, v, u)
    }
  }
  const tip = pos.length / 3, j = sections.length - 1
  pos.push(sections[j][2], crown, 0)
  tints.push(0.37, 0.33, 0.18)
  for (let i = 0; i < n; i++) index.push(point(i, j), point(i + 1, j), tip)
  return { mesh: raw(pos, new Float32Array(2 * pos.length / 3), index), tints }
}
const apple = fruit(-0.404, [
  [-0.364, 0.263, 0.008, 0.54], [-0.215, 0.403, 0.004, 0.76], [0.02, 0.5, 0, 0.98], [0.255, 0.465, -0.012, 1.27],
  [0.405, 0.305, -0.018, 1.46], [0.415, 0.13, -0.02, 1.2],
], 0.32)
const pear = fruit(-0.462, [
  [-0.37, 0.352, 0, 0.59], [-0.114, 0.49, 0, 0.81], [0.16, 0.44, 0.005, 1.11],
  [0.536, 0.236, 0.047, 1.42], [0.727, 0.139, 0.111, 1.53],
], 0.731)

// A turnip: a flattened globe on a tapering tail, white below and reddened
// where its shoulder stood out of the ground, under a tuft of strap leaves.
function turnip() {
  const pos = [], index = [], tints = []
  const white = [1, 0.98, 0.9], red = [0.62, 0.2, 0.3], soil = [0.5, 0.4, 0.28], green = [0.17, 0.33, 0.08]
  const rows = [
    [-0.86, 0.006, soil], [-0.62, 0.035, soil], [-0.46, 0.1, white], [-0.36, 0.27, white], [-0.18, 0.44, white],
    [0.02, 0.5, white], [0.17, 0.465, red], [0.29, 0.34, red], [0.35, 0.16, red], [0.36, 0.05, green],
  ]
  const n = 12
  rows.forEach(([h, r, c], j) => {
    const lean = j < 3 ? 0.07 * (3 - j) : 0
    for (let i = 0; i < n; i++) {
      const a = 2 * PI * i / n, uneven = 1 + 0.035 * sin(2 * a + 1) + 0.02 * sin(5 * a + j)
      pos.push(r * uneven * sin(a) + lean, h, r * uneven * cos(a))
      // The red runs down in streaks and stops short on one side.
      const bare = j === 6 ? 0.5 + 0.4 * sin(3 * a + 0.5) : 0
      for (let k = 0; k < 3; k++) tints.push(c[k] + (white[k] - c[k]) * bare)
      if (!j) continue
      const q = (u, v) => v * n + u % n
      index.push(q(i, j - 1), q(i + 1, j - 1), q(i + 1, j), q(i, j - 1), q(i + 1, j), q(i, j))
    }
  })
  // Leaves cut short for market, each a stalk that widens and droops.
  for (let k = 0; k < 6; k++) {
    const a = k * 2.4, long = 0.72 + 0.22 * sin(k * 3.7), first = pos.length / 3
    for (let j = 0; j <= 4; j++) {
      const t = j / 4, out = 0.04 + long * (0.32 * t + 0.42 * t * t), up = 0.34 + long * (1.05 * t - 0.42 * t * t)
      const w = [0.025, 0.03, 0.1, 0.15, 0.02][j] * (1 + 0.2 * sin(k + j))
      for (const s of [-1, 0, 1]) {
        pos.push(out * sin(a) + s * w * cos(a), up - Math.abs(s) * -0.04 * t, out * cos(a) - s * w * sin(a))
        const light = 0.7 + 0.5 * t + (s ? 0 : 0.45)
        for (let q = 0; q < 3; q++) tints.push(green[q] * light * (t < 0.3 ? 2 : 1))
      }
      if (!j) continue
      const p = first + j * 3
      for (const i of [0, 1]) index.push(p - 3 + i, p - 2 + i, p + 1 + i, p - 3 + i, p + 1 + i, p + i)
    }
  }
  return { mesh: raw(pos, new Float32Array(2 * pos.length / 3), index), tints }
}
const root = turnip()
export function turnips(b, x, y, z, size, color, angle, lean) {
  b.add(root.mesh, x, y, z, size, size, size, color, [lean, angle, 0])
  const c = b.bins.get('base').color
  for (let i = 0, k = c.length - root.tints.length; i < root.tints.length; i++, k++) c[k] *= root.tints[i]
}

// A colewort: a tight head in seven loose leaves, each cupped round it with
// a pale rib and a frilled, rolled edge.
function colewort() {
  const pos = [], index = [], tints = []
  const head = [[-0.3, 0.2], [-0.12, 0.4], [0.12, 0.44], [0.32, 0.3], [0.41, 0.08]]
  const n = 9
  for (let j = 0; j < head.length; j++)
    for (let i = 0; i < n; i++) {
      const a = 2 * PI * i / n + 0.35 * j, [h, r] = head[j]
      pos.push(r * sin(a), h, r * cos(a))
      const vein = 1 + 0.1 * sin(3 * a), light = 0.75 + 0.55 * j / 4
      tints.push(1.13 * light * vein, 1.12 * light, 0.95 * light * vein)
      if (!j) continue
      const at = (u, v) => v * n + u % n
      index.push(at(i, j - 1), at(i + 1, j - 1), at(i + 1, j), at(i, j - 1), at(i + 1, j), at(i, j))
    }
  const across = 4, up = 4
  for (let k = 0; k < 7; k++) {
    const turn = k * 2.4, low = 0.012 * k, first = pos.length / 3
    for (let j = 0; j <= up; j++)
      for (let i = 0; i <= across; i++) {
        const t = j / up, w = 2 * i / across - 1
        const a = turn + w * (0.34 + 0.36 * sin(PI * min(1, 0.22 + 0.62 * t)))
        // The leaf leaves the stalk, swells round the head and rolls out.
        const edge = max(0, t - 0.62) / 0.38, frill = sin(w * 9 + k) * (0.35 * w * w + edge)
        const r = 0.24 + 0.36 * sin(PI * min(0.62, 0.12 + 0.55 * t)) + 0.13 * edge * edge + 0.035 * frill - 0.012 * k
        pos.push(r * sin(a), -0.34 + low + 0.79 * t - 0.12 * w * w * t - 0.06 * edge * edge + 0.03 * frill, r * cos(a))
        const rib = Math.exp(-w * w * 14) * (1 - 0.7 * t)
        const light = 0.42 + 0.62 * t + 0.1 * sin(k * 2.1)
        tints.push(light * (0.86 + 0.9 * rib), light * (1 + 0.5 * rib), light * (0.8 + 0.9 * rib))
        if (!i || !j) continue
        const q = first + j * (across + 1) + i, p = q - 1, u = q - across - 1, v = u - 1
        index.push(v, u, q, v, q, p)
      }
  }
  return { mesh: raw(pos, new Float32Array(2 * pos.length / 3), index), tints }
}
const cabbage = colewort()
export function cole(b, x, y, z, size, color, angle, lean = 0) {
  b.add(cabbage.mesh, x, y, z, size, size, size, color, [lean, angle, 0])
  const c = b.bins.get('base').color
  for (let i = 0, k = c.length - cabbage.tints.length; i < cabbage.tints.length; i++, k++) c[k] *= cabbage.tints[i]
}

export function orchard(b, x, y, z, size, color, long, angle, leaf = false) {
  const { mesh, tints } = long ? pear : apple
  const lean = (long ? 0.57 : 0.33) * sin(angle * 8.15 + z * 31)
  b.add(mesh, x, y, z, size, size, size, color, [0, angle, lean])
  const c = b.bins.get('base').color
  const s = long ? 0.39 : 1
  for (let i = 0, k = c.length - tints.length; i < tints.length; i++, k++)
    c[k] *= min(1.82, 1 + s * (tints[i] - 1))
  const u = cos(angle) * size, v = -sin(angle) * size
  const a = long ? 0.695 : 0.314, d = long ? 0.104 : -0.018
  const along = d * cos(lean) - a * sin(lean)
  const x0 = x + along * u, z0 = z + along * v
  const h = y + (a * cos(lean) + d * sin(lean)) * size
  const q = 0.084 - 0.24 * sin(lean)
  const tip = [x0 + q * u, h + 0.24 * size * cos(lean), z0 + q * v]
  b.rod([x0, h - 0.021 * size, z0], tip, 0.03 * size, 0x644121, 3, 0.021 * size)
  if (leaf) {
    const blade = (f, d, drop) => [tip[0] + u * f - d * v, tip[1] - drop * size, tip[2] + v * f + d * u]
    b.face(blade(0, 0, 0.04), blade(0.25, -0.128, -0.04), blade(0.55, 0, 0.176), blade(0.28, 0.095, 0.116),
      0x789647, 'base', null, [0.36, 1.31, 0.83, 0.53])
  }
}

// A fish lies on its side. The back is dark, the belly almost white.
// The same sections can hang from a line with a smoked, amber skin.
function catchShape() {
  const pos = [], index = [], fresh = [], smoked = []
  const profiles = [
    [-0.212, 0.014, 0.008], [-0.15, 0.021, 0.013], [-0.062, 0.049, 0.028],
    [0.042, 0.071, 0.041], [0.137, 0.066, 0.042], [0.205, 0.046, 0.034], [0.264, 0.006, 0.005],
  ]
  const n = 10
  for (let j = 0; j < profiles.length; j++) {
    const [z, w, h] = profiles[j]
    for (let k = 0; k < n; k++) {
      const angle = 2 * PI * k / n, a = sin(angle)
      const i = j * n + k, next = j * n + (k + 1) % n
      pos.push(w * a, h * cos(angle), z)
      const light = 0.83 + 0.17 * cos(angle) + 0.03 * sin(k * 2 + j * 3)
      const cold = a < -0.45 ? [0.047, 0.143, 0.164] : a < 0.21 ? [0.296, 0.533, 0.541] : [0.861, 0.854, 0.716]
      const warm = a < -0.45 ? [0.201, 0.065, 0.023] : a < 0.21 ? [0.565, 0.227, 0.069] : [0.86, 0.535, 0.251]
      for (let t = 0; t < 3; t++) {
        fresh.push(cold[t] * light)
        smoked.push(warm[t] * light)
      }
      if (j) index.push(i - n, i, next, i - n, next, next - n)
    }
  }
  return { mesh: raw(pos, new Float32Array(2 * pos.length / 3), index), fresh, smoked }
}
const catchModel = catchShape()

export function fish(b, smoked = false) {
  const ink = smoked ? 0x803e20 : 0x345257
  const gleam = smoked ? 0xfbc47b : 0xd1e5e0
  b.add(catchModel.mesh, 0, 0, 0, 1, 1, 1, 0xffffff)
  const rgb = b.bins.get('base').color, dye = smoked ? catchModel.smoked : catchModel.fresh
  for (let i = 0, k = rgb.length - dye.length; i < dye.length; i++) rgb[k++] *= dye[i]
  for (const s of [-1, 1]) {
    b.face([-s * 0.001, 0.001, -0.156], [s * 0.017, 0.006, -0.175],
      [s * 0.067, 0.013, -0.271], [0, 0.003, -0.224], ink, 'base', null, [0.63, 1.31, 1.08, 0.56])
    b.face([s * 0.045, 0.031, 0.126], [s * 0.059, 0.024, 0.083],
      [s * 0.098, 0.034, 0.026], [s * 0.054, 0.036, 0.066], ink, 'base')
  }
  for (let i = 0; i < 6; i++) {
    const z = 0.114 - 0.031 * i, w = 0.011 + 0.004 * sin(i)
    const y = 0.044 + 0.004 * sin(0.8 * i + 0.96) - 0.009 * (i / 5) ** 2
    b.face([-w, y, z], [w * 0.2, y, z + 0.008], [2 * w, y - 0.006, z - 0.012],
      [w * 0.2, y, z], gleam, 'base', null, [0.27, 1.28, 0.56, 0.65])
  }
  b.oval(-0.007, 0.035, 0.19, 0.034, 0.009, 0.034, gleam)
  b.oval(-0.007, 0.038, 0.19, 0.021, 0.008, 0.021, 0x251e18)
}

// One dry leaf: heart-shaped, folded along the rib, its tip curled down.
// The stalk is at the origin and the tip lies along z.
const withered = (() => {
  const pos = [
    0, 0, 0, 0, -0.03, 0.42, 0, -0.26, 1,
    -0.3, 0.13, 0.1, -0.44, 0.15, 0.36, -0.25, 0.0, 0.7,
    0.3, 0.13, 0.1, 0.44, 0.19, 0.36, 0.25, -0.05, 0.7,
  ]
  const face = [0, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2, 1, 0, 1, 6, 6, 1, 7, 7, 1, 8, 8, 1, 2]
  const back = []
  for (let i = 0; i < face.length; i += 3) back.push(face[i] + 9, face[i + 2] + 9, face[i + 1] + 9)
  return raw([...pos, ...pos], new Float32Array(36), [...face, ...back])
})()
export function dryLeaf(b, x, y, z, size, color, turn) {
  b.add(withered, x, y, z, size, size, size, color, turn)
}
