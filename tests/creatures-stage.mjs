// Pictures of every animal on a bare floor, for judging the models.
// node tests/creatures-stage.mjs [out folder] [kind,kind] [turn] [close] [lift] [aim]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync } from 'node:fs'

const [, , out = 'review/animals', only = '', turn = '0.75', close = '1', lift = '0.3', aim = '0'] = process.argv
mkdirSync(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error',
  ...(process.env.VITE_CACHE ? { cacheDir: process.env.VITE_CACHE } : {}),
})
await server.listen()
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1100, height: 520 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.stack || e.message))
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text().slice(0, 600)))
try {
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/tests/creatures-stage.html')
  await page.waitForFunction(() => window.ready, null, { timeout: 60000 })
  const names = (await page.evaluate(() => window.stage.kinds)).filter((k) => !only || only.split(',').includes(k))
  for (const name of names) {
    const info = await page.evaluate(([n, ...v]) => window.stage.show(n, ...v), [name, +turn, +close, +lift, +aim])
    await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 92 })
    console.log(name.padEnd(9), JSON.stringify(info))
  }
} finally {
  if (errors.length) console.log([...new Set(errors)].slice(0, 5).join('\n'))
  if (errors.length) process.exitCode = 1
  await browser.close()
  await server.close()
}
