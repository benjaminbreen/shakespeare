// node tests/world/swimming.mjs
import assert from 'node:assert/strict'
import { DT, figure, tick } from '../../src/lab/encounter.js'
import { agility } from '../../src/play/agility.js'
import { swimming, hullContact } from '../../src/play/swimming.js'
import { frame, midstream } from '../../src/world/thames.js'
import { swimmable, southHeight, westWater, eastWater } from '../../src/world/riverways.js'
import { bridgeZ, bay, landings, bridgeHeight, shoreHeight } from '../../src/bridge/plan.js'
import { wharfEdge, water, patch } from '../../src/south/plan.js'
import { hulls, registerHull, strokes } from '../../src/thames-water.js'

const floor = (x, z) => bridgeHeight(x, z) ?? shoreHeight(x, z) ??
  (x < midstream ? southHeight(x, z) : patch.at(x,z).y)
const sounds = []
function walk(x, z) {
  const s = figure({ height: 177.5, shoulders: 0, hips: 0, weight: 0, name: 'Will' }, 0, x, z, Math.PI / 2)
  const sim = { clock: 0, elapsed: 0, people: [s], kick: 0, beyond: () => true }
  const sound = (name) => sounds.push(name)
  const moves = agility(s, {}, sound, () => false)
  const river = swimming(s, { swimmable }, floor, 1, sound, () => {})
  function step(n, x, z = 0) {
    for (let i = 0; i < n; i++) {
      const drive = s.motion.swim ? river.drive : moves.drive
      tick(sim, { x, z, drive, footing: river.footing, time: sim.clock }, [])
      assert(Number.isFinite(s.x + s.y + s.z + s.angle))
    }
  }
  return { s, step, moves }
}

// Take off on dry ground. The extra drop to the surface lengthens
// the flight. Tread, then press on to the steps and go back again.
{
  const { s, step, moves } = walk(frame.x - 1, landings[0].z)
  moves.jump()
  step(23, 5.18)
  assert(s.motion.swim && s.motion.air && s.y > 1.2)
  assert.equal(sounds[0], 'launch')
  step(76, 0)
  assert.equal(moves.debug().action, 'swim')
  assert(s.freeFeet && s.y < -1 && s.speed < 0.15)
  assert(sounds.includes('swim') && !sounds.includes('land'))
  assert(strokes.some((m) => m.w > 1))
  moves.jump()
  assert(!s.motion.air && !s.motion.queue)
  step(890, 5.18)
  assert(s.x > midstream && s.motion.swim)
  s.motion = JSON.parse(JSON.stringify(s.motion))
  step(950, 5.18)
  assert(s.x > wharfEdge && !s.freeFeet && !s.motion.swim)
  step(2010, -5.18)
  assert(s.x < frame.x && !s.motion.swim && !s.freeFeet)
}

// Both upstream and downstream limits should be felt as resistance in
// the water. Even a sustained sprint turns back before the last metre.
for (const [limit, direction] of [[westWater,-1], [eastWater,1]]) {
  const {s, step} = walk(midstream, limit-14*direction)
  step(540,0,5.18*direction)
  const distance = direction*(limit-s.z)
  assert(s.motion.swim && distance > 1 && distance < 10)
  step(180,0,-5.18*direction)
  assert(direction*(limit-s.z) > 12)
}

// A high quay stops a swimmer without trapping him. Approach the
// landing along the wall until his hands can reach a low edge.
{
  const { s, step } = walk(wharfEdge - 4, landings[0].z - 6)
  step(120, 5.18)
  assert(s.x < wharfEdge && s.motion.swim)
  step(260, -5.18)
  assert(s.x < wharfEdge - 8 && s.motion.swim)
}

// Same coordinates, two levels. Keep a walker above the shops and
// a swimmer below the deck. A solid pier still stops the swimmer.
{
  const x = frame.x + bay * 6.5
  const swimmer = walk(x, bridgeZ - 8)
  swimmer.step(168, 0, 5.18)
  assert(swimmer.s.motion.swim && Math.abs(swimmer.s.z - bridgeZ) < 1)
  swimmer.step(144, 5.18)
  assert(swimmer.s.x < frame.x + 7 * bay && swimmer.s.motion.swim)
  const walker = walk(x, bridgeZ)
  walker.step(140, 0, 5.18)
  assert(!walker.s.motion.swim && walker.s.z < bridgeZ + 3)
}

// Keep a moving hull out of the swimmer and the camera.
{
  const boat = { position: { x: 8, z: -15 }, rotation: { y: Math.PI / 2 }, scale: { x: 1 } }
  registerHull(0, boat, { length: 4, beam: 1, height: 0.8 })
  const s = { x: frame.x + 15.8, z: frame.z + 8, r: 0.28 }
  assert(hullContact(s.x, water, s.z))
  hullContact(s.x, water, s.z, s)
  assert(s.x > frame.x + 16.3)
  assert(!hullContact(s.x, water, s.z))
  boat.position.z -= 0.4
  assert(hullContact(s.x, water, s.z))
  hulls.length = 0
}
