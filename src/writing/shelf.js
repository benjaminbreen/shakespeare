import { catalogue, orders, categories, subjects, tier, tiers, rankNames, cap, marks } from './inspirations.js'
import { woodcut, indexArt, motif } from './marks.js'
import { advantage } from './advantages.js'
import { specialHints } from './specials.js'
import { portrait } from './projects.js'
const icons = {
  sort: 'M4 5h10M4 10h7M4 15h4M17 4v15m-4-4 4 4 4-4',
  find: 'M16 10a6.5 6.5 0 1 0-13 0 6.5 6.5 0 0 0 13 0Zm-2 5 7 7',
  star: 'm12 2 3 6 7 1-5 5 1 7-6-3.5L6 21l1-7-5-5 7-1Z',
  eye: 'M2 12Q12 -2 22 12Q12 26 2 12ZM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0Z',
  fold: 'm5 15 7-7 7 7',
  plus: 'M5 12h14M12 5v14',
  cancel: 'm6 6 12 12M6 18 18 6',
  book: 'M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1ZM12 6v14',
}
const icon = (name) =>
  `<svg class="i-icon" viewBox="0 0 24 24" stroke-width="1.6" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`
const key = 'sit-inspiration-view-1'
function settings() {
  let pref
  try {
    pref = JSON.parse(localStorage.getItem(key))
  } catch {}
  return { folded: !!pref?.folded, sort: Object.hasOwn(orders, pref?.sort) ? pref.sort : 'auto' }
}
const blank = () => ({ subject: '', search: '', only: '', favourites: false })
const small = matchMedia('(max-width:800px),(max-height:530px)')
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
const label = (e) => (e.kind === 'voice' && e.witness ? e.witness + ' · “' + e.text + '”' : e.title)
const target = (studio, el) => el?.closest?.('[data-drop]') || studio.querySelector('[data-drop]')
export function inspirationShelf({
  state,
  play,
  scene,
  esc,
  button,
  setId,
  notify,
  inspect,
  save,
  sound,
  drawer,
}) {
  const prefs = settings()
  const persist = () => {
    try {
      localStorage.setItem(key, JSON.stringify(prefs))
    } catch {}
  }
  let filters = blank(),
    ids = [],
    offset = 0,
    focused,
    highlight,
    hidePreview,
    onKey,
    large = false
  const book = () => state().book
  const selected = () => ids.map((i) => book().find((e) => e.id === i)).filter(Boolean)
  const reset = (entry) => {
    filters = blank()
    offset = 0
    focused = null
    large = false
    ids = entry ? [entry.id] : []
    setId(ids[0])
  }
  function ribbon() {
    const picks = selected(),
      e = picks[0]
    const names = picks.map((entry) => esc(entry.title)).join(' + ')
    return `${button('drawer', '☰ &nbsp; Inspirations', 'mobile', 'aria-label="Show Inspirations"')}
    ${
      e
        ? `<button class="i-current grow" data-i="read" title="${names}" aria-label="Read ${esc(e.title)}">${icon('book')}<span>${names}</span></button>
     ${picks.length === 1 && e.packet ? button('packet', 'Use packet →', 'primary') : ''}
     ${picks.length === 1 && e.kind === 'tune' ? button('listen', '▶ Listen', 'link', 'aria-pressed="false"') : ''}
     <button data-i="clearPicks" title="Clear selection" aria-label="Clear selection">${icon('cancel')}</button>`
        : `<span class="grow"><span class="drag-help">Drop an Inspiration onto a field or select one and choose Suggest.</span><span class="mobile">Choose one, then tap Suggest.</span></span>`
    }`
  }
  function shell() {
    const tags = [
      ...new Set(
        book()
          .flatMap((e) => e.tags)
          .filter((t) => t.trim()),
      ),
    ].sort((a, b) => a.localeCompare(b))
    const option = (v, label, selected) =>
      `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(label)}</option>`
    const subjectsMenu =
      option('', 'All subjects', filters.subject) +
      categories.map((c) => option(c, cap(c), filters.subject)).join('') +
      (tags.length
        ? `<optgroup label="Themes">${tags.map((t) => option('tag:' + t, t, filters.subject)).join('')}</optgroup>`
        : '')
    const action = (act, title, body, attr = '') =>
      `<button data-i="${act}" title="${title}" aria-label="${title}" ${attr}>${body}</button>`
    return `<aside class="inspo ${prefs.folded ? 'is-folded' : ''} ${large ? 'tall' : ''}" aria-label="Inspirations">
    <svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${indexArt}</defs></svg>
    <button class="portrait" data-i="fold" aria-label="Toggle writing view" aria-expanded="${!prefs.folded}">${portrait}<span class="shade"></span><span class="fold-mark">${icon('fold')}</span></button>
    <div class="i-head">
      <button data-i="height" aria-label="Resize drawer" class="grip"><span></span></button>
      <h3>Inspirations <span class="count" aria-live="polite"></span></h3>
      ${action('favs', 'Favourite entries only', icon('star'), 'aria-pressed="' + filters.favourites + '"')}
      ${action('help', 'Shortcuts and special finds', '?')}
      ${button('drawer', '×', 'mobile', 'aria-label="Close Inspirations"')}
    </div>
    <div class="i-tiers" aria-label="Filter by rarity">${tiers.map((t) => `<button data-tier="${t}" aria-pressed="false"><b>${marks[t]}</b>${rankNames[t]} <em></em></button>`).join('')}</div>
    <div class="i-controls">
      <label>${icon('find')}<input id="search" type="search" placeholder="Search" value="${esc(filters.search)}" autocomplete="off" aria-label="Search Inspirations"></label>
      <select id="kind" aria-label="Subject or theme">${subjectsMenu}</select>
      <label class="i-sort">${icon('sort')}<select aria-label="Sort Inspirations" id="i-sort">${Object.entries(
        orders,
      )
        .map(([k, l]) => option(k, l, prefs.sort))
        .join('')}</select></label>
    </div>
    <div class="cards" aria-label="Filtered Inspirations"></div>
    <div class="i-foot"></div></aside>`
  }
  function mount(studio, fields, showHelp) {
    const $ = (q) => studio.querySelector(q)
    const aside = $('.inspo'),
      list = $('.cards'),
      bar = $('.ribbon'),
      foot = $('.i-foot')
    const events = new AbortController()
    const on = (node, type, callback, options = {}) =>
      node.addEventListener(type, callback, { ...options, signal: events.signal })
    let rows = [],
      previewTimer,
      previousField,
      dragY,
      hideClick = false
    const html = (e) => `<svg viewBox="0 0 144 100" aria-hidden="true"><use href="#ink-${motif(e)}"/></svg>`
    const item = (el) => el?.closest?.('[data-row]')
    const info = document.createElement('div')
    info.className = 'i-preview'
    info.hidden = true
    studio.append(info)
    hidePreview = () => {
      clearTimeout(previewTimer)
      info.hidden = true
    }
    const animate = (node, dy = 4) => {
      if (!reduced.matches)
        node.animate(
          [
            { opacity: 0.3, transform: 'translateY(' + dy + 'px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 175, easing: 'ease-out' },
        )
    }
    const preview = (row, el) => {
      if (!row || !el || !el.isConnected || small.matches) return
      const { e, level, uses, cats } = row
      const benefit = advantage(e)
      const body = e.text.length > 300 ? e.text.slice(0, 297) + '…' : e.text
      info.innerHTML = `<div class="art">${woodcut(e)}</div><em>${marks[level]} ${cap(level)} · ${cats.map(cap).join(' · ')}</em><h4>${esc(e.title)}</h4><p>${esc(body)}</p>
     ${benefit ? '<p class="boon">' + esc(benefit) + '</p>' : ''}
     ${e.packet ? `<p class="boon">${Object.keys(e.packet).length} ideas · ${esc(e.packet.title || e.title)}</p>` : ''}
     <div>${esc([e.place, ...e.tags.slice(0, 4), uses ? uses + (uses === 1 ? ' use' : ' uses') : ''].filter(Boolean).join(' · '))}</div>`
      info.dataset.level = level
      const box = el.getBoundingClientRect(),
        bounds = studio.getBoundingClientRect()
      info.hidden = false
      info.style.left = aside.offsetWidth + 11 + 'px'
      info.style.top =
        Math.max(
          6,
          Math.min(
            bounds.height - info.offsetHeight - 6,
            box.top - bounds.top + box.height / 2 - info.offsetHeight / 2,
          ),
        ) + 'px'
      animate(info)
    }
    function sync() {
      for (const row of list.children) {
        if (row.dataset.row === undefined) continue
        const { e } = rows[+row.dataset.row],
          n = ids.indexOf(e.id)
        row.classList.toggle('tracing', e.id === focused)
        if (row.dataset.pick === String(n)) continue
        row.dataset.pick = n
        row.classList.toggle('picked', n !== -1)
        row.querySelector('.card').setAttribute('aria-pressed', String(n !== -1))
        const add = row.querySelector('[data-i=add]')
        add.innerHTML = n === -1 ? icon('plus') : '<span>' + (n + 1) + '</span>'
        add.title = n === -1 ? 'Combine with selection' : 'Remove from selection'
        add.setAttribute('aria-label', add.title + ' · ' + e.title)
      }
      foot.innerHTML = ids.length
        ? `<span>${ids.length === 1 ? 'One selected' : ids.length + ' combined'}</span>
       ${ids.length > 1 ? `<button data-i="clearPicks">Clear</button>` : `<button data-i="read">Inspect ↗</button>`}
       ${button('drawer', 'Done', 'mobile')}`
        : `<span class="i-hint">Shift-click to combine</span><span class="mobile">Tap + to combine</span><button data-i="help">Shortcuts</button>`
    }
    function paint(restart = false) {
      hidePreview()
      const pos = restart ? 0 : offset
      const result = catalogue(book(), {
        ...filters,
        play: play(),
        scene: scene(),
        sort: prefs.sort,
        field: previousField,
      })
      rows = result.rows
      $('.i-head .count').textContent = rows.length
      $('.i-sort').title =
        'Sort · ' + (result.order === 'first' ? 'Brilliant first, then recent' : orders[result.order])
      $('.i-sort').classList.toggle('manual', prefs.sort !== 'auto')
      for (const b of aside.querySelectorAll('[data-tier]')) {
        const k = b.dataset.tier
        b.setAttribute('aria-pressed', String(filters.only === k))
        b.querySelector('em').textContent = result.counts[k]
        b.title = filters.only === k ? 'Show all rarities' : 'Show only ' + cap(k)
      }
      list.innerHTML = rows
        .map(
          ({ i, e, level, cats }, j) => `<div class="i-row" data-row="${j}" data-level="${level}">
      <button class="card" data-memory="${i}" draggable="true" aria-label="${cap(level)} · ${esc(label(e))}" aria-pressed="false">
       <span class="i-wood" title="${cats.map(cap).join(' · ')}">${html(e)}</span>
       <span class="i-name">${marks[level] ? '<b>' + marks[level] + '</b> ' : ''}${esc(label(e))}</span>
      </button><button data-i="read" title="Inspect" aria-label="Inspect ${esc(e.title)}">${icon('eye')}</button>
       <button data-i="star" aria-label="Favourite ${esc(e.title)}" title="Favourite" aria-pressed="${!!e.star}">${icon('star')}</button>
       <button data-i="add"></button></div>`,
        )
        .join('')
      if (!rows.length)
        list.innerHTML = `<div class="i-empty">${filters.only === 'special' && !book().some((e) => tier(e) === 'special') ? 'A book, a dream or a secret may hold the beginnings of a whole play.' : filters.only === 'rare' && !book().some((e) => tier(e) === 'rare') ? 'Try listening at the pump in St Helen’s without being seen.' : 'No matching Inspirations.'}
       ${filters.only === 'special' ? '<button data-i="help">Where to look ↗</button>' : ''}<button data-i="reset">Show all entries</button></div>`
      list.scrollTop = pos
      sync()
      if (restart && !reduced.matches) {
        for (const [i, node] of Array.from(list.children).slice(0, 14).entries())
          node.animate(
            [
              { opacity: 0, transform: 'translateY(3px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 135, delay: i * 7, fill: 'backwards', easing: 'ease-out' },
          )
      }
    }
    const sortFor = (el) => {
      const destination = target(studio, el)
      const field = fields.get(destination?.dataset.drop)?.field || 'plot'
      if (field === previousField) return
      previousField = field
      if (['auto', 'relevance'].includes(prefs.sort)) paint(!!rows.length)
    }
    sortFor(null)
    if (!rows.length || !['auto', 'relevance'].includes(prefs.sort)) paint()
    on(studio, 'focusin', (e) => {
      if (e.target.closest('[data-drop]')) sortFor(e.target)
      if (e.target.matches('.card')) focused = book()[Number(e.target.dataset.memory)].id
    })
    on(
      list,
      'scroll',
      () => {
        offset = list.scrollTop
        if (!list.contains(studio.getRootNode().activeElement)) hidePreview()
      },
      { passive: true },
    )
    on(list, 'pointerover', (evt) => {
      const row = item(evt.target)
      if (!row || row === item(evt.relatedTarget) || evt.pointerType === 'touch' || evt.buttons) return
      hidePreview()
      previewTimer = setTimeout(() => preview(rows[+row.dataset.row], row), 330)
    })
    on(list, 'pointerleave', hidePreview)
    on(aside, 'pointerdown', hidePreview)
    on(window, 'resize', hidePreview)
    const choose = (e, combine = false, keepOpen = false) => {
      hidePreview()
      if (!e) return
      focused = e.id
      if (combine && ids.includes(e.id)) ids = ids.filter((x) => x !== e.id)
      else if (combine && ids.length >= 3)
        return notify('Choose up to three Inspirations. Tap a number to remove one.')
      else if (combine) ids.push(e.id)
      else ids = [e.id]
      setId(ids[0])
      sound(combine ? 'combine' : 'select', tier(e))
      sync()
      const chosen = list.querySelector('.tracing .i-wood')
      if (chosen && ids.includes(e.id) && !reduced.matches) {
        chosen.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'rotate(-7deg) scale(1.19)', offset: 0.4 },
            { transform: 'scale(1)' },
          ],
          { duration: 280, easing: 'ease-out' },
        )
      }
      bar.innerHTML = ribbon()
      animate(bar.querySelector('.grow') || bar)
      if (!combine && !small.matches && bar.querySelector('.i-current') && !reduced.matches) {
        const stamp = bar.querySelector('.i-current .i-icon')
        stamp.animate(
          [
            { transform: 'rotate(-12deg) scale(.8)' },
            { transform: 'rotate(5deg) scale(1.24)', offset: 0.45 },
            { transform: 'none' },
          ],
          { duration: 310 },
        )
      }
      if (small.matches && !combine && !keepOpen) drawer(false)
    }
    highlight = (e) => {
      hidePreview()
      if (!ids.includes(e.id)) choose(e)
    }
    function filter() {
      focused = null
      offset = 0
      sound('filter')
      paint(true)
    }
    on($('#search'), 'input', (evt) => {
      filters.search = evt.target.value
      filter()
    })
    on($('#kind'), 'change', (evt) => {
      filters.subject = evt.target.value
      evt.target.blur()
      filter()
    })
    on($('#i-sort'), 'change', (evt) => {
      prefs.sort = evt.target.value
      evt.target.blur()
      persist()
      filter()
    })
    function toggleOnly(value) {
      filters.only = filters.only === value ? '' : value
      filter()
    }
    function adjust(value) {
      large = value
      aside.classList.toggle('tall', large)
      sound('fold')
    }
    const head = $('.i-head')
    on(head, 'pointerdown', (evt) => {
      if (evt.target.closest('button:not(.grip)') || !small.matches) return
      dragY = evt.clientY
      hideClick = false
      evt.target.setPointerCapture(evt.pointerId)
    })
    on(head, 'pointerup', (evt) => {
      if (dragY == null) return
      const distance = evt.clientY - dragY
      if (Math.abs(distance) > 24) {
        hideClick = true
        if (distance > 0 && !large) drawer(false)
        else adjust(distance < 0)
      }
      dragY = null
    })
    on(head, 'pointercancel', () => (dragY = null))
    on(studio, 'click', (evt) => {
      const b = evt.target.closest('button')
      if (!b) return
      if (b.dataset.tier) return toggleOnly(b.dataset.tier)
      const row = item(b)
      const e = row ? rows[+row.dataset.row].e : selected()[0]
      if (b.dataset.memory !== undefined) {
        if (evt.detail === 2) return inspect(e)
        return choose(e, evt.shiftKey || evt.ctrlKey || evt.metaKey)
      }
      switch (b.dataset.i) {
        case 'fold':
          prefs.folded = !prefs.folded
          aside.classList.toggle('is-folded', prefs.folded)
          b.setAttribute('aria-expanded', String(!prefs.folded))
          persist()
          sound('fold')
          break
        case 'height':
          if (!hideClick) adjust(!large)
          hideClick = false
          break
        case 'reset':
          filters = blank()
          $('#search').value = $('#kind').value = ''
          $('[data-i=favs]').setAttribute('aria-pressed', 'false')
          filter()
          break
        case 'clearPicks':
          ids = []
          setId(undefined)
          sync()
          bar.innerHTML = ribbon()
          sound('close')
          break
        case 'read':
          if (e) inspect(e)
          break
        case 'add':
          choose(e, true)
          break
        case 'star':
          e.star = !e.star
          save()
          sound('star')
          if (filters.favourites || prefs.sort === 'star') paint()
          else b.setAttribute('aria-pressed', String(e.star))
          break
        case 'favs':
          filters.favourites = !filters.favourites
          b.setAttribute('aria-pressed', String(filters.favourites))
          filter()
          break
        case 'help':
          showHelp(specialHints.filter((h) => !book().some((e) => e.id === h.id)))
          break
      }
    })
    onKey = (evt) => {
      if (evt.ctrlKey || evt.metaKey || evt.altKey || evt.isComposing) return false
      const from = evt.composedPath()[0],
        typing = from.matches?.('input,textarea,select')
      if (!typing && evt.key === '/') {
        if (small.matches) drawer(true)
        $('#search').focus()
        $('#search').select()
        return true
      }
      if (typing && from !== $('#search')) return false
      if (evt.key === 'Escape' && from === $('#search')) {
        if (filters.search) {
          filters.search = ''
          from.value = ''
          filter()
        } else from.blur()
        return true
      }
      if (from === $('#search') && !['ArrowUp', 'ArrowDown'].includes(evt.key)) return false
      if (small.matches && !studio.classList.contains('expanded')) return false
      const i = rows.findIndex((r) => r.e.id === focused)
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(evt.key)) {
        if (!rows.length) return false
        const delta = evt.key === 'ArrowDown' ? 1 : -1
        const j =
          evt.key === 'Home'
            ? 0
            : evt.key === 'End'
              ? rows.length - 1
              : i < 0
                ? delta > 0
                  ? 0
                  : rows.length - 1
                : Math.max(0, Math.min(rows.length - 1, i + delta))
        focused = rows[j].e.id
        const row = list.children[j],
          btn = row.querySelector('.card')
        btn.focus({ preventScroll: true })
        row.scrollIntoView({ block: 'nearest' })
        sync()
        sound('tick', rows[j].level)
        hidePreview()
        previewTimer = setTimeout(() => preview(rows[j], row), 140)
        return true
      }
      if (['ArrowLeft', 'ArrowRight'].includes(evt.key) && aside.contains(from)) {
        const next = (['', ...tiers].indexOf(filters.only) + (evt.key === 'ArrowLeft' ? 3 : 1)) % 4
        toggleOnly(['', ...tiers][next])
        aside.querySelector('[data-tier="' + (filters.only || 'ordinary') + '"]').focus()
        return true
      }
      if (evt.key === ' ' && from.matches?.('.card')) {
        hidePreview()
        inspect(book()[Number(from.dataset.memory)])
        return true
      }
      return false
    }
    return () => {
      hidePreview()
      events.abort()
      onKey = null
      highlight = null
      hidePreview = null
    }
  }
  return {
    shell,
    ribbon,
    mount,
    reset,
    selected,
    key: (evt) => onKey?.(evt),
    beforeDrag: () => hidePreview?.(),
    drop: (e) => highlight?.(e),
  }
}
