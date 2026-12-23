// What the four-legged animals other than horses share: one smooth skin tied
// to bones and covered in hair or wool (coat.js). A kind's shape is built
// once and shared; each animal gets its own bones, size and coat. The kinds
// are in cattle.js, pigs.js and dogs-cats.js; beasts.js gathers them.
import * as T from 'three'
import { naps } from './coat.js'

const { sin, max, min, floor, hypot } = Math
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
// in the order they are made, and `mesh(def, coarse)`, the steps that make
// its body: from cross-sections for dogs and cats (sections.js), from
// blended shapes for the cloven-footed (net.js). `coarse` above 1 asks for
// fewer triangles, for animals seen in numbers or from afar.
export function* template(key, make, coarse = 1) {
  const id = coarse === 1 ? key : key + '@' + coarse
  if (made.has(id)) return made.get(id)
  const def = make()
  const t = { ...def, ...(yield* def.mesh(def, coarse)) }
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
    nap.set(naps[bare[B.tags[i]] || cover(B.tags[i], B.pos[i * 3 + 1], B.pos[i * 3], B.pos[i * 3 + 2])], i * 4)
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
// Draw rigid parts on a bone, given in the model frame.
export function attach(rig, bone, draw) {
  rig.on(bone, draw, new T.Matrix4())
}
// Move a beast's legs, back, head and tail by the distance walked. Each kind
// brings its own way of going: paws.js for dogs and cats, hoofed.js for
// cattle and sheep. `graze` from 0 to 1 puts the head to the ground.
export const walk = (m, t, dt, speed, graze = 0, look = 0) => m.step(m, t, dt, speed, graze, look)

export function finish(m) {
  m.phase = 0
  m.graze = 0
  m.seed = (m.root.id * 0.618) % 1
  return m
}
