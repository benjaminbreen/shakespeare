// A long merged mesh is drawn whole whenever any of it is in view, and
// again in the sun's shadow map whenever any of it touches the shadow box.
// Split it into pieces, so the renderer can leave out the pieces behind the
// camera and outside the shadow box, and a range test can hide those lost
// in the haze. The pieces share the original's vertices and differ only in
// their triangles.
import * as T from 'three'

const box = new T.Box3(), v = new T.Vector3()

// Replace `mesh` under its parent with pieces `size` metres long: strips
// along z, or squares over x and z when `square` is set. Returns the
// pieces, each with `centre` and `radius` in the mesh's own space, or the
// mesh itself when it is too small to be worth it.
export function chunked(mesh, size = 110, least = 6000, square = false) {
  const g = mesh.geometry, index = g?.index, pos = g?.attributes.position
  const whole = [mesh]
  if (!index || !pos || !mesh.parent || index.count < least * 3 || g.groups.length || g.morphAttributes.position) return whole
  if (g.drawRange.start !== 0 || g.drawRange.count < index.count) return whole
  const buckets = new Map(), at = index.array
  // Plain numbers are read straight from their array, which is much quicker.
  const plain = pos.isBufferAttribute && !pos.normalized && pos.itemSize === 3 && pos.array instanceof Float32Array ? pos.array : null
  const along = plain ? (i, n) => plain[i * 3 + n] : (i, n) => (n ? pos.getZ(i) : pos.getX(i))
  for (let i = 0; i < at.length; i += 3) {
    const kz = Math.floor((along(at[i], 2) + along(at[i + 1], 2) + along(at[i + 2], 2)) / 3 / size)
    const k = square ? Math.floor((along(at[i], 0) + along(at[i + 1], 0) + along(at[i + 2], 0)) / 3 / size) * 4096 + kz : kz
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
    for (const i of tri) box.expandByPoint(plain ? v.fromArray(plain, i * 3) : v.fromBufferAttribute(pos, i))
    // Cloth that the wind moves in the shader reaches a little past its
    // resting place.
    box.expandByScalar(0.6)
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

// Split every large merged surface under `root` into squares `size` metres
// across. A builder's batch for one street or one market can be two
// hundred metres long. Whole, it is drawn in full from one end of it and
// sent whole through the shadow map from a street away. Only the plain
// batches the builders name 'Surface · …' are taken: nothing skinned,
// instanced or redrawn by a hook of its own.
const plain = T.Object3D.prototype.onBeforeRender, unshadowed = T.Object3D.prototype.onBeforeShadow
export function tiled(root, { size = 56, least = 8000, span = 70 } = {}) {
  const found = []
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.frustumCulled || !o.name.startsWith('Surface · ')) return
    if (o.onBeforeRender !== plain || o.onBeforeShadow !== unshadowed || Array.isArray(o.material)) return
    const g = o.geometry
    if (!g?.index || g.index.count < least * 3) return
    if (!g.boundingSphere) g.computeBoundingSphere()
    if (g.boundingSphere.radius >= span) found.push(o)
  })
  let pieces = 0
  for (const o of found) pieces += chunked(o, size, least, true).length
  return { split: found.length, pieces }
}

