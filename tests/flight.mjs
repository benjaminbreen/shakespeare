// Exercise the aerial fast-travel flight across intra-London bridge & wherry
// routes, cross-district swaps, the Travel panel, mid-flight skip and reduced motion.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { waymarks } from '../src/world/sites.js'

const game = await start({
  source: process.argv.includes('--file') ? 'release/Shakespeare in Trouble.html' : 'dev',
  out: 'review/flight',
  hmr: false,
  size: [1280, 720],
  hz: 30,
  engine: process.argv.includes('--webkit') ? 'webkit' : 'chromium',
})
const { page } = game

async function click(sel) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel)
    if (!el) throw Error('Missing ' + sel)
    el.click()
  }, sel)
  await game.steps(2)
}

async function startMapTrip(uid, choice = 0) {
  await click('#chart')
  if (await page.isVisible('#survey [data-action=list]')) await click('#survey [data-action=list]')
  await click('#survey [data-stop-id="' + uid + '"]')
  if (choice) await click('[data-choice="' + choice + '"]')
  await page.evaluate(() => document.querySelector('#survey [data-action="go"]').click())
}

// Step until flight completes, capturing snapshots at requested progress points.
async function flyAndSample(shots = []) {
  const taken = new Set()
  const trace = []
  for (let i = 0; i < 160; i++) {
    await page.evaluate(() => {
      window.skipDrawing = false
      window.advance()
    })
    const st = await game.state()
    if (st.flight) {
      trace.push({
        leg: st.flight.leg,
        u: st.flight.u,
        lift: st.flight.lift,
        veil: st.flight.veil,
        camY: +st.cam[1].toFixed(1),
        place: await page.textContent('#place'),
      })
      for (const s of shots) {
        if (!taken.has(s.name) && (!s.leg || st.flight.leg === s.leg) && st.flight.u >= s.u) {
          taken.add(s.name)
          await game.shot(s.name, { settle: 0, quiet: true })
        }
      }
    } else if (i > 2) {
      break
    }
  }
  return trace
}

try {
  // 1. Intra-London continuous aerial flight: Cheapside -> The Rose via London Bridge.
  await game.open('city', 'yard', { query: 'flight=1' })
  const before1 = await game.state()
  await startMapTrip('bank.roseYard', 0)
  const trace1 = await flyAndSample([
    { name: '01-bridge-climb', u: 0.16 },
    { name: '02-bridge-cruise', u: 0.45 },
    { name: '03-bridge-crossing', u: 0.68 },
    { name: '04-bridge-descent', u: 0.88 },
  ])
  assert(trace1.length >= 25, 'expected multi-frame bridge flight, got ' + trace1.length)
  const peakY1 = Math.max(...trace1.map((r) => r.camY))
  assert(peakY1 > 100, 'expected high aerial cruise (>100 m), got ' + peakY1)
  assert(trace1.every((r) => r.leg === 'full' && r.veil === 0), 'London flight should be continuous with no mist')
  await game.steps(8)
  await game.shot('05-bridge-landed', { settle: 0, quiet: true })
  const after1 = await game.state()
  const rose = waymarks.get('bank.roseYard')
  assert.equal(after1.walk, 'bank')
  assert.equal(after1.mode, '')
  assert.equal(after1.flight, null)
  assert(after1.clock.minutes > before1.clock.minutes, 'map fast travel must advance clock')
  assert(Math.hypot(rose.at[0] - after1.p[0], rose.at[1] - after1.p[2]) < 0.4)
  assert.equal(await page.evaluate(() => document.body.classList.contains('travelling')), false)
  assert.equal(await page.evaluate(() => document.getElementById('flight').hidden), true)
  console.log('1. Bridge flight passed: frames=' + trace1.length + ', peakY=' + peakY1 + 'm')

  // 2. Wherry across the Thames: Bankside -> Cheapside by wherry (choice = 1).
  await startMapTrip('city.start', 1)
  const firstFrame = await page.evaluate(() => {
    window.skipDrawing = false
    window.advance()
    return window.debugGame().flight
  })
  assert(firstFrame && firstFrame.water, 'wherry flight should flag water crossing')
  const trace2 = await flyAndSample([
    { name: '06-wherry-river', u: 0.36 },
    { name: '07-wherry-city', u: 0.66 },
  ])
  await game.steps(8)
  const after2 = await game.state()
  assert.equal(after2.walk, 'city')
  assert.equal(after2.mode, '')
  console.log('2. Wherry flight passed: frames=' + trace2.length)

  // 3. Cross-district two-leg flight: Cheapside (city) -> St Helen's (helen).
  await startMapTrip('helen.start', 0)
  const trace3 = await flyAndSample([
    { name: '08-helen-depart', leg: 'depart', u: 0.52 },
    { name: '09-helen-mist', leg: 'depart', u: 0.92 },
    { name: '10-helen-arrive', leg: 'arrive', u: 0.42 },
  ])
  assert(trace3.some((r) => r.leg === 'depart'), 'expected depart leg')
  assert(trace3.some((r) => r.leg === 'arrive'), 'expected arrive leg')
  assert(Math.max(...trace3.map((r) => r.veil)) > 0.7, 'expected smooth mist crossfade')
  await game.steps(8)
  await game.shot('11-helen-landed', { settle: 0, quiet: true })
  const after3 = await game.state()
  assert.equal(after3.walk, 'helen')
  assert.equal(after3.mode, '')
  console.log('3. Cross-district flight passed: frames=' + trace3.length)

  // 4. Travel panel (G menu) shortcut: St Helen's -> Paul's Wharf (city).
  await game.key('g', 2)
  await page.evaluate(() => document.querySelector('[data-stop="wharf"]').click())
  const trace4 = await flyAndSample([
    { name: '12-panel-city-arrive', leg: 'arrive', u: 0.5 },
  ])
  assert(trace4.length >= 20, 'G travel panel should animate flight')
  await game.steps(6)
  const after4 = await game.state()
  assert.equal(after4.walk, 'city')
  const wharf = waymarks.get('city.wharf')
  assert(Math.hypot(wharf.at[0] - after4.p[0], wharf.at[1] - after4.p[2]) < 0.4)
  console.log('4. Travel panel flight passed: frames=' + trace4.length)

  // 5. Skip mid-flight with Escape -> immediate clean arrival.
  await startMapTrip('city.tower', 0)
  for (let i = 0; i < 8; i++) {
    await page.evaluate(() => {
      window.skipDrawing = false
      window.advance()
    })
  }
  assert.equal((await game.state()).mode, 'travel')
  await game.key('Escape', 3)
  const after5 = await game.state()
  const tower = waymarks.get('city.tower')
  assert.equal(after5.mode, '')
  assert.equal(after5.flight, null)
  assert(Math.hypot(tower.at[0] - after5.p[0], tower.at[1] - after5.p[2]) < 0.4)
  console.log('5. Mid-flight Escape skip passed.')

  // 6. prefers-reduced-motion: reduce bypasses flight animation cleanly.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await startMapTrip('city.start', 0)
  await game.steps(3)
  const after6 = await game.state()
  const cheap = waymarks.get('city.start')
  assert.equal(after6.mode, '')
  assert.equal(after6.flight, null)
  assert(Math.hypot(cheap.at[0] - after6.p[0], cheap.at[1] - after6.p[2]) < 0.4)
  console.log('6. Reduced-motion instant travel passed.')

  assert.deepEqual(game.errors, [])
  console.log('All aerial fast-travel checks passed.')
} finally {
  await game.close()
}
