import assert from 'node:assert/strict'
import { initial, packText, readLedger, spend } from '../../src/writing/ledger.js'
import { newLife, readLife, level, gain, stock, price, offer, trade } from '../../src/writing/life/trade.js'
import { goods, shops, skills } from '../../src/writing/life/goods.js'
import { actOnVisit, refreshLanguage } from '../../src/writing/encounters.js'

const reload = (s) => readLedger(packText(s))
const legacy = initial()
delete legacy.life
assert.deepEqual(reload(legacy).life, newLife())
assert.deepEqual(readLife(undefined), newLife())
assert.equal(price(0), '0d')
assert.equal(price(12), '1s')
assert.equal(price(278), '£1 3s 2d')
assert.equal(price(-36), '−3s')
assert.equal(Object.keys(skills).length >= 8, true)

function checked(s, shop, op, id, expected = true) {
  const before = structuredClone(s)
  const preview = offer(s, shop, op, id)
  assert.deepEqual(s, before, 'preview must not change the day, purse, or bag')
  const result = trade(s, shop, op, id)
  assert.deepEqual(result, preview)
  assert.equal(result.ok, expected, [shop, op, id, result.message].join(' '))
  if (!expected) {
    assert.deepEqual(s, before)
    return result
  }
  assert.equal(s.life.pence, before.life.pence + result.pence)
  if (result.entry) s.book.push(result.entry)
  if (result.minutes) spend(s, result.minutes)
  assert.deepEqual(reload(s), s)
  return result
}
const use = (s, id, ok = true) => checked(s, null, 'use', id, ok)

// Every item can be acquired and used. Test with room on each meter.
let items = 0
for (const [shop, market] of Object.entries(shops)) {
  assert.equal(new Set(market.stock).size, market.stock.length)
  if (market.needs) {
    assert(shops[market.from].stock.includes(market.needs))
    assert(market.pay > goods[market.needs].price)
  }
  for (const id of market.stock) {
    const s = initial()
    const item = goods[id]
    assert(item.description && item.name && item.action && item.benefit)
    assert(Number.isInteger(item.price) && item.price > 0)
    assert(Number.isInteger(item.stock) && item.stock > 0)
    assert.equal(stock(s, shop, id), item.stock)
    if (id === 'cap') checked(s, shop, 'sell', id)
    checked(s, shop, 'buy', id)
    assert.equal(stock(s, shop, id), item.stock - 1)
    s.energy = 50
    s.intoxication = 25
    const result = use(s, id)
    if (item.skill) assert.equal(result.skill, item.skill)
    if (item.slot) assert.equal(s.life.equipped[item.slot], id)
    if (item.memory) assert(result.entry)
    items++
  }
}

const day = initial()
day.life.pence = 0
checked(day, 'bookseller', 'buy', 'greek', false)
checked(day, 'vendor', 'buy', 'italian', false)
checked(day, 'vendor', 'sell', 'pie', false)
checked(day, 'vendor', 'work')
checked(day, 'vendor', 'work', undefined, false)
checked(day, 'grocer', 'work', undefined, false)
checked(day, 'vendor', 'buy', 'loaf')
checked(day, 'grocer', 'work')
assert.equal(day.life.bag.loaf, undefined)
checked(day, 'grocer', 'buy', 'pear')
checked(day, 'apothecary', 'work')
assert.equal(day.life.pence, 12)
assert.equal(day.life.bag.pear, undefined)
day.minutes += 1440
assert.equal(stock(day, 'grocer', 'pear'), goods.pear.stock)
checked(day, 'vendor', 'work')
checked(day, 'apothecary', 'buy', 'opium')
use(day, 'opium')
assert.equal(day.intoxication, 35)
checked(day, 'apothecary', 'buy', 'opium', false)
checked(day, 'clothier', 'work')
checked(day, 'apothecary', 'buy', 'henbane')
use(day, 'henbane')
assert.equal(day.intoxication, 79)
assert.equal(day.life.bag.henbane, undefined)

const jobs = initial()
jobs.life.pence = 0
assert.equal(offer(jobs, 'bookseller', 'work').pence, 7)
gain(jobs, 'latin')
const best = offer(jobs, 'bookseller', 'work', null, 3)
assert.equal(best.bonus, 2)
assert.equal(best.tips, 3)
assert.deepEqual(trade(jobs, 'bookseller', 'work', null, 60), best)
assert.equal(jobs.life.pence, 11)
assert(!trade(jobs, 'bookseller', 'work', null, 3).ok)
assert.equal(jobs.life.pence, 11)
assert.equal(offer(jobs, 'grocer', 'work', null, 1000).ok, false)
assert.equal(offer(jobs, 'vendor', 'work', null, NaN).tips, 0)
assert.equal(offer(jobs, 'vendor', 'work', null, -1).tips, 0)
assert.equal(offer(jobs, 'vendor', 'work', null, 1.5).tips, 0)
assert.deepEqual(reload(jobs), jobs)

