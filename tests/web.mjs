// Exercise the served production files, including separate HTML entries.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({
  preview: { host: '127.0.0.1', port: 0, open: false },
  logLevel: 'error',
})
const base = 'http://127.0.0.1:' + server.httpServer.address().port
let browser
try {
  browser = process.argv.includes('webkit')
    ? await webkit.launch()
    : await chromium.launch({
        channel: 'chromium',
        args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
      })
  const page = await browser.newPage({ viewport: { width: 1160, height: 730 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (entry) => {
    if (entry.type() === 'error') errors.push(entry.text())
  })
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url())
  })
  async function open(path, ready) {
    const url = new URL(path, base)
    url.searchParams.set('check', '1')
    const response = await page.goto(url.href)
    assert(response.ok(), path)
    await page.waitForFunction(ready, null, { timeout: 30000 })
    await page.evaluate(() => document.fonts.ready)
    assert.deepEqual(errors, [])
    console.log(path.split('#')[0], 'ready')
  }
  const game = () => window.debugGame?.().ready
  const state = () => page.evaluate(() => window.debugGame())
  // A plain start is Bankside. The jump and its sounds are tried in the City.
  await open('/', game)
  assert.equal((await state()).walk, 'bank')
  await open('/?place=city&room=west', game)
  const start = await state()
  assert.equal(start.walk, 'city')
  assert(Math.abs(start.p[2] + 25.4) < 0.3 && start.draws > 0)
  await page.keyboard.press('Space')
  await page.waitForFunction(() => window.debugGame().motion.y > 0.1)
  await page.waitForFunction(() => ['footwork', 'instruments', 'consort', 'london', 'calls'].every(k => window.soundCheck().samples.includes(k)))
  await page.waitForFunction(() => window.soundCheck().events.some((e) => e.event === 'land'))
  await open('/?place=city&room=yard', game)
  assert(Math.abs((await state()).p[2] + 83) < 0.3)
  await open('/?place=helen&room=chamber', game)
  assert((await state()).room && (await state()).p[1] > 3)
  await page.keyboard.press('e')
  await page.waitForFunction(() => !window.debugGame().room)
  assert.equal((await state()).walk, 'helen')
  await open('/?place=bank', game)
  assert.equal((await state()).walk, 'bank')
  await open(
    '/lab.html',
    () => document.querySelector('[data-mode=line]').getAttribute('aria-pressed') === 'true',
  )
  const play = await page.locator('#try').getAttribute('href')
  assert(play.includes('#'))
  await open('/' + play, game)
  assert.equal((await state()).walk, 'bank')
  await open('/lab.html?street', () => window.streetState?.().active && window.streetState().draws > 0)
  await open('/lab.html?workshop', () => window.workCheck?.().active && window.workCheck().draws > 0)
  await open('/rose.html', () => window.roseTest?.().draws > 0)
  await page.keyboard.press('h')
  const back = await page.locator('#return').getAttribute('href')
  assert.equal(new URL(back, base).searchParams.get('place'), 'bank')
  const responses = await Promise.all(
    ['/third-party-licenses.txt', '/art/im-fell-english.woff2', '/art/monsoon-clouds.webp'].map((p) =>
      page.request.get(base + p),
    ),
  )
  for (const r of responses) assert(r.ok(), r.url())
  assert.match(await responses[0].text(), /three/i)
  assert.deepEqual(errors, [])
  console.log(
    'Hosted routes, WebGL, jump sounds, all five audio files, character transfer, artwork and license checks passed.',
  )
} finally {
  await browser?.close()
  await server.close()
}
