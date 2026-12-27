// Every thing in a shop window can be drawn again, finely, for a close look.
// It must be the same thing in the same place each time, and not too heavy.
//
//   node tests/world/goods.mjs Potter Smith    these trades only, more seeds
import assert from 'node:assert/strict'
import { Group, Scene } from 'three'
import { Frame } from '../../src/places/craft.js'
import { sampleTrades, sampleWindow } from '../../src/places/sample-window.js'
import { newTrades } from '../../src/places/trade-goods.js'
import { all } from '../../src/things/labels.js'
import { draw } from '../../src/things/fine/show.js'

const named = process.argv.slice(2), faults = [], kinds = new Map(), told = new Set()
const { abs, max, min, hypot } = Math
for (const name of named.length ? named : Object.keys(sampleTrades))
  for (const seed of named.length ? [1, 2, 3, 4, 5, 6, 7, 8] : [3, 8]) {
    const scene = new Scene(), g = new Group(), b = new Frame(g), had = all().length
    scene.add(g)
    sampleWindow(b, name, seed, seed % 2 ? 0.9 : 0.4)
    const goods = all().slice(had), once = new Set()
    assert(goods.length, name + ' has nothing in the window')
    for (const m of goods) {
      const kind = m.thing.ware || 'book'
      if (!m.again) {
        faults.push(`${name} ${seed}: ${kind} cannot be drawn again`)
        continue
      }
      if (once.has(kind)) continue
      once.add(kind)
      const where = `${name} ${seed}: ${kind}`, fine = draw(m, 1)
      if (!fine) {
        faults.push(where + ' has no fine version')
        continue
      }
      const { attributes: a, index } = fine.geometry, count = index.count / 3
      for (const [k, v] of Object.entries(a)) if (!v.array.every(Number.isFinite)) faults.push(`${where} has a ${k} that is not a number`)
      if (count > 75000 && m.again.n < 1200) faults.push(`${where} has ${count} triangles`)
      // Nothing may float off, or be sunk in the shop.
      const p = a.position.array, ca = Math.cos(m.face ?? m.turn), sa = Math.sin(m.face ?? m.turn)
      let off = 0
      for (let i = 0; i < p.length; i += 3) {
        const X = p[i] - m.x, Y = p[i + 1] - m.y, Z = p[i + 2] - m.z
        off = max(off, abs(X * ca - Z * sa) - m.box[0] / 2, abs(Y) - m.box[1] / 2, abs(X * sa + Z * ca) - m.box[2] / 2)
      }
      if (off > 0.12) faults.push(`${where} goes ${off.toFixed(2)} m outside the thing in the street`)
      if (!kinds.has(kind)) {
        // The same again, with the shop's own numbers put back.
        const again = draw(m, 1).geometry.attributes.position.array
        if (again.length !== p.length || again.some((v, i) => abs(v - p[i]) > 1e-6)) faults.push(where + ' is not the same twice')
      }
      kinds.set(kind, max(kinds.get(kind) || 0, count))
      for (const words of fine.userData.seen) told.add(words)
      fine.geometry.dispose()
    }
    let n = 0
    for (const bin of b.bins.values()) n += bin.index.length / 3
    // These trades have a shelf, a window and a counter set up at once.
    const most = newTrades.includes(sampleTrades[name]) ? 40000 : 9000
    if (n > most) faults.push(`${name} ${seed}: ${n} triangles in the street`)
  }
for (const words of told) {
  if (!/^[A-Z].*[.]$/.test(words)) faults.push('Not a sentence: ' + words)
  if (/!|\?|\byou\b|\byour\b|'|"/i.test(words)) faults.push('Not in the style of the captions: ' + words)
  if (words.split(' ').length > 26) faults.push('Too long: ' + words)
}
if (named.length) {
  console.log([...kinds].map(([k, n]) => k + ' ' + n).join(', '))
  console.log([...told].join('\n'))
}
assert.equal(faults.length, 0, '\n' + [...new Set(faults)].join('\n'))
console.log(`${kinds.size} kinds of goods drawn finely, ${told.size} things to be seen on them.`)
