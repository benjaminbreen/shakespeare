// The town engine (src/town/) away from any district: two people and no
// scenario, then three people with talk, a voice and a small scenario,
// both saved and restored mid-walk. No browser and no City data.
//
//   node tests/town.mjs
import assert from 'node:assert/strict'
import { population } from '../src/town/population.js'
import { roll } from '../src/people.js'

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
console.log('A yard of two with no scenario, and of three with talk, cries, hours and a scenario, ran, saved and restored.')
