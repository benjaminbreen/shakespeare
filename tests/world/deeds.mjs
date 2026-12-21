// What people know of Will's deeds (src/town/deeds.js, word.js): who learns
// of one, how the word weakens and loses detail, that a change of clothes
// hides him from strangers and not from friends, that it dies away, and that
// a save keeps it.
import assert from 'node:assert/strict'
import { deeds, lookOf, ofTheft, clothes, told } from '../../src/town/deeds.js'
import { strength, life, spot, pace } from '../../src/town/word.js'
import { reach, route } from '../../src/world/routes.js'
import { toAtlas } from '../../src/world/atlas.js'
import { makeSave, memoryStore } from '../../src/world/save.js'

const person = (id, visits = 0, favour = 0) => ({ id, memory: { visits, favour, wrong: 0 } })
const day = 1440
const noon = 12 * 60
const at = (place, x, z) => spot(toAtlas(place, x, z), place)
const cheap = at('city', 2.6, 13)

// Distances along the streets agree with the route planner.
const far = reach(cheap.at)
for (const q of [at('city', -60, 10), at('helen', -32, 3), at('edge', -1, 4)])
  assert(Math.abs(far(q.at) - route(cheap.at, q.at).distance) < 12, 'reach and route differ')

const bare = lookOf({ body: 'doublet', legs: 'hose' })
const capped = lookOf({ head: 'bonnet', body: 'doublet', legs: 'hose' })
const store = memoryStore()
const book = () => deeds(makeSave(store).section('deeds'))
const known = book()

// Nobody saw it: nothing is known.
assert.equal(known.add({ what: 'theft', w: 0.5, thing: 'a purse', at: cheap.at, place: 'city', street: 'Cheapside', t: noon, worn: bare, saw: [] }), null)
assert.equal(known.heat(bare, known.about(cheap, noon)), 0)
assert.equal(known.sought(bare, known.about(cheap, noon)), '')

// A stranger and a friend see him take a purse.
const stranger = person('dorothy'), friend = person('james', 2, 1)
const purse = known.add({
  what: 'theft', w: ofTheft('purse', 3), thing: 'a purse', of: 'Robin', at: cheap.at, place: 'city',
  street: 'Cheapside', t: noon, worn: bare, saw: [stranger, friend],
})
let said = known.about(cheap, noon)
assert(known.regard(stranger, bare, said).bad, 'the stranger does not know the clothes she saw')
assert(known.regard(friend, bare, said).bad)
// Another hat: the stranger is lost, the friend is not.
assert(!known.regard(stranger, capped, said).bad, 'a new hat did not fool the stranger')
assert(known.regard(friend, capped, said).bad, 'a new hat fooled a friend')
// The stranger still sees a dark doublet, which half of London wears. A
// striking coat with another hat makes her look twice.
assert(!known.regard(stranger, capped, said).doubt)
assert(known.heat(capped, said) < known.heat(bare, said))
assert(known.heat(bare, said) > 30 && known.heat(bare, said) <= 60, 'heat ' + known.heat(bare, said))
console.log('A new hat hides Will from a stranger and not from a friend. Heat', known.heat(bare, said), 'and then', known.heat(capped, said))
console.log(' ', known.sought(bare, said), '|', known.sought(capped, said))

// The word takes time, weakens with distance and loses detail on the way.
const street = [0, 60, 120, 180, 240, 300, 420].map((d) => spot([cheap.at[0] + 0.01, cheap.at[1] + d], 'city'))
const soon = street.map((q) => strength(purse, q, noon + 2)), later = street.map((q) => strength(purse, q, noon + 90))
assert(soon[0] > 0 && soon[3] === 0, 'the word outran a running man')
for (let i = 1; i < later.length; i++) assert(later[i] <= later[i - 1], 'stronger further off')
assert(later[2] > 0 && later.at(-1) === 0, 'later ' + later.map((s) => s.toFixed(2)))
assert(60 / pace > 1)
const detail = street.map((q) => known.about(q, noon + 90)[0])
assert(detail[0].named && detail[0].marks.hat !== undefined && detail[0].marks.coat)
const second = detail.find((q) => q.s && !q.named), third = detail.find((q) => q.s && q.marks.hat === undefined)
assert(second && third, 'nothing was lost on the way')
assert(detail.indexOf(second) < detail.indexOf(third), 'a garment went before the name')
console.log('  along the street:', detail.map((q) => (q.s ? q.s.toFixed(2) + (q.named ? ' name' : '') + ' ' + (q.marks.hat === undefined ? 1 : 2) : '0')).join(', '))

// Others in the street have heard, and fewer of them further off.
const share = (q) => { let n = 0; for (let i = 0; i < 400; i++) if (known.knows(person('p' + i), q)) n++; return n / 400 }
const near = share(detail[0]), off = share(detail[2])
assert(near > 0.5 && near < 0.95 && off < near * 0.75, near + ' ' + off)

