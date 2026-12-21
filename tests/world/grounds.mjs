// The grounds layer (src/london/grounds.js): every site and every solid piece
// stands on open ground inside its quarter, clear of houses, monuments, trees
// and other streets; spots are pushed when the layer is made; and sites load
// and unload as Will comes and goes. Geometry is stubbed, so this runs in Node.
import assert from 'node:assert/strict'
import { quarter } from '../../src/london/plots.js'
import { grounds } from '../../src/london/grounds.js'
import { ground } from '../../src/london/grounds/find.js'
import { fall } from '../../src/south/plan.js'
import { frame } from '../../src/world/thames.js'

const { cos, sin, hypot } = Math

// The Smithfield pens, rail, trough and pond, as city.js adds them to solid().
const fences = []
{
  const pen = 3.4, x0 = 214, z0 = -326
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 9; i++) fences.push([x0 + i * pen, x0 + (i + 1) * pen, z0 + row * (2 * pen + 3), z0 + row * (2 * pen + 3) + 2 * pen])
  fences.push([196, 210, -309, -307], [203, 204, -318, -315], [194.6, 200.4, -322.5, -314.5])
}

for (const id of ['city', 'bank']) {
  const bank = id === 'bank'
  const plan = quarter(id)
  const solid = (x, z, r = 0.28) => !!plan.obstruction(x, z, r) || (!bank && fences.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r))
  const context = {
    id, bank, plan, solid, spots: [],
    height: bank ? () => frame.y : fall,
    toPlace: (x, z) => [x, z], fromPlace: (x, z) => [x, z], turn: 0, lift: 0,
  }
  const made = [], dropped = []
  const make = (s) => (made.push(s.id), {})
  make.drop = (s) => dropped.push(s.id)
  const layer = grounds(context, { make })
  const g = ground(context)
  const sites = layer.sites

  assert(sites.length >= (bank ? 5 : 35), id + ': too few sites, ' + sites.length)
  assert.equal(new Set(sites.map((s) => s.id)).size, sites.length, id + ': site ids repeat')

  // Spots are pushed at make time, each with an honest radius and its site.
  const spots = context.spots
  assert(spots.length >= sites.length, id + ': spots missing')
  for (const p of spots) {
    assert(Number.isFinite(p.x) && Number.isFinite(p.z), id + ': spot without a place ' + p.kind)
    assert(p.r > 0 && p.r < 40, id + ': spot radius ' + p.r + ' at ' + p.site)
    assert(sites.some((s) => s.id === p.site), id + ': spot for an unknown site ' + p.site)
  }
  const kinds = new Set(spots.map((p) => p.kind))
  for (const k of bank ? ['market', 'churchyard', 'laystall', 'innyard'] : ['linen', 'tenters', 'butts', 'market', 'churchyard', 'innyard', 'laystall', 'conduit'])
    assert(kinds.has(k), id + ': no ' + k + ' spot')
  for (const p of spots.filter((p) => p.kind === 'market')) assert(p.goods?.length, id + ': a market spot without goods')

  // Each solid piece: inside the quarter, clear of houses, monuments and
  // trees, and off the cartways (an inn's own yard lane excepted).
  const yard = (x, z) => /yard/i.test(plan.street(x, z, 0)?.name || '')
  for (const s of sites) {
    assert(g.inside(s.x, s.z, 0), id + ': ' + s.id + ' lies outside the quarter')
    for (const q of s.solid) {
      for (const [u, v] of [[0, 0], [q.w / 2 - 0.1, 0], [-q.w / 2 + 0.1, 0], [0, q.d / 2 - 0.1], [0, -q.d / 2 + 0.1]]) {
        const x = q.x + u * cos(q.a) + v * sin(q.a), z = q.z - u * sin(q.a) + v * cos(q.a)
        const where = id + ': ' + s.id + ' at ' + x.toFixed(1) + ',' + z.toFixed(1)
        assert(g.inside(x, z, 0), where + ' is outside the quarter')
        assert(!solid(x, z, 0), where + ' stands in a house or monument')
        assert(!g.kept(x, z), where + ' stands in a hand-built district')
        if (s.kind !== 'innyard' && s.kind !== 'ditch') assert(!plan.street(x, z, 0) || yard(x, z), where + ' stands in a street')
      }
    }
  }
  // Will's way is still open at the heart of each site that he can enter.
  for (const s of sites.filter((s) => s.kind === 'churchyard' || s.kind === 'innyard'))
    assert(!layer.blocked(s.x, s.z, 0.3) || s.spread, id + ': ' + s.id + ' is blocked at its middle')

  // Ways in stay open to Will (radius 0.28): each walled yard's gate, each
  // inn's passage from the street, the standing before each stall, and
  // every plank bridge over the ditch.
  const clearLine = (x0, z0, x1, z1, what) => {
    const n = Math.ceil(hypot(x1 - x0, z1 - z0) / 0.25)
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n
      assert(!layer.blocked(x, z, 0.28), id + ': ' + what + ' is blocked at ' + x.toFixed(1) + ',' + z.toFixed(1))
    }
  }
  const local = (s, u, v) => [s.x + u * cos(s.a) + v * sin(s.a), s.z - u * sin(s.a) + v * cos(s.a)]
  for (const s of sites) {
    if (s.door) clearLine(...local(s, 0, s.d / 2 + 1.5), ...local(s, 0, s.d / 2 - 1.5), s.id + ' gate')
    for (const y of s.yards || [s]) {
      if (y.kind !== 'innyard' || !y.gateRoad) continue
      const [gx, gz] = y.gateRoad.points[0]
      clearLine(gx, gz, y.x, y.z, y.id + ' passage')
    }
  }
  for (const p of spots.filter((p) => p.kind === 'market')) assert(!layer.blocked(p.x, p.z, 0.28), id + ': the standing before a stall at ' + p.market + ' is blocked')
  // The camera stops at a stall's cloth: a point just under the middle of
  // the canopy screens, a point 2 m in front of the stall at head height
  // does not. Likewise inside an inn gallery.
  let covered = 0
  for (const s of sites.filter((s) => s.kind === 'market'))
    for (const p of s.stalls.filter((p) => p.cover)) {
      const y = context.height(p.x, p.z)
      assert(layer.screens(p.x, y + 2.1, p.z), id + ': under a stall cloth at ' + s.name + ' does not screen')
      const fx = p.x + sin(p.a) * 3.2, fz = p.z + cos(p.a) * 3.2
      if (!plan.obstruction(fx, fz, 0.3) && !sites.some((t) => t.stalls?.some((q) => q !== p && hypot(q.x - fx, q.z - fz) < 2.6) || (t.kind !== 'market' && !t.spread && hypot(t.x - fx, t.z - fz) < t.reach))) {
        assert(!layer.screens(fx, context.height(fx, fz) + 1.7, fz), id + ': 2 m before a stall at ' + s.name + ' screens')
        covered++
      }
    }
  assert(covered > (bank ? 2 : 20), id + ': too few covered stalls checked')
  for (const s of sites.flatMap((s) => s.yards || [s]).filter((s) => s.kind === 'innyard')) {
    const x = s.x + cos(s.a) * (s.w / 2 - 0.8), z = s.z - sin(s.a) * (s.w / 2 - 0.8)
    assert(layer.screens(x, context.height(x, z) + 4, z), id + ': inside the gallery at ' + s.name + ' does not screen')
    assert(!layer.screens(s.x, context.height(s.x, s.z) + 1.7, s.z), id + ': the middle of ' + s.name + ' screens')
  }
  const ditch = sites.find((s) => s.kind === 'ditch')
  for (const p of ditch?.pieces.filter((p) => p.bridge) || []) clearLine(p.x - cos(p.a) * 2.4, p.z + sin(p.a) * 2.4, p.x + cos(p.a) * 2.4, p.z - sin(p.a) * 2.4, 'a ditch bridge')

  // Loading follows Will.
  const first = sites[0]
  layer.update({ x: first.x, z: first.z }, true)
  const near = layer.standing()
  assert(near.includes(first.id), id + ': the site under Will did not load')
  for (const sid of near) {
    const s = sites.find((t) => t.id === sid)
    assert(hypot(s.x - first.x, s.z - first.z) - s.reach <= s.range, id + ': ' + sid + ' loaded from too far')
  }
  layer.update({ x: first.x + 5000, z: first.z + 5000 }, false)
  assert.equal(layer.standing().length, 0, id + ': sites did not unload')
  assert(dropped.includes(first.id), id + ': ' + first.id + ' was not dropped')
  // Walking in gradually starts one site at a time.
  layer.update({ x: first.x, z: first.z }, false)
  assert(layer.standing().length >= 1, id + ': no site started on a gradual approach')
  layer.dispose()
  console.log(id + ': ' + sites.length + ' sites, ' + spots.length + ' spots, ' + sites.reduce((n, s) => n + s.solid.length, 0) + ' solid pieces')
}
console.log('grounds ok')
