// The back premises of the surveyed houses: what a London house of 1593
// had built against it and behind it. A street house was rarely one box.
// Behind the shop and hall ran a narrower range with the kitchen, a
// lean-to buttery or wash-house, a gallery or a stair turret against the
// back wall; across the yard a kitchen, a stable, a workshop or a row of
// small rented houses. Out in the suburbs and on the Bankside stood barns,
// cow-houses, hovels on posts, sties and the summer houses of the rich.
// See notes/outbuildings.md for what is known and what is guessed.
//
// A layer of layers.js. When the layer is made it decides, from the plan
// alone, what stands behind every house, so its blocked() is whole from
// the start and the layers after it build round what it reports. The
// geometry is made a 64 m square at a time as Will comes near, a few
// buildings a frame, into six shared meshes (slab.js), one per material.
import * as T from 'three'
import { Frame, stocks } from '../places/craft.js'
import { design } from '../places/building.js'
import { rng } from '../world/random.js'
import { frame } from '../world/thames.js'
import { mark, unmark } from '../things/labels.js'
import { marginsNow } from './margins.js'
import { whole } from './heart.js'
import { Slab } from './slab.js'
import { finishBuild } from '../world/build.js'

const { abs, atan2, ceil, cos, floor, hypot, max, min, round, sin, sqrt, PI } = Math
const side = 64, near = 96, far = 128
const note = (kind, name, text) => ({ kind, name, also: '', note: text })
const notes = {
  wing: note('House', 'A back range', 'A narrower range ran back from the house over the yard, with the kitchen below and a chamber over it. Treswell’s plans of London houses show many such kitchens behind the hall.'),
  outshut: note('House', 'An outshut', 'A lean-to against the back wall under a single slope of tile or board: a buttery, a wash-house, a coal-house or a shed.'),
  gallery: note('House', 'A gallery', 'An open timber gallery at first-floor height joined the front rooms to those at the back. Treswell drew them along the sides of many London yards.'),
  turret: note('House', 'A stair turret', 'A winding stair in a small tower of its own, built against the back of the house so that it took no room from the chambers.'),
  kitchen: note('Yard', 'A kitchen', 'Larger houses cooked in a kitchen across the yard, which kept the heat, the smell and the danger of fire away from the hall.'),
  brewhouse: note('Yard', 'A brewhouse', 'A great copper over a furnace, mash tuns and cooling troughs, with a louvre in the roof to let out the steam. Brewers worked by the river, where water and barges were at hand.'),
  stable: note('Yard', 'A stable', 'Horses stood below; hay and straw were pitched up through the loft door into the floor above.'),
  hovel: note('Yard', 'A cart hovel', 'An open-fronted shed on posts where carts, ploughs and tackle stood out of the rain.'),
  forge: note('Trade', 'A smith’s forge', 'A hearth raised in brick with a hood to draw the smoke, the bellows behind and the anvil before it. Smiths and farriers worked where horses came into the town.'),
  cooper: note('Trade', 'A cooper’s shed', 'Casks carried beer, wine, fish, soap and most other wares. Coopers made and mended them in open sheds by the river and the brewhouses.'),
  joiner: note('Trade', 'A joiner’s shed', 'Timber seasoning under a pentice, and a bench for making doors, stools and chests.'),
  dyer: note('Trade', 'A dyer’s vats', 'Dyers needed plenty of water and worked by the Thames and the Fleet. Woad, madder and weld were steeped in vats heated over a furnace.'),
  tanner: note('Trade', 'Tan pits', 'Hides lay for months in pits of crushed oak bark and water. The trade stank and was kept to the edges of the town, in Bermondsey and by the Fleet.'),
  chandler: note('Trade', 'A melting house', 'Tallow chandlers rendered butchers’ suet into tallow for candles. The smell and the risk of fire kept the melting in back premises.'),
  barn: note('Yard', 'A barn', 'Weatherboarded barns for hay and corn stood in the suburbs, where the houses still had fields and closes behind them.'),
  cowhouse: note('Yard', 'A cow-house', 'Cows kept in the suburbs gave milk for sale in the town. Their sheds were of boards or wattle and daub, often thatched.'),
  sty: note('Yard', 'A pigsty', 'Pigs were kept in yards in spite of the City’s orders against them: a low pen with a covered end.'),
  dovecote: note('Yard', 'A dovecote', 'Pigeons for the table, kept in a brick house lined with nesting holes. A dovecote was a mark of a house of standing.'),
  garden: note('Garden', 'A summer house', 'Stow complains of the summer houses built in the gardens outside the wall, some “like Midsummer pageants, with towers, turrets, and chimney tops”.'),
  rents: note('House', 'Rents', 'Small houses of one room up and one down, let by the week or the quarter. Landlords crowded them into yards and alleys in spite of the proclamations, and the Act of 1593, against new building.'),
}

// Tints over the stock swatches.
const limewash = [0xfff0d0, 0xf8e2c0, 0xeed6ae, 0xe2ccaa, 0xf6e8d2, 0xd9c7a6]
const ochre = [0xe9c98c, 0xdfb878, 0xe3c79a, 0xcfb08c]
const grime = [0xcbbba0, 0xbfae92, 0xc9b89a]
const daub = [0xc9b593, 0xb8a482, 0xd3c09c, 0xbfa985]
const brick = [0xd9c3b2, 0xc9b3a2, 0xe2cebd, 0xb9a596, 0xd0b9a4]
const tiles = [0xeec1a1, 0xf6dcc6, 0xf2c9b2, 0xe9cfbe, 0xc9b6a4, 0xc3a49c, 0xf3e2cf, 0xd8b39c]
const mended = [0xffc6a0, 0xb19488, 0xd9a888, 0xa98c82]
const straw = [0xa49576, 0x968869, 0xae9e7c, 0x8e8266, 0xa0916f]
const boards = {
  grey: [0x9a9284, 0x8b8476, 0xa59c8b, 0x817a6e],
  tar: [0x4a4038, 0x433a31, 0x3d342c],
  brown: [0xa67c50, 0x946c48, 0x86643f],
}
const oaks = [0x6f6254, 0x5e5144, 0x857a6c, 0x4f4337, 0x6b5642]
const doors = [0x5c4a3a, 0x4f4134, 0x665342, 0x3f342b]
const dark = 0x1d1916

// Trades that streets were known for. Interpretive: see the notes.
const trades = {
  city: {
    smith: ['West Smithfield', 'Cow Lane', 'Long Lane', 'Hosier Lane', 'Chick Lane', 'Cow Cross Street', 'Turnmill Street', 'St John Street', 'Aldgate Street', 'Whitecross Street', 'Snow Hill', 'Holborn'],
    cooper: ['Thames Street', 'Water Lane', 'Pudding Lane', 'St Dunstan’s Hill', 'Billingsgate', 'St Mary at Hill', 'Harp Lane', 'Botolph Alley', 'Beer Lane', 'Petty Wales'],
    brewer: ['St Katherine’s', 'East Smithfield', 'Beer Lane', 'St Katherine’s Lane'],
    dyer: ['Fleet Lane', 'Seacoal Lane', 'Bridewell', 'Turnagain Lane', 'Bride Lane', 'Thames Street'],
    tanner: ['Chick Lane', 'Turnmill Street', 'Cow Cross Street'],
    chandler: ['Newgate Street', 'Pudding Lane', 'Little Eastcheap', 'Giltspur Street', 'Cock Lane'],
    carrier: ['Holborn', 'Aldersgate Street', 'Aldgate Street', 'Gray’s Inn Lane', 'St John Street', 'The Spital', 'Whitecross Street', 'Snow Hill'],
  },
  bank: {
    smith: ['Kent Street', 'Long Southwark', 'Blackman Street'],
    cooper: ['Horsleydown', 'St Olave’s Street', 'Battle stairs'],
    brewer: ['St Olave’s Street', 'Horsleydown', 'Battle stairs'],
    dyer: ['Battle stairs', 'Horsleydown'],
    tanner: ['Bermondsey Street', 'Long Lane'],
    chandler: [],
    carrier: ['Long Southwark', 'Kent Street', 'Blackman Street', 'Bermondsey Street'],
  },
}

// Two rectangles {x, z, a, w, d} overlap, the first grown by m on every side.
function overlap(p, q, m) {
  const pc = cos(p.a), ps = sin(p.a), qc = cos(q.a), qs = sin(q.a)
  const pa = p.w / 2 + m, pb = p.d / 2 + m, qa = q.w / 2, qb = q.d / 2
  const x = p.x - q.x, z = p.z - q.z
  const c = abs(pc * qc + ps * qs), s = abs(ps * qc - pc * qs)
  return abs(pc * x - ps * z) < pa + c * qa + s * qb && abs(ps * x + pc * z) < pb + c * qb + s * qa &&
    abs(qc * x - qs * z) < qa + c * pa + s * pb && abs(qs * x + qc * z) < qb + c * pb + s * pa
}
const inside = (q, x, z, r) => {
  const u = x - q.x, v = z - q.z, c = cos(q.a), s = sin(q.a)
  return abs(u * c - v * s) < q.w / 2 + r && abs(u * s + v * c) < q.d / 2 + r
}

