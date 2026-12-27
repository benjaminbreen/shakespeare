// Fetch the transcriptions and each scan's machine-read text into a cache
// folder outside the repository. node scripts/books/fetch.mjs <folder>
import { existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs'
import list from '../../src/things/booklist.js'
import sources from './sources.js'
const dir = process.argv[2]
mkdirSync(dir, { recursive: true })
const jobs = []
for (const { tcp } of Object.values(sources)) for (const id of tcp) jobs.push([id + '.xml', `https://raw.githubusercontent.com/textcreationpartnership/${id}/master/${id}.xml`])
for (const book of list) {
  const item = book.scan.match(/archive\.org\/details\/([^/?#]+)/)?.[1]
  if (item) jobs.push([book.id + '.meta.json', `https://archive.org/metadata/${item}`], [book.id + '.ocr.txt', `https://archive.org/download/${item}/${item}_djvu.txt`])
}
const todo = jobs.filter(([name]) => !existsSync(dir + '/' + name) || !statSync(dir + '/' + name).size)
const bad = []
let done = 0
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let job; (job = todo.shift()); ) {
    const [name, url] = job
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(90000) })
      if (!r.ok) throw Error(r.status)
      writeFileSync(dir + '/' + name, Buffer.from(await r.arrayBuffer()))
      done++
    } catch (e) { bad.push(name + ' ' + e.message) }
  }
}))
console.log('fetched', done, 'of', jobs.length, bad.length ? 'missing: ' + bad.join(', ') : '')
