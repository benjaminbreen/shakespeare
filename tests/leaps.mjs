import assert from 'node:assert/strict'
import { Object3D, Vector3 } from 'three'
import { roll } from '../src/people.js'
import { makePerson } from '../src/players.js'
import { pose } from '../src/lab/performance.js'
import { figure, DT } from '../src/lab/encounter.js'
import { agility, actionPose } from '../src/play/agility.js'
import { staging, scaffolding } from '../src/play/scaffold.js'

// Exercise the real bones across the transition from planted to free feet.
const will = roll.find((d) => d.name === 'Will')
const actor = makePerson(will.kind, will.slot, will)
const { hypot, max, min, abs } = Math
function play(
  style,
  {
    speed = 0,
    loft = false,
    x = 0,
    z = 0,
    y = 0,
    move = speed,
    climb = false,
    drop = false,
    roam = false,
    warm = 60,
    stopAfter = Infinity,
    surface = 0,
  } = {},
) {
  const s = figure(will, 0, x, z, 0, 0)
  s.y = y
  s.carryingBarrel = style === 'loaded'
  const sounds = []
  const actions = agility(
    s,
    roam ? null : scaffolding,
    (k) => sounds.push(k),
    () => loft,
  )
  const f = { actor, body: {}, shadow: new Object3D(), soles: [{}, {}] }
  function step(speed) {
    s.clock += DT
    actions.drive(0, speed, 10, DT)
    s.x += s.vx * DT
    s.z += s.vz * DT
    Object.assign(s, {
      dx: s.vx,
      dz: s.vz,
      speed: hypot(s.vx, s.vz),
      run: min(1, max(0, (speed - 1.8) / 2.2)),
    })
    if (roam) actor.update(s.clock, DT, s.speed, 'idle')
    else {
      pose(f, s)
      s.feet = f.body.feet
    }
    actor.root.position.y = s.y
    actionPose(actor, s)
    const ankles = [],
      knees = [],
      wrists = []
    for (const { knee, ankle, elbow, wrist } of actor.limbs) {
      assert(knee.rotation.x >= 0 && knee.rotation.x < 2.7, style + ' knee')
      assert(elbow.rotation.x <= 0 && elbow.rotation.x >= -Math.PI, style + ' elbow')
      assert(abs(elbow.rotation.y) + abs(elbow.rotation.z) < 1e-6)
      const hand = wrist.getWorldPosition(new Vector3()).sub(actor.root.position)
      assert(Number.isFinite(hand.length()))
      wrists.push(hand)
      knees.push(knee.getWorldPosition(new Vector3()).sub(actor.root.position))
      ankles.push(ankle.getWorldPosition(new Vector3()).sub(actor.root.position))
    }
    return { ankles, wrists, knees }
  }
  if (climb) actions.ladder()[1]()
  for (let i = 0; i < warm; i++) step(speed)
  const legs = s.feet?.legs
  const loose = legs?.filter((l) => !l.planted)
  const expectedSide = speed && loose?.length === 1 ? loose[0].side : null
  if (!drop) actions.jump()
  let apex = -1,
    arch,
    side,
    low = 1,
    landing = 0,
    pre = 0,
    seen = false,
    reach = 0
  const moving = style === 'skip' || style === 'bound'
  let frame,
    contact = false
  for (let i = 0; i < 98; i++) {
    const previous = frame
    frame = step(i < stopAfter ? move : 0)
    const { ankles, wrists, knees } = frame
    const m = s.motion
    // Compare relative to the root, so a sprint cannot disguise an
    // abrupt swap of the ankles when the foot solver changes over.
    if (previous && (m.air || m.squat || m.land)) {
      ankles.forEach((ankle, j) =>
        assert(ankle.distanceTo(previous.ankles[j]) < 0.12, style + ' ankle discontinuity'),
      )
      if (moving) {
        wrists.forEach((wrist, j) =>
          assert(wrist.distanceTo(previous.wrists[j]) < 0.15, style + ' wrist discontinuity'),
        )
      }
    }
    if (!m.leap) continue
    if (!seen) {
      seen = true
      assert.equal(actions.debug().leap, style)
      side = m.side
      if (expectedSide) assert.equal(side, expectedSide)
    }
    if (m.squat) pre = max(pre, m.compress)
    const front = actor.limbs.findIndex((l) => l.d === side)
    const rear = 1 - front
    if (m.air) {
      assert(!s.feet)
      if (moving && abs(m.vy) < 0.3) {
        assert(knees[front].z > knees[rear].z + 0.2, style + ' knee drive')
        assert(wrists[rear].z > wrists[front].z + 0.3, style + ' opposite arm drive')
      }
      const spread = abs(ankles[0].z - ankles[1].z)
      if (s.y >= apex) {
        reach = spread
        apex = s.y
        arch = min(...ankles.map((v) => v.y))
      }
    }
    if (m.land) {
      if (!roam) assert(s.feet)
      if (moving && !contact) {
        // The leading shoe lands without an intervening standing pose.
        assert(s.feet.legs[front].planted && !s.feet.legs[rear].planted)
        assert(ankles[front].z > ankles[rear].z + 0.18)
        assert(ankles[rear].y > ankles[front].y + 0.05)
        for (const j of [front, rear]) {
          assert(ankles[j].distanceTo(previous.ankles[j]) < 0.055, style + ' ankle at impact')
          assert(wrists[j].distanceTo(previous.wrists[j]) < 0.055, style + ' wrist at impact')
        }
        contact = true
      }
      landing = max(landing, m.compress)
      low = min(low, actor.hips.position.y)
    }
  }
  assert(seen && landing > 0.04 && low < actor.hip - 0.025)
  assert.equal(sounds.filter((k) => k === 'land').length, 1)
  assert.equal(sounds.filter((k) => k === 'launch').length, climb || drop ? 0 : 1)
  if (!drop && !climb) assert(pre > 0.047)
  assert.equal(actions.debug().leap, null)
  assert.equal(s.y, surface)
  console.log(
    style,
    JSON.stringify({ apex, arch, reach, landing, side }, (k, n) =>
      typeof n === 'number' ? +n.toFixed(3) : n,
    ),
  )
  return { apex, arch, reach, landing, side }
}
const idle = play('spring')
const step = play('skip', { speed: 2.14 })
const sprint = play('bound', { speed: 5.18 })
// Leave at several points in the stride. Both feet must get a turn to
// lead, and the hands must change sides with them.
const leads = [36, 42, 48, 54].map((warm) => play('bound', { speed: 5.18, warm }).side)
assert(leads.includes(sprint.side) && leads.includes(-sprint.side), 'he always leads with one foot')
const hurdle = play('hurdle', { x: -3.62, z: -30.63, move: 5.18 })
// Approach the same chest at a walk and stop on its lid.
play('hurdle', { x: -3.62, z: -30.52, move: 2.14, stopAfter: 34, surface: 0.63 })
const barrel = play('loaded')
const beam = play('spring', { loft: true })
const board = staging[0]
const start = { x: board.x, z: board.z + board.d / 2 - 0.3, y: board.top, move: 5.18 }
const edge = play('launch', start)
const fall = play('drop', { ...start, drop: true })
play('dismount', { x: board.x, z: board.z + board.d / 2 + 0.82, climb: true })
play('spring', { roam: true })
assert(idle.reach < step.reach && step.reach + 0.25 < sprint.reach)
assert(hurdle.arch > step.arch + 0.1 && hurdle.reach < step.reach)
assert(beam.apex < 0.4 && barrel.apex < 0.71 && idle.apex > 1)
assert(edge.apex > 3.4 && fall.apex < board.top)
assert(edge.landing > idle.landing && fall.landing > beam.landing)