export function* outbuildings(given) {
  // The survey and the hand-built heart of the City as one plan (heart.js).
  const context = whole(given)
  const { bank, district, plan, height, solid, walled, spots, heart } = context
  const reserved = marginsNow({ bank, spots, heart })
  const within = bank
    ? (x, z) => x < frame.x - 1 && x > frame.x - 323 && z > frame.z - 84 && z < frame.z + 434
    : (x, z) => x > -256 && x < 428
  const list = trades[bank ? 'bank' : 'city']
  // The ground's height, remembered on a half-metre grid: the City's fall
  // is costly to work out and the planner asks for it often.
  const heights = new Map()
  const groundAt = (x, z) => {
    const k = round(x * 2) * 65536 + round(z * 2)
    let y = heights.get(k)
    if (y === undefined) heights.set(k, (y = height(round(x * 2) / 2, round(z * 2) / 2)))
    return y
  }
  const tradeOf = (street) => Object.keys(list).filter((k) => list[k].includes(street))

  // 1. The plan: for every house, what stands behind it.
  const items = [], bins = new Map()
  const binKey = (i, j) => i * 4096 + j
  const reach = (q) => {
    const c = abs(cos(q.a)), s = abs(sin(q.a))
    return [c * q.w / 2 + s * q.d / 2, s * q.w / 2 + c * q.d / 2]
  }
  function nearby(q, pad, fn) {
    const [rx, rz] = reach(q)
    for (let i = floor((q.x - rx - pad) / 16); i <= floor((q.x + rx + pad) / 16); i++)
      for (let j = floor((q.z - rz - pad) / 16); j <= floor((q.z + rz + pad) / 16); j++)
        for (const o of bins.get(binKey(i, j)) || []) if (fn(o)) return true
    return false
  }
  // The solid parts, in their own bins, for blocked() and screens().
  const walls = new Map()
  const squares = new Map()
  const live = new Set()
  // Plans the back premises of some lots and adds them to what stands.
  function settle(lots) {
    finishBuild(settleSteps(lots))
  }
  function* settleSteps(lots) {
    const proposed = []
    let n = 0
    for (const lot of lots) {
      proposed.push(...propose(lot))
      if (++n % 40 === 0) yield
    }
    // Where two houses would build on the same ground, the house with the
    // higher draw keeps it: attached ranges first, then the rest. The order
    // depends on the plan alone.
    proposed.sort((p, q) => p.rank - q.rank)
    yield
    for (const it of proposed) {
      if (++n % 40 === 0) yield
      const clash = nearby(it, 2, (o) => {
        if (o.lot === it.lot) return false
        const m = o.attached && it.attached ? 0.12 : 1.1
        return overlap(it, o, m)
      })
      if (clash) continue
      items.push(it)
      const [rx, rz] = reach(it)
      for (let i = floor((it.x - rx - 1) / 16); i <= floor((it.x + rx + 1) / 16); i++)
        for (let j = floor((it.z - rz - 1) / 16); j <= floor((it.z + rz + 1) / 16); j++) {
          const k = binKey(i, j)
          if (!bins.has(k)) bins.set(k, [])
          bins.get(k).push(it)
        }
      for (const q of it.solids) {
        const [sx, sz] = reach(q)
        for (let i = floor((q.x - sx - 1) / 16); i <= floor((q.x + sx + 1) / 16); i++)
          for (let j = floor((q.z - sz - 1) / 16); j <= floor((q.z + sz + 1) / 16); j++) {
            const k = binKey(i, j)
            if (!walls.has(k)) walls.set(k, [])
            walls.get(k).push(q)
          }
      }
      const i = floor(it.x / side), j = floor(it.z / side), k = i * 4096 + j
      if (!squares.has(k)) squares.set(k, { k, x: (i + 0.5) * side, z: (j + 0.5) * side, items: [], job: null, root: null, marks: null })
      const c = squares.get(k)
      c.items.push(it)
      // A square already standing is built again with what it has gained.
      if (live.has(c)) {
        retire(c)
        live.delete(c)
      }
    }
  }
  yield* settleSteps(plan.plots.filter((lot) => !lot.heart))
  // The heart of the City is planned when the place has said where its
  // streets are (heart.js), which it cannot until it is built.
  let waiting = heart ? plan.plots.filter((lot) => lot.heart) : null

  // What one house has behind it. Everything here is in the lot's own
  // axes: u along the street front, v towards the street.
  function propose(lot) {
    const out = []
    const R = rng((lot.seed ^ 0x6f75740b) >>> 0)
    for (let i = 0; i < 3; i++) R()
    const pick = (a) => a[floor(R() * a.length)]
    const { a: ha, b: hb } = lot
    const at = (u, v) => [lot.x + lot.c * u + lot.s * v, lot.z - lot.s * u + lot.c * v]
    // The street the house belongs to: walk out from its front.
    let street = null
    for (let k = 0; k < 12 && !street; k++) street = plan.street(...at(0, hb + 0.5 + k * 2), 0.5)
    if (!street) return out
    if (lot.street) street = lot.street
    const [cx, cz] = at(0, 0)
    if (!within(cx, cz) || reserved(cx, cz, 3)) return out
    const city = !bank && (!!lot.heart || walled(cx, cz))
    const suburb = !city
    const north = !bank && suburb && cx > 160
    const waterside = bank ? cx > frame.x - 40 : cx < -222
    const model = {
      seed: lot.seed, width: lot.width, depth: lot.depth, levels: lot.back ? lot.levels : max(2, lot.levels),
      district: bank ? 'bank' : city && !lot.back ? 'city' : 'edge', waterside,
    }
    const m = design(model)
    const wealth = m.fine ? 2 : lot.width > 6.4 && model.levels >= 3 ? 1 : m.poor ? -1 : 0
    const trade = tradeOf(street)
    const rank = (tier) => tier * 10 + R()

    // Whether a rectangle u0..u1, v0..v1 of the lot's axes is free ground,
    // keeping pad clear of other buildings. Next to the house's own walls
    // the margin shrinks, so a range can be built against them.
    function free(u0, u1, v0, v1, pad, own = false) {
      // The corners and the middle first: most places fail there, and the
      // reserved grounds are large enough to be caught by them.
      let lo = Infinity, hi = -Infinity
      for (const [u, v] of [[u0, v0], [u1, v1], [u0, v1], [u1, v0], [(u0 + u1) / 2, (v0 + v1) / 2]]) {
        const [x, z] = at(u, v)
        if (!within(x, z) || reserved(x, z, 2.5)) return false
        const y = groundAt(x, z)
        lo = min(lo, y)
        hi = max(hi, y)
      }
      if (hi - lo > 1.1) return false
      const nu = max(1, ceil((u1 - u0) / 1.2)), nv = max(1, ceil((v1 - v0) / 1.2))
      for (let j = nv; j >= 0; j--)
        for (let i = 0; i <= nu; i++) {
          const u = u0 + ((u1 - u0) * i) / nu, v = v0 + ((v1 - v0) * j) / nv
          const [x, z] = at(u, v)
          let r = pad
          if (own) r = min(pad, max(abs(u) - ha, abs(v) - hb) - 0.02)
          if (r < 0 || plan.street(x, z, 2.6) || solid(x, z, r)) return false
        }
      return true
    }
    // The building as a rectangle in quarter axes. turn is 0 for one
    // whose length runs back from the street, PI/2 for one across it.
    // Whether a rectangle in the lot's axes keeps pad clear of what this
    // house has already been given.
    function apart(u, v, U, V, pad) {
      const [x, z] = at(u, v)
      const q = { x, z, a: lot.angle, w: U, d: V }
      return out.every((o) => !overlap(q, o, pad))
    }
    function place(kind, u, v, w, d, turn, extra = {}) {
      const [x, z] = at(u, v)
      const a = lot.angle + turn
      const it = { kind, x, z, a, w, d, lot: lot.seed, attached: false, rank: rank(2), m, R: R() * 1e9 >>> 0, city, suburb, bank, wealth, ...extra }
      it.c = cos(a)
      it.s = sin(a)
      // The lowest and highest ground under it.
      let lo = Infinity, hi = -Infinity
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
        const y = groundAt(x + it.c * p * w / 2 + it.s * q * d / 2, z - it.s * p * w / 2 + it.c * q * d / 2)
        lo = min(lo, y)
        hi = max(hi, y)
      }
      it.y = hi + (bank ? 0.02 : 0.04)
      it.drop = it.y - lo
      it.solids ??= [{ x, z, a, w, d, top: it.top ?? 3 }]
      // A stack built outside the end wall is solid too.
      for (const q of it.solids) q.y = it.y
      out.push(it)
      return it
    }
    // The ground free behind the house, measured back from its back wall
    // over the strip u0..u1.
    function room(u0, u1, most, pad = 0.35) {
      // A row at a time, from the wall outwards.
      const nu = max(1, ceil((u1 - u0) / 1.2))
      for (let d = 0.06; d <= most; d += 1)
        for (let i = 0; i <= nu; i++) {
          const u = u0 + ((u1 - u0) * i) / nu, [x, z] = at(u, -hb - d)
          const r = min(pad, max(abs(u) - ha, d) - 0.02)
          if (r < 0 || !within(x, z) || plan.street(x, z, 2.6) || solid(x, z, r) || (i === 0 && reserved(x, z, 2.5))) return max(0, d - 1.06)
        }
      return most
    }
    // Thatch wants a steep pitch, so a lean-to or an open shed is tiled
    // or boarded; a gabled building outside the wall may be thatched.
    const roofKind = (shed) => {
      const h = R()
      if (shed) return h < (city ? 0.3 : 0.45) ? 'wood' : 'tiles'
      return city ? 'tiles' : h < 0.45 ? 'straw' : 'tiles'
    }
    // How a back building is walled. A range joined to the house matches it.
    function look(joined, shed = false, farm = false) {
      const h = R()
      let walls
      if (joined) walls = h < 0.55 ? 'plaster' : h < 0.7 ? 'nogging' : h < 0.82 ? 'lower' : h < 0.92 ? 'brick' : 'boards'
      else if (city) walls = h < 0.34 ? 'plaster' : h < 0.5 ? 'nogging' : h < (shed ? 0.9 : 0.72) ? 'boards' : h < 0.86 ? 'brick' : 'lower'
      else walls = h < 0.26 ? 'plaster' : h < 0.62 ? 'boards' : h < 0.8 ? 'wattle' : h < 0.9 ? 'nogging' : 'brick'
      if (wealth >= 2 && !shed && !farm && R() < 0.5) walls = 'brick'
      // Barns and cow-houses were boarded or daubed, seldom of brick.
      if (farm) walls = h < 0.62 ? 'boards' : h < 0.85 ? 'wattle' : 'nogging'
      const tone = R()
      const wash = joined && R() < 0.7 ? m.wash : walls === 'wattle' ? pick(daub) : pick(tone < 0.5 ? limewash : tone < 0.8 ? ochre : grime)
      const grain = waterside || R() < 0.2 ? 'tar' : R() < 0.7 ? 'grey' : 'brown'
      return {
        walls, wash, board: boards[grain], shingle: boards[grain === 'brown' ? 'brown' : 'grey'], brick: pick(brick),
        oak: joined ? m.frame : pick(oaks),
        studs: pick(['close', 'square', 'square', 'braced']),
        roof: joined && city ? 'tiles' : roofKind(shed),
        tile: joined && R() < 0.6 ? m.roofTint : pick(tiles),
        straw: pick(straw),
        // Poor back premises were patched and crooked.
        sag: (wealth < 1 ? 0.05 + 0.16 * R() : 0.03 * R()) * (R() < 0.6 ? 1 : 0),
        tilt: (R() - 0.5) * (wealth < 1 ? 0.3 : 0.1),
        patch: R() < (wealth < 1 ? 0.6 : 0.25),
        prop: wealth < 1 && R() < 0.18,
      }
    }

    // A stack outside one end wall, added after the building is placed.
    function addStack(it, end) {
      it.stackEnd = end
      const lz = end * (it.d / 2 + 0.36)
      it.solids.push({ x: it.x + it.s * lz, z: it.z + it.c * lz, a: it.a, w: 1.3, d: 0.75, top: it.top + 1, y: it.y })
    }
    const tall = m.eave
    // a. Built against the back wall.
    const across = room(-ha + 0.1, ha - 0.1, 7.2)
    const choices = []
    if (across >= 2.4) {
      if (model.levels >= 2 && lot.width >= 4.2 && across >= 4.6) choices.push(['wing', city ? 0.42 : 0.3])
      if ((city || wealth >= 1) && model.levels >= 3 && lot.width >= 5 && across >= 3.2) choices.push(['gallery', wealth >= 1 ? 0.4 : 0.22])
      choices.push(['outshut', city ? 0.3 : 0.36])
    }
    let back = 0
    const roll = R()
    let sum = 0
    for (const [kind, weight] of choices) {
      sum += weight
      if (roll >= sum) continue
      if (kind === 'wing') {
        // Flush with one party wall, a passage left down the other.
        const s = R() < 0.5 ? -1 : 1
        const w = min(lot.width - 1.3, 2.8 + R() * 2)
        const u = s * (ha - 0.08 - w / 2)
        const L = min(across - 1.2, 3 + R() * 3.4)
        if (L < 2.8 || !free(u - w / 2, u + w / 2, -hb - L, -hb - 0.06, 0.3, true)) break
        // The passage beside it and the yard beyond it stay open.
        if (!free(u - s * (w / 2 + 1.15), u - s * w / 2 - s * 0.05, -hb - L - 1, -hb - 0.3, 0.05, true) && !free(-ha, ha, -hb - L - 1.2, -hb - L - 0.1, 0.05)) break
        const storeys = wealth >= 1 && tall > 7 && R() < 0.5 ? 2 : 1
        const eave = storeys === 2 ? 4.9 + R() * 0.5 : 2.6 + R() * 0.6
        const rise = min(tall - eave - 0.25, w * (0.45 + 0.2 * R()))
        if (rise < 0.9) break
        const pent = L < 3.6 && R() < 0.35
        place('wing', u, -hb - L / 2 + 0.02, w, L, 0, {
          attached: true, rank: rank(0), look: look(true), eave, rise, storeys, pent, door: -s,
          stack: R() < 0.8, top: eave + rise,
        })
        if (out[out.length - 1].stack) addStack(out[out.length - 1], -1)
        back = L
      } else if (kind === 'gallery') {
        // A stair turret at one end of the back wall serves the gallery
        // that runs from it.
        const turret = R() < 0.6
        const len = min(lot.width - (turret ? 2.45 : 0.5), lot.width * (0.6 + 0.35 * R()))
        if (len < 2) break
        const s = R() < 0.5 ? -1 : 1
        const u = s * (ha - 0.15 - len / 2)
        const floor0 = m.per[1].y, roof = min(tall - 0.4, floor0 + 2.5)
        if (roof < floor0 + 2) break
        if (!free(u - len / 2, u + len / 2, -hb - 1.4, -hb - 0.06, 0.3, true)) break
        const it = place('gallery', u, -hb - 0.7 + 0.02, len, 1.4, 0, {
          attached: true, rank: rank(0), look: look(true), floor: floor0, roof, top: roof + 0.4, solids: [],
        })
        // Only the posts stand on the ground.
        const n = max(2, round(len / 2.2))
        for (let i = 0; i <= n; i++) {
          const [px, pz] = at(u - len / 2 + 0.12 + ((len - 0.24) * i) / n, -hb - 1.3)
          it.solids.push({ x: px, z: pz, a: lot.angle, w: 0.2, d: 0.2, top: roof, y: it.y })
        }
        // At the other end of the back wall, where the gallery is not.
        const tu = -s * (ha - 1.15)
        if (turret && free(tu - 1.1, tu + 1.1, -hb - 2.3, -hb - 0.06, 0.3, true) && apart(tu, -hb - 1.1, 2.2, 2.2, 0.05))
          place('turret', tu, -hb - 1.1 + 0.02, 2.2, 2.2, 0, { attached: true, rank: rank(0), look: look(true), top: min(tall + 1.6, roof + 2.6) })
        back = 1.4
      } else {
        const w = min(lot.width - 0.3, 2.2 + R() * (lot.width - 2))
        const u = (R() - 0.5) * (lot.width - w - 0.2)
        const d = min(across - 1.2, 1.4 + R() * 1.2)
        if (d < 1.3 || !free(u - w / 2, u + w / 2, -hb - d, -hb - 0.06, 0.3, true)) break
        const hi = min(tall - 0.3, 2.7 + R() * 0.6)
        place('outshut', u, -hb - d / 2 + 0.02, w, d, 0, {
          attached: true, rank: rank(0), look: look(true, true), hi, lo: hi - d * (0.45 + 0.25 * R()), top: hi,
        })
        back = d
      }
      break
    }

    // b. Standing in the yard.
    const kinds = []
    const add = (kind, weight) => weight > 0 && kinds.push([kind, weight])
    for (const t of trade) {
      if (t === 'smith') add('forge', 0.35)
      if (t === 'cooper') add('cooper', 0.3)
      if (t === 'brewer') add('brewhouse', 0.35)
      if (t === 'dyer') add('dyer', waterside || street.includes('Fleet') || street.includes('Sea') ? 0.4 : 0.15)
      if (t === 'tanner') add('tanner', 0.4)
      if (t === 'chandler') add('chandler', 0.3)
      if (t === 'carrier') {
        add('stable', 0.3)
        add('hovel', 0.2)
      }
    }
    add('kitchen', wealth >= 1 ? 0.3 : wealth === 0 ? 0.06 : 0)
    add('stable', wealth >= 1 ? 0.2 : suburb ? 0.08 : 0.03)
    add('rents', city ? 0.16 : 0.12)
    add('joiner', 0.05)
    if (suburb) {
      add('barn', 0.1)
      add('cowhouse', 0.1)
      add('hovel', 0.1)
      add('sty', 0.12)
      add('dovecote', wealth >= 1 ? 0.12 : 0)
      add('garden', (north || street === 'The gardens') && wealth >= 0 ? 0.22 : 0)
    }
    const total = kinds.reduce((s, k) => s + k[1], 0)
    // Most houses in the City have a back range or a neighbour a few paces
    // behind them: no room for a building in the yard.
    for (let k = 1.6; k < 4.6; k += 1) if (solid(...at(0, -hb - back - k), 0.6)) return out
    const tries = suburb ? 2 : 1
    for (let n = 0; n < tries; n++) {
      // Some yards were left empty.
      if (R() > (n ? 0.4 : suburb ? 0.8 : 0.66)) break
      let h = R() * total, kind = null
      for (const [k, wgt] of kinds) if ((h -= wgt) < 0) {
        kind = k
        break
      }
      if (!kind) break
      yardBuilding(kind, back)
    }
    return out

    function yardBuilding(kind, back) {
      // Its size: w across its ridge, d along it.
      let w, d, extra = {}
      const shed = ['hovel', 'cooper', 'joiner', 'sty', 'dyer', 'tanner'].includes(kind)
      switch (kind) {
        case 'kitchen': w = 3.6 + R() * 1.4; d = 4 + R() * 2; extra = { eave: 2.9 + R() * 0.5 }; break
        case 'brewhouse': w = 4.6 + R() * 1.4; d = 6 + R() * 2.4; extra = { eave: 3.3 + R() * 0.6 }; break
        case 'stable': w = 4 + R() * 1; d = 6 + R() * 4; extra = { eave: 3.1 + R() * 0.5 }; break
        case 'hovel': w = 3 + R() * 0.8; d = 4 + R() * 3; extra = { eave: 2.3 + R() * 0.3 }; break
        case 'forge': w = 3.6 + R() * 0.8; d = 4 + R() * 1.2; extra = { eave: 2.6 + R() * 0.3 }; break
        case 'cooper': case 'joiner': w = 3 + R() * 0.6; d = 4.2 + R() * 2; extra = { eave: 2.3 + R() * 0.3 }; break
        case 'dyer': w = 3.6 + R() * 0.8; d = 4.4 + R() * 1.4; extra = { eave: 2.4 }; break
        case 'tanner': w = 4 + R() * 1; d = 4.4 + R() * 1.6; extra = { eave: 2.2 }; break
        case 'chandler': w = 3.2 + R() * 0.6; d = 3.4 + R() * 0.8; extra = { eave: 2.7 + R() * 0.3 }; break
        case 'barn': w = 5.4 + R() * 1.2; d = 9 + R() * 4; extra = { eave: 3.4 + R() * 0.6 }; break
        case 'cowhouse': w = 3.6 + R() * 0.6; d = 6 + R() * 2.4; extra = { eave: 2.1 + R() * 0.3 }; break
        case 'sty': w = 2.6 + R() * 0.6; d = 2.4 + R() * 0.6; extra = { eave: 1.5 }; break
        case 'dovecote': w = d = 3 + R() * 0.6; extra = { eave: 4.2 + R() * 0.8 }; break
        case 'garden': w = d = 3 + R() * 0.8; extra = { eave: 4.6 + R() * 0.4 }; break
        case 'rents': {
          const units = 3 + floor(R() * 3)
          const each = 3 + R() * 0.6
          w = 3.6 + R() * 0.6
          d = units * each
          extra = { eave: R() < 0.7 ? 4.6 + R() * 0.4 : 3 + R() * 0.3, units }
          break
        }
      }
      // Lengthwise down the lot, or across its end; the doors face the house.
      const turns = d > lot.width + 1 || R() < 0.5 ? [PI / 2, 0] : [0, PI / 2]
      for (const turn of turns) {
        const across = turn !== 0
        const U = across ? d : w, V = across ? w : d
        for (const gap of [1.7, 3.2, 5.5, 8.5]) {
          const v = -hb - back - gap - V / 2
          // A quick look at the middle before the whole of it.
          if (solid(...at(0, v), 0.5)) continue
          for (const shift of [0, R() < 0.5 ? 1 : -1]) {
            const u = shift * max(0, (U - lot.width) / 2 + (R() * 1.5))
            if (!apart(u, v, U, V, 1.15) || !free(u - U / 2, u + U / 2, v - V / 2, v + V / 2, 1.15)) continue
            const top = extra.eave + (kind === 'dovecote' || kind === 'garden' ? 2.2 : w * 0.55)
            const farm = ['barn', 'cowhouse', 'stable'].includes(kind) && (suburb || bank)
            const it = place(kind, u, v, w, d, turn, { look: look(false, shed, farm), top, front: across ? 'x-' : 'z+', ...extra })
            // The stack at the end away from the door.
            if (['kitchen', 'brewhouse', 'chandler'].includes(kind)) addStack(it, !across || R() < 0.5 ? -1 : 1)
            return
          }
        }
      }
    }
  }

  // 2. Geometry. Six slabs, one per material, shared by every square.
  // Made when the first square is built.
  let slabs = null
  const make = (paint = stocks()) => ({
    plaster: new Slab(district, paint.plaster, 'Back premises · plaster'),
    brick: new Slab(district, paint.brick, 'Back premises · brick'),
    tiles: new Slab(district, paint.tiles, 'Back premises · tiles'),
    straw: new Slab(district, paint.straw, 'Back premises · thatch'),
    wood: new Slab(district, paint.wood, 'Back premises · boards'),
    // Framing, doors and windows lie flat on the walls: no shadow of their own.
    trim: new Slab(district, paint.wood, 'Back premises · framing', false),
  })

  function* build(c) {
    const b = new Frame(district)
    const root = new T.Group()
    root.name = 'Back premises'
    c.marks = []
    let made = 0
    for (const it of c.items) {
      b.local(it.x, it.y, it.z, it.a, () => draw(b, it, c.marks, root))
      if (++made % 3 === 0) yield
    }
    yield
    const box = new T.Box3(new T.Vector3(c.x - side / 2 - 12, -20, c.z - side / 2 - 12), new T.Vector3(c.x + side / 2 + 12, 40, c.z + side / 2 + 12))
    slabs ??= make()
    for (const [key, bin] of b.bins) slabs[key].put(c.k, bin, box)
    b.bins.clear()
    c.root = root
    district.add(root)
  }
  function retire(c) {
    c.job = null
    for (const s of Object.values(slabs || {})) s.drop(c.k)
    if (c.root) c.root.removeFromParent()
    for (const m of c.marks || []) unmark(m)
    c.root = c.marks = null
  }
  let working = null

  return {
    name: 'outbuildings',
    update(p, instant) {
      if (waiting && heart.ready) {
        settle(waiting)
        waiting = null
      }
      const i = floor(p.x / side), j = floor(p.z / side)
      for (let u = -2; u <= 2; u++)
        for (let v = -2; v <= 2; v++) {
          const c = squares.get((i + u) * 4096 + j + v)
          if (!c || live.has(c) || hypot(c.x - p.x, c.z - p.z) > near) continue
          live.add(c)
          const job = build(c)
          c.job = { next: () => job.next().done }
          if (instant) while (c.job && !c.job.next()) continue
          if (instant) c.job = null
        }
      if (!working?.job) {
        working = null
        let best = Infinity
        for (const c of live)
          if (c.job) {
            const d = hypot(c.x - p.x, c.z - p.z)
            if (d < best) {
              best = d
              working = c
            }
          }
      }
      if (working?.job) {
        const until = performance.now() + 1.5
        while (working.job && performance.now() < until) if (working.job.next()) working.job = null
      }
      for (const c of live)
        if (hypot(c.x - p.x, c.z - p.z) > far) {
          retire(c)
          live.delete(c)
        }
    },
    fixed: true,
    blocked(x, z, r = 0.28) {
      for (const q of walls.get(binKey(floor(x / 16), floor(z / 16))) || []) if (inside(q, x, z, r)) return true
      return false
    },
    // Whether a building would hide Will from an eye here.
    screens(x, y, z) {
      for (const q of walls.get(binKey(floor(x / 16), floor(z / 16))) || [])
        if (inside(q, x, z, 0.16) && y < q.y + q.top + 0.1) return true
      return false
    },
    dispose() {
      for (const c of live) retire(c)
      live.clear()
      working = null
      for (const s of Object.values(slabs || {})) s.dispose()
      slabs = null
    },
    // For tests and the notes: what stands, by kind.
    census() {
      const n = {}
      for (const it of items) n[it.kind] = (n[it.kind] || 0) + 1
      return n
    },
    items,
  }
}

