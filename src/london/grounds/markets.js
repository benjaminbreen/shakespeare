// Market standings on the open ground beside the market streets. Each
// market is a cluster of stalls set in the gaps between the houses nearest
// its historic place, each facing the nearest street. See notes/grounds.md.
import { pewterPot } from '../../places/silver.js'
import { cart } from '../../places/goods.js'
import { mark, fronted } from '../../things/labels.js'
import { stocks } from '../../things/stocks.js'
import { stock, every, dealing } from '../../things/stock.js'
import { turnips } from '../../places/produce.js'
import { marketFish, skate } from '../../places/victuals/fish.js'
import { choppingBlock } from '../../places/victuals/flesh.js'
import * as fare from '../../places/market-fare.js'
import * as ware from '../../things/fine/grocery.js'
import { of } from '../../things/fine/details.js'
import { path } from '../../places/shapes.js'
import { colour, note, patch, trestle, penthouse, basket, tub, shade, sides, post } from './kit.js'

const { sin, cos, PI, floor, hypot, atan2, abs, sqrt } = Math

const notes = {
  flesh: note('Market', 'A butcher’s standing', 'Joints, quarters and flitches hung from the rail and lay on the board. The Eastcheap butchers and the Shambles in Newgate Street served the City; the Caveat of 1598 shows country butchers standing in the markets too. Flesh was not to be sold on fish days.'),
  cook: note('Market', 'A cook’s standing', 'Eastcheap was the street of cooks, who sold meat ready roasted and baked in pies. Stow remembers the cry of hot ribs of beef and the pewter pots of ale there.'),
  meal: note('Market', 'Meal and corn', 'Corn and meal were sold by the bushel, struck level with a strickle. Hugh Alley’s Caveat of 1598 complains of forestallers who bought up the corn before it reached market.'),
  herbs: note('Market', 'Herbs and roots', 'Gardeners from round the City brought coleworts, roots and herbs in to market. In October: cabbages, turnips, carrots, onions, leeks and the last salad herbs.'),
  poultry: note('Market', 'Poultry', 'Capons, hens, geese and rabbits, brought in by country women and poulterers. Leadenhall was the place for poultry brought from the country.'),
  dairy: note('Market', 'Butter, cheese and eggs', 'Country people sold butter, cheese and eggs at Leadenhall and in the street markets. Butter was salted and sold in pots or by the pound.'),
  leather: note('Market', 'Hides and leather', 'Leadenhall market sold leather; tanners and curriers brought their hides there on market days.'),
  wool: note('Market', 'Wool', 'Wool and woollen cloth were sold at Leadenhall, which also held the City’s store of corn.'),
  fish: note('Market', 'A fishmonger’s board', 'Fish landed at Billingsgate was sold from baskets and boards on the quay and in the street. Friday, Saturday and Lent were fish days by law, and Wednesday too by the statute of 1563.'),
  salt: note('Market', 'Salt', 'Bay salt came by sea from France and was landed at Billingsgate with the fish.'),
  oranges: note('Market', 'Oranges', 'Seville oranges came in by sea in the autumn and winter and were sold at Billingsgate and in the streets.'),
  onions: note('Market', 'Onions', 'Onions came in by boat from Flanders as well as from the country, and were sold by the rope.'),
  hay: note('Market', 'Hay', 'Hay for the City’s horses was sold in Smithfield and in the streets by the load.'),
  farrier: note('Trade', 'A farrier’s standing', 'At the horse fair a farrier shod horses where they stood, with a small hearth, an anvil on a stump and a box of shoes and nails.'),
  scales: note('Market', 'The beam', 'A great balance hung from a tripod or a post. Weights were tried by the City’s officers.'),
  stocks: note('Justice', 'The stocks', 'Every ward kept stocks. Stow mentions the cage, stocks and pillory standing by the Tun on Cornhill, a few steps from Leadenhall.'),
  pillory: note('Justice', 'The pillory', 'Bakers of light bread, cheats with false weights and sellers of bad meat or fish were stood in the pillory, sometimes with their wares burnt beneath them.'),
  cage: note('Justice', 'The cage', 'A timber lock-up for night-walkers and vagrants until they could be brought before an alderman.'),
  pump: note('Water', 'A pump', 'A bored elm trunk with a leather valve inside, worked by a handle. Several of the City’s old wells had lately been fitted with pumps.'),
  standing: note('Market', 'A market standing', 'Country people paid the City for a standing in the market, and were to sell only in the market hours and in their place.'),
}

// What each market sells, with the share of standings.
export const markets = {
  city: [
    { id: 'eastcheap', name: 'Eastcheap', at: [-150, 48], r: 26, n: 12, goods: [['flesh', 6], ['cook', 3], ['herbs', 1]] },
    { id: 'gracechurch', name: 'Gracechurch Street', at: [-130, 95], r: 26, n: 9, goods: [['meal', 5], ['herbs', 3], ['poultry', 1]] },
    { id: 'leadenhall', name: 'Leadenhall', at: [-28, 180], r: 30, n: 12, goods: [['poultry', 4], ['dairy', 3], ['leather', 2], ['wool', 2]], justice: true },
    { id: 'newgate', name: 'Newgate market', at: [75, -228], r: 34, n: 12, goods: [['meal', 5], ['flesh', 4], ['herbs', 2]] },
    { id: 'shambles', name: 'St Nicholas Shambles', at: [58, -150], r: 26, n: 7, goods: [['flesh', 1]] },
    { id: 'billingsgate', name: 'Billingsgate', at: [-238, 88], r: 24, n: 10, goods: [['fish', 6], ['salt', 1], ['oranges', 2], ['onions', 2]] },
    { id: 'smithfield', name: 'Smithfield horse fair', at: [292, -350], r: 30, n: 8, goods: [['hay', 3], ['farrier', 2], ['meal', 1]] },
  ],
  bank: [
    { id: 'borough', name: 'Southwark market', at: null, road: 'Long Southwark', r: 34, n: 10, goods: [['herbs', 3], ['meal', 2], ['poultry', 2], ['flesh', 2], ['dairy', 1]] },
  ],
}

