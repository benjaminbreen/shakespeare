// A register of what things are. A builder calls mark() at the place it
// makes a book, a loaf or a tree, and the game can then say what lies under
// the pointer. Moving things (people, birds, the dog) register a source that
// reports where they are now. Scenery is merged into a few meshes for speed,
// so the meshes themselves cannot say which book is which.
import { Vector3 } from 'three'
import { leftOut, lookingIn } from '../world/cutaway.js'
import { Ware, wareOf } from './ware.js'
import { ballad } from './books.js'

const marks = []
const sources = new Set()
const v = new Vector3()

// b is the batch being built. x, y, z are in its present frame, r is the
// reach of the thing in metres and tall is half its height when it stands
// taller than it is wide. thing is its catalogue entry.
export function mark(b, x, y, z, r, thing, tall = 0) {
  if (!thing || b?.near) return null
  v.set(x, y, z)
  if (b?.frame) v.applyMatrix4(b.frame)
  // A jug in the catalogue is any jug. One that is marked is a jug by itself.
  if (thing.key && Object.hasOwn(wareOf, thing.key)) {
    const seed = v.x * 911 + v.y * 53 + v.z * 17
    thing = thing.key === 'ballad' ? ballad(seed) : new Ware(wareOf[thing.key], seed, { r })
  }
  const m = { root: b?.g || b?.root || (b?.isObject3D ? b : null), x: v.x, y: v.y, z: v.z, r, tall, thing }
  marks.push(m)
  return m
}
// Its front is the +z side of the frame it was built in, for whoever looks
// at it closely. A thing with two sides is seen as well from the back.
export function fronted(b, m, both = false) {
  if (m && b?.frame) m.face = Math.atan2(b.frame.elements[8], b.frame.elements[10])
  if (m && both) m.both = true
  return m
}
// A piece that leaves a static batch gets its label from watch() instead.
export function unmark(m) {
  const i = marks.lastIndexOf(m)
  if (i !== -1) marks.splice(i, 1)
}
// fn() returns a list of { x, y, z, r, tall, thing } in world coordinates.
export function watch(fn) {
  sources.add(fn)
  return () => sources.delete(fn)
}
function shown(root, seen) {
  if (!root) return true
  let known = seen.get(root)
  if (known === undefined) {
    known = false
    for (let o = root; o; o = o.parent) {
      if (!o.visible) break
      if (o.isScene) known = true
    }
    seen.set(root, known)
  }
  return known
}
// Drop the marks of a district that has been taken down. One still being
// built stands outside the scene until it is done, and keeps its marks.
export function prune() {
  for (let i = marks.length - 1; i >= 0; i--) {
    let o = marks[i].root
    if (!o) continue
    while (o.parent) o = o.parent
    if (o.isScene) marks[i].stood = true
    else if (marks[i].stood) marks.splice(i, 1)
  }
}
// A mark where it is in the world.
function placed(m) {
  v.set(m.x, m.y, m.z)
  if (m.root) v.applyMatrix4(m.root.matrixWorld)
  const out = { x: v.x, y: v.y, z: v.z, r: m.r, tall: m.tall, thing: m.thing }
  if (m.look) out.look = m.look
  if (m.reach) out.reach = m.reach
  if (m.box) out.box = m.box
  if (m.again) out.again = m.again
  if (m.box) out.root = m.root
  // `turn` is how a thing with no front is turned.
  for (const k of ['face', 'turn']) {
    if (m[k] === undefined) continue
    v.set(Math.sin(m[k]), 0, Math.cos(m[k]))
    if (m.root) v.transformDirection(m.root.matrixWorld)
    out[k] = Math.atan2(v.x, v.z)
  }
  if (m.face !== undefined && m.both) out.both = true
  return out
}
// Everything now in the world, in world coordinates.
export function all(from = null) {
  const seen = new Map()
  const out = []
  for (const m of marks) {
    // The goods in the shops are many and stand still. One too far off to be
    // named is passed over.
    if (from && m.box && m.at && Math.hypot(m.at.x - from.x, m.at.z - from.z) > 24) continue
    if (!shown(m.root, seen)) continue
    m.stood = true
    out.push(placed(m))
  }
  for (const fn of sources) for (const m of fn() || []) if (m?.thing) out.push(m)
  return out
}
// The same within `reach` metres of a point on the ground, for a caller that
// asks several times a second. Scenery stands still, so its place in the
// world is worked out once and kept.
export function near(x, z, reach, out = []) {
  const seen = new Map(), far = reach * reach
  for (const m of marks) {
    if (m.at === undefined) {
      if (!shown(m.root, seen)) continue
      m.root?.updateWorldMatrix(true, false)
      m.at = Object.assign(placed(m), { still: true })
    }
    const dx = m.at.x - x, dz = m.at.z - z
    if (dx * dx + dz * dz < far && shown(m.root, seen)) out.push(m.at)
  }
  for (const m of moving()) {
    const dx = m.x - x, dz = m.z - z
    if (dx * dx + dz * dz < far) out.push(m)
  }
  return out
}
// Only what moves, where it is now.
export function moving() {
  const out = []
  for (const fn of sources) for (const m of fn() || []) if (m?.thing) out.push(m)
  return out
}
// How far away a thing of this size can still be named.
// The camera stands farther off when it looks down into a room.
const range = (r) => Math.min(70, Math.max(lookingIn() ? 20 : 10, r * 55))

