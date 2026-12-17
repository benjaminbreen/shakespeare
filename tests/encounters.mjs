import assert from 'node:assert/strict'
import { roll } from '../src/people.js'
import { meeting, tick, DT } from '../src/lab/encounter.js'

function play(who, other, side, run) {
  const sim = meeting(roll, who, other, 'bump', side, run)
  const [a, b] = sim.people
  let most = 0,
    first = Infinity,
    player = Infinity
  const events = []
  for (let i = 0; i < 3.5 / DT; i++) {
    tick(sim, { x: 0, z: 0 }, [], (e) => events.push(e))
    first = Math.min(first, Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r)
    most = Math.max(most, Math.hypot(b.x - b.ax, b.z - b.az))
    if (events.length) player = Math.min(player, a.speed)
  }
  assert.equal(events.length, 1, JSON.stringify({ who, other, side, run, events }))
  assert.ok(first >= -1e-6)
  assert.ok(most > 0 && player < 0.1)
  return { event: events[0], most }
}
let count = 0
const kinds = new Set()
for (let i = 0; i < roll.length; i++)
  for (let j = 0; j < roll.length; j++)
    if (j !== i) {
      for (const side of [-1, 0, 1])
        for (const run of [true, false]) {
          const { event } = play(i, j, side, run)
          kinds.add(event.kind)
          count++
        }
    }
const first = play(2, 0, 0, true),
  porter = play(2, 3, 0, true)
assert.deepEqual(first, play(2, 0, 0, true))
assert.ok(first.most > porter.most * 2)
assert.notEqual(first.event.kind, porter.event.kind)
assert.equal(play(2, 9, 0, true).event.kind, 'books')
assert.equal(play(2, 1, 0, true).event.kind, 'protest')
const street = meeting(roll, 2, 0, 'walk')
const heard = []
for (let t = 0; t < 10; t += DT) tick(street, { x: 0, z: -2.14 }, [], (e) => heard.push(e.kind))
assert.ok(new Set(heard).size >= 3)
console.log({ count, kinds: [...kinds], first: first.most, porter: porter.most, walk: heard })
