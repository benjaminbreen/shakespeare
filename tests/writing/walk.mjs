import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { key } from '../../src/writing/ledger.js'

// Exercise the real release and its shared world controls. Step the display
// clock so a software-rendered frame cannot make a timed jump flaky.
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
const inspect = process.argv.includes('--inspect')
try {
  const page = await browser.newPage({ viewport: { width: 1230, height: 758 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('request', (req) => {
    if (req.url().startsWith('http')) errors.push(req.url())
  })
  await page.addInitScript(() => {
    let queue = [],
      now = 1
    window.requestAnimationFrame = (fn) => queue.push(fn)
    window.skipDrawing = true
    window.fieldStep = (n, show) => {
      for (let i = 0; i < n; i++) {
        now += 50
        window.skipDrawing = !show || i !== n - 1
        const work = queue
        queue = []
        work.forEach((fn) => fn(now))
      }
    }
  })
  const step = (n = 1, show = false) => page.evaluate(([n, show]) => window.fieldStep(n, show), [n, show])
  const go = (x, z, yaw, pitch) => page.evaluate((p) => window.inspectView(...p), [x, z, yaw, pitch])
  const press = (code) => page.keyboard.press(code)
  const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key))?.book || [], key)
  const has = async (id) => (await read()).some((e) => e.id === id)
  const app = page.locator('#writingLab #app')
  const snap = async (label) => {
    if (!inspect) return
    await mkdir('review', { recursive: true })
    await step(1, true)
    await page.screenshot({ path: 'review/walk-' + label + '.jpg', quality: 90 })
  }
  const url = pathToFileURL('release/The Writing Lab.html')
  url.search = '?writing=walk&check'
  await page.goto(url.href, { timeout: 60000 })
  assert.deepEqual(errors, [])
  await step(3, true)
  assert.equal(await page.evaluate(() => window.debugGame().walk), 'helen')
  assert.equal(await app.isVisible(), false)
  assert(await has('visit-helen'))
  if (inspect) await page.waitForTimeout(1400)
  await snap('start')
  await press('p')
  await step(17)
  await snap('snail')
  const specimen = page.locator('.field-specimen')
  const box = await specimen.boundingBox()
  assert(box, 'Snail is visible')
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  assert(await has('snail'))
  assert(await app.isVisible())
  if (await app.locator('.detail').isVisible()) await press('Escape')
  await press('Escape')
  assert(!(await app.isVisible()))
  await step(17)
  await go(-23, 9.1, 1.72, -0.085)
  await step(39)
  assert.equal(await has('whisper'), false)
  await press('z')
  await go(-20.8, 8.4, 1.72, -0.085)
  await step(39)
  assert.equal(await has('whisper'), false)
  await go(-23, 9.1, 1.72, -0.085)
  await step(18)
  await snap('sneak')
  await step(19)
  assert(await has('whisper'))
  assert.equal(await app.isVisible(), false)
  await press('z')
  await go(-13, -3.45, 0.05, 0.17)
  await step(8)
  await snap('coffer')
  await press('Enter')
  assert(await has('chest'))
  assert(await app.isVisible())
  if (await app.locator('.detail').isVisible()) await press('Escape')
  await press('Escape')
  assert(!(await app.isVisible()))
  await go(-27, 1.7, 2.23, -0.15)
  await step(247)
  assert.equal(await has('parrot'), false)
  for (let i = 0; i < 18 && !(await has('parrot')); i++) {
    await press('Space')
    await step(17)
  }
  assert(await has('parrot'))
  assert.equal(await app.isVisible(), false)
  await page.setViewportSize({ width: 390, height: 820 })
  await go(-32.5, 2.84, 0.992, -0.119)
  await step(17)
  await snap('phone')
  const controls = await page.locator('#field-find .field-tools').boundingBox()
  assert(controls && controls.x >= 0 && controls.x + controls.width <= 390)
  await press('l')
  assert(await app.isVisible())
  if (await app.locator('.detail').isVisible()) await press('Escape')
  await press('Escape')
  assert(!(await app.isVisible()))
  await step()
  await press('u')
  assert(await app.isVisible())
  const tap = (selector) =>
    app
      .locator(selector)
      .first()
      .evaluate((button) => button.click())
  await tap('[data-do="resume:0"]')
  await tap('[data-do="go:platt"]')
  await tap('[data-trace="1"]')
  assert.equal(await app.locator('.pl-highlight').count(), 1)
  assert.equal(await app.locator('#area').evaluate((node) => node.scrollWidth <= node.clientWidth + 1), true)
  await snap('platt-phone')
  await page.setViewportSize({ width: 1230, height: 758 })
  await tap('[data-move]')
  await tap('[data-act="2"] [data-slot]')
  assert.equal(await app.locator('[data-act="2"] .pl-highlight').count(), 1)
  await snap('platt-wide')
  await tap('[data-do="undo"]')
  assert.equal(await app.locator('[data-act="0"] .pl-scene').count(), 1)
  await press('Escape')
  await step()
  await page.reload()
  await step(4)
  const stored = (await read()).filter((e) =>
    ['snail', 'chest', 'parrot', 'whisper', 'visit-helen'].includes(e.id),
  )
  assert.equal(new Set(stored.map((e) => e.id)).size, 5)
  assert.equal(stored.length, 5)
  assert.equal(stored.filter((e) => e.rarity === 'rare').length, 3)
  assert.deepEqual(errors, [])
  console.log(
    'London walk passed. Five entries, three rare. Controls, detection, jumping and reload verified.',
  )
} finally {
  await browser.close()
}
