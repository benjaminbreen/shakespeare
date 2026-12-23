// node tests/country.mjs [--views]
// Walk out of Southwark along the road to Newington, jump a fence, keep the
// place over a reload, climb a hill, and swim out of London past the old end
// of the river. Real keys throughout.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { roadsFrom, placesNear } from '../src/country/places.js'
import { growth } from '../src/country/growth.js'
import { westWater } from '../src/world/riverways.js'
import { midstream } from '../src/world/thames.js'

const game = await start({ out: 'review/country', size: [900, 560], hmr: false })
const views = process.argv.includes('--views')
async function view(name) {
  const s = await game.state()
  console.log(name, '·', s.p.map((v) => v.toFixed(1)).join(' '), '·', await line())
  if (views) await game.shot(name, { settle: 0, quiet: true })
  return s
}
const line = () => game.page.evaluate(() => ['place', 'time'].map((id) => document.getElementById(id)?.textContent || '').join(', '))
const ground = (x, z) => game.page.evaluate(async ([x, z]) => (await import('/src/country/index.js')).height(x, z), [x, z])
const ready = (x, z) => game.page.evaluate(async (p) => (await import('/src/country/index.js')).finishAll(p), { x, z })
// How far his feet stand from the ground as it is drawn.
const lift = async (s) => Math.abs(s.p[1] - (await ground(s.p[0], s.p[2])))

