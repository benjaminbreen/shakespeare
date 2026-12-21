// The town's route search (src/town/road.js) must stay cheap when a goal
// cannot be reached. With a post at every corner of every box, an
// unbounded search tested every post against every other: millions of
// sight lines on Bankside, which held the game for seconds.
import assert from 'node:assert/strict'
import { road } from '../../src/town/road.js'

// A town of 30 by 30 houses, six metres square, with three-metre lanes.
const boxes = []
for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) boxes.push({ x: i * 9, X: i * 9 + 6, z: j * 9, Z: j * 9 + 6 })
// A yard walled on all four sides, in the middle of the town.
const yard = [
  { x: 130.5, X: 131, z: 130.5, Z: 133.5 }, { x: 133, X: 133.5, z: 130.5, Z: 133.5 },
  { x: 130.5, X: 133.5, z: 130.5, Z: 131 }, { x: 130.5, X: 133.5, z: 133, Z: 133.5 },
]
const town = road([...boxes, ...yard])
const line = town.line
const start = { x: 7.5, z: 7.5 }

// A reachable goal round several corners: a way is found, by clear legs.
const goal = { x: 97.5, z: 61.5 }
assert.ok(!line(start, goal), 'The test goal should not be in plain sight')
const way = town.path(start, goal)
assert.ok(way.length > 1, 'No way was found round the houses')
let from = start
for (const p of way) {
  assert.ok(line(from, p, 0.2), `The leg to ${p.x.toFixed(1)}, ${p.z.toFixed(1)} goes through a house`)
  from = p
}

// A goal inside the walled yard cannot be reached. The search must give
// up soon: timed over several goes, the worst far under a frame's worth
// of seconds.
const shut = { x: 132, z: 132 }
let worst = 0
for (let i = 0; i < 6; i++) {
  const t = performance.now()
  const none = town.path({ x: 7.5 + i * 9, z: 7.5 }, shut)
  worst = Math.max(worst, performance.now() - t)
  assert.equal(none.length, 1, 'A goal that cannot be reached should give the goal alone')
}
assert.ok(worst < 250, `A search with no way through took ${worst.toFixed(0)} ms`)
// A walker with no way keeps the answer for a while and does not search
// again at every step.
const stuck = { x: 7.5, z: 7.5 }
const t0 = performance.now()
for (let t = 0; t < 4; t += 1 / 60) town.next(stuck, shut, t)
const spent = performance.now() - t0
assert.ok(spent < 120, `Four seconds of a walker with no way through cost ${spent.toFixed(0)} ms`)

// A walker in a town whose graph is not built yet: no step of the search
// is long, the walker stands while it goes on, and has a way within two
// seconds.
const fresh = road([...boxes, ...yard])
const walker = { x: 7.5, z: 7.5 }
let longest = 0,
  found = -1
for (let i = 0; i < 120 && found < 0; i++) {
  const t = performance.now()
  const q = fresh.next(walker, goal, i / 60)
  longest = Math.max(longest, performance.now() - t)
  if (q !== walker) found = i
}
assert.ok(found >= 0, 'A walker in a new town had no way after two seconds')
assert.ok(walker.route.points.length > 1, 'The way found for the walker is not a way round')
assert.ok(longest < 60, `One step of a walker's search took ${longest.toFixed(0)} ms`)
console.log(
  `Route search: a way round in ${way.length} legs; no way through costs at most ${worst.toFixed(1)} ms, ` +
    `and ${spent.toFixed(1)} ms over four seconds of walking; a new town gives a way after ${found} steps, ${longest.toFixed(1)} ms the longest.`,
)
