import assert from 'node:assert/strict'
import { Group } from 'three'
import { wind, indoors, breeze, gust, streetGust, stirAir, wakeUniforms } from '../../src/world/air.js'
import { Frame, wind as clock } from '../../src/places/craft.js'
import { sway } from '../../src/places/effects.js'
import { linen } from '../../src/places/line-cloth.js'
import { candleFlame } from '../../src/places/wicks.js'
import { houseMotes } from '../../src/places/motes.js'
import { S } from '../../src/settings.js'

assert.equal(wind, clock)
const samples = Array.from({ length: 720 }, (_, i) => gust(i / 60, -365, -155))
assert(Math.min(...samples) < 0.03 && Math.max(...samples) > 0.29)
for (const [i, f] of samples.entries()) {
  assert(f >= 0 && f <= 0.3)
  if (i) assert(Math.abs(samples[i - 1] - f) < 0.005)
}
breeze.value = 1
indoors.value = 1
assert.equal(gust(1.5, 0, 0), 0)
assert(streetGust(1.5, 0, 0) > 0.95)
const hinge = { x: 0, z: 0 }
const toward = sway(1.7, 0.3, hinge, { x: 0, z: 1 })
const away = sway(1.7, 0.3, hinge, { x: 0, z: -1 })
assert(toward - away > 0.2)
S.motion.signs = 0
assert.equal(sway(1.7, 0.3), 0)

// Nearby bodies only. Sorting the crowd must keep the player's slot.
const will = { x: 3, y: -12, z: 5, vx: 5, vz: 0 }
const walkers = [4, 5, 3, 2, 1].map(dx => ({ x: 3 + dx, z: 5, speed: 1, vx: 0, vz: 1 }))
walkers[4].away = true
const wakes = wakeUniforms.wakes.value
stirAir(will, will, walkers, 1 / 60)
assert.equal(wakes[2], 5)
assert.equal(wakeUniforms.wakeLevel.value, -12)
assert.deepEqual([wakes[4], wakes[8], wakes[12]], [5, 6, 7])
const root = new Group()
root.position.set(4, -12, 5)
const staff = [{ root }]
stirAir(will, will, [], 1 / 60, staff)
assert.equal(wakes[6], 0)
root.position.x += 1 / 60
stirAir(will, will, [], 1 / 60, staff)
assert.equal(wakes[6], 1)
root.position.y = -8
root.position.x += 1 / 60
stirAir(will, will, [], 1 / 60, staff)
assert.equal(wakes[6], 0)
stirAir(will, null, walkers, 1)
assert(wakes[2] < 0.001)

// Candle tips share a material with rigid lanterns. The root of a rotated
// candle must still have zero flex and the tip must retain its true height.
const frame = new Frame(root)
frame.box(0, 1, 0, 0.1, 0.1, 0.1, 0xffffff, null, 'flame')
const uv = frame.bins.get('flame').uv, start = uv.length
frame.local(23, 4, 11, 1.8, () => candleFlame(frame, -0.25, 1.4, 0, 0.08))
assert(uv.slice(0, start).every(value => value >= 0))
const weights = uv.slice(start).filter((_, i) => i % 2)
assert(Math.min(...weights) < 1e-6 && Math.abs(Math.max(...weights) - 1) < 1e-6)

// A folded leaf beside a rotated shop should move as one piece.
frame.local(5, 0, -6, Math.PI / 2, () => {
  for (const side of [-1, 1]) {
    frame.face([0, 0, 0], [side, 0, 0], [side, 0, 2], [0, 0, 2], 0xe9b37c, 'scatter', [0, 1])
  }
})
assert.deepEqual(frame.bins.get('scatter').uv, Array(8).fill([6, -6]).flat())

// Pegs stay fixed and the cloth casts the same moving silhouette.
linen(frame, t => [t, 2, 0], 0, 1, 0.82, 0xb75536, 0x310c04, false)
const drop = frame.bins.get('bunting').uv.filter((_, i) => i % 2)
assert.equal(Math.min(...drop), 0)
assert.equal(Math.max(...drop), 0.82)
assert.equal(frame.accents.bunting.onBeforeCompile, frame.accents.bunting.windShadow.onBeforeCompile)

const field = {
  windows: [[0.5, 0.5, 0.5, 0.5, 0.5, 0.5]],
  map: { image: { width: 1, height: 1, depth: 1, data: [0, 208, 0, 255] } },
  origin: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
}
assert(houseMotes(field).geometry.attributes.position.count > 0)
field.map.image.data[1] = 0
assert.equal(houseMotes(field).geometry.attributes.position.count, 0)
console.log('Gusts, moving bodies, candle tips, linen and window light passed.')
