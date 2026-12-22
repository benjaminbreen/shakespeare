// Recorded Londoners at the doors of the surveyed streets.
//
// recorded-people.js lists people whom a record at The National Archives
// names with a trade and a London home in the years about October 1593: a
// will proved in the Prerogative Court of Canterbury, or a suit in the
// Court of Requests. `seat` gives each a door:
//   tier 1  the record names the street, and they stand in that street
//   tier 2  the record names the parish, and they stand in a street of it
//   tier 3  the record says only "of London" with a trade, and they keep a
//           shop of that trade where the game already puts the trade
// The door itself is never on record. The face, dress, age and words of a
// recorded person are made as for anyone else. See
// ../notes/recorded-people.md for what each tier rests on.
import { recorded as rows, pool } from './recorded-people.js'
import { hash } from './posts.js'

// Set a tier to false to leave its people out.
export const tiers = { 1: true, 2: true, 3: true }

const text = (s) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
export const people = rows.map(([name, woman, style, shop, quarter, tier, where, streets, kind, date, ref, matter, order, book, also]) => ({
  name, female: !!woman, style, shop, quarter, tier, where, streets: streets ? streets.split('|') : [], kind: kind === 'w' ? 'will' : 'suit',
  date, ref, matter, order, book, also: also ? also.split('|').map((a) => a.split('~')[0]) : [], seed: text(ref + name),
}))
const names = new Set(people.map((p) => p.name))
const inns = ['tavern', 'alehouse']

// Give the recorded people of a quarter their doors. `doors` are the shop
// and house posts (posts.js); a post that gets someone has `holder` set,
// and a shop takes its holder's trade. The same people get the same doors
// on every visit.
export function seat(doors, quarter) {
  const byStreet = new Map()
  const byTrade = new Map()
  for (const d of doors) {
    if (!byStreet.has(d.street)) byStreet.set(d.street, { shop: [], house: [] })
    byStreet.get(d.street)[d.type].push(d)
    if (d.type === 'shop') {
      if (!byTrade.has(d.trade)) byTrade.set(d.trade, [])
      byTrade.get(d.trade).push(d)
    }
  }
  let seated = 0
  for (const p of people) {
    if (p.quarter !== quarter || !tiers[p.tier]) continue
    const want = p.shop ? 'shop' : 'house'
    let free
    if (p.tier === 3) free = (byTrade.get(p.shop) || []).filter((d) => !d.holder)
    else {
      free = p.streets.flatMap((s) => byStreet.get(s)?.[want] || []).filter((d) => !d.holder)
      if (want === 'shop') {
        // A shop of the same trade first; a tavern stays a tavern.
        const same = free.filter((d) => d.trade === p.shop)
        free = same.length ? same : free.filter((d) => !inns.includes(d.trade) || inns.includes(p.shop))
      }
    }
    if (!free.length) continue
    const door = free[hash(p.seed, 17) % free.length]
    door.holder = p
    if (want === 'shop' && p.tier < 3) door.trade = p.shop
    seated++
  }
  return seated
}

// Whether the person of this kind at a door is its recorded holder.
export const holds = (post, kind) => {
  const h = post?.holder
  return h && kind === (h.female ? 'goodwife' : 'master') ? h : null
}
// How a recorded holder is dressed, where the style says more than the
// door does.
export const dressOf = (h) =>
  /^(Gentleman|Esquire|Knight)$/.test(h.style) ? { dress: 'Gentleman', rank: 'gentry' }
  : h.style === 'Widow' ? { dress: 'Widow', rank: 'citizen' }
  : h.style === 'Merchant' || h.style === 'Alderman' ? { rank: 'merchant' }
  : null

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// What the record says of a person, for their card.
export function recordNote(h) {
  const an = /^[aeiou]/i.test(h.style) ? 'an ' : 'a '
  const place = h.tier === 2 ? 'the parish of ' + h.where : h.where
  const who = h.style ? 'Recorded as ' + an + h.style.toLowerCase() + ' of ' + place : 'Recorded as of ' + place
  let line
  if (h.kind === 'will') {
    const y = Math.floor(h.date / 10000), m = Math.floor(h.date / 100) % 100, d = h.date % 100
    line = who + ' in a will proved ' + d + ' ' + months[m - 1] + ' ' + y
  } else {
    line = who + ' in a Court of Requests suit of ' + h.date
    if (h.order) line += '; the court made an order in it in ' + months[(h.order % 100) - 1] + ' ' + Math.floor(h.order / 100)
  }
  line += ' (TNA ' + h.ref + (h.order ? ', ' + h.book : '') + ')'
  return line + '. ' + (h.tier === 1 ? 'Which house in the street is not recorded' : 'The house is not recorded')
}

// A name for someone no record places: a forename and a surname as the
// will registers of 1593 to 1608 spell them, each as common as it is
// there. Never the full name of a recorded person.
const ladder = (list) => {
  let sum = 0
  const steps = list.map(([name, n]) => [name, (sum += n)])
  return (u) => {
    const at = u * sum
    let lo = 0, hi = steps.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (steps[mid][1] > at) hi = mid
      else lo = mid + 1
    }
    return steps[lo][0]
  }
}
const draw = { male: ladder(pool.male), female: ladder(pool.female), surname: ladder(pool.surnames) }
export function invented(seed, female, taken) {
  for (let k = 0; k < 12; k++) {
    const name = draw[female ? 'female' : 'male'](hash(seed, 51 + k) / 4294967296) + ' ' + draw.surname(hash(seed, 61 + k) / 4294967296)
    if (!names.has(name) && !taken(name)) return name
  }
  return null
}
