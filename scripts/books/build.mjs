// Turns the transcriptions into the small files the reader opens.
//   node scripts/books/fetch.mjs <cache>
//   node scripts/books/fetch-pages.mjs <cache>
//   node scripts/books/build.mjs <cache> [book id …]
//   node scripts/books/build.mjs <cache> --index
// The first two fetch, the third writes public/books/<id>/ and the last
// src/things/book-texts.js. The parts are gzip under another name, so that no
// server unpacks them on the way.
//
// A page is a list of lines, each beginning with a letter for what it is:
//   h heading   p paragraph   c the rest of a paragraph from the page before
//   v a line of verse   b a break between stanzas   s who speaks
//   d a stage direction   n a note in the margin   t a line of a title page
// *Stars* stand round words that were set in another face.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import list from '../../src/things/booklist.js'
import sources from './sources.js'
const [dir, ...only] = process.argv.slice(2)
const out = new URL('../../public/books/', import.meta.url).pathname
const CHUNK = 160000

// ---- the transcription, page by page

const entity = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const plain = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : entity[e] ?? m))
const signs = { punc: '.', abque: 'que', abquam: 'quam', leaf: '❧', V: 'V', dram: 'ʒ', cross: '✚', dtristar: '⁂', quadrine: '□', trine: '△', trine2: '△', Moon: '☽', yhwh: 'יהוה' }
export function pagesOf(xml) {
  const body = xml.slice(xml.search(/<text[\s>]/))
  const pages = [], heads = []
  let page = null, line = '', kind = 'p', skip = 0, note = 0, depth = 0, held = [], first = false
  const flush = () => {
    let t = line.replace(/\s+/g, ' ').trim()
    line = ''
    if (!t) return
    // A stroke over a letter stands for an m or an n that was left out.
    t = t.replace(/([A-Za-z])\s?\u0304/g, (m, c, i, s) => c + (/^[^A-Za-z]*[bpm]/i.test(s.slice(i + m.length)) && /[a-z]/i.test(s[i + m.length] || '') ? 'm' : 'n')).replace(/\u0304/g, '')
    t = t.replace(/ſ/g, 's').replace(/VV/g, 'W').replace(/Vv/g, 'W').replace(/vv/g, 'w')
    t = t.replace(/\s+([,.;:?!)])/g, '$1').replace(/\* \*/g, ' ').replace(/\*(\s*)\*/g, '$1').replace(/\s+/g, ' ').trim()
    if (!t || t === '*') return
    page ??= newPage()
    page.push(kind + t)
    if (kind === 'p') kind = 'c'
  }
  const newPage = () => (pages.push([]), pages.at(-1))
  for (const m of body.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>|([^<]+)/g)) {
    const [, end, tag, attrs, self, words] = m
    if (words !== undefined) {
      if (!skip) line += plain(words)
      continue
    }
    // The mark of a contraction, a running head or a cataloguer's note.
    if (/^(desc|am|fw|figDesc)$/.test(tag) && !self) { skip += end ? -1 : 1; continue }
    if (skip) continue
    switch (tag) {
      case 'pb': {
        const was = kind
        flush()
        page = newPage()
        kind = was
        break
      }
      case 'g': {
        const ref = attrs.match(/char:(\w+)/)?.[1]
        if (end) break
        if (ref === 'EOLhyphen' || ref === 'EOLunhyphen') line += '\u0001'
        else if (ref === 'cmbAbbrStroke') line += ''
        else if (signs[ref]) line += signs[ref]
        break
      }
      case 'gap': if (!end) line += /word|page|span|line/.test(attrs) ? ' […] ' : /foreign|math|music|duplicate/.test(attrs) ? ' […] ' : '•'; break
      case 'hi': line += '*'; break
      case 'head': flush(); if (!end) { kind = 'h'; heads.push({ page: Math.max(0, pages.length - 1), depth, at: page?.length || 0 }) } else kind = 'p'; break
      case 'trailer': case 'argument': flush(); kind = 'p'; break
      case 'p': case 'item': case 'row': case 'closer': case 'opener': case 'signed': case 'salute': case 'dateline': case 'byline': case 'epigraph': case 'ab': case 'label': flush(); kind = 'p'; break
      case 'cell': line += '  '; break
      case 'l': flush(); kind = end ? 'p' : 'v'; break
      case 'lg': flush(); if (end && page?.length && page.at(-1) !== 'b') page.push('b'); break
      case 'sp': flush(); kind = 'p'; break
      case 'speaker': flush(); kind = end ? 'p' : 's'; break
      case 'stage': flush(); held.push(kind); kind = end ? (held.pop(), 'p') : 'd'; break
      case 'note':
        if (self) break
        if (!end) { held.push([line, kind]); line = ''; kind = 'n' }
        else { flush(); const [was, k] = held.pop() ?? ['', 'p']; line = was; kind = k }
        break
      case 'div': flush(); depth += end ? -1 : 1; kind = 'p'; if (!end) first = /title_page/.test(attrs); else first = false; break
      case 'table': case 'list': case 'figure': case 'q': case 'front': case 'body': case 'back': flush(); break
    }
    if (first && kind === 'p') kind = 't'
  }
  flush()
  for (const p of pages) for (const [i, s] of p.entries()) p[i] = s.replace(/\s*\u0001\s*/g, '')
  const contents = heads.map((h) => ({ ...h, title: pages[h.page]?.slice(h.at).find((s) => s[0] === 'h')?.slice(1).replace(/\*/g, '').replace(/[•\s]+/g, ' ').trim() || '' })).filter((h) => h.title)
  return { pages, contents }
}

// ---- which picture shows which page

