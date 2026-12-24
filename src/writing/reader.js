import { tier, tiers, rankNames, marks, subjects, categories, cap } from './inspirations.js'
import { advantage } from './advantages.js'
import { pickIdeas, synergy, ideaSubjects, subjectNames, usedIdeaIds } from './draft.js'
import { woodcut } from './marks.js'
import { titleKeys } from './ledger.js'
import { paintBinding } from './binding.js'
import { engraving as drawCut } from './cuts.js'
import { records } from '../cheap/tales.js'
import { library as readings } from './library.js'
import { clipKey } from './street.js'
import style from './reader.css?raw'

const images = [
  'ear',
  'sword',
  'church',
  'daisies',
  'snail',
  'hand',
  'quill',
  'book',
  'parrot',
  'chest',
  'gesture',
  'order',
]
const library = images
  .map((key) =>
    drawCut(key)
      .replace('<svg ', '<symbol id="block-' + key + '" ')
      .replace('</svg>', '</symbol>'),
  )
  .join('')
const engraving = (key) =>
  `<svg viewBox="0 0 144 100" focusable="false" aria-hidden="true"><use href="#block-${key}"/></svg>`
const sections = {
  all: 'All entries',
  voice: 'Voices',
  gesture: 'Gestures',
  tune: 'Tunes',
  person: 'People',
  place: 'Places',
  observation: 'Sights',
  text: 'Texts',
  packet: 'Packets',
  note: 'My notes',
  rare: 'Distinctive',
  ...Object.fromEntries(categories.map((c) => ['subject-' + c, cap(c)])),
  star: 'Favourites',
}
// Search and filters come in once there is something to search.
const many = 20
const orderings = {
  rare: 'Best first',
  recent: 'Newest',
  early: 'Oldest',
  title: 'A to Z',
  place: 'By place',
  kind: 'By kind',
}
const symbols = {
  moon: '<path d="M20.6 13.4A9 9 0 0 1 10.7 3 9.1 9.1 0 1 0 20.6 13.4Z"/><path d="M16 3v5m-2.5-2.5h5m1.5 3V11m-1.3-1.25h2.6"/>',
  sun:
    '<circle cx="12" cy="12" r="5"/>' +
    Array.from({ length: 12 }, (_, i) => `<path d="M12 1v3" transform="rotate(${i * 30} 12 12)"/>`).join(''),
  nib: '<path d="M2 22 16 8M6 18l.8-6 2-2 .2 2 1-4Q15 2 22 2q0 8-6 13l-4 1 2 .5-2 1.2Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l5 2M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  people:
    '<circle cx="9" cy="8" r="4"/><path d="M2 20a7 6 0 0 1 14 0ZM15 5a3.5 3.5 0 0 1 0 7m3 7h4q0-5-5-6"/>',
  book: '<path d="M2 4q6-1 10 2 4-3 10-2v15q-5-1-10 2-5-3-10-2ZM12 6v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
  map: '<path d="m2 5 7-2 6 2 7-2v16l-7 2-6-2-7 2Zm7-2v16m6-14v16M5 15q4-8 9-3t5-5"/><path d="M17 6l4 3m-4 0 4-3"/>',
  sliders:
    '<path d="M2 6h6m4 0h10M2 12h12m4 0h4M2 18h3m4 0h13"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',
  cross: '<path d="m5 5 14 14M5 19 19 5"/>',
  search: '<circle cx="9.5" cy="9.5" r="6.5"/><path d="m14.5 14.5 6 6"/>',
  sort: '<path d="M3 5h12M3 10h9M3 15h6M18 6v14l-4-4m4 4 4-4"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  pair: '<path d="M2 4h20v16H2zM12 4v16M5 8h4m-4 4h4m-4 4h4m6-8h4m-4 4h4m-4 4h4"/>',
  star: '<path d="m12 2 3 6.3 7 1-5 5 1 7-6-3.3-6 3.3 1-7-5-5 7-1Z"/>',
}
const svg = (k) => `<svg class="r-icon" viewBox="0 0 24 24" aria-hidden="true">${symbols[k]}</svg>`
const mark = (action, label, body, attrs = '') =>
  `<button type="button" data-leaf="${action}" title="${label}" aria-label="${label}" ${attrs}>${body}</button>`
