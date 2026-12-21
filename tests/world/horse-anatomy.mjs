// Check the standing shape and walk on the same bones that drive the skin.
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { horse, horseKind, rider } from '../../src/creatures/horse.js'
import { herd } from '../../src/creatures/rig.js'

function checkShape(model) {
  const f = model.field
  const [hind, fore] = model.legs
  const height = f.cast(0, 3, 0.32, 0, -1, 0)[1]
  const croup = f.cast(0, 3, -0.5, 0, -1, 0)[1]
  const under = f.cast(0, 0.3, 0.3, 0, 1, 0)[1]
  const chest = f.cast(0.15, fore.upper.position.y, 1.2, 0, 0, -1)[2]
  const back = f.cast(0.1, hind.upper.position.y - 0.05, -1.5, 0, 0, 1)[2]
  const poll = model.headPoint(0, 0, 0)
  assert.ok(Math.abs(croup - height) < 0.06)
  assert.ok(Math.abs((height - under) / height - 0.48) < 0.04)
  assert.ok(Math.abs((chest - back) / height - 1) < 0.09)
  assert.ok(poll[1] > height && poll[2] > chest && model.nose > poll[2])
  assert.ok(Math.abs(hind.cannon.position.z - hind.foot.position.z) < 0.005)
  assert.ok(Math.abs(fore.lower.position.z - fore.foot.position.z) < 0.01)
}

function checkWalk(model, speed, dt) {
  const gait = rider(model)
  const body = { x: 9, z: -15, a: 0.3, speed, ground: (x, z) => 6 + 0.07 * z }
  const prints = []
  const sole = new Vector3()
  const peaks = [0, 0, 0, 0]
  let maxBend = 0
  for (let i = 0; i < 10 / dt; i++) {
    body.z += dt * speed * Math.cos(body.a)
    body.x += dt * speed * Math.sin(body.a)
    const events = gait.update(i * dt, dt, body)
    if (i < 2 / dt) continue
    for (const e of events) if (e.wx !== undefined) prints.push(model.legs.indexOf(e))
    const support = model.legs.filter((l) => l.planted).length
    assert.ok(support === 2 || support === 3, 'A walk needs two or three supporting feet')
    for (const [index, leg] of model.legs.entries()) {
      const { upper, lower, cannon, foot } = leg
      const limb = [upper, lower, cannon, foot]
      for (const [j, bone] of ['upper', 'lower', 'cannon'].entries()) {
        const length = limb[j].position.distanceTo(limb[j + 1].position)
        assert.ok(Math.abs(length - leg.L[bone]) < 0.005, bone + ' stretched')
      }
      const bend = cannon.rotation.x - lower.rotation.x
      if (leg.fore) {
        if (leg.planted) assert.ok(Math.abs(bend) < 0.01, 'Knee buckled under load')
        maxBend = Math.max(maxBend, bend)
      } else {
        assert.ok(bend < 0 && lower.rotation.x > upper.rotation.x, 'Hind joints reversed')
      }
      sole.fromArray(leg.sole).applyMatrix4(model.root.matrixWorld)
      const lift = sole.y - body.ground(sole.x, sole.z)
      assert.ok(lift > -0.002 && lift < 0.16, 'Hoof left the road')
      if (leg.planted) assert.ok(Math.hypot(sole.x - leg.wx, sole.z - leg.wz) < 0.005, 'Planted hoof slid')
      peaks[index] = Math.max(peaks[index], lift)
    }
  }
  assert.ok(peaks.every((h) => h > 0.075) && maxBend > 0.7)
  assert.ok(prints.length >= 16)
  for (let i = 1; i < prints.length; i++) assert.equal(prints[i], (prints[i - 1] + 1) % 4, 'Lost four-beat walk')

  // A team can travel while hidden and resume walking on a different road.
  body.z += 120
  gait.reset()
  gait.update(10, dt, body)
  for (const leg of model.legs) assert.ok(Math.abs(leg.sole[2]) < 1.4)
}

for (const [use, speed] of [['cart', 1.05], ['riding', 1.45], ['pack', 1.25]]) {
  const rig = herd(new Group(), use)
  const model = horse(rig, rig.top, horseKind(1, use))
  checkShape(model)
  checkWalk(model, speed, 1 / 60)
  checkWalk(model, speed, 1 / 15) // Distant teams update every fourth frame.
}
console.log('Horse proportions, leg lengths, foot placement and four-beat walk passed.')
