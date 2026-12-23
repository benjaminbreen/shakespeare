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
const page = await b.newPage({ viewport: { width: 1360, height: 820 } })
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
const click = (selector) => page.evaluate((s) => document.querySelector(s).click(), selector)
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
    q.p.map((n) => n.toFixed(2)),
    q.motion.action,
    q.city?.props.held,
    q.city?.props.phase,
  )
  await page.screenshot({ path: 'review/a-' + name + '.jpg', quality: 94 })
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
    clock += 1000 / 30
    const tasks = q
    q = []
    for (const f of tasks) f(clock)
  }
})

const label = () => page.evaluate(() => document.getElementById('use').dataset.s)
const down = (k) => page.keyboard.down(k),
  up = (k) => page.keyboard.up(k)
const held = async (name) => assert.equal((await state()).city.props.held, name)
try {
  await page.goto(pathToFileURL('release/The Western Walk.html').href + '?check')
  await page.evaluate(() => document.fonts.ready)
  await steps(5)
  await page.waitForTimeout(614)
  await key('Backslash')
  await page.setViewportSize({ width: 1800, height: 1060 })
  await page.waitForTimeout(525)
  await steps(8)
  await shot('hero')
  await page.setViewportSize({ width: 1360, height: 820 })
  await key('Backslash')
  await key('m')
  await shot('start')
  await move(4.6, -26.22, 0, 0.18)
  await steps(2)
  console.log(await label())
  await key('e')
  await steps(21)
  await shot('hold')
  await held('barrel')
  await page.reload()
  await steps(3)
  await page.waitForTimeout(761)
  assert((await state()).city.restored)
  await held('barrel')
  await key('q')
  await steps(10)
  await shot('cast')
  await held(null)
  await steps(6)
  const cast = (await state()).city.props.items[0]
  assert(cast.z < -28.25 && cast.y > 0.7)
  await shot('throw')
  await move(5.16, -26.5, 0, 0.115)
  await steps(3)
  await key('e')
  await steps(20)
  await held('broom')
  await key('q')
  await steps(6)
  await shot('swing')
  await steps(21)
  await held('broom')
  await key('c')
  await steps(4)
  // Keep the broom in the palm through the lowering motion, then
  // release it before Will straightens up. This replay runs at 30 Hz.
  await held('broom')
  assert.equal((await state()).city.props.phase, 'lower')
  await steps(7)
  await held(null)
  assert.equal((await state()).city.props.phase, 'settle')
  await move(3.8, -119, 0, 0.13)
  await down('Shift')
  await down('w')
  await steps(16)
  await shot('run')
  await up('w')
  await down('s')
  await steps(2)
  await shot('skid')
  assert.equal((await state()).motion.action, 'skid')
  await up('s')
  await up('Shift')
  await steps(28)
  await key('Space')
  await steps(11)
  await shot('jump')
  assert((await state()).motion.y > 0.88)
  await steps(16)
  await shot('land')
  await steps(10)
  assert.equal((await state()).motion.action, 'idle')
  await move(-3.62, -28.24, 0, 0.25)
  await steps(2)
  await key('Space')
  await down('w')
  await steps(18)
  await up('w')
  await steps(10)
  await shot('chest')
  assert.equal((await state()).motion.y, 0.63)
  await move(-6.25, -32.3, 0, 0.11)
  await steps(3)
  await shot('base')
  assert.equal(await label(), 'Climb ladder')
  await key('e')
  await steps(24)
  await shot('ladder')
  await page.reload()
  await steps(2)
  await page.waitForTimeout(600)
  assert((await state()).city.restored)
  assert.equal((await state()).motion.action, 'climb')
  await steps(20)
  await shot('rung')
  await steps(32)
  await shot('top')
  assert.equal((await state()).motion.y, 2.52)
  await key('e')
  await steps(64)
  assert.equal((await state()).motion.y, 0)
  await key('e')
  await steps(75)
  await key('Space')
  await down('d')
  await steps(13)
  await shot('leap')
  await up('d')
  await steps(40)
  assert.equal((await state()).motion.y, 0)
  await move(0, -73.5, -Math.PI / 2, 0.063, true)
  await steps(2)
  await key('Space')
  await steps(7)
  const under = await state()
  assert(under.motion.y > 0.2 && under.motion.y < 0.4)
  await move(8.72, -64, 0, 0.18, true)
  await steps(2)
  await key('Space')
  await steps(10)
  await shot('arch')
  assert((await state()).motion.y > 0.8)
  await travel('8')
  await steps(8)
  await key('Space')
  await steps(10)
  assert((await state()).motion.y > 0.8)
  await travel('1')
  await steps(5)
  await key('Space')
  await steps(9)
  await shot('bank')
  assert((await state()).motion.y > 0.7)
  await travel('7')
  await steps(3)
  await move(1.06, -25.06, -0.148, 0.06)
  await page.setViewportSize({ width: 390, height: 844 })
  await steps(4)
  await click('#leap')
  await steps(11)
  await shot('mobile')
  assert((await state()).motion.y > 0.8)
  assert.equal(errors.length, 0)
} finally {
  await b.close()
}
