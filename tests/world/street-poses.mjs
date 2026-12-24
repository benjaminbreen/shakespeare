import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { makePerson } from '../../src/players.js'

// Bankside and the villages use the unaided stride. A shoe should stay on
// its patch of ground during the flat part, even at a brisk walk.
const dt = 1 / 60
const actor = makePerson('will', 36)
for (const speed of [1.57, 2.14, 2.8, 4.28, 5.18, 6.3]) {
  const last = [], flex = []
  let y, rise, left = Infinity, right = -Infinity
  let count = 0, flight = 0
  // A sprint gives us fewer flat soles per second to compare.
  for (let i = 0; i < (speed > 5 ? 360 : 240); i++) {
    actor.root.position.z += speed * dt
    actor.update(i * dt, dt, speed, 'walk')
    if (i < 60) continue
    // Watch for a snapping knee or a sudden drop of the pelvis as the
    // free leg reaches forward. The head should follow the weight gently.
    const next = actor.hips.position.y
    if (rise != null) assert(Math.abs(next - y - rise) < 0.015, `Hip jolt at ${speed} m/s`)
    if (y != null) rise = next - y
    y = next
    const x = actor.head.getWorldPosition(new Vector3()).x
    left = Math.min(left, x)
    right = Math.max(right, x)
    let lowest = Infinity
    for (const [j, { ankle, knee }] of actor.limbs.entries()) {
      if (flex[j] != null)
        assert(Math.abs(flex[j] - knee.rotation.x) < (speed < 3 ? 0.19 : 0.3), `Knee snapped at ${speed} m/s`)
      flex[j] = knee.rotation.x
      const heel = ankle.localToWorld(new Vector3(0, -0.079, -0.076))
      const toe = ankle.localToWorld(new Vector3(0, -0.079, 0.19))
      lowest = Math.min(lowest, heel.y, toe.y)
      const flat = Math.max(heel.y, toe.y) < 0.0001
      if (flat && last[j]) {
        assert(last[j].distanceTo(heel) < 0.001)
        count++
      }
      last[j] = flat ? heel : null
    }
    assert(lowest > -0.0001)
    if (lowest > 0.001) flight++
  }
  assert(count > 10)
  assert(right - left > 0.015 && right - left < 0.052)
  assert(speed < 3 ? flight === 0 : flight > 20)
}

// Seated guests of different heights share a bench and tabletop. Nodding
// and turning must not take the hands through the wood or lift the feet.
for (const [i, kind] of ['porter', 'player', 'woman'].entries()) {
  const guest = makePerson(kind, 480 + i * 37)
  let high = 0, low = Infinity
  for (let frame = 0; frame < 540; frame++) {
    const t = frame * dt
    guest.update(t, dt, 0, 'sit', undefined, { bench: true, table: true, look: { yaw: Math.sin(t), pitch: 0.15 } })
    let raised = 0
    for (const { wrist, ankle } of guest.limbs) {
      assert(Math.abs(ankle.localToWorld(new Vector3(0, -0.079, 0)).y) < 0.001)
      raised = Math.max(raised, wrist.localToWorld(new Vector3(0, -0.07, 0)).y)
    }
    high = Math.max(high, raised)
    low = Math.min(low, raised)
  }
  assert(low > 0.837 && low < 0.867 && high > 0.91)
}
console.log('Street strides, running flight and seated reach passed.')
