// The search for Will (src/town/search.js) in the surveyed streets, with no
// drawing. A theft is seen at Ludgate. The constable comes to
// the place and asks. He knows Will by his clothes and not in others; he
// runs him down if he stands, and loses him if he gets out of sight.
import assert from 'node:assert/strict'
import { population } from '../../src/town/population.js'
import { roll } from '../../src/people.js'
import { quarter } from '../../src/london/plots.js'
import { calling } from '../../src/london/callings.js'
import { townsfolk } from '../../src/london/townsfolk.js'
import { grounds } from '../../src/london/grounds.js'
import { search } from '../../src/town/search.js'
import { route, spread } from '../../src/world/routes.js'

const plan = quarter('city')
const size = 40, cells = new Map()
for (const lot of plan.plots) {
  if (lot.back) continue
  const i = Math.floor(lot.x / size), j = Math.floor(lot.z / size), k = i * 1024 + j
  if (!cells.has(k)) cells.set(k, { x: (i + 0.5) * size, z: (j + 0.5) * size, lots: [] })
  const model = { seed: lot.seed, width: lot.width, depth: lot.depth, levels: lot.levels, district: 'city' }
  cells.get(k).lots.push({ ...lot, y: 0, model, calling: calling({ lot, model, bank: false, poor: false }) })
}
const solid = (x, z, r = 0.28) => !!plan.obstruction(x, z, r)
const context = {
  id: 'city', bank: false, plan, cells, size, spots: [],
  height: () => 0, solid, toPlace: (x, z) => [x, z], fromPlace: (x, z) => [x, z], turn: 0, lift: 0, paved: () => true,
}
const sites = grounds(context, { make: () => null })
const world = population({
  seed: 1593, player: roll[0], cast: [], bounds: { minX: -3, maxX: 3, minZ: -3, maxZ: 3 }, beyond: () => true,
})
world.will.props = { items: [], index: -1 }
const town = { admit: (row, zone) => world.admit(row, zone), dismiss: (s) => world.dismiss(s) }
const layer = townsfolk(context, { fenced: (x, z, r) => sites.blocked(x, z, r) })
layer.attach({
  sim: world.sim, town, world, effect: () => {}, layout: () => world.layout, root: null,
  will: world.will, hour: () => world.period, seed: 1593, weather: () => 0,
})
world.day(0)
const { will, streets } = world
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// The City's own numbers are those of the London plan (atlas.js).
const find = (a, b) => route([a.x, a.z], [b.x, b.z])?.points.map(([x, z]) => ({ x, z, width: 4 }))
const points = (at, lo, hi) => spread([at.x, at.z], lo, hi).map(({ point: [x, z], walk }) => ({ x, z, walk })).filter((p) => streets.open(p.x, p.z, 0.3))

const plain = { hat: '', coat: 'doublet' }, capped = { hat: 'cap', coat: 'doublet' }, other = { hat: 'cap', coat: 'green' }
let look = plain, company = 0, hidden = false
const said = [], ends = [], trail = []
let held = null
const hunt = search({
  world, trail, look: () => look, hidden: () => hidden, company: () => company, joins: (s) => s.humour === 'bold',
  say: (text) => said.push(text), taken: (by) => (held = by), over: (h, how) => ends.push(how),
  ways: {
    toward(s, goal, track, t) {
      track.find = find
      return streets.toward(s, goal, track, t)
    },
    sight: (a, b) => streets.sight(a, b, 0.8), unseen: streets.unseen,
    corners: (at) => points(at, 9, 26),
    from: (at) => points(at, 26, 80).filter((n) => streets.unseen(n.x, n.z)).sort((a, b) => Math.abs(a.walk - 42) - Math.abs(b.walk - 42))[0],
    bring: (kind, at) => streets.bring(kind === 'watch' ? 'watchman' : 'constable', at, 7), send: streets.send,
  },
})
let cost = 0, most = 0, steps = 0
// Will goes along the streets towards a point, or stands.
function run(seconds, goal = null, pace = 0, until = () => false) {
  const way = { find }
  for (let i = 0; i < seconds * 60; i++) {
    if (goal && gap(will, goal) > 0.5) {
      const to = streets.toward(will, goal, way, world.sim.clock)
      const d = Math.max(0.01, gap(will, to))
      Object.assign(will, { x: will.x + ((to.x - will.x) / d) * pace / 60, z: will.z + ((to.z - will.z) / d) * pace / 60, speed: pace, angle: Math.atan2(to.x - will.x, to.z - will.z) })
    } else will.speed = 0
    const { x, z, speed, angle } = will
    world.step({ x: 0, z: 0 })
    Object.assign(will, { x, z, speed, angle, vx: 0, vz: 0 })
    layer.update()
    const last = trail.at(-1)
    if (!last || gap(last, will) > 3) trail.push({ x, z, t: world.sim.clock, look, seen: !hidden })
    const t0 = performance.now()
    hunt.step(1 / 60)
    const ms = performance.now() - t0
    cost += ms
    most = Math.max(most, ms)
    steps++
    if (until()) return true
  }
  return false
}
const stage = (name) => () => hunt.now?.stage === name
const theft = (marks) => ({ id: 'deed-1', what: 'theft', marks, named: false, saw: {}, thing: 'a purse' })
function begin(at) {
  look = plain
  company = 0
  hidden = false
  held = null
  said.length = ends.length = trail.length = 0
  hunt.stop()
  world.warp(at.x, at.z, 0)
  run(12)
  trail.length = 0
  run(0.1)
  const crier = layer.debug().live.sort((a, b) => gap(a, will) - gap(b, will))[0]
  assert(hunt.call({ deed: theft(plain), at: { x: will.x, z: will.z }, crier, name: 'at Ludgate' }))
}
const gate = { x: -32, z: -290 }

