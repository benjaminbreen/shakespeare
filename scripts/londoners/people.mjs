// Turn the catalogue entries fetched by harvest.mjs into the recorded
// people of src/london/folk/recorded-people.js.
//   node scripts/londoners/people.mjs [path to req1_orders.csv]
//
// A person is kept only if
//   - the entry names them with a London or Southwark place the survey has,
//   - the record shows them alive in or after October 1593 (a will proved
//     from February 1594 on; a party to a suit of 1590 to 1596), and
//   - their style is one a householder bears.
// Anything the script cannot read with confidence is left out. See
// src/london/notes/recorded-people.md.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { quarter } from '../../src/london/plots.js'
import { doorway } from '../../src/places/building.js'
import { parishes, aliases, streetNames, shopOf, plainShop, houseStyles, skipStyles, plain } from './gazetteer.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const read = (f) => readFileSync(join(here, 'catalogue', f), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const wills = read('prob11.jsonl')
const suits = read('req2.jsonl')

// The surveyed streets that have doors, by quarter.
const doors = { city: new Map(), bank: new Map() }
for (const q of ['city', 'bank']) {
  const plan = quarter(q)
  for (const lot of plan.plots) {
    if (lot.back) continue
    const s = Math.sin(lot.angle),
      c = Math.cos(lot.angle)
    const door = doorway({ seed: lot.seed, width: lot.width, depth: lot.depth, levels: lot.levels, district: q })
    const fx = lot.x + s * lot.b,
      fz = lot.z + c * lot.b
    const qx = fx + c * door.x + s * 0.75,
      qz = fz - s * door.x + c * 0.75
    const name = plan.street(qx + s * 1.5, qz + c * 1.5, 2) || plan.street(qx, qz, 3) || ''
    if (!name) continue
    const e = doors[q].get(name) || { shop: 0, house: 0 }
    e[door.shop ? 'shop' : 'house']++
    doors[q].set(name, e)
  }
}
const streetKey = { city: new Map(), bank: new Map() }
for (const q of ['city', 'bank']) for (const name of doors[q].keys()) streetKey[q].set(plain(name), name)
const parishKey = new Map()
for (const q of ['city', 'bank'])
  for (const [name, streets] of Object.entries(parishes[q])) {
    const have = streets.filter((s) => doors[q].has(s))
    const missing = streets.filter((s) => !doors[q].has(s))
    if (missing.length) console.error('not in the survey:', name, missing.join(', '))
    if (have.length) parishKey.set(plain(name), { q, where: name, streets: have })
  }
for (const [k, name] of Object.entries(aliases)) {
  const p = parishKey.get(plain(name))
  if (p) parishKey.set(k, p)
}

// Where a place phrase falls: a street (tier 1), a parish (2), or the
// City or Southwark at large (3).
function resolve(text) {
  let t = text.trim().replace(/\.$/, '').replace(/^the parish of /i, '').replace(/^(the )?(City of )?London of /i, '')
  const whole = plain(t)
  if (['london', 'city of london', 'the city of london', 'london middlesex'].includes(whole)) return { q: 'city', tier: 3, where: 'London', streets: [] }
  if (['southwark', 'southwark surrey', 'the borough of southwark'].includes(whole)) return { q: 'bank', tier: 3, where: 'Southwark', streets: [] }
  const south = /Surrey|Southwark/i.test(t)
  const core = plain(t.replace(/,? (in )?(the )?(City of London|Middlesex|Surrey|London)$/i, ''))
  const order = south ? ['bank', 'city'] : ['city', 'bank']
  // Members of the inns of court kept chambers, not houses in the lanes.
  if (/\b(temple|inn|inns)\b/.test(core)) return null
  // A parish that shares its name with a street is still a parish.
  const parish = parishKey.get(core)
  if (parish && /^(st|all hallows|christ) /.test(core)) return { q: parish.q, tier: 2, where: parish.where, streets: parish.streets }
  if (streetNames[core]) {
    const [q, name] = streetNames[core]
    if (doors[q].has(name)) return { q, tier: 1, where: name, streets: [name] }
  }
  for (const q of order) {
    if (!south && q === 'bank') break
    const name = streetKey[q].get(core)
    if (name) return { q, tier: 1, where: name, streets: [name] }
  }
  const p = parishKey.get(core)
  if (p) return { q: p.q, tier: 2, where: p.where, streets: p.streets }
  return null
}

