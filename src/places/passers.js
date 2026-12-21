// The people going by in the places outside the City and Southwark: up and
// down Bishopsgate Street past St Helen's, along the road by Spital Fields,
// and on the country road north. They are the crowd of
// src/town/crowd/throng.js, as in the City. The City and Southwark give
// theirs in src/london/folk/crowds.js, with the surveyed shops and posts.
import { rng } from '../motion.js'
import { kinds } from '../london/folk/kinds.js'
import { company, follow } from '../town/crowd/company.js'
import { streetsOf } from '../town/crowd/streets.js'
import { forWork, resident } from '../town/folk.js'
import { commons, names, street as book } from './commons.js'

const { hypot, sin, cos } = Math
const parts = { helen: 'city', edge: 'edge' }
const loads = new Set(['apple', 'bread', 'mercer', 'goldsmith', 'ballad', 'porter', 'water'])

// `place` is a place with its town already built; `raining()` the weather.
export function passers(place, raining) {
  const { town, id } = place
  const { sim } = town.world
  const part = parts[id] || 'country', setting = part === 'country' ? 'country' : 'town'
  const { talk } = commons(setting)
  const zone = town.world.zones.find((z) => z.id === 'streets')
  const here = new Set(), luck = rng(1593)
  const one = (list, random) => list[Math.floor(random() * list.length)]
  const named = (female, random) => one(female ? names.female : names.male, random) + ' ' + one(book.surnames, random)
  // What a guest of the town asks of the place: where to go next.
  const own = { plan: follow }
  function make(kind, seed, { x, z, serial }) {
    const k = kinds[kind]
    const random = rng(seed)
    const female = k.kind === 'woman', job = k.job || 'local'
    const look = resident({ seed, place: part === 'city' ? 'city' : id, setting, kind: k.kind, trade: k.dress, rank: k.rank })
    const name = named(female, random)
    return {
      id: 'passer/' + id + '/' + serial, name, title: k.title, job, own, carry: false,
      profile: forWork({ ...look, name, job: k.title, streetDetail: true }, job),
      humour: one(['proud', 'quick', 'merry', 'bold', 'wry'], random), until: k.until ?? 2, topic: 'street',
      loaded: loads.has(job), pace: k.pace && k.pace * (0.92 + 0.16 * random()), words: one(talk, random),
      stops: [{ x, z, a: 0, seconds: 1, action: 'idle' }],
    }
  }
  // Those who are selling now and stand still.
  function spots(x, z, r) {
    const out = []
    for (const s of sim.people) {
      if (!s.index || s.away || s.mind || s.speed > 0.1 || s.action !== 'call' || hypot(s.x - x, s.z - z) > r) continue
      const a = s.stops[s.stop]?.a ?? s.angle
      out.push(Object.assign((s.front ??= {}), { x: s.x + 1.15 * sin(a), z: s.z + 1.15 * cos(a), a: a + Math.PI }))
    }
    return out
  }
  return {
    streets: streetsOf(id), spots, sim,
    open: (x, z) => town.stands(x, z, 0.46),
    fits: (x, z) => town.stands(x, z, 0.24),
    hides: town.built,
    party: company(make, { district: () => part }),
    admit(row) {
      while (sim.byName[row.name] || here.has(row.name)) row.profile.name = row.name = named(row.profile.female, luck)
      here.add(row.name)
      return town.admit(row, zone)
    },
    dismiss(s) {
      here.delete(s.name)
      town.dismiss(s)
    },
    hour: () => town.world.period,
    rain: raining,
  }
}
