// Reading a book in the game. The page as it was printed stands on the left,
// from a scan at the Internet Archive, and its words stand on the right in a
// type that is easier to read. The game waits meanwhile.
//
// A book may have pictures, words or both. When the words were taken from
// another edition than the one on the shelf they do not go page by page with
// the pictures, so the two are read apart, and the foot of the page says
// which edition it is.
import { G } from '../game/session.js'
import { save } from '../world/save.js'
import texts from '../things/book-texts.js'
import { textOf, html } from './text.js'
import { itemOf, pictureOf, pageLink, leavesOf, expect } from './scan.js'
import './reader.css'

const { max, min } = Math
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const places = save.section('reading')
let el = null, now = null, back = null

export const canRead = (book) => !!book && !!(texts[book.id] || book.text || itemOf(book))
export const reading = () => !!now

function build() {
  el = document.createElement('section')
  el.id = 'bookreader'
  el.hidden = true
  el.tabIndex = -1
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-modal', 'true')
  el.setAttribute('aria-labelledby', 'br-title')
  el.innerHTML = `
  <div class="br-head">
    <p><b id="br-title"></b><span class="br-by"></span></p>
    <button class="br-close" data-do="close" aria-label="Close the book">×</button>
  </div>
  <div class="br-leaves">
    <button class="br-turn" data-do="back" aria-label="Page before">‹</button>
    <div class="br-page"><div class="br-sheet"><img alt="" draggable="false"></div><p class="br-wait" role="status"></p></div>
    <div class="br-page second"><div class="br-sheet"><img alt="" draggable="false"></div></div>
    <article class="br-words" tabindex="0"></article>
    <button class="br-turn next" data-do="next" aria-label="Next page">›</button>
  </div>
  <div class="br-contents" role="navigation" hidden aria-label="Contents"></div>
  <div class="br-foot">
    <p class="br-keys">
      <button data-do="contents"><kbd>C</kbd>Contents</button>
      <button data-do="mode"><kbd>T</kbd><span></span></button>
      <button data-do="close"><kbd>Esc</kbd>Close</button>
    </p>
    <p class="br-at" aria-live="polite"></p>
    <p class="br-from"></p>
  </div>`
  document.body.append(el)
  el.addEventListener('click', (e) => {
    const to = e.target.closest('[data-page]')
    if (to) return go(+to.dataset.page), contents(false)
    const b = e.target.closest('[data-do]')
    if (b) return deeds[b.dataset.do]()
    if (e.target.closest('.br-sheet')) return near(e)
    if (e.target === el || e.target.classList.contains('br-leaves')) close()
  })
  el.addEventListener('pointermove', (e) => el.classList.contains('near') && drift(e))
  let from = null
  el.addEventListener('touchstart', (e) => (from = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null), { passive: true })
  el.addEventListener('touchend', (e) => {
    if (!from) return
    const dx = e.changedTouches[0].clientX - from[0], dy = e.changedTouches[0].clientY - from[1]
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1)
  }, { passive: true })
  addEventListener('resize', () => now && draw())
}
const $ = (s) => el.querySelector(s)
const wide = () => innerWidth > 1000 && innerWidth > innerHeight

// ---- what is shown

// The ways this book can be looked at, on a screen of this shape.
function ways() {
  const { text, item } = now
  if (text && item && text.leaf && wide()) return ['both', 'page', 'text']
  return [item && 'page', text && 'text'].filter(Boolean)
}
const paired = () => now.mode === 'page' && wide()
// Where the pictures are when the words are at page i, and the other way.
const leafAt = (i) => {
  const { leaf } = now.text
  for (let k = i; k >= 0; k--) if (leaf[k] >= 0) return leaf[k]
  return 0
}
const pageAt = (leaf) => max(0, now.text.leaf.findLastIndex((k) => k >= 0 && k <= leaf))

