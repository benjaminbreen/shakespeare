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
  await page.goto(pathToFileURL('release/The Western Walk.html').href + '?check')
  await page.evaluate(() => document.fonts.ready)
  await steps(3)
  await page.waitForTimeout(610)
  writeFileSync('review/cheap-map.json', JSON.stringify(await page.evaluate(() => window.streetMap())))
  const views = [
    ['tap', 6.8, -46.7, -1.14, 0.184, true],
    ['row', 4.3, 17.6, -0.62, -0.16, true],
    ['water', 4, -32, -0.21, -0.19],
    ['south', -7.4, -50, -0.21, -0.18, true],
    ['tower', 8.5, -64, -0.67, -0.22, true],
    ['arch', 9.8, -73.5, -1.57, -0.06, true],
    ['yard', 6, -82, -0.71, -0.16],
    ['pulpit', 1, -90, -0.87, -0.33, true],
    ['pauls', 11.8, -127, -1.42, -0.17],
    ['books', 16.8, -91, 1.38, -0.12],
    ['dog', 22, -93.7, 1, -0.29, true],
    ['east', -25, -54, -0.36, -0.58, true],
  ]
  if (!process.argv.includes('flow')) {
    await shot('west')
    for (const [name, ...pose] of views) {
      await move(...pose)
      await steps(4)
      await shot(name)
    }
    console.log((await state()).stream)
  }
  if (process.argv.includes('flow')) {
    const q = await state()
    await steps(23)
    const loose = (await state()).city.sheet
    await move(loose.x, loose.z + 1.48, 0, 0.22, true)
    await steps(2)
    await shot('loose')
    await key('e')
    await shot('catch')
    assert((await page.locator('#panel').textContent()).includes('purple'))
    await click('#panel .choose')
    assert.equal((await state()).city.sheet.status, 'carry')
    const run = async (n, k = 'w') => {
      await page.keyboard.down('Shift')
      await page.keyboard.down(k)
      await steps(n)
      await page.keyboard.up(k)
      await page.keyboard.up('Shift')
      await steps(6)
    }
    await move(-6.34, -38, 0)
    await run(49)
    console.log('past conduit', (await state()).p)
    assert((await state()).p[2] < -48)
    await move(9, -73.5, -Math.PI / 2, 0, true)
    await run(78)
    console.log('past tower', (await state()).p)
    assert((await state()).p[0] < -8, 'walk under the tower')
    await run(76, 's')
    // The street is full of people. He waits for whoever is behind him.
    for (let k = 0; k < 5 && (await state()).p[0] <= 7; k++) {
      await steps(30)
      await run(24, 's')
    }
    assert((await state()).p[0] > 7, 'walk back')
    await move(1, -104, 0, 0, true)
    await run(62)
    await steps(6)
    await shot('flow')
    assert.equal((await state()).city.stage, 'chase')
    const before = await state()
    await page.reload()
    await steps(2)
    await page.waitForTimeout(670)
    const after = await state()
    console.log('resumed', after.city.restored, before.p, after.p, after.city.clock)
    assert(after.city.restored)
    assert(after.city.clock >= before.city.clock && after.city.clock < before.city.clock + 0.18)
    assert.equal(after.city.thief, before.city.thief)
    assert.equal(after.city.sheet.status, 'carry')
    await approach('Peter')
    await key('e')
    assert((await page.locator('#panel').textContent()).includes('margins'))
    await click('#panel .choose')
    await shot('peter')
    await click('#panel .choose')
    assert.equal((await state()).city.sheet.status, 'returned')
    assert.equal(after.first, before.first)
    // People are matched by id. The market's own residents all return, and
    // stand where they stood. Passers-by from the surveyed streets are not
    // saved, and their numbers begin again, so the same id is another person.
    const again = new Map(after.city.actors.map((a) => [a.id, a]))
    const residents = before.city.actors.filter((a) => a.id.startsWith('citizen.'))
    assert(residents.length > 60, 'residents ' + residents.length)
    for (const a of residents) assert(again.has(a.id), a.name + ' did not return')
    for (const a of before.city.actors) {
      const b = !a.id.startsWith('passer/') && again.get(a.id)
      if (b) assert(Math.hypot(a.x - b.x, a.z - b.z) < 0.56, a.name + ' moved')
    }
    await key('g')
    await shot('atlas')
    await click('[data-id="city"][data-room="2"]')
    await steps(3)
    await key('e')
    await steps(4)
    assert((await state()).room, 'Greyhound door')
    await key('e')
    await shot('dedication')
    assert.equal((await state()).mode, 'object')
    await click('#panel .choose')
    await shot('idea')
    await click('#panel .choose')
    await steps(2)
    assert.equal((await state()).city.ideas[0].kind, 'Plot')
    await key('n')
    await shot('leaves')
    await key('Escape')
    await move(-7.3, -103.5, Math.PI)
    await steps(2)
    await key('e')
    await shot('hill')
    assert((await page.locator('#panel').textContent()).includes('Oppression'))
    await click('#panel .choose')
    const words = (await state()).city.heard
    await travel('8')
    await steps(2)
    assert.equal((await state()).walk, 'edge')
    await travel('7')
    await steps(2)
    const back = await state()
    assert(back.city.restored && back.city.ideas.length === 1 && back.city.heard >= words)
    assert.equal(back.city.stage, 'chase')
    await move(2.64, 13, 0)
    await steps(4)
    // Going to the books and back must leave nothing behind. The people and
    // animals near Will change as the clock runs, so what they and the scene
    // still hold is taken off the renderer's count first.
    const mem = []
    for (let i = 0; i < 8; i++) {
      await move(12, -141, -1, -0.19)
      await steps(4)
      await move(2.64, 13, 0)
      await steps(4)
      const v = await state()
      const held = await page.evaluate(() => window.sceneHolds())
      mem.push([v.geometries - held.geometries, v.textures - held.bones, v.stream.loads - v.stream.releases, held.geometries, held.bones])
    }
    console.log('left over [geometries, textures], houses; held [geometries, figures]', JSON.stringify(mem))
    assert.equal(mem[0][2], mem.at(-1)[2])
    assert(mem.at(-1)[0] <= mem[0][0], 'geometries left behind')
    // An animal or a kind of dress seen for the first time brings a few small
    // tables that every later one shares. One texture lost on each round
    // would come to seven.
    assert(mem.at(-1)[1] <= mem[0][1] + 6, 'textures left behind')
    // A figure is at most four pieces: costume, face, hair and doublet.
    const figures = Math.max(0, mem.at(-1)[4] - mem[0][4])
    assert(mem.at(-1)[3] <= mem[0][3] + 8 + 4 * figures, 'the scene keeps growing')
    await page.setViewportSize({ width: 390, height: 844 })
    await key('g')
    await click('[data-stop="yard"]')
    await steps(2)
    await shot('yardphone')
    await key('t')
    await key('b')
    await steps(69)
    await shot('duskphone')
    await key('n')
    await shot('leafphone')
  }
  assert.equal(errors.length, 0)
} finally {
  await b.close()
}
