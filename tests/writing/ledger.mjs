import assert from 'node:assert/strict'
import {
  initial,
  packText,
  readLedger,
  blankPlay,
  blankScene,
  stolen,
  script,
} from '../../src/writing/ledger.js'

const start = initial()
// Loading a previous version must keep real work and discard only the implicit blank.
const legacy = initial()
legacy.plays.push({ ...blankPlay(), title: 'Untitled play', genre: 'Comedy' })
for (const play of legacy.plays) {
  delete play.confirmed
  delete play.edits
}
const upgraded = readLedger(JSON.stringify(legacy))
assert.equal(upgraded.plays[0].confirmed, 4)
assert.equal(upgraded.plays[0].acts[0].scenes[0].lines[0].text, 'Take down that sheet.')
assert.equal(upgraded.plays[1].title, '')
assert.equal(upgraded.plays[1].genre, '')
assert.equal(upgraded.plays[1].confirmed, 0)
legacy.plays[1].acts[2].scenes.push(blankScene('A trial'))
assert.equal(readLedger(JSON.stringify(legacy)).plays[1].confirmed, 4)
assert.deepEqual(readLedger(packText(start)), start)
const s = initial()
s.book.push(structuredClone(stolen))
s.book[0].star = true
const another = blankPlay('Lovers & enemies')
another.genre = 'Revenge tragedy'
const scene = blankScene('A question')
scene.roles[0].name = 'May'
scene.lines[1].text = '“Thou’rt mine,” quoth he. 2 < 3 & 5 > 3.'
scene.takes = 2
scene.improv = {
  id: 't-1',
  speaker: 1,
  title: 'A pause',
  text: 'Mine?',
  gesture: 'shrug',
  kept: true,
  adopted: false,
}
another.acts[3].scenes.push(blankScene(), scene)
another.scope = ['alice', 'order']
another.locks = ['title', 'act1', scene.id + '-plot', scene.id + '-motive0', scene.id + '-line1']
another.sources.push({
  id: 'alice',
  title: 'Alice’s remark',
  field: 'title',
  engine: 'Offline',
  source: 'Imagined example',
  value: 'The Clean Sheet',
})
s.plays.push(another)
s.project = 1
s.act = 3
s.scene = 1
s.dirty = [another.id]
s.unlocked.push('Revenge tragedy')
s.visits = {
  current: 'burbage',
  marco: { talks: 2, skill: 3, kept: [0, 2], packet: true, reading: 2 },
  joan: { talks: 2, skill: 0, kept: [], cannabis: true },
  burbage: { talks: 3, skill: 0, kept: [1] },
  colette: { talks: 3, skill: 3, kept: [], date: true },
}
s.friends.push('burbage')
s.book[1].text = '<img src=x>'
s.plays[1].sources[0].title = '<script>'
s.plays[0].acts[0].scenes[0].lines[0].text = '</textarea>'
const expected = structuredClone(s)
Object.assign(s.settings, {
  provider: 'custom',
  endpoint: 'https://secret.invalid/completions',
  model: 'secret-model',
  token: 'secret-token',
  apiKey: 'secret-key',
  headers: { Authorization: 'Bearer secret' },
})
s.token = 'secret-token'
s.plays[1].sources[0].headers = { credential: 'secret-key' }
s.book.at(-1).packet.endpoint = 'https://secret.invalid'
assert.doesNotMatch(packText(s), /secret[-.]|Authorization|credential|apiKey|token/)
assert.equal(s.settings.token, 'secret-token')
const restored = readLedger(packText(s))
assert.deepEqual(restored, expected)
assert.deepEqual(restored.dirty, [another.id])
assert.deepEqual(restored.plays[1].locks, another.locks)
assert.equal(restored.book[1].text, '<img src=x>')
assert.deepEqual(readLedger(JSON.stringify(s)), expected)
assert.equal(script(readLedger(packText(s)).plays[1]), script(another))
const poison = JSON.stringify(start).replace(
  '"visits":{}',
  '"visits":{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}',
)
assert.deepEqual(readLedger(poison), start)
assert.equal({}.polluted, undefined)

for (const edit of [
  (s) => (s.version = 2),
  (s) => (s.plays[0].confirmed = 5),
  (s) => (s.plays[0].cursor = { view: 'danger', step: 2, act: 0, scene: 0 }),
  (s) => (s.plays[0].edits = { title: 15 }),
  (s) => (s.project = 97),
  (s) => (s.project = '0'),
  (s) => (s.scene = -1),
  (s) => (s.act = 0.5),
  (s) => (s.daysSlept = NaN),
  (s) => (s.energy = 200),
  (s) => (s.intoxication = -30),
  (s) => (s.visits = []),
  (s) => (s.visits.marco.kept = ['0']),
  (s) => (s.visits.marco.talks = 4),
  (s) => (s.visits.current = '__proto__'),
  (s) => (s.settings.theme = '4'),
  (s) => (s.settings.fidelity = {}),
  (s) => (s.book[0].tags = [{}]),
  (s) => (s.book[1].id = 'foo" onclick="alert(0)'),
  (s) => (s.book[1].id = 'constructor'),
  (s) => (s.book[0].id = s.book[1].id),
  (s) => (s.book.at(-1).packet.act1 = {}),
  (s) => (s.plays[0].genre = { value: 'History' }),
  (s) => s.plays[0].acts.pop(),
  (s) => (s.plays[0].acts[0].text = null),
  (s) => (s.plays[1].scope = {}),
  (s) => (s.unlocked = [null]),
  (s) => (s.plays[1].acts[3].scenes[1].improv.gesture = 'invalid'),
  (s) => (s.plays[0].acts[0].scenes[0].roles[0].name = 45),
  (s) => (s.plays[0].acts[0].scenes[0].cast = ['alice', '__proto__']),
  (s) => (s.plays[0].acts[0].scenes[0].lines[0].speaker = 4),
  (s) => (s.takes = [{}]),
]) {
  const bad = structuredClone(expected)
  edit(bad)
  assert.throws(() => readLedger(JSON.stringify(bad)), /Invalid writing archive/, String(edit))
}
assert.throws(() => readLedger('not JSON'))
assert.throws(() => readLedger('null'))
assert.equal(readLedger(JSON.stringify({ ...start, act: 4, scene: 20 })).scene, 0)
assert.equal(readLedger(JSON.stringify({ ...start, act: 7 })).act, 0)
console.log(
  'Ledger round trips, credential removal, visits, improvisation, cursor repair and malformed archives passed.',
)
const { spend, genres, rest } = await import('../../src/writing/ledger.js')
const sleepy = initial()
sleepy.intoxication = 50
assert(genres(sleepy).includes('Free invention'))
assert.equal(spend(sleepy, 15), false)
assert(!genres(sleepy).includes('Free invention'))
sleepy.energy = 1
const time = sleepy.minutes
assert.equal(spend(sleepy, 10), true)
assert.equal(sleepy.minutes, time + 10 + 480)
assert.equal(sleepy.energy, 100)
assert.equal(sleepy.daysSlept, 1)
rest(sleepy)
assert.equal(sleepy.daysSlept, 1)
assert.equal(sleepy.intoxication, 0)
