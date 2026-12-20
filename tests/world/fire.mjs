import assert from 'node:assert/strict'
import { stepFire, gap, soak, kindle } from '../../src/things/fire.js'
import { fireWatch } from '../../src/things/fire-watch.js'
import { makeSave, memoryStore } from '../../src/world/save.js'

const hanging = { kind: 'hanging', room: 'house', x: 0, y: 1.6, z: 0, yaw: Math.PI / 2, w: 2, d: 0.08, h: 1.4 }
const timber = { ...hanging, kind: 'timber', z: 1.6, w: 1.2, h: 2.6 }
const nextDoor = { ...hanging, room: 'shop', x: 0.22 }
const floor = { ...timber, y: 3.25, h: 0.3 }
const fuel = [hanging, timber, nextDoor, floor],
  lit = []
const wick = { kind: 'candle', room: 'house', x: 0.09, y: 1.24, z: -1.03 }
const tick = (n, sources = []) => {
  for (let i = 0; i < n; i++) stepFire(fuel, sources, 0.1, lit)
}
assert(gap(hanging, wick) < 0.06)
tick(100)
assert.equal(lit.length, 0)
tick(2, [wick])
tick(25)
assert.equal(lit.length, 0)
tick(10, [wick])
assert.deepEqual(lit, [hanging])
assert(soak(hanging))
assert(!kindle(hanging))
tick(10, [wick])
assert.equal(lit.length, 0)
tick(95)
tick(10, [wick])
tick(135)
assert(lit.includes(timber))
assert(lit.includes(floor))
assert(!lit.includes(nextDoor))
tick(450)
assert.equal(lit.length, 0)
assert(!kindle(hanging))
assert(!nextDoor.spent)
console.log('Checked flame contact, drying, upward spread, separation and burnout')

// The house loses all its scene nodes. Only the detached fuel can change.
const record = makeSave(memoryStore()).section('embers')
const restored = new Map()
const watch = () => fireWatch(record, (key, owner, f) => {
  assert.equal(key, 'city.1593')
  assert.equal(owner, 'house')
  restored.set(f.id, f)
})
const rows = fuel.map((f, i) => ({
  ...f, id: 'surface-' + i, room: { id: f.room }, spent: false, age: null, heat: 0, wet: 0,
}))
kindle(rows[0])
const first = watch()
const local = first.observe('city.1593', rows)
first.advance(10, 'city.1593', local)
assert.equal(restored.size, 0, 'visible fires already advanced in the room')
first.advance(6)
assert(restored.get('surface-1').age != null)
assert.equal(rows[0].age, 0)
assert.equal(first.pins(1593).length, 1)
assert.equal(first.pins(1594).length, 0)
first.remember()
const second = watch()
assert.deepEqual(second.pins(1593), first.pins(1593))
second.advance(2000)
assert(!restored.has('surface-2'), 'fire crossed into a different house')
for (const id of [0, 1, 3]) assert(restored.get('surface-' + id)?.spent)
assert.equal(second.pins(1593).length, 0)
second.remember()
assert.equal(record.read(), null)
console.log('Checked distant fires through travel, save and sleep')