// --- Planning -------------------------------------------------------------

function nearestRoad(plan, x, z, reach = 30) {
  let best = null, dist = Infinity
  for (const road of plan.roads) {
    const p = road.points
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i]
      const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz
      if (!len2) continue
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2))
      const px = ax + dx * t, pz = az + dz * t
      const d = hypot(x - px, z - pz) - road.width / 2
      if (d < dist) { dist = d; best = { x: px, z: pz, road, d } }
    }
  }
  return best && best.d < reach ? best : null
}

export function plan(g, add, context, list) {
  for (const m of list) {
    let [cx, cz] = m.at || []
    if (!m.at) {
      const road = context.plan.roads.find((q) => q.name === m.road)
      // The market stood at the south end of the street, at St Margaret's.
      const p = road.points[Math.floor(road.points.length * 0.55)]
      cx = p[0]; cz = p[1]
    }
    const roads = context.plan.roads.filter((q) => q.points.some(([x, z]) => hypot(x - cx, z - cz) < m.r + 120))
    const local = { ...context.plan, roads }
    // Candidate standings on a grid, nearest the middle first.
    const cand = []
    for (let i = -m.r; i <= m.r; i += 1.5)
      for (let j = -m.r; j <= m.r; j += 1.5) if (i * i + j * j <= m.r * m.r) cand.push([cx + i, cz + j])
    cand.sort((p, q) => hypot(p[0] - cx, p[1] - cz) - hypot(q[0] - cx, q[1] - cz))
    const stalls = []
    const total = m.goods.reduce((s, [, k]) => s + k, 0)
    for (const [x, z] of cand) {
      if (stalls.length >= m.n) break
      const near = nearestRoad(local, x, z, 14)
      if (!near) continue
      // Face the street: the stall's +z points at it.
      const a = atan2(near.x - x, near.z - z)
      const f = { x, z, a, w: 3.2, d: 2.8 }
      if (!g.fits(f, 0.25, 0.4)) continue
      g.take(f, 0.55)
      // Goods in proportion, the first kinds nearest the middle.
      let pick = (stalls.length * 7 + 3) % total, kind = m.goods[0][0]
      for (const [k, share] of m.goods) {
        if (pick < share) { kind = k; break }
        pick -= share
      }
      // Most stalls have a canopy, a butcher's always; carts and the
      // farrier none. Decided here so the camera knows where the cloth is.
      const cover = kind !== 'hay' && kind !== 'farrier' && (kind === 'flesh' || (stalls.length * 0.618 + abs(cx) * 0.137) % 1 < 0.7)
      stalls.push({ x, z, a, kind, road: near.road.name, cover })
    }
    if (!stalls.length) continue
    const mx = stalls.reduce((s, p) => s + p.x, 0) / stalls.length, mz = stalls.reduce((s, p) => s + p.z, 0) / stalls.length
    let spread = 0
    for (const p of stalls) spread = Math.max(spread, hypot(p.x - mx, p.z - mz) + 2)
    const extras = []
    if (m.justice) {
      for (const kind of ['stocks', 'pillory', 'cage']) {
        const f = g.seek({ x: cx, z: cz, a: 0, w: kind === 'cage' ? 3.4 : 2.6, d: kind === 'cage' ? 3.4 : 2 }, { reach: m.r, step: 1.5 })
        if (f) { g.take(f, 0.6); extras.push({ ...f, kind }) }
      }
    }
    const pump = g.seek({ x: cx, z: cz, a: 0, w: 1.6, d: 1.8 }, { reach: m.r, step: 1.5, turns: [0] })
    if (pump) { g.take(pump, 0.6); extras.push({ ...pump, kind: 'pump' }) }
    for (const p of [...stalls, ...extras]) spread = Math.max(spread, hypot(p.x - mx, p.z - mz) + 2)
    add({
      id: 'market-' + m.id, name: m.name, kind: 'market', x: mx, z: mz, a: 0, w: 2 * spread, d: 2 * spread,
      range: 150, stalls, extras, build: market,
      solid: [
        ...stalls.map((p) => ({ x: p.x, z: p.z, a: p.a, w: 2.7, d: 1.3, off: [0, -0.45] })),
        ...extras.map((p) => ({ x: p.x, z: p.z, a: p.a, w: p.w * 0.85, d: p.d * 0.85 })),
      ],
      cover: [
        ...stalls.filter((p) => p.cover).map((p) => ({ x: p.x, z: p.z, a: p.a, w: 3.2, d: 2.3, top: 2.8 })),
        ...extras.filter((p) => p.kind === 'cage').map((p) => ({ x: p.x, z: p.z, a: p.a, w: p.w, d: p.d, top: 3.4 })),
      ],
      spots: [
        ...stalls.map((p) => ({ kind: 'market', goods: p.kind, market: m.name, x: p.x + sin(p.a) * 1.1, z: p.z + cos(p.a) * 1.1, a: p.a + PI, r: 1.6 })),
        ...extras.filter((p) => p.kind === 'pump').map((p) => ({ kind: 'conduit', pump: true, x: p.x, z: p.z, a: 0, r: 1.2 })),
      ],
    })
  }
}

// --- Building -------------------------------------------------------------

function* market(S, r) {
  const { s } = S
  for (const p of s.stalls) {
    const u = p.x - s.x, v = p.z - s.z
    // Trampled straw and refuse before each standing.
    const c = cos(p.a), n = sin(p.a)
    for (let k = 0; k < 8; k++) {
      const x = u + n * 1.3 + (r() - 0.5) * 3, z = v + c * 1.3 + (r() - 0.5) * 3
      S.b.box(x, S.y(x, z) + 0.03, z, 0.4, 0.015, 0.05, r() < 0.6 ? colour.straw : 0x6f8a3c, [0, r() * 3, 0], 'straw')
    }
    stall(S, u, v, p.a, p.kind, r, p.cover)
    yield
  }
  for (const e of s.extras) {
    const u = e.x - s.x, v = e.z - s.z
    if (e.kind === 'stocks') wardStocks(S, u, v, e.a)
    if (e.kind === 'pillory') pillory(S, u, v, e.a, r)
    if (e.kind === 'cage') cage(S, u, v, e.a, r)
    if (e.kind === 'pump') pump(S, u, v, e.a, r)
  }
}

