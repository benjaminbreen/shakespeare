// The settings menu. One set of controls serves three themes, which differ
// in the stylesheet: an overlay in the manner of the game's own signs, a
// dark screen lit by one candle, and a sheet of paper filled in by hand.
// A page shows a name and a value for each setting and little else. The
// note about a setting appears only while the pointer or the focus is on it.
//
// Each control has a stable id built from its key (set-camera-fov,
// set-camera-fov-value for the number, set-camera-walls-swing for a choice,
// set-camera-invertY-on and -off) and a data-setting attribute, so a script
// or an agent can find and work it. The same values are open to code
// through window.gameSettings.
//
// Keys: Up and Down move between settings, Left and Right change one, and
// Page Up and Page Down change page.
import { S, settings } from './settings.js'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const idOf = (key) => 'set-' + key.replace('.', '-')
const digits = (item) => (item.step >= 1 ? 0 : item.step >= 0.1 ? 1 : 2)
function shown(item, value) {
  if (item.type === 'toggle') return value ? 'On' : 'Off'
  if (item.type === 'select') return item.options.find(([v]) => v === value)?.[1] ?? value
  return (+value).toFixed(digits(item)) + (item.unit || '')
}
const along = (item, value) => ((value - item.min) / (item.max - item.min)).toFixed(4)
// Presets describe the game's look, so the menus' own settings do not count.
const looks = () => settings.groups.filter((g) => g.id !== 'interface')
function matching() {
  const now = settings.values()
  for (const [name, preset] of Object.entries(settings.presets))
    if (looks().every((g) => g.items.every((i) => now[i.key] === (preset.values[i.key] ?? i.value)))) return name
  return ''
}
const icons = {
  camera: '<circle cx="12" cy="12" r="4.4"/><path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4"/>',
  figures: '<circle cx="12" cy="7.2" r="3.3"/><path d="M4.8 21c0-5 3-8.2 7.2-8.2s7.2 3.2 7.2 8.2"/>',
  motion: '<circle cx="7.6" cy="12" r="2.7"/><path d="M13 7.3c2.300 1.100 3.600 2.800 3.600 4.700s-1.300 3.600-3.600 4.700M16.900 4.400c3 1.700 4.600 4.300 4.600 7.600s-1.600 5.900-4.600 7.600"/>',
  look: '<path d="M4 8.2 12 4l8 4.2-8 4.2ZM4 8.2v7.6L12 20l8-4.2V8.2M12 12.4V20"/>',
  light:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.8M12 18.7v2.8M2.5 12h2.8M18.7 12h2.8M5.3 5.3l2 2M16.7 16.7l2 2M5.3 18.7l2-2M16.7 7.3l2-2"/>',
  picture: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 16.5 8 11.5l4 4 3-3 6 5"/>',
  interface: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.4"/><circle cx="8" cy="17" r="2.4"/>',
}
const icon = (id) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${icons[id] || ''}</svg>`

// A candle in a brass chamberstick, for the Candle theme.
export const candle = `<svg viewBox="0 0 220 460" aria-hidden="true">
  <defs>
    <radialGradient id="cdl-flame" cx="50%" cy="78%" r="76%" fx="50%" fy="88%">
      <stop offset="0" stop-color="#fffbe6"/><stop offset=".3" stop-color="#ffe29a"/>
      <stop offset=".64" stop-color="#ffa640"/><stop offset="1" stop-color="#e2591a" stop-opacity=".5"/>
    </radialGradient>
    <linearGradient id="cdl-wax" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff1c8"/><stop offset=".1" stop-color="#f4cd8e"/>
      <stop offset=".42" stop-color="#b67d45"/><stop offset="1" stop-color="#4a2c15"/>
    </linearGradient>
    <linearGradient id="cdl-round" x1="0" x2="1">
      <stop offset="0" stop-color="#160a04" stop-opacity=".62"/><stop offset=".32" stop-color="#160a04" stop-opacity="0"/>
      <stop offset=".6" stop-color="#160a04" stop-opacity=".04"/><stop offset="1" stop-color="#160a04" stop-opacity=".74"/>
    </linearGradient>
    <linearGradient id="cdl-brass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#c98f48"/><stop offset=".22" stop-color="#70461f"/><stop offset="1" stop-color="#1a0f07"/>
    </linearGradient>
    <radialGradient id="cdl-dish" cx="50%" cy="30%" r="60%">
      <stop offset="0" stop-color="#7a4d22"/><stop offset=".55" stop-color="#2c190b"/><stop offset="1" stop-color="#120a05"/>
    </radialGradient>
  </defs>
  <ellipse cx="110" cy="424" rx="96" ry="17" fill="#080402"/>
  <ellipse cx="110" cy="414" rx="94" ry="17" fill="url(#cdl-brass)"/>
  <ellipse cx="110" cy="410" rx="83" ry="12.5" fill="url(#cdl-dish)"/>
  <path d="M27 412a83 12.5 0 0 1 166 0" fill="none" stroke="#e7ac60" stroke-width="1.1" opacity=".75"/>
  <path d="M186 404q30 -3 27 12q-3 13 -24 9" fill="none" stroke="url(#cdl-brass)" stroke-width="6" stroke-linecap="round"/>
  <path d="M83 410 88 354h44l5 56q-27 7 -54 0Z" fill="url(#cdl-brass)"/>
  <path d="M83 410 88 354h44l5 56q-27 7 -54 0Z" fill="url(#cdl-round)"/>
  <ellipse cx="110" cy="354" rx="22.5" ry="4.6" fill="#dba25a"/>
  <path d="M92 354V168q0 -8 8 -9q10 -5 20 0q8 1 8 9V354q-18 5 -36 0Z" fill="url(#cdl-wax)"/>
  <path d="M92 354V168q0 -8 8 -9q10 -5 20 0q8 1 8 9V354q-18 5 -36 0Z" fill="url(#cdl-round)"/>
  <path d="M123.5 165q5.5 2 4.5 17q0 10 -3.2 10q-3 0 -2.3 -11Z" fill="#eec88e" opacity=".85"/>
  <ellipse cx="110" cy="161.5" rx="14.5" ry="3.4" fill="#fff4d2"/>
  <path d="M110 162q-1.6 -9 1.4 -17" fill="none" stroke="#2a1608" stroke-width="2.2" stroke-linecap="round"/>
  <g class="flame">
    <path class="outer" d="M110 44C96 78 90 106 95 126c4 17 26 17 30 0c5 -20 -1 -48 -15 -82Z" fill="url(#cdl-flame)"/>
    <path class="core" d="M110 86c-7 20 -9 34 -6 44c2 8 10 8 12 0c3 -10 1 -24 -6 -44Z" fill="#fffdf2" opacity=".85"/>
    <ellipse cx="110" cy="139" rx="9" ry="6.5" fill="#4f6dff" opacity=".32"/>
  </g>
