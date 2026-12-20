// Run with node tests/storeys.mjs. Use the real frame loop and E input.
// The dev server exposes the deterministic floor plans to this test.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({ source: 'dev', out: 'review/storeys', size: [780, 480], hz: 30, hmr: false })
const run = (fn, arg) => game.page.evaluate(fn, arg)
const state = () =>
  run(() => {
    const { walker, place, p } = window.testGame
    const f = place.entries.upper
    return {
      floor: f?.level ?? 0,
      roof: f?.roof,
      climbing: !!walker.motion.climb,
      y: p.y,
      foot: place.groundAt(p.x, p.z),
      street: place.groundAt(p.x, p.z, true),
      clear: f ? f.open(p.x, p.z, walker.r) : place.free(p.x, p.z, walker.r),
      prompt: document.getElementById('use').dataset.s,
    }
  })

try {
  await game.open('bank')
  const top = await run(async () => {
    const G = (window.testGame = (await import('/src/game/session.js')).G)
    const q = (window.testHouse = G.place.entries.lots.find(
      (q) => q.name === 'The Sun' && q.architecture.floors.length === 2,
    ))
    inspectView(...q.at(q.doorX, -1.1), q.yaw, 0.073)
    for (let i = 0; i < 6; i++) window.advance()
    return q.storeys.length - 1
  })
  assert.ok(top >= 3)
  for (const dir of [1, -1]) {
    for (let i = dir > 0 ? 0 : top; i >= 0 && i <= top && i + dir >= 0 && i + dir <= top; i += dir) {
      await run(
        ([i, dir]) => {
          const q = window.testHouse,
            f = q.storeys[i]
          const a = dir > 0 ? f.up : f.down
          inspectView(...q.at(a.stepX, a.stepZ), q.yaw - a.yaw, 0.096, false, q.viewAt([0, f.y, 0])[1])
        },
        [i, dir],
      )
      await game.steps(5)
      const before = await state()
      assert.equal(before.floor, i)
      assert.match(before.prompt, dir > 0 ? /Climb/ : /Descend/)
      await game.key('e', 10)
      assert.equal((await state()).climbing, true)
      await game.steps(126)
      const after = await state()
      assert.equal(after.floor, i + dir)
      assert.equal(after.clear, true)
      assert.ok(Math.abs(after.foot - after.y) < 0.015)
      if (after.floor) assert.ok(after.y - after.street > 1.9)
      if (after.floor === top) assert.equal(after.roof, true)
    }
  }
  await run(() => {
    const q = window.testHouse,
      f = q.storeys[1]
    inspectView(...q.at(q.windowX, f.front - 0.985), q.yaw - Math.PI, 0.081, false, q.viewAt([0, f.y, 0])[1])
  })
  await game.steps(5)
  assert.match((await state()).prompt, /Window ledge|Balcony/)
  await game.key('e', 45)
  assert.match((await state()).prompt, /Climb in/)
  await game.key('e', 45)
  assert.equal((await state()).floor, 1)
  await game.reload()
  const resumed = await run(() => houseLife().floor)
  assert.equal(resumed?.level, 1, 'reload on same floor')
  assert.deepEqual(game.errors, [])
  console.log('Checked stairs, ladders, roof hatch, floor restoration and window return')
} finally {
  await game.close()
}
