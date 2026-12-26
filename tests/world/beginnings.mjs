// Run with node tests/world/beginnings.mjs. Where and when a new game begins:
// every start is a real spot, none comes twice running, all of them come up,
// and the hours are ones with people about.
import assert from 'node:assert/strict'
globalThis.location ??= new URL('http://localhost/')
globalThis.document ??= { body: { dataset: {} }, getElementById: () => null }
const { beginnings, pickBeginning, newGame, clearOf } = await import('../../src/game/beginnings.js')
const { waymarks } = await import('../../src/world/sites.js')

for (const [name, b] of Object.entries(beginnings))
  assert(b.stop === 'chamber' || b.place + '.' + b.stop === 'city.start' || waymarks.has(b.place + '.' + b.stop), name)

const seen = new Set()
let last = null
for (let i = 0; i < 400; i++) {
  const b = pickBeginning(Math.random, last)
  assert.notEqual(b.name, last)
  assert(b.minutes >= 6 * 60 && b.minutes <= 18 * 60, b.name + ' ' + b.minutes)
  seen.add((last = b.name))
}
assert.deepEqual([...seen].sort(), Object.keys(beginnings).sort())

const save = (empty, meta, ledger = null) => ({ empty, meta: () => meta, old: { get: () => ledger } })
assert.equal(newGame(save(true, null)), true, 'a first visit')
assert.equal(newGame(save(true, { adopted: ['writing'] })), true, 'a first visit, once the save has looked for older ones')
assert.equal(newGame(save(true, { fresh: true })), true, 'New game')
assert.equal(newGame(save(false, { fresh: true, place: 'bank' })), false, 'a game in play')
assert.equal(newGame(save(true, null, '{}')), false, 'an older ledger')
const stood = { x: 1, z: 0, speed: 0 }, passing = { x: 0, z: 1, speed: 1.2 }
assert.deepEqual(clearOf([passing], [0, 0], () => true), [0, 0], 'someone walking by')
const [cx, cz] = clearOf([stood, passing], [0, 0], (x) => x < 0)
assert(cx < 0 && Math.hypot(cx - 1, cz)   >= 5, 'clear of someone who stands there')
assert.equal(clearOf([stood], [0, 0], () => false), null)
console.log('Beginnings passed')
