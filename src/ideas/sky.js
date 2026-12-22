// The moon, the evening and the rain. They are everywhere, so they are only
// offered to someone who has stopped, out of doors, with the sky clear above.
import { inTheSky } from '../river.js'
import { subjects } from './looks.js'
import { vec } from '../game/session.js'

const PAUSE = 2.4

export function skies({ g, memory, walled }) {
  const probe = vec()
  let still = 0, due = 0, item = null
  // Nothing stands between him and the light, up to the height of a steeple.
  function clearTo(d) {
    const { p } = g
    for (let s = 1; s < 90; s += 1.4) {
      if (s * d.y > 22) break
      if (walled(probe.set(p.x + d.x * s, p.y + 1.5 + d.y * s, p.z + d.z * s))) return false
    }
    return true
  }
  function find() {
    const { p } = g
    if (g.district?.house || g.place.roomAt?.(p.x, p.z) || walled(probe.set(p.x, p.y + 4.4, p.z))) return null
    const key = g.weather === 2 ? 'rain' : g.weather === 0 ? [null, 'sunset', 'moon'][g.period] : null
    if (!key || memory.resting(key) || (memory.look(key, g) === null && memory.seen(key))) return null
    const toward = key === 'rain' ? null : inTheSky.clone()
    if (toward && !clearTo(toward)) return null
    const face = g.will?.root.rotation.y || 0
    return {
      key, kind: 'look', d: 0, reach: 1, sky: true, toward, name: subjects[key].name,
      thing: { kind: 'Sky', name: subjects[key].name },
      m: { x: p.x, y: p.y + 0.86, z: p.z, r: 0.3, tall: 0.86, still: true, face },
    }
  }
  return {
    update(dt, free) {
      still = free && (g.moving || 0) < 0.05 ? still + dt : 0
      if (still < PAUSE) return (item = null), (due = 0)
      due -= dt
      if (due > 0) return
      due = 1
      item = find()
    },
    offers: () => (item ? [item] : []),
    find,
  }
}
