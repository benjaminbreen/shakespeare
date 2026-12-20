// node tests/world/thames.mjs
// Where Bankside stands in the City's numbers, and the river between.
import assert from 'node:assert/strict'
import {
  frame,
  width,
  toLocal,
  toWorld,
  boxToWorld,
  yawToWorld,
  turnToWorld,
  midstream,
  shoreAt,
  riverInSight,
  haze,
} from '../../src/world/thames.js'
import { wharfEdge, water, axis, stair, mooring, patch, riverFront } from '../../src/south/plan.js'

const near = (a, b, e = 1e-9) => Math.abs(a - b) < e

// Reusing the shell must still follow an opening door, the arrival of
// furniture and its removal when the room goes out of range.
const closed = { x: 0, X: 1, z: 0, Z: 0.1 }
const swung = { x: 0, X: 0.1, z: 0, Z: 1 }
const parts = [closed]
const shell = boxToWorld({ ...closed, parts })
const door = shell.parts[0]
parts.push(swung)
assert.equal(shell.parts[0], door)
assert.deepEqual(shell.parts[1], boxToWorld(swung))
parts[0] = swung
parts.pop()
assert.deepEqual(shell.parts, [boxToWorld(swung)])

// There and back.
for (const [x, z] of [
  [0, 0],
  [2.5, -4.9],
  [-37.5, -88.3],
  [29, 14.6],
]) {
  const [X, Z] = toWorld(x, z)
  const [u, v] = toLocal(X, Z)
  assert.ok(near(u, x) && near(v, z), 'round trip of ' + x + ', ' + z)
}

// Bankside's quay line lies the width of the river south of the wharf edge,
// and the piles of its far waterfront (its z = -97.9) stand on the wharf's line.
assert.ok(near(toWorld(0, 0)[0], wharfEdge - width))
assert.ok(near(toWorld(0, -97.9)[0], wharfEdge))
// Its river, at -0.74 in its own numbers, lies at the level of the water.
assert.ok(near(-0.74 + frame.y, water))
// Its north is the City's north and its east the City's east.
assert.ok(toWorld(0, -10)[0] > toWorld(0, 0)[0], 'north')
assert.ok(toWorld(10, 0)[1] > toWorld(0, 0)[1], 'east')
// Its west stairs lie 40 m downstream of Paul's Wharf stair.
assert.ok(near(toWorld(2.5, -4.9)[1], axis + 40))

// A heading of 0 faces Bankside's north. In the City that is +X, which is
// the heading a quarter turn on. A figure's turn goes the other way.
const facing = (a) => [Math.sin(a), -Math.cos(a)]
const [fx, fz] = facing(yawToWorld(0))
assert.ok(near(fx, 1) && near(fz, 0))
assert.ok(near(yawToWorld(0.3) + turnToWorld(-0.3), 0), 'a heading and a turn are opposite senses')

// The wherry at Paul's Wharf lies off the foot of the stair, well short of
// the middle of the river, in water on the City's half.
const [mx, mz] = toLocal(mooring.x, mooring.z)
assert.ok(mz < -80 && mz > -97.9 && mx < 0, 'mooring ' + mx + ', ' + mz)
assert.equal(shoreAt(mooring.x), 'city')
assert.equal(shoreAt(toWorld(2.5, -4.9)[0]), 'bank')
assert.ok(near(midstream, wharfEdge - width / 2))
assert.ok(stair.foot > midstream)
// The City's ground patch stops at the middle of the river and gives the
// water's level there, so the two halves meet without a step.
assert.ok(near(patch.bounds.x, midstream))
assert.equal(patch.at(midstream + 1, axis + 60).y, water)

// The river is in sight from the south side of the cathedral down.
assert.ok(!riverInSight(0) && !riverInSight(-60) && riverInSight(-112) && riverInSight(frame.x))
// Cheapside keeps its haze. The air thins down the hill and over the water
// and thickens a little in Bankside's lane, never more than Cheapside's.
assert.equal(haze(0), 1)
assert.equal(haze(-40), 1)
assert.ok(near(haze(-150), 0.44) && near(haze(midstream), 0.44))
assert.ok(near(haze(frame.x - 30), 0.7))
for (let x = 0; x > frame.x - 60; x -= 1) assert.ok(haze(x) <= 1 && haze(x) >= 0.44 - 1e-9 && Math.abs(haze(x) - haze(x - 1)) < 0.03)

// The City's river front is built between two ends that lie on the bank.
assert.ok(riverFront.west < axis && riverFront.east > axis)
console.log('thames ok')
