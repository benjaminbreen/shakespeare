// London Bridge as it stood in the 1590s, drawn in one local frame. x is
// distance from Southwark, y is City height and z is east of the centre of
// the roadway, so -z is upstream. See README.md for the evidence.
//
// Everything near is one Frame (one mesh per material). The far version
// is one Skyline draw. The four waterwheels turn in two small groups.
import * as T from 'three'
import { Frame, timber, wind } from '../places/craft.js'
import { building } from '../places/building.js'
import { deviceAt, sign } from '../places/signs.js'
import { Skyline, skylineMaterial } from '../west/skyline.js'
import { both, tone } from '../south/kit.js'
import { water } from '../south/plan.js'
import { frame } from '../world/thames.js'
import {
  bay,
  bridgeHalf,
  bridgeHeight,
  bridgeCeiling,
  bridgeZ,
  pierHalf,
  pointed,
  shopRows,
  siding,
  spans,
  stoneGate,
  nonsuch,
  starlingHalf,
  starlingReach,
  drawbridge,
  leaf,
  footings,
} from './plan.js'

const { cos, sin, PI, max, min, abs, floor, hypot } = Math
const level = (d) => bridgeHeight(frame.x + d, bridgeZ)
const footing = (name) => footings.find((f) => f.name === name)

// Paint and timber. Restrained: limewash, ochre washes, grey and honey oak,
// tar at the water, red tile, lead; gilding and bice only on rich work.
const gilt = 0xd9a441,
  lead = 0x7d8790,
  oiled = 0xa67c50,
  redOchre = 0x9a4a33,
  spanish = 0x6e3b2a,
  bice = 0x4a5f86,
  weed = 0x55603a,
  wet = 0x2f2822,
  head = 0x3b2d24
const washes = [0xf4ead6, 0xf0dcb4, 0xe7c48e, 0xead2a4, 0xd9a888, 0xe9e2d2, 0xf2e2c2]
const roofs = [0xf1c7ad, 0xd6ab98, 0xe8bfa4, 0xc9b49a, 0xdcb59c]

function rng(seed) {
  let s = (seed >>> 0) % 2147483646 || 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const pick = (r, list) => list[floor(r() * list.length)]
const shade = (c, k) => new T.Color(c).multiplyScalar(k).getHex()

// A quad given as four points; a triangle repeats its last point.
function quad(b, p, q, r, s, c, skin) {
  b.face(p, q, r, s, c, skin)
}
// An upright prism of n sides about (x, z), from y0 to y1.
function prism(b, x, z, y0, y1, r, n, c, skin, turn = PI / n) {
  for (let i = 0; i < n; i++) {
    const a = turn + (i * 2 * PI) / n,
      e = turn + ((i + 1) * 2 * PI) / n
    const p = [x + r * sin(a), y0, z + r * cos(a)],
      q = [x + r * sin(e), y0, z + r * cos(e)]
    quad(b, p, q, [q[0], y1, q[2]], [p[0], y1, p[2]], c, skin)
  }
}
// A turned shape from faces, so it batches in the far Skyline too.
// profile is [[y, radius], ...] from the bottom; radii must stay above 0.
function turned(b, x, z, profile, n, c, skin) {
  for (let j = 1; j < profile.length; j++) {
    const [y0, r0] = profile[j - 1],
      [y1, r1] = profile[j]
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * PI) / n + PI / n,
        e = ((i + 1) * 2 * PI) / n + PI / n
      quad(
        b,
        [x + r0 * sin(a), y0, z + r0 * cos(a)],
        [x + r0 * sin(e), y0, z + r0 * cos(e)],
        [x + r1 * sin(e), y1, z + r1 * cos(e)],
        [x + r1 * sin(a), y1, z + r1 * cos(a)],
        c,
        skin,
      )
    }
  }
}
// A leaded window in a wall facing +z at z: frame, glass, mullions.
function light(b, x, y, z, w, h, near, k, out = 1) {
  const lights = max(1, Math.round(w / 0.5))
  b.box(x, y + h / 2, z + 0.03 * out, w + 0.16, h + 0.16, 0.08, tone.oak, null, 'wood')
  b.face(
    [x - w / 2, y, z + 0.075 * out],
    [x + w / 2, y, z + 0.075 * out],
    [x + w / 2, y + h, z + 0.075 * out],
    [x - w / 2, y + h, z + 0.075 * out],
    0xd9ddcc,
    k % 4 ? 'glass' : 'glow',
  )
  if (!near) return
  for (let i = 1; i < lights; i++) b.box(x - w / 2 + (i * w) / lights, y + h / 2, z + 0.09 * out, 0.06, h, 0.05, tone.oak, null, 'wood')
  if (h > 1.05) b.box(x, y + h * 0.68, z + 0.09 * out, w, 0.06, 0.05, tone.oak, null, 'wood')
  b.box(x, y - 0.05, z + 0.1 * out, w + 0.3, 0.09, 0.18, tone.oak, null, 'wood')
}

// ---------------------------------------------------------------- stone

// The starling: a ring of elm piles round a fill of chalk and rubble,
// planked over, boat-shaped and pointed up and down stream.
export function pier(b, x, near) {
  const H = starlingHalf,
    R = starlingReach,
    shoulder = R - H / 0.45
  const top = water + 0.55,
    foot = water - 0.9
  const ring = [
    [x - H, -shoulder],
    [x, -R],
    [x + H, -shoulder],
    [x + H, shoulder],
    [x, R],
    [x - H, shoulder],
  ]
  // Planked top, worn grey, with the stone pier standing on it.
  quad(b, [x - H, top, -shoulder], [x + H, top, -shoulder], [x + H, top, shoulder], [x - H, top, shoulder], tone.greyOak, 'wood')
  for (const s of both)
    quad(b, [x - H, top, s * shoulder], [x + H, top, s * shoulder], [x, top, s * R], [x, top, s * R], tone.greyOak, 'wood')
  for (let i = 0; i < 6; i++) {
    const [ax, az] = ring[i],
      [cx, cz] = ring[(i + 1) % 6]
    quad(b, [ax, top, az], [cx, top, cz], [cx, foot, cz], [ax, foot, az], wet, 'wood')
    // Weed and slime at the waterline.
    const nx = cz - az,
      nz = ax - cx,
      l = hypot(nx, nz)
    const ox = (nx / l) * -0.04,
      oz = (nz / l) * -0.04
    quad(b, [ax + ox, water + 0.26, az + oz], [cx + ox, water + 0.26, cz + oz], [cx + ox, water - 0.1, cz + oz], [ax + ox, water - 0.1, az + oz], weed, 'wood')
    if (!near) continue
    // Close-set piles with their heads standing proud, and two wales.
    const len = hypot(cx - ax, cz - az),
      n = Math.ceil(len / 0.42)
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n,
        r = rng(floor(x * 31) + i * 97 + j)()
      const px = ax + (cx - ax) * u - (nx / l) * 0.1,
        pz = az + (cz - az) * u - (nz / l) * 0.1
      const h = top + 0.1 + 0.16 * r
      b.box(px, (h + foot) / 2, pz, 0.24, h - foot, 0.24, r < 0.3 ? tone.tar : r < 0.7 ? wet : tone.greyOak, [0, r, 0], 'wood')
    }
    for (const y of [water + 0.12, top - 0.14])
      b.beam([ax - (nx / l) * 0.24, y, az - (nz / l) * 0.24], [cx - (nx / l) * 0.24, y, cz - (nz / l) * 0.24], 0.2, 0.16, tone.tar)
  }
  if (near) {
    // Chalk and rubble where planks have gone at the points.
    const r = rng(floor(x * 13) + 5)
    for (const s of both)
      for (let j = 0; j < 5; j++) {
        const zz = s * (shoulder + 0.4 + r() * 2.6),
          room = H * (R - abs(zz)) / (R - shoulder) - 0.3
        b.box(x + (r() - 0.5) * room, top + 0.03, zz, 0.35 + r() * 0.4, 0.08, 0.3 + r() * 0.4, r() < 0.5 ? 0xe8e2d2 : tone.flint, [0, r() * 3, 0], 'stone')
      }
  }
  // The stone pier, with cutwaters up and down stream.
  const y = level(x),
    cap = max(top + 0.9, y - 1.7)
  b.box(x, (y - 0.14 + top) / 2, 0, 2 * pierHalf, y - 0.14 - top, 2 * siding, tone.rag, null, 'stone')
  for (const s of both) {
    const z0 = s * siding,
      nose = s * (siding + 1.75)
    for (const k of both)
      quad(b, [x + k * pierHalf, top, z0], [x, top, nose], [x, cap, nose], [x + k * pierHalf, cap, z0], tone.rag, 'stone')
    for (const k of both)
      quad(b, [x + k * pierHalf, cap, z0], [x, cap, nose], [x, cap + 0.25, nose], [x + k * pierHalf, cap + 1.2, z0], tone.ashlar, 'stone')
    // A plinth course where the pier meets the starling.
    if (near) b.box(x, top + 0.12, s * (siding - 0.1), 2 * pierHalf + 0.12, 0.24, 0.32, tone.dressing, null, 'stone')
  }
}

