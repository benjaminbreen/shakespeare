import { gestures, DT } from './encounter.js'
import { recipe, clone } from '../people.js'
const prefix = 'sit-gestures-v1'
const keys = [
  'clock',
  'x',
  'z',
  'angle',
  'dx',
  'dz',
  'speed',
  'run',
  'brake',
  'turn',
  'lean',
  'look',
  'prep',
  'lead',
]
export const fields = keys
const round = (v) => Math.round(v * 10000) / 10000
function snap(s) {
  return [...keys.map((k) => round(s[k] || 0)), s.react]
}
export function readFrame(row) {
  const p = { react: row[keys.length] }
  for (let i = 0; i < keys.length; i++) p[keys[i]] = row[i]
  return p
}
export function pack(m) {
  const events = []
  const frames = m.frames.map((pair) =>
    pair.map((row) => {
      const r = row[keys.length]
      let index = r ? events.indexOf(r) : -1
      if (r && index < 0) index = events.push(r) - 1
      return [...row.slice(0, keys.length), index]
    }),
  )
  return { ...m, events, frames }
}
function unpack({ frames, events, cast, ...m }) {
  if (!Array.isArray(cast) || cast.length !== 2 || !Array.isArray(events) || events.length > 50) throw Error()
  if (
    !Number.isFinite(m.incoming) ||
    m.incoming < 0 ||
    m.incoming > 25 ||
    typeof m.carry !== 'boolean' ||
    typeof m.kind !== 'string'
  )
    throw Error()
  if (!Number.isInteger(m.first) || m.first < 0 || m.first >= frames.length) throw Error()
  for (const r of events) {
    if (!r || typeof r.kind !== 'string' || !Object.hasOwn(gestures, r.kind)) throw Error()
    for (const k of ['nx', 'nz', 'force', 'side', 'rate', 'time', 'look', 'style'])
      if (!Number.isFinite(r[k]) || Math.abs(r[k]) > 1e6) throw Error()
  }
  for (const pair of frames) {
    if (!Array.isArray(pair) || pair.length !== 2) throw Error()
    for (const row of pair)
      if (
        !Array.isArray(row) ||
        row.length !== keys.length + 1 ||
        row.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e6) ||
        !Number.isInteger(row.at(-1)) ||
        row.at(-1) < -1 ||
        row.at(-1) >= events.length
      )
        throw Error()
  }
  if (!Object.hasOwn(gestures, m.kind) || !Array.isArray(frames) || frames.length < 2 || frames.length > 240)
    throw Error('Invalid gesture')
  return {
    ...m,
    keeping: true,
    done: true,
    cast: cast.map((d) => recipe(d, true)),
    frames: frames.map((pair) =>
      pair.map((row) => [...row.slice(0, keys.length), events[row[keys.length]] ?? null]),
    ),
  }
}
export function notebook(onChange, notice) {
  let saved = [],
    last = null,
    queue = [],
    ring = [],
    history = []
  try {
    const records = JSON.parse(localStorage.getItem(prefix) || '[]')
    saved = records.map(unpack)
  } catch {}
  const persist = () => {
    try {
      localStorage.setItem(prefix, JSON.stringify(saved.map(pack)))
    } catch {
      notice('This browser cannot keep more gestures. Save a copy under Files.')
    }
  }
  function finish(m) {
    m.done = true
    if (m.keeping) persist()
    onChange()
  }
  function reset() {
    const prior = queue
    queue = []
    ring = []
    for (const m of prior) {
      if (m.frames.length > m.first + 8 || m.keeping) finish(m)
      else history = history.filter((x) => x !== m)
    }
    last = history[0] || null
  }
  function meet(sim, e) {
    // Retain the lead-in as well as the recovery. Samples store motion and
    // reaction cues independently of the body that will perform them.
    const s = sim.people[e.source]
    const pair = (a) => [a[0], a[e.source]]
    const m = {
      ...e,
      carry: s.carry,
      cast: [clone(sim.people[0].d), clone(s.d)],
      first: ring.length,
      frames: ring.map(pair),
      done: false,
      keeping: false,
    }
    last = m
    history.unshift(m)
    history.length = Math.min(history.length, 6)
    queue.push(m)
    onChange()
  }
  function record(people) {
    const all = people.map(snap)
    ring.push(all)
    if (ring.length > 39) ring.shift()
    for (const m of queue) {
      m.frames.push([all[0], all[m.source]])
      if (m.frames.length - m.first >= Math.round(2.04 / DT)) finish(m)
    }
    queue = queue.filter((m) => !m.done)
  }
  function collect(m = last) {
    if (!m || m.keeping) return
    m.keeping = true
    saved.unshift(m)
    if (m.done || m.frames.length > m.first) persist()
    onChange()
    notice('Kept in your notebook · ' + gestures[m.kind][0])
  }
  function remove(m) {
    saved = saved.filter((g) => g !== m)
    m.keeping = false
    persist()
    onChange()
  }
  function flush() {
    if (queue.some((m) => m.keeping)) persist()
  }
  window.addEventListener('pagehide', flush)
  function load(list) {
    if (!Array.isArray(list) || !list.length || list.length > 100) throw Error()
    const items = list.map(unpack)
    const unique = new Map([...items, ...saved].map((m) => [JSON.stringify(pack(m)), m]))
    saved = [...unique.values()]
    persist()
    onChange()
  }
  return {
    meet,
    record,
    reset,
    collect,
    remove,
    load,
    flush,
    get latest() {
      return last
    },
    get saved() {
      return saved
    },
    get history() {
      return history
    },
    get pending() {
      return queue.length
    },
  }
}
