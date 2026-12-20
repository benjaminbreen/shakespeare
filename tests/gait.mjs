// Exercise the rendered bones through collision recovery, idle, a climb
// release and full speed. No browser or time-dependent input is needed.
import assert from 'node:assert/strict'
import { Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three'
import { roll } from '../src/people.js'
import { makePerson } from '../src/players.js'
import { pose } from '../src/lab/performance.js'
import { figure, DT } from '../src/lab/encounter.js'
const will = roll.find((d) => d.name === 'Will')
const actor = makePerson(will.kind, will.slot, will)
const s = figure(will, 0, 0, 0, 0)
const shadow = new Mesh(new PlaneGeometry(1, 0.7).rotateX(-Math.PI / 2), new MeshBasicMaterial())
const f = { actor, body: {}, shadow, soles: [{}, {}] }
const { abs, min, max } = Math
const relative = (bone) => bone.getWorldPosition(new Vector3()).sub(actor.root.position)
// Find the actual bottom ring on each shoe and follow the leather through
// skinning. A correct ankle target alone cannot detect a shifted shoe mesh.
const costume = actor.root.getObjectByName('Costume')
const { position, skinIndex } = costume.geometry.attributes
const soles = actor.limbs.map(({ ankle }) => {
  const id = costume.skeleton.bones.indexOf(ankle)
  const vertices = []
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) === id && abs(position.getY(i)) < 0.0001) vertices.push(i)
  }
  assert(vertices.length >= 16)
  return vertices
})
const point = new Vector3()
function leather(j) {
  let high = -Infinity,
    low = Infinity
  for (const i of soles[j]) {
    const y = costume.getVertexPosition(i, point).applyMatrix4(costume.matrixWorld).y
    high = max(high, y)
    low = min(low, y)
  }
  return { high, low }
}
function frame(speed = 0) {
  s.clock += DT
  s.z += speed * DT
  Object.assign(s, { dx: 0, dz: speed, speed, run: min(1, max(0, (speed - 1.8) / 2.2)) })
  const step = pose(f, s)
  for (const { elbow, wrist } of actor.limbs) {
    assert(elbow.rotation.x <= 0 && elbow.rotation.x >= -Math.PI, 'elbow extension')
    assert(abs(elbow.rotation.y) + abs(elbow.rotation.z) < 1e-7, 'elbow left its hinge')
    assert(Number.isFinite(relative(wrist).length()))
  }
  return step
}
for (const [i, kind] of [
  'check',
  'guard',
  'turn',
  'protest',
  'recoil',
  'startle',
  'cap',
  'brace',
  'check',
].entries()) {
  s.react = {
    kind,
    style: 0.3,
    rate: 1,
    time: s.clock,
    nx: 0.42,
    nz: 0.81,
    side: i % 2 ? 1 : -1,
    force: 0.8,
    look: 0.62,
  }
  for (let k = 0; k < 116; k++) frame(k < 36 ? 0 : 2.14)
  s.react = null
  frame(2.14)
}
let observedIdle = new Set()
for (let i = 0; i < 1500; i++) {
  frame()
  for (const stage of ['survey', 'ponder', 'pick', 'jacket'])
    if (f.body[stage] > 0.55) observedIdle.add(stage)
}
assert.equal(observedIdle.size, 4)
actor.root.updateMatrixWorld(true)
const shoulderLine = relative(actor.limbs[0].shoulder).lerp(relative(actor.limbs[1].shoulder), 0.5)
const ankleLine = relative(actor.limbs[0].ankle).lerp(relative(actor.limbs[1].ankle), 0.5)
assert(Math.abs(shoulderLine.z - relative(actor.hips).z) < 0.026, 'shoulders ahead of hips at rest')
assert(Math.abs(shoulderLine.z - ankleLine.z) < 0.035, 'stance out of balance')
for (const [j, { ankle }] of actor.limbs.entries()) {
  const { high, low } = leather(j)
  assert(high < 0.001 && low > -0.001, 'standing sole rests flat')
  assert(relative(ankle).z < 0.047, 'foot still too far in front after stopping')
}
assert.equal(shadow.geometry.drawRange.count, 18)
s.freeFeet = true
for (let i = 0; i < 28; i++) frame(3.3)
assert.equal(f.body.feet, undefined)
assert.equal(shadow.geometry.drawRange.count, 6, 'foot shadows persist after leaving the ground')
s.freeFeet = false
frame()
assert(f.body.feet.legs.every((l) => l.planted))

