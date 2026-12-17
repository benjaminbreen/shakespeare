import assert from 'node:assert/strict'
import { initial, packText, readLedger } from '../../src/writing/ledger.js'
import { discoverSpecials, specialHints } from '../../src/writing/specials.js'
import { subjects, tier } from '../../src/writing/inspirations.js'
import { deterministic } from '../../src/writing/muse.js'

const s = initial()
const pick = (when) => discoverSpecials(s, when)
assert.deepEqual(specialHints.map((h) => h.id).sort(), [
  'dispatch',
  'dream',
  'lost-play',
  'petrarch',
  'stolen',
])
for (const h of specialHints) assert.ok(h.title && h.hint)
for (const when of ['sleep', 'visit', 'find']) assert.deepEqual(pick(when), [])

s.intoxication = 49
assert.deepEqual(pick('sleep'), [])
s.intoxication = 50
assert.deepEqual(pick('visit'), [])
const [dream] = pick('sleep')
assert.equal(dream.id, 'dream')
assert.ok(subjects(dream).includes('dreams'))

const visit = (talks, skill) => ({ talks, skill, kept: [] })
s.visits.burbage = visit(2, 0)
s.friends.push('burbage')
assert.deepEqual(pick('visit'), [])
s.visits.burbage.talks++
const [lost] = pick('visit')
assert.equal(lost.id, 'lost-play')
assert.ok(subjects(lost).includes('memories'))
s.book.unshift(lost)

s.visits.colette = visit(3, 3)
assert.deepEqual(pick('visit'), [])
s.book.unshift({
  id: 'whisper',
  kind: 'voice',
  tags: ['secret'],
  title: 'A whisper',
  text: 'A borrowed coat.',
})
const [dispatch] = pick('find')
assert.equal(dispatch.id, 'dispatch')
assert.ok(subjects(dispatch).includes('secrets') && subjects(dispatch).includes('texts'))
s.visits.colette.skill = 2
assert.deepEqual(pick('find'), [])
s.visits.colette.skill++
assert.deepEqual(pick('visit'), [dispatch])

// An edit to a returned packet cannot change another save's copy.
const before = structuredClone(s)
const [copy] = pick('find')
copy.packet.title = 'Changed by the player'
copy.tags.length = 0
assert.deepEqual(pick('find'), [dispatch])
assert.deepEqual(s, before)
s.book.unshift(dream, dispatch)
const restored = readLedger(packText(s))
for (const when of ['visit', 'find', 'sleep']) assert.deepEqual(discoverSpecials(restored, when), [])
for (const entry of [dream, dispatch, lost]) {
  assert.equal(tier(entry), 'special')
  assert.match(entry.source, /fictional/i)
  assert.deepEqual(
    restored.book.find((e) => e.id === entry.id),
    entry,
  )
  for (const field of [
    'title',
    'genre',
    'setting',
    'theme',
    'conflict',
    'act1',
    'act2',
    'act3',
    'scene',
    'character',
    'motive',
    'direction',
    'dialogue',
  ]) {
    assert.ok(entry.packet[field])
    assert.equal(deterministic({ entry, field, unlocked: s.unlocked }), entry.packet[field])
  }
  assert.equal(entry.packet.act5, undefined)
}
console.log(
  'Dream, friendship and both orders of the French dispatch clues passed. Confirmed one-time rewards, packet suggestions and archive round trips.',
)
