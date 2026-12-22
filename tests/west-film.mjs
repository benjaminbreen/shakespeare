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
        'review/western-reel.mp4',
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
  await page.goto(pathToFileURL('release/The Western Walk.html').href + '?check')
  await page.evaluate(async () => {
    await document.fonts.ready
    window.advance()
    window.advance()
  })
  await page.addStyleTag({ content: '#hud,#wash{transition:none!important}' })
  await key('m')
  await page.waitForTimeout(600)
  await key('Backslash')
  const move = (...args) => page.evaluate((args) => window.inspectView(...args), args)
  await move(1.7, 5.5, 0, 0)
  await shot('golds', 3, [4.8, 1.92, 14.5], [4.2, 2.32, 9.2], [-4.8, 4.52, -2.3], [-5.9, 4.74, -4.6], 51)
  await shot('wood', 2.25, [-3.98, 2.55, 4], [-4.3, 2.39, 1.8], [-8.2, 3.75, -1.3], [-8.1, 3.88, -2.8], 42)
  await move(5.39, -47.1, -0.91, 0.172, true)
  await shot(
    'waterman',
    2.7,
    [5.6, 1.55, -45.53],
    [5.18, 1.55, -45.22],
    [3.33, 1.07, -48.17],
    [3.87, 1.24, -47.8],
    43,
  )
  await move(3.6, -25.3, -0.21, -0.11)
  await page.keyboard.down('w')
  await shot('approach', 3.2)
  await page.keyboard.up('w')
  await move(-4.8, -42, 0, 0)
  await shot(
    'lions',
    2.8,
    [-5.94, 1.46, -37.1],
    [-5.8, 1.55, -40.8],
    [-1.6, 3.15, -47.2],
    [-1.72, 2.69, -46.63],
    49,
  )
  await move(8.8, -73.5, -1.57, 0, true)
  await shot(
    'passage',
    3,
    [7.7, 1.55, -73.5],
    [-1.4, 1.54, -73.5],
    [-11, 1.64, -73.5],
    [-11, 1.56, -73.5],
    60,
  )
  await move(5, -91, -0.8, -0.27)
  await shot('closeyard', 3.6, [8, 1.72, -85], [2, 2.45, -87], [-13, 9.4, -108], [-16, 12.6, -109], 57)
  await move(-1, -102, -0.66, 0)
  await shot(
    'sermon',
    2.8,
    [1.4, 1.77, -107],
    [-1.76, 1.93, -107],
    [-8, 3.17, -96],
    [-7.76, 3.41, -96.13],
    48,
  )
  await move(23, -93, 1.57, 0)
  await shot(
    'white',
    2.83,
    [20.9, 1.92, -92.37],
    [22.52, 2.12, -92.13],
    [26.5, 2.41, -95],
    [26.1, 2.44, -95.3],
    44,
  )
  await move(28.3, -93, 1.57, 0.16)
  await page.evaluate(() => window.advance())
  await key('e')
  await shot('read', 2.82)
  await key('Escape')
  await move(15, -99, 0, 0)
  await shot('cathedral', 4.1, [15, 4.9, -88], [12.1, 8.6, -89], [-13, 14, -110], [-13, 19, -112], 62)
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
    writeFileSync('review/west.pcm', Buffer.from(b64, 'base64'))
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
      'review/western-reel.mp4',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      'review/west.pcm',
      '-af',
      'volume=4dB,afade=t=out:st=30.9:d=2.1',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-movflags',
      '+faststart',
      '-shortest',
      'release/The Western Walk.mp4',
    ],
    { stdio: 'inherit' },
  )
  if ((await once(mux, 'close'))[0]) throw Error('Mix failed')
}
