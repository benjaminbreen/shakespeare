// Run with node tests/street-layout.mjs. No canvas or running game required.
import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { access, address, occupancy, strikes } from '../src/places/thresholds.js'
import { Frame } from '../src/places/craft.js'
import { makeLeaf } from '../src/places/leaf.js'

const signs = ['stationer', 'mercer', 'weaver', 'fish', 'inn', 'bakehouse', 'inn', 'goldsmith']
for (const [device, trade] of signs.entries()) assert.equal(occupancy({ trade: '' }, device), trade)
assert.equal(occupancy({ trade: 'stationer' }, 6), 'stationer')
assert.equal(occupancy({ district: 'village', trade: 'mercer' }, null), 'house')
assert.equal(occupancy({ trade: 'grocer' }, null), 'grocer')
assert.equal(occupancy({ trade: '' }, null), 'house')

const homes = { locked: 0, shut: 0, open: 0 }
for (let seed = 0; seed < 1000; seed++) {
  const plot = { seed, trade: 'house' }
  const home = address(plot)
  homes[access(home, 10)]++
  assert.deepEqual(address(plot), home)
  // Bolted at night, whatever the latch does by day.
  for (const hour of [4.9, 21, 23]) assert.equal(access(home, hour), 'locked')
  assert.equal(access({ ...home, unlatched: true }, 23), 'open')
}
assert(homes.locked > 450 && homes.locked < 550)
assert(homes.shut > 370 && homes.shut < 490)
assert(homes.open > 40 && homes.open < 110)

const sun = address({ seed: 4115496093, name: 'The Sun', trade: 'inn' })
assert.equal(sun.name, 'The Sun')
assert.equal(access(sun, 5.99), 'locked')
for (const hour of [6, 9.5, 18, 23.99]) assert.equal(access(sun, hour), 'open')
for (const trade of [...new Set(signs), 'grocer', 'fruit', 'cloth', 'potter']) {
  if (trade === 'inn') continue
  const opens = trade === 'bakehouse' ? 6 : 7
  const states = new Set()
  for (let seed = 0; seed < 100; seed++) {
    const shop = address({ trade, seed })
    assert.equal(access(shop, opens - 0.01), 'locked')
    states.add(access(shop, opens))
    assert.equal(access(shop, 17.99), shop.latch)
    shop.unlatched = true
    assert.equal(access(shop, 17.99), 'open')
    assert.equal(access(shop, 18), 'locked')
    shop.broken = true
    assert.equal(access(shop, 22), 'broken')
  }
  assert.deepEqual(states, new Set(['open', 'shut']))
}

const door = { ...sun, doorX: -2.24, doorWidth: 1.24, doorHeight: 2.223 }
const point = (dx, y, z) => ({ x: door.doorX + dx, y, z })
assert(strikes(door, point(-1, 1, 2), point(1, 1, -2), 0.05))
assert(strikes(door, point(0, 1, -1), point(0, 1, 1), 0.05))
assert(!strikes(door, point(1, 1, 2), point(1, 1, -2), 0.05))
assert(!strikes(door, point(0, 3, 2), point(0, 3, -2), 0.05))
assert(!strikes(door, point(0, 1, 2), point(0, 1, 0.7), 0.15))

// Keep the real mesh and hinge, omitting only the painted canvas textures.
mock.method(Frame.prototype, 'complete', function () { this.finish(this.g, {}) })
const leaf = makeLeaf(door), torn = makeLeaf({ ...door, broken: true })
mock.restoreAll()
function hits(group, x) {
  group.updateMatrixWorld()
  const ray = new Raycaster(new Vector3(x, 1.06, 1), new Vector3(0, 0, -1))
  return ray.intersectObject(group).length > 0
}
assert(hits(leaf, 1.18) && !hits(torn, 1.18))
assert(hits(leaf, 0.57) && hits(torn, 0.57))
leaf.rotation.y = Math.PI / 2
assert(!hits(leaf, 0.57))
console.log('Doors and opening hours passed. Private residences', homes)
