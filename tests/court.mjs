import { pathToFileURL } from 'node:url'
import {
  b,
  page,
  errors,
  east,
  south,
  start,
  move,
  view,
  shot,
  step,
  state,
  key,
  click,
  use,
  choose,
} from './house-browser.mjs'
import assert from 'node:assert/strict'
const when = async (d, h) => {
  await page.evaluate(
    (minutes) => {
      playtest.set({ minutes })
      step(6)
    },
    (d - 1) * 1440 + Math.round(h * 60),
  )
}
async function find(name) {
  const actor = (await state()).house.court.people.find((m) => m.name === name)
  assert(actor, 'Missing ' + name)
  const [x, y, z] = actor.position
  for (const [dx, dz] of [
    [0, 0.83],
    [0, -0.83],
    [0.83, 0],
    [-0.83, 0],
  ]) {
    await move(x + dx, z + dz, Math.atan2(-dx, dz), 0, y)
    if ((await state()).use === 'Talk to ' + name) {
      await use(/Talk to/)
      return
    }
  }
  assert.fail('Could not speak to ' + name)
}
try {
  await start('place=windsor')
  await use(/orders/)
  await shot('first-watch')
  await choose('Return')
  const first = (await state()).house.court
  assert.equal(first.queen, 'presence')
  await view('at-court', -0.34, -4.98, -2.9, 0.08)
  await view('retinue', -4.12, -4.4, 2.04, 0.04)
  await find(first.lead.split(' · ')[0])
  await choose('Ask for work')
  await choose('Give your word')
  let order = (await state()).house.state.commission
  console.log('Commission', order.id, order.type, order.source.name, order.target.name)
  await page.reload()
  await step(8)
  await when(1, 10.67)
  assert.equal((await state()).house.state.commission.id, order.id)
  await find(order.target.name)
  if (order.type === 'word') await choose(order.password[1])
  if (order.type === 'parcel') await choose('Hand over')
  if (order.type === 'witness') {
    await choose('Remember')
    await find(order.source.name)
    await choose('Report')
  }
  await choose('Keep the name')
  assert((await state()).house.state.goodWord)
  await when(1, 11.25)
  await view('dinner', 2.35, -0.94, 0.31, 0.06)
  await when(10, 12.25)
  assert.equal((await state()).house.court.queen, 'closet')
  await view('translation', -15.92, 1.41, 2.5, 0.067)
  await when(11, 12.25)
  assert.equal((await state()).house.court.queen, null)
  await when(13, 17.45)
  await move(-19.86, -0.23, 0)
  await use(/Wait here/)
  assert.equal((await state()).clock.minutes, 12 * 1440 + 18 * 60)
  await step(30)
  await view('queen-essex', -21.63, -4.12, 2.52, 0.12)
  await view('queen-profile', -19.64, -3.08, -2.41, 0.04)
  await view('queen-near', -20.64, -3.1, -2.93, -0.02)
  const pair = await page.evaluate(() => playtest.people().map((p) => p.name))
  assert(pair.includes('Elizabeth I') && pair.includes('Robert Devereux'))
  await move(-18.23, -0.23, 0)
  await key('z')
  await use(/peep/)
  await shot('right-edge')
  await use(/fall/)
  await move(-21.86, -0.23, 0)
  await use(/peep/)
  await shot('left-edge')
  await step(90)
  assert.equal((await state()).house.state.betrayed, 1)
  await move(-19.83, -0.23, 0)
  await step(300)
  const heard = Object.keys((await state()).house.state.heard).filter((k) => k.startsWith('audience-'))
  assert(heard.length > 0 && heard.length < 8)
  await page.reload()
  await step(15)
  assert((await state()).house.behind)
  assert.equal((await state()).house.court.nextLine, heard.length)
  await key('z')
  await step(960)
  assert.equal((await state()).house.court.nextLine, -1)
  await when(13, 19)
  assert.equal((await state()).house.court.service, 'music')
  assert(!(await state()).house.court.people.some((m) => m.id === 'essex'))
  await when(14, 9.5)
  assert.equal((await state()).house.court.service, 'chapel')
  await key('g')
  await click('#courtDay')
  await shot('sunday')
  await choose('Wait until')
  assert.equal((await state()).house.court.service, 'cloth')
  await page.goto(pathToFileURL('release/Essex at Windsor.html').href + '?check')
  await step(30)
  assert.equal((await state()).house.court.queen, 'audience')
  assert.equal((await state()).house.room, 'gallery')
  assert((await state()).first)
  await page.waitForTimeout(425)
  await shot('opening')
  // Walk round the near end of the tapestry from the standalone start.
  await page.evaluate(() => playtest.set({yaw: 0}))
  await key('z')
  await east(-17.28)
  await south(-0.25)
  await east(-18.39)
  assert((await state()).house.behind)
  await use(/peep/)
  await shot('first-look')
  await use(/fall/)
  await step(160)
  assert((await state()).house.state.heard['audience-0'])
  await key('z')
  await view('the-audience', -22.22, -4.31, 2.38, 0.135)
  await view('the-earl', -21.3, -3.77, 2.46, 0.195)
  await view('the-queen', -18.1, -3.02, -1.91, 0.158)
  await view('the-window', -21.76, -4.66, 2.58, 0.21)
  await view('the-arras', -21.73, -3.7, 2.37, 0.17)
  assert.deepEqual(errors, [])
  console.log('Court hours, company, a commission, interruptions, reload and audience passed.')
} finally {
  await b.close()
}
