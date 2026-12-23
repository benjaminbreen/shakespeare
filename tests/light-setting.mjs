// The light quality setting draws the street. It leaves out the far shadow
// and the box of borrowed light, and a shader that asks for one of them
// without a stand-in is refused by the card, which leaves an empty picture
// and only a warning in the console.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({ hmr: false, size: [800, 500], out: 'review/light-setting' })
const { page } = game
const refused = new Set()
page.on('console', (m) => /GL_INVALID|too many errors/.test(m.text()) && refused.add(m.text().slice(0, 200)))
try {
  // The plain camera, which looks along the street and not down at the road.
  await page.addInitScript(() => localStorage.setItem('shakespeare-settings-1', JSON.stringify({ 'picture.quality': 'light', 'camera.style': 'behind' })))
  await game.open('city')
  assert.ok(await page.evaluate(async () => (await import('/src/game/stage.js')).lite), 'the light setting is not on')
  for (const [hour, sky] of [['morning', 'clear'], ['night', 'rain']]) {
    await game.time(hour)
    await game.weather(sky)
    await game.at(0, 20, 0)
    await game.seconds(1)
    // How often the brightness steps between neighbours in the lower middle
    // of the picture, where the street, its stalls and its people stand.
    const [detail, clear] = await page.evaluate(() => {
      window.skipDrawing = false
      window.advance()
      const from = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]
      const small = Object.assign(document.createElement('canvas'), { width: 240, height: 150 })
      const q = small.getContext('2d')
      q.drawImage(from, 0, 0, 240, 150)
      const d = q.getImageData(40, 60, 160, 70).data
      let steps = 0, clear = 0
      for (let j = 0; j < 70; j++)
        for (let i = 1; i < 160; i++) {
          const k = (j * 160 + i) * 4
          steps += Math.abs(d[k + 1] - d[k - 3]) > 5
          clear += d[k + 3] < 255
        }
      return [steps / (70 * 159), clear]
    })
    console.log(hour, sky, 'share of neighbours that differ', detail.toFixed(3))
    assert.equal(clear, 0, 'the page shows through the wet ground')
    assert.ok(detail > 0.12, `the ${hour} picture is nearly blank: ${detail.toFixed(3)}`)
  }
  assert.deepEqual([...refused], [], 'the card refused some drawing')
  assert.deepEqual(game.errors, [])
} finally {
  await game.close()
}
