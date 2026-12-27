// The frame budget: steady frames leave the picture alone, slow frames
// lower the scale, and it comes back when there is room.
import assert from 'node:assert/strict'
import { governor, meter, BUDGET } from '../../src/world/budget.js'

const m = meter(10)
for (const ms of [10, 12, 11, 30, 10, 12, 11, 10, 12, 11]) m.add(ms)
assert.equal(m.median(), 11)
assert.equal(m.slow(), 30)

// `ms` is a frame's time, or a function that gives it from the scale.
const run = (g, ms, frames, work = 0) => {
  const changes = []
  for (let i = 0; i < frames; i++) {
    const next = g.frame(typeof ms === 'function' ? ms(g.scale) : ms, work)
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
// Still over, and each step a help: it keeps stepping, and stops at the floor.
// A slow card, whose time is mostly in the pixels.
const card = (full) => (scale) => 5 + (full - 5) * scale * scale
g = governor()
run(g, card(60), 600)
assert.equal(g.scale, 0.6)
assert.deepEqual(run(g, card(60), 300), [])

// Fewer pixels were no help: the sharp picture comes back and stays for a
// minute, and longer after the next vain try.
g = governor()
assert.deepEqual(run(g, 33.3, 160), [0.8, 0.6, 1])
assert.deepEqual(run(g, 33.3, 1600), [])
assert.deepEqual(run(g, 33.3, 250), [0.8, 0.6, 1])
assert.deepEqual(run(g, 33.3, 3500), [])

// The page's own work fills the frame. On a screen at sixty hertz 20 ms of it
// makes a frame of 33, and the card is not to blame. On one of a hundred and
// twenty the same frame could be 25.
assert.deepEqual(run(governor(), 33.3, 900, 20), [])
assert.deepEqual(run(governor(), 50, 900, 36), [])
g = governor()
g.frame(8.3)
assert.deepEqual(run(g, 33.3, 45, 20), [0.8])
// A little work and a slow card: the pixels are to blame.
assert.deepEqual(run(governor(), 33.3, 45, 9), [0.8])
// Lowered for the card's sake, it comes back when only the page is slow.
g = governor()
run(g, 26, 29)
assert.equal(g.scale, 0.8)
assert.deepEqual(run(g, 33.3, 3000, 24), [0.9, 1])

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

// A screen with more pixels than the picture: a card with room is tried at
// more than full scale, and one without comes back to full.
g = governor({ most: 1.3 })
assert.deepEqual(run(g, BUDGET, 3000), [1.3])
assert.deepEqual(run(g, 22, 60), [1])
g = governor({ most: 1.3 })
assert.deepEqual(run(g, (scale) => (scale > 1 ? 24 : BUDGET), 700), [1.3, 1])
assert.deepEqual(run(governor(), BUDGET, 3000), [])

// Turned off, it holds full scale.
g = governor()
run(g, 30, 200)
g.on = false
assert.equal(g.scale, 1)
assert.deepEqual(run(g, 30, 200), [])
console.log('budget ok')
