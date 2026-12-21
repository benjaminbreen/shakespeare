// node tests/world/wherry.mjs
// Send the wherry across both ways while the other boats keep moving.
import assert from 'node:assert/strict'
import { Group } from 'three'
import { makeReach } from '../../src/reach.js'
import { berths, rowingAt, wherryCourse } from '../../src/thames-water.js'

const scene = new Group()
const update = makeReach(scene)
// Hull half lengths and half beams from reach.js, excluding oars and rigging.
const hulls = { Sculler: [2.7, 0.775], Oars: [2.7, 0.775], 'Western barge': [7, 1.75], Lighter: [5, 1.6] }
const traffic = scene.children.filter((boat) => hulls[boat.name])
assert.equal(traffic.length, 12)

// A gap on any of the four hull axes separates the two rectangles.
function clearance(dx, dz, heading, boat) {
  const [length, beam] = hulls[boat.name]
  const a = Math.sin(heading), b = Math.cos(heading)
  const c = Math.sin(boat.rotation.y), d = Math.cos(boat.rotation.y)
  const gap = (x, z) => {
    const wherry = 2.7 * Math.abs(x * a + z * b) + 0.775 * Math.abs(x * b - z * a)
    const other = length * Math.abs(x * c + z * d) + beam * Math.abs(x * d - z * c)
    return Math.abs(dx * x + dz * z) - wherry - other * boat.scale.x
  }
  return Math.max(gap(a, b), gap(b, -a), gap(c, d), gap(d, -c))
}

// This first departure used to intersect a ferry in the middle channel.
let time = 11.616, closest = Infinity
const dt = 1 / 12, trips = 120
for (let i = 0; i < trips; i++) {
  update(time, 0)
  const ride = wherryCourse(i % 2 ? 'in' : 'out')
  assert.ok(Number.isFinite(ride.time) && ride.time > 0)
  let heading = i % 2 ? 0 : Math.PI
  while (ride.elapsed < ride.time) {
    ride.elapsed += dt
    time += dt
    const { position, heading: next, landed } = rowingAt(ride, time, heading, dt)
    assert.equal(landed, ride.elapsed >= ride.time)
    heading = next
    update(time, dt, 0, ride)
    for (const boat of traffic) {
      const dx = boat.position.x - position.x, dz = boat.position.z - position.z
      if (dx * dx + dz * dz > 15 * 15) continue
      const gap = clearance(dx, dz, heading, boat)
      assert.ok(gap > 0, `Trip ${i + 1} at ${ride.elapsed.toFixed(2)}s: ${boat.name} overlaps the wherry`)
      closest = Math.min(closest, gap)
    }
    if (landed) {
      const [x, z] = berths[i % 2 ? 0 : 'north']
      assert.ok(Math.hypot(position.x - x, position.z - z) < 1e-6)
    }
  }
  time += 6.27
}
assert.ok(Number.isFinite(closest), 'The wherry passed other traffic')
console.log(`Wherry: ${trips} crossings, minimum sampled hull clearance ${closest.toFixed(2)} m`)