// ---------------------------------------------------------------------
// Drawing. Each building is drawn in its own axes: origin on the ground at
// its middle, x across, z along its length (the ridge), y up. The Frame's
// skins are the slab names above.

const shade = (hex, k) => {
  const r = min(255, ((hex >> 16) & 255) * k), g = min(255, ((hex >> 8) & 255) * k), b = min(255, (hex & 255) * k)
  return (r << 16) | (g << 8) | b
}

// A wall from p to q seen from outside. tops is the line of its top,
// [[t, y], ...] from t = 0 to its length.
function wallOf(p, q) {
  const len = hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / len, dz = (q[1] - p[1]) / len
  let nx = dz, nz = -dx
  // Outward is away from the middle of the building.
  if (nx * (p[0] + q[0]) + nz * (p[1] + q[1]) < 0) {
    nx = -nx
    nz = -nz
  }
  return { p, len, dx, dz, nx, nz }
}
const pt = (W, t, y, off = 0) => [W.p[0] + W.dx * t + W.nx * off, y, W.p[1] + W.dz * t + W.nz * off]
// The run of t over which the top of the wall stands above y.
function span(tops, y) {
  let lo = Infinity, hi = -Infinity
  for (let i = 1; i < tops.length; i++) {
    const [t0, h0] = tops[i - 1], [t1, h1] = tops[i]
    if (h0 < y && h1 < y) continue
    let a = t0, b = t1
    if (h0 < y) a = t0 + ((y - h0) / (h1 - h0)) * (t1 - t0)
    else if (h1 < y) b = t0 + ((y - h0) / (h1 - h0)) * (t1 - t0)
    lo = min(lo, a)
    hi = max(hi, b)
  }
  return lo < hi ? [lo, hi] : null
}
const topAt = (tops, t) => {
  for (let i = 1; i < tops.length; i++) {
    const [t0, h0] = tops[i - 1], [t1, h1] = tops[i]
    if (t <= t1 + 1e-6) return h0 + ((t - t0) / max(1e-6, t1 - t0)) * (h1 - h0)
  }
  return tops[tops.length - 1][1]
}
// A face of four corners, any two of which may meet. The batch takes its
// normal from the first, second and last corners, so a meeting pair must
// not include the first.
function quad(b, p, q, r, s, tint, skin) {
  const same = (a, c) => abs(a[0] - c[0]) + abs(a[1] - c[1]) + abs(a[2] - c[2]) < 1e-5
  if (same(p, s) || same(p, q)) b.face(q, r, s, s, tint, skin)
  else b.face(p, q, r, s, tint, skin)
}
// A flat strip on the wall face from (t0, y0) to (t1, y1).
function member(b, W, t0, y0, t1, y1, wd, tint, off = 0.03, skin = 'trim') {
  const et = t1 - t0, ey = y1 - y0, L = hypot(et, ey)
  if (L < 0.01) return
  const ft = (-ey / L) * wd / 2, fy = (et / L) * wd / 2
  b.face(pt(W, t0 - ft, y0 - fy, off), pt(W, t1 - ft, y1 - fy, off), pt(W, t1 + ft, y1 + fy, off), pt(W, t0 + ft, y0 + fy, off), tint, skin)
}
// A rectangle flat on the wall: a door, a window, a patch of render.
function panel(b, W, t0, t1, y0, y1, tint, skin = 'trim', off = 0.035) {
  b.face(pt(W, t0, y0, off), pt(W, t1, y0, off), pt(W, t1, y1, off), pt(W, t0, y1, off), tint, skin)
}