function turn(way) {
  if (!now.open) return
  if (now.mode === 'page') {
    const step = paired() ? 2 : 1
    now.leaf = min(max(0, (now.leaves || 9999) - 1), max(0, now.leaf + way * step))
    if (now.text?.leaf) now.i = pageAt(now.leaf)
  } else {
    // A page with nothing on it is passed over when the words stand alone.
    let i = now.i + way
    if (now.mode === 'both') while (now.text.leaf[i] !== undefined && now.text.leaf[i] < 0) i += way
    if (i < 0 || i >= now.text.pages) return
    now.i = i
    if (now.text.leaf) now.leaf = leafAt(i)
  }
  draw(way)
}
function go(i) {
  if (!now.open) return
  now.i = min(now.text.pages - 1, max(0, i))
  if (now.text.leaf) now.leaf = leafAt(now.i)
  else if (now.mode === 'page') now.mode = 'text'
  draw()
}

function picture(box, leaf) {
  const img = box.querySelector('img'), have = leaf >= 0 && (!now.leaves || leaf < now.leaves)
  box.classList.toggle('none', !have)
  if (!have) return img.removeAttribute('src')
  const url = pictureOf(now.item, leaf, devicePixelRatio > 1.4 ? 1400 : 1000)
  if (img.dataset.url === url && img.src) return
  img.dataset.url = url
  box.classList.add('coming')
  img.alt = `Page image ${leaf + 1} of ${now.book.title}`
  img.onload = () => box.classList.remove('coming', 'lost')
  img.onerror = () => {
    box.classList.remove('coming')
    box.classList.add('lost')
    if (box === $('.br-page')) $('.br-wait').textContent = 'The picture of this page could not be fetched.'
  }
  img.src = url
}

let asked = 0
async function draw(way = 1) {
  if (!now.open) return
  const me = now, n = ++asked
  const list = ways()
  if (!list.includes(now.mode)) now.mode = list[0]
  el.dataset.mode = now.mode
  el.classList.toggle('two', paired())
  el.classList.remove('near')
  const next = list[(list.indexOf(now.mode) + 1) % list.length]
  const other = $('[data-do="mode"]')
  other.hidden = list.length < 2
  other.lastElementChild.textContent = { both: 'Page and text', page: 'Pages only', text: 'Text only' }[next]
  $('[data-do="contents"]').hidden = !(now.text?.contents.length > 1)
  if (now.mode !== 'text') {
    $('.br-wait').textContent = 'Fetching the page from the Internet Archive. It can take a few seconds.'
    picture($('.br-page'), now.leaf)
    if (paired()) picture($('.br-page.second'), now.leaf + 1)
    const ahead = now.leaf + (way < 0 ? -1 : paired() ? 2 : 1)
    if (ahead >= 0) expect(pictureOf(now.item, ahead, devicePixelRatio > 1.4 ? 1400 : 1000))
  }
  $('.br-at').textContent = now.mode === 'page'
    ? `${now.leaf + 1}${paired() ? '–' + (now.leaf + 2) : ''}${now.leaves ? ' of ' + now.leaves : ''}`
    : `${now.i + 1} of ${now.text.pages}`
  credits()
  if (now.mode !== 'page') {
    const box = $('.br-words')
    try {
      const lines = await now.text.page(now.i)
      if (now !== me || n !== asked) return
      box.innerHTML = lines.length ? html(lines) : '<p class="br-none">There is no print on this page.</p>'
      box.scrollTop = 0
    } catch {
      if (now === me && n === asked) box.innerHTML = '<p class="br-none">The text of this page could not be fetched.</p>'
    }
  }
  places.write({ ...places.read(), [now.book.id]: { i: now.i, leaf: now.leaf, mode: now.mode } })
}
function credits() {
  const { book, item, mode, about } = now, parts = []
  if (item && mode !== 'text') parts.push(`<a href="${esc(pageLink(item, now.leaf))}" target="_blank" rel="noopener noreferrer">Page image: ${esc(book.scanHolder || 'Internet Archive')}</a>`)
  if (now.text && mode !== 'page') parts.push('Text: Text Creation Partnership' + (about?.from ? ', from ' + esc(about.from) : '') + '. Contractions are written out.')
  if (!item && book.scan) parts.push(`<a href="${esc(book.scan)}" target="_blank" rel="noopener noreferrer">Page image: ${esc(book.scanHolder || 'the library')}</a>`)
  $('.br-from').innerHTML = parts.join(' ')
}

