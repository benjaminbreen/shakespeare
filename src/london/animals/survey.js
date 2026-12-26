// What the animals need to know about the surveyed streets, worked out once
// for a quarter: which roads carry carts and which only pack horses, where
// the inns, conduits, butchers and dung heaps are, the window sills a cat
// can sit on, and the yards for hens, geese and pigs. Everything is turned
// into the axes of the place's sim, where the animals live.
import { design, doorway } from '../../places/building.js'
import * as country from '../../country/index.js'
import * as lanes from '../../country/ways.js'

const { hypot, sin, cos, atan2, floor, min, max, abs, PI } = Math

// The through roads that carried most of the wheeled traffic: the great
// streets out to the gates and the bridge, and Thames Street along the
// quays. Their carts come more often.
const great = /^(Fleet Street|Ludgate Hill|Holborn|Snow Hill|Newgate Street|Aldersgate Street|Aldgate Street|Leadenhall Street|Fenchurch Street|Gracechurch Street|Little Eastcheap|Thames Street|Tower Street|Long Southwark|Blackman Street|Kent Street|St Olave’s Street|West Smithfield|St John Street|Bermondsey Street|The Strand|Old Street|Houndsditch|Tower Hill)$/
// Courts, stairs, churchyards and precincts: no horses.
const closed = /Churchyard|churchyard|Stairs|stairs|Court|Hospital|Inner Temple|Middle Temple|The gardens|St George’s Fields|Guildhall Yard|The quay|Christ’s Hospital/

// Places of note in quarter axes, from Stow where he names them. Each is
// given by a road and how far along it (0 to 1), and the side of the road
// (1 left, -1 right, looking along the road's own direction).
const notable = {
  city: {
    // Carriers' and travellers' inns with yards behind a gate.
    inns: [
      { road: 'Ludgate Hill', f: 0.35, side: 1, name: 'the Bell Savage' },
      { road: 'Gracechurch Street', f: 0.45, side: -1, name: 'the Cross Keys' },
      { road: 'Gracechurch Street', f: 0.7, side: 1, name: 'the Bell' },
      { road: 'Snow Hill', f: 0.5, side: 1, name: 'an inn' },
      { road: 'Holborn', f: 0.8, side: -1, name: 'an inn' },
      { road: 'Aldersgate Street', f: 0.6, side: 1, name: 'an inn' },
      { road: 'Fleet Street', f: 0.35, side: 1, name: 'an inn' },
      { road: 'Aldgate Street', f: 0.25, side: -1, name: 'an inn' },
      { road: 'St John Street', f: 0.4, side: -1, name: 'an inn' },
      { road: 'Fenchurch Street', f: 0.5, side: 1, name: 'an inn' },
    ],
    // Conduits Stow lists beyond Cheapside's own.
    conduits: [
      { road: 'Fleet Street', f: 0.88, side: 0, name: 'the conduit in Fleet Street' },
      { road: 'Gracechurch Street', f: 0.55, side: 0, name: 'the conduit in Gracechurch Street' },
      { road: 'Snow Hill', f: 0.85, side: 0, name: 'Holborn conduit' },
      { road: 'Aldgate Street', f: 0.75, side: 0, name: 'the conduit by Aldgate' },
    ],
    // Butchers: St Nicholas Shambles in Newgate Street, and Eastcheap.
    flesh: [
      { road: 'Newgate Street', f: 0.55, side: 1, name: 'the Shambles' },
      { road: 'Newgate Street', f: 0.7, side: -1, name: 'the Shambles' },
      { road: 'Little Eastcheap', f: 0.5, side: 1, name: 'Eastcheap' },
      { road: 'Little Eastcheap', f: 0.3, side: -1, name: 'Eastcheap' },
    ],
    // Dung heaps and laystalls on the edge of the town.
    dung: [
      { road: 'Turnmill Street', f: 0.5, side: 1 },
      { road: 'Chick Lane', f: 0.4, side: -1 },
      { road: 'Houndsditch', f: 0.5, side: 1 },
      { road: 'Hog Lane', f: 0.5, side: -1 },
      { road: 'Cow Lane', f: 0.3, side: 1 },
      { road: 'Fleet Lane', f: 0.5, side: 1 },
      { road: 'Whitecross Street', f: 0.6, side: -1 },
      { road: 'East Smithfield', f: 0.5, side: 1 },
      { road: 'Long Lane', f: 0.7, side: -1 },
    ],
  },
  bank: {
    inns: [
      { road: 'White Hart Yard', f: 0.04, side: 0, name: 'the White Hart' },
      { road: 'George Yard', f: 0.04, side: 0, name: 'the George' },
      { road: 'Tabard Yard', f: 0.04, side: 0, name: 'the Tabard' },
      { road: 'Queen’s Head Yard', f: 0.05, side: 0, name: 'the Queen’s Head' },
      { road: 'Spur Yard', f: 0.06, side: 0, name: 'the Spur' },
    ],
    conduits: [{ road: 'Long Southwark', f: 0.3, side: 0, name: 'a conduit' }],
    flesh: [{ road: 'Long Southwark', f: 0.55, side: 1, name: 'the Borough market' }],
    dung: [
      { road: 'Kent Street', f: 0.6, side: 1 },
      { road: 'Long Lane', f: 0.4, side: -1 },
      { road: 'Bermondsey Street', f: 0.5, side: 1 },
      { road: 'Horsleydown', f: 0.5, side: -1 },
    ],
  },
}