// Canvas and old sailcloth, some dyed or tanned against the weather.
const cloths = [0xc9b48c, 0xa88f68, 0x8e4f3a, 0x7d6a48, 0xd2c09a, 0x6f5a3e, 0x9a6a3a, 0x5e6a4a]
function stall(S, u, v, a, kind, r, cover) {
  const b = S.b
  if (kind === 'hay') {
    const y = S.y(u, v)
    b.local(u, y, v, a + PI / 2, () => cart(b, floor(r() * 1e6), true))
    S.mark(u, y + 1, v, 1.4, notes.hay)
    return
  }
  if (kind === 'farrier') return farrier(S, u, v, a, r)
  const top = trestle(S, u, v - 0, a, 2.4, 0.85, 0.8)
  // Canopies differ: canvas new and old, slack or tight, boards, or none.
  const k = r()
  if (cover) {
    const board = kind === 'flesh' ? r() < 0.5 : k < 0.15
    const hi = 2.25 + r() * 0.3, lo = hi - 0.25 - r() * 0.35
    penthouse(S, u, v, a, 2.7 + r() * 0.3, 1.7 + r() * 0.3, board ? shade(0x7a6650, 0.85 + 0.3 * r()) : cloths[floor(r() * cloths.length)], hi, lo, {
      skin: board ? 'wood' : 'cloth', sag: 0.03 + r() * 0.22, lean: (r() - 0.5) * 0.05,
      patch: !board && r() < 0.35 ? cloths[floor(r() * cloths.length)] : null, valance: r() < 0.6,
    })
  }
  const y = S.y(u, v)
  b.local(u, y, v, a, () => {
    const T = top - y
    const G = { b, r, T }
    const goods = { flesh, cook, meal, herbs, poultry, dairy, leather, wool, fish: fishBoard, salt, oranges, onions }[kind]
    dealing({ trade: 'market', wealth: 0.4 }, () => goods?.(G))
    S.mark(0, T + 0.3, 0, 1.4, notes[kind])
  })
}

// Goods lie on the board (y = T) in the stall's own axes, front at +z.
// Each stall keeps under about 1,200 triangles: small round things are
// twenty-sided ovals, and only the larger pieces get rounder balls.

// A bird hung by its feet from y: feet, body, the neck and head hanging.
// Plucked birds show pale skin; the rest keep their feathers.
const bird = every((b, x, y, z, r, goose) => (goose ? 'goose' : 'fowl'), (b, x, y, z, r, goose = false) => {
  const plucked = r() < 0.6
  const skin = plucked ? shade(0xe8c9a2, 0.9 + 0.15 * r()) : [0xeeeae0, 0x8a5a32, 0x6b4a30, 0xcfc4b0][floor(r() * 4)]
  fare.hungBird(b, x, y - 0.045, z, skin, goose, plucked, (r() - 0.5) * 0.5)
})

// A sack tied at the mouth, or rolled down and open to show what is in it.
const sack = every((b, x, z, h, tint, r, fill, kind) => kind || 'sack', (b, x, z, h, tint, r, fill = null) => {
  const w = 0.24 + r() * 0.04
  fare.fullSack(b, x, z, w, h, tint, r() * 6, fill, colour.hemp)
})

// A round cob or a long loaf, the crust darker on top.
const loaf = every('loaf', (b, x, y, z, r, long = false) => {
  const k = 0.85 + 0.25 * r()
  fare.bread(b, x, y, z, long ? (r() - 0.5) * 0.5 : x * 23, k, long)
})

// A small coopered keg, bellied, with two hoops.
const keg = every((b, x, y, z, h) => (y ? 'buttertub' : 'keg'), (b, x, y, z, h = 0.3, tint = 0x8a6a45) => {
  const w = h * 0.42
  b.cyl(x, y + h * 0.25, z, w, w * 0.86, h * 0.5, tint, 8, null, 'wood')
  b.cyl(x, y + h * 0.75, z, w * 0.86, w, h * 0.5, tint, 8, null, 'wood')
  if (!b.near) for (const k of [0.15, 0.85]) b.cyl(x, y + h * k, z, w * 0.95, w * 0.95, 0.025, colour.iron, 8)
  else kegWork(b, x, y, z, h, w, tint)
})
// Split hoops, a head with a mark and a bung; or for butter, the head out and
// the butter showing under a cloth.
function kegWork(b, x, y, z, h, w, tint) {
  const n = b.near, butter = n.kind === 'buttertub'
  ware.casking(b, x, y, z, h, (v) => w * (1 - 0.14 * abs(2 * v - 1)) + 0.002, tint, { iron: ware.chance(x, z) < 0.3, hoops: [0.1, 0.22, 0.78, 0.9], staves: 17, head: !butter, brand: 0.75 })
  if (!butter) {
    of(b, 'wood', () => b.cyl(x, y + h * 0.5, z + w, 0.016, 0.019, 0.026, 0x6a4a2c, 14, [PI / 2, 0, 0]))
    n.tell('A wooden bung is driven into the fullest part of the side.')
    return
  }
  const top = (q) => y + h + 0.004 + 0.03 * (1 - q * q)
  const L = ware.lot()
  L.put(ware.ball(() => 1, 24, 8), x, y + h, z, w * 1.6, 0.07, w * 1.6, null, 0xe6c866, (a, u, c) => 1 + 0.04 * sin(a * 40 + c * 9))
  // Strokes left by the knife that last took from it.
  for (let i = 0; i < 4; i++) L.line(path(8, (t) => { const X = -w * 0.55 + w * 1.1 * t, Z = (i - 1.5) * w * 0.28; return [x + X, top(Math.hypot(X, Z) / (w * 0.8)) + 0.002, z + Z + 0.01 * sin(t * 5 + i)] }), 0.0024, i % 2 ? 0xc9a648 : 0xf2dc8a, 4)
  L.draw(b, 'wax')
  ware.spill(b, 'baysalt', x, y + h + 0.026, z, w * 0.5, 14, 0.4)
  of(b, 'linen', () => {
    for (let i = 0; i < 6; i++) {
      const a = -2.4 + i * 0.22, c = a + 0.22, p = (t, q, v) => [x + sin(t) * q, y + h + v, z + cos(t) * q]
      b.face(p(a, w * 0.75, 0.016), p(c, w * 0.75, 0.016), p(c, w * 0.9, 0.017), p(a, w * 0.9, 0.017), 0xd8cfb4, 'base')
      b.face(p(a, w * 0.9, 0.017), p(c, w * 0.9, 0.017), p(c, w * 1.04, -0.05 - 0.01 * sin(i)), p(a, w * 1.04, -0.05 - 0.01 * sin(i + 1)), 0xcfc6aa, 'base')
    }
  })
  n.tell('Salt butter, with the marks of the knife in it and a cloth turned back.')
}

