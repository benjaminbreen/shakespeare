// Plants grow on the open ground near Will on both banks, none stands on
// a paved street or inside a house, and none of them stops him: the
// undergrowth layer adds nothing solid. The test reads the plants' roots
// from the layer's shared mesh.
import assert from 'node:assert/strict'
import { start } from '../kit.mjs'

const game = await start({ hmr: false, size: [900, 550] })
const { page } = game
try {
  for (const [place, x, z, heading] of [
    ['city', 375, -162, 45],
    ['city', 263, 440, 0],
    ['bank', -640, -20, 120],
  ]) {
    await game.open(place)
    await game.at(x, z, heading, 0.1)
    // The layer builds a square at a time, a little each frame.
    await game.steps(420)
    const found = await page.evaluate(async (id) => {
      const { G } = await import('/src/game/session.js')
      const { scene } = await import('/src/game/stage.js')
      const { quarter } = await import('/src/london/plots.js')
      const { paved } = await import('/src/london/city.js')
      const bank = id === 'bank', plan = quarter(id)
      let mesh = null
      const district = bank ? 'Borough and liberties' : 'City and suburbs'
      scene.traverse((o) => {
        if (o.isMesh && o.name === 'Undergrowth' && o.parent?.parent?.name === district) mesh = o
      })
      if (!mesh) return { missing: true }
      // Both towns keep Will and their people in the survey's own numbers.
      const [wx, wz] = [G.p.x, G.p.z]
      const g = mesh.geometry, rest = g.attributes.rest.array, index = g.index.array
      const roots = new Map()
      for (let i = 0; i < g.drawRange.count; i++) {
        const v = index[i]
        const x = rest[4 * v], z = rest[4 * v + 2]
        roots.set(Math.round(x * 20) * 100000 + Math.round(z * 20), [x, z])
      }
      const list = [...roots.values()]
      // A road counts as paved if any piece of it is (Bankside's all are).
      const roads = new Map()
      for (const r of plan.roads) roads.set(r.name, roads.get(r.name) || bank || paved(r))
      let near = 0, onPaving = 0, inHouse = 0, stopped = 0, tried = 0
      const bad = []
      for (const [x, z] of list) {
        if (Math.hypot(x - wx, z - wz) < 40) near++
        const name = plan.street(x, z, -0.3)
        if (name && roads.get(name)) {
          onPaving++
          if (bad.length < 5) bad.push(['paving', name, +x.toFixed(1), +z.toFixed(1)])
        }
        if (!name && plan.obstruction(x, z, -0.1)) {
          inHouse++
          if (bad.length < 5) bad.push(['house', +x.toFixed(1), +z.toFixed(1)])
        }
      }
      // Nothing the layer made is solid: where a plant is rooted, Will may
      // stand. (Each root was chosen clear of everything solid already.)
      for (let i = 0; i < list.length; i += Math.max(1, Math.floor(list.length / 300))) {
        const [x, z] = list[i]
        if (Math.hypot(x - wx, z - wz) > 60) continue
        const [px, pz] = [x, z]
        tried++
        if (!G.place.free(px, pz, 0.2)) stopped++
      }
      return { count: list.length, near, onPaving, inHouse, stopped, tried, bad, triangles: g.drawRange.count / 3 }
    }, place)
    assert(!found.missing, `${place}: the undergrowth mesh is in the scene`)
    assert(found.near > 200, `${place}: plants grow within 40 m of Will (${found.near} of ${found.count})`)
    assert(found.onPaving === 0, `${place}: none on a paved street (${found.onPaving}) ${JSON.stringify(found.bad)}`)
    assert(found.inHouse === 0, `${place}: none inside a house (${found.inHouse}) ${JSON.stringify(found.bad)}`)
    assert(found.tried > 50 && found.stopped <= found.tried * 0.03, `${place}: Will may stand where plants grow (${found.stopped} of ${found.tried} blocked)`)
    console.log(`undergrowth ${place} @${x},${z}: ${found.count} roots, ${found.near} within 40 m, ${Math.round(found.triangles)} triangles, ${found.stopped}/${found.tried} roots blocked`)
  }
  // Walk Will through rough grass: nothing of the layer stops him.
  await game.open('city')
  await game.at(375, -162, 45, 0.1)
  await game.steps(60)
  const before = await page.evaluate(async () => {
    const { G } = await import('/src/game/session.js')
    return { x: G.p.x, z: G.p.z }
  })
  await game.hold('w', 3)
  const after = await page.evaluate(async () => {
    const { G } = await import('/src/game/session.js')
    return { x: G.p.x, z: G.p.z }
  })
  const walked = Math.hypot(after.x - before.x, after.z - before.z)
  assert(walked > 3, `Will walks on through the grass (${walked.toFixed(1)} m in 3 s)`)
  console.log(`undergrowth: Will walked ${walked.toFixed(1)} m through the field in 3 s`)
} finally {
  await game.close()
}
