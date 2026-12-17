// Run with node tests/stature.mjs. These are checks on the game's art
// direction and joint placement, not estimates of historical heights.
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { limits, recipe, redraw, roll } from '../src/people.js'
import { makePerson } from '../src/players.js'

const [shortest, tallest] = limits('height')
const range = roll.map((p) => p.height).sort((a, b) => a - b)
assert(range[2] < 153 && range.at(-2) >= 180)
assert(range[7] < 168)
assert(roll.some((p) => p.height < 160 && p.weight < -0.2))
assert(roll.some((p) => p.height < 160 && p.weight > 0.2))
assert(roll.some((p) => p.height > 180 && p.weight < -0.3))

function measure(d) {
  assert.deepEqual(recipe(d, true), d)
  const actor = makePerson(d.kind, d.slot, d)
  actor.root.updateMatrixWorld(true)
  const top = new Box3().setFromObject(actor.root.getObjectByName('Expression'), true)
  const height = d.height / 100
  assert(Math.abs(top.max.y - height) < 0.08, d.name + ' head near assigned height')
  const joint = actor.limbs[0].knee
  const { skeleton, geometry } = actor.root.getObjectByName('Costume')
  const { position, skinIndex } = geometry.attributes
  const side = skeleton.bones.indexOf(joint)
  const calf = new Box3()
  for (let k = 0; k < position.count; k++) {
    if (skinIndex.getX(k) === side) calf.expandByPoint(new Vector3().fromBufferAttribute(position, k))
  }
  const shape = {
    head: top.getSize(new Vector3()).x / height,
    shin: (actor.L * actor.height) / height,
    calf: (calf.getSize(new Vector3()).x * actor.height) / height,
    chest: (actor.limbs[1].shoulder.position.x * actor.height) / height,
  }
  for (let j = 0; j < 40; j++) {
    actor.update(0.1 * j, 0.1, 0, 'idle')
    // The leg that carries the weight stands flat. The other eases at the
    // knee and lets its heel rise a little, and never goes into the ground.
    const soles = actor.limbs.slice(0, 2).map(({ ankle }) => ankle.localToWorld(new Vector3(0, -0.079, 0.057)).y)
    assert(Math.abs(Math.min(...soles)) < 0.004, d.name + ' standing sole height ' + Math.min(...soles))
    assert(Math.max(...soles) < 0.026, d.name + ' resting sole height ' + Math.max(...soles))
  }
  return shape
}

for (const d of roll) measure(d)
for (const base of [roll[1], roll[2]]) {
  // Compare two heights at identical settings. A uniform scale alone
  // would produce equal ratios for all of these measurements.
  const a = measure({ ...base, height: shortest })
  const b = measure({ ...base, height: tallest })
  for (const key of ['head', 'calf', 'chest'])
    assert(a[key] > b[key], key + ' should vary relative to height')
  assert(a.shin < b.shin)
  const people = Array.from({ length: 2048 }, (_, i) => redraw(base, 'body', i + 1))
  for (const p of people) assert.deepEqual(recipe(p, true), p)
  const small = people.filter((p) => p.height < 155)
  assert(small.length > 100)
  assert(small.some((p) => p.weight < -0.33) && small.some((p) => p.weight > 0.33))
  assert(people.some((p) => p.height > 176 && p.weight < -0.33))
}
console.log('Cast and slider extremes checked, plus 4096 varied builds. Starting heights in cm', range)
