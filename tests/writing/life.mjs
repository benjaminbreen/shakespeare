import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { ledgerIn, ledgerKey } from './stored.mjs'

const inspect = process.argv.includes('--inspect')
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
    })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 850 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.log(e.message.slice(0, 280))
    errors.push(e.message.slice(0, 280))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 340))
      errors.push(m.text().slice(0, 350))
    }
  })
  page.setDefaultTimeout(10000)
  const game = () => page.evaluate(() => window.debugGame())
  const data = () => ledgerIn(page)
  const press = (k) => page.keyboard.press(k)
  const app = page.locator('#writingLab #app')
  const btn = (op) => app.locator('[data-life="' + op + '"]')
  const click = (op) => btn(op).click()
  const pause = (ms) => page.waitForTimeout(ms)
  const snap = async (label) => {
    if (!inspect) return
    await mkdir('review', { recursive: true })
    await pause(690)
    await page.screenshot({ path: 'review/life-' + label + '.jpg', quality: 92 })
  }
  await page.addInitScript((skip) => {
    window.skipDrawing = skip
  }, !inspect)
  const url = pathToFileURL('release/The Western Walk.html')
  url.search = '?check'
  await page.goto(url.href, { timeout: 60000 })
  await page.waitForFunction(() => window.debugGame?.().ready, null, { timeout: 40000 })
  const go = async (x, z, a) => {
    await page.evaluate((arr) => window.inspectView(...arr), [x, z, a, -0.08])
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  }
  const visit = async (name) => {
    const c = (await game()).city.actors.find((a) => a.name === name)
    const sign = ['Marco', 'Ellen'].includes(name) ? 1 : -1
    // Martin stands west of Ruth when they talk across the stalls.
    if (name === 'Ruth') await go(c.x, c.z + 1.18, 0)
    else await go(c.x + sign * 1.26, c.z, (-Math.PI / 2) * sign)
    // “Talk to Nan” can appear a few frames before her trade prompt.
    if (name === 'Nan') await page.locator('#use').filter({ hasText: 'Trade with Nan' }).waitFor()
    const prompt = await page.locator('#use').innerText()
    if (!prompt.includes(name)) console.log('at', name, prompt, (await game()).merchant, c.x, c.z)
    assert(prompt.includes(name))
    await press('e')
    await app.locator('.sitter').waitFor()
  }
  await snap('start')
  await press('i')
  await btn('pick:cap').waitFor()
  await snap('will')
  await click('use')
  assert.equal((await data()).life.equipped.head, 'cap')
  assert.equal((await game()).equipment.head, 'cap')
  await snap('cap')
  await page.mouse.move(570, 240)
  await page.mouse.down()
  await page.mouse.move(795, 253, { steps: 8 })
  await page.mouse.up()
  await snap('turn')
  const openPos = (await game()).p
  assert.equal((await data()).energy, 100)
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('mobile')
  await click('tab:skills')
  await snap('skills')
  await press('Escape')
  assert.deepEqual((await game()).p, openPos)
  await page.setViewportSize({ width: 1360, height: 850 })
  await page.evaluate(() => window.gameSettings.set('interface.theme', 'paper'))
  await press('i')
  await snap('paper')
  await page.setViewportSize({ width: 740, height: 380 })
  await click('tab:skills')
  await snap('wide')
  await page.setViewportSize({ width: 360, height: 670 })
  await snap('narrow')
  const panelFits = () => app.locator('.condition').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
  assert(await panelFits(), 'Narrow paper stats fit the left column')
  assert.equal(
    await app
      .locator('.condition h1')
      .evaluate((el) =>
        Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)),
      ),
    2,
  )
  await page.setViewportSize({ width: 320, height: 568 })
  assert(await panelFits(), 'Small phone stats fit the left column')
  await press('i')
  await page.setViewportSize({ width: 1360, height: 850 })
  await page.evaluate(() => window.gameSettings.set('interface.theme', 'candle'))
  await visit('Walter')
  await snap('shop')
  await page.setViewportSize({ width: 390, height: 800 })
  await snap('port')
  await page.setViewportSize({ width: 1360, height: 850 })
  await click('pick:rosemary')
  await click('buy')
  assert.equal((await data()).life.bag.rosemary, 1)
  await click('use')
  assert((await data()).book.some((q) => q.id === 'goods-rosemary'))
  await press('Escape')
  console.log('Dress, skills and trade passed.')
  await page.evaluate(() => window.gameSettings.set('interface.theme', 'overlay'))
  await go(-3.52, -34.45, Math.PI)
  // The two merchants, listened to from the side.
  const until = (ask, wait = 25000) => page.waitForFunction(ask, null, { timeout: wait })
  await until(() => window.gameIdeas.state().target === 'talk-ships')
  await snap('merchants')
  await press('f')
  await until(() => window.gameIdeas.ear.state()?.line === 4)
  await press('f')
  await until(() => window.gameIdeas.ear.state()?.stage === 'end')
  assert.equal(await page.evaluate(() => window.gameIdeas.ear.state().rank), 2)
  await snap('heard')
  await pause(900)
  await press('f')
  assert((await data()).book.some((e) => e.id === 'talk-ships' && e.rarity === 'special'))
  const italian = async () => (await data()).book.find((e) => e.id === 'visit-marco-0')
  const start = (await italian()).text
  assert.equal((await italian()).rarity, 'rare')
  await visit('Marco')
  await snap('marco')
  for (const i of [1, 0, 1]) {
    await app.locator('[data-reply="' + i + '"]').click()
    await pause(360)
  }
  await snap('gift')
  assert.notEqual((await italian()).text, start)
  await app.locator('[data-act="packet"]').click()
  assert.equal((await data()).life.bag.petrarch, 1)
  await press('Escape')
  console.log('Overheard, befriended and received Petrarch.')
  await visit('Ruth')
  await click('pick:greek')
  await snap('bookseller')
  await click('buy')
  await click('use')
  assert.equal((await data()).life.skills.greek, 1)
  await click('pick:french')
  await click('buy')
  await click('use')
  assert.equal((await data()).visits.colette.skill, 1)
  await click('tab:work')
  await click('bonus')
  await snap('bonus')
  for (let i = 0; i < 3; i++) {
    await pause(300)
    await press('Space')
  }
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).d.life.market.bookseller.worked, ledgerKey)
  await press('Escape')
  await visit('Cicely')
  await click('pick:green')
  await click('buy')
  await click('use')
  await press('Escape')
  await press('i')
  await snap('green')
  await click('pick:petrarch')
  await snap('book')
  await click('use')
  await press('Escape')
  await visit('Colette')
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('phone-chat')
  await app.locator('[data-reply="0"]').click()
  await press('Escape')
  await visit('Ellen')
  await snap('phone-shop')
  await page.setViewportSize({ width: 1360, height: 850 })
  await click('pick:pear')
  await click('buy')
  await press('Escape')
  await visit('Walter')
  await click('tab:work')
  await click('work')
  assert.equal((await data()).life.bag.pear, undefined)
  await press('Escape')
  await visit('Nan')
  await click('pick:cake')
  await click('buy')
  await click('tab:sell')
  await click('pick:cake')
  await click('sell')
  await click('chat')
  await pause(130)
  assert.equal((await game()).mode, 'speech')
  await press('Escape')
  const before = (await data()).life
  await page.reload({ timeout: 60000 })
  await page.waitForFunction(() => window.debugGame?.().ready, null, { timeout: 40000 })
  assert.deepEqual((await data()).life, before)
  assert.equal((await game()).equipment.body, 'green')
  assert.equal((await data()).visits.colette.skill, 2)
  assert.deepEqual(errors, [])
  console.log('Study, tips, new clothes, French and reload passed.')
} finally {
  await browser.close()
}
