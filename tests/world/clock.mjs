// node tests/world/clock.mjs
import assert from 'node:assert/strict'
import { makeClock, START, MORNING, EVENING, NIGHT, daylight, skyAt, periodAt, reading } from '../../src/world/clock.js'

// The first morning. London's sun on 1 October, Old Style.
const c = makeClock()
assert.equal(c.minutes, START)
assert.equal(c.day(), 0)
assert.equal(c.hour(), 9.5)
assert.equal(c.period(), MORNING)
assert.equal(reading(c), '9:30')
const first = daylight(0)
assert.ok(first.rise > 6.3 && first.rise < 6.8, 'sunrise near half past six')
assert.ok(first.set > 17.2 && first.set < 17.7, 'sunset near half past five')
const december = daylight(70)
assert.ok(december.set < 16.1 && december.rise > 7.9, 'short days by December')

// The three lights the street was painted for stay as they were.
assert.deepEqual(skyAt(9.5), { dusk: 0.12, moon: 0 })
assert.ok(Math.abs(skyAt(17).dusk - 0.94) < 0.05 && skyAt(17).moon === 0)
assert.deepEqual(skyAt(22), { dusk: 0, moon: 1 })
assert.deepEqual(skyAt(3), { dusk: 0, moon: 1 })
// The sky never jumps: step through a day a minute at a time.
let last = skyAt(0)
for (let m = 1; m < 1440; m++) {
  const now = skyAt(m / 60)
  assert.ok(Math.abs(now.dusk - last.dusk) < 0.03 && Math.abs(now.moon - last.moon) < 0.03, 'jump at ' + m)
  assert.ok(now.dusk >= 0 && now.dusk <= 0.95 && now.moon >= 0 && now.moon <= 1)
  last = now
}
assert.equal(periodAt(5.9), NIGHT)
assert.equal(periodAt(6), MORNING)
assert.equal(periodAt(16), EVENING)
assert.equal(periodAt(20), NIGHT)

// Walking: a day takes an hour of play. Fractions carry over.
const seen = []
c.watch((e) => seen.push(e.type))
assert.equal(c.pass(1), 0)
assert.equal(c.pass(1.5), 1)
assert.equal(c.minutes, START + 1)
// Half an hour of play is half a day: from 9:31 to 21:31, through both bells.
let walked = 0
for (let i = 0; i < 30 * 60 * 30; i++) walked += c.pass(1 / 30)
assert.ok(Math.abs(walked - 720) <= 1, 'an hour of play is a day')
assert.equal(c.day(), 0)
assert.deepEqual([...new Set(seen)], ['period'])
assert.equal(seen.filter((t) => t === 'period').length, 2)
assert.equal(c.period(), NIGHT)

// A committed action spends its minutes at once.
seen.length = 0
const d = makeClock({ minutes: 15 * 60 + 50 })
d.watch((e) => seen.push(e.type))
d.spend(20)
assert.equal(d.hour(), 16 + 1 / 6)
assert.equal(d.period(), EVENING)
assert.deepEqual(seen, ['spend', 'period'])
// Sleep runs to the next morning, never backwards.
assert.equal(d.until(6.5), 14 * 60 + 20)
assert.equal(d.day(), 1)
assert.equal(d.hour(), 6.5)
assert.equal(d.until(6.5), 1440)

// A hold shows one light without moving the calendar, and a spend ends it.
const h = makeClock()
h.hold(NIGHT)
assert.equal(h.period(), NIGHT)
assert.deepEqual(h.light(), { dusk: 0, moon: 1 })
assert.equal(h.minutes, START)
h.hold(4)
assert.equal(h.period(), EVENING)
h.spend(10)
assert.equal(h.held, null)
assert.equal(h.period(), MORNING)
h.hold(EVENING)
h.hold(null)
assert.equal(h.period(), MORNING)

// The ledger writes the same minutes. A stopped clock stays put while walking.
h.minutes = 2000
assert.equal(h.day(), 1)
h.dayLength = 0
assert.equal(h.pass(100), 0)
const copy = makeClock()
assert.ok(copy.restore(h.snapshot()))
assert.equal(copy.minutes, 2000)
assert.equal(copy.restore({ minutes: 'x' }), false)
// Walking does not carry the day past midnight. An action or sleep does.
{
  const c = makeClock({ minutes: 23 * 60 + 50, dayLength: 60 })
  let gone = 0
  for (let i = 0; i < 600; i++) gone += c.pass(1)
  assert.equal(gone, 9)
  assert.equal(c.minutes, 23 * 60 + 59)
  assert.equal(c.day(), 0)
  assert.equal(c.pass(60), 0)
  c.spend(10)
  assert.equal(c.day(), 1)
  assert.ok(c.pass(60) > 0, 'the next day runs again')
}
console.log('clock ok')
