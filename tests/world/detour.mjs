// Recreate the cluster by the shop window in the wharf. The graph
// knows only the building. The crate and casks can be moved after the
// pedestrians have started their rounds.
import assert from 'node:assert/strict'
import { population } from '../../src/town/population.js'
import { road } from '../../src/town/road.js'
import { roll } from '../../src/people.js'
import { objectsFor } from '../../src/things/scene.js'
import { impacts } from '../../src/play/impacts.js'

const limits = { minX: -6, maxX: 6, minZ: -7, maxZ: 9 }
const still = () => {}
const stop = (x, z, seconds = 18, load) => ({ x, z, a: 0, action: 'work', seconds, load })
function street(solids, rounds) {
  const town = population({
    seed: 1593, player: roll[0], solids, bounds: limits,
    cast: rounds.map((stops, i) => ({
      id: 'worker/' + i, name: 'worker ' + i, profile: roll[i + 1], stops, pace: 1.17,
    })),
    // With no fixed corner posts the walkers must also find their way
    // around a small wall or a door closed after their route was set.
    zones: [{ id: 'street', road: boxes => road(boxes, { area: () => false }) }],
  })
  town.warp(5.5, -6, 0)
  town.will.props = { items: [], index: -1 }
  const scene = objectsFor({})
  const input = { x: 0, z: 0, impacts: impacts(town, { scene, bounds: limits }, still, still, still) }
  const add = (kind, x, z, r) => scene.add({ kind, x, z, r, id: [kind, x, z].join('/'), h: 1, draw: still })
  function tick() {
    town.step(input)
    for (const s of town.folk) {
      assert(town.road.clear(s, 0.12), 'entered a wall')
      assert(s.speed < 3, 'jumped past an obstruction')
    }
  }
  return { ...town, tick, add }
}

const quay = street([{ x: -5, X: -0.57, z: -2, Z: 7 }], [
  [stop(0.41, -5, 0), stop(0.41, 1.85)],
  [stop(-1, -4, 0.3), stop(1.6, 7)],
  [stop(-2, -5, 0.1), stop(2.01, 6.3)],
])
for (let i = 0; i < 60; i++) quay.tick()
quay.add('crate', 0, 0, 0.41)
quay.add('barrel', 0.15, 1.04, 0.482)
quay.add('barrel', 0.81, 0.258, 0.32)
for (let i = 0; i < 60 * 16; i++) quay.tick()
for (const s of quay.folk) {
  assert(s.stop === 1 && s.arrived, s.name + ' is still trying to walk around the stack')
  assert(s.z > 1 && s.speed < 0.05)
}

const yard = street([{ x: -1.3, X: 1.3, z: -0.2, Z: 0.2 }], [
  [stop(0, -3, 0), stop(0, 3)],
])
for (let i = 0; i < 60 * 12; i++) yard.tick()
assert(yard.folk[0].z > 2.65, 'did not get around an unexpected wall')

// Two walkers cross while two others meet at the same point. Those
// at work must settle instead of orbiting the shared mark.
const crossing = street([], [
  [stop(-3, 0, 0), stop(3, 0)],
  [stop(3, 0, 0), stop(-3, 0)],
  [stop(0, 0)],
  [stop(0, 3, 0), stop(0, 0)],
])
for (let i = 0; i < 60 * 10; i++) crossing.tick()
for (const s of crossing.folk) {
  assert(s.action === 'work' && s.speed < 0.02, s.name + ' failed to settle')
  assert(Math.hypot(s.x - s.stops.at(-1).x, s.z) < 1)
}

// Goods blocking the only passage. Let it clear after the walker has
// come to a stop. The same pedestrian should resume the original trip.
const lane = () => street([
  { x: -6, X: -0.65, z: -7, Z: 9 },
  { x: 0.65, X: 6, z: -7, Z: 9 },
], [[stop(0, -3, 0), stop(0, 3, 1, true), stop(0, -5)]])
const closed = lane(), open = closed.add('crate', 0, 0, 0.48)
for (let i = 0; i < 60 * 5; i++) closed.tick()
assert.equal(closed.folk[0].stop, 1)
assert(closed.folk[0].speed < 0.04)
open()
for (let i = 0; i < 60 * 7; i++) closed.tick()
assert(closed.folk[0].loaded, 'the delivery was missed after the passage opened')

const shut = lane()
shut.add('crate', 0, 0, 0.48)
for (let i = 0; i < 60 * 16; i++) shut.tick()
const worker = shut.folk[0]
assert(worker.stop === 2 && worker.arrived && !worker.loaded, 'a missed delivery changed the load or stranded the worker')
console.log('Three walkers cleared a stack, found a way past a wall and respected a blocked passage.')
