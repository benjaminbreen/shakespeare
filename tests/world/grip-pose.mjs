// Follow the real bones along the same arcs and edges used for collision.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { makePerson } from '../../src/players.js'
import { agility, actionPose } from '../../src/play/agility.js'
import { yardDecks, yardRope } from '../../src/play/route.js'

const dt = 1 / 60
const actor = makePerson('will', 36)
const stage = yardDecks.find((deck) => deck.name === 'stage')
const front = stage.z + stage.d / 2
const s = { x: stage.x, y: 0, z: front + 0.34, angle: Math.PI, vx: 0, vz: 0, speed: 0 }
const moves = agility(
  s,
  false,
  () => {},
  () => false,
)
moves.setCourse({ scale: actor.height, decks: yardDecks, rope: yardRope, random: () => 0, vault: true })
let clock = 0
function step(x = 0) {
  clock += dt
  moves.drive(x, 0, 10, dt)
  actor.root.rotation.y = s.angle
  actor.root.position.set(s.x, s.y, s.z)
  actor.update(clock, dt, s.speed)
  actionPose(actor, s)
  actor.root.updateMatrixWorld(true)
  return actor.limbs.map(({ knee, elbow, wrist }) => {
    assert(knee.rotation.x >= 0 && knee.rotation.x < 2.7)
    assert(elbow.rotation.x <= 0 && elbow.rotation.x >= -Math.PI)
    return wrist.localToWorld(new Vector3(0, -0.069, 0))
  })
}

// A close vertical jump must not switch elbow directions halfway up.
moves.jump()
let hands = step()
assert.equal(s.motion.grip.kind, 'reach')
for (let i = 0; i < 60; i++) {
  const next = step()
  for (let j = 0; j < 2; j++) assert(next[j].distanceTo(hands[j]) < 0.3, 'continuous reach')
  hands = next
}
assert.equal(s.motion.grip.kind, 'hang')
for (let i = 0; i < 58; i++) {
  const next = step(i < 29 ? -1 : 1)
  assert(
    next.some(
      (p, j) =>
        Math.abs(p.y - stage.top) < 0.04 &&
        Math.abs(p.z - front) < 0.03 &&
        Math.abs(p.x - hands[j].x) < 0.004,
    ),
    'one hand stays fixed through every transfer',
  )
  hands = next
}
for (let i = 0; i < 28; i++) hands = step()
moves.jump()
for (let i = 0; i < 17; i++) {
  const next = step()
  for (let j = 0; j < 2; j++) assert(next[j].distanceTo(hands[j]) < 0.015, 'hands support the pull-up')
}
for (let i = 0; i < 30; i++) step()
assert.equal(s.y, stage.top)

// The crossbar moves in a vertical circle. Both hands follow it, even
// when the legs pump to reverse the swing.
s.x = stage.x
s.z = stage.z
moves.jump()
for (let i = 0; i < 60; i++) step()
for (let i = 0; i < 230; i++) {
  const next = step()
  const { kind, angle } = s.motion.grip
  assert.equal(kind, 'swing')
  const z = yardRope.z - yardRope.length * Math.sin(angle)
  const y = yardRope.y - yardRope.length * Math.cos(angle)
  for (const p of next) assert(Math.hypot(p.y - y, p.z - z) < 0.056, 'both palms wrap the bar')
}

// A reset during a tumble returns Will to the same standing posture,
// including the slight tilt over his supporting leg.
moves.reset()
actor.update(clock, dt, 0)
const upright = actor.hips.quaternion.clone()
assert(Math.abs(upright.w) > 0.998)
s.motion.grip = { kind: 'roll', side: 1, q: 0.42 }
actionPose(actor, s)
assert(actor.hips.quaternion.angleTo(upright) > 2.5)
moves.reset()
actor.update(clock + dt, dt, 0)
assert(actor.hips.quaternion.angleTo(upright) < 0.001)
console.log('Checked ledge handholds, shimmy transfers, pull-up, rope grips and roll recovery.')
