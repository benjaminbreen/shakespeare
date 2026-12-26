// The town queries one cell at a time. Index each loose object in its
// own cell and the eight around it. This covers the furthest reach (an
// approaching arm or a passer-by's steering) without allocating a list
// for every walker, ray sample or solver pass.
import { heightAt } from '../world/ground.js'
import { physical } from './physical.js'
import { prepare } from './rolling.js'

const cell = x => Math.floor(x / 2.5)
const key = (x, z) => x * 65536 + z
const empty = []

export function objectField(scene, bounds, memory) {
  const byId = new Map(), cells = new Map(), active = new Set()
  const nearby = (x, z) => cells.get(key(cell(x), cell(z))) || empty
  // The same without the litter underfoot, for the people who walk about.
  const large = new Map()
  const bulky = (x, z) => large.get(key(cell(x), cell(z))) || empty
  function index(p, add) {
    file(cells, p, add)
    if (!p.type.small) file(large, p, add)
  }
  function file(cells, p, add) {
    for (let i = p.i - 1; i <= p.i + 1; i++) for (let j = p.j - 1; j <= p.j + 1; j++) {
      const k = key(i, j)
      let list = cells.get(k)
      if (add) {
        if (!list) cells.set(k, list = [])
        list.push(p)
      } else {
        list.splice(list.indexOf(p), 1)
        if (!list.length) cells.delete(k)
      }
    }
  }
  function add(item) {
    const { id, kind, r, h } = item
    const type = physical[kind].loose
    const box = type.shape === 'box'
    const p = {
      ...item, type, bounds: item.bounds || bounds, slot: id,
      box: box ? r : 0, round: box ? 0 : r, mass: type.mass(r, h),
      vx: 0, vz: 0, yaw: 0, spin: 0, leanX: 0, leanZ: 0, wx: 0, wz: 0,
      active: false, cool: 0, followGround: item.y == null,
    }
    // A builder that draws from the body's own state keeps a reference.
    item.bind?.(p)
    const saved = memory?.read(id)
    if (saved) {
      const { x, z, yaw } = saved
      const { minX, maxX, minZ, maxZ } = p.bounds
      if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
        p.x = x
        p.z = z
        p.yaw = yaw
        // A round thing that rolls also keeps whether it lies on its side.
        if (type.roll && saved.tilt !== undefined) {
          p.tilt = saved.tilt
          p.roll = saved.roll
          p.chock = false
          p.restored = true
        }
        if (!type.roll) p.draw(x, z, 0, 0, yaw)
        // Validate a saved spot against this hour's walls on the next tick.
        wake(p)
      }
    }
    if (type.roll) {
      prepare(p)
      p.draw(p.x, p.z, 0, 0, p.yaw)
    }
    p.y ??= heightAt(p.x, p.z)
    p.i = cell(p.x)
    p.j = cell(p.z)
    byId.set(id, p)
    index(p, true)
  }
  function remove(id) {
    const p = byId.get(id)
    if (active.delete(p)) memory?.remember(id, p)
    index(p, false)
    byId.delete(id)
  }
  const unbind = scene.bind({ add, remove })
  function wake(p) {
    if (p.active) return
    p.active = true
    active.add(p)
  }
  function update(p) {
    const i = cell(p.x), j = cell(p.z)
    if (i !== p.i || j !== p.j) {
      index(p, false)
      p.i = i
      p.j = j
      index(p, true)
    }
    if (p.followGround) p.y = heightAt(p.x, p.z)
    if (!p.active) {
      active.delete(p)
      memory?.remember(p.id, p)
    }
    p.draw(p.x, p.z, p.leanX, p.leanZ, p.yaw)
  }
  function remember() {
    for (const p of active) memory?.remember(p.id, p)
    return memory?.flush() ?? true
  }
  return { byId, nearby, bulky, active, wake, update, remember, unbind }
}