// The thing a ray from the eye meets first. depth is the distance to the
// surface drawn at that pixel, when known: a thing behind it is hidden.
export function pick(origin, direction, depth) {
  const hits = [],
    past = []
  for (const m of all(origin)) {
    let cx = m.x - origin.x,
      cy = m.y - origin.y,
      cz = m.z - origin.z
    if (m.tall) {
      // Slide the centre up or down its height to where the ray passes.
      const along = cx * direction.x + cy * direction.y + cz * direction.z
      const lift = origin.y + direction.y * along - m.y
      cy += Math.max(-m.tall, Math.min(m.tall, lift))
    }
    const along = cx * direction.x + cy * direction.y + cz * direction.z
    if (along < 0.15 || along > range(Math.max(m.r, m.tall || 0))) continue
    const off2 = cx * cx + cy * cy + cz * cz - along * along
    if (off2 > m.r * m.r || leftOut(m.x, m.y, m.z)) continue
    const enter = along - Math.sqrt(m.r * m.r - off2)
    const seen = depth == null || enter <= depth + Math.max(0.12, m.r * 0.6)
    ;(seen ? hits : past).push({ m, enter, along, off: Math.sqrt(Math.max(0, off2)) / m.r })
  }
  if (!hits.length) return null
  hits.sort((a, b) => a.enter - b.enter)
  // Among things at about the same distance, take the smallest the ray
  // passes through, so a pot is not lost inside the tree behind it. Between
  // things of a size, take the one whose middle is nearest the ray.
  const first = hits[0]
  let best = first
  for (const h of hits) {
    if (h.enter > first.enter + first.m.r * 2 + 0.1) break
    if (h.m.r < best.m.r * 0.8 || (h.m.r < best.m.r * 1.25 && h.off < best.off - 0.001)) best = h
  }
  // Will is often in front of what he is busy with. Then it is the thing the
  // player means, and not him.
  if (best.m.self) {
    const behind = hits.concat(past).filter((h) => !h.m.self && h.along > best.along - 0.3 && h.along < best.along + 4.5 && h.off < 0.85).sort((a, b) => a.off - b.off)[0]
    if (behind) best = behind
  }
  return { thing: best.m.thing, x: best.m.x, y: best.m.y, z: best.m.z, distance: best.along, m: best.m }
}
export const count = () => marks.length
