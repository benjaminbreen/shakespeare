import { people as speakers, gifts } from './life/characters.js'
import { newLife, readLife } from './life/trade.js'
import { company, renamed } from '../suit/men.js'
import { julianDate } from './skyday.js'
import { music, musicLabel, spoken, tune, tuneOf } from './tunes.js'

export const numbers = ['I', 'II', 'III', 'IV', 'V']
export const titleKeys = {
  title: 'Title',
  genre: 'Genre',
  setting: 'Setting',
  theme: 'Central question',
  conflict: 'Predicament',
  act1: 'Act I',
  act2: 'Act II',
  act3: 'Act III',
  act4: 'Act IV',
  act5: 'Act V',
}
export const themes = ['Candlelight', 'The Stationer', 'The Broadside', 'The Night Folio', 'Open Form']
export const patterns = {
  lovers: [
    'Divided lovers',
    'Two houses forbid a match.',
    'The lovers find an intermediary.',
    'A death divides the houses again.',
    'A message goes astray.',
    'The households meet at a grave.',
  ],
  gallathea: [
    'The double disguise',
    'Two families fear the same sacrifice.',
    'Each hides a daughter in disguise.',
    'The children meet and fall in love.',
    'Each fears to tell the truth.',
    'A stranger revises the terms of the vow.',
  ],
  revenge: [
    'Justice by performance',
    'An heir is murdered.',
    'A witness is silenced.',
    'A father cannot obtain justice.',
    'He casts his enemies in a play.',
    'An audience discovers that the deaths are real.',
  ],
  horestes: [
    'Divided duty',
    'A ruler returns to a hostile house.',
    'A murder demands an answer.',
    'A child must choose between parents.',
    'Revenge tears the household apart.',
    'A public judgement restores order.',
  ],
  edwards: [
    'A friend in pledge',
    'Two travellers enter a tyrant’s city.',
    'One is sentenced to death.',
    'His friend offers himself as surety.',
    'The hour of execution comes.',
    'The condemned man returns and moves the tyrant.',
  ],
}
// Where the ledger was kept before the game had one save. Read once, never written.
export const key = 'sit-writing-projects-1'
export const uid = () =>
  globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2)