// One wall in a given finish. holes are the openings, drawn over it.
function wall(b, W, tops, L, holes = [], from = 0) {
  const hmin = min(...tops.map((t) => t[1])), hmax = max(...tops.map((t) => t[1]))
  const plinth = L.walls === 'boards' || L.walls === 'wattle' || L.walls === 'plaster' || L.walls === 'nogging' ? 0.35 : 0
  // A low brick footing, run down to the lowest ground under the building.
  if (plinth || from < -0.05) b.face(pt(W, 0, from - 0.15, 0.04), pt(W, W.len, from - 0.15, 0.04), pt(W, W.len, plinth || 0.05, 0.04), pt(W, 0, plinth || 0.05, 0.04), shade(L.brick, 0.86), 'brick')
  const y0 = plinth
  if (L.walls === 'boards') {
    // Weatherboards, each lapped over the one below.
    const row = 0.3
    for (let y = y0, k = 0; y < hmax - 0.02; y += row, k++) {
      const lo = span(tops, y), hi = span(tops, min(hmax, y + row))
      if (!lo) break
      const up = hi || [(lo[0] + lo[1]) / 2, (lo[0] + lo[1]) / 2]
      const tint = L.board[(k * 7 + (L.mend && k > 2 && k < 6 ? 3 : 0)) % L.board.length]
      b.face(pt(W, lo[0], y, 0.05), pt(W, lo[1], y, 0.05), pt(W, up[1], y + row, 0.012), pt(W, up[0], y + row, 0.012), tint, 'wood')
    }
    for (const t of [0.06, W.len - 0.06]) member(b, W, t, y0, t, topAt(tops, t) - 0.05, 0.14, shade(L.board[0], 0.8), 0.06)
  } else {
    const skin = L.walls === 'brick' ? 'brick' : L.walls === 'nogging' ? 'brick' : 'plaster'
    const tint = skin === 'brick' ? L.brick : L.wash
    const lower = L.walls === 'lower' ? min(hmin, 2.6) : 0
    if (lower) b.face(pt(W, 0, 0.02, 0), pt(W, W.len, 0.02, 0), pt(W, W.len, lower, 0), pt(W, 0, lower, 0), L.brick, 'brick')
    const base = lower || y0
    b.face(pt(W, 0, base, 0), pt(W, W.len, base, 0), pt(W, W.len, hmin, 0), pt(W, 0, hmin, 0), tint, skin)
    for (let i = 1; i < tops.length; i++) {
      const [t0, h0] = tops[i - 1], [t1, h1] = tops[i]
      if (h0 > hmin + 0.01 || h1 > hmin + 0.01) quad(b, pt(W, t0, hmin, 0), pt(W, t1, hmin, 0), pt(W, t1, h1, 0), pt(W, t0, h0, 0), tint, skin)
    }
    // Timber framing over plaster, nogging and the upper part of a wall on
    // a brick ground floor. Wattle walls show their posts only.
    if (L.walls !== 'brick') {
      const oak = L.oak, f = lower || y0
      for (const t of [0.09, W.len - 0.09]) member(b, W, t, f, t, topAt(tops, t) - 0.04, 0.2, oak)
      member(b, W, 0, f + 0.08, W.len, f + 0.08, 0.17, oak)
      member(b, W, 0, hmin - 0.08, W.len, hmin - 0.08, 0.17, oak)
      if (L.walls !== 'wattle') {
        const rail = f + (hmin - f) * 0.5
        const step = L.studs === 'close' ? 0.55 : 1.15
        const n = max(1, round(W.len / step))
        const clear = (t) => holes.every((h) => abs(t - h.t) > h.w / 2 + 0.08)
        for (let i = 1; i < n; i++) {
          const t = (W.len * i) / n
          if (clear(t)) member(b, W, t, f + 0.1, t, hmin - 0.1, 0.15, oak)
        }
        if (L.studs !== 'close' && hmin - f > 1.8) member(b, W, 0.1, rail, W.len - 0.1, rail, 0.14, oak)
        if (L.studs === 'braced' && W.len > 2.2) {
          member(b, W, 0.15, f + 0.2, min(1.2, W.len / 2), hmin - 0.15, 0.13, oak)
          member(b, W, W.len - 0.15, f + 0.2, W.len - min(1.2, W.len / 2), hmin - 0.15, 0.13, oak)
        }
        // Gable: a collar and a king post.
        if (hmax > hmin + 0.6) {
          const tm = tops.reduce((a, t) => (t[1] > a[1] ? t : a))[0]
          member(b, W, tm, hmin, tm, hmax - 0.15, 0.15, oak)
        }
      } else {
        for (let t = 1.1; t < W.len - 0.6; t += 1.1) member(b, W, t, f, t, hmin - 0.05, 0.16, oak)
      }
    }
    // Rain-washed and patched: a pale mend in the render.
    if (L.mend && skin === 'plaster' && W.len > 2) panel(b, W, W.len * 0.25, W.len * 0.25 + 0.9, 0.6, 1.5, shade(L.wash, 1.06), 'plaster', 0.012)
  }
  for (const h of holes) hole(b, W, h, L)
}
// A door, a window, a loft door or an open bay.
function hole(b, W, h, L) {
  const t0 = h.t - h.w / 2, t1 = h.t + h.w / 2, y0 = h.y, y1 = h.y + h.h
  const oak = L.oak
  if (h.kind === 'door') {
    panel(b, W, t0, t1, y0, y1, h.tint ?? L.door, 'wood', 0.04)
    for (const y of [y0 + 0.3, y1 - 0.35]) member(b, W, t0 + 0.05, y, t1 - 0.05, y, 0.08, 0x2f2622, 0.05)
    for (const t of [t0 - 0.06, t1 + 0.06]) member(b, W, t, y0, t, y1 + 0.08, 0.13, oak, 0.045)
    member(b, W, t0 - 0.12, y1 + 0.06, t1 + 0.12, y1 + 0.06, 0.14, oak, 0.045)
  } else if (h.kind === 'window') {
    panel(b, W, t0, t1, y0, y1, dark)
    member(b, W, t0 - 0.06, y0 - 0.03, t1 + 0.06, y0 - 0.03, 0.09, oak, 0.05)
    member(b, W, t0 - 0.04, y1 + 0.03, t1 + 0.04, y1 + 0.03, 0.08, oak, 0.05)
    const n = max(1, round(h.w / 0.32))
    for (let i = 1; i < n; i++) member(b, W, t0 + (h.w * i) / n, y0, t0 + (h.w * i) / n, y1, 0.04, oak, 0.045)
    // A shutter hanging open beside it on some.
    if (h.shutter) b.face(pt(W, t1 + 0.02, y0, 0.05), pt(W, t1 + 0.02, y1, 0.05), pt(W, t1 + 0.1, y1, 0.05 + h.w * 0.9), pt(W, t1 + 0.1, y0, 0.05 + h.w * 0.9), L.door, 'wood')
  } else if (h.kind === 'loft') {
    // A loft door, open, with hay showing behind it.
    panel(b, W, t0, t1, y0, y1, 0x2a2219)
    panel(b, W, t0 + 0.06, t1 - 0.06, y0, y0 + h.h * 0.55, 0xb79c5c, 'straw', 0.03)
    b.face(pt(W, t0, y0, 0.05), pt(W, t0, y1, 0.05), pt(W, t0 - 0.06, y1, 0.05 + h.w * 0.95), pt(W, t0 - 0.06, y0, 0.05 + h.w * 0.95), L.door, 'wood')
    member(b, W, t0 - 0.1, y1 + 0.05, t1 + 0.1, y1 + 0.05, 0.12, oak, 0.05)
  } else {
    // An open bay: dark within.
    panel(b, W, t0, t1, y0, y1, 0x231d17)
  }
}

