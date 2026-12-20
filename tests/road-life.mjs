// Follow a traveller across the bridge and leave a room burning across
// the river. Each must survive a change of town and a page reload.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { midstream } from '../src/world/thames.js'

const game = await start({ hmr: false, size: [900, 550] })
const { page } = game
const merchant = () => page.evaluate(async () => {
  const { G } = await import('/src/game/session.js')
  const row = G.town.debug().actors.find(a => a.name === 'Hew Stroud')
  return { place: G.place.id, ...row }
})
const pins = () => page.evaluate(async () => (await import('/src/game/house-life.js')).burningHouses())
const spend = n => page.evaluate(async n => (await import('/src/world/clock.js')).clock.spend(n), n)
const room = () => page.evaluate(() => houseLife())
async function use(verb) {
  const { prompt, extra } = await room()
  const key = prompt?.includes(verb) ? 'e' : extra.find(([, text]) => text.includes(verb))?.[0]?.toLowerCase()
  assert(key, JSON.stringify({ verb, prompt, extra }))
  await game.key(key, 28)
}
async function face(f, dx, dz) {
  await game.at(f.x + dx, f.z + dz, Math.atan2(-dx, dz) * 180 / Math.PI, .25)
  await game.steps(18)
}
try {
  await game.open('bank')
  await game.at(-320.15, -4.02, 90, .1)
  const first = await merchant()
  assert.equal(first.place, 'bank')
  assert(first.x < midstream)
  await use('Talk to Hew')
  assert.equal((await merchant()).memory.visits, 1)
  await page.evaluate(async () => { (await import('/src/world/clock.js')).clock.dayLength = 60 })
  await game.hold('w', 13)
  const next = await merchant()
  assert.equal(next.place, 'city')
  assert(next.x > midstream)
  assert.equal(next.id, first.id)
  assert.equal(next.memory.visits, 1)
  await spend(180)
  await game.at(3.6, 14.7, 0, .08)
  assert.equal((await merchant()).action, 'work')
  assert.deepEqual(game.errors, [])
  await game.open('city', '', { keep: true })
  await game.at(3.6, 14.7, 0, .08)
  assert.equal((await merchant()).memory.visits, 1)
  console.log('Met the same mercer on both banks and at his pitch after a reload')

  const door = await page.evaluate(() => streetDoors().find(lot => lot.id === 'city.59377.-12720.-19100'))
  await game.at(...door.inside, door.yaw * 180 / Math.PI, .1)
  const start = await room()
  const local = f => f.x < -122.9 && f.x > -131.6 && f.z > -191 && f.z < -178 && f.y < start.y + 2.5
  const item = kind => [...start.furniture, ...start.wares].find(f => f.kind === kind && local(f))
  const box = item('chest'), candle = item('candle'), cloth = item('hanging')
  await face(box, 0, -1.12)
  await use('Open chest')
  await face(candle, -.98, -.41)
  await use('candlestick')
  await face(cloth, .87, 0)
  await use('Set fire to hanging')
  assert.equal((await pins())[0].place, 'city')
  await page.evaluate(async () => (await import('/src/game/travel.js')).reset(1))
  await game.steps(15)
  assert.equal((await merchant()).place, 'bank')
  await spend(6)
  assert.equal((await pins())[0].place, 'city')
  await spend(40)
  assert.equal((await pins()).length, 0)
  await page.evaluate(async () => (await import('/src/game/travel.js')).visit('city'))
  await face(cloth, .87, 0)
  async function check() {
    const furniture = (await room()).furniture.filter(local)
    assert(furniture.find(f => f.id === cloth.id).spent)
    assert(furniture.find(f => f.id === box.id).open)
    assert(furniture.filter(f => f.spent).length > 1)
    assert.deepEqual(game.errors, [])
  }
  await check()
  await game.reload()
  await check()
  console.log('A fire spread and burned out while away. The room stayed charred and the coffer open.')
} finally {
  await game.close()
}
