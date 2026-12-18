// The frame budget: steady frames leave the picture alone, slow frames
// lower the scale, and it comes back when there is room.
import assert from 'node:assert/strict'
import { governor, meter, BUDGET } from '../../src/world/budget.js'

const m = meter(10)
for (const ms of [10, 12, 11, 30, 10, 12, 11, 10, 12, 11]) m.add(ms)
assert.equal(m.median(), 11)
assert.equal(m.slow(), 30)

const run = (g, ms, frames) => {
  const changes = []
  for (let i = 0; i < frames; i++) {
    const next = g.frame(ms)
    if (next !== null) changes.push(next)
  }
  return changes
}

// On budget: nothing changes.
let g = governor()
assert.deepEqual(run(g, 14, 600), [])
assert.equal(g.scale, 1)

// A little over: one step down within about a second.
g = governor()
assert.deepEqual(run(g, 20, 45), [0.9])
// Still over: it keeps stepping, and stops at the floor.
run(g, 20, 600)
assert.equal(g.scale, 0.6)
assert.deepEqual(run(g, 40, 300), [])

// Far over: a larger step.
g = governor()
assert.deepEqual(run(g, 30, 45), [0.8])

// Room again: it climbs back slowly, one step every few seconds.
const up = run(g, 9, 2000)
assert.deepEqual(up, [0.9, 1])
assert.ok(run(governor(), 9, 2000).length === 0, 'full scale stays put')

// A screen at sixty hertz never reports a frame under 16.7. The scale
// still comes back, because a step up is tried and found to hold.
g = governor()
run(g, 22, 45)
assert.equal(g.scale, 0.9)
assert.deepEqual(run(g, BUDGET, 3000), [1])

// A scene too heavy for full scale: each try at full scale fails, and the
// tries come further and further apart. Two minutes at sixty a second.
g = governor()
let tries = 0,
  least = 1
for (let i = 0; i < 7200; i++) {
  const next = g.frame(g.scale >= 1 ? 22 : BUDGET)
  if (next === 1) tries++
  least = Math.min(least, g.scale)
}
assert.ok(tries >= 2 && tries <= 5, 'tries at full scale: ' + tries)
assert.equal(least, 0.9)

// A third of the frames missing the screen's beat is over budget, though
// the middle frame is on time. One hitch in a second is not.
g = governor()
for (let i = 0; i < 45; i++) g.frame(i % 3 ? BUDGET : BUDGET * 2)
assert.equal(g.scale, 0.9)
g = governor()
for (let i = 0; i < 450; i++) g.frame(i % 45 ? BUDGET : 120)
assert.equal(g.scale, 1)

// A long pause is not a slow frame.
g = governor()
for (let i = 0; i < 400; i++) g.frame(i % 50 ? 12 : 900)
assert.equal(g.scale, 1)

// Turned off, it holds full scale.
g = governor()
run(g, 30, 200)
g.on = false
assert.equal(g.scale, 1)
assert.deepEqual(run(g, 30, 200), [])
console.log('budget ok')
