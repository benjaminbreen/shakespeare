// Hens and geese, built like the river birds (plumage.js): one surface from
// the tail to the bill, and single feathers for the wings and tail. Their
// bones are in the herd's one mesh. livestock.js moves them; birdPose bends
// them.
import * as T from 'three'

import { Skin, sweep, hug, patch, feather, bead, lay, mix, chance, smooth, lerp } from './plumage.js'
import { henNear, gooseNear } from './fowl.js'

const { sin, cos, PI, max, min, abs, floor } = Math
const sides = [-1, 1]

// Tie a bird's surface to bones: the body, the neck in one or two parts, the
// head and the parts that move whole (a point's `part` picks one from
// `wings`). `joints` gives [bone, row of the line, reach]; a point
// past a joint follows the next bone.
export function mount(rig, k, bones, joints, wings) {
  const n = k.count, who = new Array(n * 4).fill(null), weights = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    if (k.part[i] && wings[k.part[i] - 1]) {
      who[i * 4] = wings[k.part[i] - 1]
      weights[i * 4] = 1
      continue
    }
    let left = 1, slot = 0
    for (let j = joints.length - 1; j >= 0 && slot < 3; j--) {
      const [bone, at, reach] = joints[j]
      const w = left * smooth(at - reach, at + reach, k.s[i])
      if (w > 0.001) {
        who[i * 4 + slot] = bone
        weights[i * 4 + slot++] = w
        left -= w
      }
    }
    who[i * 4 + slot] = bones.body
    weights[i * 4 + slot] = max(0, left)
  }
  rig.skin({ pos: k.pos, norm: k.norm, color: k.color, coat: k.coat, nap: k.nap, flow: k.flow, index: k.index, bones: who, weights })
}
// A bone of a bird at rest at (y, z), under `up`.
export function bone(rig, up, x, y, z, from = [0, 0, 0]) {
  const b = new T.Bone()
  up.add(b)
  b.position.set(x - from[0], y - from[1], z - from[2])
  rig.bind(b, new T.Matrix4().makeTranslation(x, y, z))
  return b
}

// ---- Hens and cocks.

