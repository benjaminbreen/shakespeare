// The scan's machine-read words, page by page, for lining the transcription
// up with the page images. node scripts/books/fetch-pages.mjs <folder>
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import list from '../../src/things/booklist.js'
import sources from './sources.js'
const dir = process.argv[2]
const todo = list.filter((b) => sources[b.id] && /archive\.org/.test(b.scan) && !existsSync(`${dir}/${b.id}.pages.json`))
const bad = []
const get = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(100000) })
  if (!r.ok) throw Error(r.status + ' ' + url.split('/').pop())
  return Buffer.from(await r.arrayBuffer())
}
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let b; (b = todo.shift()); ) {
    const item = b.scan.match(/details\/([^/?#]+)/)[1], at = `https://archive.org/download/${item}/${item}`
    const names = JSON.parse(readFileSync(`${dir}/${b.id}.meta.json`, 'utf8')).files.map((f) => f.name)
    try {
      let pages
      if (names.includes(item + '_hocr_searchtext.txt.gz')) {
        const text = gunzipSync(await get(at + '_hocr_searchtext.txt.gz'))
        pages = JSON.parse(gunzipSync(await get(at + '_hocr_pageindex.json.gz'))).map(([from, to]) => text.toString('utf8').slice(from, to))
      } else {
        const xml = (await get(at + '_djvu.xml')).toString('utf8')
        pages = xml.split('<OBJECT').slice(1).map((s) => [...s.matchAll(/<WORD[^>]*>([^<]*)/g)].map((m) => m[1]).join(' '))
      }
      writeFileSync(`${dir}/${b.id}.pages.json`, JSON.stringify(pages))
    } catch (e) { bad.push(b.id + ' ' + e.message) }
  }
}))
console.log('done', bad.length ? 'missing: ' + bad.join('; ') : '')
