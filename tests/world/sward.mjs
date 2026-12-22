// The sward (london/sward.js) grows on the turf and nowhere else: none on a
// road or in a house, plenty in a field, and on Cheapside it is not drawn.
import assert from 'node:assert/strict'
import { start } from '../kit.mjs'

const game = await start({ hmr: false, size: [900, 550] })
const { page } = game

// What the sward makes of the ground round a point, and whether it is drawn.
const look = (id) =>
  page.evaluate(async (id) => {
    const { G } = await import('/src/game/session.js')
    const { scene } = await import('/src/game/stage.js')
    const { quarter } = await import('/src/london/plots.js')
    const bank = id === 'bank', plan = quarter(id)
    const district = bank ? 'Borough and liberties' : 'City and suburbs'
    let group = null
    scene.traverse((o) => {
      if (o.name === 'Sward' && o.userData.probe && o.parent.name === district) group = o
    })
    if (!group) return { missing: true }
    const { probe, reach } = group.userData
    let turf = 0, onRoad = 0, inHouse = 0
    for (let x = G.p.x - 60; x <= G.p.x + 60; x += 0.9)
      for (let z = G.p.z - 60; z <= G.p.z + 60; z += 0.9) {
        // The shader grows nothing on a texel of 0.4 or less.
        if (probe(x, z).amount <= 0.4) continue
        turf++
        if (plan.street(x, z, 0.4)) onRoad++
        else if (plan.obstruction(x, z, 0.1)) inHouse++
      }
    return { turf, onRoad, inHouse, drawn: reach(), visible: group.children.map((m) => m.visible) }
  }, id)

try {
  for (const [place, x, z, heading, field] of [
    ['city', 205, 95, 20, true],
    ['city', -25, 176, 200, true],
    ['city', 375, -162, 45, true],
    ['bank', -580, 22, 180, true],
    ['city', 0, 20, 0, false],
  ]) {
    await game.open(place)
    await game.at(x, z, heading, 0.1)
    await game.steps(420)
    const found = await look(place)
    assert(!found.missing, `${place}: the sward is in the scene`)
    assert(found.onRoad === 0, `${place} @${x},${z}: none on a road (${found.onRoad})`)
    assert(found.inHouse === 0, `${place} @${x},${z}: none in a house (${found.inHouse})`)
    if (field) {
      assert(found.turf > 800 && found.drawn && found.visible.every(Boolean), `${place} @${x},${z}: grass in the field (${JSON.stringify(found)})`)
    } else assert(!found.drawn && !found.visible.some(Boolean), `${place} @${x},${z}: not drawn on Cheapside (${JSON.stringify(found)})`)
    console.log(`sward ${place} @${x},${z}: ${found.turf} turf samples, ${found.drawn ? 'drawn' : 'not drawn'}`)
  }
  assert(game.errors.length === 0, game.errors.join('\n'))
} finally {
  await game.close()
}
