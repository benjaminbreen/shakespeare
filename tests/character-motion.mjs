// Check the moving surfaces on the shared player and street rig.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { roll } from '../src/people.js'
import { makePerson } from '../src/players.js'
import { mouthing } from '../src/players/speech.js'
import { drape } from '../src/players/drape.js'
import { kinds } from '../src/players/surface.js'
import { S } from '../src/settings.js'

const dt = 1 / 60
const a = new Vector3(),
  b = new Vector3()
function seams(actor, mesh) {
  const { position, skinIndex, surface } = mesh.geometry.attributes
  const pairs = []
  for (const { shoulder, elbow, wrist } of actor.limbs) {
    // Shoulder height includes the idle pose. Read the bind position
    // directly from the inverse matrix so breathing cannot shift the test.
    const row = (bone, joint, bare = false) => {
      const id = mesh.skeleton.bones.indexOf(bone)
      const y = -mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(joint)].elements[13]
      const result = []
      for (let i = 0; i < position.count; i++) {
        if (skinIndex.getX(i) !== id || Math.abs(position.getY(i) - y) > 1e-6) continue
        if (!bare || surface.getX(i) === kinds.skin) result.push(i)
      }
      return result
    }
    const match = (upper, lower) => {
      assert(upper.length >= 24)
      assert.equal(upper.length, lower.length)
      for (let i = 0; i < upper.length; i++) pairs.push([upper[i], lower[i]])
    }
    match(row(shoulder, elbow), row(elbow, elbow))
    const arm = row(elbow, wrist, true)
    if (arm.length) match(arm, row(wrist, wrist, true))
  }
  return pairs
}

function eyes(actor) {
  const attrs = actor.root.getObjectByName('Expression').children[0].geometry.attributes
  const { eyeRest, position, uv } = attrs
  for (const attr of Object.values(attrs)) assert(attr.array.every(Number.isFinite))
  const rest = eyeRest.array.slice()
  const lower = [], upper = []
  const centres = []
  for (let i = 0; i < eyeRest.count; i++) {
    if (eyeRest.getX(i) <= 4) continue
    if (eyeRest.getZ(i) === 0) centres.push(i)
    if (eyeRest.getW(i) === 0) lower.push(i)
    if (eyeRest.getW(i) === 1) upper.push(i)
  }
  const middle = centres.length / 2
  assert(middle > 3)
  const sight = []
  for (const gaze of [-0.8, 0, 0.8]) {
    actor.update(0.35, dt, 0, 'idle', 0, { reacting: true, gaze })
    const left = uv.getX(centres[0]),
      right = uv.getX(centres[middle])
    // Both pupils travel together. The default convergence is less
    // than a tenth of an iris radius between the two eyes.
    assert(Math.abs(left - right) < 0.1)
    sight.push(left + right)
  }
  assert(sight[0] > sight[1] && sight[1] > sight[2])
  // The inner corners remain fixed even while the iris turns.
  assert.deepEqual(eyeRest.array, rest)
  actor.update(0.4, dt, 0, 'idle', 0, { reacting: true, blink: 1 })
  // The entire arc must meet or the wet corners still show through.
  assert.equal(upper.length, lower.length)
  for (const [i, top] of upper.entries()) {
    const bottom = lower[i]
    assert(Math.abs(position.getX(top) - position.getX(bottom)) < 1e-5)
    assert(Math.abs(position.getY(top) - position.getY(bottom)) < 1e-5)
    assert(Math.abs(position.getZ(top) - position.getZ(bottom)) < 1e-5)
  }
}

const line = mouthing('Oh, I see.')
assert(line(0.19).round > 0)
assert(line(0.62).round < 0)
assert(line(3).done)
assert(line(0.19).round > 0)

for (const build of ['tailored', 'padded']) {
  S.figures.build = build
  S.figures.folds = build === 'tailored'
  for (const d of roll) {
    const actor = makePerson(d.kind, d.slot, d, build === 'tailored')
    const mesh = actor.root.getObjectByName('Costume')
    const pairs = seams(actor, mesh)
    eyes(actor)
    const state = { vx: 0, vz: 0 }
    for (let i = 0; i < 12; i++) {
      const phase = (i * Math.PI) / 6
      const t = 1 + dt * i
      actor.update(t, dt, 4.6, 'walk', phase)
      // Apply a pose after update, as a held prop or an oar would.
      for (const l of actor.limbs) {
        l.elbow.rotation.x = -1.15 * (1 + Math.sin(phase))
        l.wrist.rotation.y = l.d * Math.cos(phase)
      }
      drape(actor, state, dt)
      actor.root.updateMatrixWorld(true)
      for (const [i, j] of pairs) {
        mesh.getVertexPosition(i, a)
        mesh.getVertexPosition(j, b)
        assert(a.distanceTo(b) < 1e-5, d.name + ' open seam at ' + phase)
      }
    }
  }
}
console.log('Checked gaze, blinks, vowels and moving elbow and wrist seams on the full cast in both cuts.')
