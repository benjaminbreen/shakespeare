// One mesh for one material that holds the geometry of many squares of
// ground. A layer that builds a square at a time would otherwise add a draw
// for every material of every square in view; here each square takes a
// range of the slab's buffers and gives it back when it is dropped, so the
// whole layer costs one draw per material however many squares stand.
//
// A dropped range keeps its vertices; its triangles are folded to nothing.
// The buffers grow (and are made again) only when a square does not fit.
import * as T from 'three'

const { max } = Math

// A list of free [start, count] ranges in one buffer, kept in order.
function take(free, n) {
  for (let i = 0; i < free.length; i++) {
    const f = free[i]
    if (f[1] < n) continue
    const start = f[0]
    f[0] += n
    f[1] -= n
    if (!f[1]) free.splice(i, 1)
    return start
  }
  return -1
}
function give(free, start, n) {
  let i = 0
  while (i < free.length && free[i][0] < start) i++
  free.splice(i, 0, [start, n])
  // Join with the neighbours on either side.
  if (i + 1 < free.length && free[i][0] + free[i][1] === free[i + 1][0]) {
    free[i][1] += free[i + 1][1]
    free.splice(i + 1, 1)
  }
  if (i > 0 && free[i - 1][0] + free[i - 1][1] === free[i][0]) {
    free[i - 1][1] += free[i][1]
    free.splice(i, 1)
  }
}

export class Slab {
  constructor(parent, material, name, cast = true) {
    this.mesh = new T.Mesh(new T.BufferGeometry(), material)
    this.mesh.name = name
    this.mesh.castShadow = cast
    this.mesh.receiveShadow = true
    this.mesh.visible = false
    parent.add(this.mesh)
    this.vertices = 0
    this.corners = 0
    this.vfree = []
    this.ifree = []
    this.slots = new Map()
  }
  // Make room for at least v more vertices and i more corners.
  grow(v, i) {
    const old = this.mesh.geometry, V = this.vertices, I = this.corners
    const nv = max(V * 1.5, V + v, 4096) | 0, ni = max(I * 1.5, I + i, 6144) | 0
    const g = new T.BufferGeometry()
    for (const [name, k] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
      const a = new Float32Array(nv * k)
      if (old.attributes[name]) a.set(old.attributes[name].array)
      g.setAttribute(name, new T.BufferAttribute(a, k))
    }
    const index = new Uint32Array(ni)
    if (old.index) index.set(old.index.array)
    g.setIndex(new T.BufferAttribute(index, 1))
    g.boundingSphere = old.boundingSphere
    give(this.vfree, V, nv - V)
    give(this.ifree, I, ni - I)
    this.vertices = nv
    this.corners = ni
    this.mesh.geometry = g
    old.dispose()
  }
  // bin is a Frame's bin for this material: pos, norm, uv, color, index.
  // box is the ground the square covers, for the bounding sphere.
  put(key, bin, box) {
    this.drop(key)
    const n = bin.pos.length / 3, m = bin.index.length
    if (!n || !m) return
    let v0 = take(this.vfree, n), i0 = take(this.ifree, m)
    if (v0 < 0 || i0 < 0) {
      if (v0 >= 0) give(this.vfree, v0, n)
      if (i0 >= 0) give(this.ifree, i0, m)
      this.grow(n, m)
      v0 = take(this.vfree, n)
      i0 = take(this.ifree, m)
    }
    const g = this.mesh.geometry, at = g.attributes
    const write = (attr, list, k) => {
      attr.array.set(list, v0 * k)
      attr.addUpdateRange(v0 * k, n * k)
      attr.needsUpdate = true
    }
    write(at.position, bin.pos, 3)
    write(at.normal, bin.norm, 3)
    write(at.uv, bin.uv, 2)
    write(at.color, bin.color, 3)
    const index = g.index.array
    for (let j = 0; j < m; j++) index[i0 + j] = bin.index[j] + v0
    g.index.addUpdateRange(i0, m)
    g.index.needsUpdate = true
    this.slots.set(key, { v0, n, i0, m, box })
    this.settle()
  }
  drop(key) {
    const s = this.slots.get(key)
    if (!s) return
    const g = this.mesh.geometry
    g.index.array.fill(0, s.i0, s.i0 + s.m)
    g.index.addUpdateRange(s.i0, s.m)
    g.index.needsUpdate = true
    give(this.vfree, s.v0, s.n)
    give(this.ifree, s.i0, s.m)
    this.slots.delete(key)
    this.settle()
  }
  // Draw only as far as the last range in use, and bound what stands.
  settle() {
    let end = 0
    const all = new T.Box3()
    for (const s of this.slots.values()) {
      end = max(end, s.i0 + s.m)
      all.union(s.box)
    }
    const g = this.mesh.geometry
    g.setDrawRange(0, end)
    this.mesh.visible = end > 0
    g.boundingSphere = all.isEmpty() ? new T.Sphere() : all.getBoundingSphere(new T.Sphere())
    g.boundingBox = all.isEmpty() ? new T.Box3() : all.clone()
  }
  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.slots.clear()
  }
}
