import assert from 'node:assert/strict'
import { DataTexture, Group, Vector3 } from 'three'
import { makePerson } from '../../src/players.js'
import { contact } from '../../src/inn.js'
import { agility, actionPose } from '../../src/play/agility.js'
import { yardDecks } from '../../src/play/route.js'
import { vitality } from '../../src/world/vitality.js'

globalThis.location = { search: '' }
contact.tex = new DataTexture()
const { duel } = await import('../../src/play/dagger.js')
const root = new Group(),
  will = makePerson('will', 36)
const p = will.root.position,
  s = { speed: 0, vx: 0, vz: 0, angle: 0 }
const g = { p, walker: s, moving: 0 }
const course = agility(
  s,
  false,
  () => {},
  () => false,
)
course.setCourse({ decks: yardDecks, roll: true })
let losses = 0,
  now = 0
const fight = duel({ root, will, caught: () => losses++, say: () => {} })
const { debug } = fight
const dagger = fight.actor.root.getObjectByName('Watchman’s dagger')
const steel = dagger.children[0].geometry
steel.computeBoundingBox()
const size = steel.boundingBox.getSize(new Vector3())
assert.ok(size.x < 0.06 && size.y < 0.27 && size.z > 0.5 && size.z < 0.6)
let state
function set(x, z, y = 0, quiet = false) {
  fight.reset()
  course.reset()
  p.set(x, y, z)
  Object.assign(s, { x, y, z, speed: 0, vx: 0, vz: 0, angle: 0 })
  state = { hidden: false, quiet }
}
function tick(dt = 1 / 60) {
  const steps = Math.ceil(dt / 0.017)
  for (let i = 0; i < steps; i++) {
    course.drive(0, 0, 10, dt / steps)
    s.x += (s.vx * dt) / steps
    s.z += (s.vz * dt) / steps
  }
  p.set(s.x, s.y, s.z)
  now += dt
  s.speed = g.moving = Math.hypot(s.vx, s.vz)
  will.update(now, dt, g.moving)
  actionPose(will, s)
  fight.update(dt, g, state)
  vitality.tick(dt)
  const a = debug()
  assert.ok(Math.abs(a.x) <= 4.65 && a.z >= -13 && a.z <= -8.5)
  assert.ok(a.meter >= 0 && a.meter <= 1)
  return a
}
const press = (letter) => fight.key('Key' + letter, g, state)
function until(check, limit = 3) {
  for (let i = 0; i < limit * 60; i++) if (check(tick())) return
  assert.fail(JSON.stringify(debug()))
}
set(-4.65, -10.5, 0, true)
assert.ok(press('Q'))
assert.equal(debug().move, 'seize')
until((a) => a.phase === 'down')
assert.equal(debug().guardPoints, 0)
assert.equal(fight.danger, false)
assert.equal(fight.free(debug().x, debug().z, 0.28), true)
until(() => !fight.locked)
for (let i = 0; i < 8; i++) tick(0.065)
assert.ok(Math.abs(dagger.getWorldPosition(new Vector3()).y - 0.036) < 0.01)
for (let i = 0; i < 350; i++) tick(0.065)
assert.equal(debug().phase, 'down')
until((a) => a.phase === 'patrol')

set(-2.62, -10.5)
assert.ok(press('Q'))
until((a) => a.guardPoints === 2)
until(() => !fight.locked)
assert.ok(press('X'))
until((a) => a.phase === 'down')

set(-2.1, -10.5)
until((a) => a.phase === 'wind')
assert(vitality.fighting)
assert.equal(vitality.hp, 12)
assert.ok(press('C'))
until((a) => a.willPoints === 1)
assert.equal(vitality.hp, 10)
until((a) => a.phase === 'wind' && a.hint.includes('Parry now'))
assert.ok(dagger.children[1].visible)
assert.ok(press('C'))
until((a) => a.move === 'riposte')
until((a) => a.phase === 'down')
assert.equal(vitality.hp, 10)
assert.equal(losses, 0)

set(-2.1, -10.5)
until(() => losses > 0, 7)
assert.equal(losses, 1)
assert.equal(vitality.hp, 6)

// Use the real airborne integrator. A targeted fall off the awning must
// actually cross its edge and reach the guard before the strike can land.
for (const dt of [1 / 60, 0.065]) {
  set(0, -7, 2.15)
  until((a) => a.x > -0.3, 4)
  assert.ok(press('Q'))
  assert.ok(s.diving)
  let peak = 0
  for (let i = 0; i < 1 / dt; i++) {
    tick(dt)
    peak = Math.max(peak, p.y)
  }
  assert.ok(peak > 2.3)
  assert.equal(p.y, 0)
  assert.ok(p.z < -9)
  assert.equal(s.diving, false)
  assert.equal(debug().phase, 'down')
}

