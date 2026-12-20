// A burning room may lose its meshes at a door, a street boundary or a
// save. Keep its fuel as plain numbers until the last surface cools.
// The live room runs at 10 Hz. Elsewhere the same spread model takes
// one-second steps and spends nothing on unlit houses.
import { stepFire } from './fire.js'

export const stageOf = (f) => f.spent ? 3 : f.age > 5 ? 2 : f.age > 1.2 ? 1 : 0
const hot = (f) => f.age != null || f.heat > 0 || f.wet > 0
const address = (f) => f.group?.root.userData.owner || f.room?.id || f.room?.key || f.room?.name || 'street'
const copy = ({ id, kind, w, h, d, x, y, z, yaw, turn, age, spent, heat, wet, scorch }) =>
  ({ id, kind, w, h, d, x, y, z, yaw, turn, age, spent, heat, wet, scorch })

export function fireWatch(record, update) {
  const houses = new Map(), lit = []
  const saved = record.read()
  let stored = Array.isArray(saved)
  if (Array.isArray(saved)) for (const row of saved) {
    if (typeof row?.key === 'string' && Number.isFinite(row.elapsed) && row.elapsed >= 0 && row.elapsed < 1 &&
        Array.isArray(row.fuel) && row.fuel.every(f => typeof f?.id === 'string' &&
          [f.x,f.y,f.z,f.w,f.d,f.h,f.yaw].every(Number.isFinite) &&
          [f.age,f.heat,f.wet].every(v => v == null || (Number.isFinite(v) && v >= -1 && v <= 30))))
      houses.set(row.key + '/' + row.owner, row)
  }

  // Capture all surfaces adjoining a fire, including any floor exposed
  // by burning timbers. No reference here can keep a Three.js tree alive.
  function observe(key, fuel) {
    if (!houses.size && !fuel.some(hot)) return
    const local = new Map()
    for (const f of fuel) {
      const owner = address(f)
      if (!local.has(owner)) local.set(owner, [])
      local.get(owner).push(f)
    }
    for (const [owner, group] of local) {
      const id = key + '/' + owner
      const prior = houses.get(id)
      if (!group.some(hot) && !prior) continue
      const fresh = group.map(copy)
      if (prior) {
        const seen = new Set(fresh.map(f => f.id))
        for (const old of prior.fuel) if (!seen.has(old.id)) fresh.push(old)
      }
      if (fresh.some(hot)) houses.set(id, { key, owner, fuel: fresh, elapsed: 0 })
      else houses.delete(id)
    }
    return local
  }

  function advance(dt, key, local) {
    for (const [id, house] of houses) {
      if (key === house.key && local?.has(house.owner)) continue
      house.elapsed += dt
      if (house.elapsed < 1) continue
      const fuel = house.fuel
      // Each surface can burn once. Stop as soon as there are no more
      // burning, drying or cooling surfaces, even after a night's sleep.
      while (house.elapsed >= 1 && fuel.some(hot)) {
        stepFire(fuel, [], 1, lit)
        house.elapsed--
      }
      for (const f of fuel) {
        f.scorch = Math.max(f.scorch || 0, stageOf(f))
        if (f.spent || hot(f) || f.scorch || f.heat != null || f.wet != null)
          update(house.key, house.owner, f)
      }
      if (!fuel.some(hot)) houses.delete(id)
    }
  }

  return {
    observe,
    advance,
    pins(seed) {
      const pins = []
      for (const { key, fuel } of houses.values()) {
        const f = fuel.find(f => f.age != null)
        if (f && (key === 'bank.0' || key.endsWith('.' + seed)))
          pins.push({ place: key.split('.')[0], x: f.x, z: f.z })
      }
      return pins
    },
    remember() {
      if ((!houses.size && !stored) || record.newer()) return
      if (houses.size) stored = record.write([...houses.values()]) || stored
      else {
        record.remove()
        stored = false
      }
    },
  }
}
