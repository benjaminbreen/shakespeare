// A long merged mesh is drawn whole whenever any of it is in view. Split
// it into pieces along z, so the renderer can leave out the pieces behind
// the camera, and a range test can hide those lost in the haze. The pieces
// share the original's vertices and differ only in their triangles.
import * as T from 'three'

const box = new T.Box3(), v = new T.Vector3()

// Replace `mesh` under its parent with pieces `size` metres long. Returns
// the pieces, each with `centre` and `radius` in the mesh's own space, or
// the mesh itself when it is too small to be worth it.
export function chunked(mesh, size = 110, least = 6000) {
  const g = mesh.geometry, index = g?.index, pos = g?.attributes.position
  const whole = [mesh]
  if (!index || !pos || !mesh.parent || index.count < least * 3 || g.groups.length || g.morphAttributes.position) return whole
  if (g.drawRange.start !== 0 || g.drawRange.count < index.count) return whole
  const buckets = new Map(), at = index.array
  for (let i = 0; i < at.length; i += 3) {
    const k = Math.floor((pos.getZ(at[i]) + pos.getZ(at[i + 1]) + pos.getZ(at[i + 2])) / 3 / size)
    let b = buckets.get(k)
    if (!b) buckets.set(k, (b = []))
    b.push(at[i], at[i + 1], at[i + 2])
  }
  if (buckets.size < 2) return whole
  const out = []
  for (const tri of buckets.values()) {
    const piece = new T.BufferGeometry()
    for (const name in g.attributes) piece.setAttribute(name, g.attributes[name])
    piece.setIndex(new T.BufferAttribute(new (pos.count > 65535 ? Uint32Array : Uint16Array)(tri), 1))
    box.makeEmpty()
    for (const i of tri) box.expandByPoint(v.fromBufferAttribute(pos, i))
    piece.boundingBox = box.clone()
    piece.boundingSphere = box.getBoundingSphere(new T.Sphere())
    const m = new T.Mesh(piece, mesh.material)
    m.name = mesh.name
    m.castShadow = mesh.castShadow
    m.receiveShadow = mesh.receiveShadow
    m.renderOrder = mesh.renderOrder
    m.customDepthMaterial = mesh.customDepthMaterial
    m.layers.mask = mesh.layers.mask
    m.userData = { ...mesh.userData }
    m.position.copy(mesh.position)
    m.quaternion.copy(mesh.quaternion)
    m.scale.copy(mesh.scale)
    m.centre = piece.boundingSphere.center
    m.radius = piece.boundingSphere.radius
    out.push(m)
  }
  const parent = mesh.parent, place = parent.children.indexOf(mesh)
  parent.remove(mesh)
  // Keep the order of the children, for anything that counts them.
  parent.children.splice(place, 0, ...out)
  for (const m of out) m.parent = parent
  // The index alone was the original's own; the vertices live on.
  g.setIndex(null)
  return out
}

// Show the pieces within `reach` metres of a point on the ground.
export function inReach(pieces, x, z, reach) {
  for (const m of pieces)
    if (m.centre) m.visible = Math.hypot(m.centre.x - x, m.centre.z - z) < m.radius + reach
}
