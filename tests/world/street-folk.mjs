// The people of the surveyed streets (src/london/townsfolk.js) on a town
// with no drawing. Will walks from Ludgate to Holborn and back: people
// come and go with him, keep off the houses and stay within the budget;
// the same people stand at the same doors when he returns; a cutpurse is
// chased and two hawkers quarrel over a pitch.
import assert from 'node:assert/strict'
import { population } from '../../src/town/population.js'
import { roll } from '../../src/people.js'
import { quarter } from '../../src/london/plots.js'
import { townsfolk, budget } from '../../src/london/townsfolk.js'
import { stir } from '../../src/london/stir.js'

const plan = quarter('city')
// The street lots in 40 m cells, as city.js bins them.
const size = 40,
  cells = new Map()
for (const lot of plan.plots) {
  if (lot.back) continue
  const i = Math.floor(lot.x / size),
    j = Math.floor(lot.z / size),
    k = i * 1024 + j
  if (!cells.has(k)) cells.set(k, { x: (i + 0.5) * size, z: (j + 0.5) * size, lots: [] })
  cells.get(k).lots.push({ ...lot, y: 0, model: { seed: lot.seed, width: lot.width, depth: lot.depth, levels: lot.levels, district: 'city' } })
}
const solid = (x, z, r = 0.28) => !!plan.obstruction(x, z, r)
const context = {
  id: 'city', bank: false, plan, cells, size, spots: [],
  height: () => 0, solid, toPlace: (x, z) => [x, z], fromPlace: (x, z) => [x, z], turn: 0, lift: 0,
}

const world = population({
  seed: 1593, player: roll[0], cast: [],
  bounds: { minX: -3, maxX: 3, minZ: -3, maxZ: 3 },
  beyond: () => true,
})
world.will.props = { items: [], index: -1 }
const town = { admit: (row, zone) => world.admit(row, zone), dismiss: (s) => world.dismiss(s) }
let weather = 0
const host = {
  sim: world.sim, town, world, effect: () => {}, layout: () => world.layout, root: null,
  will: world.will, hour: () => world.period, seed: 1593, weather: () => weather,
}
const layer = townsfolk(context)
layer.attach(host)
const live = () => layer.debug().live

const stuck = []
let most = 0,
  stepCost = 0,
  steps = 0
function run(seconds, check = () => {}) {
  for (let i = 0; i < seconds * 60; i++) {
    const t0 = performance.now()
    world.step({ x: 0, z: 0 })
    layer.update()
    stepCost += performance.now() - t0
    steps++
    most = Math.max(most, live().length)
    for (const p of live()) {
      assert(!solid(p.x, p.z, 0.02), p.name + ' (' + p.title + ') stood in a house at ' + p.x.toFixed(1) + ', ' + p.z.toFixed(1))
      // Someone trying to walk who has not moved for ten seconds is stuck.
      const busy = p.action === 'walk' && p.speed < 0.08 && !p.order && !(p.speech?.until > world.sim.clock)
      p.stillFor = busy ? (p.stillFor || 0) + 1 / 60 : 0
      if (p.stillFor > 10 && !p.reported) {
        p.reported = true
        if (process.env.STUCK) console.log('STUCK', p.title, p.x.toFixed(2), p.z.toFixed(2), 'goal', p.street.goal?.x?.toFixed(2), p.street.goal?.z?.toFixed(2), 'u', p.street.u?.toFixed(1), '/', p.street.path?.length.toFixed(1), 'avoid', JSON.stringify(p.avoid), 'order', !!p.order, 'pitch', p.street.pitch, 'home', JSON.stringify(p.street.home), 'stay', p.stay, 'nb', (p.neighbours||[]).length, 'vx', p.vx.toFixed(2), p.vz.toFixed(2), 'react', !!p.react)
        stuck.push(p.title + ' at ' + p.x.toFixed(1) + ', ' + p.z.toFixed(1) + (p.street.act ? ' (' + p.street.act.kind + ')' : ''))
      }
    }
    check()
  }
}
const at = (x, z, a = 0) => world.warp(x, z, a)
const near = (x, z, r) => live().filter((p) => Math.hypot(p.x - x, p.z - z) < r)

// Ludgate in the morning.
at(-32, -290, Math.PI)
run(20)
const ludgate = live()
assert(ludgate.length >= 10, 'only ' + ludgate.length + ' people at Ludgate')
for (const p of ludgate) assert(Math.hypot(p.x + 32, p.z + 290) < budget.range + 25, p.name + ' is far from Will')
const doors = new Map(ludgate.filter((p) => p.street.post).map((p) => [p.id, [p.name, p.street.post.x, p.street.post.z]]))
assert(doors.size >= 6, 'too few at the doors: ' + doors.size)
console.log('Ludgate:', ludgate.length, 'people;', [...new Set(ludgate.map((p) => p.title))].join(', '))

