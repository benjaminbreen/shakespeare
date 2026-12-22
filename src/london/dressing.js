// What stood in the long streets of the City, its suburbs and the Borough:
// the kennel, posts, signs, lanterns, door furniture, carts, refuse, water
// and the marks of the plague of 1593. One Frame per 40 m cell, so a cell
// costs one draw call per material. See notes/street-furniture.md.
//
//   dressing({ x, z, size, lots, roads, height, bank, unpaved }) → Group | null
//
// Lots are { x, y, z, width, depth, angle, seed, levels, model } with the
// street on local +Z; model is the design the house builder was given. Roads are { name, width, points: [[x, z], …] } in the same plan
// coordinates. Nothing here adds collision: every piece stands within about
// 0.9 m of a house front or beside the carriageway, and the kennel is flat.
import * as T from 'three'
import { Frame, texture, heap } from '../places/craft.js'
import { doorway as door } from '../places/building.js'
import { sign, devices } from '../places/effects.js'
import { ivyBush } from '../places/goods.js'
import { castAsOne } from '../world/chunks.js'
import { rng } from '../world/random.js'
import { mark } from '../things/labels.js'
import { wares, foods } from '../things/catalogue.js'
import { circuit, monuments } from './plan.js'
import { boroughBuildings } from './borough.js'
import { quarter } from './plots.js'
import { toWorld } from '../world/thames.js'

const { abs, cos, sin, min, max, hypot, floor, round, atan2, PI, sqrt } = Math
const sides = [-1, 1]
const iron = 0x2f2622, rust = 0x5a3a2a, oakGrey = 0x857a6c, oakNew = 0xa67c52
const lime = 0xe6dcc6, redOchre = 0x8e3424, plagueRed = 0xa3241c

// Notes shown when the pointer rests on a thing. Same shape as the shared
// catalogue entries (things/catalogue.js).
const note = (kind, name, text) => ({ kind, name, also: '', note: text })
const things = {
  shut: note('House', 'A shut-up house', 'A household with the plague was shut in for weeks. A red cross a foot long was set on the door with the words “Lord have mercy upon us” above it, and the door was locked from outside. In 1593 the crosses were to be painted in oil, because the paper ones were taken down.'),
  bill: note('Print', 'Printed bills', 'Bills were pasted on posts and church doors. From 1592 the parish clerks’ weekly bill gave the burials in each parish and how many died of the plague.'),
  proclamation: note('Print', 'A proclamation', 'Royal proclamations were printed and set up in the streets. They began “By the Queene.”'),
  post: note('Post', 'Street posts', 'Oak posts set out from the houses kept carts and drays off the people walking by the walls.'),
  sheriff: note('Post', 'A sheriff’s posts', 'A sheriff or the Lord Mayor set a pair of painted posts at his door, where proclamations were fixed.'),
  kennel: note('Street', 'The kennel', 'The open channel in the street that carried rain, slops and refuse down towards the Thames and the town ditch. Rakers were paid by the ward to clear it.'),
  cellar: note('Object', 'Cellar flaps', 'Two boards let into the ground before the house, opening down to the cellar.'),
  butt: note('Vessel', 'A water tub', 'A cask under the drip of the eaves saved rain for washing.'),
  bench: note('Furniture', 'A bench at the door', 'Work and talk went on at the door in daylight.'),
  billets: note('Fuel', 'Billets and faggots', 'Split billets of oak and beech and bound faggots of brushwood came down the river by the boatload to the woodmongers’ wharves.'),
  barrow: note('Object', 'A hand-barrow', 'Two men carried a load between the long handles.'),
  ladder: note('Object', 'A ladder and fire hooks', 'The City ordered ladders, leather buckets and long iron hooks for pulling down burning thatch and timber to be kept at churches and halls.'),
  buckets: note('Object', 'Leather buckets', 'Each parish and livery company kept leather fire buckets, often painted with a date or a badge.'),
  rue: note('Herb', 'Rue and wormwood', 'Bitter herbs hung at doors and windows and carried in the hand against the infection in the air.'),
  lattice: note('Window', 'A red lattice', 'An alehouse window was open lattice painted red, not glass. A “red lattice” meant an alehouse.'),
  chequers: note('Sign', 'Chequers', 'A board of chequers painted on the door post was an old sign of a house where drink was sold.'),
  bush: note('Sign', 'An ivy bush', 'A bush of ivy on a pole marked a tavern that sold wine. “Good wine needs no bush.”'),
  block: note('Object', 'A horse-block', 'A mounting block of stone steps at an inn door, with rings in the wall to tie horses.'),
  grindstone: note('Tool', 'A grindstone', 'A cutler’s wheel in a wooden frame, turned by a handle, with a trough of water below.'),
  scaffold: note('Work', 'Scaffold poles', 'Fir poles lashed with rope, with lime, sand and new tiles heaped below. Some old houses were always under repair.'),
  laystall: note('Refuse', 'A laystall', 'The common dunghill where the rakers tipped the street refuse until it was carried off by cart or boat.'),
  raker: note('Vehicle', 'A raker’s cart', 'A tumbrel for the street refuse, which the raker of each ward carted to the laystalls.'),
  well: note('Water', 'A well', 'A common well with a windlass. Several of the City’s old wells had lately been fitted with pumps.'),
  stocks: note('Justice', 'The stocks', 'Every ward kept a pair of stocks for vagrants, drunkards and scolds.'),
  whip: note('Justice', 'A whipping post', 'Vagrants were whipped at the post before being sent back to their own parish.'),
  conduit: note('Water', 'A conduit', 'Spring water came in lead pipes from the hills north and west of London to stone conduit houses, where water-bearers filled their tankards at brass cocks.'),
  sling: note('Vehicle', 'A brewer’s dray', 'A long low car for barrels, drawn by a horse.'),
}
const conduitNotes = {
  fleet: note('Water', 'The Conduit in Fleet Street', 'The standard at the end of Shoe Lane, rebuilt in 1582 with a tower, images of saints and angels, and chimes that played at the hours.'),
  holborn: note('Water', 'Holborn Conduit', 'At the top of Snow Hill. Rebuilt in 1577 by William Lamb, a clothworker, who brought the water from near Red Lion Fields.'),
  aldgate: note('Water', 'The conduit at Aldgate', 'Within the gate, built in 1535 with water brought from Hackney.'),
  gracechurch: note('Water', 'The conduit in Gracechurch Street', 'Near the corner of Fenchurch Street, built in 1491.'),
}

