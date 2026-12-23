// Horses, droves, dogs, cats and yard stock on the surveyed streets. Will
// goes along Fleet Street and Holborn and through Smithfield. Animals must
// appear near him, stay off walls and houses, keep within the pool's budget
// and be let go when he leaves.
import assert from 'node:assert/strict'
import { start } from '../kit.mjs'

const game = await start({ out: 'review/street-animals', size: [960, 580], hmr: false })
const budget = { teams: 5, dogs: 6, cats: 6, stock: 30 }
const seen = { team: 0, dog: 0, cat: 0, stock: 0, drove: 0 }
const problems = []

async function look(where) {
  return game.page.evaluate((where) => {
    const live = window.streetAnimals?.city
    if (!live) return { where, missing: true }
    return { where, debug: live.debug(), shown: live.audit() }
  }, where)
}

function check({ where, missing, debug, shown }) {
  assert.ok(!missing, 'The street animals layer is not attached in the City')
  const near = debug.near
  for (const [k, most] of Object.entries(budget)) if (near[k] > most) problems.push(`${where}: ${near[k]} ${k} near Will, budget ${most}`)
  const moving = debug.droves.filter(Boolean).length
  if (moving > 2) problems.push(`${where}: ${moving} droves`)
  for (const a of shown) if (a.solid) problems.push(`${where}: ${a.kind} on solid ground at ${a.x}, ${a.z}`)
  if (debug.ms > 3) problems.push(`${where}: update took ${debug.ms} ms`)
  seen.team = Math.max(seen.team, near.teams)
  seen.dog = Math.max(seen.dog, near.dogs)
  seen.cat = Math.max(seen.cat, near.cats)
  seen.stock = Math.max(seen.stock, near.stock)
  seen.drove = Math.max(seen.drove, moving)
}

// Along a street in steps of about 15 m, a couple of seconds at each.
async function walk(points, heading) {
  for (const [x, z] of points) {
    await game.at(x, z, heading)
    await game.seconds(2)
    check(await look(`${x},${z}`))
  }
}