const freshLine = (speaker, text, gesture = 'speak') => ({ speaker, text, gesture })
export function blankScene(title = 'An encounter') {
  return {
    id: uid(),
    title,
    action: '',
    roles: [
      { name: 'First player', motive: '' },
      { name: 'Second player', motive: '' },
    ],
    cast: ['todd', 'will'],
    lines: [freshLine(0, ''), freshLine(1, '')],
    takes: 0,
  }
}
export function blankPlay(title = '') {
  return {
    id: uid(),
    title,
    genre: '',
    confirmed: 0,
    edits: {},
    setting: '',
    theme: '',
    conflict: '',
    acts: numbers.map(() => ({ text: '', scenes: [] })),
    locks: [],
    sources: [],
    scope: null,
  }
}
export function initial() {
  const p = blankPlay('The Clean Sheet')
  Object.assign(p, {
    genre: 'Comedy',
    confirmed: 4,
    setting: 'St Helen’s churchyard, London',
    theme: 'Who can afford to tell the truth?',
    conflict: 'A constable comes for a printed libel. Alice offers him his own bed linen.',
  })
  const s = blankScene('The washing line')
  s.action = 'Alice hangs a libel among the linen. A constable comes to seize it.'
  s.roles = [
    { name: 'Constable', motive: 'Recover a libel before anyone reads it.' },
    { name: 'Alice', motive: 'Make the constable read his own name aloud.' },
  ]
  s.lines = [
    freshLine(0, 'Take down that sheet.'),
    freshLine(1, 'Which, sir? The one you lie in, or the one that tells the truth?'),
    freshLine(0, 'He looks twice.', 'double'),
  ]
  p.acts[0].text = 'A printed accusation goes up with the washing.'
  p.acts[0].scenes.push(s)
  const seed = (
    id,
    title,
    text,
    kind,
    tags,
    source = 'Imagined example',
    place = 'St Helen’s',
    rarity = 'common',
  ) => ({ id, title, text, kind, tags, source, place, rarity, acquired: 'Example' })
  return {
    version: 1,
    book: [
      seed('alice', 'Alice’s remark', 'He would hang me for hanging a sheet.', 'voice', [
        'laundry',
        'alice',
        'wit',
      ]),
      seed(
        'order',
        'The parish order',
        'It is ordered that none shall drye any clothes in the Church Yard.',
        'text',
        ['laundry', 'libel'],
        'Vestry order · 4 November 1565',
      ),
      seed('gesture', 'A double take', 'He turns away, stops, then looks again.', 'gesture', [
        'double',
        'surprise',
      ]),
      seed(
        'knight',
        'An angry knight',
        'His shoulder knocks me to the wall. He grips his sword and demands an apology.',
        'person',
        ['knight', 'anger'],
        'Imagined encounter',
        'Cheapside',
      ),
      seed(
        'daisies',
        'The flower seller',
        'A girl sells daisies by the dozen. The last one is for someone she dare not name.',
        'observation',
        ['flowers', 'daisies'],
        'Imagined encounter',
        'Cheapside',
      ),
    ],
    plays: [p],
    project: 0,
    act: 0,
    scene: 0,
    minutes: 570,
    energy: 100,
    intoxication: 0,
    heat: 0,
    friends: [],
    unlocked: ['Comedy', 'Tragedy', 'History'],
    visits: {},
    life: newLife(),
    settings: {
      theme: 0,
      learn: true,
      echoes: true,
      assistance: 'collaborator',
      fidelity: 'medium',
      provider: 'off',
      endpoint: '',
      model: '',
    },
    takes: [],
    daysSlept: 0,
    today: [],
    days: [],
  }
}
export const genres = (s) => [
  ...new Set([...s.unlocked, ...(s.intoxication >= 50 ? ['Free invention'] : [])]),
]
export function spend(state, cost) {
  state.minutes += cost
  state.energy = Math.max(0, state.energy - Math.ceil(cost / 4))
  state.intoxication = Math.max(0, state.intoxication - Math.floor(cost / 12))
  if (state.energy > 0) return false
  rest(state)
  state.daysSlept++
  return true
}
export function rest(s) {
  s.minutes += 480
  s.energy = 100
  s.intoxication = Math.max(0, s.intoxication - 65)
}
export function timeOf(s) {
  const clock = s.minutes % 1440,
    date = julianDate(Math.floor(s.minutes / 1440))
  return date.short + ' · ' + Math.floor(clock / 60) + ':' + String(clock % 60).padStart(2, '0')
}
export function script(p) {
  const text = [p.title, p.genre + ' · ' + p.setting, p.theme, p.conflict]
  const musicUsed = new Set()
  p.acts.forEach((act, i) => {
    text.push('', 'ACT ' + numbers[i], act.text)
    act.scenes.forEach((s, j) => {
      text.push('', 'Scene ' + (j + 1) + ' · ' + s.title, s.action, '')
      for (const l of s.lines) {
        if (l.tune) musicUsed.add(tune(l.tune))
        text.push(
          (s.roles[l.speaker].name || 'Player').toUpperCase() +
            '  ' +
            (l.tune ? '[' + musicLabel(l) + ']  ' : l.gesture === 'aside' ? '[aside]  ' : '') +
            (spoken(l) || !l.text ? l.text : '[' + l.text + ']'),
        )
      }
    })
  })
  if (musicUsed.size)
    text.push('', 'Music', ...Array.from(musicUsed, (t) => t.title + ' · ' + t.source))
  if (p.sources.length)
    text.push(
      '',
      'Sources and changes',
      ...p.sources.map((q) => q.title + ' → ' + q.field + ' · ' + q.engine + ' · ' + q.source),
    )
  return text.join('\n')
}

