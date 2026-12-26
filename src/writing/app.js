import { sessions } from './life/sessions.js'
import { price } from './life/trade.js'
import backdrop from './backdrop.css?raw'
import { inspirationShelf } from './shelf.js'
import { tier, tiers, marks, rankNames } from './inspirations.js'
import { ideaWorth } from './score.js'
import { discoverSpecials } from './specials.js'
import { woodcut } from './marks.js'
import { deskSound } from './desk-sound.js'
import { airs, arrangement, durationOf, music, phraseGuide, setGesture, spoken, tuneEntry, tuneOf, tuneSelect } from './tunes.js'
import { playTune } from '../sound.js'
import shelfStyles from './shelf.css?raw'
import studioStyles from './studio.css?raw'
import css from './lab.css?raw'
import {
  choices,
  valid,
  pending,
  changed,
  canWrite,
  draftProgress,
  hasLines,
  portrait,
  displayTitle,
  unused,
  playsPage,
  genreOptions,
  rail,
  permitted,
  playwrightViews,
} from './projects.js'
import { mountAlmanack } from './almanack.js'
import { skyDay } from './skyday.js'
import { newsFor } from './dispatches.js'
import { record, findEvent, finishDay, account } from './chronicle.js'
import { accountOfDay } from './muse.js'
import { engraving } from './cuts.js'
import poster from './art/quill.jpg?url'
import recording from './art/quill.mp4?url'
import { createReader } from './reader.js'
import {
  key,
  initial,
  uid,
  numbers,
  titleKeys,
  blankPlay,
  blankScene,
  stolen,
  themes,
  patterns,
  genres,
  spend as tick,
  rest,
  timeOf,
  script,
  readLedger,
  packText,
  portable,
} from './ledger.js'
import { installField } from './field/index.js'
import { library } from './library.js'
import { suggest } from './muse.js'
import { encounters } from './encounters.js'
import { platt } from './platt.js'
import { rehearse } from './run.js'
import { draftScene, rankSituations } from './draft.js'
import { chooseWriter, improve, writer, writers } from './connect.js'
import { street } from './street.js'
import { save as gameSave } from '../world/save.js'
import { vitality } from '../world/vitality.js'
import { clock } from '../world/clock.js'
import { restoreClock, keepClock } from '../world/time.js'

const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const opt = (v, label, selected) =>
  `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(label)}</option>`
const options = (arr, selected) => arr.map((v) => opt(v, v, selected)).join('')
const button = (cmd, title, cls = '', attrs = '') =>
  `<button type="button" data-do="${esc(cmd)}" class="${cls}" ${attrs}>${title}</button>`
const head = (k, t) => `<div class="cap">${k}</div><h1>${t}</h1>`
const forms = { edwards: 'Tragicomedy', gallathea: 'Pastoral', horestes: 'Interlude' }
const names = {
  book: 'Book',
  plays: 'Muse',
  visits: 'Visits',
  day: 'Day',
}
const zoom = { setup: 'Idea', plot: 'Acts', scene: 'Scenes', lines: 'Lines' }
const gesture = {
  speak: 'Speech',
  aside: 'Aside',
  double: 'Double take',
  bow: 'Bow',
  angry: 'Angry',
  shrug: 'Shrug',
  stumble: 'Stumble',
  silent: 'Silence',
}
const flow = playwrightViews
const tab = (code, label, selected) =>
  button('go:' + code, label, selected ? 'on' : '', selected ? 'aria-current="page"' : '')
function download(name, text, type = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}