set(0, -5.6)
for (let i = 0; i < 210; i++) tick(0.065)
assert.equal(debug().notice, 0)
set(3.3, -12.61, 0, true)
state.hidden = true
for (let i = 0; i < 210; i++) tick(0.065)
assert.equal(debug().notice, 0)
assert.equal(press('Q'), false)
set(-1.6, -10.5)
until((a) => a.alert)
assert.ok(Math.hypot(p.x - debug().x, p.z - debug().z) > 0.59)
p.set(3.3, 0, -12.6)
s.x = p.x
s.z = p.z
state.quiet = state.hidden = true
until((a) => !a.alert)
assert.equal(debug().willPoints, 2)
assert.equal(losses, 1)
assert.equal(fight.option, '')

set(-2.68, -8.82)
s.angle = Math.PI
course.jump()
until(() => s.y > 0.55)
assert.equal(fight.option, 'dive')
assert.ok(press('Q'))
until((a) => a.phase === 'down')
assert.equal(s.diving, false)
const stone = { x: -1, y: 0, z: -12.1 }
assert.equal(fight.distract(stone), false)

// Reloading the same beat preserves an opening. Different beats still
// bring Ned across the centre at a height where Will can drop on him.
function walk(seed) {
  set(0, 7)
  fight.reset(seed)
  const path = []
  let crossing = 0
  for (let i = 0; i < 340; i++) {
    const a = tick(0.065)
    if (Math.abs(a.x) < 0.04) {
      crossing++
      assert.ok(Math.abs(a.z + 10.5) < 0.21)
    }
    if (i % 15 === 0) path.push([a.x, a.z, a.yaw])
    assert.equal(a.phase, 'patrol')
  }
  assert.ok(crossing >= 2)
  return path
}
const path = walk(1593)
assert.deepEqual(walk(1593), path)
assert.notDeepEqual(walk(1594), path)

// The watchman looks towards the noise first, then crouches to inspect
// it. Check the actual hand positions on the live rig.
set(0, 6)
assert.equal(fight.distract({ x: 0, y: 0, z: 9 }), false)
assert.equal(fight.distract(stone), true)
assert.equal(fight.distract({ x: 3, y: 0, z: -10 }), false)
const duration = debug().attention
const hand = (i) => fight.actor.limbs[i].wrist.getWorldPosition(new Vector3())
let closest = 2
for (let i = 0; i < 180; i++) {
  const a = tick()
  assert.ok(fight.distracted && !a.alert)
  if (i === 18) assert.ok(hand(1).y > 1.47)
  const tip = fight.actor.limbs[0].wrist.localToWorld(new Vector3(0.01, -0.125, 0.01))
  closest = Math.min(tip.distanceTo(stone), closest)
}
assert.ok(closest < 0.15)
assert.ok(fight.actor.root.position.distanceTo(stone) < 0.85)
until((a) => a.phase === 'patrol')
assert.ok(fight.distract(stone))
assert.ok(debug().attention < duration / 2)
until((a) => a.phase === 'patrol')
assert.equal(fight.distract(stone), false)

// Turning Ned away creates a real disarm opportunity.
set(-2.5, -10.5, 0, true)
assert.ok(fight.distract({ x: -4.6, y: 0, z: -11.2 }))
until((a) => a.option === 'seize')
assert.ok(press('Q'))
assert.equal(debug().move, 'seize')
until((a) => a.phase === 'down')

// An open approach still gets Will seen. Once Ned has lost sight of
// him he searches the last visible spot, then goes back on his rounds.
set(-2, -10.5)
assert.ok(fight.distract({ x: 0, y: 0, z: -10.5 }))
until((a) => a.alert)
assert.equal(fight.distracted, false)
assert.equal(fight.distract(stone), false)
p.set(3.3, 0, -12.6)
s.x = p.x
s.z = p.z
state.quiet = state.hidden = true
until((a) => a.phase === 'search')
assert.ok(debug().x < 0)
until((a) => a.phase === 'patrol')

// At the slowest supported frame rate the very first flash must still
// give a successful parry on every attack.
const attacks = new Set()
for (const seed of [0, 1, 2]) {
  set(0, -10.5)
  fight.reset(seed)
  for (let i = 0; i < 100; i++) {
    if (tick(0.065).hint.includes('Parry now')) break
  }
  assert.ok(dagger.children[1].visible)
  attacks.add(debug().style)
  assert.ok(press('C'))
  for (let i = 0; i < 10 && debug().move !== 'riposte'; i++) tick(0.065)
  assert.equal(debug().move, 'riposte')
  assert.equal(debug().willPoints, 2)
  until((a) => a.phase === 'down')
}
assert.equal(attacks.size, 3)
fight.dispose()
assert.equal(will.root.getObjectByName('Will’s dagger'), undefined)
console.log('Checked seeded patrols, distraction, search, cover, parry timing, capture and drop strikes.')