</svg>`

function control(item) {
  const id = idOf(item.key),
    value = settings.get(item.key),
    attrs = `data-setting="${item.key}"`
  if (item.type === 'range') {
    const width = Math.max(shown(item, item.max).length, shown(item, item.min).length) - (item.unit || '').length + 0.6
    return `<input type="range" id="${id}" ${attrs} min="${item.min}" max="${item.max}" step="${item.step}" value="${value}">
      <span class="read"><input type="number" class="num" id="${id}-value" ${attrs} min="${item.min}" max="${item.max}" step="${item.step}" value="${(+value).toFixed(digits(item))}" style="width:${width}ch" aria-label="${esc(item.label)}, as a number"><i class="unit">${esc((item.unit || '').trim())}</i></span>`
  }
  const options =
    item.type === 'toggle'
      ? [
          [false, 'Off', 'off'],
          [true, 'On', 'on'],
        ]
      : item.options
  return `<div class="pick" role="radiogroup" id="${id}" aria-label="${esc(item.label)}">${options
    .map(
      ([v, text, name]) =>
        `<button type="button" role="radio" id="${id}-${name ?? v}" ${attrs} data-value="${v}" aria-checked="${v === value}"><span>${esc(text)}</span></button>`,
    )
    .join('')}</div>`
}
function row(item, i) {
  const id = idOf(item.key)
  const marks =
    item.type === 'range' ? `;--default:${along(item, item.value)};--at:${along(item, settings.get(item.key))}` : ''
  return `<div class="row ${item.type === 'range' ? 'range' : 'select'}" data-row="${item.key}" style="--i:${i}${marks}">
    <label class="name" ${item.type === 'range' ? `for="${id}"` : ''}>${esc(item.label)}</label>
    <div class="ctl">${control(item)}</div>
    <button type="button" class="back" data-reset="${item.key}" title="Back to ${esc(shown(item, item.value))}" aria-label="Reset ${esc(item.label)} to ${esc(shown(item, item.value))}">↺</button>
  </div>`
}
// A choice that is not a stored setting: what to look at, the hour, the sky,
// and the presets. about is its note.
const segment = (label, name, options, chosen, about, i) =>
  `<div class="row select try" data-about="${esc(label + '|' + about)}" style="--i:${i}"><span class="name">${label}</span><div class="ctl"><div class="pick" role="radiogroup" aria-label="${label}">${options
    .map(
      ([v, text]) =>
        `<button type="button" role="radio" data-${name}="${v}" aria-checked="${String(v) === String(chosen)}"><span>${text}</span></button>`,
    )
    .join('')}</div></div><span class="back"></span></div>`

let tab = 'camera',
  stop = null,
  frame = null
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Where Will should stand to be clear of the menu, as fractions of the
// screen: the middle of the open part across, and how much of the height
// is open, measured from the top.
export function clearing() {
  const theme = S.interface.theme
  // In Paper the whole menu is the sheet; its parts have no box of their own.
  const sheet = frame?.isConnected && (theme === 'paper' ? frame : frame.querySelector('.sheet'))
  if (!sheet || theme === 'candle') return { across: 0.5, open: 1 }
  const r = sheet.getBoundingClientRect()
  // The tab strip sits above the sliders on narrow screens. Leave
  // the boots clear of it when framing the whole costume.
  if (r.width > innerWidth * 0.8) {
    const top = frame.getBoundingClientRect().top
    return { across: 0.5, open: Math.max(0.35, top / innerHeight) }
  }
  return { across: Math.max(0.2, (r.left - 24) / innerWidth / 2), open: 1 }
}

// display and say are the game's own panel functions. apply reloads when
// figures must be rebuilt. preview points the camera at Will. scene reads
// and sets the hour and the weather.
export function openSettings({ display, say, panel, apply, preview, follow, scene, tab: first }) {
  const ids = settings.groups.map((g) => g.id)
  if (first && ids.includes(first)) tab = first
  let looking = '', chosenView
  const now = scene.now()
  const body = `<div class="settings">
  <div class="scene" aria-hidden="true"><i class="dark"></i><i class="table"></i><i class="glow"></i><div class="candle"><i class="halo"></i>${candle}</div></div>
  <div class="index">
    <div class="tabs" role="tablist" aria-label="Settings pages">${settings.groups
      .map(
        (g) =>
          `<button type="button" role="tab" id="tab-${g.id}" data-tab="${g.id}" aria-controls="page-${g.id}" title="${esc(g.title)}">${icon(g.id)}<span>${esc(g.title)}</span><b hidden></b></button>`,
      )
      .join('')}</div>
    <label class="find"><input type="search" id="set-find" placeholder="Find…" aria-label="Find a setting" autocomplete="off" spellcheck="false"></label>
  </div>
  <div class="sheet">
    <div class="pages">
    ${settings.groups
      .map((g) => {
        let i = 0
        const extra =
          g.id === 'figures' || g.id === 'look'
            ? segment('Look at', 'look', [['', 'The street'], ['body', 'Will'], ['face', 'His face']], looking, 'Brings Will or his face close, to judge a change.', i++)
            : g.id === 'light'
              ? segment('Hour', 'hour', [[0, 'Morning'], [1, 'Sundown'], [2, 'Moonlight'], ['clock', 'By the clock']], now.held ? now.period : 'clock', 'The time of day, to judge the light by. By the clock lets it follow the hour.', i++) +
                segment('Sky', 'sky', [[0, 'Clear'], [1, 'Mist'], [2, 'Rain']], now.weather, 'The weather, to judge the light by.', i++)
              : g.id === 'interface'
                ? segment(
                    'Preset',
                    'preset',
                    [...Object.entries(settings.presets).map(([name, p]) => [name, esc(p.label)]), ['', 'My own']],
                    matching(),
                    'A whole look in one choice. The menu theme and text size stay as they are.',
                    i++,
                  )
                : ''
        return `<div class="page" role="tabpanel" id="page-${g.id}" aria-labelledby="tab-${g.id}" hidden>
      <h3>${esc(g.title)}</h3>
      <div class="rows">${extra}${g.items.map((item) => row(item, i++)).join('')}</div>
      <div class="acts" style="--i:${i}">
        <button type="button" class="plain" data-reset="${g.id}">Reset this page</button>
        ${
          g.id === 'interface'
            ? `<button type="button" class="plain" data-do="all">Reset everything</button>
        <button type="button" class="plain" data-do="copy">Copy settings</button>
        <button type="button" class="plain" data-do="paste">Paste settings</button>`
            : ''
        }
      </div>
      ${
        g.id === 'interface'
          ? `<div class="record" hidden>
        <textarea id="set-record" rows="3" spellcheck="false" aria-label="Settings record"></textarea>
        <button type="button" class="plain" data-do="load">Use this record</button>
      </div>
      <details class="script"><summary>For scripts and AI agents</summary>
        <p>Every control has an id made from its key, such as <code>set-camera-fov</code>, and a <code>data-setting</code> attribute. From the console or a script:</p>
        <pre>gameSettings.describe()        // every setting, its range and value
gameSettings.set('camera.fov', 60)
gameSettings.set({ 'light.lamps': 2, 'figures.hair': 'locks' })
gameSettings.preset('classic') // ${Object.keys(settings.presets).join(', ')}
gameSettings.reset('camera')   // or reset() for everything
gameSettings.pending()         // changes that wait for a rebuild
gameSettings.apply()           // rebuild the figures now</pre>
        <p>Or in the address: <code>?set=camera.fov=60;light.nightDark=0.6</code></p>
      </details>`
          : ''
      }
    </div>`
      })
      .join('')}
      <p class="none" hidden>No setting matches.</p>
    </div>
    <button type="button" class="next" data-do="next" title="Next page"></button>
  </div>
  <p class="status" aria-live="polite"></p>
  <div class="pending" role="status" hidden><span></span><button type="button" id="set-apply">Rebuild now</button></div>
  </div>`
  display('settings', 'Shakespeare in Trouble', 'Settings', body)
  const root = panel.querySelector('.settings')
  frame = root
  const $$ = (q) => [...root.querySelectorAll(q)]
  const one = (q) => root.querySelector(q)
  const record = one('.record'),
    text = one('#set-record'),
    find = one('#set-find'),
    status = one('.status'),
    pages = one('.pages'),
    sheet = one('.sheet'),
    index = one('.index'),
    catchword = one('.next')
  const theme = () => S.interface.theme

  // The note about one setting, shown while the pointer or focus is on it.
  function explain(line) {
    if (!line) {
      status.classList.remove('on')
      return
    }
    let name, note, usual
    if (line.dataset.about) [name, note] = line.dataset.about.split('|')
    else {
      const item = settings.item(line.dataset.row)
      name = item.label
      note = item.help || ''
      usual = `Usually ${shown(item, item.value)}${item.reload ? ', and a change rebuilds the figures' : ''}.`
    }
    status.innerHTML = `<b>${esc(name)}</b> <span>${esc(note)}</span>${usual ? ` <i>${esc(usual)}</i>` : ''}`
    status.classList.add('on')
  }

  // Candle: each line is as bright as it is near the flame.
  function light() {
    if (theme() !== 'candle' || !root.isConnected) return
    const flame = one('.flame').getBoundingClientRect()
    const fx = flame.left + flame.width / 2,
      fy = flame.top + flame.height * 0.55
    const area = root.getBoundingClientRect()
    root.style.setProperty('--fx', fx - area.left + 'px')
    root.style.setProperty('--fy', fy - area.top + 'px')
    const reach = Math.hypot(area.width, area.height) * 0.36
    for (const el of $$('.row, .acts, .tabs button, .find, .next')) {
      const r = el.getBoundingClientRect()
      if (!r.width) continue
      const dx = Math.max(r.left - fx, 0, fx - r.right),
        dy = Math.max(r.top - fy, 0, fy - r.bottom)
      const near = 1.22 - Math.hypot(dx, dy * 1.15) / reach
      el.style.setProperty('--near', Math.min(1, Math.max(0.3, near)).toFixed(3))
    }
  }
  let lighting = 0
  const relight = () => {
    cancelAnimationFrame(lighting)
    lighting = requestAnimationFrame(light)
  }
  // Candle: the dark draws back for a moment so a change can be seen.
  let peeking = 0
  function peek(hold) {
    clearTimeout(peeking)
    root.classList.add('peek')
    if (!hold) peeking = setTimeout(() => root.classList.remove('peek'), 1500)
  }

  // Paper: the top sheet turns over on its left edge, or the one before
  // comes back. The sheet in the turn is a copy showing the page named.
  let leaf = null
  function turn(id, forward) {
    if (leaf) leaf.hidden = true
    const face = document.createElement('div')
    face.className = 'face'
    face.append(index.cloneNode(true), sheet.cloneNode(true))
    for (const p of face.querySelectorAll('.page')) p.hidden = p.id !== 'page-' + id
    for (const el of face.querySelectorAll('[id], [for]')) {
      el.removeAttribute('id')
      el.removeAttribute('for')
    }
    const made = document.createElement('div')
    made.className = 'leaf ' + (forward ? 'away' : 'home')
    made.inert = true
    made.setAttribute('aria-hidden', 'true')
    made.append(face)
    root.append(made)
    face.querySelector('.pages').scrollTop = forward ? pages.scrollTop : 0
    leaf = made
    return new Promise((resolve) => {
      const end = () => {
        made.replaceWith()
        if (leaf === made) leaf = null
        resolve()
      }
      made.addEventListener('animationend', (e) => e.target === made && end())
      setTimeout(end, 900)
    })
  }

  let showing = '',
    stilled = 0
  function showTab() {
    const finding = root.classList.contains('finding')
    const from = showing
    const turning = !finding && from && from !== tab && theme() === 'paper' && !calm() && innerWidth > 700
    const forward = ids.indexOf(tab) > ids.indexOf(from)
    // Going on, the old sheet lifts off the new one.
    if (turning && forward) turn(from, true)
    const head = () => {
      for (const b of index.querySelectorAll('[role=tab]')) {
        const on = !root.classList.contains('finding') && b.dataset.tab === tab
        b.setAttribute('aria-selected', on)
        b.tabIndex = b.dataset.tab === tab ? 0 : -1
      }
      // The catchword at the foot names the page that follows.
      const next = settings.groups[(ids.indexOf(tab) + 1) % ids.length]
      catchword.textContent = next.title
      catchword.hidden = root.classList.contains('finding')
    }
    // landed: the page came back under a sheet that already showed it
    // filled in, so its values are not written in a second time.
    const swap = (landed) => {
      head()
      if (root.classList.contains('finding')) return
      for (const p of pages.querySelectorAll('.page')) {
        p.hidden = p.id !== 'page-' + tab
        p.classList.toggle('still', !p.hidden && landed === true)
      }
      // Once the writing would have finished, a changed value is written again.
      clearTimeout(stilled)
      if (landed === true) stilled = setTimeout(() => one('#page-' + tab)?.classList.remove('still'), 1300)
      for (const r of pages.querySelectorAll('.row')) r.hidden = false
      one('.none').hidden = true
      pages.scrollTop = 0
      relight()
    }
    root.dataset.tab = tab
    if (!finding) showing = tab
    // Going back, the earlier sheet lands on this one, which changes once
    // it is covered.
    if (turning && !forward) {
      const want = tab
      head()
      const landing = turn(tab, false)
      for (const b of index.querySelectorAll('[role=tab]')) b.setAttribute('aria-selected', b.dataset.tab === from)
      landing.then(() => showing === want && swap(true))
    } else swap()
    // Show the whole costume on Skin & cloth. Remember an explicit choice,
    // including the street, until the menu closes.
    const characterPage = !finding && (tab === 'figures' || tab === 'look')
    const view = characterPage ? chosenView ?? (tab === 'look' ? 'body' : '') : ''
    if (view !== looking) look(view)
    explain(null)
  }
  // Show the rows on any page that match what is typed.
  function search() {
    const q = find.value.trim().toLowerCase()
    root.classList.toggle('finding', !!q)
    if (q) {
      let any = false
      for (const g of settings.groups) {
        let found = 0
        for (const item of g.items) {
          const hay = [item.label, item.help, item.key, g.title, ...(item.options || []).map((o) => o[1])].join(' ').toLowerCase()
          const hit = q.split(/\s+/).every((word) => hay.includes(word))
          one(`[data-row="${item.key}"]`).hidden = !hit
          if (hit) found++
        }
        for (const extra of $$(`#page-${g.id} .try`)) extra.hidden = true
        one('#page-' + g.id).hidden = !found
        any ||= found > 0
      }
      one('.none').hidden = any
      pages.scrollTop = 0
    }
    showing = ''
    showTab()
    relight()
  }
  function look(part) {
    looking = part
    preview(part)
    for (const b of $$('[data-look]')) b.setAttribute('aria-checked', b.dataset.look === part)
    rove()
  }
  // One stop for the Tab key in each group of choices: the chosen one.
  function rove() {
    for (const set of $$('.pick')) {
      const all = [...set.children]
      const on = all.find((b) => b.getAttribute('aria-checked') === 'true') || all[0]
      for (const b of all) b.tabIndex = b === on ? 0 : -1
    }
  }
  // Bring one control, or all of them, into line with the stored values.
  function refresh(only) {
    for (const g of settings.groups) {
      let changed = 0
      for (const item of g.items) {
        const value = settings.get(item.key)
        if (value !== item.value) changed++
        if (only && only !== item.key) continue
        const line = one(`[data-row="${item.key}"]`)
        line.classList.toggle('changed', value !== item.value)
        line.querySelector('.back').disabled = value === item.value
        if (item.type === 'range') {
          const input = line.querySelector('[type=range]'),
            number = line.querySelector('.num')
          if (+input.value !== value) input.value = value
          if (document.activeElement !== number || +number.value !== value) number.value = (+value).toFixed(digits(item))
          line.style.setProperty('--at', along(item, value))
        } else
          for (const b of line.querySelectorAll('[role=radio]'))
            b.setAttribute('aria-checked', b.dataset.value === String(value))
      }
      const mark = one(`#tab-${g.id} b`)
      mark.hidden = !changed
      mark.textContent = changed
      mark.title = changed + ' changed on this page'
    }
    const active = matching()
    for (const b of $$('[data-preset]')) b.setAttribute('aria-checked', b.dataset.preset === active)
    rove()
    const waiting = settings.pending()
    const bar = one('.pending')
    bar.hidden = !waiting.length
    bar.firstChild.textContent =
      waiting.length === 1
        ? 'One change needs the figures rebuilt. Will keeps his place.'
        : waiting.length + ' changes need the figures rebuilt. Will keeps his place.'
  }

  stop?.()
  stop = settings.on((key) => {
    if (!root.isConnected) {
      stop?.()
      stop = null
      return
    }
    refresh(key)
    if (key.startsWith('interface.')) relight()
    // Nothing on the street changes until the figures are rebuilt.
    else if (!settings.item(key)?.reload) peek()
  })
  root.addEventListener('input', (e) => {
    if (e.target === find) return search()
    const key = e.target.dataset?.setting
    if (key && e.target.type === 'range') settings.set(key, e.target.value)
  })
  // A typed number takes effect when it is entered, so 5 is not read as
  // 0.5 half way through.
  root.addEventListener('change', (e) => {
    const key = e.target.dataset?.setting
    if (key && e.target.classList.contains('num')) {
      const result = settings.set(key, e.target.value)
      if (!result.ok) refresh(key)
      else e.target.value = (+result.value).toFixed(digits(settings.item(key)))
    }
  })
  root.addEventListener('pointerdown', (e) => {
    if (e.target.type === 'range') peek(true)
  })
  const release = () => root.classList.contains('peek') && peek()
  root.addEventListener('pointerup', release)
  root.addEventListener('pointercancel', release)
  root.addEventListener('mouseover', (e) => explain(e.target.closest?.('.row')))
  root.addEventListener('focusin', (e) => explain(e.target.closest?.('.row')))
  root.addEventListener('mouseleave', () => explain(root.querySelector('.row:focus-within')))
  pages.addEventListener('scroll', relight, { passive: true })
  const resized = () => (root.isConnected ? relight() : removeEventListener('resize', resized))
  addEventListener('resize', resized)

  const lines = () => $$('.page:not([hidden]) .row:not([hidden])')
  const handle = (line) =>
    line.querySelector('[type=range], [aria-checked=true]') || line.querySelector('[role=radio], button, input')
  function page(step, focus) {
    if (find.value) {
      find.value = ''
      root.classList.remove('finding')
    }
    tab = ids[(ids.indexOf(tab) + step + ids.length) % ids.length]
    showTab()
    if (focus === 'tab') one('#tab-' + tab).focus()
    else if (focus) {
      const first = $$(`#page-${tab} .row`)[0]
      if (first) handle(first).focus()
    }
  }
  root.addEventListener('keydown', (e) => {
    const t = e.target,
      k = e.key
    if (t === find) {
      if (k === 'Escape' && find.value) {
        find.value = ''
        search()
        e.stopPropagation()
      } else if (k === 'ArrowDown' || k === 'Enter') {
        const first = lines()[0]
        if (first) handle(first).focus()
        e.preventDefault()
      }
      return
    }
    if (k === 'Enter' && t.classList.contains('num')) return t.blur()
    if (t.classList.contains('num') || t.tagName === 'TEXTAREA') return
    if (k === 'PageDown' || k === 'PageUp') {
      page(k === 'PageDown' ? 1 : -1, true)
      return e.preventDefault()
    }
    const line = t.closest('.row')
    const up = k === 'ArrowUp',
      down = k === 'ArrowDown',
      left = k === 'ArrowLeft',
      right = k === 'ArrowRight'
    if (line && (up || down)) {
      const all = lines(),
        at = all.indexOf(line) + (down ? 1 : -1)
      if (at < 0) one('#tab-' + tab).focus()
      else if (all[at]) handle(all[at]).focus()
      e.preventDefault()
    } else if (line && (left || right) && t.getAttribute('role') === 'radio') {
      const all = [...t.parentNode.children]
      const to = all[all.indexOf(t) + (right ? 1 : -1)]
      if (to && to.dataset.preset !== '') {
        to.click()
        to.focus()
      }
      e.preventDefault()
    } else if (t.getAttribute('role') === 'tab' && (up || down || left || right)) {
      // The pages run across in the overlay and down in the other two.
      const flat = theme() === 'overlay' || innerWidth <= 700
      const step = (flat ? right : down) ? 1 : (flat ? left : up) ? -1 : 0
      if (step) page(step, 'tab')
      else if (flat ? down : right) {
        const first = lines()[0]
        if (first) handle(first).focus()
      }
      e.preventDefault()
    }
  })
  root.addEventListener('click', (e) => {
    let b = e.target.closest('button')
    if (!b) return
    // Candle and Paper show only the chosen value, so a click on it moves
    // on to the next one.
    if (b.getAttribute('role') === 'radio' && b.getAttribute('aria-checked') === 'true' && theme() !== 'overlay') {
      const all = [...b.parentNode.children]
      const to = all[(all.indexOf(b) + 1) % all.length]
      const focused = document.activeElement === b
      b = to.dataset.preset === '' ? all[0] : to
      const moved = b
      if (focused) requestAnimationFrame(() => moved.focus())
    }
    const d = b.dataset
    if (d.tab) {
      if (find.value) {
        find.value = ''
        root.classList.remove('finding')
      }
      tab = d.tab
      showTab()
    } else if (d.setting) {
      const item = settings.item(d.setting)
      // Selecting the current style should also leave first person, even
      // when the stored preference does not change.
      if (d.setting === 'camera.style') follow?.(shown(item, d.value))
      settings.set(d.setting, item.type === 'toggle' ? d.value === 'true' : d.value)
    } else if (d.reset) settings.reset(d.reset)
    else if (d.preset) {
      settings.preset(d.preset)
      say(settings.presets[d.preset].label)
    } else if ('look' in d) {
      chosenView = d.look
      look(chosenView)
    } else if ('hour' in d || 'sky' in d) {
      scene.set('hour' in d ? { period: d.hour === 'clock' ? null : +d.hour } : { weather: +d.sky })
      for (const other of b.parentNode.children) other.setAttribute('aria-checked', other === b)
      rove()
      peek()
    } else if (b.id === 'set-apply') apply(tab)
    else if (d.do === 'next') page(1)
    else if (d.do === 'all') {
      settings.reset()
      say('Settings reset')
    } else if (d.do === 'copy') {
      text.value = settings.export()
      record.hidden = false
      text.select()
      navigator.clipboard?.writeText(text.value).then(
        () => say('Settings copied'),
        () => say('Copy the record from the box'),
      )
    } else if (d.do === 'paste') {
      text.value = ''
      record.hidden = false
      text.focus()
    } else if (d.do === 'load') {
      const result = settings.import(text.value.trim() || '{}')
      say(result.ok ? 'Settings loaded' : result.errors[0])
      if (result.ok) record.hidden = true
    }
  })
  showTab()
  refresh()
  document.fonts?.ready.then(relight)
}
