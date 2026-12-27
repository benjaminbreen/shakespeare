// The opening verses of each ballad in the list, for the sheet Will holds up
// (src/ideas/stages/books.js). node scripts/books/verses.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import list from '../../src/things/booklist.js'
const LINES = 36
// Letters that the film lost, where only one word fits.
const mended = {
  'L•rd': 'Lord', 'fi•ie': 'fiftie', 'f•shions': 'fashions', '•isposed': 'disposed', 'f•r my': 'for my',
  'S•ires': 'Squires', 'sh•o•ing': 'shooting', 'agr•ede': 'agreede', 'a•d good': 'and good', 'to dislodge •er': 'to dislodge her',
  'to fl•e': 'to flie', 'w•erein': 'wherein', 'sequ•ll': 'sequell',
}
const mend = (s) => Object.entries(mended).reduce((t, [from, to]) => t.replace(from, to), s)
const out = {}
for (const book of list.filter((b) => b.format === 'broadside')) {
  const pages = JSON.parse(gunzipSync(readFileSync(new URL(`../../public/books/${book.id}/0.book`, import.meta.url))))
  const lines = []
  for (const s of pages.flat()) {
    if (lines.length >= LINES) break
    if (s === 'b') lines.at(-1) !== '' && lines.length && lines.push('')
    else if (s[0] === 'v') lines.push(s.slice(1))
  }
  // Stop at the end of a verse, where the sheet has them.
  const end = lines.lastIndexOf('')
  if (lines.length >= LINES && end > LINES * 0.6) lines.length = end
  while (lines.at(-1) === '') lines.pop()
  // Where the film cannot be read the transcribers left a mark.
  out[book.id] = lines.map((s) => mend(s.replace(/\*/g, '').replace(/• /g, '•').replace(/〈[^〉]*〉/g, ' … ').replace(/ﬁ/g, 'fi').replace(/\s+/g, ' ').replace(/ ([,.:;?])/g, '$1').trim()))
}
writeFileSync(new URL('../../src/ideas/stages/ballads.js', import.meta.url), `// Made by scripts/books/verses.mjs. The opening of each ballad in the book
// list, from the Text Creation Partnership's transcriptions (CC0).
export default {\n${Object.entries(out).map(([k, v]) => `  '${k}': [\n${v.map((s) => '    ' + JSON.stringify(s) + ',').join('\n')}\n  ],`).join('\n')}\n}\n`)
for (const [k, v] of Object.entries(out)) console.log(k, v.length, v.slice(0, 5), v.filter((s) => /…/.test(s)).length)
