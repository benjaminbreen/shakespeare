// Run after tests/west.mjs writes review/cheap-map.json for the current build.
// Feed normal movement into the world, including traffic, inertia and collisions.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { community } from '../src/cheap/clock.js'
import { distance } from '../src/cheap/course.js'
import { roll } from '../src/people.js'
import { greyhound, landmarks } from '../src/west/walk.js'
import { roads } from '../src/world/streets.js'

const solids = JSON.parse(readFileSync(new URL('../review/cheap-map.json', import.meta.url)))
const [shop, door] = greyhound
assert(
  solids.some((b) => b.high === 'lintel' && b.x < shop && b.X > shop && b.z < door && b.Z > door),
  'Run node tests/west.mjs to capture a current Western Walk map first',
)
const none = () => {}
const game = community({
  seed: 1593,
  player: roll[2],
  solids,
  memories: {},
  effect: none,
  hit: none,
  hear: none,
  announce: none,
  record: none,
})
const p = game.will
const { minX, minZ, maxX, maxZ } = game.sim.limits
const fmt = (p) => [p.x.toFixed(2), p.z.toFixed(2)].join(', ')
const start = [p.x, p.z]
function visit(name, waypoints) {
  for (const [x, z] of waypoints) {
    const goal = { x, z }
    assert(game.road.clear(goal, p.r), name + ' obstructed at ' + fmt(goal))
    const budget = Math.ceil(60 * (5 + distance(p, goal) / 2))
    for (let tick = 0; tick < budget && distance(p, goal) > 0.29; tick++) {
      const speed = Math.min(4.28 / distance(p, goal), 4)
      game.step({ x: (x - p.x) * speed, z: (z - p.z) * speed })
      assert(p.x >= minX && p.x <= maxX && p.z >= minZ && p.z <= maxZ, 'Left the map at ' + fmt(p))
      assert(game.road.clear(p, 0.12), 'Entered a solid at ' + fmt(p))
    }
    assert(distance(p, goal) <= 0.29, name + ' stuck at ' + fmt(p) + ' heading for ' + fmt(goal))
  }
  console.log(game.sim.clock.toFixed(1) + ' s', name, fmt(p))
}
const approach = [
  [2.8, -7],
  [2.8, -16],
  [1, -30],
]
const north = [
  [4.6, -38],
  [5.2, -47],
  [8.6, -53],
  [8.65, -73.5],
]
const south = [
  [-4.5, -37],
  [-5.76, -47],
  [-9.5, -54],
  [-10, -73.5],
]
const shopDoor = [
  [shop - 3, door],
  [shop, door],
  [shop + 2.5, door],
]
const southYard = [
  [-10, -81],
  [-3, -87],
  [12, -89],
]
const back = (points) => points.slice().reverse()
visit('Cheapside', approach)
visit('North of St Michael', north)
visit('Passage under the tower', [[0, -73.5], south.at(-1)])
visit('Into the churchyard', southYard)
visit('Inside the White Greyhound', shopDoor)
visit('At Paul’s Cross', [...back(shopDoor), [9, -94], [0.25, -96.7]])
assert.equal(landmarks(p)?.[1], 'hill')
visit('South of St Michael', [...back(southYard), ...back(south)])
visit('Return to Cheapside', [...back(approach), start])
game.day(2)
visit('North approach after market', [...approach, ...north, [9, -80], [14, -87], ...shopDoor])
visit('Back through the tower', [
  ...back(shopDoor),
  [14, -87],
  [9, -80],
  north.at(-1),
  [0, -73.5],
  ...back(south),
  ...back(approach),
  start,
])

// Lanes run out through the houses behind both rows: Friday Street to the
// south, and Foster Lane, Gutter Lane, Wood Street and Milk Street to the
// north. Will may pass through these houses only on a street the plan names.
// Any other ground he can reach between their fronts and backs is a stray
// gap. Behind the northern houses the surveyed quarter begins and is open
// ground (open() in london/city.js), so on that side the search stops at the
// back of the shallowest house. Bread Street and the lanes beyond Milk Street
// are east of the market simulation's limit.
if (process.argv.includes('--bounds')) {
  const step = 0.25
  const front = 26,
    back = 32
  const left = minX + p.r,
    top = minZ + p.r
  const w = Math.floor((maxX - p.r - left) / step) + 1
  const d = Math.floor((maxZ - p.r - top) / step) + 1
  const seen = new Uint8Array(w * d)
  const queue = [Math.round((p.x - left) / step) + w * Math.round((p.z - top) / step)]
  seen[queue[0]] = 1
  const lanes = roads.filter((q) => q.district === 'city' && q.width).flatMap(({ name, width, points }) =>
    points.slice(1).map(([X, Z], i) => ({ name, width, x: points[i][0], z: points[i][1], X, Z })))
  const lane = (x, z) => lanes.find((s) => {
    const dx = s.X - s.x, dz = s.Z - s.z
    const t = Math.max(0, Math.min(1, ((x - s.x) * dx + (z - s.z) * dz) / (dx * dx + dz * dz)))
    return Math.hypot(x - s.x - t * dx, z - s.z - t * dz) <= (s.width + step) / 2
  })
  const stray = []
  // The lanes Will has followed out to the far side of the houses.
  const reached = new Set()
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head]
    const x = left + (i % w) * step,
      z = top + Math.floor(i / w) * step
    if (!game.road.clear({ x, z }, p.r)) continue
    if (z > -35 && Math.abs(x) > front && x < back) {
      const on = lane(x, z)
      if (!on) stray.push((x < 0 ? 'south' : 'north') + ' at ' + fmt({ x, z }))
      else if (x < left + step || x > back - step) reached.add(on.name)
    }
    for (const j of [i - 1, i + 1, i - w, i + w]) {
      if (seen[j] !== 0 || Math.abs((j % w) - (i % w)) > 1) continue
      queue.push(j)
      seen[j] = 1
    }
  }
  assert.deepEqual(stray.slice(0, 12), [], stray.length + ' steps of unexpected gap behind Cheapside')
  assert.deepEqual([...reached].sort(), ['Foster Lane', 'Friday Street', 'Gutter Lane', 'Milk Street', 'Wood Street'],
    'The lanes open behind Cheapside have changed')
  console.log('Open behind Cheapside: ' + [...reached].join(', ') + '. No stray gaps in either row')
}
