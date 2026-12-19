import { housePlan } from '../../src/houses/plan.js'
import assert from 'node:assert/strict'

const h = housePlan()
h.room('parlour', 'Below', 0, 0, 6, 6)
h.room('bed', 'Above', 0, 0, 6, 6, 4.04, 8)
h.stair(3, 10, 0.04, 3, 6, 4.04, 1.5)
h.box(2, 3, 1, 1, 0, 2, 'furniture')
assert.equal(h.roomAt(2, 3).key, 'parlour')
assert.equal(h.permits(2, 3, 0.28), false)
assert.equal(h.roomAt(3, 8).floor, 2.04)
h.level = 4.04
assert.equal(h.roomAt(2, 3).key, 'bed')
assert(h.permits(2, 3, 0.28))
assert(!h.permits(-0.5, 3, 0.28))
const p = { x: 1, y: 1.6, z: 2 },
  q = { x: 5, y: 1.6, z: 2 }
const shut = { sight: false, sound: 'none' }
assert.deepEqual(h.perception(p, { ...p, y: 5.6 }), shut)
assert.deepEqual(h.perception(p, q), { sight: true, sound: 'clear' })
const cloth = h.box(3, 2, 0.04, 1.4, 0, 2.5, 'cloth')
for (const [a, b] of [
  [p, q],
  [q, p],
])
  assert.deepEqual(h.perception(a, b), { sight: false, sound: 'clear' })
const door = h.box(4, 2, 0.1, 1.4, 0, 2.2, 'door')
assert.deepEqual(h.perception(q, p), { sight: false, sound: 'muffled' })
door.off = true
cloth.off = true
assert(h.perception(p, q).sight)
h.box(3, 2, 0.4, 8)
assert.deepEqual(h.perception(p, q), shut)
console.log('Storeys, stairs, furniture, cloth, oak and masonry passed.')
