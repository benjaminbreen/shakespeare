import assert from 'node:assert/strict'
import { travellers, approachTraveller, departTraveller, greetTraveller } from '../../src/town/journeys.js'
import { population } from '../../src/town/population.js'
import { clock } from '../../src/world/clock.js'
import { midstream } from '../../src/world/thames.js'
import { roll } from '../../src/people.js'
import { others, writers } from '../../src/suit/men.js'

const cast = travellers('bank')
// Four traders, the six men sued with Will, the two who sued them, and the
// players and writers of 1593.
assert.equal(cast.length, 12 + others.length + writers.length)
assert.equal(travellers('windsor').length, 0)
assert.strictEqual(travellers('village'), cast)
for (const { journey: j } of cast) {
  // Those on tour are nowhere until the day they are home.
  const home = j.from || 0
  assert.equal(home % 1440, 0)
  if (home) assert.equal(j.sample(home - 1440 + j.back - 1), null)
  assert.equal(j.sample(home + j.leave - 1), null)
  assert.equal(j.sample(home + j.leave).stage, 0)
  assert.equal(j.sample(home + j.back - 1).stage, 1)
  assert.equal(j.sample(home + j.back).stage, 2)
  assert.equal(j.sample(home + 1439), null)
  assert.deepEqual(j.sample(home + j.leave + 1441), j.sample(home + j.leave + 1))
  let prior
  for (let minute = j.leave; minute < 1440; minute++) {
    const p = j.sample(home + minute)
    if (!p) break
    assert(Math.abs(Math.hypot(p.dn, p.de) - 1) < .0001)
    if (prior) assert(Math.hypot(p.n-prior.n, p.e-prior.e) <= j.pace*2.5 + .001)
    prior = p
  }
  assert(Math.hypot(prior.n - j.points[0][0], prior.e - j.points[0][1]) <= j.pace*2.5)
}

const town = id => population({
  seed: 1593, player: roll[2], cast: [], visitors: travellers(id),
  bounds: { minX: -1000, maxX: 1000, minZ: -1000, maxZ: 1000 },
})
const south = town('bank')
const hew = south.passing[0]
assert(!approachTraveller('bank', hew, south))
south.warp(-320, -4, Math.PI / 2)
assert(approachTraveller('bank', hew, south))
assert(hew.x < midstream)
greetTraveller(south, hew)
assert.equal(south.caption(), hew)
assert(!south.snapshot().actors[hew.id])
departTraveller('bank', hew)
assert(hew.away)
const north = town('city')
const other = north.passing[0]
north.warp(-307, -4, Math.PI / 2)
assert(approachTraveller('city', other, north))
assert.equal(other.x, hew.x)
assert.equal(other.speech.line, hew.speech.line)
assert.equal(other.memory.visits, 1)
for (let t = 0; t < 16 * 60; t++) {
  clock.pass(1 / 60)
  assert(approachTraveller('city', other, north))
  north.step({ x: 0, z: 0 })
}
assert(other.x > midstream)
clock.minutes = 750
north.warp(3.6, 14.7, 0)
assert(approachTraveller('city', other, north))
assert.equal(other.order.action, 'work')
greetTraveller(north, other)
assert(other.speech.line.includes('here again'))
console.log('Checked ' + cast.length + ' return trips, bridge crossing, shared memory and local steering')