// Eggs bedded in straw in a flat basket.
const eggs = every('eggs', (b, x, y, z, r, n = 9) => {
  fare.eggsInStraw(b, x, y, z, Array.from({ length: n }, () => (r() < 0.5 ? 0xf2dfbc : 0xd9b48a)))
})

// A fish laid on its side.
const oneFish = every('fish', (b, x, y, z, a, len, tint) => marketFish(b, x, y + 0.025, z, a, len, tint))

// A beam scale hung from a post, with a set of weights on the board.
const scale = every('scales', (b, x, z, T) => {
  b.rod([x, 0, z], [x, 1.95, z], 0.05, colour.oakGrey, 6)
  b.rod([x, 1.9, z], [x + 0.35, 1.9, z], 0.03, colour.oakGrey, 4)
  b.rod([x + 0.05, 1.8, z], [x + 0.65, 1.8, z], 0.015, colour.iron, 4)
  for (const k of [0.05, 0.65]) {
    for (const d of [-0.08, 0.08]) b.rod([x + k, 1.8, z], [x + k + d, 1.45, z], 0.004, colour.hemp, 3)
    b.cyl(x + k, 1.44, z, 0.13, 0.1, 0.035, 0x9a7a40, 8)
  }
  b.cyl(x + 0.65, 1.48, z, 0.05, 0.05, 0.05, 0x5a5048, 6)
  for (const [i, w] of [0.06, 0.05, 0.04, 0.03].entries()) b.cyl(x - 0.25 + i * 0.12, T + w * 0.6, z + 0.4, w, w, w * 1.2, 0x9a7a40, 6)
})

// A butcher's block on three legs, a cleaver stood in it.
const block = every('chopping', choppingBlock)