// A house row is a mesh for each material: plaster, timber, tiles, glass,
// brick and more. Each is a draw call in the view and another in the sun's
// shadow map, where the material makes no difference. Gather the triangles
// of every plain caster under `group` into one mesh that only casts, and
// let the rest stop casting. The shadows are the same triangles as before.
// Left to cast for themselves: anything skinned or instanced, cloth the
// wind moves, cut-out textures, and anything moved by a hook of its own.
const flip = { [T.FrontSide]: T.BackSide, [T.BackSide]: T.FrontSide, [T.DoubleSide]: T.DoubleSide }
const casters = new Map()
function caster(side) {
  if (!casters.has(side)) {
    // Drawn in the view it writes nothing; in the shadow map it is a caster
    // like any other. Shared by every group, so never thrown away.
    const m = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side })
    m.name = 'Shadow caster'
    m.dispose = () => {}
    casters.set(side, m)
  }
  return casters.get(side)
}
// A view that draws its own shadow map can leave the casters out of the
// picture altogether: hide them before the view is gathered and show them
// as the shadow map begins (river.js). Left alone they are drawn in the
// view too, writing nothing, and every other view's shadows still work.
export function casting(on) {
  for (const m of casters.values()) m.visible = on
}
const inverse = new T.Matrix4(), local = new T.Matrix4()
export function castAsOne(group, least = 2) {
  const sides = new Map()
  group.updateWorldMatrix(true, true)
  group.traverse((o) => {
    if (!o.isMesh || !o.castShadow || !o.visible || o.isSkinnedMesh || o.isInstancedMesh || o.customDepthMaterial) return
    if (o.onBeforeRender !== plain || o.onBeforeShadow !== unshadowed) return
    const m = o.material, g = o.geometry
    if (!m || Array.isArray(m) || m.alphaTest > 0 || m.transparent || !m.visible || !g?.attributes.position) return
    if (g.morphAttributes.position || m.name === 'Shadow caster') return
    // The side its shadow is drawn from, and the plain material that gives
    // the same.
    const side = flip[m.shadowSide ?? flip[m.side]]
    if (!sides.has(side)) sides.set(side, [])
    sides.get(side).push(o)
  })
  const made = []
  inverse.copy(group.matrixWorld).invert()
  for (const [side, list] of sides) {
    if (list.length < least) continue
    let points = 0, corners = 0
    const range = (o) => {
      const g = o.geometry, all = g.index ? g.index.count : g.attributes.position.count
      const start = Math.min(all, g.drawRange.start)
      return [start, Math.min(all - start, g.drawRange.count)]
    }
    for (const o of list) {
      points += o.geometry.attributes.position.count
      corners += range(o)[1]
    }
    const position = new Float32Array(points * 3)
    const index = new (points > 65535 ? Uint32Array : Uint16Array)(corners)
    let p = 0, k = 0
    for (const o of list) {
      const g = o.geometry, pos = g.attributes.position, [start, count] = range(o)
      local.multiplyMatrices(inverse, o.matrixWorld)
      const first = p / 3
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(local)
        position[p++] = v.x
        position[p++] = v.y
        position[p++] = v.z
      }
      if (g.index) for (let i = 0; i < count; i++) index[k++] = first + g.index.array[start + i]
      else for (let i = 0; i < count; i++) index[k++] = first + start + i
      o.castShadow = false
    }
    // Sixteen bits a part is a millimetre or two across a row of houses,
    // which no shadow shows. The mesh's own place and scale turn them back
    // into metres.
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < position.length; i++) {
      const axis = i % 3
      if (position[i] < low[axis]) low[axis] = position[i]
      if (position[i] > high[axis]) high[axis] = position[i]
    }
    const middle = low.map((q, a) => (q + high[a]) / 2), size = Math.max(1e-3, ...low.map((q, a) => (high[a] - q) / 2))
    const packed = new Int16Array(points * 4)
    for (let i = 0, j = 0; i < position.length; i += 3, j += 4)
      for (let a = 0; a < 3; a++) packed[j + a] = Math.round(((position[i + a] - middle[a]) / size) * 32767)
    const buffer = new T.InterleavedBuffer(packed, 4)
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0, true))
    geometry.setIndex(new T.BufferAttribute(index, 1))
    geometry.computeBoundingSphere()
    const mesh = new T.Mesh(geometry, caster(side))
    mesh.name = 'Shadow of the whole'
    mesh.castShadow = true
    mesh.position.fromArray(middle)
    mesh.scale.setScalar(size)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    group.add(mesh)
    made.push(mesh)
  }
  return made
}

// Show the pieces within `reach` metres of a point on the ground.
export function inReach(pieces, x, z, reach) {
  for (const m of pieces)
    if (m.centre) m.visible = Math.hypot(m.centre.x - x, m.centre.z - z) < m.radius + reach
}

// A shader program is built the first time a material is drawn in a given
// way: plain, instanced, instanced with a colour for each instance. That
// takes from fifteen to three hundred milliseconds, and it used to happen
// in the middle of a walk, the first time a basket or a stool's shadow
// came into view. `warm` draws one hidden triangle of the material in the
// way it will later be drawn, so the program is built at once, while the
// place is still opening. The triangle takes itself away after it has
// been drawn in the view, and in the shadow map too if it casts.
export function warm(parent, material, { colours = false, cast = false } = {}) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(9, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(9, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(6, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(9, 3))
  const mesh = new T.InstancedMesh(g, material, 1)
  if (colours) mesh.setColorAt(0, new T.Color(0xffffff))
  mesh.name = 'Shader warm-up'
  mesh.frustumCulled = false
  mesh.castShadow = cast
  mesh.receiveShadow = true
  let seen = 0, cast_ = !cast, frames = 0
  mesh.onAfterRender = (renderer, scene, camera, geometry, drawn) => {
    if (drawn === material) seen++
    else cast_ = true
    // A shadow map that is not drawn this frame must not hold it for ever.
    if (!seen || (!cast_ && ++frames < 12) || !mesh.parent) return
    mesh.onAfterRender = () => {}
    queueMicrotask(() => {
      mesh.removeFromParent()
      g.dispose()
    })
  }
  parent.add(mesh)
  return mesh
}

