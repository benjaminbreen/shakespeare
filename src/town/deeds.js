// What Will has done, and who knows of it.
//
// A deed is written down only if somebody saw it. People know what they saw
// or were told, and what they saw is a man in certain clothes: his hat and
// his coat. Someone who has met Will knows it was Will. So a change of
// clothes hides him from strangers and from nobody else.
//
// Word of a deed spreads as word.js says. As it fades it loses first the
// name, then one of the two garments. Good deeds go the same way as bad.
//
// Nothing here draws, and nothing is worked out until somebody asks.
import { goods } from '../writing/life/goods.js'
import { strength, carry, life, faintest, spot, streetOf } from './word.js'
export { spot, streetOf }

const { max, min, round } = Math
const most = 24 // deeds kept, and names kept on each

// How much there is to tell of a deed that has no price.
const worth = { blow: 0.2, fight: 0.5, spill: 0.2, break: 0.3, returned: 0.6, helped: 0.3, caught: 0.3, chase: 0.7 }
const kindly = new Set(['returned', 'helped', 'caught', 'chase'])
// A theft tells by what was taken: an apple 0.2, a purse about 0.5, a ring
// with a good stone 0.8. A hand caught in the purse tells a little less.
const taken = { purse: 0.45, ring: 0.62, silk: 0.4, book: 0.42, letter: 0.36, key: 0.36 }
export const ofTheft = (kind, pence = 0, kept = true) => min(0.9, (taken[kind] ?? 0.2) + 0.013 * pence) * (kept ? 1 : 0.8)
const things = { purse: 'a purse', ring: 'a ring', silk: 'some silk', book: 'a playbook', letter: 'a letter', key: 'a key' }
export const thingOf = (kind, label) => things[kind] || (label ? 'a ' + label : 'goods')

// Garments in the words of someone who saw them go by.
const seenAs = {
  cap: 'a dark cap', bonnet: 'a blue bonnet',
  doublet: 'a dark doublet', green: 'a green doublet', velvet: 'a red doublet',
}
const garment = (id) => seenAs[id] || 'a ' + (goods[id]?.name.toLowerCase() || 'coat')
export const lookOf = (worn) => ({ hat: worn?.head || '', coat: worn?.body || 'doublet' })
export const same = (a, b) => a.hat === b.hat && a.coat === b.coat
// What is remembered of a look: 'a blue bonnet and a green doublet'.
export function clothes({ hat, coat }) {
  if (coat === undefined) return hat ? garment(hat) : 'a bare head'
  if (hat === undefined) return garment(coat)
  return hat ? garment(hat) + ' and ' + garment(coat) : garment(coat) + ' and no hat'
}
const theMan = (marks) => (marks ? 'A man in ' + clothes(marks) + '.' : 'Nobody can say.')

// A steady draw between 0 and 1, so the same person has always heard, or
// never heard, the same news.
function draw(a, b) {
  let h = 2166136261
  for (const s of [a, '/', b]) for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2246822519)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}

export const hasMet = (person) => !!(person?.memory?.visits || person?.memory?.favour)

// 'in Cheapside', 'on London Bridge', 'at Paul’s Wharf'. The names are those
// of the walking lines in world/streets.js.
const common = /^(The|Stable|Market|Palace|Water|South|Churchyard)\b(?! of)/
export function inStreet(name) {
  if (!name) return 'in the street'
  const low = name[0].toLowerCase() + name.slice(1)
  if (/^(North|South) of |^Behind /.test(name)) return low
  if (/bookshops$/.test(name)) return 'among ' + name
  if (name === 'The Wall') return 'by the wall'
  const where = /^London Bridge|^Bankside| Hill$|^The quays?$/.test(name) ? 'on ' : /(Wharf|Stairs|Gate|Cross|Conduit|gate)$/i.test(name) ? 'at ' : 'in '
  if (common.test(name)) return where + (/^The [A-Z]/.test(name) ? 'the ' + name.slice(4) : /^The /.test(name) ? low : 'the ' + low)
  return where + (/^(Poultry|Old Bailey|Barbican|Stocks Market|Little Conduit|Inner Temple)$/.test(name) ? 'the ' : '') + name
}

