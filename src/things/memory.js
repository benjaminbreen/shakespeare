import { save } from '../world/save.js'

const objects = save.section('objects')

// Keys identify an object at its original spot, even after it moves.
// Bankside keeps the same street when a different layout is chosen.
export function objectMemory(placeId, seed, part = objects) {
  const key = placeId === 'bank' ? placeId : placeId + '-' + seed
  const locked = !placeId || part.newer(key)
  const rows = new Map()
  let dirty = false
  if (!locked) {
    for (const [id, row] of Object.entries(part.read(key) || {})) {
      if (Array.isArray(row) && (row.length === 3 || row.length === 5) && row.every(Number.isSafeInteger))
        rows.set(id, row)
    }
  }

  // Millimetres and thousandths of a radian. Only goods that can fall
  // onto their sides need the last two angles.
  function read(id) {
    const row = rows.get(id)
    if (!row) return
    const [x, z, yaw, tilt, roll] = row.map((v) => v / 1000)
    return row.length === 3 ? { x, z, yaw } : { x, z, yaw, tilt, roll }
  }
  function remember(id, { x, z, yaw = 0, tilt, roll }) {
    if (locked) return
    const row = [x, z, yaw]
    if (tilt !== undefined || roll !== undefined) row.push(tilt ?? 0, roll ?? 0)
    if (!row.every(Number.isFinite)) return
    const next = row.map((v) => Math.round(v * 1000))
    if (!next.every(Number.isSafeInteger)) return
    const last = rows.get(id)
    if (last?.length === next.length && next.every((v, i) => v === last[i])) return
    rows.set(id, next)
    dirty = true
  }
  function forget(id) {
    if (!locked && rows.delete(id)) dirty = true
  }
  function clear() {
    if (locked || !rows.size) return
    rows.clear()
    dirty = true
  }
  function flush() {
    if (!dirty || part.newer(key)) return true
    if (!rows.size) part.remove(key)
    else if (!part.write(Object.fromEntries(rows), key)) return false
    dirty = false
    return true
  }
  return { read, remember, forget, clear, flush }
}
