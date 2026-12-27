import { community } from '../src/cheap/clock.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { roll } from '../src/people.js'
import { distance } from '../src/cheap/course.js'
const solids = JSON.parse(readFileSync('review/cheap-map.json'))
function run(seed, length) {
  const none = () => {}
  const lines = new Set(),
    events = new Set()
  const game = community({
    player: roll[2],
    seed,
    solids,
    memories: {},
    effect: (k) => events.add(k),
    hit: none,
    hear: (s, q) => lines.add(q.line),
    announce: none,
    record: none,
  })
  game.warp(2.64, 13.02, 3.22)
  const stays = {},
    trips = {},
    entered = new Set()
  const inputs = { x: 0, z: 0 }
  let found = false,
    blocked = 0,
    range = 0,
    stuck = new Map()
  for (let i = 0; i < length * 60; i++) {
    game.step(inputs)
    if (i === 60 * 19) game.whistle()
    if (i > 60 * 19 && i < 60 * 29 && distance(game.dog, game.score.thief) < 1.04) found = true
    if (i === 60 * 38) game.sim.byName.Ned.memory.news = 1
    if (i % 15) continue
    game.caption()
    for (const s of game.folk) {
      assert(isFinite(s.x + s.z + s.angle))
      // At home until the afternoon.
      if (s.away) continue
      if ((s.x < -8.9 && Math.abs(s.z - 5.05) < 3.4) || (s.x > 8.9 && Math.abs(s.z + 1.7) < 3.4))
        entered.add(s.name)
      const a = stays[s.name]
      const step = s.stop
      if (!a || step !== a.step) {
        stays[s.name] = { i, step }
        trips[s.name] = (trips[s.name] || 0) + 1
      } else if (i - a.i > 60 * 60 && !s.busy && s.stops.length > 1) {
        stuck.set(s.name, [s.x.toFixed(1), s.z.toFixed(1), s.stops[s.stop].x, s.stops[s.stop].z])
      }
      if (!game.road.clear(s, 0.12)) blocked++
    }
    if (game.active()) range = maxRange(range, distance(game.score.thief, game.will))
  }
  console.log(
    seed,
    'seconds',
    length,
    'lines',
    lines.size,
    'events',
    [...events],
    'Patch found',
    found,
    'relay',
    game.folk.filter((s) => s.memory.news).length,
    'blocked',
    blocked,
    'chase span',
    range.toFixed(1),
  )
  console.log('stuck', Object.fromEntries(stuck), 'shop visitors', [...entered])
  if (process.argv.includes('audit')) console.log([...lines].join(' / '), 'routes', trips)
  assert.equal(stuck.size, 0)
  assert.equal(blocked, 0)
  assert(found && range > 18)
  if (length >= 300) {
    assert(entered.has('Tom') && entered.has('Agnes'))
    assert(game.folk.filter((s) => s.memory.news).length > 5)
  }
  // Chase from the starting spot using only the game's normal running speed.
  const previous = game.score.thief
  function runTo(target) {
    const p = game.will
    p.route = null
    for (let i = 0; i < 60 * 51; i++) {
      if (distance(p, target) < 1.6 && game.road.line(p, target, 0.024)) return true
      const q = game.road.next(p, target, game.sim.clock)
      const speed = 4.28 / Math.max(0.04, distance(p, q))
      game.step({ x: (q.x - p.x) * speed, z: (q.z - p.z) * speed })
    }
    return false
  }
  game.whistle()
  assert(runTo(previous), 'Reach the runner on foot')
  game.resolve()
  assert(runTo(game.sim.byName.James), 'Reach the clerk on foot')
  game.finish()
  assert.equal(game.score.stage, 'done')
  game.again()
  assert.notEqual(game.score.thief, previous)
  game.day(2)
  // Seven of the market are out at night. The hill's people are counted in continuity.mjs.
  assert.equal(game.folk.filter((s) => !s.away && !s.zone).length, 7)
  assert(!game.layout.some((b) => b.booth))
  game.day(0)
  assert.equal(game.layout.filter((b) => b.booth).length, 5)
  return { found, blocked, range }
}
function maxRange(a, b) {
  return Math.max(a, b)
}
run(1593, 300)
for (const seed of [1742, 1592, 27023, 1826, 803]) run(seed, 41)
