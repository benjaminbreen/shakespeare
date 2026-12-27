// The people of the surveyed streets (src/london/townsfolk.js) on a town
// with no drawing, with the grounds layer's places marked. Will walks from Ludgate to Holborn and back: people
// come and go with him, keep off the houses and stay within the budget;
// the same people stand at the same doors when he returns; a cutpurse is
// chased and two hawkers quarrel over a pitch.
import { calling } from '../../src/london/callings.js'
import assert from 'node:assert/strict'
import { population } from '../../src/town/population.js'
import { roll } from '../../src/people.js'
import { quarter } from '../../src/london/plots.js'
import { townsfolk, budget } from '../../src/london/townsfolk.js'
import { stir } from '../../src/london/stir.js'
import { grounds } from '../../src/london/grounds.js'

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
  const model = { seed: lot.seed, width: lot.width, depth: lot.depth, levels: lot.levels, district: 'city' }
  cells.get(k).lots.push({ ...lot, y: 0, model, calling: calling({ lot, model, bank: false, poor: false }) })
}
const solid = (x, z, r = 0.28) => !!plan.obstruction(x, z, r)
const context = {
  id: 'city', bank: false, plan, cells, size, spots: [],
  height: () => 0, solid, toPlace: (x, z) => [x, z], fromPlace: (x, z) => [x, z], turn: 0, lift: 0, paved: () => true,
}
// The grounds layer runs first and marks its markets, fields and yards.
const sites = grounds(context, { make: () => null })
const fenced = (x, z, r) => sites.blocked(x, z, r)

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
const layer = townsfolk(context, { fenced })
layer.attach(host)
const live = () => layer.debug().live

