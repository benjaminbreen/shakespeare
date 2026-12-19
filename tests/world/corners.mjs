// Exercise the actual hands on each side of a gallery. The route may
// change underneath them, but the loaded palm should stay on the board.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { makePerson } from '../../src/players.js'
import { agility, actionPose } from '../../src/play/agility.js'
import { yardDecks } from '../../src/play/route.js'
import { staging } from '../../src/play/scaffold.js'

const actor = makePerson('will', 36)
const s = {}
const moves = agility(
  s,
  false,
  () => {},
  () => false,
)
const deck = yardDecks.find((b) => b.name === 'gallery')
const dt = 1 / 60
let t = 0
function start(board = deck, clear) {
  moves.reset()
  moves.setCourse({ decks: [board], clear, scale: actor.height })
  Object.assign(s, {
    x: board.x,
    z: board.z + board.d / 2 - 0.36,
    y: board.top,
    angle: 0,
    speed: 0,
    vx: 0,
    vz: 0,
  })
}
const hands = () => actor.limbs.map(({ wrist }) => wrist.localToWorld(new Vector3(0, -0.069, 0)))
function step(x = 0, z = 0) {
  moves.drive(x, z, 10, dt)
  s.x += dt * s.vx
  s.z += dt * s.vz
  actor.root.position.set(s.x, s.y, s.z)
  actor.root.rotation.y = s.angle
  actor.update((t += dt), dt, s.speed)
  actionPose(actor, s)
  actor.root.updateMatrixWorld(true)
  assert.ok(Number.isFinite(s.x + s.z + s.y + s.angle))
}
function until(kind, x = 0, z = 0) {
  for (let i = 0; i < 430; i++) {
    if (moves.debug().action === kind) return
    step(x, z)
  }
  assert.fail(JSON.stringify(moves.debug()))
}

for (const dir of [-1, 1]) {
  start()
  moves.drop()
  until('hang')
  for (let i = 0; i < 4; i++) {
    const { nx, nz } = s.motion.grip.edge
    const axis = moves.guide().axis
    until('corner', dir * nz, -dir * nx)
    assert.notEqual(moves.guide().axis, axis)
    while (s.motion.grip.kind === 'corner') {
      const last = hands()
      const previous = s.angle
      step(dir * nz, -dir * nx)
      assert.ok(Math.abs(s.angle - previous) < 0.1)
      const x = Math.abs(s.x - deck.x) - deck.w / 2,
        z = Math.abs(s.z - deck.z) - deck.d / 2
      assert.ok(Math.abs(Math.hypot(Math.max(0, x), Math.max(0, z)) - 0.32) < 0.001)
      const palms = hands()
      assert.ok(palms.every((p, j) => p.distanceTo(last[j]) < 0.1))
      assert.ok(
        palms.some((p, j) => {
          const dx = Math.abs(p.x - deck.x) - deck.w / 2
          const dz = Math.abs(p.z - deck.z) - deck.d / 2
          return (
            Math.abs(p.y - deck.top) < 0.04 &&
            Math.abs(Math.max(dx, dz)) < 0.03 &&
            p.distanceTo(last[j]) < 0.01
          )
        }),
        'one planted palm through the turn',
      )
    }
    assert.equal(s.motion.grip.kind, 'hang')
    const face = s.motion.grip.edge
    assert.ok(face.nx === -dir * nz && face.nz === dir * nx)
  }
  moves.jump()
  until('idle')
  assert.equal(s.y, deck.top)
}

// Take a loose key on either side of the body. The nearer hand closes
// on the key ring while the other takes his weight on the same plank.
for (const dir of [-1, 1]) {
  start()
  moves.drop()
  until('hang')
  for (let i = 0; i < 53; i++) step(dir)
  const g = s.motion.grip
  const key = new Vector3(s.x + dir * 0.41, deck.top - 0.19, deck.z + deck.d / 2 + 0.1)
  g.pluck = { ...key, t: g.t }
  for (let i = 0; i < 9; i++) step(dir)
  const palm = hands()
  const held = actor.limbs.findIndex((l) => l.d === dir)
  assert.ok(palm[1 - held].distanceTo(key) < 0.025, 'fingers find the ring')
  assert.ok(Math.abs(palm[held].y - deck.top) < 0.035)
  moves.jump()
  for (let i = 0; i < 10; i++) step()
  assert.ok(hands()[held].distanceTo(palm[held]) < 0.005)
  until('mantle')
  until('idle')
  assert.equal(s.y, deck.top)
}

// A post on the arc blocks the transfer even with both endpoints free.
start(deck, (x, z) => Math.hypot(x - 3.22, z + 1.68) > 0.1)
moves.drop()
until('hang')
for (let i = 0; i < 290; i++) step(1)
assert.equal(moves.debug().action, 'hang')
assert.ok(s.x < 3)
assert.doesNotMatch(moves.guide().text, /turn the corner/)

// The turn can be resumed from the City's plain JSON save. A climb can
// be buffered before the second hand lands. Drop always acts at once.
for (const letGo of [false, true]) {
  start()
  moves.drop()
  until('hang')
  until('corner', -1)
  for (let i = 0; i < 28; i++) step(-1)
  s.motion = JSON.parse(JSON.stringify(s.motion))
  if (letGo) {
    moves.drop()
    assert.equal(moves.debug().action, 'air')
    until('idle')
    assert.equal(s.y, 0)
  } else {
    moves.jump()
    until('mantle', -1)
    until('idle')
    assert.equal(s.y, deck.top)
  }
}

// Round a scaffold to its ladder face. The rails stop further travel.
const board = staging[0]
start(board)
s.x += board.w / 2 - 0.37
s.z = board.z
moves.drop()
until('hang')
until('corner', 0, 1)
until('hang')
for (let i = 0; i < 40; i++) step(-1)
assert.ok(s.x - board.x >= 0.63)

// Catch a slip from above. Leave it too late and the same press does
// nothing. A deliberate C release must not catch its own ledge again.
for (const frames of [12, 23]) {
  start()
  until('air', 0, 2)
  for (let i = 0; i < frames; i++) step(0, 2)
  if (frames > 20) {
    assert.equal(moves.drop(), false)
    until('idle')
    assert.equal(s.y, 0)
    continue
  }
  assert.match(moves.guide().text, /Catch the edge/)
  assert.ok(moves.drop())
  while (s.motion.grip.kind === 'reach') {
    const last = hands()
    step()
    assert.ok(
      hands().every((p, j) => p.distanceTo(last[j]) < 0.29),
      'fall blends into reach',
    )
  }
  assert.equal(moves.debug().action, 'hang')
  moves.drop()
  assert.equal(moves.drop(), false)
}

console.log('Checked corner handholds in both directions, blocked corners, ladder rails and falling catches.')
