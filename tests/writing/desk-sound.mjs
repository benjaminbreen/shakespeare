import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// Render the real module without an audio device, a running game or a server.
const src = await readFile(new URL('../../src/writing/desk-sound.js', import.meta.url), 'base64')
const safari = process.argv.includes('--webkit')
const browser = safari
  ? await webkit.launch()
  : await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] })
try {
  const page = await browser.newPage()
  const events = [
    'tick',
    'filter',
    'select',
    'combine',
    'open',
    'close',
    'drag',
    'drop',
    'star',
    'accept',
    'fold',
    'special',
  ]
  const results = await page.evaluate(
    async ({ src, events }) => {
      const { deskSound } = await import('data:text/javascript;base64,' + src)
      let bus
      const play = deskSound(() => bus)
      async function render(event, { tier = 'ordinary', repeats = 1, level = 1, enabled = true } = {}) {
        // Compare levels and tiers with the same finger pressure and paper grain.
        let seed = 1593
        Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
        const rate = 44100
        const ctx = new OfflineAudioContext(2, rate, rate)
        const output = ctx.createGain()
        output.gain.value = level
        output.connect(ctx.destination)
        bus = enabled ? { ctx, output } : null
        for (let i = 0; i < repeats; i++) play(event, tier)
        const buffer = await ctx.startRendering()
        let peak = 0,
          energy = 0,
          tail = 0
        for (let ch = 0; ch < 2; ch++) {
          const samples = buffer.getChannelData(ch)
          for (let i = 0; i < rate; i++) {
            peak = Math.max(peak, Math.abs(samples[i]))
            energy += samples[i] ** 2
            if (i > rate * 0.92) tail += samples[i] ** 2
          }
        }
        return { peak, energy, tail }
      }
      const sounds = {}
      for (const name of events) sounds[name] = await render(name)
      return {
        sounds,
        rare: await render('select', { tier: 'rare' }),
        special: await render('select', { tier: 'special' }),
        muted: await render('open', { enabled: false }),
        quiet: await render('special', { level: 0 }),
        half: await render('special', { level: 0.5 }),
        held: await render('tick', { repeats: 100 }),
      }
    },
    { src, events },
  )
  const { sounds, rare, special, muted, quiet, half, held } = results
  for (const [name, { peak, energy, tail }] of Object.entries(sounds)) {
    if (process.argv.includes('--levels')) console.log(name, peak.toFixed(4), energy.toFixed(3))
    assert(peak > 0.008 && peak < 0.26 && energy > 0 && tail === 0, name)
  }
  assert.equal(muted.energy + quiet.energy, 0)
  assert.equal(held.energy, sounds.tick.energy)
  assert(Math.abs(half.energy / sounds.special.energy - 0.25) < 0.0001)
  assert(rare.energy > sounds.select.energy && special.energy > rare.energy)
  assert(sounds.special.energy > special.energy)
  console.log(events.length, 'desk sounds, rarity, effects level, mute and repeat suppression passed.')
} finally {
  await browser.close()
}
