import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { toWorld, yawToWorld } from '../src/world/thames.js'
const browser = process.argv.includes('webkit')
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-swiftshader'],
    })
const page = await browser.newPage({ viewport: { width: 1350, height: 834 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(String(e.stack).slice(0, 650))
})
page.on('console', (e) => {
  if (e.type() === 'error') {
    errors.push(e.text())
    console.log(e.text().slice(-1600))
  }
})
page.on('request', (r) => {
  if (r.url().startsWith('http')) errors.push(r.url())
})
mkdirSync('review', { recursive: true })
const wait = (ms) => page.waitForTimeout(ms),
  state = () => page.evaluate(() => window.debugGame?.()),
  key = (k) => page.keyboard.press(k),
  travel = (n) => page.evaluate((n) => window.travelTo(n), n)
async function snap(s, delay = 260) {
  await wait(delay)
  console.log(s, JSON.stringify(await state()))
  await page.screenshot({ path: 'review/' + s + '.jpg', quality: 94, timeout: 20000 })
}
// Put Will at a spot and heading given in Bankside's own numbers.
async function move(x, z, a, v = 0, fp = false) {
  await page.evaluate((args) => window.inspectView(...args), [...toWorld(x, z), yawToWorld(a), v, fp])
}
try {
  await page.goto(pathToFileURL('release/Shakespeare in Trouble.html').href + '?check')
  await page.waitForFunction(() => window.debugGame?.().ready, null, { timeout: 23000 })
  if (process.argv.includes('route')) {
    const until = (exp) => page.waitForFunction(exp, null, { timeout: 14000 })
    const go = async (k, f) => {
      await page.keyboard.down(k)
      await until(f)
      await page.keyboard.up(k)
      await wait(460)
    }
    await key('m')
    await go('w', () => window.debugGame().local[2] < 12.21)
    await go('a', () => window.debugGame().local[0] < -6.33)
    assert((await state()).room)
    await snap('entered')
    await go('a', () => window.debugGame().local[0] < -9.28)
    await key('v')
    await go('w', () => window.debugGame().local[2] < 11.05)
    await snap('desk')
    await key('e')
    assert.equal((await state()).mode, 'book')
    await page.locator('#panel .choose').first().click()
    assert((await state()).read)
    await go('s', () => window.debugGame().local[2] > 11.88)
    await go('d', () => window.debugGame().local[0] > -0.31)
    assert(!(await state()).room)
    await key('v')
    await travel('1')
    await page.keyboard.down('Shift')
    await go('w', () => window.debugGame().local[2] < -4.04)
    await page.keyboard.up('Shift')
    // Two ways from the west stairs: along the bank, or across.
    await key('e')
    await page.getByRole('button', { name: 'East along the bank' }).click()
    await until(() => window.debugGame().ride)
    await key('v')
    await snap('ride-first', 2100)
    await key('v')
    await snap('ride-middle', 4200)
    await until(() => !window.debugGame().ride)
    assert((await state()).local[0] > 28)
    await key('e')
    await until(() => window.debugGame().ride)
    await wait(1800)
    await key('e')
    await until(() => !window.debugGame().ride)
    assert((await state()).local[0] < 1)
    await key('m')
    await key('h')
    await page.locator('#panel .choose').nth(1).click()
    await travel('1')
    await snap('light')
    console.log('Route complete')
  } else {
    await snap('lane', 1450)
    await travel('2')
    await snap('inside', 680)
    await travel('3')
    await snap('pier', 600)
    await travel('4')
    await snap('bridge', 420)
    await travel('5')
    await snap('back', 430)
    await travel('6')
    await snap('will', 540)
    await move(0.04, 10.97, -1.85, 0.04, true)
    await snap('door')
    await key('e')
    await snap('ned', 750)
    await key('e')
    await travel('2')
    await snap('room-first')
    await key('v')
    await travel('3')
    await key('t')
    await snap('sunset', 1650)
    await key('e')
    await snap('wherry', 3000)
    await key('e')
    await key('t')
    await travel('1')
    await snap('night', 1750)
    await travel('2')
    await snap('night-inn', 490)
    await key('h')
    await snap('guide')
    await key('h')
    await key('t')
    await travel('1')
    await page.setViewportSize({ width: 845, height: 390 })
    await snap('mobile', 1650)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