function flesh({ b, r, T }) {
  // A rail on the back poles with hooks and hanging meat.
  b.beam([-1.3, 1.95, -0.85], [1.3, 1.95, -0.85], 0.08, 0.08, colour.oakGrey)
  for (let x = -1.1; x <= 1.1; x += 0.55) {
    b.rod([x, 1.95, -0.85], [x, 1.78, -0.85], 0.01, colour.iron, 3)
    const k = r()
    stock(b, k < 0.4 ? 'beef' : k < 0.7 ? 'bacon' : 'joint', () => {
      if (k < 0.4) {
        // A quarter of beef, hung by the hock.
        const k = 0.88 + 0.24 * r()
        fare.sideOfBeef(b, x, 1.745, -0.85, { k, turn: (r() - 0.5) * 0.7 })
        r()
      } else if (k < 0.7) {
        // A flitch of bacon, smoked.
        fare.baconFlitch(b, x, 1.74, -0.85, { k: 0.9 + 0.2 * r(), turn: 0.3 })
      } else {
        // A leg of mutton, the shank bone up.
        fare.legOfMutton(b, x, 1.79, -0.85, { k: 0.9 + 0.2 * r(), turn: -0.3 })
      }
    })
  }
  // Joints on the board with a knife, the block, an offal tub below.
  for (let i = 0; i < 4; i++) stock(b, 'joint', () => {
    // A leg laid on the board, turned about its middle.
    const z = 0.05 + (r() - 0.5) * 0.3, k = 0.85 + 0.3 * r(), a = 0.5 + r() * 2.1
    const x = -0.9 + i * 0.45, far = 0.21
    fare.legOfMutton(b, x + sin(a) * far, T + 0.072, z + cos(a) * far, { size: 0.78, k, turn: [PI / 2, a, 0] })
  })
  b.box(0.75, T + 0.01, 0.25, 0.03, 0.01, 0.26, 0xa0a4a4, [0, 0.5, 0], 'base')
  block(b, 1.6, 0.35)
  b.cyl(-1.6, 0.23, 0.4, 0.28, 0.25, 0.46, 0x5d4c3a, 8, null, 'wood')
  // Sawdust and blood on the ground.
  for (let k = 0; k < 4; k++) b.box(-1 + r() * 2, 0.008, 0.6 + r() * 0.6, 0.3 + r() * 0.3, 0.005, 0.2 + r() * 0.2, k < 3 ? 0x9a845c : 0x4a1a14, [0, r() * 3, 0], 'base')
}
function cook({ b, r, T }) {
  // Pies in a row, a few cut, and a goose roasting over a brazier.
  for (let i = 0; i < 6; i++) {
    const x = -1 + (i % 3) * 0.55, z = -0.2 + floor(i / 3) * 0.38
    stock(b, 'pie', () => fare.pie(b, x, T, z, i * 1.9, 0.9 + 0.2 * r()))
  }
  for (let i = 0; i < 2; i++) loaf(b, 0.75 + i * 0.3, T, -0.2 + i * 0.25, r, i === 1)
  b.cyl(-1.6, 0.45, 0.4, 0.3, 0.2, 0.25, colour.iron, 8)
  for (const k of [0, 2.1, 4.2]) b.rod([-1.6 + 0.25 * cos(k), 0, 0.4 + 0.25 * sin(k)], [-1.6 + 0.15 * cos(k), 0.35, 0.4 + 0.15 * sin(k)], 0.02, colour.iron, 3)
  b.cyl(-1.6, 0.58, 0.4, 0.27, 0.27, 0.04, 0xd8642a, 8)
  for (const z of [0.05, 0.75]) b.rod([-1.6, 0.4, z], [-1.6, 1.0, z], 0.02, colour.iron, 3)
  b.rod([-1.6, 0.98, 0], [-1.6, 0.98, 0.8], 0.012, colour.iron, 3)
  stock(b, 'roastgoose', () => fare.roastGoose(b, -1.6, 0.98, 0.4))
  // Pewter pots for ale.
  for (const x of [1.25, 1.4]) stock(b, 'pewterpot', () => pewterPot(b, x, T, 0.3))
}
function meal({ b, r, T }) {
  // Sacks before the board, two tied and two open on meal and corn; the
  // board has a bushel and strickle, loaves, and the beam scale.
  const fills = [0xe9e0c8, 0xd9b45a, 0xb08a4a, 0xece7da]
  for (let i = 0; i < 4; i++) sack(b, -1.2 + i * 0.72, 0.75 + (r() - 0.5) * 0.1, 0.62 + r() * 0.12, shade(0xc4ad84, 0.9 + 0.15 * r()), r, i % 2 ? fills[i] : null)
  stock(b, 'bushel', () => {
    fare.measure(b, -0.7, T, -0.15, 0xd2a954)
    b.box(-0.7, T + 0.33, -0.15, 0.6, 0.03, 0.04, colour.ash, [0, 0.3, 0], 'wood')
  })
  for (let i = 0; i < 4; i++) loaf(b, -0.2 + (i % 2) * 0.35, T, -0.2 + floor(i / 2) * 0.3, r, i % 3 === 0)
  scale(b, 1.35, -0.5, T)
}
function herbs({ b, r, T }) {
  // Flat baskets of greens and roots, bunches tied along the front, and a
  // heap of cabbages and turnips below.
  for (let i = 0; i < 3; i++) {
    const x = -0.8 + i * 0.8
    stock(b, 'roots', () => {
      fare.basketOfRoots(b, x, T, 0, i)
      fare.rootBed(b, x, T, 0)
      // Carrots in one basket, parsnips in the next, both in the third.
      for (let k = 0; k < 6; k++) {
        const c = 0.85 + 0.3 * r()
        for (let j = 0; j < 2; j++) {
          const n = k * 2 + j, t = n * 2.4, d = 0.15 * sqrt(n / 12)
          const pale = i === 1 || (i === 2 && n % 2 === 1)
          fare.rootCrop(b, x + cos(t) * d, T + 0.205 - 0.19 * d + 0.012 * j, sin(t) * d, t + 1.1 + 0.6 * sin(n), pale, c, 1.08)
        }
      }
    })
  }
  const form = ware.herbForms[floor(r() * 4)]
  stock(b, 'herbs', () => {
    for (let x = -1.1; x <= 1.1; x += 0.22) {
      const k = 0.8 + 0.4 * r()
      fare.herbBunch(b, x, T, 0.31, (r() - 0.5) * 0.4, k, form)
    }
  }, { form })
  for (let k = 0; k < 4; k++) stock(b, 'coleworts', () => b.oval(-1.0 + k * 0.5 + r() * 0.2, 0.14, 0.75 + r() * 0.2, 0.3, 0.26, 0.3, shade(0x7f9a52, 0.85 + 0.25 * r()), [0, r(), 0]))
  stock(b, 'turnips', () => {
    for (let k = 0; k < 6; k++) {
      const x = -0.9 + r() * 1.8, z = 1.0 + r() * 0.2, a = r() * 3
      if (k % 3 === 1) fare.rootCrop(b, x, 0.035, z, a, true, 1, 1.15)
      else turnips(b, x, 0.07, z, 0.12, 0xe6dccc, a, 0.25)
    }
  })
}
function poultry({ b, r, T }) {
  b.beam([-1.3, 1.95, -0.85], [1.3, 1.95, -0.85], 0.07, 0.07, colour.oakGrey)
  for (let x = -1.05; x <= 1.1; x += 0.42) bird(b, x, 1.95, -0.85, r, r() < 0.3)
  // Two birds laid on the board, a goose with them, and eggs.
  for (let i = 0; i < 2; i++) {
    const x = -0.9 + i * 0.45, c = shade(0xe2bd92, 0.9 + 0.15 * r())
    stock(b, 'fowl', () => fare.layBird(b, x, T, 0, c, 0.3))
  }
  eggs(b, 0.8, T, -0.05, r, 8)
  // Wicker coops of live birds before the board.
  for (const x of [-0.9, 0.3]) stock(b, 'coop', () => {
    fare.lathCrate(b, x, 0.8)
    fare.sittingHen(b, x - 0.19, 0.045, 0.8, 0xe0d6c0, 0.9)
    fare.sittingHen(b, x + 0.2, 0.045, 0.79, 0x7a5a3a, -0.6)
  })
}
function dairy({ b, r, T }) {
  // Cheeses, a butter keg and a cut block of butter on a cloth, eggs.
  for (let i = 0; i < 3; i++) stock(b, 'cheese', () => fare.cheeseWheel(b, -1 + i * 0.34, T, -0.18, 0.15, 0.14, 0.9 + 0.15 * r(), i * 2.1))
  // One broached, on top of the first.
  stock(b, 'cheese', () => fare.cheeseWheel(b, -0.66, T + 0.133, -0.18, 0.13, 0.12, 1, 0.25, true))
  keg(b, 0.25, T, -0.2, 0.32)
  stock(b, 'butter', () => {
    b.box(0.65, T + 0.005, 0.1, 0.45, 0.01, 0.35, 0xe9e2cf, null, 'cloth')
    fare.butterBlock(b, 0.62, T + 0.01, 0.1, 0.2)
  })
  eggs(b, 1.05, T, -0.15, r, 9)
  for (let i = 0; i < 2; i++) keg(b, -0.9 + i * 0.5, 0, 0.75, 0.36, 0x7a5a3a)
}
function leather({ b, r, T }) {
  // Hides thrown over the board and over a horse behind.
  for (let i = 0; i < 3; i++) {
    const x = -0.8 + i * 0.8, c = shade([0x8a5a34, 0xa06c3c, 0x74482a][i], 0.9 + 0.2 * r())
    stock(b, 'hide', () => fare.drapedHide(b, x, T, 0, c, i))
  }
  b.beam([-1.2, 1.2, -0.85], [1.2, 1.2, -0.85], 0.12, 0.12, colour.oakGrey)
  for (const x of [-1.2, 1.2]) for (const z of [-1.05, -0.65]) b.beam([x, 0, z], [x, 1.2, -0.85], 0.06, 0.06, colour.oakGrey)
  for (let i = 0; i < 2; i++) {
    const x = -0.6 + i * 1.1
    b.face([x - 0.5, 1.22, -0.85], [x + 0.5, 1.22, -0.85], [x + 0.55, 0.4, -0.6], [x - 0.5, 0.35, -0.6], 0x7a5434, 'cloth', [1, 1])
    b.face([x + 0.5, 1.22, -0.85], [x - 0.5, 1.22, -0.85], [x - 0.5, 0.35, -1.1], [x + 0.55, 0.4, -1.1], 0x6b4a2e, 'cloth', [1, 1])
  }
}
function wool({ b, r, T }) {
  // Fleeces rolled on the board; woolpacks, sewn in canvas, on the ground.
  for (let i = 0; i < 4; i++) stock(b, 'fleece', () => {
    const z = -0.1 + (r() - 0.5) * 0.2, c = shade(0xe8d9b4, 0.88 + 0.16 * r())
    fare.fleece(b, -0.9 + i * 0.6, T, z, c, (r() - 0.5) * 0.7)
  })
  for (let i = 0; i < 2; i++) stock(b, 'woolpack', () => {
    const c = shade(0xc2b69a, 0.9 + 0.15 * r())
    fare.woolpack(b, -0.6 + i * 1.3, 0.01, 0.85, c, (r() - 0.5) * 0.3)
  })
}
const fishes = [0x8c9298, 0x6f7a70, 0xa89a80, 0x7a8a96, 0xb0a890]
function fishBoard({ b, r, T }) {
  // Fish laid head to tail across the board in two rows.
  const tint = fishes[floor(r() * fishes.length)]
  for (let i = 0; i < 12; i++) {
    const x = -1.0 + (i % 6) * 0.38, z = -0.2 + floor(i / 6) * 0.42
    const turn = (i % 2 ? 0 : PI) + (r() - 0.5) * 0.2, c = shade(tint, 0.9 + 0.2 * r())
    // The end of the board is the skate's.
    if (i < 10) oneFish(b, x, T, z, turn, 0.34, c)
  }
  // A basket of fish, a skate on the board, a tub of water.
  basket({ b }, -0.9, 0, 0.8, 0.3, 0.3, 0, null, r)
  for (let k = 0; k < 4; k++) oneFish(b, -0.9 + (r() - 0.5) * 0.25, 0.3, 0.8 + (r() - 0.5) * 0.25, r() * 6, 0.28, shade(fishes[k % 5], 0.9 + 0.2 * r()))
  stock(b, 'skate', () => skate(b, 0.95, T + 0.004, 0.3, PI / 4))
  tub({ b }, 1.2, 0, 0.8, 0.32, 0.5, 0x5d4c3a, 0x4a5650)
}
function salt({ b, r, T }) {
  // Salt in sacks and a bushel heaped, the strickle beside it.
  for (let i = 0; i < 3; i++) sack(b, -0.9 + i * 0.9, 0.8, 0.6, 0x9a8f7a, r, i === 1 ? 0xe8e4da : null, 'baysalt')
  stock(b, 'baysalt', () => {
    fare.measure(b, -0.3, T, -0.1, 0xe8e4da, true)
  }, { form: 'bushel' })
  b.box(0.2, T + 0.02, -0.05, 0.6, 0.03, 0.04, colour.ash, [0, 0.4, 0], 'wood')
  scale(b, 1.35, -0.5, T)
}
function oranges({ b, r, T }) {
  for (let i = 0; i < 3; i++) stock(b, 'oranges', () => basket({ b }, -0.8 + i * 0.8, T, 0, 0.28, 0.18, 0, 0xe0841f, r, 8, 0.09))
  for (let i = 0; i < 2; i++) stock(b, 'oranges', () => basket({ b }, -0.4 + i * 0.9, 0, 0.8, 0.34, 0.35, 0, 0xd9761a, r, 9, 0.09))
  // A chest of the kind they came in, lid up.
  b.box(1.4, 0.25, 0.6, 0.7, 0.5, 0.45, 0x8a6a48, null, 'wood')
  b.box(1.4, 0.62, 0.36, 0.7, 0.45, 0.04, 0x7a5a3a, [0.3, 0, 0], 'wood')
}
function onions({ b, r, T }) {
  // Ropes of onions hung from the rail, more in baskets.
  b.beam([-1.3, 1.95, -0.85], [1.3, 1.95, -0.85], 0.07, 0.07, colour.oakGrey)
  for (let x = -1.05; x <= 1.1; x += 0.35) stock(b, 'onions', () => {
    if (b.near) ware.plait(b, x, 1.93, -0.85, 0.83, 0xb99e62, 0.011)
    else b.rod([x, 1.95, -0.85], [x, 1.1, -0.85], 0.02, 0xc8a050, 3)
    for (let y = 1.15; y < 1.85; y += 0.13) {
      const X = x + (r() - 0.5) * 0.06, color = shade(0xa8783e, 0.85 + 0.3 * r())
      if (!b.near) b.oval(X, y, -0.82, 0.1, 0.09, 0.1, color, [0, y * 7, 0])
      else ware.onion(b, X, y - 0.045, -0.82, 1.32, color, { tie: [x, y + 0.075, -0.84], turn: y * 7, peel: b.near.some(0.15) })
    }
    if (b.near) b.near.tell('The dried necks are plaited together, with a loop at the top to hang them by.')
  })
  for (let i = 0; i < 3; i++) stock(b, 'onionsack', () => basket({ b }, -0.8 + i * 0.8, T, 0, 0.26, 0.16, 0, 0xb08a4a, r, 7, 0.09), { form: 'basket' })
  for (let i = 0; i < 2; i++) sack(b, -0.5 + i * 1, 0.8, 0.55, 0xbd9765, r, i ? 0xb8742e : null, 'onionsack')
}

