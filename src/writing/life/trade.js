import { basics, goods, shops, skills, slots } from './goods.js'
import { tuneEntry } from '../tunes.js'

const own = (map, id) => typeof id === 'string' && Object.hasOwn(map, id)
const dayOf = (s) => Math.floor(s.minutes / 1440)
const maxPurse = 999999
const stack = (item) => (item.slot || item.kind === 'book' ? 1 : 99)
const localSkills = Object.keys(skills).filter((id) => !skills[id].person)

export function newLife() {
  return {
    pence: 36,
    bag: { doublet: 1, hose: 1, cap: 1, apple: 1 },
    equipped: { ...basics },
    skills: Object.fromEntries(localSkills.map((id) => [id, id === 'latin' ? 1 : 0])),
    studied: {},
    market: {},
  }
}

// Keep the same source of truth for books and language encounters.
export function level(s, id) {
  if (!own(skills, id)) return 0
  const person = skills[id].person
  return (person ? s.visits[person]?.skill : s.life.skills[id]) ?? 0
}

export function gain(s, id) {
  if (!own(skills, id)) return 0
  const next = Math.min(3, level(s, id) + 1)
  const person = skills[id].person
  if (person) {
    const visit = (s.visits[person] ??= { talks: 0, skill: 0, kept: [] })
    visit.skill = next
    visit.reading = next === 3 ? 2 : 1
  } else s.life.skills[id] = next
  return next
}

function check(valid) {
  if (!valid) throw Error('Invalid writing archive')
}
function count(value, max, min = 0) {
  check(Number.isSafeInteger(value) && value >= min && value <= max)
  return value
}
function map(raw, read) {
  check(raw !== null && typeof raw === 'object' && !Array.isArray(raw))
  return Object.fromEntries(Object.entries(raw).map(([id, value]) => [id, read(id, value)]))
}

// Only registry IDs and counts survive a save. Prices, effects and prose
// always come from the game. Missing life data belongs to an earlier save.
export function readLife(raw) {
  const fresh = newLife()
  if (raw === undefined) return fresh
  check(raw !== null && typeof raw === 'object' && !Array.isArray(raw))
  const pence = count(raw.pence, maxPurse)
  const bag = map(raw.bag, (id, n) => {
    check(own(goods, id))
    return count(n, stack(goods[id]), 1)
  })
  for (const id of Object.values(basics)) check(bag[id] === 1)
  const equipped = map(raw.equipped, (slot, id) => {
    check(own(slots, slot) && own(goods, id) && goods[id].slot === slot && bag[id] === 1)
    return id
  })
  const levels = map(raw.skills, (id, n) => {
    check(localSkills.includes(id))
    return count(n, 3)
  })
  const studied = map(raw.studied, (id, n) => {
    check(own(goods, id) && goods[id].kind === 'book')
    return count(n, goods[id].lessons, 1)
  })
  const market = map(raw.market, (id, store) => {
    check(own(shops, id) && store && typeof store.worked === 'boolean')
    const sold = map(store.sold, (item, n) => {
      check(shops[id].stock.includes(item))
      return count(n, goods[item].stock, 1)
    })
    return { day: count(store.day, 1e7), worked: store.worked, sold }
  })
  return {
    pence,
    bag,
    equipped: { ...basics, ...equipped },
    skills: { ...fresh.skills, ...levels },
    studied,
    market,
  }
}

export function price(pence) {
  const n = Math.abs(pence),
    l = Math.floor(n / 240),
    s = Math.floor(n / 12) % 20,
    d = n % 12
  const parts = [l ? '£' + l : '', s ? s + 's' : '', d ? d + 'd' : ''].filter(Boolean)
  return (pence < 0 ? '−' : '') + (parts.join(' ') || '0d')
}

// Previewing tomorrow's stock must never reset today's shop.
function market(s, id) {
  const shop = s.life.market[id],
    day = dayOf(s)
  return shop?.day === day ? shop : { day, worked: false, sold: {} }
}
export function stock(s, shopId, itemId) {
  if (!own(shops, shopId) || !shops[shopId].stock.includes(itemId)) return 0
  return goods[itemId].stock - (market(s, shopId).sold[itemId] || 0)
}

const blocked = (action, message) => ({ ok: false, action, message, minutes: 0, pence: 0 })
const allowed = (action, message, minutes = 0, pence = 0, extra = {}) => ({
  ok: true,
  action,
  message,
  minutes,
  pence,
  ...extra,
})

function memory(s, id, item) {
  const printed = item.kind === 'book'
  const index = s.life.studied[id] || 0
  const thought = printed ? item.chapters[index] : item.memory
  if (!thought) return
  const key = 'goods-' + id + (index ? '-' + (index + 1) : '')
  if (s.book.some((e) => e.id === key)) return
  return {
    id: key,
    kind: printed ? 'text' : 'observation',
    source: printed ? 'Will’s imagined response to ' + item.name : 'Imagined detail · ' + item.name,
    ...thought,
    tags: [...thought.tags, printed ? 'book' : 'object'],
  }
}

