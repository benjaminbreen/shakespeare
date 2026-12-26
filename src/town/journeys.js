// These people have one identity and one timetable on the whole survey.
// They keep their rounds when a street is asleep. Only a person near Will
// needs a body, neighbours and collision tests in the local town.
import { toWorld } from '../world/thames.js'
import { toAtlas, fromAtlas, regions } from '../world/atlas.js'
import { route } from '../world/routes.js'
import { waymarks } from '../world/sites.js'
import { clock } from '../world/clock.js'
import { register } from '../world/registry.js'
import { save } from '../world/save.js'
import { personSeed, resident, forWork } from './folk.js'
import { streetMemories } from './memory.js'
import { everyone } from '../suit/men.js'
import { lookOf } from '../suit/looks.js'

const { hypot, max, min, atan2 } = Math
const rounds = [
  {
    key: 'hew', name: 'Hew Stroud', title: 'Mercer', kind: 'player', job: 'mercer',
    home: toWorld(109, 12), pitch: waymarks.get('city.start').point, leave: 540, back: 947, pace: 1.24,
    lines: ['The silk is for Cheap. Pray God it keep dry over the Bridge.',
      'Feel how light it is. Now guess what it cost me.',
      'If the boy hath left the shop unbarred in Clink Street, I shall hear of it soon enough.'],
  },
  {
    key: 'alys', name: 'Alys Parr', title: 'Fruit seller', kind: 'woman', job: 'apple',
    home: toAtlas('village', 0, 3), pitch: [0, 136], leave: 457, back: 893, pace: 1.09,
    lines: ['I am come from Stoke with the last of the windfalls.',
      'Come, master, a pennyworth! Bruised on the one cheek, and sweet on the other.',
      'Home to Stoke. There shall be a pie of what is left.'],
  },
  {
    key: 'barnard', name: 'Barnard Rowe', title: 'Carrier', kind: 'porter', job: 'carrier',
    home: [-164.5, -5], pitch: toAtlas('edge', 0, 4), leave: 489, back: 776, pace: 1.45,
    lines: ['Letters for a weaver in Spital Fields. I cannot stay for a pot.',
      'He reads every line twice, and speaks his answer to the wall.',
      'Back to Eastcheap with his answer. If I run, I may overtake my dinner.'],
  },
  {
    key: 'joice', name: 'Joice Peck', title: 'Baker', kind: 'woman', job: 'bread',
    home: waymarks.get('bank.roseYard').point, pitch: waymarks.get('city.cornhill').point, leave: 417, back: 709, pace: 1.32,
    lines: ['All the way from Maiden Lane, and warm yet beneath the cloth.',
      'A loaf for the prentice makes a dinner for the pigeons.',
      'I’ll over the Bridge. A boat would eat half my gain.'],
  },
]

// The players and writers of 1593 and the two who sued Will (src/suit/) keep the
// same kind of day. `own` marks who they are, and src/suit/ gives them their
// talk. A man on tour is not in the street until the day he is back (`from`).
const spot = (at) => {
  if (typeof at === 'string') return waymarks.get(at).point
  const [id, x, z] = at
  return id === 'atlas' ? [x, z] : id === 'bank' ? toWorld(x, z) : toAtlas(id, x, z)
}
for (const man of everyone) {
  if (!man.home) continue
  rounds.push({
    key: man.id, name: man.name, title: man.title, kind: 'player', job: 'local', act: 'idle',
    home: spot(man.home), pitch: spot(man.pitch), leave: man.leave, back: man.back, pace: man.pace,
    from: (man.from || 0) * 1440, lines: man.says.greet, man,
  })
}

// Accumulate once. Sampling a day needs no pathfinding or simulated ticks.
export function itinerary(row) {
  const { points, distance } = route(row.home, row.pitch)
  const ends = [0]
  for (let i = 1; i < points.length; i++) {
    const [n,e] = points[i-1], [x,z] = points[i]
    ends.push(ends[i-1] + hypot(x-n, z-e))
  }
  const speed = row.pace * 2.5 // metres per game minute at the usual hour-long day
  function sample(minutes) {
    const time = minutes % 1440
    if (minutes < row.from || time < row.leave || time >= row.back + distance / speed) return null
    const returning = time >= row.back
    const u = returning ? distance - (time-row.back)*speed : min(distance, (time-row.leave)*speed)
    const stage = returning ? 2 : u >= distance ? 1 : 0
    let i = 1
    while (ends[i] < u && i < points.length-1) i++
    const [n,e] = points[i-1], [x,z] = points[i]
    const d = ends[i] - ends[i-1], a = (u-ends[i-1])/d
    const scale = (returning ? -1 : 1)/d
    return { n: n+(x-n)*a, e: e+(z-e)*a, dn: (x-n)*scale, de: (z-e)*scale, stage }
  }
  return { ...row, points, sample }
}

let company, remember
function companyOnRoad() {
  if (company) return company
  company = rounds.map(row => {
    const id = register('person', 'road/' + row.key, row)
    const look = row.man ? lookOf(row.man.id) : resident({
      seed: personSeed(1593, id), place: 'city', kind: row.kind, trade: row.title,
    })
    const profile = forWork({ ...look, name: row.name, job: row.title, streetDetail: true }, row.job)
    return { id, profile, journey: itinerary(row), name: row.name, title: row.title, job: row.job,
      loaded: !row.man, topic: 'neighbours', stops: [{ x: 0, z: 0, a: 0 }],
      ...(row.man && { own: { key: 'suit:' + row.key, id: row.key, man: row.man, nature: row.man.nature, terms: row.man.terms, says: row.man.says } }) }
  })
  // As with Bankside, changing a layout leaves these identities intact.
  remember = streetMemories(save)('road', 1593, company)
  return company
}

