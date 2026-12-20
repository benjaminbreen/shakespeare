import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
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
const click = (selector) =>
  page.evaluate(
    (s) =>
      (
        document.querySelector(s) || document.getElementById('writingLab').shadowRoot.querySelector(s)
      ).click(),
    selector,
  )
const move = (x, z, a, p = 0.048, fp = false) =>
  page.evaluate((args) => window.inspectView(...args), [x, z, a, p, fp])
const steps = (n = 1) =>
  page.evaluate((n) => {
    for (let i = 0; i < n; i++) {
      window.skipDrawing = i !== n - 1
      window.advance()
    }
  }, n)
async function shot(name) {
  await steps()
  const q = await state()
  console.log(
    name,
    q.city?.clock.toFixed(1),
    q.mode,
    q.city?.actors.length,
    q.city?.hits,
    q.city?.kept,
    q.city?.stage,
    q.tri,
    q.draws,
  )
  await page.screenshot({ path: 'review/c-' + name + '.jpg', quality: 94 })
}
const npc = async (name) => (await state()).city.actors.find((s) => s.name === name)
const approach = async (name, d = 1.22) => {
  const s = await npc(name)
  await move(s.x + Math.sin(s.a) * d, s.z + Math.cos(s.a) * d, -s.a, 0.06, true)
  await steps(1)
}
await page.addInitScript(() => {
  let clock = 2000,
    q = []
  window.requestAnimationFrame = (f) => q.push(f)
  window.advance = () => {
    clock += 60
    const tasks = q
    q = []
    for (const f of tasks) f(clock)
  }
})
try {
  await page.goto(pathToFileURL('release/A Day in Cheapside.html').href + '?check')
  await page.evaluate(() => document.fonts.ready)
  await steps(3)
  await page.waitForTimeout(620)
  writeFileSync('review/cheap-map.json', JSON.stringify(await page.evaluate(() => window.streetMap())))
  // 54 in the market in the morning and 12 on the way down to the wharf.
  assert.equal((await state()).city.actors.filter((a) => a.zone === 'market').length, 54)
  assert.equal((await state()).city.actors.filter((a) => a.zone === 'hill').length, 12)
  await key('m')
  await steps(19)
  await shot('open')
  if (process.argv.includes('first')) {
    await steps(3)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(124)
    await steps(2)
    await shot('phone')
    process.exitCode = errors.length ? 1 : 0
  } else {
    await key('n')
    await shot('folio')
    await key('Escape')
    await page.keyboard.down('w')
    await steps(34)
    await page.keyboard.up('w')
    await steps(5)
    await shot('song')
    await approach('Ned')
    await shot('ned')
    await key('e')
    await steps(3)
    await shot('talk')
    if ((await state()).mode === 'speech') await click('#panel .choose')
    await key('Escape')
    await move(1.1, 12.25, -0.39, -0.04)
    await steps(109)
    await shot('verse')
    await steps(85)
    await shot('purse')
    assert.equal((await state()).city.stage, 'chase')
    await key('x')
    await steps(28)
    assert(await page.evaluate(() => window.debugGame().city.dog.route.points.every(
      p => Number.isFinite(p.x) && Number.isFinite(p.z) && Object.keys(p).length === 2)))
    await shot('seek')
    if (!process.argv.includes('fast')) {
      await approach('Ned')
      await key('e')
      await click('#panel .choose')
      await shot('hint')
      await key('Escape')
      const q = await state()
      const thief = q.city.thief
      await approach(thief)
      await shot('grab')
      await key('e')
      await shot('challenge')
      await click('#panel .choose')
      await key('Escape')
      assert.equal((await state()).city.stage, 'return')
      await approach('James')
      await key('e')
      await click('#panel .choose')
      await shot('thanks')
      assert.equal((await state()).city.stage, 'done')
      await key('Escape')
      const s = await npc('Ned')
      await move(s.x + 2.16, s.z, -Math.PI / 2)
      await page.keyboard.down('Shift')
      await page.keyboard.down('w')
      await steps(10)
      await page.keyboard.up('w')
      await page.keyboard.up('Shift')
      await steps(4)
      await shot('contact')
      await key('k')
      await steps(40)
      await key('n')
      await click('[data-shelf=moves]')
      await shot('gestures')
      assert.ok((await state()).city.kept > 0)
      const [saved] = await Promise.all([
        page.waitForEvent('download', { timeout: 7000 }),
        click('[data-leaf=export]'),
      ])
      assert.equal(saved.suggestedFilename(), 'Cheapside gestures.json')
      const lab = await b.newPage()
      await lab.goto(pathToFileURL('release/The Street.html').href + '?check')
      await lab.waitForFunction(() => window.streetState?.()?.t > 0, null, { timeout: 14000 })
      assert.equal(await lab.evaluate(() => window.streetState().kept), 0)
      await lab.setInputFiles('#importData', await saved.path())
      await lab.waitForFunction(() => window.streetState().kept > 0, null, { timeout: 7000 })
      console.log('Imported Cheapside motion into The Street')
      await lab.close()
      await click('.cb-row[data-pos]')
      await click('[data-replay]')
      await steps(12)
      await shot('play')
      assert((await state()).city.playing)
      await key('Escape')
      const joan = await npc('Joan')
      await move(joan.x + 0.27, joan.z + 0.84, -0.31, 0.05, true)
      await steps(2)
      await key('e')
      await shot('joan')
      const choose = (phrase) =>
        page.evaluate(
          (phrase) =>
            Array.from(document.querySelectorAll('#panel .choose'))
              .find((b) => b.textContent.includes(phrase))
              .click(),
          phrase,
        )
      await choose('quarrel')
      await shot('argue')
      await choose('silver dish')
      await key('Escape')
      assert.equal((await state()).city.choice, 'share')
      await key('7')
      await key('t')
      await steps(20)
      await shot('candle')
      await key('t')
      await steps(20)
      await shot('moon')
      await key('t')
      await key('8')
      await steps(2)
      assert.equal((await state()).walk, 'edge')
      await key('7')
      await steps(22)
      await page.setViewportSize({ width: 390, height: 844 })
      await steps(3)
      await shot('phone')
      await click('#streetNotes')
      await shot('pocket')
      await key('Escape')
      await key('1')
      await steps(2)
      assert.equal((await state()).walk, 'bank')
    }
    assert.equal(errors.length, 0)
  }
} finally {
  await b.close()
}