// Large thefts go further than small ones, and last longer.
const apple = known.add({ what: 'theft', w: ofTheft('apple'), thing: 'an apple', at: cheap.at, place: 'city', street: 'Cheapside', t: noon, worn: bare, saw: [stranger] })
const ring = known.add({ what: 'theft', w: ofTheft('ring', 13), thing: 'a ring', at: cheap.at, place: 'city', street: 'Cheapside', t: noon, worn: bare, saw: [stranger] })
const reaches = (d) => { let m = 0; for (let e = 0; e < 1400; e += 20) if (strength(d, spot([cheap.at[0], cheap.at[1] + e], 'city'), noon + 200)) m = e; return m }
assert(reaches(apple) < reaches(purse) && reaches(purse) < reaches(ring))
assert(life(apple.w) < life(ring.w))
console.log('  an apple is talked of for', reaches(apple), 'm, a purse for', reaches(purse), 'm, a ring for', reaches(ring), 'm')

// Windsor hears nothing of it by the street.
assert.equal(strength(ring, at('windsor', 14, 19), noon + 400), 0)

// One tells another. The word loses the name, then a garment, as it passes.
said = known.about(cheap, noon + 1).filter((q) => q.deed === purse)
let teller = friend, words = []
for (let i = 0; i < 6; i++) {
  const next = person('told-' + i)
  const news = known.tell(teller, next, said, noon + 1)
  if (!news) break
  assert(known.knows(next, said[0]))
  words.push(news.lines[2])
  teller = next
}
assert.match(words[0], /Will/)
assert(words.some((w) => /doublet and no hat/.test(w)))
assert(!words.at(-1).includes('hat'), words.join(' | '))
assert.equal(known.tell(friend, person('told-0'), said, noon + 2), null, 'told twice')
console.log('  passed on:', told(purse), words.join(' / '))

// Somebody who watches him change is not fooled afterwards.
said = known.about(cheap, noon + 1)
assert(known.sawChange(stranger, capped, said))
assert(known.regard(stranger, capped, known.about(cheap, noon + 1)).bad)

// A good deed goes the same way, and speaks for him.
const helper = person('margery')
known.add({ what: 'returned', thing: 'a purse', of: 'Margery', her: true, at: cheap.at, place: 'city', street: 'Cheapside', t: noon + 5, worn: capped, saw: [helper] })
said = known.about(cheap, noon + 5)
assert(known.regard(helper, capped, said).good)
assert(!known.regard(helper, bare, said).good, 'she knew him in other clothes')

// Put right, it counts for less and nobody is sent for him.
const before = known.heat(bare, said)
known.settle(ring)
assert(known.heat(bare, said) < before)
assert.doesNotMatch(known.sought(bare, said), /ring/)

// A trader walks out of Cheap with it, and it starts again at Shacklewell.
const gate = at('hamlet', -2, 7)
assert.equal(strength(purse, gate, noon + 300), 0, 'too far for the street alone')
known.pass('journey.hew', cheap, noon + 60)
known.pass('journey.hew', gate, noon + 120)
assert(strength(purse, gate, noon + 121) > 0, 'the traveller said nothing')
known.pass('journey.alys', gate, noon + 200)
known.pass('journey.alys', at('village', -1, 4), noon + 200)

// A save keeps all of it.
known.save()
const again = book()
assert.deepEqual(again.list, known.list)
const look1 = known.about(cheap, noon + 30).map((q) => [q.deed.id, q.s, q.named, q.marks])
assert.deepEqual(again.about(cheap, noon + 30).map((q) => [q.deed.id, q.s, q.named, q.marks]), look1)
const bytes = JSON.stringify(again.list).length
assert(bytes < 6000, bytes + ' bytes')
// A spoiled record is dropped and the rest stands.
const broken = memoryStore()
makeSave(broken).section('deeds').write({ serial: 3, list: [null, { id: 'x' }, JSON.parse(JSON.stringify(purse))] })
assert.equal(deeds(makeSave(broken).section('deeds')).list.length, 1)

// It dies away over days, and those who saw it forget last.
const fade = [0, 0.5, 1, 1.5, 2, 3].map((d) => again.heat(bare, again.about(cheap, noon + d * day)))
for (let i = 1; i < fade.length; i++) assert(fade[i] <= fade[i - 1])
assert.equal(fade.at(-1), 0, 'still talked of after three days: ' + fade)
again.about(cheap, noon + 9 * day)
assert.equal(again.list.length, 0, 'never forgotten')
console.log('  heat by the half day:', fade.join(', '))

// The save stays small however busy he is.
for (let i = 0; i < 200; i++) again.add({ what: 'blow', at: cheap.at, place: 'city', street: 'Cheapside', t: noon + 9 * day + i, worn: bare, saw: Array.from({ length: 40 }, (_, k) => person('w' + i + '-' + k)) })
assert(again.list.length <= 24 && Object.keys(again.list[0].saw).length <= 24)

// What it costs: every deed the book holds, asked about for a full street.
const crowd = Array.from({ length: 60 }, (_, i) => person('c' + i, i % 3))
again.about(cheap, noon + 9 * day + 200)
const t0 = performance.now()
for (let k = 0; k < 100; k++) {
  const now = again.about(cheap, noon + 9 * day + 200 + k * 0.01)
  for (const p of crowd) again.regard(p, bare, now)
}
const each = (performance.now() - t0) / 100
console.log('  asking sixty people about', again.list.length, 'deeds takes', each.toFixed(2), 'ms')
assert(each < 3)
assert.equal(clothes(capped), 'a blue bonnet and a dark doublet')
console.log('Deeds: seen, told, carried, saved and forgotten.')
