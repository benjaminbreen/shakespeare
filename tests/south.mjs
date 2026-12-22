// The way from Paul's Cross round the cathedral and down Paul's Wharf Hill
// to the river. Walks it with the real controls and checks the ground,
// the edges of the streets, running and jumping on the slope, the camera
// and the save.
//
//   node tests/south.mjs          checks
//   node tests/south.mjs shots    and pictures in review/south
import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { heightAt } from '../src/world/ground.js'
import { patch, junctions, fronts, wharfEdge, stair, axis } from '../src/south/plan.js'

const shots = process.argv.includes('shots')
const game = await start({
  hmr: false,
  source: process.argv.includes('--file') ? 'release/Shakespeare in Trouble.html' : 'dev',
  out: 'review/south',
  log: (s) => s.startsWith('!') && console.log(s),
})
// This check walks Will on fixed lines, so it asks for the street without carts.
await game.open('city', '', { query: 'traffic=off' })
const failures = []
const check = (ok, message) => {
  if (!ok) failures.push(message)
  console.log((ok ? 'ok   ' : 'FAIL ') + message)
}
const n = (v) => +v.toFixed(2)
const where = async () => (await game.state()).p
const action = async () => (await game.state()).motion?.action

// The table in Route.md, by junction: the fall from the churchyard, in metres.
const table = {
  door: 0,
  chain: -1.2,
  carter: -2.2,
  knight: -3.7,
  brow: -6.4,
  thames: -10.2,
  head: -10.6,
  foot: -12.95,
}
// Node has no district, so it reads the plan's patch directly.
const ground = (x, z) => {
  const b = patch.bounds
  return x >= b.x && x <= b.X && z >= b.z && z <= b.Z ? patch.at(x, z).y : heightAt(x, z)
}
for (const [k, [x, z]] of Object.entries(junctions))
  check(Math.abs(ground(x, z) - table[k]) < 0.06, `plan at ${k}: ${n(ground(x, z))} against the table's ${table[k]}`)

// From Paul's Cross round the east end and down to the stair.
const route = [
  ['Paul’s Cross', [-4, -86]],
  ['east end', [-12, -72.4]],
  ['alley', [-24, -70.5]],
  ['past the choir', [-34, -70.5]],
  ['school', [-62, -66]],
  ['south churchyard', [-62, -110]],
  ['turn', [-62, -134]],
  ['transept', [-86, -134]],
  ['door', [-86, -158]],
  ['cloister', [-100, -176]],
  ['gate', [-100, -192]],
  ['before the chain', [-109.5, axis - 2.45]],
  ['chain', [-113.5, axis - 2.45]],
  ['carter', [-134, axis]],
  ['knight', [-164.5, axis]],
  ['brow', [-201.5, axis]],
  ['thames', [-237.5, axis]],
  ['head', [-258.8, axis]],
  ['foot', [-265.2, axis]],
]
await game.at(-4, -86, 0)
for (const [name, target] of route) {
  await game.goto(target, { within: 0.45, limit: 40 })
  const [x, y, z] = await where()
  const near = Math.hypot(x - target[0], z - target[1])
  const off = Math.abs(y - ground(x, z))
  check(near < 0.9 && off < 0.04, `walk to ${name}: at ${n(x)}, ${n(z)}, height ${n(y)}, ground ${n(ground(x, z))}`)
  if (shots && ['door', 'carter', 'knight', 'thames'].includes(name)) await game.shot('walk-' + name, { quiet: true })
}

// Push into each remaining solid wall for three seconds. The wharf and
// stair now lead into the river and are checked separately below.
const pushes = [
  ['through the wall beside the Paul’s Head door', [-120, axis], 180, (x, z) => z < fronts.chainEast],
  ['into the Bakehouse', [-120, axis], 0, (x, z) => z > fronts.chainWest],
  ['past the cart in Carter Lane', [-134, -186], 180, (x, z) => z < -180.5],
  ['into the blind house in Carter Lane', [-134, -218.5], -90, (x, z) => x > -136.65],
  ['through the Knightrider Street gate', [-164.5, -186], 180, (x, z) => z < -180],
  ['into Doctors’ Commons', [-185, axis], 0, (x, z) => z > fronts.hillWest],
  ['into Derby House gateway', [-181.5, axis], 180, (x, z) => z < fronts.hillEast + 0.5],
  ['down Thames Street east', [-237.5, -186], 180, (x, z) => z < -175],
]
for (const [name, at, heading, ok] of pushes) {
  await game.at(at[0], at[1], heading)
  await game.hold('w', 3)
  const [x, y, z] = await where()
  check(ok(x, z) && Math.abs(y - ground(x, z)) < 0.04, `cannot go ${name}: stopped at ${n(x)}, ${n(z)}`)
}

// Past that house Carter Lane is open and runs on west to Blackfriars
// (london/plan.js).
await game.at(-134, -208, 0)
// The streets' animals are made a few milliseconds a frame, so on a fast
// machine this walk could be over before a cart that should not be there
// set out. Wait for them, then look for one.
const animals = (f) => game.page.evaluate(f)
for (let i = 0; i < 150 && !(await animals(() => window.streetAnimals.city.ready)); i++) await game.steps(20)
check(await animals(() => window.streetAnimals.city.ready), 'the animals of the streets are made')
await game.seconds(4)
const out = await animals(() => window.streetAnimals.city.audit().map((a) => a.kind).filter((k) => /^(team|drove)/.test(k)))
check(!out.length, `traffic=off leaves the roads empty: ${out.join(', ') || 'none out'}`)
for (const target of [[-134, -226], [-127, -238], [-98, -269]]) {
  await game.goto(target, { within: 0.45, limit: 40 })
  const [x, y, z] = await where()
  check(
    Math.hypot(x - target[0], z - target[1]) < 0.9 && Math.abs(y - ground(x, z)) < 0.04,
    `Carter Lane west: at ${n(x)}, ${n(z)}, height ${n(y)}, ground ${n(ground(x, z))}`,
  )
}

