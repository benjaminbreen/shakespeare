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
    'release/Street study.mp4',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
try {
  await page.goto(pathToFileURL('release/The Street.html').href + '?check')
  await page.evaluate(async () => {
    await document.fonts.ready
    window.advance()
  })
  async function act(selector, value) {
    await page.evaluate(
      ([selector, val]) => {
        const el = document.querySelector(selector)
        if (val == null) el.click()
        else {
          el.value = val
          el.dispatchEvent(new Event('change'))
        }
      },
      [selector, value],
    )
  }
  async function shot(seconds, name) {
    const frames = Math.round(seconds * fps)
    for (let i = 0; i < frames; i++) {
      if (errors.length) throw errors[0]
      await page.evaluate(() => window.advance())
      const frame = await page.screenshot({ type: 'jpeg', quality: 95 })
      if (!proc.stdin.write(frame)) await once(proc.stdin, 'drain')
      if (i === Math.floor(frames * 0.47))
        await page.screenshot({ path: 'review/shot-' + name + '.jpg', quality: 95 })
    }
    console.log('Shot', name, await page.evaluate(() => window.streetState().gestures))
  }
  await shot(0.55, 'start')
  await page.keyboard.down('w')
  await shot(1.25, 'lane')
  await page.keyboard.press('g')
  await shot(1.6, 'pass')
  await page.keyboard.up('w')
  await act('#other', '3')
  await act('#crash')
  await act('[data-rate=".5"]')
  await shot(1.5, 'john')
  await shot(1.4, 'catch')
  await act('#other', '9')
  await act('#crash')
  await shot(1.9, 'books')
  await act('[data-rate="1"]')
  await shot(1.43, 'guards')
  await act('#other', '1')
  await act('#crash')
  await shot(1.63, 'joan')
  await page.keyboard.press('g')
  await shot(1.23, 'reply')
  await act('#book')
  await act('.entry .pair button:nth-child(2)')
  await shot(2.59, 'recast')
  await act('#live')
  await act('#practice')
  await act('#walker', '1')
  await act('#hour')
  await act('#marks')
  await act('#reverse')
  await shot(2.23, 'skirt')
  await shot(2.7, 'return')
} finally {
  proc.stdin.end()
  const [status] = await once(proc, 'close')
  await browser.close()
  if (status !== 0) throw new Error('Video failed')
}
