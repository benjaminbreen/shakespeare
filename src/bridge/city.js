import { washing } from '../west/dressing.js'
import { rng } from '../motion.js'
// Riverside plots use the same door registration, slope cuts and streaming
// as Paul's Wharf. Along a block the returns stop before the corner houses.
import * as T from 'three'
import { both, hall, kentish, tone, facade, hole, opening, pierced, plane, quad, framing, roof } from '../south/kit.js'
import { mix } from '../south/riverwall.js'
import { fall, wharfEdge } from '../south/plan.js'
import { cart, gate } from '../south/hill.js'
import { stall } from '../places/goods.js'

const { PI, cos, sin, min, floor, hypot } = Math
const shade = (c, k) => mix(c, 0x000000, 1 - k)
const n = PI / 2

function magnus(b, solid) {
  // At the east corner of the bridge stood the parish church of St
  // Magnus. This is a pre-Fire City church type, not Wren's later one.
  const glazing = ({ len, floor }) => [0.18, 0.5, 0.82].map(t => ({
    u: len * t, y: floor + 2.05, w: 2, h: 4.4, lights: 2, head: 'point', label: true,
  }))
  hall(b, [-251.4, -241.3, 3.9, 14], 8.6, {
    wall: tone.rag, skin: 'stone', quoins: tone.dressing, ridge: 'z',
    roof: { c: tone.lead, skin: 'plaster', pitch: 0.55, ends: 'coped' },
    faces: { n: glazing, s: glazing, e: glazing },
  })
  kentish(b, -243.9, 1.3, 5.05, 19.5, { turret: 'se', door: 'w' })
  hall(b, [-251.4, -246.5, -1.1, 3.85], 6.1, {
    wall: tone.rag, skin: 'stone', roof: { c: tone.oldTile },
    faces: { w: ({ floor }) => [{ u: 2.45, y: floor, w: 2.45, h: 3.85, head: 'point', fill: 'door' }] },
  })
  solid([-251.4, -241.3, -1.1, 14])
}

function steelyard(b, solid) {
  // Stow puts the German merchants east of Dowgate and Cosin Lane.
  const gates = ({ len, floor }) => [0.17, 0.5, 0.83].flatMap(t => [
    { u: t * len, y: floor, w: 3.1, h: 3.8, fill: 'gate', head: 'four' },
    { u: t * len, y: floor + 4.8, w: 2.4, h: 2.55, lights: 3, transom: true },
  ])
  const footprint = [-251.4, -241.3, -57.75, -33.25]
  hall(b, footprint, 8.2, {
    wall: tone.brick, skin: 'brick', quoins: tone.dressing, ridge: 'z',
    roof: { c: tone.oldTile, pitch: 0.77, ends: 'coped' }, faces: { n: gates, s: gates },
  })
  solid(footprint)
}

// Leave the central cartway and the strip beside each shop threshold free.
// Group the market fittings separately so the quay never draws them.
export function marketYards(b, solid, seed) {
  const random = rng(seed ^ 6183)
  for (const z of [8,25,48,58,91,121]) {
    const east = z%2 === 0
    const x = east ? -93.87 : -97.13
    b.local(x, fall(x), z, east ? -n : n, () => stall(b,seed+z,z<55))
    solid([x-.69,x+.69,z-1.53,z+1.53])
  }
  for (const z of [3,34,42,79,110])
    washing(b,-99.4,z,-91.4,z+1,fall(-95)+5.54+random(),random)
  for (const x of [-142,-116,-58]) {
    const z = x===-58 ? 69.7 : -5
    washing(b,x,z-3.8,x+.3,z+3.8,fall(x)+5.9,random)
  }
}

// The quays behind the river wall, from Broken Wharf to Tower Dock: the
// warehouses on the quay, the cranes and the goods of each wharf. See
// src/london/notes/waterfront.md for what each rests on.
const quay = fall(wharfEdge)
const edge = wharfEdge + 0.3 // the first half metre in from the edge

