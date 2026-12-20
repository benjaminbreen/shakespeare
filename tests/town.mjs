// The town engine (src/town/) away from any district: two people and no
// scenario, then three people with talk, a voice and a small scenario,
// both saved and restored mid-walk. Also check the actual street rosters.
//
//   node tests/town.mjs
import assert from 'node:assert/strict'
import { population } from '../src/town/population.js'
import { roll } from '../src/people.js'
import { company } from '../src/town/folk.js'
import { commons, voice } from '../src/places/commons.js'
import { delta } from '../src/lab/encounter.js'
import './town-residents.mjs'

const stop = (x, z, a = 0, seconds = 3, action = 'work') => ({ x, z, a, seconds, action })
// A yard ten metres square with a well in the middle.
const solids = [{ x: -0.6, X: 0.6, z: -0.6, Z: 0.6 }]
const bounds = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 }
const run = (world, n) => {
  for (let i = 0; i < n; i++) world.step({ x: 0, z: 0 })
}

// Two people, no scenario, no voice.
const two = () =>
  population({
    seed: 11,
    player: roll[2],
    solids,
    bounds,
    cast: [
      { profile: roll[3], name: 'Ann', id: 'ann', humour: 'quick', stops: [stop(-3, -3), stop(3, 3)] },
      { profile: roll[4], name: 'Bart', id: 'bart', humour: 'proud', stops: [stop(3, -3), stop(-3, 3)] },
    ],
  })
const a = two()
a.warp(0, 4, 0)
const seen = new Map(a.folk.map((s) => [s.name, new Set()]))
for (let i = 0; i < 60 * 40; i++) {
  a.step({ x: 0, z: 0 })
  for (const s of a.folk) {
    seen.get(s.name).add(s.stop)
    assert(Math.abs(s.x) <= 5 && Math.abs(s.z) <= 5, s.name + ' left the yard')
    assert(!(Math.abs(s.x) < 0.6 && Math.abs(s.z) < 0.6), s.name + ' walked into the well')
  }
}
for (const [name, stops] of seen) assert.equal(stops.size, 2, name + ' did not keep to the workday')
const saved = JSON.parse(JSON.stringify(a.snapshot()))
const b = two()
b.restore(saved)
assert.deepEqual(b.snapshot(), saved)
run(a, 300)
run(b, 300)
for (const s of a.folk) {
  const t = b.byName[s.name]
  assert(Math.hypot(s.x - t.x, s.z - t.z) < 0.05, s.name + ' parted from the saved copy')
}

// Three people with a pair who talk, a hawker, a voice, and a scenario
// that sends one home at dusk and keeps a counter in the save.
const three = () =>
  population({
    seed: 5,
    player: roll[2],
    solids,
    bounds,
    cast: [
      { profile: roll[3], name: 'Cass', id: 'cass', friend: 'Dunn', topic: 'yard', stops: [stop(-2, 2, 0, 9, 'talk')] },
      { profile: roll[4], name: 'Dunn', id: 'dunn', friend: 'Cass', topic: 'yard', stops: [stop(-1, 2, Math.PI, 9, 'talk')] },
      { profile: roll[5], name: 'Eve', id: 'eve', until: 1, topic: 'yard', stops: [stop(3, -2, 0, 20, 'call')] },
    ],
    zones: [
      {
        id: 'yard',
        pairs: [['Cass', 'Dunn', 'yard', 'Is the well sweet?', 'Sweet as ever.']],
        calls: { Eve: ['Fresh eggs!'] },
        cries: 'any',
      },
    ],
    voice: { source: 'yard', bump: () => 'Mind out!', met: (s, f) => 'Morning, ' + f.name },
    scenario(town) {
      let rounds = 0
      return {
        before() {
          rounds++
        },
        plan(s, p) {
          if (s.name === 'Eve' && town.period) p.goal = { x: 4, z: 4 }
        },
        save: () => ({ rounds }),
        load(data) {
          rounds = data.rounds
        },
        api: {
          get rounds() {
            return rounds
          },
        },
      }
    },
  })
const lines = []
const c = three()
c.warp(-1.5, 3.2, Math.PI)
for (let i = 0; i < 60 * 30; i++) {
  c.step({ x: 0, z: 0 })
  const s = c.caption()
  if (s && !lines.includes(s.speech.line)) lines.push(s.speech.line)
}
assert(lines.includes('Is the well sweet?') && lines.includes('Sweet as ever.'), 'The pair did not talk: ' + lines)
assert(lines.includes('Fresh eggs!'), 'The hawker did not cry: ' + lines)
assert.equal(c.rounds, 60 * 30)
c.day(2)
assert(c.byName.Eve.away && !c.byName.Cass.away, 'The hours were not kept')
const late = JSON.parse(JSON.stringify(c.snapshot()))
const d = three()
d.restore(late)
assert.equal(d.rounds, 60 * 30)
assert.equal(d.period, 2)
assert.deepEqual(d.snapshot(), late)

// A village described only by where its people stand or walk becomes
// named people with trades, rounds, friends, talk and cries.
const rows = [
  { kind: 'woman', x: -3, z: 0, a: 0 },
  { kind: 'porter', x: 3, z: 0, a: 0, path: { x: 0, z: 3 } },
  { kind: 'player', x: 0, z: 3, a: 1 },
  { kind: 'woman', x: 0, z: -3, a: 2 },
]
const folk = company({ place: 'yard', setting: 'country', seed: 7, rows, data: commons('country') })
assert.equal(new Set(folk.cast.map((s) => s.name)).size, rows.length, 'Names repeat')
assert(folk.cast.every((s) => s.profile && s.stops.length && s.job && s.id.startsWith('yard.')))
assert.equal(folk.cast[1].stops.length, 2, 'A walker has a stop at each end of the beat')
assert(folk.pairs.length && folk.cast.some((s) => s.friend), 'Neighbours are not friends')
const again = company({ place: 'yard', setting: 'country', seed: 7, rows, data: commons('country') })
assert.deepEqual(again.cast.map((s) => s.name), folk.cast.map((s) => s.name), 'The same seed gave other people')
const village = population({ seed: 7, player: roll[0], cast: folk.cast, solids, bounds, voice, zones: [{ id: 'yard', pairs: folk.pairs, calls: folk.calls }] })
// Nobody walks backwards: whenever someone moves, they face the way they go.
let moving = 0,
  backwards = 0
for (let i = 0; i < 60 * 40; i++) {
  village.step({ x: 0, z: 0 })
  for (const s of village.folk) {
    if (s.speed < 0.35) continue
    moving++
    if (Math.cos(delta(Math.atan2(s.dx, s.dz), s.angle)) < -0.2) backwards++
  }
}
assert(moving > 100, 'Nobody walked')
assert.equal(backwards, 0, backwards + ' of ' + moving + ' moving steps were backwards')
console.log('A yard of two with no scenario, and of three with talk, cries, hours and a scenario, ran, saved and restored. A village of four made from where they stand walked forwards.')