// Droves, as chains of named roads in order. Sheep and cattle came to
// Smithfield from the north and west, and went on from it to the butchers.
const droveWays = {
  city: [
    { id: 'st-john', names: ['St John Street', 'West Smithfield'], beasts: 'cattle', to: 'smithfield' },
    { id: 'holborn', names: ['Holborn', 'Snow Hill', 'Cow Lane', 'West Smithfield'], beasts: 'sheep', to: 'smithfield' },
    { id: 'aldersgate', names: ['Aldersgate Street', 'Long Lane'], beasts: 'sheep', to: 'smithfield', from: 0.35 },
    { id: 'turnmill', names: ['Turnmill Street', 'Cow Cross Street', 'West Smithfield'], beasts: 'cattle', to: 'smithfield' },
    { id: 'shambles', names: ['West Smithfield', 'Giltspur Street', 'Newgate Street'], beasts: 'sheep', to: 'shambles', from: 0.28, until: 0.78 },
    { id: 'eastcheap', names: ['Gracechurch Street', 'Little Eastcheap'], beasts: 'cattle', to: 'eastcheap', reverseFirst: true },
  ],
  bank: [
    { id: 'kent', names: ['Kent Street', 'Blackman Street', 'Long Southwark'], beasts: 'sheep', to: 'bridge' },
    { id: 'long-lane', names: ['Long Lane', 'Blackman Street'], beasts: 'cattle', to: 'bridge' },
  ],
}

function lengthOf(P) {
  let L = 0
  for (let i = 1; i < P.length; i++) L += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])
  return L
}
// Points every `step` metres along a line, with the heading there.
function resample(P, step) {
  const out = []
  let carry = 0
  for (let i = 1; i < P.length; i++) {
    const [x, z] = P[i - 1],
      [X, Z] = P[i]
    const d = hypot(X - x, Z - z)
    if (d < 1e-6) continue
    let u = carry
    while (u <= d) {
      out.push([x + ((X - x) * u) / d, z + ((Z - z) * u) / d])
      u += step
    }
    carry = u - d
  }
  const last = P.at(-1)
  if (!out.length || hypot(out.at(-1)[0] - last[0], out.at(-1)[1] - last[1]) > 0.5) out.push([...last])
  return out
}
// A point a fraction f along a line, and the heading there.
function along(P, f) {
  const L = lengthOf(P) * f
  let run = 0
  for (let i = 1; i < P.length; i++) {
    const [x, z] = P[i - 1],
      [X, Z] = P[i]
    const d = hypot(X - x, Z - z)
    if (run + d >= L || i === P.length - 1) {
      const k = d ? min(1, (L - run) / d) : 0
      return { x: x + (X - x) * k, z: z + (Z - z) * k, a: atan2(X - x, Z - z) }
    }
    run += d
  }
  return { x: P[0][0], z: P[0][1], a: 0 }
}

