// How word of a thing gets about. An item is plain data:
//
//   { id, kind, w, at, t, place, more? }
//
//   w      how much there is to tell, 0 to 1
//   at     where it happened, on the London plan ([north, east], atlas.js)
//   t      when, in minutes of the game's clock (clock.now())
//   place  the walk it happened in
//   more   places a traveller has carried it to: [{ at, t, w, place }]
//
// Nothing here moves. How strongly an item is known at a spot is worked out
// when somebody asks, from the length of the walk there and the time gone
// by, so news in far streets costs nothing. Deeds (deeds.js) are the only
// kind so far. Any other news of the day can use the same calls.
import { reach, nearest } from '../world/routes.js'
import { regions } from '../world/atlas.js'

const { exp, max, min, hypot } = Math

// Metres a minute of the game's clock. Will outruns it and does not outwalk it.
export const pace = 12
// Below this nobody is talking of it.
export const faintest = 0.06
// Everyone within earshot hears of it at once.
const earshot = 25
// How far the word goes and how many minutes it lasts, by how much there is
// to tell. A stolen apple is known down the street until tomorrow. A stolen
// purse is known for three hundred metres and a day and a half.
export const range = (w) => 500 * w ** 1.5
export const life = (w) => 1440 * (0.6 + 2.2 * w)

// Windsor is a separate sheet of the plan. No street leads there.
const sheet = (place) => (regions[place]?.inset ? place : 'london')

const walks = new WeakMap()
function walkFrom(source) {
  let walk = walks.get(source)
  if (!walk) walks.set(source, (walk = reach(source.at, 1500)))
  return walk
}

// A spot to ask about. Finding its street is the dear part, so it is done
// once and kept on the spot.
export const spot = (at, place) => ({ at, place, hit: nearest(at) })
export const streetOf = (s) => s.hit?.edge.name || ''

// How strongly an item is known at a spot now, 0 to 1.
export function strength(item, where, now) {
  const age = now - item.t
  if (age < 0) return 0
  let best = 0
  for (const from of item.more ? [item, ...item.more] : [item]) {
    if (now < from.t || sheet(from.place) !== sheet(where.place)) continue
    const straight = hypot(where.at[0] - from.at[0], where.at[1] - from.at[1])
    // Too far even in a straight line.
    if (from.w * exp(-straight / range(from.w)) < faintest) continue
    const d = straight < earshot ? 0 : max(straight, walkFrom(from)(where.at, where.hit)) - earshot
    if (now - from.t < d / pace) continue
    best = max(best, from.w * exp(-d / range(from.w)))
  }
  const s = best * max(0, 1 - age / life(item.w))
  return s < faintest ? 0 : s
}

// Someone who travels takes the word along. Where it has not yet reached
// by itself, it starts again there, at half its strength.
export function carry(item, where, now) {
  const w = item.w * 0.5
  if (w < faintest * 2 || (item.more?.length || 0) >= 4) return false
  if (strength(item, where, now) >= w * 0.4) return false
  ;(item.more ||= []).push({ at: where.at.map(Math.round), t: Math.round(now), w: min(1, w), place: where.place })
  return true
}
