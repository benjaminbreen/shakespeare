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
      // The camera follows a point a little ahead of Will the way he is
      // going, and comes round to a turn a moment after it. It should sit
      // squarely behind that point on the way the view has come round to.
      const { boom, swung: yaw, lead, first } = window.playtest.view()
      const dx = p[0] + lead[0] - cam[0], dz = cam[2] - p[2] - lead[1]
      const a = Math.atan2(dx, dz) - yaw
      results.push({
        z: p[2], cx: cam[0], up: cam[1] - p[1], range: Math.hypot(dx, dz), first, boom, room, action: motion.action,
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
  // A new player has the style that walks with Will. The checks below hold a
  // key and watch the view stay where it is, so they choose the plain one.
  assert.equal((await g.view()).style, 'guided')
  await g.setting({ 'camera.style': 'behind' })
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
  await g.at(3.65, 1.58, -90, 0.07)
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
  // Indoors the camera leans to the middle of the room and keeps one distance.
  assert(inside.every(r => r.shown && !r.first && (r.room || aligned(r))) && inside.at(-1).room)
  assert(inside.at(-1).boom > 3.2 && inside.at(-1).boom < 4.2, 'the camera is ' + inside.at(-1).boom + ' m from him indoors')
  assert(Math.abs(shifts(inside).at(-1)) < 0.01)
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

  // The style from above stands higher and farther back, still behind Will.
  await g.setting({ 'camera.walls': 'pull', 'camera.closeUp': 'fade', 'camera.minimum': 0.85 })
  await g.set({ zoom: 3.93 })
  await g.at(0, 3, 0, 0.08)
  const low = (await frames(40)).at(-1)
  await g.key('.')
  assert.equal((await g.view()).style, 'above')
  const rising = await frames(70)
  const raised = rising.at(-1)
  await snap('above')
  assert(aligned(raised) && raised.up > low.up + 2.4 && raised.boom > low.boom + 1.5)
  // Choosing it moves the camera there. Nothing jumps.
  assert(rising.slice(1).every((r, i) => Math.abs(r.up - rising[i].up) < 0.3))
  // Past the farthest zoom the wheel carries it over the rooftops, where a
  // ring marks Will in the middle of the picture.
  const wheel = async (deltaY, times) => {
    for (let i = 0; i < times; i++) await g.page.locator('#world').dispatchEvent('wheel', { deltaY })
  }
  await wheel(300, 1)
  assert.equal((await g.view()).reach, 0, 'the survey began before the farthest zoom')
  await wheel(300, 10)
  const climbing = await frames(110)
  const top = await g.view()
  await snap('survey')
  assert(top.reach === 1 && top.aloft > 0.99 && Math.abs(top.zoom - 5.44) < 1e-9)
  assert(climbing.at(-1).up > 80 && climbing.at(-1).range < 20 && climbing.every(r => r.shown && !r.first))
  assert(climbing.slice(1).every((r, i) => r.up >= climbing[i].up - 0.001), 'the camera dipped on the way up')
  const ring = top.mark.match(/translate\(([\d.]+)px, ?([\d.]+)px\)/).slice(1).map(Number)
  assert(Math.abs(ring[0] - 512) < 30 && Math.abs(ring[1] - 320) < 40, 'the ring is off Will: ' + ring)
  // W still walks him up the picture, and the ring goes with him.
  const strolled = await frames(45, 'w')
  assert(strolled.at(-1).z < strolled[0].z - 2 && strolled.at(-1).range < 20)
  // Under a roof the camera comes down to him, and climbs again outside.
  await g.at(-3.85, 3, -90, 0.08)
  const under = [...await frames(64, 'w'), ...await frames(60)]
  await snap('above-indoors')
  // It may stand over the ceiling, which is then left out, but no higher.
  assert(under.at(-1).room && under.at(-1).up < 3.6 && (await g.view()).mark === null, 'up ' + under.at(-1).up)
  // The wheel brings it down the way it went up.
  await g.at(0, 3, 0, 0.08)
  await frames(60)
  await wheel(-300, 14)
  const landing = await frames(110)
  const down = await g.view()
  assert(down.reach === 0 && down.aloft === 0 && down.mark === null && Math.abs(down.zoom - 1.62) < 1e-9)
  assert(aligned(landing.at(-1)) && landing.at(-1).up < 3)

  // The style that walks with Will turns the view the way he goes.
  await g.key('.')
  assert.equal((await g.view()).style, 'guided')
  await g.set({ zoom: 3.93 })
  await g.at(0, 3, 180, 0.08)
  await frames(20)
  const heading = async () => (await g.view()).yaw
  let from = await heading()
  const curve = await frames(60, 'd')
  await snap('guided')
  assert((await heading()) - from > 0.7, 'the view did not follow a walk to the right')
  assert(curve.every(r => r.shown && !r.first))
  // Backing away turns nothing, so he can keep facing what he leaves.
  await frames(45)
  from = await heading()
  await frames(40, 's')
  assert(Math.abs((await heading()) - from) < 0.02)
  // A turn of the player's own takes over, and the camera waits before it
  // starts again.
  await g.turn(25)
  from = await heading()
  await frames(24, 'a')
  assert.equal(await heading(), from)
  await frames(50, 'a')
  assert((await heading()) - from < -0.3, 'the view did not start following again')
  // The first style is as it was.
  await g.key('.')
  assert.equal((await g.view()).style, 'behind')
  await g.key(',')
  assert.equal((await g.view()).style, 'guided')
  await g.key('.')
  await g.at(0, 3, 0, 0.08)
  const plain = await frames(50, 'd')
  assert(plain.every(aligned) && Math.abs(plain.at(-1).up - low.up) < 0.05)
  assert.equal(await heading(), 0)
  assert.deepEqual(g.errors, [])

  // Entering and leaving a close look must turn the camera smoothly the whole
  // way rather than gliding at the old heading and snapping at the end.
  await g.at(0, 3, 0, 0.1)
  await frames(32)
  const sampleGlide = async (count) =>
    g.page.evaluate((count) => {
      const rows = []
      for (let i = 0; i <= count; i++) {
        if (i > 0) {
          window.skipDrawing = i !== count
          window.advance()
        }
        rows.push({ cam: window.debugGame().cam, look: window.playtest.view().look })
      }
      return rows
    }, count)
  const turnBetween = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * (180 / Math.PI)
  await g.page.evaluate(() => {
    const thing = { kind: 'Household', name: 'Linen drying' }
    const m = { x: 1.5, y: 1.35, z: 1.0, r: 1.2, face: 0, both: true, still: true, thing, who: { name: 'washing' } }
    window.gameIdeas.offer({ key: 'washing', kind: 'look', d: 2.5, m, thing, name: 'the washing' })
  })
  const lookIn = await sampleGlide(34)
  const inTotal = turnBetween(lookIn[0].look, lookIn.at(-1).look)
  const inMid = turnBetween(lookIn[0].look, lookIn[17].look)
  const inEnd = Math.max(...[28, 29, 30, 31, 32].map((i) => turnBetween(lookIn[i - 1].look, lookIn[i].look)))
  assert(inTotal > 18 && inMid > inTotal * 0.25 && inEnd < 1.5, `look-in glide snapped: total=${inTotal.toFixed(1)} mid=${inMid.toFixed(1)} end=${inEnd.toFixed(1)}`)
  await g.page.evaluate(() => window.gameIdeas.look.finish())
  const lookOut = await sampleGlide(30)
  const outTotal = turnBetween(lookOut[0].look, lookOut.at(-1).look)
  const outMid = turnBetween(lookOut[0].look, lookOut[14].look)
  const outEnd = Math.max(...[23, 24, 25, 26, 27].map((i) => turnBetween(lookOut[i - 1].look, lookOut[i].look)))
  assert(outTotal > 18 && outMid > outTotal * 0.25 && outEnd < 1.5, `look-out glide snapped: total=${outTotal.toFixed(1)} mid=${outMid.toFixed(1)} end=${outEnd.toFixed(1)}`)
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
  console.log('Camera clear at the door, wall, elm and window, and in all three styles. Door travel', travel.toFixed(3), 'm')
} finally {
  await g.close()
}
