import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
mkdirSync('review', { recursive: true })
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
    'release/Workshop study.mp4',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
try {
  await page.goto(pathToFileURL('release/Workshop.html').href + '?check')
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
        await page.screenshot({ path: 'review/work-' + name + '.jpg', quality: 95 })
    }
    console.log('Shot', name, await page.evaluate(() => window.workCheck().time.toFixed(2)))
  }
  const view = (look) => act('[data-view="' + look + '"]')
  async function start(time) {
    await page.evaluate((t) => {
      const el = document.getElementById('phases')
      el.value = Math.round(t * 100)
      el.dispatchEvent(new Event('input'))
      document.getElementById('workPlay').click()
    }, time)
  }
  await shot(0.67, 'begin')
  await view('hands')
  await shot(1.96, 'ink')
  await view('room')
  await shot(2.16, 'writer')
  await view('detail')
  await shot(3.59, 'first')
  await view('face')
  await shot(2.45, 'muse')
  await view('detail')
  await shot(1.75, 'cross')
  await view('hands')
  await shot(2.21, 'reload')
  await view('room')
  await shot(1.36, 'new')
  await start(18.53)
  await view('detail')
  await shot(2.89, 'answer')
  await view('room')
  await shot(1.89, 'read')
  for (const [i, look, time, length, name] of [
    [1, 'detail', 3.04, 1.61, 'thread'],
    [2, 'room', 1.38, 2.16, 'vessel'],
    [3, 'hands', 1.74, 1.72, 'bind'],
    [4, 'room', 0.71, 1.78, 'bread'],
    [10, 'hands', 3, 1.46, 'pin'],
    [6, 'room', 1.69, 1.65, 'herbs'],
    [7, 'detail', 0.97, 2.04, 'miniature'],
    [9, 'room', 1.02, 1.86, 'coin'],
    [5, 'room', 5.4, 2.36, 'proof'],
    [8, 'hands', 1.21, 2.33, 'pour'],
    [8, 'room', 6.06, 2.41, 'sip'],
  ]) {
    await act('#jobpanel button:nth-child(' + (i + 1) + ')')
    await view(look)
    await start(time)
    await shot(length, name)
  }
  await act('#jobpanel button:first-child')
  await act('#workTime')
  await act('#workTime')
  await start(7.78)
  await shot(2.46, 'night')
} finally {
  proc.stdin.end()
  const [status] = await once(proc, 'close')
  await browser.close()
  if (status !== 0) throw new Error('Video failed')
}
