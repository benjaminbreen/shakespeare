// Where and when a new game begins. One of these is chosen by chance, and not
// the one before it. The hour is set to suit the place, a little earlier or
// later each time. `?start=` and a name below asks for one of them.
//
//   place, stop   the walk, and a named spot on it (`starts` in places/place.js)
//   hour          about when, on 1 October 1593
import { params } from './session.js'

export const beginnings = {
  chamber: { place: 'helen', stop: 'chamber', hour: 6.75 },
  cheapside: { place: 'city', stop: 'start', hour: 8.25 },
  pauls: { place: 'city', stop: 'yard', hour: 10.5 },
  fleet: { place: 'city', stop: 'fleet', hour: 12.25 },
  exchange: { place: 'city', stop: 'cornhill', hour: 11.5 },
  smithfield: { place: 'city', stop: 'smithfield', hour: 14 },
  rose: { place: 'bank', stop: 'roseYard', hour: 15.5 },
  bridge: { place: 'bank', stop: 'bridgeFoot', hour: 17 },
}
const key = 'sit-last-start'

// `random` gives a number from 0 to 1.
export function pickBeginning(random = Math.random, last = recall()) {
  const asked = params.get('start')
  const names = Object.keys(beginnings).filter((k) => k !== last)
  const name = Object.hasOwn(beginnings, asked || '') ? asked : names[Math.floor(random() * names.length)]
  const { place, stop, hour } = beginnings[name]
  try {
    localStorage.setItem(key, name)
  } catch {}
  return { name, place, stop, minutes: Math.round(hour * 60 + (random() - 0.5) * 40) }
}
function recall() {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

// The nearest spot to [x, z] with nobody standing about within `room` metres of
// it. People have their places in the street, and some are where a walk begins.
// `free(x, z)` says whether Will could stand there. Null when there is none.
export function clearOf(people, [x, z], free, room = 5) {
  const still = people.filter((s) => !(s.speed > 0.3))
  const open = (a, b) => still.every((s) => Math.hypot(s.x - a, s.z - b) >= room)
  if (open(x, z)) return [x, z]
  for (let r = 1; r <= 12; r += 0.75)
    for (let i = 0; i < 16; i++) {
      const a = x + r * Math.sin((i * Math.PI) / 8), b = z + r * Math.cos((i * Math.PI) / 8)
      if (open(a, b) && free(a, b)) return [a, b]
    }
  return null
}

// A plain start of the game with nothing kept yet. A check, a link that names a
// place, a fitting and the pages with a job of their own all start as they ask.
export function newGame(save) {
  const { tour, room, writing, audience } = document.body.dataset
  if (['check', 'place', 'room'].some((k) => params.has(k)) || tour || room || writing || audience) return false
  const m = save.meta()
  // The note beside the save can exist before anything has been kept in it.
  return !m?.place && (!!m?.fresh || (save.empty && !save.old.get('sit-writing-projects-1')))
}
