// What the button's two modes put on the screen: the words under the
// picture, the choices, and the slip that goes to the Book. Everything of
// the game's own interface is faded out while they are up.
import './ideas.css'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// Each word comes in after the last.
const words = (s, from = 0, gap = 0.045) => s.split(' ').map((w, i) => `<span style="--n:${(from + i * gap).toFixed(3)}s">${esc(w)}</span>`).join(' ')

export function ideasView({ press, choose }) {
  const el = document.createElement('section')
  el.id = 'muse'
  el.hidden = true
  el.setAttribute('aria-label', 'What Will notices')
  el.innerHTML = `
  <div class="m-body">
    <p class="m-top"><span class="m-who"></span><span class="m-rank"></span></p>
    <div class="m-words" aria-live="polite"></div>
    <div class="m-like" role="group" hidden></div>
    <p class="m-ticks"></p>
    <i class="m-hold"></i>
  </div>
  <p class="m-keys"></p>`
  const label = document.createElement('button')
  label.id = 'notice'
  label.hidden = true
  label.innerHTML = '<kbd>F</kbd><span></span>'
  const slip = document.createElement('div')
  slip.id = 'slip'
  slip.hidden = true
  document.getElementById('hud').append(label)
  document.body.append(el, slip)
  const q = (s) => el.querySelector(s)
  const who = q('.m-who'), text = q('.m-words'), like = q('.m-like'), rank = q('.m-rank'), hold = q('.m-hold'), keys = q('.m-keys'), ticks = q('.m-ticks')
  label.onclick = (e) => {
    e.currentTarget.blur()
    press()
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (b?.dataset.n) return choose(+b.dataset.n)
    if (b?.dataset.key) return press(b.dataset.key)
    press()
  })
  let fade = 0, shownText = '', shownAt = '', shownTitle = ''
  const standing = (r) => {
    rank.innerHTML = r ? `<b>${r.mark}</b>${r.name}` : ''
    el.dataset.rank = r?.key || ''
    rank.classList.remove('new')
    void rank.offsetWidth
    if (r) rank.classList.add('new')
  }
  const hint = (list) => (keys.innerHTML = list.map(([k, s, code]) => `<button data-key="${code}"><kbd>${k}</kbd>${s}</button>`).join(''))
  function open(mode) {
    clearTimeout(fade)
    el.hidden = false
    el.dataset.mode = mode
    el.classList.remove('off')
    document.body.classList.add('musing')
    document.body.dataset.sense = mode
    like.hidden = true
    who.textContent = text.innerHTML = ticks.innerHTML = ''
    hold.style.transform = 'scaleX(0)'
    label.hidden = true
  }
  return {
    el,
    // Beside the thing itself: what the button would do. at is in the
    // window's own fractions, or null.
    offer(what, at) {
      if (!what || !at) {
        if (!label.hidden) label.hidden = true
        shownText = ''
        return
      }
      if (shownText !== what.text) {
        shownText = what.text
        label.lastElementChild.textContent = what.text
        label.dataset.kind = what.shy ? 'shy' : what.kind
      }
      if (label.hidden) label.hidden = false
      const to = `translate(-50%,-100%) translate(${(at.x * innerWidth).toFixed(1)}px,${(at.y * innerHeight).toFixed(1)}px)`
      if (to !== shownAt) label.style.transform = shownAt = to
    },
    look({ title, thought, rank: r }) {
      open('look')
      who.textContent = title
      text.innerHTML = `<p class="m-first">${words(thought, 0.45)}</p>`
      standing(r)
      hint([['F', 'Look closer', 'KeyF'], ['Esc', 'Leave', 'Escape']])
    },
    hold(k) {
      hold.style.transform = `scaleX(${k.toFixed(3)})`
    },
    detail(see, r) {
      hold.style.transform = 'scaleX(0)'
      text.innerHTML = `<p class="m-see">${words(see, 0.1)}</p>`
      standing(r)
    },
    ask(question, list) {
      like.innerHTML = `<span>${esc(question)}</span>` + list.map((c, i) => `<button data-n="${i}" style="--n:${i * 0.09}s"${c.spent ? ' disabled' : ''}><kbd>${i + 1}</kbd>${esc(c.label)}</button>`).join('')
      like.hidden = false
      hint([['1 2 3', 'Choose', 'KeyF'], ['Esc', 'Leave', 'Escape']])
    },
    point(n) {
      like.querySelectorAll('button').forEach((b, i) => b.classList.toggle('at', i === n))
    },
    line(n, line, from, r) {
      like.querySelectorAll('button').forEach((b, i) => b.classList.toggle('gone', i !== n))
      like.hidden = true
      text.innerHTML = r.key === 'special'
        ? `<blockquote class="m-line">${words('“' + line + '”', 0.15, 0.07)}</blockquote><p class="m-from">${esc(from)}</p>`
        : `<p class="m-see">${words(line, 0.1)}</p>`
      standing(r)
      hint([['F', 'Keep it', 'KeyF']])
    },
    // Two people talking. `kept` marks the line he has hold of.
    talk({ title, first = 9 }) {
      open('listen')
      who.textContent = shownTitle = ''
      standing(null)
      hint([['F', first < 3 ? 'Keep a line when it is a good one' : 'Keep this line', 'KeyF'], ['Esc', 'Leave', 'Escape']])
    },
    said({ name, line, meaning, before, n, of, kept }) {
      who.textContent = shownTitle = name
      text.innerHTML = (before ? `<p class="m-before${before.kept ? ' kept' : ''}">${esc(before.line)}</p>` : '') + `<p class="m-said">${words(line, 0, 0.03)}</p>` + (meaning ? `<p class="m-from">${esc(meaning)}</p>` : '')
      this.ticks(n, of, kept)
    },
    ticks(n, of, kept = -1) {
      ticks.innerHTML = Array.from({ length: of }, (_, i) => `<i class="${i === kept ? 'kept' : i <= n ? 'past' : ''}"></i>`).join('')
    },
    keep(on, n, of, kept) {
      text.querySelector('.m-said')?.classList.toggle('kept', on)
      this.ticks(n, of, kept)
    },
    heard({ title, line, quoted, gloss, quote, from, rank: r }) {
      who.textContent = shownTitle = title
      ticks.innerHTML = ''
      text.innerHTML = quote
        ? `<p class="m-before kept">“${esc(line)}”</p><blockquote class="m-line">${words('“' + quote + '”', 0.9, 0.07)}</blockquote><p class="m-from">${esc(from)}</p>`
        : `<p class="m-said${quoted ? ' kept' : ''}">${quoted ? `“${esc(line)}”` : esc(line)}</p><p class="m-from">${esc(gloss)}</p>`
      standing(r)
      hint([['F', 'Go on', 'KeyF']])
    },
    // They look round: the words go, and he keeps still.
    trouble(s) {
      el.classList.toggle('trouble', !!s)
      who.textContent = s || shownTitle
    },
    leave(kept) {
      el.classList.add('off')
      el.classList.remove('trouble')
      document.body.classList.remove('musing')
      delete document.body.dataset.sense
      fade = setTimeout(() => (el.hidden = true), 420)
      if (kept) this.slip(kept)
    },
    // A panel has opened over the street.
    quiet() {
      if (slip.hidden) return
      clearTimeout(slip.timer)
      slip.hidden = true
    },
    // A slip with the title on it goes to the Book.
    slip({ title, rank: r, raised }) {
      slip.innerHTML = `<b>${r.mark}</b><span>${esc(title)}</span><small>${r.name}${raised ? ' · made better' : ''}</small>`
      slip.dataset.rank = r.key
      slip.hidden = false
      slip.classList.remove('go')
      slip.style.transform = ''
      const book = document.getElementById('streetNotes')?.getClientRects()[0] || [...document.querySelectorAll('[data-code=KeyL]')].map((b) => b.getClientRects()[0]).find(Boolean)
      const from = slip.getBoundingClientRect()
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
      clearTimeout(slip.timer)
      slip.timer = setTimeout(() => {
        if (book && !calm) slip.style.transform = `translate(calc(-50% + ${(book.left + book.width / 2 - from.left - from.width / 2).toFixed(0)}px),${(book.top + book.height / 2 - from.top - from.height / 2).toFixed(0)}px) scale(.3)`
        slip.classList.add('go')
        slip.timer = setTimeout(() => (slip.hidden = true), 750)
      }, 1900)
    },
    dispose() {
      el.remove()
      label.remove()
      slip.remove()
    },
  }
}
