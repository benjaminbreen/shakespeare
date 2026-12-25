// How people come to like Will, or not, and what they will do for him.
import assert from 'node:assert/strict'
import { feelings, kindness } from '../../src/town/feelings.js'
import { natureOf, temper, traits } from '../../src/town/nature.js'

const humours = ['proud', 'quick', 'merry', 'bold', 'wry']
const person = (i, more = {}) => ({ id: 'p' + i, name: 'Person ' + i, humour: humours[i % 5], job: 'local', d: { age: 20 + (i % 40), hat: 'flat' }, memory: { visits: 1, favour: 0, wrong: 0 }, ...more })
const crowd = Array.from({ length: 1000 }, (_, i) => person(i))

// Natures: the same at every meeting, spread out, and none beyond its bounds.
assert.deepEqual(natureOf(person(3)), natureOf(person(3)))
for (const t of traits) {
  const all = crowd.map((s) => natureOf(s)[t])
  const mean = all.reduce((a, b) => a + b) / all.length
  assert(mean > 0.42 && mean < 0.6, t + ' averages ' + mean)
  assert(all.filter((x) => x < 0.34).length > 60 && all.filter((x) => x > 0.66).length > 60, t + ' hardly varies')
  assert(all.every((x) => x > 0 && x < 1))
}
assert(new Set(crowd.map((s) => temper(natureOf(s)))).size > 60)

let today = 1, blame = 0
const table = {}
const store = { read: () => table.data && JSON.parse(table.data), write: (d) => void (table.data = JSON.stringify(d)) }
const make = () => feelings({ store, day: () => today, place: () => 'city', regard: () => blame, player: (s) => s.id === 'ned' })
let f = make()
const share = (list, test) => list.filter(test).length / list.length

// A stranger mostly will not come for the asking. One kind word is enough for
// most of them, and not for all.
const cold = share(crowd, (s) => f.comes(s))
for (const s of crowd.slice(0, 250)) f.praise(s)
const kind = share(crowd.slice(0, 250), (s) => f.comes(s))
console.log(`come unasked ${Math.round(cold * 100)}%, after a kind word ${Math.round(kind * 100)}%`)
assert(cold < 0.35 && kind > 0.6 && kind < 0.97)
assert.equal(share(crowd, (s) => f.joins(s)), 0)

// The same words twice in a day do nothing, and then they tire.
f = (delete table.data, make())
const s = crowd.find((s) => f.nature(s).kind > 0.5 && f.nature(s).open > 0.5 && f.nature(s).lively > 0.5)
assert.equal(f.next(s) !== 'company', true)
f.praise(s)
const once = f.toward(s)
assert.equal(f.praise(s).how, 'again')
assert.equal(f.toward(s), once)
f.praise(s)
assert(f.toward(s) < once)

// Asked, they come, once, and what they hear moves them.
assert.equal(f.next(s), 'play')
assert.equal(f.invite(s).yes, true)
assert.deepEqual(f.coming(), [s.name])
assert.notEqual(f.next(s), 'play')
f = make()
assert.deepEqual(f.coming(), [s.name], 'kept in the save')
const before = f.toward(s)
const [told] = f.played(90)
assert.equal(told.kind, 'liked')
assert(f.toward(s) > before)
assert.deepEqual(f.coming(), [])
assert.deepEqual(f.played(90), [])

// The company takes longer: more days, more plays.
let days = 0
while (!f.joins(s) && days < 30) {
  today++
  days++
  f.praise(s)
  if (f.next(s) === 'play') f.invite(s)
  f.played(80)
}
console.log('joins after ' + (days + 1) + ' days')
assert(days >= 1 && days < 12)
today++
assert.equal(f.next(s), 'company')
assert.equal(f.enlist(s).yes, true)
const [one] = f.company()
assert.match(one.id, /^friend-[a-z0-9]{1,8}$/)
assert(one.rating >= 0.45 && one.rating <= 0.9 && one.look.hat === 'flat')
assert.equal(make().company()[0].name, s.name)
assert.equal(f.note(s), 'One of your company')

// Not everybody can be won, even so.
const some = crowd.slice(0, 200)
let won = 0
for (let i = 0; i < some.length; i += 10) {
  f = feelings({ day: () => today, place: () => 'city' })
  const ten = some.slice(i, i + 10)
  for (let d = 0; d < 6; d++) {
    today++
    for (const p of ten) {
      f.praise(p)
      if (d % 2 && f.comes(p)) f.invite(p)
    }
    f.played(75)
  }
  won += ten.filter((p) => f.joins(p)).length / some.length
}
console.log(`would join after six days of it ${Math.round(won * 100)}%`)
assert(won > 0.05 && won < 0.7)

// What he has done counts: a theft they know of undoes a kind word, and a
// favour does more than one.
f = (delete table.data, make())
const q = person(7)
f.praise(q)
const liked = f.toward(q)
blame = -0.7
assert(f.toward(q) < liked - 25)
assert.equal(f.comes(q), false)
blame = 0
q.memory.favour = 1
assert(f.toward(q) > liked)
q.memory = { visits: 1, favour: 0, wrong: 3 }
assert(['sour', 'again'].includes(f.praise(q).how))

// Players already in the company are not asked, nor children.
const ned = person(11, { id: 'ned', memory: { visits: 5, favour: 3, wrong: 0 } })
f.praise(ned)
f.invite(ned)
f.played(100)
today++
f.invite(ned)
f.played(100)
today++
assert(f.toward(ned) > 45)
assert.notEqual(f.next(ned), 'company')
assert.equal(f.comes(person(12, { d: { age: 8 }, memory: { visits: 5, favour: 3, wrong: 0 } })), false)
assert.equal(kindness({ id: 'a', d: { hat: 'none' } }, { kind: 0.2 }, 1).includes('hat'), false)
console.log('feelings ok')
