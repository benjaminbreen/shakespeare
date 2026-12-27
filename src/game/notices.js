// One place for passing messages, and one message at a time.
//
//   say('Sundown')                     what has just happened, in words
//   say('First person', { now: true }) the answer to a key: shown at once
//   find({ mark, title, small, rank }) something new in the Notebook. `stay` is
//                                      how many seconds, when it matters
//
// A message waits for the one before it and stays long enough to be read.
// The search and the theft keep their own lines (src/game/trouble.js,
// src/play/thief.js); while one of those stands, the rest wait behind it.
import { G, $, min, max } from './session.js'

const waiting = []
let now = null,
  up = 0,
  gap = 0,
  drawn = null,
  flown = false

// The most that wait, and how long a find takes to reach the Notebook.
const queueFor = 3,
  flight = 0.75
const words = (n) => n.text || n.title
// Seconds a message stays, by how long it takes to read.
const reading = (n) => n.stay || min(4.6, max(2.1, 1.25 + 0.045 * words(n).length))
const same = (a, b) => a && words(a) === words(b) && a.small === b.small

function show(n, atOnce) {
  n.mode = G.mode
  if (same(now, n)) {
    up = min(up, 0.2)
    return
  }
  if (atOnce && !now?.title) {
    now = n
    up = gap = 0
    return draw(n)
  }
  if (waiting.some((q) => same(q, n))) return
  // A find is never dropped. The oldest of the plain ones is.
  if (waiting.length >= queueFor) {
    const old = waiting.findIndex((q) => !q.title)
    if (old < 0 && !n.title) return
    if (old >= 0) waiting.splice(old, 1)
  }
  waiting.push(n)
  if (!now && !gap) next()
}
export function say(text, { now: atOnce = false } = {}) {
  if (text) show({ text }, atOnce)
}
export function find(n) {
  show(n)
}

function next() {
  now = waiting.shift() || null
  up = 0
  flown = false
  draw(now)
}

// What is in the slot: a message, or a line the search or the theft holds up.
function draw(n) {
  const el = $('toast')
  if (n === drawn) return
  drawn = n
  if (!n) return el.classList.remove('on')
  el.classList.remove('go')
  el.style.transform = ''
  el.classList.toggle('danger', !!n.danger)
  el.dataset.rank = n.rank || ''
  el.classList.toggle('opens', !!n.open)
  el.onclick = n.open || null
  if (n.title) {
    const part = (tag, s) => Object.assign(document.createElement(tag), { textContent: s })
    el.replaceChildren(...[n.mark && part('b', n.mark), part('span', n.title), n.small && part('small', n.small)].filter(Boolean))
  } else el.textContent = n.text
  el.classList.add('on')
}

// A find goes to the Notebook, wherever that stands on the screen.
function fly() {
  flown = true
  const el = $('toast')
  const book = [...document.querySelectorAll('#streetNotes, [data-code=KeyL]')].map((b) => b.getClientRects()[0]).find(Boolean)
  if (book && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const from = el.getBoundingClientRect()
    el.style.transform = `translate(${(book.left + book.width / 2 - from.left - from.width / 2).toFixed(0)}px,${(book.top + book.height / 2 - from.top - from.height / 2).toFixed(0)}px) scale(.3)`
  }
  el.classList.add('go')
}

// Each frame. `standing` is a line somebody else is holding up, or null.
export function notices(dt, standing) {
  // Nothing passes while he looks or listens, and a panel keeps back all
  // but its own.
  if (G.sense) return
  if (standing && !G.mode) return draw(standing)
  if (now && G.mode && now.mode !== G.mode) return draw(null)
  if (now) {
    draw(now)
    up += dt
    const time = now.title ? 2.2 : reading(now)
    // With others waiting it gives way a little sooner.
    if (up < (waiting.length ? time * 0.72 : time)) return
    if (now.title && !flown) return fly()
    if (now.title && up < time + flight) return
    now = null
    gap = 0.28
    return draw(null)
  }
  draw(null)
  if (gap > 0) gap -= dt
  else if (waiting.length && !(G.mode && waiting[0].mode !== G.mode)) next()
}

// Whether a message is up. What people say in the street and the name of a key
// wait until it has gone.
export const telling = () => !!now && drawn === now

// For the checks.
export const noticeState = () => ({ now: now && words(now), waiting: waiting.map(words), shown: drawn && words(drawn) })