const sex = (d) => (d.her ? 'woman' : 'man')
// What happened, said by one neighbour to another.
export function told(d) {
  const where = ' ' + inStreet(d.street) + '.'
  switch (d.what) {
    case 'theft': return 'Did you hear? Somebody stole ' + d.thing + where
    case 'attempt': return 'Did you hear? Somebody put a hand to ' + d.thing + where
    case 'blow': return 'Did you hear? A ' + sex(d) + ' was knocked down' + where
    case 'fight': return 'Did you hear? A ' + sex(d) + ' was struck' + where
    case 'spill': return 'Did you see? Somebody spilled ' + (d.thing || 'a basket') + where
    case 'break': return 'Did you hear? Somebody broke ' + (d.thing || 'a door') + where
    case 'returned': return 'Did you hear? A stranger gave back ' + (d.thing || 'a purse') + where
    case 'chase': return 'Did you hear? A cutpurse was caught' + where
    case 'helped': return 'Did you see? Somebody stopped to help a ' + sex(d) + ' up' + where
    default: return 'Did you hear? Somebody caught ' + (d.thing || 'a stray dog') + where
  }
}
// The same for the character sheet: 'for a purse'.
const cause = (d) =>
  ({
    theft: d.thing, attempt: d.thing, blow: 'knocking a ' + sex(d) + ' down', fight: 'striking a ' + sex(d),
    spill: 'spilling ' + (d.thing || 'a basket'), break: 'breaking ' + (d.thing || 'a door'),
    returned: 'giving back ' + (d.thing || 'a purse'), chase: 'catching a cutpurse', helped: 'helping a ' + sex(d) + ' up',
  })[d.what] || 'catching ' + (d.thing || 'a stray')

const text = (v) => typeof v === 'string'
const finite = Number.isFinite
const look = (m) => m && (text(m.hat) || text(m.coat))
// A saved deed that can be used, or nothing.
function sound(d) {
  return d && text(d.id) && text(d.what) && finite(d.w) && d.w > 0 && d.w <= 1 && finite(d.t) && Array.isArray(d.at) &&
    d.at.length === 2 && d.at.every(finite) && text(d.street) && text(d.place) && (d.marks === null || look(d.marks))
}