// Goods. Each takes world x, z and a turn about the vertical.
function cask(b, x, y, z, r, len, a = 0, c = 0x7a5a3c, lying = true) {
  b.local(x, y, z, a, () => {
    const rot = lying ? [0, 0, PI / 2] : null
    const cy = lying ? r : len / 2
    b.cyl(0, cy, 0, r * 0.88, r * 0.88, len, c, 10, rot, 'wood')
    b.cyl(0, cy, 0, r, r, len * 0.5, mix(c, 0x9a7a55, 0.2), 10, rot, 'wood')
    for (const k of [-0.38, 0.38]) {
      const off = lying ? [k * len, cy, 0] : [0, cy + k * len, 0]
      b.cyl(off[0], off[1], off[2], r * 0.94, r * 0.94, 0.05, 0x4a3a2c, 10, rot, 'wood')
    }
    if (lying) for (const s of both) b.box(s * len * 0.3, 0.06, 0, 0.12, 0.12, r * 1.6, 0x5d4a38, null, 'wood')
  })
}
function bale(b, x, y, z, w, h, d, c, a = 0, cord = 0x6b5a42) {
  b.local(x, y, z, a, () => {
    b.box(0, h / 2, 0, w, h, d, c, [0, 0, 0], 'cloth')
    for (const k of [-0.3, 0.3]) b.box(k * w, h / 2, 0, 0.04, h + 0.02, d + 0.02, cord, null, 'cloth')
    b.box(0, h / 2, 0, w + 0.02, h + 0.02, 0.04, cord, null, 'cloth')
  })
}
function sack(b, x, y, z, c, a = 0, lean = 0) {
  b.oval(x, y + 0.24, z, 0.46, 0.5, 0.34, c, [lean, a, 0])
  b.cyl(x, y + 0.52, z, 0.05, 0.08, 0.12, mix(c, 0x6b5a42, 0.3), 6, null, 'cloth')
}
function basket(b, x, y, z, r, h, fill, c = 0x8f7550) {
  b.cyl(x, y + h / 2, z, r, r * 0.8, h, c, 10, null, 'straw')
  if (fill !== null) b.cyl(x, y + h - 0.03, z, r * 0.9, r * 0.9, 0.04, fill, 10, null, 'base')
}
function billets(b, x, y, z, w, h, d, r) {
  // A stack of cleft billets laid crosswise to the river, their pale cut
  // ends out on both faces, and a few lying loose on top.
  b.box(x, y + h / 2, z, d - 0.1, h, w, 0x6d5641, null, 'wood')
  for (const side of both)
    for (let k = 0; k < 26; k++) {
      const u = (r() - 0.5) * (w - 0.16),
        v = 0.07 + r() * (h - 0.14)
      b.cyl(x + side * (d / 2 - 0.02), y + v, z + u, 0.06 + 0.03 * r(), 0.07, 0.14, mix(0xc6a479, 0x8a6a4a, r() * 0.7), 5, [0, r(), PI / 2], 'wood')
    }
  for (let k = 0; k < 3; k++) b.cyl(x + (r() - 0.5) * 0.4, y + h + 0.06, z + (r() - 0.5) * w, 0.07, 0.07, d, 0x7d6045, 6, [0, 0, PI / 2], 'wood')
}
function faggots(b, x, y, z, n, r) {
  for (let i = 0; i < n; i++) {
    const row = floor(i / 4),
      k = i % 4
    b.cyl(x + row * 0.02, y + 0.17 + row * 0.3, z + (k - 1.5) * 0.36 + (row % 2) * 0.18, 0.16, 0.18, 1.2, mix(0x7d6a50, 0x5e5141, r()), 7, [PI / 2, 0.05 * (r() - 0.5), 0], 'straw')
    b.cyl(x + row * 0.02, y + 0.17 + row * 0.3, z + (k - 1.5) * 0.36 + (row % 2) * 0.18, 0.17, 0.17, 0.06, 0x4a3d2e, 7, [PI / 2, 0, 0], 'wood')
  }
}
function boards(b, x, y, z, len, n, c, a = 0) {
  b.local(x, y, z, a, () => {
    for (const s of both) b.box(0, 0.05, s * len * 0.35, 0.9, 0.1, 0.12, 0x5d4a38, null, 'wood')
    for (let i = 0; i < n; i++) b.box((i % 3 - 1) * 0.29, 0.13 + floor(i / 3) * 0.045, 0, 0.27, 0.04, len, mix(c, 0x9d7d58, ((i * 7) % 5) / 8), null, 'wood')
  })
}
const meal = 0xbdb196,
  malt = 0xa89270,
  saltBag = 0xc9c2b0,
  coal = 0x34302b,
  canvas = 0xbcae90,
  wool = 0xd2c4a2

