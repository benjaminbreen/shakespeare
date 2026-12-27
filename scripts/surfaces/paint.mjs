// Paints the pictures that used to be painted each time the game opened, and
// keeps them in public/art as painted-*.webp:
//
//   node scripts/surfaces/paint.mjs
//
// The painters are in src/places/paint. It needs `cwebp`. A note of the
// painters' text is kept in painted.txt here, so that tests/world/painted.mjs
// can say when a picture is older than its painter.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export const pictures = {
  sprigs: { files: ['sprigs.js'], quality: 88 },
  straw: { files: ['swatches.js', 'brush.js'], quality: 86 },
  shingles: { files: ['swatches.js', 'brush.js'], quality: 86 },
}
const root = path.resolve(import.meta.dirname, '../..')
export const note = path.join(import.meta.dirname, 'painted.txt')
// What a picture's painter says now.
export const text = ({ files }) =>
  createHash('sha256').update(files.map((f) => readFileSync(path.join(root, 'src/places/paint', f))).join('\n')).digest('hex').slice(0, 16)

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { createServer } = await import('vite')
  const { chromium } = await import('playwright')
  const server = await createServer({ root, server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' })
  await server.listen()
  const browser = await chromium.launch()
  const page = await browser.newPage()
  const base = 'http://127.0.0.1:' + server.httpServer.address().port
  // Any page of the server will do, so long as it runs nothing of the game.
  await page.goto(base + '/art/photographs.txt')
  const temporary = mkdtempSync(path.join(tmpdir(), 'painted-'))
  for (const [name, { files, quality }] of Object.entries(pictures)) {
    const { pixels, width, height } = await page.evaluate(async ([url, name]) => {
      const painters = await import(url)
      const { data, width, height } = (painters[name] || painters.paintSprigs)()
      let text = ''
      for (let i = 0; i < data.length; i += 32768) text += String.fromCharCode(...data.subarray(i, i + 32768))
      return { pixels: btoa(text), width, height }
    }, [base + '/src/places/paint/' + files[0], name])
    const from = path.join(temporary, name + '.pam'), to = path.join(root, 'public/art/painted-' + name + '.webp')
    const head = `P7\nWIDTH ${width}\nHEIGHT ${height}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n`
    writeFileSync(from, Buffer.concat([Buffer.from(head), Buffer.from(pixels, 'base64')]))
    // `exact` keeps the colour of clear pixels, which the card blends in at the edge of a leaf.
    execFileSync('cwebp', ['-quiet', '-q', String(quality), '-m', '6', '-exact', from, '-o', to])
    console.log(name, width + ' x ' + height, Math.round(readFileSync(to).length / 1000) + ' KB')
  }
  rmSync(temporary, { recursive: true })
  writeFileSync(note, Object.entries(pictures).map(([name, p]) => name + ' ' + text(p) + '\n').join(''))
  await browser.close()
  await server.close()
}
