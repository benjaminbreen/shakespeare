import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

mkdirSync('review', { recursive: true })
const b = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await b.newPage({ viewport: { width: 1140, height: 720 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.stack.slice(0, 450))
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.log(m.text().slice(0, 240))
    errors.push(m.text())
  }
})
const file = pathToFileURL('release/Shakespeare in Trouble.html').href
await page.addInitScript(() => {
  let now = 1000,
    callbacks = []
  window.requestAnimationFrame = (f) => callbacks.push(f)
  window.step = (n = 1, render = false) => {
    for (let i = 0; i < n; i++) {
      window.skipDrawing = !render || i < n - 1
      now += 1000 / 30
      const tasks = callbacks
      callbacks = []
      for (const f of tasks) f(now)
    }
  }
})
const step = (n) => page.evaluate((n) => step(n), n)
const state = () => page.evaluate(() => ({ ...debugGame(), use: document.querySelector('#use').dataset.s }))
const key = async (k) => {
  await page.keyboard.press(k)
  await step(2)
}
const move = async (x, z, yaw, pitch = 0, level = 0, first = true) => {
  await page.evaluate(
    (v) => {
      inspectView(...v)
      step(3)
    },
    [x, z, yaw, pitch, first, level],
  )
}
const click = async (selector) => {
  await page.evaluate((selector) => {
    document.querySelector(selector).click()
    step(3)
  }, selector)
}
async function choose(prefix) {
  await page.evaluate((prefix) => {
    const list = Array.from(document.querySelectorAll('#panel .choose'))
    const item = list.find((b) => b.textContent.startsWith(prefix))
    if (!item) throw Error(prefix + ' missing in ' + list.map((b) => b.textContent))
    item.click()
    step(4)
  }, prefix)
}
async function use(label) {
  const q = await state()
  assert.match(q.use, label, JSON.stringify([q.use, q.p, q.house?.msg]))
  await key('e')
  await step(13)
}
// Use real key presses and the live character controller to clear the
// openings. Facing north, the two axes are A/D and W/S.
async function walk(axis, goal) {
  const i = axis === 'x' ? 0 : 2
  const start = (await state()).p[i]
  const dir = Math.sign(goal - start)
  const k = i === 0 ? (dir > 0 ? 'd' : 'a') : dir > 0 ? 's' : 'w'
  await page.keyboard.down(k)
  await page.evaluate(
    ([i, goal, dir]) => {
      for (let n = 0; n < 750; n++) {
        const q = debugGame()
        if (q.mode || (goal - q.p[i]) * dir < 0.055) break
        step()
      }
    },
    [i, goal, dir],
  )
  await page.keyboard.up(k)
  await step(9)
  const q = await state()
  assert(
    Math.abs(q.p[i] - goal) < 0.19,
    JSON.stringify({ axis, goal, p: q.p, mode: q.mode, room: q.house.room, use: q.use }),
  )
}
const east = (x) => walk('x', x),
  south = (z) => walk('z', z)
async function view(name, x, z, a, pitch, level = 0) {
  if (!process.argv.includes('--pictures')) return
  await move(x, z, a, pitch, level)
  await page
    .addStyleTag({ content: 'body > :not(#world) {display:none!important}' })
    .then((el) => el.evaluate((node) => (node.id = 'study')))
  await step(18)
  await shot(name)
  await page.evaluate(() => document.querySelector('#study').remove())
}
async function shot(name) {
  if (!process.argv.includes('--pictures')) return
  await page.evaluate(() => step(2, true))
  await page.waitForTimeout(110)
  await page.screenshot({ path: 'review/house-' + name + '.jpg', quality: 93 })
  const q = await state()
  console.log(name, q.p, q.house?.room, q.use, q.house?.msg, q.tri)
}
async function start(query) {
  await page.goto(file + '?check&' + query)
  await page.evaluate(() => document.fonts.ready)
  assert.deepEqual(errors, [])
  await step(9)
  await page.waitForTimeout(400)
}

export { b, page, errors, start, move, view, shot, step, state, key, click, use, choose, walk, east, south }
