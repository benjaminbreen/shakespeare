// The note that says what lies under the pointer. It is drawn in the manner
// of the game's own prompts: a line of text over the street, no panel.
//
// Pointing shows it. A click keeps it open, and then it stands beside the
// thing itself, joined to it by a thin line, with whatever Will could do
// about it underneath (src/hands). A number or a click chooses, E takes the
// first, and walking off or a click elsewhere puts it away. A thing he can
// do nothing about keeps its note, so that its link can be followed.
import { pick, prune } from './labels.js'
import { S } from '../settings.js'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const none = () => null

export function tooltips({ canvas, ray, depth, blocked, verbs = none, run = none, where = none, learned = () => true, leaves = () => false }) {
  const tip = document.createElement('aside')
  tip.id = 'tip'
  tip.hidden = true
  tip.setAttribute('role', 'status')
  document.body.append(tip)
  let x = 0,
    y = 0,
    over = false,
    touched = false,
    stale = true,
    checked = 0,
    tidied = 0,
    asked = 0,
    shown = null,
    // The mark the note is about, and what can be done with it.
    about = null,
    can = null,
    held = false
  const find = (px, py, sync = false) => {
    const r = ray(px, py)
    if (!r) return null
    // Read the depth of the picture only when something could be there.
    if (!pick(r.origin, r.direction, null)) return null
    const d = depth(px, py, sync)
    if (d === undefined) return undefined
    return pick(r.origin, r.direction, d)
  }
  // The foot of the window belongs to the game's prompts.
  const floor = () => innerHeight * 0.8
  function place() {
    const w = tip.offsetWidth,
      h = tip.offsetHeight
    const left = x + 22 + w > innerWidth - 8 ? x - 18 - w : x + 22
    tip.style.left = Math.max(8, left) + 'px'
    // The note goes below the pointer unless it would then reach the
    // prompt near the foot of the screen.
    const top = y + 18 + h > floor() ? y - h - 16 : y + 18
    tip.style.top = Math.max(8, Math.min(innerHeight - h - 8, top)) + 'px'
  }
  // Beside the thing, on whichever side has room, and joined to it.
  function stand() {
    const at = about && where(about)
    if (!at) return false
    const w = tip.offsetWidth,
      h = tip.offsetHeight,
      gap = Math.min(at.r, innerWidth * 0.2) + (innerWidth < 700 ? 16 : 30)
    const flip = at.x + gap + w > innerWidth - 10 && at.x - gap - w > 10
    const left = Math.max(10, Math.min(innerWidth - w - 10, flip ? at.x - gap - w : at.x + gap))
    // With no room at either side it goes above, or below if it must.
    const narrow = at.x + gap + w > innerWidth - 10 && !flip
    const over = at.y - at.r - h - 14
    const top = Math.max(10, Math.min(floor() - h, !narrow ? at.y - h * 0.36 : over > 90 ? over : at.y + at.r + 14))
    tip.style.left = left.toFixed(1) + 'px'
    tip.style.top = top.toFixed(1) + 'px'
    tip.classList.toggle('flip', flip)
    const edge = flip ? at.x - at.r * 0.86 - (left + w) : left - (at.x + at.r * 0.86)
    const down = at.y - top
    const joined = !narrow && edge > 6 && down > 0 && down < h
    tip.style.setProperty('--lead', (joined ? edge : 0).toFixed(1) + 'px')
    tip.style.setProperty('--at', down.toFixed(1) + 'px')
    return at.x > -60 && at.x < innerWidth + 60 && at.y > -60 && at.y < innerHeight + 60
  }
  const same = (a, b) => !!a && !!b && (a === b || (a.body ? a.body === b.body : a.who ? a.who === b.who : a.door ? a.door === b.door : a.thing === b.thing && Math.hypot(a.x - b.x, a.z - b.z) < 0.6))
  const words = (v) => (v ? v.line + '|' + v.list.map((q) => q.label + (q.note || '')).join('|') : '')

  function draw(fresh = true) {
    const thing = about.thing, full = S.interface.labels === 'full'
    const list = held ? can?.list || [] : []
    tip.innerHTML =
      (thing.kind ? `<small>${esc(thing.kind)}</small>` : '') +
      `<b>${esc(thing.name)}</b>` +
      (thing.also ? `<i>${esc(thing.also)}</i>` : '') +
      (full && thing.by ? `<span>${esc(thing.by)}</span>` : '') +
      (held && can?.line ? `<p>${esc(can.line)}</p>` : '') +
      (full && thing.note && !(held && can?.line) ? `<p>${esc(thing.note)}</p>` : '') +
      (list.length
        ? '<ol>' + list.map((v, i) => `<li style="--i:${i}"><button type="button" data-i="${i}"><kbd>${i + 1}</kbd>${esc(v.label)}${v.note ? `<i>${esc(v.note)}</i>` : ''}</button></li>`).join('') + '</ol>'
        : '') +
      (full && thing.link
        ? `<a href="${esc(thing.link)}" target="_blank" rel="noopener noreferrer">${esc(thing.linkText || 'Source')}</a>`
        : '') +
      (held ? '' : can && !learned() ? '<em>Click for what he could do</em>' : full && thing.link ? '<em>Click to keep this open</em>' : '')
    tip.classList.toggle('held', held)
    tip.classList.toggle('asks', !!list.length)
    tip.classList.toggle('settled', !fresh)
  }
  function away() {
    shown = about = can = null
    held = false
    stale = true
    canvas.classList.remove('can')
    tip.classList.remove('on', 'held', 'asks', 'flip')
    tip.hidden = true
  }
  function show(found) {
    const thing = found?.thing || null
    if (!thing) {
      if (shown || !tip.hidden) away()
      return
    }
    const was = can
    if (thing === shown && !held) {
      about = found.m || found
      place()
      return
    }
    shown = thing
    about = found.m || found
    can = verbs(about)
    canvas.classList.toggle('can', !!can)
    if (was && !can) tip.classList.remove('asks')
    draw()
    tip.hidden = false
    place()
    // Start the fade on the next frame, after the note has a place.
    requestAnimationFrame(() => shown && tip.classList.add('on'))
  }
  // Keep it, and ask.
  function open(m, now = null) {
    about = m
    shown = m.thing
    can = now || verbs(m)
    held = true
    asked = performance.now()
    canvas.classList.remove('can')
    draw()
    tip.hidden = false
    // He may be asked about something with no place in the window.
    if (!stand()) place()
    requestAnimationFrame(() => shown && tip.classList.add('on'))
    return true
  }
  function choose(i) {
    const verb = can?.list[i], m = about
    if (!verb) return false
    away()
    // Nothing more is said until the pointer moves.
    over = false
    run(m, verb)
    return true
  }
  canvas.addEventListener('pointermove', (e) => {
    touched = e.pointerType === 'touch'
    if (touched) return
    x = e.clientX
    y = e.clientY
    over = true
    stale = true
  })
  canvas.addEventListener('pointerleave', () => {
    over = false
    if (!held) show(null)
  })
  tip.addEventListener('click', (e) => {
    const b = e.target.closest?.('button')
    if (!b) return
    b.blur()
    choose(+b.dataset.i)
  })
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && held && !can) away()
  })
  return {
    // Called every frame. The street moves under a still pointer, so look
    // again a few times a second even when the pointer has not moved.
    update(now, dragging) {
      // Streets far behind are taken down as Will walks. Forget what was in them.
      if (now - tidied > 20) {
        tidied = now
        prune()
      }
      if ((S.interface.labels === 'off' && !held) || blocked()) {
        if (shown) away()
        return
      }
      if (held) {
        if (!can) return
        // What he could do changes as people come and go.
        if (performance.now() - asked > 500) {
          asked = performance.now()
          const next = verbs(about)
          if (!next) return away()
          const changed = words(next) !== words(can)
          can = next
          if (changed) draw(false)
        }
        if (leaves() || !stand()) away()
        return
      }
      if (dragging || !over) {
        if (shown && !touched) show(null)
        return
      }
      if (now - checked < (stale ? 0.07 : 0.22)) return
      const found = find(x, y)
      if (found === undefined) return
      checked = now
      stale = false
      show(found)
    },
    // A short click or tap on the street. True when the note took it.
    click(e) {
      if (S.interface.labels === 'off') {
        if (held) away()
        return false
      }
      const was = held && about
      if (e) {
        x = e.clientX
        y = e.clientY
        // Something else may have been clicked while one note was open, or
        // before the pointer had been still long enough for a note.
        if (held || stale || !shown || e.pointerType === 'touch') {
          const found = find(x, y, true)
          if (held) away()
          if (!found || same(found.m, was)) return !!was
          show(found)
        }
      } else if (held) {
        away()
        return true
      }
      if (!shown) return false
      return open(about)
    },
    open,
    // The keys, while it is asking. True when it took one.
    key(code) {
      if (!held || !can) return false
      if (code === 'Escape') away()
      else if (code === 'KeyE' || code === 'Enter') return choose(0)
      else {
        const n = /^(?:Digit|Numpad)([1-9])$/.exec(code)
        return !!n && choose(+n[1] - 1)
      }
      return true
    },
    // The mark it is asking about, or null.
    asking: () => (held && can ? about : null),
    // For playtests: what is under a point of the window, and what is on show.
    at: (px, py) => find(px, py, true)?.thing || null,
    shown: () => shown,
    held: () => held,
  }
}
