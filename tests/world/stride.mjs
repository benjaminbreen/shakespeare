import assert from 'node:assert/strict'
import { Color, Group, Matrix4, Object3D, Vector3 } from 'three'
import { roll } from '../../src/people.js'
import { makePerson } from '../../src/players.js'
import { figure, DT } from '../../src/lab/encounter.js'
import { pose } from '../../src/lab/performance.js'
import { actionPose, agility } from '../../src/play/agility.js'
import { distant } from '../../src/town/distant.js'

const will = roll.find(d => d.kind === 'will')
const actor = makePerson(will.kind, will.slot, will)
function walker() {
  const f = { actor, body: {}, shadow: new Object3D(), soles: [{}, {}] }
  const s = figure(will, 0, 0, 0, 0)
  const move = agility(s, null, () => {}, () => false)
  function advance(speed) {
    s.clock += DT
    move.drive(0, speed, 10, DT)
    s.z += s.vz * DT
    Object.assign(s, { dx: s.vx, dz: s.vz, speed: Math.abs(s.vz), run: Math.min(1, Math.max(0, (Math.abs(s.vz) - 1.8) / 2.2)) })
    pose(f, s)
    s.feet = f.body.feet
    actor.root.position.y = s.y
    actionPose(actor, s)
  }
  return { s, move, advance }
}

const local = bone => bone.getWorldPosition(new Vector3()).sub(actor.root.position)
const difference = a => a.slice(1).map((x, i) => x - a[i])
const peak = a => Math.max(...difference(difference(a)).map(Math.abs))
// Changes in knee rotation (radians) and wrist and ankle travel (metres)
// per pair of ticks. Catch a hard stop at the end of an otherwise good step.
for (const [speed, limit] of [[1.5, 0.12], [2.14, 0.098], [5.18, 0.15]]) {
  const { advance } = walker()
  const legs = actor.limbs.map(() => ({ knee: [], heel: [], hand: [] }))
  for (let i = 0; i < 360; i++) {
    advance(speed)
    if (i < 88) continue
    for (const [j, { knee, ankle, wrist }] of actor.limbs.entries()) {
      legs[j].knee.push(knee.rotation.x)
      legs[j].heel.push(local(ankle).z)
      legs[j].hand.push(local(wrist).z)
    }
  }
  for (const { knee, heel, hand } of legs) {
    assert(peak(knee) < limit, speed + ' knee ' + peak(knee))
    assert(peak(heel) < 0.036, speed + ' ankle ' + peak(heel))
    assert(peak(hand) < 0.026, speed + ' wrist ' + peak(hand))
  }
}

// Trigger the jump at several points in the stride, on both feet.
for (const speed of [0, 2.14, 5.18]) for (const warm of [43, 48, 55, 61, 69, 75, 81]) {
  const { s, move, advance } = walker()
  for (let i = 0; i < warm; i++) advance(speed)
  move.jump()
  let last = local(actor.head), contacts = 0
  for (let i = 0; i < 72; i++) {
    advance(speed)
    const head = local(actor.head)
    if (s.motion.land) {
      contacts++
      assert(head.distanceTo(last) < 0.048, 'head snaps on landing')
    }
    last = head
  }
  assert(contacts > 6)
}

// Reversing at a sprint used to replace the running pose immediately.
// Check the transition from both a planted foot and a flight interval.
for (let warm = 40; warm < 60; warm++) {
  const { s, advance } = walker()
  for (let i = 0; i < warm; i++) advance(5.18)
  const feet = () => actor.limbs.map(l => l.ankle.getWorldPosition(new Vector3()))
  let last = feet()
  for (let tick = 0; tick < 24; tick++) {
    advance(-5.18)
    if (tick >= 5 && tick <= 10)
      assert(s.motion.skid && s.feet.legs.some(leg => leg.planted), 'no support while turning')
    const next = feet()
    for (let i = 0; i < 2; i++)
      assert(next[i].distanceTo(last[i]) < 0.16, 'shoe jumped in a reversal')
    last = next
  }
  assert(s.vz < -4)
}

// Walk through the old cutoff at 2.2 m/s. World time should have no
// effect on which foot is moving forward, even late in a long session.
const crowd = new Group(), draw = distant(crowd, 1)
const round = crowd.children[0], mat = new Matrix4(), tint = new Color()
const person = { d: will, x: 25, z: 0, index: 1, angle: 0, speed: 1.5 }
let last, plants = 0
for (let i = 0; i < 240; i++) {
  person.speed = i < 120 ? 1.5 : i < 180 ? Math.min(2.19, 1.5 + 0.026 * (i - 120)) : 2.21
  person.z += person.speed * DT
  draw([person], { x: 0, z: 0 }, 917.4 + DT * i, 20)
  assert.equal(crowd.children.length, 2)
  const soles = []
  for (let j = 0; j < round.count; j++) {
    round.getColorAt(j, tint)
    if (tint.getHex() !== 0x3c2318) continue
    round.getMatrixAt(j, mat)
    const foot = new Vector3().setFromMatrixPosition(mat)
    const prev = last?.[soles.length]
    if (prev) {
      assert(foot.distanceTo(prev) < 0.107, 'distant walker changed feet')
      if (i < 120 && Math.max(foot.y, prev.y) < 0.066001 * actor.height) {
        assert(Math.abs(foot.z - prev.z) < 0.001, 'sliding in support')
        plants++
      }
    }
    soles.push(foot)
  }
  assert.equal(soles.length, 2)
  last = soles
}
assert(plants > 100)
console.log('Stride, landing and distant foot contact passed.')
