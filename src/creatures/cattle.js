// Cattle and sheep. See body.js for how an animal is built.
import * as T from 'three'
import { tint } from './rig.js'
import { finishBuild } from '../world/build.js'
import { rng } from '../motion.js'
import { sides, smooth, pick, wave, template, bones, clothe, onSkin, attach, tube, ellipse, capsule, legBones, finish } from './body.js'

const { sin, cos, PI, max, abs } = Math

// ---- Cattle.

// Cattle of the 1590s were smaller than modern breeds, most about a metre
// and a quarter at the withers or less, long-horned or short-horned, in
// reds, browns, blacks, brindles, duns and pied mixtures.
const cattleCoats = [
  { body: 0x7e3a1f, dark: 0x4f2414, light: 0xa8653c },
  { body: 0x5a2e1c, dark: 0x33190f, light: 0x7d4a2e },
  { body: 0x1e1a18, dark: 0x100d0c, light: 0x3a302a },
  { body: 0x9c7046, dark: 0x5e3f24, light: 0xc7a47a },
  { body: 0x6a3a22, dark: 0x2a1a12, light: 0x8a5a3a, brindle: true },
  { body: 0xd8ccb6, dark: 0x7e3a1f, light: 0xe2d8c6, pied: 0x7e3a1f },
  { body: 0x7e3a1f, dark: 0x4f2414, light: 0xa8653c, pied: 0xd8ccb6 },
  { body: 0x2a2420, dark: 0x100d0c, light: 0x3a302a, pied: 0xd0c4ae },
  { body: 0x1e1a18, dark: 0x100d0c, light: 0x3a302a, face: 0xe8dfcf },
]
export function cowShape() {
  const shapes = []
  const ell = ellipse(shapes),
    cone = capsule(shapes)
  const b = {
    trunk: [null, 0, 0.92, 0],
    neck: ['trunk', 0, 1.0, 0.5],
    head: ['neck', 0, 1.02, 0.86],
    tail: ['trunk', 0, 1.1, -0.72],
  }
  legBones(b, [
    ['F', [0.15, 0.8, 0.44], [0.15, 0.33, 0.47]],
    ['H', [0.17, 0.92, -0.5], [0.16, 0.43, -0.67]],
  ])
  // Body: chest, barrel and quarters; a straight back; hook and pin bones.
  ell([0, 0.85, 0.3], [0.22, 0.29, 0.34], 'trunk', 'body')
  ell([0, 0.83, -0.08], [0.28, 0.32, 0.42], 'trunk', 'body')
  ell([0, 0.9, -0.5], [0.22, 0.24, 0.26], 'trunk', 'body')
  ell([0, 0.62, -0.05], [0.23, 0.13, 0.34], 'trunk', 'belly')
  cone([0, 1.1, 0.36], [0, 1.08, -0.62], 0.1, 0.09, 'trunk', 'back', 0.9)
  for (const s of sides) {
    ell([s * 0.19, 1.06, -0.48], [0.06, 0.055, 0.07], 'trunk', 'hip')
    ell([s * 0.09, 1.02, -0.76], [0.045, 0.05, 0.05], 'trunk', 'pin')
  }
  // Neck and dewlap, the dewlap hanging from the throat to the brisket.
  cone([0, 0.96, 0.42], [0, 1.0, 0.82], 0.2, 0.14, 'neck', 'neck', 0.68)
  cone([0, 0.56, 0.42], [0, 0.86, 0.74], 0.09, 0.05, 'neck', 'dewlap', 0.45)
  // Head: a broad poll and forehead, the face narrowing to a wide muzzle.
  ell([0, 0.98, 0.92], [0.11, 0.11, 0.11], 'head', 'head')
  cone([0, 0.95, 0.96], [0, 0.74, 1.13], 0.1, 0.08, 'head', 'face', 0.85)
  ell([0, 0.7, 1.16], [0.085, 0.07, 0.07], 'head', 'muzzle')
  cone([0, 0.86, 0.92], [0, 0.69, 1.08], 0.07, 0.05, 'head', 'jaw')
  // Tail, with its switch.
  cone([0, 1.1, -0.72], [0, 0.72, -0.8], 0.045, 0.025, 'tail', 'tail')
  // Legs: shoulder and forearm to a flat knee and cannon; thigh and gaskin
  // to the hock; fetlocks and cloven hooves.
  for (const [s, side] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const F = side + 'F',
      H = side + 'H'
    cone([s * 0.16, 0.98, 0.4], [s * 0.15, 0.4, 0.46], 0.12, 0.055, F + 'u', 'leg', 0.65)
    ell([s * 0.15, 0.33, 0.47], [0.045, 0.05, 0.05], F + 'l', 'leg')
    cone([s * 0.15, 0.33, 0.47], [s * 0.15, 0.07, 0.47], 0.036, 0.03, F + 'l', 'shank')
    ell([s * 0.15, 0.065, 0.48], [0.04, 0.04, 0.045], F + 'l', 'shank')
    cone([s * 0.18, 0.98, -0.5], [s * 0.16, 0.48, -0.64], 0.15, 0.05, H + 'u', 'leg', 0.6)
    ell([s * 0.16, 0.43, -0.68], [0.04, 0.06, 0.055], H + 'l', 'leg')
    cone([s * 0.16, 0.43, -0.66], [s * 0.15, 0.07, -0.62], 0.035, 0.03, H + 'l', 'shank')
    ell([s * 0.15, 0.065, -0.61], [0.04, 0.04, 0.045], H + 'l', 'shank')
    for (const e of sides) {
      ell([s * 0.15 + e * 0.022, 0.03, 0.5], [0.022, 0.03, 0.042], F + 'l', 'hoof')
      ell([s * 0.15 + e * 0.022, 0.03, -0.585], [0.022, 0.03, 0.042], H + 'l', 'hoof')
    }
  }
  return { bones: b, shapes, k: 0.03, h: 0.026, gait: { stride: 1.3, leg: 0.85, flex: 0.9, carry: 0.05, reach: 0.95, tail: 0.25 } }
}
export function cow(rig, parent, seed, coarse = 1) {
  const t = finishBuild(template('cow', cowShape, coarse))
  const r = rng(seed * 53 + 11)
  r()
  const c = pick(r, cattleCoats)
  const size = 0.85 + r() * 0.22
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const body = new T.Color(c.body),
    dark = new T.Color(c.dark),
    light = new T.Color(c.light),
    col = new T.Color()
  const muzzle = new T.Color(c.pied || c.body === 0xe8dfcf ? 0xc9a08a : 0x2a2420)
  const off = r() * 10
  clothe(rig, t, named, (x, y, z, tag) => {
    col.copy(body)
    if (c.brindle) col.lerp(dark, smooth(0.2, 0.5, sin(z * 38 + sin(y * 9) * 2 + off)))
    if (c.pied) col.lerp(new T.Color(c.pied), smooth(0.1, 0.25, wave(x * 0.6 + off, y, z, 5)))
    if (c.face && (tag === 'face' || tag === 'head') && abs(x) < 0.07) col.set(c.face)
    col.lerp(light, smooth(0.75, 0.5, y) * 0.5)
    if (tag === 'muzzle') col.copy(muzzle)
    if (tag === 'hoof') col.set(0x231c17)
    if (tag === 'tail' && y < 0.8) col.lerp(dark, smooth(0.95, 0.75, y))
    return col
  })
  // Horns, long or short, curving out and up; ears below them; eyes.
  const horn = r() < 0.15 ? 0 : r() < 0.5 ? 1 : 0.5
  const hornCol = new T.Color(0xd8c9a8)
  attach(rig, named.head, (b) => {
    for (const s of sides) {
      if (horn) {
        const pts = []
        for (let i = 0; i <= 6; i++) {
          const f = i / 6
          const L = 0.12 + 0.34 * horn
          pts.push([s * (0.08 + L * f), 1.04 + L * 0.5 * f * f + 0.02 * f, 0.9 + L * 0.25 * sin(PI * f) - L * 0.15 * f])
        }
        tube(b, pts, 0.03, 0.008, tint(hornCol, 0.9), 6)
        b.ball(...pts.at(-1), 0.016, 0.016, 0.016, 0x2a2420, null, 4)
      }
      b.ball(s * 0.15, 0.95, 0.89, 0.12, 0.04, 0.07, c.body, [0, 0, s * 0.3], 8)
      b.ball(s * 0.165, 0.95, 0.9, 0.06, 0.02, 0.04, 0xa87a66, [0, 0, s * 0.3], 6)
      const eye = onSkin(t, [0, 0.93, 0.98], [s, 0.15, 0.1])
      b.ball(eye[0] - s * 0.008, eye[1], eye[2], 0.04, 0.034, 0.042, 0x120c0a, null, 8)
    }
  })
  // The switch at the end of the tail.
  attach(rig, named.tail, (b) => b.ball(0, 0.66, -0.8, 0.05, 0.16, 0.05, c.dark, null, 6))
  return finish({ kind: 'cow', root, named, at, size, gait: t.gait, coat: c })
}