function useOffer(s, id, item) {
  const life = s.life
  if (!life.bag[id]) return blocked(item.action, 'You do not have this.')
  if (item.slot) {
    if (life.equipped[item.slot] !== id) return allowed('Wear', 'Wearing ' + item.name + '.')
    if (basics[item.slot] === id) return blocked('Wearing', 'Choose another garment to change.')
    return allowed('Take off', 'Removed ' + item.name + '.')
  }
  const entry = memory(s, id, item)
  if (item.kind === 'book') {
    const lessons = life.studied[id] || 0
    if (lessons >= item.lessons) return blocked('Read', 'Finished. Look in the Commonplace Book.')
    const skill = item.skill && level(s, item.skill) < 3 ? item.skill : undefined
    if (!skill && !entry) return blocked('Read', 'This book has taught you all it can.')
    const message = skill
      ? skills[skill].name + ' ' + (level(s, skill) + 1) + '/3.'
      : 'Kept “' + entry.title + '”.'
    return allowed(skill ? 'Study' : 'Read', message, skill ? 15 : 10, 0, { entry, skill })
  }
  const effect = (meter, delta) => Math.min(100, Math.max(0, meter + delta)) - meter
  const energy = effect(s.energy, item.energy),
    intoxication = effect(s.intoxication, item.intoxication)
  if (!energy && !intoxication && !entry) return blocked(item.action, 'No effect just now.')
  if (s.energy + energy <= 0) return blocked(item.action, 'Will needs to rest first.')
  const changes = []
  if (energy) changes.push('Energy ' + (energy > 0 ? '+' : '') + energy)
  if (intoxication) changes.push('Intoxication ' + (intoxication > 0 ? '+' : '') + intoxication)
  const message = changes.join(' · ') || 'Kept “' + entry.title + '”.'
  return allowed(item.action, message, 0, 0, { entry, energy, intoxication })
}

// Recompute the offer at the moment of action, even for a button that was
// drawn before the purse, clock or stock changed. No UI or clock writes here.
export function offer(s, shopId, op, id, hits = 0) {
  const life = s.life
  const item = own(goods, id) ? goods[id] : null
  if (op === 'use' && item) return useOffer(s, id, item)
  if (!own(shops, shopId)) return blocked('Trade', 'No such shop.')
  const shop = shops[shopId]
  if (op === 'work') {
    const { job, pay, needs, from, minutes, skill } = shop
    if (market(s, shopId).worked) return blocked(job, 'More work tomorrow.')
    if (needs && !life.bag[needs])
      return blocked(
        job,
        'Ask the ' + shops[from].name.toLowerCase() + ' for a ' + goods[needs].name.toLowerCase() + '.',
      )
    const bonus = level(s, skill)
    const tips = Number.isInteger(hits) ? Math.max(0, Math.min(3, hits)) : 0
    const total = pay + bonus + tips
    if (life.pence + total > maxPurse) return blocked(job, 'Your purse is full.')
    return allowed(job, 'Earned ' + price(total) + '.', minutes, total, { bonus, tips })
  }
  if (!item || !shop.stock.includes(id)) return blocked('Trade', 'Try another stall.')
  if (op === 'buy') {
    if ((life.bag[id] || 0) >= stack(item))
      return blocked('Buy', stack(item) === 1 ? 'Already yours.' : 'No room for more.')
    if (stock(s, shopId, id) < 1) return blocked('Buy', 'Sold out until tomorrow.')
    if (life.pence < item.price) return blocked('Buy', 'Short by ' + price(item.price - life.pence) + '.')
    const entry = item.tune && !s.book.some((e) => e.id === 'tune-' + item.tune)
      ? tuneEntry(item.tune, undefined, 'Printed on the imagined sheet “' + item.name + '”')
      : null
    return allowed('Buy', 'Bought ' + item.name + ' for ' + price(item.price) + '.', 0, -item.price, entry ? { entry } : {})
  }
  if (op === 'sell') {
    if (!life.bag[id]) return blocked('Sell', 'You do not have this.')
    if (item.slot && life.equipped[item.slot] === id) return blocked('Sell', 'Take it off first.')
    const pay = Math.floor(item.price / 2)
    if (!pay) return blocked('Sell', 'No offer for this.')
    if (life.pence + pay > maxPurse) return blocked('Sell', 'Your purse is full.')
    return allowed('Sell', 'Sold ' + item.name + ' for ' + price(pay) + '.', 0, pay)
  }
  return blocked('Trade', 'No such exchange.')
}

function remove(bag, id) {
  if (--bag[id] === 0) delete bag[id]
}

export function trade(s, shopId, op, id, hits = 0) {
  const out = offer(s, shopId, op, id, hits)
  if (!out.ok) return out
  const life = s.life
  life.pence += out.pence
  if (op === 'use') {
    const item = goods[id]
    if (item.slot) {
      const slot = item.slot
      if (life.equipped[slot] !== id) life.equipped[slot] = id
      else if (basics[slot]) life.equipped[slot] = basics[slot]
      else delete life.equipped[slot]
    } else if (item.kind === 'book') {
      life.studied[id] = (life.studied[id] || 0) + 1
      if (out.skill) gain(s, out.skill)
    } else {
      remove(life.bag, id)
      s.energy += out.energy
      s.intoxication += out.intoxication
    }
    return out
  }
  const store = (life.market[shopId] = market(s, shopId))
  if (op === 'work') {
    store.worked = true
    const due = shops[shopId].needs
    if (due) remove(life.bag, due)
  } else if (op === 'buy') {
    store.sold[id] = (store.sold[id] || 0) + 1
    life.bag[id] = (life.bag[id] || 0) + 1
  } else {
    if (store.sold[id]) remove(store.sold, id)
    remove(life.bag, id)
  }
  return out
}
