// Run with node tests/world/tableware.mjs. Construct indexed batches as in
// the renderer without making WebGL textures or loading a whole street.
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial } from 'three'
import { Batch } from '../../src/players/geometry.js'
import { setItem, setTable, collection, replica } from '../../src/things/ware-batch.js'
import { frame, toWorld } from '../../src/world/thames.js'

globalThis.location ??= { search: '' }
const { tableware } = await import('../../src/things/tableware.js')
const root = new Group()
const [x, z] = toWorld(3, 1)
const y = frame.y + 3
const room = {}
const G = {
  place: {
    root,
    id: 'bank',
    groundAt: () => y,
    roomAt: () => room,
    free: (u, v) => Math.abs(u - x) < 2 && Math.abs(v - z) < 2,
  },
  p: { x, y, z: z + 1 },
  yaw: 0,
  pitch: 0.3,
}
function build() {
  const b = new Batch()
  b.g = new Group()
  root.add(b.g)
  const owner = { objectsRoot: root, onBankside: true, id: 'test.upper', lamps: [] }
  const bounds = { x: 2.5, X: 3.5, z: 0, Z: 2 }
  b.local(3, 3, 1, 0, () => {
    const block = (u, v, w) => b.box(u, v, w, 0.08, 0.16, 0.08, 0xffffff)
    setTable(
      b,
      owner,
      1,
      2,
      0.82,
      () => {
        b.box(0, 0.78, 0, 1, 0.08, 2, 0xb78546)
        setItem(b, owner, 'candle', 0, 0.82, 0, () => {
          block(0, 1, 0)
          owner.lamps.push({ power: 1 })
        })
        b.box(-0.38, 0.4, 0.82, 0.05, 0.8, 0.05, 0xb78546)
        setItem(b, owner, 'jug', 0, 0.82, 0.4, () => block(0, 0.92, 0.4))
        b.box(0.38, 0.4, 0.82, 0.05, 0.8, 0.05, 0xb78546)
      },
      true,
      bounds,
    )
    setItem(b, owner, 'cup', 0.11, 0.82, -0.5, () => block(0.11, 0.92, -0.5))
    setItem(b, owner, 'log', 1.13, 0.27, 1.15, () => block(1.13, 0.27, 1.15))
  })
  const mats = { base: new MeshBasicMaterial() }
  b.finish(b.g, mats)
  b.looseItems.install(b.g.children, mats)
  return { geo: b.g.children[0].geometry, lamp: owner.lamps[0], bounds }
}

const first = build()
const rows = () => tableware.inspect(G)
const find = (k) => rows().find((p) => p.kind === k)
const advance = (n) => {
  for (let i = 0; i < n; i++) tableware.update(G, 1 / 60)
}
const take = () => {
  let picked = false
  assert(
    tableware.offer(G, (_, fn) => {
      picked = fn()
    }),
  )
  assert(picked)
}
assert.equal(rows().length, 5)
const wick = find('candle')
assert.equal(wick.x, x)
assert.equal(wick.y, y + 0.82)
assert.equal(wick.z, z)
take()
assert.equal(tableware.held, 'candle')
advance(24)
assert.equal(first.lamp.power, 0)
assert.equal(tableware.flames(G)[0].held, true)
const source = collection(root).get(wick.id)
const piece = replica(source)
assert(piece.children[0].geometry.index.array.every((i) => i < 24))
assert(tableware.act(G))
advance(131)
assert(!tableware.held)
assert(!find('candle').flying)
assert(find('candle').z >= z - 2)
assert(tableware.snuff(wick.id))
assert(!tableware.flames(G).length)
let spills = 0
tableware.onSpill = () => spills++
const table = find('table')
assert.equal(tableware.tip(G), table.id)
assert(!tableware.tip(G))
advance(150)
assert.equal(spills, 1)
assert(find('cup').down && !find('cup').flying)
assert(find('jug').empty && !find('jug').flying)
assert(first.bounds.X - first.bounds.x < 0.83)
assert.equal(find('table').down, true)
assert(first.geo.attributes.position.array.every(Number.isFinite))
const pos = first.geo.attributes.position.array.slice()
first.geo.dispose()
assert.equal(collection(root).size, 0)
const second = build()
advance(1)
assert.equal(second.lamp.power, 0)
assert.deepEqual(second.geo.attributes.position.array, pos)
assert.equal(rows().length, 5)
const log = find('log')
G.p.x = log.x
G.p.z = log.z + 0.48
take()
assert.equal(tableware.held, 'log')
advance(18)
let strikes = 0
tableware.onStrike = ({ start, tip }) => {
  assert(start.distanceTo(tip) > 0.43)
  strikes++
}
tableware.act(G)
advance(45)
assert.equal(strikes, 1)
assert(tableware.drop(G))
advance(120)
assert(!find('log').flying)
assert.equal(tableware.flames(G)[0].held, false)
tableware.age(60)
assert.equal(tableware.flames(G).length, 0)
tableware.remember()
console.log('Tableware, impacts, spilt wine, loose flames and room reload passed')

// A new street plan can reuse the same room id and coordinates. The
// previous plan's loose flames and overturned tables must not appear.
second.geo.dispose()
G.place.id = 'city'
G.district = { seed: 23 }
const district = (G.place.root = new Group())
district.add(root)
const planA = build()
assert.equal(rows().length, 5)
assert.equal(tableware.flames(G).length, 0)
G.p.x = x
G.p.z = z + 1
assert.equal(tableware.tip(G), table.id)
advance(120)
assert.equal(tableware.flames(G).length, 1)
planA.geo.dispose()
G.district.seed = 24
const planB = build()
advance(2)
assert.equal(rows().length, 5)
assert(rows().every((f) => !f.down))
assert.equal(tableware.flames(G).length, 0)
assert.equal(planB.lamp.power, 1)
console.log('Nested owner and separate city layouts passed')