export function survey(ctx) {
  const { plan, cells, size, toPlace, fromPlace, turn, lift } = ctx
  const id = ctx.bank ? 'bank' : 'city'
  const P = (x, z) => toPlace(x, z)
  // Ground and solid ground in the place's axes.
  // Outside London they are the country's (src/country/), in the same axes.
  // Each quarter keeps to its own side of the river.
  const outside = (x, z) => country.beyond(x, z) > 0
  const outskirts = (x, z) => country.near(x, z) && country.north(x, z) === (id === 'city')
  const ground = (x, z) => {
    if (outside(x, z)) return country.height(x, z)
    const [u, v] = fromPlace(x, z)
    return ctx.height(u, v) + lift
  }
  const solid = (x, z, r = 0.3) => {
    if (outside(x, z)) return !country.free(x, z, r) || country.wet(x, z)
    const [u, v] = fromPlace(x, z)
    return ctx.solid(u, v, r)
  }
  // Open street at (x, z): on a surveyed way and clear of houses.
  const open = (x, z, r = 0.3) => {
    if (outside(x, z)) return lanes.walked(x, z).people > 0 && country.free(x, z, r)
    const [u, v] = fromPlace(x, z)
    return !!plan.street(u, v, 0) && !ctx.solid(u, v, r)
  }

  // Roads, in place axes, with what may use them.
  const roads = []
  for (const [i, r] of plan.roads.entries()) {
    if (r.points.length < 2) continue
    const pts = r.points.map(([x, z]) => P(x, z))
    const length = lengthOf(pts)
    if (length < 12) continue
    const shut = closed.test(r.name)
    const kind = shut ? 'none' : r.width >= 4.5 ? 'cart' : r.width >= 2.7 ? 'pack' : 'none'
    const fine = resample(pts, 4)
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity
    for (const [x, z] of fine) {
      x0 = min(x0, x)
      x1 = max(x1, x)
      z0 = min(z0, z)
      z1 = max(z1, z)
    }
    roads.push({ i, name: r.name, width: r.width, pts, fine, length, kind, great: great.test(r.name), box: [x0, x1, z0, z1] })
  }
  const byName = (name) => roads.filter((r) => r.name === name)

  // A spot by a road: f along it, side 1 left, -1 right, 0 the middle.
  function by({ road, f, side }, inset = 1.1) {
    const r = byName(road)[0]
    if (!r) return null
    const p = along(r.pts, f)
    const off = side ? side * max(0, r.width / 2 - inset) : 0
    // Left of a heading a is (cos a, -sin a).
    return { x: p.x + cos(p.a) * off, z: p.z - sin(p.a) * off, a: p.a, road: r }
  }
  const named = notable[id]
  const inns = named.inns.map((q) => ({ ...q, ...by(q, 1.3) })).filter((q) => q.road)
  const conduits = named.conduits.map((q) => ({ ...q, ...by(q) })).filter((q) => q.road)
  const flesh = named.flesh.map((q) => ({ ...q, ...by(q, 1.4) })).filter((q) => q.road)
  const dung = named.dung.map((q) => ({ ...q, ...by(q, 0.9) })).filter((q) => q.road)
  // Spots other layers have made: inn yards, flesh markets, laystalls and
  // conduits, read when asked, as the layers may add them later.
  function spotsOf(kind, goods) {
    const out = []
    for (const s of ctx.spots || []) {
      if (s.kind !== kind || (goods && s.goods !== goods)) continue
      const [x, z] = P(s.x, s.z)
      out.push({ x, z, a: (s.a || 0) + turn, name: s.name, spot: s })
    }
    return out
  }

  // Drove ways: the named roads joined end to end.
  const droves = []
  for (const w of droveWays[id]) {
    const parts = w.names.map((n) => byName(n)[0]).filter(Boolean)
    if (parts.length !== w.names.length) continue
    let path = parts[0].pts.slice()
    // Start the first road at the end away from the second.
    if (parts[1]) {
      const [a, b] = [path[0], path.at(-1)]
      const near = (p) => min(...[parts[1].pts[0], parts[1].pts.at(-1)].map((q) => hypot(q[0] - p[0], q[1] - p[1])))
      if (near(a) < near(b)) path.reverse()
    } else if (w.reverseFirst) path.reverse()
    for (const part of parts.slice(1)) {
      const end = path.at(-1)
      let next = part.pts.slice()
      if (hypot(next.at(-1)[0] - end[0], next.at(-1)[1] - end[1]) < hypot(next[0][0] - end[0], next[0][1] - end[1])) next.reverse()
      // Join at the nearest point of the next road, not its far end.
      let k = 0,
        best = Infinity
      const fine = resample(next, 2)
      for (const [j, q] of fine.entries()) {
        const d = hypot(q[0] - end[0], q[1] - end[1])
        if (d < best) {
          best = d
          k = j
        }
      }
      path = path.concat(fine.slice(k + 1))
    }
    path = resample(path, 3)
    if (w.from) path = path.slice(floor(path.length * w.from))
    if (w.until) path = path.slice(0, floor(path.length * w.until))
    droves.push({ ...w, path, length: lengthOf(path) })
  }
  droves.push(...lanes.droveways(1700, id === 'city'))

  // House fronts near a point, for cats and yards. Lots are binned in
  // cells of `size` metres in quarter axes.
  const fronts = new Map()
  function front(lot) {
    let f = fronts.get(lot)
    if (f) return f
    const s = sin(lot.angle),
      c = cos(lot.angle)
    // The middle of the street wall, and the way out into the street.
    const [x, z] = P(lot.x + (s * lot.depth) / 2, lot.z + (c * lot.depth) / 2)
    const out = lot.angle + turn
    f = { lot, x, z, a: out, y: lot.y + lift, width: lot.width, edge: lot.model.district === 'edge', bank: lot.model.district === 'bank' }
    fronts.set(lot, f)
    return f
  }
  function lotsNear(x, z, R) {
    const [u, v] = fromPlace(x, z)
    const out = []
    const i0 = floor((u - R) / size),
      i1 = floor((u + R) / size),
      j0 = floor((v - R) / size),
      j1 = floor((v + R) / size)
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const c = cells.get(i * 1024 + j)
        if (c) for (const lot of c.lots) out.push(lot)
      }
    return out
  }
  // Ledges a cat can sit on: the end of a shop's stall board, let down
  // over the street (src/places/building.js draws it 1.0 m up and 0.55 m
  // deep), and the ridge of a roof that runs along the street.
  const ledges = new Map()
  function ledgesOf(lot) {
    let list = ledges.get(lot)
    if (list) return list
    const f = front(lot)
    list = []
    const m = design(lot.model)
    const door = doorway(lot.model)
    const across = [cos(f.a), -sin(f.a)]
    const put = (u, y, out, high, kind) =>
      // `free` is the way along it that has room, for something beside a cat.
      list.push({ free: lot.seed & 1 ? [across[0], across[1]] : [-across[0], -across[1]], x: f.x + sin(f.a) * out + across[0] * u, z: f.z + cos(f.a) * out + across[1] * u, y: f.y + y, a: f.a, high, kind, lot })
    if (door.shop && door.end - door.start > 1.2) {
      const end = lot.seed & 1 ? door.start + 0.1 : door.end - 0.1
      put(end, 1.05, 0.44, false, 'board')
    }
    if (!m.frontGable && !m.thatch && m.ridge > 4) put((((lot.seed >> 3) & 7) / 7 - 0.5) * m.w * 0.6, m.ridge + 0.03, (m.jetty - m.d) / 2, true, 'roof')
    ledges.set(lot, list)
    return list
  }
  function ledgesNear(x, z, R) {
    const out = []
    for (const lot of lotsNear(x, z, R)) {
      if (lot.back) continue
      for (const l of ledgesOf(lot)) if (hypot(l.x - x, l.z - z) < R) out.push(l)
    }
    return out
  }
  // Yards and lane verges outside the walls for hens, geese and pigs: a
  // patch before a poorer house front on an unpaved way, clear of walls.
  const yards = new Map()
  function yardOf(lot) {
    if (yards.has(lot)) return yards.get(lot)
    const f = front(lot)
    let y = null
    if ((f.edge || f.bank) && lot.width > 4) {
      const cx = f.x + sin(f.a) * 1.9,
        cz = f.z + cos(f.a) * 1.9
      const h = 1.3
      const ok = [
        [0, 0],
        [-h, -h],
        [h, -h],
        [-h, h],
        [h, h],
      ].every(([u, v]) => open(cx + u, cz + v, 0.2))
      // Not on the great streets, which the City kept clear of beasts;
      // pigs only on the lesser lanes and in the Borough.
      const [u, v] = fromPlace(cx, cz)
      const way = byName(plan.street(u, v, 1) || '')[0]
      const lane = !way || (!way.great && way.width < 6.5)
      if (ok && lane) y = { x: cx, z: cz, area: [cx - h, cx + h, cz - h, cz + h], lot, outside: f.edge || f.bank, lane }
    }
    yards.set(lot, y)
    return y
  }
  function yardsNear(x, z, R) {
    // A midden in the hand-built streets has its pigs, orders or no orders.
    const heaps = spotsOf('midden').filter((s) => hypot(s.x - x, s.z - z) < R)
      .map((s) => (s.spot.yard ??= { x: s.x, z: s.z, area: s.spot.area, only: 'pig', lane: true, outside: false }))
    return heaps.concat(patchesNear(x, z, R))
  }
  function patchesNear(x, z, R) {
    const out = outskirts(x, z) ? lanes.yardsNear(x, z, R, (u, v) => country.free(u, v, 1)) : []
    for (const lot of lotsNear(x, z, R)) {
      if (lot.back || (lot.seed & 3) !== 0) continue
      const y = yardOf(lot)
      if (y && hypot(y.x - x, y.z - z) < R) out.push(y)
    }
    return out
  }
  // Whether a point lies within the City wall, by the nearest house lot.
  function inside(x, z) {
    let best = null,
      most = Infinity
    for (const lot of lotsNear(x, z, 30)) {
      const d = abs(lot.x - fromPlace(x, z)[0]) + abs(lot.z - fromPlace(x, z)[1])
      if (d < most) {
        most = d
        best = lot
      }
    }
    return best ? best.model.district === 'city' : false
  }
  // A place along the kennel (the gutter) of a road between lo and hi
  // metres from (x, z), at the street's edge, facing along it.
  function kennel(x, z, lo, hi, r) {
    const near = roadsNear(x, z, hi).filter((q) => q.kind !== 'none')
    const road = near[floor(r() * near.length)]
    if (!road) return null
    const q = road.fine[floor(r() * road.fine.length)]
    const d = hypot(q[0] - x, q[1] - z)
    if (d < lo || d > hi) return null
    const i = road.fine.indexOf(q)
    const n = road.fine[min(road.fine.length - 1, i + 1)],
      p = road.fine[max(0, i - 1)]
    const a = atan2(n[0] - p[0], n[1] - p[1])
    const side = r() < 0.5 ? -1 : 1
    const off = side * max(0, road.width / 2 - 1)
    const s = { x: q[0] + cos(a) * off, z: q[1] - sin(a) * off, a, road, kennel: true }
    return open(s.x, s.z, 0.3) ? s : null
  }
  // Roads passing within R of (x, z), nearest first.
  function roadsNear(x, z, R) {
    const out = []
    for (const r of roads) {
      const [x0, x1, z0, z1] = r.box
      if (x < x0 - R || x > x1 + R || z < z0 - R || z > z1 + R) continue
      let d = Infinity
      for (const q of r.fine) d = min(d, abs(q[0] - x) + abs(q[1] - z))
      if (d < R * 1.2) out.push({ r, d })
    }
    if (outskirts(x, z)) out.push(...lanes.roadsNear(x, z, R))
    return out.sort((a, b) => a.d - b.d).map((q) => q.r)
  }
  // The stretch of a road within R of (x, z), as one run of points, or
  // null if too short. Ends are left at the window's edge or the road's.
  function window(r, x, z, R) {
    const f = r.fine
    let k = -1,
      best = Infinity
    for (let i = 0; i < f.length; i++) {
      const d = hypot(f[i][0] - x, f[i][1] - z)
      if (d < best) {
        best = d
        k = i
      }
    }
    if (best > R) return null
    let a = k,
      b = k
    while (a > 0 && hypot(f[a - 1][0] - x, f[a - 1][1] - z) < R) a--
    while (b < f.length - 1 && hypot(f[b + 1][0] - x, f[b + 1][1] - z) < R) b++
    if ((b - a) * 4 < 24) return null
    return { a, b, path: f.slice(a, b + 1) }
  }
  // The inns about a point, with those of the villages.
  const innsNear = (x, z, R) => (outskirts(x, z) ? [...inns, ...lanes.innsNear(x, z, R)] : inns)
  return { id, roads, ground, solid, open, inside, kennel, inns, innsNear, conduits, flesh, dung, droves, spotsOf, ledgesNear, yardsNear, roadsNear, window, along, resample, lengthOf, front }
}
void PI
