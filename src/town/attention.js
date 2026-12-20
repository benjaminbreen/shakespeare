import { notice } from '../players/attention.js'
import { delta } from '../lab/encounter.js'
import { S } from '../settings.js'
const { abs, hypot, atan2 } = Math

// Use the same small neighbourhood as collision detection. Sight checks
// happen on acquisition, then at intervals while following a moving face.
export function conversation(world, figures, household) {
  const { will } = world
  const hero = figures[0].actor
  function nearby(s, actor, clock) {
    const player = !s.index
    if (will.away || s.speed > (player ? 1.62 : 2.25) || (s.index && hypot(s.x - will.x, s.z - will.z) > 9)) return null
    if (player && (abs(s.look) > 0.55 || s.handsBusy || s.motion?.air || s.freeFeet)) return null
    let best = 2.08, target = null
    const talking = s.speech?.until > clock ? s.speech.to : s.order?.facing
    const consider = (other, addressed = false, indoor = false) => {
      if (!other || other === actor || !other.root.visible || !other.eyeHeight) return
      const v = other.root.position
      const dx = v.x - s.x, dz = v.z - s.z, d = hypot(dx, dz)
      const same = actor.attention?.other === other
      if (d > (addressed ? 3.4 : same ? 2.22 : 1.93) || abs(v.y - actor.root.position.y) > 0.86) return
      const yaw = abs(delta(atan2(dx, dz), s.angle))
      if (yaw > (addressed ? 1.68 : same ? 1.29 : player ? 0.82 : 1.05)) return
      const score = d + 0.68 * yaw - (same ? 0.56 : 0) - (addressed ? 3 : other.say || other.aside ? 0.49 : 0)
      if (score >= best) return
      if (indoor ? !household.inSight(hero.root.position, other) : !world.road.line(s, v, 0.025)) return
      target = other
      best = score
    }
    if (player) {
      for (const q of s.neighbours || []) if (q.index > 0 && !q.away) consider(figures[q.index]?.actor)
      if (household) for (const m of household.people) consider(m, false, true)
    } else {
      if (talking?.index != null) consider(figures[talking.index]?.actor, true)
      if (s.action === 'listen' || s.action === 'talk') {
        const friend = world.byName[s.friend]
        if (friend && !friend.away) consider(figures[friend.index]?.actor, true)
      }
      if (s.action === 'idle' || s.action === 'walk' || s.stay > clock || s.speech?.to === will) consider(hero)
    }
    return target
  }
  return function attend(f, s, clock, elapsed, speaker) {
    const a = f.actor
    let other
    if (!s.index && !S.motion.headLook) {
      a.attention = f.partner = null
      return
    }
    if (speaker) other = s.index ? hero : speaker
    else {
      if (clock >= (f.nextLook ?? 0) || clock < f.nextLook - 0.3) {
        f.nextLook = clock + 0.135 + (s.index % 5) * 0.018
        f.partner = nearby(s, a, clock)
      }
      other = f.partner
    }
    if (!speaker && !other?.root.visible) other = null
    if (!other && !a.attention) return
    const v = other?.root.position || a.root.position
    notice(a, other, s.angle, v.x - s.x, v.z - s.z, v.y - a.root.position.y, elapsed, !!a.say || !!a.aside)
  }
}