export function installWriting(host) {
  const ambient = document.createElement('style')
  ambient.textContent =
    backdrop +
    `
    body[data-sitting] :is(#hud,#wash){visibility:hidden}
    body[data-sitting] #world{filter:blur(7px) brightness(.42) saturate(.78);transform:scale(1.045)}
    @media(prefers-reduced-motion:no-preference){body[data-sitting] #world{transition:filter .24s,transform .42s}}
  `
  document.head.append(ambient)
  const layer = document.createElement('div')
  layer.id = 'writingLab'
  document.body.append(layer)
  const root = layer.attachShadow({ mode: 'open' })
  const $ = (q) => root.querySelector(q),
    all = (q) => Array.from(root.querySelectorAll(q))
  root.innerHTML = `<style>${css}${studioStyles}${shelfStyles}</style><section id="app" hidden></section><div id="veil" hidden><div id="dialog" aria-label="Writing options" aria-modal="true" role="dialog" tabindex="-1"></div></div><button id="alert" aria-live="polite" hidden></button>`
  const app = $('#app'),
    veil = $('#veil'),
    dlg = $('#dialog')
  // No examples are inserted into a new walk. The Lab keeps its example scene.
  const demo = !!document.body.dataset.writing
  let allowAccount = false,
    strolled = 0,
    nightJob,
    currentDay,
    nightReturn = ''
  let s = initial(),
    error = false
  if (!demo) {
    s.book = []
    s.plays = [blankPlay()]
  }
  // The writing part of the game's save. An earlier ledger is adopted once.
  const store = gameSave.section('writing', {
    legacy(old) {
      const text = old.get(key)
      return text ? [{ data: readLedger(text) }] : []
    },
  })
  try {
    const data = store.read()
    if (data) s = portable(data)
  } catch {
    error = true
  }
  // The ledger's minutes are the game's clock. Everything that adds to
  // them, here or in the modules that take the ledger, moves the one clock.
  function keepTime(state, saved = false) {
    if (!saved && Number.isFinite(state.minutes)) clock.minutes = state.minutes
    Object.defineProperty(state, 'minutes', {
      get: () => clock.minutes,
      set(value) {
        clock.minutes = value
      },
      enumerable: true,
      configurable: true,
    })
    return state
  }
  // The save's own record of the hour is the later one: it is written as
  // Will walks. A ledger from before that record gives the hour instead.
  keepTime(s, restoreClock())
  let view = '',
    id = s.book[0]?.id,
    inspection = null,
    step = 0,
    carry = false,
    drawer = false,
    cleanup,
    alertTimer,
    token = '',
    job,
    modal,
    returnFocus,
    first = true
  const play = () => s.plays[s.project],
    act = () => play().acts[s.act],
    scene = () => act().scenes[s.scene],
    memory = () => s.book.find((e) => e.id === id)
  const has = (x) => s.book.some((e) => e.id === x)
  const dirty = () => s.dirty?.includes(play().id)
  let progress = draftProgress(play())
  const history = [],
    bindings = new Map()
  const sound = deskSound(host.findTone)
  let preview
  function stopPreview() {
    if (!preview) return
    const { control, label, timers, stop, markers } = preview
    preview = null
    for (const timer of timers) clearTimeout(timer)
    markers?.forEach((m) => m.removeAttribute('aria-current'))
    stop?.()
    control.textContent = label
    control.setAttribute('aria-pressed', 'false')
  }
  function listen(control, line) {
    const wasPlaying = preview?.control === control
    stopPreview()
    if (wasPlaying || !line?.tune) return
    const stop = playTune(line.tune, arrangement(line.gesture))
    if (!stop) return notify('Check Sound and the Music slider in the Guide.')
    const timers = [setTimeout(stopPreview, durationOf(line) * 1000)]
    const markers = control.closest('.tune-tools')?.querySelectorAll('[data-phrase]')
    markers?.forEach((m, i) => {
      timers.push(setTimeout(() => {
        markers[i - 1]?.removeAttribute('aria-current')
        m.setAttribute('aria-current', 'true')
      }, Number(m.dataset.phrase) * 1000))
    })
    preview = { control, label: control.textContent, stop, timers, markers }
    control.textContent = '■ Stop'
    control.setAttribute('aria-pressed', 'true')
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopPreview()
  })
  const shelf = inspirationShelf({
    state: () => s,
    play,
    scene,
    esc,
    button,
    save,
    sound,
    notify,
    drawer: showDrawer,
    setId: (value) => {
      stopPreview()
      id = value
    },
    inspect,
  })
  const reader = createReader({
    sound,
    stopPreview,
    returning: () => !!inspection,
    esc,
    button,
    note: (...args) => note(...args),
    getState: () => s,
    memory,
    time: () => timeOf(s),
    cityAction: (name, e) => connection.cityAction(name, e),
    pick: (key) => {
      id = key
    },
    save,
    host,
    close: () => open(''),
    onDraft: (ideaIds) => writeScene(ideaIds),
  })
  const market = sessions({
    host,
    state: () => s,
    has,
    collect,
    save,
    record: (label) => record(s, label),
    open,
    spend,
    sound,
    chime: (r) => field.chime(r),
    notify,
    unlock,
    time: () => timeOf(s),
  })
  const field = installField({
    market,
    openWill: () => open('person'),
    ...host,
    has,
    collect,
    notify,
    openBook: () => {
      reader.browse()
      open('book')
    },
    openDesk: () => pickScene(),
  })
  // --- A scene from ideas ---------------------------------------------------
  // The picker in the Notebook leads here, and so does “Another scene”.
  let helpers = []
  writers().then((list) => (helpers = list))
  function pickScene(first) {
    reader.startPick(first)
    open('book')
    // Whoever goes on to the plays instead still has the idea in hand.
    carry = !!first
  }
  const ideasOf = (ids) => ids.map((k) => s.book.find((e) => e.id === k)).filter(Boolean)
  async function writeScene(ideaIds, instead) {
    const ideas = ideasOf(ideaIds)
    if (!ideas.length) return
    const before = s.plays.flatMap((p) => p.acts.flatMap((a) => a.scenes)).filter((q) => q.situation && q !== instead)
    const avoid = before.map((q) => q.situation)
    // The next situation that suits the same ideas, round to the first again.
    const at = instead ? rankSituations(ideas, avoid).findIndex((sit) => sit.id === instead.situation) + 1 : 0
    const drafted = draftScene(ideas, { situationIndex: at, avoid, friends: host.house && !demo ? host.house.company().map((p) => p.id) : s.friends, turn: before.length })
    const made = await askHelper(drafted, ideas)
    if (!made) return
    dismiss()
    const next = drafted.play
    next.acts[0].scenes[0] = made
    next.title = made.title
    if (instead) {
      // The same play and scene as far as the rest of the book is concerned,
      // so that the ideas are not counted as used twice.
      remember()
      next.id = play().id
      made.id = instead.id
      next.sources.forEach((q) => (q.sceneId = made.id))
      s.plays[s.project] = next
    } else {
      const empty = s.plays.findIndex(unused)
      s.project = empty < 0 ? s.plays.push(next) - 1 : empty
      s.plays[s.project] = next
    }
    s.act = s.scene = 0
    sound(instead ? 'select' : 'accept')
    if (instead) {
      save()
      return render()
    }
    if (spend(20, 'wrote a scene, “' + next.title + '”')) return
    open('rehearse')
  }
  // Resolves to the scene to play, or to nothing if the player thinks better.
  function askHelper(drafted, ideas) {
    const who = writer(helpers)
    if (!who) return Promise.resolve(drafted.scene)
    job?.abort()
    const request = (job = new AbortController())
    return new Promise((done) => {
      request.signal.addEventListener('abort', () => done(null), { once: true })
      popup(
        head('Write a scene', 'Writing… about half a minute') +
          `<p>${ideas.map((e) => esc(e.title)).join('<br>')}</p>` +
          button('plain', 'Don’t wait', 'soft', 'title="Use the scene as first put together"'),
        (cmd) => cmd === 'plain' && done(drafted.scene),
      )
      improve(drafted, ideas, who, request.signal).then(({ scene: better, why }) => {
        if (why && why !== 'stopped') console.info('The scene was written without ' + who.name + ': ' + why)
        done(better || drafted.scene)
      })
    })
  }
  const theme = () => {
    layer.dataset.theme = String(s.settings.theme)
    layer.toggleAttribute('data-no-notes', !s.settings.learn)
  }
  theme()
  function markPlace() {
    if (view === 'setup' || flow.includes(view)) play().cursor = { view, step, act: s.act, scene: s.scene }
  }
  function save() {
    markPlace()
    progress = draftProgress(play())
    if (error) return
    let kept = false
    try {
      kept = store.write(portable(s))
      keepClock()
    } catch {
      kept = false
    }
    if (!kept) {
      error = true
      notify('Local save unavailable. Export an archive in Settings.')
    }
  }
  // Out in the street the game has one place for news and this uses it
  // (src/game/notices.js). In the writing rooms it is said here.
  function notify(msg, then, rank = '') {
    if (!view && host.say) return host.say(msg)
    const toast = $('#alert')
    clearTimeout(alertTimer)
    toast.classList.toggle('special-find', rank === 'special')
    toast.textContent = msg
    toast.hidden = false
    toast.onclick = () => {
      toast.hidden = true
      then?.()
    }
    alertTimer = setTimeout(() => (toast.hidden = true), 3300)
  }
  // Something new in the Notebook.
  function announce(e) {
    const rank = tier(e)
    const [mark, small] = e.kind === 'tune' ? ['♪', 'Learnt'] : [marks[rank] || '·', rankNames[rank]]
    const show = () => {
      id = e.id
      reader.reveal()
      open('book')
    }
    if (!view && host.find) host.find({ mark, title: e.title, small, rank, open: show })
    else notify(`${mark} ${e.title} · ${small}`, show, rank)
  }
  function unlock(occasion, intoxication = s.intoxication) {
    const earned = discoverSpecials({ ...s, intoxication }, occasion)
    if (!earned.length) return
    for (const entry of earned) {
      collect(entry, 'import')
      record(s, entry.id === 'dream' ? 'dreamt of a waterman under London Bridge' : findEvent(entry))
    }
    save()
    sound('special')
    announce(earned.at(-1))
  }
  function collect(e, mode) {
    if (has(e.id)) return false
    s.book.unshift({
      kind: 'observation',
      tags: [],
      acquired: timeOf(s),
      rarity: 'common',
      source: 'Imagined encounter',
      ...e,
    })
    if (mode === 'import') return true
    record(s, findEvent(e))
    if (mode === 'listen') {save(); return true}
    if (e.acquired !== 'Example') {
      if (tier(e) === 'special') sound('special')
      else field.chime(e.rarity)
    }
    save()
    if (mode === 'quiet') {
      announce(e)
    } else {
      id = e.id
      reader.reveal()
      open('book')
    }
    if (/^(whisper|look-|talk-)/.test(e.id)) unlock('find')
    return true
  }
  function edit() {
    if (!dirty()) (s.dirty ??= []).push(play().id)
    save()
    if ($('#commit')) $('#commit').disabled = false
  }
  function clearDirty() {
    s.dirty = (s.dirty || []).filter((v) => v !== play().id)
  }
  const rememberEvent = (phrase) => {
    if (record(s, phrase)) save()
  }
  const dayNumber = () => Math.floor(s.minutes / 1440)
  function openAlmanack(index, back = view) {
    currentDay = index
    nightReturn = back === 'almanack' ? '' : back
    open('almanack')
  }
  function lastLeaf() {
    const days = s.days.slice()
    if (nightReturn || !days.length)
      days.push({
        index: dayNumber(),
        events: s.today,
        account: account(s.today),
        live: true,
        engine: 'Today so far',
      })
    return days
  }
  function closeDay(index, intoxication) {
    vitality.heal()
    $('#alert').hidden = true
    const entry = finishDay(s, index)
    // A new day: the light follows the clock again.
    clock.hold(null)
    save()
    nightJob?.abort()
    const remote = allowAccount && s.settings.provider !== 'off'
    entry.pending = remote
    openAlmanack(index, '')
    unlock('sleep', intoxication)
    if (!remote) return
    const job = (nightJob = new AbortController()),
      owner = s
    accountOfDay(entry.events, { ...s.settings, token }, job.signal, entry.account)
      .then((result) => {
        if (owner !== s || job.signal.aborted) return
        entry.account = result.value
        entry.engine = result.engine
      })
      .catch(() => {})
      .finally(() => {
        entry.pending = false
        if (owner === s) {
          save()
          if (view === 'almanack') cleanup?.refresh?.()
        }
      })
  }
  function bedtime() {
    const index = dayNumber()
    record(s, 'retired for the night')
    const before = s.intoxication
    rest(s)
    closeDay(index, before)
  }
  function spend(cost, event) {
    const index = dayNumber()
    if (event) record(s, event)
    if (view === 'visits' || view === 'conversation') unlock('visit')
    const before = s.intoxication
    const sleeping = tick(s, cost)
    if (sleeping || index !== dayNumber()) {
      if (sleeping) record(s, 'fell asleep from exhaustion', s.minutes - 480)
      else rest(s)
      closeDay(index, before)
      return true
    }
    clock.hold(null)
    save()
    if ($('#clock')) $('#clock').textContent = timeOf(s)
    return false
  }
  function remember() {
    history.push({ idx: s.project, p: structuredClone(play()), act: s.act, scene: s.scene, dirty: !!dirty() })
    if (history.length > 30) history.shift()
  }
  function change(fn, cost = 10) {
    remember()
    const anchor = view === 'platt' ? scene() : null
    fn()
    if (anchor)
      play().acts.forEach((a, i) => {
        const j = a.scenes.indexOf(anchor)
        if (j !== -1) {
          s.act = i
          s.scene = j
        }
      })
    const activity =
      view === 'platt'
        ? 'rearranged the plot'
        : view === 'rehearse'
          ? 'adopted an actor’s variation'
          : view === 'scene'
            ? 'worked on a scene'
            : 'revised his draft'
    if (!spend(cost, activity)) render(true)
  }
  function undo() {
    const at = history.findLastIndex((item) => item.idx === s.project)
    const prev = at < 0 ? null : history.splice(at, 1)[0]
    if (!prev) return
    s.project = prev.idx
    s.plays[s.project] = prev.p
    s.act = prev.act
    s.scene = prev.scene
    if (prev.dirty) edit()
    else clearDirty()
    save()
    render(true)
    notify('Draft restored.')
  }
  function open(where) {
    if (inspection && view === 'book' && where === '') return returnToDesk(false)
    if (view === 'book' && where !== 'book') inspection = null
    if (['person', 'shop', 'conversation'].includes(where)) sound('fold')
    if ((where === 'book' || where === 'plays' || where === 'scope') && !view) sound('open')
    if (!where && view) sound('close')
    if (where === 'book') connection.sync()
    if (where === 'visits') unlock('visit')
    if (where !== 'plays') carry = false
    if (!view) {
      host.leave()
      document.querySelector('main')?.setAttribute('inert', '')
    }
    if (where === 'scope') {
      reader.startPick()
      where = 'book'
    }
    if (where === 'plays' && view !== 'book') carry = false

    if (!view) $('#alert').hidden = true
    const old = view
    view = where
    if (old !== view) drawer = false
    if (s.act < 0 || !act()) s.act = 0
    if (!scene()) s.scene = 0

    if (where === 'setup') step = Math.min(step, play().confirmed, 3)
    render()
    if (!view) document.querySelector('main')?.removeAttribute('inert')
    if (first && view) {
      first = false
      if (error) notify('Could not read local save. Use Settings to export this session.')
    }
  }
  function dismiss() {
    job?.abort()
    job = null
    modal = null
    if (!veil.hidden) {
      app.inert = false
      veil.hidden = true
      dlg.innerHTML = ''
      returnFocus?.focus?.({ preventScroll: true })
    }
  }
  function popup(html, handler) {
    if (veil.hidden) returnFocus = root.activeElement
    $('#alert').hidden = true
    dlg.innerHTML = button('dismiss', '×', 'x', 'aria-label="Close"') + html
    dlg.scrollTop = 0
    modal = handler
    app.inert = true
    veil.hidden = false
    dlg.focus({ preventScroll: true })
  }
  function evidence(k) {
    if (!s.settings.learn) {
      notify('Enable reading notes in Settings.')
      return
    }
    const e = Object.hasOwn(library, k) && library[k]
    if (!e) return
    popup(`${head(esc(e.date), esc(e.title))}
   ${e.quote ? '<blockquote>' + esc(e.quote) + '</blockquote>' : ''}<p>${esc(e.body)}</p>
   <div class="links"><a target="_blank" rel="noreferrer" href="${esc(e.link)}">${esc(e.credit)} ↗</a>
   ${e.further ? '<a target="_blank" rel="noreferrer" href="' + esc(e.further) + '">' + esc(e.more) + ' ↗</a>' : ''}</div>
   ${button('sources', 'All reading notes', 'soft')}`)
  }
  const note = (k, l = 'Read the source ↗') =>
    s.settings.learn && Object.hasOwn(library, k) ? button('read:' + k, l, 'link') : ''
  function sources() {
    popup(
      head('Evidence & invention', 'Reading notes') +
        '<div class="links">' +
        Object.entries(library)
          .map(([k, v]) => note(k, esc(v.title) + ' ↗'))
          .join('') +
        '</div>',
    )
  }
  function showDrawer(value) {
    const studio = $('.studio')
    if (!studio || drawer === value) return
    drawer = value
    sound(value ? 'open' : 'close')
    studio.classList.toggle('expanded', value)
    if (value) {
      const area = $('.paper'),
        target = $('[data-drop]:focus-within') || $('[data-drop]')
      if (target) area.scrollTop += target.getBoundingClientRect().top - area.getBoundingClientRect().top - 12
    }
  }
  function inspect(entry) {
    if (!entry) return
    inspection = { view, drawer, id, scroll: $('.paper').scrollTop }
    id = entry.id
    reader.reveal()
    sound('open', tier(entry))
    open('book')
  }
  function returnToDesk(use) {
    const prior = inspection,
      entry = memory()
    inspection = null
    if (use && entry) shelf.reset(entry)
    else id = prior.id
    sound('close')
    open(prior.view)
    $('.paper').scrollTop = prior.scroll
    if (!use && prior.drawer) showDrawer(true)
    if (use && entry?.packet) packet(entry)
  }
  function helpShelf(hints) {
    popup(`<div class="i-hints"><h2>Ideas</h2><p>Pick a row, then choose Suggest. Drag directly onto a field, or add up to three with + or Shift-click. Click a rarity twice to see everything again.</p>
     <p>Use / to search, ↑ ↓ to browse, ← → to filter and Enter to select. Press Space, double-click or use the eye to inspect.</p>
     <p>Automatic order shows whole plots first. Once the premise is set it follows the field and your play. Choose another order to keep the list steady.</p>
     <p>✦ A distinctive idea can improve a rehearsal when it suits the scene, and a ❖ brilliant one more so. Some brilliant entries hold a whole group of ideas to review together.</p>
     ${hints.length ? '<hr><h2>Where to look</h2>' + hints.map((h) => `<h3>${esc(h.title)}</h3><p>${esc(h.hint)}</p>`).join('') : ''}</div>`)
  }
  function enterPlay(index) {
    if (!s.plays[index]) return
    const last = s.project
    s.project = index
    const p = play(),
      cursor = p.cursor
    s.act = cursor?.act ?? (index === last ? s.act : 0)
    s.scene = cursor?.scene ?? (index === last ? s.scene : 0)
    step = cursor?.step ?? Math.min(p.confirmed, 3)
    const chosen = carry && memory()
    shelf.reset(chosen || null)
    carry = false
    const dest = cursor?.view ?? (p.confirmed === 4 ? 'plot' : 'setup')
    const canSetTune = chosen?.kind === 'tune' && permitted('lines', p, scene()) === 'lines'
    open(canSetTune ? 'lines' : chosen && !zoom[dest] ? 'plot' : dest)
    if (chosen?.packet) packet(chosen)
  }
  function newPlay() {
    const empty = s.plays.findIndex(unused)
    if (empty >= 0) return enterPlay(empty)
    if (s.plays.length >= 500) return notify('This archive already holds 500 plays.')
    enterPlay(s.plays.push(blankPlay()) - 1)
  }
  function noteForm(existing) {
    popup(
      `${head('Notebook', 'Your own words')}
  <label>Title<input id="ntitle" value="${esc(existing?.title)}" placeholder="A thought in the street"></label>
  <label>Note<textarea id="ntext" rows="5">${esc(existing?.text)}</textarea></label>
  <label>Tags, separated by commas<input id="ntags" value="${esc(existing?.tags.join(', '))}"></label>
  ${button('write', 'Write it down', 'primary')}`,
      (cmd) => {
        if (cmd !== 'write') return
        const text = $('#ntext').value.trim()
        if (!text) return $('#ntext').focus()
        const e = {
          title: $('#ntitle').value.trim() || text.slice(0, 36),
          text,
          tags: $('#ntags')
            .value.split(',')
            .map((x) => x.trim())
            .filter(Boolean),
        }
        if (existing) {
          Object.assign(existing, e)
          save()
          render(true)
        } else collect({ id: uid(), kind: 'note', ...e, source: 'Written by you', place: 'London' })
      },
    )
    $('#ntitle').focus()
  }

  function bind(k, obj, prop, field, label, role = 0, extra = '') {
    const locked = play().locks.includes(k)
    bindings.set(k, { k, obj, prop, field, label, role })
    const value = view === 'setup' ? pending(play(), k) : obj[prop]
    const placeholders = {
      act1: 'Who wants what?',
      act2: 'What stands in the way?',
      act3: 'What turns the action?',
      act4: 'What does it cost?',
      act5: 'How does it end?',
      title: 'Working title',
      setting: 'A place and a time',
      theme: 'What question drives the play?',
      conflict: 'What stands in the way?',
      scene: 'What happens in this scene?',
      character: 'Name',
      motive: 'What do they want?',
    }
    const hint = obj.gesture === 'song' ? 'Write the words here…' : obj.tune ? 'Optional stage direction…' : placeholders[field] || 'Begin here…'
    const attrs = `data-input="${k}" aria-label="${esc(label)}" placeholder="${hint}" ${locked ? 'disabled' : ''}`
    const simple = view === 'setup' && step < 3
    const editor =
      field === 'genre'
        ? genreOptions([...new Set([...genres(s), play().genre].filter(Boolean))], value, locked, esc)
        : ['title', 'character'].includes(field)
          ? `<input ${attrs} value="${esc(value)}">`
          : `<textarea ${attrs} rows="${field === 'direction' ? 1 : 2}">${esc(value)}</textarea>`
    return `<div class="target t-${field}" data-drop="${k}"><div class="tools label">${simple ? `<h1>${prompts[step]}</h1>` : `<span>${esc(label)}</span>`}${extra}<span class="grow"></span>
      ${locked ? button('lock:' + k, 'Unlock', 'link') : ''}
      ${button('ask:' + k, '✧ Suggest', 'ask', 'aria-label="Suggest ' + esc(label) + '" ' + (locked ? 'disabled' : ''))}</div>${editor}</div>`
  }
  function topBinding(k) {
    return k.startsWith('act') ? [play().acts[Number(k.slice(-1)) - 1], 'text'] : [play(), k]
  }
  const stageCost = () => (changed(play(), step) ? 10 : 0)
  function nextLabel() {
    return (
      (play().confirmed === 4 ? 'Save & return' : step === 3 ? 'Plan the acts' : 'Continue') +
      (stageCost() ? ' · 10 min' : '') +
      ' →'
    )
  }
  function ready() {
    const p = play()
    return (
      valid(p, step) &&
      (step !== 1 || pending(p, 'genre') === p.genre || genres(s).includes(pending(p, 'genre')))
    )
  }
  function refreshChoice() {
    const next = $('[data-do="advance"]')
    next.disabled = !ready()
    next.textContent = nextLabel()
  }
  const prompts = ['What will you call it?', 'Choose a genre', 'Where and when?', 'What is at stake?']
  function stage() {
    const p = play()
    return `<section class="setup-page">
      ${rail(p, step, button)}
      <div class="setup-body">
       ${step === 0 ? `<div class="pen-rule">${engraving('quill')}</div>` : ''}
       ${step && p.title ? `<p class="work-title">${esc(p.title)}</p>` : ''}
       ${step === 3 ? `<h1>${prompts[step]}</h1>` : ''}
       ${choices[step].map((k) => bind(k, p.edits, k, k, titleKeys[k])).join('')}
       ${step === 1 ? button('forms', 'Discover more genres ↗', 'link study-link') : ''}
       <div class="steps-foot">
        ${p.confirmed === 4 ? button('go:plot', '← Acts', 'link') : step ? button('step:' + (step - 1), '← Back', 'link') : button('go:plays', '‹ Your plays', 'link')}
        ${button('advance', nextLabel(), 'primary', ready() ? '' : 'disabled')}
       </div>
      </div>
    </section>`
  }
  function advance() {
    if (view !== 'setup' || !ready()) return
    const p = play(),
      cost = stageCost()
    sound('accept')
    const event = [
      'chose a title for his play',
      'settled on a genre',
      'chose a setting',
      'set down the central question and predicament',
    ][step]
    if (cost) {
      remember()
      const old = history.at(-1).p
      for (const k of choices[step]) delete old.edits[k]
      old.proposals = old.proposals?.filter((ref) => !choices[step].some((k) => titleKeys[k] === ref.field))
    }
    for (const k of choices[step]) {
      const value = pending(p, k).trim()
      for (const proposed of p.proposals || []) {
        if (proposed.field !== titleKeys[k] || value === p[k]) continue
        const engine = proposed.engine + (value !== proposed.value ? ' + player edit' : '')
        p.sources.push({ ...proposed, engine, value })
      }
      clearProposal(k)
      p[k] = value
      delete p.edits[k]
    }
    p.confirmed = Math.max(p.confirmed, step + 1)
    if (p.confirmed === 4) view = 'plot'
    else step++
    markPlace()
    if (cost && spend(cost, event)) return
    render(true)
    $('.paper').scrollTop = 0
  }
  function outline() {
    const p = play()
    return `<div class="act-plan"><div class="act-heading"><h2>${esc(displayTitle(p))}</h2>${button('step:0', 'Edit idea', 'link')}</div>
    <div class="premise">${choices
      .slice(1)
      .map((keys, i) =>
        button(
          'step:' + (i + 1),
          esc(
            keys
              .map((k) => p[k])
              .filter(Boolean)
              .join(' '),
          ) || 'Edit ' + titleKeys[keys[0]],
          'link',
          'title="Edit ' + titleKeys[keys[0]] + '"',
        ),
      )
      .join('')}</div>
    <div class="act-heading"><h3>Five acts</h3>${button('patterns', 'Remembered plots ↗', 'link')}</div>
    <div class="outline">${numbers
      .map((num, i) => {
        const k = 'act' + (i + 1)
        return bind(k, ...topBinding(k), k, titleKeys[k], 0, button('act:' + i, 'Scenes →', 'link'))
      })
      .join('')}</div></div>`
  }
  function whichScene() {
    return `<select id="act" aria-label="Act">${numbers.map((n, i) => opt(i, 'Act ' + n, s.act)).join('')}</select>
   ${
     scene()
       ? `<select id="scene" aria-label="Scene">${act()
           .scenes.map((q, i) => opt(i, i + 1 + ' · ' + (q.title || 'Untitled'), s.scene))
           .join('')}</select>`
       : ''
   }${scene() ? button('addScene', '＋ Scene', 'link') : ''}`
  }
  function scenes() {
    const q = scene()
    if (!q) return empty()
    return `<div class="target"><div class="cap">Scene title</div><input id="sceneTitle" aria-label="Scene title" value="${esc(q.title)}"></div>
   ${bind(q.id + '-plot', q, 'action', 'scene', 'What changes?')}
   <div class="roles">${q.roles.map((r, i) => '<div>' + bind(q.id + '-role' + i, r, 'name', 'character', 'Role ' + (i + 1), i) + bind(q.id + '-motive' + i, r, 'motive', 'motive', 'Motive', i) + '</div>').join('')}</div>
   <div class="tools scene-next"><span class="scene-help" ${canWrite(q) ? 'hidden' : ''}>Describe what changes and name at least one role to start the dialogue.</span>${button('go:lines', 'Write dialogue →', 'primary', canWrite(q) ? '' : 'hidden')}</div>`
  }
  const empty = () =>
    `<div class="page">${head('Act ' + numbers[s.act], 'An empty stage')}<p>${esc(act().text)}</p>${button('addScene', '＋ First scene', 'primary')}</div>`
  function lines() {
    const q = scene()
    if (!q) return empty()
    const known = airs(s.book)
    const choices = known.length ? { ...gesture, ...music } : gesture
    function tuneTools(l, i) {
      if (!l.tune) return ''
      const locked = play().locks.includes(q.id + '-line' + i)
      return `<div class="tools tune-tools">
        ${tuneSelect(l, i, known, esc, locked)}
        ${button('listen:' + i, '▶ Listen', 'link', 'aria-pressed="false"')}
        <small>${Math.round(durationOf(l))} sec</small>
        ${l.gesture === 'song' ? '<small>Try one line per phrase. ' + phraseGuide(l.tune).map(({at, count}) => `<span data-phrase="${at}">${count} notes</span>`).join(' · ') + '</small>' : ''}
      </div>`
    }
    return `<h2>${esc(q.title)}</h2>${q.lines
      .map(
        (l, i) => `<div class="cue">
    <div class="tools"><select data-who="${i}" aria-label="Speaker">${q.roles.map((r, k) => opt(k, r.name.trim() || 'Role ' + (k + 1), l.speaker)).join('')}</select>
    <select data-motion="${i}" aria-label="Stage business">${Object.entries(choices)
      .map(([k, x]) => opt(k, x, l.gesture))
      .join('')}</select>
    ${button('up:' + i, '↑', 'link', `aria-label="Move earlier" ${i ? '' : 'disabled'}`)}${button('del:' + i, '×', 'link', 'aria-label="Remove cue"')}</div>
   ${tuneTools(l, i)}
   ${bind(q.id + '-line' + i, l, 'text', spoken(l) ? 'dialogue' : 'direction', l.gesture === 'song' ? 'Song words' : spoken(l) ? 'Speech' : 'Direction', l.speaker)}</div>`,
      )
      .join('')}
    <div class="tools">${button('add', '＋ Speech', 'soft')}${button('direction', '＋ Direction', 'soft')}${known.length ? button('music', '＋ Music', 'soft') : ''}${button('go:rehearse', 'Rehearse →', 'primary', hasLines(q) ? '' : 'hidden')}</div>`
  }
  function studio() {
    return `<div class="studio ${drawer ? 'expanded' : ''}">
    ${shelf.shell()}
    <div class="sheet"><div class="ribbon tools">${shelf.ribbon()}</div>
     <div class="paper">${view === 'setup' ? stage() : view === 'plot' ? outline() : view === 'scene' ? scenes() : lines()}</div>
     </div></div>`
  }
  function clearProposal(key) {
    const p = play()
    if (p.proposals) p.proposals = p.proposals.filter((ref) => ref.field !== titleKeys[key])
  }
  function source(entries, f, v, engine, stagingKey) {
    if (stagingKey) clearProposal(stagingKey)
    const refs = stagingKey ? (play().proposals ??= []) : play().sources
    for (const e of Array.isArray(entries) ? entries : [entries])
      refs.push({
        sceneId: ['scene', 'lines'].includes(view) && engine !== 'Packet' ? scene()?.id : undefined,
        id: e.id,
        title: e.title,
        field: f,
        source: e.source || 'Original',
        value: v,
        engine,
      })
  }
  async function ask(k, variant = 0) {
    const b = bindings.get(k)
    if (!b || play().locks.includes(k)) return notify('Unlock this field to change it.')
    const chosen = shelf.selected()
    if (!chosen.length && b.obj.gesture === 'song') {
      const song = s.book.find((entry) => entry.id === 'tune-' + b.obj.tune)
      if (song) chosen.push(song)
    }
    const e = chosen[0]
    if (!e) {
      if ($('.ribbon .mobile')?.getClientRects().length) showDrawer(true)
      else $('#search')?.focus()
      sound('tick')
      return notify('Choose an idea first.')
    }
    const { obj, prop, field: f, label, role } = b,
      old = view === 'setup' ? pending(play(), k) : obj[prop]
    job?.abort()
    const request = (job = new AbortController())
    popup(head('The Muse', esc(e.title)) + '<p>Trying a thought…</p>' + button('dismiss', 'Cancel'))
    try {
      const res = await suggest({
        entry: e,
        field: f,
        play: view === 'setup' ? { ...play(), ...play().edits } : play(),
        scene: scene() || {},
        role,
        variant,
        context: chosen.slice(1),
        combine: chosen.length > 1,
        settings: { ...s.settings, token },
        intoxication: s.intoxication,
        unlocked: genres(s),
        signal: request.signal,
      })
      if (
        job !== request ||
        request.signal.aborted ||
        (view === 'setup' ? pending(play(), k) : obj[prop]) !== old
      )
        return
      const { engine, value } = res
      popup(
        `${head(esc(engine) + ' &nbsp; · &nbsp; ' + esc(label), esc(chosen.map((entry) => entry.title).join(' + ')))}
   ${chosen.map((entry) => `<blockquote class="pick-extract">${esc(entry.text)}</blockquote>${ideaWorth(entry) ? '<p class="rare-tip">' + ideaWorth(entry) + '</p>' : ''}`).join('')} 
   ${old ? '<small>In the draft</small><p>' + esc(old) + '</p>' : ''}
   <label>New suggestion${f === 'genre' ? '<select id="proposal">' + options(genres(s), value) + '</select>' : '<textarea rows="3" id="proposal">' + esc(value) + '</textarea>'}</label>
   <div class="tools">${button('accept', view === 'setup' ? 'Use suggestion' : 'Accept · 10 min', 'primary')}${button('again', 'Another')}${button('dismiss', 'Leave it', 'link')}</div>
   ${s.settings.echoes && e.id === 'snail' ? note('snail', 'An echo in Venus and Adonis ↗') : ''}`,
        (cmd) => {
          if (cmd === 'again') return ask(k, variant + 1)
          if (cmd !== 'accept') return
          const v = $('#proposal').value.trim()
          if (!v) return notify('Write something or try another suggestion.')
          if (old === v) {
            dismiss()
            return notify('Already in the draft. No time spent.')
          }
          if (view === 'setup') {
            obj[prop] = v
            source(chosen, label, v, engine + (v === value ? '' : ' + player edit'), k)
            sound('accept')
            return render(true)
          }
          change(() => {
            obj[prop] = v
            source(chosen, label, v, engine + (v === value ? '' : ' + player edit'))
          })
          sound('accept')
        },
      )
    } catch (err) {
      if (job === request && err.name !== 'AbortError') {
        dismiss()
        notify('No suggestion this time. Your draft is unchanged.')
      }
    }
  }
  function packet(e) {
    const seed = e.packet
    const addScene =
      seed.scene &&
      seed.character &&
      !act().scenes.some((q) => q.action === seed.scene) &&
      act().scenes.length < 500
    const entries = Object.entries(e.packet).filter(
      ([k, v]) => Object.hasOwn(titleKeys, k) && typeof v === 'string',
    )
    popup(
      (e.kind === 'packet' ? '<div class="packet-mark">' + woodcut(e) + '</div>' : '') +
        head(e.kind === 'packet' ? '❖ A brilliant idea' : 'Proposed changes', esc(e.title)) +
        '<p>Only empty fields are selected. Check any existing text you want to replace.</p>' +
        entries
          .map(([k, v]) => {
            const [obj, prop] = topBinding(k),
              locked = play().locks.includes(k) || (k === 'genre' && !genres(s).includes(v))
            const old = play().edits[k] ?? obj[prop]
            return `<label class="offer"><input type="checkbox" data-part="${k}" ${locked ? 'disabled' : old ? '' : 'checked'}><span><small>${titleKeys[k]} ${locked ? '· unavailable' : ''}</small>${old ? '<del>' + esc(old) + '</del>' : ''}${esc(v)}</span></label>`
          })
          .join('') +
        (addScene
          ? `<label class="offer offer-scene"><input type="checkbox" id="packetScene"><span><small>Add a scene in Act ${numbers[s.act]}</small>
         ${esc(seed.scene)}<br><i>${esc(seed.character)} · ${esc(seed.motive)}</i>
         ${seed.dialogue ? '<br>“' + esc(seed.dialogue) + '”' : ''} ${seed.direction ? '<br><i>[' + esc(seed.direction) + ']</i>' : ''}</span></label>`
          : '') +
        `<div class="tools packet-foot">${button('dismiss', 'Cancel', 'link')}${button('apply', 'Use selected · 20 min', 'primary')}</div>`,
      (cmd) => {
        if (cmd !== 'apply') return
        const keys = all('[data-part]:checked').map((el) => el.dataset.part)
        const includeScene = addScene && $('#packetScene')?.checked
        if (!keys.length && !includeScene) return notify('Select at least one field.')
        sound('accept')
        change(() => {
          for (const k of keys) {
            const [obj, prop] = topBinding(k)
            clearProposal(k)
            delete play().edits[k]
            obj[prop] = e.packet[k]
            source(e, titleKeys[k], e.packet[k], 'Packet')
          }
          if (includeScene) {
            const q = blankScene(e.title)
            q.action = seed.scene
            q.roles[0] = { name: seed.character, motive: seed.motive || '' }
            q.roles[1].name = ''
            q.lines = [{ text: seed.dialogue || '', speaker: 0, gesture: 'speak' }]
            if (seed.direction) q.lines.push({ text: seed.direction, speaker: 0, gesture: 'silent' })
            act().scenes.push(q)
            for (const [field, value] of [
              ['What changes?', q.action],
              ['Role 1', seed.character],
              ['Motive', seed.motive],
              ['Speech', seed.dialogue],
              ['Direction', seed.direction],
            ]) {
              if (value)
                play().sources.push({
                  id: e.id,
                  title: e.title,
                  sceneId: q.id,
                  field,
                  value,
                  source: e.source || 'Packet',
                  engine: 'Packet',
                })
            }
          }
        }, 20)
      },
    )
  }
  function patternMenu(learn = false) {
    popup(
      head('Memory of the stage', learn ? 'More genres' : 'Remembered plots') +
        Object.entries(patterns)
          .map(
            ([k, [title, ...steps]]) =>
              `<div class="sample"><h3>${esc(title)}</h3><p>${esc(steps[0])}</p><div class="tools">${learn ? (forms[k] ? (s.unlocked.includes(forms[k]) ? '<small>✓ ' + forms[k] + '</small>' : button('study:' + k, 'Study ' + forms[k] + ' · 20 min')) : k === 'revenge' ? button('go:visits', 'Visit Kyd →') : '') : button('pattern:' + k, 'Compare acts')}${note(k)}</div></div>`,
          )
          .join('') +
        (learn ? '<p>Free invention opens at 50 intoxication. Your draft survives when it fades.</p>' : ''),
      (cmd) => {
        const [a, k] = cmd.split(':')
        if (a === 'study') {
          s.unlocked.push(forms[k])
          field.chime('rare')
          if (!spend(20, 'studied the form of ' + forms[k].toLowerCase())) {
            render()
            notify('✦ Learned ' + forms[k])
          }
        }
        if (a === 'pattern')
          packet({
            id: k,
            title: patterns[k][0],
            source: library[k].title,
            packet: Object.fromEntries(patterns[k].slice(1).map((v, i) => ['act' + (i + 1), v])),
          })
      },
    )
  }

  // The debt, and the men who share it (src/suit/).
  const found = (list) =>
    `<dl class="seven">${list.map((m) => `<dt>${esc(m.name)}${m.with ? ' <small>with you</small>' : ''}</dt><dd>${esc(m.where) || 'You do not know where he is.'}</dd>`).join('')}</dl>`
  function owing({ owed, paid, by, men, circle }) {
    const line = owed
      ? `You owe Anthony Warman and Hector Grymes ${price(owed)}${by ? '. The next court day is ' + by : '. The last court day is past'}.${paid ? ' You have paid ' + price(paid) + '.' : ''}`
      : 'The debt to Warman and Grymes is paid.'
    return `<div class="sample"><h2>The debt</h2><p>${line}</p>
   ${found(men)}
   <div class="tools">${button('writ', 'Read the suit')}</div></div>
   ${circle.length ? `<details class="sample"><summary>Players and writers you know of (${circle.length})</summary>${found(circle)}</details>` : ''}`
  }
  function day() {
    const meter = (n, v) =>
      `<div class="meter"><span class="cap">${n} &nbsp; ${v}</span><meter min="0" max="100" value="${v}"></meter></div>`
    return `<div class="page"><div class="cap">Will’s day &nbsp; · &nbsp; 1593</div><h1>${timeOf(s)}</h1>
   <div class="tools">${meter('Energy', s.energy)}${meter('Intoxication', s.intoxication)}</div>${host.sought?.() ? '<p>' + esc(host.sought()) + '</p>' : ''}
   <p>${s.intoxication >= 90 ? 'Words spill into nonsense.' : s.intoxication >= 68 ? 'Strange things speak.' : s.intoxication >= 35 ? 'Dreams intrude on the page.' : 'A clear head.'} ${s.intoxication >= 50 ? 'Free invention is open.' : 'Free invention opens at 50.'}</p>
   ${host.suit ? owing(host.suit.account()) : ''}
   <div class="sample"><h2>At the lodging</h2><p>Typing costs no time. Commit a revision, go visiting or rehearse to move the clock. At zero energy Will falls asleep. Sleep closes the day in the Almanack and carries him through to morning.</p>
   <div class="tools">${button('rest', 'Sleep until morning', 'primary')}${button('almanack', 'Read Almanack')}${button('go:visits', 'Visit someone →')}</div></div>
   ${
     demo
       ? `<div class="sample"><h2>At the tavern & apothecary</h2><p>Try the effects on the Muse. Each choice takes 10 minutes. These are fictional game effects.</p>
   <div class="tools">${['Ale', 'Wine', 'Tobacco', 'Opium', 'Henbane'].map((v, i) => button('effect:' + i, v)).join('')}</div></div>`
       : `<div class="sample"><h2>At the stalls</h2><p>Look for Walter’s mortar in Cheapside, or follow the book sign to Ruth at St Paul’s. Trade, take on work or study what you have bought.</p>${button('go:person', 'Will’s satchel & skills')}</div>`
   }
   ${demo ? `<div class="sample"><h2>A rival’s lodging</h2>
   ${has(stolen.id) ? '<p>The play is missing. Someone saw Will leave. Its owner has begun asking questions.</p>' : '<p>A play lies unattended. Steal it to borrow nine parts of an outline and raise suspicion.</p>' + button('steal', 'Take the manuscript · 30 min', 'soft')}</div>` :
   `<div class="sample"><h2>Light fingers</h2><p>Press Z to look for loose purses, letters and plays. Watch who turns your way. Q throws a pebble. Slip out of sight with your find, then try the lines at your desk.</p>
   ${button('magpie', 'Visit the players’ lodgings')}</div>`}
   <div class="sample"><h2>In the parish</h2><p>Press P outside the green door and look for the snail. Sneak with Z at the pump. Jump into the parrot’s path, or look for the coffer. L opens the book and U calls the Muse.</p>${button('walk', 'Step outside →')}</div></div>`
  }
  function settings() {
    const q = s.settings
    const select = (k, label, pairs) =>
      `<label>${label}<select id="${k}">${Object.entries(pairs)
        .map(([v, label]) => opt(v, label, q[k]))
        .join('')}</select></label>`
    popup(
      `${head('Book & Muse', 'Settings')}<div class="swatches">${themes.map((t, i) => button('theme:' + i, esc(t), q.theme === i ? 'on' : '', 'data-theme="' + i + '" aria-pressed="' + (q.theme === i) + '"')).join('')}</div>
   <div class="tools">${button('learn', (q.learn ? '✓ ' : '') + 'Reading notes')}${button('echoes', (q.echoes ? '✓ ' : '') + 'Literary echoes')}${note('art', 'About the pictures ↗')}</div>
   ${reader.settings()}<hr><h3>The Muse</h3><div class="tools">${select('assistance', 'Help', { spark: 'Spark', collaborator: 'Collaborator', poet: 'Company Poet' })}
   ${select('fidelity', 'Source fidelity', { low: 'Low', medium: 'Medium', high: 'High' })}</div>
   ${helpers.length ? `<label>Scenes and answers are written with<select id="helper">${[...helpers.map((w) => [w.id, w.name]), ['none', 'No model']].map(([v, name]) => opt(v, name, writer(helpers)?.id || 'none')).join('')}</select></label>` : ''}
   ${select('provider', 'Connection for this session', { off: 'Offline · no model', luna: 'Luna 6', astra: 'Astra 6.3', gemini: 'Gemini 4', local: 'Local', custom: 'Custom' })}
   <div id="connect" ${q.provider === 'off' ? 'hidden' : ''}>
   <label class="reader-size"><input type="checkbox" id="writeAccount" ${allowAccount ? 'checked' : ''}> Write the Almanack at bedtime</label><p>When enabled, the same endpoint receives up to 35 event descriptions each night. Private note text and scripts are excluded from the nightly request.</p><p>Use a trusted chat-completions endpoint. A Muse suggestion sends the play outline, current scene excerpt and the one to three ideas you select. Model names are presets. Check the real ID with your provider.</p>
   <label>Full URL<input id="endpoint" placeholder="https://…" value="${esc(q.endpoint)}" autocomplete="off"></label>
   <label>Model ID<input id="model" value="${esc(q.model)}"></label>
   <label>Temporary access token<input id="token" type="password" autocomplete="off" placeholder="Optional · held in memory"></label></div>
   ${button('preferences', 'Apply settings', 'primary')}
   <hr><h3>Your work</h3><p>${error ? 'Local saves unavailable. Export before closing.' : 'Drafts save in this browser. Keep an archive before changing browsers or moving files.'}</p>
   <div class="tools">${button('script', 'Script ↓')}${button('archive', 'Archive ↓')}${button('import', 'Restore…')}<input type="file" accept=".json" id="file" hidden></div>`,
      (cmd) => {
        if (cmd === 'preferences') {
          reader.apply(root)
          if ($('#helper')) chooseWriter($('#helper').value)
          nightJob?.abort()
          allowAccount = $('#writeAccount').checked && $('#provider').value !== 'off'
          q.provider = $('#provider').value
          q.assistance = $('#assistance').value
          q.fidelity = $('#fidelity').value
          q.model = $('#model').value.trim()
          const url = $('#endpoint').value.trim()
          token = q.provider === 'off' ? '' : $('#token').value || (q.endpoint === url ? token : '')
          q.endpoint = url
          save()
          render(true)
        }
        if (cmd === 'import') $('#file').click()
        if (cmd.startsWith('theme:') || ['learn', 'echoes'].includes(cmd)) {
          if (cmd.startsWith('theme:')) {
            q.theme = Number(cmd.split(':')[1])
            theme()
            all('.swatches button').forEach((b, i) => {
              b.classList.toggle('on', i === q.theme)
              b.setAttribute('aria-pressed', String(i === q.theme))
            })
          } else {
            q[cmd] = !q[cmd]
            if (cmd === 'learn') layer.toggleAttribute('data-no-notes', !q.learn)
            const b = $('[data-do="' + cmd + '"]')
            b.textContent = (q[cmd] ? '✓ ' : '') + b.textContent.replace('✓ ', '')
          }
          save()
        }
      },
    )

    $('#provider').onchange = () => {
      $('#connect').hidden = $('#provider').value === 'off'
      $('#token').value = ''
      $('#endpoint').value = ''
      $('#model').value = ''
    }
    $('#file').onchange = async (evt) => {
      const file = evt.target.files[0]
      if (!file || file.size > 12582912) return notify('Choose a writing archive under 12 MB.')
      try {
        const next = readLedger(await file.text())
        popup(
          head('Restore archive', esc(next.plays[next.project].title)) +
            '<p>Replace your inventory, skills, book, Almanack and plays with ' +
            next.book.length +
            ' memories, ' +
            next.days.length +
            ' nights and ' +
            next.plays.length +
            ' plays? This disconnects the Muse.</p>' +
            button('archive', 'Back up current work') +
            button('restoreNow', 'Restore archive', 'primary'),
          (cmd) => {
            if (cmd !== 'restoreNow') return
            nightJob?.abort()
            allowAccount = false
            s = keepTime(next)
            market.restore()
            id = s.book[0]?.id
            token = ''
            error = false
            history.length = 0
            carry = false
            inspection = null
            shelf.reset(null)
            id = s.book[0]?.id
            view = 'book'
            reader.reset()
            theme()
            save()
            open('book')
          },
        )
      } catch {
        notify('Could not read this archive. Your drafts are safe.')
      }
    }
  }
  function toolbar() {
    // A scene made from ideas needs no plan of five acts round it. The rest of
    // the desk is one press away.
    if (view === 'rehearse' && scene()?.situation && play().acts.flatMap((a) => a.scenes).length === 1)
      return `<div class="workbar tools quick">
      ${button('go:plays', '‹ &nbsp; Plays', 'link plays-link', 'title="New play or return to a draft"')}
      <span class="quick-title">${esc(displayTitle(play()))}</span>
      <div class="tools revisions">${ideasOf(scene().ideas || []).length ? button('another', 'Another scene', 'link', 'title="A different scene from the same ideas"') : ''}${button('undo', 'Undo', 'link', history.some((item) => item.idx === s.project) ? '' : 'disabled')}${button('go:plot', 'The whole play', 'link', 'title="Acts, scenes, lines and plot map"')}</div></div>`
    const tabs = { plot: 'Acts', scene: 'Scenes', lines: 'Lines', platt: 'Plot map', rehearse: 'Rehearse' }
    return `<div class="workbar tools">
      ${button('go:plays', '‹ &nbsp; Plays', 'link plays-link', 'title="New play or return to a draft"')}
      <div class="tools modes">${Object.entries(tabs)
        .map(([k, n]) =>
          button(
            'go:' + k,
            n,
            k === view ? 'on' : '',
            permitted(k, play(), scene()) !== k ? 'hidden' : k === view ? 'aria-current="page"' : '',
          ),
        )
        .join('')}</div>
      <div class="tools revisions">${button('undo', 'Undo', 'link', history.some((item) => item.idx === s.project) ? '' : 'disabled')}${button('commit', 'Commit · 10 min', 'soft', 'id="commit" ' + (dirty() ? '' : 'disabled'))}</div></div>
      ${['scene', 'lines', 'rehearse'].includes(view) ? `<div class="tools scenes-bar"><span>${esc(displayTitle(play()))}</span>${whichScene()}</div>` : ''}`
  }
  function updateTools() {
    if (view !== 'scene' && view !== 'lines') return
    const q = scene()
    all('[data-do="go:lines"]').forEach((b) => (b.hidden = !canWrite(q)))
    all('[data-do="go:rehearse"]').forEach((b) => (b.hidden = !hasLines(q)))
    if ($('.scene-help')) $('.scene-help').hidden = canWrite(q)
  }
  function render(preserve = false) {
    stopPreview()
    const previousVideo = $('video')
    const positions = preserve ? all('.cards,.paper,.page,#area').map((n) => n.scrollTop) : []
    dismiss()
    cleanup?.()
    cleanup = null
    bindings.clear()
    app.classList.toggle('reading', view === 'book')
    app.hidden = !view
    if (!view) {
      app.innerHTML = ''
      return
    }
    if (['person', 'shop', 'conversation'].includes(view)) {
      cleanup = market.mount(app, view)
      return
    }
    if (view === 'almanack') {
      cleanup = mountAlmanack({
        root: app,
        days: lastLeaf(),
        selected: currentDay,
        bedtime,
        close: () => open(nightReturn),
        skyDay,
        newsFor,
        host,
      })
      return
    }
    if (view === 'book') {
      cleanup = reader.mount(app, !preserve)
      save()
      return
    }
    if (!scene()) s.scene = 0
    view = permitted(view, play(), scene())
    if (view === 'setup') step = Math.min(step, play().confirmed, 3)
    const current = view === 'setup' || flow.includes(view) ? 'plays' : view
    const page = {
      plays: () => playsPage({ s, esc, button, inspiration: carry ? memory() : null }),
      setup: studio,
      plot: studio,
      scene: studio,
      lines: studio,
      day,
    }
    app.innerHTML = `<header>
  ${button('exit', '<span class="sigil">✶</span> London', 'back', 'title="Return to London · Esc"')}
  <nav>${Object.entries(names)
    .map(([k, n]) => tab(k, n, k === current))
    .join('')}</nav>
  <div class="tools account">${button('go:day', timeOf(s), 'link', 'id="clock"')}${s.settings.learn ? button('sources', '¶', 'icon', 'aria-label="Reading notes" title="Reading notes"') : ''}
   ${button('settings', '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 6h6m4 0h10M2 12h12m4 0h4M2 18h3m4 0h13"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="7" cy="18" r="2"/></svg>', 'icon', 'aria-label="Settings" title="Settings"')}</div></header>
   ${flow.includes(view) ? toolbar() : ''}
   <div id="area" class="mode-${view}">${page[view]?.() || ''}</div>`
    const dest = $('#area')
    if (zoom[view]) cleanup = shelf.mount($('.studio'), bindings, helpShelf)
    const refresh = () => render(true)
    if (view === 'visits')
      encounters({
        root: dest,
        state: s,
        save,
        collect,
        spend,
        notify,
        refresh,
        chime: field.chime,
        record: rememberEvent,
      })
    if (view === 'platt')
      platt({
        root: dest,
        play: play(),
        showScene: (i, j) => {
          s.act = i
          s.scene = j
          open('scene')
        },
        change,
        evidence,
        notify,
      })
    if (view === 'rehearse') {
      const before = structuredClone(play())
      let inHistory = false
      const revise = () => {
        if (!inHistory) {
          remember()
          history.at(-1).p = before
          inHistory = true
          if ($('[data-do="undo"]')) $('[data-do="undo"]').disabled = false
        }
        edit()
      }
      if (scene())
        cleanup = rehearse({
          root: dest,
          state: s,
          play: play(),
          scene: scene(),
          collect,
          spend: (cost) => spend(cost, 'rehearsed a scene with his company'),
          notify,
          refresh,
          save,
          change,
          edit: revise,
          house: host.house,
          lab: demo,
        })
      else dest.innerHTML = empty()
    }
    const mount = $('video')
    if (mount) {
      // Keep the quill moving across steps without fetching or restarting the clip.
      const video = previousVideo || mount
      if (previousVideo) mount.replaceWith(previousVideo)
      else video.poster = window.art?.['quill.jpg'] || poster
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        if (!video.hasAttribute('src')) video.src = window.art?.['quill.mp4'] || recording
        video.muted = true
        video.play().catch(() => {})
      } else video.pause()
    }
    if (preserve) all('.cards,.paper,.page,#area').forEach((n, i) => (n.scrollTop = positions[i] || 0))
    save()
  }
  function lockLine(q, fn) {
    const saved = new Set(q.lines.filter((_, i) => play().locks.includes(q.id + '-line' + i)))
    fn()
    play().locks = play().locks.filter((v) => !v.startsWith(q.id + '-line'))
    q.lines.forEach((l, i) => {
      if (saved.has(l)) play().locks.push(q.id + '-line' + i)
    })
  }
  function handle(cmd) {
    const [a, arg] = cmd.split(':'),
      n = +arg,
      p = play(),
      q = scene(),
      e = memory()
    switch (a) {
      case 'go':
        carry &&= arg === 'plays' && reader.picking()
        if (arg === 'book') reader.browse()
        return open(arg)
      case 'pickScene':
        return pickScene(arg === 'this' ? e : null)
      case 'another':
        return writeScene(q.ideas, q)
      case 'newPlay':
        return newPlay()
      case 'resume':
        return enterPlay(n)
      case 'step':
        if (!choices[n] || n > p.confirmed) return
        step = n
        open('setup')
        return
      case 'genre':
        return
      case 'advance':
        return advance()
      case 'exit':
        return view === 'book' ? reader.leave() : open('')
      case 'dismiss':
        return dismiss()
      case 'walk':
        open('')
        host.walkTo(-32.5, 2.84, 0.992)
        return
      case 'writ':
        open('')
        host.suit.writ()
        return
      case 'read':
        return evidence(arg)
      case 'sources':
        return sources()
      case 'settings':
        return settings()
      case 'archive':
        return download('Will’s writing.json', packText(s), 'application/json')
      case 'script':
        return download((p.title || 'A play') + '.txt', script(p))
      case 'note':
        return noteForm()
      case 'revise':
        return noteForm(e)
      case 'star':
        e.star = !e.star
        return render(true)
      case 'use':
        if (inspection) return returnToDesk(true)
        carry = true
        return open('plays')
      case 'listen': {
        const cue = arg === undefined ? { tune: tuneOf(e)?.id, gesture: 'song' } : q.lines[n]
        return listen($('[data-do="' + cmd + '"]'), cue)
      }
      case 'drawer':
        return showDrawer(!drawer)
      case 'act':
        s.act = n
        s.scene = 0
        return open('scene')
      case 'addScene':
        return change(() => {
          if (act().scenes.length >= 500) return
          const next = blankScene('')
          next.roles.forEach((r) => (r.name = ''))
          s.scene = act().scenes.push(next) - 1
          view = 'scene'
        })
      case 'add':
      case 'direction':
      case 'music':
        remember()
        q.lines.push({
          speaker: a === 'direction' ? (q.lines.at(-1)?.speaker ?? 0) : 1 - (q.lines.at(-1)?.speaker ?? 1),
          text: '',
          gesture: a === 'direction' ? 'double' : 'speak',
        })
        if (a === 'music') setGesture(q.lines.at(-1), 'song', tuneOf(e) || airs(s.book)[0])
        edit()
        render(true)
        all('.cue textarea').at(-1)?.focus()
        return
      case 'up':
      case 'del':
        if (a === 'del' && p.locks.includes(q.id + '-line' + n))
          return notify('Unlock this cue before removing it.')
        remember()
        lockLine(q, () => {
          const [l] = q.lines.splice(n, 1)
          if (a === 'up') q.lines.splice(n - 1, 0, l)
        })
        edit()
        return render(true)
      case 'lock':
        p.locks = p.locks.includes(arg) ? p.locks.filter((k) => k !== arg) : p.locks.concat(arg)
        return render(true)
      case 'ask':
        return ask(arg)
      case 'patterns':
      case 'forms':
        return patternMenu(a === 'forms')
      case 'packet':
        return packet(e)
      case 'undo':
        return undo()
      case 'commit':
        clearDirty()
        sound('accept')
        if (!spend(10, 'committed a revision to his play')) {
          render(true)
          notify('Revision committed · 10 minutes')
        }
        return
      case 'almanack':
        return openAlmanack(s.days.at(-1)?.index ?? dayNumber())
      case 'rest':
        return bedtime()
      case 'effect':
        s.intoxication = Math.min(100, s.intoxication + [14, 25, 9, 33, 41][n])
        if (
          !spend(
            10,
            [
              'drank a cup of ale',
              'took wine',
              'took tobacco',
              'obtained opium from the apothecary',
              'obtained henbane from the apothecary',
            ][n],
          )
        )
          render(true)
        return
      case 'magpie':
        open('')
        host.visit('magpie')
        return
      case 'steal':
        if (!demo) return
        s.heat = Math.min(100, s.heat + 50)
        record(s, 'stole a rival’s unfinished manuscript')
        collect({ ...stolen }, 'import')
        sound('special')
        if (!spend(30)) {
          id = stolen.id
          reader.reveal()
          open('book')
        }
        return
      default:
        modal?.(cmd)
    }
  }
  root.addEventListener('click', (evt) => {
    if (evt.target === veil) return dismiss()
    const action = evt.target.closest('[data-do]')
    if (action?.dataset.genre && view === 'setup') {
      clearProposal('genre')
      sound('select')
      play().edits.genre = action.dataset.genre
      all('[data-genre]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === action))
        b.querySelector('b').textContent = b === action ? '✓' : ''
      })
      refreshChoice()
      save()
      return
    }
    if (action) handle(action.dataset.do)
  })
  function beginEdit() {
    if (!dirty()) {
      remember()
      const b = $('[data-do="undo"]')
      if (b) b.disabled = false
    }
    if (!dirty()) (s.dirty ??= []).push(play().id)
    if ($('#commit')) $('#commit').disabled = false
  }
  root.addEventListener('input', (evt) => {
    const t = evt.target,
      k = t.dataset.input
    if (k && bindings.has(k)) {
      const b = bindings.get(k)
      if (view !== 'setup') beginEdit()
      b.obj[b.prop] = t.value
      if (view === 'setup') refreshChoice()
      else updateTools()
      save()
    }
    if (t.id === 'sceneTitle') {
      beginEdit()
      scene().title = t.value
      if ($('#scene'))
        $('#scene').selectedOptions[0].textContent = s.scene + 1 + ' · ' + (t.value || 'Untitled')
      save()
    }
  })
  root.addEventListener('change', (evt) => {
    const t = evt.target,
      v = t.value,
      d = t.dataset
    if (t.id === 'act') {
      s.act = +v
      s.scene = 0
      render()
    }
    if (t.id === 'scene') {
      s.scene = +v
      render()
    }
    if (view === 'lines' && (d.who !== undefined || d.motion !== undefined || d.tune !== undefined)) {
      const i = d.who ?? d.motion ?? d.tune
      if (play().locks.includes(scene().id + '-line' + i)) return render(true)
      const l = scene().lines[i]
      beginEdit()
      if (d.who !== undefined) l.speaker = +v
      else if (d.tune !== undefined) l.tune = v
      else setGesture(l, v, tuneOf(memory()) || airs(s.book)[0])
      render(true)
    }
  })
  let drag = null
  root.addEventListener('dragstart', (evt) => {
    const b = evt.target.closest('[data-memory]')
    if (!b || !zoom[view]) return
    drag = Number(b.dataset.memory)
    $('.studio').classList.add('placing')
    shelf.beforeDrag()
    sound('drag')
    evt.dataTransfer.setData('text/x-commonplace', String(drag))
    evt.dataTransfer.effectAllowed = 'copy'
  })
  root.addEventListener('dragover', (evt) => {
    const t = evt.target.closest('[data-drop]')
    if (!t || drag === null) return
    evt.preventDefault()
    evt.dataTransfer.dropEffect = 'copy'
    t.classList.add('over')
  })
  root.addEventListener('dragleave', (evt) => evt.target.closest('[data-drop]')?.classList.remove('over'))
  root.addEventListener('dragend', () => {
    drag = null
    $('.studio')?.classList.remove('placing')
    all('.over').forEach((t) => t.classList.remove('over'))
  })
  root.addEventListener('drop', (evt) => {
    const t = evt.target.closest('[data-drop]')
    if (!t || drag === null) return
    evt.preventDefault()
    t.classList.remove('over')
    $('.studio').classList.remove('placing')
    const air = tuneOf(s.book[drag])
    shelf.drop(s.book[drag])
    sound('drop')
    drag = null
    if (air && view === 'lines') {
      const b = bindings.get(t.dataset.drop)
      if (!b || play().locks.includes(b.k)) return notify('Unlock this field to change it.')
      beginEdit()
      if (!b.obj.tune) setGesture(b.obj, 'song', air)
      else b.obj.tune = air.id
      render(true)
      return
    }
    ask(t.dataset.drop)
  })
  window.addEventListener(
    'keydown',
    (evt) => {
      if (!view) return
      if (veil.hidden && zoom[view] && shelf.key(evt)) {
        evt.stopImmediatePropagation()
        evt.preventDefault()
        return
      }
      if (
        view === 'setup' &&
        veil.hidden &&
        evt.key === 'Enter' &&
        !evt.isComposing &&
        evt.composedPath()[0]?.dataset.input === 'title'
      ) {
        evt.preventDefault()
        if (!evt.repeat) advance()
        return
      }
      if (view === 'almanack' && veil.hidden && (evt.key === 'Escape' || cleanup?.key?.(evt))) {
        evt.stopImmediatePropagation()
        evt.preventDefault()
        if (evt.key === 'Escape') open(nightReturn)
        return
      }
      if (view === 'book' && veil.hidden && reader.key(evt)) {
        evt.stopImmediatePropagation()
        evt.preventDefault()
        return
      }
      if (evt.key === 'Escape') {
        evt.stopImmediatePropagation()
        evt.preventDefault()
        if (!veil.hidden) dismiss()
        else if (drawer) handle('drawer')
        else open('')
      }
    },
    true,
  )
  const connection = street({
    host,
    field,
    has,
    collect,
    open,
    save,
    record: rememberEvent,
    pick: (key) => {
      id = key
      reader.reveal()
    },
    active: () => !!view,
  })
  return {
    ...connection,
    musicProgress: () => progress,
    atDesk: () => !!zoom[view] || view === 'platt',
    learnTune(id, place) {
      if (has('tune-' + id)) return false
      const entry = tuneEntry(id, place || document.getElementById('place')?.textContent || 'London')
      if (!entry || !collect(entry, 'listen')) return false
      announce(entry)
      return true
    },
    purse: () => ({ pence: s.life.pence, heat: s.heat }),
    friends: () => s.friends,
    takings(items, heat, event) {
      let coins = 0
      const leaves = []
      for (const { entry, pence } of items) {
        coins += pence
        if (entry) {
          if (collect(entry, 'import')) leaves.push(entry.title)
          else coins += 2
        }
      }
      s.life.pence = Math.min(999999, s.life.pence + coins)
      s.heat = Math.max(0, Math.min(100, s.heat + heat))
      record(s, event)
      save()
      return { coins, leaves }
    },
    // How much is known against Will where he stands (src/game/trouble.js).
    suspect(heat) {
      if (s.heat === heat) return
      s.heat = heat
      save()
    },
    hasLine: has,
    // An idea from a look or a listening (src/ideas/). One that is in the
    // book already is written over when a better comes. Returns 'new',
    // 'raised' or false.
    keepIdea(e) {
      const old = s.book.find((x) => x.id === e.id)
      if (old && tiers.indexOf(tier(old)) >= tiers.indexOf(tier(e))) return false
      if (old) {
        Object.assign(old, e, { acquired: timeOf(s) })
        s.book = [old, ...s.book.filter((x) => x !== old)]
        record(s, findEvent(old))
        save()
      } else collect(e, 'listen')
      if (tier(e) === 'special') sound('special')
      else field.chime(e.rarity)
      return old ? 'raised' : 'new'
    },
    houseEntry: (e, listening) => collect(e, listening?'listen':'quiet'),
    houseLines: () =>
      s.book
        .filter((e) =>
          (e.kind === 'voice' && /^(house-|aside-)/.test(e.id) && e.witness) ||
          (['text', 'packet'].includes(e.kind) && /^(magpie-|lift-|stolen$)/.test(e.id)),
        )
        .map((e) => ({ name: e.kind === 'voice' ? e.witness : e.title, line: e.text })),
    // Talks to be overheard that belong to this place's own people.
    talks: field.talks,
    near: market.near,
    meet: market.meet,
    streetUpdate: market.streetUpdate,
    worn: market.worn,
    field,
    open,
    bedtime,
    book(shelf) {
      reader.browse(shelf)
      open('book')
    },
    count: () => s.book.length,
    // Write the ledger now. (keep, above, files a line in the book.)
    store: save,
    // Minutes that went by while Will walked. They tire him a little and
    // never put him to bed: only work and drink do that.
    drift(minutes) {
      strolled += minutes
      const tired = Math.floor(strolled / 16)
      if (!tired) return
      strolled -= tired * 16
      s.energy = Math.max(1, s.energy - tired)
      s.intoxication = Math.max(0, s.intoxication - tired)
    },
    active: () => !!view,
    reading: () => view === 'book' || app.classList.contains('life'),
  }
}
