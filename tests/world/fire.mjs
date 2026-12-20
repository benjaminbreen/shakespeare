import assert from 'node:assert/strict'
import { stepFire, gap, soak, kindle } from '../../src/things/fire.js'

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
