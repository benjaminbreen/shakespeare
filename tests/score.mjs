import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage()
mkdirSync('review', { recursive: true })
try {
  await page.goto(server.resolvedUrls.local[0] + 'art/instruments.txt')
  const ids = await page.evaluate(async () => {
    const c = new OfflineAudioContext(2, 1, 32000)
    window.samples = {
      instruments: await c.decodeAudioData(await (await fetch('/art/instruments.mp3')).arrayBuffer()),
      consort: await c.decodeAudioData(await (await fetch('/art/consort.mp3')).arrayBuffer()),
    }
    if (Math.abs(window.samples.consort.duration - 122) > 0.1) throw Error('Incomplete consort samples')
    const { pieces } = await import('/src/audio/consort.js')
    // A failed optional download must leave each new voice playable.
    const fallback = { instruments: window.samples.instruments }
    for (const piece of pieces) {
      for (let i = 0; i < piece.bars; i++) piece.playBar(c.destination, fallback, i, i * piece.barSeconds)
    }
    const { airs } = await import('/src/audio/airs.js')
    for (const [id, { pulse, meter, melody, bass }] of Object.entries(airs)) {
      const piece = pieces.find((p) => p.id === id)
      if (pulse * meter !== piece.barSeconds || melody.length !== meter * bass.length)
        throw Error('The collected tune differs in length from the score ' + id)
    }
    const fourth = pieces.find((p) => p.id === 'fourth')
    for (let i = 0; i < 8; i++) fourth.playTrio(c.destination, window.samples, i, i * fourth.barSeconds)
    return pieces.map((p) => p.id)
  })
  assert.equal(new Set(ids).size, 12)
  for (const id of ids) {
    const result = await page.evaluate(
      async ({ id, render }) => {
        const { musicians } = await import('/src/audio/music.js')
        const { pieces } = await import('/src/audio/consort.js')
        const piece = pieces.find((p) => p.id === id)
        const length = piece.bars * piece.barSeconds
        const c = new OfflineAudioContext(2, Math.ceil((length + 6) * 32000), 32000)
        let clock = 0
        const ctx = new Proxy(c, {
          get(o, k) {
            const v = o[k]
            return k === 'currentTime' ? clock : typeof v === 'function' ? v.bind(o) : v
          },
        })
        const music = musicians(ctx, c.destination, window.samples)
        for (; clock < length + 6; clock += 0.25) {
          music.tick({ tune: id, progress: clock / length })
          if (clock === 2 && music.state().id !== id) throw Error('Wrong opening air for ' + id)
        }
        const { end, due, bar, title } = music.state()
        if (title || bar !== piece.bars || due - end < 38 || due - end > 80)
          throw Error('Unexpected rest ' + id)
        const b = await c.startRendering()
        const a = new Int16Array(2 * b.length)
        let peak = 0,
          power = 0
        for (let ch = 0; ch < 2; ch++) {
          const samples = b.getChannelData(ch)
          for (let i = 0; i < samples.length; i++) {
            const s = samples[i]
            power += s * s
            peak = Math.max(peak, Math.abs(s))
            a[2 * i + ch] = Math.round(s * 32767)
          }
        }
        let data = ''
        if (render) {
          const u = new Uint8Array(a.buffer)
          for (let i = 0; i < u.length; i += 24000)
            data += btoa(String.fromCharCode(...u.subarray(i, i + 24000)))
        }
        const sequence = [id]
        clock = due - 0.1
        music.tick({ tune: id })
        if (music.state().title) throw Error('Missing gap')
        for (let i = 1; i < pieces.length; i++) {
          clock = music.state().due + 0.05
          music.tick({ tune: id })
          sequence.push(music.state().id)
        }
        clock = music.state().due + 0.05
        music.tick({ tune: sequence.at(-1) })
        if (music.state().id === sequence.at(-1)) throw Error('Repeated across two turns')
        music.skip()
        music.ballad(18)
        clock += 16
        music.tick({ tune: id })
        if (music.state().title) throw Error('Overplayed a ballad')
        music.stopBallad()
        music.tick({ tune: id })
        if (!music.state().title) throw Error('Did not restore the score')
        return { name: piece.title, length, peak, rms: Math.sqrt(power / a.length), sequence, data }
      },
      { id, render: process.argv.includes('export') },
    )
    const { data, ...summary } = result
    console.log(summary)
    if (data) {
      const file = 'review/air-' + id
      writeFileSync(file + '.pcm', Buffer.from(data, 'base64'))
      const q = spawnSync('ffmpeg', [
        '-loglevel',
        'error',
        '-f',
        's16le',
        '-ar',
        '32000',
        '-ac',
        '2',
        '-i',
        file + '.pcm',
        '-af',
        'atrim=start=1.16,asetpts=PTS-STARTPTS',
        '-metadata',
        'title=' + result.name,
        '-metadata',
        'album=Shakespeare in Trouble',
        '-b:a',
        '160k',
        '-y',
        file + '.mp3',
      ])
      assert.equal(q.status, 0)
    }
    assert.deepEqual([...result.sequence].sort(), [...ids].sort())
    assert(result.peak < 0.98 && result.rms > 0.006 && result.rms < 0.16)
  }
} finally {
  await browser.close()
  await server.close()
}
