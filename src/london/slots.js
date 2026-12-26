// Ground detail that is built a square at a time and dropped behind Will:
// the undergrowth (undergrowth.js) and the feet of walls (clutter/footings.js).
//
// Each built square owns one slot of vertices. The index lists of the
// squares in use are packed together, so the one draw covers only what is
// built.
import * as T from 'three'

const { floor, min, max, imul } = Math

export class Pool {
  constructor(name, material, verts, layout, slots, order = 0) {
    this.verts = verts
    this.layout = layout
    this.free = Array.from({ length: slots }, (_, i) => slots - 1 - i)
    this.lists = new Map()
    const geo = new T.BufferGeometry()
    for (const [key, size] of layout) {
      const a = new T.BufferAttribute(new Float32Array(slots * verts * size), size)
      a.setUsage(T.DynamicDrawUsage)
      geo.setAttribute(key, a)
    }
    const index = new T.BufferAttribute(new Uint32Array(slots * verts * 3), 1)
    index.setUsage(T.DynamicDrawUsage)
    geo.setIndex(index)
    geo.setDrawRange(0, 0)
    this.mesh = new T.Mesh(geo, material)
    this.mesh.name = name
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.renderOrder = order
  }
  // Put a square's arrays into a slot. Returns the slot, or -1 if the
  // pool is full.
  put(data) {
    if (!data.count || this.free.length === 0) return -1
    const slot = this.free.pop(), base = slot * this.verts
    const n = min(data.count, this.verts)
    const geo = this.mesh.geometry
    for (const [key, size] of this.layout) {
      const a = geo.attributes[key]
      a.array.set(data[key].subarray(0, n * size), base * size)
      a.addUpdateRange(base * size, n * size)
      a.needsUpdate = true
    }
    const list = []
    for (let i = 0; i < data.index.length; i += 3) {
      const a = data.index[i], b = data.index[i + 1], c = data.index[i + 2]
      if (a >= n || b >= n || c >= n) continue
      list.push(a + base, b + base, c + base)
    }
    this.lists.set(slot, Uint32Array.from(list))
    this.pack()
    return slot
  }
  drop(slot) {
    if (slot < 0 || !this.lists.has(slot)) return
    this.lists.delete(slot)
    this.free.push(slot)
    this.pack()
  }
  pack() {
    const index = this.mesh.geometry.index
    let at = 0
    for (const list of this.lists.values()) {
      if (at + list.length > index.array.length) break
      index.array.set(list, at)
      at += list.length
    }
    index.clearUpdateRanges()
    index.addUpdateRange(0, max(1, at))
    index.needsUpdate = true
    this.mesh.geometry.setDrawRange(0, at)
  }
  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
  }
}

// Growing arrays for one square's geometry before it goes into a slot.
export function sheet(layout) {
  const data = { count: 0, index: [] }
  const store = Object.fromEntries(layout.map(([k]) => [k, []]))
  return {
    store,
    data,
    vertex(values) {
      for (const [k] of layout) for (const v of values[k]) store[k].push(v)
      return data.count++
    },
    finish() {
      for (const [k] of layout) data[k] = Float32Array.from(store[k])
      return data
    },
  }
}

// Smooth value noise in the quarter's axes, turned off the grid so that no
// patch of plants lines up with the streets or the squares.
export function lattice(seed) {
  const h = (i, j) => {
    let n = imul(i, 374761393) ^ imul(j, 668265263) ^ imul(seed, 2246822519)
    n = imul(n ^ (n >>> 13), 1274126177)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
  }
  const ease = (t) => t * t * (3 - 2 * t)
  return (x, z, size) => {
    const u = (0.8 * x - 0.6 * z) / size, v = (0.6 * x + 0.8 * z) / size
    const i = floor(u), j = floor(v), a = ease(u - i), b = ease(v - j)
    const top = h(i, j) + (h(i + 1, j) - h(i, j)) * a
    const bottom = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * a
    return top + (bottom - top) * b
  }
}