const stuck = []
const inside = []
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
      if (fenced(p.x, p.z, 0.02) && !p.inside) {
        p.inside = true
        inside.push(p.title + ' at ' + p.x.toFixed(1) + ', ' + p.z.toFixed(1))
      }
      // Someone trying to walk who has not moved for ten seconds is stuck.
      const busy = p.action === 'walk' && p.speed < 0.08 && !p.order && !(p.speech?.until > world.sim.clock)
      p.stillFor = busy ? (p.stillFor || 0) + 1 / 60 : 0
      if (p.stillFor > 10 && !p.reported) {
        p.reported = true
        if (process.env.STUCK) console.log('STUCK', p.title, p.street.kind, p.x.toFixed(2), p.z.toFixed(2), p.street.buy?.phase, JSON.stringify(p.street.buy?.goal), JSON.stringify(p.street.act?.kind), p.street.path ? 'path' : '', JSON.stringify(p.street.home))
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
  if (process.env.TRACE && now && Math.round(world.sim.clock * 60) % 60 === 0) console.log(now.stage, now.thief.x.toFixed(1), now.thief.z.toFixed(1), now.victim.x.toFixed(1), now.victim.z.toFixed(1), now.thief.action, now.thief.speed.toFixed(2), now.victim.away, now.thief.street.act?.kind, JSON.stringify(now.thief.goal), JSON.stringify(now.thief.street.act?.way), JSON.stringify(now.thief.avoid))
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

// Eastcheap market: keepers at the stalls, buyers who haggle and go.
at(-158, 48, Math.PI / 2)
run(30)
const keepers = live().filter((p) => p.street.post?.type === 'stall')
const buyers = live().filter((p) => p.street.buy)
assert(keepers.length >= 6, 'only ' + keepers.length + ' stallholders at Eastcheap')
assert(keepers.some((p) => p.title === 'Butcher'), 'no butcher at Eastcheap')
for (const p of keepers) assert(Math.hypot(p.x - p.street.post.x, p.z - p.street.post.z) < 3, p.title + ' has wandered from the stall')
assert(buyers.length >= 3, 'only ' + buyers.length + ' buyers at Eastcheap')
const before = layer.debug().tally.bought
run(100)
const bought = layer.debug().tally.bought - before
assert(bought >= 2, 'nobody bought anything at Eastcheap')
console.log('Eastcheap:', keepers.length, 'at the stalls (' + [...new Set(keepers.map((p) => p.title))].join(', ') + '),', buyers.length, 'buyers,', bought, 'bargains in 100 s')

// A hawker who cries by a kept stall is driven off.
{
  const keeper = live().find((p) => p.street.post?.type === 'stall' && !p.street.act)
  const h = put('hawker', keeper.street.post.buyer.x, keeper.street.post.buyer.z, { pitches: 2 })
  assert(h, 'could not place a hawker at the market')
  const was = layer.debug().tally.driven
  run(12)
  assert(layer.debug().tally.driven > was, 'the stallholders let a hawker cry beside them')
  console.log('Market: a hawker was driven off')
}

// The butts in Finsbury Field: archers take turns and stop for Will.
const butt = layer.debug().made.ground.butts.find((b) => !b.guns)
// Will stands off to the side of the shooting line.
at(butt.line.x - butt.dz * 9, butt.line.z + butt.dx * 9, 0)
run(15)
const archers = live().filter((p) => p.title === 'Archer')
assert(archers.length >= 2, 'only ' + archers.length + ' archers at the butts')
const shot = new Set()
run(15, () => {
  for (const p of archers) if (p.action === 'point') shot.add(p.id)
})
assert(shot.size >= 2, 'the archers did not take turns')
const warned = layer.debug().tally.warned
at(butt.line.x + butt.dx * 12, butt.line.z + butt.dz * 12, 0)
run(3)
assert(layer.debug().tally.warned > warned, 'the archers shot on with Will on the range')
console.log('Butts:', archers.length, 'archers,', shot.size, 'took turns, and they stopped for Will on the range')

// Other grounds: someone at work at each near Will.
for (const [name, x, z, test] of [
  ['Moorfields', 199, 80, (p) => p.title === 'Whitster'],
  ['the Cross Keys', -125, 51, (p) => /Ostler|Tapster|Traveller|Carrier/.test(p.title)],
  ['Tower Hill', -150, 318, (p) => p.title === 'Idler'],
]) {
  at(x, z, 0)
  run(10)
  const n = live().filter(test).length
  assert(n >= 1, 'nobody at work at ' + name)
  console.log(name + ':', n, 'at work')
}
console.log('Inside the grounds’ solids:', inside.length ? inside.join('; ') : 'nobody')

// A ball kicked in Fleet Street: apprentices run to it and kick it on. The
// test keeps the ball here, as the loose layer does in the town.
{
  at(-27, -520, Math.PI)
  run(8)
  const { put } = layer.debug()
  for (let i = 0; i < 4; i++) put('apprentice', -27 + i, -516 - i * 1.5).humour = 'merry'
  const ball = { x: -27, z: -512, vx: 0, vz: 0 }
  let kicks = 0
  const kickers = new Set()
  const off = stir.on((e) => {
    if (e.kind !== 'kick' || Math.hypot(e.x - ball.x, e.z - ball.z) > 1.3) return
    kicks++
    kickers.add(e.by)
    ball.vx = e.vx
    ball.vz = e.vz
    ball.told = 0
  })
  let players = 0
  stir.emit({ kind: 'ball', x: ball.x, z: ball.z, t: world.sim.clock, vx: 0, vz: 0, r: 14, by: 'will' })
  run(26, () => {
    // The ball rolls and slows, stays in the street, and says where it is.
    const k = Math.max(0, 1 - 1.4 / 60)
    const nx = ball.x + ball.vx / 60, nz = ball.z + ball.vz / 60
    if (plan.street(nx, nz, 0) && !solid(nx, nz, 0.2)) ball.x = nx, ball.z = nz
    else ball.vx = -ball.vx * 0.5, ball.vz = -ball.vz * 0.5
    ball.vx *= k
    ball.vz *= k
    if ((ball.told = (ball.told ?? 0) + 1) % 30 === 1)
      stir.emit({ kind: 'ball', x: ball.x, z: ball.z, t: world.sim.clock, vx: ball.vx, vz: ball.vz, r: 14, by: 'ball' })
    players = Math.max(players, live().filter((q) => q.street.act?.kind === 'kick').length)
  })
  off()
  assert(players >= 1, 'nobody joined the football in Fleet Street')
  assert(kicks >= 2, 'the players kicked the ball only ' + kicks + ' times')
  console.log('Football in Fleet Street:', players, 'players,', kicks, 'kicks by', kickers.size)
}

// Recorded Londoners (src/london/folk/recorded.js) keep doors in the
// streets or parishes their records name, and say so on their cards.
{
  const { doors } = layer.debug().made
  const held = doors.filter((d) => d.holder)
  assert(held.length > 300, 'only ' + held.length + ' recorded householders have a door')
  for (const d of held) {
    const h = d.holder
    assert.equal(d.type, h.shop ? 'shop' : 'house', h.name + ' is at the wrong kind of door')
    if (h.tier < 3) assert(h.streets.includes(d.street), h.name + ' of ' + h.where + ' stands in ' + d.street)
    else assert.equal(d.trade, h.shop, h.name + ' keeps a ' + d.trade + ' shop')
  }
  assert.equal(new Set(held.map((d) => d.holder)).size, held.length, 'someone holds two doors')
  // William Ireland of West Smithfield, innkeeper (TNA REQ 2/187/5).
  const door = held.find((d) => d.holder.name === 'William Ireland')
  assert(door && door.street === 'West Smithfield', 'William Ireland is not in West Smithfield')
  world.day(0)
  at(door.x + Math.sin(door.a) * 6, door.z + Math.cos(door.a) * 6, door.a + Math.PI)
  run(20)
  const seen = live().filter((p) => p.street.recorded)
  assert(seen.length, 'no recorded householder came to a door near West Smithfield')
  for (const p of seen) {
    assert.equal(p.name, p.street.recorded.name)
    assert.equal(p.street.post.holder, p.street.recorded)
    const note = p.own.card(p).note
    assert(note.includes('Recorded as') && note.includes('TNA ' + p.street.recorded.ref), 'no record on the card of ' + p.name)
  }
  const by = (t) => held.filter((d) => d.holder.tier === t).length
  console.log('Recorded householders:', held.length, 'at doors (' + by(1) + ' by street, ' + by(2) + ' by parish, ' + by(3) + ' by trade);', seen.length, 'out near West Smithfield, as', seen[0].name + ':', seen[0].own.card(seen[0]).note)
}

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
