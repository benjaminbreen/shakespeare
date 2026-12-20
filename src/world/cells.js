import { toAtlas } from './atlas.js'
import { toWorld } from './thames.js'

// The building kit draws each plan in local coordinates. The index
// always uses atlas metres, even for the quay drawn in Bankside axes.
export const plotPoint = (id, x, z) => id === 'bank' ? toWorld(x, z) : toAtlas(id, x, z)

// A sparse index, in the same metres as a street plan. Coordinates may
// be negative. An address lives in just one cell, even at a shared edge.
// A viewer caches the cells within reach, including a small margin so
// that turning around or taking a step needs no new queries.
export function spatialCells(size = 32) {
  const grid = new Map()
  let count = 0
  const axis = v => Math.floor(v / size)
  function at(x, z) {
    const i = axis(x), j = axis(z)
    if (!grid.has(i)) grid.set(i, new Map())
    const column = grid.get(i)
    if (!column.has(j)) {
      column.set(j, { i, j, x: i * size, z: j * size, items: [] })
      count++
    }
    return column.get(j)
  }
  function distance2(tile, x, z) {
    const dx = Math.max(0, tile.x - x, x - tile.x - size)
    const dz = Math.max(0, tile.z - z, z - tile.z - size)
    return dx * dx + dz * dz
  }
  function viewer(margin = 6) {
    let u = Infinity, v, reach, seen = 0
    const nearby = []
    return (x, z, radius) => {
      if (radius === reach && count === seen && (x-u)**2 + (z-v)**2 <= margin*margin) return nearby
      u = x
      v = z
      reach = radius
      seen = count
      nearby.length = 0
      const r = radius + margin
      const x1 = axis(x + r), z1 = axis(z + r)
      for (let i = axis(x - r); i <= x1; i++) {
        const column = grid.get(i)
        if (!column) continue
        for (let j = axis(z - r); j <= z1; j++) {
          const tile = column.get(j)
          if (tile && distance2(tile, x, z) <= r*r) nearby.push(tile)
        }
      }
      return nearby
    }
  }
  return { at, distance2, viewer, get count() { return count } }
}
