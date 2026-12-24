// Run with node tests/world/satchel.mjs. The bag hangs by its own weight:
// put Will through his paces and follow where it goes.
import assert from 'node:assert/strict'
import { Matrix4, Object3D, Vector3 } from 'three'
import { roll } from '../../src/people.js'
import { makePerson } from '../../src/players.js'
import { pose } from '../../src/lab/performance.js'
import { figure, DT } from '../../src/lab/encounter.js'
import { hang } from '../../src/players/satchel.js'
import { S } from '../../src/settings.js'

const { sin, cos, max, min, abs, PI } = Math
const d = roll.find((p) => p.kind === 'will')
const actor = makePerson(d.kind, d.slot, d)
const s = figure(d, 0, 0, 0, 0)
const f = { actor, shadow: new Object3D(), soles: [{}, {}], body: {} }
const cloth = actor.root.getObjectByName('Costume')
const { position, skinIndex } = cloth.geometry.attributes
const names = cloth.skeleton.bones.map((b) => b.name)
const rest = actor.satchel.position.clone()
const sleeve = [], strap = []
for (let i = 0; i < position.count; i++) {
  const bone = cloth.skeleton.bones[skinIndex.getX(i)]
  if (bone === actor.limbs[0].elbow || bone === actor.limbs[0].wrist) sleeve.push(i)
  if (names[skinIndex.getX(i)] === 'Strap') strap.push(i)
}
let y = 0, vy = 0, air = false, v = 0
const at = new Vector3(), bag = new Matrix4()
// So many steps toward a speed, with the bag's furthest reach on the way.
function go(steps, { speed = 0, turn = 0, jump = false, look } = {}) {
  const seen = { low: new Vector3(9, 9, 9), high: new Vector3(-9, -9, -9), flap: 0, far: 0, twist: 0, pen: 0, turnStep: 0 }
  const previous = actor.satchel.quaternion.clone()
  for (let i = 0; i < steps; i++) {
    s.clock += DT
    v += max(-26 * DT, min(26 * DT, speed - v))
    s.angle += turn * DT
    if (jump && i === 0) {
      vy = 6.05
      air = true
    }
    if (air) {
      y += (vy - 8.9 * DT) * DT
      vy -= 17.8 * DT
      if (y <= 0) {
        y = 0
        air = false
      }
    }
    const vx = sin(s.angle) * v, vz = cos(s.angle) * v
    s.x += vx * DT
    s.z += vz * DT
    s.freeFeet = air
    Object.assign(s, { dx: vx, dz: vz, vx, vz, speed: v, run: min(1, max(0, (v - 1.8) / 2.2)), motion: { air } })
    pose(f, s)
    s.feet = f.body.feet
    actor.root.position.y = y
    const b = hang(actor, DT, { ground: 0, fall: air ? 17.8 : 0 })
    const p = actor.satchel.position
    assert(Number.isFinite(p.x + p.y + p.z + actor.satchel.quaternion.w), 'the bag has a place')
    seen.low.min(p)
    seen.high.max(p)
    seen.flap = max(seen.flap, b.flap)
    seen.far = max(seen.far, p.distanceTo(rest))
    seen.twist = max(seen.twist, b.restQ.angleTo(actor.satchel.quaternion))
    seen.turnStep = max(seen.turnStep, previous.angleTo(actor.satchel.quaternion))
    previous.copy(actor.satchel.quaternion)
    seen.pen = max(seen.pen, Math.hypot(b.pen[0], b.pen[1]))
    look?.(i)
  }
  return seen
}
const span = (q) => q.high.clone().sub(q.low)

go(240)
const still = go(60)
assert(still.far < 0.03, 'standing, it hangs where it is drawn to hang')
assert(span(still).length() < 0.01, 'standing, it is still')

let caught = 0, frames = 0
function sleeves(i) {
  if (i % 5) return
  frames++
  actor.root.updateMatrixWorld(true)
  bag.copy(actor.satchel.matrixWorld).invert()
  const inside = sleeve.some((id) => {
    cloth.getVertexPosition(id, at).applyMatrix4(cloth.matrixWorld).applyMatrix4(bag)
    return abs(at.x) < 0.105 && abs(at.y + 0.007) < 0.08 && abs(at.z) < 0.027
  })
  if (inside) caught++
}
const walk = go(200, { speed: 2.8, look: sleeves })
assert(span(walk).length() > 0.05, 'a walk rocks it')
const run = go(200, { speed: 6.3, look: sleeves })
assert(span(run).y > 0.06, 'a run bounces it')
const stop = go(40)
assert(stop.low.x < -0.13 || stop.high.z > -0.13, 'when he stops, it runs on round his hip')
const after = go(150)
assert(span(after).length() < 0.012, 'the bag keeps swinging after the stop')
assert(go(60).far < 0.05 && after, 'and hangs still again')
go(120, { speed: 6.3 })
const corner = go(60, { speed: 6.3, turn: PI })
assert(corner.low.x < -0.15, 'it swings wide round a corner')
const leap = go(70, { speed: 6.3, jump: true, look: sleeves })
assert(leap.high.y > rest.y + 0.1, 'it leaves the hip in a jump')
assert(leap.flap > 0.3, 'and the flap flies up')
for (const [name, q] of Object.entries({ walk, run, stop, corner, leap })) assert(q.far < 0.34, `the strap holds it: ${name} ${q.far.toFixed(2)}`)
assert(caught / frames < 0.06, `the sleeve is in the bag in ${caught} of ${frames} frames`)

