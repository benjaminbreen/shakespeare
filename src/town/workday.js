// A person's ordinary day: walk to the next stop, spend a while there at
// its work, then go on to the one after. A stop is { x, z, a, seconds,
// action, load }: where to stand, which way to face, roughly how long to
// stay, what to do there ('work', 'talk', 'call', 'idle', 'bow') and, if
// given, whether the person carries goods on leaving it.
import { distance, point } from './road.js'

// Leave enough room to work beside a load or another person who has
// the same stop. Only some streets give Will that courtesy.
function beside(sim, s, q, giveWay) {
  const will = sim.people[0]
  if (giveWay && !will.away && distance(will, q) < s.r + will.r + 0.1) return s.r + will.r + 0.45
  for (const p of s.neighbours || []) {
    // A passing body can nudge someone already at work. Do not let
    // two people circle their shared stop as their speeds fluctuate.
    if (!p.type && !(p.index > 0 && (p.speed < 0.2 || p.arrived !== undefined))) continue
    const r = s.r + p.r
    if (distance(p, q) < r + (p.box ? 0.3 : 0.15)) return r + 0.32
  }
  return 0
}

export function workday(sim, s, rng, giveWay = false) {
  const { clock: t } = sim
  let goal = s.stops[s.stop]
  const done = s.arrived !== undefined && t >= s.untilStop
  // A shut passage can make an ordinary stop unreachable. Go on with
  // the round after several unsuccessful tries. A missed delivery
  // cannot change the load or override a story order.
  const blocked = s.arrived === undefined && s.avoid?.blocked !== undefined && t - s.avoid.blocked > 5 && t - s.avoid.last < 0.3 &&
    !s.busy && s.stops.length > 1 && distance(s.avoid, goal) < 0.1
  if (done || blocked) {
    if (done && goal.load !== undefined) s.loaded = goal.load
    s.stop = (s.stop + 1) % s.stops.length
    s.arrived = undefined
    goal = s.stops[s.stop]
    s.avoid = null
  }
  const gap = distance(s, goal)
  const aside = gap < 1.3 && beside(sim, s, goal, giveWay)
  const still = gap < (aside || 0.32) || s.gaveRoom?.stop === s.stop
  if (s.arrived === undefined && gap < (aside || 0.31)) {
    s.arrived = t
    s.untilStop = t + goal.seconds * (0.81 + rng() * 0.45)
  }
  // At a stop for talk, a person turns to their friend if the friend is near.
  const talking = still && goal.action === 'talk'
  const friend = s.friend && sim.byName[s.friend]
  const facing =
    talking && friend && !friend.away && distance(s, friend) < 3
      ? friend
      : point(s.x + Math.sin(goal.a) * 2, s.z + Math.cos(goal.a) * 2)
  return {
    goal: aside && still ? s : goal,
    facing,
    pace: s.pace,
    action: still ? (talking && facing !== friend ? 'idle' : goal.action) : 'walk',
  }
}
