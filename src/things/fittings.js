// Keep furniture in the room's existing batches. The record describes a
// point on the usable surface. The key is stable across streaming visits.
import { Vector3, Quaternion } from 'three'

const groups = new Set()
const { sin, cos, round } = Math
export function fitting(b, kind, x, y, z, { w = 0.5, d = 0.46, h = 0.45, yaw = 0, ...options } = {}) {
  const p = new Vector3(x, y, z).applyMatrix4(b.frame)
  const angle = yaw + Math.atan2(b.frame.elements[8], b.frame.elements[10])
  const f = { kind, w, d, h, local: p, angle, ...options }
  ;(b.fittings ??= []).push(f)
  return f
}

// Resolve the transform only once, after the builder attaches its parent.
// Lids use the local coordinates of the batch, including on Bankside.
export function mountFittings(b, meshes, mats) {
  if (!b.fittings?.length || !meshes.length) return
  const group = { root: b.g, items: b.fittings, meshes }
  b.fittings = null
  for (const f of group.items) {
    f.group = group
    if (f.lid) {
      const geo = meshes.find((o) => o.material === mats.wood)?.geometry
      if (geo) f.move = hinge(f, geo)
    }
  }
  groups.add(group)
  meshes[0].geometry.addEventListener('dispose', () => groups.delete(group))
}

function resolve(group) {
  group.root.updateWorldMatrix(true, false)
  const m = group.root.matrixWorld
  for (const f of group.items) {
    const p = f.local.clone().applyMatrix4(m)
    if (!f.moved) {
      f.x = p.x
      f.z = p.z
    }
    f.y = p.y
    f.id = [f.kind, round(p.x * 100), round(p.y * 100), round(p.z * 100)].join('.')
    f.yaw = f.angle + Math.atan2(m.elements[8], m.elements[10])
  }
  group.ready = true
}

export function collectFittings(place, list, warm) {
  list.length = 0
  for (const group of groups) {
    let root = group.root
    group.visible = root.visible
    if (!root.visible && !warm?.has(root.userData.owner)) continue
    while (root && root !== place.root && (root.visible || root === group.root)) root = root.parent
    if (root !== place.root) continue
    if (!group.ready) resolve(group)
    for (const f of group.items) list.push(f)
  }
  return list
}

function hinge(f, geo) {
  const { position, normal } = geo.attributes
  const [first, last] = f.lid
  const a = f.angle
  const axis = new Vector3(cos(a), 0, -sin(a))
  const pivot = f.local.clone().add(new Vector3((-sin(a) * f.d) / 2, 0, (-cos(a) * f.d) / 2))
  const q = new Quaternion(),
    v = new Vector3()
  const originals = [position, normal].map((attr) => attr.array.slice(3 * first, 3 * last))
  return (amount) => {
    // Stop just short of the wall even when the box is against it.
    q.setFromAxisAngle(axis, -1.46 * amount)
    for (const [i, attr] of [position, normal].entries()) {
      const src = originals[i]
      for (let j = 0; j < src.length; j += 3) {
        v.fromArray(src, j)
        if (!i) v.sub(pivot)
        v.applyQuaternion(q)
        if (!i) v.add(pivot)
        v.toArray(attr.array, first * 3 + j)
      }
      attr.addUpdateRange(first * 3, src.length)
      attr.needsUpdate = true
    }
  }
}

// A hollow linen coffer. Keep the hasp, hinge straps and pegs on the
// moving board, and the lock plate on the front of the case.
export function coffer(b, x, y, z, w = 1, d = 0.52, yaw = 0, h = 0.57) {
  b.local(x, y, z, yaw, () => {
    const board = (x, y, z, w, h, d, c) => b.box(x, y, z, w, h, d, c, null, 'wood')
    const edge = 0xa96939,
      oak = 0x744024,
      iron = 0x372825,
      gold = 0xd29b51
    const lid = h - 0.065
    board(0, 0.071, 0, w - 0.05, 0.052, d - 0.04, 0x402319)
    for (const s of [-1, 1]) {
      board(s * (w / 2 - 0.05), lid / 2, 0, 0.063, lid, d - 0.084, oak)
      board(0, lid / 2, s * (d / 2 - 0.048), w - 0.04, lid, 0.052, oak)
      board(0, 0.103, s * (d / 2 - 0.023), w - 0.032, 0.038, 0.022, edge)
      board(s * w * 0.335, lid / 2, 0, 0.042, lid, d - 0.02, iron)
      for (const v of [0.12, lid - 0.072]) board(s * w * 0.335, v, d / 2 - 0.009, 0.016, 0.016, 0.012, gold)
      // Two folded lengths of linen and wool inside the box.
      for (let i = 0; i < 3; i++)
        b.box(
          s * w * 0.197,
          0.14 + i * 0.078,
          0,
          w * 0.368,
          0.077,
          d * 0.64,
          [0x936042, 0xeedbb9, s < 0 ? 0x405764 : 0x9d3940][i],
          null,
          'cloth',
        )
    }
    board(0, lid - 0.073, d / 2 - 0.012, 0.121, 0.137, 0.027, iron)
    board(0, lid - 0.087, d / 2 + 0.005, 0.023, 0.04, 0.009, gold)
    const f = fitting(b, 'chest', 0, lid, 0, { w, d, h })
    const first = b.bins.get('wood').pos.length / 3
    board(0, lid + 0.033, 0, w, 0.066, d, edge)
    board(0, lid + 0.06, 0, w - 0.049, 0.022, d - 0.056, oak)
    for (const s of [-1, 1]) board(s * w * 0.335, lid + 0.057, 0, 0.045, 0.031, d + 0.008, iron)
    board(0, lid - 0.006, d / 2 + 0.006, 0.057, 0.092, 0.018, gold)
    f.lid = [first, b.bins.get('wood').pos.length / 3]
  })
}

// A scorch is baked into the original batch only when the burn reaches
// a new stage. Keep the mark even when a room streams out and back in.
const spot = new Vector3()
export function scorch(f, stage) {
  if (!stage || f.scorch >= stage) return
  const shade = 0.41 ** (stage - (f.scorch || 0))
  f.scorch = stage
  const c = cos(f.angle),
    s = sin(f.angle)
  const upright = f.kind === 'timber' || f.kind === 'hanging'
  const h = upright ? f.h * 0.54 : f.kind === 'rug' ? 0.04 : 0.51
  for (const mesh of f.group.meshes) {
    const { position, color } = mesh.geometry.attributes
    if (!color || !mesh.material.vertexColors) continue
    let lo = Infinity,
      hi = -1
    for (let i = 0; i < position.count; i++) {
      spot.fromBufferAttribute(position, i).sub(f.local)
      if (
        Math.abs(spot.y) > h ||
        Math.abs(spot.x * c - spot.z * s) > f.w * 0.53 + 0.04 ||
        Math.abs(spot.x * s + spot.z * c) > f.d * 0.53 + 0.04
      )
        continue
      const k =
        shade +
        (0.83 - shade) * Math.max(0, Math.sin(13 * spot.x + 17 * spot.z + spot.y) * 0.31 + (0.26 * spot.y) / h)
      color.setXYZ(i, color.getX(i) * k, color.getY(i) * k * 0.86, color.getZ(i) * k * 0.78)
      lo = Math.min(lo, i)
      hi = i
    }
    if (hi >= 0) {
      color.addUpdateRange(lo * 3, (hi - lo + 1) * 3)
      color.needsUpdate = true
    }
  }
}