const dress = initial()
use(dress, 'cap')
checked(dress, 'clothier', 'sell', 'cap', false)
use(dress, 'cap')
assert(!dress.life.equipped.head)
checked(dress, 'clothier', 'buy', 'green')
use(dress, 'green')
assert.equal(dress.life.equipped.body, 'green')
use(dress, 'green')
assert.equal(dress.life.equipped.body, 'doublet')
checked(dress, 'clothier', 'sell', 'green')
checked(dress, 'clothier', 'buy', 'green')
assert.equal(stock(dress, 'clothier', 'green'), 0)
assert.equal(dress.life.pence, 21)
use(dress, 'apple', false)
assert.equal(dress.life.bag.apple, 1)
dress.energy = 99
use(dress, 'apple')
assert.equal(dress.energy, 100)

const student = initial()
checked(student, 'bookseller', 'buy', 'fencing')
for (let i = 1; i <= 3; i++) {
  use(student, 'fencing')
  assert.equal(level(student, 'fencing'), i)
}
assert.equal(student.book.filter((e) => e.id.startsWith('goods-fencing')).length, 3)
use(student, 'fencing', false)
checked(student, 'bookseller', 'sell', 'fencing')
checked(student, 'bookseller', 'buy', 'fencing')
use(student, 'fencing', false)
assert.equal(gain(student, 'fencing'), 3)
checked(student, 'bookseller', 'buy', 'latin')
const chapters = [1, 2, 3].map(() => use(student, 'latin'))
assert.equal(new Set(chapters.map((c) => c.entry.text)).size, 3)
assert.equal(chapters[2].skill, undefined)
assert.equal(student.life.studied.latin, 3)
assert.equal(level(student, 'latin'), 3)
use(student, 'latin', false)

// Books and conversations must improve the same old entries. A final lesson
// at the desk can unlock a rare line and the gift in the next meeting.
const saved = initial()
const context = { state: saved, id: 'marco', place: 'Cheapside', collect: (e) => saved.book.push(e) }
actOnVisit(context, 'keep', 0)
const line = saved.book.find((e) => e.id === 'visit-marco-0')
const original = line.text
actOnVisit(context, 'talk')
assert.notEqual(line.text, original)
actOnVisit(context, 'talk')
checked(saved, 'bookseller', 'buy', 'italian')
const lesson = use(saved, 'italian')
assert.equal(skills[lesson.skill].person, 'marco')
refreshLanguage(context)
assert.equal(level(saved, 'italian'), 3)
assert.equal(saved.visits.marco.skill, 3)
assert.equal(saved.life.skills.italian, undefined)
assert.equal(saved.book.find((e) => e.id === 'translation-marco').rarity, 'rare')
actOnVisit(context, 'packet')
assert.equal(saved.life.bag.petrarch, 1)
use(saved, 'petrarch')
checked(saved, 'bookseller', 'sell', 'petrarch', false)
assert.deepEqual(reload(saved), saved)

// Stock is checked anew if another action spent the last coins.
const stale = initial()
stale.life.pence = 1
assert(offer(stale, 'vendor', 'buy', 'loaf').ok)
checked(stale, 'grocer', 'buy', 'apple')
checked(stale, 'vendor', 'buy', 'loaf', false)
checked(stale, 'toString', 'work', undefined, false)
use(stale, '__proto__', false)
for (const patch of [
  { bag: { ...newLife().bag, apple: -1 } },
  { bag: { ...newLife().bag, sword: 1 } },
  { skills: { italian: 1 } },
  { skills: { fencing: 4 } },
  { equipped: { legs: 'cap' } },
  { equipped: { head: 'bonnet' } },
  { studied: { italian: 2 } },
  { pence: 1.5 },
  { market: { vendor: { day: 0, worked: true, sold: { loaf: 1000 } } } },
  { market: { grocer: { day: 0, worked: false, sold: { pie: 2 } } } },
  JSON.parse('{"bag":{"doublet":1,"hose":1,"__proto__":3}}'),
])
  assert.throws(() => readLife({ ...newLife(), ...patch }), /Invalid writing archive/)
assert.deepEqual(readLife({ ...newLife(), token: 'do not save' }), newLife())
console.log(
  items,
  'market listings, skill bonuses, tips, clothing, shared study, daily stock, refused orders and archive checks passed.',
)