// A crane of the simplest kind: a post braced on a cross of sills, a jib
// over the water held by a strut, a windlass at the foot.
function postCrane(b, solid, x, z, h = 6.4, reach = 5.4, load) {
  const g = fall(x)
  const oak = mix(tone.greyOak, 0x6d5a48, 0.3)
  b.cyl(x, g + h / 2, z, 0.2, 0.25, h, oak, 8, null, 'wood')
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    b.box(x + dx * 0.55, g + 0.1, z + dz * 0.55, dx ? 1.1 : 0.22, 0.2, dz ? 1.1 : 0.22, oak, null, 'wood')
    b.beam([x + dx * 0.95, g + 0.2, z + dz * 0.95], [x + dx * 0.12, g + 2.0, z + dz * 0.12], 0.13, 0.13, oak, 'wood')
  }
  const tip = [x - reach, g + h - 0.3, z]
  b.beam([x + 0.6, g + h - 0.1, z], tip, 0.2, 0.22, oak, 'wood')
  b.beam([x, g + h * 0.5, z], [x - reach * 0.55, g + h - 0.22, z], 0.14, 0.16, oak, 'wood')
  b.cyl(tip[0] + 0.1, tip[1] - 0.18, z, 0.14, 0.14, 0.08, 0x4a3a2c, 8, [PI / 2, 0, 0], 'wood')
  b.beam([x + 0.6, g + h - 0.1, z], [x + 0.65, g + 1.15, z + 0.3], 0.025, 0.025, 0x8a7a5c)
  const end = load ? g + 1.6 : g + 0.4
  b.beam([tip[0], tip[1] - 0.2, z], [tip[0], end, z], 0.025, 0.025, 0x8a7a5c)
  b.box(tip[0], end - 0.05, z, 0.06, 0.12, 0.04, tone.iron, null, 'metal')
  if (load) load(tip[0], end - 0.1, z)
  b.cyl(x + 0.7, g + 1.1, z, 0.2, 0.2, 1.0, oak, 10, [PI / 2, 0, 0], 'wood')
  for (const s of both) {
    b.box(x + 0.7, g + 0.6, z + s * 0.55, 0.12, 1.2, 0.12, oak, null, 'wood')
    b.box(x + 0.7 + 0.25, g + 1.1, z + s * 0.62, 0.5, 0.06, 0.06, oak, [0, 0, 0.6 * s], 'wood')
  }
  solid([x - 0.95, x + 0.95, z - 0.95, z + 0.95])
}

