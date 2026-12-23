// The towns and villages round London, and the roads between them.
//
// Near London they are the real ones, set down where they lay at the size of
// this London, about a third of the true distance. A few are moved a little,
// to stand on their own side of the river. See Sources.md. Beyond them the country goes on with
// villages of its own, one to a square of the ground, under names made from
// the old parts of English place-names.
import { beyond, bankside, toss, swell, smooth, city, bank } from './lie.js'

const { floor, hypot, max, min, abs, cos, sin, PI } = Math

// name, north, east, size (1 a hamlet, 2 a village, 3 a large one), county
const Middlesex = 'Middlesex', Surrey = 'Surrey', Kent = 'Kent', Essex = 'Essex'
const known = [
  ['Islington', 905, -235, 3, Middlesex], ['Hoxton', 610, 245, 1, Middlesex], ['Hackney', 1290, 880, 3, Middlesex],
  ['Bethnal Green', 640, 905, 1, Middlesex], ['Stepney', 190, 1080, 3, Middlesex], ['Limehouse', -130, 1330, 2, Middlesex],
  ['Mile End', 470, 1370, 1, Middlesex], ['Bow', 560, 1800, 2, Middlesex], ['Poplar', -160, 1830, 1, Middlesex],
  ['St Pancras', 790, -850, 1, Middlesex], ['Kentish Town', 1330, -1130, 2, Middlesex], ['Holloway', 1610, -590, 1, Middlesex],
  ['Highgate', 2050, -1240, 2, Middlesex], ['Hampstead', 1640, -1930, 2, Middlesex], ['Marylebone', 330, -1390, 1, Middlesex],
  ['Paddington', 130, -1960, 1, Middlesex], ['Knightsbridge', -330, -1420, 1, Middlesex], ['Kensington', -610, -2170, 2, Middlesex],
  ['Chelsea', -960, -1700, 2, Middlesex], ['Fulham', -1150, -2660, 2, Middlesex], ['Hornsey', 2570, -560, 2, Middlesex],
  ['Tottenham', 2930, 430, 3, Middlesex], ['Clapton', 1830, 830, 1, Middlesex], ['Kilburn', 850, -2310, 1, Middlesex],
  ['Willesden', 1330, -3110, 2, Middlesex], ['Hendon', 2650, -3050, 2, Middlesex], ['Finchley', 2960, -2380, 2, Middlesex],
  ['Hammersmith', -640, -3010, 1, Middlesex], ['Acton', -120, -3960, 2, Middlesex], ['Edmonton', 4060, 690, 3, Middlesex],
  ['Stratford', 1090, 2290, 2, Essex], ['West Ham', 830, 2830, 2, Essex], ['Leyton', 1890, 1930, 2, Essex],
  ['Walthamstow', 2650, 1890, 2, Essex], ['East Ham', 420, 3600, 2, Essex], ['Barking', 910, 4110, 3, Essex],
  ['Lambeth', -690, -620, 2, Surrey], ['Newington', -960, -170, 2, Surrey], ['Kennington', -1240, -560, 1, Surrey],
  ['Walworth', -1180, 160, 1, Surrey], ['Camberwell', -1610, 190, 2, Surrey], ['Peckham', -1480, 720, 1, Surrey],
  ['Dulwich', -2370, 260, 1, Surrey], ['Stockwell', -1720, -480, 1, Surrey], ['Clapham', -1960, -1000, 2, Surrey],
  ['Battersea', -1610, -1720, 2, Surrey], ['Wandsworth', -1900, -2290, 2, Surrey], ['Putney', -1760, -2830, 2, Surrey],
  ['Streatham', -2960, -560, 2, Surrey], ['Tooting', -2890, -1390, 2, Surrey], ['Rotherhithe', -540, 850, 2, Surrey],
  ['Mitcham', -3890, -1560, 2, Surrey], ['Wimbledon', -3020, -2390, 2, Surrey], ['Croydon', -4870, 30, 3, Surrey],
  ['Deptford', -1180, 1420, 3, Kent], ['Greenwich', -1240, 1980, 3, Kent], ['Lewisham', -2000, 1740, 2, Kent],
  ['Lee', -1910, 2300, 1, Kent], ['Charlton', -1080, 2860, 1, Kent], ['Woolwich', -900, 3480, 2, Kent],
  ['Eltham', -2180, 3420, 2, Kent], ['Beckenham', -3650, 1650, 2, Kent], ['Bromley', -3760, 2660, 2, Kent],
]
// Where London's roads run out into the country: the name, the last point of
// the road on the town's own ground, and its width.
export const gates = [
  ['Holborn', 146, -817, 8], ['The Strand', -180, -827, 8], ['Gray’s Inn Lane', 420, -714, 6], ['St John Street', 425, -317, 6],
  ['Goswell Street', 412, -146, 8], ['Whitechapel', 148, 589, 8], ['East Smithfield', -164, 572, 5], ['Blackman Street', -670.4, -148.5, 6.8],
  ['Kent Street', -669.4, 17.5, 5.9], ['Bermondsey Street', -659.4, 213.5, 4.6], ['Horsleydown', -461.4, 261.5, 5.1], ['St George’s Fields', -476.4, -232.5, 2.6],
]

