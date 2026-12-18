import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { roll, clone } from '../src/people.js'
import { community } from '../src/cheap/clock.js'
import { households } from '../src/cheap/households.js'
import { hillNames } from '../src/cheap/hill.js'
import { open } from '../src/south/plan.js'
import { createLifeWorld, services } from '../src/writing/life/world.js'
import { shops } from '../src/writing/life/goods.js'

const solids = JSON.parse(readFileSync('review/cheap-map.json'))
const none = () => {}
function street(wardrobe) {
  const game = community({
    seed: 1593,
    player: roll[2],
    wardrobe,
    memories: {},
    solids,
    hear: none,
    record: none,
    hit: none,
    effect: none,
    announce: none,
  })
  game.warp(2.64, 13.02, 3.22)
  return game
}
const edited = roll.map((d) => clone(d))
edited.find((d) => d.name === 'John').skin = '#8e532a'
const game = street(edited)
assert.equal(game.sim.byName.John.d.skin, '#8e532a')
// 19 households in the market and 6 on the way down to Paul's Wharf.
assert.equal(households.size, 25)
assert.equal(new Set(game.sim.people.map((p) => p.id)).size, 67)
for (const p of game.folk) {
  assert(p.resident.home.members.includes(p.id))
  assert(game.sim.byName[p.friend])
}
// Headless targeting exercises the real navigation map. In the browser
// actorFor resolves the streamed rig instead of the profile.
const markers = createLifeWorld({ scene: { add: none } })
const city = { world: game, actorFor: (s) => !s.away && s.d }
const counters = new Set()
for (const service of services) {
  const s = game.sim.byName[service.name]
  const sign = Math.sign(s.x)
  const p = { x: s.x - sign * 1.26, z: s.z }
  assert(game.road.clear(p, game.will.r), 'No approach to ' + service.id)
  markers.update({ city, p, yaw: (sign * Math.PI) / 2, hidden: true })
  const target = markers.near()
  assert.equal(target?.id, service.id)
  assert.equal(target.citizen, s)
  if (target.kind === 'shop') counters.add(target.id)
  if (service.with) assert.equal(target.partner?.citizen, game.sim.byName[service.with])
}
assert.deepEqual(counters, new Set(Object.keys(shops)))
markers.update({ city: null })
assert.equal(markers.near(), null)
assert(services.every(({ id }) => markers.at(id) === null))
markers.dispose()

const advance = (g, n) => {
  for (let i = 0; i < n; i++) g.step({ x: 0, z: 0 })
}
game.sim.byName.Ned.memory.news = 1
game.sim.byName.Peter.memory.sheet = { id: 'sheet.venus', status: 'carry' }
game.mediate('share')
advance(game, 1470)
game.whistle()
assert.equal(game.score.stage, 'chase')
const data = JSON.parse(JSON.stringify(game.snapshot()))
const copy = street(edited)
copy.restore(data)
assert.equal(copy.score.thief.id, game.score.thief.id)
assert.equal(copy.score.thief, copy.sim.byName[game.score.thief.name])
assert.equal(copy.sim.clock, game.sim.clock)
assert.equal(copy.row.decision, 'share')
assert.equal(copy.sim.byName.Peter.memory.sheet.status, 'carry')
assert.equal(copy.dog.follow, game.dog.follow)
assert.deepEqual(copy.snapshot(), data)
advance(copy, 73)
copy.resolve()
const next = street()
const withPurse = copy.snapshot()
delete withPurse.actors['citizen.elias']
for (const name of ['marco', 'matteo', 'walter', 'colette']) delete withPurse.actors['citizen.' + name]
// A save from before the hill had people: no hill actors and no zones.
for (const name of hillNames) delete withPurse.actors['citizen.' + name.toLowerCase()]
delete withPurse.zones
next.restore(withPurse)
assert.equal(next.score.stage, 'return')
assert.equal(next.sim.byName.Elias.id, 'citizen.elias')
for (const name of ['Marco', 'Matteo', 'Walter', 'Colette']) {
  const person = next.sim.byName[name]
  assert.equal(person.id, 'citizen.' + name.toLowerCase())
  for (const stop of person.stops) assert(next.road.clear(stop, person.r), name + ' has an obstructed stop')
}
// The hill's people start the old save on their own streets, at their stops.
for (const name of hillNames) {
  const person = next.sim.byName[name]
  assert.equal(person.zone.id, 'hill')
  assert(open(person.x, person.z, 0), name + ' starts off the streets of the hill')
  for (const stop of person.stops) assert(person.zone.road.clear(stop, person.r), name + ' has an obstructed stop')
}
next.finish()
assert.equal(next.score.stage, 'done')
next.day(2)
const midnight = street()
midnight.restore(next.snapshot())
assert.equal(midnight.period, 2)
// Seven in the market and three on the hill are out at night.
assert.equal(midnight.folk.filter((s) => !s.away).length, 10)
assert.equal(midnight.folk.filter((s) => !s.away && s.zone).length, 3)

// A save made on the hill brings its people back where they were, with
// the zone's own talk and random numbers.
const hill = street()
hill.warp(-237.5, -194, -1.57)
advance(hill, 60 * 90)
const onHill = hill.snapshot()
const back = street()
back.restore(JSON.parse(JSON.stringify(onHill)))
for (const name of hillNames) {
  const [a, b] = [hill.sim.byName[name], back.sim.byName[name]]
  assert(Math.hypot(a.x - b.x, a.z - b.z) < 0.05, name + ' moved in the save')
  assert.equal(a.stop, b.stop)
}
assert.deepEqual(back.snapshot(), onHill)
// Routes are not saved, so the two copies may part a little. Both keep on.
const stops = new Map([...hillNames].map((name) => [name, new Set()]))
for (let i = 0; i < 60 * 60; i++) {
  back.step({ x: 0, z: 0 })
  for (const name of hillNames) {
    const b = back.sim.byName[name]
    stops.get(name).add(b.stop)
    assert(open(b.x, b.z, 0), name + ' left the streets after the reload')
  }
}
for (const [name, seen] of stops) assert(seen.size > 1, name + ' stood still after the reload')
console.log(
  'Households, wardrobe, full round trip of saved state, pursuit, possession, settlement, new residents, the hill and night passed.',
)