for (const speed of [2.14, 5.18]) {
  let previous, velocity, hipJolt = 0, kneeStep = 0, kneeJolt = 0
  let contacts = 0,
    flight = 0,
    work = 0,
    last = [],
    slide = 0,
    heel = 0,
    midKnee = 0,
    midFrames = 0,
    forward = 0,
    flatFrames = 0
  for (let i = 0; i < 360; i++) {
    const step = frame(speed)
    if (i < 60) continue
    contacts += Number(!!step)
    const { legs } = f.body.feet
    // A planted foot can pass every contact check even if the knee
    // snaps straight or the pelvis bounces twice on the same step.
    const motion = [actor.hips.position.y, ...legs.map(l => l.knee.rotation.x)]
    if (previous) {
      const delta = motion.map((v, j) => v - previous[j])
      kneeStep = max(kneeStep, abs(delta[1]), abs(delta[2]))
      if (velocity) {
        hipJolt = max(hipJolt, abs(delta[0] - velocity[0]))
        kneeJolt = max(kneeJolt, abs(delta[1] - velocity[1]), abs(delta[2] - velocity[2]))
      }
      velocity = delta
    }
    previous = motion
    if (legs.every((l) => !l.planted)) flight++
    actor.root.updateMatrixWorld(true)
    for (const [j, l] of legs.entries()) {
      const ankle = relative(l.ankle),
        hand = relative(actor.limbs[j].wrist)
      heel = max(heel, ankle.y)
      forward = max(forward, ankle.z)
      const { high, low } = leather(j)
      assert(low > -0.001)
      if (l.planted) {
        assert(low < 0.001, 'planted shoe is floating')
        if (high < 0.001) flatFrames++
        if (abs(ankle.z) < 0.05) {
          midKnee += l.knee.rotation.x
          midFrames++
        }
      }
      if (ankle.y > 0.35) {
        const alpha = shadow.geometry.attributes.color
        assert.equal(alpha.getW(4 + 4 * j) + alpha.getW(6 + 4 * j), 0, 'airborne sole left a shadow')
      }
      work += ankle.z * hand.z
      const flat = l.planted && abs(l.pitch) < 0.00001
      const sole = l.ankle.localToWorld(new Vector3(0, -0.079, 0.057))
      if (flat && last[j]) slide = max(slide, last[j].distanceTo(sole))
      last[j] = flat ? sole : null
    }
  }
  const cadence = contacts / 5
  const bend = (midKnee / midFrames) * (180 / Math.PI)
  assert(hipJolt < 0.008, 'two upward jolts on the same contact')
  assert(kneeStep < (speed < 3 ? 0.19 : 0.29), 'knee snaps in a single tick')
  assert(kneeJolt < (speed < 3 ? 0.125 : 0.21), 'knee reverses too sharply')
  assert(bend > 5 && bend < (speed < 3 ? 24 : 48), 'supporting leg crouched under the hip')
  assert(forward < (speed < 3 ? 0.357 : 0.333), 'foot kicks out in front')
  assert(flatFrames / contacts >= (speed < 3 ? 8 : 2), 'too little time on a flat sole')
  assert(slide < 0.001)
  assert(work < -5, 'opposite arm must swing with the leading leg')
  if (speed < 3) assert(flight === 0 && cadence > 2 && cadence < 2.9)
  else assert(flight > 55 && flight < 185 && cadence > 3 && cadence < 3.95 && heel > 0.34)
  console.log({
    speed,
    cadence,
    maxKneeChangeDegrees: (180 / Math.PI) * kneeStep,
    maxKneeSecondDifference: kneeJolt,
    maxHipSecondDifference: hipJolt,
    midstanceDegrees: bend,
    forward,
    flightFrames: flight,
    peakAnkleMetres: heel,
    slideMm: slide * 1000,
  })
}
// Districts outside Cheapside and the character preview use the unanchored gait.
for (const speed of [0, 2.14]) {
  for (let i = 0; i < 120; i++) {
    actor.update(i / 60, 1, speed, 'idle', (i * Math.PI) / 60)
    actor.root.updateMatrixWorld(true)
    const low = min(leather(0).low, leather(1).low)
    assert(abs(low) < 0.001)
    assert.equal(shadow.geometry.drawRange.count, 6)
  }
}
// On a slope of 12 percent, the steepest on Paul's Wharf Hill, each planted
// shoe lies on the ground under it: never sunk, never floating, and flat on
// the slope when it is flat to the foot. Walk down, up and across it.
const grade = 0.12
function onSlope(j, ground) {
  const base = ground(actor.root.position.x, actor.root.position.z)
  let high = -Infinity,
    low = Infinity
  for (const i of soles[j]) {
    costume.getVertexPosition(i, point).applyMatrix4(costume.matrixWorld)
    const gap = point.y - (ground(point.x, point.z) - base)
    high = max(high, gap)
    low = min(low, gap)
  }
  return { high, low }
}
for (const [name, ground] of [
  ['downhill', (x, z) => -grade * z],
  ['uphill', (x, z) => grade * z],
  ['across', (x, z) => grade * x],
]) {
  f.body = {}
  s.react = null
  let sunk = 0,
    floating = 0,
    tilted = 0,
    planted = 0
  for (const speed of [2.14, 0, 5.18, 0]) {
    for (let i = 0; i < 240; i++) {
      f.body.ground = ground
      frame(speed)
      if (i < 40) continue
      actor.root.updateMatrixWorld(true)
      for (const [j, l] of f.body.feet.legs.entries()) {
        if (!l.planted) continue
        const { high, low } = onSlope(j, ground)
        planted++
        sunk = min(sunk, low)
        if (low > floating) floating = low
        if (abs(l.pitch) < 0.00001) tilted = max(tilted, high)
      }
    }
  }
  console.log({ slope: name, plantedFrames: planted, sunkMm: sunk * 1000, floatingMm: floating * 1000, flatSoleMm: tilted * 1000 })
  assert(sunk > -0.003, 'planted shoe sinks into the slope ' + name)
  assert(floating < 0.003, 'planted shoe floats over the slope ' + name)
  assert(tilted < 0.004, 'flat shoe does not lie on the slope ' + name)
}
console.log('Arm recoveries, idle gestures, sole contact, foot releases and feet on a slope passed.')
