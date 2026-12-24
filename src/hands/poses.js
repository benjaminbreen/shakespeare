// What Will's body does at a crate: prising a lid, putting a boot through
// the side, and holding a lion's head before his own. They run after the
// town has posed him for the frame, as his reach for a purse does
// (src/play/filch.js).
import { vec } from '../players/geometry.js'
import { plant, pose, palm, angle, pulse } from '../play/filch.js'
import { made } from '../ideas/stages/props.js'
import { finish as F } from '../things/surfaces.js'

const { sin, PI, max, min } = Math
const ease = (x, a, b) => {
  const t = min(1, max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
let blade = null
// A short thick-backed knife, the kind anyone had at his belt for his meat.
const knife = () =>
  made((b) => {
    b.kind = F.oak
    b.lathe(0, 0, 0, [[-0.05, 0.002], [-0.049, 0.0115], [-0.015, 0.0095], [0.03, 0.0105], [0.046, 0.0115], [0.048, 0.002]], 0x4d301c, 12, 0.72)
    b.kind = F.metal
    b.box(0, 0.09, 0, 0.0026, 0.09, 0.016, 0xb7b6ae)
    b.box(0, 0.138, -0.0025, 0.0022, 0.018, 0.0095, 0xb7b6ae)
  })

// `edge` is where the point goes in under the lid and `top` where the other
// hand steadies it, both in the world. `work` is 0 to 1 through each push.
export function pry(will, edge, top, q, work) {
  const { root, hips, hip, spine, head, limbs: [right, left] } = will
  const w = pulse(q, 0, 0.09, 0.93, 1)
  if (w <= 0) return stow()
  const at = root.worldToLocal(edge.clone()), other = root.worldToLocal(top.clone())
  const low = ease(1.17 - at.y, 0, 0.71), push = sin(PI * work)
  const drop = 0.07 + 0.34 * low
  plant(will, q, -0.02 + 0.02 * push, hip - drop, w, 0, 0.12 * w)
  const pitch = 0.3 + 0.36 * low + 0.05 * push
  pose(spine, w, pitch, 0.16 - 0.08 * push, -0.05)
  pose(head, w, 0.14 - 0.1 * push, -0.12, 0.05)
  at.y += 0.045 - 0.045 * push
  at.x -= 0.075
  at.z -= 0.045 + 0.02 * push
  palm(will, right, at, angle(-1.18 + 0.3 * push, 0.42, 0), w)
  right.grasp?.(0.98, 0.5)
  other.y += 0.03
  other.x += 0.06
  palm(will, left, other, angle(-1.45, -0.35, 0), w)
  left.grasp?.(0.16, 0.4)
  if (!blade) {
    blade = knife()
    blade.traverse((o) => o.isMesh && (o.castShadow = false))
  }
  if (blade.parent !== right.wrist) right.wrist.add(blade)
  blade.visible = w > 0.5
  blade.position.set(0.024, -0.1, 0.02)
  blade.rotation.set(0.25, 0, 0)
}
export function stow() {
  if (blade) blade.visible = false
}

// Twice with the flat of the right boot. `q` runs over both kicks.
export const blows = [0.3, 0.76]
export function kick(will, q) {
  const { hips, spine, head, limbs: [right, left] } = will
  let lift = 0, out = 0
  for (const at of blows) {
    lift = max(lift, pulse(q, at - 0.22, at - 0.07, at + 0.05, at + 0.2))
    out = max(out, pulse(q, at - 0.06, at, at + 0.03, at + 0.12))
  }
  if (!lift) return
  pose(right.thigh, lift, -1.02 - 0.22 * out, 0, -0.06)
  pose(right.knee, lift, 1.5 - 1.22 * out, 0, 0)
  pose(right.ankle, lift, -0.3 * out - 0.1, 0, 0)
  hips.position.z -= 0.05 * lift - 0.07 * out
  pose(spine, lift, -0.12 - 0.16 * out, 0.12, 0)
  pose(head, lift, 0.22 + 0.12 * out, -0.1, 0)
  for (const [limb, d] of [[right, -1], [left, 1]]) {
    pose(limb.shoulder, lift, 0.35 * (d < 0 ? 1 : -0.6), 0, d * (0.55 + 0.25 * out))
    pose(limb.elbow, lift, -0.85, 0, 0)
    limb.grasp?.(0.95, 0.5)
  }
}

// Both hands on the front corners of the lid, until it is set down.
export function lift(will, a, b, q) {
  const { root, spine, head, limbs: [right, left] } = will
  const w = pulse(q, 0, 0.16, 0.66, 1)
  pose(spine, w, 0.36, 0, 0)
  pose(head, w, 0.16, 0, 0)
  for (const [limb, at, d] of [[right, a, -1], [left, b, 1]]) {
    const p = root.worldToLocal(at.clone())
    p.y += 0.02
    palm(will, limb, p, angle(-1.3, d * 0.3, 0), w)
    limb.grasp?.(0.7, 0.4)
  }
}

// The lion's head goes on over his own, with his face at the hole in its
// neck, and he steadies it with both hands.
export function wear(will, mask, q) {
  const { root, hips, spine, head, limbs: [right, left], height } = will
  const w = pulse(q, 0, 0.2, 0.82, 1), roar = pulse(q, 0.26, 0.36, 0.7, 0.8)
  const lean = 0.18 * roar
  pose(spine, w, -0.06 + lean, 0.05 * sin(q * 70) * roar, 0)
  const y = 1.8 - 0.02 * roar, z = 0.035 + 0.06 * roar + 0.34 * (1 - w ** 3)
  for (const [limb, d] of [[right, -1], [left, 1]]) {
    palm(will, limb, vec(d * 0.15, 0.74 + (y - 0.33 - 0.74) * w, z + 0.02), angle(-1.5, d * 0.9, d * 0.55), min(1, w * 1.6))
    limb.grasp?.(0.5, 0.4)
  }
  pose(head, w, 0.05, 0, 0)
  root.updateWorldMatrix(true, false)
  mask.visible = w > 0.03
  mask.position.set(0, 0.92 + (y - 0.92) * w, z)
  mask.position.applyMatrix4(root.matrixWorld)
  mask.quaternion.copy(root.quaternion).multiply(angle(-0.12 + 0.25 * roar, 0, 0.05 * sin(q * 46) * roar))
  mask.scale.setScalar(height * 1.25)
}

// A hand put down among the straw.
export function stroke(will, at, q) {
  const { root, hip, spine, head, limbs: [right] } = will
  const w = pulse(q, 0, 0.22, 0.8, 1)
  const point = root.worldToLocal(at.clone()), low = ease(1.17 - point.y, 0, 0.71)
  plant(will, q, 0.02, hip - 0.06 - 0.3 * low, w, 0, 0.1 * w)
  pose(spine, w, 0.38 + 0.4 * low, 0.24, 0)
  pose(head, w, 0.2, -0.2, 0.1)
  point.z += 0.03 * sin(q * 26)
  point.y += 0.02
  palm(will, right, point, angle(-1.4, 0.35, 0), w)
  right.grasp?.(0.2, 0.3)
}
