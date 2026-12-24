import assert from 'node:assert/strict'
import { Group, Object3D, Vector3 } from 'three'
import { roll } from '../../src/people.js'
import { makePerson } from '../../src/players.js'
import { figure, DT } from '../../src/lab/encounter.js'
import { pose } from '../../src/lab/performance.js'
import { actionPose, agility } from '../../src/play/agility.js'
import { distant } from '../../src/town/distant.js'
import { finish } from '../../src/town/crowd/store.js'
import { figureOf } from './crowd-pose.mjs'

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
for (const [speed, limit] of [[1.5, 0.12], [1.66, 0.12], [2.14, 0.098], [2.8, 0.14], [5.18, 0.15], [6.3, 0.18]]) {
  const { advance, s } = walker()
  const legs = actor.limbs.map(() => ({ knee: [], heel: [], hand: [] }))
  const hips = [], steps = []
  let flight = 0
  for (let i = 0; i < 360; i++) {
    advance(speed)
    if (i < 88) continue
    hips.push(actor.hips.rotation.y)
    if (s.feet.step) {
      steps.push(i)
      const [first, second] = actor.limbs
      const [same, opposite] = first.d === s.feet.step ? [first, second] : [second, first]
      assert(local(opposite.wrist).z - local(same.wrist).z > 0.25, 'arm drive out of time with heel strike at ' + speed)
    }
    if (!s.feet.legs.some(a => a.planted)) flight++
    for (const [j, { knee, ankle, wrist }] of actor.limbs.entries()) {
      legs[j].knee.push(knee.rotation.x)
      legs[j].heel.push(local(ankle).z)
      legs[j].hand.push(local(wrist).z)
    }
  }
  // Check the actual indoor, street and sprint controls. A normal walk
  // always has support. A run alternates between support and flight.
  const walk = speed <= 2.8
  assert(walk ? flight === 0 : flight > 45 && flight < 180, speed + ' flight ' + flight)
  const intervals = difference(steps)
  assert(Math.max(...intervals) - Math.min(...intervals) <= 1, speed + ' uneven steps ' + intervals)
  assert(Math.max(...hips) - Math.min(...hips) > 0.13, 'pelvis locked at ' + speed)
  for (const { knee, heel, hand } of legs) {
    assert(walk ? Math.max(...knee) < 1.4 : Math.max(...knee) > 2, 'knee recovery at ' + speed)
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

// The crowd's drawing of the same walker (src/town/distant.js). The table of
// movements holds a few paces, and between them the step is kept to the
// ground covered. Nothing here depends on how late it is in a session.
await finish()
const crowd = new Group(), draw = distant(crowd, 1)
const person = { d: will, x: 25, z: 0, index: 1, angle: 0, speed: 1.5 }
let last = null, plants = 0, worst = 0
for (let i = 0; i < 240; i++) {
  person.speed = i < 120 ? 1.5 : i < 180 ? Math.min(2.19, 1.5 + 0.026 * (i - 120)) : 2.21
  person.z += person.speed * DT
  draw([person], { x: 0, z: 0 }, 917.4 + DT * i, 20)
  const feet = figureOf(draw, 0, 1).find((p) => p.name.startsWith('feet')).vertices.filter((v) => v.bone === 11 || v.bone === 14)
  assert(feet.length > 10)
  if (last) {
    // The part of the soles that moves least, of what is on the ground.
    let still = Infinity
    feet.forEach((v, k) => {
      const w = last[k]
      assert(Math.hypot(v.x - w.x, v.y - w.y, v.z - w.z) < 0.16, 'a walker in the crowd changed feet')
      if (Math.max(v.y, w.y) < 0.012) still = Math.min(still, Math.abs(v.z - w.z))
    })
    assert(Math.min(...feet.map((v) => v.y)) > -0.002, 'a foot in the crowd goes into the ground')
    if (i < 120) {
      worst = Math.max(worst, still)
      plants++
    }
  }
  last = feet
}
assert(plants > 100)
assert(worst < 0.005, 'a planted foot in the crowd slides ' + worst.toFixed(4) + ' m in a step')
console.log('Stride, landing and distant foot contact passed.')
