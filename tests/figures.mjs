import { roll, redraw, castLink, castFromLink, unpack, link, keys } from '../src/people.js'
import { makePerson } from '../src/players.js'
import assert from 'node:assert/strict'
for (let n = 0; n < 4; n++) {
  const company = roll.map((d, i) => redraw(d, 'all', n * 15 + i))
  assert.deepEqual(castFromLink(castLink(company)), company)
  for (let d of company) {
    assert.deepEqual(unpack(link(d)), d)
    for (const [part, fields] of Object.entries(keys)) {
      const next = redraw(d, part, d.seed + 12)
      for (const k of Object.keys(d)) if (!fields.includes(k)) assert.deepEqual(next[k], d[k])
    }
    const actor = makePerson(d.kind, d.slot, d, true)
    for (const [mode, speed] of [
      ['idle', 0],
      ['talk', 0],
      ['walk', 1.6],
      ['walk', 4.28],
      ['sit', 0],
    ]) {
      actor.update(0.8, 0.5, speed, mode)
      actor.root.updateMatrixWorld(true)
      actor.root.traverse((o) => {
        assert(o.matrixWorld.elements.every(Number.isFinite))
        if (!o.geometry) return
        for (const a of Object.values(o.geometry.attributes)) assert(a.array.every(Number.isFinite))
      })
    }
  }
}
console.log('Checked 60 figures in five poses, single-tab changes, and saved settings')