// A pointed arch struck from two centres, as bridgeCeiling describes it,
// with a ring of voussoirs on each face.
export function arch(b, i, near) {
  if (i === drawbridge) return timberSpan(b, near)
  const a = i * bay + pierHalf,
    c = (i + 1) * bay - pierHalf,
    mid = (a + c) / 2,
    half = (c - a) / 2
  const n = near ? 18 : 8
  const at = (k) => {
    const s = (-1 + (2 * k) / n) * 0.9999
    const x = mid + s * half
    return [x, bridgeCeiling(frame.x + x, bridgeZ)]
  }
  const pts = Array.from({ length: n + 1 }, (_, k) => at(k))
  for (let k = 0; k < n; k++) {
    const [x0, y0] = pts[k],
      [x1, y1] = pts[k + 1]
    quad(b, [x0, y0, siding], [x1, y1, siding], [x1, y1, -siding], [x0, y0, -siding], tone.flint, 'stone')
    // Outward normal of this voussoir, away from the opening.
    const dx = x1 - x0,
      dy = y1 - y0,
      l = hypot(dx, dy)
    const nx = -dy / l,
      ny = dx / l
    const ring = near ? 0.46 : 0.4
    for (const side of both) {
      const z = side * siding
      quad(b, [x0, y0, z], [x1, y1, z], [x1, level(x1) - 0.14, z], [x0, level(x0) - 0.14, z], tone.rag, 'stone')
      const f = z + side * 0.025
      quad(
        b,
        [x0, y0, f],
        [x1, y1, f],
        [x1 + nx * ring, min(y1 + ny * ring, level(x1) - 0.16), f],
        [x0 + nx * ring, min(y0 + ny * ring, level(x0) - 0.16), f],
        k % 2 ? tone.dressing : tone.ashlar,
        'stone',
      )
    }
  }
}

// The drawbridge opening: no stone arch, a fixed floor of great timbers
// carried on the piers, braced from below.
function timberSpan(b, near) {
  const a = drawbridge * bay + pierHalf,
    c = (drawbridge + 1) * bay - pierHalf,
    y = level((a + c) / 2)
  const under = y - 0.95
  const n = near ? 9 : 3
  for (let j = 0; j < n; j++) {
    const z = -siding + 0.3 + (j * (2 * siding - 0.6)) / (n - 1)
    b.box((a + c) / 2, under + 0.3, z, c - a + 0.5, 0.6, 0.34, j % 3 ? tone.greyOak : tone.oak, null, 'wood')
  }
  b.box((a + c) / 2, y - 0.27, 0, c - a + 0.5, 0.24, 2 * siding, tone.greyOak, null, 'wood')
  for (const side of both)
    quad(b, [a, under, side * siding], [c, under, side * siding], [c, y - 0.14, side * siding], [a, y - 0.14, side * siding], tone.tar, 'wood')
  if (!near) return
  for (const end of [a, c]) {
    const k = end === a ? 1 : -1
    for (const z of [-3.2, -1, 1, 3.2])
      b.beam([end, under - 2, z], [end + k * 2.1, under + 0.02, z], 0.26, 0.26, tone.greyOak)
    b.box(end + k * 0.2, under - 0.15, 0, 0.4, 0.3, 2 * siding, tone.oak, null, 'wood')
  }
}

function abutments(b, near) {
  for (const i of [0, spans]) {
    const x = i * bay,
      y = level(x)
    b.box(x + (i ? -pierHalf / 2 : pierHalf / 2), (water + y - 1) / 2, 0, pierHalf, y - water + 0.78, 9.5, tone.rag, null, 'stone')
    if (near) b.box(x + (i ? -1.3 : 1.3), water + 0.3, 0, 0.3, 0.8, 9.6, wet, null, 'wood')
  }
}

// The roadway: pebbles and rag, a kerb under the house fronts, and a
// parapet only where there is a gap between houses.
export function pavement(b, a, c, open) {
  const y = level(a),
    Y = level(c)
  const t = (a + c) / (2 * bay)
  if (t > leaf[0] && t < leaf[1]) return leafDeck(b, a, c)
  b.face([a, y, siding], [c, Y, siding], [c, Y, -siding], [a, y, -siding], 0xe9ddcc, 'cobble')
  for (const side of both) {
    const s = side * siding,
      k = side * (bridgeHalf + 0.17)
    b.beam([a, y - 0.16, s], [c, Y - 0.16, s], 0.29, 0.39, tone.ashlar, 'stone')
    b.beam([a, y + 0.04, k], [c, Y + 0.04, k], 0.14, 0.63, tone.dressing, 'stone')
    if (!open) continue
    // Leave the parapet open where a recess stands over a cutwater.
    // Leave the parapet open at a recess and at the chapel's door.
    let runs = [[a, c]]
    const cuts = recesses.filter((r) => r.side === side).map((r) => [r.x - 1.45, r.x + 1.45])
    if (side > 0) cuts.push(chapelX)
    for (const [p, q] of cuts) runs = runs.flatMap(([u, v]) => (q <= u || p >= v ? [[u, v]] : [[u, p], [q, v]].filter(([m, n]) => n - m > 0.05)))
    for (const [u, v] of runs) {
      const yu = level(u),
        yv = level(v)
      b.beam([u, yu + 0.42, k], [v, yv + 0.42, k], 0.85, 0.32, tone.rag, 'stone')
      b.beam([u, yu + 0.89, k], [v, yv + 0.89, k], 0.14, 0.42, tone.ashlar, 'stone')
    }
  }
}

// The drawbridge leaf, by now seldom if ever raised: heavy planks with
// iron straps, timber rails at the sides, and the lifting chains slack
// against the south front of Nonsuch House.
function leafDeck(b, a, c) {
  const y = level(a)
  b.box((a + c) / 2, y - 0.08, 0, c - a, 0.16, 2 * siding, tone.greyOak, null, 'wood')
  for (let z = -bridgeHalf + 0.3; z < bridgeHalf; z += 0.6) b.box((a + c) / 2, y + 0.005, z, c - a - 0.1, 0.02, 0.05, tone.tar, null, 'wood')
  for (const u of [a + 0.35, c - 0.35]) b.box(u, y + 0.01, 0, 0.12, 0.03, 2 * bridgeHalf, tone.iron, null, 'metal')
  for (const side of both) {
    const k = side * (bridgeHalf + 0.2)
    for (const u of [a + 0.1, c - 0.1]) b.box(u, y + 0.6, k, 0.2, 1.2, 0.2, tone.oak, null, 'wood')
    b.box((a + c) / 2, y + 1.15, k, c - a, 0.14, 0.14, tone.oak, null, 'wood')
    b.box((a + c) / 2, y + 0.55, k, c - a, 0.1, 0.1, tone.oak, null, 'wood')
    // Chains from the outer end of the leaf up to the house front.
    const p = [a + 0.2, y + 0.1, side * 2.4],
      q = [c - 0.02, y + 4.6, side * 2.4]
    for (let j = 0; j < 9; j++) {
      const u = j / 9,
        v = (j + 1) / 9
      const sag = (t) => -0.55 * sin(PI * t)
      b.beam(
        [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u + sag(u), p[2]],
        [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v + sag(v), p[2]],
        0.05,
        0.05,
        tone.iron,
        'metal',
      )
    }
  }
}

// ---------------------------------------------------------------- houses

// Houses on the bridge are ordinary City shops to the street. Behind,
// a back range hangs over the river on raking struts, jettied at each
// floor, gabled to the water, with privies and the odd chimney.
const chapelX = [6 * bay - 2.7, 6 * bay + 2.85]
const hautpas = [
  [1, 1],
  [2, 2],
  [3, 1],
]
const lots = []
shopRows.forEach(([start, end, count], row) => {
  const width = ((end - start) * bay) / count
  for (let i = 0; i < count; i++)
    for (const side of both) {
      let x0 = start * bay + i * width,
        x1 = x0 + width
      // The last shop before the drawbridge stops at the pier.
      if (x1 > leaf[0] * bay && x0 < leaf[0] * bay) x1 = leaf[0] * bay - 0.05
      // The old chapel stands on the east side of the middle pier.
      if (side > 0 && x0 < chapelX[1] && x1 > chapelX[1]) x0 = chapelX[1] + 0.05
      const over = hautpas.some(([r, k]) => r === row && k === i)
      lots.push({ x0, x1, side, row, i, over })
    }
})
// Recesses over cutwaters at the gap north of the middle houses: stocks
// on the west, the cage on the east.
const recesses = [
  { x: 8.18 * bay, side: -1, what: 'stocks' },
  { x: 8.26 * bay, side: 1, what: 'cage' },
]

// Stow says the haberdashers and mercers of Cheapside had moved to the
// Bridge. The rest are guesses at what a traveller might want.
const wares = [
  { trade: 'mercer', name: 'Haberdasher’s shop' }, { trade: 'mercer', name: 'Haberdasher’s shop' }, { trade: 'mercer', name: 'Mercer’s shop' },
  { trade: 'cloth', name: 'Draper’s shop' }, { trade: 'leather', name: 'Glover’s shop' }, { trade: 'stationer', name: 'Stationer’s shop' }, { trade: 'cloth', name: 'Tailor’s shop' },
]
function* shops(b, near) {
  const signs = new Set([3, 12, 25])
  for (const [index, lot] of lots.entries()) {
    const { x0, x1, side, row, i } = lot
    const width = x1 - x0,
      x = (x0 + x1) / 2
    const y = level(x) + 0.1
    const seed = 1307 + Math.round(x * 37) + side * 145
    const r = rng(seed)
    const levels = lot.over ? 3 : 3 + (r() < 0.35 ? 1 : 0) - (width < 3 ? 1 : 0)
    b.local(x, y, side * (bridgeHalf + 0.25), side > 0 ? PI : 0, () => {
      const house = building(b, {
        seed,
        width: width - 0.05,
        depth: 3.8,
        district: 'city',
        levels,
        waterside: true,
        ...wares[r() < 0.7 ? Math.abs(seed) % 3 : 3 + Math.abs(seed) % 4],
        // The Bridge let a stall stand four inches into the way, no more.
        ledge: 0.1,
        shopFront: true,
        quality: near ? 'near' : 'far',
      })
      rear(b, {
        w: width - 0.1,
        depth: 3.8,
        n: levels,
        eave: house?.eave ?? 3.05 + 2.64 * (levels - 1),
        seed,
        near,
        waterY: water - y,
        face: -(siding - bridgeHalf - 0.25),
        // Height of the stone under a point of the house front, for struts.
        bed: (u) => (bridgeCeiling(frame.x + x + (side > 0 ? -u : u), bridgeZ) ?? water) + 0.35 - y,
      })
      if (!near) return
      if (signs.has(index)) sign(b, -width * 0.3, deviceAt(x + 900 * side, 0, 'mercer', seed))
    })
    yield
  }
}

