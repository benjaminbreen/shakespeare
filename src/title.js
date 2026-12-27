// The first screen, and the pause screen: the game's name over the live
// street, and a short list of what to do. It is written in the manner of
// the title and the prompt at the foot of the screen: cream type with a
// soft shadow, gold for what is chosen, and no panel behind it.
//
// The game gives it a host:
//   save            the save from src/world/save.js
//   describe(entry) one line for a save or for the game in play, such as
//                   'Cheapside · 3 Oct · 14:20'. entry has place and minutes.
//   playing()       is there a game to go back to
//   flush()         write the game in play to the save now
//   resume()        the player goes back to the street
//   reload()        start the page again after a load or a new game
//   settings()      open the settings menu
//   ready()         is the street built yet. Settings wait until it is.
// While it is open it takes the keyboard. The host hides its own prompts
// and stops Will from walking by asking active().
import css from './title.css?raw'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

export function title(host) {
  const { save } = host
  const build = document.querySelector('meta[name="game-build"]')?.content || 'Development version'
  // The game's own prompts are hidden while it is open.
  const hide = document.createElement('style')
  hide.textContent = 'body[data-title] :is(#hud,#wash,#thingNote){visibility:hidden}'
  document.head.append(hide)
  // It keeps its markup in a shadow root, as the writing desk and the Rose
  // do, so its styles and the game's never meet.
  const box = document.createElement('div')
  box.id = 'title'
  box.hidden = true
  box.setAttribute('role', 'dialog')
  box.setAttribute('aria-label', 'Shakespeare in Trouble')
  document.body.append(box)
  const root = box.attachShadow({ mode: 'open' })
  const sheet = '<style>' + css + '</style>'

  // view: main or saves. asked: a choice waiting for a second press.
  let view = 'main',
    asked = '',
    message = '',
    first = true,
    naming = false

  const playing = () => host.playing()
  const when = (iso) => {
    const d = new Date(iso)
    return Number.isNaN(+d) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  }
  const choice = (act, label, note = '', more = '') =>
    `<button type="button" data-act="${act}"${more}><b>${label}</b>${note ? `<small>${esc(note)}</small>` : ''}</button>`

  function main() {
    const live = playing()
    const here = live ? host.describe(save.meta()) : ''
    return (
      `<h1>Shakespeare <i>in Trouble</i></h1><p class="date">London &nbsp;·&nbsp; October 1593</p><nav>` +
      (live ? choice('resume', first ? 'Continue' : 'Return to the street', here) : '') +
      choice(
        'new',
        asked === 'new' ? 'Begin again?' : live ? 'New game' : 'Begin',
        asked === 'new' ? 'The game in play is kept under Saved games.' : '',
      ) +
      choice('saves', 'Saved games', save.kept().length ? String(save.kept().length) : '') +
      choice('settings', 'Settings', '', host.ready?.() === false ? ' disabled' : '') +
      `</nav><p class="build">${esc(build)}</p>`
    )
  }

  function saves() {
    const list = save
      .kept()
      .slice()
      .sort((a, b) => (a.saved < b.saved ? 1 : -1))
    const rows = list
      .map((e) => {
        const sure = asked === 'forget:' + e.id
        return `<li><span><b>${esc(e.name)}</b><small>${esc([host.describe(e), when(e.saved)].filter(Boolean).join(' · '))}</small></span>
        <button type="button" data-act="load:${esc(e.id)}">Load</button>
        <button type="button" data-act="forget:${esc(e.id)}">${sure ? 'Forget it?' : 'Forget'}</button></li>`
      })
      .join('')
    const keep = naming
      ? `<form data-form="keep"><input name="name" maxlength="80" aria-label="A name for this save" value="${esc(host.describe(save.meta() || {}))}"><button type="submit">Keep</button></form>`
      : playing()
        ? choice('keep', 'Keep this game', 'A copy to come back to.')
        : ''
    return (
      `<h2>Saved games</h2>` +
      (save.lasting ? '' : `<p class="warn">This browser is not keeping saves. Save to a file before closing the page.</p>`) +
      `<nav>${keep}</nav>` +
      (rows ? `<ul>${rows}</ul>` : `<p class="none">Nothing kept yet.</p>`) +
      `<nav class="foot">` +
      (playing() ? choice('file', 'Save to a file') : '') +
      choice('open', 'Open a file') +
      choice('back', 'Back') +
      `</nav><input type="file" accept=".json,application/json" hidden>`
    )
  }

  function draw(focus) {
    box.dataset.view = view
    root.innerHTML = `${sheet}<div class="col">${view === 'saves' ? saves() : main()}<p class="said" aria-live="polite">${esc(message)}</p></div>`
    const target =
      (focus && root.querySelector(`[data-act="${CSS.escape(focus)}"]`)) ||
      root.querySelector('input[name=name]') ||
      root.querySelector('button')
    target?.focus({ preventScroll: true })
    if (target?.select) target.select()
  }
  const show = (next, text = '') => {
    view = next
    asked = ''
    naming = false
    message = text
    draw()
  }

  function download(text, name) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  function act(what) {
    const [name, id] = what.split(':')
    // A choice that cannot be undone from here is asked twice.
    const twice = (key) => {
      if (asked === key) return true
      asked = key
      message = ''
      draw(what)
      return false
    }
    if (name === 'resume') return close()
    if (name === 'settings') {
      close(true)
      return host.settings()
    }
    if (name === 'saves') return show('saves')
    if (name === 'back') return show('main')
    if (name === 'new') {
      // A first visit has nothing to clear: the street is already a new game.
      if (!playing()) return close()
      if (!twice('new')) return
      host.flush()
      if (save.begin()) return host.reload()
      return show('main', 'The new game could not be started.')
    }
    if (name === 'keep') {
      naming = true
      asked = ''
      return draw()
    }
    if (name === 'load') {
      host.flush()
      if (save.load(id)) return host.reload()
      return show('saves', 'That save could not be loaded. The game in play is unchanged.')
    }
    if (name === 'forget') {
      if (!twice('forget:' + id)) return
      save.forget(id)
      return show('saves', 'Forgotten.')
    }
    if (name === 'file') {
      host.flush()
      const stamp = host.describe(save.meta() || {}).replace(/[^\w ]+/g, '').replace(/\s+/g, ' ').trim()
      download(save.pack(), 'Shakespeare in Trouble' + (stamp ? ' - ' + stamp : '') + '.json')
      return show('saves', 'Saved to a file.')
    }
    if (name === 'open') return root.querySelector('input[type=file]').click()
  }

  root.addEventListener('click', (e) => {
    const button = e.target.closest('[data-act]')
    if (button) act(button.dataset.act)
  })
  root.addEventListener('submit', (e) => {
    e.preventDefault()
    host.flush()
    const name = new FormData(e.target).get('name')
    show('saves', save.keep(String(name || '').trim() || 'Saved game') ? 'Kept.' : 'There was no room to keep it.')
  })
  root.addEventListener('change', async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    let id = null
    if (file.size < 33554432) id = save.unpack(await file.text(), file.name.replace(/\.json$/i, ''))
    show('saves', id ? 'Added to the list. Load it to play.' : 'That file is not a saved game.')
  })

  // The overlay takes every key while it is open, so the street beneath
  // does not move. Arrow keys step through the choices.
  function key(e) {
    if (box.hidden) return
    e.stopImmediatePropagation()
    const typing = e.composedPath()[0] instanceof HTMLInputElement
    if (e.code === 'Escape') {
      e.preventDefault()
      if (naming || asked) return show(view)
      if (view !== 'main') return show('main')
      if (playing()) close()
      return
    }
    if (typing) return
    const step = e.code === 'ArrowDown' || e.code === 'KeyS' ? 1 : e.code === 'ArrowUp' || e.code === 'KeyW' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const all = [...root.querySelectorAll('button:not([hidden]):not([disabled]), input[name=name]')]
    const at = all.indexOf(root.activeElement)
    all[(at + step + all.length) % all.length]?.focus({ preventScroll: true })
  }
  const swallow = (e) => {
    if (!box.hidden) e.stopImmediatePropagation()
  }
  window.addEventListener('keydown', key, true)
  window.addEventListener('keyup', swallow, true)

  function open(next = 'main') {
    box.hidden = false
    document.body.dataset.title = '1'
    show(next)
  }
  function close(quiet) {
    if (box.hidden) return
    box.hidden = true
    delete document.body.dataset.title
    first = false
    if (!quiet) host.resume()
  }
  // The street behind is built.
  const settle = () => root.querySelector('[data-act=settings]')?.removeAttribute('disabled')
  return { open, close, settle, active: () => !box.hidden }
}
