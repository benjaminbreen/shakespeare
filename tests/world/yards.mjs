// The walls and pales that close the street line are solid: Will cannot
// walk through one into the yard behind, and a camera in one counts as
// hidden. The test finds its walls round Fenchurch Street, wherever the
// layer has put them.
import assert from 'node:assert/strict'
import { start } from '../kit.mjs'

const game = await start({ hmr: false, size: [900, 550] })
const { page } = game
try {
  await game.open('city')
  await game.at(-40, 300, 80, 0.1)
  // The layer builds a square at a time, a little each frame.
  await game.steps(420)
  const found = await page.evaluate(async () => {
    const { G } = await import('/src/game/session.js')
    const { quarter } = await import('/src/london/plots.js')
    const { quarterOf } = await import('/src/london/city.js')
    const plan = quarter('city'), built = quarterOf('city')
    const rows = []
    for (const road of plan.roads) {
      for (let i = 1; i < road.points.length; i++) {
        const [x, z] = road.points[i - 1], [X, Z] = road.points[i]
        const len = Math.hypot(X - x, Z - z)
        if (len < 4) continue
        const dx = (X - x) / len, dz = (Z - z) / len
        for (const side of [-1, 1]) {
          const nx = -dz * side, nz = dx * side, off = road.width / 2 + 0.55
          for (let d = 2; d < len - 2; d += 1.5) {
            const wx = x + dx * d + nx * off, wz = z + dz * d + nz * off
            if (Math.hypot(wx - G.p.x, wz - G.p.z) > 70) continue
            if (plan.obstruction(wx, wz, 0.5) || !built.fenced(wx, wz, 0.1)) continue
            // A run of wall, not a privy or a wood stack that happens to stand here.
            if (!built.fenced(wx - dx * 1.2, wz - dz * 1.2, 0.1) || !built.fenced(wx + dx * 1.2, wz + dz * 1.2, 0.1)) continue
            // A wall with street before it and a yard to stand in behind.
            if (!G.place.free(wx - nx * 1.4, wz - nz * 1.4, 0.3) || !G.place.free(wx + nx * 1.4, wz + nz * 1.4, 0.3)) continue
            const y = G.place.groundAt(wx, wz)
            rows.push({
              road: road.name, wx, wz, nx, nz,
              hidden: !!G.place.walled({ x: wx, y: y + 1.2, z: wz }, G.p),
              above: !!G.place.walled({ x: wx, y: y + 6, z: wz }, G.p),
            })
          }
        }
      }
    }
    return rows
  })
  assert(found.length >= 6, `walls stand between street and yard: ${found.length} points`)
  assert(found.every((r) => r.hidden), 'a camera in a wall is hidden')
  assert(found.every((r) => !r.above), 'a camera above a wall is not')

  // Walk straight at three of them from the street.
  for (const w of [found[0], found[Math.floor(found.length / 2)], found[found.length - 1]]) {
    await game.at(w.wx - w.nx * 1.4, w.wz - w.nz * 1.4, (Math.atan2(w.nx, -w.nz) * 180) / Math.PI, 0.1)
    await game.steps(10)
    await game.hold('w', 2)
    const p = await page.evaluate(async () => {
      const { G } = await import('/src/game/session.js')
      return { x: G.p.x, z: G.p.z }
    })
    const past = (p.x - w.wx) * w.nx + (p.z - w.wz) * w.nz
    assert(past > -1.3, `Will walked at the wall in ${w.road}: ${past.toFixed(2)}`)
    assert(past < -0.2, `and it stopped him: ${past.toFixed(2)}`)
  }
  console.log(`yards: ${found.length} wall points with a yard behind; Will is stopped at each one tried`)
} finally {
  await game.close()
}