// The back range of one house, in the house's own frame: front at z = 0
// facing the road, back wall at z = -depth, the river beyond.
function rear(b, o) {
  const { w, depth, n, eave, seed, near, waterY, face, bed } = o
  const r = rng(seed * 7 + 3)
  const wash = pick(r, washes)
  const wood = timber(r(), 'water', wash).colour
  const roof = pick(r, roofs)
  const first = 0.45 + 0.35 * r(),
    jet = 0.32 + 0.18 * r()
  const heights = [3.05, ...Array(n - 1).fill((eave - 3.05) / max(1, n - 1))]
  const faces = []
  let y = 0
  for (let j = 0; j < n; j++) {
    const h = heights[j],
      z = -depth - first - j * jet,
      inner = j ? faces[j - 1] : -depth
    faces.push(z)
    quad(b, [-w / 2, y, z], [w / 2, y, z], [w / 2, y + h, z], [-w / 2, y + h, z], wash, 'plaster')
    for (const s of both)
      quad(b, [s * w / 2, y, -depth + 0.02], [s * w / 2, y, z], [s * w / 2, y + h, z], [s * w / 2, y + h, -depth + 0.02], shade(wash, 0.9), 'plaster')
    // Underside of the jetty and the bressumer along its edge.
    quad(b, [-w / 2, y, inner], [w / 2, y, inner], [w / 2, y, z], [-w / 2, y, z], shade(wood, 0.7), 'wood')
    b.box(0, y + 0.1, z - 0.05, w + 0.04, 0.22, 0.14, wood, null, 'wood')
    for (const s of both) b.box(s * (w / 2 - 0.07), y + h / 2, z - 0.04, 0.16, h, 0.12, wood, null, 'wood')
    if (near) {
      // Studs, a rail at the sill, a brace in a corner panel.
      const studs = max(2, Math.round(w / 0.62))
      for (let k = 1; k < studs; k++) {
        const u = -w / 2 + (k * w) / studs
        b.face([u - 0.05, y + 0.2, z - 0.02], [u + 0.05, y + 0.2, z - 0.02], [u + 0.05, y + h, z - 0.02], [u - 0.05, y + h, z - 0.02], wood)
      }
      b.box(0, y + 0.95, z - 0.03, w, 0.12, 0.08, wood, null, 'wood')
      if (r() < 0.6) {
        const s = r() < 0.5 ? -1 : 1
        b.beam([s * (w / 2 - 0.1), y + 0.25, z - 0.03], [s * (w / 2 - 0.9), y + h - 0.1, z - 0.03], 0.11, 0.06, wood)
      }
      // Joist ends under the jetty.
      if (j)
        for (let u = -w / 2 + 0.2; u < w / 2 - 0.1; u += 0.45)
          b.box(u, y - 0.08, (inner + z) / 2, 0.11, 0.13, abs(inner - z) + 0.04, shade(wood, 0.85), null, 'wood')
    }
    // Casements: one or two lights a floor, a few shuttered.
    const count = w > 4.2 && r() < 0.75 ? 2 : 1
    for (let k = 0; k < count; k++) {
      const u = count === 1 ? (r() - 0.5) * w * 0.3 : (k - 0.5) * w * 0.48
      const lw = min(w / count - 0.6, 0.9 + r() * 0.8),
        lh = j ? 1.0 + r() * 0.25 : 1.1
      if (r() < 0.1) {
        b.box(u, y + 1.05 + lh / 2, z - 0.04, lw, lh, 0.06, tone.greyOak, null, 'wood')
        continue
      }
      // Lights face the river, which is -z in this frame.
      b.local(u, y + 1.05, z, PI, () => light(b, 0, 0, 0, lw, lh, near, seed + j * 3 + k))
    }
    y += h
  }
  const top = faces[n - 1]
  // Most gable to the river; some wide houses carry two small gables, and
  // a few have a lean-to roof falling to the water.
  const kind = w > 4.4 && r() < 0.3 ? 'twin' : r() < 0.18 ? 'pent' : 'gable'
  let rise = min(3.4, w * 0.56)
  if (kind === 'pent') {
    rise = 1.5
    const back = -depth + 0.6,
      front = top - 0.32
    quad(b, [-w / 2 - 0.15, eave + rise, back], [w / 2 + 0.15, eave + rise, back], [w / 2 + 0.15, eave - 0.12, front], [-w / 2 - 0.15, eave - 0.12, front], roof, 'tiles')
    for (const s of both) quad(b, [s * w / 2, eave, -depth + 0.02], [s * w / 2, eave, top], [s * w / 2, eave, top], [s * w / 2, eave + rise * 0.92, back], shade(wash, 0.9), 'plaster')
    b.box(0, eave + 0.06, top - 0.04, w, 0.16, 0.12, wood, null, 'wood')
  } else {
    const parts = kind === 'twin' ? [[-w / 4, w / 2], [w / 4, w / 2]] : [[0, w]]
    if (kind === 'twin') rise = min(2.4, w * 0.3)
    for (const [cx, gw] of parts) {
      const span = gw / 2 + 0.2
      for (const s of both)
        quad(b, [cx + s * span, eave - 0.14, -depth + 0.6], [cx + s * span, eave - 0.14, top - 0.32], [cx, eave + rise, top - 0.32], [cx, eave + rise, -depth + 0.6], roof, 'tiles')
      quad(b, [cx - gw / 2, eave, top], [cx + gw / 2, eave, top], [cx + 0.01, eave + rise - 0.12, top], [cx - 0.01, eave + rise - 0.12, top], wash, 'plaster')
      b.box(cx, eave + rise + 0.02, (top - 0.32 - depth + 0.6) / 2, 0.2, 0.12, abs(top - 0.32 + depth - 0.6), shade(roof, 0.8), null, 'tiles')
      for (const s of both) b.beam([cx + s * span, eave - 0.1, top - 0.3], [cx, eave + rise + 0.03, top - 0.3], 0.2, 0.05, wood)
      if (near) {
        b.box(cx, eave + rise * 0.42, top - 0.03, gw * 0.6, 0.1, 0.07, wood, null, 'wood')
        b.box(cx, eave + rise * 0.5, top - 0.03, 0.12, rise * 0.9, 0.07, wood, null, 'wood')
      }
      if (gw > 3.4 || (kind === 'twin' && r() < 0.5)) b.local(cx, eave + 0.3, top, PI, () => light(b, 0, 0, 0, min(0.8, gw * 0.3), 0.7, near, seed + 11))
    }
    b.box(0, eave + 0.06, top - 0.04, w, 0.16, 0.12, wood, null, 'wood')
  }
  // A chimney stack on the side wall of some.
  if (r() < 0.5) {
    const s = r() < 0.5 ? -1 : 1,
      cz = -depth - first * 0.5
    const t = eave + rise + 0.5 + r() * 0.6
    b.box(s * (w / 2 - 0.4), (eave - 1.5 + t) / 2, cz, 0.72, t - eave + 1.5, 0.62, 0xe9b69a, null, 'brick')
    b.box(s * (w / 2 - 0.4), t + 0.05, cz, 0.86, 0.12, 0.76, 0xb76742, null, 'brick')
  }
  // A privy at the first floor, boarded, on brackets, open beneath.
  if (r() < 0.4 && n > 1) {
    const s = r() < 0.5 ? -1 : 1,
      px = s * (w / 2 - 0.62),
      py = heights[0] + 0.05,
      z = faces[1]
    const boards = r() < 0.5 ? tone.greyOak : 0x5b4a3c
    b.box(px, py + 0.75, z - 0.48, 0.92, 1.5, 0.92, boards, null, 'wood')
    quad(b, [px - 0.55, py + 1.5, z - 1.0], [px + 0.55, py + 1.5, z - 1.0], [px + 0.55, py + 1.78, z], [px - 0.55, py + 1.78, z], shade(roof, 0.9), 'tiles')
    b.box(px, py - 0.02, z - 0.48, 0.3, 0.05, 0.3, 0x15110e, null, 'base')
    for (const k of both) b.beam([px + k * 0.38, py - 0.75, z + 0.02], [px + k * 0.38, py, z - 0.9], 0.11, 0.11, wood)
  }
  // Raking struts from the face of the bridge to the overhang.
  for (const s of both) {
    const u = s * w * 0.3
    const foot = max(waterY + 1.7, -3.3, bed(u))
    if (-0.3 - foot > 0.9) {
      b.beam([u, foot, face], [u, -0.32, -depth - first + 0.2], 0.24, 0.22, near ? tone.greyOak : wood)
      if (near) b.beam([u, foot + 0.4, face - 0.05], [u, -0.32, face - 0.9], 0.18, 0.16, tone.greyOak)
    }
  }
  // The floor and sill beam under the whole house, over the bridge face.
  b.box(0, -0.24, (-depth - first) / 2, w + 0.04, 0.44, depth + first + 0.05, tone.oak, null, 'wood')
  b.box(0, -0.6, face + 0.1, w, 0.3, 0.3, tone.greyOak, null, 'wood')
}