// What a style makes of its bearer: a shop, a house, or nothing.
const title = (s) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase())
function standing(raw) {
  let st = plain(raw.replace(/\[.*?\]/g, ''))
  st = st.replace(/^citizen and /, '').replace(/^late /, 'late ')
  if (st === 'gent') st = 'gentleman'
  if (st === 'esq') st = 'esquire'
  if (skipStyles.includes(st)) return null
  const first = st.split(' and ')[0]
  for (const s of [st, first]) {
    if (shopOf[s]) return { style: title(s), shop: shopOf[s] }
    if (plainShop.includes(s)) return { style: title(s), shop: 'shop' }
    if (houseStyles.includes(s)) return { style: title(s), shop: '' }
  }
  if (st === '') return { style: '', shop: '' }
  return null
}

const firstName = (name) => name.replace(/^(Sir|Dame|Lady|Doctor|Dr|Master|Mr|Mistress|Mrs) /, '').split(' ')[0]
const primary = (name) => name.split(/ alias | or | otherwise /)[0].replace(/\s*\[.*?\]/g, '').replace(/\s*\(.*?\)/g, '').trim()

// The wills, read once for the names and sexes, then for the people.
function readWill(r) {
  const m = /^Will of (.+?)\.?\s*$/.exec(r.text)
  if (!m) return null
  const body = m[1]
  const i = body.indexOf(' of ')
  if (i < 0) return null
  const left = body.slice(0, i)
  let place = body.slice(i + 4)
  let [name, ...rest] = left.split(', ')
  let style = rest.join(', ')
  if (/^(Freeman|Free|Citizen|One|Member)$/i.test(style)) {
    const c = /^the (?:Company|Mystery|Art|Society) of (.+?) of (.+)$/.exec(place)
    if (!c) return null
    style = c[1].replace(/s$/, '')
    place = c[2]
  }
  name = primary(name)
  if (!/^[A-Z][A-Za-z'’-]+( [A-Za-z][A-Za-z'’-]+){1,3}$/.test(name)) return null
  return { name, style, place }
}
const sexCount = new Map()
const parsedWills = []
for (const r of wills) {
  const w = readWill(r)
  if (!w) continue
  parsedWills.push([r, w])
  const st = plain(w.style)
  const f = firstName(w.name)
  const e = sexCount.get(f) || [0, 0]
  if (/^(widow|wife|spinster|single ?woman|gentlewoman|late wife)$/.test(st) || /^(Dame|Lady) /.test(w.name)) e[1]++
  else if (st) e[0]++
  sexCount.set(f, e)
}
const sexOf = (name) => {
  if (/^(Dame|Lady|Mistress|Mrs) /.test(name)) return 'f'
  if (/^(Sir|Doctor|Dr|Master|Mr) /.test(name)) return 'm'
  const e = sexCount.get(firstName(name))
  if (!e || e[0] === e[1]) return null
  return e[1] > e[0] ? 'f' : 'm'
}

const people = []
const left = { style: 0, place: 0, sex: 0, date: 0, tier: 0 }
function add(p) {
  // The City at large is too wide for a house: only a keeper of a shop the
  // game puts by trade is placed there.
  if (p.tier === 3 && (!p.shop || p.shop === 'shop' || p.female)) return left.tier++
  people.push(p)
}
for (const [r, w] of parsedWills) {
  if (r.from < 15940201 || r.from > 16081231) {
    left.date++
    continue
  }
  const at = resolve(w.place)
  if (!at) {
    left.place++
    continue
  }
  const s = standing(w.style)
  if (!s) {
    left.style++
    continue
  }
  const sex = /^(Widow|Wife|Gentlewoman)$/.test(s.style) ? 'f' : sexOf(w.name)
  if (!sex) {
    left.sex++
    continue
  }
  // A woman keeps a house door; a widow's shop is not on record here.
  add({ name: w.name, female: sex === 'f', style: s.style, shop: sex === 'f' ? '' : s.shop, ...at, kind: 'will', date: r.from, ref: r.ref, matter: '', order: 0 })
}

// The order books: which suits the court was hearing, and when. A suit the
// catalogue leaves undated is dated by its orders.
const surname = (s) =>
  s.toLowerCase().replace(/\[\?\]/g, '').replace(/[^a-z]/g, '').replace(/^ff/, 'f').replace(/y/g, 'i').replace(/ph/g, 'f').replace(/ck/g, 'k')
    .replace(/(.)\1/g, '$1').replace(/es?$/, '')
