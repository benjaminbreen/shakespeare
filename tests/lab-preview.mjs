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
    'release/Fittings.mp4',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
try {
  await page.goto(pathToFileURL('release/Character Lab.html').href)
  await page.evaluate(async () => {
    await document.fonts.ready
    window.advance()
  })
  async function shot(seconds, selectors, animation, turn = 0) {
    await page.evaluate(
      ({ selectors, animation }) => {
        for (const selector of selectors) document.querySelector(selector).click()
        document.querySelector('#front').click()
        const motion = document.querySelector('#motion')
        motion.value = animation
        motion.dispatchEvent(new Event('change'))
        for (let i = 0; i < 4; i++) window.advance()
      },
      { selectors, animation },
    )
    const frames = Math.round(seconds * fps)
    if (turn) {
      await page.mouse.move(420, 336)
      await page.mouse.down()
    }
    for (let i = 0; i < frames; i++) {
      if (errors.length) throw errors[0]
      const v = i / frames
      if (turn) await page.mouse.move(420 + turn * v * v * (3 - 2 * v), 336)
      await page.evaluate(() => window.advance())
      const frame = await page.screenshot({ type: 'jpeg', quality: 96 })
      if (!proc.stdin.write(frame)) await once(proc.stdin, 'drain')
    }
    if (turn) await page.mouse.up()
    console.log('Captured', selectors, seconds)
  }
  await shot(2.6, [], 'idle', 50)
  await shot(2.6, ['#names button:nth-child(2)', '[data-mode=compare]'], 'walk', -69)
  await shot(2.4, ['[data-part=face]'], 'talk', 42)
  await shot(2.7, ['[data-mode=line]', '#next'], 'idle', -32)
  await shot(2.65, ['#prev', '#forward', '[data-part=dress]', '[data-mode=variants]'], 'walk', 63)
  await shot(2.2, ['[data-mode=line]', '#prev'], 'idle', -30)
} finally {
  proc.stdin.end()
  const [status] = await once(proc, 'close')
  await browser.close()
  if (status !== 0) throw new Error('Video failed')
}