// A room built across the roadway between two houses, so the street runs
// through a short covered way. Its underside is 3.4 m above the deck.
function overpass(b, x0, x1, near) {
  const y = max(level(x0), level(x1)) + 3.45
  const xm = (x0 + x1) / 2,
    len = x1 - x0 - 0.2,
    half = bridgeHalf + 0.3
  const r = rng(Math.round(xm * 101))
  const wash = pick(r, washes),
    wood = timber(r(), 'city', wash).colour,
    roof = pick(r, roofs)
  const storeys = [2.6, 2.45]
  // The bressumers, the joists and the boarded floor seen from below.
  for (const k of both) b.box(xm + k * (len / 2 - 0.12), y + 0.14, 0, 0.26, 0.28, 2 * half, wood, null, 'wood')
  quad(b, [xm - len / 2, y + 0.02, -half], [xm + len / 2, y + 0.02, -half], [xm + len / 2, y + 0.02, half], [xm - len / 2, y + 0.02, half], shade(wood, 0.72), 'wood')
  if (near) for (let z = -half + 0.25; z < half; z += 0.42) b.box(xm, y - 0.06, z, len - 0.4, 0.15, 0.12, shade(wood, 0.85), null, 'wood')
  let h = y
  storeys.forEach((sh, j) => {
    const ext = len / 2 + j * 0.28
    for (const k of both) {
      const fx = xm + k * ext
      quad(b, [fx, h, -half], [fx, h, half], [fx, h + sh, half], [fx, h + sh, -half], wash, 'plaster')
      for (const z of [-half + 0.08, 0, half - 0.08]) b.box(fx + k * 0.03, h + sh / 2, z, 0.08, sh, 0.16, wood, null, 'wood')
      b.box(fx + k * 0.04, h + 0.1, 0, 0.14, 0.2, 2 * half, wood, null, 'wood')
      for (const z of [-1.5, 1.5]) b.local(fx, h + 0.9, z, k * PI / 2, () => light(b, 0, 0, 0, 1.25, 1.05, near, Math.round(xm) + j + k))
      if (near)
        for (let z = -half + 0.5; z < half; z += 0.55)
          if (abs(abs(z) - 1.5) > 0.8) b.face([fx + k * 0.035, h + 0.2, z - 0.05], [fx + k * 0.035, h + 0.2, z + 0.05], [fx + k * 0.035, h + sh, z + 0.05], [fx + k * 0.035, h + sh, z - 0.05], wood)
    }
    if (j) for (const k of both) quad(b, [xm + k * (len / 2), h, -half], [xm + k * ext, h, -half], [xm + k * ext, h, half], [xm + k * (len / 2), h, half], shade(wood, 0.7), 'wood')
    h += sh
  })
  const ext = len / 2 + 0.28,
    rise = 2.3
  for (const k of both)
    quad(b, [xm + k * (ext + 0.25), h - 0.12, -half - 0.1], [xm + k * (ext + 0.25), h - 0.12, half + 0.1], [xm, h + rise, half + 0.1], [xm, h + rise, -half - 0.1], roof, 'tiles')
  for (const s of both) quad(b, [xm - ext, h, s * half], [xm + ext, h, s * half], [xm + 0.01, h + rise, s * half], [xm - 0.01, h + rise, s * half], wash, 'plaster')
}

// ---------------------------------------------------------------- gates

// The Great Stone Gate, two piers from Southwark. Traitors' heads have
// stood on poles above it since 1577; Hentzner counted above thirty.
function stoneGateHouse(b, near) {
  const [a, c] = stoneGate
  const x = ((a + c) * bay) / 2,
    half = ((c - a) * bay) / 2
  const y = level(x)
  const top = 10.95,
    wall = tone.rag
  b.local(x, y, 0, 0, () => {
    const spring = 3.15,
      rise = 1.72,
      span = 2.92
    const archY = (z) => spring + rise * pointed(z / span)
    b.box(0, (top + 4.9) / 2, 0, 2 * half, top - 4.9, 10.2, wall, null, 'stone')
    for (const side of both) {
      b.box(0, 2.45, side * 4.03, 2 * half, 4.9, 2.22, wall, null, 'stone')
      // The pointed head of the passage on each face, and its soffit.
      const n = near ? 8 : 4
      for (let j = 0; j < n; j++) {
        const z0 = side * span * (1 - j / n),
          z1 = side * span * (1 - (j + 1) / n)
        quad(b, [-half, archY(z0), z0], [half, archY(z0), z0], [half, archY(z1), z1], [-half, archY(z1), z1], tone.flint, 'stone')
        for (const k of both) {
          quad(b, [k * half, archY(z0), z0], [k * half, archY(z1), z1], [k * half, 4.9, z1], [k * half, 4.9, z0], wall, 'stone')
          if (near)
            quad(b, [k * (half + 0.02), archY(z0), z0], [k * (half + 0.02), archY(z1), z1], [k * (half + 0.02), archY(z1) + 0.36, z1 * 1.06], [k * (half + 0.02), archY(z0) + 0.36, z0 * 1.06], j % 2 ? tone.dressing : tone.ashlar, 'stone')
        }
      }
      quad(b, [-half, 0, side * span], [half, 0, side * span], [half, spring, side * span], [-half, spring, side * span], tone.ashlar, 'stone')
      // Bands, windows and machicolation-like corbels on the long sides.
      for (const h of [5.1, 10.88]) b.box(0, h, side * 5.16, 2 * half, 0.21, 0.19, tone.dressing, null, 'stone')
      for (const u of [-0.9, 0.9]) {
        b.box(u, 8.1, side * 5.14, 0.9, 1.5, 0.12, tone.dressing, null, 'stone')
        b.box(u, 8.1, side * 5.2, 0.62, 1.22, 0.04, 0xc8ccbb, null, 'glass')
      }
      for (const k of both) {
        const tx = side * (half - 0.65),
          tz = k * 4.86
        prism(b, tx, tz, -0.2, top + 2.7, 1.38, 8, wall, 'stone')
        for (const h of [4.94, 7.96, top + 1.35]) prism(b, tx, tz, h, h + 0.29, 1.47, 8, tone.dressing, 'stone')
        turned(b, tx, tz, [[top + 2.69, 1.3], [top + 2.72, 0.02]], 8, tone.lead, 'stone')
        for (let j = 0; j < 8; j += near ? 1 : 2)
          b.box(tx + 1.1 * cos((j * PI) / 4), top + 3.05, tz + 1.1 * sin((j * PI) / 4), 0.46, 0.7, 0.44, tone.ashlar, [0, (-j * PI) / 4, 0], 'stone')
        if (near) for (const h of [3, 6.4, 9.2]) b.box(tx + side * 1.29, h, tz, 0.04, 0.5, 0.08, 0x1d1915, null, 'base')
      }
    }
    // Battlements and the leads between them.
    for (let i = -4; i <= 4; i++) for (const side of both) b.box(side * (half - 0.23), top + 0.36, i * 0.92, 0.55, 0.8, 0.5, wall, null, 'stone')
    quad(b, [-half, top + 0.02, -5.1], [half, top + 0.02, -5.1], [half, top + 0.02, 5.1], [-half, top + 0.02, 5.1], tone.lead, 'stone')
    // The portcullis: its grooves and the iron-shod teeth of its foot
    // showing under the arch head, raised.
    for (const k of both) b.box(-half * 0.35, spring / 2, k * (span - 0.005), 0.14, spring, 0.02, 0x1d1915, null, 'base')
    for (let i = -6; i <= 6; i++) {
      const z = i * 0.44
      b.box(-half * 0.35, archY(z) - 0.18, z, 0.1, 0.36, 0.1, tone.iron, null, 'metal')
    }
    b.box(-half * 0.35, archY(0) - 0.04, 0, 0.12, 0.1, 2 * span * 0.95, tone.iron, null, 'metal')
    // The Queen's arms over the arch on both fronts: quarterly France and
    // England in a carved stone frame, crowned.
    for (const k of both) {
      const fx = k * (half + 0.06)
      b.box(fx, 6.7, 0, 0.12, 1.9, 1.6, tone.dressing, null, 'stone')
      b.box(fx + k * 0.05, 6.55, 0, 0.06, 1.1, 0.95, gilt, null, 'metal')
      for (const [dy, dz, c] of [[0.27, -0.23, bice], [0.27, 0.23, redOchre], [-0.27, -0.23, redOchre], [-0.27, 0.23, bice]])
        b.box(fx + k * 0.08, 6.55 + dy, dz, 0.04, 0.48, 0.4, c, null, 'base')
      if (near)
        for (const [dy, dz] of [[0.27, -0.23], [-0.27, 0.23], [0.27, 0.23], [-0.27, -0.23]])
          for (let m = 0; m < 3; m++) b.box(fx + k * 0.105, 6.55 + dy + 0.13 - m * 0.13, dz + (m === 1 ? 0.06 : -0.06), 0.02, 0.07, 0.12, gilt, null, 'metal')
      b.box(fx + k * 0.06, 7.35, 0, 0.1, 0.32, 0.6, gilt, null, 'metal')
      b.box(fx + k * 0.06, 7.58, 0, 0.1, 0.16, 0.16, gilt, null, 'metal')
    }
    heads(b, half, top, near)
  })
}

// Staves on the gatehouse leads, leaning a little, each with a small,
// dark, shrunken head. Fewer than thirty in the far version.
function heads(b, half, top, near) {
  const r = rng(1577)
  const count = near ? 32 : 14
  for (let i = 0; i < count; i++) {
    const x = -half + 0.5 + r() * 1.7,
      z = (r() - 0.5) * 7.6
    const h = 2.1 + r() * 1.5,
      lean = (r() - 0.5) * 0.22,
      tilt = (r() - 0.5) * 0.22
    const tip = [x + lean * h, top + 0.4 + h, z + tilt * h]
    b.beam([x, top + 0.1, z], tip, near ? 0.045 : 0.08, near ? 0.045 : 0.08, 0x4b3b2c)
    if (near) {
      b.ball(tip[0], tip[1] + 0.1, tip[2], 0.19, 0.24, 0.2, head, [0, r() * 6, (r() - 0.5) * 0.4], 6)
      if (r() < 0.6) b.box(tip[0] - 0.02, tip[1] + 0.2, tip[2], 0.17, 0.06, 0.17, 0x231b16, [0, r() * 3, 0], 'base')
    } else b.box(tip[0], tip[1] + 0.1, tip[2], 0.22, 0.25, 0.22, head)
  }
}

