import assert from 'node:assert/strict'
import { conversation } from '../../src/town/attention.js'
import { Object3D, Vector3 } from 'three'
import { roll } from '../../src/people.js'
import { makePerson } from '../../src/players.js'
import { courtPerson } from '../../src/houses/costumes.js'
import { makeRoom, reserved } from '../../src/houses/space.js'
import { faceVisitor, notice } from '../../src/players/attention.js'
import { road, walkTo } from '../../src/town/road.js'
import { DT, figure } from '../../src/lab/encounter.js'
import { pose, bookStack } from '../../src/lab/performance.js'

const profile = roll.find((d) => d.kind === 'will')
const will = makePerson(profile.kind, profile.slot, profile)
const guard = courtPerson('guard', 907, { armed: true, outdoor: true })
const at = guard.root.position
guard.at = [0, 0, 0, 0]
const p = will.root.position
const house = { level: 0, permits: () => true }
const goods = []
const game = {
  p, t: 0, place: { household: { people: [guard] } },
  town: { props: { impacts: { nearby: () => goods } } },
}
function step(dt, near = true) {
  game.t += dt
  makeRoom(guard, house, game, near, dt)
  faceVisitor(guard, near ? will : null, 0, dt, false)
  guard.update(game.t, dt)
}
function hand() {
  return guard.limbs[1].wrist.getWorldPosition(new Vector3()).sub(at)
}
const reach = hand().x
for (const hz of [30, 120]) {
  p.set(0, 0, 0.54)
  for (let i = 0; i < hz * 2; i++) {
    step(1 / hz)
    assert(at.z >= -0.461 && at.z <= 0.001)
  }
  assert.equal(guard.adjustment, null)
  assert(p.z - at.z > 0.96)
  assert(hand().x > reach + 0.12)
  assert(guard.attention.pitch < 0)
  notice(will, guard, Math.PI, 0, at.z - p.z, 0, 1 / hz)
  assert(will.attention.pitch > 0)
  assert(reserved(guard, 0, 0.49, 0.27))
  assert(!reserved(guard, 0, 0.56, 0.27))
  assert(!reserved(guard, 0.46, 0.04, 0.27))
  p.z = 3
  for (let i = 0; i < hz * 2; i++) step(1 / hz, false)
  assert.equal(guard.attention, null)
  assert(Math.abs(at.z) < 0.001)
}
// Neither a wall nor a loose crate can be stepped through.
p.z = 0.6
house.permits = () => false
for (let i = 0; i < 100; i++) step(DT)
assert.equal(at.z, 0)
house.permits = () => true
goods.push({ x: 0, y: 0, z: -0.63, r: 0.32 })
for (let i = 0; i < 100; i++) step(DT)
assert.equal(at.z, 0)

// People at a stop take a single backward step and hold their heading.
// Story orders take priority, even if Will stays very close.
const visitor = { x: 0, z: 0.61, speed: 0 }
const s = { x: 0, z: 0, angle: 0, r: 0.28, speed: 0, vx: 0, vz: 0, look: 0, arrived: 0, stop: 1, action: 'idle' }
const sim = { people: [visitor, s] }
const street = road([], false)
function advance() {
  walkTo(s, 10, s, visitor, 1, sim, street)
  s.x += s.vx * DT
  s.z += s.vz * DT
}
s.zone = { open: () => false }
advance()
assert.equal(s.z, 0)
s.zone = null
for (let i = 0; i < 180; i++) advance()
assert(Math.abs(s.z + 0.34) < 0.003 && Math.abs(s.angle) < 0.003)
s.order = {}
advance()
assert(!s.gaveRoom)

// A familiar voice on the far side of a wall must not catch Will's eye.
const hero = { root: { position: {x:0, y:0, z:0}, visible: true }, profile: {slot: 2}, eyeHeight: 1.54 }
const other = { root: { position: {x:0, y:0, z:1}, visible: true }, profile: {slot: 3}, eyeHeight: 1.69 }
const figures = [{actor: hero}, {actor: other}]
const walker = { index: 0, x: 0, z: 0, speed: 0, angle: 0, neighbours: [{index:1}] }
const world = { will: walker, road: road([{x:-1, z:0.41, X:1, Z:0.59}], false) }
const attend = conversation(world, figures)
attend(figures[0], walker, 1, DT)
assert(!hero.attention)
world.road = street
for (let i = 0; i < 60; i++) attend(figures[0], walker, 2 + i * DT, DT)
assert.equal(hero.attention.other, other)
assert(hero.attention.weight > 0.99 && hero.attention.pitch > 0.15)
other.root.visible = false
for (let i = 0; i < 120; i++) attend(figures[0], walker, 3 + i * DT, DT)
assert(!hero.attention)

// Kit checks the books while waiting. When Will approaches he should
// break off the glance and keep his attention on Will.
const kit = roll.find((d) => d.name === 'Kit')
const actor = makePerson(kit.kind, kit.slot, kit)
const state = figure(kit, 1, 0, 0, 0)
const f = { actor, books: bookStack(), body: {}, shadow: new Object3D(), soles: [{}, {}] }
actor.spine.add(f.books)
for (let i = 0; i < 720 && actor.head.rotation.x < 0.31; i++) {
  state.clock += DT
  pose(f, state)
}
assert(actor.head.rotation.x >= 0.31)
for (let i = 0; i < 180; i++) {
  state.clock += DT
  notice(actor, will, 0, 0.62, 1.1, 0, DT)
  pose(f, state)
  if (i > 35) assert(actor.head.rotation.x < 0.2 && actor.head.rotation.y > 0.12)
}
console.log('Eye lines, books, walls, post clearance, halberd and street spacing passed.')
