// node tests/world/save.mjs
import assert from 'node:assert/strict'
import { makeSave, memoryStore, FORMAT } from '../../src/world/save.js'

const store = memoryStore()
// Saves from before the single save. They must be adopted and left alone.
store.setItem('sit-london-v1-1593', JSON.stringify({ world: { seed: 1593 }, lines: ['a'] }))
store.setItem('sit-london-v1-latest', '1593')
store.setItem('sit-st-helen-folio-1', JSON.stringify({ draft: 'To be' }))
const before = store.getItem('sit-london-v1-1593')

const save = makeSave(store)
const city = save.section('city', {
  version: 2,
  migrate: (d, v) => (v === 1 ? { ...d, upgraded: true } : null),
  legacy: (old) => ({
    items: old
      .keys('sit-london-v1-')
      .filter((k) => /-\d+$/.test(k))
      .map((k) => ({ sub: k.split('-').pop(), data: old.parse(k) })),
    note: { seed: Number(old.get('sit-london-v1-latest')) },
  }),
})
const home = save.section('home', { legacy: (old) => [{ data: old.parse('sit-st-helen-folio-1') }] })
const writing = save.section('writing', { legacy: () => [{ data: null }] })
assert.throws(() => save.section('Bad Name'))

assert.equal(save.meta(), null)
// Each part adopts its own old save the first time it is used.
assert.deepEqual(city.subs(), ['1593'])
assert.equal(save.meta().format, FORMAT)
assert.equal(save.meta().seed, 1593)
assert.deepEqual(save.meta().adopted, ['city'])
assert.equal(save.adopt(), true, 'the rest are adopted together')
assert.equal(save.adopt(), false, 'adoption runs once')
assert.deepEqual(save.meta().adopted.sort(), ['city', 'home', 'writing'])
assert.deepEqual(city.read('1593').lines, ['a'])
assert.equal(home.read().draft, 'To be')
assert.equal(writing.read(), null)
assert.equal(store.getItem('sit-london-v1-1593'), before, 'old keys are untouched')
assert.equal(store.getItem('sit-st-helen-folio-1'), JSON.stringify({ draft: 'To be' }))

// Sections are written separately and read back by version.
assert.ok(writing.write({ minutes: 600 }))
assert.ok(city.write({ world: { seed: 7 } }, '7'))
assert.deepEqual(city.subs().sort(), ['1593', '7'])
store.setItem('sit2/live/city/9', JSON.stringify({ v: 1, d: { world: { seed: 9 } } }))
assert.equal(city.read('9').upgraded, true)
store.setItem('sit2/live/city/10', JSON.stringify({ v: 3, d: {} }))
assert.equal(city.read('10'), null)
assert.ok(city.newer('10'))
store.setItem('sit2/live/home', '{broken')
assert.equal(home.read(), null)
assert.ok(home.write({ draft: 'or not' }))
city.remove('10')

// Keep, change, load: the kept game returns and the one in play is kept first.
save.note({ minutes: 600, place: 'city' })
const id = save.keep('Before the sermon')
assert.ok(id)
assert.equal(save.kept()[0].name, 'Before the sermon')
assert.equal(save.kept()[0].minutes, 600)
writing.write({ minutes: 900 })
save.note({ minutes: 900, place: 'helen' })
assert.equal(save.load('nothing'), false)
assert.ok(save.load(id))
assert.equal(writing.read().minutes, 600)
assert.equal(save.meta().place, 'city')
const safety = save.kept().find((e) => e.id === 'before-load')
assert.ok(safety?.safety)
assert.ok(save.load('before-load'))
assert.equal(writing.read().minutes, 900)
// The page reloads after a load. Until then the game still running may try
// to save as it closes, and must not write over what was loaded.
assert.equal(save.settled, true)
writing.write({ minutes: 5 })
save.note({ minutes: 5 })
assert.equal(makeSave(store).section('writing').read().minutes, 900)
assert.equal(makeSave(store).meta().minutes, 900)

// A file carries a whole game. Reading one never touches the game in play.
const file = save.pack()
const other = makeSave(memoryStore())
const w2 = other.section('writing')
w2.write({ minutes: 1 })
const imported = other.unpack(file, 'From the other browser')
assert.ok(imported)
assert.equal(w2.read().minutes, 1)
assert.ok(other.load(imported))
assert.equal(w2.read().minutes, 900)
assert.equal(other.unpack('{"shakespeareInTrouble":1}'), null)
assert.equal(other.unpack('nonsense'), null)
assert.equal(other.unpack(JSON.stringify({ shakespeareInTrouble: FORMAT, records: { meta: { format: FORMAT }, '../x': 1 } })), null)

// A new game clears the live save and keeps the old one.
assert.ok(save.begin())
assert.equal(writing.read(), null)
assert.equal(city.subs().length, 0)
assert.ok(save.kept().some((e) => e.id === 'before-new'))
assert.equal(save.adopt(), false, 'a new game does not adopt the old keys again')
// Nor does a page opened later on that new game.
const later = makeSave(store)
const city2 = later.section('city', { version: 2, legacy: () => [{ sub: '1593', data: { stale: true } }] })
assert.deepEqual(city2.subs(), [])
assert.equal(city2.read('1593'), null)
save.forget(id)
assert.ok(!save.kept().some((e) => e.id === id))

// Only so many ordinary saves are kept. Safety copies survive.
for (let i = 0; i < 15; i++) {
  save.note({ minutes: i })
  assert.ok(save.keep('Save ' + i))
}
assert.equal(save.kept().filter((e) => !e.safety).length, 12)
assert.ok(save.kept().some((e) => e.id === 'before-new'))

// A browser with no room: writes fail without throwing and are reported.
const full = memoryStore()
let room = 3
const tight = makeSave({
  ...full,
  getItem: full.getItem,
  key: full.key,
  get length() {
    return full.length
  },
  setItem(k, v) {
    if (room-- <= 0) throw Error('QuotaExceededError')
    full.setItem(k, v)
  },
  removeItem: full.removeItem,
})
const t = tight.section('writing')
assert.ok(t.write({ a: 1 }))
assert.equal(tight.keep('No room'), null)
assert.equal(tight.lasting, false)
assert.deepEqual(t.read(), { a: 1 }, 'the game in play survives a failed save')
assert.equal(makeSave(null).lasting, false)
// Behind the title nothing is kept until the player begins.
{
  const { makeSave, memoryStore } = await import('../../src/world/save.js')
  const store = memoryStore(), s = makeSave(store), part = s.section('map')
  s.hold()
  part.write({ seen: 1 })
  s.note({ place: 'city' })
  assert.deepEqual(part.read(), { seen: 1 }, 'the game running reads what it wrote')
  assert.equal(makeSave(store).empty, true, 'leaving now leaves no game')
  s.release()
  const back = makeSave(store)
  assert.deepEqual(back.section('map').read(), { seen: 1 })
  assert.equal(back.meta().place, 'city')
}
console.log('save ok')