function farrier(S, u, v, a, r) {
  const b = S.b, y = S.y(u, v)
  b.local(u, y, v, a, () => {
    // An anvil on an elm stump, a small hearth with bellows, a tub, and a
    // rail where a horse is tied to be shod.
    b.cyl(0.6, 0.35, 0.2, 0.28, 0.3, 0.7, 0x6f5a45, 10, null, 'wood')
    b.box(0.6, 0.78, 0.2, 0.5, 0.16, 0.18, colour.iron, null, 'base')
    b.box(0.92, 0.8, 0.2, 0.2, 0.08, 0.1, colour.iron, [0, 0, 0.3], 'base')
    b.box(-0.6, 0.4, -0.3, 0.9, 0.8, 0.9, 0x8a7d68, null, 'stone')
    b.box(-0.6, 0.82, -0.3, 0.5, 0.06, 0.5, 0xd8642a, null, 'base')
    b.box(-1.25, 0.75, -0.3, 0.3, 0.2, 0.8, 0x5a3c26, [0, 0, 0.2], 'cloth')
    b.cyl(0.0, 0.25, 0.7, 0.3, 0.27, 0.5, 0x5d4c3a, 10, null, 'wood')
    b.box(1.3, 0.2, -0.2, 0.5, 0.25, 0.35, 0x6b5a48, null, 'wood')
    for (let i = 0; i < 6; i++) b.box(1.2 + (i % 3) * 0.1, 0.34, -0.3 + floor(i / 3) * 0.15, 0.09, 0.01, 0.1, colour.iron, [0, i, 0], 'base')
    b.beam([-1.5, 1.0, -1.0], [1.5, 1.0, -1.0], 0.09, 0.09, colour.oakGrey)
    for (const x of [-1.5, 1.5]) b.box(x, 0.55, -1.0, 0.14, 1.1, 0.14, colour.oakGrey, null, 'wood')
  })
  S.mark(u, y + 0.8, v, 1.2, notes.farrier)
}

