import { gestures } from '../lab/encounter.js'
import { records } from '../cheap/tales.js'
const hash = (str) => {
  let n = 2166136261
  for (const c of str) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  return (n >>> 0).toString(36)
}
const plain = (x) =>
  String(x || '')
    .replace(/^[“"]|[”"]$/g, '')
    .trim()
const lineKey = (name, line) => 'speech-' + hash(name + '|' + plain(line))
export function clipKey(m) {
  return (
    'clip-' +
    hash(JSON.stringify([m.kind, m.cheapside, m.incoming, m.first, m.frames?.[0]?.[0]?.slice(0, 4)]))
  )
}

export function street({ host, field, has, collect, open, active, record, save, pick }) {
  const first = new URLSearchParams(location.search).get('writing') || document.body.dataset.writing
  let frames = 0,
    oldDistrict,
    oldPlace,
    oldRide = false,
    oldStage,
    oldBook,
    voice,
    leaf,
    clip
  const byId = (id) => document.getElementById(id)
  const place = () => byId('place')?.textContent || 'London'
  const syncLine = (q) => {
    const text = plain(q.line),
      name = q.name || 'Overheard',
      source = q.source
    if (!text || !Object.hasOwn(records, source)) return false
    return collect(
      {
        id: lineKey(name, text),
        kind: 'voice',
        title: [name, q.title].filter(Boolean).join(' · '),
        witness: name,
        text,
        tags: [name, q.title || 'street'],
        source: source === 'hill' ? 'Printed sermon · imagined hearing' : 'Street · ' + records[source][1],
        street: source,
        place: 'City of London',
      },
      'import',
    )
  }
  let homeRead = false
  function sync() {
    if (!homeRead) {
      homeRead = true
      let changed = false
      for (const [name, trade, line] of host.fromHome().reverse()) {
        const id = lineKey(name, line)
        if (
          !has(id) &&
          collect(
            {
              id,
              kind: 'voice',
              title: name,
              witness: name,
              text: line,
              tags: [name, trade],
              source: 'Kept in Will’s chamber · imagined speech',
              acquired: 'Earlier visit',
              place: 'St Helen’s',
            },
            'import',
          )
        )
          changed = true
      }
      if (changed) save()
    }
    const live = host.live(),
      book = live.heard || host.fromCity()
    if (!book) return
    const lines = book.lines || [],
      leaves = book.leaves || [],
      clips = book.clips?.saved || []
    const initial = oldBook !== book
    if (!initial && lines[0] === voice && leaves.at(-1) === leaf && clips[0] === clip) return
    let changed = false
    if (initial || lines[0] !== voice) {
      for (const q of lines.slice().reverse()) if (syncLine(q)) changed = true
    }
    if (initial || leaves.at(-1) !== leaf)
      for (const q of leaves) {
        if (!q?.idea) continue
        if (
          collect(
            {
              id: 'leaf-' + hash(q.idea),
              title: 'White Greyhound · ' + q.kind,
              kind: 'text',
              text: q.idea,
              source: 'Bookshop · imagined interpretation',
              street: 'dedication',
              tags: ['book', q.kind || 'idea'],
              place: 'Paul’s Churchyard',
            },
            'import',
          )
        ) {
          changed = true
          if (!initial) record('kept an idea from the dedication at the White Greyhound')
        }
      }
    if (initial || clips[0] !== clip)
      for (const m of clips.slice().reverse()) {
        const move = gestures[m.kind]
        if (!move) continue
        const id = clipKey(m)
        if (
          collect(
            {
              id,
              clip: id,
              title: move[0],
              kind: 'gesture',
              text: move[1],
              witness: m.cheapside || m.cast?.[1]?.name || 'A passer-by',
              place: m.cheapside ? 'Cheapside' : 'The street',
              tags: ['gesture', m.kind],
              source: 'Recorded movement',
            },
            'import',
          )
        ) {
          changed = true
          if (!initial) record('kept a gesture called “' + move[0] + '”')
        }
      }
    voice = lines[0]
    leaf = leaves.at(-1)
    clip = clips[0]
    oldBook = book
    if (changed) save()
  }
  function keep(name, line, kind = 'voice', quiet = false) {
    const text = plain(line)
    if (!text) return
    sync()
    const id = lineKey(name, text)
    if (has(id)) {
      if (!quiet) {
        pick(id)
        open('book')
      }
      return
    }
    collect(
      {
        id,
        kind,
        title: name || 'Overheard',
        witness: name,
        text,
        tags: [name || 'London'],
        source:
          kind === 'voice'
            ? 'Imagined conversation'
            : kind === 'note'
              ? 'Written by you'
              : 'From the London walk',
        place: place(),
      },
      quiet ? 'quiet' : undefined,
    )
  }
  function panel(type, title, guide) {
    // A close look has its own Keep action once the gesture is visible.
    if (type === 'object' && guide.querySelector('.watching')) return
    const add = (text, fn) => {
      const btn = document.createElement('button')
      btn.className = 'choose'
      btn.textContent = text
      btn.onclick = fn
      guide.append(btn)
    }
    const draft = guide.querySelector('#folioDraft')
    if (draft) {
      record('sat down to write in his chamber')
      add('Write with the Muse', () => open('plays'))
      add('Keep a copy of this page', () => {
        if (draft.value.trim()) keep('From Will’s desk', draft.value, 'note')
      })
      return
    }
    const name = guide.querySelector('h2')?.textContent || title
    const prose = guide.querySelector('p')?.textContent?.trim()
    if (type === 'speech' && name) record('spoke with ' + name)
    if (type === 'object' && name) record('examined “' + name + '”')
    if (
      ['speech', 'object'].includes(type) &&
      prose &&
      !Array.from(guide.querySelectorAll('button')).some((b) => b.textContent === 'Keep that line')
    )
      add('Open in commonplace book', () => keep(name, prose, type === 'speech' ? 'voice' : 'text'))
  }
  const echo = byId('echo'),
    add = document.createElement('button')
  add.textContent = 'Keep'
  add.title = 'Keep this line in your book'
  add.style.cssText =
    'display:inline;pointer-events:auto;color:#ffe29e;margin-left:.8em;padding:.2em;font:inherit;font-size:.82em;font-style:italic;opacity:.8'
  add.onclick = () => keep(byId('voice').textContent, byId('words').textContent)
  echo.append(add)
  function cityAction(name, e) {
    const city = host.live().city
    if (!city) return
    if (name === 'export') return city.exportGestures()
    const item = host.live().heard?.clips?.saved.find((m) => clipKey(m) === e?.clip)
    if (name === 'replay' && !item) return
    open('')
    if (name === 'replay') city.replay(item)
    if (name === 'story') city.brief()
    if (name === 'trail') city.bookTrail()
  }
  function frame(f) {
    field.update(f)
    frames++
    if (f.city || frames === 1) sync()
    if (active() || f.mode) return
    if (!!f.ride !== oldRide) {
      oldRide = !!f.ride
      if (oldRide) record('took a boat on the Thames')
    }
    if (f.ride) return
    const zone = f.district?.id || 'bank'
    // The City is one district with many streets. Will may first set foot
    // in it at Paul's Wharf, so its note takes the name of where he stands.
    const label = (zone === 'city' && place()) || f.district?.recipe?.name || place()
    if (oldDistrict !== zone) {
      oldDistrict = zone
      const text =
        zone === 'magpie'
          ? 'The players change lodgings. The watchman stays. He takes his wages in advance.'
          : zone === 'windsor'
          ? 'Each man knows the chambers of his betters. Ask him where the boy who brings his linen sleeps.'
          : zone === 'helen'
            ? 'On one side of the wall they pray. On the other, a woman beats a shirt against a stone.'
            : zone === 'bank'
              ? 'The boatmen cry for fares. A passenger waits for the tide to turn.'
              : 'The street is a stage. Who has business here and who has come to watch?'
      if (!has('visit-' + zone))
        collect(
          {
            id: 'visit-' + zone,
            kind: 'place',
            title: label,
            place: label,
            text,
            tags: ['city', label],
            source: 'First visit · imagined observation',
          },
          frames === 1 ? 'import' : 'quiet',
        )
      save()
    }
    const here = place()
    if (here && here !== oldPlace) {
      oldPlace = here
      record(
        here === 'The close' && zone === 'helen'
          ? 'walked through St Helen’s Close'
          : here === 'Will’s chamber'
            ? 'went up to his chamber'
            : 'visited ' + here.replace(/^The /, 'the '),
      )
    }
    const stage = f.city?.world?.score?.stage
    if (oldStage && stage && stage !== oldStage) {
      const event = {
        chase: 'heard the alarm over a missing purse',
        return: 'recovered the red purse',
        done: 'returned the purse to James',
      }[stage]
      if (event) record(event)
    }
    oldStage = stage
    if (
      frames === 3 &&
      ['book', 'plays', 'plot', 'scope', 'scene', 'lines', 'platt', 'visits', 'day', 'rehearse'].includes(
        first,
      )
    )
      open(first)
  }
  return {
    panel,
    frame,
    sync,
    keep,
    cityAction,
    resetSync() {
      oldBook = null
      oldPlace = ''
    },
  }
}