// A treadwheel crane: a boarded house that turns on its post, a wheel
// inside walked by men, and a jib out over the river from the gable.
const rim = new T.TorusGeometry(1.75, 0.07, 4, 22)
function treadCrane(b, solid, x, z, load, tarred = false) {
  const g = fall(wharfEdge) + 0.3,
    half = 1.8,
    e = g + 5.0,
    rise = 1.6
  const board = tarred ? 0x3f362e : mix(tone.greyOak, 0xa09280, 0.3)
  const x0 = x - half,
    x1 = x + half,
    z0 = z - half,
    z1 = z + half
  // Walls of upright boards, the side towards the quay open below to show the wheel.
  const wall = (p, q, open) =>
    facade(b, p, q, (len) => {
      const holes = open ? [hole({ u: len / 2, y: g + 0.6, w: 2.4, h: 3.6, fill: 'none', sill: false, depth: 0.12, dress: board, skin: 'wood' })] : []
      pierced(b, len, e, holes, board, 'wood', () => g + 0.4)
      for (let u = 0.2; u < len; u += 0.24) {
        if (open && u > len / 2 - 1.25 && u < len / 2 + 1.25) {
          b.box(u, (e + g + 4.2) / 2, 0.012, 0.025, e - g - 4.2, 0.02, shade(board, 0.65), null, 'wood')
          continue
        }
        b.box(u, (e + g + 0.55) / 2, 0.012, 0.025, e - g - 0.55, 0.02, shade(board, 0.65), null, 'wood')
      }
      for (const u of [0.06, len - 0.06]) b.box(u, (e + g + 0.4) / 2, 0.05, 0.2, e - g - 0.4, 0.2, shade(board, 0.8), null, 'wood')
      b.box(len / 2, g + 0.5, 0.05, len, 0.24, 0.24, 0x4c3f32, null, 'wood')
    })
  wall([x0, z0], [x0, z1], false)
  wall([x1, z1], [x1, z0], false)
  wall([x0, z1], [x1, z1], true)
  wall([x1, z0], [x0, z0], false)
  // The house stands out a little over the water on the ends of its sills.
  for (const dz of [-half + 0.2, 0, half - 0.2]) b.box(x0 + 0.5, g - 0.12, z + dz, 1.2, 0.24, 0.26, 0x3e352d, null, 'wood')
  b.box(x0 + 0.05, g - 0.4, z, 0.22, 0.8, 2 * half, 0x3e352d, null, 'wood')
  // Gables to the river and the land, and a boarded roof.
  facade(b, [x0, z0], [x0, z1], (len) => {
    quad(b, [0, e, 0], [len, e, 0], [len / 2, e + rise, 0], [len / 2, e + rise, 0], board, 'wood', [[0, 0], [len, 0], [len / 2, rise], [len / 2, rise]])
  })
  facade(b, [x1, z1], [x1, z0], (len) => {
    quad(b, [0, e, 0], [len, e, 0], [len / 2, e + rise, 0], [len / 2, e + rise, 0], board, 'wood', [[0, 0], [len, 0], [len / 2, rise], [len / 2, rise]])
  })
  for (const s of both) {
    const zz = z + s * (half + 0.3)
    quad(b, [x0 - 0.3, e - 0.25, zz], [x1 + 0.3, e - 0.25, zz], [x1 + 0.3, e + rise + 0.05, z], [x0 - 0.3, e + rise + 0.05, z], tarred ? 0x3a322b : 0x6f6352, 'shingles', [[0, 0], [2 * half + 0.6, 0], [2 * half + 0.6, half + 0.3], [0, half + 0.3]])
  }
  b.box(x, e + rise + 0.06, z, 2 * half + 0.7, 0.12, 0.18, 0x3a322b, null, 'wood')
  // The wheel: two rims, spokes, the treads between them and the axle.
  const wy = g + 2.55
  for (const dz of [-0.55, 0.55]) {
    b.add(rim, x + 0.2, wy, z + dz, 1, 1, 1, 0x6b5643, null, 'wood')
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 4 + 0.2
      b.beam([x + 0.2 - cos(a) * 1.72, wy - sin(a) * 1.72, z + dz], [x + 0.2 + cos(a) * 1.72, wy + sin(a) * 1.72, z + dz], 0.1, 0.08, 0x5d4a38, 'wood')
    }
  }
  for (let k = 0; k < 18; k++) {
    const a = (k * 2 * PI) / 18
    b.box(x + 0.2 + cos(a) * 1.72, wy + sin(a) * 1.72, z, 0.12, 0.05, 1.2, 0x7a6450, [0, 0, a], 'wood')
  }
  b.cyl(x + 0.2, wy, z, 0.16, 0.16, 2.9, 0x5d4a38, 8, [PI / 2, 0, 0], 'wood')
  // The jib from the river gable, its strut, sheave and fall.
  const tip = [x0 - 4.2, e + 0.6, z]
  b.beam([x0 + 0.8, e + 0.45, z], tip, 0.24, 0.26, mix(tone.greyOak, 0x5d4a38, 0.4), 'wood')
  b.beam([x0 - 0.02, g + 2.4, z], [x0 - 2.5, e + 0.45, z], 0.18, 0.18, mix(tone.greyOak, 0x5d4a38, 0.4), 'wood')
  b.cyl(tip[0] + 0.12, tip[1] - 0.2, z, 0.17, 0.17, 0.1, 0x4a3a2c, 10, [PI / 2, 0, 0], 'wood')
  b.beam([x0 + 0.5, e + 0.3, z], [x + 0.2, wy + 0.1, z], 0.03, 0.03, 0x8a7a5c)
  const end = load ? g + 1.9 : g + 0.9
  b.beam([tip[0], tip[1] - 0.3, z], [tip[0], end, z], 0.03, 0.03, 0x8a7a5c)
  b.box(tip[0], end - 0.06, z, 0.07, 0.14, 0.05, tone.iron, null, 'metal')
  if (load) load(tip[0], end - 0.1, z)
  solid([wharfEdge, x1 + 0.05, z0 - 0.1, z1 + 0.1])
}

