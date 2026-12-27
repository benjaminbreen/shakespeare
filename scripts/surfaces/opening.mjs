// Takes the still picture that lies under the title while the game loads,
// public/art/opening.webp: the morning market in Cheapside.
//
//   node scripts/surfaces/opening.mjs
//
// Take it again when the street has changed enough to notice. It needs `cwebp`.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { start } from '../../tests/kit.mjs'

const game = await start({ hmr: false, size: [1920, 1200] })
const temporary = mkdtempSync(path.join(tmpdir(), 'opening-'))
try {
  await game.open('city', '', { query: 'set=picture.shadowDetail%3D4096' })
  await game.page.addStyleTag({ content: '#hud,#start,#wash,#thingNote{display:none!important}' })
  await game.page.evaluate(() => {
    window.playtest.set({ minutes: 540, hud: false })
    window.composeView([4.2, 1.9, 15], [-3, 3.6, -12], 50)
  })
  // Long enough for the market to fill.
  await game.seconds(10)
  const from = path.join(temporary, 'opening.png')
  await game.page.screenshot({ path: from })
  execFileSync('cwebp', ['-quiet', '-q', '74', '-m', '6', from, '-o', 'public/art/opening.webp'])
} finally {
  rmSync(temporary, { recursive: true })
  await game.close()
}
