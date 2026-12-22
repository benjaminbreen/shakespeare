// The people of the south walk (src/cheap/hill.js). First without a
// browser: over several simulated minutes they keep to the hill's streets,
// visit their stops, give way to Will standing in their road and to each
// other. Then in the game: they are drawn on the ground, Will can talk to
// them, and a save made on the hill brings them back.
//
//   node tests/hill.mjs          checks (needs review/cheap-map.json from west.mjs flow)
//   node tests/hill.mjs shots    and pictures in review/people
import { readFileSync } from 'node:fs'
import { start } from './kit.mjs'
import { community } from '../src/cheap/clock.js'
import { hillNames } from '../src/cheap/hill.js'
import { roll } from '../src/people.js'
import { distance } from '../src/cheap/course.js'
import { open, patch, axis } from '../src/south/plan.js'

const failures = []
const check = (ok, message) => {
  if (!ok) failures.push(message)
  console.log((ok ? 'ok   ' : 'FAIL ') + message)
}
const n = (v) => +v.toFixed(2)
const market = { minX: -31.6, maxX: 36, minZ: -165, maxZ: 36.3 }
const inMarket = (s) => s.x > market.minX && s.x < market.maxX && s.z > market.minZ && s.z < market.maxZ

// Without a browser.
const solids = JSON.parse(readFileSync('review/cheap-map.json'))
const none = () => {}
function city(seed = 1593) {
  return community({ seed, player: roll[2], memories: {}, solids, hear: none, record: none, hit: none, effect: none, announce: none })
}
for (const seed of [1593, 803]) {
  const game = city(seed)
  game.warp(2.64, 13.02, 3.22)
  const hill = game.zones.find((z) => z.id === 'hill')
  const visits = new Map(hill.people.map((s) => [s, new Set()]))
  let off = 0,
    strayed = 0,
    pressed = 0
  for (let i = 0; i < 60 * 60 * 6; i++) {
    game.step({ x: 0, z: 0 })
    for (const s of hill.people) {
      if (s.away) continue
      visits.get(s).add(s.stop)
      if (!open(s.x, s.z, 0)) off++
      if (!hill.road.clear(s, 0.12)) off++
    }
    for (const s of game.folk) if (!s.zone && !inMarket(s)) strayed++
    if (i % 6) continue
    for (let a = 0; a < hill.people.length; a++)
      for (let b = a + 1; b < hill.people.length; b++) {
        const p = hill.people[a],
          q = hill.people[b]
        if (distance(p, q) < p.r + q.r - 0.05) pressed++
      }
  }
  const idle = hill.people.filter((s) => visits.get(s).size < s.stops.length).map((s) => s.name)
  check(!off, `seed ${seed}: the hill’s people keep to its streets for six minutes (${off} frames off)`)
  check(!idle.length, `seed ${seed}: each visits every stop${idle.length ? '; not ' + idle.join(', ') : ''}`)
  check(!strayed, `seed ${seed}: the market’s people stay in the market`)
  check(pressed < 20, `seed ${seed}: they pass each other without pressing (${pressed} close moments)`)
}
// Will stands still in the hill street in the porters' road. They go round
// him, and his standing there never stops their round.
{
  const game = city()
  // Will may walk the south walk, as in the game.
  game.sim.beyond = open
  const spots = [
    [-215, axis - 0.1],
    [-185, axis + 0.4],
  ]
  for (const [x, z] of spots) {
    game.warp(x, z, Math.PI / 2)
    const davy = game.sim.byName.Davy
    const hits = game.sim.hits
    const seen = new Set()
    let closest = 9
    for (let i = 0; i < 60 * 60 * 3; i++) {
      game.step({ x: 0, z: 0 })
      seen.add(davy.stop)
      for (const s of game.zones[0].people) if (!s.away) closest = Math.min(closest, distance(s, game.will) - s.r - game.will.r)
    }
    check(
      game.sim.hits - hits === 0 && seen.size === davy.stops.length && closest > -0.05,
      `Will standing at ${x}, ${n(z)}: ${game.sim.hits - hits} knocks, Davy still makes his round, nearest body ${n(closest)} m clear`,
    )
  }
}

// In the game.
const shots = process.argv.includes('shots')
const game = await start({ out: 'review/people', log: (s) => s.startsWith('!') && console.log(s) })
const ground = (x, z) => {
  const b = patch.bounds
  return x >= b.x && x <= b.X && z >= b.z && z <= b.Z ? patch.at(x, z).y : 0
}
const hillActors = async () => (await game.state()).city.actors.filter((a) => a.zone === 'hill')
await game.open('city', 'wharf')
let drawn = 0,
  worst = 0,
  stray = 0
