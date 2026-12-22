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
let runtime = 0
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
        '-threads',
        '2',
        '-crf',
        '20',
        '-preset',
        'fast',
        '-movflags',
        '+faststart',
        'review/motion-reel.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
  : null
const key = (k) => page.keyboard.press(k)
async function shot(name, seconds, eye, eye2, aim, aim2, fov = 51) {
  const n = Math.round(seconds * fps)
  runtime += n / fps
  const peak = { vault: 0.38, skip: 0.4, spring: 0.44, running: 0.38, dive: 0.39, cargo: 0.39 }
  const middle = peak[name] ? Math.round(fps * peak[name]) : Math.floor(n / 2)
  const frames = video ? Array.from({ length: n }, (_, i) => i) : [0, middle, n - 1]
  let last = -1
  for (const i of frames) {
    const k = i / (n - 1)
    const mix = (A, B) => A.map((a, j) => a + ((B || A)[j] - a) * k)
    const a = eye ? mix(eye, eye2) : null,
      c = aim ? mix(aim, aim2) : null
    if (
      name === 'vault' ||
      name === 'dive' ||
      name === 'running' ||
      name === 'spring' ||
      name === 'skip' ||
      name === 'cargo'
    ) {
      const rise = name === 'dive' ? 1.29 : name === 'vault' ? 0.72 : 0.25
      const lift = rise * Math.sin(k * Math.PI)
      c[1] += lift
      a[1] += lift * 0.6
    }
    const data = await page.evaluate(
      ([a, c, f, n]) => {
        window.composeView(a, c, f, true)
        for (let i = 0; i < n; i++) {
          window.skipDrawing = i !== n - 1
          window.advance()
        }
        return document.getElementById('world').toDataURL('image/jpeg', 0.95).split(',')[1]
      },
      [a, c, fov, i - last],
    )
    last = i
    const where = i === 0 ? 'start' : i === middle ? 'mid' : i === n - 1 ? 'end' : null
    if (where === 'mid') {
      const m = await page.evaluate(() => window.debugGame().motion)
      const expected = {
        cargo: 'loaded',
        vault: 'hurdle',
        dive: 'launch',
        spring: 'spring',
        skip: 'skip',
        running: 'bound',
      }[name]
      if (expected) console.log(name, m.leap, 'height', m.y.toFixed(2), 'speed', m.speed.toFixed(2))
      if (expected && m.leap !== expected) throw Error(name + ' triggered ' + m.leap)
    }
    const frame = Buffer.from(data, 'base64')
    if (where) writeFileSync('review/cut-' + name + '-' + where + '.jpg', frame)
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
  const down = (k) => page.keyboard.down(k),
    up = (k) => page.keyboard.up(k)
  const check = async (kind) => {
    const q = await page.evaluate(() => window.debugGame().city.props.held)
    if (q !== kind) throw Error('Expected ' + kind + ', saw ' + q)
  }
  const advance = () =>
    page.evaluate(() => {
      window.skipDrawing = true
      window.advance()
    })
  await move(3.65, -25.4, -0.26, -0.078)
  await shot(
    'morning',
    2.28,
    [3.94, 1.54, -21.28],
    [4.46, 1.62, -21.81],
    [-0.29, 3.36, -38.52],
    [-0.45, 3.46, -38.52],
    51,
  )
  await move(4.61, -26.24, 0, 0.149)
  await advance()
  await key('e')
  await shot(
    'lift',
    1.25,
    [1.92, 1.21, -27.77],
    [1.74, 1.28, -27.31],
    [4.61, 0.84, -26.67],
    [4.6, 0.97, -26.6],
    41,
  )
  await check('barrel')
  await key('Space')
  await shot(
    'cargo',
    0.99,
    [1.74, 1.28, -27.31],
    [1.06, 1.15, -25.61],
    [4.6, 1.22, -26.6],
    [4.7, 1.17, -27.03],
    52,
  )
  await key('q')
  await shot(
    'toss',
    1.68,
    [1.06, 1.15, -25.61],
    [1.99, 1.31, -25.3],
    [4.7, 1, -27.03],
    [4.15, 0.89, -31.48],
    47,
  )
  await check(null)
  await move(5.14, -26.54, 0, 0.178)
  await advance()
  await key('e')
  await shot('besom', 0.82, [2.18, 1.41, -28.71], [2.1, 1.37, -28.57], [5.15, 0.81, -26.85], null, 36)
  await check('broom')
  await key('q')
  await shot(
    'whirl',
    1.22,
    [2.1, 1.37, -28.57],
    [1.94, 1.18, -27.65],
    [5.15, 0.81, -26.85],
    [5.2, 1.01, -26.96],
    36,
  )
  await key('c')
  await move(-3.27, -24.42, 0, 0.07)
  await down('w')
  await shot(
    'step',
    1.18,
    [0.74, 1.37, -24.11],
    [0.76, 1.29, -26.71],
    [-3.62, 1.03, -24.8],
    [-3.62, 0.98, -27.11],
    42,
  )
  await down('Shift')
  await shot(
    'bound',
    0.18,
    [0.76, 1.29, -26.71],
    [0.79, 1.25, -27.39],
    [-3.62, 0.98, -27.11],
    [-3.62, 1.16, -27.95],
    42,
  )
  await key('Space')
  await shot(
    'vault',
    1.02,
    [0.79, 1.25, -27.39],
    [0.79, 1.39, -32.58],
    [-3.62, 1.16, -27.95],
    [-3.62, 1.21, -32.81],
    42,
  )
  await up('Shift')
  await up('w')
  await move(-6.25, -32.3, 0, 0.11)
  await advance()
  await key('e')
  await shot(
    'ascent',
    2.66,
    [-2.65, 1.57, -31.05],
    [-2.25, 3.99, -31.16],
    [-6.24, 0.83, -33.08],
    [-6.31, 3.63, -33.53],
    45,
  )
  await key('Space')
  await down('d')
  await down('Shift')
  await shot(
    'dive',
    1.21,
    [-1.95, 2.62, -29.56],
    [0.24, 1.02, -29.59],
    [-6.15, 3.48, -34.17],
    [-0.8, 1.03, -34.22],
    52,
  )
  await up('d')
  await up('Shift')
  await move(9.65, -128.1, -Math.PI / 2, 0.13)
  await shot('stand', 1, [8.1, 1.15, -124.85], [8.5, 1.14, -124.45], [9.65, 0.92, -128.1], null, 40)
  await key('Space')
  await shot('spring', 1.05, [8.5, 1.14, -124.45], [9.16, 1.23, -124.5], [9.65, 1.37, -128.1], null, 51)
  await down('w')
  await shot(
    'stride',
    0.68,
    [9.16, 1.23, -124.5],
    [8.46, 1.12, -124.4],
    [9.65, 1.37, -128.1],
    [8.46, 1.06, -128.1],
    51,
  )
  await key('Space')
  await shot(
    'skip',
    1.0,
    [8.46, 1.12, -124.4],
    [6.32, 1.05, -124.57],
    [8.46, 1.33, -128.1],
    [6.17, 1.28, -128.11],
    51,
  )
  await up('w')
  await move(6.3, -128.1, -Math.PI / 2, 0.13)
  await down('w')
  await shot(
    'pace',
    1.67,
    [6.32, 1.05, -124.57],
    [2.64, 0.89, -124.61999999999999],
    [6.17, 0.99, -128.11],
    [2.5, 0.98, -128.11],
    44,
  )
  await down('Shift')
  await shot(
    'dash',
    1.42,
    [2.64, 0.89, -124.61999999999999],
    [-4.68, 0.75, -124.77],
    [2.5, 0.98, -128.11],
    [-4.82, 0.91, -128.11],
    44,
  )
  await key('Space')
  await shot(
    'running',
    1,
    [-4.68, 0.75, -124.77],
    [-9.86, 1.04, -124.54],
    [-4.82, 1.28, -128.11],
    [-10, 1.12, -128.11],
    52,
  )
  await up('w')
  await down('s')
  await shot(
    'reverse',
    1.28,
    [-9.86, 1.04, -124.54],
    [-5.62, 1.03, -124.33],
    [-10, 1.12, -128.11],
    [-5.09, 0.95, -128.11],
    44,
  )
  await up('s')
  await up('Shift')
  await move(8.55, -83, -0.65, -0.19)
  await down('w')
  await shot('yardwalk', 3.14)
  await up('w')
  await shot('breath', 1.53)
  await move(4.3, 17.6, -0.52, -0.14)
  await key('t')
  await shot('sundown', 3.26)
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
    writeFileSync('review/agility.pcm', Buffer.from(b64, 'base64'))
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
      'review/motion-reel.mp4',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      'review/agility.pcm',
      '-af',
      `volume=4dB,afade=t=out:st=${(runtime - 1.5).toFixed(3)}:d=1.5`,
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-movflags',
      '+faststart',
      '-shortest',
      'release/Street life.mp4',
    ],
    { stdio: 'inherit' },
  )
  if ((await once(mux, 'close'))[0]) throw Error('Mix failed')
}