// A warehouse bay on the quay with its gable to the river: brick, rag or
// boarded below, a jettied upper floor framed and plastered or boarded,
// a loading door in the gable and a hoist beam with its pulley over it.
function store(b, z0, z1, kind, r) {
  const x0 = -251.4,
    x1 = -248.84,
    g = fall(x0),
    w = z1 - z0
  const up = g + 2.7,
    e = up + 2.3,
    J = kind === 'board' ? 0.3 : 0.45,
    pitch = 1.05,
    rise = (w / 2) * pitch
  const tar = 0x3e352d,
    lime = mix(tone.lime, tone.ochre, r() * 0.6)
  const below = kind === 'brick' ? ['brick', mix(tone.brick, tone.darkBrick, r())] : kind === 'rag' ? ['cobble', mix(tone.rag, 0xa89f8d, 0.4)] : ['wood', tar]
  const above = kind === 'frame' || kind === 'brick' ? ['plaster', lime] : ['wood', mix(tar, 0x6d6152, r() * 0.5)]
  facade(b, [x0, z0], [x0, z1], (len) => {
    const door = hole({ u: len * (0.42 + 0.16 * r()), y: g + 0.02, w: min(2.1, len - 1.2), h: 2.25, fill: 'gate', depth: 0.25, dress: below[0] === 'wood' ? tar : tone.dressing, skin: below[0] === 'wood' ? 'wood' : 'stone', leaf: mix(tone.oak, 0x4a3b2e, 0.5) })
    const holes = [door]
    pierced(b, len, up, holes, below[1], below[0], () => g + 0.1)
    for (const hl of holes) opening(b, hl)
    if (below[0] === 'wood') for (let y = g + 0.25; y < up; y += 0.22) b.box(len / 2, y, 0.01, len, 0.02, 0.02, 0x221d19, null, 'wood')
    // Jetty: bressumer and joist ends.
    b.box(len / 2, up + 0.02, J / 2 - 0.02, len + 0.04, 0.22, J + 0.22, mix(tone.oak, 0x4a3b2e, 0.3), null, 'wood')
    for (let u = 0.2; u < len; u += 0.42) b.box(u, up - 0.15, J / 2, 0.12, 0.12, J + 0.1, 0x4a3b2e, null, 'wood')
    b.local(0, 0, J, 0, () => {
      const loft = hole({ u: len / 2, y: up + 0.35, w: 1.1, h: 1.6, fill: 'dark', depth: 0.15, dress: tone.oak, skin: 'wood', sill: false })
      pierced(b, len, e, [loft], above[1], above[0], () => up + 0.4)
      opening(b, loft)
      // One leaf of the loft door stands open against the wall.
      b.box(loft.u0 - 0.5, up + 0.35 + 0.8, 0.06, 1.0, 1.6, 0.05, mix(tone.oak, 0x5a4a3a, 0.5), null, 'wood')
      if (above[0] === 'plaster') framing(b, 0, len, up + 0.12, e - 0.05, { holes: [loft], studs: 0.55 })
      else
        for (let y = up + 0.2; y < e; y += 0.21) {
          if (y > loft.y0 && y < loft.y1) {
            b.box(loft.u0 / 2, y, 0.012, loft.u0, 0.022, 0.02, 0x221d19, null, 'wood')
            b.box((loft.u1 + len) / 2, y, 0.012, len - loft.u1, 0.022, 0.02, 0x221d19, null, 'wood')
          } else b.box(len / 2, y, 0.012, len, 0.022, 0.02, 0x221d19, null, 'wood')
        }
      // The gable, its bargeboards, and the hoist beam out from under the apex.
      quad(b, [0, e, 0], [len, e, 0], [len / 2, e + rise, 0], [len / 2, e + rise, 0], above[1], above[0], [[0, e], [len, e], [len / 2, e + rise], [len / 2, e + rise]])
      for (const s of both) b.beam([len / 2 + s * (len / 2 + 0.28), e - 0.28, 0.28], [len / 2, e + rise + 0.05, 0.28], 0.24, 0.05, tone.oak, 'wood')
      const hy = e + rise - 0.75
      b.box(len / 2, hy, 0.55, 0.18, 0.2, 1.3, mix(tone.oak, 0x4a3b2e, 0.3), null, 'wood')
      b.cyl(len / 2, hy - 0.2, 1.08, 0.12, 0.12, 0.07, 0x4a3a2c, 8, [0, 0, PI / 2], 'wood')
      const hang = up + 0.6 + r() * 1.2
      b.beam([len / 2, hy - 0.3, 1.12], [len / 2, hang, 1.12], 0.025, 0.025, 0x8a7a5c)
      if (r() < 0.4) b.oval(len / 2, hang - 0.4, 1.12, 0.42, 0.75, 0.32, mix(malt, 0x7d6a50, r()))
      else b.box(len / 2, hang - 0.05, 1.12, 0.06, 0.12, 0.04, tone.iron, null, 'metal')
    })
    // The roof runs back from the gable to the house behind.
    const back = x0 - x1 - 0.05
    for (const s of both) {
      const eu = s < 0 ? -0.3 : len + 0.3
      quad(b, [eu, e - 0.28, J + 0.3], [eu, e - 0.28, back], [len / 2, e + rise + 0.02, back], [len / 2, e + rise + 0.02, J + 0.3], mix(tone.tile, tone.oldTile, r()), 'tiles', [[0, 0], [J + 0.35 - back, 0], [J + 0.35 - back, hypot(len / 2 + 0.3, rise + 0.3)], [0, hypot(len / 2 + 0.3, rise + 0.3)]])
    }
    b.box(len / 2, e + rise + 0.06, (J + 0.3 + back) / 2, 0.24, 0.14, J + 0.3 - back, mix(tone.oldTile, 0x8a6a5a, 0.3), null, 'tiles')
  })
  // Returns: the ground walls and the jettied upper walls at each end.
  for (const [p, q] of [
    [[x1, z0], [x0, z0]],
    [[x0, z1], [x1, z1]],
  ])
    facade(b, p, q, (len) => {
      plane(b, 0, g - 0.1, len, up, 0, below[1], below[0])
      plane(b, -(p[0] === x0 ? 0 : 0), up, len + J, e, 0, above[1], above[0])
      const k = p[0] === x0 ? 1 : 0
      quad(b, k ? [-J, e, 0] : [len, e, 0], k ? [len, e, 0] : [len + J, e, 0], k ? [len, e + rise, 0] : [len + J, e + rise, 0], k ? [-J, e + rise, 0] : [len, e + rise, 0], above[1], above[0], [[0, 0], [1, 0], [1, 1], [0, 1]])
    })
}

