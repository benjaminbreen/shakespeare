// The words of a book, fetched a part at a time from public/books/. How the
// files are made is told in scripts/books/build.mjs.
const kept = new Map()

async function part(url) {
  const r = await fetch(url)
  if (!r.ok) throw Error(r.status + ' ' + url)
  const bytes = new Uint8Array(await r.arrayBuffer())
  // A server may have unpacked it already.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return JSON.parse(new TextDecoder().decode(bytes))
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
}
const once = (url, get) => {
  if (!kept.has(url)) kept.set(url, get(url).catch((e) => (kept.delete(url), Promise.reject(e))))
  return kept.get(url)
}

// { pages, contents, leaf } and page(i), which gives the lines of one page.
// `leaf` is the number of the picture that goes with each page, or null.
export async function textOf(id, base = '/books/') {
  const at = base + id + '/'
  const index = await once(at + 'index.json', (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(Error(r.status + ' ' + url)))))
  let k = 0
  const leaf = index.steps ? index.steps.map((step) => (k += step)) : null
  const partOf = (i) => index.parts.findLastIndex((from) => from <= i)
  return {
    pages: index.pages,
    contents: index.contents,
    leaf,
    async page(i) {
      const n = partOf(i)
      return (await once(at + n + '.book', part))[i - index.parts[n]] || []
    },
  }
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const tags = { h: 'h3', p: 'p', c: 'p', v: 'p', s: 'p', d: 'p', n: 'aside', t: 'p' }
// A line begins with the letter of what it is, and stars stand round words
// set in another face.
export function html(lines) {
  let slant = false
  const out = []
  for (const line of lines) {
    if (line === 'b') {
      out.push('<hr>')
      continue
    }
    const kind = line[0]
    slant = false
    const words = esc(line.slice(1)).replace(/\*/g, () => ((slant = !slant) ? '<i>' : '</i>')) + (slant ? '</i>' : '')
    out.push(`<${tags[kind] || 'p'} class="k-${kind}">${words}</${tags[kind] || 'p'}>`)
  }
  return out.join('')
}