// Roofs. A gable roof with its ridge along z over walls w apart. o.drop
// lowers one end of the ridge, o.sag its middle.
function gable(b, w, d, eave, rise, L, o = {}) {
  const over = o.over ?? 0.32, verge = o.verge ?? 0.22, slope = rise / (w / 2)
  const hw = w / 2 + over, skin = L.roof === 'straw' ? 'straw' : L.roof === 'wood' ? 'wood' : 'tiles'
  const tint = skin === 'straw' ? L.straw : skin === 'wood' ? L.shingle[1] : L.tile
  const zs = [-d / 2 - (o.joined === -1 ? 0 : verge), 0, d / 2 + (o.joined === 1 ? 0 : verge)]
  const drop = [L.tilt > 0 ? L.tilt : 0, L.sag, L.tilt < 0 ? -L.tilt : 0]
  const ridge = drop.map((k) => eave + rise - k), eaves = drop.map((k) => eave - over * slope - k * 0.6)
  for (const s of [-1, 1])
    for (let k = 0; k < 2; k++) {
      const q = [[s * hw, eaves[k], zs[k]], [s * hw, eaves[k + 1], zs[k + 1]], [0, ridge[k + 1], zs[k + 1]], [0, ridge[k], zs[k]]]
      b.face(...q, shade(tint, s < 0 ? 0.97 : 1.02), skin)
      if (L.patch && k === (s > 0 ? 0 : 1) && skin !== 'wood') {
        // A patch of newer or older tiles (or fresh straw) laid over it.
        const P = (f, g) => {
          const e = [q[0][0] + (q[1][0] - q[0][0]) * g, q[0][1] + (q[1][1] - q[0][1]) * g, q[0][2] + (q[1][2] - q[0][2]) * g]
          const r = [q[3][0] + (q[2][0] - q[3][0]) * g, q[3][1] + (q[2][1] - q[3][1]) * g, q[3][2] + (q[2][2] - q[3][2]) * g]
          return [e[0] + (r[0] - e[0]) * f, e[1] + (r[1] - e[1]) * f + 0.035, e[2] + (r[2] - e[2]) * f]
        }
        const f0 = 0.2 + 0.2 * L.patchAt, g0 = 0.15 + 0.4 * L.patchAt
        b.face(P(f0, g0), P(f0, g0 + 0.3), P(f0 + 0.35, g0 + 0.3), P(f0 + 0.35, g0), skin === 'straw' ? shade(L.straw, 1.12) : L.mended, skin)
      }
    }
  if (skin === 'straw') {
    // Thatch is thick: its edges show, and a ridge is laid over the top.
    for (const s of [-1, 1]) b.face([s * hw, eaves[0], zs[0]], [s * hw, eaves[2], zs[2]], [s * (hw - 0.05), eaves[2] - 0.3, zs[2]], [s * (hw - 0.05), eaves[0] - 0.3, zs[0]], shade(tint, 0.8), 'straw')
    for (const [k, z] of [[0, zs[0]], [2, zs[2]]])
      if (o.joined !== (k ? 1 : -1))
        for (const s of [-1, 1]) b.face([s * hw, eaves[k], z], [0, ridge[k], z], [0, ridge[k] - 0.3, z], [s * hw, eaves[k] - 0.3, z], shade(tint, 0.85), 'straw')
    for (let k = 0; k < 2; k++) b.beam([0, ridge[k] + 0.06, zs[k]], [0, ridge[k + 1] + 0.06, zs[k + 1]], 0.26, 0.5, shade(tint, 0.88), 'straw')
  } else {
    for (let k = 0; k < 2; k++) b.beam([0, ridge[k] + 0.04, zs[k]], [0, ridge[k + 1] + 0.04, zs[k + 1]], 0.13, 0.26, shade(tint, skin === 'tiles' ? 0.82 : 0.9), skin)
    // Barge boards on the open gables.
    for (const [k, z] of [[0, zs[0]], [2, zs[2]]])
      if (o.joined !== (k ? 1 : -1))
        for (const s of [-1, 1]) b.face([s * hw, eaves[k], z], [0, ridge[k], z], [0, ridge[k] - 0.2, z], [s * hw, eaves[k] - 0.2, z], L.oak, 'trim')
  }
  return ridge
}
// A single slope, high at z = +d/2 and falling to z = -d/2.
function pent(b, w, d, hi, lo, L, o = {}) {
  const over = 0.3, verge = o.verge ?? 0.15, slope = (hi - lo) / d
  const skin = L.roof === 'straw' ? 'straw' : L.roof === 'wood' ? 'wood' : 'tiles'
  const tint = skin === 'straw' ? L.straw : skin === 'wood' ? L.shingle[1] : L.tile
  const z0 = -d / 2 - over, y0 = lo - over * slope, z1 = d / 2 + (o.joined ? 0.02 : 0.2), y1 = hi + (o.joined ? 0 : 0.2 * slope)
  const xs = [-w / 2 - verge, 0, w / 2 + verge]
  for (let k = 0; k < 2; k++) {
    const sag = k ? L.tilt * 0.4 : 0
    if (skin === 'wood') {
      // Boards laid down the slope.
      const n = max(2, round((xs[k + 1] - xs[k]) / 0.3))
      for (let i = 0; i < n; i++) {
        const a = xs[k] + ((xs[k + 1] - xs[k]) * i) / n, c = a + (xs[k + 1] - xs[k]) / n - 0.015
        b.face([a, y0 - sag, z0], [c, y0 - sag, z0], [c, y1, z1], [a, y1, z1], L.shingle[(i + k) % L.shingle.length], 'wood')
      }
    } else b.face([xs[k], y0 - sag, z0], [xs[k + 1], y0 - sag, z0], [xs[k + 1], y1, z1], [xs[k], y1, z1], shade(tint, k ? 1 : 0.95), skin)
  }
  if (L.patch && skin === 'tiles') b.face([xs[0] * 0.5, y0 + (y1 - y0) * 0.3 + 0.035, z0 + (z1 - z0) * 0.3], [xs[0] * 0.5 + 1, y0 + (y1 - y0) * 0.3 + 0.035, z0 + (z1 - z0) * 0.3], [xs[0] * 0.5 + 1, y0 + (y1 - y0) * 0.65 + 0.035, z0 + (z1 - z0) * 0.65], [xs[0] * 0.5, y0 + (y1 - y0) * 0.65 + 0.035, z0 + (z1 - z0) * 0.65], L.mended, 'tiles')
  if (skin === 'straw') b.face([xs[0], y0, z0], [xs[2], y0, z0], [xs[2], y0 - 0.28, z0 + 0.02], [xs[0], y0 - 0.28, z0 + 0.02], shade(tint, 0.8), 'straw')
}
// Four slopes to a point.
function pyramid(b, w, d, eave, rise, L, skin = 'tiles') {
  const over = 0.28, x = w / 2 + over, z = d / 2 + over, y = eave - over * (rise / (w / 2)), top = [0, eave + rise, 0]
  const tint = skin === 'straw' ? L.straw : L.tile
  const c = [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]]
  for (let i = 0; i < 4; i++) b.face(c[i], c[(i + 1) % 4], top, top, shade(tint, 0.94 + 0.04 * i), skin)
}
function stack(b, x, z, y0, y1, w, d, L) {
  b.box(x, (y0 + y1) / 2, z, w, y1 - y0, d, L.brick, null, 'brick')
  b.box(x, y1 + 0.09, z, w + 0.14, 0.18, d + 0.14, shade(L.brick, 0.8), null, 'brick')
  // The top courses blackened by the smoke.
  b.box(x, y1 + 0.32, z, w * 0.82, 0.3, d * 0.8, 0x6f625a, null, 'brick')
}
// A louvre on the ridge to let out smoke or steam.
function louvre(b, z, y, L) {
  b.box(0, y + 0.3, z, 0.85, 0.6, 0.85, 0x4c4036, null, 'wood')
  for (const s of [-1, 1]) for (const k of [0.2, 0.4]) b.box(s * 0.43, y + k, z, 0.02, 0.05, 0.8, 0x2a221b, null, 'trim')
  const c = [[-0.6, y + 0.6, z - 0.6], [0.6, y + 0.6, z - 0.6], [0.6, y + 0.6, z + 0.6], [-0.6, y + 0.6, z + 0.6]], top = [0, y + 1.05, z]
  for (let i = 0; i < 4; i++) b.face(c[i], c[(i + 1) % 4], top, top, L.tile, 'tiles')
}
// A raking shore against a wall that leans.
function shore(b, x, z, nx, nz, h) {
  b.beam([x + nx * 1.6, 0, z + nz * 1.6], [x + nx * 0.06, h, z + nz * 0.06], 0.14, 0.14, 0x6d6251, 'wood')
  b.box(x + nx * 1.6, 0.05, z + nz * 1.6, 0.3, 0.1, 0.3, 0x5a4f44, null, 'wood')
}

