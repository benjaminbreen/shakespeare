// Exercise the follow camera with real movement and the street's own walls.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const g = await start({
  source: process.argv.includes('--file') ? 'release/Shakespeare in Trouble.html' : 'dev',
  engine: process.argv.includes('--webkit') ? 'webkit' : 'chromium',
  out: 'review/camera',
  size: [1024, 640],
  hmr: false,
  hz: 30,
})
const snap = (name) => g.shot('after-' + name, { settle: 0, quiet: true })

async function frames(count, key) {
  if (key) await g.page.keyboard.down(key)
  const rows = await g.page.evaluate((count) => {
    const results = []
    for (let i = 0; i < count; i++) {
      window.skipDrawing = i !== count - 1
      window.advance()
      const { p, cam, room, motion } = window.debugGame()
      const { boom, yaw, first } = window.playtest.view()
      const dx = p[0] - cam[0], dz = cam[2] - p[2]
      const a = Math.atan2(dx, dz) - yaw
      results.push({
        z: p[2], cx: cam[0], range: Math.hypot(dx, dz), first, boom, room, action: motion.action,
        shown: window.playtest.people()[0].shown,
        turn: Math.abs(Math.atan2(Math.sin(a), Math.cos(a))),
      })
    }
    return results
  }, count)
  if (key) await g.page.keyboard.up(key)
  return rows
}

const shifts = (rows) => rows.slice(1).map((r, i) => r.boom - rows[i].boom)
const switches = (rows) => rows.slice(1).filter((r, i) => r.shown !== rows[i].shown).length
const aligned = (r) => r.shown && !r.first && r.turn < 0.001

try {
  await g.open('edge')
  await g.set({ hud: false })
  // Strafe past the weaver's open door. The camera used to swing between
  // opposite sides of Will and enter the shop while he stayed outdoors.
  await g.at(-3.85, 1.25, 90, 0.08)
  const wall = await frames(32)
  await snap('wall')
  const crossing = await frames(27, 'd')
  await snap('door')
  crossing.push(...await frames(55, 'd'))
  await snap('other-side')
  assert(crossing.at(-1).z > 5.5)
  assert([...wall, ...crossing].every(r => aligned(r) && !r.room && r.cx > -5.7))
  const travel = Math.max(...crossing.map(r => r.boom)) - Math.min(...crossing.map(r => r.boom))
  assert(travel < 0.34, 'Camera moved ' + travel + ' m past the door')

  // Back all the way to the wall, then walk away. The body should hide
  // and return once each. Only V changes the player's chosen view.
  await g.at(-4.4, 4.68, 90, 0.08)
  assert((await frames(32)).every(aligned))
  await snap('tight')
  const back = await frames(37, 's')
  assert.equal(switches(back), 1)
  assert(back.every(r => !r.first && r.cx > -5.5) && !back.at(-1).shown)
  await g.key('v')
  const eyes = (await frames(2)).at(-1)
  assert(eyes.first && !eyes.shown && eyes.range < 0.01)
  await g.key('v')
  const away = await frames(78, 'w')
  assert.equal(switches(away), 1)
  assert(aligned(away.at(-1)) && away.at(-1).boom > 3.8)
  assert(shifts(away).every(d => d >= -0.005 && d < 0.15))

  // Clear the elm, then reverse. It can obstruct the sightline even
  // though there is plenty of space on both sides of the trunk.
  await g.at(3.65, 3.04, -90, 0.07)
  const tree = await frames(10)
  await snap('elm')
  const clear = [...await frames(32, 'd'), ...await frames(32)]
  await snap('clear')
  const returning = await frames(32, 'a')
  assert([...tree, ...clear, ...returning].every(aligned))
  assert(tree[0].cx < 4.9 && returning.at(-1).cx < 4.9)
  assert(clear.at(-1).boom > 3.9)
  assert(shifts(clear).every(d => d >= -0.005 && d < 0.15))
  assert(shifts(returning).every(d => d <= 0.005 && d > -0.28))

  await g.at(-3.85, 3, -90, 0.08)
  const inside = await frames(64, 'w')
  assert(inside.every(aligned) && inside.at(-1).room)
  assert(Math.abs(inside.at(-1).boom - 2.81) < 0.02)
  assert(Math.min(...shifts(inside)) > -0.25)

  await g.at(0, 3, 0, 0.08)
  await g.page.locator('#world').dispatchEvent('wheel', { deltaY: -300 })
  await g.steps(32)
  const zoom = await g.view()
  assert(Math.abs(zoom.zoom - 2.73) < 0.01 && Math.abs(zoom.boom - zoom.zoom) < 0.01)
  await g.setting({ 'camera.walls': 'swing', 'camera.closeUp': 'eyes', 'camera.minimum': 1.5 })
  await g.at(-4.4, 4.68, 90, 0.08)
  const automatic = (await frames(36)).at(-1)
  assert(!automatic.first && !automatic.shown && automatic.range < 0.01)
  assert.deepEqual(g.errors, [])

  // On Bankside grab a private window and slip through. Landing inside
  // the room is a cut to a new position, with the outside wall behind Will.
  await g.open('bank')
  const house = await g.page.evaluate(() => streetDoors().find(q => q.id.startsWith('bank.1652806941.')))
  await g.at(...house.window, house.yaw * 180 / Math.PI, 0.065)
  await g.key('Space')
  const climb = await frames(32)
  assert(climb.every(r => r.shown && !r.first) && climb.at(-1).action === 'hang')
  await snap('climb')
  await g.key('e')
  const entry = await frames(42)
  assert(entry.some(r => r.action === 'window' && r.shown))
  assert(entry.at(-1).room && entry.at(-1).action === 'idle' && !entry.at(-1).first)
  await snap('landing')
  assert.deepEqual(g.errors, [])
  console.log('Camera clear at the door, wall, elm and window. Door travel', travel.toFixed(3), 'm')
} finally {
  await g.close()
}
