// A carried tool can leave its original street. Keep one owner for each
// such object across all the roads of a layout. A waiting street shares
// the same table as the current street, never a reference to its meshes.
import { save } from '../world/save.js'
import { physical } from './physical.js'

const section = save.section('transfers')
const journeys = new WeakMap()

export function transfers(actor, seed, part = section) {
  let layouts = journeys.get(actor)
  if (!layouts) journeys.set(actor, layouts = new Map())
  if (layouts.has(seed)) return layouts.get(seed)
  const moved = new Map()
  const persistent = seed != null && !part.newer(seed)
  const saved = persistent && part.read(seed)
  if (Array.isArray(saved)) {
    for (const row of saved) {
      if (!Array.isArray(row)) continue
      const [origin, street, design, x, z, yaw, tilt, roll] = row
      const kind = typeof origin === 'string' && origin.split(':')[0]
      if (!physical[kind]?.carry || !street || typeof street !== 'string' ||
          !Number.isSafeInteger(design) || design < 0 || ![x, z, yaw, tilt, roll].every(Number.isFinite)) continue
      moved.set(origin, { street, item: { origin, kind, design, x, z, yaw, tilt, roll } })
    }
  }
  // Only write when a crossing or a drop changed something. The actor's
  // regular save owns in-hand animation and the current flight of a throw.
  let last
  function flush() {
    if (!persistent || !moved.size || part.newer(seed)) return true
    const rows = Array.from(moved, ([key, { street, item: p }]) =>
      [key, street, p.design, p.x, p.z, p.yaw, p.tilt, p.roll])
    const stamp = JSON.stringify(rows)
    if (stamp === last) return true
    if (!part.write(rows, seed)) return false
    last = stamp
    return true
  }
  const book = { moved, flush }
  layouts.set(seed, book)
  return book
}
