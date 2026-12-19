import assert from 'node:assert/strict'
import { agility } from '../../src/play/agility.js'
import { yardRope, yardDecks } from '../../src/play/route.js'

const s = {}
const moves = agility(
  s,
  false,
  () => {},
  () => false,
)
const stage = yardDecks.find((d) => d.name === 'stage')
const gallery = yardDecks.find((d) => d.name === 'gallery')
let rolls = 0
function place(x, z, y = 0, angle = Math.PI, clear) {
  moves.reset()
  Object.assign(s, { x, z, y, angle, vx: 0, vz: 0, speed: 0 })
  moves.setCourse({
    decks: yardDecks,
    rope: yardRope,
    vault: true,
    roll: true,
    clear,
    random() {
      rolls++
      return 0.99999
    },
  })
}
function step(frames, x = 0, z = 0) {
  for (let i = 0; i < frames; i++) {
    moves.drive(x, z, 10, 1 / 60)
    s.x += s.vx / 60
    s.z += s.vz / 60
    assert.ok(Number.isFinite(s.x + s.y + s.z + s.angle))
  }
}
function until(action) {
  for (let i = 0; i < 240; i++) {
    if (moves.debug().action === action) return
    step(1)
  }
  assert.fail(JSON.stringify(moves.debug()))
}

// The stage is too high for a sure catch from the paving. There is a
// single roll on take-off, even if the guide has been open a long time.
place(0, 7)
step(60)
assert.ok(moves.guide().odds < 1)
assert.equal(rolls, 0)
moves.jump()
until('slip')
step(20)
assert.match(moves.guide().text, /Catch yourself/)
moves.jump()
until('hang')
assert.equal(rolls, 1)
assert.ok(Math.abs(s.y + s.motion.grip.hand.y - stage.top) < 1e-6)
step(1, 0, 1)
moves.jump()
assert.equal(s.motion.leap, 'dismount')
assert.ok(s.vz > 0 && s.motion.vy > 0)

place(0, 7)
moves.jump()
until('slip')
until('land')
assert.equal(s.y, 0)
assert.equal(rolls, 2)

// A sprint to the rope makes a risky jump certain. Wait out a whole
// pass, then make the crossing in each direction.
for (const direction of [-1, 1]) {
  const from = direction < 0 ? stage : gallery
  const to = direction < 0 ? gallery : stage
  place(0, yardRope.z - direction * 4.67, from.top, direction < 0 ? Math.PI : 0)
  assert.ok(moves.guide().odds < 1)
  s.vz = direction * 5
  s.speed = 5
  assert.equal(moves.guide().odds, 1)
  moves.jump()
  until('swing')
  step(118)
  assert.equal(moves.guide().odds, 0)
  for (let i = 0; i < 150 && moves.guide().odds !== 1; i++) step(1)
  assert.equal(moves.guide().odds, 1)
  moves.jump()
  until('hang')
  assert.equal(s.motion.grip.edge.name, to.name)
  assert.ok(s.motion.grip.crossed)
  step(70, 0, direction)
  assert.equal(s.y, to.top)
  assert.equal(rolls, 2)
}

// Contact with a wall before the lip keeps the jump in free flight.
place(0, 7, 0, Math.PI, (x, z) => z > 6.65)
assert.equal(moves.guide(), null)
moves.jump()
step(15)
assert.equal(moves.debug().action, 'air')
place(3.85, 2, 2.65)
s.vz = -5
s.motion.air = true
s.motion.vy = -7.3
until('roll')
until('idle')
assert.equal(s.y, 0)
console.log('Checked grip recovery, failed catches, momentum, swing timing, obstruction and landing rolls.')
