// One save for the whole game.
//
// The game in play is the live save. Each part of the game keeps its own
// section of it: the City walk, the lodging at St Helen's, the writing
// ledger. A section is written when that part changes, so a failure in one
// cannot lose another. A note beside them records the day, the hour and
// where Will is.
//
// "Save game" copies the live save into a kept save. Loading a kept save
// first keeps the game in play under "Before loading", then copies the kept
// one over it. The page then reloads, so every part starts from what it
// reads. A whole save can be written to one file and read back, which is
// the way to carry a game between browsers or between the standalone pages.
//
// Settings, the sound mix and saved gestures belong to the device, not to
// a game. They stay under their own keys and are not copied here.
//
// Saves made before this file existed are adopted once, into the live save,
// each part the first time it is used. The old keys are left exactly as
// they were.

export const FORMAT = 2
const ROOT = 'sit2/'
// Where a part's record is kept in the browser, for tests that look there.
export const liveKey = (name, sub) => ROOT + 'live/' + name + (sub === undefined ? '' : '/' + sub)
const LIVE = ROOT + 'live/'
const KEPT = ROOT + 'kept/'
const INDEX = ROOT + 'index'
const LIMIT = 12

// Browser storage, or a table in memory where the browser refuses it. A
// standalone page opened from a file may have no storage at all.
export function memoryStore() {
  const table = new Map()
  return {
    getItem: (k) => (table.has(k) ? table.get(k) : null),
    setItem: (k, v) => void table.set(k, String(v)),
    removeItem: (k) => void table.delete(k),
    key: (i) => [...table.keys()][i] ?? null,
    get length() {
      return table.size
    },
  }
}
function browserStore() {
  try {
    const s = globalThis.localStorage
    const probe = ROOT + 'probe'
    s.setItem(probe, '1')
    s.removeItem(probe)
    return s
  } catch {
    return null
  }
}

