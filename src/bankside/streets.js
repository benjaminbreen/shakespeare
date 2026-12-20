import { Group } from 'three'
import { Frame } from '../places/craft.js'
import { building, frontage } from '../places/building.js'
import { plots } from './plots.js'
import { precincts } from './precincts.js'
import { yards } from './yards.js'

// A plot is always present in the door register, the climb routes and
// collision. Only the joinery is streamed. Use the same design in both
// meshes so the roofs and chimneys do not move at a distance.
function streetCells(scene, register) {
  const cells = new Map()
  const size = 32
  for (const o of plots()) {
    o.entry = { ...frontage(o), rear: o.rear }
    register({ ...o, ...o.entry })
    const i = Math.floor(o.x / size),
      j = Math.floor(o.z / size)
    const key = i + ',' + j
    if (!cells.has(key))
      cells.set(key, {
        x: (i + 0.5) * size,
        z: (j + 0.5) * size,
        addresses: [],
        key,
      })
    cells.get(key).addresses.push(o)
  }
  function batch(cell, near) {
    const group = new Group()
    group.name = 'Southwark ' + cell.key + (near ? ' · doors' : ' · roofs')
    const b = new Frame(group)
    for (const o of cell.addresses) {
      b.local(o.x, 0, o.z, o.a, () => building(b, near ? o : { ...o, entry: null, quality: 'far' }))
    }
    b.complete({}, near)
    scene.add(group)
    return group
  }
  for (const cell of cells.values()) cell.far = batch(cell, false)
  return (x, z) => {
    // Build one cell at a time on approach. A restored save or fast
    // travel directly into the street needs the real door immediately.
    let next,
      closest = Infinity
    for (const cell of cells.values()) {
      const d = Math.hypot(Math.max(0, Math.abs(x - cell.x) - size / 2), Math.max(0, Math.abs(z - cell.z) - size / 2))
      if (!cell.near && d < 17) cell.near = batch(cell, true)
      if (!cell.near && d < 38 && d < closest) {
        next = cell
        closest = d
      }
      const use = !!cell.near && d < (cell.near.visible ? 39 : 33)
      if (cell.near) cell.near.visible = use
      cell.far.visible = !use && d < 185
    }
    if (next) {
      next.near = batch(next, true)
      next.near.visible = false
    }
  }
}

export function southwark(scene, block, register, cargo) {
  const streets = streetCells(scene, register)
  const gardens = yards(scene, block, cargo)
  precincts(scene, block)
  return (t, x = 0, z = 0) => {
    streets(x, z)
    gardens(t, x, z)
  }
}