// The four walls of a w by d box, as [wall, side name].
function sides4(w, d) {
  return {
    'z+': wallOf([-w / 2, d / 2], [w / 2, d / 2]),
    'x+': wallOf([w / 2, d / 2], [w / 2, -d / 2]),
    'z-': wallOf([w / 2, -d / 2], [-w / 2, -d / 2]),
    'x-': wallOf([-w / 2, -d / 2], [-w / 2, d / 2]),
  }
}
// Doors and windows spread along a wall of length len: kinds is a list.
function along(len, kinds, R, y = 0) {
  const out = []
  const n = kinds.length
  for (let i = 0; i < n; i++) {
    const k = kinds[i]
    const t = (len * (i + 0.5 + (R() - 0.5) * 0.3)) / n
    if (k === 'door') out.push({ kind: 'door', t, y: 0.02 + y, w: 0.95, h: 1.95 })
    else if (k === 'window') out.push({ kind: 'window', t, y: y + 1.05, w: 0.6 + R() * 0.4, h: 0.55 + R() * 0.25, shutter: R() < 0.3 })
    else if (k === 'upper') out.push({ kind: 'window', t, y: y + 3.4, w: 0.6 + R() * 0.5, h: 0.6 + R() * 0.2 })
    else if (k === 'loft') out.push({ kind: 'loft', t, y: y + 2.4, w: 1.1, h: 1.1 })
    else if (k === 'vent') out.push({ kind: 'window', t, y: y + 1.6, w: 0.5, h: 0.3 })
  }
  return out.filter((h) => h.t - h.w / 2 > 0.25 && h.t + h.w / 2 < len - 0.25)
}

// A range with a gable roof: walls, roof, openings, stack and the rest.
// holes maps a side to its openings. joined is +1 where the +z end is built
// against a house, and that end has no wall or gable of its own.
function range(b, it, L, { w, d, eave, rise, holes = {}, joined = 0, stack: chimney = null, louvres = 0, from = 0 }) {
  const S = sides4(w, d)
  const ridge = eave + rise
  for (const [name, W] of Object.entries(S)) {
    if (joined === 1 && name === 'z+') continue
    const end = name === 'z+' || name === 'z-'
    const drop = name === 'z-' ? max(0, L.tilt) : name === 'z+' ? max(0, -L.tilt) : 0
    const tops = end ? [[0, eave - drop * 0.6], [W.len / 2, ridge - drop], [W.len, eave - drop * 0.6]] : [[0, eave], [W.len / 2, eave - L.sag * 0.5], [W.len, eave]]
    wall(b, W, tops, L, holes[name] || [], from)
  }
  gable(b, w, d, eave, rise, L, { joined })
  if (chimney) {
    const { x, z, outside } = chimney
    if (outside) stack(b, x, z, from - 0.1, ridge + 0.5, 1.3, 0.75, L)
    else stack(b, x, z, ridge - 0.8, ridge + 0.7, 0.85, 0.6, L)
  }
  for (let i = 0; i < louvres; i++) louvre(b, (d * (i + 1)) / (louvres + 1) - d / 2, ridge - L.sag * (1 - abs((d * (i + 1)) / (louvres + 1) - d / 2) / d * 2), L)
  if (L.prop) {
    shore(b, w / 2, d * 0.15, 1, 0, eave * 0.75)
  }
}

