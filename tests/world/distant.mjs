// The people drawn together (src/town/distant.js, src/town/crowd/): in their
// own clothes and colours, at their own height, with their feet on the
// ground, and nobody drawn who has a figure of their own.
import assert from 'node:assert/strict'
import { Color, Group } from 'three'
import { roll, londoner } from '../../src/people.js'
import { distant, furthest } from '../../src/town/distant.js'
import { make, regions } from '../../src/town/crowd/cut.js'
import { finish, stock } from '../../src/town/crowd/store.js'
import { drawn, figureOf, span } from './crowd-pose.mjs'

await finish()
assert(stock.table.height <= 4096, 'the table of movements is taller than every card allows')
const paving = 1.25
const draw = distant(new Group(), 4, () => paving)
const eye = { x: 0, z: 0 }
const base = { ...roll[3], height: 177.5, age: 30, hat: 'none', under: 'none', outer: 'none', carry: 'none', aid: 'none' }
let serial = 0
function render(profile = {}, state = {}) {
  draw([{ d: { ...base, ...profile }, x: 21, z: 0, angle: 0, index: ++serial, speed: 0, ...state }], eye, serial, 20)
  const who = drawn(draw)
  return who.length ? figureOf(draw, who[0]) : null
}
const piece = (parts, start) => parts.find((p) => p.name.startsWith(start))
const top = (part) => span(part.vertices, 'y')[1] - paving
const bottom = (part) => span(part.vertices, 'y')[0] - paving
const wide = (part) => span(part.vertices, 'x')[1] - span(part.vertices, 'x')[0]

// Height, and a child's larger head.
const adult = render(), child = render({ height: 100, age: 4 })
assert(Math.abs(top(piece(adult, 'hair')) - 1.775) < 0.06, 'a man is not his own height: ' + top(piece(adult, 'hair')))
assert(top(piece(child, 'hair')) < 1.1)
const share = (parts, height) => (top(piece(parts, 'face')) - bottom(piece(parts, 'face'))) / height
assert(share(child, 1) > 1.15 * share(adult, 1.775), 'a child has a man’s small head')

// Hats of the right shape, a cloak that reaches the calf, and a load that
// is there only while it is carried.
const broad = piece(render({ hat: 'broad' }), 'hat'), tall = piece(render({ hat: 'copotain' }), 'hat')
assert(broad && tall && broad.name !== tall.name)
assert(wide(broad) > wide(tall))
assert(top(tall) > top(broad))
assert(render({ outer: 'longcloak' }).some((p) => bottom(p) > 0.05 && bottom(p) < 0.45 && top(p) > 1.2), 'no long cloak')
const load = (loaded) => render({}, { job: 'porter', loaded }).length
assert.equal(load(true), load(false) + 1)

// The colours are those the close figure is dyed with.
for (const { paint } of make('hands')) {
  for (let i = 3; i < paint.length; i += 4)
    assert.equal(paint[i], regions.skin, 'Hand vertex lost the resident’s skin colour')
}
const linear = (hex) => new Color(hex).toArray()
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.02)
for (const [field, start] of [['hatColor', 'hat'], ['outerColor', 'cloak'], ['skin', 'face'], ['iris', 'face']]) {
  const colour = '#156276'
  const parts = render({ hat: 'broad', outer: 'cloak', [field]: colour })
  const part = parts.find((p) => p.name.includes(start))
  assert(part, 'nothing called ' + start + ' among ' + parts.map((p) => p.name))
  assert(part.vertices.some((v) => v.colour && near(v.colour, linear(colour))), start + ' is not dyed ' + colour)
}

// Two sitters in the same clothes still differ in the shared drawing.
const broadFace = piece(render({ faceWidth: 1, length: -1, jaw: 1 }), 'face')
const longFace = piece(render({ faceWidth: -1, length: 1, jaw: -1 }), 'face')
assert.equal(broadFace.name, longFace.name)
assert(wide(broadFace) > wide(longFace) + 0.018, 'the crowd lost the width of the face')
assert(bottom(broadFace) > bottom(longFace) + 0.022, 'the crowd lost the length of the jaw')

// Every sort of person, standing and walking and at each thing they do:
// feet on the ground and everything in its place.
const kinds = ['porter', 'player', 'woman', 'waterman']
let people = 0
for (let i = 0; i < 60; i++) {
  const d = londoner(977 * i, { kind: kinds[i % 4] })
  for (const state of [{}, { speed: 0.7 }, { speed: 1.4 }, { speed: 2.4 }, { action: ['talk', 'listen', 'browse', 'point', 'laugh', 'bow'][i % 6] }]) {
    const parts = render(d, state)
    const all = parts.flatMap((p) => p.vertices)
    assert(all.every((v) => Number.isFinite(v.x + v.y + v.z)))
    // An oar or a staff may be let sink a little; a foot or a hem may not.
    const [low, high] = span(parts.filter((p) => !p.name.startsWith('carry')).flatMap((p) => p.vertices), 'y')
    // Someone running has both feet off the ground for a moment.
    assert(low - paving > -0.02 && low - paving < (state.speed > 2 ? 0.08 : 0.02), `${d.kind} ${i} stands ${(low - paving).toFixed(3)} m off the ground`)
    assert(high - paving > 0.0088 * d.height && high - paving < 0.0125 * d.height + 0.6, `${d.kind} ${i} is ${(high - paving).toFixed(2)} m tall`)
    people++
  }
}

// Not those with a figure of their own, nor those too far off, nor those
// behind the view.
assert(render({}, { x: 19.9 }) === null && render({}, { x: 20.1 }))
assert(render({}, { close: true }) === null && render({}, { x: 5, close: false }))
assert(render({}, { x: furthest + 1 }) === null)
const view = { x: 0, y: 1.6, z: 0, dx: -1, dz: 0, known: true }
const seen = (x) => (draw([{ d: base, x, z: 0, angle: 0, index: 1, speed: 0 }], eye, ++serial, 20, { view }), drawn(draw).length)
assert.equal(seen(40), 0)
assert.equal(seen(-40), 1)
console.log(`${people} distant figures stand on the ground in their own clothes.`)