export function travellers(id) {
  return !regions[id] || regions[id].inset || id === 'magpie' ? [] : companyOnRoad()
}

// Where those of them who are at their pitch stand now, in this walk's numbers.
// They join the street a moment after Will does.
export const atPitch = (id) => travellers(id).flatMap((s) => {
  const p = s.journey.sample(clock.now())
  if (p?.stage !== 1) return []
  const [x, z] = fromAtlas(id, p.n, p.e)
  return [{ x, z, speed: 0 }]
})

// Record a conversation or a bump at once so it follows the person to the
// next parish. Ordinary travel needs only the saved world clock.
export const recall = () => remember?.()
export function greetTraveller(world, s) {
  s.memory.visits++
  s.stay = world.sim.clock + 3.6
  const line = s.journey.lines[s.stage]
  const first = s.memory.wrong ? 'A little room, Will! ' : s.memory.visits > 1 ? 'What, here again, Will? ' : ''
  world.speak(s, first + line, 'neighbours', 'talk', 3.6, 6, world.will)
  recall()
}

// When Will goes through a gate with a traveller, hand over their actual
// position, including a step aside for a barrel or a pause to answer him.
export function departTraveller(id, s) {
  const [n,e] = toAtlas(id, s.x, s.z)
  s.journey.last = { n, e, at: clock.now(), speed: s.speed }
  if (s.speech?.until > s.clock) {
    const { line, source, action, priority, until, heard } = s.speech
    s.journey.last.reply = { line, source, action, priority, remaining: until-s.clock, heard }
  }
  s.away = true
}

export function approachTraveller(id, s, world) {
  const now = clock.now(), p = s.journey.sample(now)
  if (!p) return false
  let [x,z] = fromAtlas(id, p.n, p.e)
  const { will, road, sim } = world
  if (hypot(will.x-x,will.z-z) > 56) return false
  const [dx,dz] = regions[id].turn ? [p.de,-p.dn] : [p.dn,p.de]
  // Follow the right side of an open road. Fall back to the surveyed
  // centre on narrow paths, at a gate or beside a standing load.
  const side = p.stage === 1 ? 1.61 : 0.91
  const offset = { x:x-dz*side, z:z+dx*side }
  if (road.line({ x, z }, offset, s.r+0.12)) ({ x,z } = offset)
  const reset = s.away || Math.abs(now - s.minute) > 1
  s.minute = now
  if (reset) {
    const last = s.journey.last
    const recent = last && Math.abs(now-last.at) < 0.2 && hypot(last.n-p.n,last.e-p.e) < 4
    const [u,v] = recent ? fromAtlas(id, last.n, last.e) : [x,z]
    const clear = road.outside({ x:u, z:v }, s.r + 0.025)
    if (!road.clear(clear, s.r)) return false
    const speed = recent ? last.speed : p.stage === 1 || !clock.dayLength ? 0 : s.journey.pace
    Object.assign(s, { x: clear.x, z: clear.z, vx: speed*dx, vz: speed*dz, speed,
      angle: atan2(dx,dz), clock: sim.clock, since: sim.clock, away: false,
      route: null, avoid: null, stay: 0, speech: null, react: null, shock: null })
    if (recent && last.reply) {
      const { line, source, action, priority, remaining, heard } = last.reply
      world.speak(s, line, source, action, remaining, priority, will)
      s.speech.heard = heard
      s.stay = sim.clock + remaining
    }
  }
  s.stage = p.stage
  // The survey already chose the turns. Limit local searches to the
  // nearby obstacles handled by the same detour solver as residents.
  if (s.zone?.source !== road)
    s.zone = { id: 'road', source: road, open: (a,b,r) => road.clear({ x:a, z:b },r),
      road: { clear: road.clear, line: road.line, next: (_,q) => q } }
  // A walker can fall behind a little in a crowd. Recover the time at a
  // brisk walk. Stop at the pitch and face across the street to trade.
  const along = (x-s.x)*dx + (z-s.z)*dz
  const rate = clock.dayLength ? 60 / clock.dayLength : 0
  const pace = p.stage === 1 ? 0.86 : !rate ? 0 : min(1.79, max(0, s.journey.pace*rate + along*0.62))
  const lead = p.stage === 1 || !rate ? 0 : 0.84
  let goal = road.outside({ x: x+lead*dx, z: z+lead*dz }, s.r + .035)
  if (!road.line(s, goal, s.r)) {
    const [u,v] = fromAtlas(id,p.n,p.e)
    goal = road.outside({ x:u, z:v },s.r + .035)
  }
  s.order = { goal: pace ? goal : s,
    facing: p.stage === 1 ? { x:x+dz, z:z-dx } : pace ? goal : { x:s.x+dx, z:s.z+dz },
    pace, until: sim.clock + 1, action: p.stage === 1 ? s.journey.act || 'work' : pace ? 'walk' : 'idle' }
  return true
}