// Nonsuch House, framed in the Low Countries and set up in 1577–79 on
// the site of the Drawbridge Gate: four storeys of timber over the road,
// bands of windows between carved and painted panels, and a tower at
// each corner with an onion cupola and a gilded vane.
function nonsuchHouse(b, near) {
  const [a, c] = nonsuch
  const x = ((a + c) * bay) / 2,
    hx = ((c - a) * bay) / 2,
    hz = 5.5
  const y = level(x)
  const floors = [0, 4.9, 7.75, 10.5, 13.15]
  const paint = 0xeee3c8,
    frameC = oiled
  b.local(x, y, 0, 0, () => {
    // The road passes through the ground storey between timber walls.
    for (const s of both) {
      quad(b, [-hx, 0, s * 2.95], [hx, 0, s * 2.95], [hx, 4.9, s * 2.95], [-hx, 4.9, s * 2.95], paint, 'plaster')
      for (let u = -hx + 0.4; u < hx; u += near ? 1.2 : 2.4) b.box(u, 2.45, s * 2.92, 0.22, 4.9, 0.08, frameC, null, 'wood')
      if (near)
        for (const u of [-3.2, 0.4, 3.6]) {
          b.box(u, 1.15, s * 2.9, 1.05, 2.3, 0.06, spanish, null, 'wood')
          b.local(u, 2.9, s * 2.92, s > 0 ? PI : 0, () => light(b, 0, 0, 0, 1.0, 0.9, near, u * 3 + s))
        }
    }
    quad(b, [-hx, 4.9, -2.95], [hx, 4.9, -2.95], [hx, 4.9, 2.95], [-hx, 4.9, 2.95], shade(frameC, 0.75), 'wood')
    if (near) for (let u = -hx + 0.3; u < hx; u += 0.5) b.box(u, 4.8, 0, 0.14, 0.18, 5.9, frameC, null, 'wood')
    // Ground storey over the river on each side, and its jetty brackets.
    for (const s of both) {
      quad(b, [-hx, 0, s * 2.95], [hx, 0, s * 2.95], [hx, 0, s * hz], [-hx, 0, s * hz], shade(frameC, 0.7), 'wood')
      for (const k of both) quad(b, [k * hx, 0, s * 2.95], [k * hx, 0, s * hz], [k * hx, 4.9, s * hz], [k * hx, 4.9, s * 2.95], paint, 'plaster')
      for (let u = -hx + 0.8; u < hx; u += 1.55) b.beam([u, -2.4, s * (siding - 0.05)], [u, -0.1, s * (hz - 0.1)], 0.22, 0.22, frameC)
    }
    // The upper storeys: on each face a cornice, a band of windows
    // between pilasters and a row of carved panels under the sills.
    const faces = [
      { len: 2 * hx - 2.6, at: (u, h, out = 0) => [u, h, hz + out], turn: 0 },
      { len: 2 * hx - 2.6, at: (u, h, out = 0) => [-u, h, -hz - out], turn: PI },
      { len: 2 * hz - 2.6, at: (u, h, out = 0) => [hx + out, h, -u], turn: PI / 2 },
      { len: 2 * hz - 2.6, at: (u, h, out = 0) => [-hx - out, h, u], turn: -PI / 2 },
    ]
    // The ground storey shows the same band to the river, set higher.
    for (let j = 0; j < 4; j++) {
      const y0 = j ? floors[j] : 1.7,
        y1 = floors[j + 1],
        sh = y1 - y0
      for (const f of j ? faces : faces.slice(0, 2)) {
        const L = f.len / 2 + 1.3
        quad(b, f.at(-L, floors[j]), f.at(L, floors[j]), f.at(L, y1), f.at(-L, y1), paint, 'plaster')
        const cx = f.at(0, 0)
        b.local(cx[0], 0, cx[2], f.turn, () => {
          b.box(0, y0 + 0.1, 0.12, 2 * L + 0.3, 0.26, 0.3, frameC, null, 'wood')
          b.box(0, y0 + 0.28, 0.2, 2 * L + 0.4, 0.1, 0.22, gilt, null, 'metal')
          const count = f.len > 7 ? 4 : 3,
            pitch = f.len / count
          for (let k = 0; k <= count; k++) {
            const u = -f.len / 2 + k * pitch
            b.box(u, y0 + sh / 2, 0.1, 0.3, sh - 0.3, 0.2, frameC, null, 'wood')
            if (near) b.box(u, y1 - 0.32, 0.2, 0.38, 0.16, 0.22, gilt, null, 'metal')
          }
          for (let k = 0; k < count; k++) {
            const u = -f.len / 2 + (k + 0.5) * pitch,
              w = pitch - 0.5
            light(b, u, y0 + 1.05, 0.02, w, sh - 1.45, near, j * 7 + k)
            b.box(u, y0 + 0.62, 0.06, w, 0.6, 0.08, (k + j) % 2 ? redOchre : spanish, null, 'wood')
            if (near) {
              b.box(u, y0 + 0.62, 0.11, w * 0.5, 0.32, 0.04, (k + j) % 2 ? 0xd8c9a2 : 0x667052, null, 'wood')
              b.box(u, y0 + 0.62, 0.14, 0.16, 0.16, 0.04, gilt, [0, 0, PI / 4], 'metal')
            }
          }
        })
      }
    }
    // Leaded roof, a carved cresting, and a shaped gable on each long side.
    const eave = floors[4]
    for (const s of both)
      quad(b, [-hx + 0.4, eave, s * (hz + 0.2)], [hx - 0.4, eave, s * (hz + 0.2)], [hx - 0.4, eave + 1.9, s * 1.2], [-hx + 0.4, eave + 1.9, s * 1.2], lead, 'base')
    quad(b, [-hx + 0.4, eave + 1.9, -1.2], [hx - 0.4, eave + 1.9, -1.2], [hx - 0.4, eave + 1.9, 1.2], [-hx + 0.4, eave + 1.9, 1.2], lead, 'base')
    for (const k of both) quad(b, [k * (hx - 0.4), eave, -hz - 0.2], [k * (hx - 0.4), eave, hz + 0.2], [k * (hx - 0.4), eave + 1.9, 1.2], [k * (hx - 0.4), eave + 1.9, -1.2], paint, 'plaster')
    for (const s of both) {
      const z = s * (hz + 0.02)
      const outline = [[-2.1, 0], [-2.1, 0.9], [-1.45, 1.25], [-1.25, 2.0], [-0.6, 2.25], [-0.35, 2.9], [0.35, 2.9], [0.6, 2.25], [1.25, 2.0], [1.45, 1.25], [2.1, 0.9], [2.1, 0]]
      for (let k = 0; k < 5; k++) {
        const [u0, v0] = outline[k + 1],
          [u1, v1] = outline[outline.length - 2 - k]
        const [p0, q0] = [outline[k + 2], outline[outline.length - 3 - k]]
        quad(b, [u0, eave + v0, z], [u1, eave + v1, z], [q0[0], eave + q0[1], z], [p0[0], eave + p0[1], z], paint, 'plaster')
      }
      quad(b, [-2.1, eave, z], [2.1, eave, z], [2.1, eave + 0.9, z], [-2.1, eave + 0.9, z], paint, 'plaster')
      for (let k = 0; k + 1 < outline.length; k++) {
        const [u0, v0] = outline[k],
          [u1, v1] = outline[k + 1]
        b.beam([u0, eave + v0, z + s * 0.04], [u1, eave + v1, z + s * 0.04], 0.12, 0.08, frameC)
      }
      b.local(0, eave + 0.55, z, s > 0 ? 0 : PI, () => light(b, 0, 0, 0, 1.5, 1.1, near, 41 + s))
      b.box(0, eave + 3.0, z, 0.16, 0.3, 0.16, gilt, null, 'metal')
      if (near)
        for (let u = -hx + 0.6; u < hx - 0.4; u += 0.42)
          if (abs(u) > 2.2) b.box(u, eave + 0.28, s * (hz + 0.05), 0.08, 0.42, 0.08, frameC, null, 'wood')
      if (near) b.box(0, eave + 0.5, s * (hz + 0.05), 2 * hx - 2.6, 0.08, 0.1, frameC, null, 'wood')
    }
    // The four corner towers, a storey above the roof.
    for (const sx of both)
      for (const sz of both) {
        const tx = sx * (hx - 1.0),
          tz = sz * (hz - 1.0),
          r = 1.42
        prism(b, tx, tz, 0, eave + 2.6, r, 8, paint, 'plaster')
        for (const h of [4.9, 7.75, 10.5, eave, eave + 2.55]) {
          prism(b, tx, tz, h - 0.02, h + 0.24, r + 0.12, 8, frameC, 'wood')
          if (near) prism(b, tx, tz, h + 0.24, h + 0.32, r + 0.16, 8, gilt, 'metal')
        }
        // Windows round the outer faces of each stage.
        for (const [h0, h1] of [[5.9, 7.35], [8.75, 10.1], [11.45, 12.75], [eave + 0.8, eave + 2.15]])
          for (let i = 0; i < 8; i++) {
            const ang = PI / 8 + (i * 2 * PI) / 8 + PI / 8
            const ox = sin(ang),
              oz = cos(ang)
            if (ox * sx < -0.2 && oz * sz < -0.2) continue
            const p = [tx + (r * cos(PI / 8) + 0.03) * ox, 0, tz + (r * cos(PI / 8) + 0.03) * oz]
            const tw = 0.42
            const dx = cos(ang) * tw,
              dz = -sin(ang) * tw
            quad(b, [p[0] - dx, h0, p[2] - dz], [p[0] + dx, h0, p[2] + dz], [p[0] + dx, h1, p[2] + dz], [p[0] - dx, h1, p[2] - dz], 0xd9ddcc, (i + j0(sx, sz)) % 3 ? 'glass' : 'glow')
          }
        // The onion cupola, its neck, a gilt ball and a vane.
        const base = eave + 2.85
        turned(
          b,
          tx,
          tz,
          [
            [base - 0.25, r + 0.1],
            [base, r + 0.1],
            [base + 0.15, r * 0.98],
            [base + 0.6, r * 1.13],
            [base + 1.1, r * 1.18],
            [base + 1.6, r * 1.02],
            [base + 2.05, r * 0.66],
            [base + 2.4, r * 0.3],
            [base + 2.65, 0.13],
            [base + 2.95, 0.09],
          ],
          near ? 12 : 8,
          lead,
          'base',
        )
        turned(b, tx, tz, [[base + 2.92, 0.05], [base + 3.02, 0.17], [base + 3.17, 0.2], [base + 3.32, 0.15], [base + 3.4, 0.05]], 8, gilt, 'metal')
        b.box(tx, base + 3.8, tz, 0.05, 0.85, 0.05, tone.iron, null, 'metal')
        b.box(tx + 0.27, base + 4.0, tz, 0.5, 0.3, 0.025, gilt, [0, PI / 5 + sx, 0], 'metal')
      }
    // The ends where the road enters: a broad flat-headed opening with
    // carved brackets, the City's arms above on the south.
    for (const k of both) {
      const fx = k * (hx + 0.02)
      b.box(fx, 4.55, 0, 0.3, 0.7, 6.3, frameC, null, 'wood')
      for (const s of both) {
        b.box(fx, 2.2, s * 3.05, 0.3, 4.4, 0.32, frameC, null, 'wood')
        b.beam([fx, 3.3, s * 3.05], [fx, 4.2, s * 2.1], 0.22, 0.28, frameC)
      }
      if (near) for (let z = -2.6; z <= 2.6; z += 0.52) b.box(fx + k * 0.06, 4.55, z, 0.08, 0.36, 0.16, z % 1.04 ? gilt : redOchre, null, 'metal')
      if (k < 0) {
        b.box(fx - 0.06, 6.3, 0, 0.08, 1.0, 0.8, 0xe9e2d2, null, 'base')
        b.box(fx - 0.09, 6.45, 0, 0.04, 0.6, 0.12, redOchre, null, 'base')
        b.box(fx - 0.09, 6.55, 0, 0.04, 0.12, 0.6, redOchre, null, 'base')
      }
    }
  })
}
const j0 = (a, b) => (a > 0 ? 1 : 0) + (b > 0 ? 2 : 0)

