// Run with node tests/footing.mjs. Measure the actual transformed sole, not
// just the requested anchor. The flat, heel and toe contacts use different
// points on the shoe, so compare like with like during each interval.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { roll } from '../src/people.js'
import { makePerson } from '../src/players.js'
import { plantFeet } from '../src/players/footing.js'

const dt = 1 / 60
const near = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const previous = [{}, {}]
let samples = 0,
  contacts = 0,
  rollError = 0,
  drift = 0,
  maxFootSpeed = 0

for (const d of roll) {
  const actor = makePerson(d.kind, d.slot, d)
  const { root } = actor
  function trial(scenario) {
    let f,
      steps = 0
    const state = {}
    root.position.set(0, 0, 0)
    for (let i = 0; i < 240; i++) {
      const t = i * dt
      let heading = 0.4,
        speed = scenario,
        direction = heading,
        hit = 0
      if (scenario === 'turn') {
        heading += Math.max(0, Math.min(Math.PI, 9.5 * (t - 1.18)))
        speed = t < 1.18 ? 4.28 : t < 1.66 ? 0 : t < 3.15 ? 3.7 : 0
        direction = heading
      }
      if (scenario === 'catch') {
        const time = t - 0.6
        hit = time >= 0 ? Math.max(0, 1 - 3 * time) : 0
        speed = time >= 0 ? 3.4 * Math.exp(-time * 3.5) : 0
        direction = heading + 2.47
      }
      root.rotation.y = heading
      root.position.x += speed * dt * Math.sin(direction)
      root.position.z += speed * dt * Math.cos(direction)
      state.hit = hit
      actor.update(t, dt, speed, 'idle', f?.phase)
      f = plantFeet(actor, state, dt)
      if (f.step) steps++
      for (const [j, leg] of f.legs.entries()) {
        const { ankle, planted } = leg
        const centre = ankle.localToWorld(new Vector3(0, -0.079, 0.057))
        const heel = ankle.localToWorld(new Vector3(0, -0.079, -0.076))
        const toe = ankle.localToWorld(new Vector3(0, -0.079, 0.19))
        const pivot = toe.y < heel.y ? toe : heel
        const prior = previous[j]
        const label = d.name + ' ' + scenario + ' at ' + i + '/' + j
        assert(Number.isFinite(centre.y) && pivot.y > -0.0005, label + ' penetrated ground')
        if (i) maxFootSpeed = Math.max(maxFootSpeed, centre.distanceTo(prior.centre) / dt)
        if (planted) {
          samples++
          rollError = Math.max(rollError, Math.abs(pivot.y))
          if (i && prior.planted && Math.abs(leg.yaw - prior.yaw) < 1e-6) {
            if (Math.abs(centre.y) < 0.0001 && Math.abs(prior.centre.y) < 0.0001) {
              const origin = prior.origin || prior.centre
              drift = Math.max(drift, near(centre, origin))
              contacts++
              prior.origin = origin
            } else prior.origin = undefined
            if (toe.y < 0.0001 && prior.toe.y < 0.0001) drift = Math.max(drift, near(toe, prior.toe))
            if (heel.y < 0.0001 && prior.heel.y < 0.0001) drift = Math.max(drift, near(heel, prior.heel))
          } else prior.origin = undefined
        }
        Object.assign(prior, { centre, heel, toe, planted, yaw: leg.yaw })
      }
    }
    assert(steps >= (scenario === 'catch' ? 1 : 5), d.name + ' did not take steps')
    if (scenario === 'catch' || scenario === 'turn')
      assert(
        f.legs.every((a) => a.planted),
        d.name + ' did not settle',
      )
  }
  for (const scenario of [1.57, 2.14, 4.28, 'turn', 'catch']) trial(scenario)
}

console.log(roll.length + ' figures at three paces, a half turn, and a diagonal shove')
console.log({ samples, contacts, maxSlideMm: drift * 1000, verticalErrorMm: rollError * 1000, maxFootSpeed })
assert(contacts > 1000 && samples > 10000)
assert(rollError < 0.001 && drift < 0.001)
assert(maxFootSpeed < 13)
