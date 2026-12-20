// Exercise the controls in a furnished City house with the default layout.
// Run against the served game or supply the path of the portable game.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({
  source: process.argv[2] || 'dev',
  out: 'review/house-life',
  hz: 30,
  size: [1024, 680],
  hmr: false,
})
const state = () => game.page.evaluate(() => houseLife())
const frame = async (x, z, f, pitch = 0.25) => {
  await game.page.evaluate((p) => inspectView(...p), [x, z, Math.atan2(f.x - x, z - f.z), pitch, false])
  await game.steps(18)
}
async function use(verb, n = 28) {
  const { prompt, extra } = await state()
  const key = prompt?.includes(verb) ? 'e' : extra.find(([, text]) => text.includes(verb))?.[0]?.toLowerCase()
  assert(key, JSON.stringify({ verb, prompt, extra }))
  await game.key(key, n)
}
try {
  await game.open('city')
  const q = await game.page.evaluate(() => streetDoors().find((lot) => lot.id === 'city.59377.-12720.-19100'))
  await game.at(...q.inside, (q.yaw * 180) / Math.PI, 0.1)
  const start = await state()
  const local = (f) => f.x < -122.9 && f.x > -131.6 && f.z > -191 && f.z < -178 && f.y < start.y + 2.5
  const item = (kind) => [...start.furniture, ...start.wares].find((f) => f.kind === kind && local(f))
  const box = item('chest'),
    bed = item('bed'),
    seat = item('seat')
  const log = item('log'),
    cloth = item('hanging'),
    candle = item('candle')
  await frame(box.x, box.z - 1.12, box)
  await use('Open chest')
  const open = async () => (await state()).furniture.find((f) => f.id === box.id)?.angleNow
  assert.equal(await open(), 1)
  await game.reload()
  assert.equal(await open(), 1)
  await frame(box.x, box.z - 1.12, box)
  await use('Close chest')
  assert.equal(await open(), 0)
  await frame(seat.x - 0.85, seat.z, seat)
  await use('Sit down')
  assert.equal((await state()).rest, 'seat')
  await use('Stand up')
  assert(!(await state()).rest)
  await frame(candle.x - 0.98, candle.z - 0.41, candle)
  await use('candlestick')
  assert.equal((await state()).held, 'candle')
  await frame(cloth.x + 0.87, cloth.z, cloth)
  await use('Set fire to hanging')
  const burning = async () => (await state()).furniture.filter((f) => f.age != null)
  assert.equal((await burning())[0].kind, 'hanging')
  await use('Smother')
  assert.equal((await burning()).length, 0)
  await game.key('c', 21)
  await frame(log.x, log.z - 1.15, log, 0.62)
  await use('burning log', 24)
  await game.key('q', 47)
  const hurt = await state()
  assert.equal(hurt.held, 'log')
  assert(hurt.hp.hp < hurt.hp.max)
  await game.key('c', 26)
  await frame(bed.x + 1.25, bed.z, bed)
  await use('Lie down')
  assert.equal((await state()).rest, 'bed')
  await use('Sleep until morning')
  const rested = await state()
  assert.equal(rested.hp.hp, rested.hp.max)
  assert.deepEqual(game.errors, [])
  console.log('Checked chest and reload, seat, hanging fire, smothering, hot log, sleep and healing')
} finally {
  await game.close()
}
