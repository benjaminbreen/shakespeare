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
const video = process.argv.includes('video')
const proc = video
  ? spawn(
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
        '18',
        '-preset',
        'fast',
        '-movflags',
        '+faststart',
        'release/London in October.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
  : null
const key = (k) => page.keyboard.press(k)
const travel = (n) => page.evaluate((n) => window.travelTo(n), n)
const step = async (count = 1) =>
  page.evaluate((n) => {
    for (let i = 0; i < n; i++) window.advance()
  }, count)
async function shot(name, seconds, eye, eye2, aim, aim2, fov = 51) {
  const n = Math.round(seconds * fps)
  const frames = video ? Array.from({ length: n }, (_, i) => i) : [0, Math.floor(n / 2), n - 1]
  let last = -1
  for (const i of frames) {
    const k = i / (n - 1)
    const mix = (A, B) => A.map((a, j) => a + ((B || A)[j] - a) * k)
    const a = eye ? mix(eye, eye2) : null,
      c = aim ? mix(aim, aim2) : null
    await page.evaluate(
      ([a, c, f, n]) => {
        window.composeView(a, c, f)
        for (let i = 0; i < n; i++) window.advance()
      },
      [a, c, fov, i - last],
    )
    last = i
    const where = i === 0 ? 'start' : i === Math.floor(n / 2) ? 'mid' : i === n - 1 ? 'end' : null
    const frame = await page.screenshot({
      type: 'jpeg',
      quality: 95,
      path: where ? 'review/scene-' + name + '-' + where + '.jpg' : undefined,
    })
    if (errors.length) throw errors[0]
    if (video && !proc.stdin.write(frame)) await once(proc.stdin, 'drain')
  }
  console.log(name, seconds)
}
try {
  await page.goto(pathToFileURL('release/London and Environs.html').href + '?check')
  await page.evaluate(async () => {
    await document.fonts.ready
    window.advance()
    window.advance()
  })
  await key('Backslash')
  await page.waitForTimeout(590)
  await shot(
    'chepe',
    3.8,
    [2.16, 3.45, 17.5],
    [2.54, 1.93, 11.93],
    [-2, 4.81, -3.62],
    [-2.21, 3.91, -9.3],
    53,
  )
  await page.evaluate(() => window.inspectView(-8.18, 5.05, -Math.PI / 2, 0.04, true))
  await shot(
    'book',
    3.1,
    [-5.12, 1.65, 4.98],
    [-10.46, 1.54, 5.54],
    [-13, 1.62, 5.06],
    [-13.25, 1.28, 5.12],
    60,
  )
  await page.evaluate(() => window.inspectView(10.07, -1.67, Math.PI / 2, 0.1, true))
  await shot(
    'silk',
    2.8,
    [9.02, 1.48, -0.21],
    [10.68, 1.36, -2.39],
    [13.18, 1.46, -1.77],
    [14, 1.46, -1.95],
    57,
  )
  await travel('8')
  await shot(
    'fields',
    3.2,
    [-0.15, 2.03, -1.44],
    [3.29, 2.82, -5.31],
    [9.1, 2.39, -9.1],
    [13.27, 2.41, -9.95],
    51,
  )
  await shot(
    'plots',
    2.7,
    [-7.97, 2.47, -24.15],
    [-9.21, 1.42, -26.14],
    [-17.82, 1.29, -32.82],
    [-15.81, 1.28, -32.33],
    50,
  )
  await travel('9')
  await shot(
    'mary',
    3.8,
    [-2.51, 1.8, 0.92],
    [-2.69, 2.59, -6.72],
    [10.01, 3.14, -14.64],
    [14.53, 3.89, -17.4],
    49,
  )
  await travel('0')
  await key('t')
  await step(25)
  await shot(
    'pond',
    4,
    [-0.29, 1.84, 6.11],
    [3.46, 1.46, 2.72],
    [5.48, 2.06, -8.11],
    [8.63, 1.89, -11.42],
    54,
  )
  await travel('7')
  await key('t')
  await step(32)
  await shot(
    'night',
    3.3,
    [-2.91, 2.14, 13.8],
    [-3.14, 3.14, 9.8],
    [-3.05, 2.99, -1.95],
    [-3.18, 4.11, -3.12],
    56,
  )
  await travel('1')
  await key('t')
  await step(28)
  await shot(
    'bankside',
    3.2,
    [-0.77, 2.33, 14.29],
    [-0.71, 1.89, 9.72],
    [-0.17, 2.49, 0.09],
    [0.69, 2.93, -2.23],
    54,
  )
} finally {
  if (proc) {
    proc.stdin.end()
    const [status] = await once(proc, 'close')
    if (status !== 0) throw new Error('Failed to export movie')
  }
  await browser.close()
}