for (const [x, z, h] of [
  [-252, axis, 90],
  [-237.5, -194, 90],
  [-205, axis, 90],
  [-170, axis, 90],
  [-134, -194, 90],
  [-60, -66, 0],
]) {
  await game.at(x, z, h)
  for (let k = 0; k < 4; k++) {
    await game.seconds(10)
    for (const a of await hillActors()) {
      if (!open(a.x, a.z, 0)) stray++
      if (a.y == null) continue
      drawn++
      worst = Math.max(worst, Math.abs(a.y - ground(a.x, a.z)))
    }
  }
}
check(drawn > 40 && worst < 0.02, `drawn on the ground: ${drawn} sightings, at most ${n(worst * 1000)} mm off`)
check(!stray, `in the game they keep to the streets (${stray} off)`)

// Follow Harry from the common stair. Porters cross this stretch of the
// wharf, so walk up to him and face him before checking the prompt.
await game.at(-262.8, axis, -90)
await game.seconds(1)
const harry = (await hillActors()).find((a) => a.name === 'Harry')
check(!!harry, 'Harry is on the wharf')
let talked = ''
if (harry) {
  let prompt = ''
  // A wagon may be crossing between them. Then he waits for it and goes on.
  for (let i = 0; i < 4 && !prompt.includes('Harry'); i++) {
    if (i) await game.seconds(4)
    await game.goto('Harry', { within: 0.95, limit: 20 })
    const [x, , z] = (await game.state()).p
    const target = (await hillActors()).find((a) => a.name === 'Harry')
    await game.set({ yaw: Math.atan2(target.x - x, z - target.z) })
    prompt = await game.prompt()
  }
  if (prompt.includes('Harry')) {
    await game.key('e', 4)
    talked = await game.panel()
  }
  const said = talked.split('\n').find((l) => l.includes('“')) || ''
  check(/harry/i.test(talked) && /waterman/i.test(talked) && said, `E by Harry: ${prompt || 'no prompt'} · ${said}`)
  await game.key('Escape', 4)
}

// A save made on the hill brings the hill's people back.
await game.at(-226, axis, 90)
await game.seconds(20)
const before = await hillActors()
await game.reload()
await game.steps(4)
const after = await hillActors()
const moved = before
  .map((a) => {
    const b = after.find((q) => q.name === a.name)
    return b ? Math.hypot(a.x - b.x, a.z - b.z) : 99
  })
  .reduce((m, d) => Math.max(m, d), 0)
check(after.length === before.length && moved < 1, `save and reload on the hill: ${after.length} people, the farthest moved ${n(moved)} m`)

if (shots) {
  // The wharf and the hill in the morning, at sundown and at night.
  for (const hour of ['morning', 'dusk', 'night']) {
    await game.time(hour)
    for (const [name, x, z, heading, pitch] of [
      ['wharf', -258, axis + 2, 75, 0.06],
      ['hill', -232, axis, 90, 0.02],
      ['hill-down', -186, axis, -90, -0.04],
      ['school', -45, -67.5, -110, 0.02],
    ]) {
      await game.at(x, z, heading, pitch)
      await game.seconds(3)
      await game.shot(`${name}-${hour}`, { quiet: true })
    }
  }
  await game.time('morning')
  // Feet on the steep stretch below the brow, going down and going up,
  // seen from the side at the height of the shoes. The camera keeps pace.
  const side = async (x, z, name) => {
    const y = ground(x, z)
    await game.cam([x + 0.15, y + 0.22, z + 1.45], [x, y + 0.12, z], 38, true)
    await game.shot(name, { quiet: true, settle: 0 })
  }
  for (const [name, heading, from] of [
    ['feet-down', -90, -219],
    ['feet-up', 90, -231],
  ]) {
    await game.at(from, axis, heading)
    await game.page.keyboard.down('w')
    const names = []
    await game.seconds(1)
    for (let i = 0; i < 6; i++) {
      await game.steps(4)
      const [x, , z] = (await game.state()).p
      names.push(`${name}-${i + 1}`)
      await side(x, z, names.at(-1))
    }
    await game.page.keyboard.up('w')
    await game.sheet(name, names, { columns: 3, width: 560 })
    await game.free()
    await game.at(-225, axis, heading)
    await game.seconds(2)
    await side(-225, axis, name + '-standing')
    await game.free()
  }
  // One of the hill's people on the slope.
  await game.at(-226, axis + 2.5, 90)
  for (let i = 0; i < 40; i++) {
    const porter = (await game.people()).find((p) => ['Davy', 'Owen', 'Barnaby'].includes(p.name) && p.x < -214 && p.x > -234)
    if (porter) {
      for (let k = 0; k < 3; k++) {
        const p = (await game.people()).find((q) => q.name === porter.name)
        await side(p.x, p.z, `feet-${porter.name}-${k + 1}`)
        await game.seconds(0.2)
      }
      await game.free()
      break
    }
    await game.seconds(1)
  }
}

check(!game.errors.length, 'no console errors' + (game.errors.length ? ': ' + game.errors[0].slice(0, 300) : ''))
await game.close()
if (failures.length) {
  console.log(failures.length + ' failed')
  process.exit(1)
}
console.log('hill: all checks passed', [...hillNames].length, 'people')