export function makeSave(storage = browserStore()) {
  const lasting = !!storage
  const store = storage || memoryStore()
  const sections = new Map()
  let failed = false

  const get = (key) => {
    try {
      return store.getItem(key)
    } catch {
      return null
    }
  }
  const put = (key, text) => {
    try {
      store.setItem(key, text)
      return true
    } catch {
      failed = true
      return false
    }
  }
  const drop = (key) => {
    try {
      store.removeItem(key)
    } catch {
      // Nothing to remove.
    }
  }
  const parse = (text) => {
    if (typeof text !== 'string') return null
    try {
      return JSON.parse(text)
    } catch {
      return null
    }
  }
  function keysUnder(prefix) {
    const out = []
    try {
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i)
        if (k && k.startsWith(prefix)) out.push(k)
      }
    } catch {
      // An unreadable store has no keys.
    }
    return out
  }

  // The note kept beside the live save.
  function meta() {
    const m = parse(get(LIVE + 'meta'))
    return m && m.format === FORMAT ? m : null
  }
  function mark(patch = {}) {
    const now = new Date().toISOString()
    const next = { format: FORMAT, created: now, ...(meta() || {}), ...patch, saved: now }
    return put(LIVE + 'meta', JSON.stringify(next))
  }
  // After a load or a new game the page reloads. Until it does, the game
  // still running must not write itself over the one just put in play.
  let settled = false
  // Behind the title of a new game the street is already running, but there is
  // no game to save until the player begins. What is written before then is
  // held here, and goes to the browser on release() or is lost with the page.
  let held = null
  const note = (patch) => {
    if (!held) return settled || mark(patch)
    Object.assign(held.note, patch)
    return true
  }
  function release() {
    if (!held) return
    const { records, note } = held
    held = null
    for (const [k, text] of records) put(k, text)
    mark(note)
  }

  // Read-only access to the keys that parts of the game used before.
  const old = {
    get,
    parse: (key) => parse(get(key)),
    keys: (prefix) => keysUnder(prefix),
  }

  // A part of the game. `version` is the shape it writes today. `migrate`
  // brings an older shape up to it. `legacy(old)` returns what the part
  // saved before this file existed, already in today's shape: a list of
  // { sub, data }, or { items, note } to add to the note beside the save.
  function section(name, { version = 1, migrate = null, legacy = null } = {}) {
    if (!/^[a-z][a-z0-9-]*$/.test(name)) throw Error('Bad section name: ' + name)
    const base = LIVE + name
    const key = (sub) => (sub === undefined || sub === null || sub === '' ? base : base + '/' + sub)
    let looked = false
    // Bring this part's old save into a game that has never held one. A
    // new game and a loaded game never look at the old keys.
    function adopt() {
      if (looked) return false
      looked = true
      const m = meta()
      if (!legacy || m?.fresh || m?.adopted?.includes(name)) return false
      let found = null
      try {
        found = legacy(old)
      } catch {
        found = null
      }
      const items = Array.isArray(found) ? found : found?.items || []
      let count = 0
      for (const { sub, data } of items)
        if (data !== null && data !== undefined && put(key(sub), JSON.stringify({ v: version, d: data }))) count++
      mark({ ...(found?.note || {}), adopted: [...(meta()?.adopted || []), name] })
      return count > 0
    }
    const part = {
      name,
      version,
      adopt,
      read(sub) {
        adopt()
        const raw = parse(held?.records.get(key(sub)) ?? get(key(sub)))
        if (!raw || typeof raw.v !== 'number' || raw.v > version) return null
        if (raw.v === version) return raw.d
        if (!migrate) return null
        try {
          return migrate(raw.d, raw.v) ?? null
        } catch {
          return null
        }
      },
      write(data, sub) {
        if (settled) return true
        adopt()
        const text = JSON.stringify({ v: version, d: data })
        if (held) {
          held.records.set(key(sub), text)
          return true
        }
        const ok = put(key(sub), text)
        if (ok && !meta()) mark()
        return ok
      },
      remove(sub) {
        held?.records.delete(key(sub))
        return settled || drop(key(sub))
      },
      // The names of the separate records this part keeps, such as one per street layout.
      subs() {
        adopt()
        return keysUnder(base + '/').map((k) => k.slice(base.length + 1))
      },
      // True when a record exists but was written by a newer game.
      newer(sub) {
        const raw = parse(get(key(sub)))
        return !!raw && raw.v > version
      },
    }
    sections.set(name, part)
    return part
  }

  // Adopt every part's old save now. True if anything was found.
  function adopt() {
    let found = false
    for (const part of sections.values()) found = part.adopt() || found
    return found
  }

  const index = () => {
    const list = parse(get(INDEX))
    return Array.isArray(list) ? list.filter((e) => e && typeof e.id === 'string') : []
  }
  const kept = () => index().sort((a, b) => (a.saved < b.saved ? 1 : -1))
  function copy(from, to) {
    for (const k of keysUnder(to)) drop(k)
    for (const k of keysUnder(from)) {
      const text = get(k)
      if (text === null || !put(to + k.slice(from.length), text)) {
        for (const made of keysUnder(to)) drop(made)
        return false
      }
    }
    return true
  }
  // Copy the game in play into a kept save. Returns its id, or null when
  // the browser has no room. `fixed` reuses one id, for the safety copies.
  function keep(name, fixed = null) {
    const m = meta()
    if (!m) return null
    const id = fixed || Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36)
    let list = index().filter((e) => e.id !== id)
    // The oldest ordinary saves make room. A safety copy is never dropped for one.
    const ordinary = list.filter((e) => !e.safety).sort((a, b) => (a.saved < b.saved ? -1 : 1))
    while (!fixed && ordinary.length >= LIMIT) {
      const old = ordinary.shift()
      for (const k of keysUnder(KEPT + old.id + '/')) drop(k)
      list = list.filter((e) => e !== old)
    }
    if (!copy(LIVE, KEPT + id + '/')) return null
    const entry = {
      id,
      name: String(name || 'Saved game').slice(0, 80),
      saved: new Date().toISOString(),
      minutes: m.minutes ?? null,
      place: m.place ?? null,
      safety: !!fixed,
    }
    if (!put(INDEX, JSON.stringify([...list, entry]))) {
      for (const k of keysUnder(KEPT + id + '/')) drop(k)
      return null
    }
    return id
  }
  function forget(id) {
    for (const k of keysUnder(KEPT + id + '/')) drop(k)
    put(INDEX, JSON.stringify(index().filter((e) => e.id !== id)))
  }
  // Put a kept save in play. The caller reloads the page afterwards. The
  // game in play is kept first, and the load is refused if that fails.
  function load(id) {
    if (!index().some((e) => e.id === id)) return false
    const from = KEPT + id + '/',
      swap = ROOT + 'swap/'
    const clear = () => {
      for (const k of keysUnder(swap)) drop(k)
    }
    // Take the save aside first. Loading the safety copy itself would
    // otherwise be overwritten by the game it replaces.
    if (!copy(from, swap)) return false
    if (meta() && !keep('Before loading', 'before-load')) {
      clear()
      return false
    }
    const ok = copy(swap, LIVE)
    clear()
    // A failed copy leaves nothing in play. Put back what was there.
    if (!ok) copy(KEPT + 'before-load/', LIVE)
    settled = ok
    return ok
  }
  // Clear the game in play for a new one. The old one is kept first.
  function begin() {
    if (meta()) keep('Before the new game', 'before-new')
    for (const k of keysUnder(LIVE)) drop(k)
    settled = mark({ fresh: true })
    return settled
  }

  // One file holding the game in play.
  function pack() {
    const records = {}
    for (const k of keysUnder(LIVE)) records[k.slice(LIVE.length)] = parse(get(k))
    return JSON.stringify({ shakespeareInTrouble: FORMAT, records })
  }
  // Read such a file into a kept save. The game in play is not touched.
  function unpack(text, name = 'Imported game') {
    const file = parse(text)
    if (!file || file.shakespeareInTrouble !== FORMAT || !file.records?.meta) return null
    if (file.records.meta.format !== FORMAT) return null
    const id = Date.now().toString(36) + 'f'
    const base = KEPT + id + '/'
    for (const [k, value] of Object.entries(file.records)) {
      if (!/^[a-z][a-z0-9-]*(\/[\w.-]+)?$/.test(k) || !put(base + k, JSON.stringify(value))) {
        for (const made of keysUnder(base)) drop(made)
        return null
      }
    }
    const m = file.records.meta
    const entry = {
      id,
      name: String(name).slice(0, 80),
      saved: new Date().toISOString(),
      minutes: m.minutes ?? null,
      place: m.place ?? null,
      safety: false,
    }
    if (!put(INDEX, JSON.stringify([...index(), entry]))) {
      for (const made of keysUnder(base)) drop(made)
      return null
    }
    return id
  }

  return {
    section,
    adopt,
    meta,
    note,
    hold: () => void (held ??= { records: new Map(), note: {} }),
    release,
    keep,
    kept,
    load,
    forget,
    begin,
    pack,
    unpack,
    // True when the game in play has no records yet: a first visit, or a
    // new game that has not been played.
    get empty() {
      return keysUnder(LIVE).every((k) => k === LIVE + 'meta')
    },
    // True once a load or a new game has been put in play and the page should reload.
    get settled() {
      return settled
    },
    // False when the browser gives no storage: the game lasts until the page closes.
    get lasting() {
      return lasting && !failed
    },
    old,
  }
}

// The game's save. Tests make their own with makeSave(memoryStore()).
// The short offline audience opens on the same evening every time.
// Its notes and actions last for this visit and never replace a campaign.
export const save = globalThis.document?.body?.dataset?.audience ? makeSave(null) : makeSave()
