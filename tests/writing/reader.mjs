import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { initial, key, packText } from '../../src/writing/ledger.js'
import { ledgerIn } from './stored.mjs'
import assert from 'node:assert/strict'

const mac = process.argv.includes('--webkit')
const browser = mac
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio'],
    })
try {
  const page = await browser.newPage({ viewport: { width: 1290, height: 810 } })
  const errors = []
  const state = initial()
  for (let i = 0; i < 56; i++) {
    const e = state.book[i % 5]
    state.book.push({
      ...e,
      id: 'new-' + i,
      title: 'Extra ' + i,
      rarity: i % 9 ? 'common' : 'rare',
      tags: ['witness', '<daisies>'],
      text: i === 0 ? 'A very long entry. '.repeat(128) : 'Another note from Cheapside.',
    })
  }
  page.setDefaultTimeout(7000)
  page.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  page.on('request', (req) => {
    if (/^http/.test(req.url())) errors.push(req.url())
  })
  await page.addInitScript(
    ([k, book]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, book)
      window.skipDrawing = true
    },
    [key, packText(state)],
  )
  const url = pathToFileURL('release/The Writing Lab.html')
  url.search = '?check'
  const el = (sel) => page.locator('#writingLab ' + sel)
  const section = 'select[data-field=section]'
  const sort = 'select[data-field=sort]'
  const search = el('.cb-filter input')
  const row = el('.cb-row')
  const keypress = (k) => page.keyboard.press(k)
  const click = async (cmd) =>
    el('[data-do="' + cmd + '"]')
      .first()
      .click()
  const book = () => ledgerIn(page)
  const offset = () => el('.cb-list').evaluate((node) => node.scrollTop)
  await page.goto(url.href, { timeout: 60000 })
  await el('.cb-list').waitFor()
  assert((await row.count()) > 55)
  assert.equal(await el('#project, .detail, .studio').count(), 0)
  assert.equal(await page.locator('#hud').isVisible(), false)
  const center = (await el('.cb-index').boundingBox()).x
  await el(sort).selectOption('title')
  assert.match(await row.first().textContent(), /A double take/)
  await el(sort).selectOption('rare')
  assert.match(await el('.cb-rank').first().textContent(), /Distinctive/)
  assert.equal(await row.first().getAttribute('data-level'), 'rare')
  await search.fill('parish    1565')
  assert.equal(await row.count(), 1)
  await search.fill('extra')
  await el('.cb-list').evaluate((node) => (node.scrollTop = 493))
  await page.waitForTimeout(100)
  await el(section).selectOption('voice')
  assert.equal(await search.inputValue(), '')
  await search.fill('HANG ME')
  assert.match(await row.first().textContent(), /Alice/)
  await el(section).selectOption('all')
  assert.equal(await search.inputValue(), 'extra')
  assert.equal(await el(sort).inputValue(), 'rare')
  assert.equal(await offset(), 493)
  await el(section).selectOption('tag-<daisies>')
  // A list opens with the best first. Newest first keeps them in the order made.
  assert.equal(await el(sort).inputValue(), 'rare')
  await el(sort).selectOption('recent')
  assert.equal(await row.count(), 56)
  await row.first().click()
  await page.waitForTimeout(550)
  assert((await el('.cb-index').boundingBox()).x < center - 100)
  assert(await el('.cb-text').evaluate((n) => n.scrollHeight > n.clientHeight))
  for (const [arrow, title] of [
    ['ArrowRight', 1],
    ['ArrowDown', 2],
    ['ArrowLeft', 1],
    ['ArrowUp', 0],
  ]) {
    await keypress(arrow)
    assert.equal(await el('.detail h2').textContent(), 'Extra ' + title)
  }
  await click('star')
  await el('[data-leaf=format]').click()
  await el('.cb-side.leaf').waitFor()
  assert(await el('.cb-binding').evaluate((c) => c.width > 0))
  await keypress('Escape')
  await el(section).selectOption('star')
  assert.equal(await row.count(), 1)
  await el(section).selectOption('evidence')
  await row.first().click()
  assert.match(await el('.cb-reading a').first().getAttribute('href'), /^https?:/)
  assert.equal(await el('[data-do=use]').count(), 0)
  await keypress('Escape')
  await el(section).selectOption('all')
  await el(section).selectOption('star')
  for (const [width, height] of [
    [850, 670],
    [390, 844],
    [320, 568],
    [812, 375],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(500)
    const list = await el('.cb-list').boundingBox()
    assert(list.height >= 50 && list.x >= -2 && list.x + list.width <= width + 2, JSON.stringify(list))
    await row.first().click()
    await page.waitForTimeout(500)
    assert.equal(await el('.cb-index').evaluate((n) => n.inert), width < 850)
    const detail = await el('.cb-side').boundingBox()
    assert(detail.x >= -2 && detail.x + detail.width <= width + 2, JSON.stringify(detail))
    await el('[data-leaf=back]').first().click()
  }
  await page.setViewportSize({ width: 1200, height: 740 })
  await click('go:day')
  await click('effect:1')
  await click('rest')
  await el('.alm').waitFor()
  assert.match(await el('.alm-account p').textContent(), /^William Shakespeare .*wine/)
  assert.equal((await book()).days.length, 1)
  assert.match(await el('.alm-news a').getAttribute('href'), /1593\.pdf#page=32/)
  await el('[data-alm=events]').click()
  assert.match(await el('.alm-events').textContent(), /retired/)
  await el('[data-alm=night]').click()
  assert.equal(await el('.alm').getAttribute('data-paper'), 'dark')
  await keypress('Escape')
  await keypress('y')
  await click('rest')
  assert.equal((await book()).days.length, 2)
  assert.match(await el('.alm-news').first().textContent(), /Earlier notice/)
  await keypress('ArrowLeft')
  assert.equal(await el('[data-alm=day]').inputValue(), '0')
  await keypress('ArrowRight')
  assert.equal(await el('[data-alm=day]').inputValue(), '1')
  await page.reload({ timeout: 60000 })
  await click('almanack')
  assert.equal(await el('.alm').getAttribute('data-paper'), 'dark')
  assert.equal(await el('[data-alm=day] option').count(), 3)
  await el('[data-alm=close]').click()
  await row.first().click()
  assert.equal(await el('.cb-side.leaf').count(), 1)
  assert.deepEqual(errors, [])
  console.log('Index, saved queries, detail styles, arrows, narrow layouts, two nights and reload passed.')
} finally {
  await browser.close()
}
