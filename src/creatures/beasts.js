// Cattle, sheep, dogs and cats, sculpted the same way as the horse: a few
// dozen rounded shapes tied to bones, blended into one smooth skin (see
// sculpt.js). A kind's shape is built once and shared; each animal gets its
// own bones, size and coat. walk() moves any of the four-legged ones.
import * as T from 'three'
import { field, surfaceSteps } from './sculpt.js'
import { finishBuild } from '../world/build.js'
import { tint } from './rig.js'
import { rng } from '../motion.js'

const { sin, cos, PI, max, min, abs, floor, hypot } = Math
const tau = PI * 2
const sides = [-1, 1]
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const pick = (r, list) => list[floor(r() * list.length)]
// Smooth noise from a few sines, for patches, brindling and tabby stripes.
const wave = (x, y, z, k) => (sin(x * k + sin(z * k * 0.7)) + sin(y * k * 1.3 + sin(x * k * 0.6)) + sin(z * k * 1.1 + sin(y * k * 0.8))) / 3

// ---- The shared machinery.

const made = new Map()
// A kind's skeleton and skin. `def` gives bones as { name: [parent, x, y, z] }
// in the order they are made, and shapes as for sculpt.js.
// `coarse` above 1 meshes on a wider grid: fewer triangles for animals seen
// in numbers or from afar.
function* template(key, make, coarse = 1) {
  const id = coarse === 1 ? key : key + '@' + coarse
  if (made.has(id)) return made.get(id)
  const def = make()
  const f = field(def.shapes, def.k)
  const body = yield* surfaceSteps(f, def.h * coarse)
  const t = { ...def, f, body }
  made.set(id, t)
  return t
}
// Sculpt a kind's body ahead of need, a strip at a time, so the first
// animal of that kind does not stall a frame. kind: 'cow', 'sheep', 'cat',
// 'prowler' or 'dog-' and a breed.
export function* warm(kind, coarse = 1) {
  const shapes = { cow: cowShape, sheep: sheepShape, cat: catShape, prowler: prowlerShape }
  yield* template(kind, shapes[kind] || (() => dogShape(kind.slice(4))), coarse)
}
// Bones under a new root for one animal, each bound at its rest place.
function bones(rig, parent, t) {
  const root = rig.joint(parent)
  const named = {}
  const at = {}
  for (const [name, [up, x, y, z]] of Object.entries(t.bones)) {
    const bone = new T.Bone()
    const p = up ? at[up] : [0, 0, 0]
    ;(up ? named[up] : root).add(bone)
    bone.position.set(x - p[0], y - p[1], z - p[2])
    at[name] = [x, y, z]
    named[name] = bone
    rig.bind(bone, new T.Matrix4().makeTranslation(x, y, z))
  }
  return { root, named, at }
}
// Skin the animal with its coat: `paint(x, y, z, tag, nx, ny, nz)` gives a
// colour for each vertex in the model frame.
function clothe(rig, t, named, paint) {
  const B = t.body
  const color = new Float32Array(B.count * 3)
  for (let i = 0; i < B.count; i++) {
    const c = paint(B.pos[i * 3], B.pos[i * 3 + 1], B.pos[i * 3 + 2], B.tags[i], B.norm[i * 3], B.norm[i * 3 + 1], B.norm[i * 3 + 2])
    // Darker in the creases and underneath, lighter along the back.
    const ao = 0.6 + 0.4 * B.ao[i]
    const top = 0.92 + 0.12 * B.norm[i * 3 + 1]
    color[i * 3] = c.r * ao * top
    color[i * 3 + 1] = c.g * ao * top
    color[i * 3 + 2] = c.b * ao * top
  }
  rig.skin({ pos: B.pos, norm: B.norm, color, index: B.index, bones: B.bones.map((k) => (k ? named[k] : null)), weights: B.weights })
}
// A point on the surface, cast from `from` along `dir`, in the model frame.
const onSkin = (t, from, dir) => t.f.cast(...from, ...dir)
// Draw rigid parts on a bone, given in the model frame.
function attach(rig, bone, draw) {
  rig.on(bone, draw, new T.Matrix4())
}
// A tapering tube along points, drawn on a bone in the model frame.
function tube(b, pts, r0, r1, color, n = 6) {
  for (let i = 1; i < pts.length; i++) {
    const f0 = (i - 1) / (pts.length - 1),
      f1 = i / (pts.length - 1)
    b.rod(pts[i - 1], pts[i], r0 + (r1 - r0) * f0, color, n, r0 + (r1 - r0) * f1)
  }
}
const ellipse = (shapes) => (c, r, bone, tag, rot) => shapes.push({ type: 'ell', c, r, bone, tag, rot })
const capsule = (shapes) => (a, b, ra, rb, bone, tag, sx) => shapes.push({ type: 'cone', a, b, ra, rb, bone, tag, sx })
// A four-legged kind's legs: for each, the top joint, the middle joint
// (knee or hock) and the foot, left side; the right is the mirror.
function legBones(bonesOut, legs) {
  for (const [name, top, mid] of legs)
    for (const [s, side] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      bonesOut[side + name + 'u'] = ['trunk', s * top[0], top[1], top[2]]
      bonesOut[side + name + 'l'] = [side + name + 'u', s * mid[0], mid[1], mid[2]]
    }
}