// The quay's dressing, wharf by wharf, from west to east.
function wharves(b, solid) {
  const r = rng(77031)
  // Broken Wharf, among the woodmongers: billets stacked by the cord and faggots.
  for (const [z, w] of [[-160, 2.6], [-156.6, 2.2], [-153.2, 2.6]]) billets(b, -257.2, fall(-257.2), z, w, 1.3 + 0.3 * r(), 1.3, r)
  faggots(b, -254.2, fall(-254.2), -159.5, 10, r)
  faggots(b, -254.2, fall(-254.2), -154.5, 7, r)
  billets(b, -257.4, fall(-257.4), -145.5, 3.2, 1.1, 1.4, r)
  postCrane(b, () => {}, -258.4, -149.5, 6.0, 5.0, (x, y, z) => b.box(x, y - 0.4, z, 0.7, 0.55, 1.2, 0x7d6347, null, 'wood'))
  // Queenhithe: meal and malt by the sack, the corn measures, salt.
  for (let i = 0; i < 7; i++) sack(b, -258.6 + (i % 2) * 0.5, quay + (i > 4 ? 0.42 : 0), -131 + floor(i / 2) * 0.48, i % 3 ? meal : malt, r(), i > 4 ? 0 : 0.1)
  for (const z of [-127.6, -126.9]) {
    b.cyl(-258.7, quay + 0.17, z, 0.3, 0.28, 0.34, 0x8a6a4a, 12, null, 'wood')
    b.cyl(-258.7, quay + 0.3, z, 0.31, 0.31, 0.05, tone.iron, 12, null, 'metal')
    b.cyl(-258.7, quay + 0.33, z, 0.27, 0.27, 0.02, z < -127 ? meal : malt, 12, null, 'base')
  }
  b.box(-258.35, quay + 0.36, -126.9, 0.04, 0.03, 0.75, 0x9a7a55, [0, 0.4, 0], 'wood')
  solid([-259.2, -257.9, -131.4, -126.5])
  postCrane(b, solid, -258.5, -124.2, 6.0, 4.8, (x, y, z) => sack(b, x, y - 0.55, z, malt))
  for (let i = 0; i < 5; i++) sack(b, -258.7 + (i % 2) * 0.48, quay + (i > 3 ? 0.42 : 0), -109.4 + floor(i / 2) * 0.5, saltBag, r())
  solid([-259.2, -257.9, -109.8, -107.6])
  // The Three Cranes in the Vintry: three timber cranes for wine, with tuns,
  // pipes and hogsheads standing by.
  const tun = (x, y, z) => cask(b, x - 0.75, y - 0.9, z, 0.5, 1.5, 0, 0x6e5038)
  postCrane(b, solid, -258.4, -96.5, 6.4, 5.0, tun)
  treadCrane(b, solid, -259.2, -86.5, tun)
  postCrane(b, solid, -258.4, -76.5, 6.4, 5.0)
  for (const [z, rr, len] of [[-93.2, 0.6, 1.6], [-91.7, 0.6, 1.6], [-81.6, 0.47, 1.3], [-80.5, 0.47, 1.3], [-79.4, 0.47, 1.3]]) cask(b, -258.4, quay, z, rr, len, PI / 2, mix(0x6e5038, 0x8a6a4a, r()))
  cask(b, -258.4, quay + 0.94, -81.05, 0.47, 1.3, PI / 2, 0x7a5a3c)
  for (const [x, z] of [[-258.8, -73.4], [-258.1, -73.4], [-258.45, -72.7]]) cask(b, x, quay, z, 0.33, 0.9, 0, 0x7a5a3c, false)
  cask(b, -258.45, quay + 0.9, -73.05, 0.33, 0.9, 0, 0x6e5038, false)
  solid([-259.3, -257.6, -94, -91])
  solid([-259.3, -257.6, -82.2, -78.8])
  solid([-259.3, -257.6, -73.9, -72.2])
  // The Steelyard of the Hanse: its crane, and wax, flax and hemp, pitch
  // and tar, stockfish, wainscot, iron and Rhenish wine.
  treadCrane(b, solid, -259.2, -43.6, (x, y, z) => bale(b, x, y - 0.9, z, 1.0, 0.85, 0.8, 0xa8956e), true)
  for (const [x, z] of [[-258.8, -49.2], [-258.0, -49.2], [-258.8, -48.4], [-258.0, -48.4]]) cask(b, x, quay, z, 0.3, 0.85, 0, 0x2c2622, false)
  cask(b, -258.4, quay + 0.85, -48.8, 0.3, 0.85, 0, 0x2c2622, false)
  b.box(-258.4, quay + 0.005, -47.6, 1.4, 0.01, 0.6, 0x1c1814, null, 'base')
  for (let i = 0; i < 6; i++) bale(b, -258.6 + (i % 2) * 0.9, quay + floor(i / 4) * 0.62, -52.3 + (floor(i / 2) % 2) * 1.0, 0.8, 0.6, 0.9, i % 2 ? 0xb9a77f : 0xa39272, 0)
  for (let i = 0; i < 6; i++) b.cyl(-258.6, quay + 0.07 + i * 0.13, -39.4, 0.34, 0.36, 0.12, mix(0xd2b56a, 0xb89850, i / 6), 12, null, 'base')
  for (let i = 0; i < 4; i++) b.cyl(-257.9, quay + 0.07 + i * 0.13, -39.4, 0.34, 0.36, 0.12, mix(0xd2b56a, 0xb89850, i / 4), 12, null, 'base')
  for (let i = 0; i < 6; i++) b.box(-258.5, quay + 0.08 + i * 0.13, -37.6, 0.9, 0.12, 0.7, mix(0xb8a582, 0x9a8a6a, (i % 3) / 3), [0, (i % 2) * 0.15, 0], 'cloth')
  for (const s of both) b.box(-258.5 + s * 0.3, quay + 0.42, -37.6, 0.03, 0.82, 0.72, 0x5d4a38, null, 'cloth')
  boards(b, -257.4, quay, -36.4, 3.0, 12, 0x9a7a55, PI / 2)
  for (let i = 0; i < 8; i++) b.box(-258.9 + (i % 4) * 0.07, quay + 0.04 + floor(i / 4) * 0.05, -35.5, 0.05, 0.05, 1.8, 0x3a3632, null, 'metal')
  for (const z of [-55.6, -54.6]) cask(b, -258.4, quay, z, 0.42, 1.05, PI / 2, 0x6e5038)
  solid([-259.3, -257.5, -56.2, -47.7])
  solid([-259.3, -257.2, -40, -34.5])
  // Fish Wharf by Fishmongers' Hall, above the bridge: creels and a tub.
  for (let i = 0; i < 6; i++) basket(b, -258.6 + (i % 2) * 0.62, quay, -26 + floor(i / 2) * 0.66, 0.28, 0.42, i % 3 ? 0x9aa0a0 : 0x7b8682)
  basket(b, -258.6, quay + 0.42, -25.3, 0.28, 0.42, null)
  b.cyl(-258.4, quay + 0.3, -16.5, 0.45, 0.4, 0.6, 0x6b5238, 12, null, 'wood')
  b.cyl(-258.4, quay + 0.58, -16.5, 0.42, 0.42, 0.02, 0x5c6d6a, 12, null, 'base')
  solid([-259.2, -257.6, -26.4, -23.4])
  solid([-258.9, -257.9, -17, -16])
  // Billingsgate: fish and oysters by the basket, salt, and sea-coal by the sack.
  for (let i = 0; i < 8; i++) basket(b, -258.7 + (i % 2) * 0.6, quay, 63 + floor(i / 2) * 0.62, i < 4 ? 0.28 : 0.36, i < 4 ? 0.42 : 0.26, i < 4 ? 0x9aa0a0 : 0x7e786c)
  for (let i = 0; i < 6; i++) sack(b, -258.6 + (i % 2) * 0.5, quay + (i > 3 ? 0.42 : 0), 86.2 + floor(i / 2) * 0.48, coal, r())
  for (let i = 0; i < 4; i++) sack(b, -258.6 + (i % 2) * 0.5, quay, 88.4 + floor(i / 2) * 0.48, saltBag, r())
  postCrane(b, solid, -258.4, 91.5, 6.2, 5.0, (x, y, z) => sack(b, x, y - 0.55, z, coal))
  solid([-259.2, -257.6, 62.6, 65.6])
  solid([-259.2, -257.6, 85.8, 89.6])
  // The Custom House quay: wool in sarplers, cloth in corded bales, and the
  // great beam for weighing them.
  treadCrane(b, solid, -259.2, 144)
  for (let i = 0; i < 6; i++) bale(b, -258.5 + (i % 2) * 1.05, quay + floor(i / 4) * 0.95, 149 + (floor(i / 2) % 2) * 1.3, 0.95, 0.9, 1.2, mix(wool, 0xb8a888, r()), 0)
  beam(b, -257.6, 156.5)
  for (let i = 0; i < 7; i++) bale(b, -258.6 + (i % 2) * 0.72, quay + floor(i / 4) * 0.55, 161 + (floor(i / 2) % 2) * 0.9, 0.65, 0.5, 0.8, mix(canvas, 0x9e927a, r()), 0.1 * (r() - 0.5))
  solid([-259.2, -256.8, 148.2, 151.8])
  solid([-259.2, -257.1, 160.4, 163])
  // Tower Dock: a crane and timber.
  postCrane(b, solid, -258.4, 221, 6.0, 4.8)
  for (let i = 0; i < 4; i++) b.box(-258.3 + i * 0.32, quay + 0.15 + (i % 2) * 0.02, 226, 0.3, 0.3, 4.2, mix(0x8a6a4a, 0x6d5a48, i / 4), [0, 0.02 * i, 0], 'wood')
  solid([-258.5, -257.2, 223.8, 228.2])
  // Mooring posts here and there along the quays.
  for (const z of [-138.2, -104.8, -69.6, -28.2, 16.3, 58.5, 97.5, 133.4, 181.6, 208.7])
    b.cyl(edge, quay + 0.45, z, 0.17, 0.2, 0.9, mix(tone.greyOak, 0x5d4a38, r() * 0.5), 8, null, 'wood')
}