function near(a, b) {
  if (a === b) return true
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false
  let i = 0,
    j = 0,
    miss = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) i++, j++
    else {
      if (++miss > 1) return false
      if (a.length > b.length) i++
      else if (b.length > a.length) j++
      else i++, j++
    }
  }
  return true
}
function csv(text) {
  const rows = []
  let row = [],
    cell = '',
    quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') cell += '"', i++
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') row.push(cell), (cell = '')
    else if (c === '\n') row.push(cell), rows.push(row), (row = []), (cell = '')
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) row.push(cell), rows.push(row)
  const head = rows.shift().map((h) => h.replace(/^\ufeff/, ''))
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])))
}
const styleWords = /\b(gent|gentleman|esquier|esquire|esq|knight|widowe?|widdowe|clarke|clerke?|and others|others|his wief|his wyfe|his wife|the elder|the younger|doctor|alderman)\b.*$/i
const partySurnames = (cell) =>
  cell.split(/\s*[;|]\s*/).map((p) => p.replace(/\[[a-z]+\]/gi, (m) => m.slice(1, -1)).replace(styleWords, '').trim())
    .filter((p) => p && !/\?|\.\.\./.test(p)).map((p) => surname(p.split(/\s+/).pop())).filter((s) => s.length > 2)
// The first two letters of each forename in a list of parties, as a check
// that a surname match is the same person.
const fore = (cell) =>
  cell.replace(/\[[a-z]+\]/gi, (m) => m.slice(1, -1)).split(/\s*[;|,]\s*|\s+and\s+/).map((p) => p.trim().replace(/^(S[i]?r|Sir|Dame|M[aiste]*r|Mr)\.? /i, ''))
    .map((p) => p.split(/\s+/)[0].toLowerCase().replace(/^ff/, 'f').replace(/[^a-z]/g, '').slice(0, 2)).filter((f) => f.length === 2)
const orders = []
const ordersPath = process.argv[2] || join(here, '../../../Historical Mysteries/requests-books-1591-95-2026-12-20/export/req1_orders.csv')
if (existsSync(ordersPath))
  for (const o of csv(readFileSync(ordersPath, 'utf8'))) {
    const p = partySurnames(o.plaintiffs),
      d = partySurnames(o.defendants)
    if (p.length && d.length && /^\d{4}-\d{2}/.test(o.date)) orders.push({ fp: fore(o.plaintiffs), p, d, month: +o.date.slice(0, 4) * 100 + +o.date.slice(5, 7), piece: o.piece, raw: o.plaintiffs + ' v ' + o.defendants })
  }
else console.error('order books not found; suits are dated from the catalogue alone')

