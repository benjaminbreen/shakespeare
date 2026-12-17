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
    'release/Inside the Rose.mp4',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
try {
  await page.goto(pathToFileURL('release/The Rose.html').href + '?check')
  await page.evaluate(async () => {
    await document.fonts.ready
    window.advance()
  })
  async function act(selector, value) {
    await page.evaluate(
      ([selector, val]) => {
        const el = document.querySelector('rose-stage').shadowRoot.querySelector(selector)
        if (val == null) el.click()
        else {
          el.value = val
          el.dispatchEvent(new Event('change'))
        }
      },
      [selector, value],
    )
  }
  async function shot(seconds, name, turn = 0) {
    const frames = Math.round(seconds * fps)
    for (let i = 0; i < frames; i++) {
      if (errors.length) throw errors[0]
      await page.evaluate((turn) => {
        window.advance()
        if (turn)
          window.dispatchEvent(new KeyboardEvent('keydown', { code: turn > 0 ? 'ArrowRight' : 'ArrowLeft' }))
      }, turn)
      const frame = await page.screenshot({ type: 'jpeg', quality: 95 })
      if (!proc.stdin.write(frame)) await once(proc.stdin, 'drain')
      if (i === Math.floor(frames * 0.47))
        await page.screenshot({ path: 'review/rose-film-' + name + '.jpg', quality: 95 })
    }
    if (turn)
      await page.evaluate(() => {
        for (const code of ['ArrowRight', 'ArrowLeft'])
          window.dispatchEvent(new KeyboardEvent('keyup', { code }))
      })
    console.log('Shot', name, await page.evaluate(() => window.roseTest().elapsed.toFixed(2)))
  }
  const key = (k) => page.keyboard.press(k)
  await key('7')
  await key('f')
  await shot(1.4, 'island')
  await key('6')
  await shot(0.75, 'walk')
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  await shot(3.74, 'entrance')
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  await key('1')
  await key('f')
  await shot(1.45, 'yard')
  await key('c')
  await shot(2.23, 'details')
  await key('c')
  await key('p')
  await shot(2.13, 'survey')
  await act('[data-sheet="dig"]')
  await shot(2.09, 'excavated')
  await act('#exit')
  await key('8')
  await shot(2.16, 'remains')
  await key('1')
  await act('#date')
  await shot(1.65, 'receipt')
  await act('#company')
  await page.evaluate(() =>
    document.querySelector('rose-stage').shadowRoot.getElementById('alert').classList.remove('show'),
  )
  await shot(1.15, 'players')
  await key('f')
  await page.keyboard.down('w')
  await shot(2.38, 'approach')
  await page.keyboard.up('w')
  await shot(1.09, 'scene')
  await key('2')
  await shot(2.07, 'company')
  await key('5')
  await shot(1.9, 'gallery')
  await key('e')
  await shot(1.69, 'middle')
  await key('3')
  await shot(1.43, 'clothes')
  await key('1')
  await key('v')
  await shot(1.74, 'view')
  await key('v')
  await key('7')
  await shot(1.04, 'above')
} finally {
  proc.stdin.end()
  const [status] = await once(proc, 'close')
  await browser.close()
  if (status !== 0) throw new Error('Video failed')
}
