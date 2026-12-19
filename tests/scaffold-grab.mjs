// Use the outer face of the Cheapside staging, clear of the ladder.
import assert from 'node:assert/strict'
import { staging } from '../src/play/scaffold.js'
import { start } from './kit.mjs'

const game = await start({ source: process.argv[2] || 'dev', size: [880, 560] })
const board = staging[0]
const lip = board.x + board.w / 2
async function check(action) {
  const q = await game.state()
  assert.equal(q.motion.action, action, JSON.stringify({ p: q.p, motion: q.motion }))
  return q
}

try {
  await game.open('city')
  await game.at(lip + 1.42, board.z, -90)
  const aim = (await game.state()).motion.guide
  assert.equal(aim?.aim?.x, lip, JSON.stringify(aim))
  await game.key('Space', 5)
  await check('reach')
  await game.steps(15)
  // The standing jump carries some risk. Recover with a fresh press.
  if ((await game.state()).motion.action === 'slip') await game.key('Space', 10)
  const catchPoint = await check('hang')
  assert.equal(catchPoint.motion.guide.axis, 'A D')
  assert(Math.abs(catchPoint.p[0] - lip - 0.32) < 0.02)
  await game.hold('d', 0.62)
  const moved = await check('hang')
  assert(moved.p[2] < catchPoint.p[2] - 0.4)
  assert(Math.abs(moved.p[0] - catchPoint.p[0]) < 0.02)
  await game.key('Space', 6)
  await check('mantle')
  await game.steps(26)
  const top = await check('idle')
  assert.equal(top.motion.y, board.top)
  assert(top.p[0] < lip)
  await game.key('c', 8)
  await check('lower')
  await game.steps(20)
  const below = await check('hang')
  assert(Math.abs(below.p[2] - moved.p[2]) < 0.02)
  await game.key('c', 2)
  await check('air')
  await game.steps(26)
  const street = await check('idle')
  assert.equal(street.motion.y, 0)
  assert(street.p[0] > lip)
  assert.deepEqual(game.errors, [])
  console.log('Checked Cheapside scaffold grab, shimmy, pull-up, lower and drop.')
} finally {
  await game.close()
}
