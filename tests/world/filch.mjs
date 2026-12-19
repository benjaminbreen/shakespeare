// Check real joints at the instant of contact and while the item moves
// from the fingers to the satchel. The walking rig owns the next frame.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { makePerson } from '../../src/players.js'
import { filch, filchLook, keepsake, listenIn } from '../../src/play/filch.js'

const will = makePerson('will', 36)
const {
  root,
  limbs: [right, left],
} = will
root.position.set(-3.72, 2.65, 4.1)
const hand = () => right.wrist.localToWorld(new Vector3(0.024, -0.094, 0.003))
const step = 1 / 100
let time = 0
for (const [kind, variant, distance, level] of [
  ['book', 'box', 1.21, 0.97],
  ['letter', 'cloth', 0.61, 1.17],
  ['purse', 'lift', 0.79, 0.84],
  ['key', 'lift', 0.54, 0.95],
  ['ring', 'lift', 0.97, 0.93],
  ['silk', 'ground', 0.42, 0.03],
  ['letter', 'ground', 0.74, 0.03],
  ['purse', 'ground', 0.98, 0.14],
]) {
  const prop = keepsake(kind, 38)
  assert.equal(prop.children.length, 1)
  const { geometry } = prop.children[0]
  assert.ok(geometry.boundingBox.getCenter(new Vector3()).length() < 0.001)
  assert.ok(prop.userData.halfHeight > 0 && prop.userData.halfHeight < 0.1)
  for (const attribute of ['position', 'normal', 'color'])
    assert.ok(geometry.attributes[attribute].array.every(Number.isFinite))
  const twin = keepsake(kind, 38)
  assert.notEqual(prop, twin)
  assert.deepEqual(geometry.attributes.color.array, twin.children[0].geometry.attributes.color.array)
  root.rotation.y += 1.38
  const target = new Vector3(
    Math.sin(root.rotation.y) * distance,
    level,
    Math.cos(root.rotation.y) * distance,
  ).add(root.position)
  prop.position.copy(target)
  const path = target.clone()
  const socket =
    kind === 'purse' ? 0.05 : ['book', 'silk', 'letter'].includes(kind) && variant !== 'cloth' ? 0.018 : 0
  let last
  for (let i = 0; i <= 100; i++) {
    const q = i / 100
    time += step
    will.update(time, step, 0, 'idle', undefined, filchLook(q, variant))
    const toe = () => left.ankle.localToWorld(new Vector3(0, -0.079, 0.19))
    const planted = toe()
    // The wearer keeps walking after Will lifts the purse.
    if (kind === 'purse' && variant === 'lift') path.x = target.x + 0.6 * (q - 0.52)
    filch(will, path, prop, q, variant)
    const grip = hand()
    if (last) assert.ok(last.distanceTo(grip) < 0.115, kind + ' wrist jumped at ' + q)
    last = grip
    assert.ok(toe().distanceTo(planted) < 0.002, variant + ' supporting shoe slipped at ' + q)
    for (const { knee, elbow } of will.limbs) {
      assert.ok(knee.rotation.x >= 0 && knee.rotation.x < 2.7)
      assert.ok(elbow.rotation.x <= 0 && elbow.rotation.x > -Math.PI)
      assert.ok(knee.getWorldPosition(new Vector3()).y > root.position.y + 0.06)
    }
    if (q === 0.52) {
      assert.ok(prop.position.distanceTo(target) < 0.001)
      assert.ok(grip.distanceTo(target.clone().add(new Vector3(0, socket * will.height, 0))) < 0.005)
      if (variant === 'ground') assert.ok(will.hips.position.y < 0.53)
    }
    if (q >= 0.61 && q <= 0.89)
      assert.ok(Math.abs(grip.distanceTo(prop.position) - socket * will.height) < 0.001)
    if (q === 0.89) assert.ok(will.satchel.getWorldPosition(new Vector3()).distanceTo(prop.position) < 0.115)
    if (q >= 0.91) assert.equal(prop.visible, false)
  }
}

// A distraction can be thrown on the move. Preserve the leg solver.
for (let i = 0; i <= 100; i++) {
  time += step
  will.update(time, step, 1.05)
  const before = right.ankle.getWorldPosition(new Vector3())
  filch(will, null, null, i / 100, 'feint')
  assert.ok(right.ankle.getWorldPosition(new Vector3()).distanceTo(before) < 1e-6)
}
for (let i = 0; i <= 100; i++) {
  time += step
  will.update(time, step, 0)
  will.spine.rotation.x += 0.39
  will.hips.position.y -= 0.18
  listenIn(will, i / 100)
  if (i > 12 && i < 83)
    assert.ok(hand().distanceTo(will.head.localToWorld(new Vector3(-0.138, 0.039, -0.009))) < 0.02)
}
console.log(
  'Checked six keepsakes, planted feet, moving targets, finger contact, storage, listening and distractions.',
)
