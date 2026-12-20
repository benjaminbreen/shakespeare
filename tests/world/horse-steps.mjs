import assert from 'node:assert/strict'
import { Group } from 'three'
import { horse, horseKind, horseSteps } from '../../src/creatures/horse.js'
import { herd } from '../../src/creatures/rig.js'

function build(spec, limit) {
  const rig = herd(new Group(), spec.kind)
  const job = horseSteps(rig, rig.top, spec)
  let count = 0, step
  while (!(step = job.next()).done) {
    count++
    assert.ok(count <= limit, 'The road must finish preparing the team before the gate')
  }
  assert.equal(step.value.spec, spec)
  return { count, mesh: rig.bake(5) }
}

for (const kind of ['heavy', 'light', 'pony']) {
  const spec = horseKind(1593, kind)
  // A traveller can turn away from the gate while a body is half made.
  const scene = new Group()
  const partial = herd(scene, kind)
  const job = horseSteps(partial, partial.top, spec)
  for (let i = 0; i < 12; i++) assert.equal(job.next().done, false)
  job.return()
  assert.equal(scene.children.length, 0)

  const first = build(spec, 35)
  assert.ok(first.count > 12, 'An unfinished template entered the cache')
  const next = horseKind(550, kind)
  const warm = build(next, 2)
  assert.ok(warm.count > 0)
  const rig = herd(new Group(), kind)
  horse(rig, rig.top, next)
  const expected = rig.bake(5).geometry
  assert.deepEqual(warm.mesh.geometry.index.array, expected.index.array)
  for (const [name, attr] of Object.entries(expected.attributes))
    assert.deepEqual(warm.mesh.geometry.attributes[name].array, attr.array, kind + ' ' + name)
}
console.log('Horse preparation, cancellation, cached builds and seeded geometry passed.')
