import assert from 'node:assert/strict'
import { axis, fall, open, patch, paulsHead as inn } from '../../src/south/plan.js'

const ground = (x, z) => patch.at(x, z).y
// Test both edges of the door with the same radius as the City pathfinder.
for (const dx of [-0.45, 0, 0.45]) {
  const x = inn.x + dx
  let last = ground(x, axis)
  for (let z = axis; z < inn.z + 2; z += 0.04) {
    assert(open(x, z, 0.39), 'The street and doorway must overlap')
    const y = ground(x, z)
    assert(Math.abs(y - last) < 0.002, 'A step at the sill')
    last = y
  }
}

// The slope continues along the street, but stops at the front wall.
for (let dx = -inn.width / 2 + 0.1; dx < inn.width / 2; dx += 0.2) {
  const x = inn.x + dx
  assert.equal(ground(x, axis), fall(x))
  for (let z = inn.z + 0.05; z < inn.z + inn.depth; z += 0.5) assert.equal(ground(x, z), fall(inn.x))
}
assert(!open(inn.x, inn.z + inn.depth + 0.1), 'The rear of the tavern ends the walk')
assert(!open(inn.x - 9, inn.z + 1), 'The next house stays closed')
console.log('Checked the slope, sill and level floor of the Paul’s Head.')
