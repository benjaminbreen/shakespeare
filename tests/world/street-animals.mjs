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
  await game.seconds(12)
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
  const away = await look('far away')
  assert.equal(away.debug.smith, null, 'Smithfield was kept after Will left')
  const left = away.shown.filter((a) => Math.hypot(a.x - 230, a.z + 300) < 120)
  assert.equal(left.length, 0, `Kept around Smithfield after Will left: ${JSON.stringify(left)}`)

  assert.deepEqual(problems, [], problems.slice(0, 12).join('\n'))
  game.log(`seen near Will at most: ${JSON.stringify(seen)}`)
  console.log('Street animals appear near Will, keep off walls, keep within budget and are let go when he leaves.')
} finally {
  await game.close()
}