// ---- nearer, and the contents

function near(e) {
  if (now.mode === 'text') return
  const on = el.classList.toggle('near')
  if (!on) return el.querySelectorAll('.br-sheet img').forEach((i) => (i.style.transformOrigin = ''))
  const box = e.target.closest('.br-page'), img = box.querySelector('img')
  el.querySelectorAll('.br-page').forEach((p) => p.classList.toggle('chosen', p === box))
  drift(e)
  const leaf = now.leaf + (box.classList.contains('second') ? 1 : 0), url = pictureOf(now.item, leaf, 2200)
  const big = expect(url)
  big.onload = () => now && img.dataset.url?.includes(`/leaf${leaf}_`) && (img.src = url)
}
function drift(e) {
  const box = $('.br-page.chosen') || $('.br-page'), r = box.getBoundingClientRect()
  const at = (v, a, b) => (100 * min(1, max(0, (v - a) / (b - a)))).toFixed(1) + '%'
  box.querySelector('img').style.transformOrigin = at(e.clientX, r.left, r.right) + ' ' + at(e.clientY, r.top, r.bottom)
}
function contents(on = $('.br-contents').hidden) {
  const nav = $('.br-contents')
  if (!now.text || now.text.contents.length < 2) on = false
  nav.hidden = !on
  if (!on) return el.focus({ preventScroll: true })
  const here = now.text.contents.findLastIndex(([, p]) => p <= now.i)
  nav.innerHTML = '<ol>' + now.text.contents.map(([title, p], k) => `<li><button data-page="${p}"${k === here ? ' aria-current="true"' : ''}><span>${esc(title)}</span><i>${p + 1}</i></button></li>`).join('') + '</ol>'
  const at = nav.querySelector('[aria-current]') || nav.querySelector('button')
  at?.focus({ preventScroll: true })
  at?.scrollIntoView({ block: 'center' })
}
const deeds = {
  back: () => turn(-1),
  next: () => turn(1),
  contents: () => contents(),
  mode() {
    if (!now.open) return
    const list = ways()
    now.mode = list[(list.indexOf(now.mode) + 1) % list.length]
    draw()
  },
  close,
}

// ---- opening and closing

