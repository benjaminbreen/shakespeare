// The small creatures: the same seed makes the same choices, the hour and
// the rain are kept to, there are never more than three, none appears where
// Will can see it, they go when he is far off, and what things() says of
// them is well formed.
import assert from 'node:assert/strict'
import { Group } from 'three'
import { smallLife, inView, kinds } from '../../src/creatures/small.js'

// A street twelve metres wide running along z, with a lantern every nine.
const free = (x, z, r) => Math.abs(x) + r < 6
const ground = (x) => 0.02 * x
let will = { x: 0, z: 0 }
const lamps = () => {
  const at = Math.round(will.z / 9) * 9
  return [-2, -1, 0, 1, 2].map((i) => ({ x: 5.6, y: 2.3, z: at + i * 9 }))
}
const state = (hour, rain, more = {}) => ({ x: will.x, z: will.z, y: 0, yaw: 0, speed: 0, hour, rain, ...more })
const make = (seed, root = new Group()) => ({ root, life: smallLife({ root, ground, free, lamps, seed }) })

let slowest = 0
function run(life, seconds, s, each) {
  for (let i = 0; i < seconds * 30; i++) {
    const from = performance.now()
    life.update(i / 30, 1 / 30, typeof s === 'function' ? s() : s)
    slowest = Math.max(slowest, performance.now() - from)
    each?.()
  }
}

// Which kinds may be about. Morning, dusk and night, dry, wet and pouring.
const allowed = {
  '0,0': 'snail spider robin beetle wasp admiral',
  '1,0': 'snail spider robin moth beetle toad wasp rat',
  '2,0': 'snail spider moth beetle toad rat',
  '0,0.5': 'snail robin toad',
  '1,0.5': 'snail robin toad rat',
  '2,0.5': 'snail toad rat',
  '0,1': 'snail toad',
  '2,1': 'snail toad',
}
const seen = new Set()
for (const [key, names] of Object.entries(allowed)) {
  const [hour, rain] = key.split(',').map(Number)
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    will = { x: 0, z: 0 }
    const { life, root } = make(seed)
    let before = new Set()
    run(life, 20, state(hour, rain), () => {
      const about = life.about()
      assert.ok(about.length <= 3, 'more than three')
      assert.equal(new Set(about.map((c) => c.look)).size, about.length, 'two of one kind')
      for (const c of about) {
        assert.ok(names.split(' ').includes(c.look), c.look + ' about at ' + key)
        if (before.has(c.look)) continue
        seen.add(c.look)
        assert.ok(!inView(c.x, c.z, state(hour, rain)), c.look + ' appeared in view at ' + c.x.toFixed(1) + ',' + c.z.toFixed(1))
        const d = Math.hypot(c.x - will.x, c.z - will.z)
        assert.ok(d > 3 && d < 14, c.look + ' put ' + d.toFixed(1) + ' m off')
        if (c.look !== 'moth') assert.ok(free(c.x, c.z, 0), c.look + ' put in a wall')
      }
      before = new Set(about.map((c) => c.look))
    })
    assert.ok(life.about().length >= 2, 'nothing came at ' + key)
    life.dispose()
    assert.equal(root.children.length, 0, 'left behind after dispose')
  }
}
assert.deepEqual([...seen].sort(), kinds.map((k) => k.look).sort(), 'some kind never came')

// The same seed, the same street.
const story = (seed) => {
  will = { x: 0, z: 0 }
  const { life } = make(seed)
  const log = []
  for (const hour of [0, 1, 2]) {
    will.z = hour * 40
    run(life, 12, () => state(hour, 0))
    log.push(life.about().map((c) => [c.look, +c.x.toFixed(3), +c.z.toFixed(3)]))
  }
  life.dispose()
  return log
}
assert.deepEqual(story(7), story(7), 'the same seed differed')
assert.notDeepEqual(story(7), story(8), 'two seeds alike')

// Coming near: the entries, calming, and leaving.
const thingsOf = new Map()
for (const seed of [11, 12, 13, 14, 15, 16, 17, 18]) {
  for (const hour of [0, 1, 2]) {
    will = { x: 0, z: 0 }
    const { life } = make(seed)
    run(life, 15, state(hour, 0))
    for (const c of life.about()) {
      will = { x: c.x * 0.6, z: c.z + 2 }
      run(life, 1, state(hour, 0))
      const out = life.things([])
      for (const e of out) {
        for (const k of ['x', 'y', 'z', 'r', 'tall', 'face']) assert.ok(Number.isFinite(e[k]), e.look + ' has no ' + k)
        assert.ok(e.r > 0 && e.r <= 0.1 && typeof e.doing === 'string' && e.doing)
        assert.ok(e.thing.kind && e.thing.name && e.thing.note && typeof e.thing.also === 'string')
        if (thingsOf.has(e.look)) assert.equal(thingsOf.get(e.look), e.thing, 'a new thing each call')
        thingsOf.set(e.look, e.thing)
        life.calm(e, true)
        run(life, 3, state(hour, 0))
        life.calm(e, false)
      }
    }
    // Far away, all of them go.
    will = { x: 0, z: 500 }
    life.update(0, 1 / 30, state(hour, 0))
    assert.equal(life.about().filter((c) => Math.abs(c.z - 500) > 26).length, 0, 'kept though far off')
    life.dispose()
  }
}

// A rat bolts from a man in a hurry, and stays if it has been asked to.
for (const calm of [false, true]) {
  will = { x: 0, z: 0 }
  const { life } = make(3)
  const rat = life.put('rat', 2, 6)
  life.update(0, 1 / 30, state(2, 0))
  const entry = life.things([]).find((e) => e.look === 'rat')
  life.calm(entry, calm)
  const from = { x: entry.x, z: entry.z }
  run(life, 1.5, state(2, 0, { z: 4, speed: 5 }))
  const moved = Math.hypot(rat.self.centre.x - from.x, rat.self.centre.z - from.z)
  assert.ok(calm ? moved < 0.1 : moved > 1, `rat moved ${moved.toFixed(2)} m, calm ${calm}`)
  life.dispose()
}

console.log('small life: ok · slowest frame here ' + slowest.toFixed(0) + ' ms (building included)')
