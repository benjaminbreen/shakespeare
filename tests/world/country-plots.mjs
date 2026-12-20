import assert from 'node:assert/strict'
import { countryLots } from '../../src/world/country-plots.js'
import { rectangle } from '../../src/world/atlas.js'

// Compare unvisited streets with the original renderer’s address register.
for (const [id, counts] of Object.entries({
  edge: [22,22,22], hamlet: [13,13,13], village: [10,9,10], helen: [41,41,41],
})) {
  for (const [i, seed] of [1593,1601,379].entries()) {
    const lots = countryLots(id, seed)
    assert.equal(lots.length, counts[i])
    assert.deepEqual(lots, countryLots(id, seed))
    for (const [n,N,e,E] of lots) assert(N > n && E > e)
  }
}
assert.deepEqual(countryLots('edge',1593)[0], rectangle('edge', -13.65, -5.75, -.82, 6.82))
// The last hamlet lot follows the random draws for the apple trees.
const dimensions = countryLots('hamlet',1593).at(-1)
assert(Math.abs(dimensions[3] - dimensions[2] - 5.76358938661637) < 1e-8)
console.log('Unvisited street footprints and seeded lot order passed')
