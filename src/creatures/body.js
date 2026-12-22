// What the sculpted four-legged animals share: a few dozen rounded shapes
// tied to bones, blended into one smooth skin (see sculpt.js) and covered in
// hair or wool (coat.js). A kind's shape is built once and shared; each
// animal gets its own bones, size and coat. walk() moves any of them. The
// kinds are in cattle.js and dogs-cats.js; beasts.js gathers them.
import * as T from 'three'
import { field, surfaceSteps } from './sculpt.js'
import { naps } from './coat.js'

const { sin, cos, PI, max, min, floor, hypot } = Math
const tau = PI * 2
export const sides = [-1, 1]
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const pick = (r, list) => list[floor(r() * list.length)]
// Smooth noise from a few sines, for patches, brindling and tabby stripes.
export const wave = (x, y, z, k) => (sin(x * k + sin(z * k * 0.7)) + sin(y * k * 1.3 + sin(x * k * 0.6)) + sin(z * k * 1.1 + sin(y * k * 0.8))) / 3

// ---- The shared machinery.

const made = new Map()
// A kind's skeleton and skin. `def` gives bones as { name: [parent, x, y, z] }
// in the order they are made, and shapes as for sculpt.js.
// `coarse` above 1 meshes on a wider grid: fewer triangles for animals seen
// in numbers or from afar. A kind made from cross-sections (sections.js)
// brings its own `mesh(coarse)` steps instead of shapes.
export function* template(key, make, coarse = 1) {
  const id = coarse === 1 ? key : key + '@' + coarse
  if (made.has(id)) return made.get(id)
  const def = make()
  const f = def.mesh ? null : field(def.shapes, def.k)
  const body = def.mesh ? yield* def.mesh(coarse) : yield* surfaceSteps(f, def.h * coarse)
  const t = { ...def, f, body }
  made.set(id, t)
  return t
}
// Bones under a new root for one animal, each bound at its rest place.
export function bones(rig, parent, t) {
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
// `cover(tag)` names what grows there (see naps in coat.js).
export function clothe(rig, t, named, paint, cover = () => 'hair') {
  const B = t.body
  const color = new Float32Array(B.count * 3)
  const nap = new Float32Array(B.count * 4)
  const flow = t.flow || (t.flow = lie(B))
  for (let i = 0; i < B.count; i++) {
    nap.set(naps[bare[B.tags[i]] || cover(B.tags[i], B.pos[i * 3 + 1])], i * 4)
    const c = paint(B.pos[i * 3], B.pos[i * 3 + 1], B.pos[i * 3 + 2], B.tags[i], B.norm[i * 3], B.norm[i * 3 + 1], B.norm[i * 3 + 2])
    // Darker in the creases and underneath, lighter along the back.
    const ao = 0.6 + 0.4 * B.ao[i]
    const top = 0.92 + 0.12 * B.norm[i * 3 + 1]
    color[i * 3] = c.r * ao * top
    color[i * 3 + 1] = c.g * ao * top
    color[i * 3 + 2] = c.b * ao * top
  }
  rig.skin({ pos: B.pos, norm: B.norm, color, nap, flow, index: B.index, bones: B.bones.map((k) => (k ? named[k] : null)), weights: B.weights })
}
// Parts that are never haired, whatever the animal.
const bare = { hoof: 'horn', nose: 'wet', muzzle: 'hair' }
// Which way the hair lies: back from the nose, along the body to the tail
// and down the legs, always flat to the skin.
function lie(B) {
  const flow = new Float32Array(B.count * 3)
  for (let i = 0; i < B.count; i++) {
    const tag = B.tags[i]
    const down = tag === 'leg' || tag === 'shank' || tag === 'haunch' || tag === 'paw' || tag === 'tail'
    const head = tag === 'head' || tag === 'face' || tag === 'muzzle' || tag === 'cheek' || tag === 'jaw' || tag === 'lip'
    const d = down ? [0, -1, -0.15] : head ? [0, 0.45, -1] : [0, -0.35, -1]
    const n = [B.norm[i * 3], B.norm[i * 3 + 1], B.norm[i * 3 + 2]]
    const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]
    const f = [d[0] - n[0] * k, d[1] - n[1] * k, d[2] - n[2] * k]
    const l = hypot(...f)
    if (l > 0.05) for (let a = 0; a < 3; a++) flow[i * 3 + a] = f[a] / l
  }
  return flow
}
// A point on the surface, cast from `from` along `dir`, in the model frame.
export const onSkin = (t, from, dir) => t.f.cast(...from, ...dir)
// Draw rigid parts on a bone, given in the model frame.
export function attach(rig, bone, draw) {
  rig.on(bone, draw, new T.Matrix4())
}
// A tapering tube along points, drawn on a bone in the model frame.
export function tube(b, pts, r0, r1, color, n = 6) {
  for (let i = 1; i < pts.length; i++) {
    const f0 = (i - 1) / (pts.length - 1),
      f1 = i / (pts.length - 1)
    b.rod(pts[i - 1], pts[i], r0 + (r1 - r0) * f0, color, n, r0 + (r1 - r0) * f1)
  }
}
export const ellipse = (shapes) => (c, r, bone, tag, rot) => shapes.push({ type: 'ell', c, r, bone, tag, rot })
export const capsule = (shapes) => (a, b, ra, rb, bone, tag, sx) => shapes.push({ type: 'cone', a, b, ra, rb, bone, tag, sx })
// A four-legged kind's legs: for each, the top joint, the middle joint
// (knee or hock) and the foot, left side; the right is the mirror.
export function legBones(bonesOut, legs) {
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
// Dogs and cats bring their own way of going (paws.js).
export function walk(m, t, dt, speed, graze = 0, look = 0) {
  if (m.go) return m.go(t, dt, speed, graze, look)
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

export function finish(m) {
  m.phase = 0
  m.graze = 0
  m.seed = (m.root.id * 0.618) % 1
  return m
}
