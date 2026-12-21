// Walk to the end of a timber quay, swim out and back, then test the
// exposed mud and the high quay on the opposite shore.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { toWorld, frame } from '../src/world/thames.js'
import { water, coping } from '../src/south/plan.js'
import { shelfHeight } from '../src/world/strand.js'

const game = await start({ size: [960, 600], hmr: false, out: 'review/strand' })
// The holds are timed for Will's walking pace of 2.8 m/s (game/player.js).
async function walk(name, swimming = false) {
  const { p, swimming: wet } = await game.state()
  console.log(name, ...p.map(n => n.toFixed(2)), wet)
  if (process.argv.includes('--views')) await game.shot(name, { settle: 0 })
  assert.equal(!!wet, swimming)
  assert.deepEqual(game.errors, [])
  return p
}
try {
  await game.open('bank')
  await game.at(...toWorld(-47, 1), 90, .37)
  await walk('Bear-Garden')
  await game.hold('w', 3.05)
  const boards = await walk('landing')
  assert(boards[0] > frame.x+6 && boards[0] < frame.x+9.6)
  await game.hold('w', 1.85)
  await walk('afloat', true)
  await game.hold('s', 4.6)
  const quay = await walk('ashore')
  assert(quay[1] > water+.67)
  await game.at(...toWorld(-34, 1.2), 90, .51)
  await game.hold('w', 1.22)
  const mud = await walk('silt')
  assert(mud[1] < frame.y && mud[1] > water)
  await game.open('city')
  await game.at(coping+2,-107.7,-90,.41)
  await walk('Queenhithe')
  await game.hold('w', 2.52)
  const dock = await walk('dock')
  assert(dock[0] < coping-3)
  assert(Math.abs(dock[1]-shelfHeight(dock[0],dock[2])) < .05)
} finally {
  await game.close()
}
