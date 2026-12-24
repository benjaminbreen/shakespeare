// A crate that has been opened, or is being opened. The street draws its
// crates together in one mesh, so one with its lid off is taken out of that
// and drawn here: the same boards, a lid of its own, and what is inside.
//
// The street's code calls `put` whenever it would have drawn the crate, so
// it can still be pushed, knocked and rolled out of the way.
import * as T from 'three'
import { Frame, stocks } from '../places/craft.js'
import { crateLid, crateSides } from '../places/street-cargo.js'
import { packed, unpack } from './goods.js'

const { sin, cos, PI, min, max } = Math
const smooth = (x) => ((x = min(1, max(0, x))), x * x * (3 - 2 * x))

let shapes = null
function shape(name) {
  shapes ??= {}
  if (shapes[name]) return shapes[name]
  const b = new Frame(new T.Group())
  if (name === 'lid') crateLid(b)
  else {
    crateSides(b, name === 'stove')
    // The boards from inside, and the floor.
    for (let i = 0; i < 4; i++)
      if (name !== 'stove' || i) b.local(0, 0, 0, (i * PI) / 2, () => {
        for (let j = 0; j < 5; j++) b.box(0, 0.098 + j * 0.192, 0.351, 0.7, 0.184, 0.028, j % 2 ? 0x6e4c2f : 0x7d5836, null, 'wood')
      })
      else for (let j = 0; j < 2; j++) b.box(0, 0.098 + j * 0.192, 0.351, 0.7, 0.184, 0.028, 0x6e4c2f, null, 'wood')
    b.box(0, 0.02, 0, 0.7, 0.03, 0.7, 0x4a3320, null, 'wood')
  }
  b.finish(b.g, stocks())
  return (shapes[name] = b.g.children[0].geometry)
}
// One of the street's own instances, so that it has the same colour and the
// same program as it had before.
function board(name, tint) {
  const m = new T.InstancedMesh(shape(name), stocks().wood, 1)
  m.setMatrixAt(0, new T.Matrix4())
  m.setColorAt(0, new T.Color(tint ?? 0xffffff))
  m.castShadow = m.receiveShadow = true
  m.frustumCulled = false
  return m
}

// `side` is which of its four sides Will is at, as a quarter turn. `lean`
// says where there is room for the lid: -1 to his left, 1 to his right, 0
// for nowhere, and then it stays on top, pushed back.
export function casing(p, { what, side = 0, lean = -1, broken = false, left = Infinity }) {
  const s = p.r / 0.4, h = p.h
  const group = new T.Group(), inner = new T.Group(), hinge = new T.Group()
  group.name = 'Opened crate'
  let box = board(broken ? 'stove' : 'open', p.tint)
  const lid = board('lid', p.tint)
  box.scale.set(s, h, s)
  lid.scale.set(s, h, s)
  inner.rotation.y = (side * PI) / 2
  if (broken) box.rotation.y = inner.rotation.y
  hinge.rotation.order = 'YXZ'
  hinge.add(lid)
  const goods = packed(what, 0.336 * s, h)
  inner.add(goods.group, hinge)
  group.add(box, inner)
  const back = 0.38 * s
  let gone = goods.items.length - min(goods.items.length, left)
  for (let i = 0; i < gone; i++) goods.items[i].visible = false

  // The lid from shut (0), prised up along the front (to 1), to off (2).
  const rest = () => {
    if (!lean) return { x: 0, y: h * 1.0, z: -0.24 * s, rx: 0.06, ry: 0.5, rz: 0 }
    const a = 1.2
    return { x: lean * (0.42 * s + 0.39 * s * cos(a)), y: 0.39 * s * sin(a) + 0.01, z: 0.03, rx: 0, ry: 0, rz: -lean * a }
  }
  let state = 0
  function open(k) {
    state = k
    const up = min(1, k) * 0.2, off = smooth(k - 1)
    // Turned about its far edge while the front is prised.
    const cy = h * 0.97 + sin(up) * back, cz = -back + cos(up) * back
    const r = rest(), arc = sin(PI * off) * 0.24
    hinge.position.set(r.x * off, cy + (r.y - cy) * off + arc, cz + (r.z - cz) * off)
    hinge.rotation.set(-up * (1 - off) + r.rx * off, r.ry * off, r.rz * off)
    // The boards of the lid are drawn at the crate's own height.
    lid.position.set(0, -h * 0.97, 0)
    // Before the lid is up there is nothing to be seen in it.
    goods.group.visible = k > 0.02
  }
  open(broken ? 2 : 0)

  return {
    p, what, group, goods, side, open, broken,
    get at() {
      return state
    },
    card: null,
    look: null,
    put(root, position, turn) {
      if (group.parent !== root) root.add(group)
      group.position.copy(position)
      group.quaternion.copy(turn)
    },
    // The next one to hand, taken out of the box, in the world.
    take() {
      const o = goods.items[gone]
      if (!o) return null
      gone++
      o.updateWorldMatrix(true, false)
      const at = new T.Vector3(), q = new T.Quaternion(), k = new T.Vector3()
      o.matrixWorld.decompose(at, q, k)
      const one = o.clone()
      one.position.copy(at)
      one.quaternion.copy(q)
      one.scale.copy(k)
      o.visible = false
      return one
    },
    putBack() {
      if (gone) goods.items[--gone].visible = true
    },
    // The way its front faces, for the eye.
    face() {
      group.updateMatrixWorld()
      const v = new T.Vector3(0, 0, 1).transformDirection(inner.matrixWorld)
      return Math.atan2(v.x, v.z)
    },
    // A point of the box, in the crate's own measure, in the world. The
    // front edge of the lid is (0, 1, 1).
    point(x, y, z, out = new T.Vector3()) {
      inner.updateWorldMatrix(true, false)
      return out.set(x * 0.38 * s, y * h, z * 0.38 * s).applyMatrix4(inner.matrixWorld)
    },
    // The same on the lid, wherever that is now: x and z from -1 to 1.
    onLid(x, z, out = new T.Vector3()) {
      hinge.updateWorldMatrix(true, false)
      return out.set(x * 0.38 * s, 0, z * 0.38 * s).applyMatrix4(hinge.matrixWorld)
    },
    jolt(a) {
      inner.rotation.x = a
      box.rotation.x = a
    },
    stave() {
      if (this.broken) return
      this.broken = true
      const next = board('stove', p.tint)
      next.scale.copy(box.scale)
      next.rotation.y = inner.rotation.y
      group.add(next)
      box.removeFromParent()
      box.dispose()
      box = next
      open(2)
    },
    dispose() {
      box.dispose()
      lid.dispose()
      unpack(goods.group)
      group.removeFromParent()
    },
  }
}