// Rebuild only the portable fields. Imported data never configures a provider.
// The UI still escapes free text for its destination (text, attribute, etc.).
function portableLedger(raw) {
  function requireField(test) {
    if (!test) throw Error('Invalid writing archive')
  }
  const choose =
    (...allowed) =>
    (v) => {
      requireField(allowed.includes(v))
      return v
    }
  const count =
    (max = Number.MAX_SAFE_INTEGER) =>
    (v) => {
      requireField(Number.isSafeInteger(v) && v >= 0 && v <= max)
      return v
    }
  const optional = (parse) => (v) => (v === undefined ? undefined : parse(v))
  const record = (fields) => (value) => {
    requireField(value !== null && typeof value === 'object' && !Array.isArray(value))
    const out = {}
    for (const [key, parse] of Object.entries(fields)) {
      const item = parse(Object.hasOwn(value, key) ? value[key] : undefined)
      if (item !== undefined) out[key] = item
    }
    return out
  }
  const list =
    (parse, max = 10000, min = 0) =>
    (a) => {
      requireField(Array.isArray(a) && a.length >= min && a.length <= max)
      return a.map((item) => parse(item))
    }
  const distinct = (rows) => {
    requireField(new Set(rows.map((x) => x.id)).size === rows.length)
  }
  const text = (v) => {
    requireField(typeof v === 'string' && v.length <= 100000 && !v.includes('\u0000'))
    return v
  }
  const id = (v) => {
    requireField(
      /^[a-z0-9][a-z0-9_.:-]{0,159}$/i.test(text(v)) &&
        !Object.hasOwn(Object.prototype, v) &&
        v !== 'prototype',
    )
    return v
  }
  const label = (v) => {
    requireField(/^[\p{L}\p{N}][\p{L}\p{N} ’'_-]{0,79}$/u.test(text(v)))
    return v
  }
  const bool = choose(true, false)
  const speaker = choose(0, 1)
  const gestures = ['speak', 'double', 'stumble', 'shrug', 'bow', 'silent', 'angry']
  const gesture = choose(...gestures)
  const line = record({
    speaker,
    text,
    gesture: choose(...gestures, 'aside', ...Object.keys(music)),
    tune: optional(id),
    ideaId: optional(id),
    alts: optional(list(text, 4)),
    stage: optional(text),
  })
  // The company, and anybody of the town who has joined it (src/town/feelings.js).
  // A game saved with the invented company takes the men who replaced them.
  const actor = (v) => {
    const who = renamed(v)
    requireField(company.includes(who) || /^friend-[a-z0-9]{1,8}$/.test(who))
    return who
  }
  const pair = (v) => {
    const [a, b] = list(actor, 2, 2)(v)
    return [a, a === b ? company.find((id) => id !== a) : b]
  }
  const role = record({ name: text, motive: text })
  const improv = record({ id, title: text, text, speaker, gesture, kept: bool, adopted: bool })
  const scene = record({
    id,
    title: text,
    action: text,
    roles: list(role, 2, 2),
    cast: pair,
    lines: list(line),
    takes: count(),
    improv: optional((v) => (v === null ? null : improv(v))),
    situation: optional(id),
    set: optional(text),
    ideas: optional(list(id, 6)),
    by: optional(text),
  })
  const act = record({ text, scenes: list(scene, 500) })
  const source = record({
    id: optional(id),
    sceneId: optional(id),
    title: text,
    field: text,
    engine: text,
    source: text,
    value: optional(text),
  })
  const play = record({
    id,
    title: text,
    genre: text,
    setting: text,
    theme: text,
    conflict: text,
    acts: list(act, 5, 5),
    locks: list(id),
    sources: list(source),
    confirmed: optional(count(4)),
    proposals: optional(list(source, 15)),
    edits: optional(
      record({
        title: optional(text),
        genre: optional(text),
        setting: optional(text),
        theme: optional(text),
        conflict: optional(text),
      }),
    ),
    cursor: optional(
      record({
        view: choose('setup', 'plot', 'scene', 'lines', 'platt', 'rehearse'),
        step: count(3),
        act: count(4),
        scene: count(499),
      }),
    ),
    scope: (v) => (v === null ? null : list(id)(v)),
  })
  const packetKeys = [...Object.keys(titleKeys), 'scene', 'character', 'motive', 'dialogue', 'direction']
  const packet = record(Object.fromEntries(packetKeys.map((key) => [key, optional(text)])))
  const memory = record({
    id,
    title: text,
    text,
    kind: choose('note', 'place', 'voice', 'person', 'text', 'packet', 'observation', 'gesture', 'tune'),
    tags: list(text, 128),
    source: optional(text),
    witness: optional(text),
    street: optional(id),
    clip: optional(id),
    place: optional(text),
    acquired: optional(text),
    rarity: optional(label),
    star: optional(bool),
    quote: optional(text),
    packet: optional(packet),
  })
  const people = speakers.map(({ id }) => id)
  const visit = record({
    talks: count(3),
    skill: count(3),
    kept: list(count(3), 4),
    reading: optional(count(2)),
    date: optional(bool),
    cannabis: optional(bool),
    packet: optional(bool),
  })
  const visits = record({
    current: optional(choose(...people)),
    ...Object.fromEntries(people.map((person) => [person, optional(visit)])),
  })
  const settings = record({
    theme: count(themes.length - 1),
    learn: bool,
    echoes: bool,
    assistance: choose('spark', 'collaborator', 'poet'),
    fidelity: choose('low', 'medium', 'high'),
  })
  const state = record({
    version: choose(1),
    book: list(memory),
    plays: list(play, 500, 1),
    project: count(),
    act: count(),
    scene: count(),
    minutes: count(1e10),
    energy: count(100),
    intoxication: count(100),
    heat: count(),
    daysSlept: count(),
    today: optional(list(text, 160)),
    days: optional(
      list(record({ index: count(36500), account: text, engine: text, events: list(text, 160) }), 1500),
    ),
    friends: list(id),
    unlocked: list(label, 64, 1),
    visits,
    life: readLife,
    settings,
    takes: list(text),
    dirty: optional(list(id)),
  })(raw)
  if (!raw.life)
    for (const [speaker, gift] of Object.entries(gifts)) {
      if (state.visits[speaker]?.packet || state.book.some((e) => e.id === gift.id))
        state.life.bag[gift.id] = 1
    }
  state.today ??= []
  state.days ??= []
  requireField(
    state.days.every(
      (d, i) => d.index < Math.floor(state.minutes / 1440) && (i === 0 || d.index > state.days[i - 1].index),
    ),
  )
  distinct(state.plays)
  distinct(state.book)
  const known = new Set()
  for (const entry of state.book) {
    if (entry.kind !== 'tune') continue
    const air = tuneOf(entry)
    requireField(air)
    known.add(air.id)
  }
  for (const p of state.plays) {
    distinct(p.acts.flatMap((a) => a.scenes))
    for (const a of p.acts)
      for (const scene of a.scenes)
        for (const l of scene.lines)
          requireField(Object.hasOwn(music, l.gesture) ? known.has(l.tune) : l.tune === undefined)
    p.edits ??= {}
    if (p.confirmed === undefined) {
      // Earlier saves had an implicit Comedy, even when no play had been started.
      const written = p.acts.some((a) => a.text.trim() || a.scenes.length)
      const placeholder =
        !written &&
        !p.sources.length &&
        !p.locks.length &&
        !state.dirty?.includes(p.id) &&
        p.title === 'Untitled play' &&
        p.genre === 'Comedy' &&
        !p.setting &&
        !p.theme &&
        !p.conflict
      if (placeholder) p.title = p.genre = ''
      p.confirmed =
        written || [p.title, p.genre, p.setting, p.theme, p.conflict].every((v) => v.trim()) ? 4 : 0
    }
  }
  const current = state.plays[state.project]
  requireField(current)
  // Cutting or moving a scene can leave a stale cursor between saves.
  if (!current.acts[state.act]) state.act = 0
  if (!current.acts[state.act].scenes[state.scene]) state.scene = 0
  state.settings = { ...state.settings, provider: 'off', endpoint: '', model: '' }
  return state
}

export function readLedger(raw) {
  if (typeof raw !== 'string' || raw.length > 12 * 1024 * 1024) throw Error('Invalid writing archive')
  return portableLedger(JSON.parse(raw))
}

export function packText(s) {
  return JSON.stringify(portableLedger(s), null, 2)
}
// The same checked record as an object, for the game's own save.
export const portable = (s) => portableLedger(s)

export const stolen = {
  id: 'stolen',
  title: 'The rival’s unfinished play',
  kind: 'packet',
  tags: ['crown', 'theft', 'revenge'],
  source: 'Invented stolen manuscript',
  place: 'A rival’s lodging',
  rarity: 'special',
  text: 'A stranger is commanded to counterfeit the king. The final leaf is missing.',
  packet: {
    title: 'The Borrowed Crown',
    genre: 'History',
    setting: 'A court in exile',
    conflict: 'A dying king pays a page to impersonate him. The court prefers the counterfeit.',
    theme: 'Does the crown know its master?',
    act1: 'A page can mimic the king’s private voice.',
    act2: 'The king employs him to receive petitions.',
    act3: 'The page secretly pardons a rival prince.',
    act4: 'Two contradictory seals survive the night.',
  },
}