// ---- Sheep.

// Most sheep then were small, lean, and often horned; fleeces were white,
// grey, brown or black, and faces and legs white, dark or speckled.
const fleeces = [0xd9cfb8, 0xd9cfb8, 0xcfc3a6, 0xe2d9c4, 0x8d877c, 0x6b5440, 0x2a2522]
const faces = [0xd8cdb8, 0x2a2420, 0x6b4a34, 0xd8cdb8]
export function sheepShape() {
  const shapes = []
  const ell = ellipse(shapes),
    cone = capsule(shapes)
  const b = {
    trunk: [null, 0, 0.5, 0],
    neck: ['trunk', 0, 0.56, 0.3],
    head: ['neck', 0, 0.66, 0.44],
    tail: ['trunk', 0, 0.56, -0.38],
  }
  legBones(b, [
    ['F', [0.085, 0.4, 0.24], [0.085, 0.17, 0.26]],
    ['H', [0.095, 0.42, -0.26], [0.09, 0.2, -0.34]],
  ])
  // The fleece: a full, rounded body with locks of wool standing out of it.
  ell([0, 0.5, 0], [0.22, 0.2, 0.37], 'trunk', 'wool')
  const r = rng(77)
  r()
  for (let i = 0; i < 70; i++) {
    const a = (r() - 0.5) * PI * 1.5,
      z = (r() - 0.5) * 0.66
    const fall = Math.sqrt(max(0, 1 - (z / 0.39) ** 2))
    ell([sin(a) * 0.2 * fall, 0.5 + cos(a) * 0.19 * fall, z], [0.075, 0.065, 0.075], 'trunk', 'wool')
  }
  cone([0, 0.52, 0.26], [0, 0.6, 0.4], 0.12, 0.075, 'neck', 'wool')
  // Head: small and narrow, wool on the poll.
  ell([0, 0.67, 0.44], [0.046, 0.05, 0.055], 'head', 'face')
  cone([0, 0.665, 0.46], [0, 0.6, 0.55], 0.04, 0.027, 'head', 'face', 0.85)
  ell([0, 0.585, 0.56], [0.026, 0.022, 0.022], 'head', 'muzzle')
  ell([0, 0.71, 0.42], [0.05, 0.035, 0.05], 'head', 'poll')
  cone([0, 0.55, -0.37], [0, 0.4, -0.42], 0.055, 0.04, 'tail', 'wool')
  for (const [s, side] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const F = side + 'F',
      H = side + 'H'
    cone([s * 0.09, 0.42, 0.23], [s * 0.085, 0.19, 0.26], 0.06, 0.022, F + 'u', 'leg', 0.7)
    cone([s * 0.085, 0.17, 0.26], [s * 0.085, 0.03, 0.265], 0.017, 0.015, F + 'l', 'leg')
    cone([s * 0.1, 0.44, -0.26], [s * 0.09, 0.21, -0.33], 0.07, 0.022, H + 'u', 'leg', 0.7)
    cone([s * 0.09, 0.2, -0.34], [s * 0.088, 0.03, -0.32], 0.017, 0.015, H + 'l', 'leg')
    for (const e of sides) {
      ell([s * 0.085 + e * 0.011, 0.018, 0.278], [0.011, 0.018, 0.022], F + 'l', 'hoof')
      ell([s * 0.088 + e * 0.011, 0.018, -0.31], [0.011, 0.018, 0.022], H + 'l', 'hoof')
    }
  }
  return { bones: b, shapes, k: 0.018, h: 0.017, gait: { stride: 0.55, leg: 0.38, flex: 0.9, carry: 0.1, reach: 0.95, tail: 0.1 } }
}
export function sheep(rig, parent, seed, coarse = 1) {
  const t = finishBuild(template('sheep', sheepShape, coarse))
  const r = rng(seed * 61 + 3)
  r()
  const wool = new T.Color(pick(r, fleeces))
  const face = new T.Color(pick(r, faces))
  const speckle = r() < 0.25
  const horned = r() < 0.4
  const size = 0.85 + r() * 0.25
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const col = new T.Color()
  const grime = new T.Color(0x5e5244)
  clothe(rig, t, named, (x, y, z, tag) => {
    if (tag === 'hoof') return col.set(0x2a2420)
    if (tag === 'face' || tag === 'muzzle' || (tag === 'leg' && y < 0.28)) {
      col.copy(face)
      if (speckle) col.lerp(new T.Color(0x2a2420), smooth(0.3, 0.6, wave(x, y, z, 60)))
      return col
    }
    // Wool, dirtier low down and on the breech.
    col.copy(wool).multiplyScalar(0.92 + 0.12 * wave(x, y, z, 70))
    col.lerp(grime, 0.35 * smooth(0.45, 0.3, y))
    return col
  })
  attach(rig, named.head, (b) => {
    for (const s of sides) {
      // Ears out to the side, and on a horned sheep a curl of horn.
      b.ball(s * 0.06, 0.675, 0.43, 0.075, 0.02, 0.032, face, [0, 0, s * 0.35], 6)
      if (horned) {
        const pts = []
        for (let i = 0; i <= 8; i++) {
          const a = (i / 8) * PI * 1.3
          pts.push([s * (0.045 + 0.035 * (i / 8)), 0.7 + 0.045 * sin(a) - 0.02 * (i / 8), 0.42 - 0.05 * sin(a / 2) - 0.03 * (1 - cos(a))])
        }
        tube(b, pts, 0.02, 0.008, 0xbfae8a, 6)
      }
      const eye = onSkin(t, [0, 0.665, 0.47], [s, 0.2, 0.15])
      b.ball(eye[0] - s * 0.004, eye[1], eye[2], 0.018, 0.016, 0.02, 0x1a140f, null, 6)
    }
  })
  return finish({ kind: 'sheep', root, named, at, size, gait: t.gait })
}