const normal = (s) =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[’‘]/g, "'")
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
const by = (a, b) => collator.compare(a || '', b || '')
function inSection(e, k) {
  if (k === 'ideas') return ['text', 'note', 'packet'].includes(e.kind)
  if (k === 'world') return ['person', 'observation', 'place'].includes(e.kind)
  if (k === 'all') return true
  if (k === 'rare') return tier(e) === 'rare'
  if (k.startsWith('subject-')) return subjects(e).includes(k.slice(8))
  if (k === 'star') return e.star
  if (k.startsWith('tag-')) return e.tags.some((tag) => normal(tag) === k.substring(4))
  return e.kind === k
}
// Sort a separate index to keep the order of acquisition intact.
export function entries(book, { section, sort, search }) {
  const terms = normal(search.trim()).split(/\s+/).filter(Boolean)
  const rows = []
  book.forEach((e, i) => {
    if (!inSection(e, section)) return
    if (terms.length) {
      const corpus = normal(
        [
          e.title,
          e.text,
          e.witness,
          e.source,
          e.place,
          e.acquired,
          sections[e.kind],
          e.rarity,
          tier(e),
          ...subjects(e),
          ...e.tags,
        ].join(' '),
      )
      if (!terms.every((t) => corpus.includes(t))) return
    }
    rows.push({ e, i })
  })
  if (sort === 'early') rows.reverse()
  else if (sort === 'rare') rows.sort((a, b) => tiers.indexOf(tier(b.e)) - tiers.indexOf(tier(a.e)))
  else if (sort !== 'recent') rows.sort(({ e: a }, { e: b }) => by(a[sort], b[sort]) || by(a.title, b.title))
  return rows
}

// What the one filter offers, before the subjects and the themes.
const topics = {
  all: 'Everything',
  voice: 'Overheard',
  tune: 'Tunes',
  gesture: 'Gestures',
  world: 'People & places',
  ideas: 'Papers & notes',
  evidence: 'Sources',
}
const prefKey = 'sit-reader-display-v1'
function preferences() {
  let data
  try {
    data = JSON.parse(localStorage.getItem(prefKey))
  } catch {}
  return {
    detail: data?.detail === 'paper' ? 'paper' : 'plain',
    motion: ['turn', 'fade', 'still'].includes(data?.motion) ? data.motion : 'turn',
    large: !!data?.large,
  }
}
function bibliography() {
  return [
    ...Object.entries(records).map(([id, [title, source, text, link]]) => ({
      id: 'city.' + id,
      title,
      source,
      text,
      link,
      kind: 'evidence',
      tags: [],
    })),
    ...Object.entries(readings).map(([id, r]) => ({
      id: 'reading.' + id,
      title: r.title,
      text: r.body,
      source: r.credit,
      link: r.link,
      place: r.date,
      kind: 'evidence',
      tags: [],
      ...r,
    })),
  ]
}
const listState = (section) => ({ section, search: '', sort: 'rare', offset: 0 })
const glyph = (e) =>
  engraving(
    { snail: 'snail', parrot: 'parrot', knight: 'sword', daisies: 'daisies', chest: 'chest' }[e.id] ||
      {
        voice: 'ear',
        text: 'order',
        gesture: 'gesture',
        note: 'quill',
        place: 'church',
        person: 'sword',
        observation: 'daisies',
      }[e.kind] ||
      'book',
  )