// `at` is a page of the text to open it at.
export async function read(book, { at = null, then = null } = {}) {
  if (!el) build()
  if (now) close()
  back = document.activeElement
  G.keys?.clear()
  G.mode = 'book'
  const about = texts[book.id] || null, item = itemOf(book)
  const me = (now = { book, item, about, text: null, leaves: null, i: 0, leaf: 0, mode: item ? 'page' : 'text', open: false, then })
  document.body.classList.add('reading')
  el.hidden = false
  $('#br-title').textContent = book.title
  $('.br-by').textContent = [book.author, [book.place, book.year].filter(Boolean).join(', ')].filter(Boolean).join(' · ')
  $('.br-contents').hidden = true
  $('.br-words').innerHTML = ''
  for (const img of el.querySelectorAll('img')) img.removeAttribute('src'), (img.dataset.url = '')
  $('.br-page').classList.add('coming')
  $('.br-wait').textContent = 'Opening the book'
  el.focus({ preventScroll: true })
  if (item) leavesOf(item).then((n) => { if (now === me && n) (me.leaves = n), draw() })
  if (book.text) me.text = { pages: 1, contents: [], leaf: null, page: async () => book.text }
  else if (about) me.text = await textOf(book.id).catch(() => null)
  if (now !== me) return
  if (!me.text && !item) {
    $('.br-page').classList.remove('coming')
    $('.br-words').innerHTML = '<p class="br-none">This book could not be fetched.</p>'
    el.dataset.mode = 'text'
    return credits()
  }
  const was = places.read()?.[book.id]
  me.mode = was?.mode || ''
  const title = me.text?.leaf ? me.text.leaf.findIndex((k) => k >= 0) : 0
  if (at !== null && me.text) me.i = at
  else if (was) (me.i = min(was.i, (me.text?.pages || 1) - 1)), (me.leaf = was.leaf)
  // A new book opens at its title page.
  else if (me.text) me.i = await opening(me.text, max(0, title))
  if (now !== me) return
  if (me.text?.leaf && (at !== null || !was || me.mode !== 'page')) me.leaf = leafAt(me.i)
  me.open = true
  draw()
}
async function opening(text, from) {
  for (let i = from; i < min(text.pages, from + 12); i++) {
    const lines = await text.page(i).catch(() => [])
    if (lines.some((s) => s[0] === 't' && s.length > 12)) return i
  }
  return from
}
export function close() {
  if (!now) return
  const { then } = now
  now = null
  el.hidden = true
  el.classList.remove('near')
  document.body.classList.remove('reading')
  for (const img of el.querySelectorAll('img')) img.removeAttribute('src')
  if (G.mode === 'book') G.mode = ''
  G.keys?.clear()
  if (back?.isConnected) back.focus?.({ preventScroll: true })
  then?.()
}

// The book has the keys to itself while it is open.
addEventListener('keydown', (e) => {
  if (!now || e.ctrlKey || e.metaKey || e.altKey) return
  const { code } = e, open = !$('.br-contents').hidden
  if (code === 'Tab') return hold(e)
  e.stopImmediatePropagation()
  if (open && (code === 'ArrowDown' || code === 'ArrowUp')) {
    e.preventDefault()
    const all = [...$('.br-contents').querySelectorAll('button')], at = all.indexOf(document.activeElement)
    return all[max(0, min(all.length - 1, at + (code === 'ArrowDown' ? 1 : -1)))]?.focus()
  }
  if ((code === 'Enter' || code === 'Space') && e.target.closest?.('button, a')) return
  if (code === 'Escape') return open ? contents(false) : close()
  if (e.repeat && !/Arrow|Page/.test(code)) return
  const box = $('.br-words'), more = box.scrollTop + box.clientHeight < box.scrollHeight - 4
  const read = now.mode !== 'page'
  const to = {
    ArrowRight: () => turn(1), ArrowLeft: () => turn(-1), PageDown: () => turn(1), PageUp: () => turn(-1),
    // Down goes on through the words, and then over the leaf.
    ArrowDown: () => (read && more ? box.scrollBy(0, 60) : e.repeat || turn(1)),
    ArrowUp: () => (read && box.scrollTop > 4 ? box.scrollBy(0, -60) : e.repeat || turn(-1)),
    Space: () => (read && more ? box.scrollBy(0, box.clientHeight * 0.85) : turn(1)),
    Home: () => now.text && go(0), End: () => now.text && go(now.text.pages - 1),
    KeyC: () => contents(), KeyT: deeds.mode, KeyF: () => turn(1),
  }[code]
  if (!to) return
  e.preventDefault()
  to()
}, true)
addEventListener('keyup', (e) => now && e.stopImmediatePropagation(), true)
// Tab goes round within the book.
function hold(e) {
  const all = [...el.querySelectorAll('button, a, article')].filter((b) => b.offsetParent), at = all.indexOf(document.activeElement)
  e.preventDefault()
  e.stopImmediatePropagation()
  all[(at + (e.shiftKey ? all.length - 1 : 1)) % all.length]?.focus()
}
// For the checks.
export const state = () => now && { id: now.book.id, mode: now.mode, i: now.i, leaf: now.leaf, leaves: now.leaves, pages: now.text?.pages ?? null, contents: !$('.br-contents').hidden }