// Each kind of building.
function draw(b, it, marks, root) {
  const R = rng(it.R)
  for (let i = 0; i < 3; i++) R()
  const L = {
    ...it.look,
    door: doors[floor(R() * doors.length)],
    mended: mended[floor(R() * mended.length)],
    patchAt: R(),
    mend: R() < 0.35,
  }
  // A small allowance for ground that falls away under the building.
  const from = -it.drop
  const tag = (thing, y, r, tall = 0) => {
    const m = mark({ frame: b.frame, g: root }, 0, y, 0, r, thing, tall)
    if (m) marks.push(m)
  }
  const { w, d } = it
  switch (it.kind) {
    case 'wing': {
      const yard = it.door > 0 ? 'x+' : 'x-', blind = it.door > 0 ? 'x-' : 'x+'
      const kinds = it.storeys === 2 ? ['window', 'door', 'window'] : d > 4.4 ? ['door', 'window', 'window'] : ['window', 'door']
      const holes = { [yard]: along(d, kinds, R), 'z-': along(w, it.stack ? [] : ['window'], R) }
      if (it.storeys === 2) holes[yard].push(...along(d, ['upper', 'upper'], R))
      if (R() < 0.4) holes[blind] = along(d, ['vent'], R)
      if (it.pent) {
        const S = sides4(w, d)
        const hi = it.eave + it.rise * 0.7, lo = it.eave
        wall(b, S['z-'], [[0, lo], [w, lo]], L, holes['z-'], from)
        wall(b, S['x+'], [[0, hi], [d, lo]], L, holes['x+'] || [], from)
        wall(b, S['x-'], [[0, lo], [d, hi]], L, holes['x-'] || [], from)
        pent(b, w, d, hi, lo, { ...L, roof: L.roof === 'straw' ? 'tiles' : L.roof }, { joined: true })
        if (it.stackEnd) stack(b, 0, -d / 2 - 0.36, from - 0.1, hi + 0.9, 1.3, 0.75, L)
      } else {
        // The kitchen hearth backs on to the far gable, its stack outside.
        range(b, it, L, { w, d, eave: it.eave, rise: it.rise, holes, joined: 1, stack: it.stackEnd ? { x: 0, z: -d / 2 - 0.36, outside: true } : null, from })
      }
      tag(notes.wing, it.eave / 2, max(w, d) / 2, it.eave / 2)
      break
    }
    case 'outshut': {
      const S = sides4(w, d)
      const holes = { 'z-': along(w, w > 2.6 ? ['door', 'window'] : ['door'], R) }
      if (d > 1.6 && R() < 0.4) holes['x+'] = along(d, ['vent'], R)
      wall(b, S['z-'], [[0, it.lo], [w, it.lo]], L, holes['z-'], from)
      wall(b, S['x+'], [[0, it.hi], [d, it.lo]], L, holes['x+'] || [], from)
      wall(b, S['x-'], [[0, it.lo], [d, it.hi]], L, [], from)
      pent(b, w, d, it.hi, it.lo, L, { joined: true })
      tag(notes.outshut, it.lo / 2, max(w, d) / 2)
      break
    }
    case 'gallery': {
      // Posts, a floor of boards, a rail and a pent roof against the house.
      const n = max(2, round(w / 2.2))
      for (let i = 0; i <= n; i++) {
        const x = -w / 2 + 0.12 + ((w - 0.24) * i) / n
        b.box(x, it.roof / 2, -d / 2 + 0.1, 0.18, it.roof, 0.18, L.oak, [0, 0, (R() - 0.5) * 0.03], 'wood')
        // A bracket under the floor.
        b.beam([x, it.floor - 0.7, -d / 2 + 0.12], [x, it.floor - 0.1, d / 2 - 0.05], 0.1, 0.1, L.oak, 'wood')
      }
      b.box(0, it.floor, 0, w, 0.16, d, shade(L.oak, 1.1), null, 'wood')
      const boarded = R() < 0.5
      if (boarded) {
        const W = wallOf([-w / 2, -d / 2], [w / 2, -d / 2])
        for (let y = it.floor + 0.08, k = 0; y < it.floor + 1; y += 0.25, k++) b.face(pt(W, 0, y, 0.03), pt(W, w, y, 0.03), pt(W, w, y + 0.25, 0.01), pt(W, 0, y + 0.25, 0.01), L.board[k % L.board.length], 'wood')
      } else {
        b.box(0, it.floor + 0.95, -d / 2 + 0.1, w, 0.08, 0.1, L.oak, null, 'wood')
        const W = wallOf([-w / 2, -d / 2 + 0.1], [w / 2, -d / 2 + 0.1])
        for (let t = 0.2; t < w - 0.1; t += 0.22) member(b, W, t, it.floor + 0.08, t, it.floor + 0.92, 0.06, L.oak, 0.02, 'wood')
      }
      pent(b, w, d, it.roof + 0.35, it.roof - 0.15, { ...L, roof: L.roof === 'straw' ? 'tiles' : L.roof }, { joined: true })
      // Doors from the gallery into the house.
      const back = wallOf([w / 2, d / 2], [-w / 2, d / 2])
      panel(b, back, w * 0.3, w * 0.3 + 0.85, it.floor + 0.08, it.floor + 2, L.door, 'wood', 0.02)
      tag(notes.gallery, it.floor + 1, w / 2)
      break
    }
    case 'turret': {
      const S = sides4(w, d)
      const top = it.top - 1.3
      for (const [name, W] of Object.entries(S)) {
        if (name === 'z+') continue
        const holes = name === 'z-' ? [{ kind: 'door', t: W.len / 2, y: 0.02, w: 0.85, h: 1.9 }, { kind: 'window', t: W.len / 2, y: 3.6, w: 0.45, h: 0.6 }] : [{ kind: 'window', t: W.len / 2, y: 2.4 + (name === 'x+' ? 2.2 : 0), w: 0.4, h: 0.55 }]
        wall(b, W, [[0, top], [W.len, top]], L, holes, from)
      }
      pyramid(b, w, d, top, 1.3, L)
      b.box(0, top + 1.45, 0, 0.08, 0.5, 0.08, 0x3b322c, null, 'trim')
      tag(notes.turret, top / 2, 1.2, top / 2)
      break
    }
    case 'kitchen': case 'brewhouse': case 'chandler': {
      const yard = it.front
      const brew = it.kind === 'brewhouse'
      const rise = w * (0.48 + 0.12 * R())
      const L2 = it.kind === 'chandler' ? { ...L, walls: 'brick' } : L
      const holes = {}
      const long = yard[0] === 'x'
      holes[yard] = along(long ? d : w, long ? ['window', 'door', 'window'].slice(0, d > 4.5 ? 3 : 2) : ['door'], R)
      if (long) {
        holes[it.stackEnd > 0 ? 'z-' : 'z+'] = along(w, ['window'], R)
        holes[yard === 'x-' ? 'x+' : 'x-'] = along(d, ['vent'], R)
      }
      range(b, it, L2, {
        w, d, eave: it.eave, rise, holes, from,
        stack: { x: 0, z: it.stackEnd * (d / 2 + 0.36), outside: true },
        louvres: brew ? 1 + (d > 7 ? 1 : 0) : 0,
      })
      if (it.kind === 'chandler') stack(b, w / 2 - 0.4, 0, it.eave, it.eave + rise + 1.6, 0.7, 0.7, L)
      tag(notes[it.kind], it.eave / 2, max(w, d) / 2, it.eave / 2)
      break
    }
    case 'stable': case 'barn': case 'cowhouse': {
      const yard = it.front, long = yard[0] === 'x'
      const rise = w * (L.roof === 'straw' ? 0.62 : 0.5) * (0.9 + 0.2 * R())
      const holes = {}
      if (it.kind === 'barn') {
        // The great doors in the middle of the long side, for a loaded wain.
        const len = long ? d : w
        holes[yard] = [{ kind: 'door', t: len / 2, y: 0.02, w: 2.6, h: min(it.eave - 0.3, 3.2), tint: shade(L.door, 1.1) }]
        holes[{ 'x+': 'x-', 'x-': 'x+', 'z+': 'z-', 'z-': 'z+' }[yard]] = [{ kind: 'door', t: len / 2, y: 0.02, w: 2.2, h: 2.4, tint: L.door }]
      } else if (it.kind === 'stable') {
        holes[yard] = along(long ? d : w, long ? ['door', 'vent', 'door'] : ['door'], R)
        holes[yard].push({ kind: 'loft', t: (long ? d : w) / 2, y: it.eave - 1.25, w: 1.1, h: 1.0 })
      } else holes[yard] = along(long ? d : w, ['door', 'vent', 'vent', 'door'].slice(0, d > 7 ? 4 : 3), R)
      range(b, it, L, { w, d, eave: it.eave, rise, holes, from })
      tag(notes[it.kind], it.eave / 2, max(w, d) / 2, it.eave / 2)
      break
    }
    case 'hovel': case 'cooper': case 'joiner': case 'forge': case 'dyer': case 'tanner': {
      // Open on the yard side under a single slope, or a gable on posts.
      const yard = it.front
      const turn = { 'z+': 0, 'x-': -PI / 2, 'x+': PI / 2, 'z-': PI }[yard]
      // Draw in axes turned so the open side faces +z.
      const ww = yard[0] === 'x' ? d : w, dd = yard[0] === 'x' ? w : d
      b.local(0, 0, 0, turn, () => openShed(b, it, L, R, ww, dd, from))
      tag(notes[it.kind], 1.2, max(w, d) / 2)
      break
    }
    case 'sty': {
      const S = sides4(w, d)
      for (const [name, W] of Object.entries(S)) wall(b, W, [[0, 0.95], [W.len, 0.95]], { ...L, walls: L.walls === 'boards' ? 'boards' : 'brick' }, [], from)
      b.local(0, 0, -d / 4, 0, () => pent(b, w, d / 2, 1.7, 1.25, L))
      for (const s of [-1, 1]) b.box(s * (w / 2 - 0.1), 0.85, 0, 0.12, 1.7, 0.12, L.oak, null, 'wood')
      // The trough.
      b.box(0, 0.12, d / 2 - 0.4, 1.2, 0.24, 0.36, 0x5c4a3a, null, 'wood')
      tag(notes.sty, 0.6, max(w, d) / 2)
      break
    }
    case 'dovecote': {
      const S = sides4(w, d), top = it.eave
      for (const [name, W] of Object.entries(S)) {
        const holes = name === it.front ? [{ kind: 'door', t: W.len / 2, y: 0.02, w: 0.8, h: 1.7 }] : []
        wall(b, W, [[0, top], [W.len, top]], { ...L, walls: 'brick' }, holes, from)
        // A string course, and a row of flight holes under the eaves.
        member(b, W, 0, top - 1.2, W.len, top - 1.2, 0.12, shade(L.brick, 0.8), 0.03, 'brick')
        for (let t = 0.4; t < W.len - 0.3; t += 0.42) panel(b, W, t, t + 0.14, top - 0.8, top - 0.62, dark)
      }
      pyramid(b, w, d, top, w * 0.45, L)
      louvre(b, 0, top + w * 0.45 - 0.35, L)
      tag(notes.dovecote, top / 2, w / 2, top / 2)
      break
    }
    case 'garden': {
      const S = sides4(w, d), top = it.eave
      for (const [name, W] of Object.entries(S)) {
        const holes = [{ kind: 'window', t: W.len / 2, y: 3.0, w: 0.9, h: 0.9 }]
        if (name === it.front) holes.push({ kind: 'door', t: W.len / 2, y: 0.02, w: 0.9, h: 2 })
        else holes.push({ kind: 'window', t: W.len / 2, y: 1.0, w: 0.8, h: 0.8 })
        wall(b, W, [[0, top], [W.len, top]], { ...L, walls: L.walls === 'boards' || L.walls === 'wattle' ? 'plaster' : L.walls }, holes, from)
      }
      pyramid(b, w, d, top, 1.4, L)
      // A turret with a lantern and a vane on the top.
      const t = top + 1.1
      b.box(0, t + 0.5, 0, 1.0, 1.0, 1.0, L.wash, null, 'plaster')
      for (const [x, z] of [[0, 0.51], [0, -0.51], [0.51, 0], [-0.51, 0]]) b.box(x, t + 0.55, z, abs(x) ? 0.02 : 0.5, 0.5, abs(z) ? 0.02 : 0.5, dark, null, 'trim')
      const c = [[-0.65, t + 1, -0.65], [0.65, t + 1, -0.65], [0.65, t + 1, 0.65], [-0.65, t + 1, 0.65]], apex = [0, t + 2, 0]
      for (let i = 0; i < 4; i++) b.face(c[i], c[(i + 1) % 4], apex, apex, 0x8a8a84, 'tiles')
      b.box(0, t + 2.3, 0, 0.05, 0.6, 0.05, 0x3b322c, null, 'trim')
      b.box(0.15, t + 2.45, 0, 0.32, 0.18, 0.02, 0x8f6b3a, null, 'trim')
      tag(notes.garden, top / 2, w / 2, top / 2)
      break
    }
    case 'rents': {
      // A row of small houses under one roof, each with its own door.
      const units = it.units, each = d / units
      const rise = w * 0.55
      const S = sides4(w, d)
      const twoUp = it.eave > 4
      for (const [name, W] of Object.entries(S)) {
        const end = name === 'z+' || name === 'z-'
        const tops = end ? [[0, it.eave], [W.len / 2, it.eave + rise], [W.len, it.eave]] : [[0, it.eave], [W.len / 2, it.eave - L.sag * 0.5], [W.len, it.eave]]
        let holes = []
        // A small light at the back of each house, high up.
        if (name === 'x+') for (let i = 0; i < units; i++) if ((it.R >> i) & 1) holes.push({ kind: 'window', t: i * each + each / 2, y: twoUp ? 3.2 : 1.4, w: 0.5, h: 0.45 })
        if (name === 'x-') {
          for (let i = 0; i < units; i++) {
            const t0 = i * each
            const flip = (i + it.R) % 2 ? 1 : 0
            holes.push({ kind: 'door', t: t0 + (flip ? each - 0.7 : 0.7), y: 0.02, w: 0.85, h: 1.85 })
            holes.push({ kind: 'window', t: t0 + (flip ? 0.95 : each - 0.95), y: 1.0, w: 0.7, h: 0.6, shutter: R() < 0.4 })
            if (twoUp) holes.push({ kind: 'window', t: t0 + each / 2, y: 3.1, w: 0.75, h: 0.55 })
          }
        }
        // Each house limewashed in its own year.
        if (!end && L.walls !== 'boards' && L.walls !== 'brick') {
          for (let i = 0; i < units; i++) {
            const Wi = wallOf(pt(W, i * each, 0).filter((_, k) => k !== 1), pt(W, (i + 1) * each, 0).filter((_, k) => k !== 1))
            wall(b, Wi, [[0, it.eave], [each, it.eave]], { ...L, wash: limewash[(it.R + i * 3) % limewash.length], studs: 'square' }, holes.filter((h) => h.t >= i * each && h.t < (i + 1) * each).map((h) => ({ ...h, t: h.t - i * each })), from)
          }
        } else wall(b, W, tops, L, holes, from)
      }
      gable(b, w, d, it.eave, rise, L)
      for (let i = 1; i < units; i += 2) stack(b, 0, -d / 2 + i * each, it.eave + rise - 0.7, it.eave + rise + 0.6, 0.7, 0.5, L)
      tag(notes.rents, it.eave / 2, d / 2, it.eave / 2)
      break
    }
  }
}

