// node tests/swimming.mjs [--views]
// Walk, jump, swim the reach and climb out using only the movement keys.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { frame, midstream } from '../src/world/thames.js'
import { water, wharfEdge } from '../src/south/plan.js'
import { landings, bridgeZ, bay } from '../src/bridge/plan.js'

const game = await start({ out: 'review/swim', size: [900, 560], hmr: false })
const keys = game.page.keyboard
async function view(name) {
  const state = await game.state()
  console.log(name, state.walk, state.motion.action, state.p.map((v) => v.toFixed(2)).join(' '))
  assert(!state.ride && !state.mode && !state.crossing)
  if (process.argv.includes('--views')) await game.shot(name, { settle: 0, quiet: true })
  return state
}
try {
  await game.open('bank')
  const { z } = landings[0]
  await game.at(frame.x - 1.5, z, 90, 0.19)
  await keys.down('Shift')
  await keys.down('w')
  await game.steps(5)
  await game.key('Space', 12)
  const leap = await view('leap')
  assert(leap.p[0] > frame.x && leap.p[1] > frame.y && leap.motion.action === 'air')
  await game.steps(31)
  const swim = await view('breaststroke')
  assert(swim.swimming && swim.p[1] < water && swim.cam[1] > water)
  await keys.up('w')
  await game.steps(42)
  const tread = await view('tread-water')
  assert(tread.motion.speed < 0.03 && tread.motion.action === 'swim')
  await keys.down('w')
  await game.seconds(15)
  const other = await view('north-water')
  assert(other.walk === 'city' && other.p[0] > midstream && other.swimming)
  assert.equal(await game.page.locator('#hue').isVisible(), false)
  await game.seconds(15)
  const steps = await view('queenhithe')
  assert(!steps.swimming && steps.p[0] > wharfEdge && steps.p[1] > water + 2)
  await keys.up('w')
  await keys.down('s')
  await game.seconds(18)
  const home = await view('south-water')
  assert(home.walk === 'bank' && home.swimming && home.p[0] < midstream)
  await game.seconds(15)
  await keys.up('s')
  await keys.up('Shift')
  const back = await view('south-bank')
  assert(!back.swimming && back.p[0] < frame.x && back.p[1] > water)

  // The road and the channel share coordinates but have different
  // floors. Keep both the player and the lens below the arches.
  await game.at(frame.x + 3.5 * bay, bridgeZ - 8, 180, 0.16)
  await keys.down('w')
  await game.steps(135)
  const arch = await view('under-bridge')
  assert(arch.swimming && Math.abs(arch.p[2] - bridgeZ) < 1.5)
  assert(arch.cam[1] > water && arch.cam[1] < water + 3)
  await game.steps(120)
  assert((await game.state()).p[2] > bridgeZ + 6)
  await keys.up('w')
  assert.deepEqual(game.errors, [])
} finally {
  await game.close()
}