// Farmyard fowl of no one breed: small, and of mixed colour. `lace` edges
// the feathers, `hackle` is the neck.
const henCoats = [
  { body: 0x7a5540, dark: 0x44301f, hackle: 0x94704a, tail: 0x241c18 },
  { body: 0x90714f, dark: 0x5a4330, hackle: 0xa58a60, tail: 0x3a2c22 },
  { body: 0x2c2723, dark: 0x171412, hackle: 0x3a302a, tail: 0x141211 },
  { body: 0xd3c7ae, dark: 0x9b8b70, hackle: 0xdccfb4, tail: 0xb8aa8e },
  { body: 0x77695a, dark: 0x40362d, hackle: 0x9a8a72, tail: 0x2c2520, speckle: 0xcfc4b0 },
  { body: 0x84654c, dark: 0x33261d, hackle: 0xa0824f, tail: 0x1c1816, speckle: 0x3a2c22 },
]
// [y, z, half width, height above, depth below], standing.
export const henLine = [
  [0.225, -0.115, 0.006, 0.006, 0.008],
  [0.215, -0.1, 0.03, 0.024, 0.03],
  [0.193, -0.066, 0.056, 0.04, 0.062],
  [0.178, -0.02, 0.069, 0.046, 0.074],
  [0.178, 0.028, 0.068, 0.05, 0.073],
  [0.194, 0.07, 0.054, 0.048, 0.06],
  [0.224, 0.09, 0.034, 0.035, 0.037],
  [0.254, 0.098, 0.025, 0.026, 0.026],
  [0.28, 0.102, 0.0195, 0.0205, 0.0195],
  [0.299, 0.112, 0.0175, 0.018, 0.018],
  [0.305, 0.126, 0.0155, 0.0155, 0.016],
  [0.3035, 0.138, 0.0105, 0.0095, 0.0105],
  [0.301, 0.147, 0.0062, 0.0052, 0.0062],
  [0.2965, 0.158, 0.0035, 0.003, 0.0032],
  [0.293, 0.163, 0.0008, 0.0008, 0.0008],
]
function henBody(c, cock, seed) {
  const k = new Skin()
  const shade = (n) => mix(c.body, c.dark, 0.1 + 0.4 * chance(n + seed))
  sweep(k, henLine, {
    around: 14,
    fine: (i) => (i < 1 || i > 11 ? 1 : 2),
    feathers: 20,
    paint: (u, up, side, p) => {
      const cell = floor(u * 4) * 13 + floor(side * 5) * 3 + floor(up * 5)
      if (u > 11.45) return { color: mix(0xb99a5e, 0x6a5636, max(0, up) * 0.5), nap: 'horn' }
      // The bare red skin of the face.
      if (u > 9.35 && abs(side) > 0.35 && up > -0.75 && up < 0.62) return { color: 0x9c3a2e, nap: 'bare' }
      let color = shade(cell)
      if (u > 5.4) color = mix(color, mix(c.hackle, c.dark, 0.35 * chance(cell)), smooth(5.4, 6.6, u))
      if (c.speckle && chance(cell * 3.1) > 0.66) color = mix(color, c.speckle, 0.6)
      if (up < -0.3) color = mix(color, mix(c.body, 0xd8ccb8, 0.35), 0.35)
      if (cock) color = mix(color, mix(0x1d1a18, 0x2c2622, chance(cell)), smooth(0.35, -0.25, up + 0.25 * chance(cell * 2.3)) * smooth(1.8, 2.8, u) * smooth(6.6, 5.6, u))
      return { color, nap: 'feather' }
    },
  })
  // Fluff between the legs.
  for (const s of sides) bead(k, [s * 0.026, 0.125, -0.012], [0.026, 0.036, 0.032], mix(c.body, c.dark, 0.35), 'fur', { n: 8, s: 3 })
  // Eyes, comb and wattles.
  for (const s of sides) {
    bead(k, [s * 0.0148, 0.3095, 0.1255], [0.0026, 0.0044, 0.0046], 0xa8541c, 'eye', { n: 6, s: 12 })
    bead(k, [s * 0.0164, 0.3095, 0.126], [0.0014, 0.0025, 0.0026], 0x0c0806, 'eye', { n: 5, s: 12 })
    const w = cock ? 1.9 : 1
    bead(k, [s * 0.0065, 0.289 - 0.006 * w, 0.137], [0.0028, 0.0075 * w, 0.0055 * w], 0xa52a22, 'bare', { n: 6, s: 12 })
    bead(k, [s * 0.0166, 0.301, 0.114], [0.0018, 0.005, 0.004], cock ? 0xb03a2c : 0xc9a090, 'bare', { n: 5, s: 12 })
  }
  // A single comb cut into points, tall on a cock.
  const tall = cock ? 0.026 : 0.011
  for (let i = 0; i < 5; i++) {
    const f = i / 4
    feather(k, { root: [0, 0.313, 0.142 - 0.034 * f], tip: [0, 0.319 + tall * (0.6 + 0.6 * sin(PI * (0.2 + 0.7 * f))), 0.144 - 0.044 * f], up: [1, 0, 0], width: 0.0125, camber: 0, color: 0xa5281f, end: 0xb23428, long: 2, s: 12, blunt: 0.7 })
  }
  // Longer feathers falling from the neck over the shoulders.
  const ruff = cock ? 14 : 8
  for (let i = 0; i < ruff; i++) {
    const a = ((i + 0.5) / ruff) * 2 * PI, r = 0.023
    const root = [sin(a) * r, 0.264 + cos(a) * 0.006, 0.098 - cos(a) * r]
    feather(k, { root, tip: [sin(a) * (cock ? 0.056 : 0.046), 0.212 + 0.012 * cos(a), 0.088 - cos(a) * (cock ? 0.062 : 0.05)], up: [sin(a), 0.5, -cos(a)], width: 0.02, sag: -0.1, color: c.hackle, end: cock ? mix(c.hackle, 0xc98a3a, 0.5) : mix(c.hackle, c.dark, 0.35), long: 2, s: 6.6 })
  }
  for (const side of sides) {
    const part = side > 0 ? 1 : 2
    const where = (p, q) => {
      const rise = smooth(0, 0.22, p)
      return hug(henLine, lerp(5.35, 1.5, p), lerp(0.24 - 0.1 * p, lerp(1.5, 1.2, p), q), -0.006 + rise * (0.007 + 0.011 * sin(PI * q)))
    }
    patch(k, where, { rows: 6, cols: 5, feather: 0.017, side, part, s: 4, paint: (p, q) => ({ color: cock && q > 0.5 && p > 0.4 ? mix(0x1d2a28, c.dark, 0.3) : shade(floor(p * 9) * 5 + floor(q * 6)) }) })
    for (let i = 0; i < 6; i++) {
      const f = i / 5, o = where(lerp(0.34, 0.9, f), lerp(0.74, 0.34, f))
      feather(k, { root: o, tip: [o[0] - lerp(0.004, 0.012, f), lerp(o[1] - 0.004, 0.216, f), o[2] - lerp(0.066, 0.05, f)], up: [0.85, 0.5, 0], width: 0.024, camber: 0.3, sag: -0.05, color: mix(c.body, c.dark, 0.3 + 0.3 * chance(i + seed)), end: mix(c.body, c.dark, 0.75), side, part, s: 4, long: 3 })
    }
  }
  // The tail: two leaning walls of stiff feathers, and on a cock long
  // curved sickles over them.
  for (const s of sides) for (let i = 0; i < 5; i++) {
    const f = i / 4
    feather(k, { root: [0.006 + 0.004 * i, 0.226 - 0.004 * i, -0.093], tip: cock ? [0.014 + 0.024 * f, 0.31 - 0.052 * f, -0.152 - 0.034 * f] : [0.01 + 0.026 * f, 0.29 - 0.048 * f, -0.17 - 0.014 * f], up: [1, 0.25, 0.2], side: s, width: 0.034, camber: 0.2, sag: -0.06, color: c.tail, end: mix(c.tail, c.body, 0.25), s: 1, long: 3 })
  }
  if (cock) for (const s of sides) for (let i = 0; i < 4; i++) {
    const f = i / 3, g = [0.008 + 0.006 * i, 0.234, -0.09]
    const mid = [0.016 + 0.014 * f, 0.345 - 0.03 * f, -0.155 - 0.03 * f]
    feather(k, { root: g, tip: mid, up: [0.55, 0.5, -0.6], side: s, width: 0.024, sag: -0.16, color: 0x15241f, end: 0x1c3a32, s: 1, long: 3 })
    feather(k, { root: [mid[0] * 0.98, mid[1] - 0.012, mid[2] + 0.012], tip: [0.028 + 0.02 * f, 0.255 - 0.02 * f, -0.248 + 0.02 * f], up: [0.5, 0.7, -0.4], side: s, width: 0.026, sag: 0.22, color: 0x1c3a32, end: 0x101b18, s: 1, long: 4 })
  }
  return k
}
// A scaled leg and foot, given in the bird's own frame, hung on `hip`.
export function leg(rig, hip, s, { x, y, z, r, color, toe, web }) {
  rig.on(hip, (b) => {
    const o = [s * x, y, z]
    const knee = [s * x * 0.98, y * 0.62, z - r * 2.4], ankle = [s * x * 1.02, r * 1.3, z + r * 0.6]
    // The thigh is under the feathers; what shows is the shank, set back.
    b.kind = 0
    b.rod(o, knee, r * 1.7, color, 6, r * 1.15)
    b.ball(...knee, r * 2.5, r * 2.7, r * 2.6, color, null, 6)
    b.rod(knee, ankle, r * 1.05, color, 6, r * 0.9)
    const spread = web ? [-0.42, 0, 0.42] : [-0.62, 0, 0.62]
    const tips = spread.map((a) => [ankle[0] + s * sin(a) * toe, r * 0.45, ankle[2] + cos(a) * toe * (a ? 0.92 : 1.06)])
    for (const t of tips) {
      b.rod(ankle, t, r * 0.8, color, 5, r * 0.42)
      b.rod(t, [t[0], r * 0.15, t[2] + r * 1.4], r * 0.36, 0x3a2f24, 4, r * 0.08)
    }
    b.rod(ankle, [ankle[0], r * 0.5, ankle[2] - toe * 0.42], r * 0.6, color, 4, r * 0.25)
    // A goose's web, from toe to toe.
    if (web) for (let i = 0; i < 2; i++) {
      const p = tips[i], q = tips[i + 1]
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute([ankle[0], r * 0.8, ankle[2], ...p, (p[0] + q[0]) / 2, r * 0.4, (p[2] + q[2]) / 2 - toe * 0.08, ...q], 3))
      g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(8), 2))
      g.setIndex([0, 1, 2, 0, 2, 3])
      b.add(g, 0, 0, 0, 1, 1, 1, color)
      g.dispose()
    }
  }, new T.Matrix4())
}

