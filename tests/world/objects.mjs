// Static scenery never enters this registry. A large number of sleeping
// props must not increase the number visited by a local collision check.
import assert from 'node:assert/strict'
import { Group } from 'three'
import { objectsFor } from '../../src/things/scene.js'
import { objectField } from '../../src/things/field.js'
import { objectMemory } from '../../src/things/memory.js'
import { transfers } from '../../src/things/transfers.js'
import { makeSave, memoryStore } from '../../src/world/save.js'
import { road } from '../../src/town/road.js'
import { streetProps } from '../../src/play/props.js'

const bounds = { minX: -100, minZ: -100, maxX: 5000, maxZ: 5000 }
const noop = () => {}
const scene = objectsFor(new Group())
const chair = { id: 'shop/seat', kind: 'stool', r: 0.27, h: 0.46, x: 0, z: 0, draw: noop }
const release = scene.add(chair)
assert.throws(() => scene.add(chair))
assert.throws(() => scene.add({ ...chair, id: 'bad', kind: 'unknown' }))
const part = makeSave(memoryStore()).section('objects')
const memory = objectMemory('city', 4, part)
const grid = objectField(scene, bounds, memory)
for (let i = 1; i <= 5000; i++) {
  scene.add({ ...chair, id: 'distant/' + i, x: 10 + i % 100 * 5, z: 10 + Math.floor(i / 100) * 5 })
}
const load = grid.byId.get(chair.id)
assert.deepEqual(grid.nearby(0, 0), [load])
assert.equal(grid.active.size, 0)
grid.wake(load)
grid.wake(load)
assert.equal(grid.active.size, 1)
load.x = -4.991
load.yaw = 0.5
grid.update(load)
assert.equal(grid.nearby(0, 0).length, 0)
assert.deepEqual(grid.nearby(-6, 0), [load])
// Leave while the stool is still sliding. Rebuilding a room should
// restore a single object at the saved point and discard the old mesh.
release()
assert.equal(grid.active.size, 0)
assert.equal(grid.nearby(-5, 0).length, 0)
let placement
const remove = scene.add({ ...chair, draw: (...args) => { placement = args } })
release()
assert.deepEqual(placement, [-4.991, 0, 0, 0, 0.5])
assert.equal(grid.nearby(-5, 0).length, 1)
remove()
grid.remember()
assert.equal(Object.keys(part.read('city-4')).length, 1)
grid.unbind()

const seed = 9593
const invalid = { read: () => ({ damaged: true }), newer: () => false }
assert.equal(transfers({}, seed, invalid).moved.size, 0)
const stand = [['barrel', 0, 0]]
function loadStreet(placeId, actor = {}, extra = {}) {
  const will = { x: 0, z: 1, angle: Math.PI, r: 0.28, d: { height: 174 }, vx: 0, vz: 0, mass: 1 }
  const sim = { clock: 1, people: [will], limits: bounds }
  const root = new Group()
  const world = { sim, will, road: road([], false), folk: [] }
  const props = streetProps(root, world, actor, { heading: () => 0, say: noop }, noop, null,
    placeId === 'edge' ? stand : [], { root, placeId, seed, memory: objectMemory(placeId, seed, part), ...extra })
  return { world, props, root, will }
}
// A stationary walker can displace a resting cask and let it sleep
// again in one step. The mesh and the collision body should agree.
const still = loadStreet('edge', {})
const cask = still.will.props.items[0]
const walker = { x: 0.31, z: 0, oldZ: 0, vx: 0, vz: 0, d: { height: 174 }, r: 0.26 }
still.world.folk.push(walker)
still.world.sim.byZ = [walker]
still.props.step()
assert(!cask.active && cask.x < -0.1)
assert.equal(still.props.debug().items[0].x, cask.x)

// The town may use very broad limits for walkers. A barrel can roll
// down an adjoining pier, but cannot leave the quay beside the pier.
for (const x of [0, 2]) {
  const quay = loadStreet('edge', {}, {
    bounds: { ...bounds, minZ: -1 },
    beyond: (x, z, r) => Math.abs(x - 2) <= 0.8 - r && z >= -3 + r,
  })
  const p = quay.will.props.items[0]
  Object.assign(p, { x, active: true, rolling: true, vz: -6 })
  let furthest = 0
  for (let i = 0; i < 60; i++) {
    quay.props.step()
    furthest = Math.min(furthest, p.z)
  }
  assert(x === 0 ? furthest > -0.77 && furthest < -0.65 : furthest > -2.77 && furthest < -2.65)
}

// Follow a barrel through a fresh player and a fresh destination scene.
const actor = {}
const start = loadStreet('edge', actor)
start.will.z = 0.4
start.will.vz = -2
start.props.impacts.step()
start.props.step()
start.props.remember()
const home = loadStreet('edge', actor)
assert(home.will.props.items[0].z < -0.05)
home.props.near()[1]()
const gate = { point: (x, z) => [x + 2, z + 4], angle: 0 }
const carried = home.props.depart(gate)
const end = loadStreet('helen', actor)
end.props.arrive(carried)
end.props.drop()
for (let i = 0; i < 120; i++) end.props.step()
home.props.remember()
end.props.remember()
const other = {}
assert.equal(loadStreet('edge', other).props.debug().items.length, 0)
const items = loadStreet('helen', other).props.debug().items
assert.equal(items.length, 1)
assert.equal(items[0].kind, 'barrel')
assert.equal(items[0].z, end.will.props.items[0].z)

// A stall returning in the morning displaces goods left in its footprint.
const shop = loadStreet('village')
objectsFor(shop.root).add({ ...chair, kind: 'crate' })
const box = () => shop.props.debug().cargo[0]
shop.props.impacts.strike('club', () => true)
assert(box().active)
shop.world.road = road([{ x: -1, X: 1, z: -1, Z: 0.2 }], false)
shop.props.impacts.layout()
shop.props.impacts.step()
assert(box().z >= 0.469)
console.log('5,000 sleeping objects, room rebuilds, morning stalls and a carried barrel across a save passed.')
