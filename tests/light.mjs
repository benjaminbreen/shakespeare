import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('review', { recursive: true })
const b = process.argv.includes('webkit')
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    })
const page = await b.newPage({ viewport: { width: 1336, height: 800 } })
const errors = []
function error(msg) {
  errors.push(String(msg))
  if (errors.length < 3) console.error(String(msg).slice(0, 790))
}
page.on('console', (m) => {
  if (m.type() === 'error') error(m.text())
})
page.on('pageerror', (e) => error(e.stack))
page.on('request', (q) => {
  if (q.url().startsWith('http')) error(q.url())
})
const state = () => page.evaluate(() => window.debugGame())

const key = (k) => page.keyboard.press(k)
const move = (x, z, a, p = 0.048, fp = false) =>
  page.evaluate((args) => window.inspectView(...args), [x, z, a, p, fp])
const steps = (n = 1) =>
  page.evaluate((n) => {
    for (let i = 0; i < n; i++) {
      window.skipDrawing = i !== n - 1
      window.advance()
    }
  }, n)
const clockSetup = () => {
  let q = [],
    clock = 2000
  window.requestAnimationFrame = (f) => q.push(f)
  window.advance = () => {
    clock += 1000 / 24
    const tasks = q
    q = []
    for (const f of tasks) f(clock)
  }
}
await page.addInitScript(clockSetup)
const [, , label = 'walk', build = 'release/The Western Walk.html'] = process.argv
async function shot(name) {
  const scene = await state()
  console.log(label, name, scene.draws, scene.tri, scene.textures)
  await page.screenshot({ path: 'review/' + label + '-' + name + '.jpg', quality: 95 })
  assert.equal(errors.length, 0)
}
const render = (n = 46) =>
  page.evaluate((n) => {
    window.skipDrawing = false
    for (let i = 0; i < n; i++) window.advance()
  }, n)
try {
  await page.goto(pathToFileURL(build).href + '?check')
  await page.evaluate(() => document.fonts.ready)
  await steps(5)
  await page.waitForTimeout(631)
  await key('Backslash')
  await steps(6)
  await page.waitForTimeout(379)
  await shot('morning')
  if (process.argv.includes('bench')) {
    const compare = process.argv.indexOf('vs')
    const entries = [{ page, label, ms: [] }]
    if (compare >= 0) {
      const other = await b.newPage({ viewport: page.viewportSize() })
      await other.addInitScript(clockSetup)
      await other.goto(pathToFileURL(process.argv[compare + 1]).href + '?check')
      await other.evaluate(async () => {
        await document.fonts.ready
        for (let i = 0; i < 11; i++) {
          window.skipDrawing = i !== 4 && i !== 10
          window.advance()
        }
      })
      await other.keyboard.press('Backslash')
      entries.push({ page: other, label: 'reference', ms: [] })
    }
    const sample = () => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const p = new Uint8Array(4)
      const finish = () => gl.readPixels(5, 5, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p)
      finish()
      const start = performance.now()
      for (let j = 0; j < 8; j++) window.advance()
      finish()
      return (performance.now() - start) / 8
    }
    for (let i = -1; i < 9; i++) {
      for (const entry of i % 2 ? [...entries].reverse() : entries) {
        const value = await entry.page.evaluate(sample)
        if (i >= 0) entry.ms.push(+value.toFixed(2))
      }
    }
    for (const entry of entries) {
      console.log(
        entry.label,
        'ms per frame, 8 frames per readback',
        entry.ms,
        'median',
        [...entry.ms].sort((a, b) => a - b)[4],
      )
    }
    if (entries.length === 2) {
      const ratios = entries[0].ms.map((t, i) => t / entries[1].ms[i])
      console.log('Median paired ratio', ratios.sort((a, b) => a - b)[4])
    }
  } else {
    await move(1.3, -36.4, -2.83, -0.165)
    await steps(7)
    await shot('toward')
    await move(1.4, 9.6, -2.62, -0.18)
    await steps(7)
    await shot('raking')
    await move(4.3, 17.6, -0.62, -0.16, true)
    await steps(6)
    await shot('row')
    await move(9.8, -73.5, -1.57, -0.06, true)
    await steps(6)
    await shot('arch')
    await move(6, -82, -0.71, -0.16)
    await steps(6)
    await shot('yard')
    await key('t')
    await render()
    await shot('evensong')
    await move(3.65, -25.4, -0.26, -0.078)
    await steps(6)
    await shot('dusk')
    await move(4.3, 17.6, -0.52, -0.14)
    await steps(6)
    await shot('duskrow')
    await move(3.65, -25.4, -0.26, -0.078)
    await key('t')
    await render()
    await shot('night')
    await key('t')
    await key('b')
    await render()
    await shot('mist')
    await key('b')
    await render()
    await shot('rain')
    await key('t')
    await render()
    await shot('wetlights')
    await key('t')
    await render()
    await shot('wetnight')
    if (!process.argv.includes('stills')) {
      await key('t')
      await key('b')
      await render()
      await page.setViewportSize({ width: 1336, height: 1000 })
      await key('Backslash')
      await move(5.16, -26.5, 0, 0.115)
      await steps(3)
      await key('e')
      await steps(20)
      await page.waitForTimeout(445)
      assert.equal((await state()).city.props.held, 'broom')
      await shot('controls')
      for (const width of [1336, 1114, 1041]) {
        await page.setViewportSize({ width, height: 1000 })
        await steps()
        const gap = await page.evaluate(() => {
          const controls = document.querySelector('#legend')
          const place = document.querySelector('#where')
          return (
            controls && place && controls.getBoundingClientRect().left - place.getBoundingClientRect().right
          )
        })
        assert(gap > 8, 'Keyboard hints overlap the location at ' + width)
        console.log('Controls gap', width, gap)
      }
      for (const option of ['Use lighter graphics', 'Restore fine detail']) {
        await key('h')
        await page.getByText(option, { exact: true }).evaluate((el) => el.click())
        await steps(4)
        await shot(option.startsWith('Use') ? 'lite' : 'fine')
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