try {
  await game.open('city')
  await game.time('morning')

  // Fleet Street, towards Ludgate.
  await game.at(-30, -500, 180)
  await game.seconds(10)
  check(await look('Fleet Street'))
  await walk([[-30, -485], [-28, -470], [-27, -455], [-30, -440]], 180)

  // Holborn, towards Smithfield.
  await game.at(150, -520, 270)
  await game.seconds(10)
  check(await look('Holborn'))
  await walk([[150, -505], [152, -490], [155, -475]], 270)

  // Smithfield.
  await game.at(230, -300, 300)
  await game.seconds(15)
  const smith = await look('Smithfield')
  check(smith)
  assert.ok(smith.debug.smith, 'Smithfield was not built with Will standing in it')
  assert.ok(smith.debug.smith.sheep > 0, 'No sheep in the Smithfield pens')
  assert.ok(smith.debug.smith.cattle > 0, 'No cattle at Smithfield')
  assert.ok(smith.debug.smith.horses > 0, 'No horses at Smithfield')
  // Let the herds run a while and look again for strays into walls.
  await game.seconds(20)
  check(await look('Smithfield later'))

  assert.ok(seen.team > 0, 'No horse team came near Will')
  assert.ok(seen.dog > 0, 'No dog came near Will')
  assert.ok(seen.cat > 0, 'No cat came near Will')
  assert.ok(seen.stock > 0, 'No yard stock came near Will')

  // Leave: far to the east, past the reach of all of it.
  await game.at(-120, 260, 90)
  await game.seconds(4)
  await game.at(-110, 330, 90)
  await game.seconds(6)
  const gone = await look('far away')
  assert.equal(gone.debug.smith, null, 'Smithfield was kept after Will left')
  const kept = gone.shown.filter((a) => Math.hypot(a.x - 230, a.z + 300) < 120)
  assert.equal(kept.length, 0, `Kept around Smithfield after Will left: ${JSON.stringify(kept)}`)

  // Riding: hire a hackney on Fleet Street, ride it east along the street,
  // run it at a house front, get down and walk on.
  await game.at(-27, -470, 180)
  await game.seconds(6)
  const foot = async (keys, secs) => {
    const a = (await game.state()).p
    await game.hold(keys, secs)
    const b = (await game.state()).p
    return Math.hypot(b[0] - a[0], b[2] - a[2])
  }
  const walked = (await foot(['w'], 3)) / 3
  await game.at(-27, -515, 0)
  await game.seconds(4)
  const horse = await game.page.evaluate(() => {
    const tr = window.streetAnimals.city.parts.traffic
    const t = tr.teams.find((q) => q.kind === 'rider' && q.state === 'parked' && !q.spot?.mounted)
    if (!t) return { none: tr.teams.map((q) => [q.kind, q.state, q.spot?.inn?.name, q.hide]) }
    // Into the middle of the street, facing east along it, with the other
    // teams taken off so that the way is clear (it stops for them; see below).
    Object.assign(t, { x: -27, z: -512, a: 0, fresh: true })
    for (const [i, q] of tr.teams.entries()) if (q !== t) tr.retire(i)
    return { x: t.x, z: t.z, a: t.a }
  })
  assert.ok(horse && !horse.none, 'No hackney stood for hire near Fleet Street: ' + JSON.stringify(horse))
  await game.at(horse.x + 0.95, horse.z, -90)
  await game.steps(4)
  const offer = await game.page.evaluate(() => document.getElementById('use').textContent)
  assert.match(offer, /Hire the horse/, 'Standing by the hackney offers ' + offer)
  await game.key('e', 4)
  let q = await game.state()
  assert.ok(q.mount, 'E by the hackney did not put Will in the saddle')
  const from = [q.mount.x, q.mount.z]
  // At a trot until 30 m along, slowing among people as it must.
  await game.page.keyboard.down('Shift')
  await game.page.keyboard.down('w')
  let rode = 0,
    took = 0,
    fastest = 0
  while (rode < 30 && took < 25) {
    await game.seconds(1)
    took++
    q = await game.state()
    rode = Math.hypot(q.mount.x - from[0], q.mount.z - from[1])
    fastest = Math.max(fastest, q.mount.v)
  }
  await game.page.keyboard.up('w')
  await game.page.keyboard.up('Shift')
  await game.seconds(2)
  q = await game.state()
  assert.ok(rode >= 30, `The horse went ${rode.toFixed(1)} m along Fleet Street in ${took} s, not 30`)
  assert.ok(fastest > walked * 1.5, `Riding (at most ${fastest.toFixed(2)} m/s) is no faster than walking (${walked.toFixed(2)} m/s)`)
  assert.ok(Math.hypot(q.p[0] - q.mount.x, q.p[2] - q.mount.z) < 0.6, 'Will did not move with the horse')
  // Turn left, towards the houses on the north side, and keep on.
  await game.hold(['a'], 1.8)
  await game.hold(['w'], 8)
  const before = await game.state()
  await game.hold(['w'], 2)
  q = await game.state()
  const crept = Math.hypot(q.mount.x - before.mount.x, q.mount.z - before.mount.z)
  assert.ok(crept < 0.3, `The horse went on ${crept.toFixed(2)} m into the houses`)
  const inWall = await game.page.evaluate((m) => window.streetAnimals.city.map.solid(m.x, m.z, 0.1), q.mount)
  assert.ok(!inWall, 'The horse stands inside a house')
  // Get down: Will stands free beside the horse and walks off.
  await game.key('e', 4)
  q = await game.state()
  assert.equal(q.mount, null, 'E in the saddle did not put Will down')
  // Only where it stands: the team itself holds the horse's whole model.
  const left = await game.page.evaluate(() => {
    const t = window.streetAnimals.city.parts.traffic.teams.find((t) => t.state === 'left')
    return t ? { x: t.x, z: t.z } : null
  })
  assert.ok(left, 'The horse was not left standing')
  const gap = Math.hypot(q.p[0] - left.x, q.p[2] - left.z)
  assert.ok(gap > 0.6 && gap < 2.5, `Will got down ${gap.toFixed(2)} m from the horse`)
  const solid = await game.page.evaluate((p) => window.streetAnimals.city.map.solid(p[0], p[2], 0.25), q.p)
  assert.ok(!solid, 'Will got down into a wall')
  const away = (await foot(['s'], 1.5)) + (await foot(['d'], 1.5))
  assert.ok(away > 1, `Will could not walk after getting down (${away.toFixed(2)} m)`)
  game.log(`walked ${walked.toFixed(2)} m/s, rode 30 m in ${took} s, at most ${fastest.toFixed(2)} m/s`)

  // Hens, geese and pigs put out of their yard by a fright walk back to it:
  // none is ever farther on, from one frame to the next, than it can run.
  await game.at(162, -127, 0)
  await game.seconds(1)
  const leaps = await game.page.evaluate(async () => {
    const stock = window.streetAnimals.city.parts.stock.animals.filter((a) => !a.off), out = []
    let strayed = 0
    for (const a of stock) {
      const [x0, x1, z0, z1] = a.area, way = Math.atan2(x1 - x0, 0)
      a.x = x1
      a.goal = [x1 + 2 * Math.sin(way), a.z + 2 * Math.cos(way)]
      a.mode = 'flee'
      a.until = 1e9
    }
    for (let f = 0; f < 240; f++) {
      if (f === 90) for (const a of stock) a.until = 0
      const was = stock.map((a) => [a.x, a.z])
      window.advance()
      stock.forEach((a, i) => {
        if (a.x > a.area[1] + 0.4) strayed++
        const d = Math.hypot(a.x - was[i][0], a.z - was[i][1])
        if (d > 0.2) out.push(a.kind + ' went ' + d.toFixed(2) + ' m in a frame')
      })
      if (f % 40 === 0) await new Promise((r) => setTimeout(r, 0))
    }
    return { out, strayed, n: stock.length }
  })
  assert(leaps.n > 3 && leaps.strayed > 0, 'No animal was put out of its yard: ' + JSON.stringify(leaps).slice(0, 200))
  assert.deepEqual(leaps.out.slice(0, 5), [])

  assert.deepEqual(problems, [], problems.slice(0, 12).join('\n'))
  game.log(`seen near Will at most: ${JSON.stringify(seen)}`)
  console.log('Street animals appear near Will, keep off walls, keep within budget and are let go when he leaves.')
} finally {
  await game.close()
}
