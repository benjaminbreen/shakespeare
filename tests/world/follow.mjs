// Check the skinned attachment points, time response and shared gusts.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { courtPerson } from '../../src/houses/costumes.js'
import { roll } from '../../src/people.js'
import { makePerson } from '../../src/players.js'
import { drape } from '../../src/players/drape.js'
import { hang } from '../../src/players/satchel.js'
import { breeze, indoors, wind } from '../../src/world/air.js'

const d = roll.find((p) => p.kind === 'will')

// Compare the actual vertices with and without the flex. All other pose
// adjustments, including the motion of the bag and hat, stay the same.
function travel(actor, bone) {
  const mesh = actor.root.getObjectByName('Costume')
  const { skinIndex: index, skinWeight: weight } = mesh.geometry.attributes
  const k = mesh.skeleton.bones.indexOf(bone)
  assert(k >= 0 && mesh.skeleton.boneMatrices.length >= (k + 1) * 16)
  let tip = -1,
    root = -1,
    hi = -1,
    lo = 2
  for (let i = 0; i < index.count; i++) {
    const w = index.getX(i) === k ? weight.getX(i) : index.getY(i) === k ? weight.getY(i) : -1
    if (w < 0) continue
    if (w < lo) {
      lo = w
      root = i
    }
    if (w > hi) {
      hi = w
      tip = i
    }
  }
  assert(lo < 0.01 && hi > 0.99)
  const read = (i) => mesh.getVertexPosition(i, new Vector3())
  actor.root.updateMatrixWorld(true)
  const a = read(root),
    b = read(tip),
    rotation = bone.rotation.clone()
  bone.rotation.set(0, 0, 0)
  actor.root.updateMatrixWorld(true)
  assert(a.distanceTo(read(root)) < 0.0001, 'base moved at seam')
  const distance = b.distanceTo(read(tip))
  bone.rotation.copy(rotation)
  actor.root.updateMatrixWorld(true)
  return distance
}

function exercise(hz) {
  const will = makePerson(d.kind, d.slot, d)
  const guard = courtPerson('guard', 9, { variant: 4 })
  const [red, white] = guard.plumes
  const state = {}
  const dt = 1 / hz
  let clock = 0
  function advance(seconds, speed = 0, turn = 0) {
    const frames = Math.round(seconds * hz)
    for (let i = 0; i < frames; i++) {
      clock += dt
      for (const a of [will, guard]) {
        a.root.rotation.y += turn / frames
        a.update(clock, dt, speed, speed ? 'walk' : 'idle')
      }
      const yaw = will.root.rotation.y
      Object.assign(state, { clock, speed, vx: speed * Math.sin(yaw), vz: speed * Math.cos(yaw) })
      drape(will, state, dt)
      hang(will, dt, { ground: 0 })
    }
  }
  wind.value = indoors.value = 0
  for (const a of [will, guard]) {
    a.root.rotation.y = 0
    a.update(0, 0)
  }
  advance(0.6)
  const still = will.satchel.position.clone()
  advance(0.1, 4)
  const pen = travel(will, will.pen)
  assert(pen > 0.025 && pen < 0.13, 'quill trails the start')
  assert(will.satchel.position.distanceTo(still) > 0.004, 'the bag is left behind')
  assert(travel(will, will.limbs[0].lace) > 0.001, 'linen yields at the cuff')
  advance(0.3, 4)
  advance(0.3, 4, Math.PI / 2)
  const plume = travel(guard, red)
  assert(plume > 0.02 && plume < 0.12, 'plume follows a turn')
  assert(Math.abs(red.rotation.z - white.rotation.z) > 0.003, 'different shafts settle independently')
  advance(0.1)
  assert(will.pen.rotation.x > 0.03 && red.rotation.x > 0.08, 'tips carry forward after a stop')
  advance(1)
  assert(travel(guard, red) < 0.005 && travel(will, will.pen) < 0.008, 'motion settles')
  breeze.value = 1
  wind.value = 1.43
  advance(0.5)
  assert(will.air.x < 0 && will.air.z > 0 && state.cloth.sway.x < -0.01)
  assert(travel(guard, red) > 0.025 && travel(will, will.pen) > 0.015, 'same gust reaches both costumes')
  indoors.value = 1
  advance(1)
  assert(will.air.x === 0 && guard.air.headZ === 0)
  assert(travel(guard, red) < 0.005 && travel(will, will.pen) < 0.008)
  // Two people on opposite sides of a doorway. An explicit shelter state
  // belongs to that actor even when the view through the door is reversed.
  guard.sheltered = false
  advance(0.5)
  assert(guard.air.z > 0.5 && will.air.z === 0)
  assert(travel(guard, red) > 0.025 && travel(will, will.pen) < 0.008)
  guard.sheltered = true
  indoors.value = 0
  advance(1)
  assert(guard.air.z === 0 && will.air.z > 0.5)
  assert(travel(guard, red) < 0.005 && travel(will, will.pen) > 0.015)
  return { pen, plume }
}
const slow = exercise(30),
  fast = exercise(120)
assert(Math.abs(fast.pen - slow.pen) < 0.01)
assert(Math.abs(fast.plume - slow.plume) < 0.012)

// The same head in a strong gust and in shelter. Only loose locks move.
function hair(shelter) {
  wind.value = 1.43
  breeze.value = 1
  indoors.value = shelter
  const actor = makePerson(d.kind, d.slot, d)
  for (let i = 1; i <= 10; i++) actor.update(i / 30, 1 / 30)
  return actor.root.getObjectByName('Hair').children[0].geometry.attributes.position
}
const open = hair(0),
  inside = hair(1)
let moved = 0,
  furthest = 0
for (let i = 0; i < open.count; i++) {
  const dx = Math.abs(open.getX(i) - inside.getX(i))
  if (dx > 1e-5) moved++
  furthest = Math.max(dx, furthest)
}
assert(moved > 0 && moved < 0.8 * open.count)
assert(furthest > 0.008 && furthest < 0.035)
console.log('Quill, bag, plumes, lace and sheltered recovery passed at 30 and 120 Hz. Hair tips move in a gust.')