// ---------------------------------------------------------------- others

// The former Chapel of St Thomas on the east side of the middle pier,
// a house and warehouse since the Reformation. Its undercroft stands at
// starling level; the chapel's tall windows are partly stopped up.
function chapel(b, near) {
  const [x0, x1] = chapelX
  const xm = (x0 + x1) / 2,
    w = x1 - x0
  const y = level(xm),
    floor = water + 0.6
  const z0 = bridgeHalf + 0.25,
    z1 = 7.7
  // A widened starling under the east end, planked and piled.
  quad(b, [x0 - 0.35, floor - 0.04, siding], [x1 + 0.35, floor - 0.04, siding], [x1 + 0.35, floor - 0.04, z1 + 0.25], [x0 - 0.35, floor - 0.04, z1 + 0.25], tone.greyOak, 'wood')
  for (const [p, q] of [[[x0 - 0.35, z1 + 0.25], [x1 + 0.35, z1 + 0.25]], [[x0 - 0.35, siding], [x0 - 0.35, z1 + 0.25]], [[x1 + 0.35, siding], [x1 + 0.35, z1 + 0.25]]])
    quad(b, [p[0], floor - 0.04, p[1]], [q[0], floor - 0.04, q[1]], [q[0], water - 0.9, q[1]], [p[0], water - 0.9, p[1]], wet, 'wood')
  // Undercroft walls with pointed lights, from the starling to the deck.
  const walls = [
    [[x0, siding], [x0, z1]],
    [[x0, z1], [x1, z1]],
    [[x1, z1], [x1, siding]],
  ]
  for (const [p, q] of walls) quad(b, [p[0], floor, p[1]], [q[0], floor, q[1]], [q[0], y + 4.6, q[1]], [p[0], y + 4.6, p[1]], tone.rag, 'stone')
  for (const s of both) {
    const fx = s > 0 ? x1 + 0.03 : x0 - 0.03
    for (const zz of [5.6, 6.9]) {
      quad(b, [fx, floor + 1.6, zz - 0.25], [fx, floor + 1.6, zz + 0.25], [fx, floor + 3.0, zz + 0.25], [fx, floor + 3.0, zz - 0.25], 0x231d18, 'base')
      quad(b, [fx, floor + 3.0, zz - 0.25], [fx, floor + 3.0, zz + 0.25], [fx, floor + 3.4, zz], [fx, floor + 3.4, zz], 0x231d18, 'base')
    }
  }
  // A water door in the east end, with steps down to the starling.
  quad(b, [xm - 0.55, floor, z1 + 0.03], [xm + 0.55, floor, z1 + 0.03], [xm + 0.55, floor + 2.1, z1 + 0.03], [xm - 0.55, floor + 2.1, z1 + 0.03], 0x4a3a2c, 'wood')
  quad(b, [xm - 0.55, floor + 2.1, z1 + 0.03], [xm + 0.55, floor + 2.1, z1 + 0.03], [xm, floor + 2.75, z1 + 0.03], [xm, floor + 2.75, z1 + 0.03], tone.dressing, 'stone')
  // The chapel above the deck: buttresses, tall pointed windows partly
  // blocked with plaster and a domestic casement, a tiled roof, a stack.
  quad(b, [x0, y, z0], [x1, y, z0], [x1, y + 4.6, z0], [x0, y + 4.6, z0], tone.rag, 'stone')
  for (const s of both) {
    const fx = s > 0 ? x1 : x0
    quad(b, [fx, y, z0], [fx, y, siding], [fx, y + 4.6, siding], [fx, y + 4.6, z0], tone.rag, 'stone')
    for (const zz of [z0 + 0.2, siding + 0.2, z1 - 0.15]) b.box(fx + s * 0.25, y + 2.0, zz, 0.5, 4.0, 0.5, tone.ashlar, null, 'stone')
    b.box(fx + s * 0.03, y + 2.5, siding + 1.0, 0.06, 2.6, 1.3, 0xe9dfcc, null, 'plaster')
    quad(b, [fx + s * 0.07, y + 3.8, siding + 0.35], [fx + s * 0.07, y + 3.8, siding + 1.65], [fx + s * 0.07, y + 4.4, siding + 1.0], [fx + s * 0.07, y + 4.4, siding + 1.0], 0x3a352e, 'glass')
    b.local(fx + s * 0.06, y + 2.0, siding + 1.0, s * PI / 2, () => light(b, 0, 0, 0, 0.75, 1.0, near, 17 + s))
  }
  // The great east window: mullions and tracery, the lower lights boarded.
  const ez = z1 + 0.04
  quad(b, [xm - 1.2, y + 0.9, ez], [xm + 1.2, y + 0.9, ez], [xm + 1.2, y + 4.5, ez], [xm - 1.2, y + 4.5, ez], 0x3e3a33, 'glass')
  quad(b, [xm - 1.2, y + 4.5, ez], [xm + 1.2, y + 4.5, ez], [xm, y + 6.4, ez], [xm, y + 6.4, ez], 0x3e3a33, 'glass')
  quad(b, [xm - 1.2, y + 0.9, ez + 0.02], [xm + 1.2, y + 0.9, ez + 0.02], [xm + 1.2, y + 2.4, ez + 0.02], [xm - 1.2, y + 2.4, ez + 0.02], tone.greyOak, 'wood')
  for (const u of [-0.6, 0, 0.6]) b.box(xm + u, y + 3.4, ez + 0.03, 0.1, 5.0, 0.1, tone.dressing, null, 'stone')
  b.box(xm, y + 3.3, ez + 0.03, 2.4, 0.1, 0.1, tone.dressing, null, 'stone')
  for (const k of both) b.beam([xm + k * 1.2, y + 4.5, ez + 0.03], [xm, y + 6.4, ez + 0.03], 0.18, 0.12, tone.dressing, 'stone')
  // Steep roof, ridge running east, gable to the river.
  const rise = 3.4,
    eave = y + 4.6
  for (const s of both) {
    const fx = s > 0 ? x1 + 0.25 : x0 - 0.25
    quad(b, [fx, eave - 0.1, z0 - 0.1], [fx, eave - 0.1, z1 + 0.3], [xm, eave + rise, z1 + 0.3], [xm, eave + rise, z0 - 0.1], tone.oldTile, 'tiles')
  }
  quad(b, [x0, eave, z1], [x1, eave, z1], [xm + 0.01, eave + rise - 0.1, z1], [xm - 0.01, eave + rise - 0.1, z1], tone.rag, 'stone')
  quad(b, [x0, eave, z0], [x1, eave, z0], [xm + 0.01, eave + rise - 0.1, z0], [xm - 0.01, eave + rise - 0.1, z0], tone.rag, 'stone')
  b.box(xm, eave + rise + 0.1, z1 + 0.1, 0.2, 0.5, 0.2, tone.dressing, null, 'stone')
  b.box(x1 - 0.5, eave + 1.2, (z0 + siding) / 2 + 0.6, 0.75, 4, 0.65, 0xe9b69a, null, 'brick')
  b.box(x1 - 0.5, eave + 3.25, (z0 + siding) / 2 + 0.6, 0.9, 0.12, 0.8, 0xb76742, null, 'brick')
  // Its street front: a pointed doorway, now a warehouse door.
  const sz = z0 - 0.02
  quad(b, [xm - 0.8, y, sz], [xm + 0.8, y, sz], [xm + 0.8, y + 2.5, sz], [xm - 0.8, y + 2.5, sz], 0x5a4434, 'wood')
  quad(b, [xm - 0.8, y + 2.5, sz], [xm + 0.8, y + 2.5, sz], [xm, y + 3.3, sz], [xm, y + 3.3, sz], 0x5a4434, 'wood')
  b.local(xm, y + 4.0, sz, 0, () => light(b, 0, 0, 0, 1.3, 1.3, near, 23))
  if (near) for (const u of [-0.9, 0.9]) b.box(xm + u, y + 1.6, sz - 0.08, 0.16, 3.2, 0.16, tone.dressing, null, 'stone')
}