const shared = new Map()
// A few finished surfaces are kept and used again, so a street of hens is
// not built hen by hen.
function once(key, make) {
  if (!shared.has(key)) shared.set(key, make())
  return shared.get(key)
}

// `lead` makes it the cock of its flock, or not; left out, one in eight is.
export function hen(rig, r, lead = null) {
  const which = floor(r() * henCoats.length), odds = chance(r() * 97) < 0.12, cock = lead ?? odds
  const size = (cock ? 1.22 : 1) * (0.92 + r() * 0.18)
  const look = floor(r() * 3)
  const k = once('hen' + which + cock + look, () => henBody(henCoats[which], cock, look * 31))
  const root = rig.joint(rig.top)
  root.scale.setScalar(size)
  const body = bone(rig, root, 0, 0.17, 0)
  const at = [0, 0.17, 0], nape = [0, 0.215, 0.082], poll = [0, 0.292, 0.106]
  const neck = bone(rig, body, ...nape, at)
  const head = bone(rig, neck, ...poll, nape)
  const wings = sides.map((s) => bone(rig, body, s * 0.04, 0.215, 0.05, at))
  mount(rig, k, { body }, [[neck, 5.9, 1.3], [head, 8.7, 0.8]], [wings[1], wings[0]])
  const legs = sides.map((s) => {
    const hip = bone(rig, body, s * 0.027, 0.12, -0.004, at)
    leg(rig, hip, s, { x: 0.027, y: 0.12, z: -0.004, r: 0.0052, color: which === 2 ? 0x6a665c : 0xb39a5a, toe: 0.036 })
    return hip
  })
  // The same bird made with more care, for a close look: see fowl.js.
  const again = (rig) => henNear(rig, { coat: henCoats[which], black: which === 2, cock, size, seed: look * 31 + which })
  return { kind: 'hen', cock, again, named: { body, neck, head, wingR: wings[0], wingL: wings[1], legR: legs[0], legL: legs[1] }, pose: birdPose, root, body, neck, head, legs, wings, size, low: 0.17, speed: 0.35, run: 2.6, reach: 0.25, bird: true }
}