// Sample the raised centre of each row of leather in the doublet's frame.
// The first and last rows must follow the actual corners even as the
// hips turn against the shoulders. The buckle comes after row 96.
const chest = new Matrix4()
const row = i => cloth.getVertexPosition(strap[14 * i + 6], new Vector3()).applyMatrix4(chest)
let left = Infinity, right = -Infinity
function checkStrap() {
  actor.root.updateMatrixWorld(true)
  chest.copy(actor.spine.matrixWorld).invert()
  bag.multiplyMatrices(chest, actor.satchel.matrixWorld)
  chest.multiply(cloth.matrixWorld)
  for (const [i, x] of [[0, -0.105], [96, 0.105]]) {
    const ring = new Vector3(x, 0.085, 0).applyMatrix4(bag)
    assert(row(i).distanceTo(ring) < 0.0001, 'strap pulled away from the bag')
  }
  // Below the shoulder blade, a loaded strap should follow a nearly
  // straight path, clear of the hollow in the small of the back.
  const top = row(72), end = row(96), middle = row(84)
  for (let i = 76; i < 96; i += 4) {
    const line = top.clone().lerp(end, (i - 72) / 24)
    assert(row(i).distanceTo(line) < 0.018, 'kink in the strap')
  }
  assert(middle.z < -0.14, 'strap sank into the doublet')
  left = min(left, middle.x)
  right = max(right, middle.x)
}
go(90, { speed: 6.3, look: checkStrap })
assert(right - left > 0.014, 'the pull on the bag never reached the middle of the back')

// Set down elsewhere, it arrives hanging. A long frame does not throw it.
s.x += 400
go(1)
assert(actor.satchel.position.distanceTo(rest) < 0.06, 'it comes along to a new place')
for (const dt of [0.19, 0.4, 0, 0.09]) {
  hang(actor, dt, { ground: 0 })
  assert(actor.satchel.position.distanceTo(rest) < 0.34)
}
// A caller may still take the quay he has jumped from for the ground.
go(40, { speed: 6.3 })
let still_ = 0
for (let i = 0; i < 30; i++) {
  s.x += 6.3 * DT * sin(s.angle)
  s.z += 6.3 * DT * cos(s.angle)
  s.clock += DT
  pose(f, s)
  const b = hang(actor, DT, { ground: actor.root.position.y + 3 })
  assert(b.knock < 20, 'the ground does not strike it from above')
  if (actor.satchel.position.distanceTo(rest) < 1e-3) still_++
}
assert(still_ < 4, 'it goes on swinging')
// The setting for the swing can hold it fast.
const was = S.motion.satchel
S.motion.satchel = 0
assert(go(60, { speed: 6.3 }).far < 1e-6, 'at nought the bag does not swing')
S.motion.satchel = was

// Measure sustained motion separately from the larger swing as he sets off.
for (const speed of [2.14, 6.3]) {
  go(90, { speed })
  const stride = go(150, { speed })
  const travel = span(stride).length()
  assert(travel > 0.01 && travel < (speed < 3 ? 0.06 : 0.085), `satchel travel at ${speed} m/s was ${travel} m`)
  assert(stride.twist < 0.2 && stride.turnStep < 0.06, 'bag twists or jerks in stride')
  assert(stride.pen < 0.09 && stride.flap < 0.12, 'quill or flap whips back and forth in stride')
}
assert(corner.twist < 0.31 && corner.turnStep < 0.09, 'bag spins in a running turn')
// An instantaneous change of heading should carry the bag with the hip.
s.angle += PI
const reverse = go(48, { speed: 2.14 })
assert(reverse.twist < 0.3 && reverse.far < 0.13, 'satchel swung through Will on a reversal')
console.log(`Satchel: walk ${(100 * span(walk).length()).toFixed(0)} cm, run ${(100 * span(run).length()).toFixed(0)} cm, jump up ${(100 * (leap.high.y - rest.y)).toFixed(0)} cm; sleeve in it ${caught}/${frames}.`)
