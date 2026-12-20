// Run with node tests/drape.mjs. Measure the stitched mesh after skinning.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { roll, redraw } from '../src/people.js'
import { makePerson } from '../src/players.js'
import { plantFeet } from '../src/players/footing.js'
import { drape, undrape } from '../src/players/drape.js'
import { outerMark } from '../src/players/layers.js'

const dt = 1 / 60
const point = new Vector3()
let lowest = Infinity,
  tail = 0,
  skirts = 0,
  bag = 0
const cast = roll.concat(roll.map((d, i) => redraw(d, 'all', 2223 + i)))
for (const d of cast) {
  const actor = makePerson(d.kind, d.slot, d)
  const mesh = actor.root.getObjectByName('Costume')
  const { position, normal, skinIndex, uv } = mesh.geometry.attributes
  const raw = position.array.slice(),
    norm = normal.array.slice()
  const idx = mesh.skeleton.bones.indexOf(actor.gown)
  const sewn = [],
    hem = []
  for (let k = 0; k < position.count; k++) {
    if (skinIndex.getX(k) !== idx) continue
    const depth = actor.hip - position.getY(k)
    // A short cloak swings from the shoulders, so only its neck is sewn.
    const cape = d.outer === 'cloak' && uv.getY(k) > outerMark - 0.5
    if (depth < -0.055 && !cape) sewn.push(k)
    if (depth > 0.77) hem.push(k)
  }
  const state = {}
  let start = 0
  for (let frame = 0; frame < 208; frame++) {
    const t = frame * dt,
      speed = frame < 14 || frame >= 62 ? 0 : 4.28
    actor.root.position.z += speed * dt
    actor.root.rotation.y = Math.PI * Math.max(0, Math.min(1, (frame - 62) / 21))
    const hit = Math.max(0, 1 - Math.abs(frame - 62) / 9)
    Object.assign(state, { vx: 0, vz: speed, speed, run: speed / 4.28, clock: t, hit })
    actor.update(t, dt, speed, 'idle', state.feet?.phase)
    plantFeet(actor, state, dt)
    drape(actor, state, dt)
    if (frame % 21 === 0) {
      assert(position.array.every(Number.isFinite), d.name + ' position')
      assert(normal.array.every(Number.isFinite), d.name + ' normal')
      for (const i of sewn)
        for (let j = 0; j < 3; j++) assert.equal(position.array[i * 3 + j], raw[i * 3 + j], d.name + ' waist')
    }
    if (hem.length) {
      actor.root.updateMatrixWorld(true)
      for (const i of hem) {
        point.fromBufferAttribute(position, i)
        mesh.applyBoneTransform(i, point)
        const h = point.y * actor.height
        lowest = Math.min(lowest, h)
        assert(h > -0.0005, d.name + ' hem below ground')
      }
      if (frame === 62) start = position.getZ(hem[0])
      if (frame === 73) tail = Math.max(tail, Math.abs(position.getZ(hem[0]) - start))
    }
    if (actor.satchel && frame >= 62) bag = Math.max(bag, Math.abs(state.cloth.bagBack.x))
  }
  if (hem.length) skirts++
  assert(Math.abs(state.cloth.spin.x) < 0.002, d.name + ' twist settled')
  assert(Math.abs(state.cloth.trail.x) < 0.002, d.name + ' hem settled')
  assert(Math.abs(state.cloth.capeZ.x) < 0.002, d.name + ' cloak settled')
  undrape(actor)
  assert(position.array.every((x, i) => x === raw[i]))
  assert(normal.array.every((x, i) => x === norm[i]))
}
assert(tail > 0.025 && bag > 0.08)
console.log({
  figures: cast.length,
  skirts,
  minClearanceMm: Math.round(1000 * lowest),
  stopAndTurnHemMm: Math.round(1000 * tail),
})
