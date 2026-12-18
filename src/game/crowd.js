// The townspeople of the walks outside the City. Bankside's thirteen figures
// are cast again as the residents of each generated walk.
import { streetSound } from '../sound.js'
import { S } from '../settings.js'
import { G, sin, cos, atan2, hypot, abs, min, max, smoothstep, turn, vec } from './session.js'
import { cast } from '../places/bankside.js'

// Give each resident of the place a figure of the same kind.
export function assignCast() {
  const { place } = G
  const available = cast.slice()
  for (const m of cast) m.root.visible = m.shade.visible = false
  G.residents = place.people.map((data) => {
    const which = available.findIndex((m) => m.kind === data.kind)
    const [m] = available.splice(max(which, 0), 1)
    Object.assign(m, { x: data.x, z: data.z, a: data.a, path: data.path, story: data.story })
    m.root.position.set(m.x, place.footing.body, m.z)
    m.root.rotation.y = m.a
    return m
  })
}

const afloat = vec()
export function people(dt) {
  const { residents, t, ride, focus, place, yaw } = G
  // Where Will is. On a ride his own position is his seat in the boat.
  const p = ride ? G.will.root.getWorldPosition(afloat) : G.p
  for (let m of residents) {
    const a = m.root.position
    let speed = 0,
      goal = m.a
    if (m.path) {
      const k = m.path
      const u = t * 0.092 + k.phase
      let dx = m.x + k.x * sin(u),
        dz = m.z + k.z * sin(u)
      // A passerby steps aside for a stationary neighbor or a waiting visitor.
      const avoid = (v) => {
        let d = hypot(v.x - dx, v.z - dz)
        if (d > 0.94) return
        const n = 0.61 * (1 - smoothstep(d, 0.26, 0.94))
        if (k.z) dx += Math.sign(m.x || 1) * n
        else dz += (k.phase > 2 ? -1 : 1) * n
      }
      if (!ride) avoid(p)
      for (const other of residents) if (!other.path) avoid(other.root.position)
      if (focus !== m) {
        const d = hypot(dx - a.x, dz - a.z)
        speed = min(1.57, d / max(0.001, dt))
        const h = min(1, (dt * 1.57) / max(0.0001, d))
        a.x += (dx - a.x) * h
        a.z += (dz - a.z) * h
      }
      goal = atan2(k.x * cos(u), k.z * cos(u))
    }
    const nearby = hypot(a.x - p.x, a.z - p.z)
    if ((focus === m || (!m.path && nearby < 3.6)) && !ride) goal = atan2(p.x - a.x, p.z - a.z)
    m.root.rotation.y = turn(m.root.rotation.y, goal, 6.5, dt)
    m.root.visible = m.shade.visible = nearby < 44 && place.shown(a, p)
    if (m.root.visible) {
      m.shade.position.set(a.x, place.footing.shade, a.z)
      // A passer-by turns their head to Will as he comes near.
      const toWill = atan2(p.x - a.x, p.z - a.z) - m.root.rotation.y
      const sees = atan2(sin(toWill), cos(toWill))
      const notice =
        S.motion.notice && !ride && nearby < 4.2 && abs(sees) < 1.7
          ? { look: { yaw: sees * min(1, S.motion.notice), pitch: 0 } }
          : undefined
      const foot = m.update(
        t,
        dt,
        speed,
        focus === m || (!m.path && sin(t * 0.85 + m.seed) > 0.85) ? 'talk' : 'idle',
        undefined,
        notice,
      )
      if (foot && !ride) {
        const dx = a.x - p.x,
          dz = a.z - p.z,
          d = hypot(dx, dz)
        if (d < 5)
          streetSound('step', 1 / (1 + 0.3 * d), Math.tanh((dx * cos(yaw) + dz * sin(yaw)) * 0.31), {
            x: a.x,
            z: a.z,
            speed,
          })
      }
    }
  }
}
