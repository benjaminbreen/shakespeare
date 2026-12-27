// Run with node tests/front.mjs. A plain start of the game itself, with no
// place in the address and no check mode: it opens on the title, Begin goes
// to the street, and a second visit offers to continue where Will was. The
// start is named (`?start=`), because a new game otherwise picks one by chance.
// Stills go to review/. (tests/title.mjs checks the screen on its own, and
// tests/plays/front.play checks pause, saved games and the Rose.)
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const b = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
})
await mkdir('review', { recursive: true })
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack || e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.setDefaultTimeout(30000)
  const labels = () => page.locator('#title nav button b').allTextContents()
  const choose = (name) => page.locator('#title button', { hasText: name }).first().click()
  const state = () => page.evaluate(() => window.debugGame())
  const ready = () => page.waitForFunction(() => document.getElementById('start')?.style.opacity === '0')

  // A first visit: the title over the street, with nothing to continue.
  await page.goto(base + '/?hooks&start=pauls')
  await ready()
  await page.locator('#title nav').waitFor()
  assert.equal((await state()).walk, 'city')
  // Leaving without beginning keeps no game.
  await page.goto(base + '/?hooks&start=rose')
  await ready()
  await page.locator('#title nav').waitFor()
  assert.deepEqual(await labels(), ['Begin', 'Saved games', 'Settings'])
  assert.equal((await state()).paused, true)
  assert.equal(await page.locator('#hud').isVisible(), false, 'the HUD is hidden behind the title')
  // Nothing moves behind the title.
  const before = await state()
  await page.keyboard.down('w')
  await page.waitForTimeout(700)
  await page.keyboard.up('w')
  const held = await state()
  assert.deepEqual(held.p, before.p)
  assert.equal(held.t, before.t)
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'review/front-first.jpg', quality: 85 })

  // Begin: the yard before the Rose, and Will can walk.
  await choose('Begin')
  await page.waitForFunction(() => !window.debugGame().paused)
  assert.equal((await state()).walk, 'bank')
  assert.equal(await page.locator('#hud').isVisible(), true)
  await page.keyboard.down('w')
  await page.waitForFunction(
    ([x, , z]) => Math.hypot(window.debugGame().p[0] - x, window.debugGame().p[2] - z) > 0.5,
    before.p,
  )
  await page.keyboard.up('w')

  // Travel to St Helen's, and leave. The game saves as the page closes.
  await page.keyboard.press('j')
  await page.waitForFunction(() => window.debugGame().walk === 'helen')
  await page.waitForTimeout(300)

  // A second visit: Continue says where Will is, and goes there.
  await page.goto(base + '/?hooks')
  await ready()
  await page.locator('#title nav').waitFor()
  assert.deepEqual(await labels(), ['Continue', 'New game', 'Saved games', 'Settings'])
  assert.match(await page.locator('#title nav button small').first().textContent(), /St Helen’s · 1 Oct/)
  assert.equal((await state()).walk, 'helen')
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'review/front-return.jpg', quality: 85 })
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => !window.debugGame().paused)

  // The title is there long before the street. Begin can be pressed at once,
  // and the street opens when it is built, with a game to keep.
  const early = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage()
  early.on('pageerror', (e) => errors.push(e.stack || e.message))
  await early.goto(base + '/?hooks&start=pauls')
  await early.locator('#title nav').waitFor()
  assert.equal(await early.locator('#title button', { hasText: 'Settings' }).isDisabled(), true)
  assert.notEqual(await early.evaluate(() => window.loading?.done), true, 'the title waited for the street')
  await early.locator('#title button', { hasText: 'Begin' }).click()
  assert.equal(await early.locator('#status').isVisible(), true)
  await early.waitForFunction(() => document.getElementById('start')?.style.opacity === '0', null, { timeout: 60000 })
  assert.equal(await early.evaluate(() => window.debugGame().paused), false)
  assert.equal(await early.evaluate(() => Object.keys(localStorage).some((k) => k.endsWith('/meta'))), true)
  await early.close()

  // An address that names a place goes straight there.
  await page.goto(base + '/?hooks&place=bank')
  await ready()
  assert.equal((await state()).paused, false)
  assert.equal((await state()).walk, 'bank')

  assert.deepEqual(errors, [])
  console.log('A plain start passed')
} finally {
  await b.close()
  await server.close()
}
