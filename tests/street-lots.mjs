// Test the generated plans with their actual houses, boundary walls,
// trees and fixed landmarks. Extra arguments select additional layout seeds.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({ hmr: false, size: [800, 480] })
try {
  for (const seed of [1593, ...process.argv.slice(2).map(Number)])
    for (const place of ['city', 'edge', 'village', 'hamlet']) {
      await game.open(place, '', { query: 'seed=' + seed })
      const report = await game.page.evaluate(async () => {
        const { G } = await import('/src/game/session.js')
        const { lots } = G.place.entries
        const walls = G.district.blocks
        const boxes = lots.map((q) => q.box(0, -q.depth / 2, q.width, q.depth))
        const clashes = []
        const overlaps = (a, b) =>
          Math.min(a.X, b.X) - Math.max(a.x, b.x) > 0.001 && Math.min(a.Z, b.Z) - Math.max(a.z, b.z) > 0.001
        for (const [i, q] of lots.entries()) {
          for (let j = 0; j < i; j++) if (overlaps(boxes[i], boxes[j])) clashes.push([q.id, lots[j].id])
          const rear = q.box(0, -q.depth + 0.42, q.width - 0.16, 0.72)
          for (const b of walls)
            if (b.parts !== q.parts && b.high !== 'lintel' && overlaps(rear, b)) clashes.push([q.id, b.x, b.z])
        }
        return { place: G.place.id, seed: G.seed, count: lots.length, clashes }
      })
      assert.equal(report.place, place)
      assert.equal(report.seed, seed)
      assert(report.count > 0)
      assert.deepEqual(report.clashes, [])
      assert.deepEqual(game.errors, [])
      console.log(place, seed, report.count, 'lots clear')
    }
} finally {
  await game.close()
}
