// Walk into the same loads from both sides. Use the fixed movement step
// so that recoil, control recovery, carry state and floor drag all apply.
import assert from 'node:assert/strict'
import { Group, Object3D, Vector3 } from 'three'
import { roll } from '../../src/people.js'
import { makePerson } from '../../src/players.js'
import { pose } from '../../src/lab/performance.js'
import { figure, tick } from '../../src/lab/encounter.js'
import { road } from '../../src/town/road.js'
import { agility } from '../../src/play/agility.js'
import { objectsFor } from '../../src/things/scene.js'
import { streetProps } from '../../src/play/props.js'

const still = () => {}
const cask = (r, h, z = 0) => ({ kind: 'barrel', x: 0, z, r, h, draw: still })
const small = cask(0.32, 0.84), large = cask(0.48, 1.03)
const crate = { ...cask(0.41, 0.71), kind: 'crate' }
const limits = { minX: -8, minZ: -20, maxX: 8, maxZ: 8 }
const sprint = 5.18
function street(cargo, { offset = 0, wall, goods = [], bounds = limits } = {}) {
  const will = figure(roll.find(p => p.kind === 'will'), 0, offset, 2, Math.PI)
  const sim = { clock: 0, elapsed: 0, people: [will], kick: 0, limits }
  const blocks = road(wall ? [{ x: -5, X: 5, z: wall - 0.03, Z: wall }] : [], false)
  const world = { sim, will, folk: [], road: blocks }
  const sounds = []
  const effect = (name) => sounds.push(name)
  const root = new Group()
  cargo.forEach((p, i) => objectsFor(root).add({ ...p, id: 'test/' + i }))
  const props = streetProps(root, world, {}, {}, effect, null, goods, { bounds })
  const { drive, jump } = agility(will, {}, effect, () => false)
  function step(speed, frames = 1) {
    for (let i = 0; i < frames; i++) {
      tick(sim, { x: 0, z: -speed, drive, impacts: props.impacts }, blocks)
      props.step()
    }
  }
  function hit(speed = sprint) {
    for (let i = 0; i < 100 && !will.motion.bump; i++) step(speed)
    assert(will.motion.bump, 'impact reached')
    return will.motion.bump
  }
  return { will, sounds, step, hit, jump, loads: sim.cargoAt(0, 0).slice(), props }
}

function brush(load, speed, offset = 0) {
  const s = street([load], { offset })
  const { force } = s.hit(speed)
  const p = s.loads[0]
  const after = s.will.vz
  s.step(0, 6)
  const lean = Math.hypot(p.leanX, p.leanZ)
  s.step(0, 150)
  assert.equal(p.active, false)
  assert.equal(p.leanZ, 0)
  assert(!s.will.motion.bump && !s.will.motion.push)
  assert.deepEqual(s.sounds, ['thud', load.kind === 'crate' ? 'crate' : 'cask'])
  return { force, after, lean, x: p.x, travel: -p.z, spin: p.yaw }
}
const walk = brush(large, 2.14), run = brush(large, sprint), light = brush(small, sprint)
assert(run.force > walk.force && run.travel > 2 * walk.travel && run.lean > walk.lean)
assert(run.force > light.force && light.travel > 1.7 * run.travel && run.after > light.after)
const left = brush(small, sprint, -0.24), right = brush(small, sprint, 0.24)
assert(left.x > 0.1 && right.x < -0.1 && left.spin * right.spin < 0)
assert(left.force < light.force && right.force < light.force)
const square = brush(crate, sprint, 0.24)
assert.equal(square.x, 0)
assert.equal(square.spin, 0)

const push = street([large])
push.hit()
push.step(sprint, 98)
assert(push.will.motion.push.weight === 1 && push.will.speed > 0.2 && push.will.speed < 1.8)
assert(push.props.impacts.screened({ x: 0, z: push.loads[0].z, y: 0.8 }))
assert(!push.props.impacts.screened({ x: 0, z: 0, y: 0.8 }))
push.step(0, 92)
assert(!push.will.motion.push && !push.loads[0].active)

// A line of casks with only 31 cm of space at the back.
const row = street([0, -0.78, -1.56].map(z => cask(0.39, 1, z)), { wall: -2.26 })
row.hit()
row.step(sprint, 180)
const [a, b, c] = row.loads
assert(a.z < -0.27 && b.z < -1.04 && c.z < -1.8)
assert(c.z >= -1.871 && b.z - c.z > 0.77 && a.z - b.z > 0.77)
assert(row.will.z - a.z > row.will.r + 0.38)
assert(row.sounds.filter(name => name === 'thud').length === 1)
assert(row.sounds.filter(name => name === 'cask').length <= 4)
row.step(0, 170)
assert(row.loads.every(p => !p.active))
const shore = street([small], { bounds: { ...limits, minZ: -0.72 } })
shore.step(sprint, 155)
assert(shore.loads[0].z >= -0.401)
const fixed = street([], { wall: -1 })
assert.equal(fixed.hit().kind, 'wall')
assert(fixed.will.vz > 0.6, 'Will recoils')
fixed.step(sprint, 155)
assert.deepEqual(fixed.sounds, ['thud'])
assert(fixed.will.speed < 0.01)
fixed.step(-2.14, 18)
assert(fixed.will.vz > 2, 'back off immediately')

for (const speed of [2.14, sprint]) {
  const s = street([], { goods: [['barrel', 0, 0], ['broom', 0.45, 0]] })
  s.hit(speed)
  s.step(0, 260)
  const [p, tool] = s.will.props.items
  assert(p.z < -0.14 && !p.active)
  assert.equal(p.rolling, speed === sprint)
  if (p.rolling) assert(!tool.lean)
}
const held = street([], { goods: [['barrel', 0, 0]] })
held.will.props.index = 0
held.will.z = 0.1
held.will.vz = -4
held.props.impacts.step()
assert(!held.will.motion.bump && !held.will.props.items[0].active)
const jump = street([small])
jump.step(sprint, 3)
jump.jump()
jump.step(sprint, 45)
assert(jump.will.z < -1 && jump.loads[0].z === 0 && !jump.will.motion.bump)

// Follow both palms as a free arm swings past a tall cask, then as
// Will puts both hands on it. The hands have to clear the upper hoop.
const actor = makePerson('will', 36)
for (const offset of [0, 0.1, 0.3, -0.3]) {
  const s = street([cask(0.46, 1.13)], { offset })
  const p = s.loads[0]
  const f = { actor, cargo: s.loads, shadow: new Object3D(), body: {}, soles: [{}, {}] }
  let braced = false
  for (let i = 0; i < 105; i++) {
    s.step(sprint)
    pose(f, s.will)
    for (const { wrist, d } of actor.limbs) {
      const hand = wrist.localToWorld(new Vector3(-0.015 * d, -0.06, 0))
      if (hand.y < p.h - 0.02) {
        const radius = p.r * (1 - 0.28 * Math.abs(hand.y / p.h - 0.5))
        assert(Math.hypot(hand.x - p.x - hand.y * p.leanX, hand.z - p.z - hand.y * p.leanZ) >= radius - 0.015)
      }
      if (!offset && s.will.motion.push?.weight === 1) {
        braced = true
        assert(Math.abs(hand.y - p.h) < 0.04)
      }
    }
  }
  if (!offset) assert(braced)
}
console.log('Weight, glancing blows, recoil, sustained push, pinned loads, tools and jump clearance passed.')
