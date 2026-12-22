// Run with node tests/world/wet.mjs. Put Will in the river, bring him out,
// and follow the water: down his clothes, on to the ground and away.
import assert from 'node:assert/strict'
import { Group, Object3D, Vector3 } from 'three'
import { roll } from '../../src/people.js'
import { makePerson } from '../../src/players.js'
import { pose } from '../../src/lab/performance.js'
import { figure, DT } from '../../src/lab/encounter.js'
import { soak, soaked, air, dry } from '../../src/players/wet.js'
import { drips } from '../../src/play/drips.js'

const { max, hypot } = Math
const d = roll.find((p) => p.kind === 'will')
const actor = makePerson(d.kind, d.slot, d)
const other = makePerson('townsman', 3, roll.find((p) => p.kind !== 'will') || d)
const s = figure(d, 0, 0, 0, 0)
s.motion = {}
const f = { actor, shadow: new Object3D(), soles: [{}, {}], body: {} }
const scene = new Group(), slope = (x) => 0.04 * x
const water = drips(scene, slope)
const most = { drops: 0, spots: 0, prints: 0 }
let steps = 0, foot = 0
function go(seconds, { swims = false, rain = 0, speed = 0, body = true } = {}) {
  for (let i = 0; i < seconds / DT; i++) {
    s.clock += DT
    s.z += speed * DT
    s.speed = s.dz = s.vz = speed
    if (swims) s.motion.swim = { age: 1 }
    else delete s.motion.swim
    if (body) {
      pose(f, s)
      s.feet = f.body.feet
      actor.root.updateMatrixWorld()
    }
    const w = soak(actor, DT, { swims, rain, speed })
    water.step(DT, actor, s, w, { shake: f.body.shake, wring: f.body.wring, rain })
    if (speed && ++steps % 32 === 0) water.print({ x: s.x + (foot ^= 1) * 0.2, z: s.z, yaw: s.angle }, w)
    const now = water.debug()
    for (const k in most) most[k] = max(most[k], now[k])
  }
  return actor.wet
}

// Dry, he costs nothing and leaves nothing.
go(3)
assert.equal(actor.wet, null)
assert.deepEqual(water.debug(), { drops: 0, spots: 0, prints: 0 })
assert(!other.damp || other.damp.value.lengthSq() === 0, 'nobody else has water in his clothes')

// A second in the river wets him through, and nothing drips while he swims.
let w = go(1.2, { swims: true })
assert(w.cloth === 1 && w.hair === 1 && w.run === 1 && soaked(actor))
assert.equal(water.debug().drops, 0)

// Out of it the water pours, and lands on the slope he stands on.
go(1)
assert(water.debug().drops > 12, `it pours off him: ${water.debug().drops} drops`)
const lying = scene.getObjectByName('Damp spots'), at = new Vector3()
let furthest = 0
for (let i = 0; i < lying.count; i++) {
  at.setFromMatrixPosition({ elements: lying.instanceMatrix.array.subarray(16 * i, 16 * i + 16) })
  furthest = max(furthest, hypot(at.x - s.x, at.z - s.z))
  assert(Math.abs(at.y - slope(at.x)) < 0.012, 'a damp spot lies on the ground')
}
assert(lying.count > 5 && furthest < 1.1, `the damp is round his feet: ${furthest.toFixed(2)} m`)

// Standing, he shakes his head and then wrings out his doublet, once.
const seen = { shake: 0, wring: 0, both: 0, apart: 9 }
const a = new Vector3(), b = new Vector3()
for (let i = 0; i < 9 / DT; i++) {
  go(DT)
  seen.shake = max(seen.shake, f.body.shake)
  seen.wring = max(seen.wring, f.body.wring)
  if (f.body.wring > 0.9) {
    actor.limbs[0].wrist.getWorldPosition(a)
    actor.limbs[1].wrist.getWorldPosition(b)
    seen.apart = Math.min(seen.apart, a.distanceTo(b))
  }
}
assert(seen.shake > 0.8 && seen.wring > 0.8, 'he shakes himself and wrings out his doublet')
assert(seen.apart < 0.2, `his hands come together on the cloth: ${seen.apart.toFixed(2)} m apart`)
assert.equal(actor.wet.due, false)
assert(f.body.shake < 0.01 && f.body.wring < 0.01, 'and then he is done')

// Standing about in wet clothes he hugs himself: each wrist crosses to the
// other side of his chest.
const cold = { most: 0, across: 0 }
for (let i = 0; i < 12 / DT; i++) {
  go(DT)
  if (f.body.chill < 0.95) continue
  cold.most = f.body.chill
  actor.root.worldToLocal(actor.limbs[0].wrist.getWorldPosition(a))
  actor.root.worldToLocal(actor.limbs[1].wrist.getWorldPosition(b))
  cold.across = max(cold.across, (a.x - b.x) * actor.limbs[1].d)
}
assert(cold.most > 0.95 && cold.across > 0.12, `he hugs himself: ${JSON.stringify(cold)}`)

// Walking on he leaves prints. The dripping stops long before he is dry.
go(8, { speed: 1.4 })
assert(most.prints >= 8, `he leaves prints: ${most.prints}`)
assert(most.drops < 190 && most.spots < 150)
go(50, { body: false })
assert.equal(actor.wet.run, 0)
assert(actor.wet.cloth > 0.6, 'the wool is still wet a minute later')
assert.equal(water.debug().drops, 0)
let minutes = 1
while (actor.wet && minutes < 12) go(60, { body: false }), minutes++
assert(minutes >= 3 && minutes <= 7, `he is dry after ${minutes} minutes`)
assert.deepEqual(water.debug(), { drops: 0, spots: 0, prints: 0 }, 'and so is the ground')
assert.equal(actor.damp.value.x, 0)

// Moving off breaks the shaking short; he takes it up again later.
go(1, { swims: true })
go(3)
go(0.5, { speed: 1.4 })
assert(actor.wet.due)
go(8)
assert(!actor.wet.due)
dry(actor)

// Rain wets his shoulders and no more than half of him.
w = go(200, { rain: 1, body: false })
assert(w.sky === 1 && w.cloth <= 0.5 && w.cloth > 0.4 && !soaked(actor))

// An hour at his desk half dries him, and a night's sleep dries him.
go(1, { swims: true, body: false })
air(actor, 150)
assert(actor.wet.run === 0 && actor.wet.cloth > 0.3 && actor.wet.cloth < 0.5)
air(actor, 1200)
assert.equal(actor.wet, null)

// After a long run he bends to get his breath. A short one costs him nothing.
dry(actor)
go(8)
go(3, { speed: 5 })
go(1.5)
assert(!(f.body.puffed > 0.01))
go(10, { speed: 5 })
go(1.5)
assert(f.body.puffed > 0.9 && actor.spine.rotation.x > 0.35, 'he bends to get his breath')
go(6)
assert(f.body.puffed < 0.01)

const t0 = performance.now()
go(1, { swims: true, body: false })
const t1 = performance.now()
go(5, { body: false })
const each = (performance.now() - t1) / (5 / DT)
console.log(`wet: ${most.drops} drops and ${most.spots} spots at most, dry in ${minutes} minutes, ${(1000 * each).toFixed(0)} µs a step (${(t1 - t0).toFixed(0)} ms swimming)`)
