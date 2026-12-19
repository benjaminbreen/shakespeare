import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Batch } from '../../src/players/geometry.js'
import { kinds } from '../../src/players/surface.js'
import { authored } from '../../src/houses/roll.js'
import { courtPerson } from '../../src/houses/costumes.js'
import { crescent } from '../../src/houses/jewels.js'

// With the finger pointing left across the paper, the crescent's tips
// point towards the fingertip. In the wax they must open to the right.
function checkSeal(mesh, joint) {
  const wax = new Batch()
  crescent(wax, 0, 0, 0, 1, 0xffffff)
  const points = wax.bins.get('base').pos
  const { position, surface, skinIndex } = mesh.geometry.attributes
  const stone = []
  for (let i = 0; i < position.count; i++)
    if (skinIndex.getX(i) === joint && surface.getX(i) === kinds.metal)
      stone.push(
        new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.skeleton.boneInverses[joint]),
      )
  assert.equal(stone.length, (2 * points.length) / 3)
  for (let i = 0; i < points.length; i += 3)
    assert(Math.abs((stone[i / 3].y + 0.016) / 0.00635 + points[i]) < 0.001)
  assert(points[0] > 0)
}

function inspect(card, digits) {
  const actor = courtPerson(card.role, card.seed, card.details)
  const mesh = actor.root.getObjectByName('Costume')
  const { bones, boneInverses } = mesh.skeleton
  const a = mesh.geometry.attributes
  const pieces = new Map()
  for (let i = 0; i < a.position.count; i++) {
    if (a.surface.getX(i) !== kinds.metal + 0.25) continue
    const joint = a.skinIndex.getX(i)
    assert.equal(a.skinWeight.getX(i), 1)
    if (!pieces.has(joint)) pieces.set(joint, [])
    pieces.get(joint).push(i)
  }
  const rings = [...pieces.keys()].filter((j) => bones[j].name === 'Finger')
  assert.equal(rings.length, digits.length)
  for (const [hand, digit] of digits) {
    const finger = actor.limbs[hand].wrist.children.filter((n) => n.name === 'Finger')[digit]
    const joint = bones.indexOf(finger)
    if (card.details.seal) checkSeal(mesh, joint)
    const indices = pieces.get(joint)
    assert(indices?.length)
    const local = new Vector3()
    for (const i of indices) {
      local.fromBufferAttribute(a.position, i).applyMatrix4(boneInverses[joint])
      assert(local.y < 0 && local.y > finger.children[0].position.y)
      assert(Math.hypot(local.x, local.z) < 0.027)
    }
    // The bezel must stay on the same phalanx when the wearer closes
    // the hand around a letter, even with a moving wrist and shoulder.
    const sample = indices[indices.length - 1]
    const expected = new Vector3().copy(local)
    for (let step = 0; step < 12; step++) {
      actor.update(step / 10, 0.1, 0.9)
      actor.limbs[hand].grasp(step / 11, 1 - step / 11)
      actor.root.updateMatrixWorld(true)
      mesh.getVertexPosition(sample, local).applyMatrix4(mesh.matrixWorld)
      assert(finger.worldToLocal(local).distanceTo(expected) < 1e-6)
    }
  }
  return mesh.material
}
assert.equal(authored.kit.details.seal, 'crescent')
const rich = inspect(authored.kit, [[1, 0]])
assert.equal(
  inspect(authored.joyce, [
    [1, 0],
    [0, 2],
  ]),
  rich,
)
assert.equal(inspect(authored.bess, [[0, 2]]), rich)
const bare = inspect(authored.finch, [])
assert.notEqual(rich, bare)
assert.notEqual(rich.customProgramCacheKey(), bare.customProgramCacheKey())
console.log('Checked the clerk’s mirrored seal, finger fit through a grasp and the shared court material.')
