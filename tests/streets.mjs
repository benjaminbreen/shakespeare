// Test the same walking lines used by the map and travellers against each
// generated world's actual walls, posts, stalls and gates.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { roads } from '../src/world/routes.js'
import { fromAtlas } from '../src/world/atlas.js'
import { previewLots } from '../src/world/parcels.js'

// Compare the map of an unvisited City with its real doors after loading.
// Round to a millimetre for the cardinal rotations of named shops.
const footprints = lots => lots.map(box => box.map(v => Math.round(v * 1000)).join(',')).sort()

const game = await start({ out: 'review/streets', size: [700, 420], hmr: false })
const seeds = process.argv.slice(2).map(Number)
if (!seeds.length) seeds.push(1593)
try {
  const errors = []
  for (const seed of seeds) {
    await game.open('bank', '', { query: 'seed=' + seed })
    for (const id of new Set(roads.map(r => r.district))) {
      const lines = roads.filter(r => r.district === id).map(({ name, points }) =>
        ({ name, points: points.map(p => fromAtlas(id, ...p)) }))
      const blocked = await game.page.evaluate(async ({ id, lines }) => {
        const { G } = await import('/src/game/session.js')
        const { visit } = await import('/src/game/travel.js')
        if (G.place.id !== id) visit(id)
        const failures = []
        for (const { name, points } of lines) {
          for (let i = 1; i < points.length; i++) {
            const [a, b] = points[i - 1], [c, d] = points[i]
            const n = Math.ceil(10 * Math.hypot(c - a, d - b))
            for (let j = 0; j <= n; j++) {
              const x = a + (c - a) * j / n, z = b + (d - b) * j / n
              if (!G.place.free(x, z, 0.295) || G.place.swimmable?.(x, z)) {
                failures.push({ name, a, b, c, d, x, z })
                break
              }
            }
          }
        }
        if (id === 'city') {
          const { sheetFor } = await import('/src/world/survey.js')
          const { wardRows, divideRow } = await import('/src/world/parcels.js')
          const keys = new Set()
          wardRows((...args) => {
            for (const row of divideRow(G.seed, ...args))
              for (const lot of row.lots) keys.add(lot.key)
          })
          for (const q of G.place.entries.lots) {
            if (!keys.delete(q.seed)) continue
            const [x,z] = q.at(q.doorX, .7)
            if (!G.place.free(x, z, .295)) failures.push({ name: q.id, x, z })
          }
          if (keys.size) failures.push({ missing: [...keys] })
          const boxes = sheetFor(G.seed).houses.filter(q => q.id?.startsWith('city.')).map(q => q.box)
          return { seed: G.seed, failures, boxes }
        }
        return { seed: G.seed, failures }
      }, { id, lines })
      console.log(seed, id, lines.length, 'lines checked', blocked.failures)
      assert.equal(blocked.seed, seed)
      if (id === 'city') assert.deepEqual(footprints(previewLots(seed)), footprints(blocked.boxes))
      errors.push(...blocked.failures)
      // The old backs of the shops closed this lane. Walk between the
      // buildings with the actual player controller and the doors present.
      if (id === 'city' && seed === seeds[0]) {
        await game.at(22.35, -70, -90, 0, true)
        assert.equal(await game.goto([9, -70]), 'arrived')
        // The shortcut outside the wall turns the local axes at its fence.
        await game.at(170,182,0,0,true)
        await game.hold(['w','Shift'],2.7)
        const outward=await game.state()
        assert.equal(outward.walk,'edge')
        assert(Math.abs(outward.p[2]-4)<.5)
        await game.hold(['s','Shift'],3)
        const back=await game.state()
        assert.equal(back.walk,'city')
        assert(Math.abs(back.p[0]-170)<.5)
      }
    }
    assert.deepEqual(game.errors, [])
  }
  assert.deepEqual(errors, [])
} finally {
  await game.close()
}
