import assert from 'node:assert/strict'
import { spatialCells, plotPoint } from '../../src/world/cells.js'
import { crossings } from '../../src/world/atlas.js'
import { toWorld } from '../../src/world/thames.js'

const grid = spatialCells(10)
const near = grid.viewer(3)
assert.equal(near(0, 0, 2).length, 0)
const southWest = grid.at(-.01, -.01), origin = grid.at(0, 0)
assert.equal(grid.at(-10, -10), southWest)
assert.equal(grid.at(9.999, 9.999), origin)
assert.equal(grid.count, 2)
assert.equal(grid.distance2(southWest, 3, 4), 25)
assert.equal(grid.distance2(origin, 3, 4), 0)
assert.deepEqual(near(0, 0, 2), [southWest, origin])
const next = grid.at(10, 0)
assert.deepEqual(near(5, 0, 2), [origin, next])
assert(near(8, 0, 2).includes(next))
const far = grid.at(40, 40)
assert(!near(8, 0, 2).includes(far))
assert(near(8, 0, 55).includes(far))
assert.deepEqual(near(45, 45, 2), [far])

// Check small steps across both axes. A cached search may include
// extra cells but may never miss an address within the requested radius.
const addresses = []
for (let i = -11; i <= 11; i++)
  for (let j = -8; j <= 8; j++) {
    const x = i * 6.2, z = j * 7.5
    addresses.push({ x, z, tile: grid.at(x, z) })
  }
for (let x = -75; x < 75; x += .5) {
  const z = 22 * Math.sin(x / 8)
  const tiles = near(x, z, 16)
  for (const a of addresses) if ((x - a.x) ** 2 + (z - a.z) ** 2 <= 16 ** 2)
    assert(tiles.includes(a.tile))
}

// A second viewer can preload a gate without moving the player's query.
const gate = grid.viewer()
const standing = near(45, 45, 2)
const original = standing.slice()
for (const { a, b, from, to } of crossings) {
  const tile = grid.at(...plotPoint(a, ...from))
  assert.equal(grid.at(...plotPoint(b, ...to)), tile)
  assert(gate(...plotPoint(b, ...to), 2).includes(tile))
}
assert.deepEqual(standing, original)
assert(near(45, 45, 2).includes(far))
assert.deepEqual(plotPoint('bank', 151.5, 7), toWorld(151.5, 7))
assert.deepEqual(plotPoint('city', -210, 8), [-210, 8])
console.log('Cell boundaries, viewer caches and approach coordinates passed')
