import assert from 'node:assert/strict'
import { cargoSites } from '../../src/places/street-cargo.js'
import { road } from '../../src/town/road.js'
import { lay, lift } from '../../src/world/ground.js'

const limits = { minX: -20, maxX: 20, minZ: -15, maxZ: 15 }
const booth = { x: -1.6, X: 1.6, z: -0.8, Z: 0.8, booth: true }
const front = {
  x: 15, z: 0, width: 7, a: 0, doorX: -2.45, doorWidth: 1.35, windowX: 0, lip: 1.4, trade: 'inn',
  at: (u, v) => [15 + u, v],
}
const district = {
  recipe: { start: [-10, -5], marker: [7, 8] },
  gates: [], people: [], roomAt: () => null, blocks: [booth],
  entries: { lots: [front] },
  rooms: [{ x: -15, z: 0, a: Math.PI, plot: [7.5, 7], key: 'farm' }],
}
const street = road(district.blocks, false)
const plan = (goods, folk) => cargoSites(district, street, limits, goods, folk)
for (let seed = 1; seed <= 100; seed++) {
  district.seed = seed
  const sites = plan()
  assert.deepEqual(plan(), sites)
  assert.equal(sites.length, 3)
  assert.equal(new Set(sites.map(p => p.id)).size, 3)
  for (const p of sites) {
    assert(street.clear(p, p.r))
    assert(Math.abs(p.x - (front.x + front.doorX)) > p.r + front.doorWidth / 2)
    assert(Math.abs(p.x - (front.x + front.windowX)) > p.r + 0.7)
  }
  const stall = sites.find(p => p.id === 'delivery/0/0')
  // Both ends occupied. Avoid a leaning tool on one side and a working
  // person on the other. A closed market keeps the same footprint.
  const goods = [['pike', stall.x, stall.z]]
  const folk = [{ stops: [{ x: -stall.x, z: -stall.z }] }]
  assert.equal(plan(goods, folk).length, 2)
}

// A further frontage opens onto a narrow street beyond the market.
// Its load must be able to slide without crossing the edge of the walk.
district.rooms.push({ x: 40, z: 0, a: 0, plot: [9, 7], key: 'inn' })
const open = (x, z, r) => x >= 30 + r && x <= 50 - r && z >= r && z <= 7 - r
district.stream = { open }
const load = plan().find(p => p.x > 20)
assert(load)
const { minX, maxX, minZ, maxZ } = load.bounds
for (const x of [minX + load.r, maxX - load.r])
  for (const z of [minZ + load.r, maxZ - load.r]) assert(open(x, z, load.r))
lay(district, {
  bounds: { x: 28, z: -1, X: 52, Z: 8 },
  at: (x, z) => ({ y: z * 0.14, weight: 1 }),
})
assert(!plan().some(p => p.x > 20), 'skip steep ground')
lift(district)
console.log('Delivery sites clear doors, shop windows, stalls and the edges of the road across 100 seeds.')