const parts = {
  first: ['Ash', 'Barn', 'Birch', 'Brock', 'Burn', 'Chal', 'Cole', 'Cran', 'Dun', 'East', 'Elm', 'Fair', 'Farn', 'Had', 'Hart', 'Hol', 'Kings', 'Lang', 'Mar', 'Mel', 'Nether', 'Nor', 'Oak', 'Ock', 'Pen', 'Rad', 'Red', 'Rush', 'Shen', 'Stan', 'Stoke', 'Sud', 'Thorn', 'Upper', 'Wal', 'Wat', 'Wester', 'Whit', 'Win', 'Wood', 'Wyke', 'Yar'],
  ends: ['ham', 'ton', 'ley', 'field', 'ford', 'den', 'bourne', 'hurst', 'wick', 'worth', 'stead', 'well', 'combe', 'ridge', 'low', 'stock', 'bury', 'mere', 'wood', 'ing'],
  saints: ['St Mary', 'St Giles', 'Magna', 'Parva', 'Green', 'Common', 'End', 'Street'],
}
function named(i, j) {
  const pick = (list, salt) => list[floor(toss(i, j, salt) * list.length)]
  const a = pick(parts.first, 41)
  let b = pick(parts.ends, 42)
  if (a.toLowerCase().endsWith(b[0]) && b !== 'ton') b = 'ton'
  if ((a === 'Nether' || a === 'Upper') && toss(i, j, 43) < 0.8) return a + ' ' + pick(parts.first, 44) + pick(parts.ends, 45)
  if (a === 'Wood' && b === 'wood') b = 'ley'
  return a + b + (toss(i, j, 46) < 0.14 ? ' ' + pick(parts.saints, 47) : '')
}
// Whose county a place lies in, by the river and by how far off it is.
export function county(x, z) {
  const s = bankside(x, z)
  if (s.north) return z > 1980 + 0.12 * x ? Essex : x > 5400 ? 'Hertfordshire' : z < -6200 ? 'Buckinghamshire' : Middlesex
  return z > 1010 - 0.13 * x - 260 ? Kent : x < -9000 ? 'Sussex' : z < -8200 ? 'Berkshire' : Surrey
}

const side = 1120
const real = new Map(), nodes = []
for (const [name, x, z, size, shire] of known) {
  const node = { id: 'v/' + name, name, x, z, size, county: shire, real: true, north: bankside(x, z).north }
  nodes.push(node)
  const k = floor(x / side) + ',' + floor(z / side)
  if (!real.has(k)) real.set(k, [])
  real.get(k).push(node)
}
for (const [name, x, z, width] of gates) {
  const node = { id: 'g/' + name, name, x, z, size: 0, gate: true, width }
  nodes.push(node)
  const k = floor(x / side) + ',' + floor(z / side)
  if (!real.has(k)) real.set(k, [])
  real.get(k).push(node)
}
const made = new Map()
// The places in one square of the ground.
export function placesIn(i, j) {
  const k = i + ',' + j
  if (made.has(k)) return made.get(k)
  const list = real.get(k)?.slice() || []
  if (!list.length) {
    const x = (i + 0.5 + 0.84 * (toss(i, j, 31) - 0.5)) * side, z = (j + 0.5 + 0.84 * (toss(i, j, 32) - 0.5)) * side
    const near = nodes.some((n) => hypot(n.x - x, n.z - z) < 640), s = bankside(x, z)
    if (beyond(x, z) > 420 && s.off > 170 && !near)
      list.push({ id: `v/${i},${j}`, name: named(i, j), x, z, size: toss(i, j, 33) < 0.34 ? 1 : toss(i, j, 33) < 0.9 ? 2 : 3, county: county(x, z) })
  }
  made.set(k, list)
  return list
}
export function placesNear(x, z, reach, out = []) {
  out.length = 0
  for (let i = floor((x - reach) / side); i <= floor((x + reach) / side); i++)
    for (let j = floor((z - reach) / side); j <= floor((z + reach) / side); j++)
      for (const n of placesIn(i, j)) if (hypot(n.x - x, n.z - z) <= reach) out.push(n)
  return out
}