// ---- Geese.

// Most were grey, or grey and white; some white.
const gooseCoats = [
  { back: 0x7f776b, edge: 0xc9c1b2, body: 0xa9a194, neck: 0x8b8276, belly: 0xe4ded1 },
  { back: 0xe6e1d5, edge: 0xf3efe6, body: 0xe9e4d9, neck: 0xe8e2d5, belly: 0xefebe2 },
  { back: 0x857d71, edge: 0xcfc7b8, body: 0xe5dfd3, neck: 0xe2dbcd, belly: 0xece7dc, saddle: true },
  { back: 0x746c61, edge: 0xb9b1a3, body: 0x9a9286, neck: 0x7d7469, belly: 0xddd7ca },
]
export const gooseLine = [
  [0.315, -0.29, 0.008, 0.008, 0.01],
  [0.302, -0.25, 0.05, 0.034, 0.042],
  [0.282, -0.17, 0.092, 0.066, 0.085],
  [0.27, -0.07, 0.115, 0.09, 0.116],
  [0.27, 0.03, 0.116, 0.092, 0.118],
  [0.288, 0.12, 0.1, 0.084, 0.106],
  [0.325, 0.18, 0.07, 0.064, 0.074],
  [0.374, 0.212, 0.049, 0.049, 0.05],
  [0.43, 0.228, 0.037, 0.039, 0.037],
  [0.49, 0.231, 0.0315, 0.033, 0.031],
  [0.545, 0.234, 0.0295, 0.03, 0.029],
  [0.586, 0.253, 0.031, 0.0305, 0.031],
  [0.6, 0.284, 0.032, 0.03, 0.032],
  [0.594, 0.312, 0.0265, 0.025, 0.0265],
  [0.584, 0.333, 0.0195, 0.019, 0.019],
  [0.571, 0.357, 0.0145, 0.0125, 0.0135],
  [0.56, 0.378, 0.012, 0.007, 0.009],
  [0.555, 0.387, 0.002, 0.0015, 0.002],
]
function gooseBody(c, seed) {
  const k = new Skin()
  const grey = (n, a = c.back) => mix(a, 0x5a5249, 0.35 * chance(n + seed))
  sweep(k, gooseLine, {
    around: 16,
    fine: (i) => (i < 1 || i > 14 ? 1 : 2),
    feathers: 26,
    paint: (u, up, side) => {
      const cell = floor(u * 4) * 13 + floor(side * 5) * 3 + floor(up * 5)
      if (u > 13.55) return { color: mix(0xc4743a, u > 16 ? 0xd9c7a8 : 0xa95f30, smooth(15.6, 16.6, u) + 0.25 * max(0, up)), nap: 'horn' }
      const under = smooth(0.1, -0.65, up) * smooth(9, 6, u) + smooth(2.2, 1, u)
      const main = u > 6 ? c.neck : c.body
      return { color: mix(mix(main, grey(cell, main), 0.8), c.belly, min(1, under)), nap: 'down' }
    },
  })
  for (const s of sides) {
    bead(k, [s * 0.0285, 0.606, 0.297], [0.0038, 0.0052, 0.0056], 0x2c1a10, 'eye', { n: 7, s: 13 })
    bead(k, [s * 0.0275, 0.606, 0.297], [0.0036, 0.0068, 0.0073], 0xb5703c, 'bare', { n: 7, s: 13 })
  }
  for (const side of sides) {
    const part = side > 0 ? 1 : 2
    const where = (p, q) => {
      const rise = smooth(0, 0.2, p)
      return hug(gooseLine, lerp(5.5, 1.35, p), lerp(0.3 - 0.16 * p, lerp(1.72, 1.32, p), q), -0.012 + rise * (0.014 + 0.018 * sin(PI * q)))
    }
    const paint = (p, q) => ({ color: grey(floor(p * 10) * 5 + floor(q * 6)) })
    patch(k, where, { rows: 8, cols: 5, feather: 0.03, side, part, s: 4, paint })
    for (let i = 0; i < 7; i++) {
      const f = i / 6, o = where(lerp(0.24, 0.86, f), lerp(0.74, 0.52, f))
      feather(k, { root: o, tip: [o[0] - lerp(0.004, 0.03, f), lerp(o[1] - 0.006, 0.33, f), o[2] - lerp(0.125, 0.115, f)], up: [0.85, 0.5, 0], width: 0.043, camber: 0.3, sag: -0.03, color: mix(c.back, 0x4a433b, 0.3 * chance(i + seed)), end: c.edge, side, part, s: 4, long: 3 })
    }
    for (let i = 0; i < 5; i++) {
      const f = i / 4, o = where(lerp(0.36, 0.92, f), 0.24)
      feather(k, { root: o, tip: [lerp(0.056, 0.014, f), lerp(0.368, 0.342, f), o[2] - 0.12], up: [0.4, 0.9, 0], width: 0.048, camber: 0.3, sag: -0.05, color: grey(i + 50), end: c.edge, side, part, s: 4, long: 3 })
    }
  }
  for (let i = 0; i < 7; i++) {
    const f = (i / 6) * 2 - 1
    feather(k, { root: [f * 0.03, 0.312 - 0.008 * abs(f), -0.245], tip: [f * 0.062, 0.33 - 0.026 * f * f, -0.385 + 0.045 * f * f], width: 0.042, sag: -0.08, color: c.saddle ? 0xd9d3c6 : 0x8d8578, end: 0xefebe1, s: 1, long: 3 })
  }
  return k
}
export function goose(rig, r) {
  const which = floor(r() * gooseCoats.length), size = 0.92 + r() * 0.18, look = floor(r() * 2)
  const k = once('goose' + which + look, () => gooseBody(gooseCoats[which], look * 17))
  const root = rig.joint(rig.top)
  root.scale.setScalar(size)
  const at = [0, 0.26, 0], base = [0, 0.33, 0.17], half = [0, 0.452, 0.229], poll = [0, 0.57, 0.242]
  const body = bone(rig, root, ...at)
  const neck = bone(rig, body, ...base, at)
  const upper = bone(rig, neck, ...half, base)
  const head = bone(rig, upper, ...poll, half)
  const wings = sides.map((s) => bone(rig, body, s * 0.07, 0.33, 0.1, at))
  mount(rig, k, { body }, [[neck, 6.1, 1.1], [upper, 8.4, 1.2], [head, 10.6, 0.8]], [wings[1], wings[0]])
  const legs = sides.map((s) => {
    const hip = bone(rig, body, s * 0.052, 0.18, -0.01, at)
    leg(rig, hip, s, { x: 0.052, y: 0.18, z: -0.01, r: 0.0092, color: 0xa5643c, toe: 0.066, web: true })
    return hip
  })
  const again = (rig) => gooseNear(rig, { coat: gooseCoats[which], size, seed: look * 17 + which })
  return { kind: 'goose', again, named: { body, neck, upper, head, wingR: wings[0], wingL: wings[1], legR: legs[0], legL: legs[1] }, pose: birdPose, root, body, neck, upper, head, legs, wings, size, low: 0.26, speed: 0.4, run: 1.8, reach: 0.35, bird: true }
}

