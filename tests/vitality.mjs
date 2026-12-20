// Exercise the live HUD and music on the same frames, including a pause.
// Run with node tests/vitality.mjs. The combat tests cover actual strikes.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({ out: 'review/vitality', hmr: false })
const { page } = game
async function check(hp, music, visible) {
  const state = await page.evaluate(() => {
    const cells = [...document.querySelectorAll('#hearts .stone')]
    const drawn = cells.reduce(
      (sum, cell) =>
        sum + (cell.getAttribute('visibility') === 'hidden' ? 0 : cell.hasAttribute('clip-path') ? 1 : 2),
      0,
    )
    const meter = document.getElementById('hearts')
    return {
      hp: Number(meter.getAttribute('aria-valuenow')),
      drawn,
      music: window.soundCheck().music.pressure,
      visible:
        meter.classList.contains('show') && getComputedStyle(drawn ? cells[0] : meter).visibility === 'visible',
    }
  })
  assert.deepEqual(state, { hp, drawn: hp, music, visible })
}

try {
  await game.open('city')
  await page.evaluate(async () => {
    window.health = (await import('/src/world/vitality.js')).vitality
  })
  await game.key('w')
  await page.waitForFunction(() => window.soundCheck().samples.includes('instruments'), null, { polling: 80 })
  await game.steps(2)
  await check(12, 0, false)
  await page.evaluate(() => health.fight())
  await game.steps(2)
  await check(12, 2, false)
  await game.seconds(6)
  await page.evaluate(() => health.hurt(3))
  await game.steps(2)
  await check(9, 0, true)
  await game.seconds(5)
  await check(9, 0, false)
  await page.evaluate(() => health.hurt(4))
  await game.seconds(5)
  await check(5, 1, true)
  await game.key('p')
  await check(5, 0, false)
  await game.key('Escape')
  await check(5, 1, true)
  await page.evaluate(() => health.hurt(4))
  await game.steps(2)
  await check(1, 3, true)
  await game.seconds(1)
  await page.evaluate(() => health.hurt())
  await game.steps(2)
  await check(0, 0, true)
  await game.seconds(1.4)
  await check(6, 0, true)
  await page.evaluate(() => health.heal())
  await game.steps(2)
  await check(12, 0, true)
  await game.seconds(5)
  await check(12, 0, false)
  // Render the score alone and check the actual samples in all three
  // passages. A scheduling test would miss an empty or disconnected bus.
  const levels = await page.evaluate(async () => {
    const { peril } = await import('/src/audio/peril.js')
    const segment = 6 * 22050
    const ctx = new OfflineAudioContext(1, segment * 3, 22050)
    const buffer = await (await fetch('/art/instruments.mp3')).arrayBuffer()
    const instruments = await ctx.decodeAudioData(buffer)
    const score = peril(ctx, ctx.destination, { instruments }, ctx.createGain())
    for (let tick = 0; tick < 18 * 30; tick++) score.tick(tick / 30, 1 + Math.floor(tick / 180))
    const pcm = (await ctx.startRendering()).getChannelData(0)
    return [0, 1, 2].map((i) =>
      Math.sqrt(pcm.subarray(i * segment, (i + 1) * segment).reduce((sum, n) => sum + n * n, 0) / segment),
    )
  })
  console.log('Music levels', levels)
  assert(levels.every((n) => n > 0.0005 && n < 0.3) && levels[2] > levels[0])
  assert.deepEqual(game.errors, [])
  console.log('Health meter, score changes, pause, collapse and recovery passed')
} finally {
  await game.close()
}
