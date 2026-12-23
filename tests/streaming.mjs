// Jump across each shore fast enough to force evictions and return before
// another background job can finish. Addresses stay live throughout.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { toWorld } from '../src/world/thames.js'

const game = await start({ size: [800, 480], hmr: false })
async function roundTrip(place, choose, away) {
  const doors = await game.page.evaluate(() => streetDoors())
  const home = doors.find(choose)
  assert(home, 'Missing test address in ' + place)
  async function move(point) {
    await game.page.evaluate(([x,z,a]) => inspectView(x,z,a,.07,true), [...point, home.yaw])
    await game.steps(4)
    const state = await game.page.evaluate(id => {
      const { stream, walk } = debugGame()
      const door = streetDoors().find(q => q.id === id)
      return { ...stream, walk, built: door.built, door: door.door }
    }, home.id)
    assert.equal(state.walk, place)
    assert.deepEqual(state.door, home.door)
    assert.equal(state.addresses, doors.length)
    assert(state.doors < state.addresses)
    assert.equal(state.loads - state.releases, state.active.length)
    assert.equal(new Set(state.active).size, state.active.length)
    return state
  }
  let first = await move(home.inside)
  assert(first.built)
  assert(first.interiors > 0)
  if (place === 'city') {
    assert(first.visits < first.cells)
    assert(first.shells < first.total)
  }
  let restored
  for (let i = 0; i < 2; i++) {
    const far = await move(away)
    assert(!far.built)
    assert(far.releases > first.releases)
    const back = await move(home.inside)
    assert(back.built)
    assert(back.loads > far.loads)
    if (restored) assert.deepEqual(back.active.sort(), restored)
    restored = back.active.sort()
    first = back
  }
  assert.deepEqual(game.errors, [])
  console.log(place, first.active.length, 'detailed rows,', first.doors, 'doors near', home.name)
}
try {
  await game.open('bank')
  await roundTrip('bank', q => q.id.startsWith('bank.4115496093.'), toWorld(151.5, 7))
  await game.page.evaluate(() => window.travelTo(7))
  await game.steps(2)
  const slept = await game.page.evaluate(async () => (await import('/src/places/bankside.js')).bank.stream.stats())
  assert.equal(slept.loads, slept.releases)
  assert.equal(slept.shells + slept.doors + slept.eaves + slept.interiors, 0)
  assert(slept.addresses > 0)
  await roundTrip('city', q => q.trade === 'goldsmith' && q.door[1] > 16 && q.door[1] < 19, [-250, -5])
  await game.page.evaluate(() => window.travelTo(1))
  await game.steps(2)
  const wake = await game.page.evaluate(() => debugGame().stream)
  assert.equal(wake.addresses, slept.addresses)
  assert(wake.doors && wake.shells)
  assert.deepEqual(game.errors, [])
} finally {
  await game.close()
}