const cut = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)).replace(/[,;:]$/, '') + '…')
const forenames = new Set([...sexCount.keys()])
function parties(segment) {
  const text = segment.replace(/\s*\[.*?\]/g, '').replace(/\s*\(.*?\)/g, '').replace(/\bcitizen and /gi, 'citizen-and-')
  const out = []
  for (const chunk of text.split(/,\s+and\s+|,\s+|\s+and\s+/)) {
    const m = /^((?:Sir |Dame )?[A-Z][a-z]+(?: [A-Z][A-Za-z'’-]+){1,2})\b(.*)$/.exec(chunk.trim())
    if (m && forenames.has(firstName(m[1]))) out.push({ name: m[1], rest: m[2] })
    else if (out.length) out[out.length - 1].rest += ', ' + chunk
  }
  return out
}
const styles = [...Object.keys(shopOf), ...plainShop, ...houseStyles, ...skipStyles].sort((a, b) => b.length - a.length)
let joined = 0
for (const r of suits) {
  const t = r.text
  const P = /Plaintiffs?: (.*?)\.? (?:Defendants?|Subject|County|Document type):/.exec(t)
  const D = /Defendants?: (.*?)\.? (?:Subject|County|Document type|See also):/.exec(t)
  const S = /Subject: (.*?)\.? (?:County|Document type|See also):/.exec(t)
  const T = /Short Title: (.+?) v (.+?)\./.exec(t)
  if (!P || !D || !T) continue
  // The court's orders in this suit.
  const tp = surname(T[1].split(/ and |,| /)[0]),
    td = surname(T[2].split(/ and |,| /)[0])
  const tf = fore(P[1].replace(/\s*\(.*?\)/g, ''))
  const dated = r.to - r.from < 30000
  const year = Math.floor(r.from / 10000)
  let order = 0,
    piece = '',
    hit = null
  for (const o of orders) {
    if (dated && Math.abs(Math.floor(o.month / 100) - year) > 3) continue
    if (o.p.some((s) => near(s, tp)) && o.d.some((s) => near(s, td)) && o.fp.some((f) => tf.includes(f)) && (!order || o.month < order)) (order = o.month), (piece = o.piece), (hit = o)
  }
  if (order) joined++
  if (order && process.env.JOINS) console.error(T[1] + ' v ' + T[2] + ' | ' + r.dates + ' | order ' + order + ' ' + hit.raw)
  if (dated ? year < 1590 || year > 1596 : !order) {
    left.date++
    continue
  }
  const when = dated ? year : Math.floor(order / 100)
  for (const [side, seg] of [['plaintiff', P[1]], ['defendant', D[1]]])
    for (const person of parties(seg)) {
      const rest = person.rest.replace(/citizen-and-/g, 'citizen and ')
      if (/deceased|\blate of\b|\bson of\b|\bdaughter of\b|\bservant (to|of)\b|\binfant\b/i.test(rest)) continue
      let at = null
      for (const m of rest.matchAll(/\bof ((?:the |St\.? |Saint )?[A-Z][^,;]*(?:, (?:Surrey|Middlesex|London))?)/g)) if ((at = resolve(m[1]))) break
      if (!at) {
        left.place++
        continue
      }
      const low = ' ' + plain(rest) + ' '
      const word = styles.find((s) => low.includes(' ' + s + ' '))
      const s = standing(word || '')
      if (!s) {
        left.style++
        continue
      }
      const name = primary(person.name)
      const sex = /^(Widow|Wife|Gentlewoman)$/.test(s.style) ? 'f' : sexOf(name)
      if (!sex) {
        left.sex++
        continue
      }
      add({
        name, female: sex === 'f', style: s.style, shop: sex === 'f' ? '' : s.shop, ...at, kind: 'suit', date: when, ref: r.ref,
        matter: S ? side + ': ' + cut(S[1], 110) : side, order, piece,
      })
    }
}

// One person from several entries: the same name in the same place, or the
// same name and trade in the City at large.
const byKey = new Map()
const merged = []
for (const p of people) {
  const key = plain(p.name) + '|' + (p.tier === 3 ? p.shop : p.where)
  const q = byKey.get(key)
  if (!q) {
    byKey.set(key, p)
    merged.push(p)
    p.also = []
    continue
  }
  if (q.ref !== p.ref && q.also.length < 2 && !q.also.some((a) => a[0] === p.ref)) q.also.push([p.ref, p.kind, p.date])
  if (!q.order && p.order) (q.order = p.order), (q.piece = p.piece)
  if (!q.matter && p.matter) q.matter = p.matter
}
merged.sort((a, b) => a.tier - b.tier || (a.ref < b.ref ? -1 : 1))

// Names for the people no record places: forenames and surnames as the
// will registers of these years spell them, as often as they occur there.
const tally = { m: new Map(), f: new Map(), s: new Map() }
for (const [, w] of parsedWills) {
  const sex = sexOf(w.name)
  const f = firstName(w.name),
    last = w.name.split(' ').pop()
  if (!sex || !/^[A-Z][a-z]+$/.test(f) || !/^[A-Z][a-z]+$/.test(last)) continue
  tally[sex].set(f, (tally[sex].get(f) || 0) + 1)
  tally.s.set(last, (tally.s.get(last) || 0) + 1)
}
const counted = (map, least) => [...map].filter(([, n]) => n >= least).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
const pool = { male: counted(tally.m, 3), female: counted(tally.f, 2), surnames: counted(tally.s, 1) }

const rows = merged.map((p) => [
  p.name, p.female ? 1 : 0, p.style, p.shop, p.q, p.tier, p.where, p.streets.join('|'), p.kind === 'will' ? 'w' : 's', p.date, p.ref, p.matter,
  p.order, p.piece || '', p.also.map((a) => a.join('~')).join('|'),
])
const file = join(here, '../../src/london/folk/recorded-people.js')
writeFileSync(
  file,
  `// Made by scripts/londoners/people.mjs from The National Archives' catalogue
// (PROB 11, REQ 2). Do not edit by hand. Contains public sector information
// licensed under the Open Government Licence v3.0.
// A row: name, woman, style, shop, quarter, tier (1 street, 2 parish,
// 3 London at large), place as recorded, streets, w(ill) or s(uit), date
// (yyyymmdd of probate, or the year of the suit), reference, matter, month
// of the court's first order found (yyyymm), order book, other references.
export const recorded = [
${rows.map((r) => JSON.stringify(r)).join(',\n')},
]
export const pool = ${JSON.stringify(pool)}
`,
)

const count = (f) => merged.reduce((m, p) => ((m[f(p)] = (m[f(p)] || 0) + 1), m), {})
console.log('people', merged.length, count((p) => p.q + ' tier ' + p.tier + ' ' + p.kind))
console.log('left out', left, 'suits with an order', joined, 'of', suits.length)
console.log('doors', count((p) => (p.shop ? 'shop' : 'house')), 'women', merged.filter((p) => p.female).length)
console.log('pool', pool.male.length, pool.female.length, pool.surnames.length)
