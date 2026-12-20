// The sums behind the three camera styles: the wheel that carries the
// camera past the farthest zoom, the climb over the rooftops, the turn that
// follows Will, and the reading of a street.
import assert from 'node:assert/strict'
import {
  styles, styleOf, nearest, farthest, ceiling, level,
  zoomBy, tiltRange, aerial, turnRate, surroundings, guidedFraming,
} from '../../src/game/camera-styles.js'

// The style the game has always had adds nothing of its own.
assert.deepEqual([styles.behind.tilt, styles.behind.back, styles.behind.top], [0, 1, 1.03])
assert.equal(styleOf('nonsense'), styles.behind)
assert.deepEqual(tiltRange(styles.behind, false), [-0.98, 1.25])
assert.deepEqual(tiltRange(styles.above, true), [-0.98, 1.25], 'first person keeps its own limits')

// The wheel stops at the farthest zoom unless the style has a survey.
const view = { zoom: 3.93, reach: 0 }
for (let i = 0; i < 40; i++) zoomBy(view, 0.4, false)
assert.deepEqual(view, { zoom: farthest, reach: 0 })
// With one, it goes on up, and comes back the way it went.
zoomBy(view, 0.4, true)
assert(view.zoom === farthest && view.reach > 0 && view.reach < 0.2)
for (let i = 0; i < 40; i++) zoomBy(view, 0.4, true)
assert.deepEqual(view, { zoom: farthest, reach: 1 })
zoomBy(view, -0.4, true)
assert(view.reach < 1 && view.zoom === farthest)
for (let i = 0; i < 40; i++) zoomBy(view, -0.4, true)
assert.deepEqual(view, { zoom: nearest, reach: 0 })
// Leaving the style brings the camera down on the next step.
Object.assign(view, { zoom: farthest, reach: 0.6 })
zoomBy(view, -0.1, false)
assert.equal(view.reach, 0)

// The climb starts where the following camera stood and never drops.
const start = aerial(0, 6.4, 4.6, level)
assert.deepEqual([start.out, start.up, start.level], [6.4, 4.6, 0])
let last = start
for (let s = 0.02; s <= 1.0001; s += 0.02) {
  const a = aerial(s, 6.4, 4.6, level)
  assert(a.up >= last.up, 'the camera sank at ' + s)
  // Below the roofs it stays inside the reach the street had already
  // given it. A house beside Will is never between him and the lens.
  if (a.up < 20) assert(a.out <= 6.4 + 1e-9, 'the camera backed into a house at ' + s)
  last = a
}
assert(Math.abs(last.up - ceiling) < 1e-9)
// At the top the view leans a little back from straight down, more as the
// player tilts it, and never past straight down.
const top = (tilt) => Math.atan2(ceiling, aerial(1, 6.4, 4.6, tilt).out)
assert(top(level) > 1.35 && top(level) < 1.45)
assert(top(-0.7) < 0.9 && top(-0.7) > 0.8)
assert(top(1) <= 1.5 + 1e-9)
// The limits of the tilt match that lean, so a drag has no dead travel.
const [low, high] = tiltRange(styles.above, false, 1)
assert(Math.abs(top(high) - 1.5) < 1e-6 && Math.abs(top(low) - 0.85) < 0.02)
assert.deepEqual(tiltRange(styles.above, false, 0), [-0.185 - styles.above.tilt, styles.above.top - styles.above.tilt])

// The view turns towards the way Will walks, to the side he is going.
assert(turnRate(0.8, 2.14) > 0.3 && turnRate(-0.8, 2.14) < -0.3)
assert.equal(turnRate(0, 2.14), 0)
// Most when he walks across the picture, and faster at a run.
assert(turnRate(Math.PI / 2, 2.14) > turnRate(0.5, 2.14))
assert(turnRate(Math.PI / 2, 5.18) > turnRate(Math.PI / 2, 2.14))
assert(turnRate(Math.PI / 2, 5.18) < 1.3)
// Backing straight towards the camera turns nothing, and nor does a shuffle.
assert.equal(turnRate(Math.PI, 2.14), 0)
assert.equal(turnRate(2.9, 2.14), 0)
assert.equal(turnRate(1, 0.4), 0)

// A lane three metres wide, running north and south, is narrow however
// long it is. A market place is open.
const read = (blocked) => {
  const street = surroundings(blocked)
  let found = null
  for (let i = 0; i < 8; i++) {
    const answer = street.measure(0, 1.3, 0)
    assert.equal(answer === null, i < 7, 'an answer needs a full look round')
    found = answer
  }
  return found
}
assert(read((x) => Math.abs(x) > 1.5) < 0.02)
assert.equal(read(() => false), 1)
const square = read((x, y, z) => Math.abs(x) > 5 || Math.abs(z) > 5)
assert(square > 0.4 && square < 1)
// The style stands higher and farther back where there is room.
const lane = guidedFraming(0),
  market = guidedFraming(1)
assert(market.tilt > lane.tilt + 0.15 && market.back > lane.back + 0.3)
assert(lane.back < 1 && market.back * farthest < 8)

console.log('camera styles: ok')
