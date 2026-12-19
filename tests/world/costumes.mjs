import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { Vector3 } from 'three'
import { courtPerson, cutCount } from '../../src/houses/costumes.js'
import { authored } from '../../src/houses/roll.js'

// Sample the shaft itself in the skinned mesh. A fixed rotation on the
// wrist alone can look fine at rest and swing the blade through the face.
function shaft(actor, mesh) {
  const i = mesh.skeleton.bones.indexOf(actor.limbs[1].wrist)
  const { position: p, skinIndex: s } = mesh.geometry.attributes
  let low = 0,
    high = 0
  for (let j = 0; j < p.count; j++)
    if (s.getX(j) === i) {
      if (p.getZ(j) < p.getZ(low)) low = j
      if (p.getZ(j) > p.getZ(high)) high = j
    }
  const long = p.getZ(high) - p.getZ(low) > 1.4
  assert.equal(long, actor.profile.armed)
  if (!long) return
  const a = new Vector3(),
    b = new Vector3()
  return () => {
    mesh.getVertexPosition(low, a).applyMatrix4(mesh.matrixWorld)
    mesh.getVertexPosition(high, b).applyMatrix4(mesh.matrixWorld)
    assert(a.y > 0, 'The heel of the halberd breaks the ground')
    assert(b.y < 2.24, 'The spike cannot pass under the doorway')
    assert(b.sub(a).normalize().y > 0.99, 'The shaft slipped during a turn')
  }
}

function walk(actor) {
  const mesh = actor.root.getObjectByName('Costume')
  const { geometry: g } = mesh
  const n = g.attributes.position.count
  for (const a of Object.values(g.attributes)) {
    assert.equal(a.count, n)
    assert(a.array.every(Number.isFinite))
  }
  assert(g.index.array.every((i) => i < n))
  const check = shaft(actor, mesh)
  const hem = mesh.skeleton.bones.indexOf(actor.gown)
  let drift = 0
  const origin = g.attributes.position.array.slice()
  for (let i = 1; i < 92; i++) {
    actor.root.rotation.y = 3 * Math.sin(i / 24)
    actor.update(i / 30, 1 / 30, i < 65 ? 1.3 : 0, i < 65 ? 'idle' : 'talk')
    actor.root.updateMatrixWorld(true)
    check?.()
    if (i === 45 && actor.gown)
      for (let j = 0; j < n; j++) {
        if (g.attributes.skinIndex.getX(j) !== hem) continue
        drift = Math.max(drift, Math.abs(origin[j * 3 + 2] - g.attributes.position.getZ(j)))
      }
  }
  if (actor.gown) assert(drift > 0.002)
  assert(g.attributes.position.array.every(Number.isFinite))
  for (const bone of mesh.skeleton.bones) assert(bone.matrixWorld.elements.every(Number.isFinite))
}

assert.equal(cutCount, 6)
for (const role of ['courtier', 'lady', 'guard', 'soldier', 'servant', 'maid']) {
  const cuts = new Set()
  for (let variant = 0; variant < cutCount; variant++) {
    const seed = 3173 + variant * 133
    const details = {
      variant,
      name: 'Tester',
      age: 37,
      height: 146 + (variant % 4) * 14,
      outdoor: variant >= 2 && variant < 5,
    }
    const person = courtPerson(role, seed, details)
    assert.equal(person.profile.variant, variant)
    assert.equal(person.profile.age, 37)
    assert.equal(person.profile.name, 'Tester')
    assert.equal(person.dress, role)
    assert.equal(person.profile.armed, ['guard', 'soldier'].includes(role))
    walk(person)
    // Compare cuts on a single wearer. Dyes alone should never count as
    // a different cut. Each adds or removes actual pieces of the garment.
    const same = courtPerson(role, 4103, { variant })
    const shape = same.root.getObjectByName('Costume').geometry.attributes.position.array
    cuts.add(createHash('sha256').update(shape).digest('hex'))
  }
  assert.equal(cuts.size, cutCount, role)
}
assert.equal(authored.kit.details.seal, 'crescent')
assert.equal(courtPerson('servant', authored.finch.seed, authored.finch.details).profile.hatColor, '#a02e20')

const guard = courtPerson('guard', 4801)
const dish = courtPerson('guard', 4801, { dinner: true })
walk(courtPerson('soldier', 4769))
assert.deepEqual(guard.profile.colors, dish.profile.colors)
assert.equal(guard.profile.height, dish.profile.height)
assert.equal(dish.profile.hat, 'none')
assert.equal(dish.profile.armed, false)
walk(dish)
console.log('Checked six household roles, six cuts each, halberd clearance and the change for dinner.')