const bare = (s) => s.toLowerCase().replace(/ſ/g, 's').replace(/vv/g, 'w').replace(/v/g, 'u').replace(/j/g, 'i').replace(/[^a-z]+/g, '')
const grams = (s, n = 6) => { const g = new Set(), t = bare(s); for (let i = 0; i + n <= t.length; i += 1) g.add(t.slice(i, i + n)); return g }
export function align(pages, leaves) {
  const where = new Map()
  leaves.forEach((t, i) => { for (const g of grams(t)) { const l = where.get(g); if (!l) where.set(g, [i]); else if (l.length < 7) l.push(i) } })
  const marks = []
  pages.forEach((p, i) => {
    const votes = new Map(), own = grams(p.map((s) => s.slice(1)).join(' '))
    for (const g of own) { const l = where.get(g); if (l && l.length < 7) for (const k of l) votes.set(k, (votes.get(k) || 0) + 1 / l.length) }
    const best = [...votes].sort((a, b) => b[1] - a[1])
    if (best.length && best[0][1] >= 6 && best[0][1] > 1.6 * (best[1]?.[1] || 0)) marks.push([i, best[0][0], best[0][1]])
  })
  // The longest run of marks that goes forward through both.
  const best = marks.map((m) => [m[2], -1])
  for (let i = 0; i < marks.length; i++) for (let j = Math.max(0, i - 400); j < i; j++)
    if (marks[j][1] < marks[i][1] && best[j][0] + marks[i][2] > best[i][0]) best[i] = [best[j][0] + marks[i][2], j]
  let at = best.reduce((b, q, i) => (q[0] > (best[b]?.[0] ?? -1) ? i : b), -1)
  const chain = []
  while (at >= 0) { chain.unshift(marks[at]); at = best[at][1] }
  const leaf = Array(pages.length).fill(-1)
  for (const [i, k] of chain) leaf[i] = k
  // Between two marks the pages go on one by one from the nearer.
  for (let i = 0; i < leaf.length; i++) {
    if (leaf[i] >= 0) continue
    let a = i - 1, z = i + 1
    while (z < leaf.length && leaf[z] < 0) z++
    const up = a >= 0 && leaf[a] >= 0 ? leaf[a] + 1 : -1, down = z < leaf.length ? leaf[z] - (z - i) : -1
    const k = up >= 0 && down >= 0 ? Math.min(up, leaf[z] - 1) : up >= 0 ? up : down
    leaf[i] = k >= 0 && k < leaves.length ? k : -1
  }
  return { leaf, sure: chain.length / Math.max(1, pages.filter((p) => p.join('').length > 200).length) }
}

// ----

if (import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  let total = 0
  if (only[0] === '--index') {
    const index = {}
    for (const { id } of list) {
      const from = sources[id], at = `${out}${id}/index.json`
      if (from && existsSync(at)) index[id] = { tcp: from.tcp.join(' '), ...(from.from && { from: from.from }), ...(JSON.parse(readFileSync(at, 'utf8')).steps && { beside: 1 }) }
    }
    writeFileSync(new URL('../../src/things/book-texts.js', import.meta.url), `// Made by scripts/books/build.mjs. Which books in booklist.js can be read as
// text, and from what edition when it is not the one on the shelf. beside
// means that each page of text goes with its own picture.
export default {\n${Object.entries(index).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n')}\n}\n`)
    console.log(Object.keys(index).length, 'books')
    process.exit(0)
  }
  for (const book of list) {
    const from = sources[book.id]
    if (!from || (only.length && !only.includes(book.id))) continue
    const pages = [], contents = []
    for (const id of from.tcp) {
      const one = pagesOf(readFileSync(`${dir}/${id}.xml`, 'utf8'))
      contents.push(...one.contents.map((h) => ({ ...h, page: h.page + pages.length })))
      pages.push(...one.pages)
    }
    const scan = `${dir}/${book.id}.pages.json`
    const own = !from.from || /same|another copy/.test(from.from)
    let leaf = null, sure = 0
    if (own && existsSync(scan)) ({ leaf, sure } = align(pages, JSON.parse(readFileSync(scan, 'utf8'))))
    // Chapters, as far down as makes a list that can be read.
    let deep = 1
    for (const d of [1, 2, 3, 4]) if (contents.filter((h) => h.depth <= d).length <= 140) deep = d
    let toc = contents.filter((h) => h.depth <= deep).map((h) => [h.title.length > 80 ? h.title.slice(0, 78).replace(/\s\S*$/, '') + ' …' : h.title, h.page])
    if (toc.length > 260) toc = toc.filter((_, i) => i % Math.ceil(toc.length / 200) === 0)
    const to = out + book.id
    rmSync(to, { recursive: true, force: true })
    mkdirSync(to, { recursive: true })
    const parts = []
    for (let i = 0; i < pages.length; ) {
      const start = i
      let size = 0
      while (i < pages.length && (size < CHUNK || i === start)) size += pages[i++].reduce((n, s) => n + s.length + 3, 2)
      const text = JSON.stringify(pages.slice(start, i))
      const packed = gzipSync(text, { level: 9 })
      total += packed.length
      writeFileSync(`${to}/${parts.length}.book`, packed)
      parts.push(start)
    }
    // Each picture's number is written as the step from the one before.
    const steps = leaf && sure > 0.25 ? leaf.map((k, i) => k - (i ? leaf[i - 1] : 0)) : null
    writeFileSync(`${to}/index.json`, JSON.stringify({ pages: pages.length, parts, contents: toc, ...(steps && { steps }) }))
    console.log(book.id.padEnd(38), String(pages.length).padStart(5), 'pages', String(parts.length).padStart(3), 'files', String(toc.length).padStart(4), 'heads', leaf ? 'lined up ' + (100 * sure).toFixed(0) + '%' : 'text only')
  }
  console.log('total', (total / 1e6).toFixed(1), 'MB')
}
