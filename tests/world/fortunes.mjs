import assert from 'node:assert/strict'
import { lot, belongings, tables, lodgings, attention, clearLine } from '../../src/play/fortunes.js'
import { yardDecks, onDeck, faces } from '../../src/play/route.js'
import { initial, readLedger, packText } from '../../src/writing/ledger.js'

const surface = { x: 13, y: 0.82, z: 2, w: 1.8, d: 0.8, a: Math.PI / 3, trade: 'stationer' }
const sample = (allow) => tables([surface], 1234, 'London', allow)
assert.deepEqual(
  sample(() => false),
  [],
)
const [{ point, foot, item }] = sample(() => true)
assert.equal(point.y, surface.y)
assert(Math.abs(Math.hypot(point.x - foot.x, point.z - foot.z) - 0.759) < 1e-6)
assert(item.entry)
const kinds = new Set(),
  owners = new Set(),
  lines = new Map(),
  layouts = new Set()
let owner, desk
for (let turn = 0; turn < 300; turn++) {
  const seed = lot(1593, 0, 'inn', turn)
  const room = lodgings(seed, owner, desk)
  assert.deepEqual(lodgings(seed, owner, desk), room)
  const { spots, boxed } = room
  assert.notEqual(room.owner, owner)
  owner = room.owner
  const writing = spots.find((s) => s.id === 'desk').item.entry
  assert.notEqual(writing.id, desk)
  desk = writing.id
  owners.add(owner)
  const key = spots.find((s) => s.edge)
  assert.equal(!!key, boxed)
  if (key) {
    const { x, z } = key.point
    assert(
      faces(yardDecks).some(
        (e) =>
          e.name === key.edge &&
          Math.abs((x - e.x) * e.nx + (z - e.z) * e.nz) < 0.12 &&
          Math.abs((x - e.x) * e.nz - (z - e.z) * e.nx) < e.half,
      ),
    )
  }
  const half = spots.filter((s) => s.deck)
  assert.equal(new Set(half.map((s) => s.deck)).size, 2)
  layouts.add(
    half
      .map((s) => s.deck)
      .sort()
      .join(','),
  )
  for (const s of half) {
    const deck = yardDecks.find((d) => d.name === s.deck)
    assert(onDeck(deck, s.point.x, s.point.z, -0.28))
    assert.equal(deck.top, s.point.y)
  }
  for (const s of spots) if (s.item.entry) lines.set(s.item.entry.id, s.item.entry)
  for (const job of ['clerk', 'goldsmith', 'cook']) {
    const n = lot(1593, 'city', turn, job)
    const article = belongings(n, 'Mary', job, 'City')
    assert.deepEqual(belongings(n, 'Mary', job, 'City'), article)
    kinds.add(article?.kind || 'empty')
  }
}
assert.equal(owners.size, 5)
assert.equal(layouts.size, 6)
assert.equal(lines.size, 17)
assert.deepEqual([...kinds].sort(), ['book', 'empty', 'letter', 'purse', 'ring', 'silk'])
const s = initial()
s.book.push(...lines.values())
const restored = readLedger(packText(s))
for (const [id, e] of lines) assert.equal(restored.book.find((t) => t.id === id).text, e.text)

const eyes = { x: 1, y: 1.64, z: 1 },
  target = { x: 1, y: 1, z: 4 }
assert(attention(eyes, 0, target, 5) > 0.9)
assert.equal(attention(eyes, Math.PI, target, 5), 0)
assert.equal(attention(eyes, 0, target, 2), 0)
assert.equal(attention(eyes, 0, { ...target, y: 4.2 }, 5), 0)
const wall = { x: 0, X: 2, z: 1.9, Z: 2.1, high: true }
assert(!clearLine(eyes, target, [wall]))
assert(!clearLine(target, eyes, [wall]))
for (const variation of [{ off: true }, { high: 'lintel' }, { top: 0.8 }, { x: 1.3 }]) {
  assert(clearLine(eyes, target, [{ ...wall, ...variation }]))
}
console.log('300 inn stays, reachable keys, six loot layouts, 17 writings, sight and occlusion passed.')
