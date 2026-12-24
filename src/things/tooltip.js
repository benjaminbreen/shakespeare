// The note that says what lies under the pointer. It is drawn in the manner
// of the game's own prompts: a line of text over the street, no panel.
// Pointing shows it. A click keeps it open so its link can be followed.
import { pick, prune } from './labels.js'
import { S } from '../settings.js'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

export function tooltips({ canvas, ray, depth, blocked }) {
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
    shown = null,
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
  function place() {
    const w = tip.offsetWidth,
      h = tip.offsetHeight
    const left = x + 22 + w > innerWidth - 8 ? x - 18 - w : x + 22
    tip.style.left = Math.max(8, left) + 'px'
    // The note goes below the pointer unless it would then reach the
    // prompt near the foot of the screen.
    const top = y + 18 + h > innerHeight * 0.8 ? y - h - 16 : y + 18
    tip.style.top = Math.max(8, Math.min(innerHeight - h - 8, top)) + 'px'
  }
  function show(found) {
    const thing = found?.thing || null
    if (thing === shown) {
      if (thing && !held) place()
      return
    }
    shown = thing
    if (!thing) {
      tip.classList.remove('on', 'held')
      tip.hidden = true
      held = false
      return
    }
    const full = S.interface.labels === 'full'
    tip.innerHTML =
      (thing.kind ? `<small>${esc(thing.kind)}</small>` : '') +
      `<b>${esc(thing.name)}</b>` +
      (thing.also ? `<i>${esc(thing.also)}</i>` : '') +
      (full && thing.by ? `<span>${esc(thing.by)}</span>` : '') +
      (full && thing.note ? `<p>${esc(thing.note)}</p>` : '') +
      (full && thing.link
        ? `<a href="${esc(thing.link)}" target="_blank" rel="noopener noreferrer">${esc(thing.linkText || 'Source')}</a><em>Click to keep this open</em>`
        : '')
    tip.hidden = false
    place()
    // Start the fade on the next frame, after the note has a place.
    requestAnimationFrame(() => tip.classList.add('on'))
  }
  function release() {
    held = false
    tip.classList.remove('held')
    stale = true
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
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && held) {
      release()
      show(null)
    }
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
      if (S.interface.labels === 'off' || blocked()) {
        if (shown) {
          held = false
          show(null)
        }
        return
      }
      if (held) return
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
      if (S.interface.labels === 'off') return false
      if (held) {
        release()
        show(null)
        return true
      }
      if (e?.pointerType === 'touch') {
        x = e.clientX
        y = e.clientY
        show(find(x, y, true))
      }
      if (!shown) return false
      held = true
      tip.classList.add('held')
      return true
    },
    // For playtests: what is under a point of the window, and what is on show.
    at: (px, py) => find(px, py, true)?.thing || null,
    shown: () => shown,
    held: () => held,
  }
}