// A stone recess over a cutwater with the stocks or the cage in it.
function recess(b, { x, side, what }, near) {
  const y = level(x)
  const z0 = side * (bridgeHalf + 0.25),
    z1 = side * (bridgeHalf + 1.9)
  quad(b, [x - 1.45, y, z0], [x + 1.45, y, z0], [x + 1.45, y, z1], [x - 1.45, y, z1], 0xe9ddcc, 'cobble')
  b.box(x, y - 0.3, (z0 + z1) / 2, 2.9, 0.6, abs(z1 - z0), tone.ashlar, null, 'stone')
  for (let k = 0; k < 3; k++) b.box(x, y - 0.75 - k * 0.35, side * (siding - 0.1 + (1 - k) * 0.25 + 0.3), 2.4 - k * 0.5, 0.35, 0.6 + (2 - k) * 0.3, tone.dressing, null, 'stone')
  b.box(x, y + 0.45, z1, 2.9, 0.9, 0.3, tone.rag, null, 'stone')
  for (const k of both) b.box(x + k * 1.45, y + 0.45, (z0 + z1) / 2, 0.3, 0.9, abs(z1 - z0), tone.rag, null, 'stone')
  // Oak posts at the mouth of the recess.
  for (const k of both) {
    b.box(x + k * 1.55, y + 0.6, side * (bridgeHalf + 0.22), 0.22, 1.2, 0.22, tone.greyOak, null, 'wood')
    b.box(x + k * 1.55, y + 1.23, side * (bridgeHalf + 0.22), 0.28, 0.08, 0.28, tone.greyOak, null, 'wood')
  }
  const cz = side * (bridgeHalf + 1.1)
  if (what === 'stocks') {
    for (const k of both) b.box(x + k * 0.75, y + 0.45, cz, 0.14, 0.9, 0.14, tone.greyOak, null, 'wood')
    b.box(x, y + 0.32, cz, 1.65, 0.2, 0.1, tone.greyOak, null, 'wood')
    b.box(x, y + 0.53, cz, 1.65, 0.2, 0.1, tone.greyOak, null, 'wood')
    if (near) for (const u of [-0.45, -0.2, 0.2, 0.45]) b.box(x + u, y + 0.43, cz - side * 0.052, 0.09, 0.09, 0.01, 0x1a1512, null, 'base')
    b.box(x, y + 0.35, cz + side * 0.45, 1.4, 0.06, 0.32, tone.greyOak, null, 'wood')
    for (const k of both) b.box(x + k * 0.6, y + 0.17, cz + side * 0.45, 0.08, 0.34, 0.25, tone.greyOak, null, 'wood')
  } else {
    // A timber cage for the night's vagrants and drunkards.
    const half = 0.75,
      h = 2.1
    for (let i = 0; i <= 6; i++) {
      const u = -half + (i * 2 * half) / 6
      for (const zz of [cz - half * 0.8, cz + half * 0.8]) b.box(x + u, y + h / 2, zz, 0.08, h, 0.08, tone.greyOak, null, 'wood')
      for (const xx of [x - half, x + half]) b.box(xx, y + h / 2, cz + u * 0.8, 0.08, h, 0.08, tone.greyOak, null, 'wood')
    }
    for (const yy of [0.1, h]) b.box(x, y + yy, cz, 2 * half + 0.1, 0.12, 1.6 * half + 0.1, tone.oak, null, 'wood')
    quad(b, [x - half - 0.15, y + h + 0.1, cz - half], [x + half + 0.15, y + h + 0.1, cz - half], [x + half + 0.15, y + h + 0.45, cz], [x - half - 0.15, y + h + 0.45, cz], tone.greyOak, 'wood')
    quad(b, [x - half - 0.15, y + h + 0.1, cz + half], [x + half + 0.15, y + h + 0.1, cz + half], [x + half + 0.15, y + h + 0.45, cz], [x - half - 0.15, y + h + 0.45, cz], tone.greyOak, 'wood')
  }
}

// Peter Morice's water house upstream of the bridge foot: a timber house
// on piles with a square tower carrying the cistern, and the frames of
// his two wheels in the arch mouths. The wheels themselves turn apart.
function waterworks(b, near) {
  const f = footing('water house')
  const [x0, x1] = f.x,
    [z0, z1] = f.z
  const floor = water + 2.3
  piles(b, x0, x1, z0, z1, floor, near)
  boarded(b, x0, x1, z0, z1, floor, floor + 3.2, tone.greyOak, near)
  framed(b, x0, x1, z0, z1, floor + 3.2, floor + 6.0, 0xece2cc, near, 51)
  gableRoof(b, x0, x1, z0, z1, floor + 6.0, 2.6, tone.oldTile, 'x')
  // The tower: the force pumps below, a lead cistern at the top.
  const tx = x1 - 1.3,
    tz = z1 - 1.3
  boarded(b, tx - 1.2, tx + 1.2, tz - 1.2, tz + 1.2, floor, floor + 11.2, 0x8a7663, near)
  b.box(tx, floor + 11.5, tz, 2.7, 0.6, 2.7, lead, null, 'metal')
  for (const s of both) {
    quad(b, [tx - 1.4, floor + 11.8, tz + s * 1.4], [tx + 1.4, floor + 11.8, tz + s * 1.4], [tx, floor + 13.3, tz], [tx, floor + 13.3, tz], lead, 'base')
    quad(b, [tx + s * 1.4, floor + 11.8, tz - 1.4], [tx + s * 1.4, floor + 11.8, tz + 1.4], [tx, floor + 13.3, tz], [tx, floor + 13.3, tz], lead, 'base')
  }
  b.box(tx, floor + 13.9, tz, 0.05, 1.2, 0.05, tone.iron, null, 'metal')
  b.box(tx + 0.25, floor + 14.2, tz, 0.45, 0.28, 0.025, gilt, null, 'metal')
  // A lead main runs from the tower along the gallery to the bridge foot.
  b.beam([tx + 1.28, floor + 11.2, tz], [tx + 1.28, floor + 0.5, tz], 0.13, 0.13, lead, 'metal')
  b.beam([tx + 1.28, floor + 0.5, tz], [spans * bay + 0.4, floor + 0.5, tz], 0.13, 0.13, lead, 'metal')
  // A plank way from its north end to the City wharf.
  b.box((x1 + spans * bay) / 2 + 0.2, floor - 0.1, (z0 + z1) / 2, spans * bay - x1 + 0.4, 0.2, 1.4, tone.greyOak, null, 'wood')
  for (const s of both) b.box((x1 + spans * bay) / 2 + 0.2, floor + 0.55, (z0 + z1) / 2 + s * 0.68, spans * bay - x1 + 0.4, 0.08, 0.08, tone.greyOak, null, 'wood')
  // Frames round the wheels: posts on the starling and abutment, with
  // the cranks and rods that work the pumps.
  for (const name of ['wheel']) {
    for (const g of footings.filter((q) => q.name === name)) {
      const [a, c] = g.x,
        zc = (g.z[0] + g.z[1]) / 2
      for (const u of [a - 0.18, c + 0.18])
        for (const z of [g.z[0] - 0.1, g.z[1] + 0.1]) b.box(u, water + 1.0, z, 0.28, 3.9, 0.28, tone.tar, null, 'wood')
      for (const u of [a - 0.18, c + 0.18]) {
        b.box(u, water + 2.9, zc, 0.3, 0.3, g.z[1] - g.z[0] + 0.5, tone.greyOak, null, 'wood')
        b.box(u, water + 1.3, zc, 0.36, 0.36, 0.5, tone.oak, null, 'wood')
      }
      b.box((a + c) / 2, water + 3.15, zc, c - a + 0.7, 0.22, 0.3, tone.greyOak, null, 'wood')
      // A crank and a rocking beam carry the stroke to the pumps.
      if (c > x0) {
        b.beam([c + 0.18, water + 1.3, zc], [c + 0.18, water + 3.45, zc], 0.1, 0.1, tone.iron, 'metal')
        b.box(c + 0.18, water + 3.5, (zc + z1) / 2, 0.22, 0.22, abs(z1 - zc) + 0.4, tone.oak, null, 'wood')
      }
    }
  }
}

// The City's corn mills on the starlings at the Southwark end, upstream.
function mills(b, near) {
  const f = footing('mills')
  const [x0, x1] = f.x,
    [z0, z1] = f.z
  const floor = water + 2.4
  piles(b, x0, x1, z0, z1, floor, near)
  boarded(b, x0, x1, z0, z1, floor, floor + 5.0, tone.greyOak, near)
  gableRoof(b, x0, x1, z0, z1, floor + 5.0, 2.4, tone.tile, 'x')
  // A lucam: the hoist house over the loading door on the river side.
  const lx = (x0 + x1) / 2 - 1
  b.box(lx, floor + 4.3, z0 - 0.55, 1.4, 1.6, 1.1, tone.greyOak, null, 'wood')
  for (const s of both) quad(b, [lx - 0.8, floor + 5.1, z0 - 1.15], [lx - 0.8, floor + 5.1, z0 + 0.1], [lx, floor + 5.75, z0 + 0.1], [lx, floor + 5.75, z0 - 1.15], tone.tile, 'tiles')
  quad(b, [lx + 0.8, floor + 5.1, z0 - 1.15], [lx + 0.8, floor + 5.1, z0 + 0.1], [lx, floor + 5.75, z0 + 0.1], [lx, floor + 5.75, z0 - 1.15], tone.tile, 'tiles')
  quad(b, [lx - 0.6, floor + 1.5, z0 - 0.03], [lx + 0.6, floor + 1.5, z0 - 0.03], [lx + 0.6, floor + 3.4, z0 - 0.03], [lx - 0.6, floor + 3.4, z0 - 0.03], 0x2a221c, 'base')
  b.beam([lx, floor + 4.9, z0 + 0.2], [lx, floor + 4.9, z0 - 1.6], 0.16, 0.16, tone.oak)
  if (near) b.beam([lx, floor + 4.85, z0 - 1.5], [lx, floor + 2.2, z0 - 1.5], 0.025, 0.025, 0xb59a6a, 'cloth')
  for (const [u, k] of [[x0 + 1.2, 1], [x1 - 1.2, 2]]) {
    b.local(u, floor + 2.6, z0, PI, () => light(b, 0, 0, 0, 0.7, 0.6, near, 61 + k))
  }
  // A plank way to the point of the starling and the bridge behind.
  b.box(bay, floor - 0.1, (z1 - starlingReach) / 2, 1.2, 0.18, abs(z1 + starlingReach) + 0.3, tone.greyOak, null, 'wood')
}