// A shed open along its +z side: posts, a back and ends of boards, a
// single slope rising from the back to the open front, and what the trade
// keeps in it.
function openShed(b, it, L, R, w, d, from) {
  const hi = it.eave + 0.9 + 0.3 * R(), lo = it.eave - 0.2
  const S = sides4(w, d)
  const L2 = { ...L, walls: it.kind === 'forge' ? (R() < 0.5 ? 'brick' : 'boards') : 'boards' }
  wall(b, S['z-'], [[0, lo], [w, lo]], L2, [], from)
  wall(b, S['x+'], [[0, hi], [d, lo]], L2, [], from)
  wall(b, S['x-'], [[0, lo], [d, hi]], L2, [], from)
  const n = max(2, round(w / 2.4))
  for (let i = 0; i <= n; i++) b.box(-w / 2 + 0.1 + ((w - 0.2) * i) / n, hi / 2, d / 2 - 0.1, 0.16, hi, 0.16, L.oak, [0, 0, (R() - 0.5) * 0.04], 'wood')
  b.box(0, hi - 0.08, d / 2 - 0.1, w, 0.16, 0.18, L.oak, null, 'wood')
  pent(b, w, d, hi, lo, L)
  // Trodden earth inside.
  b.face([-w / 2, 0.03, -d / 2], [w / 2, 0.03, -d / 2], [w / 2, 0.03, d / 2], [-w / 2, 0.03, d / 2], 0x6a5a46, 'wood')
  const cask = (x, y, z, lie = false) => b.cyl(x, y, z, 0.3, 0.26, 0.8, 0x7a5c3e, 8, lie ? [PI / 2, R(), 0] : [0, R(), 0], 'wood')
  switch (it.kind) {
    case 'forge': {
      // The hearth against the back wall, its hood and stack, the anvil.
      b.box(-w / 4, 0.4, -d / 2 + 0.6, 1.3, 0.8, 1.0, shade(L.brick, 0.9), null, 'brick')
      b.box(-w / 4, 0.82, -d / 2 + 0.6, 0.6, 0.04, 0.5, 0x2a1a12, null, 'trim')
      b.box(-w / 4, 1.9, -d / 2 + 0.55, 1.4, 0.9, 0.9, shade(L.brick, 0.75), null, 'brick')
      stack(b, -w / 4, -d / 2 + 0.45, 2.3, hi + 1.2, 0.7, 0.6, L)
      b.box(w / 6, 0.3, 0.2, 0.3, 0.6, 0.3, 0x5a4f44, null, 'wood')
      b.box(w / 6, 0.66, 0.2, 0.55, 0.12, 0.2, 0x2c2a28, null, 'trim')
      b.box(w / 4 + 0.4, 0.9, -d / 2 + 0.5, 0.9, 0.5, 0.5, 0x4a3b2e, [0, 0, 0.3], 'wood')
      break
    }
    case 'cooper': {
      for (let i = 0; i < 6; i++) cask(-w / 2 + 0.5 + (i % 3) * 0.66, 0.4 + floor(i / 3) * 0.02, -d / 2 + 0.5 + floor(i / 3) * 0.7)
      cask(w / 4, 0.3, 0.5, true)
      // Staves stacked to season, and a heap of hoops.
      for (let i = 0; i < 5; i++) b.box(w / 2 - 0.5, 0.06 + i * 0.05, -d / 4 + (R() - 0.5) * 0.1, 0.12, 0.04, 1.1, 0xa58460, [0, (R() - 0.5) * 0.2, 0], 'wood')
      break
    }
    case 'joiner': {
      for (let i = 0; i < 8; i++) b.box(-w / 2 + 0.6, 0.08 + i * 0.07, (R() - 0.5) * 0.2, 0.32, 0.05, d * 0.7, i % 2 ? 0xa58460 : 0x947552, [0, 0, 0], 'wood')
      b.box(w / 6, 0.75, -d / 2 + 0.6, 1.8, 0.08, 0.5, 0x8a6e4e, null, 'wood')
      for (const s of [-1, 1]) b.box(w / 6 + s * 0.75, 0.37, -d / 2 + 0.6, 0.08, 0.74, 0.4, 0x6d5a44, null, 'wood')
      break
    }
    case 'hovel': {
      // A cart, or a plough and a harrow, out of the rain.
      if (R() < 0.6) {
        b.box(0, 0.75, -0.2, 1.4, 0.12, d * 0.55, 0x7d6a52, null, 'wood')
        for (const s of [-1, 1]) {
          b.box(s * 0.68, 0.95, -0.2, 0.06, 0.35, d * 0.55, 0x6d5a44, null, 'wood')
          b.cyl(s * 0.8, 0.6, -0.2, 0.6, 0.6, 0.08, 0x5a4a3a, 12, [0, 0, PI / 2], 'wood')
        }
        b.beam([0, 0.75, -0.2 + d * 0.27], [0, 0.15, d / 2 + 0.4], 0.08, 0.08, 0x6d5a44, 'wood')
      } else {
        b.beam([-0.6, 0.15, -0.5], [0.6, 0.55, 0.6], 0.1, 0.1, 0x6d5a44, 'wood')
        b.box(0.5, 0.1, -d / 4, 1.2, 0.08, 1.2, 0x5a4a3a, [0, 0.3, 0], 'wood')
      }
      break
    }
    case 'dyer': {
      // Two vats and a copper set in a brick furnace.
      for (const x of [-w / 4, w / 4 - 0.2]) {
        b.cyl(x, 0.5, -0.3, 0.62, 0.55, 1.0, 0x5f4a36, 10, null, 'wood')
        b.cyl(x, 0.96, -0.3, 0.55, 0.55, 0.02, R() < 0.5 ? 0x1f3550 : 0x6a2a20, 10, null, 'trim')
      }
      b.box(w / 2 - 0.7, 0.5, -d / 2 + 0.6, 1.0, 1.0, 1.0, shade(L.brick, 0.85), null, 'brick')
      b.cyl(w / 2 - 0.7, 1.05, -d / 2 + 0.6, 0.38, 0.38, 0.12, 0x8a5a36, 10, null, 'trim')
      stack(b, w / 2 - 0.7, -d / 2 + 0.3, 1.0, hi + 1, 0.5, 0.45, L)
      // Cloth hung to dry on a pole.
      b.box(0, 2.1, d / 2 - 0.4, w - 0.4, 0.05, 0.05, 0x6d5a44, null, 'wood')
      for (let i = 0; i < 3; i++) b.face([-w / 2 + 0.4 + i * 0.9, 2.08, d / 2 - 0.4], [-w / 2 + 1.1 + i * 0.9, 2.08, d / 2 - 0.4], [-w / 2 + 1.1 + i * 0.9, 0.9, d / 2 - 0.38], [-w / 2 + 0.4 + i * 0.9, 0.9, d / 2 - 0.38], [0x2f4f7a, 0x8a3a2a, 0x8f8a3a][i], 'trim')
      break
    }
    case 'tanner': {
      // Pits of bark liquor in the floor, and hides over a rail.
      for (const x of [-w / 4, w / 4]) {
        b.face([x - 0.7, 0.05, -d / 2 + 0.5], [x + 0.7, 0.05, -d / 2 + 0.5], [x + 0.7, 0.05, d / 2 - 0.9], [x - 0.7, 0.05, d / 2 - 0.9], 0x2b2116, 'trim')
        for (const s of [-1, 1]) b.box(x + s * 0.75, 0.08, -0.2, 0.12, 0.16, d - 1.4, 0x5a4a3a, null, 'wood')
      }
      b.box(0, 1.9, -d / 2 + 0.35, w - 0.3, 0.06, 0.06, 0x6d5a44, null, 'wood')
      for (let i = 0; i < 4; i++) b.face([-w / 2 + 0.4 + i * 0.85, 1.9, -d / 2 + 0.33], [-w / 2 + 1.1 + i * 0.85, 1.9, -d / 2 + 0.33], [-w / 2 + 1.05 + i * 0.85, 0.7, -d / 2 + 0.3], [-w / 2 + 0.45 + i * 0.85, 0.75, -d / 2 + 0.3], [0x7a5a3a, 0x8a6a48, 0x6a4a30, 0x9a7a58][i], 'trim')
      b.box(w / 2 - 0.6, 0.2, d / 2 - 0.5, 1.0, 0.4, 0.9, 0x7a5232, [0, 0.4, 0.05], 'wood')
      break
    }
  }
}
