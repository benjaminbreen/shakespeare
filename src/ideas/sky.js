// The clouds, the moon, the evening and the rain, the boats on the river, and
// what can be seen across the fields.
// They are to be seen from anywhere, so they are only offered to someone who
// has stopped, out of doors.
import { inTheSky } from '../river.js'
import { underWay } from '../reach.js'
import { subjects } from './looks.js'
import { vec } from '../game/session.js'
import { vista } from '../country/index.js'

const PAUSE = 6
export function skies({ g, memory, walled }) {
  const probe = vec(), probing = vec()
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
  // The clear piece of sky nearest to the way he is facing, wide enough for
  // one cloud and above the bank of them along the horizon. The cloud itself
  // is drawn there (stages/heavens.js).
  function cloudward(face) {
    for (let i = 0; i < 40; i++) {
      const a = face + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 20
      for (const [b, y] of [[0, 0.42], [0.16, 0.44], [-0.16, 0.44], [0.23, 0.56], [-0.23, 0.56]]) if (!clearTo(probing.set(Math.sin(a + b), y, Math.cos(a + b)).normalize())) { probing.y = 9; break }
      if (probing.y < 9) return vec(Math.sin(a), 0.58, Math.cos(a)).normalize()
    }
  }
  // A wherry on the water that he can see from where he stands: the nearest,
  // with its waterman and his fare.
  const spot = vec()
  function afloat() {
    const { p } = g
    if (memory.resting('river') || (memory.look('river', g) === null && memory.seen('river'))) return null
    let best = null, near = 62
    for (const mesh of underWay) {
      if (!mesh.parent) continue
      mesh.getWorldPosition(spot)
      const d = Math.hypot(spot.x - p.x, spot.z - p.z)
      if (d > near) continue
      let clear = true
      for (let s = 1.5; s < d - 3 && clear; s += 1.6) {
        const k = s / d
        clear = !walled(probe.set(p.x + (spot.x - p.x) * k, p.y + 1.5 + (spot.y + 0.8 - p.y - 1.5) * k, p.z + (spot.z - p.z) * k))
      }
      if (clear) (best = mesh), (near = d)
    }
    if (!best) return null
    const at = vec(), way = vec()
    return {
      key: 'river', kind: 'look', d: 0, far: true, reach: 1, name: subjects.river.name, thing: { kind: 'Boat', name: 'A wherry' },
      // It moves, and this moves with it.
      m: {
        still: true, r: 2.4, tall: 0.95,
        get x() { return best.getWorldPosition(at).x },
        get y() { return best.getWorldPosition(at).y + 0.75 },
        get z() { return best.getWorldPosition(at).z },
        get face() { return best.getWorldDirection(way), Math.atan2(way.x, way.z) },
      },
    }
  }
  function find() {
    const { p } = g
    if (g.district?.house || g.place.roomAt?.(p.x, p.z) || walled(probe.set(p.x, p.y + 4.4, p.z))) return null
    // The sky is over everything, so it is only offered when he looks up at it.
    const boat = afloat()
    if (boat) return boat
    // A mill or the City, across the fields, if he stands facing it.
    const face = g.will?.root.rotation.y || 0, far = vista(p, face)
    if (far && !memory.resting(far.key) && !(memory.look(far.key, g) === null && memory.seen(far.key)) && (!subjects[far.key].hour || subjects[far.key].hour.includes(g.period)))
      return {
        key: far.key, kind: 'look', d: 0, reach: 1, sky: true, toward: far.toward, name: subjects[far.key].name,
        thing: { kind: 'Prospect', name: subjects[far.key].name },
        m: { x: p.x, y: p.y + 0.86, z: p.z, r: 0.3, tall: 0.86, still: true, face },
      }
    const key = g.weather === 2 ? 'rain' : g.weather === 0 ? ['cloud', 'sunset', 'moon'][g.period] : null
    if (!key || (key !== 'rain' && !g.lookingUp()) || memory.resting(key) || (memory.look(key, g) === null && memory.seen(key))) return null
    const toward = key === 'rain' ? null : key === 'cloud' ? cloudward(face) : inTheSky.clone()
    if (key !== 'rain' && (!toward || !clearTo(toward))) return null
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
