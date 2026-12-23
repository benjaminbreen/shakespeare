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
const page = await b.newPage({ viewport: { width: 1392, height: 848 } })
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
const travel = (n) => page.evaluate((n) => window.travelTo(n), n)
const click = (s) => page.locator(s).first().click({ timeout: 8000 })
const settle = () =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))))
async function shot(name) {
  await settle()
  const q = await state()
  console.log(name, q.tri, q.draws, q.textures, q.geometries, q.mode, q.room)
  await page.screenshot({ path: 'review/' + name + '.jpg', quality: 95 })
}
try {
  await page.goto(pathToFileURL('release/London and Environs.html').href + '?check')
  await page.waitForFunction(() => window.debugGame?.().ready, null, { timeout: 12000 })
  await page.waitForTimeout(650)
  const names = ['city', 'edge', 'village', 'hamlet', 'bankside']
  if (!['rooms', 'look', 'layout'].some((v) => process.argv.includes(v))) {
    for (let i = 0; i < 5; i++) {
      if (i > 0) await travel('78901'[i])
      await shot(names[i])
    }
  } else {
    if (process.argv.includes('layout')) {
      const walk = async (k, inside) => {
        await page.keyboard.down(k)
        try {
          await page.waitForFunction((x) => window.debugGame().room === x, inside, { timeout: 6000 })
        } finally {
          await page.keyboard.up(k)
        }
        await settle()
      }
      for (let i = 0; i < 4; i++) {
        await travel('7890'[i])
        await settle()
        const original = await state()
        await key('g')
        await click('#changePlan')
        await settle()
        const second = await state()
        assert.equal(second.walk, names[i])
        assert.notEqual(original.seed, second.seed)
        assert.notDeepEqual(original.plots, second.plots)
        assert.deepEqual(original.landmark, second.landmark)
        await shot('variant' + i)
        for (const [door, x, z, a, pitch] of second.doors) {
          await page.evaluate((args) => window.inspectView(...args), [x, z, a, pitch, true])
          await settle()
          await walk('w', true)
          await walk('s', false)
          console.log('Walked in and out', door)
        }
        await key('g')
        await click('#restorePlan')
        await settle()
        assert.deepEqual((await state()).plots, original.plots)
        await key('v')
      }
      await page.setViewportSize({ width: 390, height: 844 })
      await travel('7')
      await key('g')
      await click('#entry')
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 5000 }),
        click('#panel .choose'),
      ])
      assert.equal(download.suggestedFilename(), 'London-sources.md')
      await key('Escape')
      await key('g')
      await page.locator('#planNo').fill('1742')
      await click('#changePlan')
      await settle()
      assert.equal((await state()).seed, 1742)
      await key('g')
      await click('#restorePlan')
      await settle()
      assert.equal((await state()).seed, 1593)
      await shot('mobilecity')
      await click('#atlas')
      await shot('mobileatlas')
      await click('[data-id="edge"][data-room="0"]')
      await settle()
      await click('#act')
      await settle()
      await click('#act')
      await settle()
      await shot('mobileloom')
      await click('#panel .x')
      await travel('1')
      assert.equal((await state()).walk, 'bank')
    } else if (process.argv.includes('rooms')) {
      await key('g')
      await shot('atlas')
      let i = 0
      for (const [j, name] of names.slice(0, 4).entries()) {
        for (const n of [0, 1]) {
          if (i > 0) await key('g')
          await click('[data-id="' + name + '"][data-room="' + n + '"]')
          await settle()
          const q = await state(),
            room = q.doors[n][0]
          assert.equal(q.walk, name)

          if (i === 0) await shot('threshold')
          await key('e')
          await settle()
          assert((await state()).room, room + ' entrance')
          if (!q.first) await key('v')
          await shot(room)
          await key('e')
          await shot(room + '-detail')
          assert.equal((await state()).mode, 'object')
          await key('Escape')

          await page.keyboard.down('s')
          await page.waitForFunction(() => !window.debugGame().room, null, { timeout: 7000 })
          await page.keyboard.up('s')
          i++
        }
      }
    } else if (process.argv.includes('look')) {
      for (let i = 0; i < 4; i++) {
        if (i > 0) await travel('7890'[i])
        await shot(names[i])
      }
      await key('t')
      await page.waitForFunction((t) => window.debugGame().t > t + 1.2, (await state()).t)
      await shot('gold')
      await key('t')
      await page.waitForFunction((t) => window.debugGame().t > t + 1.2, (await state()).t)
      await shot('blue')
      await travel('7')
      await shot('lanterns')
      await key('t')
      await key('b')
      await page.waitForFunction((t) => window.debugGame().t > t + 1.2, (await state()).t)
      await shot('foggy')
      await key('b')
      await page.waitForFunction((t) => window.debugGame().t > t + 1.2, (await state()).t)
      await shot('drizzle')
    }
  }
  assert.equal(errors.length, 0)
} finally {
  await b.close()
}