// ---- Walking.

// Footfalls of a walk: left hind, left fore, right hind, right fore.
const beat = { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 }
// Move a four-legged animal's legs, back, head and tail. `m.phase` runs on
// with the distance walked; with `graze` the head goes down to the ground.
export function walk(m, t, dt, speed, graze = 0, look = 0) {
  const g = m.gait
  m.phase = (m.phase + (speed * dt) / (g.stride * m.size)) % 1
  const k = clamp(speed / (0.25 * m.size))
  const duty = 0.62
  // The angle a leg turns through while its foot stands, so it does not slide.
  const A = ((g.stride * duty) / (2 * g.leg)) * k
  for (const [name, at] of Object.entries(beat)) {
    const u = (m.phase - at + 1) % 1
    const fore = name[1] === 'F'
    const upper = m.named[name + 'u'],
      lower = m.named[name + 'l']
    let swing, flex
    if (u < duty) {
      swing = -A + (2 * A * u) / duty
      flex = 0
    } else {
      const v = (u - duty) / (1 - duty)
      swing = A - 2 * A * (0.5 - 0.5 * cos(PI * v))
      flex = sin(PI * v) * k
    }
    upper.rotation.x = swing + (fore ? 0 : 0.08 * flex)
    lower.rotation.x = (fore ? 1 : -1) * flex * g.flex
  }
  // The back rises and falls twice a stride and rolls with the hind legs.
  const two = sin(m.phase * tau * 2)
  m.named.trunk.position.y = m.at.trunk[1] + 0.012 * m.size * k * two
  m.named.trunk.rotation.z = 0.035 * k * sin(m.phase * tau)
  // The head nods with the fore feet, or goes down to the grass.
  m.graze += (graze - m.graze) * clamp(dt * 1.5)
  const neck = m.named.neck
  neck.rotation.x = g.carry + 0.06 * k * sin(m.phase * tau * 2 + 1) + m.graze * g.reach
  neck.rotation.y = look * (1 - m.graze)
  if (m.named.head) m.named.head.rotation.x = m.graze * 0.25 + 0.05 * sin(t * 0.7 + m.seed * 9) * (1 - k)
  // The tail swings with the walk and swishes at flies.
  if (m.named.tail) {
    m.named.tail.rotation.z = 0.12 * k * sin(m.phase * tau) + 0.25 * sin(t * 1.3 + m.seed * 7) ** 9
    m.named.tail.rotation.x = g.tail
  }
}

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
function cowShape() {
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
function sheepShape() {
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

// ---- Dogs.

// Curs and mongrels of every colour; mastiffs, broad, fawn or brindled with
// dark masks; spaniels with long ears; and lean greyhounds.
const dogBuilds = {
  cur: { wide: 1, leg: 1, muzzle: 1, chest: 1, ear: 'prick', tail: 'curl', size: [0.85, 1.1] },
  mastiff: { wide: 1.35, leg: 1.05, muzzle: 0.65, chest: 1.25, ear: 'drop', tail: 'long', size: [1.3, 1.5] },
  spaniel: { wide: 0.95, leg: 0.75, muzzle: 0.95, chest: 1, ear: 'long', tail: 'short', size: [0.75, 0.9] },
  hound: { wide: 0.8, leg: 1.25, muzzle: 1.35, chest: 1.15, ear: 'rose', tail: 'long', size: [1.15, 1.3] },
}
const dogCoats = {
  cur: [
    { body: 0xe8dcc4, patch: 0x5a3a24 },
    { body: 0x2a221e, chest: 0xe0d4bc },
    { body: 0xa8743e },
    { body: 0x6a4a2e, chest: 0xc9a77a },
    { body: 0xe8dcc4, patch: 0x1e1a18 },
    { body: 0x8a6a4a, brindle: 0x3a2a1e },
  ],
  mastiff: [
    { body: 0xb88a52, mask: 0x221a16 },
    { body: 0x8a6440, brindle: 0x2e221a, mask: 0x221a16 },
  ],
  spaniel: [
    { body: 0xece2d0, patch: 0x6a3a22 },
    { body: 0xece2d0, patch: 0x1e1a18 },
    { body: 0x6a3a22 },
  ],
  hound: [{ body: 0xd8ccb8 }, { body: 0x7a6a5a }, { body: 0x2a221e }, { body: 0xc49a6a }],
}
function dogShape(kind) {
  const P = dogBuilds[kind]
  const shapes = []
  const ell = ellipse(shapes),
    cone = capsule(shapes)
  const w = P.wide,
    L = P.leg,
    m = P.muzzle,
    ch = P.chest
  const up = 0.42 * L - 0.42 // how much longer the legs are than a cur's
  const Y = (y) => y + up
  const b = {
    trunk: [null, 0, Y(0.4), 0],
    neck: ['trunk', 0, Y(0.45), 0.2],
    head: ['neck', 0, Y(0.58), 0.3],
    tail: ['trunk', 0, Y(0.44), -0.25],
  }
  legBones(b, [
    ['F', [0.06 * w, Y(0.4), 0.16], [0.06 * w, 0.17 * L, 0.18]],
    ['H', [0.065 * w, Y(0.41), -0.2], [0.065 * w, 0.15 * L, -0.28]],
  ])
  // A deep chest, a lean loin tucked up underneath, a rounded rump.
  ell([0, Y(0.37), 0.13], [0.095 * w, 0.125 * ch, 0.13], 'trunk', 'chest')
  ell([0, Y(0.41), -0.06], [0.075 * w, 0.075, 0.15], 'trunk', 'body')
  ell([0, Y(0.41), -0.19], [0.08 * w, 0.08, 0.085], 'trunk', 'body')
  cone([0, Y(0.47), 0.15], [0, Y(0.46), -0.2], 0.05 * w, 0.05 * w, 'trunk', 'back', 0.9)
  // Neck and head: skull, stop and muzzle, nose and lips.
  cone([0, Y(0.42), 0.17], [0, Y(0.56), 0.29], 0.065 * w, 0.05 * w, 'neck', 'neck', 0.85)
  ell([0, Y(0.6), 0.31], [0.058 * w, 0.055, 0.065], 'head', 'head')
  cone([0, Y(0.585), 0.35], [0, Y(0.565), 0.35 + 0.11 * m], 0.04 * w, 0.028 * (0.6 + 0.4 * w), 'head', 'muzzle', 0.95)
  ell([0, Y(0.57), 0.355 + 0.11 * m], [0.018, 0.015, 0.012], 'head', 'nose')
  cone([0, Y(0.555), 0.33], [0, Y(0.548), 0.33 + 0.1 * m], 0.035 * w, 0.022, 'head', 'lip')
  for (const [s, side] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const F = side + 'F',
      H = side + 'H'
    cone([s * 0.065 * w, Y(0.44), 0.14], [s * 0.06 * w, 0.17 * L, 0.18], 0.045 * w, 0.022, F + 'u', 'leg', 0.75)
    cone([s * 0.06 * w, 0.17 * L, 0.18], [s * 0.06 * w, 0.025, 0.19], 0.019, 0.016, F + 'l', 'leg')
    ell([s * 0.06 * w, 0.018, 0.205], [0.022, 0.018, 0.03], F + 'l', 'paw')
    cone([s * 0.07 * w, Y(0.43), -0.2], [s * 0.065 * w, 0.16 * L, -0.27], 0.06 * w, 0.024, H + 'u', 'leg', 0.7)
    cone([s * 0.065 * w, 0.15 * L, -0.28], [s * 0.065 * w, 0.025, -0.24], 0.019, 0.016, H + 'l', 'leg')
    ell([s * 0.065 * w, 0.018, -0.225], [0.022, 0.018, 0.03], H + 'l', 'paw')
  }
  return { bones: b, shapes, k: 0.016, h: 0.0125, P, gait: { stride: 0.5 * L, leg: 0.4 * L, flex: 1, carry: 0, reach: 0.9, tail: -0.6 } }
}
export function dog(rig, parent, seed, kind = null, coarse = 1) {
  return finishBuild(dogSteps(rig, parent, seed, kind, coarse))
}

export function* dogSteps(rig, parent, seed, kind = null, coarse = 1) {
  const r = rng(seed * 71 + 13)
  r()
  kind ??= r() < 0.6 ? 'cur' : r() < 0.55 ? 'mastiff' : r() < 0.6 ? 'spaniel' : 'hound'
  const t = yield* template('dog-' + kind, () => dogShape(kind), coarse)
  const P = t.P
  const c = pick(r, dogCoats[kind])
  const size = P.size[0] + r() * (P.size[1] - P.size[0])
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const body = new T.Color(c.body),
    col = new T.Color()
  const off = r() * 20
  clothe(rig, t, named, (x, y, z, tag) => {
    col.copy(body)
    if (c.patch) col.lerp(new T.Color(c.patch), smooth(0.15, 0.3, wave(x + off, y * 1.3, z, 11)))
    if (c.brindle) col.lerp(new T.Color(c.brindle), 0.6 * smooth(0.2, 0.6, sin(z * 90 + sin(y * 30) * 2)))
    if (c.chest && (tag === 'chest' || tag === 'leg') && (z > 0.1 || y < 0.15) && y < 0.42) col.set(c.chest)
    if (c.mask && (tag === 'muzzle' || tag === 'lip' || tag === 'nose')) col.set(c.mask)
    if (tag === 'nose') col.set(0x161210)
    return col
  })
  const Y = (y) => y + 0.42 * P.leg - 0.42
  // Ears, eyes and the tail.
  attach(rig, named.head, (b) => {
    for (const s of sides) {
      const ex = s * 0.042 * P.wide,
        ey = Y(0.64),
        ez = 0.29
      const ear = c.patch && r() < 0.6 ? c.patch : c.mask || c.body
      if (P.ear === 'prick') b.ball(ex, ey + 0.03, ez, 0.04, 0.06, 0.016, ear, [0, 0, s * -0.25], 6)
      else if (P.ear === 'rose') b.ball(ex + s * 0.01, ey + 0.005, ez - 0.03, 0.03, 0.016, 0.05, ear, [0.4, 0, s * 0.5], 6)
      else {
        const long = P.ear === 'long'
        b.ball(ex + s * 0.02, ey - (long ? 0.07 : 0.035), ez + 0.005, 0.02, long ? 0.15 : 0.08, long ? 0.065 : 0.055, ear, [0, 0, s * 0.15], 7)
      }
      const eye = onSkin(t, [0, Y(0.605), 0.34], [s * 0.8, 0.25, 0.55])
      b.ball(eye[0] - s * 0.003, eye[1], eye[2] - 0.003, 0.016, 0.014, 0.016, 0x1a120c, null, 6)
    }
  })
  attach(rig, named.tail, (b) => {
    const pts = []
    const n = 7
    for (let i = 0; i <= n; i++) {
      const f = i / n
      if (P.tail === 'curl') pts.push([0, Y(0.44) + 0.12 * sin(f * 2.4), -0.25 - 0.1 * sin(f * 1.6) + 0.05 * f * f])
      else if (P.tail === 'short') pts.push([0, Y(0.45) + 0.03 * f, -0.25 - 0.08 * f])
      else pts.push([0, Y(0.44) - 0.22 * f * P.leg, -0.25 - 0.1 * sin(f * 1.4)])
    }
    tube(b, pts, 0.018 * P.wide, 0.007, c.body, 6)
    if (kind === 'spaniel') b.ball(...pts.at(-1), 0.04, 0.03, 0.05, c.body, null, 6)
  })
  // The tail carried up over the back, out behind, or low.
  const gait = { ...t.gait, tail: P.tail === 'curl' ? 0.35 : P.tail === 'short' ? 0.1 : -0.25 }
  const m = finish({ kind: 'dog', breed: kind, root, named, at, size, gait })
  return m
}

// ---- Cats.

// A cat sitting up, its tail round its feet. Tabby, black, ginger, black and
// white, grey or tortoiseshell.
const catCoats = [
  { body: 0x8a7458, stripe: 0x3a2e22 },
  { body: 0x1e1a18 },
  { body: 0xc07a3a, stripe: 0x8a4a22 },
  { body: 0x1e1a18, white: true },
  { body: 0x7a7672, stripe: 0x4a4644 },
  { body: 0x2a201a, tortie: 0xb0682e },
]
function catShape() {
  const shapes = []
  const ell = ellipse(shapes),
    cone = capsule(shapes)
  const b = { trunk: [null, 0, 0.08, 0], neck: ['trunk', 0, 0.16, 0.04], head: ['neck', 0, 0.22, 0.06], tail: ['trunk', 0, 0.02, -0.09] }
  ell([0, 0.075, -0.035], [0.07, 0.07, 0.085], 'trunk', 'body')
  ell([0, 0.13, 0.02], [0.052, 0.085, 0.05], 'trunk', 'chest')
  for (const s of sides) {
    ell([s * 0.05, 0.06, -0.05], [0.035, 0.055, 0.06], 'trunk', 'haunch')
    cone([s * 0.024, 0.12, 0.05], [s * 0.024, 0.012, 0.065], 0.017, 0.012, 'trunk', 'leg')
    ell([s * 0.024, 0.01, 0.075], [0.014, 0.01, 0.02], 'trunk', 'paw')
    ell([s * 0.05, 0.012, 0.0], [0.016, 0.01, 0.035], 'trunk', 'paw')
  }
  cone([0, 0.15, 0.035], [0, 0.2, 0.055], 0.038, 0.034, 'neck', 'neck')
  ell([0, 0.225, 0.065], [0.042, 0.037, 0.038], 'head', 'head')
  ell([0, 0.212, 0.098], [0.02, 0.016, 0.014], 'head', 'muzzle')
  for (const s of sides) ell([s * 0.022, 0.212, 0.088], [0.017, 0.014, 0.012], 'head', 'cheek')
  return { bones: b, shapes, k: 0.01, h: 0.0085 }
}
export function cat(rig, parent, seed, coarse = 1) {
  return finishBuild(catSteps(rig, parent, seed, coarse))
}

export function* catSteps(rig, parent, seed, coarse = 1) {
  const t = yield* template('cat', catShape, coarse)
  const r = rng(seed * 83 + 29)
  r()
  const c = pick(r, catCoats)
  const size = 0.9 + r() * 0.2
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const body = new T.Color(c.body),
    col = new T.Color()
  const off = r() * 9
  clothe(rig, t, named, (x, y, z, tag) => {
    col.copy(body)
    if (c.stripe) col.lerp(new T.Color(c.stripe), 0.7 * smooth(0.3, 0.7, sin(y * 160 + sin(z * 40 + x * 30) * 1.5)))
    if (c.tortie) col.lerp(new T.Color(c.tortie), smooth(0.1, 0.3, wave(x + off, y, z, 40)))
    if (c.white && (tag === 'chest' || tag === 'paw' || tag === 'muzzle' || (tag === 'leg' && y < 0.06))) col.set(0xe8e2d6)
    if (tag === 'muzzle' && !c.white) col.lerp(new T.Color(0xd8ccb8), 0.3)
    return col
  })
  const eyes = new T.Color(pick(r, [0x9aa83a, 0xc89a2a, 0x7aa05a]))
  attach(rig, named.head, (b) => {
    for (const s of sides) {
      // Ears as little pointed cones, and the eyes.
      b.rod([s * 0.024, 0.25, 0.06], [s * 0.032, 0.29, 0.058], 0.017, c.body, 4, 0.001)
      b.ball(s * 0.018, 0.232, 0.096, 0.02, 0.016, 0.01, eyes, null, 6)
      b.ball(s * 0.018, 0.232, 0.1, 0.005, 0.014, 0.004, 0x0e0a08, null, 4)
    }
    b.ball(0, 0.214, 0.112, 0.01, 0.007, 0.006, 0xb07a6a, null, 4)
  })
  attach(rig, named.tail, (b) => {
    // Round the right side to lie over the front feet.
    const pts = []
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * PI * 0.95
      pts.push([-0.075 * sin(a), 0.014, -0.08 * cos(a) + 0.02])
    }
    tube(b, pts, 0.014, 0.01, c.stripe && r() < 0.5 ? c.stripe : c.body, 5)
  })
  return { kind: 'cat', root, named, at, size, seed: r(), look: 0 }
}

// A cat on its feet: walking, trotting or running, with its tail carried
// up behind. The same coats as the sitting cat. Drawn as a separate model
// so a cat can sit on a sill and also cross a street.
function prowlerShape() {
  const shapes = []
  const ell = ellipse(shapes),
    cone = capsule(shapes)
  const b = {
    trunk: [null, 0, 0.2, 0],
    neck: ['trunk', 0, 0.22, 0.12],
    head: ['neck', 0, 0.27, 0.17],
    tail: ['trunk', 0, 0.22, -0.14],
  }
  legBones(b, [
    ['F', [0.035, 0.19, 0.1], [0.035, 0.09, 0.11]],
    ['H', [0.04, 0.2, -0.11], [0.04, 0.08, -0.16]],
  ])
  // A long supple body, the loin a little higher than the shoulder.
  ell([0, 0.19, 0.07], [0.05, 0.062, 0.075], 'trunk', 'chest')
  ell([0, 0.2, -0.04], [0.048, 0.055, 0.1], 'trunk', 'body')
  ell([0, 0.205, -0.11], [0.05, 0.055, 0.055], 'trunk', 'body')
  cone([0, 0.2, 0.09], [0, 0.25, 0.16], 0.034, 0.028, 'neck', 'neck', 0.9)
  ell([0, 0.27, 0.18], [0.038, 0.034, 0.036], 'head', 'head')
  ell([0, 0.258, 0.214], [0.019, 0.015, 0.014], 'head', 'muzzle')
  for (const s of sides) ell([s * 0.02, 0.258, 0.205], [0.016, 0.013, 0.012], 'head', 'cheek')
  for (const [s, side] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const F = side + 'F',
      H = side + 'H'
    cone([s * 0.037, 0.2, 0.1], [s * 0.035, 0.09, 0.11], 0.024, 0.013, F + 'u', 'leg', 0.8)
    cone([s * 0.035, 0.09, 0.11], [s * 0.035, 0.012, 0.115], 0.011, 0.01, F + 'l', 'leg')
    ell([s * 0.035, 0.01, 0.125], [0.013, 0.01, 0.018], F + 'l', 'paw')
    cone([s * 0.042, 0.21, -0.11], [s * 0.04, 0.085, -0.16], 0.03, 0.014, H + 'u', 'haunch', 0.75)
    cone([s * 0.04, 0.085, -0.16], [s * 0.04, 0.012, -0.135], 0.011, 0.01, H + 'l', 'leg')
    ell([s * 0.04, 0.01, -0.125], [0.013, 0.01, 0.02], H + 'l', 'paw')
  }
  return { bones: b, shapes, k: 0.01, h: 0.009, gait: { stride: 0.32, leg: 0.19, flex: 1.1, carry: -0.1, reach: 0.9, tail: 0 } }
}
export function* prowlerSteps(rig, parent, seed, coarse = 1) {
  const t = yield* template('prowler', prowlerShape, coarse)
  // The same draws as catSteps, so a sitting cat and its prowler match.
  const r = rng(seed * 83 + 29)
  r()
  const c = pick(r, catCoats)
  const size = 0.9 + r() * 0.2
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const body = new T.Color(c.body),
    col = new T.Color()
  const off = r() * 9
  clothe(rig, t, named, (x, y, z, tag) => {
    col.copy(body)
    if (c.stripe) col.lerp(new T.Color(c.stripe), 0.7 * smooth(0.3, 0.7, sin(z * 140 + sin(y * 40 + x * 30) * 1.5)))
    if (c.tortie) col.lerp(new T.Color(c.tortie), smooth(0.1, 0.3, wave(x + off, y, z, 40)))
    if (c.white && (tag === 'chest' || tag === 'paw' || tag === 'muzzle' || (tag === 'leg' && y < 0.06) || (tag === 'body' && y < 0.16))) col.set(0xe8e2d6)
    if (tag === 'muzzle' && !c.white) col.lerp(new T.Color(0xd8ccb8), 0.3)
    return col
  })
  const eyes = new T.Color(pick(r, [0x9aa83a, 0xc89a2a, 0x7aa05a]))
  attach(rig, named.head, (b) => {
    for (const s of sides) {
      b.rod([s * 0.022, 0.295, 0.175], [s * 0.03, 0.33, 0.172], 0.016, c.body, 4, 0.001)
      b.ball(s * 0.017, 0.278, 0.208, 0.018, 0.014, 0.009, eyes, null, 6)
      b.ball(s * 0.017, 0.278, 0.212, 0.005, 0.012, 0.004, 0x0e0a08, null, 4)
    }
    b.ball(0, 0.262, 0.227, 0.009, 0.006, 0.005, 0xb07a6a, null, 4)
  })
  attach(rig, named.tail, (b) => {
    // Carried up and curving forward at the tip.
    const pts = []
    for (let i = 0; i <= 8; i++) {
      const f = i / 8
      pts.push([0, 0.22 + 0.2 * f, -0.15 - 0.06 * sin(f * 2.2) + 0.03 * f * f])
    }
    tube(b, pts, 0.013, 0.009, c.stripe && r() < 0.5 ? c.stripe : c.body, 5)
  })
  return finish({ kind: 'cat', root, named, at, size, gait: t.gait })
}

function finish(m) {
  m.phase = 0
  m.graze = 0
  m.seed = (m.root.id * 0.618) % 1
  return m
}
void hypot
