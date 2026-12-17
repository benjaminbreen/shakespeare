// Ids: every edition in the catalogue has one, and a study book that
// names an edition names one that exists.
import assert from 'node:assert/strict'
import { register, lookup, known, every, forget, idOf } from '../../src/world/registry.js'
import { byId } from '../../src/things/books.js'
import list from '../../src/things/booklist.js'
import { goods } from '../../src/writing/life/goods.js'

assert.equal(every('book').length, list.length)
assert.equal(new Set(list.map((b) => b.id)).size, list.length, 'catalogue ids are unique')
assert.equal(lookup('book:venus-and-adonis-1593').year, 1593)
assert.equal(byId('venus-and-adonis-1593').book, lookup('book:venus-and-adonis-1593'))

const linked = Object.entries(goods).filter(([, g]) => g.edition)
assert.ok(linked.length >= 3)
for (const [key, g] of linked) {
  assert.ok(known(g.edition), key + ' names an edition that is not in the catalogue: ' + g.edition)
  // The game is set in October 1593. Nothing later may be on sale.
  assert.ok(lookup(g.edition).year <= 1593, key + ' is too late')
}

const id = register('person', 'test/joan', { name: 'Joan' })
assert.equal(id, idOf('person', 'test/joan'))
assert.equal(lookup(id).name, 'Joan')
forget('person', (r) => r.name === 'Joan')
assert.equal(known(id), false)
assert.throws(() => register('Bad Kind', 'x', {}))
console.log('registry ok')
