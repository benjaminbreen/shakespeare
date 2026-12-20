import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { bankFolk } from '../../src/places/bankside-folk.js'
import { makePerson } from '../../src/players.js'
import { streetProfile } from '../../src/town/folk.js'

const words = new Proxy({}, { get: (_, role) => [role, role] })
const { cast } = bankFolk(words)
const resident = cast.find((s) => s.id === 'bank.barge')
const original = structuredClone(resident.profile)
const profile = streetProfile(resident.profile, resident.job)
assert.ok(profile.streetDetail)
assert.deepEqual(resident.profile, original)
const actor = makePerson(profile.kind, profile.slot, profile, true)
const full = makePerson(profile.kind, profile.slot, { ...profile, streetDetail: false }, true)
const { root } = actor
assert.ok(root.isLOD)
const camera = new PerspectiveCamera(55, 1.6, 0.044, 410)
const mirror = camera.clone()
const scale = camera.projectionMatrix.elements[5] * root.scale.y

function view(lens, distance, far) {
  lens.position.set(0, 0.9, scale * distance)
  lens.updateMatrixWorld()
  root.update(lens)
  for (const { geometry, first, count } of root.patterns) {
    assert.equal(geometry.drawRange.start, far ? first : 0)
    assert.equal(geometry.drawRange.count, far ? count : first)
  }
}

// The reflection and the camera can see the same walker at different
// sizes. During a slow zoom each view should keep its own threshold.
view(camera, 2, false)
view(mirror, 5, true)
view(camera, 3, false)
view(mirror, 3, true)
view(camera, -5, true) // Behind the eye, still in the sun.
view(camera, 3, false)

// A face first seen in the mirror must regain the full expression
// and texture coordinates when the camera turns towards it.
for (const person of [actor, full])
  person.update(0.3, 1 / 60, 0, 'idle', 0, { reacting: true, smile: 0.76, blink: 0.29 })
view(mirror, 6, true)
view(camera, 1, false)
for (const name of ['Expression', 'Hair', 'Costume']) {
  const geometryOf = (person) => {
    const part = person.root.getObjectByName(name)
    return part.geometry || part.children[0].geometry
  }
  const a = geometryOf(actor), b = geometryOf(full)
  assert.deepEqual(a.index.array.subarray(0, a.drawRange.count), b.index.array)
  for (const key of ['position', 'uv', 'color', 'normal'])
    assert.deepEqual(a.attributes[key].array, b.attributes[key].array, name + ' ' + key)
}
console.log('Bankside detail, shadows, mirror changes and close-up geometry passed.')
