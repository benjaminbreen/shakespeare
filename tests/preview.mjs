import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
const fps = 24
const page = await browser.newPage({ viewport: { width: 1360, height: 800 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e)
  console.log(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
await page.addInitScript(() => {
  let q = [],
    clock = 5000
  window.requestAnimationFrame = (f) => q.push(f)
  window.advance = () => {
    clock += 1000 / 24
    const tasks = q
    q = []
    for (const f of tasks) f(clock)
  }
})
const proc = spawn(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-framerate',
    String(fps),
    '-i',
    'pipe:0',
    '-an',
    '-pix_fmt',
    'yuv420p',
    '-c:v',
    'libx264',
    '-crf',
    '21',
    '-preset',
    'fast',
    '-movflags',
    '+faststart',
    'release/Bankside.mp4',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
try {
  await page.goto(pathToFileURL('release/Shakespeare in Trouble.html').href + '?check')
  await page.evaluate(async () => {
    await document.fonts.ready
    document.getElementById('start').removeAttribute('class')
    document.getElementById('start').hidden = true
    document.getElementById('toast').hidden = true
    for (let i = 0; i < 8; i++) window.advance()
  })
  const key = (k) => page.keyboard.press(k)
  const travel = (n) => page.evaluate((n) => window.travelTo(n), n)
  async function shot(seconds, turn = 0, rise = 0) {
    const frames = Math.round(fps * seconds)
    let x = 120,
      y = 140
    if (turn || rise) {
      await page.mouse.move(x, y)
      await page.mouse.down()
    }
    for (let i = 0; i < frames; i++) {
      if (errors.length) throw Error(String(errors[0]))
      const u = i / frames,
        f = u * u * (3 - 2 * u)
      if (turn || rise) await page.mouse.move(x + turn * f, y + rise * f)
      await page.evaluate(() => window.advance())
      const img = await page.screenshot({ type: 'jpeg', quality: 93 })
      if (!proc.stdin.write(img)) await once(proc.stdin, 'drain')
    }
    if (turn || rise) await page.mouse.up()
    console.log('Shot', seconds, await page.evaluate(() => window.debugGame().p))
  }
  await shot(1.25)
  await page.keyboard.down('w')
  await shot(2.1)
  await page.keyboard.up('w')
  await page.evaluate(() => window.inspectView(0.04, 10.97, -1.85, 0.04, true))
  await page.evaluate(() => window.advance())
  await key('e')
  await shot(2.45)
  await key('e')
  await travel('2')
  await key('Backslash')
  await shot(2.65, 165, 24)
  await key('v')
  await travel('3')
  await page.evaluate(() => window.advance())
  await key('t')
  await page.evaluate(() => {
    for (let i = 0; i < 26; i++) window.advance()
  })
  await key('e')
  await shot(5.58, -111, 21)
  await key('v')
  await shot(2.6, 183, -27)
  await key('v')
  await key('Backslash')
  await key('t')
  await travel('5')
  await page.evaluate(() => {
    for (let i = 0; i < 42; i++) window.advance()
  })
  await page.keyboard.down('w')
  await shot(2.4)
  await page.keyboard.up('w')
  await shot(0.45)
} finally {
  proc.stdin.end()
  const [status] = await once(proc, 'close')
  await browser.close()
  if (status !== 0) throw new Error('Video failed')
}