// The moored wherry lies off the foot of the stair. Enter the water at
// its side and check that the quay farther west has no invisible rail.
for (const [x,z] of [[-256,-200],[-265,axis-1.1]]) {
  await game.at(x,z,-90)
  await game.hold('w',3)
  const state = await game.state()
  check(state.swimming && state.p[0] < wharfEdge, 'swimming clear of ' + [x,z] + ' to ' + state.p.map(n))
}

// Running down the steepest stretch never leaves the ground.
await game.at(-205, axis, -90)
const page = game.page
await page.keyboard.down('Shift')
await page.keyboard.down('w')
const seen = new Set()
let worst = 0
for (let i = 0; i < 45; i++) {
  await game.steps(2)
  const q = await game.state()
  seen.add(q.motion?.action)
  worst = Math.max(worst, Math.abs(q.p[1] - ground(q.p[0], q.p[2])))
}
await page.keyboard.up('w')
await page.keyboard.up('Shift')
check(!seen.has('air') && worst < 0.04, `running downhill: ${[...seen].join(', ')}; most off the ground ${n(worst)}`)

// A jump on the steepest stretch comes down on the slope.
await game.at(-226, axis, -90)
await game.steps(10)
await page.keyboard.down('w')
await game.steps(8)
await game.key('Space', 1)
let flew = false
for (let i = 0; i < 40; i++) {
  await game.steps(1)
  if ((await action()) === 'air') flew = true
}
await page.keyboard.up('w')
await game.steps(20)
{
  const [x, y, z] = await where()
  check(
    flew && (await action()) !== 'air' && Math.abs(y - ground(x, z)) < 0.04,
    `jump on the slope: landed at ${n(x)}, height ${n(y)}, ground ${n(ground(x, z))}`,
  )
}

// The camera stays above the ground looking up the hill from the wharf.
for (const [pitch, first] of [
  [-0.185, false],
  [0.2, false],
  [0.5, false],
  [-0.4, true],
  [0.3, true],
]) {
  await game.at(-252, axis, 90, pitch, first)
  await game.steps(20)
  const [cx, cy, cz] = (await game.state()).cam
  check(cy > ground(cx, cz) + 0.15, `camera ${first ? 'first person' : 'behind'} at pitch ${pitch}: ${n(cy)} over ${n(ground(cx, cz))}`)
}
// And walking up the hill with the camera behind him.
await game.at(-238, axis, 90, -0.185)
await page.keyboard.down('w')
let lowest = 9
for (let i = 0; i < 30; i++) {
  await game.steps(2)
  const [cx, cy, cz] = (await game.state()).cam
  lowest = Math.min(lowest, cy - ground(cx, cz))
}
await page.keyboard.up('w')
check(lowest > 0.15, `camera walking uphill: lowest ${n(lowest)} over the ground`)

// The save keeps him on the wharf.
await game.at(-250, -197, 90)
await game.steps(10)
const before = await where()
await game.reload()
await game.steps(10)
const after = await where()
check(
  Math.hypot(after[0] - before[0], after[2] - before[2]) < 0.3 && Math.abs(after[1] - before[1]) < 0.04,
  `save and reload: ${before.map(n)} then ${after.map(n)}`,
)
const name = await game.page.evaluate(() => document.getElementById('place')?.textContent || '')
if (name) check(name.includes('Paul’s Wharf'), `place after reload: ${name}`)

if (shots) {
  const views = [
    ['east-end', -17, -70.6, -90, 0.05],
    ['past-the-school', -40, -67, -90, 0.05],
    ['south-churchyard', -62, -98, 0, 0.05],
    ['south-door', -88, -150, 0, 0.05],
    ['chain-down', -109, axis, -90, -0.02, true],
    ['carter-crossing', -134, -197, 180, 0.02],
    ['knight-crossing', -164.5, -191, 0, 0.02],
    ['thames-crossing', -237.5, -189, -90, 0.02],
    ['wharf', -256, axis, -90, 0],
    ['back-up', -250, -196, 99, -0.3, true],
  ]
  for (const [name, x, z, h, pitch, first = false] of views) {
    await game.at(x, z, h, pitch, first)
    await game.steps(30)
    await game.shot(name, { quiet: true })
  }
  await game.cam([-255.5, -8.2, -199.5], [-264, -12.6, -194], 55, false)
  await game.shot('stair', { quiet: true })
  await game.free()
  for (const [hour, sky] of [
    ['morning', 'mist'],
    ['night', 'clear'],
  ]) {
    await game.time(hour)
    await game.weather(sky)
    await game.at(-109, axis, -90, -0.02, true)
    await game.steps(30)
    await game.shot(`chain-down-${hour}-${sky}`, { quiet: true })
    await game.at(-256, axis, -90, 0)
    await game.steps(30)
    await game.shot(`wharf-${hour}-${sky}`, { quiet: true })
  }
}

check(!game.errors.length, 'no console errors' + (game.errors.length ? ': ' + game.errors[0].slice(0, 300) : ''))
await game.close()
if (failures.length) {
  console.log(failures.length + ' failed')
  process.exit(1)
}
console.log('south: all checks passed')