function wardStocks(S, u, v, a) {
  const b = S.b, y = S.y(u, v)
  b.local(u, y, v, a, () => {
    stocks(b, { wide: 2, tone: colour.oakGrey })
    fronted(b, mark(b, 0, 0.35, 0, 1, notes.stocks))
  })
}
function pillory(S, u, v, a, r) {
  const b = S.b, y = S.y(u, v)
  b.local(u, y, v, a, () => {
    b.box(0, 0.35, 0, 2.4, 0.7, 1.8, 0x9d927f, null, 'stone')
    b.box(0, 2.0, 0, 0.22, 2.6, 0.22, colour.oakGrey, null, 'wood')
    b.box(0, 2.75, 0, 1.4, 0.32, 0.12, colour.oakGrey, null, 'wood')
    for (const x of [-0.45, 0, 0.45]) b.cyl(x, 2.75, 0, x ? 0.06 : 0.1, x ? 0.06 : 0.1, 0.14, 0x1e1914, 8, [PI / 2, 0, 0])
    for (let k = 0; k < 3; k++) b.box(0, 0.75 + k * 0.0, 1.0 + k * 0.25, 1.0, 0.18, 0.25, 0x9d927f, null, 'stone')
  })
  S.mark(u, y + 2, v, 1.2, notes.pillory, 1)
}
// The cage: a low stone sill, a boarded floor under straw, eight-faced
// corner posts with pegged joints, oak bars, a strapped door with a lock
// and a hipped tile roof with eaves. The joinery is invented.
function cage(S, u, v, a, r) {
  const b = S.b, y = S.y(u, v)
  b.local(u, y, v, a, () => {
    const w = 2.8, h = 2.3, e = w / 2
    const oak = colour.oakGrey, dark = 0x6e6355, stone = 0x9d927f, peg = 0xbb9a6c, iron = 0x35302d
    for (const s of sides) {
      b.box(0, 0.09, s * e, w + 0.24, 0.18, 0.26, stone, null, 'stone')
      b.box(s * e, 0.09, 0, 0.26, 0.18, w - 0.26, stone, null, 'stone')
    }
    b.box(0, 0.13, 0, w - 0.2, 0.06, w - 0.2, 0xb59a6a, null, 'straw')
    for (const x of [-e, e]) for (const z of [-e, e]) {
      b.cyl(x, 0.18 + h / 2, z, 0.135, 0.145, h, oak, 8, [0, PI / 8, 0], 'wood')
      b.cyl(x, 0.24, z, 0.165, 0.175, 0.12, dark, 8, [0, PI / 8, 0], 'wood')
      // Pegs through the tenons of the rails.
      for (const k of [0.34, h]) {
        b.cyl(x, k, z + Math.sign(z) * 0.135, 0.022, 0.022, 0.05, peg, 7, [PI / 2, 0, 0])
        b.cyl(x + Math.sign(x) * 0.135, k, z, 0.022, 0.022, 0.05, peg, 7, [0, 0, PI / 2])
      }
    }
    // Rails at foot, middle and head on the four sides, broken by the door.
    const door = 0.5
    const side = (turn, open) => b.local(0, 0, 0, turn, () => {
      const run = open ? [[-e, -door - 0.06], [door + 0.06, e]] : [[-e, e]]
      for (const [p, q] of run) {
        b.box((p + q) / 2, 0.3, e, q - p, 0.16, 0.13, dark, null, 'wood')
        b.box((p + q) / 2, 1.28, e, q - p, 0.11, 0.11, oak, null, 'wood')
      }
      b.box(0, h, e, w, 0.19, 0.17, dark, null, 'wood')
      for (let t = -e + 0.25; t < e - 0.15; t += 0.21)
        if (!open || Math.abs(t) > door + 0.08) b.box(t, (h + 0.3) / 2, e, 0.058, h - 0.3, 0.058, oak, [0, PI / 4, 0], 'wood')
    })
    for (const [turn, open] of [[0, true], [PI / 2], [PI], [-PI / 2]]) side(turn, open)
    // The door jambs, the door in its frame and the iron on it.
    for (const s of sides) b.box(s * (door + 0.06), (h + 0.18) / 2, e, 0.12, h - 0.18, 0.15, dark, null, 'wood')
    const z = e + 0.015
    for (const s of sides) b.box(s * (door - 0.05), 1.18, z, 0.09, 1.94, 0.09, oak, null, 'wood')
    for (const k of [0.26, 1.2, 2.1]) b.box(0, k, z, door * 2 - 0.02, 0.13, 0.085, oak, null, 'wood')
    for (const t of [-0.27, -0.09, 0.09, 0.27]) b.box(t, 1.18, z - 0.01, 0.055, 1.8, 0.055, oak, [0, PI / 4, 0], 'wood')
    for (const k of [0.26, 2.1]) {
      b.box(-0.1, k, z + 0.05, 0.78, 0.062, 0.016, iron, null, 'base')
      b.cyl(-door - 0.01, k, z + 0.045, 0.03, 0.03, 0.13, iron, 8)
      for (const t of [-0.4, -0.18, 0.04, 0.24]) b.cyl(t, k, z + 0.063, 0.017, 0.017, 0.012, 0x6a625a, 7, [PI / 2, 0, 0])
    }
    // The hasp across to the jamb and the padlock on its staple.
    b.box(door + 0.01, 1.2, z + 0.062, 0.3, 0.055, 0.016, iron, null, 'base')
    b.box(door - 0.2, 1.2, z + 0.055, 0.2, 0.17, 0.02, iron, null, 'base')
    b.box(door + 0.11, 1.08, z + 0.09, 0.11, 0.11, 0.05, 0x4a433c, null, 'base')
    for (const s of sides) b.box(door + 0.11 + s * 0.033, 1.16, z + 0.09, 0.016, 0.07, 0.016, iron, null, 'base')
    b.box(door + 0.11, 1.195, z + 0.09, 0.08, 0.016, 0.016, iron, null, 'base')
    b.cyl(door + 0.11, 1.075, z + 0.118, 0.014, 0.014, 0.006, 0x14100e, 8, [PI / 2, 0, 0])
    // A step before the door, hollowed by feet.
    for (const s of sides) b.box(s * 0.38, 0.07, e + 0.24, 0.3, 0.14, 0.26, stone, [0, s * 0.02, 0], 'stone')
    b.box(0, 0.052, e + 0.24, 0.47, 0.104, 0.25, 0xaea28d, null, 'stone')
    // The roof: four slopes to a short ridge, a fascia under the edge,
    // the boarding seen from below, rafter ends and ridge tiles at the hips.
    const out = e + 0.42, low = h + 0.08, high = h + 1.12, ridge = 0.35
    const c = [[-out, low, out], [out, low, out], [out, low, -out], [-out, low, -out]]
    const top = [[-ridge, high, 0], [ridge, high, 0]]
    b.face(c[0], c[1], top[1], top[0], colour.tile, 'tiles', [w / 2, 0.8])
    b.face(c[2], c[3], top[0], top[1], colour.tile, 'tiles', [w / 2, 0.8])
    b.face(c[1], c[2], top[1], top[1], shade(colour.tile, 0.93), 'tiles', [w / 2, 0.8])
    b.face(c[3], c[0], top[0], top[0], shade(colour.tile, 0.93), 'tiles', [w / 2, 0.8])
    const under = h + 0.095
    b.face([-out, low - 0.005, out], [-out, low - 0.005, -out], [out, low - 0.005, -out], [out, low - 0.005, out], 0x5b4a38, 'wood')
    for (const s of sides) {
      b.box(0, low - 0.03, s * out, out * 2, 0.085, 0.05, dark, null, 'wood')
      b.box(s * out, low - 0.03, 0, 0.05, 0.085, out * 2 - 0.05, dark, null, 'wood')
      for (const t of [-1.05, -0.52, 0, 0.52, 1.05]) {
        b.box(t, under - 0.075, s * (e + 0.24), 0.09, 0.1, 0.36, dark, null, 'wood')
        b.box(s * (e + 0.24), under - 0.075, t, 0.36, 0.1, 0.09, dark, null, 'wood')
      }
    }
    for (const [p, q] of [[c[0], top[0]], [c[3], top[0]], [c[1], top[1]], [c[2], top[1]], top]) {
      const lift = (v) => [v[0], v[1] + 0.02, v[2]]
      b.rod(lift(p), lift(q), 0.055, shade(colour.tile, 0.8), 7)
    }
    for (const s of sides) b.cyl(s * ridge, high + 0.1, 0, 0.012, 0.06, 0.16, shade(colour.tile, 0.75), 8)
  })
  S.mark(u, y + 1.2, v, 1.5, notes.cage, 1)
}
export function pump(S, u, v, a, r) {
  const b = S.b, y = S.y(u, v)
  b.local(u, y, v, a, () => {
    b.box(0, 1.0, 0, 0.34, 2.1, 0.34, 0x6f6252, null, 'wood')
    b.cyl(0, 2.1, 0, 0.05, 0.26, 0.16, 0x58544f, 4, [0, PI / 4, 0])
    b.rod([0, 1.1, 0.17], [0, 1.0, 0.45], 0.035, 0x6b6c6c, 6)
    b.rod([0, 1.8, -0.18], [0, 1.5, -0.8], 0.03, 0x5e4a38)
    b.box(0, 0.22, 0.55, 0.7, 0.32, 0.45, 0x5d4c3a, null, 'wood')
    b.box(0, 0.37, 0.55, 0.6, 0.02, 0.35, 0x2f3330, null, 'base')
    b.box(0, 0.02, 0.35, 1.2, 0.06, 1.3, 0x9d927f, null, 'stone')
  })
  S.mark(u, y + 0.9, v, 0.6, notes.pump)
}