// Two places have a road between them when no third lies nearer to both than
// they lie to each other. That gives each village its two or three roads, and
// no road crosses another. Where only one place comes between, there is a
// path over the fields.
const longest = 2100
const joined = new Map()
// Two great roads that the rule would leave out: Ratcliff Highway, and the
// Dover road.
const great = [['g/East Smithfield', 'v/Limehouse'], ['g/Kent Street', 'v/Deptford']]
const isGreat = (a, b) => great.some((g) => g.includes(a.id) && g.includes(b.id))
function crosses(a, b) {
  const north = bankside(a.x, a.z).north
  for (let i = 1; i < 24; i++) {
    const x = a.x + ((b.x - a.x) * i) / 24, z = a.z + ((b.z - a.z) * i) / 24, s = bankside(x, z)
    if (s.north !== north || s.off < 6) return true
    if (beyond(x, z) < 1 && hypot(x - a.x, z - a.z) > (a.gate ? 60 : 0) && hypot(x - b.x, z - b.z) > (b.gate ? 60 : 0)) return true
  }
  return bankside(b.x, b.z).north !== north
}
export function roadsFrom(a) {
  if (joined.has(a.id)) return joined.get(a.id)
  const out = [], all = placesNear(a.x, a.z, longest)
  for (const b of all) {
    if (b === a || (a.gate && b.gate)) continue
    const d = hypot(a.x - b.x, a.z - b.z)
    if (isGreat(a, b)) {
      out.push(road(a, b, false))
      continue
    }
    let between = 0
    for (const c of placesNear((a.x + b.x) / 2, (a.z + b.z) / 2, d)) {
      // A gate comes between nothing: it is only the end of a street.
      if (c === a || c === b || (c.gate && !(a.gate || b.gate))) continue
      if (max(hypot(c.x - a.x, c.z - a.z), hypot(c.x - b.x, c.z - b.z)) < d * (c.gate ? 0.8 : 1)) between++
    }
    if (between > 1 || (between && (d > 1300 || toss(floor(a.x + b.x), floor(a.z + b.z), 51) < 0.45)) || crosses(a, b)) continue
    out.push(road(a, b, between === 1))
  }
  joined.set(a.id, out)
  return out
}
const roads = new Map()
function road(a, b, path) {
  if (a.id > b.id) [a, b] = [b, a]
  const id = a.id + '|' + b.id
  if (roads.has(id)) return roads.get(id)
  const dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz), n = Math.ceil(d / 21), points = []
  const salt = floor(toss(floor(a.x * 3 + b.x), floor(a.z * 3 + b.z), 61) * 900) + 100
  for (let i = 0; i <= n; i++) {
    const t = i / n, hold = smooth(t, 0, 0.16) * (1 - smooth(t, 0.84, 1))
    const w = hold * (swell(t * d, 7, 330, salt) * min(64, d * 0.075) + swell(t * d, 3, 118, salt + 1) * min(15, d * 0.02))
    points.push([a.x + dx * t - (dz / d) * w, a.z + dz * t + (dx / d) * w])
  }
  const gate = a.gate ? a : b.gate ? b : null
  const width = path ? 1.3 : gate ? max(3.4, min(6.4, gate.width)) : a.size + b.size > 4 ? 5.2 : a.size + b.size > 3 ? 4.4 : 3.4
  const r = { id, a, b, path, width, points, length: d, box: [1e9, -1e9, 1e9, -1e9] }
  for (const [x, z] of points) {
    r.box[0] = min(r.box[0], x)
    r.box[1] = max(r.box[1], x)
    r.box[2] = min(r.box[2], z)
    r.box[3] = max(r.box[3], z)
  }
  roads.set(id, r)
  return r
}
// Every road and path that touches a square of the ground.
export function roadsIn(x, z, X, Z, pad = 8) {
  const seen = new Set(), cx = (x + X) / 2, cz = (z + Z) / 2
  for (const n of placesNear(cx, cz, longest + hypot(X - x, Z - z) / 2))
    for (const r of roadsFrom(n)) if (r.box[0] < X + pad && r.box[1] > x - pad && r.box[2] < Z + pad && r.box[3] > z - pad) seen.add(r)
  return [...seen]
}
// The pieces of those roads near the square, as plain numbers for a quick
// search: x, z, dx, dz, length squared, half width, the road.
export function stretches(x, z, X, Z, pad = 8) {
  const out = []
  for (const r of roadsIn(x, z, X, Z, pad))
    for (let i = 1; i < r.points.length; i++) {
      const [a, b] = r.points[i - 1], [c, d] = r.points[i], k = pad + r.width / 2
      if (max(a, c) < x - k || min(a, c) > X + k || max(b, d) < z - k || min(b, d) > Z + k) continue
      out.push({ x: a, z: b, dx: c - a, dz: d - b, l2: (c - a) ** 2 + (d - b) ** 2 || 1, half: r.width / 2, road: r, i })
    }
  return out
}
// How far a point lies from the edge of the nearest of them: under nought on
// the road itself.
export function roadOff(list, x, z, paths = true) {
  let best = 1e9
  for (const s of list) {
    if (!paths && s.road.path) continue
    const u = x - s.x, v = z - s.z, t = max(0, min(1, (u * s.dx + v * s.dz) / s.l2))
    const d = hypot(u - t * s.dx, v - t * s.dz) - s.half
    if (d < best) best = d
  }
  return best
}
