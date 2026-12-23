// The swans and mallard on the Thames: that they keep to the water and to
// their homes, sleep at night, that a cob with cygnets faces a swimmer and
// the others draw off, and that no pose or place is ever broken.
import assert from 'node:assert/strict'
import { Group, Scene } from 'three'
import { moving } from '../../src/things/labels.js'
import { subjectOf } from '../../src/ideas/looks.js'
import { wildfowl } from '../../src/london/river-life.js'
import { level } from '../../src/thames-water.js'

const root = new Group(), cries = []
const birds = wildfowl(root, () => [], (name) => cries.push(name))
const [swans, ducks] = birds.flocks.map((f) => f.birds)
assert.ok(swans.length > 30 && ducks.length > 10)
const sound = (b) => [b.x, b.y, b.z, b.heading, b.pitch, b.roll, b.turn, b.look, b.wings, ...b.neck].every(Number.isFinite)
let t = 0
const run = (seconds, will = null, period = 0) => {
  for (let i = 0; i < seconds * 20; i++) birds((t += 0.05), 0.05, will, period)
}

// An hour of the clock's worth of drifting, in a couple of minutes of play.
run(150)
const acts = new Set(swans.map((b) => b.act))
for (const b of [...swans, ...ducks]) {
  assert.ok(sound(b), 'a broken pose')
  assert.ok(Math.hypot(b.x - b.home[0], b.z - b.home[1]) < 16, 'strayed from home')
  assert.ok(Math.abs(b.y - level) < 0.25, 'off the water')
}
assert.ok(acts.size >= 3, 'swans all doing the same: ' + [...acts])
// No two sit in one place.
for (let i = 0; i < swans.length; i++)
  for (let j = i + 1; j < swans.length; j++)
    assert.ok(Math.hypot(swans[i].x - swans[j].x, swans[i].z - swans[j].z) > 0.35, 'two swans in one place')

// Will swims up to a family.
const cob = swans.find((b) => b.cob), family = swans.filter((b) => b.group === cob.group && b !== cob)
const will = { x: cob.x + 3, z: cob.z + 1 }
const before = family.map((b) => Math.hypot(b.x - will.x, b.z - will.z))
run(5, will)
assert.ok(cob.act === 'busk' || cob.act === 'strike', 'the cob did not face him')
assert.ok(cob.wings > 0.7, 'his wings are down')
const toward = Math.atan2(will.x - cob.x, will.z - cob.z) - cob.heading
assert.ok(Math.cos(toward) > 0.8, 'he is not facing Will')
const gap = Math.hypot(will.x - cob.x, will.z - cob.z)
assert.ok(gap > 1 && gap < 3.4, 'he stopped at ' + gap)
assert.ok(cries.includes('hiss'))
family.forEach((b, i) => assert.ok(Math.hypot(b.x - will.x, b.z - will.z) > Math.min(before[i], 4) - 0.6, 'the family came nearer'))
// He leaves off when Will has gone.
run(14)
assert.ok(cob.wings < 0.2, 'still busking')

// The grown ones can be looked at. The one that is stays where it is, though
// Will is in the water by it, and turns as it is asked.
assert.equal(moving().length, 0, 'marks of a river that is not in the scene')
new Scene().add(root)
const marks = moving(), seen = marks[0].beast
assert.equal(marks.length, swans.filter((b) => !b.young).length)
assert.ok(marks.every((m) => subjectOf(m.thing) === 'swan'))
const from = [seen.x, seen.z]
seen.cue = { face: seen.heading + 1.5 }
const want = seen.cue.face
for (let i = 0; i < 100; i++) {
  seen.heed = [seen.x + 2, 0, seen.z]
  birds((t += 0.05), 0.05, { x: seen.x + 2, z: seen.z }, 0)
}
assert.ok(Math.hypot(seen.x - from[0], seen.z - from[1]) < 0.4, 'it swam off')
assert.ok(Math.cos(seen.heading - want) > 0.97, 'it did not turn')
assert.ok(Math.abs(seen.body.root.position.x - seen.x) < 0.01)
seen.cue = null
run(20)

// At night most sleep.
run(60, null, 2)
assert.ok(swans.filter((b) => b.act === 'sleep').length > swans.length * 0.55, 'awake at night')
assert.ok([...swans, ...ducks].every(sound))

// Near and far bodies: the far one is a fraction of the near.
const [near, far] = birds.flocks[0].draw.meshes.map((m) => m.geometry.index.count / 3)
assert.ok(near < 4200 && far < near / 6, `triangles: ${near} near, ${far} far`)
console.log(`Waterfowl passed: ${swans.length} swans (${near} triangles near, ${far} far), ${ducks.length} mallard`)