function piles(b, x0, x1, z0, z1, floor, near) {
  const step = near ? 1.1 : 2.2
  for (let x = x0 + 0.2; x <= x1 - 0.1; x += step)
    for (let z = z0 + 0.2; z <= z1 - 0.1; z += near ? 1.6 : 3.2) {
      if (abs(z - (z0 + z1) / 2) < 1.2 && near) continue
      b.box(x, (water - 1 + floor) / 2, z, 0.26, floor - water + 1, 0.26, tone.tar, null, 'wood')
    }
  for (const z of [z0 + 0.2, z1 - 0.2]) b.box((x0 + x1) / 2, floor - 0.2, z, x1 - x0, 0.32, 0.3, tone.greyOak, null, 'wood')
  for (const z of [z0 + 0.2, z1 - 0.2]) b.box((x0 + x1) / 2, water + 0.4, z, x1 - x0, 0.22, 0.22, tone.tar, null, 'wood')
  quad(b, [x0, floor, z0], [x1, floor, z0], [x1, floor, z1], [x0, floor, z1], tone.greyOak, 'wood')
}

// Weatherboarded walls on a rectangle, with the board edges marked.
function boarded(b, x0, x1, z0, z1, y0, y1, c, near) {
  const ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
  for (let i = 0; i < 4; i++) {
    const [ax, az] = ring[i],
      [cx, cz] = ring[(i + 1) % 4]
    quad(b, [ax, y0, az], [cx, y0, cz], [cx, y1, cz], [ax, y1, az], c, 'wood')
    if (!near) continue
    const nx = (cz - az) / hypot(cx - ax, cz - az),
      nz = -(cx - ax) / hypot(cx - ax, cz - az)
    for (let y = y0 + 0.28; y < y1; y += 0.28)
      b.beam([ax + nx * 0.02, y, az + nz * 0.02], [cx + nx * 0.02, y, cz + nz * 0.02], 0.03, 0.03, shade(c, 0.7))
  }
  for (const [x, z] of ring) b.box(x, (y0 + y1) / 2, z, 0.22, y1 - y0, 0.22, tone.oak, null, 'wood')
}

// A timber-framed storey on a rectangle, plastered, with a window a side.
function framed(b, x0, x1, z0, z1, y0, y1, wash, near, seed) {
  const ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
  for (let i = 0; i < 4; i++) {
    const [ax, az] = ring[i],
      [cx, cz] = ring[(i + 1) % 4]
    quad(b, [ax, y0, az], [cx, y0, cz], [cx, y1, cz], [ax, y1, az], wash, 'plaster')
    const len = hypot(cx - ax, cz - az),
      ang = Math.atan2(-(cz - az), cx - ax)
    b.local((ax + cx) / 2, y0, (az + cz) / 2, ang, () => {
      // Outward is -z in this frame.
      b.box(0, 0.08, -0.04, len, 0.18, 0.1, tone.oak, null, 'wood')
      b.box(0, y1 - y0 - 0.08, -0.04, len, 0.16, 0.1, tone.oak, null, 'wood')
      if (near) for (let u = -len / 2 + 0.6; u < len / 2; u += 0.6) b.box(u, (y1 - y0) / 2, -0.03, 0.1, y1 - y0, 0.06, tone.oak, null, 'wood')
      b.local(0, 0.9, -0.04, PI, () => light(b, 0, 0, 0, 1.1, 1.0, near, seed + i))
    })
  }
}

// A plain gabled roof over a rectangle; ridge along x or z.
function gableRoof(b, x0, x1, z0, z1, eave, rise, c, ridge) {
  const o = 0.3
  if (ridge === 'x') {
    const zm = (z0 + z1) / 2
    for (const [z, k] of [[z0 - o, 1], [z1 + o, -1]])
      quad(b, [x0 - o, eave - 0.12, z], [x1 + o, eave - 0.12, z], [x1 + o, eave + rise, zm], [x0 - o, eave + rise, zm], c, 'tiles')
    for (const x of [x0, x1]) quad(b, [x, eave, z0], [x, eave, z1], [x, eave + rise - 0.1, zm + 0.01], [x, eave + rise - 0.1, zm - 0.01], tone.greyOak, 'wood')
  }
}

// The four undershot wheels, coaxial in two pairs. Each pair is one mesh
// turned about its axle by the time of day, like the hanging signs.
function wheels(root) {
  const sets = [
    { name: 'Morice’s waterwheels', list: footings.filter((f) => f.name === 'wheel'), axle: water + 1.3, radius: 1.68, speed: 0.55 },
    {
      name: 'Bridge corn mill wheels',
      list: [footing('mills')].flatMap((f) => [
        { x: [f.x[0] + 0.7, f.x[0] + 2.0], z: f.z },
        { x: [f.x[1] - 2.0, f.x[1] - 0.7], z: f.z },
      ]),
      axle: water + 0.9,
      radius: 1.25,
      speed: 0.5,
    },
  ]
  for (const set of sets) {
    const g = new T.Group()
    g.name = set.name
    const zc = (set.list[0].z[0] + set.list[0].z[1]) / 2
    g.position.set(0, set.axle, zc)
    root.add(g)
    const b = new Frame(g)
    const R = set.radius
    for (const f of set.list) {
      const [a, c] = f.x
      const xm = (a + c) / 2,
        w = c - a - 0.1
      b.box(xm, 0, 0, w + 0.5, 0.24, 0.24, tone.oak, null, 'wood')
      const n = 16
      for (const k of [a + 0.08, c - 0.08]) {
        for (let i = 0; i < n; i++) {
          const t = (i * 2 * PI) / n,
            e = ((i + 1) * 2 * PI) / n
          b.beam([k, R * 0.9 * cos(t), R * 0.9 * sin(t)], [k, R * 0.9 * cos(e), R * 0.9 * sin(e)], 0.16, 0.12, tone.greyOak)
        }
        for (let i = 0; i < 8; i++) {
          const t = (i * 2 * PI) / 8 + 0.2
          b.beam([k, 0, 0], [k, R * 0.9 * cos(t), R * 0.9 * sin(t)], 0.12, 0.1, tone.greyOak)
        }
      }
      for (let i = 0; i < n; i++) {
        const t = (i * 2 * PI) / n
        b.box(xm, R * 0.92 * cos(t), R * 0.92 * sin(t), w, 0.46, 0.06, i % 3 ? tone.greyOak : wet, [t, 0, 0], 'wood')
      }
    }
    b.complete({}, true)
    for (const mesh of g.children) {
      mesh.matrixAutoUpdate = false
      const spin = new T.Matrix4()
      mesh.onBeforeShadow = mesh.onBeforeRender = () => {
        mesh.matrix.copy(spin.makeRotationX(-wind.value * set.speed))
        mesh.matrixWorld.multiplyMatrices(g.matrixWorld, mesh.matrix)
      }
    }
  }
}

// ---------------------------------------------------------------- whole

function* structure(b, near) {
  for (let i = 0; i < spans; i++) {
    if (i) pier(b, i * bay, near)
    arch(b, i, near)
    yield
  }
  yield
  abutments(b, near)
  const gates = [stoneGate, nonsuch]
  const seams = [0, spans, leaf[0], ...stoneGate, ...nonsuch, ...shopRows.flatMap(([a, c]) => [a, c])]
    .filter((t) => t <= leaf[0] || t >= leaf[1])
    .sort((a, b) => a - b)
  for (let i = 1; i < seams.length; i++) {
    const [a, c] = [seams[i - 1], seams[i]]
    if (c - a < 1e-6) continue
    const t = (a + c) / 2
    const built = [...gates, ...shopRows].some(([u, v]) => t > u && t < v)
    pavement(b, a * bay, c * bay, !built)
  }
  yield
  stoneGateHouse(b, near)
  yield
  nonsuchHouse(b, near)
  yield
  chapel(b, near)
  for (const r of recesses) recess(b, r, near)
  yield
  waterworks(b, near)
  yield
  mills(b, near)
  yield
  for (const lot of lots) if (lot.over && lot.side < 0) overpass(b, lot.x0, lot.x1, near)
}

export function* londonBridge(scene) {
  const root = new T.Group()
  root.name = 'London Bridge'
  root.position.set(bridgeZ - frame.z, -frame.y, 0)
  root.rotation.y = -frame.turn
  scene.add(root)
  wheels(root)
  yield
  // From across a neighbourhood the whole bridge is one Skyline draw;
  // nearer, one mesh per material.
  const street = new T.LOD()
  street.position.set((bay * spans) / 2, water + 6, 0)
  root.add(street)
  for (const near of [true, false]) {
    const group = new T.Group()
    group.position.copy(street.position).negate()
    const b = near ? new Frame(group) : new Skyline(group)
    yield* structure(b, near)
    yield* shops(b, near)
    b.complete(near ? {} : { skyline: skylineMaterial() }, near)
    yield
    street.addLevel(group, near ? 0 : 92, 0.08)
  }
}