try {
  await game.open('bank')
  // Out of the end of Blackman Street, with no fence and no edge.
  const gate = placesNear(-670, -148, 60).find((n) => n.name === 'Blackman Street')
  const road = roadsFrom(gate).find((r) => r.a.name === 'Newington' || r.b.name === 'Newington')
  assert(road, 'no road from Blackman Street to Newington')
  const points = road.a === gate ? road.points : road.points.slice().reverse()
  await game.at(points[0][0] + 14, points[0][1], 270)
  for (const [i, [x, z]] of points.slice(1, 7).entries()) {
    let end = await game.goto([x, z], { run: true, within: 2.4, limit: 9 })
    // A cart or a drove may be in the road. Then he goes round it, on one side
    // and then the other.
    for (let k = 0; k < 4 && end !== 'arrived'; k++) {
      const [a, b] = points[i], l = Math.hypot(x - a, z - b), side = k % 2 ? 2.6 : -2.6, [px, , pz] = (await game.state()).p
      await game.goto([px + ((x - a) / l) * 3 - ((z - b) / l) * side, pz + ((z - b) / l) * 3 + ((x - a) / l) * side], { within: 1, limit: 3 })
      end = await game.goto([x, z], { run: true, within: 2.4, limit: 7 })
    }
    assert.equal(end, 'arrived', `the road to Newington is ${end} at ${x.toFixed(0)}, ${z.toFixed(0)}`)
  }
  const out = await view('road')
  assert(out.p[0] < gate.x - 80, 'he did not get out of Southwark')
  assert((await lift(out)) < 0.08, 'his feet are not on the ground')
  assert.match(await line(), /Newington/)
  assert.match(await game.page.evaluate(() => document.body.innerText), /Surrey/i)

  // The map opens on him, with the country round him and the next villages named.
  await game.page.evaluate(() => document.querySelector('#chart').click())
  await game.steps(6)
  if (views) await game.shot('map', { quiet: true })
  const inked = await game.page.evaluate(() => {
    const c = document.querySelector('#survey canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    let n = 0
    for (let i = 3; i < d.length; i += 4) n += d[i] > 20
    return n / (c.width * c.height)
  })
  assert(inked > 0.5, `the map of the country is blank (${inked.toFixed(2)})`)
  await game.key('Escape', 6)
  assert.equal((await game.state()).mode, '')

  // The county stands under the place's name out here. Back in Southwark the
  // line is London's own again.
  const under = () => game.page.evaluate(() => document.getElementById('county').textContent)
  assert.equal(await under(), 'Surrey')
  await game.at(points[0][0] + 14, points[0][1], 90)
  await game.steps(4)
  assert.equal(await under(), 'London')

  // Horses, beasts and dogs are looked for where they stand, not at the height
  // they would have on level ground at zero. The road by Islington is busy.
  await game.at(567, -305, 90)
  await game.seconds(8)
  const astray = await game.page.evaluate(async () => {
    const { G } = await import('/src/game/session.js'), out = G.town.things()
    const beasts = out.filter((q) => q.beast && q.body && !q.afloat && !q.aloft).map((q) => ({ name: q.thing?.name, up: q.y - G.place.groundAt(q.x, q.z), ground: G.place.groundAt(q.x, q.z) }))
    return { n: beasts.length, high: Math.max(...beasts.map((q) => Math.abs(q.ground))), wrong: beasts.filter((q) => q.up < 0 || q.up > 2.4) }
  })
  console.log('beasts', astray.n, 'on ground up to', astray.high.toFixed(2), 'from zero')
  assert(astray.n > 0, 'no beasts on the road by Islington')
  assert.deepEqual(astray.wrong, [], 'beasts looked for away from where they stand')

  // A fence can be jumped. Take one that stands clear of hedge and trees.
  const g = growth(-1250, -350, -750, 150)
  const clear = (f) => ![...g.trees, ...g.hedges].some((q) => Math.hypot(q.x - f.x, q.z - f.z) < 5)
  const fence = g.fences.filter(clear)[0]
  assert(fence, 'no fence near Newington')
  const nx = Math.cos(fence.turn), nz = -Math.sin(fence.turn)
  await ready(fence.x, fence.z)
  const heading = (Math.atan2(-nx, nz) * 180) / Math.PI
  await game.at(fence.x + 4 * nx, fence.z + 4 * nz, heading)
  await game.hold('w', 2)
  const side = (s) => (s.p[0] - fence.x) * nx + (s.p[2] - fence.z) * nz
  assert(side(await game.state()) > 0, 'he walked through a fence')
  await game.at(fence.x + 5 * nx, fence.z + 5 * nz, heading)
  const keys = game.page.keyboard
  await keys.down('Shift')
  await keys.down('w')
  for (let i = 0; i < 90 && side(await game.state()) > 1.7; i++) await game.steps(1)
  await keys.down('Space')
  await game.steps(3)
  await keys.up('Space')
  await game.seconds(1.4)
  await keys.up('w')
  await keys.up('Shift')
  const over = await view('fence')
  assert(side(over) < -0.4, `he did not clear the fence (${side(over).toFixed(2)})`)

  // The place is kept.
  await game.at(-1010, -330, 200)
  await ready(-1010, -330)
  await game.hold('w', 1)
  await game.seconds(4)
  const left = await game.state()
  // A plain start goes where the save says he was.
  const url = new URL(game.page.url())
  url.searchParams.delete('place')
  await game.page.goto(url.href)
  await game.settle()
  const back = await view('again')
  assert(Math.hypot(back.p[0] - left.p[0], back.p[2] - left.p[2]) < 1.5, 'the place was lost over a reload')
  assert((await lift(back)) < 0.1)

  // Far out, among villages with no history, the ground still holds.
  await game.at(-9000, 7200, 40)
  await ready(-9000, 7200)
  await game.hold(['Shift', 'w'], 3)
  const far = await view('far')
  assert((await lift(far)) < 0.1 && Math.hypot(far.p[0] + 9000, far.p[2] - 7200) > 6)

  // Out of London by water.
  await game.at(midstream, westWater + 12, 0)
  await ready(midstream, westWater)
  await game.hold(['Shift', 'w'], 12)
  const swim = await view('upstream')
  assert(swim.swimming && swim.p[2] < westWater - 6, `the river stops him at ${swim.p[2].toFixed(1)}`)
  assert.deepEqual(game.errors, [])
} finally {
  await game.close()
}
