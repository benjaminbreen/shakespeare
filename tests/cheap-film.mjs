import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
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
  window.soundClock = 0
  const sound = new OfflineAudioContext(2, 48000 * 45, 48000)
  window.mixdown = sound
  window.AudioContext = class {
    constructor() {
      return new Proxy(sound, {
        get(target, key) {
          if (key === 'currentTime') return window.soundClock
          if (key === 'resume') return () => Promise.resolve()
          const value = target[key]
          return typeof value === 'function' ? value.bind(target) : value
        },
      })
    }
  }
  window.requestAnimationFrame = (f) => q.push(f)
  window.advance = () => {
    clock += 1000 / 24
    window.soundClock = (clock - 5000) / 1000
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
        '20',
        '-preset',
        'fast',
        '-movflags',
        '+faststart',
        'review/city-reel.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
  : null
const key = (k) => page.keyboard.press(k)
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
        for (let i = 0; i < n; i++) {
          window.skipDrawing = i !== n - 1
          window.advance()
        }
      },
      [a, c, fov, i - last],
    )
    last = i
    const where = i === 0 ? 'start' : i === Math.floor(n / 2) ? 'mid' : i === n - 1 ? 'end' : null
    const frame = await page.screenshot({
      type: 'jpeg',
      quality: 95,
      path: where ? 'review/shot-' + name + '-' + where + '.jpg' : undefined,
    })
    if (errors.length) throw errors[0]
    if (video && !proc.stdin.write(frame)) await once(proc.stdin, 'drain')
  }
  console.log(name, seconds)
}
try {
  await page.goto(pathToFileURL('release/A Day in Cheapside.html').href + '?check')
  await page.evaluate(async () => {
    await document.fonts.ready
    window.advance()
    window.advance()
  })
  await page.addStyleTag({ content: '#hud,#wash{transition:none!important}' })
  await key('m')
  await page.waitForTimeout(600)
  await key('Backslash')
  await shot(
    'gather',
    3.25,
    [2.88, 3.26, 17.2],
    [2.62, 2.21, 14.84],
    [-2.04, 3.78, -3.34],
    [-2.79, 3.29, -3.93],
    52,
  )
  await shot(
    'duet',
    3.54,
    [-0.18, 1.47, 9.35],
    [-0.53, 1.3, 9.27],
    [-1.78, 1.28, 7.71],
    [-1.82, 1.35, 7.88],
    53,
  )
  await shot(
    'hawk',
    2.68,
    [-2.23, 1.54, -0.28],
    [-2.98, 1.39, -0.86],
    [-3.68, 1.05, -3.19],
    [-3.83, 1.12, -3.14],
    44,
  )
  await shot(
    'chorus',
    3.65,
    [-0.16, 1.38, 7.58],
    [-0.53, 1.43, 7.61],
    [-1.62, 1.3, 7.31],
    [-1.77, 1.31, 7.21],
    45,
  )
  await shot(
    'purse',
    4.3,
    [3.94, 2.13, 11.44],
    [3.56, 2.97, 11.97],
    [-0.79, 1.21, 8.26],
    [0.41, 1.17, 6.06],
    53,
  )
  await key('x')
  await shot(
    'flight',
    3.2,
    [3.77, 1.33, -6.43],
    [3.52, 1.06, -11.31],
    [1.64, 1.09, 0.4],
    [1.89, 0.91, -7.14],
    49,
  )
  await shot(
    'trade',
    3.15,
    [4.42, 0.96, -8.11],
    [3.68, 0.53, -8.87],
    [1.87, 0.82, -8.68],
    [1.91, 0.62, -9.14],
    52,
  )
  await key('Backslash')
  await page.evaluate(() => window.inspectView(-0.48, 11.55, -0.38, 0.07))
  await page.keyboard.down('w')
  await shot('walk', 2.33)
  await page.keyboard.up('w')
  await shot('answer', 2.29)
  await key('Backslash')
  await key('t')
  await shot(
    'close',
    4.22,
    [-0.62, 1.93, 12.81],
    [0.69, 5.88, 16.16],
    [0.97, 3.52, -4.51],
    [0.61, 4.39, -3.67],
  )
  if (video) {
    const b64 = await page.evaluate(async () => {
      const buf = await window.mixdown.startRendering()
      const a = new Int16Array(buf.length * 2)
      for (let c = 0; c < 2; c++) {
        const data = buf.getChannelData(c)
        for (let i = 0; i < data.length; i++) a[i * 2 + c] = Math.round(30800 * Math.tanh(3.1 * data[i]))
      }
      const bytes = new Uint8Array(a.buffer)
      let s = ''
      for (let j = 0; j < bytes.length; j += 16384) s += String.fromCharCode(...bytes.subarray(j, j + 16384))
      return btoa(s)
    })
    writeFileSync('review/cheap.pcm', Buffer.from(b64, 'base64'))
  }
} finally {
  if (proc) {
    proc.stdin.end()
    const [status] = await once(proc, 'close')
    if (status) throw Error('Film failed')
  }
  await browser.close()
}
if (video) {
  const mux = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-i',
      'review/city-reel.mp4',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      'review/cheap.pcm',
      '-af',
      'volume=5dB,afade=t=out:st=31:d=1.5',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-movflags',
      '+faststart',
      '-shortest',
      'release/A Day in Cheapside.mp4',
    ],
    { stdio: 'inherit' },
  )
  if ((await once(mux, 'close'))[0]) throw Error('Mix failed')
}