// Paper for bills, cached once for the whole city. Four sheets in quarters.
let paperMat
function paper() {
  if (paperMat) return paperMat
  const map = texture(512, 512, (g, w) => {
    const q = w / 2
    const sheet = (x, y, fn) => {
      g.save()
      g.translate(x, y)
      g.fillStyle = '#e8dcc0'
      g.fillRect(0, 0, q, q)
      // Foxing, rain and paste.
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(${120 + (i % 7) * 9},${96 + (i % 5) * 8},${60},${0.03 + (i % 3) * 0.02})`
        const a = (i * 97.13) % q, b = (i * 57.7) % q
        g.fillRect(a, b, 2 + (i % 9) * 3, 1 + (i % 4) * 2)
      }
      g.fillStyle = '#211a17'
      g.textAlign = 'center'
      fn()
      g.restore()
    }
    const lines = (y0, y1, w0, gap = 9) => {
      for (let y = y0; y < y1; y += gap) {
        let x = 26
        while (x < q - 30) {
          const l = 8 + ((x * 13 + y * 7) % 29)
          g.fillRect(x, y, min(l, q - 26 - x), 3)
          x += l + 5
        }
      }
    }
    // The bill set over a shut-up door. Printed, so v for u and u for v.
    sheet(0, 0, () => {
      g.strokeStyle = '#211a17'
      g.lineWidth = 4
      g.strokeRect(12, 12, q - 24, q - 24)
      g.lineWidth = 1.5
      g.strokeRect(20, 20, q - 40, q - 40)
      g.font = 'bold 44px Georgia,serif'
      g.fillText('Lord', q / 2, 78)
      g.font = 'bold 38px Georgia,serif'
      g.fillText('haue mercy', q / 2, 128)
      g.fillText('vpon vs.', q / 2, 178)
      g.font = 'italic 20px Georgia,serif'
      g.fillText('✠', q / 2, 224)
    })
    // The weekly bill: a heading, columns of parishes and the sums.
    sheet(q, 0, () => {
      g.font = 'bold 30px Georgia,serif'
      g.fillText('LONDON', q / 2, 44)
      g.font = 'italic 15px Georgia,serif'
      g.fillText('The Burials this weeke', q / 2, 66)
      g.fillRect(24, 76, q - 48, 2)
      g.globalAlpha = 0.72
      lines(88, 200, 0, 8)
      g.globalAlpha = 1
      g.fillRect(24, 206, q - 48, 2)
      g.font = 'bold 15px Georgia,serif'
      g.textAlign = 'left'
      g.fillText('Buried in all', 28, 226)
      g.fillText('Whereof of the Plague', 28, 244)
    })
    // A proclamation under the royal arms.
    sheet(0, q, () => {
      g.font = 'bold 26px Georgia,serif'
      g.fillText('By the Queene.', q / 2, 108)
      g.fillStyle = '#3a2a22'
      g.fillRect(q / 2 - 26, 22, 52, 56)
      g.fillStyle = '#e8dcc0'
      g.fillRect(q / 2 - 20, 28, 18, 20)
      g.fillRect(q / 2 + 2, 50, 18, 20)
      g.fillStyle = '#211a17'
      g.globalAlpha = 0.8
      lines(126, 236, 0, 8)
      g.globalAlpha = 1
    })
    // A ballad or a playbill, weathered.
    sheet(q, q, () => {
      g.font = 'bold 22px Georgia,serif'
      g.fillText('A newe Ballad', q / 2, 40)
      g.fillStyle = '#3d2f27'
      g.fillRect(40, 54, 70, 60)
      g.fillRect(q - 110, 54, 70, 60)
      g.fillStyle = '#211a17'
      g.globalAlpha = 0.7
      lines(128, 236, 0, 9)
      g.globalAlpha = 1
    })
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  paperMat = new T.MeshPhongMaterial({ map, vertexColors: true, side: T.DoubleSide, specular: 0x111111, shininess: 4 })
  return paperMat
}
const sheets = [[0, 0.5], [0.5, 0.5], [0, 0], [0.5, 0]]

// Painted boards for one swinging sign per cell are shared like the
// shop signs in places/fronts.js, so a cell never makes a new texture.
const boards = new Map()

// Points of the wall circuit with the river closing it, for "within the
// walls". The Borough is all outside.
const wall = (() => {
  const ring = circuit.flat()
  ring.push([-262, ring.at(-1)[1]], [-262, ring[0][1]])
  return ring
})()
function within([x, z]) {
  let inside = false
  for (let i = 0, j = wall.length - 1; i < wall.length; j = i++) {
    const [a, b] = wall[i], [c, d] = wall[j]
    if ((b > z) !== (d > z) && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside
  }
  return inside
}
function nearWall(x, z) {
  let best = Infinity
  for (const path of circuit)
    for (let i = 1; i < path.length; i++) best = min(best, segDist(x, z, path[i - 1], path[i]).d)
  return best
}
function segDist(x, z, [a, b], [c, d]) {
  const dx = c - a, dz = d - b, l2 = dx * dx + dz * dz || 1
  const t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / l2))
  const px = a + dx * t, pz = b + dz * t
  return { d: hypot(x - px, z - pz), t, px, pz }
}

// The door and windows as the house builder draws them (doorway() in
// places/building.js makes the same draws as its ground front).
function doorway(lot) {
  const d = door(lot.model ?? { seed: lot.seed, width: lot.width, depth: lot.depth, levels: lot.levels, district: 'city' })
  const l = d.start, r = d.end
  const n = r - l > 4.4 ? 2 : 1, bay = (r - l) / n
  const windows = d.shop ? [] : Array.from({ length: n }, (_, i) => ({ u: l + (i + 0.5) * bay, w: min(2.48, bay * 0.836) }))
  return { x: d.x, w: d.w, side: d.x < 0 ? -1 : 1, l, r, stall: d.shop, windows }
}

// Sites fixed once for the whole quarter: the named conduits, the sheriffs'
// posts and the ward stocks. Each belongs to the lot nearest its point.
const sitesCache = {}
export function sites(bank) {
  const key = bank ? 'bank' : 'city'
  if (sitesCache[key]) return sitesCache[key]
  const plan = quarter(key), out = new Map()
  const facing = (lot) => {
    const s = sin(lot.angle), c = cos(lot.angle), o = lot.depth / 2 + 0.5
    return [lot.x + s * o, lot.z + c * o]
  }
  const road = (x, z) => {
    let best = { d: Infinity }
    for (const r of plan.roads)
      for (let i = 1; i < r.points.length; i++) {
        const q = segDist(x, z, r.points[i - 1], r.points[i])
        if (q.d < best.d) best = { ...q, road: r }
      }
    return best
  }
  function claim(kind, at, streets, reach = 14, extra = {}) {
    let best = null, d = reach
    for (const lot of plan.plots) {
      if (out.has(lot.seed) || lot.width < (extra.min ?? 3.6)) continue
      const f = facing(lot), e = hypot(f[0] - at[0], f[1] - at[1])
      if (e >= d) continue
      if (streets && !streets.includes(road(...f).road?.name)) continue
      best = lot
      d = e
    }
    if (best) out.set(best.seed, { kind, ...extra })
  }
  if (bank) {
    claim('stocks', toWorld(112, 196), ['Long Southwark'], 30)
  } else {
    claim('conduit', [-22, -446], ['Fleet Street'], 16, { which: 'fleet', min: 4.4 })
    claim('conduit', [151, -392], ['Snow Hill', 'Holborn', 'Cow Lane'], 16, { which: 'holborn', min: 4.4 })
    claim('conduit', [2, 378], ['Aldgate Street'], 18, { which: 'aldgate', min: 4.4 })
    claim('conduit', [-112, 118], ['Gracechurch Street'], 12, { which: 'gracechurch', min: 4.4 })
    claim('sheriff', [-27, -505], ['Fleet Street'], 20)
    claim('sheriff', [70, 450], ['Aldgate Street'], 24)
    // Stocks by the parish church at four ward centres.
    claim('stocks', [116, -306], null, 18, { whip: true })
    claim('stocks', [52, 400], ['Aldgate Street', 'Houndsditch'], 22)
    claim('stocks', [150, -470], ['Holborn', 'Shoe Lane'], 22, { whip: true })
    claim('stocks', [-124, 236], null, 20)
  }
  return (sitesCache[key] = out)
}

export function dressing(cell) {
  const { x: cx, z: cz, size = 40, lots, roads, height } = cell
  if (!lots?.length) return null
  const bank = cell.bank ?? roads.some((r) => r.name === 'Long Southwark')
  const lift = bank ? 0.02 : 0.05
  const fixed = sites(bank)
  const group = new T.Group()
  group.name = 'Street dressing'
  const b = new Frame(group)
  // Timber is the common case here. Paint, iron and stone are named.
  const box = b.box.bind(b)
  b.box = (x, y, z, w, h, d, c, r, s = 'wood', uv) => box(x, y, z, w, h, d, c, r, s, uv)
  const R = rng((round(cx) * 7919) ^ (round(cz) * 104729) ^ 0x51ee7)

  // Road segments touching the cell.
  const pad = 6, h = size / 2
  const segs = []
  for (const road of roads)
    for (let i = 1; i < road.points.length; i++) {
      const [x, z] = road.points[i - 1], [X, Z] = road.points[i]
      if (max(x, X) < cx - h - pad || min(x, X) > cx + h + pad || max(z, Z) < cz - h - pad || min(z, Z) > cz + h + pad) continue
      const len = hypot(X - x, Z - z)
      if (len < 0.2) continue
      segs.push({ road, x, z, X, Z, len, dx: (X - x) / len, dz: (Z - z) / len, mire: cell.unpaved?.(road) })
    }
  const nearest = (x, z) => {
    let best = null
    for (const s of segs) {
      const q = segDist(x, z, [s.x, s.z], [s.X, s.Z])
      if (!best || q.d < best.d) best = { ...q, s }
    }
    return best
  }
  const inCell = (x, z) => abs(x - cx) <= h && abs(z - cz) <= h
  const ground = (x, z) => height(x, z) + lift

  // Each lot with its door, its street and its character.
  const houses = lots.map((lot) => {
    const c = cos(lot.angle), s = sin(lot.angle)
    const front = lot.depth / 2
    const at = (u, v) => [lot.x + c * u + s * v, lot.z - s * u + c * v]
    const street = nearest(...at(0, lot.depth / 2 + 1))
    const width = street?.s.road.width ?? 4
    const name = street?.s.road.name ?? ''
    const r = rng(lot.seed ^ 0x5d1e5)
    const poor = bank || width < 4.7 || !within([lot.x, lot.z])
    const house = { lot, c, s, front, at, width, name, r, poor, door: doorway(lot), site: fixed.get(lot.seed) }
    return house
  })
  // Local ground height in a lot's frame, so things stand on the road
  // even where the street falls across a front.
  const local = (H, u, v) => ground(...H.at(u, v)) - H.lot.y

  // Assign trades. The fronts are not shops of any one trade, so only
  // what shows in the street is chosen here.
  for (const H of houses) {
    const r = H.r
    const main = H.width >= 5.8
    const great = H.name === 'Long Southwark' || H.name === 'Aldgate Street' || H.name === 'Holborn' || H.name === 'Fleet Street' || H.name === 'Bishopsgate Street'
    const t = r()
    H.trade = H.site ? 'site'
      : t < (great ? 0.06 : main ? 0.022 : 0.004) ? 'inn'
      : t < (great ? 0.075 : main ? 0.034 : 0.007) ? 'tavern'
      : t < (main ? 0.085 : 0.05) + (H.poor ? 0.025 : 0) ? 'alehouse'
      : 'house'
    // The plague: about one house in thirty, more in lanes and suburbs.
    let p = 1 / 58
    if (H.width >= 7.5) p *= 0.5
    else if (H.width >= 5.8) p *= 0.8
    else if (H.width < 4.7) p *= 1.8
    if (bank) p *= 1.8
    else if (H.poor) p *= 1.5
    H.shut = H.trade !== 'inn' && H.trade !== 'site' && r() < p
  }

  for (const H of houses) {
    const { lot } = H
    b.local(lot.x, lot.y, lot.z, lot.angle, () => house(b, H, local, R))
  }

  // Posts along the wider streets, a little out from the fronts.
  for (const s of segs) {
    const road = s.road
    if (road.width < 5.8) continue
    const start = 1.5 + ((round(s.x * 3 + s.z * 7) % 17) + 17) % 17 * 0.2
    for (let d = start; d < s.len - 1.2; d += 3.7) {
      for (const side of sides) {
        const off = road.width / 2 - 0.28
        const px = s.x + s.dx * d - s.dz * off * side, pz = s.z + s.dz * d + s.dx * off * side
        if (!inCell(px, pz)) continue
        const H = fronting(px, pz)
        if (!H) continue
        const [u] = H.local
        const door = H.H.door
        if (abs(u - door.x) < door.w / 2 + 0.4) continue
        if (H.H.site) continue
        if (crossing(px, pz, road)) continue
        const r = rng(round(px * 131) ^ round(pz * 977))
        post(b, px, ground(px, pz), pz, atan2(s.dx, s.dz), r, H.H)
      }
    }
  }
  function fronting(px, pz) {
    for (const H of houses) {
      const x = px - H.lot.x, z = pz - H.lot.z
      const u = H.c * x - H.s * z, v = H.s * x + H.c * z
      if (abs(u) < H.lot.width / 2 - 0.25 && v > H.lot.depth / 2 - 0.2 && v < H.lot.depth / 2 + 1.5) return { H, local: [u, v] }
    }
    return null
  }
  function crossing(px, pz, own) {
    for (const s of segs) {
      if (s.road === own) continue
      if (segDist(px, pz, [s.x, s.z], [s.X, s.Z]).d < s.road.width / 2 + 1.2) return true
    }
    return false
  }

  // The kennel down the built-up streets.
  kennels(b, segs, houses, ground, inCell, bank, R)

  // Leather buckets, fire hooks and a ladder on a church or hall wall.
  for (const m of bank ? boroughBuildings : monuments) {
    if (m.kind !== 'church' && m.kind !== 'hall' && m.kind !== 'spire') continue
    if (!inCell(m.x, m.z)) continue
    firegear(b, m, segs, ground, height)
  }

  // Open ground beside the road: a laystall, a cart, a well.
  yards(b, segs, houses, ground, inCell, bank, R, cx, cz)

  // One swinging painted board where the draw calls allow.
  const inn = houses.find((H) => H.trade === 'inn' || H.trade === 'tavern')
  if (inn && b.bins.size + !b.bins.has('wood') + !b.bins.has('base') <= 5) {
    const device = [4, 7, 3, 2, 5, 6][floor(inn.r() * 6) % 6]
    const skin = 'device' + device
    if (boards.has(device)) b.material(skin, boards.get(device))
    b.local(inn.lot.x, inn.lot.y, inn.lot.z, inn.lot.angle, () => {
      b.local(0, 0, inn.front, 0, () => sign(b, -inn.door.side * inn.lot.width * 0.22, device))
    })
    if (!boards.has(device)) boards.set(device, b.accents[skin])
  }
  // Where the marked houses are, for the map and for checking by eye.
  group.userData.shut = houses.filter((H) => H.shut).map((H) => [...H.at(H.door.x, H.lot.depth / 2), H.lot.angle])
  group.userData.trades = houses.filter((H) => H.trade !== 'house').map((H) => [H.trade, ...H.at(0, H.lot.depth / 2), H.lot.angle])
  if (!b.bins.size) return null
  if (b.bins.has('paper')) b.material('paper', paper())
  b.complete()
  // One caster for the cell in place of one for each material.
  castAsOne(group)
  return group
}

// --- At the house front --------------------------------------------------

function house(b, H, local, R) {
  const { lot, front: z0, door, r } = H
  const w = lot.width
  const y = (u, v = z0 + 0.3) => local(H, u, v)
  if (H.site) return site(b, H, y)
  const free = []
  // Spans of the front clear of the door and the stall board.
  const left = -w / 2 + 0.3, right = w / 2 - 0.3
  const dl = door.x - door.w / 2 - 0.25, dr = door.x + door.w / 2 + 0.25
  if (!door.stall) {
    if (dl - left > 0.6) free.push([left, dl])
    if (right - dr > 0.6) free.push([dr, right])
  }
  const take = (need) => {
    for (let i = 0; i < free.length; i++) {
      const [a, c] = free[i]
      if (c - a < need) continue
      const mid = a + (c - a) * (0.25 + 0.5 * r())
      const u0 = max(a, min(c - need, mid - need / 2))
      free.splice(i, 1, [a, u0 - 0.1], [u0 + need + 0.1, c])
      return u0 + need / 2
    }
    return null
  }

  if (H.shut) shutUp(b, H, y)
  else if (r() < (H.poor ? 0.12 : 0.07)) rue(b, door.x - door.side * (door.w / 2 + 0.2), 1.9, z0 + 0.06)
  if (H.shut && door.windows.length) rue(b, door.windows[0].u + 0.4, 1.75, z0 + 0.08)

  // A lantern at about one door in seven, and at every inn and tavern.
  if (H.trade === 'inn' || H.trade === 'tavern' || r() < 0.14) lantern(b, door.x + door.side * (door.w / 2 + 0.26), z0)

  if (H.trade === 'alehouse') {
    for (const win of door.windows) lattice(b, win.u, z0, win.w)
    chequers(b, door.x + door.side * (door.w / 2 + 0.07), z0)
    if (r() < 0.6) {
      const u = take(0.7)
      if (u != null) casks(b, u, y(u), z0, r, 2)
    }
  }
  if (H.trade === 'tavern') {
    bush(b, door.x - door.side * 0.1, z0, r)
    chequers(b, door.x + door.side * (door.w / 2 + 0.07), z0)
    boardSign(b, -door.side * w * 0.25, z0, r)
  }
  if (H.trade === 'inn') {
    boardSign(b, door.side * w * 0.2, z0, r, true, y(door.side * w * 0.2, z0 + 0.6))
    const u = take(1.05)
    if (u != null) horseBlock(b, u, y(u), z0)
    rings(b, door.x + door.side * (door.w / 2 + 0.5), z0)
    const v = take(1.1)
    if (v != null) muck(b, v, y(v, z0 + 0.45), z0, r, 0.55)
  }
  if (H.trade === 'house' && !H.shut && r() < (H.poor ? 0.12 : 0.3)) boardSign(b, door.side * -w * 0.22, z0, r)

  // Things that stand at the door, chosen in turn while room lasts.
  const roll = r()
  if (roll < 0.2) {
    const u = take(1.5)
    if (u != null) bench(b, u, y(u), z0, r)
  } else if (roll < 0.33) {
    const u = take(1.3)
    if (u != null) cellar(b, u, y(u, z0 + 0.45), z0)
  }
  if (r() < 0.24) {
    const u = take(0.7)
    if (u != null) butt(b, u, y(u), z0, r)
  }
  if (r() < (H.poor ? 0.2 : 0.1)) {
    const u = take(1.4)
    if (u != null) firewood(b, u, y(u), z0, r)
  }
  if (r() < 0.06) {
    const u = take(0.9)
    if (u != null) barrow(b, u, y(u), z0, r)
  }
  if (r() < 0.035) {
    const u = take(1.0)
    if (u != null) grindstone(b, u, y(u), z0, r)
  }
  if (r() < 0.035 && w > 3.4) {
    const u = take(1.7)
    if (u != null) tippedCart(b, u, y(u, z0 + 0.5), z0, r)
  }
  if (r() < 0.05 && w > 3.6) scaffold(b, H, y, r)
  if (r() < 0.04 && w > 4.2) ladder(b, 0, z0, w, r, H.poor)
}

function shutUp(b, H, y) {
  const { front: z0, door } = H
  const x = door.x, z = z0 + 0.04
  mark(b, x, 1.6, z + 0.1, 0.5, things.shut, 0.5)
  // The cross in red oil paint, a foot or more long, a little rough.
  b.box(x, 1.47, z + 0.012, 0.085, 0.38, 0.006, plagueRed, null, 'base')
  b.box(x, 1.53, z + 0.013, 0.27, 0.08, 0.006, plagueRed, null, 'base')
  b.box(x + 0.025, 1.3, z + 0.011, 0.035, 0.07, 0.004, 0x8a2019, null, 'base')
  b.box(x - 0.11, 1.51, z + 0.011, 0.03, 0.05, 0.004, 0x8a2019, null, 'base')
  // The printed bill above it, pasted on, one corner lifting.
  b.face([x - 0.15, 1.74, z + 0.015], [x + 0.15, 1.74, z + 0.015], [x + 0.15, 2.07, z + 0.02], [x - 0.15, 2.07, z + 0.03],
    0xfff4e0, 'paper', null)
  setUV(b, 'paper', sheets[0])
  // A hasp across the joint to the door post, a staple and a padlock.
  const e = x - door.side * door.w / 2, k = e + door.side * 0.12
  const steel = 0x4c4741
  b.box(e, 1.12, z + 0.07, 0.34, 0.04, 0.014, steel, null, 'base')
  b.box(e - door.side * 0.15, 1.12, z + 0.075, 0.03, 0.06, 0.02, steel, null, 'base')
  b.box(e + door.side * 0.15, 1.12, z + 0.066, 0.025, 0.05, 0.03, steel, null, 'base')
  b.box(k, 1.12, z + 0.09, 0.02, 0.07, 0.04, steel, null, 'base')
  b.box(k, 1.03, z + 0.095, 0.085, 0.09, 0.035, 0x3b3631, null, 'base')
  for (const t of [-1, 1]) b.box(k + t * 0.028, 1.09, z + 0.095, 0.012, 0.06, 0.012, steel, null, 'base')
}
// Set the last face's texture coordinates to one quarter of the paper.
function setUV(b, skin, [u, v]) {
  const uv = b.bins.get(skin).uv
  const n = uv.length
  const q = [u + 0.02, v + 0.02, u + 0.48, v + 0.02, u + 0.48, v + 0.48, u + 0.02, v + 0.48]
  for (let i = 0; i < 8; i++) uv[n - 8 + i] = q[i]
}

function rue(b, x, y, z) {
  mark(b, x, y - 0.1, z + 0.08, 0.25, things.rue)
  b.rod([x, y + 0.05, z], [x, y - 0.08, z + 0.05], 0.008, 0x7b6a43, 4)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, k = i / 9
    const c = i % 3 === 0 ? 0x9a9f86 : i % 3 === 1 ? 0x5f7350 : 0x71815c
    b.oval(x + 0.05 * sin(a), y - 0.12 - 0.14 * k, z + 0.07 + 0.03 * cos(a), 0.06, 0.12, 0.05, c)
  }
  b.box(x, y - 0.06, z + 0.06, 0.05, 0.02, 0.05, 0x9b7b4a, null, 'base')
}

function lantern(b, x, z0) {
  const z = z0 + 0.42, y = 2.32
  mark(b, x, y, z, 0.25, wares.lantern)
  b.box(x, 2.62, z0 + 0.03, 0.06, 0.22, 0.05, iron, null, 'base')
  b.beam([x, 2.62, z0 + 0.04], [x, 2.6, z + 0.03], 0.025, 0.02, iron, 'base')
  b.beam([x, 2.5, z0 + 0.04], [x, 2.6, z - 0.1], 0.018, 0.018, iron, 'base')
  b.rod([x, 2.6, z], [x, 2.48, z], 0.006, iron, 4)
  // Thin horn panes in a tinned frame, a cone of pierced tin above.
  const glow = b.bins.get('glow'), from = glow ? glow.uv.length : 0
  b.cyl(x, y, z, 0.085, 0.085, 0.24, 0xd8b277, 6, null, 'glow')
  // Read one point in the middle of a pane, so the horn glows evenly.
  const uv = b.bins.get('glow').uv
  for (let i = from; i < uv.length; i += 2) {
    uv[i] = 0.5
    uv[i + 1] = 64.5
  }
  b.cyl(x, y + 0.155, z, 0.02, 0.1, 0.075, 0x4d443a, 6, null, 'base')
  b.cyl(x, y - 0.13, z, 0.095, 0.095, 0.025, 0x4d443a, 6, null, 'base')
  b.cyl(x, y + 0.12, z, 0.095, 0.095, 0.015, 0x4d443a, 6, null, 'base')
  b.ball(x, y + 0.205, z, 0.035, 0.035, 0.035, 0x4d443a, null, 4)
}

function lattice(b, u, z0, w) {
  const z = z0 + 0.06, y0 = 0.9, y1 = 2.32, l = u - w / 2, r = u + w / 2
  // A frame and diagonal laths over the open window.
  b.box(u, y0, z, w + 0.06, 0.05, 0.04, redOchre, null, 'base')
  b.box(u, y1, z, w + 0.06, 0.05, 0.04, redOchre, null, 'base')
  for (const x of [l, r]) b.box(x, (y0 + y1) / 2, z, 0.05, y1 - y0, 0.04, redOchre, null, 'base')
  const step = 0.2, H = y1 - y0
  for (const dir of [1, -1])
    for (let k = -H; k < w; k += step) {
      // A lath from (l + k, y0) rising at 45°, clipped to the window.
      let a = k, ay = 0, c = k + H, cy = H
      if (a < 0) { ay = -a; a = 0 }
      if (c > w) { cy = H - (c - w); c = w }
      if (cy - ay < 0.05) continue
      const p = dir > 0 ? [l + a, y0 + ay, z + 0.01] : [r - a, y0 + ay, z + 0.01]
      const q = dir > 0 ? [l + c, y0 + cy, z + 0.01] : [r - c, y0 + cy, z + 0.01]
      b.beam(p, q, 0.022, 0.014, dir > 0 ? 0x9c3a26 : 0x8a3122, 'base')
    }
  mark(b, u, 1.6, z + 0.1, 0.6, things.lattice)
}

function chequers(b, x, z0) {
  const z = z0 + 0.1
  mark(b, x, 1.4, z, 0.2, things.chequers)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 2; j++)
      b.box(x + (j - 0.5) * 0.045, 1.15 + i * 0.05, z, 0.045, 0.05, 0.004, (i + j) % 2 ? 0x9b2e22 : 0xd9c9a4, null, 'base')
}

function bush(b, x, z0, r) {
  const z1 = z0 + 1.25, y = 2.8
  mark(b, x, y - 0.3, z1, 0.4, things.bush)
  // The pole from the wall, a stay under it and an iron strap at the foot.
  b.beam([x, y, z0], [x, y + 0.05, z1 + 0.08], 0.055, 0.055, 0x6b5440)
  b.beam([x, y - 0.42, z0 + 0.03], [x, y, z0 + 0.55], 0.035, 0.035, 0x6b5440)
  b.box(x, y - 0.18, z0 + 0.02, 0.09, 0.6, 0.02, iron, null, 'base')
  ivyBush(b, x, y + 0.015, z1, r)
}

// A board hung from an iron bracket, painted with a plain device in the
// round so it reads from both ways down the street.
function boardSign(b, u, z0, r, post = false, gy = 0) {
  const device = floor(r() * 7)
  const ground = ['#8e3424', '#304a3a', '#3b3550', '#6b4a2a', '#2b2724', '#253a46', '#7a2a26'][floor(r() * 7)]
  const boardColour = new T.Color(ground).getHex()
  let x = u, z = z0 + 1.25, top = 2.78
  if (post) {
    // A sign post of its own at the edge of the way, the arm over the street.
    const pz = z0 + 0.78
    b.box(u, gy + 1.7, pz, 0.2, 3.6, 0.2, oakGrey, null, 'wood')
    b.beam([u, gy + 3.3, pz - 0.1], [u, gy + 3.3, pz + 1.25], 0.11, 0.11, oakGrey)
    b.beam([u, gy + 2.7, pz], [u, gy + 3.25, pz + 0.55], 0.07, 0.07, oakGrey)
    x = u
    z = pz + 0.85
    top = gy + 3.24
  } else {
    b.box(x, top + 0.04, z0 + 0.04, 0.07, 0.4, 0.06, iron, null, 'base')
    b.beam([x, top + 0.05, z0 + 0.04], [x, top + 0.05, z + 0.48], 0.035, 0.03, iron, 'base')
    b.beam([x, top - 0.25, z0 + 0.04], [x, top + 0.05, z - 0.15], 0.025, 0.025, iron, 'base')
    // A little scroll at the end.
    b.rod([x, top + 0.05, z + 0.48], [x, top - 0.05, z + 0.52], 0.012, iron, 4)
  }
  const bh = 0.78, bw = 0.66, cy = top - 0.12 - bh / 2
  for (const s of [-0.22, 0.22]) b.rod([x, top + 0.03, z + s], [x, cy + bh / 2, z + s], 0.006, iron, 4)
  // The board across the street line, framed.
  b.box(x, cy, z, 0.05, bh, bw, boardColour, null, 'base')
  b.box(x, cy + bh / 2, z, 0.07, 0.04, bw + 0.04, 0xb8924a, null, 'base')
  b.box(x, cy - bh / 2, z, 0.07, 0.04, bw + 0.04, 0xb8924a, null, 'base')
  for (const s of [-1, 1]) b.box(x, cy, z + s * bw / 2, 0.07, bh, 0.035, 0xb8924a, null, 'base')
  const gold = 0xd9a441, white = 0xe8e0cc
  for (const f of [-1, 1]) {
    const fx = x + f * 0.035
    const at = (dy, dz) => [fx, cy + dy, z + dz]
    switch (device) {
      case 0: // A bell
        b.lathe(fx, cy - 0.2, z, [[0, 0.16], [0.04, 0.15], [0.14, 0.1], [0.3, 0.08], [0.36, 0.04], [0.38, 0]], gold, 8, 1)
        break
      case 1: // A star
        for (let k = 0; k < 4; k++) b.box(...at(0, 0), 0.02, 0.4, 0.07, gold, [(k * PI) / 4, 0, 0], 'base')
        break
      case 2: // A sun in splendour
        b.cyl(...at(0, 0), 0.11, 0.11, 0.02, gold, 10, [0, 0, PI / 2])
        for (let k = 0; k < 8; k++) b.box(...at(0, 0), 0.015, 0.42, 0.035, gold, [(k * PI) / 8, 0, 0], 'base')
        break
      case 3: // Three tuns
        for (const [dy, dz] of [[0.14, -0.12], [0.14, 0.12], [-0.12, 0]])
          b.cyl(...at(dy, dz), 0.085, 0.085, 0.2, 0x8a6236, 8, [PI / 2, 0, 0])
        break
      case 4: // Cross keys
        for (const k of [-1, 1]) {
          b.box(...at(0, 0), 0.02, 0.44, 0.028, k < 0 ? gold : white, [k * 0.7, 0, 0], 'base')
          b.cyl(...at(0.17, k * -0.11), 0.045, 0.045, 0.02, k < 0 ? gold : white, 8, [0, 0, PI / 2])
        }
        break
      case 5: // A crown
        b.box(...at(-0.08, 0), 0.02, 0.08, 0.34, gold, null, 'base')
        for (const dz of [-0.14, -0.07, 0, 0.07, 0.14]) b.box(...at(0.0 + (dz ? 0 : 0.03), dz), 0.02, 0.12 + (dz ? 0 : 0.06), 0.03, gold, null, 'base')
        break
      default: // A half moon
        for (let k = 0; k < 7; k++) {
          const a = -1.2 + (k * 2.4) / 6
          b.box(...at(0.17 * sin(a), 0.17 * cos(a) - 0.04), 0.02, 0.07, 0.06 + 0.02 * cos(a), white, [-a, 0, 0], 'base')
        }
    }
  }
  mark(b, x, cy, z, 0.45, { kind: 'Sign', name: 'A painted sign', also: '', note: 'Every inn and tavern and most shops hung out a painted board, the address of the house as well as its trade.' })
}

function horseBlock(b, u, y, z0) {
  mark(b, u, y + 0.3, z0 + 0.4, 0.5, things.block)
  b.box(u, y + 0.12, z0 + 0.4, 0.95, 0.38, 0.7, 0xb8ab94, null, 'stone')
  b.box(u - 0.17, y + 0.42, z0 + 0.33, 0.58, 0.3, 0.55, 0xc2b59d, null, 'stone')
}
function rings(b, u, z0) {
  for (const k of [0, 0.5]) {
    const x = u + k, y = 1.25
    b.box(x, y + 0.08, z0 + 0.02, 0.04, 0.05, 0.04, iron, null, 'base')
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI, c = ((i + 1) / 6) * 2 * PI
      b.rod([x + 0.06 * sin(a), y + 0.06 * cos(a), z0 + 0.04], [x + 0.06 * sin(c), y + 0.06 * cos(c), z0 + 0.04], 0.009, iron, 4)
    }
  }
}

function casks(b, u, y, z0, r, n) {
  mark(b, u, y + 0.4, z0 + 0.35, 0.45, wares.cask)
  for (let i = 0; i < n; i++) {
    const x = u + (i - (n - 1) / 2) * 0.48
    const hgt = 0.62 + r() * 0.12
    b.lathe(x, y - 0.03, z0 + 0.32, [[0, 0.19], [hgt * 0.5, 0.23], [hgt, 0.19]], 0x6b4a2e, 10, 1)
    for (const k of [0.1, 0.38, 0.62, 0.9]) b.cyl(x, y - 0.03 + hgt * k, z0 + 0.32, 0.205 + 0.025 * sin(PI * k), 0.205 + 0.025 * sin(PI * k), 0.035, 0x3f3027, 10)
  }
}

function muck(b, u, y, z0, r, size) {
  mark(b, u, y + 0.15, z0 + 0.45, 0.5, { kind: 'Refuse', name: 'Dung and straw', also: '', note: 'Swept out of the stable each morning for the raker.' })
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, d = r() * size * 0.55
    b.ball(u + d * cos(a), y - 0.02, z0 + 0.45 + d * sin(a) * 0.6, size * (0.5 + r() * 0.5), 0.16 + r() * 0.14, size * 0.55, i % 3 ? 0x5b4a33 : 0x3e3326, null, 5)
  }
  for (let i = 0; i < 10; i++) {
    const a = r() * PI, d = r() * size
    const p = [u + (r() - 0.5) * size * 1.6, y + 0.03 + r() * 0.12, z0 + 0.2 + r() * 0.6]
    b.face([p[0], p[1], p[2]], [p[0] + 0.3 * cos(a), p[1], p[2] + 0.3 * sin(a)], [p[0] + 0.3 * cos(a), p[1] + 0.01, p[2] + 0.3 * sin(a) + 0.07], [p[0], p[1] + 0.01, p[2] + 0.07], 0xc7a961, 'straw')
  }
}

function bench(b, u, y, z0, r) {
  const l = 1.2 + r() * 0.3, z = z0 + 0.2, c = r() < 0.5 ? oakGrey : 0x8f7154
  mark(b, u, y + 0.4, z, 0.6, things.bench)
  b.box(u, y + 0.43, z, l, 0.05, 0.3, c)
  for (const s of sides) {
    b.box(u + s * (l / 2 - 0.12), y + 0.19, z, 0.05, 0.45, 0.26, c)
  }
  b.box(u, y + 0.25, z, l - 0.3, 0.06, 0.03, c)
  if (r() < 0.5) {
    // A pot or a pail left on it.
    b.lathe(u + (r() - 0.5) * l * 0.6, y + 0.455, z, [[0, 0.07], [0.12, 0.09], [0.16, 0.06], [0.2, 0.04]], r() < 0.5 ? 0x8d6a4a : 0x6d5a3f, 7, 1)
  }
}

function cellar(b, u, y, z0) {
  mark(b, u, y + 0.1, z0 + 0.5, 0.5, things.cellar)
  const z = z0 + 0.46, w = 1.15, d = 0.82
  // A sill of stone round two boarded flaps, a little above the street.
  b.box(u, y - 0.05, z, w + 0.16, 0.12, d + 0.14, 0x9d927f, null, 'stone')
  for (const s of sides) {
    b.box(u + (s * w) / 4, y + 0.025, z, w / 2 - 0.02, 0.04, d, 0x5e4a38)
    for (const k of [-0.25, 0.25]) b.box(u + (s * w) / 4, y + 0.05, z + k * d, w / 2 - 0.08, 0.012, 0.05, rust, null, 'base')
    b.box(u + s * 0.08, y + 0.055, z, 0.06, 0.015, 0.06, iron, null, 'base')
  }
}

function butt(b, u, y, z0, r) {
  mark(b, u, y + 0.45, z0 + 0.32, 0.4, things.butt)
  const hgt = 0.78, z = z0 + 0.3
  b.lathe(u, y - 0.03, z, [[0, 0.24], [hgt * 0.5, 0.27], [hgt, 0.24], [hgt + 0.01, 0.2]], 0x5d4b36, 10, 1)
  for (const k of [0.12, 0.5, 0.88]) b.cyl(u, y - 0.03 + hgt * k, z, 0.27 - 0.03 * abs(k - 0.5) * 2, 0.27 - 0.03 * abs(k - 0.5) * 2, 0.03, 0x3c3029, 10)
  // Water near the brim.
  b.cyl(u, y + hgt - 0.08, z, 0.22, 0.22, 0.01, 0x2d302c, 10)
  // A wooden spout from the eaves above, its end over the cask.
  b.beam([u, 2.8, z0 + 0.02], [u, 2.55, z + 0.05], 0.1, 0.08, 0x5f4c3a)
}

function firewood(b, u, y, z0, r) {
  mark(b, u, y + 0.4, z0 + 0.3, 0.6, things.billets)
  const l = 1.1 + r() * 0.3, hgt = 0.55 + r() * 0.35, z = z0 + 0.27
  // The stack, faced with the ends of split billets: close-laid, of all
  // sizes, some standing out farther than others, the older ones grey.
  b.box(u, y + hgt / 2 - 0.03, z - 0.02, l, hgt, 0.4, 0x3d2f22)
  const own = rng(Math.floor(r() * 1e9))
  const ends = [0xb68d60, 0xa57c50, 0xc19c6e, 0x94704a, 0x8d7a62, 0xaa8a5e]
  const rows = Math.round(hgt / 0.115), across = Math.round(l / 0.128)
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < across - (row % 2); i++) {
      const size = 0.056 + own() * 0.014, out = 0.03 + own() * 0.05
      const xx = u - l / 2 + (i + 0.5 + (row % 2) * 0.5) * (l / across) + (own() - 0.5) * 0.02
      b.cyl(xx, y + 0.03 + row * (hgt / rows) + own() * 0.014, z + 0.18 + out / 2, size, size, out, ends[Math.floor(own() * ends.length)], own() < 0.45 ? 4 : own() < 0.5 ? 5 : 7, [PI / 2, own() * 6, 0])
    }
  // A few bound faggots of brushwood leant on the end.
  if (r() < 0.7)
    for (let i = 0; i < 2; i++) {
      const x = u + l / 2 + 0.15 + i * 0.12
      b.rod([x, y - 0.02, z + 0.2], [x - 0.05, y + 0.95, z - 0.05], 0.12, 0x7c6644, 7)
      b.cyl(x - 0.025, y + 0.45, z + 0.08, 0.13, 0.13, 0.04, 0x5a4a30, 7, [0.25, 0, 0])
    }
}

function barrow(b, u, y, z0, r) {
  mark(b, u, y + 0.5, z0 + 0.2, 0.5, things.barrow)
  // Leant up on end against the wall.
  const z = z0 + 0.12, c = oakNew
  for (const s of [-0.22, 0.22]) b.beam([u + s, y, z + 0.45], [u + s, y + 1.7, z], 0.05, 0.05, c)
  for (let k = 0.3; k < 1.3; k += 0.16) {
    const t = k / 1.7
    b.beam([u - 0.22, y + 1.7 * t, z + 0.45 * (1 - t) + 0.03], [u + 0.22, y + 1.7 * t, z + 0.45 * (1 - t) + 0.03], 0.08, 0.02, 0x9a7a55)
  }
}

function grindstone(b, u, y, z0, r) {
  mark(b, u, y + 0.5, z0 + 0.4, 0.5, things.grindstone)
  const z = z0 + 0.42
  for (const s of [-0.28, 0.28]) {
    b.box(u + s, y + 0.3, z - 0.2, 0.06, 0.65, 0.06, oakGrey)
    b.box(u + s, y + 0.3, z + 0.2, 0.06, 0.65, 0.06, oakGrey)
    b.box(u + s, y + 0.6, z, 0.06, 0.06, 0.48, oakGrey)
  }
  b.box(u, y + 0.2, z, 0.5, 0.18, 0.36, 0x5d4a37)
  // Water in the trough, the round stone over it with a worn rim and an
  // iron collar at the axle, and a wooden grip on the crank.
  b.box(u, y + 0.295, z, 0.42, 0.012, 0.28, 0x2d302c, null, 'base')
  b.cyl(u, y + 0.62, z, 0.3, 0.3, 0.11, 0xa89a82, 22, [0, 0, PI / 2], 'base')
  b.cyl(u, y + 0.62, z, 0.318, 0.318, 0.07, 0x8d8272, 22, [0, 0, PI / 2], 'base')
  for (const s of sides) b.cyl(u + s * 0.066, y + 0.62, z, 0.065, 0.065, 0.025, iron, 10, [0, 0, PI / 2])
  b.rod([u - 0.36, y + 0.62, z], [u + 0.45, y + 0.62, z], 0.02, iron, 8)
  b.rod([u + 0.45, y + 0.62, z], [u + 0.45, y + 0.44, z], 0.018, iron, 8)
  b.rod([u + 0.45, y + 0.44, z], [u + 0.58, y + 0.44, z], 0.028, 0x9a7a55, 10)
}

// A two-wheeled car stood up on its tail against the wall, shafts in the air.
function tippedCart(b, u, y, z0, r) {
  mark(b, u, y + 1, z0 + 0.5, 0.9, wares.cart)
  const z = z0 + 0.62, c = 0x80684e, tilt = 1.18
  const up = [0, cos(PI / 2 - tilt), -sin(PI / 2 - tilt)]
  const p = (s, along, out) => [u + s, y + 0.05 + along * sin(tilt), z - along * cos(tilt) + out]
  for (const s of [-0.55, 0.55]) {
    b.beam(p(s, 0, 0), p(s, 2.1, 0), 0.08, 0.08, c)
    b.beam(p(s * 0.8, 2.1, 0), p(s * 0.55, 3.4, -0.1), 0.06, 0.06, c)
    // Wheels on the ground at the bottom of the bed.
    const wx = u + s * 1.18, wy = y + 0.62
    b.cyl(wx, wy, z - 0.05, 0.62, 0.62, 0.07, 0x6a5440, 18, [0, 0, PI / 2])
    b.cyl(wx + s * 0.05, wy, z - 0.05, 0.1, 0.1, 0.22, 0x5a4636, 8, [0, 0, PI / 2])
  }
  b.rod([u - 1.28, y + 0.62, z - 0.05], [u + 1.28, y + 0.62, z - 0.05], 0.05, 0x6b5442, 6)
  for (let k = 0.1; k < 2.1; k += 0.22) b.beam(p(-0.6, k, 0.03), p(0.6, k, 0.03), 0.18, 0.03, 0x8d7355)
  for (const s of [-0.62, 0.62]) b.beam(p(s, 0, 0.2), p(s, 2.0, 0.2), 0.04, 0.18, 0x7a624a)
  void up
}

// A builder's scaffold before a front: fir uprights, ledgers lashed across
// them above head height, short poles (putlogs) back to the wall under the
// boards, and the materials at the foot away from the door.
function scaffold(b, H, y, r) {
  const { lot, front: z0, door } = H
  const w = lot.width
  mark(b, 0, 1.5, z0 + 0.6, 1.5, things.scaffold)
  const zs = z0 + 0.72, top = 6.2 + lot.levels * 0.3
  const xs = [-w / 2 + 0.25, w / 2 - 0.25]
  // A middle upright stands beside the door, never before it.
  if (w > 5) {
    const clear = door.w / 2 + 0.3
    xs.splice(1, 0, abs(door.x) < clear ? door.x - (Math.sign(door.x) || 1) * clear : 0)
  }
  const pole = 0x9b8a6c, rope = 0xc7ab74
  for (const x of xs) {
    const g = y(x, zs)
    b.rod([x, g - 0.05, zs], [x + 0.03, g + top, zs - 0.03], 0.058, pole, 7, 0.042)
  }
  let lift = 0
  for (const k of [2.55, 4.1, 5.65]) {
    if (k > top) break
    const g = y(0, zs), front = zs + 0.075
    // Poles come in different lengths and run past the uprights.
    const a = xs[0] - 0.12 - r() * 0.4, c = xs.at(-1) + 0.12 + r() * 0.4
    b.rod([a, g + k + (r() - 0.5) * 0.05, front], [c, g + k + (r() - 0.5) * 0.05, front], 0.042, pole, 6, 0.034)
    for (const x of xs) {
      // Putlog, from a hole in the wall out past the ledger.
      b.rod([x + 0.09, g + k + 0.06, z0 - 0.06], [x + 0.09, g + k + 0.06, zs + 0.17 + r() * 0.12], 0.032, pole, 5)
      // The lashing: turns round the joint, two crossing over the ledger
      // and an end left hanging.
      b.cyl(x, g + k, zs + 0.008, 0.07, 0.07, 0.13, rope, 7)
      const f = front + 0.046
      for (const s of sides)
        b.face([x - 0.08 * s - 0.011, g + k - 0.08, f], [x - 0.08 * s + 0.011, g + k - 0.08, f],
          [x + 0.08 * s + 0.011, g + k + 0.08, f], [x + 0.08 * s - 0.011, g + k + 0.08, f], rope, 'base')
      const end = k - 0.3 - r() * 0.12
      b.face([x + 0.074, g + end, f + 0.004], [x + 0.088, g + end, f + 0.004], [x + 0.057, g + k - 0.04, f], [x + 0.043, g + k - 0.04, f], rope, 'base')
    }
    // Two planks to stand on, not quite level with one another.
    const short = lift++ % 2 ? 1 : -1
    b.box(short * 0.14, g + k + 0.11, z0 + 0.27, w - 0.75, 0.04, 0.24, 0xa98a60)
    b.box(-short * 0.1, g + k + 0.115, z0 + 0.53, w - 0.95, 0.04, 0.23, 0x97794f)
  }
  // A brace from foot to first lift at one end.
  b.rod([xs[0] + 0.02, y(xs[0], zs) + 0.45, zs - 0.08], [xs[0] + min(1.3, w * 0.3), y(0, zs) + 2.5, zs - 0.08], 0.03, pole, 6)

  // The materials, on the side away from the door.
  const s = door.x > 0 ? -1 : 1
  const at = (d) => s * (w / 2 - d)
  const g = y(at(0.8), z0 + 0.45)
  heap(b, at(0.72), g, z0 + 0.44, 0.42, 0.33, 0xb1a78f, r)
  heap(b, at(1.5), g, z0 + 0.45, 0.4, 0.29, 0x957a4e, r)
  // A shovel left standing in the sand.
  const sx = at(1.5)
  b.box(sx + s * 0.02, g + 0.3, z0 + 0.46, 0.2, 0.25, 0.022, 0x6f604e, [-0.2, 0.3 * s, 0.22 * s])
  b.rod([sx - s * 0.005, g + 0.4, z0 + 0.45], [sx - s * 0.19, g + 1.15, z0 + 0.4], 0.02, 0x9a7a55, 8)
  b.rod([sx - s * 0.265, g + 1.13, z0 + 0.4], [sx - s * 0.115, g + 1.17, z0 + 0.4], 0.018, 0x9a7a55, 8)
  // A hod leaning on the front: a V of boards on a staff.
  const hx = at(0.2)
  for (const side of sides) b.box(hx + side * 0.065, g + 0.98, z0 + 0.17, 0.02, 0.2, 0.36, 0x80684e, [0.3, 0, side * -0.66])
  b.box(hx, g + 1.01, z0 + 0.03, 0.2, 0.19, 0.018, 0x6f5a45, [0.3, 0, 0])
  b.rod([hx, g - 0.02, z0 + 0.46], [hx, g + 0.92, z0 + 0.19], 0.024, 0x8a6e4e, 8)
  // A mortar tub with the paddle in it, and new tiles stacked askew.
  if (w > 4.2) {
    const tx = at(2.3)
    b.lathe(tx, g - 0.02, z0 + 0.45, [[0, 0.21], [0.3, 0.27], [0.32, 0.275], [0.32, 0.23], [0.25, 0.22]], 0x6b5238, 12, 1)
    b.cyl(tx, g + 0.24, z0 + 0.45, 0.228, 0.228, 0.02, 0xbfb8a6, 12)
    b.rod([tx + 0.05, g + 0.2, z0 + 0.45], [tx - 0.22, g + 0.72, z0 + 0.3], 0.018, 0x9a7a55, 7)
  }
  const tiles = w > 4.2 ? at(2.85) : at(2.15)
  for (const [dx, n] of [[0, 9], [0.28, 5]])
    for (let i = 0; i < n; i++)
      b.box(tiles - s * dx + (r() - 0.5) * 0.035, g + 0.015 + i * 0.026, z0 + 0.3 + (r() - 0.5) * 0.03,
        0.18, 0.022, 0.27, [0xa8573a, 0xb2603f, 0x9a4d34, 0xbd6c46][floor(r() * 4)], [0, (r() - 0.5) * 0.28, 0], 'base')
  // One stands on edge against the stack.
  b.box(tiles + s * 0.14, g + 0.13, z0 + 0.3, 0.022, 0.27, 0.17, 0xb2603f, [0, 0, s * 0.42], 'base')
}

function ladder(b, u, z0, w, r, poor) {
  const l = min(w - 0.6, 4.2), z = z0 + 0.08, y = 2.18
  mark(b, u, y, z, 0.8, things.ladder)
  for (const dy of [0, 0.36]) b.box(u, y + dy, z, l, 0.05, 0.05, 0x8c7a60)
  for (let x = -l / 2 + 0.15; x < l / 2; x += 0.3) b.rod([u + x, y, z], [u + x, y + 0.36, z], 0.015, 0x7d6a50, 4)
  for (const s of sides) b.box(u + s * (l / 2 - 0.3), y + 0.18, z - 0.02, 0.03, 0.5, 0.03, iron, null, 'base')
}

// The side of the building nearest a street, a little out from the wall.
function firegear(b, m, segs, ground, height) {
  const c = cos(m.angle), s = sin(m.angle)
  const at = (u, v) => [m.x + c * u + s * v, m.z - s * u + c * v]
  let best = null
  for (const t of sides) {
    const p = at(t * (m.width / 2 + 0.6), 0)
    for (const q of segs) {
      const d = segDist(p[0], p[1], [q.x, q.z], [q.X, q.Z]).d
      if (!best || d < best.d) best = { d, t }
    }
  }
  if (!best || best.d > 12) return
  const t = best.t, u = t * (m.width / 2 + 0.07)
  const g = height(m.x, m.z)
  b.local(m.x, g, m.z, m.angle, () => {
    const v0 = -m.depth * 0.12
    mark(b, u, 2.2, v0, 1.2, things.buckets)
    // A rail of pegs with leather buckets, tarred black and painted.
    b.box(u, 2.42, v0, 0.06, 0.08, 1.9, 0x5a4a3a)
    for (let i = 0; i < 6; i++) {
      const v = v0 - 0.8 + i * 0.32
      b.rod([u, 2.4, v], [u + t * 0.12, 2.4, v], 0.012, 0x5a4a3a, 4)
      b.lathe(u + t * 0.14, 2.0, v, [[0, 0.085], [0.3, 0.11], [0.32, 0.115]], 0x2d2620, 8, 1)
      b.box(u + t * 0.255, 2.17, v, 0.004, 0.08, 0.08, i % 2 ? 0xa3241c : 0xc9a24f, null, 'base')
      b.rod([u + t * 0.14, 2.32, v - 0.1], [u + t * 0.14, 2.38, v + 0.1], 0.008, 0x3b2c22, 4)
    }
    // Two long hooks and a ladder on iron staples above.
    mark(b, u, 3.2, v0 + 3, 1.5, things.ladder)
    for (const [y, l] of [[3.05, 6.2], [3.3, 5.4]]) {
      b.rod([u + t * 0.1, y, v0 + 0.5], [u + t * 0.1, y, v0 + 0.5 + l], 0.04, 0x8a7a60, 6)
      b.rod([u + t * 0.1, y, v0 + 0.5 + l], [u + t * 0.1, y + 0.28, v0 + 0.7 + l], 0.025, iron, 4)
      b.rod([u + t * 0.1, y, v0 + 0.5 + l], [u + t * 0.1, y - 0.22, v0 + 0.62 + l], 0.025, iron, 4)
      for (const k of [1, l - 1]) b.box(u + t * 0.05, y - 0.05, v0 + 0.5 + k, 0.1, 0.03, 0.03, iron, null, 'base')
    }
  })
}

// --- The kennel ----------------------------------------------------------

function kennels(b, segs, houses, ground, inCell, bank, R) {
  // Only along stretches with fronts on them, so the hand-built quarters
  // and the open fields keep their own ground.
  const fronts = houses.map((H) => H.at(0, H.lot.depth / 2 + 0.2))
  const lined = (x, z, w) => fronts.some(([a, c]) => hypot(a - x, c - z) < w / 2 + 6)
  const step = 1.25
  for (const s of segs) {
    const w = s.road.width
    // An unpaved lane has no laid channel, only its own mud.
    if (s.mire || w < 2.6 || (bank && w < 5)) continue
    const lanes = w >= 7.5 ? [-(w / 2 - 1.0), w / 2 - 1.0] : [0]
    const half = w >= 7.5 ? 0.3 : w < 3.4 ? 0.2 : 0.34
    const nx = -s.dz, nz = s.dx
    for (const off of lanes) {
      const run = []
      for (let d = 0; d <= s.len + 0.001; d += step) {
        const t = min(d, s.len)
        const x = s.x + s.dx * t + nx * off, z = s.z + s.dz * t + nz * off
        const ok = inCell(x, z) && lined(x, z, w)
        run.push({ x, z, t, ok, deep: 0 })
        if (ok && R() < 0.33) litter(b, x, z, s, half, ground, R)
        if (d >= s.len) break
        if (d + step > s.len && d < s.len) d = s.len - step
      }
      // The dip in the paving starts from nothing and dies away again.
      for (const list of [run, [...run].reverse()]) {
        let since = 0
        for (const p of list) {
          since = p.ok ? since + 1 : 0
          p.deep = list === run ? since : min(p.deep, since)
        }
      }
      // North of the river the paving's own shader draws the channel.
      if (bank) for (let i = 1; i < run.length; i++) if (run[i].ok && run[i - 1].ok) strip(b, run[i - 1], run[i], nx, nz, half, ground)
    }
    // Plank bridges where side kennels pass a door.
    if (lanes.length === 2)
      for (const H of houses) {
        if (H.width < 7.5) continue
        const [px, pz] = H.at(H.door.x, H.lot.depth / 2 + 0.5)
        const q = segDist(px, pz, [s.x, s.z], [s.X, s.Z])
        if (q.d > w / 2 + 0.8 || q.t <= 0 || q.t >= 1) continue
        const side = (px - q.px) * nx + (pz - q.pz) * nz > 0 ? 1 : -1
        const kx = q.px + nx * side * (w / 2 - 1.0), kz = q.pz + nz * side * (w / 2 - 1.0)
        if (!inCell(kx, kz)) continue
        const g = ground(kx, kz)
        b.local(kx, g, kz, atan2(s.dx, s.dz), () => {
          b.box(0, 0.035, 0, 0.9, 0.04, 0.85, 0x6e5f4d)
          b.box(0, 0.06, -0.25, 0.92, 0.012, 0.02, 0x4e4236)
        })
      }
  }
  // Flat stones across the central kennel where a lane comes in.
  for (const s of segs) {
    if (s.road.width < 2.6 || s.road.width >= 7.5) continue
    for (const end of [[s.x, s.z], [s.X, s.Z]]) {
      if (!inCell(...end)) continue
      for (const o of segs) {
        if (o === s || o.road === s.road || o.road.width < 2.6 || o.road.width >= 7.5) continue
        const q = segDist(end[0], end[1], [o.x, o.z], [o.X, o.Z])
        if (q.d > 0.6 || q.t < 0.02 || q.t > 0.98) continue
        // Lay three stones across the through street's kennel, beside the mouth.
        const g = ground(q.px, q.pz)
        const ang = atan2(o.dx, o.dz)
        const shift = (s.road.width / 2 + 0.6) * (R() < 0.5 ? -1 : 1)
        b.local(q.px + o.dx * shift, g, q.pz + o.dz * shift, ang, () => {
          for (const k of [-0.42, 0, 0.42]) b.box(k + (R() - 0.5) * 0.06, 0.03, 0, 0.36, 0.06, 0.5 + R() * 0.1, 0xa59a86, [0, R() * 0.2, 0], 'stone')
        })
      }
    }
  }
}
// Two halves of a shallow dip, as wide again as the water. The stones run on
// from the paving on either side, so the channel shows only by the wet and
// the dirt in its bed.
function strip(b, p, q, nx, nz, half, ground) {
  const y = (x, z) => ground(x, z) + 0.009
  const bed = (v) => 1 - 0.46 * min(1, (v.deep - 1) / 3)
  for (const s of sides) {
    const a = [p.x + nx * half * 1.5 * s, 0, p.z + nz * half * 1.5 * s]
    const c = [q.x + nx * half * 1.5 * s, 0, q.z + nz * half * 1.5 * s]
    const m0 = [p.x, 0, p.z], m1 = [q.x, 0, q.z]
    for (const v of [a, c, m0, m1]) v[1] = y(v[0], v[2])
    // Order the corners so the face looks up.
    const quad = s > 0 ? [m0, a, c, m1] : [a, m0, m1, c]
    const cols = s > 0 ? [bed(p), 1, 1, bed(q)] : [1, bed(p), bed(q), 1]
    b.face(...quad, 0xe2d4c2, 'cobble', [1, 1], cols)
    const { uv, pos } = b.bins.get('cobble')
    for (let i = 4; i > 0; i--) {
      uv[uv.length - 2 * i] = pos[pos.length - 3 * i] / 2.4
      uv[uv.length - 2 * i + 1] = pos[pos.length - 3 * i + 2] / 2.4
    }
  }
}
function litter(b, x, z, s, half, ground, R) {
  const g = ground(x, z) + 0.03
  const n = 1 + floor(R() * 3)
  for (let i = 0; i < n; i++) {
    const a = R() * PI, l = 0.12 + R() * 0.28, o = (R() - 0.5) * half * 1.4, d = (R() - 0.5) * 1.1
    const px = x + s.dx * d - s.dz * o, pz = z + s.dz * d + s.dx * o
    const ex = cos(a) * l, ez = sin(a) * l, wx = -sin(a) * 0.05, wz = cos(a) * 0.05
    const kind = R()
    if (kind < 0.6)
      b.face([px, g, pz], [px + wx, g, pz + wz], [px + wx + ex, g + 0.005, pz + wz + ez], [px + ex, g + 0.005, pz + ez], R() < 0.5 ? 0xb89c5a : 0x8f7a48, 'straw')
    else if (kind < 0.85) b.ball(px, g - 0.005, pz, 0.08 + R() * 0.08, 0.035, 0.07 + R() * 0.06, R() < 0.5 ? 0x3f3326 : 0x5a4c38, null, 4)
    else b.box(px, g, pz, 0.08, 0.02, 0.05, R() < 0.5 ? 0x9b8f7a : 0x6c7a5a, [0, a, 0], 'base')
  }
}

// --- Open ground ---------------------------------------------------------

function yards(b, segs, houses, ground, inCell, bank, R, cx, cz) {
  const plan = quarter(bank ? 'bank' : 'city')
  const clear = (x, z, r) => !plan.obstruction(x, z, r) && !plan.street(x, z, r) && inCell(x, z) &&
    houses.some((H) => {
      const [a, c] = H.at(0, H.lot.depth / 2)
      return hypot(a - x, c - z) < 18
    })
  // Candidate spots along the edge of each way.
  const spots = (r) => {
    const out = []
    for (const s of segs) {
      if (s.road.width < 2.6) continue
      for (let d = 2; d < s.len - 2; d += 2.5)
        for (const side of sides) {
          const off = s.road.width / 2 + r + 0.3
          const x = s.x + s.dx * d - s.dz * off * side, z = s.z + s.dz * d + s.dx * off * side
          if (clear(x, z, r)) out.push({ x, z, a: atan2(s.dx, s.dz) + (side > 0 ? PI : 0), s })
        }
    }
    return out
  }
  const riverside = !bank && cx < -215
  const ditchside = !bank && nearWall(cx, cz) < 30 && !within([cx, cz])
  if ((riverside || ditchside) && R() < 0.55) {
    const list = spots(1.6)
    if (list.length) {
      const p = list[floor(R() * list.length)]
      laystall(b, p, ground(p.x, p.z), R)
    }
  } else if (R() < 0.28) {
    const list = spots(0.9)
    if (list.length) {
      const p = list[floor(R() * list.length)]
      wellhead(b, p, ground(p.x, p.z), R)
    }
  }
  if (R() < 0.3) {
    const list = spots(1.3)
    if (list.length) {
      const p = list[floor(R() * list.length)]
      dray(b, p, ground(p.x, p.z), R)
    }
  }
}

function laystall(b, p, g, R) {
  b.local(p.x, g, p.z, p.a, () => {
    mark(b, 0, 0.5, 0, 1.6, things.laystall)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, d = R() * 0.9
      b.ball(d * cos(a), -0.05, d * sin(a), 1.2 + R() * 0.8, 0.6 + R() * 0.5, 1.1 + R() * 0.6, i % 3 ? 0x4d3f2e : 0x6a5a42, null, 6)
    }
    for (let i = 0; i < 18; i++) {
      const a = R() * 2 * PI, d = R() * 1.4, y = 0.1 + R() * 0.45 * (1 - d / 1.6)
      const x = d * cos(a), z = d * sin(a), t = R() * PI
      b.face([x, y, z], [x + 0.4 * cos(t), y + 0.05, z + 0.4 * sin(t)], [x + 0.4 * cos(t), y + 0.07, z + 0.4 * sin(t) + 0.1], [x, y + 0.02, z + 0.1], R() < 0.5 ? 0xb39a5c : 0x8c774a, 'straw')
    }
    // Broken pots and bones.
    for (let i = 0; i < 6; i++) b.box((R() - 0.5) * 2, 0.15 + R() * 0.2, (R() - 0.5) * 1.6, 0.12, 0.03, 0.08, i % 2 ? 0xa9643d : 0xd8cdb4, [R(), R() * 3, 0], 'base')
    // A shovel stuck in it.
    b.rod([0.6, 0.2, 0.2], [0.85, 1.4, 0.35], 0.022, 0x7b6346)
    b.box(0.57, 0.12, 0.18, 0.2, 0.28, 0.03, 0x4c4038, [0, 0.5, 0.2], 'base')
  })
}

function wellhead(b, p, g, R) {
  b.local(p.x, g, p.z, p.a, () => {
    if (R() < 0.5) {
      // A pump: a squared elm trunk with a lead spout, a handle and a trough.
      mark(b, 0, 0.9, 0, 0.6, wares.pump)
      b.box(0, 0.95, 0, 0.32, 2.0, 0.32, 0x6f6252)
      b.cyl(0, 2.0, 0, 0.05, 0.24, 0.14, 0x58544f, 4, [0, PI / 4, 0])
      b.rod([0, 1.1, 0.16], [0, 1.0, 0.42], 0.035, 0x6b6c6c, 6)
      b.rod([0, 1.75, -0.17], [0, 1.45, -0.75], 0.03, 0x5e4a38)
      b.box(0, 0.22, 0.5, 0.6, 0.3, 0.4, 0x5d4c3a)
      b.box(0, 0.36, 0.5, 0.5, 0.02, 0.3, 0x2f3330, null, 'base')
      b.box(0, 0.02, 0.35, 1.0, 0.06, 1.1, 0x9d927f, null, 'stone')
    } else {
      mark(b, 0, 0.6, 0, 0.7, things.well)
      // A round curb of stone, two posts and a windlass.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 2 * PI
        b.box(0.48 * sin(a), 0.33, 0.48 * cos(a), 0.27, 0.72, 0.17, i % 2 ? 0xa99c85 : 0xb3a68f, [0, a, 0], 'stone')
      }
      b.cyl(0, 0.62, 0, 0.42, 0.42, 0.02, 0x22231f, 10)
      for (const s of sides) b.box(s * 0.62, 0.9, 0, 0.12, 1.8, 0.12, oakGrey)
      b.rod([-0.7, 1.45, 0], [0.7, 1.45, 0], 0.08, 0x7a6550, 8)
      b.rod([0.7, 1.45, 0], [0.82, 1.3, 0.1], 0.02, iron)
      b.box(0, 1.85, 0, 1.55, 0.08, 0.3, 0x6e604f)
      b.rod([0, 1.4, 0], [0, 0.95, 0], 0.008, 0xa88b55, 4)
      b.lathe(0.3, 0.73, 0.55, [[0, 0.12], [0.26, 0.14], [0.28, 0.13]], 0x5c4732, 8, 1)
    }
  })
}

function dray(b, p, g, R) {
  b.local(p.x, g, p.z, p.a + PI / 2, () => {
    mark(b, 0, 0.6, 0, 1.2, things.sling)
    const c = 0x7d6650
    // A long low car on two small wheels, the shafts down on a block.
    for (const s of [-0.5, 0.5]) {
      b.beam([-1.4, 0.48, s], [1.2, 0.5, s], 0.09, 0.09, c)
      b.beam([1.2, 0.5, s * 0.8], [2.8, 0.15, s * 0.7], 0.07, 0.07, c)
      b.cyl(-0.2, 0.42, s * 1.12, 0.42, 0.42, 0.08, 0x5e4a38, 16, [PI / 2, 0, 0])
      b.cyl(-0.2, 0.42, s * 1.2, 0.08, 0.08, 0.16, 0x4d3c2e, 8, [PI / 2, 0, 0])
    }
    b.rod([-0.2, 0.42, -0.62], [-0.2, 0.42, 0.62], 0.05, 0x5e4a38)
    b.box(2.8, 0.06, 0, 0.3, 0.14, 0.4, 0x6b5a48)
    for (let k = -1.3; k < 1.2; k += 0.25) b.box(k, 0.55, 0, 0.2, 0.03, 1.08, 0x917657)
    const n = 2 + floor(R() * 2)
    for (let i = 0; i < n; i++) {
      const x = -0.9 + i * 0.72
      b.cyl(x, 0.85, 0, 0.27, 0.27, 0.62, 0x6b4a2e, 10, [PI / 2, 0, 0])
      for (const k of [-0.24, 0.24]) b.cyl(x, 0.85, k, 0.29, 0.29, 0.04, 0x3f3027, 10, [PI / 2, 0, 0])
    }
    mark(b, -0.5, 0.85, 0, 0.6, wares.cask)
  })
}

// --- Street posts --------------------------------------------------------

function post(b, x, g, z, angle, r, H) {
  const sheriff = H.site?.kind === 'sheriff'
  b.local(x, g, z, angle, () => {
    const hgt = 0.95 + r() * 0.2, lean = (r() - 0.5) * 0.04
    const c = [oakGrey, 0x766d60, 0x8b7f6e, 0x6f675c][floor(r() * 4)]
    // A round post, its head worn pale and smooth by hands and ropes.
    const turn = r()
    b.pole(0, -0.3, 0, 0.108, hgt + 0.39, c, [lean, turn, lean * 0.5])
    // Some have a band of iron to hold a split head together.
    if (turn < 0.4) b.cyl(0, hgt - 0.08, 0, 0.104, 0.104, 0.045, iron, 8)
    if (r() < 0.22) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 2 * PI, e = ((i + 1) / 6) * 2 * PI
        b.rod([0.1 + 0.002, hgt - 0.28 + 0.065 * cos(a), 0.065 * sin(a)], [0.102, hgt - 0.28 + 0.065 * cos(e), 0.065 * sin(e)], 0.009, iron, 4)
      }
      b.box(0.1, hgt - 0.2, 0, 0.02, 0.04, 0.04, iron, null, 'base')
    }
    if (r() < 0.12) {
      // A bill pasted on the side to the street.
      const q = sheets[1 + floor(r() * 3)]
      b.face([0.111, hgt - 0.75, -0.06], [0.111, hgt - 0.75, 0.06], [0.111, hgt - 0.5, 0.06], [0.111, hgt - 0.5, -0.06], 0xfff2da, 'paper', null)
      setUV(b, 'paper', q)
      mark(b, 0.1, hgt - 0.6, 0, 0.2, q === sheets[1] ? things.bill : q === sheets[2] ? things.proclamation : wares.ballad)
    }
    if (r() < 0.25) mark(b, 0, hgt / 2, 0, 0.2, things.post)
  })
  void sheriff
}

// --- Named sites ---------------------------------------------------------

function site(b, H, y) {
  const { lot, front: z0, door } = H
  const s = H.site
  if (s.kind === 'sheriff') {
    // A pair of tall painted posts at the door, carved and capped.
    mark(b, door.x, 1.6, z0 + 0.7, 0.8, things.sheriff, 1)
    for (const k of sides) {
      const x = door.x + k * (door.w / 2 + 0.45), g = y(x, z0 + 0.7)
      b.box(x, g + 1.1, z0 + 0.7, 0.24, 2.5, 0.24, 0x7a2e24, null, 'base')
      for (const yy of [0.5, 1.4, 2.1]) b.box(x, g + yy, z0 + 0.7, 0.27, 0.08, 0.27, 0xc9a24f, null, 'base')
      b.lathe(x, g + 2.34, z0 + 0.7, [[0, 0.14], [0.08, 0.16], [0.2, 0.1], [0.3, 0.02]], 0xc9a24f, 8, 1)
      b.box(x, g + 1.75, z0 + 0.7, 0.26, 0.42, 0.26, 0x2f4a3b, null, 'base')
      // Proclamations on the street face.
      b.face([x - 0.11, g + 0.85, z0 + 0.83], [x + 0.11, g + 0.85, z0 + 0.83], [x + 0.11, g + 1.18, z0 + 0.83], [x - 0.11, g + 1.18, z0 + 0.83], 0xfff2da, 'paper', null)
      setUV(b, 'paper', sheets[2])
    }
    lantern(b, door.x + door.side * (door.w / 2 + 0.26), z0)
    return
  }
  if (s.kind === 'stocks') {
    const u = -door.side * lot.width * 0.22, g = y(u, z0 + 0.55)
    stocksAt(b, u, g, z0 + 0.5, s.whip)
    return
  }
  if (s.kind === 'conduit') {
    // Beside the door, not over it.
    const w = max(1.9, min(lot.width - door.w - 0.9, 3.0))
    const u = -door.side * (lot.width / 2 - w / 2 - 0.15)
    b.local(u, 0, 0, 0, () => conduit(b, H, (a, v) => y(a + u, v), s.which, w))
  }
}

// An oak post on a stone footing, eight-faced, with a worn head, iron bands
// and two staples with irons for the wrists.
function whippingPost(b, x, g, z) {
  b.cyl(x, g + 0.05, z, 0.23, 0.27, 0.14, 0x9d927f, 8, [0, PI / 8, 0], 'stone')
  b.cyl(x, g + 1.08, z, 0.105, 0.128, 2.06, 0x74664f, 8, [0, PI / 8, 0], 'wood')
  b.pole(x, g + 2.1, z, 0.106, 0.13, 0x7d6e58, [0, PI / 8, 0])
  for (const y of [0.22, 1.98]) b.cyl(x, g + y, z, 0.134 - y * 0.011, 0.134 - y * 0.011, 0.055, iron, 8, [0, PI / 8, 0])
  for (const s of sides) {
    const px = x + s * 0.112
    b.box(px, g + 1.7, z, 0.025, 0.07, 0.07, iron, null, 'base')
    // The ring of each iron, hanging, and the cuff below it.
    for (const [cy, rad] of [[1.62, 0.05], [1.49, 0.038]])
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 2 * PI, c = ((i + 1) / 10) * 2 * PI
        const at = (t) => [px + s * 0.02, g + cy + rad * cos(t), z + 0.02 + rad * sin(t)]
        b.rod(at(a), at(c), 0.009, iron, 4)
      }
  }
}

function stocksAt(b, u, g, z, whip) {
  mark(b, u, g + 0.4, z, 0.8, things.stocks)
  const c = 0x6e6152
  for (const s of sides) b.box(u + s * 0.75, g + 0.35, z, 0.14, 0.85, 0.14, c)
  b.box(u, g + 0.22, z, 1.6, 0.18, 0.08, c)
  b.box(u, g + 0.42, z, 1.6, 0.18, 0.08, 0x7a6c5b)
  for (const k of [-0.42, -0.18, 0.18, 0.42]) b.box(u + k, g + 0.32, z + 0.045, 0.09, 0.08, 0.01, 0x2b2420, null, 'base')
  b.box(u + 0.79, g + 0.43, z + 0.05, 0.04, 0.12, 0.04, iron, null, 'base')
  // A low bench behind for the sitter.
  b.box(u, g + 0.24, z - 0.42, 1.4, 0.05, 0.26, c)
  for (const s of sides) b.box(u + s * 0.6, g + 0.1, z - 0.42, 0.06, 0.26, 0.22, c)
  if (whip) {
    mark(b, u + 1.25, g + 1.2, z, 0.3, things.whip, 1)
    whippingPost(b, u + 1.25, g, z)
    b.rod([u + 1.16, g + 1.72, z + 0.12], [u + 1.16, g + 1.62, z + 0.12], 0.012, iron, 4)
  }
}

// A stone conduit house built against the front, its lead cistern within,
// brass cocks over a stone trough, steps and the water-bearers' tankards.
function conduit(b, H, y, which, w) {
  const { front: z0 } = H
  const d = 0.9, z = z0 + d / 2
  const g = y(0, z0 + 0.9)
  const stone = 0xc9bea6, dark = 0xa89c84
  mark(b, 0, g + 1.6, z0 + 0.6, 1.6, conduitNotes[which] ?? things.conduit, 1.5)
  // Plinth and step.
  b.box(0, g + 0.08, z + 0.1, w + 0.3, 0.22, d + 0.35, dark, null, 'stone')
  b.box(0, g + 1.55, z, w, 2.9, d, stone, null, 'stone')
  // Corner buttresses.
  for (const s of sides) b.box(s * (w / 2 - 0.08), g + 1.3, z + 0.1, 0.24, 2.4, d + 0.12, dark, null, 'stone')
  // Moulded cornice and a battlemented parapet.
  b.box(0, g + 3.05, z, w + 0.18, 0.16, d + 0.16, dark, null, 'stone')
  for (let x = -w / 2 + 0.15; x < w / 2; x += 0.4) b.box(x, g + 3.28, z + d / 2 - 0.04, 0.22, 0.3, 0.14, stone, null, 'stone')
  // A lead roof behind the parapet.
  b.face([-w / 2, g + 3.13, z0 + 0.02], [w / 2, g + 3.13, z0 + 0.02], [w / 2, g + 3.5, z0 + 0.25], [-w / 2, g + 3.5, z0 + 0.25], 0x7d8185, 'base')
  // A recessed arch with the cocks and the cistern face.
  const fz = z + d / 2 + 0.005
  b.box(0, g + 1.0, fz - 0.02, 1.1, 1.5, 0.04, 0x6d6352, null, 'stone')
  for (let k = 0; k < 7; k++) {
    const a = PI * (k / 6)
    b.box(0.55 * cos(a), g + 1.75 + 0.45 * sin(a), fz, 0.18, 0.12, 0.06, stone, [0, 0, a - PI / 2], 'stone')
  }
  b.box(0, g + 1.0, fz - 0.01, 1.0, 0.8, 0.02, 0x55595c, null, 'base')
  for (const k of [-0.3, 0, 0.3]) {
    b.rod([k, g + 0.95, fz], [k, g + 0.95, fz + 0.16], 0.025, 0xc49a4a, 6)
    b.rod([k, g + 0.95, fz + 0.15], [k, g + 0.86, fz + 0.17], 0.02, 0xc49a4a, 6)
    b.cyl(k, g + 1.0, fz + 0.08, 0.01, 0.01, 0.1, 0xc49a4a, 4)
  }
  // The trough.
  b.box(0, g + 0.34, fz + 0.25, 1.15, 0.36, 0.38, dark, null, 'stone')
  b.box(0, g + 0.5, fz + 0.25, 1.0, 0.02, 0.26, 0x2e3431, null, 'base')
  // A carved panel of arms above the arch.
  b.box(0, g + 2.55, fz, 0.48, 0.5, 0.05, 0xd8ccb2, null, 'stone')
  // The City's arms: a red cross on white, a sword in the first quarter.
  b.box(0, g + 2.55, fz + 0.03, 0.3, 0.34, 0.03, 0xe4dccb, null, 'base')
  b.box(0, g + 2.55, fz + 0.045, 0.06, 0.34, 0.02, 0xa3241c, null, 'base')
  b.box(0, g + 2.58, fz + 0.045, 0.3, 0.06, 0.02, 0xa3241c, null, 'base')
  b.box(-0.08, g + 2.66, fz + 0.045, 0.018, 0.1, 0.02, 0xa3241c, null, 'base')
  b.box(-0.08, g + 2.645, fz + 0.045, 0.05, 0.014, 0.02, 0xa3241c, null, 'base')
  if (which === 'fleet') {
    // The tower with images and a bell for the chimes.
    const ty = g + 3.4
    b.box(0, ty + 0.9, z, 1.3, 1.8, 0.9, stone, null, 'stone')
    for (const k of [-0.32, 0.32]) {
      b.box(k, ty + 0.9, z + 0.46, 0.34, 0.95, 0.04, 0x6d6352, null, 'stone')
      // A small carved image in each niche.
      b.cyl(k, ty + 0.72, z + 0.5, 0.06, 0.09, 0.46, 0xd6ccb4, 6, null, 'stone')
      b.ball(k, ty + 1.0, z + 0.5, 0.11, 0.13, 0.11, 0xd6ccb4, null, 6)
    }
    b.box(0, ty + 1.85, z, 1.45, 0.12, 1.05, dark, null, 'stone')
    for (const s of sides) for (const t of sides) b.box(s * 0.55, ty + 2.2, z + t * 0.35, 0.1, 0.6, 0.1, dark, null, 'stone')
    b.lathe(0, ty + 2.0, z, [[0, 0.2], [0.06, 0.19], [0.2, 0.12], [0.38, 0.09], [0.44, 0]], 0xb08a40, 8, 1)
    b.cyl(0, ty + 2.9, z, 0.02, 0.62, 0.45, 0x7d8185, 8, null, 'base')
    b.rod([0, ty + 3.1, z], [0, ty + 3.55, z], 0.02, 0xc49a4a, 4)
    b.ball(0, ty + 3.5, z, 0.09, 0.09, 0.09, 0xd5a646, null, 6)
  }
  // Tankards stood ready.
  for (let i = 0; i < 4; i++) {
    const x = -w / 2 + 0.2 + i * 0.28 + (i > 1 ? w - 1.3 : 0), tz = z + d / 2 + 0.28 + (i % 2) * 0.12
    if (abs(x) < 0.7) continue
    const gt = y(x, tz)
    b.lathe(x, gt - 0.02, tz, [[0, 0.16], [0.4, 0.13], [0.7, 0.08], [0.78, 0.06]], 0x6d5135, 8, 1)
    for (const k of [0.1, 0.4, 0.66]) b.cyl(x, gt + k, tz, 0.16 - k * 0.11, 0.16 - k * 0.11, 0.03, 0x3d3128, 8)
    b.rod([x - 0.05, gt + 0.78, tz], [x + 0.05, gt + 0.78, tz], 0.012, 0x5d4a38, 4)
    mark(b, x, gt + 0.4, tz, 0.2, foods.tankard, 0.4)
  }
}
void devices
void sqrt
