// The debt suit (src/suit/): what is owed and when, what a performance pays,
// each man's day, how each is won, and old saves with the invented company.
import assert from 'node:assert/strict'
import { borrowed, box, claimed, debt } from '../../src/suit/debt.js'
import { byId, company, creditors, everyone, men, pairFrom } from '../../src/suit/men.js'
import { lookOf } from '../../src/suit/looks.js'
import { hours, pitchOf } from '../../src/suit/rounds.js'
import { feelings } from '../../src/town/feelings.js'
import { travellers } from '../../src/town/journeys.js'
import { cast } from '../../src/writing/company.js'
import { situations } from '../../src/writing/situations.js'
import { initial, packText, readLedger } from '../../src/writing/ledger.js'

let today = 0
const table = {}
const store = { read: () => table.data && JSON.parse(table.data), write: (d) => void (table.data = JSON.stringify(d)) }
const fresh = () => (delete table.data, debt({ store, day: () => today }))
const again = () => debt({ store, day: () => today })

// --- The debt
let d = fresh()
assert.equal(d.owed(), borrowed)
assert.equal(d.next().date, '25 November 1593')
assert.equal(d.due(), 1)
assert.equal(d.pay(240), 240)
assert.equal(d.pay(-50), 0)
assert.equal(again().owed(), borrowed - 240)
// The first day passes and the sum stands. After the last it is the whole £40.
today = 56
assert.equal(d.owed(), borrowed - 240)
assert.equal(d.next().date, '20 January 1594')
assert.equal(d.due(), 2)
today = 111
assert.equal(d.owed(), borrowed - 240)
today = 112
assert.equal(d.owed(), claimed - 240)
assert.equal(d.next(), null)
assert.equal(d.due(), 3)
// Paid in time, it stays paid. No more is taken than is owed.
today = 100
assert.equal(d.pay(999999), borrowed - 240)
today = 200
assert.equal(again().owed(), 0)
assert.equal(again().due(), 0)

// --- The box
today = 0
d = fresh()
const first = d.gather({ score: 60, men: 2, scene: 'a' })
assert.equal(first, box({ score: 60, men: 2 }))
assert.equal(d.gather({ score: 60, men: 2, scene: 'b' }), 0, 'one a day')
today = 1
assert.equal(again().gather({ score: 60, men: 2, scene: 'a' }), Math.round(first / 2))
assert(box({ score: 90, men: 7 }) > 240 && box({ score: 60, men: 2 }) < 120)
// It can be paid by the last day with the seven, at a good scene a day for three weeks.
assert(borrowed / box({ score: 85, men: 7 }) < 21)

// --- The men
assert.equal(men.length, 7)
assert.deepEqual(cast.slice(0, 7).map((p) => p.id), company)
const faces = new Set()
for (const m of everyone) {
  const look = lookOf(m.id)
  assert(!look.female && look.age > 20 && look.height > 150, m.id)
  faces.add(JSON.stringify([look.seed, look.hair, look.hat, look.beard]))
  if (!m.home) continue
  assert(pitchOf(m.id).every(Number.isFinite))
  assert.match(hours(m.id), /^From [a-z ]+ till [a-z ]+$/)
  const said = Object.entries(m.says).filter(([k]) => k !== 'know').flatMap(([, v]) => v)
  assert(said.every((t) => /^[A-Z].*[.?!]$/.test(t) && !/["'“”<]/.test(t)), m.id)
  for (const id of m.says.know || []) assert(byId[id] && id !== m.id, id)
}
assert.equal(faces.size, everyone.length)
// From Todd, every one of them can be found by asking.
const found = new Set(['todd'])
for (const id of found) for (const k of byId[id].says.know) found.add(k)
assert.deepEqual([...found].sort(), men.filter((m) => m.home).map((m) => m.id).sort())

// --- Winning them. Three weeks of fair words, a talk about the debt, and
// plays they like. One opinion of Will, whichever district they meet in.
let where = 'city', kept = null
const f = feelings({
  store: { read: () => kept, write: (x) => (kept = JSON.parse(JSON.stringify(x))) },
  day: () => today, place: () => where, player: (s) => !!s.own?.man?.start,
})
const people = travellers('bank').filter((t) => t.own?.man).map((t) => ({ ...t, d: t.profile, memory: { visits: 1, favour: 0, wrong: 0 } }))
const won = {}
for (today = 0; today < 21; today++) {
  where = today % 2 ? 'bank' : 'city'
  for (const s of people) {
    if (!today && s.own.man.terms) f.please(s, 12)
    for (let k = 0; k < 4; k++) {
      const next = f.next(s)
      if (next === 'praise') f.praise(s)
      else if (next === 'play') f.invite(s)
      else if (next === 'company') {
        assert(f.enlist(s).yes)
        won[s.own.id] = today
      } else break
    }
  }
  f.played(75)
}
console.log('won on day', won)
assert.deepEqual(Object.keys(won).sort(), ['burbage', 'crosse', 'cullen', 'pateson', 'shaa'])
assert(won.crosse <= 1 && Object.values(won).every((n) => n <= won.burbage), 'Burbage is the last')
assert.deepEqual(f.company().map((p) => p.id).sort(), Object.keys(won).sort())
for (const c of creditors) assert.notEqual(f.next(people.find((s) => s.own.id === c.id)), 'company')
assert.equal(f.note(people.find((s) => s.own.id === 'todd')), 'One of your company')

// --- Scenes. With nobody else it is Will and Todd, and never one man twice.
for (const { cast: pair, id } of situations) {
  assert(pair.every((p) => byId[p]) && pair[0] !== pair[1], id)
  assert.deepEqual(pairFrom(pair, (p) => !!byId[p].start).sort(), ['todd', 'will'], id)
  assert.deepEqual(pairFrom(pair, () => true), pair, id)
}
const state = initial()
for (const old of [['constable', 'alice'], ['bess', 'anne'], ['kit', 'ned'], ['hal', 'friend-abc'], ['burbage', 'kit']]) {
  const raw = JSON.parse(packText(state))
  const ledger = raw.plays ? raw : raw.state
  ledger.plays[0].acts[0].scenes[0].cast = old
  const { cast: pair } = readLedger(JSON.stringify(raw)).plays[0].acts[0].scenes[0]
  assert(pair.every((p) => byId[p] || p.startsWith('friend-')) && pair[0] !== pair[1], old.join())
}
console.log('the suit ok')
