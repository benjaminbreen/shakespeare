import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { key } from '../../src/writing/ledger.js'
import { ledgerIn } from './stored.mjs'

const browser = process.argv.includes('--webkit')
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio'],
    })
try {
  const page = await browser.newPage({ viewport: { width: 1290, height: 810 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(10000)
  await page.addInitScript(() => (window.skipDrawing = true))
  const uri = pathToFileURL('release/Will at Home.html')
  uri.search = '?check'
  const el = (selector) => page.locator('#writingLab ' + selector).first()
  const button = (cmd) => el('[data-do="' + cmd + '"]:visible')
  const field = (name) => el('[data-input="' + name + '"]')
  const get = () => ledgerIn(page)
  const openMuse = async () => {
    await page.waitForFunction(() => window.debugGame?.().ready)
    await page.keyboard.press('u')
    await button('go:plays').click()
    await button('newPlay').waitFor()
  }
  const unavailable = async (cmd) => {
    assert.equal(await el('[data-do="' + cmd + '"]:visible:enabled').count(), 0, cmd)
  }
  const startPlay = async () => {
    await button('newPlay').click()
    assert.equal(await field('title').inputValue(), '')
    assert(await button('advance').isDisabled())
    await unavailable('go:scene')
    await unavailable('go:lines')
  }
  await page.goto(uri.href, { timeout: 60000 })
  await openMuse()
  await unavailable('resume:0')
  const start = (await get()).minutes
  const advance = async (step) => {
    assert.equal((await get()).minutes, start + 10 * (step - 1))
    await unavailable('go:scene')
    await unavailable('go:lines')
    await button('advance').click()
    assert.equal((await get()).minutes, start + 10 * step)
  }
  const title = 'The Divided House'
  await startPlay()
  await field('title').fill(title)
  await advance(1)
  assert(await button('advance').isDisabled())
  await el('[data-genre="Tragedy"]').click()
  await advance(2)
  const setting = 'A warehouse by the river'
  await field('setting').fill(setting)
  await page.reload({ timeout: 60000 })
  await openMuse()
  await button('resume:0').click()
  assert.equal(await field('setting').inputValue(), setting)
  await advance(3)
  await field('theme').fill('What does a brother owe?')
  assert(await button('advance').isDisabled())
  await field('conflict').fill('Only one brother can inherit the house.')
  await advance(4)
  await unavailable('go:lines')
  await button('go:scene').click()
  await button('addScene').click()
  await unavailable('go:lines')
  const role = el('.paper [data-input$="-role0"]')
  await role.fill('')
  await el('.paper [data-input$="-plot"]').fill('The eldest brother opens the will.')
  await unavailable('go:lines')
  await role.fill('Thomas')
  await button('go:lines').click()
  const speech = 'One house, two heirs, and here a single key.'
  const line = el('.cue textarea')
  const beforeLine = (await get()).minutes
  await line.fill(speech)
  assert.equal((await get()).minutes, beforeLine)
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await openMuse()
  await startPlay()
  const second = 'The River Bride'
  await field('title').fill(second)
  await button('advance').click()
  await el('[data-genre="Tragedy"]').waitFor()
  assert(await button('advance').isDisabled())
  const saved = await get()
  assert.equal(saved.plays.length, 2)
  assert.equal(saved.plays[0].title, title)
  assert.equal(saved.plays[0].genre, 'Tragedy')
  assert.equal(saved.plays[1].title, second)
  assert(!saved.plays[1].genre)
  await page.reload({ timeout: 60000 })
  await openMuse()
  await button('resume:1').waitFor()
  await button('resume:0').click()
  assert.equal(await line.inputValue(), speech)
  assert.equal((await get()).minutes, saved.minutes)
  assert.deepEqual(errors, [])
  console.log(
    'New plays, staged choices, elapsed time, scene requirements and desktop to phone resume passed.',
  )
} finally {
  await browser.close()
}
