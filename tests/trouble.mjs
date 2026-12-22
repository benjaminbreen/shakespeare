// What comes of being seen. Unseen, a theft has no consequence. Seen, the
// constable is fetched, comes to the place and asks. A change of hat out of
// sight gets Will past him. In the same clothes he is stopped, and pays.
// What is known is there after a reload.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const g = await start({
  source: process.argv.includes('--file') ? 'release/Shakespeare in Trouble.html' : 'dev',
  hmr: false,
  out: 'review/trouble',
  size: [1280, 800],
})
const { steps, page, key } = g
const now = async () => (await g.state()).trouble
const theft = async () => (await g.state()).theft
const attention = () => page.evaluate(() => (document.getElementById('watchful').hidden ? '' : document.getElementById('attention').textContent))
const snap = (name) => page.screenshot({ path: 'review/trouble/' + name + '.jpg', type: 'jpeg', quality: 90 })
async function until(test, seconds, what) {
  for (let i = 0; i < seconds * 3; i++) {
    await steps(10)
    if (await test()) return
  }
  assert.fail(what + ': ' + JSON.stringify((await now()).hunt))
}
const stage = (...names) => async () => names.includes((await now()).hunt?.stage)
// Put on or take off something from the satchel.
async function dress(id) {
  await key('i')
  await page.locator('[data-life="tab:wear"]').waitFor()
  await page.locator('[data-life="tab:wear"]').click()
  await page.locator('[data-life="pick:' + id + '"]').click()
  await page.locator('.take:enabled').click()
  await steps(2)
  const line = await page.evaluate(() => {
    const find = (root) => root.querySelector('.sought') || [...root.querySelectorAll('*')].map((e) => e.shadowRoot && find(e.shadowRoot)).find(Boolean)
    return find(document)?.textContent || ''
  })
  await page.locator('[data-life="leave"]').click()
  await steps(4)
  return line
}
// Rob Robin in the middle of the market, with half of Cheap looking on.
async function rob() {
  await g.open('city')
  await key('z', 3)
  const robin = (await theft()).nearby.find((t) => t.id.includes('citizen.robin'))
  await g.at(robin.point[0], robin.point[2] + 0.96, 0, 0.13)
  await steps(10)
  await key('e', 18)
  await until(async () => (await now()).deeds.length, 5, 'Nobody saw it')
}

try {
  // A table in Spital Fields with nobody looking.
  await g.open('edge')
  const table = (await theft()).nearby.find((t) => t.foot && t.pence)
  await g.at(table.foot.x, table.foot.z, (Math.atan2(table.point[0] - table.foot.x, table.foot.z - table.point[2]) * 180) / Math.PI, 0.13)
  await key('z', 20)
  for (let i = 0; i < 40 && (await theft()).seen; i++) await steps(15)
  await key('e', 40)
  assert.equal((await theft()).taken.length, 1)
  await steps(120)
  assert.equal((await now()).deeds.length, 0)
  assert(!(await now()).hunt)
  assert.equal((await theft()).heat, 0)
  console.log('A theft nobody saw came to nothing.')

  await rob()
  let t = await now()
  assert.deepEqual(t.deeds[0].marks, { hat: '', coat: 'doublet' })
  assert.match(t.line, /saw you {2}· {2}They will look for a dark doublet and no hat/)
  assert(t.hunt && (await theft()).heat > 20)
  // Round the corner, where nobody looks, he puts his cap on.
  // Time stands still in a check, so word is given some minutes to come.
  await g.at(20, 45, 0)
  // The passers-by differ from one run to the next, so he goes to whatever
  // spot hereabouts is farthest from anybody.
  const quiet = await g.page.evaluate(async () => {
    const { G } = await import('/src/game/session.js')
    const folk = G.city.world.sim.people.filter((s) => s.index && !s.away)
    let best = null
    for (let x = 14; x <= 40; x += 2)
      for (let z = 30; z <= 62; z += 2) {
        if (!G.place.free(x, z, 0.35)) continue
        const d = Math.min(...folk.map((s) => Math.hypot(s.x - x, s.z - z)))
        if (!best || d > best[2]) best = [x, z, d]
      }
    return best
  })
  await g.at(quiet[0], quiet[1], 0)
  await g.set({ minutes: 576 })
  await steps(40)
  const sheet = await dress('cap')
  assert.match(sheet, /Sought in Cheapside for some silk\. They look for a dark doublet and no hat\./)
  await until(async () => /Nobody saw you change/.test((await now()).line || ''), 12, 'He was not told that nobody saw')
  assert.equal((await now()).look.hat, 'cap')
  await until(stage('asking'), 60, 'He never came to ask')
  const { officer } = (await now()).hunt
  assert(Math.hypot(officer.x - t.hunt.at.x, officer.z - t.hunt.at.z) < 3.5, 'He asked in the wrong place')
  assert.match(await attention(), /The constable is asking/)
  // Then he walks up to the constable, and is looked at and let pass.
  await until(stage('seeking', 'looking'), 12, 'He never set off')
  let passed = false
  for (let i = 0; i < 30 && !passed; i++) {
    const { hunt } = await now()
    if (!hunt) break
    assert.notEqual(hunt.stage, 'after')
    await g.at(hunt.officer.x + 0.3, hunt.officer.z + 2.6, 0)
    await steps(10)
    if (!i) await snap('passed')
    passed = /passes by/.test((await now()).line || '')
  }
  assert(passed, 'He never looked at Will')
  assert.equal(await g.panel(), '')
  assert.deepEqual(g.errors, [])
  console.log('The constable came, asked for a bare head, and let a man in a cap go by.')

  await rob()
  const before = (await theft()).pence
  await until(async () => !!(await g.panel()), 60, 'He was never stopped')
  await snap('held')
  assert.match(await g.panel(), /Stand still\. They say you put your hand to some silk\./)
  await g.click('Pay for the harm')
  assert.match(await g.panel(), /That will mend it/)
  await g.click('Go')
  await steps(10)
  t = await now()
  assert((await theft()).pence < before)
  assert(t.deeds[0].paid && !t.hunt)
  await g.reload()
  await steps(10)
  assert.equal((await now()).deeds.length, 1)
  assert((await now()).deeds[0].paid)
  assert.deepEqual(g.errors, [])
  console.log('In the same clothes he was stopped and paid, and the street remembers it after a reload.')
} finally {
  await g.close()
}