// The great beam for weighing: a frame of two posts and a head, the iron
// beam hung from it, a board scale at each end on chains, and weights.
function beam(b, x, z) {
  const g = fall(x),
    h = 3.6
  const oak = mix(tone.oak, 0x4a3b2e, 0.3)
  for (const s of both) {
    b.box(x, g + h / 2, z + s * 1.6, 0.26, h, 0.26, oak, null, 'wood')
    b.beam([x, g + 0.1, z + s * 2.3], [x, g + 1.6, z + s * 1.62], 0.16, 0.16, oak, 'wood')
  }
  b.box(x, g + h, z, 0.3, 0.3, 3.7, oak, null, 'wood')
  b.box(x, g + h - 0.5, z, 0.06, 0.8, 0.05, tone.iron, null, 'metal')
  b.box(x, g + h - 0.95, z, 0.08, 0.12, 2.6, tone.iron, null, 'metal')
  b.box(x, g + h - 0.75, z, 0.03, 0.4, 0.03, tone.iron, null, 'metal')
  for (const s of both) {
    const pz = z + s * 1.25
    for (const d of [-0.4, 0.4]) b.beam([x + d, g + 0.75, pz + d * 0.5], [x, g + h - 0.95, pz], 0.02, 0.02, 0x4a4440, 'metal')
    b.box(x, g + 0.72, pz, 1.0, 0.06, 0.9, 0x7a6450, null, 'wood')
  }
  bale(b, x, g + 0.75, z - 1.25, 0.85, 0.7, 0.75, wool, 0)
  for (let i = 0; i < 3; i++) b.box(x, g + 0.79 + i * 0.1, z + 1.25, 0.32 - i * 0.06, 0.1, 0.26 - i * 0.05, 0x3a3632, null, 'metal')
  for (let i = 0; i < 5; i++) b.box(x + 1.0, g + 0.06 + floor(i / 3) * 0.12, z + 2.0 + (i % 3) * 0.3, 0.26, 0.12, 0.22, 0x3a3632, null, 'metal')
}

