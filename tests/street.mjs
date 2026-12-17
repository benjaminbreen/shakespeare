import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = process.argv.includes('webkit')
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
    })
const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
mkdirSync('review', { recursive: true })
const errors = []
p.on('pageerror', (e) => {
  if (errors.length < 3) console.log(e.stack?.slice(0, 600))
  errors.push(e.message)
})
p.on('console', (e) => {
  if (e.type() === 'error') {
    if (errors.length < 3) console.log(e.text().slice(-1000))
    errors.push(e.text())
  }
})
p.on('request', (r) => {
  if (r.url().startsWith('http')) errors.push(r.url())
})
const click = (s) => p.locator(s).first().click({ timeout: 5000 })
const state = () => p.evaluate(() => window.streetState?.())
const wait = (f) => p.waitForFunction(f, null, { timeout: 20000 })
const snap = async (name) => {
  await p.waitForTimeout(195)
  await p.screenshot({ path: 'review/' + name + '.jpg', quality: 94 })
  const d = await state()
  console.log(name, d?.t.toFixed(2), d?.film, d?.gestures, d?.kept, d?.positions?.[0].slice(1, 3))
}
try {
  await p.goto(pathToFileURL('release/The Street.html').href + '?check')
  await wait(() => window.streetState?.().t > 0.21)
  await snap('street')
  console.log(await state())
  await p.keyboard.down('w')
  await wait(() => window.streetState().gestures.length >= 1)
  await p.keyboard.press('g')
  await wait(() => window.streetState().gestures.length >= 2)
  await snap('moving')
  await wait(() => window.streetState().t > 7.8)
  await p.keyboard.up('w')
  await snap('after')
  await click('#book')
  await click('.entry .pair button')
  await click('#hold')
  await p.locator('#scrub').evaluate((el) => {
    el.value = 56
    el.dispatchEvent(new Event('input'))
  })
  await snap('theatre')
  await click('.entry .pair button:nth-child(2)')
  await wait(() => window.streetState().film > 41)
  await snap('perform')
  await click('#live')
  await click('#practice')
  await p.selectOption('#other', '3')
  await click('#crash')
  await wait(() => window.streetState().t > 0.76)
  await snap('brace')
  await wait(() => window.streetState().t > 3)
  await click('#replay')
  await p.locator('#scrub').evaluate((el) => {
    el.value = 49
    el.dispatchEvent(new Event('input'))
  })
  await snap('rewind')
  await click('#live')
  await click('#marks')
  await p.selectOption('#walker', '1')
  await click('#reverse')
  await wait(() => window.streetState().t > 0.88)
  await snap('cloth')
  await wait(() => window.streetState().t > 2.25)
  await snap('turn')
  await click('#hold')
  await click('#step')
  await click('[data-rate=".5"]')
  await click('#restart')
  await click('#hour')
  await snap('dusk')
  await p.setViewportSize({ width: 390, height: 844 })
  await snap('street-phone')
  await click('[data-mode=line]')
  await snap('lab-return')
  await click('[data-mode=street]')
  await p.setViewportSize({ width: 1200, height: 720 })
  await click('#book')
  const [file] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }), click('#exportBook')])
  const path = await file.path()
  assert.ok(JSON.parse(readFileSync(path, 'utf8')).length)
  await p.reload()
  await wait(() => window.streetState?.().t > 0.15)
  await click('#book')
  await p.setInputFiles('#importData', path)
  await wait(() => window.streetState().kept >= 1)
  await snap('reopened')
  assert.equal(errors.length, 0)
  console.log('Street passed')
} finally {
  await browser.close()
}
