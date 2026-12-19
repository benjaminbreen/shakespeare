// Exercise both addresses in the City, including entry from the hillside.
import {
  b,
  page,
  errors,
  start,
  move,
  view,
  shot,
  step,
  state,
  key,
  use,
  choose,
  click,
} from './house-browser.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const PI = Math.PI
const shop = (x, z, a = 0, p = 0.07) => [27 - z, -93 + x, Math.PI / 2 + a, p]
const inn = (x, z, a = 0, p = 0.07) => [-117.7 - x, -191 - z, -Math.PI + a, p]
const picture = (name, ...point) => view(name, ...point)
const panel = () => page.locator('#panel').innerText()
async function through(point, i, threshold) {
  await move(...point)
  await page.keyboard.down('w')
  for (let j = 0; j < 40 && (await state()).p[i] < threshold; j++) await step(4)
  await page.keyboard.up('w')
  await step(6)
  const q = await state()
  assert(q.p[i] >= threshold, JSON.stringify([point, q.p, q.use, q.mode, q.yaw]))
}
async function phone(name) {
  if (!process.argv.includes('--pictures')) return
  await page.setViewportSize({ width: 390, height: 844 })
  await step(6)
  await shot(name + '-phone')
  await page.setViewportSize({ width: 1140, height: 720 })
  await step(5)
}
async function fresh() {
  await key('g')
  await click('#newWalk')
  await choose('Start a new morning')
  await step(10)
}
try {
  await start('place=city&room=greyhound')
  await step(22)
  await shot('dog-sign')
  await key('e')
  await step(8)
  assert((await state()).room)
  await picture('books', ...shop(0.22, -0.79, -0.114, 0.13))
  await picture('fold', ...shop(2, -5.858, -1.38, 0.184))
  await picture('bookshop', ...shop(-1.252, -1.045, 0.393, 0.094))
  await move(...shop(0, -1.21))
  await use(/Read the dedication/)
  await shot('dog-leaf')
  await choose('Ask the apprentice')
  await shot('anchor')
  await choose('Richard Field')
  assert.match(await panel(), /Field holds the copy/)
  await key('Escape')
  await move(...shop(-1.13, -2.42))
  await use(/Edmund/)
  await shot('clerk')
  await choose('What price')
  await shot('daybook')
  await choose('There is no')
  await choose('Keep the price')
  await through(shop(1.253, -1.485, 0.128), 0, 32.46)
  await move(...shop(-0.753, -5.7))
  await use(/Fold/)
  await shot('sheet')
  await phone('sheet')
  await choose('The second')
  await choose('The eighth')
  await step(89)
  await shot('folding')
  await step(62)
  await shot('folded')
  await choose('Read the green')
  await shot('pamphlet')
  await choose('Ask Judith')
  await shot('packer')
  await key('Escape')
  await key('g')
  await click('[data-id="city"][data-room="3"]')
  await step(28)
  await shot('paul-door')
  await key('e')
  await step(10)
  assert((await state()).room)
  await picture('bar', ...inn(0.282, -0.994, -0.486, 0.14))
  await picture('vine', ...inn(0.166, -7.18, -0.45, 0.21))
  await picture('common', ...inn(-0.65, -1.365, 0.64, 0.08))
  await picture('ale', ...inn(1.939, -7.543, -0.79, 0.186))
  await picture('painted', ...inn(-1.305, -9.051, -1.698, 0.111))
  await picture('fox', ...inn(1.511, -3.453, 1.59, 0.278))
  await picture('passage', ...inn(3.412, -6.16, -0.074, 0.146))
  await picture('backbar', ...inn(-1.103, -2.469, -0.496, 0.291))
  await move(...inn(0, -1.3))
  await use(/reckoning/)
  await shot('bill')
  await choose('Whose')
  await shot('drawer')
  await choose('Look at the tap')
  await shot('tap')
  await key('Escape')
  await move(...inn(1.67, -3.492, PI / 2))
  await use(/tables/)
  await shot('dice')
  await key('Escape')
  await through(inn(3.32, -5.75), 2, -181.9)
  await move(...inn(3.14, -9.72, -PI / 2))
  await use(/hatch/)
  await shot('hatch')
  await phone('hatch')
  await step(31)
  await choose('Look at the two glasses')
  await choose('Study the claret')
  await shot('glass')
  await choose('Look at the table')
  await choose('Listen')
  await choose('Wait for Ned')
  await shot('ned')
  await choose('Listen')
  await shot('salt')
  await phone('salt')
  await page.getByText('Call out that the sugar', { exact: false }).waitFor({ timeout: 1400 })
  await choose('Look at his pledge')
  await shot('cloak')
  await choose('Hear the gentleman')
  await choose('Recite the trick')
  await shot('safe')
  await choose('Speak to Ned')
  await choose('Look at the table')
  await key('Escape')
  await step(227)
  await move(...inn(0.14, -7.52))
  await use(/Ned Bell/)
  assert.match(await panel(), /sweeten a cup/)
  await key('Escape')
  await start('place=city&room=greyhound')
  await move(...shop(1.6, -5.6))
  await use(/Judith/)
  assert.match(await panel(), /owes you a supper/)
  await key('Escape')
  await fresh()
  await move(...inn(0, -7.53))
  await use(/bargain/)
  await choose('Wait for Ned')
  await choose('Listen')
  assert.doesNotMatch(await panel(), /Recite the trick|sugar is paid/)
  await choose('Let him take')
  assert.match(await panel(), /One cup short/)
  await shot('lost')
  await key('Escape')
  await start('place=city&room=paulshead')
  await move(...inn(0, -7.53))
  await use(/Ned Bell/)
  assert.match(await panel(), /paid for his glass/)
  await key('Escape')
  await move(...shop(1.6, -5.6))
  await use(/Judith/)
  assert.match(await panel(), /home with a cloak/)
  await key('Escape')
  for (const [file, door] of [
    ['White Greyhound', /White Greyhound/],
    ['Pauls Head', /Paul’s Head/],
  ]) {
    await page.goto(pathToFileURL('release/' + file + '.html').href + '?check')
    await step(18)
    await use(door)
    assert((await state()).room)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
