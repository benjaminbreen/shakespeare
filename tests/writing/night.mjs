import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { ledgerIn } from './stored.mjs'

const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1320, height: 795 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(10000)
  const el = (sel) => page.locator('#writingLab ' + sel).first()
  const click = (cmd) => el('[data-do="' + cmd + '"]').click()
  const press = (code) => page.keyboard.press(code)
  const get = () => ledgerIn(page)
  // The old save is written once, from another file's page: files share one
  // store. An init script that touches localStorage at the start of a load
  // can get there before Chromium is ready, on a busy machine. That page then
  // sees an empty store until the next load, though nothing has been lost.
  await page.goto(new URL('../../package.json', import.meta.url).href)
  await page.evaluate(() =>
    localStorage.setItem(
      'sit-st-helen-folio-1',
      JSON.stringify({ kept: ['cloth'], draft: 'A private page.' }),
    ),
  )
  await page.addInitScript(() => {
    window.skipDrawing = true
    window.diaryRequests = []
    window.fetch = async (url, options) => {
      if (url !== 'https://example.invalid/v1/chat/completions')
        throw Error('Only the test provider is available')
      window.diaryRequests.push(JSON.parse(options.body))
      return Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                value: 'William Shakespeare went up to his chamber and there retired.',
              }),
            },
          },
        ],
      })
    }
  })
  const uri = pathToFileURL('release/Will at Home.html')
  uri.search = '?check'
  await page.goto(uri.href, { timeout: 60000 })
  await page.waitForFunction(() => window.debugGame?.().ready)
  assert.match(await page.evaluate(() => localStorage.getItem('sit2/live/home')), /A private page/)
  await press('n')
  await el('.cb-list').waitFor()
  assert.equal((await get()).book.filter((e) => e.acquired === 'Example').length, 0)
  assert.equal((await get()).book.filter((e) => e.title === 'Alice').length, 1)
  await el('.cb-row').first().click()
  await click('pickScene:this')
  await click('go:plays')
  await click('newPlay')
  await el('.studio').waitFor()
  await el('[data-input=title]').fill('The Unsent Letter')
  await click('advance')
  await el('[data-genre="Tragedy"]').click()
  await click('advance')
  await el('[data-input=setting]').fill('A counting house at dusk')
  await click('advance')
  await el('[data-input=theme]').fill('Can silence keep a promise?')
  await el('[data-input=conflict]').fill('A clerk must deliver a forged letter.')
  await click('advance')
  await click('go:scene')
  await click('addScene')
  await el('.paper [data-input$="-plot"]').fill('The clerk breaks the seal.')
  await el('.paper [data-input$="-role0"]').fill('Clerk')
  await click('go:lines')
  await el('.cue textarea').fill('Private draft text')
  await click('commit')
  await click('go:book')
  await click('settings')
  await el('#provider').selectOption('custom')
  await el('#endpoint').fill('https://example.invalid/v1/chat/completions')
  await el('#model').fill('simulated-poet')
  await el('#writeAccount').check()
  await click('preferences')
  await press('Escape')
  await page.evaluate(() => window.inspectView(-25.02, -6.44, 1.57, 0))
  // The bed in his chamber works like any other: lie down, then sleep. The
  // key does nothing until he has settled, which takes under half a second.
  const offered = (label) => page.waitForFunction((s) => document.querySelector('#use').dataset.s === s, label)
  await offered('Lie down')
  await press('e')
  await offered('Sleep until morning')
  const down = await page.evaluate(() => window.debugGame().t)
  await page.waitForFunction((t) => window.debugGame().t > t + 0.7, down)
  await press('e')
  await el('.alm').waitFor()
  await page.waitForFunction(() => window.diaryRequests.length === 1)
  // The answer is stored a moment after the request goes out.
  let ledger = await get()
  for (let i = 0; i < 100 && ledger.days[0]?.engine === 'Offline'; i++) {
    await page.waitForTimeout(50)
    ledger = await get()
  }
  const { days, settings } = ledger
  assert.equal(days.length, 1)
  assert.match(days[0].engine, /simulated-poet/)
  assert.match(days[0].account, /there retired/)
  assert.equal(settings.provider, 'off')
  assert(days[0].events.some((line) => line.includes('chamber')))
  assert.doesNotMatch(
    await page.evaluate(() => JSON.stringify(window.diaryRequests)),
    /A private page|Private draft text|hanging a sheet|The Unsent Letter|forged letter|breaks the seal/,
  )
  await press('Escape')
  await page.reload({ timeout: 60000 })
  await page.waitForFunction(() => window.debugGame?.().ready)
  await press('n')
  await click('almanack')
  assert.match(await el('.alm-account p').textContent(), /there retired/)
  await press('ArrowRight')
  await el('[data-alm=bedtime]').click()
  assert.equal((await get()).days.length, 2)
  assert.equal((await get()).days[1].engine, 'Offline')
  assert.equal(await page.evaluate(() => window.diaryRequests.length), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Main walk, legacy line, bedside interaction, simulated Almanack request, reload and offline sleep passed.',
  )
} finally {
  await browser.close()
}
