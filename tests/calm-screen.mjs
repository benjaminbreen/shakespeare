// While the pointer rests, the street has the screen. The crow, the compass
// and what Will can do now stay; the buttons, the errand and the Notebook
// go, and come back when the pointer moves. One key is taught at a time.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({ hmr: false, size: [1280, 800], out: 'review/calm', log: () => {} })
const { page } = game
const look = () =>
  page.evaluate(() => {
    const seen = (s) => {
      const e = document.querySelector(s)
      return !!e && e.getClientRects().length > 0 && +getComputedStyle(e).opacity > 0.5
    }
    return {
      buttons: seen('#actions'), notebook: seen('#streetNotes'), crow: seen('#cameo'), compass: seen('#chart'), date: seen('#where small'),
      hints: [...document.querySelectorAll('#moves span')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.dataset.learn),
    }
  })
try {
  await game.open('city:west')
  await game.seconds(1)
  let now = await look()
  assert(now.buttons && now.notebook, 'the buttons are shown when the game opens')
  assert.deepEqual(now.hints, ['walk'], 'one key is taught at a time')

  await page.waitForTimeout(12600)
  await game.seconds(0.2)
  await page.waitForTimeout(1700)
  now = await look()
  assert(!now.buttons && !now.notebook, 'they go while the pointer rests')
  assert(now.crow && now.compass && now.date, 'the crow, the compass and the date stay')

  await page.mouse.move(600, 420)
  await page.mouse.move(640, 430, { steps: 4 })
  await game.seconds(0.1)
  await page.waitForTimeout(500)
  assert((await look()).buttons, 'the pointer brings them back')

  // A press on a button that has gone still works.
  await page.waitForTimeout(3600)
  await game.seconds(0.1)
  await page.waitForTimeout(1600)
  assert(!(await look()).buttons)
  await page.locator('#cog').click()
  assert(await page.evaluate(() => !document.getElementById('scrim').hidden), 'a press on a resting button opens it')
  await game.key('Escape', 2)

  await game.hold(['w'], 3)
  await page.waitForTimeout(1700)
  await game.seconds(0.2)
  assert.deepEqual((await look()).hints, ['look'], 'the next key comes up when one has been learned')

  // The answer to a key comes up at once, stays long enough to be read, and goes.
  const shown = () => page.evaluate(() => window.debugGame().news.shown)
  await page.evaluate(() => window.gameNews.say('Press J again for St Helen’s', { now: true }))
  await game.seconds(2)
  assert.equal(await shown(), 'Press J again for St Helen’s', 'the message goes before it can be read')
  await game.seconds(1.5)
  assert.equal(await shown(), null, 'the message stays too long')
  assert.deepEqual(game.errors, [])
  console.log('The street has the screen while the pointer rests.')
} finally {
  await game.close()
}
