import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { roll, clone } from '../src/people.js'
import { community } from '../src/cheap/clock.js'
import { households } from '../src/cheap/households.js'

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
assert.equal(households.size, 16)
assert.equal(new Set(game.sim.people.map((p) => p.id)).size, 51)
for (const p of game.folk) {
  assert(p.resident.home.members.includes(p.id))
  assert(game.sim.byName[p.friend])
}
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
next.restore(withPurse)
assert.equal(next.score.stage, 'return')
assert.equal(next.sim.byName.Elias.id, 'citizen.elias')
next.finish()
assert.equal(next.score.stage, 'done')
next.day(2)
const midnight = street()
midnight.restore(next.snapshot())
assert.equal(midnight.period, 2)
assert.equal(midnight.folk.filter((s) => !s.away).length, 7)
console.log(
  'Households, wardrobe, full round trip of saved state, pursuit, possession, settlement, new resident and night passed.',
)