// He comes from out of sight to the place, and asks.
begin(gate)
const door = { ...gate }
const corner = points(gate, 34, 70).filter((n) => !streets.sight(gate, n, 0.8))[0]
assert(corner, 'nowhere to hide near Ludgate')
run(24, corner, 2.8, stage('coming'))
assert.equal(hunt.now.stage, 'coming')
const officer = hunt.now.officer
assert.equal(officer.title, 'Constable')
assert(gap(officer, door) > 20, 'he came from ' + gap(officer, door).toFixed(1) + ' m')
hidden = true
assert(run(40, corner, 2.8, stage('asking')), 'he never came to ask, ' + hunt.now?.stage)
assert(gap(officer, door) < 3)
assert(said.some((s) => /asking at Ludgate/.test(s)))
// Will has gone in at a door, so the trail stops there and he gives up.
assert(run(100, null, 0, () => !hunt.now), 'he never gave up: ' + hunt.now?.stage)
assert.equal(ends[0], 'lost')
assert(!held)
console.log('The constable came, asked, followed the way he was pointed and gave up.', said.join(' | '))

// In other clothes Will stands four metres in front of him.
function meet(as, ask) {
  begin(gate)
  hidden = true
  assert(run(50, corner, 2.8, stage('asking')))
  hidden = false
  look = as
  ask?.()
  const s = hunt.now.officer
  const notice = []
  for (let i = 0; i < 40 && hunt.now && hunt.now.stage !== 'after'; i++) {
    // Four metres off, as near to straight ahead of him as the houses allow.
    for (const off of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
      will.x = s.x + 4 * Math.sin(s.angle + off)
      will.z = s.z + 4 * Math.cos(s.angle + off)
      if (streets.sight(s, will, 0.8)) break
    }
    trail.length = Math.min(trail.length, 1)
    run(0.1)
    notice.push(hunt.now?.notice ?? 0)
  }
  return { stage: hunt.now?.stage, notice: Math.max(...notice) }
}
const inOther = meet(other)
assert.notEqual(inOther.stage, 'after')
assert.equal(inOther.notice, 0)
const inHat = meet(capped)
assert.notEqual(inHat.stage, 'after', 'a new hat does not hide a man who walks')
const inSame = meet(plain)
assert.equal(inSame.stage, 'after', 'he did not know the man he was told of')
const hid = meet(plain, () => (company = 5))
assert(hid.notice < inSame.notice && hid.stage !== 'after', 'company should cover him for a while')
console.log('He knew the clothes, passed other clothes by, and was slow to pick a man out of company.')

// Seen, and standing still: he is taken.
meet(plain)
assert(run(12, null, 0, () => held), 'he was not taken, ' + hunt.now?.stage)
assert(gap(held, will) < 1.6)
console.log('He was taken by', held.title + '.')
// He breaks loose and runs round a corner: they lose him.
hunt.bolt(1.2)
const away = points(will, 50, 110).filter((n) => !streets.sight(will, n, 0.8)).at(-1)
held = null
run(20, away, 6.3)
hidden = true
assert(run(120, null, 0, () => !hunt.now), 'still after him: ' + hunt.now?.stage)
assert(!held)
assert(said.some((s) => /lost sight/.test(s)))
console.log('He ran and they lost him.', said.slice(-3).join(' | '))

// Out of the ward he is let be.
begin(gate)
run(1)
world.warp(gate.x + 260, gate.z, 0)
run(1)
assert.equal(ends[0], 'away')
run(30)
assert(!layer.debug().live.some((p) => p.title === 'Constable' && gap(p, gate) < 60 && p.order), 'an officer was left behind')
console.log('Steps', steps, 'mean', (cost / steps).toFixed(4), 'ms, most', most.toFixed(2), 'ms')
assert(cost / steps < 0.1)
