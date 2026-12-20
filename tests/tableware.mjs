import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { toWorld } from '../src/world/thames.js'

const game = await start({ size: [900, 600], out: 'review/tableware', hmr: false })
const state = () => game.page.evaluate(() => window.houseLife())
const go = async (x, z, a, p) => {
  await game.at(...toWorld(x, z), a, p)
  const { prompt, extra } = await state()
  console.log({ prompt, extra })
}
try {
  await game.open('bank', 'inn')
  const things = (await state()).wares.filter((p) => p.id.startsWith('crow:'))
  assert(things.find((p) => p.tippable))
  await go(-6.65, 13.58, -90, 0.34)
  await game.shot('set')
  await game.key('q', 42)
  const loose = (await state()).wares.filter((f) => f.id.startsWith('crow:') && f.down)
  assert(loose.every((f) => !f.flying))
  await game.shot('down')
  assert(loose.length >= 8)
  await go(-11.17, 11.85, 0, 0.59)
  const keys = await state()
  const take = keys.extra.find(([, text]) => text === 'Take burning log')
  await game.key(take?.[0].toLowerCase() || 'e', 13)

  await game.shot('lift')
  assert.equal((await state()).held, 'log')
  await game.key('q', 9)
  await game.shot('swing')
  await game.key('c', 44)
  const f = await state()
  assert(!f.held)
  assert(f.sources.find((p) => p.kind === 'log'))
  assert.equal(game.errors.length, 0)

  // The upper floor is a separate room at the same horizontal address.
  async function upstairs(level) {
    await game.page.evaluate(() => {
      const door = window.streetDoors()[1]
      window.inspectView(...door.inside, door.yaw, 0.12)
    })
    await game.steps(3)
    await game.page.evaluate(async (level) => {
      const { G } = await import('/src/game/session.js')
      const q = G.place.entries.lots[1]
      const h = q.viewAt([0, q.storeys[level].y, 0])[1]
      window.inspectView(...q.at(0, -2.7), q.yaw, 0.12, false, h)
    }, level)
    await game.steps(3)
    const here = await state()
    assert.equal(here.floor?.level, level)
    assert(here.wares.length > 2)
    assert(!here.wares.some((p) => p.id.startsWith('crow:')))
    return here
  }
  const up = await upstairs(1)
  const wick = up.wares.find((p) => p.kind === 'candle')
  const table = up.wares.find((p) => p.tippable)
  assert(table && wick)
  await game.page.evaluate(async ({ x, z }) => {
    const { G } = await import('/src/game/session.js')
    const upper = G.place.entries.upper
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * i) / 12
      const u = x - 0.93 * Math.sin(a),
        v = z + 0.93 * Math.cos(a)
      if (!upper.open(u, v, 0.29)) continue
      window.inspectView(u, v, a, 0.3, false, upper.y)
      window.skipDrawing = true
      window.advance()
      window.advance()
      const { prompt, extra } = window.houseLife()
      if (
        (prompt === 'Take candlestick' || extra.some((k) => k[1] === 'Take candlestick')) &&
        extra.some((k) => k[1] === 'Overturn table')
      )
        return
    }
    throw Error('No clear approach to the upstairs table')
  }, wick)
  await game.steps(3)
  const offered = await state()
  console.log(offered.prompt, offered.extra)
  const pick = offered.extra.find(([, text]) => text === 'Take candlestick')
  await game.key(pick?.[0].toLowerCase() || 'e', 13)
  assert.equal((await state()).held, 'candle')
  await game.shot('upstairs')
  await game.key('c', 35)
  assert.equal((await state()).sources.length, 1)
  await game.key('q', 60)
  const tipped = await state()
  assert(tipped.wares.find((p) => p.id === table.id)?.down)
  assert(tipped.wares.every((p) => !p.flying && p.y >= up.floor.y - 0.05))
  assert.equal(game.errors.length, 0)
  const next = await upstairs(2)
  assert(!next.wares.find((p) => p.id === table.id))
  assert(!next.sources.length)
  assert.equal(game.errors.length, 0)
  await game.reload()
  const back = await upstairs(1)
  assert(back.wares.find((p) => p.id === table.id)?.down)
  assert.equal(back.wares.length, up.wares.length)
  assert.equal(game.errors.length, 0)
} finally {
  await game.close()
}
