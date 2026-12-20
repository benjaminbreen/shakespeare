// A person's ordinary day: walk to the next stop, spend a while there at
// its work, then go on to the one after. A stop is { x, z, a, seconds,
// action, load }: where to stand, which way to face, roughly how long to
// stay, what to do there ('work', 'talk', 'call', 'idle', 'bow') and, if
// given, whether the person carries goods on leaving it.
import { distance, point } from './road.js'

// `giveWay`: a stop where Will is standing is reached from beside him, so
// no one walks into him to get there.
export function workday(sim, s, rng, giveWay = false) {
  const { clock: t } = sim
  const place = s.stops[s.stop]
  const will = sim.people[0]
  const near = (q) => (giveWay && distance(will, q) < s.r + will.r + 0.1 ? s.r + will.r + 0.45 : 0)
  const there = distance(s, place) < (near(place) || 0.31)
  if (s.arrived === undefined && there) {
    s.arrived = t
    s.untilStop = t + place.seconds * (0.81 + rng() * 0.45)
  }
  if (s.arrived !== undefined && t >= s.untilStop) {
    if (place.load !== undefined) s.loaded = place.load
    s.stop = (s.stop + 1) % s.stops.length
    s.arrived = undefined
  }
  const goal = s.stops[s.stop]
  const beside = near(goal),
    still = distance(s, goal) < (beside || 0.32)
  // At a stop for talk, a person turns to their friend if the friend is near.
  const talking = still && goal.action === 'talk'
  const friend = s.friend && sim.byName[s.friend]
  const facing =
    talking && friend && !friend.away && distance(s, friend) < 3
      ? friend
      : point(s.x + Math.sin(goal.a) * 2, s.z + Math.cos(goal.a) * 2)
  return {
    goal: beside && still ? point(s.x, s.z) : goal,
    facing,
    pace: s.pace,
    action: still ? (talking && facing !== friend ? 'idle' : goal.action) : 'walk',
  }
}
