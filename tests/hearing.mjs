import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { ledgerIn } from './writing/stored.mjs'

const live = process.argv.includes('live'),
  safari = process.argv.includes('webkit')
const browser = safari
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--disable-audio-output', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    })
const page = await browser.newPage({ viewport: { width: 1120, height: 790 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error' || /Could not (load|start sound)/.test(m.text())) {
    errors.push(m.text())
    console.log(m.text().slice(0, 240))
  }
})
page.on('request', (r) => {
  if (r.url().startsWith('http')) errors.push(r.url())
})
mkdirSync('review', { recursive: true })
const sound = () => page.evaluate(() => window.soundCheck())
const key = (k) => page.keyboard.press(k)
const travel = (n) => page.evaluate((n) => window.travelTo(n), n)
const move = (x, z, a = 1.5708) =>
  page.evaluate(([x, z, a]) => window.inspectView(x, z, a, 0.055, false), [x, z, a])
const advance = (n) =>
  page.evaluate((n) => {
    for (let i = 0; i < n; i++) window.advance()
  }, n)
const walk = async (n, run = false) => {
  if (run) await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await advance(n)
  await page.keyboard.up('w')
  if (run) await page.keyboard.up('Shift')
  await advance(10)
}
try {
  if (!live)
    await page.addInitScript(() => {
      const c = new OfflineAudioContext(2, 48000 * 43, 48000)
      let frame = 0,
        queue = []
      window.mixdown = c
      // Instruments read the clock on the output node itself.
      Object.defineProperty(c, 'currentTime', { get: () => frame / 30 })
      c.resume = async () => {}
      window.AudioContext = class {
        constructor() {
          return c
        }
      }
      window.requestAnimationFrame = (f) => queue.push(f)
      window.advance = () => {
        frame++
        const q = queue
        queue = []
        window.skipDrawing = frame > 3
        for (const f of q) f(2000 + (frame * 1000) / 30)
      }
    })
  // Each walk holds a key for a set time, so the view must not turn as he goes.
  await page.addInitScript(() => localStorage.setItem('shakespeare-settings-1', JSON.stringify({ 'camera.style': 'behind' })))
  await page.goto(pathToFileURL('release/Will at Home.html').href + '?check')
  if (!live) await advance(3)
  assert.equal((await sound()).enabled, false)
  await page.keyboard.down('w')
  await page.waitForFunction(() => ['footwork', 'instruments', 'consort', 'london', 'calls'].every(k => window.soundCheck().samples.includes(k)), null, {
    polling: 80,
    timeout: 15000,
  })
  if (live) {
    await page.waitForFunction(() => window.soundCheck().events.some((e) => e.event === 'step'), null, {
      timeout: 15000,
    })
    if (!safari) await page.waitForFunction(() => window.soundCheck().music.title)
    await page.keyboard.up('w')
    assert.equal((await sound()).context, 'running')
    await key('h')
    await page.waitForTimeout(420)
    await page.locator('.mix').scrollIntoViewIfNeeded()
    await page.screenshot({ path: 'review/mixer.jpg' })
    const slide = page.locator('[data-level=music]')
    await slide.evaluate((el) => {
      el.value = '30'
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    assert.equal((await sound()).levels.music, 30)
    await page.locator('[data-level=speech]').evaluate((el) => {
      el.value = '0'
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    assert.equal((await sound()).levels.speech, 0)
    const current = (await sound()).music.title
    await page.locator('#nextAir').click()
    if (!safari)
      await page.waitForFunction(
        (first) => window.soundCheck().music.title && window.soundCheck().music.title !== first,
        current,
      )
    await key('Escape')
    await key('m')
    await page.waitForTimeout(310)
    assert.equal((await sound()).enabled, false)
    await page.reload()
    await key('w')
    assert.equal((await sound()).enabled, false)
    assert.equal((await sound()).levels.music, 30)
    assert.equal((await sound()).levels.speech, 0)
    await key('m')
    await page.waitForFunction(
      () => window.soundCheck().context === 'running' && ['footwork', 'instruments', 'consort', 'london', 'calls'].every(k => window.soundCheck().samples.includes(k)),
    )
    console.log(
      'First input, samples, footfall, mixer, saved mute, saved balance and restart passed.',
      safari ? '' : 'Next song passed.',
    )
  } else {
    await page.keyboard.up('w')
    // Stone and the gate. The centre line runs along z=0.
    await move(-60.3, 0)
    await walk(201)
    await key('Space')
    await advance(41)
    await move(-22.4, 3)
    await walk(108, true)
    // Floorboards and a woven mat, then work at the table.
    await move(-25.55, -9.23, 2.53)
    await walk(75)
    await key('e')
    await advance(391)
    assert(!(await ledgerIn(page)).book.some(e => e.id === 'tune-casement'), 'A tune is not learnt until F is pressed')
    await key('Escape')
    await advance(40)
    await page.evaluate(() => gameIdeas.sense.list.find(q => q.key === 'tune-casement').part.start())
    await advance(5)
    assert((await ledgerIn(page)).book.some(e => e.id === 'tune-casement'))
    await key('b')
    await key('b')
    await move(-62, -20, Math.PI)
    await walk(81)
    await key('b')
    await travel('7')
    // At 6.3 m/s leave room to land and reverse before the conduit.
    await move(2.34, -20.25, 0)
    await walk(58)
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    await advance(34)
    await key('Space')
    await advance(29)
    await page.keyboard.up('w')
    await page.keyboard.down('s')
    await advance(27)
    await page.keyboard.up('s')
    await page.keyboard.up('Shift')
    await advance(18)
    await travel('1')
    await move(0, 1.2, 0)
    await walk(81)
    await advance(31)
    const q = await sound()
    console.log(
      q.clock,
      q.music.title,
      q.events
        .map((e) =>
          e.event === 'step' ? e.surface[0] + (e.arch > 0.45 ? '+' : '') + (e.wet ? '*' : '') : e.event,
        )
        .join(' '),
    )
    const result = await page.evaluate(async () => {
      const buffer = await window.mixdown.startRendering()
      const len = Math.round(window.soundCheck().clock * 48000)
      const pcm = new Int16Array(2 * len)
      let peak = 0,
        rms = 0
      const energy = []
      const at = window.soundCheck().events
      for (let ch = 0; ch < 2; ch++) {
        const data = buffer.getChannelData(ch)
        for (let i = 0; i < len; i++) {
          const v = data[i]
          peak = Math.max(peak, Math.abs(v))
          rms += v * v
          pcm[2 * i + ch] = Math.round(Math.min(1, Math.max(-1, v)) * 32767)
        }
        for (let k = 0; k < at.length; k++) {
          let sum = 0
          const from = Math.floor((at[k].time + 0.006) * 48000)
          for (let i = 0; i < 4800; i++) sum += data[from + i] ** 2
          energy[k] = (energy[k] || 0) + sum / 9600
        }
      }
      const bytes = new Uint8Array(pcm.buffer)
      let data = ''
      for (let i = 0; i < bytes.length; i += 24000)
        data += btoa(String.fromCharCode(...bytes.subarray(i, i + 24000)))
      return {
        data,
        peak,
        rms: Math.sqrt(rms / (len * 2)),
        energy: at.map((e, i) => [e.event, Math.sqrt(energy[i])]),
      }
    })
    const steps = result.energy.filter((e) => e[0] === 'step').map((e) => e[1])
    const mid = steps.sort((a, b) => a - b)[Math.floor(steps.length / 2)]
    console.log('RMS', result.rms, 'peak', result.peak, 'median at contact', mid)
    const file = safari ? 'review/soundwalk-webkit' : 'review/soundwalk'
    writeFileSync(file + '.pcm', Buffer.from(result.data, 'base64'))
    writeFileSync(file + '.json', JSON.stringify(q))
    const cmd = spawnSync('ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      file + '.pcm',
      '-af',
      'afade=t=out:st=' + (q.clock - 0.8) + ':d=0.8',
      '-b:a',
      '192k',
      file + '.mp3',
    ])
    assert.equal(cmd.status, 0)
    assert(result.peak < 1 && mid > 0.025)
    const events = q.events
    assert.equal(events.filter((e) => e.event === 'launch').length, 2)
    for (const key of ['threshold', 'dip', 'quill', 'land', 'scuff'])
      assert(
        events.some((e) => e.event === key),
        key,
      )
    for (const key of ['stone', 'wood', 'grass'])
      assert(
        events.some((e) => e.event === 'step' && e.surface === key),
        key,
      )
    assert(events.some((e) => e.arch > 0.65 && e.surface === 'stone') && events.some((e) => e.wet))
    let midair = false
    for (const e of events) {
      if (e.event === 'launch') midair = true
      if (e.event === 'land') midair = false
      if (midair) assert.notEqual(e.event, 'step')
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