// Up to Holborn: the Ludgate people are put away, others come.
at(150, -520, Math.PI)
run(20)
const holborn = live()
assert(holborn.length >= 6, 'only ' + holborn.length + ' people in Holborn')
assert(!holborn.some((p) => doors.has(p.id)), 'someone from Ludgate followed Will to Holborn')
for (const p of holborn) assert(Math.hypot(p.x - 150, p.z + 520) < budget.range + 25, p.name + ' was left behind at ' + p.x.toFixed(0) + ', ' + p.z.toFixed(0))
console.log('Holborn:', holborn.length, 'people;', [...new Set(holborn.map((p) => p.title))].join(', '))

// Back to Ludgate: the same people at the same doors.
at(-32, -290, Math.PI)
run(20)
let same = 0
for (const p of live()) {
  const was = doors.get(p.id)
  if (!was) continue
  assert.equal(p.name, was[0], 'a different person at ' + p.id)
  assert.equal(p.street.post.x, was[1])
  same++
}
assert(same >= 4, 'only ' + same + ' of the Ludgate doors had their people back')
assert(most <= budget.people, 'the cast grew to ' + most)

// A cutpurse at the ring by West Smithfield, with a victim who feels it.
at(238, -322, -Math.PI / 2)
run(12)
const { law } = layer.debug()
let theft = null
for (let i = 0; i < 40 && !theft; i++) {
  run(1)
  theft = law.theft()
}
assert(theft, 'no cutpurse came to the crowd at Smithfield')
theft.sure = 1
const stages = new Set()
let chased = 0
const heard = []
const off = stir.on((e) => heard.push(e.kind))
run(90, () => {
  const now = law.theft()
  if (!now && stages.has('chase')) stages.add('over')
  // The victim always feels it here.
  if (now) now.sure = 1
  if (process.env.TRACE && now && Math.round(world.sim.clock * 60) % 60 === 0) console.log(now.stage, now.thief.x.toFixed(1), now.thief.z.toFixed(1), now.victim.x.toFixed(1), now.victim.z.toFixed(1), now.thief.action, now.thief.speed.toFixed(2), now.victim.away, now.thief.street.act?.kind)
  if (now) stages.add(now.stage)
  if (now?.stage === 'chase') chased = Math.max(chased, now.chasers.length)
})
off()
assert(stages.has('chase'), 'the victim never raised the cry: ' + [...stages].join(', '))
assert(stages.has('dropped') || stages.has('gone'), 'the chase never ended')
assert(stages.has('over'), 'the cutpurse is still about')
assert(heard.includes('chase'), 'no chase on stir')
console.log('Cutpurse:', [...stages].join(' > '), '·', chased, 'gave chase')

// Two hawkers at one pitch in Holborn.
at(150, -520, Math.PI)
run(4)
const { put } = layer.debug()
const spot = layer.debug().made.graph.nearest(150, -512, 45)
const a = put('hawker', spot.x, spot.z, { pitches: 30 })
const b = put('apples', spot.x + 1.4, spot.z + 0.6, { pitches: 30 })
assert(a && b, 'could not place the hawkers')
a.humour = 'bold'
b.humour = 'merry'
a.street.pitch = b.street.pitch = world.sim.clock + 30
const from = { x: b.x, z: b.z }
let quarrelled = false
run(30, () => {
  if (a.speech?.until > world.sim.clock || b.speech?.until > world.sim.clock) quarrelled = true
})
assert(quarrelled, 'the hawkers never spoke')
assert(b.away || Math.hypot(b.x - from.x, b.z - from.z) > 4, 'the loser kept the pitch')
console.log('Hawkers: quarrelled, and', b.away ? 'the loser has gone' : 'the loser moved on ' + Math.hypot(b.x - from.x, b.z - from.z).toFixed(1) + ' m')

// Dusk empties the shops and brings out the watch; night leaves few.
world.day(1)
at(-32, -290, Math.PI)
run(25)
const dusk = live()
console.log('Dusk at Ludgate:', dusk.length, 'people;', [...new Set(dusk.map((p) => p.title))].join(', '))
assert(dusk.some((p) => /Watchman|Constable/.test(p.title)), 'no watch at Ludgate at dusk')
world.day(2)
run(25)
const night = live()
console.log('Night at Ludgate:', night.length, 'people;', [...new Set(night.map((p) => p.title))].join(', '))
assert(night.length < dusk.length && night.length <= 14, 'too many abroad at night: ' + night.length)

console.log('Stuck for ten seconds:', stuck.length ? stuck.join('; ') : 'nobody')
console.log('Street folk: at most', most, 'at once;', (stepCost / steps).toFixed(3), 'ms a step with the layer')
layer.detach()
assert.equal(world.guests.length, 0, 'guests left behind after detach')
