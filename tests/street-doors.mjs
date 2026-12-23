// Build first with npm run build. Place Will at each approach and use the
// regular controls for movement, climbing, entry and handling the two props.
import assert from 'node:assert/strict'
import { b, page, errors, start, move, step, key } from './house-browser.mjs'
import { toWorld } from '../src/world/thames.js'

const doors = () => page.evaluate(() => streetDoors())
const go = (q, point = q.approach, yaw = q.yaw) => move(...point, yaw, 0.065, 0, false)
const read = (q) => page.evaluate((id) => {
  const { room, motion, local, carried, walk, period, ready, p } = debugGame()
  const door = streetDoors()?.find((lot) => lot.id === id)
  return {
    room, local, carried, walk, period, ready, action: motion.action, y: motion.y,
    distance: door && Math.hypot(p[0] - door.door[0], p[2] - door.door[1]),
    swing: door?.swing, broken: door?.broken, phase: streetTools()?.phase,
    use: document.getElementById('use').dataset.s || '',
    name: document.getElementById('place').textContent,
    toast: document.getElementById('toast').textContent,
  }
}, q?.id)

async function until(q, check) {
  let state
  for (let i = 0; i < 45; i++) {
    state = await read(q)
    if (check(state)) return state
    await step(3)
  }
  assert.fail([q?.name, check, JSON.stringify(state)].join(' '))
}

async function walk(q, k, check) {
  await page.keyboard.down(k)
  try {
    await until(q, check)
  } finally {
    await page.keyboard.up(k)
    await step(6)
  }
}
const enter = (q) => walk(q, 'w', (s) => s.room && s.name === q.name && s.distance > 0.65)
// Step clear of the swing before checking that a shop shuts for the night.
const exit = (q) => walk(q, 's', (s) => !s.room && s.distance > 0.92)

async function breach(q, tool) {
  await go(q, toWorld(tool === 'pike' ? -22.11 : -22.56, 4.05))
  const before = await until(q, (s) => s.use === 'Pick up ' + tool)
  assert.equal(before.broken, false)
  assert.equal(before.swing, 0)
  await key('e')
  await until(q, (s) => s.carried === tool && s.phase === 'hold')
  if (tool === 'pike') await walk(q, 'w', (s) => s.local[2] > 6.1)
  await key('q')
  await until(q, (s) => s.broken && s.swing === 1)
  assert.deepEqual((await doors()).filter((d) => d.broken).map((d) => d.id), [q.id])
  await enter(q)
}

try {
  // Each walk holds one key along a fixed heading, a hand's breadth from the
  // doorpost, so the view must not turn as he goes.
  await page.addInitScript(() => localStorage.setItem('shakespeare-settings-1', JSON.stringify({ 'camera.style': 'behind' })))
  await start('place=bank')
  const bank = await doors()
  const sun = bank.find((q) => q.id.startsWith('bank.4115496093.'))
  assert.equal(sun.name, 'The Sun')
  await go(sun)
  await until(sun, (s) => s.swing === 1 && s.use === 'Enter · The Sun')
  await enter(sun)
  await exit(sun)

  const house = bank.find((q) => q.id.startsWith('bank.1652806941.'))
  assert.equal(house.latch, 'locked')
  await go(house)
  await until(house, (s) => s.use.startsWith('Try the door'))
  await key('e')
  await until(house, (s) => /Locked/.test(s.toast))
  await walk(house, 'w', (s) => s.local[0] > 3.6)
  const stopped = await read(house)
  assert(!stopped.room && !stopped.swing && !stopped.broken)
  await go(house, house.window)
  await key('Space')
  await until(house, (s) => s.action === 'hang' && s.use.startsWith('Slip through'))
  await key('Space')
  await until(house, (s) => s.y > 2.4 && s.action === 'idle')
  await key('c')
  await until(house, (s) => s.action === 'hang' && s.use.startsWith('Slip through'))
  await key('e')
  await until(house, (s) => s.action === 'window' && !s.room)
  await until(house, (s) => s.room && s.name === house.name && !s.swing && s.y === 0)
  await go(house, house.inside, house.yaw + Math.PI)
  await until(house, (s) => s.use.startsWith('Unbolt'))
  await key('e')
  await until(house, (s) => !s.broken && s.swing === 1)
  await walk(house, 'w', (s) => !s.room)

  const target = bank.find((q) => q.id.startsWith('bank.3010960243.'))
  await breach(target, 'pike')
  await page.reload()
  await step(12)
  await until(target, (s) => s.ready && s.broken && s.swing === 1)
  // Give the barrel the same intact door in a fresh save.
  await page.evaluate(() => {
    localStorage.clear()
    Storage.prototype.setItem = () => {}
  })
  await start('place=bank')
  await breach(target, 'barrel')

  await page.evaluate(() => window.travelTo(7))
  await until(null, (s) => s.walk === 'city' && s.ready)
  const shop = (await doors()).find((q) =>
    q.trade === 'goldsmith' && q.latch === 'shut' && q.door[1] > 16 && q.door[1] < 19)
  assert(shop, 'Missing goldsmith in Cheapside')
  await go(shop)
  await until(shop, (s) => s.use.startsWith('Open'))
  await key('t')
  await key('t')
  await until(shop, (s) => s.period === 2 && s.use.startsWith('Try the door'))
  await key('e')
  await until(shop, (s) => /Shut until/.test(s.toast) && !s.swing)
  await key('t')
  await until(shop, (s) => s.period === 0 && s.use.startsWith('Open'))
  await key('e')
  await until(shop, (s) => s.swing === 1)
  await enter(shop)
  await key('t')
  await key('t')
  await until(shop, (s) => s.period === 2 && s.room && s.swing === 1)
  await exit(shop)
  await until(shop, (s) => s.swing === 0 && !s.room)
  assert.deepEqual(errors, [])
  console.log('The Sun, window entry, unbolting, pike, barrel, reload and shop hours passed.')
} finally {
  await b.close()
}
