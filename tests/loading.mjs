// Holds what loading and vertex packing gained: no long block while the game
// opens, a limit on vertex memory, and packed attributes in the town.
//   node tests/loading.mjs
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({ hmr: false, size: [1280, 800] })
try {
  // Built in slices, as a player's browser does it.
  await game.open('city', '', { query: 'slices=1' })
  await game.page.waitForFunction(() => window.debugGame?.().ready || (window.advance?.(), false), null, { timeout: 60000, polling: 30 })
  const loading = await game.page.evaluate(() => window.loading)
  console.log('slices', loading.slices, 'longest', Math.round(loading.longest), 'ms')
  assert(loading.slices > 50, 'the game was not built in slices')
  // Each step is meant to take under 50 ms; a slow or busy machine gets room.
  assert(loading.longest < 250, 'one step of the opening took ' + Math.round(loading.longest) + ' ms')

  await game.open('city')
  await game.seconds(4)
  const held = await game.page.evaluate(async () => {
    const st = await import('/src/game/stage.js')
    const seen = new Set()
    let bytes = 0,
      batches = 0,
      packed = 0
    st.scene.traverse((o) => {
      const g = o.geometry
      if (!g?.attributes) return
      for (const a of Object.values(g.attributes)) {
        const data = a.isInterleavedBufferAttribute ? a.data : a
        if (seen.has(data)) continue
        seen.add(data)
        bytes += data.array ? data.array.byteLength : data.bytes || 0
      }
      if (o.isMesh && o.name.startsWith('Surface · ')) {
        batches++
        if (g.attributes.normal?.array === null || g.attributes.normal?.array instanceof Int8Array) packed++
      }
    })
    return { mb: bytes / 1e6, batches, packed }
  })
  console.log(Math.round(held.mb), 'MB of vertices,', held.packed, 'of', held.batches, 'batches packed')
  assert(held.mb < 345, 'vertex data grew to ' + Math.round(held.mb) + ' MB')
  assert(held.batches > 20 && held.packed > held.batches * 0.9, 'town batches are not packed')
  assert.deepEqual(game.errors, [])
} finally {
  await game.close()
}
