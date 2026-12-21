// The layers of the surveyed streets on the hand-built heart of the City
// (src/london/heart.js): back premises stand behind its houses, the yards
// are turfed and furnished and undergrowth grows there; and nothing the
// layers build stands on ground where a body may be, by the place's own
// rule. Will is taken to four spots in the heart, since the yards and the
// undergrowth are built a square at a time as he comes near.
import assert from 'node:assert/strict'
import { start } from '../kit.mjs'

const game = await start({ hmr: false, size: [900, 550] })
const { page } = game
try {
  await game.open('city')
  const plan = await page.evaluate(async () => {
    const { quarterOf } = await import('/src/london/city.js')
    const { inHeart } = await import('/src/london/heart.js')
    const q = quarterOf('city'), h = q.heart, layer = q.layer('outbuildings')
    const items = layer.items.filter((it) => inHeart(it.x, it.z))
    const kinds = {}
    const wrong = []
    for (const it of items) {
      kinds[it.kind] = (kinds[it.kind] || 0) + 1
      // No solid part of it on the heart's streets, and its middle in no house.
      for (const s of it.solids) {
        const c = Math.cos(s.a), n = Math.sin(s.a)
        for (let u = -s.w / 2; u <= s.w / 2 + 1e-6; u += Math.max(0.2, s.w / Math.ceil(s.w / 0.5)))
          for (let v = -s.d / 2; v <= s.d / 2 + 1e-6; v += Math.max(0.2, s.d / Math.ceil(s.d / 0.5)))
            if (h.street(s.x + c * u + n * v, s.z - n * u + c * v, 0.3)) wrong.push(['street', it.kind, +it.x.toFixed(1), +it.z.toFixed(1)])
      }
      if (h.obstruction(it.x, it.z, 0)) wrong.push(['house', it.kind, +it.x.toFixed(1), +it.z.toFixed(1)])
    }
    return { ready: h.ready, lots: h.lots.length, count: items.length, kinds, wrong: wrong.slice(0, 8), wrongs: wrong.length }
  })
  console.log('heart:', plan.lots, 'lots,', plan.count, 'back premises', JSON.stringify(plan.kinds))
  assert(plan.ready, 'the place has told the quarter where its streets are')
  assert(plan.lots > 400, `the heart's houses are known as lots (${plan.lots})`)
  assert(plan.count > 150, `back premises stand behind them (${plan.count})`)
  for (const kind of ['wing', 'outshut', 'gallery', 'rents', 'kitchen']) assert(plan.kinds[kind] > 0, `some of kind ${kind}`)
  for (const kind of ['barn', 'cowhouse', 'sty', 'hovel']) assert(!plan.kinds[kind], `no ${kind} within the wall`)
  assert.equal(plan.wrongs, 0, `none on a street or in a house: ${JSON.stringify(plan.wrong)}`)

  let turfed = 0
  for (const [name, x, z, most] of [
    ['Paul’s Cross churchyard', 5, -105, 250],
    ['north of the nave', 20, -168, 400],
    ['the south churchyard', -62, -100, 150],
    ['Thames Street', -237.5, -190, 150],
  ]) {
    await game.at(x, z, 0, 0.1)
    await game.steps(480)
    const found = await page.evaluate(async () => {
      const { G } = await import('/src/game/session.js')
      const { scene } = await import('/src/game/stage.js')
      const { quarterOf } = await import('/src/london/city.js')
      const { inHeart } = await import('/src/london/heart.js')
      const q = quarterOf('city'), h = q.heart
      const built = ['outbuildings', 'yards'].map((n) => q.layer(n))
      const wx = G.p.x, wz = G.p.z
      // Every square metre a body may stand on within 60 m of Will.
      let walkable = 0
      const blocked = []
      for (let x = Math.floor(wx) - 60 + 0.5; x < wx + 60; x++)
        for (let z = Math.floor(wz) - 60 + 0.5; z < wz + 60; z++) {
          if (!inHeart(x, z) || !h.street(x, z, 0)) continue
          walkable++
          for (const l of built) if (l.blocked(x, z, 0.2)) blocked.push([l.name, x, z])
        }
      let mesh = null, turf = 0
      scene.traverse((o) => {
        if (o.isMesh && o.name === 'Undergrowth' && o.parent?.parent?.name === 'City and suburbs') mesh = o
        if (o.isMesh && o.name === 'Yard turf') {
          o.geometry.computeBoundingBox()
          const b = o.geometry.boundingBox
          if (inHeart((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2)) turf++
        }
      })
      const g = mesh.geometry, rest = g.attributes.rest.array, index = g.index.array
      const roots = new Map()
      for (let i = 0; i < g.drawRange.count; i++) {
        const v = index[i], x = rest[4 * v], z = rest[4 * v + 2]
        if (inHeart(x, z)) roots.set(Math.round(x * 20) * 100000 + Math.round(z * 20), [x, z])
      }
      let paved = 0, housed = 0
      for (const [x, z] of roots.values()) {
        if (h.footing(x, z) === 'stone') paved++
        if (h.obstruction(x, z, -0.1)) housed++
      }
      return { walkable, blocked: blocked.slice(0, 6), blockeds: blocked.length, roots: roots.size, paved, housed, turf }
    })
    console.log(`${name}: ${found.walkable} m² to walk on, ${found.roots} roots in the heart, ${found.turf} turfed yards`)
    assert(found.walkable > 300, `${name}: ground to walk on (${found.walkable})`)
    assert.equal(found.blockeds, 0, `${name}: no layer builds where a body may stand: ${JSON.stringify(found.blocked)}`)
    assert(found.roots > most, `${name}: undergrowth in the heart (${found.roots})`)
    assert.equal(found.paved, 0, `${name}: none of it on paving`)
    assert.equal(found.housed, 0, `${name}: none of it in a house`)
    turfed += found.turf
  }
  assert(turfed > 2, `yards in the heart are turfed (${turfed})`)
  console.log('heart: the layers build there, and never where a body may stand')
} finally {
  await game.close()
}