// ---- Moving.

// Hens and geese: a two-legged walk, pecking or grazing with pauses, and
// wings thrown out when they bolt. `swing` runs -1 to 1 with the steps and
// `k` 0 to 1 with the pace.
function birdPose(a, t, swing, k) {
  a.legs.forEach((l, i) => (l.rotation.x = (i ? swing : -swing) * 0.6 * k * (1 - a.flap) - a.body.rotation.x))
  const jab = a.dip * max(0, sin(t * (a.kind === 'hen' ? 7 : 3) + a.seed * 20)) ** 4
  const idle = (1 - a.dip) * (1 - k)
  if (a.upper) {
    // A goose reaches down with the whole neck and waddles as it walks. A
    // frightened one runs with its neck out.
    a.body.rotation.x = 0.16 * a.dip + 0.1 * a.flap
    a.neck.rotation.x = a.dip * 1.18 + a.flap * 0.75 + 0.03 * sin(t * 0.8 + a.seed * 9)
    a.upper.rotation.x = a.dip * 0.95 + jab * 0.12 + a.flap * 0.15
    a.head.rotation.x = -a.dip * 0.42 + jab * 0.2 - a.flap * 0.75
    a.neck.rotation.y = idle * 0.35 * sin(t * 0.33 + a.seed * 17) ** 3
    a.head.rotation.y = idle * 0.6 * sin(t * 0.41 + a.seed * 11) ** 3 + a.dip * 0.15 * sin(t * 2.1 + a.seed * 7)
    a.body.rotation.z = 0.07 * swing * k
  } else {
    // A hen holds its head still and lets the body catch up, so the neck
    // goes back and forth; its look is quick and sideways.
    const nod = sin(a.phase * PI * 4) * k * (1 - a.flap)
    a.body.rotation.x = a.dip * 0.42 + jab * 0.12
    a.neck.rotation.x = a.dip * 1.0 + jab * 0.5 + 0.24 * nod + 0.35 * a.flap
    a.head.rotation.x = a.dip * 0.35 + jab * 0.3 - 0.24 * nod - 0.35 * a.flap
    const turn = Math.round(sin(t * 1.1 + a.seed * 30) * 1.6) * 0.5
    a.look = (a.look || 0) + (idle * turn - (a.look || 0)) * 0.22
    a.head.rotation.y = a.look
    a.neck.rotation.y = a.look * 0.35
  }
  const beat = sin(t * (a.upper ? 21 : 30) + a.seed * 9)
  for (const [i, w] of a.wings.entries()) {
    const s = i ? 1 : -1
    // Swung out from the side first, then beaten.
    w.rotation.set(0, s * a.flap * -1.2, s * a.flap * (0.45 + 0.8 * beat), 'ZYX')
    w.scale.set(1 + 0.35 * a.flap, 1, 1 + 0.55 * a.flap)
  }
}
