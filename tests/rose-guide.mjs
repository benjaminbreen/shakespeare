// Run from the project root after building the portable Rose. Follow with
// python3 tests/rose-guide.py using a Python with ReportLab and pypdf.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const folder = 'review/guide-'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 840 }, deviceScaleFactor: 1.5 })
const key = (k) => page.keyboard.press(k)
const click = (target) => page.locator(target).click({ timeout: 8000 })
const state = () => page.evaluate(() => window.roseTest())
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
async function still(name, id, aspect = 1.82) {
  await page.setViewportSize({ width: 1280, height: Math.round(1280 / aspect) })
  await key(String(id))
  if (name === 'plot') {
    await page.mouse.move(620, 310)
    await page.mouse.wheel(0, 112)
  }
  if (name.startsWith('tier')) {
    await page.mouse.move(650, 320)
    await page.mouse.down()
    await page.mouse.move(650, 389)
    await page.mouse.up()
  }
  if (!(await page.locator('#hud').isHidden())) await key('f')
  await page.waitForFunction(() => document.getElementById('hud').hidden)
  await page.waitForTimeout(380)
  const s = await state()
  assert(!s.wide)
  console.log(name, s.name, s.show, s.levels)
  await page.screenshot({ path: folder + name + '.jpg', quality: 98 })
}
try {
  await page.goto(pathToFileURL('release/The Rose.html').href + '?check')
  await page.waitForFunction(() => window.roseTest?.()?.elapsed > 0.18, null, { timeout: 15000 })
  await page.evaluate(() => document.fonts.ready)
  await page.addStyleTag({ content: '#restore {visibility:hidden!important}' })
  await key('p')
  for (const layer of ['map', 'dig']) {
    await click('.rcTabs [data-sheet=' + layer + ']')
    const node = page.locator('.rcMap')
    await node.screenshot({ path: folder + layer + '.png' })
  }
  await key('Escape')
  await still('october', 1, 1.56)
  await still('foot', 8, 1.8)
  await still('plot', 7, 2.1)
  await still('lane', 6, 1.54)
  await still('passage', 4, 1.54)
  await still('overhead', 5, 1.93)
  await still('tier3', 2, 1.62)
  await key('h')
  await click('#levels')
  assert.equal((await state()).levels, 2)
  await still('tier2', 2, 1.62)
  await key('h')
  await click('#levels')
  assert.equal((await state()).levels, 3)
  await key('f')
  await click('#date')
  await click('#company')
  await page.waitForTimeout(1250)
  assert((await state()).show)
  await still('february', 1, 1.56)
  await still('players', 2, 2.1)
  await still('crowd', 5, 1.9)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