// `store` is a section of the save (src/world/save.js), or nothing in tests.
export function deeds(store) {
  const kept = store?.read()
  const list = Array.isArray(kept?.list) ? kept.list.filter(sound).slice(-most) : []
  for (const d of list) d.saw = d.saw && typeof d.saw === 'object' ? d.saw : {}
  let serial = finite(kept?.serial) ? kept.serial : 0
  let changed = false
  function write() {
    changed = false
    store?.write({ serial, list })
  }
  // Those who saw it remember it longer than the street does.
  const memory = (d) => life(d.w) * 1.5

  // Write down a deed. `saw` is the people who saw it, as the town has them.
  // With nobody there is no deed. `quiet` keeps the strangers' account back.
  function add({ what, w, thing = '', of = '', her = false, at, place, street, t, worn, saw }) {
    if (!saw.length) return null
    const marks = { hat: worn.hat, coat: worn.coat }
    const d = {
      id: 'deed-' + ++serial, kind: 'deed', what, good: kindly.has(what), w: round(1000 * (w ?? worth[what] ?? 0.3)) / 1000,
      thing, of, her, at: at.map((n) => round(n * 10) / 10), place, street, t: round(t * 10) / 10,
      marks, named: saw.some(hasMet), saw: {},
    }
    for (const p of saw.slice(0, most)) d.saw[p.id] = { left: 1, eye: true, met: hasMet(p), t: d.t }
    list.push(d)
    if (list.length > most) list.splice(0, list.length - most)
    changed = true
    return d
  }

  // What is said of a deed when only `left` of its strength is left.
  const account = (d, s, left) => ({
    deed: d, s,
    named: d.named && left > 0.55,
    marks: !d.marks ? null : left > 0.3 ? d.marks : d.marks.hat ? { hat: d.marks.hat } : { coat: d.marks.coat },
  })
  // What is being said at a spot now, the strongest first.
  function about(where, now) {
    const out = []
    for (let i = list.length - 1; i >= 0; i--) {
      const d = list[i]
      if (now - d.t > memory(d)) {
        list.splice(i, 1)
        changed = true
        continue
      }
      const s = strength(d, where, now)
      out.push(account(d, s, s / d.w))
    }
    return out.sort((a, b) => b.s - a.s)
  }
  // What one person knows of a deed: what they saw, what they were told, or
  // what they have picked up in the street. Nothing, if none of those.
  function knows(person, said) {
    const d = said.deed, note = d.saw[person.id]
    if (note) {
      const own = account(d, d.w * note.left, note.left)
      own.eye = !!note.eye
      if (note.eye) own.named = note.met
      if (note.look) own.marks = note.look
      return own
    }
    if (said.s < faintest || draw(person.id, d.id) >= said.s * 1.5) return null
    return said
  }
  // Whether that account is of the man who stands there now. 1 is certain;
  // 0.4 is someone who saw it, and sees one of the two garments again.
  function fits(known, person, worn) {
    if (known.named && hasMet(person)) return 1
    const m = known.marks
    if (!m) return 0
    const hat = m.hat === undefined || m.hat === worn.hat, coat = m.coat === undefined || m.coat === worn.coat
    if (hat && coat) return 1
    return known.eye && ((m.hat && hat) || (m.coat && coat && m.coat !== 'doublet')) ? 0.4 : 0
  }
  // How one person takes Will as he looks now. `said` is about(). `bad` and
  // `good` are the deeds they hold against him and to his credit.
  function regard(person, worn, said) {
    let bad = null, good = null, doubt = null, sum = 0
    for (const q of said) {
      const known = knows(person, q)
      if (!known) continue
      const f = fits(known, person, worn)
      if (!f) continue
      const weight = known.s * (q.deed.paid ? 0.35 : 1)
      if (f < 1) {
        if (!q.deed.good && !(doubt?.s > weight)) doubt = { ...known, s: weight }
      } else if (q.deed.good) {
        sum += weight
        if (!(good?.s > weight)) good = { ...known, s: weight }
      } else {
        sum -= weight
        if (!(bad?.s > weight)) bad = { ...known, s: weight }
      }
    }
    return { bad, good, doubt, sum }
  }

  // One tells another. Returns the news and the words for it, or nothing if
  // the first has nothing the second has not heard.
  function tell(a, b, said, now) {
    let best = null
    for (const q of said) {
      const known = knows(a, q)
      if (!known || q.deed.saw[b.id] || q.deed.w < 0.15) continue
      if (!known.eye && !q.deed.saw[a.id] && knows(b, q)) continue
      if (!best || known.s > best.s) best = known
    }
    if (!best) return null
    const d = best.deed
    const left = (d.saw[a.id]?.left ?? min(1, best.s / d.w)) * 0.7
    note(d, b.id, { left, t: round(now) })
    const named = best.named && (hasMet(a) || !best.eye)
    return { deed: d, lines: [told(d), 'Who was it?', named ? 'They say it was Will, the player.' : theMan(best.marks)] }
  }
  function note(d, id, row) {
    const ids = Object.keys(d.saw)
    // Hearsay makes room before those who saw it.
    if (ids.length >= most && !d.saw[id]) delete d.saw[ids.find((k) => !d.saw[k].eye) ?? ids[0]]
    d.saw[id] = { ...d.saw[id], ...row }
    changed = true
  }
  // Someone who knows it was Will has watched him change his clothes.
  function sawChange(person, worn, said) {
    let any = false
    for (const q of said) {
      const known = knows(person, q)
      if (!known || q.deed.good) continue
      note(q.deed, person.id, { left: d(known), look: { hat: worn.hat, coat: worn.coat }, t: q.deed.t })
      any = true
    }
    return any
    function d(known) {
      return min(1, max(0.4, known.s / known.deed.w))
    }
  }

  // The old single number, 0 to 100: what is known here of the man as he
  // looks now. His name alone counts half, for only some know his face.
  function heat(worn, said) {
    let sum = 0
    for (const q of said) {
      if (q.deed.good || !q.s) continue
      const m = q.marks
      const like = m && (m.hat === undefined || m.hat === worn.hat) && (m.coat === undefined || m.coat === worn.coat)
      sum += q.s * (like ? 1 : q.named ? 0.5 : 0.15) * (q.deed.paid ? 0.35 : 1)
    }
    return round(100 * min(1, sum))
  }
  // One plain line for the character sheet, or nothing.
  function sought(worn, said) {
    const loud = said.filter((q) => q.s >= 0.1 && !q.deed.paid)
    const bad = loud.find((q) => !q.deed.good)
    if (bad) {
      const { deed, marks } = bad
      const what = 'Sought ' + inStreet(deed.street) + (cause(deed) ? ' for ' + cause(deed) : '')
      if (bad.named) return what + ', by name.'
      if (!marks) return what + '.'
      const like = (marks.hat === undefined || marks.hat === worn.hat) && (marks.coat === undefined || marks.coat === worn.coat)
      return like ? what + ', by ' + clothes(marks) + '.' : what + '. They look for ' + clothes(marks) + '.'
    }
    const good = loud.find((q) => q.deed.good)
    return good ? 'Well spoken of ' + inStreet(good.deed.street) + ' for ' + cause(good.deed) + '.' : ''
  }

  return {
    list, add, about, knows, regard, tell, sawChange, heat, sought, note,
    // Put right: given back, paid for or answered for. It is still talked of,
    // and nobody is sent after him for it.
    settle(d) {
      d.paid = true
      changed = true
    },
    // It gets worse: he broke away from those who held him.
    worsen(d, by = 0.15) {
      d.w = min(0.95, d.w + by)
      delete d.paid
      changed = true
    },
    // Someone who travels passes with what they know.
    pass(id, where, now) {
      for (const d of list) {
        const s = strength(d, where, now)
        if (s >= 0.1) (d.with ||= {})[id] ??= round(now)
        else if (d.with?.[id] !== undefined && carry(d, where, now)) changed = true
      }
    },
    save() {
      if (changed) write()
    },
    forget() {
      list.length = 0
      write()
    },
  }
}
