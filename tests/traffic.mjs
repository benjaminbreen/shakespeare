// Carts on Cheapside: a cart stops short of Will standing in its way, and Will
// walking into a standing horse is held at its side, not let through.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const g = await start({ out: 'review/traffic', hmr: false })
await g.open('city', 'west')
await g.steps(10)
const ev = (fn, a) => g.page.evaluate(fn, a)
const will = async () => (await g.state()).p
const teams = () => ev(() => window.traffic.debug())
assert.ok((await teams()).length >= 4, 'the City has carts and pack horses')
// Clear the street of every team, so only the ones under test move.
await ev(() => window.traffic.teams.forEach((t, i) => window.traffic.pose(i, 0, 400 + 10 * i, 0, 0)))

// 1. A cart comes down the carriageway towards Will, who stands on its line.
// This is done at night: by day the market crowd is in the road, and three
// times in eight it held the cart up for longer than a minute and a half.
await g.time('night')
const [wx, , wz] = await will()
const cart = (await teams()).findIndex((t) => t.kind === 'cart')
const route = await ev(() => window.traffic.route('cheap-west'))
const s = await ev(([r, x, z]) => window.traffic.along(r, x, z), [route, 3, wz + 16])
await ev(([i, r, s]) => window.traffic.launch(i, r, s), [cart, route, s])
// Give it time to reach Will and finish braking, then check that it holds
// its position.
let t
for (let i = 0; i < 100; i++) {
  await g.seconds(1)
  t = (await teams())[cart]
  if (t.why === 'person 0' && t.v < 0.05) break
}
await g.seconds(0.5)
t = (await teams())[cart]
const nose = await ev((i) => window.traffic.nose(i), cart)
const gap = Math.hypot(nose.x - wx, nose.z - wz)
g.log(`cart stopped ${gap.toFixed(2)} m from Will, moving ${t.v}`)
assert.ok(t.v < 0.05, 'the cart has stopped')
assert.ok(gap > 0.5 && gap < 4, 'it stopped close but short of Will: ' + gap.toFixed(2))
assert.equal(t.why, 'person 0', 'it is Will the cart waits for')
await g.cam([wx - 4, 2.2, wz + 3], [wx, 1, wz + 1.5], 50)
await g.shot('stopped')
// Will steps aside and the cart goes on.
await g.free()
await g.goto([wx - 3.2, wz], { limit: 8 })
const before = t.z
await g.seconds(6)
t = (await teams())[cart]
g.log(JSON.stringify(t))
assert.ok(t.why !== 'person 0' && (t.z < before - 1 || t.blocked), 'with Will out of the way the cart goes on')
await ev((i) => window.traffic.pose(i, 0, 400, 0, 0), cart)
await g.time('morning')

// 2. A horse stands across Will's way; Will walks straight at its flank.
const [px, , pz] = await will()
const horse = (await teams()).findIndex((t, i) => i !== cart)
await ev(([i, x, z]) => window.traffic.pose(i, x, z, 0, 0), [horse, px + 3, pz])
await g.seconds(2)
const result = await g.goto([px + 6, pz], { limit: 10 })
const [qx, , qz] = await will()
const inside = await ev(([x, z]) => window.traffic.inside(x, z), [qx, qz])
g.log(`walking into the horse: ${result}, at ${qx.toFixed(2)}, ${qz.toFixed(2)}`)
assert.ok(!inside, 'Will is not inside the horse')
assert.ok(qx < px + 3, 'Will did not pass through the horse to the far side')
await g.cam([qx - 3, 2, qz + 3], [qx + 1, 1, qz], 50)
await g.shot('flank')
// A change of hour retires the teams. Call one back while its new horse
// is still being built, then let the rest finish in the background.
const replacement = await ev(() => {
  const traffic = window.traffic
  const will = { x: 0, z: -25, speed: 0 }
  const advance = (i) => traffic.update(100 + i / 60, 1 / 60, will, [], null, 1)
  advance(0)
  const i = traffic.teams.findIndex(t => t.build)
  if (i < 0) return false
  const team = traffic.teams[i]
  traffic.pose(i, 4, -25, 0)
  if (team.build || !team.mesh.visible || team.dirty) return false
  // One step of one team at each update. The carter is made in steps too
  // (leaderSteps), about twenty of them, so that none holds a frame.
  for (let n = 1; n <= 300; n++) advance(n)
  return traffic.teams.every(t => !t.build && t.mesh && !t.dirty)
})
assert.ok(replacement, 'retired teams finish making their new horses and gear')
assert.deepEqual(g.errors, [])
await g.close()
console.log('traffic: ok')