export function waterfront(b, solid) {
  magnus(b, solid)
  steelyard(b, solid)
  // Warehouses on the quay behind the Thames Street houses, in bays.
  for (const [z, Z] of [[-140, -123], [-111, -66.25], [-29, -8.8], [14, 22]]) {
    const r = rng(Math.round(z * 41) + 5)
    const n = Math.max(1, Math.round((Z - z) / 5.6))
    const kinds = ['brick', 'board', 'frame', 'rag']
    for (let i = 0; i < n; i++) store(b, z + ((Z - z) * i) / n, z + ((Z - z) * (i + 1)) / n, kinds[floor(r() * 4)], r)
    solid([-251.4 - 0.2, -251.4 + 2.5, z, Z])
  }
  wharves(b, solid)
  gate(b, solid, wharfEdge, -251.4, -140)
  gate(b, solid, wharfEdge, -241, 22.1)
  cart(b, solid, -255, -136, PI / 2)
  cart(b, solid, -255, -52, PI / 2)
  for (const [x,z,angle] of [[-253.1,-113.5,0],[-253.1,-21,-PI/2],[-253.1,6,-PI/2]]) {
    b.local(x, fall(x), z, angle, () => stall(b, Math.round(z * 83), angle === 0))
    const w = angle ? 0.79 : 1.63, d = angle ? 1.63 : 0.79
    solid([x-w,x+w,z-d,z+d])
  }
}