export function createReader({
  esc,
  button,
  note,
  getState,
  time,
  memory,
  pick,
  save,
  host,
  close,
  cityAction,
  sound,
  stopPreview,
  returning,
  onDraft,
}) {
  const prefs = preferences(),
    reduce = matchMedia('(prefers-reduced-motion:reduce)')
  const evidence = bibliography()
  const sessions = new Map()
  let current = listState('all'),
    chosen = null,
    show = false,
    picking = false,
    picked = [],
    rows = [],
    dom
  const $ = (q) => dom.querySelector(q)
  const book = () => getState().book
  const short = () => window.innerWidth < 850
  const animated = () => prefs.motion !== 'still' && !reduce.matches
  const persist = () => {
    try {
      localStorage.setItem(prefKey, JSON.stringify(prefs))
    } catch {}
  }
  const selected = () => rows.findIndex(({ e }) => e.id === chosen)
  const isEvidence = () => current.section === 'evidence'
  function settings() {
    return `<hr><h3>Notebook &amp; Almanack</h3><div class="tools">
   <label>Entry details<select id="detailStyle"><option value="plain">Dark overlay</option><option value="paper" ${prefs.detail === 'paper' ? 'selected' : ''}>Paper leaf</option></select></label>
   <label>Motion<select id="leafMotion">${Object.entries({
     turn: 'Turn pages',
     fade: 'Dissolve',
     still: 'Still',
   })
     .map(([v, l]) => `<option value="${v}" ${prefs.motion === v ? 'selected' : ''}>${l}</option>`)
     .join('')}</select></label></div>
   <label class="reader-size"><input type="checkbox" id="leafSize" ${prefs.large ? 'checked' : ''}> Larger text</label>`
  }
  function apply(root) {
    prefs.motion = root.querySelector('#leafMotion').value
    prefs.large = root.querySelector('#leafSize').checked
    prefs.detail = root.querySelector('#detailStyle').value
    persist()
  }
  function browse(shelf) {
    show = false
    chosen = null
    picking = false
    if (shelf) {
      const section =
        { moves: 'gesture', leaves: 'ideas', words: 'voice', sources: 'evidence' }[shelf] || shelf
      sessions.set(current.section, current)
      current = sessions.get(section) || listState(section)
    }
  }
  function startPick() {
    picking = true
    show = false
    chosen = null
    current = listState('all')
    picked = pickIdeas(book(), getState().plays, 3).map((e) => e.id)
  }
  function reveal() {
    picking = false
    current = listState('all')
    chosen = memory()?.id
    show = !!chosen
  }
  function filterOptions() {
    const tags = [
      ...new Set(
        book()
          .flatMap((e) => e.tags)
          .filter((t) => t.trim()),
      ),
    ].sort(by)
    const menu = {
      ...topics,
      ...Object.fromEntries(
        categories.filter((c) => !['gestures', 'dialogue', 'tunes'].includes(c)).map((c) => ['subject-' + c, cap(c)]),
      ),
      'subject-dialogue': 'Dialogue',
      note: 'My notes',
      star: 'Favourites',
    }
    if (!getState().settings.learn) delete menu.evidence
    return `${Object.entries(menu)
      .map(([k, v]) => option(k, v, current.section))
      .join(
        '',
      )}${tags.length ? '<optgroup label="Themes">' + tags.map((t) => option('tag-' + normal(t), t, current.section)).join('') + '</optgroup>' : ''}`
  }
  const option = (k, v, value) =>
    `<option value="${esc(k)}" ${k === value ? 'selected' : ''}>${esc(v)}</option>`
  function heading() {
    const evidence = isEvidence()
    const filters =
      evidence || book().length >= many || current.section !== 'all' || current.search
        ? `<div class="cb-filter">
    <label>${svg('search')}<input type="search" placeholder="Search" aria-label="Search ${evidence ? 'the sources' : 'your notebook'}" spellcheck="false" value="${esc(current.search)}"></label>
    <label title="Show"><select data-field="section" aria-label="Show">${filterOptions()}</select></label>
    <label title="Order"><select data-field="sort" aria-label="Order">${Object.entries(orderings)
      .filter(([k]) => !evidence || k !== 'rare')
      .map(([k, v]) => option(k, v, current.sort))
      .join('')}</select></label>
  </div>`
        : ''
    return `<div class="cb-head">
   <h1>${picking ? 'Write a scene' : evidence ? 'Sources' : 'Notebook'} <span class="cb-status" aria-live="polite"></span></h1>
   <div class="cb-controls">${button('settings', svg('sliders'), '', 'title="Settings" aria-label="Settings"')}${button('exit', svg('cross'), '', 'title="Return to London" aria-label="Close the notebook"')}</div>
  </div>
  ${picking ? '<div class="cb-picker"></div>' : ''}
  ${filters}`
  }
  function pickedEntries() {
    const byId = new Map(book().map((e) => [e.id, e]))
    picked = picked.filter((id) => byId.has(id))
    return picked.map((id) => byId.get(id))
  }
  function drawPicker() {
    const box = $('.cb-picker')
    if (!box) return
    const items = pickedEntries()
    const syn = synergy(items)
    const noteText = !items.length
      ? 'Choose one to three ideas from your Notebook.'
      : syn.note
        ? `<strong>✦ ${esc(syn.note)}</strong> (+${syn.points})`
        : items.length < 3
          ? 'Click any idea below to add or swap it. Ideas on the same subject earn a bonus.'
          : 'Click any idea below to swap it in or out. Matching subjects earn up to +15.'
    box.innerHTML = `<div class="cb-picks">${items
      .map(
        (e) =>
          `<button type="button" class="cb-pill" data-leaf="unpick" data-id="${esc(e.id)}" title="Remove ${esc(e.title)}"><span>${marks[tier(e)] ? marks[tier(e)] + ' ' : ''}${esc(e.title)}</span><b>×</b></button>`,
      )
      .join('')}</div>
      <p class="cb-synergy">${noteText}</p>
      <div class="cb-pickbar">
        <button type="button" class="cb-go" data-leaf="draftScene" ${items.length ? '' : 'disabled'}>Write a scene ↵</button>
        ${button('go:plays', 'The whole play ›', 'cb-whole')}
      </div>`
  }
  function row({ e, i }, j, pickCtx) {
    const voice = e.kind === 'voice'
    const label =
      tier(e) === 'special'
        ? [e.witness || e.place || 'Whole plot'].join('')
        : e.witness
          ? e.kind === 'gesture'
            ? e.witness
            : e.title
          : voice
            ? e.title
            : isEvidence()
              ? e.source
              : [sections[e.kind], e.title !== e.place ? e.place : ''].filter(Boolean).join(' · ')
    const text = voice ? '“' + e.text + '”' : e.title
    const isPicked = pickCtx?.set.has(e.id)
    const matchSub =
      pickCtx && !isPicked
        ? ideaSubjects(e).find((sub) => pickCtx.subjects.has(sub))
        : null
    const extra = pickCtx
      ? (isPicked ? '✓ ' : '') +
        (pickCtx.used.has(e.id) ? 'Used earlier · ' : '')
      : ''
    const matchTag = matchSub ? ` <em class="cb-match">· fits ${esc(subjectNames[matchSub].toLowerCase())}</em>` : ''
    return `<button class="cb-row" data-level="${tier(e)}" ${isPicked ? 'data-picked="true"' : ''} aria-pressed="${picking ? !!isPicked : show && e.id === chosen}" data-pos="${j}" ${isEvidence() || picking ? '' : 'data-do="memory:' + i + '"'}><small>${extra}${e.star ? '★ ' : ''}${current.sort === 'rare' || tier(e) === 'ordinary' || isEvidence() ? '' : marks[tier(e)] + ' ' + rankNames[tier(e)] + ' · '}${esc(label)}${matchTag}</small><span>${esc(text)}</span>${svg('next')}</button>`
  }
  // One list. By default the best come first, under the name of their rank.
  function list() {
    const el = $('.cb-list')
    rows = entries(isEvidence() ? evidence : book(), current)
    let pickCtx = null
    if (picking) {
      const items = pickedEntries()
      pickCtx = {
        set: new Set(picked),
        subjects: new Set(items.flatMap(ideaSubjects)),
        used: usedIdeaIds(getState().plays),
      }
      drawPicker()
    }
    let rank = ''
    const head = ({ e }) => {
      if (current.sort !== 'rare' || isEvidence() || tier(e) === rank) return ''
      rank = tier(e)
      return `<h2 class="cb-rank" data-level="${rank}">${marks[rank] ? '<b>' + marks[rank] + '</b> ' : ''}${rankNames[rank]}</h2>`
    }
    const city = host.live().city
    const more =
      current.section === 'gesture' && city && host.live().heard?.clips.saved.length
        ? mark('export', 'Download gestures', 'Save gestures ↓', 'class="cb-more"')
        : current.section === 'ideas' && city
          ? mark('trail', 'Find the White Greyhound', 'White Greyhound ↗', 'class="cb-more"')
          : ''
    el.innerHTML =
      (rows.map((r, j) => head(r) + row(r, j, pickCtx)).join('') ||
        (book().length || isEvidence()
          ? `<div class="cb-empty"><p>Nothing like that here.</p>${mark('clear', 'Show everything', 'Show everything')}</div>`
          : `<div class="cb-empty">${engraving('snail')}<p>Nothing yet. When something glows, go up to it and ${matchMedia('(pointer: coarse)').matches ? 'tap the eye' : 'press F'}.</p></div>`)) + more
    el.scrollTop = current.offset
    if (show && selected() < 0) {
      show = false
      chosen = null
    }
    const n = rows.length
    $('.cb-status').textContent = picking
      ? picked.length + ' of 3 picked'
      : n
        ? n + (isEvidence() ? '' : n === 1 ? ' idea' : ' ideas')
        : ''
  }
  const footer = () => `<div class="cb-footer">
    ${picking ? button('go:plays', 'The whole play') : button('note', 'New note')}
    ${!picking && !isEvidence() && book().length ? button('pickScene', 'Write a scene') : ''}
    ${picking ? '' : button('go:plays', 'Muse')}
    ${button('almanack', 'Almanack')}
    ${button('go:day', svg('clock') + ' ' + time(), '', 'title="Will’s day · Sleep until morning"')}
   </div>`
  function drawIndex() {
    $('.cb-index').innerHTML =
      heading() + '<div class="cb-list" aria-label="Ideas"></div>' + footer()
    list()
    const items = $('.cb-list')
    items.onscroll = () => {
      current.offset = items.scrollTop
    }
  }
  function flip(section) {
    sessions.set(current.section, current)
    current = sessions.get(section) || listState(section)
    chosen = null
    show = false
    drawIndex()
    detail()
  }
  function updatePress() {
    const at = selected()
    dom
      .querySelectorAll('[data-pos]')
      .forEach((el) => el.setAttribute('aria-pressed', String(show && +el.dataset.pos === at)))
  }
  function select(j, direction = 1) {
    if (!rows[j]) return
    const item = rows[j].e
    sound(show ? 'tick' : 'select', tier(item))
    if (item.kind !== 'evidence') pick(item.id)
    const turning = show
    show = true
    chosen = item.id
    updatePress()
    detail(turning ? direction : 0)
    const el = $('[data-pos="' + j + '"]')
    if (!short() && el) {
      const list = $('.cb-list')
      if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop
      else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight
    }
  }
  function dismiss(restore = true) {
    show = false
    updatePress()
    detail()
    if (restore) $('[data-pos="' + selected() + '"]')?.focus({ preventScroll: true })
  }
  function paint() {
    const c = $('.cb-binding')
    if (c && prefs.detail === 'paper') paintBinding(c, { single: true, dark: false })
  }
  function detail(direction = 0) {
    stopPreview()
    const side = $('.cb-side')
    const j = selected(),
      e = rows[j]?.e
    dom.classList.toggle('has-detail', show && !!e)
    side.inert = !show
    side.setAttribute('aria-hidden', String(!show))
    $('.cb-index').inert = short() && show
    if (!show || !e) return
    const paper = prefs.detail === 'paper'
    const picture = tier(e) === 'special' || e.kind === 'tune' || subjects(e)[0] === 'secrets' ? woodcut(e) : glyph(e)
    const benefit = advantage(e)
    const parts = e.packet ? Object.entries(e.packet).filter(([, v]) => v) : []
    const ref = { alice: 'order', 'person-kyd': 'revenge', 'person-burbage': 'burbage' }[e.id] || e.id
    const source = e.street && Object.hasOwn(records, e.street) ? records[e.street] : null
    const clip =
      e.clip && host.live().city && host.live().heard?.clips.saved.find((x) => clipKey(x) === e.clip)
    const tags = e.tags
      .map((t) => mark('tag', 'See entries on ' + esc(t), esc(t), 'data-term="' + esc(t) + '"'))
      .join('')
    const anchor = (link, caption) =>
      `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(caption)} ↗</a>`
    const study = isEvidence()
      ? anchor(e.link, e.source) + (e.further ? anchor(e.further, e.more) : '')
      : getState().settings.learn
        ? source
          ? `<p>${esc(source[2])}</p>${anchor(source[3], source[0])}`
          : note(ref, 'Read the source ↗')
        : ''
    side.classList.toggle('leaf', paper)
    side.innerHTML = `<canvas class="cb-binding" aria-hidden="true"></canvas><div class="cb-inner">
  <div class="cb-leafbar">
   ${mark('back', 'Close details', svg('prev') + (returning() ? '<span>Muse</span>' : '<span>Notebook</span>'))}
   <div class="cb-controls">
    ${isEvidence() ? '' : button('star', svg('star'), 'cb-fav', 'aria-label="Favourite" aria-pressed="' + !!e.star + '" title="Favourite"')}
    ${mark('format', paper ? 'Use dark overlay' : 'Use a paper leaf', paper ? svg('moon') : svg('book'))}
    ${mark('back', 'Close details', svg('cross'), 'class="cb-detail-x"')}
   </div>
  </div>
  <article class="cb-text detail" aria-live="polite" tabindex="0">
    <div class="cb-print">${!isEvidence() && getState().settings.learn ? button('read:art', picture, '', 'title="About the illustration" aria-label="About the illustration"') : picture}</div>
    <div class="cb-kicker">${esc([isEvidence() ? 'Source' : (marks[tier(e)] + ' ' + rankNames[tier(e)]).trim(), isEvidence() ? '' : subjects(e).map(cap).join(' · '), e.place].filter(Boolean).join(' · '))}</div>
    <h2>${esc(e.title)}</h2>
    ${e.kind === 'tune' ? button('listen', '▶ Listen', 'cb-listen', 'aria-pressed="false"') : ''}
    ${e.quote ? '<blockquote>' + esc(e.quote) + '</blockquote>' : ''}
    <p class="cb-extract">${esc(e.kind === 'voice' ? '“' + e.text + '”' : e.text)}</p>
    ${isEvidence() ? '' : `<p class="cb-source">${esc([e.source, e.acquired === 'Example' && /example/i.test(e.source) ? '' : e.acquired].filter(Boolean).join(' · '))}</p>`}
    ${tags ? '<div class="cb-tags">' + tags + '</div>' : ''}
    ${e.kind === 'tune' ? '<p class="cb-extra">In Muse, open Lines and choose ＋ Music. Write a verse to this tune, bring a player on, or try it as a dance.</p>' : ''}
    ${benefit ? `<p class="cb-extra">✦ ${esc(benefit)}</p>` : ''}
    ${parts.length ? `<details class="cb-parts"><summary>❖ ${parts.length} ideas for a play</summary>${parts.map(([k, v]) => `<p><strong>${esc(titleKeys[k] || cap(k))}</strong> · ${esc(v)}</p>`).join('')}</details>` : ''}
    <div class="cb-reading">${study}</div>
    ${clip ? mark('replay', 'Replay recorded gesture', '▶ Replay this gesture', 'data-replay') : e.clip ? '<p class="cb-source">Return to Cheapside to replay a saved movement.</p>' : ''}
    ${e.kind === 'note' ? button('revise', 'Edit note') : ''}
  </article>
  <div class="cb-leafbar cb-leafbottom">
   ${mark('prev', 'Previous entry', svg('prev'), j === 0 ? 'disabled' : '')}<span>${j + 1} / ${rows.length}</span>${mark('next', 'Next entry', svg('next'), j === rows.length - 1 ? 'disabled' : '')}
   ${isEvidence() ? '' : button('use', engraving('quill') + (e.packet ? 'Use packet' : 'Use in Muse'))}
  </div></div>`
    paint()
    if (direction && animated()) {
      const target = $('.cb-inner')
      target.animate(
        [
          {
            opacity: 0.05,
            transform: prefs.motion === 'fade' ? 'none' : 'translateY(' + direction * 8 + 'px)',
          },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 190, easing: 'ease-out' },
      )
      if (paper && prefs.motion === 'turn')
        $('.cb-binding').animate(
          [{ transform: 'perspective(1100px) rotateY(' + direction * 22 + 'deg)' }, { transform: 'none' }],
          { duration: 280 },
        )
    }
  }
  function navigate(delta) {
    if (!rows.length) return
    const i = show ? selected() + delta : delta > 0 ? 0 : rows.length - 1
    select(Math.min(rows.length - 1, Math.max(0, i)), delta)
  }
  function key(evt) {
    const t = evt.composedPath()[0]
    if (evt.metaKey || evt.ctrlKey || evt.altKey || !dom) return false
    if (t.matches?.('select,textarea')) return false
    if (t.matches?.('input') && evt.key !== 'ArrowUp' && evt.key !== 'ArrowDown') {
      if (evt.key === 'Escape') {
        t.blur()
        return true
      }
      return false
    }
    if (picking && evt.key === 'Enter' && !t.matches?.('input')) {
      if (picked.length && onDraft) {
        picking = false
        onDraft([...picked])
        return true
      }
    }
    if (evt.key === 'Escape' && show) {
      if (returning()) close()
      else dismiss()
      return true
    }
    if (evt.key === '/' && !short()) {
      $('.cb-filter input')?.focus()
      return true
    }
    if (['n', 'N', 'l', 'L'].includes(evt.key)) {
      close()
      return true
    }
    if (!evt.key.startsWith('Arrow')) return false
    if (t.matches?.('input')) t.blur()
    navigate(['ArrowUp', 'ArrowLeft'].includes(evt.key) ? -1 : 1)
    return true
  }
  function mount(app, enter) {
    if (!getState().settings.learn && isEvidence()) browse('all')
    if (enter && show && chosen !== memory()?.id) show = false
    app.innerHTML = `<style>${style}</style><div class="cb" role="dialog" aria-label="Notebook" aria-modal="true">
  <svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>${library}</defs></svg>
  <div class="cb-index"></div><section class="cb-side"></section></div>`
    dom = app.querySelector('.cb')
    document.body.setAttribute('data-reading', '')
    dom.classList.toggle('cb-still', !animated())
    dom.classList.toggle('cb-large', prefs.large)
    drawIndex()
    detail()
    const selectedEl = $('.cb-index [aria-pressed=true][data-pos]')
    if (show && selectedEl) selectedEl.scrollIntoView({ block: 'nearest' })
    const resize = () => {
      if (!dom) return
      paint()
      $('.cb-index').inert = show && short()
    }
    const observer = new ResizeObserver(resize)
    observer.observe($('.cb-side'))
    dom.addEventListener('click', (evt) => {
      if (evt.target === dom) return close()
      const b = evt.target.closest('button')
      if (!b) return
      if (b.dataset.pos !== undefined) {
        evt.stopPropagation()
        const i = +b.dataset.pos
        if (picking) {
          const item = rows[i]?.e
          if (!item || item.kind === 'evidence') return
          sound('select', tier(item))
          if (picked.includes(item.id)) picked = picked.filter((x) => x !== item.id)
          else {
            if (picked.length >= 3) picked = picked.slice(1)
            picked = [...picked, item.id]
          }
          list()
          return
        }
        if (show && selected() === i) dismiss()
        else select(i)
        return
      }
      const action = b.dataset.leaf
      if (action === 'unpick') {
        evt.stopPropagation()
        sound('filter')
        picked = picked.filter((x) => x !== b.dataset.id)
        list()
        return
      }
      if (action === 'draftScene') {
        evt.stopPropagation()
        if (picked.length && onDraft) {
          picking = false
          onDraft([...picked])
        }
        return
      }
      if (['format', 'tag', 'clear'].includes(action)) sound('filter')
      if (b.dataset.do === 'star') {
        evt.stopPropagation()
        const e = memory()
        sound('star')
        e.star = !e.star
        save()
        list()
        detail()
        return
      }
      if (action === 'back') {
        if (returning()) return close()
        dismiss()
        sound('close')
      }
      if (action === 'format') {
        prefs.detail = prefs.detail === 'paper' ? 'plain' : 'paper'
        persist()
        detail(1)
      }
      if (action === 'next' || action === 'prev') navigate(action === 'next' ? 1 : -1)
      if (action === 'clear') {
        sessions.clear()
        current = listState('all')
        show = false
        drawIndex()
        detail()
      }
      if (action === 'tag') flip('tag-' + normal(b.dataset.term))
      if (['export', 'trail', 'replay'].includes(action)) cityAction(action, memory())
    })
    dom.addEventListener('input', (evt) => {
      if (evt.target.type !== 'search') return
      current.search = evt.target.value
      current.offset = 0
      show = false
      list()
      detail()
    })
    dom.addEventListener('change', (evt) => {
      const t = evt.target
      if (t.dataset.field === 'section') {
        t.blur()
        sound('filter')
        flip(t.value)
      }
      if (t.dataset.field === 'sort') {
        sound('filter')
        current.sort = t.value
        current.offset = 0
        t.blur()
        list()
        detail()
      }
    })
    const side = $('.cb-side')
    side.inert = !show
    let start
    side.addEventListener(
      'touchstart',
      (e) => {
        start = e.touches[0]
      },
      { passive: true },
    )
    side.addEventListener(
      'touchend',
      (e) => {
        if (!start) return
        const touch = e.changedTouches[0],
          dx = touch.clientX - start.clientX
        if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(touch.clientY - start.clientY) * 1.7)
          navigate(dx > 0 ? -1 : 1)
        start = null
      },
      { passive: true },
    )
    return () => {
      observer.disconnect()
      document.body.removeAttribute('data-reading')
      picking = false
      dom = null
    }
  }
  return {
    mount,
    browse,
    startPick,
    picking: () => picking,
    key,
    settings,
    apply,
    reveal,
    leave: close,
    reset() {
      sessions.clear()
      picking = false
      browse('all')
    },
  }
}
