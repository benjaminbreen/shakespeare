// Run with node tests/title.mjs. Opens the title and pause screen over a
// stand-in page (tests/title.html) and checks its choices, the saved games
// list, the keyboard, and that the page beneath sees no keys. Stills go to
// review/.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const b = await chromium.launch({ channel: 'chromium' })
await mkdir('review', { recursive: true })
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 800 }, acceptDownloads: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack || e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.setDefaultTimeout(8000)
  await page.goto(base + '/tests/title.html')
  await page.waitForFunction(() => window.screen1)
  await page.evaluate(() => document.fonts.ready)
  const labels = () => page.locator('#title nav button b').allTextContents()
  const calls = () => page.evaluate(() => window.calls.splice(0))
  const choose = (name) => page.locator('#title button', { hasText: name }).first().click()

  // A first visit: nothing to continue, and Escape has nowhere to go.
  await page.evaluate(() => window.screen1.open())
  assert.deepEqual(await labels(), ['Begin', 'Saved games', 'Settings'])
  assert.equal(await page.locator('#hud').isVisible(), false, 'the HUD is hidden behind the title')
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => window.screen1.active()), true)
  // A first visit has nothing to clear. Begin goes straight to the street.
  await choose('Begin')
  assert.deepEqual(await calls(), ['resume'])
  assert.equal(await page.evaluate(() => window.screen1.active()), false)

  // A game in play, on a later visit: Continue comes first and says where Will is.
  await page.reload()
  await page.waitForFunction(() => window.screen1)
  await page.evaluate(() => {
    window.play(600, 'city')
    window.screen1.open()
  })
  assert.deepEqual(await labels(), ['Continue', 'New game', 'Saved games', 'Settings'])
  assert.match(await page.locator('#title nav button').first().innerText(), /Cheapside · minute 600/i)
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'review/title-main.jpg', quality: 88 })
  // Arrow keys step through the choices, and the page beneath hears none of it.
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.evaluate(() => document.querySelector('#title').shadowRoot.activeElement.textContent), 'Saved games')
  await page.keyboard.press('KeyW')
  assert.match(await page.evaluate(() => document.querySelector('#title').shadowRoot.activeElement.textContent), /New game/)
  assert.deepEqual(await page.evaluate(() => window.seen), [])
  await page.keyboard.press('Escape')
  assert.deepEqual(await calls(), ['resume'])
  assert.equal(await page.evaluate(() => window.screen1.active()), false)
  assert.equal(await page.locator('#hud').isVisible(), true)
  await page.keyboard.press('KeyW')
  assert.deepEqual(await page.evaluate(() => window.seen.splice(0)), ['KeyW'], 'keys reach the game again')

  // The pause screen: the first choice now returns to the street.
  await page.evaluate(() => window.screen1.open())
  assert.equal((await labels())[0], 'Return to the street')

  // A new game is asked twice, and the game in play is kept first.
  await choose('New game')
  assert.equal((await labels())[1], 'Begin again?')
  assert.deepEqual(await calls(), [])
  await page.keyboard.press('Escape')
  assert.equal((await labels())[1], 'New game')

  // Saved games: keep, list, forget, load.
  await choose('Saved games')
  assert.match(await page.locator('#title .none').innerText(), /Nothing kept/)
  await choose('Keep this game')
  const name = page.locator('#title input[name=name]')
  assert.equal(await name.inputValue(), 'Cheapside · minute 600')
  await name.fill('Before the sermon')
  await page.keyboard.press('Enter')
  assert.deepEqual(await calls(), ['flush'])
  assert.equal(await page.locator('#title li b').innerText(), 'Before the sermon')
  await page.evaluate(() => window.play(900, 'helen'))
  await choose('Keep this game')
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('#title li').count(), 2)
  await page.screenshot({ path: 'review/title-saves.jpg', quality: 88 })
  await calls()
  const older = page.locator('#title li', { hasText: 'Before the sermon' })
  await older.getByText('Forget').click()
  assert.equal(await older.getByText('Forget it?').count(), 1)
  assert.equal(await page.locator('#title li').count(), 2, 'one press does not forget')
  await older.getByText('Load').click()
  assert.deepEqual(await calls(), ['flush', 'reload'])
  assert.equal(await page.evaluate(() => window.save.meta().minutes), 600)
  assert.ok(await page.evaluate(() => window.save.kept().some((e) => e.id === 'before-load')))

  // A file out and a file back in. Opening one adds to the list and leaves the game alone.
  const down = page.waitForEvent('download')
  await choose('Save to a file')
  const file = await (await down).path()
  const text = await readFile(file, 'utf8')
  assert.equal(JSON.parse(text).records.meta.minutes, 600)
  assert.deepEqual(await calls(), ['flush'], 'the game is written before it is packed')
  const before = await page.locator('#title li').count()
  await page.locator('#title input[type=file]').setInputFiles({ name: 'From my other machine.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  await page.locator('#title li', { hasText: 'From my other machine' }).waitFor()
  assert.equal(await page.locator('#title li').count(), before + 1)
  await page.locator('#title input[type=file]').setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"not":"a save"}') })
  await page.locator('#title .said', { hasText: 'not a saved game' }).waitFor()
  await page.keyboard.press('Escape')
  assert.equal((await labels())[0], 'Return to the street')
  await choose('Settings')
  assert.deepEqual(await calls(), ['settings'])
  assert.equal(await page.evaluate(() => window.screen1.active()), false)

  // A phone: the list sits at the foot of the screen and nothing is cut off.
  await page.setViewportSize({ width: 390, height: 760 })
  await page.evaluate(() => window.screen1.open('saves'))
  const wide = await page.evaluate(() =>
    Math.max(...[...document.querySelector('#title').shadowRoot.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right)),
  )
  assert.ok(wide <= 391, 'nothing runs off a phone screen: ' + wide)
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'review/title-phone.jpg', quality: 88 })
  // Asked twice, a new game keeps the old one and starts the page again.
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.evaluate(() => window.screen1.open())
  await calls()
  await choose('New game')
  await choose('Begin again?')
  assert.deepEqual(await calls(), ['flush', 'reload'])
  assert.equal(await page.evaluate(() => window.save.meta().fresh), true)
  assert.ok(await page.evaluate(() => window.save.kept().some((e) => e.id === 'before-new')))
  assert.deepEqual(errors, [])
  console.log('The title screen passed')
} finally {
  await b.close()
  await server.close()
}
