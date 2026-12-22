// Contact sheets of the small creatures.
// node tests/small-life-stage.mjs [out folder] [look,look] [day|night|all]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'

const [, , out = 'review/small', only = '', which = 'all'] = process.argv
mkdirSync(out, { recursive: true })
const looks = ['snail', 'spider', 'robin', 'moth', 'beetle', 'toad', 'wasp', 'admiral', 'rat'].filter((k) => !only || only.split(',').includes(k))
const dark = ['moth', 'toad', 'rat', 'snail', 'spider']
const day = looks.flatMap((look) => [
  { look, turn: 0.75, lift: 0.5 },
  { look, turn: -1.6, lift: 0.2 },
  { look, turn: 0.15, lift: 0.95, seconds: 4 },
])
const night = looks.filter((l) => dark.includes(l)).flatMap((look) => [
  { look, night: true, turn: 0.75, lift: 0.4 },
  { look, night: true, turn: -1.3, lift: 0.3, seconds: 3 },
])
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error',
  ...(process.env.VITE_CACHE ? { cacheDir: process.env.VITE_CACHE } : {}),
})
await server.listen()
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 600, height: 400 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.stack || e.message))
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text().slice(0, 900)))
try {
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/tests/small-life-stage.html')
  await page.waitForFunction(() => window.ready, null, { timeout: 60000 })
  for (const [name, shots, cols] of [['day', day, 3], ['night', night, 2]]) {
    if (!shots.length || (which !== 'all' && which !== name)) continue
    const r = await page.evaluate(([s, c]) => window.sheet(s, c), [shots, cols])
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.data.split(',')[1], 'base64'))
    console.log(name, `${out}/${name}.jpg`, r.out.join(' '))
  }
} finally {
  if (errors.length) console.log([...new Set(errors)].slice(0, 4).join('\n'))
  await browser.close()
  await server.close()
}
