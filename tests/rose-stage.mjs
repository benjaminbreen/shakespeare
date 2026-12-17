// Run with node tests/rose-stage.mjs [webkit]. Opens the Rose inside a
// stand-in page (tests/rose-stage.html) five times and closes it again. Each
// time it checks that the Rose drew, that the page beneath saw none of its
// keys or pointer presses, that styles and ids stayed on their own sides,
// and that closing left no element, WebGL context or window listener behind.
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const b = process.argv.includes('webkit')
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--enable-gpu', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    })
const page = await b.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.stack || e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

// Count WebGL contexts that are still alive, and listeners on window and
// document that have been added and not yet removed or aborted.
await page.addInitScript(() => {
  const contexts = [],
    get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const c = get.call(this, type, ...rest)
    if (c && /webgl/.test(type) && !contexts.includes(c)) contexts.push(c)
    return c
  }
  window.contexts = () => contexts.filter((c) => !c.isContextLost()).length
  const live = new Set(),
    add = EventTarget.prototype.addEventListener,
    remove = EventTarget.prototype.removeEventListener
  const capture = (o) => !!(typeof o === 'boolean' ? o : o?.capture)
  EventTarget.prototype.addEventListener = function (type, fn, o) {
    if ((this === window || this === document) && fn && !o?.signal?.aborted) {
      const entry = { target: this, type, fn, capture: capture(o) }
      if (![...live].some((e) => e.target === this && e.type === type && e.fn === fn && e.capture === entry.capture)) {
        live.add(entry)
        o?.signal?.addEventListener('abort', () => live.delete(entry))
      }
    }
    return add.call(this, type, fn, o)
  }
  EventTarget.prototype.removeEventListener = function (type, fn, o) {
    for (const e of live)
      if (e.target === this && e.type === type && e.fn === fn && e.capture === capture(o)) live.delete(e)
    return remove.call(this, type, fn, o)
  }
  window.listeners = () => [...live].map((e) => (e.target === window ? 'window ' : 'document ') + e.type)
})

const run = (fn, arg) => page.evaluate(fn, arg)
try {
  await page.goto(base + '/tests/rose-stage.html')
  await page.waitForFunction(() => window.openRose)
  const before = await run(() => window.listeners())
  for (let i = 0; i < 5; i++) {
    await run((i) => {
      window.seen.length = 0
      window.leaving = 0
      window.rose = window.openRose({ clock: { period: () => i % 3 }, leave: () => window.leaving++ })
      window.rose.left.then(() => (window.left = true))
    }, i)
    await page.waitForFunction(() => window.rose.state().elapsed > 0.1, null, { timeout: 15000 })
    await page.waitForSelector('#loading', { state: 'hidden' })
    const open = await run(() => {
      const root = document.querySelector('rose-stage').shadowRoot
      return {
        light: window.rose.state().light,
        contexts: window.contexts(),
        listeners: window.listeners().length,
        gameSun: document.getElementById('sun').textContent,
        roseSun: !!root.getElementById('sun'),
        gameButton: getComputedStyle(document.getElementById('sun')).color,
        roseButton: getComputedStyle(root.getElementById('plan')).color,
        body: getComputedStyle(document.body).backgroundColor,
        hud: getComputedStyle(root.getElementById('hud')).fontFamily,
      }
    })
    assert.equal(open.light, i % 3, 'starts in the light the clock gives')
    assert.equal(open.contexts, 1)
    assert(open.listeners > before.length, 'the listener count sees the Rose')
    assert.equal(open.gameSun, "The game's own sun")
    assert(open.roseSun)
    assert.equal(open.gameButton, 'rgb(0, 128, 0)')
    assert.notEqual(open.roseButton, 'rgb(0, 128, 0)')
    assert.equal(open.body, 'rgb(0, 0, 255)')
    assert.match(open.hud, /^Archivo/)

    // The Rose's keys and pointer presses stay with the Rose.
    const start = (await run(() => window.rose.state())).pos
    await page.keyboard.down('w')
    await page.waitForTimeout(400)
    await page.keyboard.up('w')
    assert.notDeepEqual((await run(() => window.rose.state())).pos, start, 'W walks in the Rose')
    await page.mouse.move(640, 400)
    await page.mouse.down()
    await page.mouse.move(700, 420)
    await page.mouse.up()
    await page.keyboard.press('2')
    assert.equal((await run(() => window.rose.state())).name, 'stage')
    assert.deepEqual(await run(() => window.seen), [])

    // Two visits in a row bring on the company, so its shared pieces are
    // disposed once and then drawn again.
    if (i === 2 || i === 3) {
      await page.locator('#date').click()
      await page.locator('#company').click()
      await page.waitForTimeout(600)
      assert((await run(() => window.rose.state().count)) > 80)
    }

    // The return link asks the host to leave, once.
    if (i === 1) {
      await page.keyboard.press('h')
      await page.locator('#return').click()
      assert.equal(await run(() => window.leaving), 1)
      await page.waitForFunction(() => window.left)
    }

    await run(() => window.rose.close())
    const shut = await run(() => ({
      box: !!document.querySelector('rose-stage'),
      contexts: window.contexts(),
      listeners: window.listeners(),
    }))
    assert.equal(shut.box, false, 'the container is gone')
    assert.equal(shut.contexts, 0, 'no WebGL context is left alive')
    assert.deepEqual(shut.listeners, before, 'no listener is left on window or document')

    // Keys reach the page again once the Rose has closed.
    await page.keyboard.press('w')
    assert.deepEqual(await run(() => window.seen), ['KeyW', 'up KeyW'])
    console.log('visit', i + 1, 'opened and closed cleanly')
  }
  assert.deepEqual(errors, [])
  console.log('The Rose stage passed')
} finally {
  await b.close()
  await server.close()
}
