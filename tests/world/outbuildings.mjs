// The back premises of the surveyed houses (src/london/outbuildings.js).
// On both banks: outbuildings stand behind the houses; none stands in a
// street, on one of the open grounds or inside a house or another
// outbuilding; and Will cannot walk through one.
import assert from 'node:assert/strict'
import { start } from '../kit.mjs'

const game = await start({ hmr: false, size: [900, 550] })
const { page } = game
try {
  for (const id of ['city', 'bank']) {
    await game.open(id)
    const found = await page.evaluate(async (id) => {
      const { quarterOf } = await import('/src/london/city.js')
      const { quarter } = await import('/src/london/plots.js')
      const { toLocal } = await import('/src/world/thames.js')
      const q = quarterOf(id), plan = quarter(id), layer = q.layer('outbuildings'), grounds = q.layer('grounds')
      const local = (x, z) => (id === 'bank' ? toLocal(x, z) : [x, z])
      const census = layer.census()
      const wrong = []
      const corners = (it) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, r]) => [
        it.x + Math.cos(it.a) * p * it.w / 2 + Math.sin(it.a) * r * it.d / 2,
        it.z - Math.sin(it.a) * p * it.w / 2 + Math.cos(it.a) * r * it.d / 2,
      ])
      const within = (it, x, z, m = 0) => {
        const u = x - it.x, v = z - it.z, c = Math.cos(it.a), s = Math.sin(it.a)
        return Math.abs(u * c - v * s) < it.w / 2 + m && Math.abs(u * s + v * c) < it.d / 2 + m
      }
      for (const it of layer.items) {
        // Its middle and corners, drawn a little in.
        const points = [[it.x, it.z], ...corners({ ...it, w: it.w - 0.2, d: it.d - 0.2 })]
        if (points.some(([x, z]) => plan.street(x, z, 0))) wrong.push(['street', it.kind, it.x, it.z])
        if (points.some(([x, z]) => grounds?.blocked(x, z, 0))) wrong.push(['ground', it.kind, it.x, it.z])
        if (plan.obstruction(it.x, it.z, 0)) wrong.push(['house', it.kind, it.x, it.z])
        for (const o of layer.items) if (o !== it && within(o, it.x, it.z)) wrong.push(['inside', it.kind, o.kind, it.x, it.z])
      }
      // Detached buildings with open ground on one side, to walk at.
      const tries = []
      for (const it of layer.items) {
        if (it.attached || it.w < 2.5 || it.d < 2.5 || tries.length >= 3) continue
        for (const [nx, nz] of [[Math.cos(it.a), -Math.sin(it.a)], [Math.sin(it.a), Math.cos(it.a)]]) {
          const half = Math.abs(nx * Math.cos(it.a) - nz * Math.sin(it.a)) > 0.5 ? it.w / 2 : it.d / 2
          const sx = it.x + nx * (half + 2.2), sz = it.z + nz * (half + 2.2)
          if (q.blocked(...local(sx, sz), 0.6) || q.blocked(...local(it.x + nx * (half + 1), it.z + nz * (half + 1)), 0.3)) continue
          tries.push({ kind: it.kind, x: it.x, z: it.z, sx, sz, nx: -nx, nz: -nz, half })
          break
        }
      }
      return { census, wrong, tries, count: layer.items.length }
    }, id)
    console.log(id, found.count, JSON.stringify(found.census))
    assert(found.count > (id === 'city' ? 500 : 60), `${id}: outbuildings stand behind the houses (${found.count})`)
    for (const kind of ['wing', 'outshut', 'stable', 'rents']) assert(found.census[kind] > 0, `${id}: some of kind ${kind}`)
    assert.deepEqual(found.wrong, [], `${id}: none in a street, on a ground or inside another building`)
    assert(found.tries.length >= 2, `${id}: buildings to walk at`)
    for (const t of found.tries) {
      await game.at(t.sx, t.sz, (Math.atan2(t.nx, -t.nz) * 180) / Math.PI, 0.1)
      await game.steps(10)
      await game.hold('w', 2.5)
      const p = await page.evaluate(async () => {
        const { G } = await import('/src/game/session.js')
        return { x: G.p.x, z: G.p.z }
      })
      // How far Will got towards the middle, from his start 2.2 m out.
      const gone = (p.x - t.sx) * t.nx + (p.z - t.sz) * t.nz
      assert(gone > 0.8, `Will walked at the ${t.kind}: ${gone.toFixed(2)}`)
      assert(gone < 2.2, `and it stopped him at its wall: ${gone.toFixed(2)}`)
    }
    console.log(`${id}: nothing misplaced; Will is stopped by ${found.tries.map((t) => t.kind).join(', ')}`)
  }
} finally {
  await game.close()
}
