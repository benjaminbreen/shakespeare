// A plot owns a facade, a section, and a roof. All dimensions are metres.
// Origin at the centre of the street wall. +Z points into the street.
// Use the same design random stream for near and distant silhouettes.
// Separate streams for joinery and shop goods keep a change of merchandise
// from moving the chimney or changing the upper-storey window pattern.
import { Matrix4 } from 'three'
import { rng } from '../motion.js'
import { tint } from '../players/geometry.js'
import { aleWindow, fish, garland, foldedWool } from './goods.js'
import { panel as print } from './house-cloth.js'
import { fabric } from './line-cloth.js'
import { glazing, paneUV, casement } from './glazing.js'
import { newTrades, windowPieces } from './trade-goods.js'
import { shopGlass } from './quarries.js'
import { plate } from './plate.js'
import { pitcher, turned } from './turnery.js'
import { scale, timber } from './craft.js'
import { facade } from './facade.js'
import { cover, opening, shelter, showing, stallBoard, tenancy, wainscot } from './shopfront.js'
import { windowGoods } from './window-goods.js'
import { stock } from '../things/stock.js'

const { min, max, abs, hypot, ceil, floor, round, sin, cos, PI } = Math
const sides = [-1, 1]
const choose = (r, a) => a[floor(r() * a.length)]
const soot = 0x211e1b,
  iron = 0x3d3834,
  brass = 0xd9a04d
// Wall finishes, as tints over the plaster swatch. Limewash runs from new
// white to an old cream; a wash coloured with yellow or red ochre is the
// commoner alternative, and a few fronts are grey with soot. See
// Surfaces.md for the basis.
const lime = [0xfff0d0, 0xf8e2c0, 0xeed6ae, 0xf6e8d2, 0xf7e0b8, 0xe2ccaa, 0xeed8b6, 0xfbf3e0]
const washes = [0xe9c98c, 0xdfb878, 0xe3c79a, 0xd9b39c, 0xcfa48c, 0xd6cdba, 0xc4baa6, 0xf0dcae]
const ochres = [0x95562e, 0xb17538, 0xbc874b, 0xbc5945, 0x9e4332]
// Paint for doors, shutters and stall boards: red ochre and Spanish brown
// first, bare or tarred oak, and now and then a dull green. Dyed cloth on
// a counter keeps the dyers' wider range.
const colours = [0x8c3b28, 0x7a3a26, 0x9a4630, 0x6b5136, 0x54402e, 0x80603c, 0x45503c, 0x3f342b, 0x8f4a33]
const dyes = [0x196363, 0x38745a, 0x9c4030, 0x9e4528, 0xaf382c, 0x36624c, 0x286581]
// Oiled or painted brown for the rich fronts, which keep their colour.
// Every other frame takes the shared palette in craft.js (timber).
const oaks = [0x68422c, 0x81583b, 0x634735, 0x705342, 0x594030, 0x976545, 0x694732]
const ivories = [0xffeec6, 0xeec484, 0xe4b47c, 0xe5c48d, 0xeacd98]
// Tints over the tile swatch. A London roof of plain clay tiles was laid
// and patched over generations. The roof shader (craft.js, weatherRoof)
// reads the tint as the roof's age: the two lightest are new and orange,
// the next ten have weathered to red-brown, four are black with sea-coal
// smoke, two are the purple-brown of over-burnt tiles, and the three with
// more green than red have gone to moss and lichen. One draw picks a tint,
// so the length of the list changes no other choice a house makes.
const tile = [
  0xfff2e6, 0xffeedd,
  0xf0dccb, 0xead6c6, 0xe6d2c0, 0xf2d9c4,
  0xd2c0b0, 0xccb9aa, 0xc6b5a8, 0xd0bcae, 0xc9b8a6, 0xbfae9f,
  0xb3a79c, 0xab9f95, 0xaea297, 0xa59a90,
  0xbba9a8, 0xb09f9f,
  0xb0b89a, 0xa3ad8c, 0x9aa684,
]
const glass = [0xdde2d4, 0xc8cfc3, 0xd5dacb, 0xe2e3d3, 0xc2c9bd]
const pitch = (r, low, high) => low + r() * (high - low)
const span = (a, b, t) => a + (b - a) * t
// A fixed draw for one window or one patch of a house, the same on its near
// and far versions and independent of the design's random sequence.
const hash = (seed, k) => {
  const v = sin(seed * 0.0137 + k * 78.233) * 43758.5453
  return v - floor(v)
}
// Whether a light of a poorer house is left unglazed.
const bare = (m, k, chance) => m.poor && hash(m.seed, k) < chance

export function design(o) {
  const seed = o.seed | 0
  const r = rng(seed ^ 0x2c1b3c6d)
  // Mix once per address, including for consecutive integer street numbers.
  for (let i = 0; i < 4; i++) r()
  const { width: w, depth: d, district, levels: n } = o
  const city = district === 'city',
    farm = district === 'village'
  const fine = o.trade === 'goldsmith' || o.room === 'mercer' || (!farm && r() < (city ? 0.26 : 0.15))
  const frontGable = city ? r() < 0.71 : farm ? r() < 0.29 : r() < 0.51
  const twins = frontGable && w > 6.8 && r() < (city ? 0.62 : 0.27)
  const thatch = farm && r() < 0.57 && n <= 2
  const jet = n > 1 && (!farm || r() < 0.22) ? pitch(r, 0.254, 0.53) : 0
  const wash = choose(r, r() < (city ? 0.34 : 0.26) ? washes : lime)
  // One draw each for the timber and its shade, as before, so the rest of
  // the design keeps its sequence. Waterside houses are tarred more often.
  const place = o.waterside ? 'water' : city ? 'city' : 'country'
  const wood = fine ? { kind: 'oiled', colour: choose(r, oaks) } : timber(r(), place, wash),
    frame = wood.colour,
    stain = choose(r, colours)
  const shade = r()
  const oak = tint(frame, wood.kind === 'limed' ? 0.97 + shade * 0.05 : wood.kind === 'oiled' ? 0.68 + shade * 0.34 : 0.84 + shade * 0.2)
  // Poorer houses: some lights have a lath lattice or shutter, no glass.
  const poor = !fine && hash(seed, 0.5) < (city ? 0.22 : district === 'edge' ? 0.55 : 0.45)
  const mould = fine ? choose(r, ivories) : choose(r, ochres)
  const stack = fine && r() < 0.55 ? 'pair' : r() < 0.3 && !farm ? 'diagonal' : 'plain'
  const roof = thatch ? 'straw' : r() < 0.12 && !city ? 'shingles' : 'tiles'
  const roofTint = thatch ? choose(r, [0xffe5aa, 0xefdfbf, 0xe5c488, 0xe9c990]) : choose(r, tile)
  const finish = r()
  const studs = fine
    ? 'close'
    : finish < 0.31
      ? 'braced'
      : finish < 0.64
        ? 'square'
        : finish < 0.86
          ? 'close'
          : 'render'
  const base = choose(r, farm ? ['brick', 'stone', 'stone'] : ['brick', 'brick', 'stone'])
  const per = []
  let y = 0,
    z = 0
  const bays = w > 7.1 && r() < 0.48 ? 3 : w > 5.1 || r() < 0.6 ? 2 : 1
  const richWindow = !farm && (fine || r() < 0.35)
  for (let j = 0; j < n; j++) {
    const h = j === 0 ? 3.05 : pitch(r, 2.42, 2.86)
    const over = j === 0 ? 0 : j === 1 ? jet : jet && r() < 0.64 ? jet * 0.62 : 0
    z += over
    const openings = j === 1 && richWindow && w <= 7.2 ? 1 : bays
    const bay = w / openings
    const wLight = min(bay * (richWindow ? 0.82 : farm ? 0.52 : 0.71), richWindow ? 4.86 : 2.72)
    const oriel = j > 0 && richWindow && (j === 1 || r() < 0.48) ? floor(r() * openings) : -1
    const panes = max(2, round(wLight / (fine ? 0.38 : 0.47)))
    per.push({ y, h, z, over, openings, bay, wLight, oriel, panes })
    y += h
  }
  const spanRoof = frontGable ? w / (twins ? 2 : 1) : d + z
  const rise = min(farm ? 3.95 : 4.47, spanRoof * pitch(r, thatch ? 0.52 : 0.395, thatch ? 0.615 : 0.58))
  const dormer = !frontGable && !thatch && r() < 0.64 && rise > 2.35 && d >= 6.2
  const chimney =
    !o.room && farm && n === 1 && r() < 0.2
      ? null
      : [
          (r() < 0.5 ? -1 : 1) * w * (twins ? 0.249 : pitch(r, 0.07, 0.26)),
          y + rise + pitch(r, 0.55, 1.42),
          -d * (dormer ? 0.56 : pitch(r, 0.39, 0.76)),
        ]
  if (o.rearStack && chimney) {
    chimney[0] = 0
    chimney[2] = -d + 0.95
  }
  return {
    seed,
    w,
    d,
    n,
    fine,
    city,
    farm,
    base,
    thatch,
    frontGable,
    twins,
    roof,
    roofTint,
    jetty: z,
    wash,
    oak,
    frame,
    timber: wood.kind,
    poor,
    glazing: glazing(seed, fine, poor),
    stain,
    mould,
    studs,
    stack,
    per,
    eave: y,
    ridge: y + rise,
    chimney,
    dormer,
    near: o.quality !== 'far',
    room: o.room,
    entry: o.entry,
    trade: o.trade || '',
    shopFront: o.shopFront,
    closed: o.closed,
    ledge: o.ledge,
    name: o.name,
    // Which flanks stand clear of a neighbour: [left, right], or undefined.
    open: o.open,
    windows: [],
  }
}

const uvFor = (type, w, h) =>
  type === 'brick' ? [w / 2.24, h / 1.39] : type === 'stone' ? [w / scale.stone[0], h / scale.stone[1]] : [w / 3.7, h / 3.12]
const inset = [0.64, 0.7, 0.82, 0.68]

function light(b, m, x, y, z, w, h, n, c, project = 0, kind = 'glass', ground = false) {
  const { line, plane, rect } = facade(b)
  const { oak, stain, mould, fine, near } = m
  const lattice = kind === 'lattice'
  if (lattice) c = 0xd3cab8
  const l = x - w / 2,
    r = x + w / 2,
    top = y + h,
    face = z + project
  const trim = fine && project ? stain : oak
  const transom = y + h * m.glazing.rail
  const leftCut = project ? min(w * 0.19, project * 0.955) : 0
  const left = l + leftCut,
    right = r - leftCut
  const core = project ? max(2, n - 2) : n
  const offset = ground && m.room ? -0.074 : 0.052
  const paneZ = face + offset
  if (ground && (m.room === 'paulshead' || m.room === 'greyhound')) {
    // Look through the lead to the street. Two diamonds fit between
    // each pair of mullions. Thin iron bars support the lower lights.
    if (!b.accents.quarries) b.material('quarries', shopGlass())
    plane(left, right, y, top, paneZ, 0xffffff, 'quarries', [core / 2, h / 1.11])
    for (const t of [0.29, 0.68]) {
      const bar = span(y, transom, t)
      rect(x, bar, paneZ - 0.014, right - left, 0.012, 0.014, iron, 'metal')
      for (let j = 0; j < core; j++) {
        const u = span(left, right, (j + 0.5) / core)
        rect(u, bar, paneZ - 0.016, 0.009, 0.023, 0.019, 0xbd8856, 'metal')
      }
    }
  } else
    plane(left, right, y, top, paneZ, c, kind,
      lattice ? [(right - left) / 0.62, h / 0.62] : paneUV(m.glazing, right - left, h, core), [0.69, 0.82, 0.95, 0.78])
  // Keep the lit windows of the ground and first floors, so their light
  // can be laid on the street outside: where the pane meets the ground
  // plan, which way is out, the width, and the floor.
  if (near && kind === 'glow' && y < 5) {
    const e = b.frame.elements
    b.lit = b.lit || []
    b.lit.push([e[0] * x + e[8] * face + e[12], e[2] * x + e[10] * face + e[14], e[8], e[10], right - left, y > 2 ? 1 : 0])
  }
  if (!near && !ground) {
    plane(l - 0.055, r + 0.055, y - 0.055, top + 0.055, paneZ - 0.019, oak)
    if (n >= 3) line(x, y, x, top, paneZ + 0.011, 0.07, trim)
    if (h > 1) line(l, transom, r, transom, paneZ + 0.01, 0.05, trim)
    return
  }
  if (project) {
    const crown = top + 0.196
    for (const dir of sides) {
      const a = dir === -1 ? l : r,
        X = dir === -1 ? left : right
      const way = [
        [a, z + 0.029],
        [X, paneZ],
      ]
      b.wall(
        ...way,
        y,
        top,
        tint(c, 0.87),
        kind,
        [0.66, 0.8, 0.96, 0.72],
        paneUV(m.glazing, hypot(leftCut, project), h, 2),
      )
      b.bar(...way, transom, 0.054, 0.074, trim)
      b.post([a, z + 0.042], y - 0.061, top + 0.07, 0.115, trim)
      b.post([X, paneZ], y - 0.061, top + 0.07, 0.094, trim)
      b.face(
        [a, top + 0.08, z - 0.036],
        [X, top + 0.08, paneZ + 0.059],
        [X, crown, z - 0.006],
        [a, crown, z - 0.006],
        0x736c5a,
      )
      b.beam([X, y - 0.12, paneZ], [X, y - 0.42, z - 0.009], 0.11, 0.109, oak)
      for (const k of [y - 0.068, top + 0.072]) b.bar(...way, k, 0.14, 0.167, trim)
      const middle = mix2(a, z, X, paneZ, 0.6)
      b.post(middle, y - 0.065, top + 0.05, 0.052, oak)
    }
    b.face(
      [left, top + 0.089, paneZ + 0.124],
      [right, top + 0.089, paneZ + 0.124],
      [right, crown + 0.013, z],
      [left, crown + 0.013, z],
      0x716d64,
      'metal',
    )
    b.face([l, y - 0.11, z], [r, y - 0.11, z], [right, y - 0.11, paneZ], [left, y - 0.11, paneZ], oak)
    rect(x, y - 0.104, paneZ, right - left + 0.21, 0.049, 0.21, mould)
    rect(x, top + 0.116, paneZ, right - left + 0.2, 0.053, 0.208, mould)
  }
  const lip = ground && m.room ? 0.279 : 0.157
  const thick = ground && m.room ? 0.211 : 0.117
  const zMid = ground && m.room ? -0.061 : paneZ
  for (const X of [left, right]) if (!project) rect(X, (top + y) / 2, zMid, 0.099, h + 0.16, thick, trim)
  for (const Y of [y - 0.026, top + 0.033]) rect(x, Y, zMid + 0.016, right - left + 0.207, 0.121, lip, trim)
  if (ground && m.room) {
    for (const Y of [y - 0.073, top + 0.079]) rect(x, Y, -0.039, w + 0.275, 0.045, 0.371, tint(m.frame, 1.35))
  }
  for (let j = 1; j < core; j++) {
    const X = span(left, right, j / core)
    rect(X, (top + y) / 2, paneZ + 0.012, core > 5 ? 0.042 : 0.057, h, 0.082, trim)
    if (fine) line(X - 0.01, y, X - 0.01, top, paneZ + 0.056, 0.009, mould)
  }
  if (h > 1.05 && !m.farm) {
    rect(x, transom, paneZ + 0.018, right - left, 0.066, 0.106, trim)
    if (!lattice && !ground) casement(m.glazing, left, y, paneZ, right - left, h, core, project, (a, u, v, d, col, uv) =>
      b.face(a, u, v, d, col, uv ? kind : 'wood', uv))
  }
  if (fine || project)
    line(left - 0.075, y - 0.031, right + 0.075, y - 0.031, zMid + 0.023 + lip / 2, 0.019, mould)
}
function mix2(x, z, X, Z, t) {
  return [span(x, X, t), span(z, Z, t)]
}

function shutter(b, m, x, y, w, h, direction) {
  const { rect, line } = facade(b)
  const stain = m.stain
  rect(x, y + h * 0.5, 0.072, w, h, 0.055, stain)
  for (let i = 1; i < 4; i++)
    line(x - w / 2 + (i * w) / 4, y, x - w / 2 + (i * w) / 4, y + h, 0.102, 0.011, tint(stain, 0.52))
  for (const k of [0.191, 0.82]) rect(x, y + h * k, 0.118, w + 0.012, 0.074, 0.033, iron, 'metal')
  line(
    x - w * direction * 0.46,
    y + h * 0.22,
    x + w * direction * 0.46,
    y + h * 0.8,
    0.103,
    0.054,
    tint(stain, 1.39),
  )
}

// A turned iron ring hanging from a staple on a round back plate, the usual
// handle of a street door. Its foot rests a little off the boards. z is the
// face of the plate under it.
function ringHandle(b, x, y, z) {
  b.cyl(x, y, z + 0.002, 0.044, 0.05, 0.012, iron, 12, [PI / 2, 0, 0], 'metal')
  b.cyl(x, y, z + 0.018, 0.012, 0.016, 0.028, iron, 8, [PI / 2, 0, 0], 'metal')
  const n = 14, drop = 0.063
  const at = (i, rad) => {
    const a = (i / n) * 2 * PI, down = drop * (1 - cos(a))
    return [x + rad * sin(a), y - drop + rad * cos(a), z + 0.03 - down * 0.09]
  }
  for (let i = 0; i < n; i++)
    b.face(at(i, drop + 0.009), at(i + 1, drop + 0.009), at(i + 1, drop - 0.009), at(i, drop - 0.009),
      i < 3 || i >= n - 3 ? 0xa89e94 : 0x8a8078, 'metal')
}

function entrance(b, m, x, width, open) {
  const { rect, plane, line } = facade(b)
  const { oak, mould, frame, stain } = m
  const h = open ? 2.32 : m.entry?.doorHeight ?? 2.118,
    half = width / 2
  const len = width + 0.376
  if (!open && !m.entry) {
    if (!m.near) {
      plane(x - half, x + half, 0, h, 0.074, oak)
      line(x - half, h, x + half, h, 0.081, 0.14, stain)
      return
    }
    rect(x, h * 0.5, 0.038, width, h, 0.069, stain)
    const count = Math.round(width / 0.169)
    for (let k = 1; k < count; k++)
      line(
        x - half + (k * width) / count,
        0.01,
        x - half + (k * width) / count,
        h,
        0.074,
        0.011,
        tint(stain, 0.57),
      )
    for (const y of [0.24, 1.71]) {
      rect(x - 0.178, y, 0.09, width * 0.65, 0.064, 0.027, iron, 'metal')
      const X = x - 0.19 + width * 0.325
      b.face(
        [X - 0.07, y, 0.109],
        [X, y - 0.046, 0.109],
        [X + 0.106, y, 0.109],
        [X, y + 0.046, 0.109],
        iron,
        'metal',
      )
    }
    rect(x + width * 0.286, 1.025, 0.096, 0.085, 0.19, 0.044, iron, 'metal')
    ringHandle(b, x + width * 0.286, 1.075, 0.12)
  }
  for (const s of sides) {
    const a = x + s * (half + 0.075)
    rect(a, h / 2, -0.022, 0.149, h + 0.14, 0.311, oak)
    rect(a + s * 0.021, 0.169, -0.021, 0.19, 0.322, 0.355, tint(frame, 1.22))
    rect(a + s * 0.037, h - 0.054, -0.021, 0.222, 0.165, 0.329, frame)
    line(a + 0.041 * s, 0.328, a + 0.041 * s, h - 0.139, 0.137, 0.018, open ? mould : frame)
  }
  if (open) {
    // The arch above the lintel sits entirely outside the passage.
    for (const s of sides) {
      const L = x + s * half
      const q = (t) => [x + s * half * (1 - t), h + 0.015 + 0.27 * (1 - (1 - t) ** 4), 0.108]
      for (let j = 0; j < 9; j++) {
        const a = q(j / 9),
          c = q((j + 1) / 9)
        b.face(a, c, [c[0], h + 0.351, c[2]], [a[0], h + 0.351, a[2]], stain)
        line(a[0], a[1], c[0], c[1], 0.117, 0.029, mould)
      }
      const X = L - s * 0.092
      b.face(
        [X - 0.075, h + 0.231, 0.124],
        [X, h + 0.154, 0.124],
        [X + 0.075, h + 0.231, 0.124],
        [X, h + 0.308, 0.124],
        mould,
      )
    }
    plane(x - half, x + half, h, h + 0.35, -0.097, 0xf9e5c3, 'glow', paneUV(m.glazing, width, 0.35))
    for (let j = -2; j <= 2; j++) rect(x + (j * width) / 5, h + 0.175, -0.097, 0.039, 0.338, 0.06, oak)
  } else if (m.city) {
    rect(x, h + 0.212, 0.023, width, 0.34, 0.07, oak)
    plane(
      x - half + 0.04,
      x + half - 0.04,
      h + 0.068,
      h + 0.36,
      0.061,
      0xd8dacb,
      'glass',
      paneUV(m.glazing, width, 0.292),
    )
    for (let j = -1; j <= 1; j++) rect(x + (j * width) / 4, h + 0.219, 0.083, 0.044, 0.29, 0.061, oak)
  }
  const Y = h + (open ? 0.397 : m.city ? 0.43 : 0.071)
  rect(x, Y, -0.021, len, 0.15, 0.346, oak)
  rect(x, Y + 0.091, 0.104, len + 0.164, 0.061, 0.215, m.fine ? mould : frame)
  if (open || m.city) rect(x, h + 0.028, -0.022, len - 0.069, 0.056, 0.31, frame)
}

const shopJar = [[0, 0.076, 0.36], [0.09, 0.086], [0.28, 0.097], [0.79, 0.098],
  [0.87, 0.094, 1.22], [0.969, 0.082, 0.42], [1, 0.083]]

// One window of a shop, from l to h, with its goods.
function shopWindow(b, m, r, l, h, seed) {
  const p = m.tenant
  opening(b, m, p, l, h)
  stallBoard(b, m, p, l, h)
  goods(b, { ...m, seed }, r, ...showing(p, l, h))
  // A house with a ledge over its window has its roof from entries.js.
  if (m.entry && !m.entry.shutter && l === m.entry.start) return
  cover(b, p.cover, { x: (l + h) / 2, w: h - l + 0.24, ...shelter(p), seed, wealth: p.wealth, slope: p.slope, tone: p.tone, colour: p.wood, oak: m.oak })
}
export function goods(b, m, r, l, h, posts = []) {
  const { plane, rect } = facade(b)
  const { low, high, lip, rail, shelf } = m.tenant
  const w = h - l, x = (l + h) / 2
  if (windowGoods(b, { trade: m.trade, name: m.entry?.name ?? m.name, seed: m.seed, wealth: m.tenant.wealth },
    { l: l + 0.05, h: h - 0.05, low: low + 0.011, high, lip, back: -0.4, rail, shelf: shelf && shelf - 0.017, posts })) return
  const cloth = m.trade === 'mercer' || (r() < 0.48 && !newTrades.includes(m.trade))
  const skin = cloth ? 'cloth' : 'wood'
  const mercer = ['mercer', 'weaver', 'cloth'].includes(m.trade)
  const baker = m.trade === 'bakehouse'
  const type = mercer ? 0 : baker ? 2 : ['potter', 'grocer'].includes(m.trade) ? 1 : floor(r() * 3)
  if (m.trade === 'fish') {
    // Smoked fish hang by the tail above the wet slab.
    b.bar([l, -0.214], [h, -0.214], 2.187, 0.047, 0.043, m.frame)
    for (let j = 0, count = min(7, floor(w / 0.267)); j < count; j++) {
      const u = span(l, h, (j + 0.5) / count)
      const y = 1.77 + 0.061 * sin(j * 2.499)
      b.rod([u, 2.209, -0.212], [u, y + 0.161, -0.212], 0.006, 0xc09153, 4)
      const scale = (j % 3) * 0.069 + 0.927
      b.local(u, y, -0.212, 0.168 * sin(j * 0.72), () => {
        b.frame.multiply(new Matrix4().makeRotationX(PI / 2))
        b.frame.scale({ x: 1, y: 1, z: scale })
        stock(b, 'smoked', () => fish(b, true))
      })
    }
    const n = max(1, floor(w / 0.24))
    rect(x, low + 0.055, 0.19, w, 0.046, 0.655, 0x97867a, 'stone')
    for (let i = 0; i < n; i++)
      b.local(span(l, h, (i + 0.5) / n), low + 0.12, 0.19, (i % 2 ? PI : 0) + 0.12 * sin(i), () => stock(b, 'fish', () => fish(b)))
    return
  }
  if (m.trade === 'stationer') {
    // A ballad pinned to the upright in the open bay.
    const u = r() > 0.5 ? l + 0.211 : h - 0.211
    print(b, 5, [[u - 0.153, 2.229, 0.037], [u + 0.153, 2.229, 0.037],
      [u + 0.164, 1.752, 0.095], [u - 0.142, 1.752, 0.095]])
    rect(u, 2.246, 0.009, 0.344, 0.055, 0.1, m.oak)
    rect(u, 2.21, 0.051, 0.017, 0.016, 0.024, brass, 'metal')
    const covers = [0x893a30, 0x563827, 0x94643b, 0x354946, 0x63503e, 0xc9923e]
    const n = Math.max(3, Math.floor(w / 0.3))
    rect(x, low + 0.024, 0.21, w, 0.016, 0.6, 0x783432, 'cloth')
    for (let j = 1; j < 4; j++) {
      const y = low + 0.298 * j
      rect(x, y, -0.23, w, 0.034, 0.34, m.oak)
      for (let i = 0; i < n; i++) {
        const k = span(l + 0.04, h - 0.04, (i + 0.5) / n)
        if (r() < 0.2) continue
        const height = 0.12 + r() * 0.14
        const c = choose(r, covers)
        const books = 2 + ((j + i) % 3)
        const width = ((w - 0.08) / n - 0.011) / books
        for (let l = 0; l < books; l++) {
          const u = k + (l - (books - 1) / 2) * width
          const top = y + 0.018 + min(0.249, height * (1 - 0.12 * sin(l * 4.392)))
          const start = y + 0.018, dx = width / 2 - 0.002
          const ink = l ? covers[(i + j + 2 * l) % covers.length] : c
          rect(u, (start + top) / 2, -0.21, 2 * dx, top - start, 0.25, ink, 'base')
          if ((i + j + l) % 3) {
            for (const t of [0.18, 0.717, 0.817]) {
              const v = span(start, top, t)
              plane(u - dx, u + dx, v, v + 0.006, -0.082, 0xe4b355, 'base')
            }
          } else {
            plane(u - dx + 0.006, u + dx - 0.006, start + 0.008, top - 0.008, -0.082, 0xf0d49f, 'base')
          }
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const k = span(l + 0.02, h - 0.02, (i + 0.5) / n),
        high = 1 + floor(r() * 4)
      for (let j = 0; j < high; j++) {
        const u = k + 0.026 * sin(i + j),
          y = low + 0.06 + j * 0.053
        rect(u, y, 0.24, 0.21, 0.046, 0.302, 0xffecb7, 'base')
        rect(u, y + 0.024, 0.24, 0.222, 0.009, 0.316, choose(r, covers), 'base')
        rect(u - 0.09, y, 0.24, 0.017, 0.06, 0.3, 0xc98640, 'base')
      }
    }
    return
  }
  if (newTrades.includes(m.trade)) windowPieces(b, m, l, h, low)
  else if (m.trade === 'goldsmith') {
    plane(l + 0.02, h - 0.02, low, high, -0.411, 0x531e22, 'cloth')
    rect(x, low + 0.044, 0.236, w, 0.024, 0.566, 0x63222a, 'cloth')
    for (let band = 0; band < 2; band++) {
      const n = floor(w / 0.46),
        y = low + (band ? 0.562 : 0.059),
        z = band ? -0.155 : 0.194
      if (band) rect(x, y - 0.033, z, w, 0.066, 0.435, 0x9d5a2f)
      for (let i = 0; i < n; i++) {
        const u = span(l, h, (i + 0.5) / n)
        const metal = (i + band) % 3 === 0 ? 0xe0ab5a : 0xe2e6e0
        const kind = (i + band + (m.seed & 3)) % 4
        plate(b, u, y, z, 0.88 + r() * 0.19, metal, kind)
      }
    }
  } else if (type === 0) {
    const count = max(2, floor(w / 0.67))
    rect(x, 1.448, -0.205, w, 0.066, 0.374, m.frame)
    for (let i = 0; i < count; i++) {
      const X = span(l, h, (i + 0.5) / count),
        y = low + 0.077
      const n = 1 + floor(r() * 4)
      for (let k = 0; k < n; k++)
        foldedWool(b,
          X + 0.041 * sin(k),
          y + 0.101 * k,
          r() * 0.183 - 0.139,
          (w / count) * 0.82,
          0.098,
          0.3,
          choose(r, [...ochres, ...dyes, ...ivories]),
        )
      if (i % 2 === 1) {
        const tint = choose(r, [...dyes, ...ivories]),
          width = 0.29
        const u = X - width,
          v = X + width
        b.face(
          [u, low + 0.046, 0.11],
          [v, low + 0.046, 0.11],
          [v, low + 0.046, 0.58],
          [u, low + 0.046, 0.58],
          tint,
          'cloth',
        )
        const hem = (t, f) => [span(u, v, t), low + 0.046 - f * 0.514,
          0.58 + f * (0.052 + 0.027 * sin(t * PI * 5))]
        for (let j = 0; j < 8; j++) {
          const a = j / 8, c = (j + 1) / 8
          for (const [top, end] of [[0, 0.32], [0.32, 0.68], [0.68, 0.717], [0.717, 0.813], [0.813, 0.876], [0.876, 1]])
            fabric(b, [hem(a, top), hem(c, top), hem(c, end), hem(a, end)],
              top === 0.68 || top === 0.813 ? 0xeacd84 : tint, a, c, top * 0.123, end * 0.123)
        }
        // A roll on the shelf behind the folded samples.
        b.cyl(X, 1.808, -0.141, 0.096, 0.096, 0.648, tint, 8, null, 'cloth')
        b.cyl(X, 2.131, -0.141, 0.031, 0.031, 0.066, m.frame, 6, null, 'wood')
        for (const y of [1.609, 2.014]) b.cyl(X, y, -0.141, 0.098, 0.098, 0.017, 0xdeb364, 8, null, 'cloth')
      } else {
        for (const k of sides) {
          const dy = k === 1 ? 0.487 : 0.339
          const at = X + k * min(0.108, w * 0.132 / count)
          b.cyl(at, 1.486 + dy / 2, -0.17, 0.071, 0.071, dy, k === 1 ? 0xa73425 : 0xe3b24d, 8, null, 'cloth')
          for (const h of [1.501, 1.486 + dy]) b.cyl(at, h, -0.17, 0.084, 0.084, 0.023, m.frame, 8, null, 'wood')
        }
      }
    }
  } else if (type === 1) {
    if (m.trade === 'grocer') {
      for (const side of sides) garland(b, x + side * w * 0.327, 2.305, 0.066, m.seed + side)
    }
    if (m.trade === 'potter') {
      const n = min(6, floor(w / 0.39))
      for (let j = 0; j < n; j++) {
        const u = span(l, h, (j + 0.5) / n)
        for (const [d, radius, c] of [[-0.206, 0.161, 0xb34b2c], [-0.194, 0.144, 0xe7be86], [-0.183, 0.103, 0x387673]])
          b.cyl(u, 2.047, d, radius, radius, 0.013, c, 14, [PI / 2, 0, 0])
      }
      rect(x, 1.875, -0.207, w, 0.031, 0.264, m.frame)
    }
    rect(x, 1.502, -0.174, w, 0.038, 0.373, m.frame)
    const count = min(8, floor(w / 0.317))
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < count; i++) {
        const X = l + ((i + 0.5) * w) / count,
          Y = low + 0.041 + j * 0.491
        const c = choose(r, [0xae6a46, 0x8b6227, 0x665731, 0xdba864, 0xad7a54])
        const H = pitch(r, 0.143, 0.243)
        if (m.trade === 'potter' && (i + j) % 3) {
          pitcher(b, X, Y, -0.13, (H + 0.041) / 0.257, [0x61733c, 0xc48941, c][(i + 2 * j) % 3], true)
        } else {
          turned(b, X, Y, -0.13, shopJar, c, 'glaze', 8, 1, H)
          b.cyl(X, Y + H, -0.13, 0.106, 0.104, 0.023, 0xaf8c55, 7)
          rect(X, Y + H * 0.56, -0.036, 0.076, 0.053, 0.009, 0xe5c896, 'base')
        }
      }
  } else {
    const count = max(1, min(9, floor(w / 0.364)))
    rect(x, 1.546, -0.162, w, 0.059, 0.435, m.frame)
    for (let i = 0; i < count; i++) {
      const X = span(l, h, (i + 0.5) / count)
      for (let j = 0; j < 3; j++) {
        const Y = j === 2 ? 1.652 : low + 0.122
        const z = j === 2 ? -0.14 : 0.043 + 0.262 * j
        b.ball(X, Y, z, 0.328, 0.193, 0.243, choose(r, [0x84583a, 0x9c7650, 0xa1855c, 0x6b4630]),
          [0, 0.183 * sin(i), 0], 12)
        for (const k of [-1, 0, 1])
          b.oval(X + 0.062 * k, Y + 0.091 - 0.009 * abs(k), z, 0.024, 0.015, 0.127, 0xcdb084, [0, 0.228, 0])
      }
    }
    for (const side of sides) garland(b, x + side * w * 0.342, 2.304, 0.04, m.seed + side)
  }
}

// Where the door and windows of a ground front go. A shop with the width for
// it has its door between two windows: Ralph Treswell drew nearly all the
// shops at the west end of Cheapside so in 1585. The windows are seldom equal
// here, since most of these houses are narrower than his.
function layout(m, doorWidth, side, inset, shop) {
  const { w, seed } = m, edge = 0.363, gap = 0.327
  const spare = w - 2 * (edge + gap) - doorWidth
  let doorX = side * (w / 2 - doorWidth / 2 - inset), second = null
  if (shop && spare > 2.95 && hash(seed, 77) < (m.city ? 0.72 : 0.4)) {
    const small = min(spare * 0.49, 1.15 + hash(seed, 78) * 0.95)
    doorX = side * (w / 2 - edge - small - gap - doorWidth / 2)
    second = side > 0 ? [w / 2 - edge - small, w / 2 - edge] : [edge - w / 2, edge + small - w / 2]
  }
  const start = side > 0 ? -w / 2 + edge : doorX + doorWidth / 2 + gap
  const end = side > 0 ? doorX - doorWidth / 2 - gap : w / 2 - edge
  return { doorX, start, end, second }
}
// The narrowest front that leaves room for a window beside the door.
const roomy = (m) => m.w - max(1.13, min(1.34, m.w * 0.215)) - 2 * 0.69 > 0.7
// Whether the house keeps a shop. A street that has already settled it says
// so in shopFront. Both kinds of front below must give the same answer.
const keepsShop = (m, r) => (m.shopFront ?? (
  !m.farm && !!m.trade && m.trade !== 'house' && m.trade !== 'inn' &&
  (m.trade === 'goldsmith' || m.trade === 'stationer' || r() < (m.city ? 0.74 : 0.387)))) && roomy(m)
const tenant = (m) => tenancy({ seed: m.seed, trade: m.trade, fine: m.fine, poor: m.poor, city: m.city, ledge: m.ledge })

// Both the collision map and the detailed street mesh use this cut list.
// Draw the same offset door on the distant version, with the boards shut.
export function frontage(o) {
  const m = design(o)
  const r = rng(m.seed ^ 23761)
  const doorWidth = max(1.13, min(1.34, m.w * 0.215))
  const side = r() < 0.5 ? -1 : 1
  const inset = min(pitch(r, 0.34, 0.56), m.w * 0.11)
  const shop = keepsShop(m, r)
  const { doorX, start, end, second } = layout(m, doorWidth, side, inset, shop)
  const bay = (end - start) / (shop || end - start <= 4.4 ? 1 : 2)
  const width = min((m.farm ? 0.62 : 0.836) * bay, 2.48)
  return {
    doorWidth, doorX, doorHeight: 2.24, stain: m.stain, shop,
    yardX: o.rear ? side * 2.08 : null,
    architecture: {
      floors: m.per.slice(1), eave: m.eave, ridge: m.ridge, front: m.jetty,
      along: m.frontGable, twins: m.twins, chimney: m.chimney, thatch: m.thatch,
    },
    start, end, second, tenant: tenant(m),
    windowX: start + bay / 2, awningWidth: min(3.72, bay + 0.14),
    leadwork: shop ? [0, 0, 0] : paneUV(m.glazing, width, m.city ? 1.351 : 1.171, max(2, round(width / 0.454))),
  }
}

// The same for a house with no registered entry, as groundFront below
// draws it. Street dressing uses it to stand things clear of doors and stalls.
export function doorway(o) {
  if (o.entry) return { x: o.entry.doorX, w: o.entry.doorWidth, shop: o.entry.shop, start: o.entry.start, end: o.entry.end, second: o.entry.second }
  const m = design(o)
  return plainFront(m, rng(m.seed ^ 23761))
}
function plainFront(m, r) {
  const w = min(1.27, m.w * 0.215), side = r() < 0.5 ? -1 : 1, inset = pitch(r, 0.254, 0.551)
  const shop = keepsShop(m, r)
  const { doorX: x, start, end, second } = layout(m, w, side, inset, shop)
  return { x, w, shop, start, end, second }
}

// The visible frames in an open room have jambs, returns and interior faces.
// The joints need to be closed against sky light even with the door open.
function groundFront(b, m) {
  const r = rng(m.seed ^ 23761)
  const { plane, rect, line } = facade(b)
  const { w, room, base, oak, wash, farm } = m
  const l = -w / 2,
    h = w / 2
  const color = tint(wash, 0.942)

  const fill = (u, v, low, high, out = true, inside = false) => {
    if (v - u < 0.001 || low >= high) return
    const mat = high <= 0.409 ? base : 'plaster'
    const white = mat === 'plaster' ? color : 0xffeede
    if (out) plane(u, v, low, high, 0, white, mat, uvFor(mat, v - u, high - low), [0.79, 0.94, 0.91, 0.85])
    if (inside) plane(u, v, low, high, -0.16, 0xffedca, 'lime', undefined, [0.73, 0.81, 0.88, 0.77])
  }
  if (room) {
    const win = w * 0.24,
      mid = w * 0.305
    const lights = max(3, round(win / 0.423))
    m.leadwork = room === 'paulshead' || room === 'greyhound' ? [lights / 2, 1, 0] : paneUV(m.glazing, win, 1.27, lights)
    const spans = [
      [-w / 2, -mid - win / 2],
      [-mid + win / 2, -0.86],
      [0.86, mid - win / 2],
      [mid + win / 2, w / 2],
    ]
    for (const [u, v] of spans) {
      fill(u, v, 0, 0.408, true, true)
      fill(u, v, 0.408, 3.05, true, true)
      if (v - u > 0.41) rect((u + v) / 2, 1.557, 0.023, 0.101, 2.753, 0.107, oak)
      rect((u + v) / 2, 0.484, 0.021, v - u, 0.143, 0.112, oak)
    }
    for (const dir of sides) {
      const X = dir * mid,
        L = X - win / 2,
        H = X + win / 2
      fill(L, H, 0, 0.408, true, true)
      fill(L, H, 0.408, 1.05, true, true)
      fill(L, H, 2.32, 3.05, true, true)
      light(b, m, X, 1.05, 0, win, 1.27, lights, 0xfbf0d5, 0, 'glow', true)
      m.windows.push([X, 1.685, -0.074, win, 1.27])
      for (const k of sides) line(X + k * win * 0.13, 0.47, X + k * win * 0.48, 0.96, 0.031, 0.097, m.frame)
      rect(X, 0.485, 0.018, win, 0.151, 0.123, oak)
      if (!farm || r() < 0.58) {
        const width = min(0.421, (w / 2 - mid - win / 2 - 0.147) * 0.84)
        if (width > 0.22) shutter(b, m, X + dir * (win / 2 + width / 2 + 0.076), 1.03, width, 1.275, dir)
      }
    }
    fill(-0.86, 0.86, 2.674, 3.05, true, true)
    entrance(b, m, 0, 1.72, true)
    for (const dir of sides) {
      const X = dir * (w / 2 - 0.079)
      rect(X, 1.528, -0.061, 0.16, 3.066, 0.268, oak)
    }
    return
  }
  const front = m.entry
    ? { x: m.entry.doorX, w: m.entry.doorWidth, shop: m.entry.shop, start: m.entry.start, end: m.entry.end, second: m.entry.second }
    : plainFront(m, r)
  const { x: doorX, w: doorW, shop, start, end } = front
  const windows = [[start, end], ...(front.second ? [front.second] : [])].sort((a, b) => a[0] - b[0])
  const W = end - start,
    X = (start + end) / 2
  const jamb = doorX - doorW / 2
  function panel(u, v, bottom, top) {
    if (!m.entry) return fill(u, v, bottom, top)
    fill(u, min(v, jamb), bottom, top, true, true)
    fill(max(u, jamb + doorW), v, bottom, top, true, true)
  }
  if (m.entry) {
    fill(jamb, jamb + doorW, m.entry.doorHeight, 3.05, true, true)
    rect(doorX, 0.019, -0.015, doorW, 0.041, 0.396, 0xaa9175, 'stone')
    // Steps down to a street that falls away: the same as entries.js walks on.
    const { rise = 0 } = m.entry, steps = rise > 0.03 ? ceil(rise / 0.19) : 0
    for (let k = 1; k <= steps; k++) {
      const top = -rise * k / (steps + 1), under = -rise - 0.12
      rect(doorX, (top + under) / 2, (k - 0.5) * 0.3, doorW + 0.4, top - under, 0.3, 0xaa9175, 'stone')
    }
    for (const s of sides) rect(doorX + s * (doorW / 2 + 0.048), 1.15, -0.164, 0.098, 2.3, 0.108, m.frame)
    rect(doorX, 2.3, -0.164, doorW + 0.22, 0.128, 0.112, oak)
  }
  panel(l, h, 0, 0.408)
  if (shop) {
    const p = m.tenant = m.entry?.tenant ?? tenant(m)
    const { low, high } = p
    panel(l, h, 0.408, low)
    let from = l
    for (const [u, v] of windows) {
      panel(from, u, low, high)
      from = v
    }
    panel(from, h, low, high)
    panel(l, h, high, 3.05)
    for (const [i, [u, v]] of windows.entries()) {
      const c = (u + v) / 2, width = v - u
      if (m.near) {
        wainscot(b, m, p, u, v)
        if (m.closed) opening(b, m, { ...p, shutUp: true }, u, v)
        else shopWindow(b, m, r, u, v, (m.seed ^ (i * 0x9e37)) >>> 0)
      } else {
        // The dark of the shop, the board let down and the roof over it.
        const s = shelter(p)
        plane(u, v, low, high, -0.02, 0x2a1d15, 'base')
        rect(c, low - 0.015, p.lip / 2, width + 0.09, 0.07, p.lip, m.frame)
        if (p.cover !== 'none')
          b.face([u - 0.1, s.y, 0.02], [v + 0.1, s.y, 0.02], [v + 0.1, s.low, s.lip], [u - 0.1, s.low, s.lip],
            p.cover === 'tiles' ? 0xc08a70 : p.cover === 'lead' ? 0x74787a : p.cover === 'cloth' ? 0xc4b38e : p.wood, p.cover === 'tiles' ? 'tiles' : 'wood')
        line(u, low - 0.015, v, low - 0.015, 0.03, 0.14, m.oak)
        line(u, high + 0.06, v, high + 0.06, 0.03, 0.14, m.oak)
      }
      if (m.entry) {
        const mid = (low + high) / 2, H = high - low
        rect(c, mid, -0.439, width + 0.062, H + 0.03, 0.047, m.oak)
        for (const y of [low, high + 0.01]) rect(c, y, -0.448, width + 0.192, 0.109, 0.143, m.frame)
        for (const k of sides) rect(c + k * width / 2, mid, -0.436, 0.104, H + 0.01, 0.131, m.frame)
      }
    }
  } else {
    panel(l, h, 0.408, 3.05)
    const n = W > 4.4 ? 2 : 1
    if (m.entry && m.trade === 'inn' && W > 1.15)
      aleWindow(b, start + W / (2 * n), 0.932, W * 0.754 / n, 0.043, m.seed)
    for (let k = 0; k < n; k++) {
      const x = span(start, end, (k + 0.5) / n),
        width = min(((farm ? 0.62 : 0.836) * W) / n, 2.48)
      const pane = choose(r, glass),
        lit = r() < 0.64
      const kind = !m.entry && bare(m, 7 + k, 0.35) ? 'lattice' : lit ? 'glow' : 'glass'
      light(b, m, x, 1.001, 0, width, m.city ? 1.351 : 1.171, max(2, round(width / 0.454)), pane, 0, kind)
      if (m.entry) {
        const H = m.city ? 1.351 : 1.171
        plane(x - width / 2, x + width / 2, 1, 1 + H, -0.167, 0xffe8b9, 'glow', m.entry.leadwork)
        for (const y of [0.991, 1 + H]) rect(x, y, -0.199, width + 0.16, 0.114, 0.164, oak)
        for (const k of [-1, 0, 1]) rect(x + k * width / 2, 1 + H / 2, -0.195, 0.074, H, 0.082, m.frame)
      }
      if (!m.near) continue
      const outer = (W / n - width) / 2
      if (outer > 0.311)
        for (const dir of sides)
          shutter(b, m, x + dir * (width / 2 + outer * 0.46 + 0.029), 0.994, outer * 0.77, 1.197, -dir)
      rect(x, 0.479, 0.044, 0.123, 0.823, 0.138, oak)
    }
  }
  entrance(b, m, doorX, doorW, false)
  if (m.near) {
    const limits = front.second ? [[l, doorX - doorW / 2], [doorX + doorW / 2, h]]
      : [doorX > 0 ? [l, doorX - doorW / 2] : [doorX + doorW / 2, h]]
    const skirt = shop && ['boards', 'panels', 'stone', 'brick'].includes(m.tenant.under)
    for (const [u, v] of limits)
      rect((u + v) / 2, skirt ? 0.3 : 0.418, 0.029, v - u, skirt ? 0.11 : 0.144, 0.145, oak)
    // The posts of two houses meet, so their heads are not quite level.
    const head = 0.012 * hash(m.seed, 77)
    for (const X of [l, h]) rect(X, 1.577 - head / 2, 0.013, 0.162, 2.972 - head, 0.183, oak)
    if (!shop) for (let k = 1; k < ceil(W / 0.534); k++)
      line(
        span(start, end, k / ceil(W / 0.534)),
        0.437,
        span(start, end, k / ceil(W / 0.534)),
        0.977,
        0.027,
        0.081,
        oak,
      )
  } else {
    for (const X of [l + 0.073, h - 0.073]) line(X, 0, X, 3, 0.012, 0.14, oak)
  }
}

function bracket(b, m, X, y, z, over) {
  const inside = z - over
  const x = X,
    yEnd = y - 0.18
  b.beam([x, y - 0.73, inside + 0.063], [x, yEnd, inside + 0.063], 0.132, 0.119, m.frame)
  b.beam([x, y - 0.633, inside + 0.11], [x, yEnd, z + 0.013], 0.136, 0.133, m.oak)
  b.beam([x, y - 0.221, z + 0.048], [x, y - 0.219, inside - 0.022], 0.129, 0.168, m.oak)
  if (m.fine) {
    // The carved end of the beam: a block, a painted fillet and a step.
    b.box(x, y - 0.165, z + 0.127, 0.187, 0.098, 0.155, m.frame)
    b.box(x, y - 0.222, z + 0.127, 0.166, 0.018, 0.137, m.mould)
    b.box(x, y - 0.257, z + 0.119, 0.143, 0.052, 0.114, m.oak)
    b.box(x, y - 0.437, (inside + z) / 2 + 0.105, 0.149, 0.114, 0.109, m.frame)
  }
}

function timberFloor(b, m, f, j) {
  const { line, rect, plane } = facade(b)
  const { w } = m
  const { z, over, y, h } = f
  const top = y + h
  if (m.near) {
    rect(0, top - 0.112, z + 0.028, w + 0.112, 0.207, 0.223, m.oak)
    if (m.studs !== 'render') {
      line(-w / 2, top - 0.167, w / 2, top - 0.167, z + 0.144, 0.023, tint(m.frame, 1.33))
      line(-w / 2, top - 0.089, w / 2, top - 0.089, z + 0.145, 0.017, m.fine ? m.mould : m.frame)
    }
  } else line(-w / 2, top - 0.09, w / 2, top - 0.09, z + 0.015, 0.197, m.oak)
  if (!j) return
  plane(-w / 2, w / 2, y, top, z, m.wash, 'plaster', uvFor('plaster', w, h), [0.9, 0.94, 0.63, 0.75])
  // A panel daubed and washed again since the rest, below the windows.
  if (m.near && hash(m.seed, 100 + j) < 0.45) {
    const pw = 0.42 + 0.45 * hash(m.seed, 110 + j),
      px = span(-w / 2 + pw, w / 2 - pw, hash(m.seed, 120 + j))
    const fresh = hash(m.seed, 130 + j) < 0.5
    plane(px - pw / 2, px + pw / 2, y + 0.19, y + 0.5 + 0.08 * hash(m.seed, 140 + j), z + 0.005,
      tint(m.wash, fresh ? 1.07 : 0.88), 'plaster', uvFor('plaster', pw, 0.35), fresh ? undefined : [0.86, 0.9, 1, 0.96])
  }
  if (over) {
    b.face([-w / 2, y, z], [w / 2, y, z], [w / 2, y, z - over], [-w / 2, y, z - over], m.oak)
    if (m.near) {
      const n = ceil(w / 0.644)
      for (let k = 0; k < n; k++)
        rect(
          span(-w / 2, w / 2, (k + 0.5) / n),
          y - 0.057,
          z - over * 0.5,
          0.117,
          0.136,
          over + 0.164,
          m.frame,
        )
      const hooks = max(2, round(w / 2.63))
      if (j < 3)
        for (let i = 0; i <= hooks; i++)
          bracket(b, m, span(-w / 2 + 0.125, w / 2 - 0.125, i / hooks), y, z, over)
    }
  }
  if (m.near) {
    rect(0, y + 0.028, z + 0.072, w + 0.114, 0.174, 0.245, m.oak)
    rect(0, y + 0.109, z + 0.097, w + 0.113, 0.054, 0.281, m.frame)
    if (m.fine) {
      const count = round(w / 0.212)
      for (let j = 0; j < count; j++) {
        const X = span(-w / 2, w / 2, (j + 0.5) / count)
        b.face(
          [X - 0.065, y + 0.02, z + 0.197],
          [X, y - 0.026, z + 0.197],
          [X + 0.065, y + 0.02, z + 0.197],
          [X, y + 0.066, z + 0.197],
          m.mould,
        )
      }
    }
  } else line(-w / 2, y + 0.075, w / 2, y + 0.075, z + 0.014, 0.155, m.oak)
}

function upperFront(b, m, f, j) {
  const { plane, rect, line } = facade(b)
  const { z, y, h, bay, wLight, panes, openings, oriel } = f
  const r = rng(m.seed ^ (157 * j))
  const bottom = y + (h - mathHeight(h, m)) * 0.5 + 0.026
  const height = mathHeight(h, m)
  const braced = m.studs === 'braced'
  for (let k = 0; k <= openings; k++) {
    const x = span(-m.w / 2 + 0.058, m.w / 2 - 0.058, k / openings)
    if (!m.near) line(x, y, x, y + h, z + 0.021, 0.11, m.oak)
    else if (k === 0 || k === openings || m.studs !== 'render')
      rect(x, y + h / 2, z + 0.022, 0.132, h - 0.211, 0.144, m.oak)
  }
  for (let k = 0; k < openings; k++) {
    const x = -m.w / 2 + (k + 0.5) * bay
    const W = wLight * (1 + (r() - 0.5) * 0.086)
    const project = m.near && oriel === k ? min(0.432, W * 0.19) : 0
    const pane = choose(r, glass),
      lit = r() < 0.349 ? 'glow' : 'glass'
    const kind = oriel !== k && bare(m, 10 * j + k, 0.5) ? 'lattice' : lit
    light(b, m, x, bottom, z, W, height, panes, pane, project, kind)
    // The far house keeps every member that is drawn as a flat strip.
    const half = bay / 2
    const low = bottom - 0.036,
      high = bottom + height + 0.067
    if (m.studs !== 'render') {
      line(x - half, low, x + half, low, z + 0.02, 0.075, m.frame)
      if (m.studs !== 'square') line(x - half, high, x + half, high, z + 0.033, 0.064, m.frame)
    }
    for (const d of sides) {
      if (m.studs === 'render') continue
      const side = x + d * (half - 0.06)
      if (braced || m.studs === 'square') {
        const a = side - d * (half - 0.116)
        line(side, y + 0.162, a, low, z + 0.018, 0.119, m.oak)
        if (braced) line(side, y + h - 0.206, a, high, z + 0.018, 0.095, m.frame)
      }
      if (half - W / 2 > 0.57) {
        if (m.near) rect(x + d * (W / 2 + 0.214), y + h * 0.49, z + 0.031, 0.094, h - 0.292, 0.109, m.oak)
        else line(x + d * (W / 2 + 0.214), y + 0.15, x + d * (W / 2 + 0.214), y + h - 0.15, z + 0.031, 0.108, m.oak)
      }
    }
    if (m.studs === 'close') {
      const n = Math.max(5, round(bay / 0.309))
      for (let i = 1; i < n; i++) {
        // Hand-cut studs never stand quite evenly.
        const X = span(x - half, x + half, i / n) + 0.05 * (hash(m.seed, 200 + 31 * j + i) - 0.5)
        line(X, y + 0.125, X, low, z + 0.031, 0.079, m.frame)
        line(X, high, X, y + h - 0.185, z + 0.021, 0.079, m.frame)
      }
    }
    if (m.studs === 'square' || braced) line(x, y + 0.157, x, low, z + 0.039, 0.118, m.oak)
  }
}
const mathHeight = (h, m) => h * (m.farm ? 0.418 : m.fine ? 0.577 : 0.528)

// Side and rear elevations use the same rules, with fewer openings on
// long party walls and larger panels toward farm yards.
function wallFrame(b, m, len, f, j, side) {
  const { plane, line, rect } = facade(b)
  const { h, y } = f
  const l = -len / 2,
    r = len / 2
  // The through-inn has a second threshold. This elevation faces
  // backwards, so the offset reverses in its own coordinates.
  if (!j && !side && m.entry?.yardX != null) {
    const u = -m.entry.yardX
    for (const [a,b] of [[l,u-.56],[u+.56,r]]) {
      plane(a,b,0,.45,0,0xe2c097,m.base)
      plane(a,b,.45,h,0,m.wash,'plaster')
      line(a,.45,b,.45,.044,.12,m.oak)
      for (const t of [a,b]) line(t,.45,t,h,.033,.137,m.oak)
    }
    plane(u-.56,u+.56,2.16,h,0,m.wash,'plaster')
    rect(0,h-.1,.04,len,.18,.12,m.oak)
    rect(u,2.24,-.08,1.56,.19,.49,m.oak)
    rect(u,.017,-.11,1.17,.036,.55,0xb6a489,'stone')
    for (const t of [-1,1]) {
      rect(u+t*.62,1.09,-.072,.15,2.18,.44,m.oak)
      line(u+t*.66,2.16,u+t*1.46,h-.14,.08,.134,m.oak)
    }
    return
  }
  const inner = m.room && j === 0
  const z = inner ? -0.009 : 0
  const low = j === 0 ? 0.452 : y
  const bays = max(2, round(len / 2.714))
  const backing = !m.farm && m.studs === 'render' && side && j >= 1
  const skin = backing ? 'wood' : 'plaster'
  const c = backing ? tint(m.frame, 1.23) : tint(m.wash, side ? 0.89 : 0.797)
  plane(l, r, low, y + h, z, c, skin, undefined, [0.65, 0.8, 0.78, 0.63])
  if (!j) plane(l, r, 0, low, z, 0xf5e1c9, m.base)
  if (inner) {
    plane(l + 0.089, r - 0.089, 0, 3.05, -0.16, 0xf8e2bd, 'lime', undefined, [0.83, 0.78, 0.93, 0.76])
    rect(0, 2.957, -0.099, len, 0.173, 0.217, m.oak)
  }
  const yCap = y + h - 0.104
  line(l, yCap, r, yCap, 0.019, 0.198, m.oak)
  // A flank known to stand against the next house shows nothing more. One
  // known to stand open, at a corner or a gap, is framed and lit like a
  // front. Rows that have not said (open is undefined) keep the old rule:
  // City flanks are party walls, and their studs go at a distance.
  const known = side && m.open
  const exposed = side ? m.open?.[side < 0 ? 0 : 1] : true
  if (known && !exposed) return
  const far = !m.near
  if (far && !known && side) {
    for (let i = 0; i <= bays; i++) {
      const x = span(l + 0.049, r - 0.049, i / bays)
      if (!backing) line(x, low, x, y + h, 0.029, 0.102, m.oak)
    }
    return
  }
  // Strips wide enough to be kept by the far house (west/skyline.js).
  const wide = (v) => (far ? max(v, 0.112) : v)
  if (j === 0) line(l, low, r, low, 0.042, wide(0.107), m.oak)
  const visible = !m.city || !side || exposed
  const close = m.studs === 'close' && !backing
  for (let i = 0; i <= bays; i++) {
    const x = span(l + 0.049, r - 0.049, i / bays)
    if (!backing) line(x, low, x, y + h, 0.029, wide(0.102), m.oak)
    if (i >= bays) continue
    const next = span(l + 0.049, r - 0.049, (i + 1) / bays)
    const mid = low + (yCap - low) * 0.56
    // An open flank is lit in every bay but one in three; a back wall
    // in every other bay, as before.
    const lit = known && side ? (i + 2 * j) % 3 !== 2 : (i + j) % 2 === 1
    if (!inner && visible && lit) {
      const w = min(1.45, (next - x) * 0.58),
        X = (x + next) / 2
      plane(X - w * 0.5 - 0.058, X + w * 0.5 + 0.058, y + 0.95, y + 2.109, 0.034, m.oak)
      // Side and back lights of a poorer house are often left unglazed.
      const open = bare(m, 40 + 7 * j + i + (side ? len : 0), 0.6)
      plane(X - w * 0.5, X + w * 0.5, y + 1.007, y + 2.058, 0.048, open ? 0xa89c88 : 0xd9dccf,
        open ? 'lattice' : (j + i) % 3 === 0 ? 'glow' : 'glass', open ? [w / 0.62, 1.05 / 0.62] : paneUV(m.glazing, w, 1.05))
      if (far) {
        line(X, y + 1.007, X, y + 2.058, 0.06, 0.07, m.frame)
        continue
      }
      rect(X, y + 1.521, 0.057, 0.068, 1.125, 0.065, m.frame)
      rect(X, y + 0.977, 0.052, w + 0.16, 0.087, 0.146, m.frame)
      if (close || m.studs === 'square')
        for (const t of [0.3, 0.7]) line(span(x, next, t), low + 0.05, span(x, next, t), y + 0.93, 0.027, 0.085, m.frame)
    } else if (backing) {
      if (!far) for (let k = 1; k < 10; k++) line(x, y + (k * h) / 10, next, y + (k * h) / 10, 0.027, 0.014, m.oak)
    } else {
      line(x, mid, next, mid, 0.027, wide(0.099), m.oak)
      if (close) {
        // Close studs between the posts, a hand apart and never quite even.
        const n = max(3, round((next - x) / 0.42))
        for (let k = 1; k < n; k++) {
          const X = span(x, next, k / n) + 0.04 * (hash(m.seed, 300 + 17 * j + 5 * i + k + (side ? 50 : 0)) - 0.5)
          line(X, low + 0.05, X, yCap - 0.1, 0.024, 0.082, m.frame)
        }
      } else {
        line(i % 2 ? next : x, yCap - 0.026, i % 2 ? x : next, mid, 0.035, wide(0.123), m.frame)
        if (m.studs === 'square') line((x + next) / 2, low + 0.05, (x + next) / 2, mid, 0.026, wide(0.1), m.oak)
      }
    }
  }
}

function encase(b, m) {
  const { w, d } = m
  for (const [j, f] of m.per.entries()) {
    const { z } = f
    for (const s of sides)
      b.local((s * w) / 2, 0, (z - d) / 2, (s * PI) / 2, () => wallFrame(b, m, d + z, f, j, s))
    b.local(0, 0, -d, PI, () => wallFrame(b, m, w, f, j, false))
    if (!j) groundFront(b, m)
    timberFloor(b, m, f, j)
    if (j) upperFront(b, m, f, j)
  }
  if (m.room) {
    const joists = Math.ceil(d / 0.618),
      y = 3.043
    b.face(
      [-w / 2, y, -d],
      [w / 2, y, -d],
      [w / 2, y, 0],
      [-w / 2, y, 0],
      0xc7a87b,
      'wood',
      [w * 0.36, d * 0.498],
      [0.72, 0.67, 0.94, 0.98],
    )
    for (let i = 0; i < joists; i++) {
      const z = (-d * (i + 0.5)) / joists
      b.bar([-w / 2, z], [w / 2, z], 2.977, 0.141, 0.103, m.frame)
    }
    for (let i = 0; i < 2; i++) {
      const x = w * (i - 0.5) * 0.46
      b.bar([x, -d], [x, 0], 2.901, 0.196, 0.197, m.oak)
    }
  }
}

function gable(b, m, w, y, z, rise, front, offset, trim) {
  const { line, plane, rect } = facade(b),
    L = -w / 2,
    H = w / 2,
    Y = y + rise
  const u = offset
  b.face(
    [L, y - 0.002, z],
    [H, y - 0.002, z],
    [u + 0.001, Y, z],
    [u - 0.001, Y, z],
    m.wash,
    'plaster',
    uvFor('plaster', w, rise),
    [0.76, 0.9, 0.66, 0.57],
  )
  if (!m.near) {
    line(L, y + 0.03, H, y + 0.03, z + 0.024, 0.16, m.oak)
    if (!front) return
    line(u, y, u, Y, z + 0.027, 0.125, m.oak)
    for (const s of sides) {
      const x = (s * w) / 2
      line(x, y + 0.02, u, Y + 0.02, z + 0.05, 0.17, m.frame)
      if (rise > 1.62) line(span(x, u, 0.36), y + 0.08, span(x, u, 0.36), y + rise * 0.6, z + 0.026, 0.108, m.oak)
    }
    if (rise > 1.62) {
      const winW = min(w * 0.349, 1.674), winH = min(rise * 0.353, 1.007), winY = y + 0.288
      plane(u - winW / 2 - 0.06, u + winW / 2 + 0.06, winY - 0.06, winY + winH + 0.06, z + 0.03, m.oak)
      plane(u - winW / 2, u + winW / 2, winY, winY + winH, z + 0.045, 0xd9dccf, 'glass', paneUV(m.glazing, winW, winH))
    }
    return
  }
  b.bar([L, z + 0.033], [H, z + 0.033], y + 0.024, 0.157, 0.149, m.oak)
  const attic = front && rise > 1.62
  const winW = min(w * 0.349, 1.674),
    winH = min(rise * 0.353, 1.007),
    winY = y + 0.288
  if (attic) {
    plane(u - winW / 2 - 0.079, u + winW / 2 + 0.079, winY - 0.068, winY + winH + 0.065, z + 0.039, m.oak)
    plane(u - winW / 2, u + winW / 2, winY, winY + winH, z + 0.057, 0xd9dccf, 'glass', paneUV(m.glazing, winW, winH))
    const count = max(2, ceil(winW / 0.371))
    for (let i = 0; i <= count; i++)
      rect(
        u - winW / 2 + (winW * i) / count,
        winY + winH * 0.5,
        z + 0.081,
        0.054,
        winH + 0.057,
        0.067,
        m.frame,
      )
    rect(u, winY - 0.034, z + 0.087, winW + 0.202, 0.112, 0.198, m.frame)
    line(u, winY + winH + 0.057, u, Y, z + 0.03, 0.123, m.oak)
  } else line(u, y, u, Y, z + 0.03, 0.12, m.oak)
  for (const s of sides) {
    const x = (s * w) / 2
    const q = u + s * (winW / 2 + 0.164)
    const a = span(x, u, 0.063),
      A = y + 0.063 * rise,
      c = span(x, u, 0.958),
      C = y + 0.958 * rise
    if (front) {
      line(q, y + 0.062, q, y + rise * (1 - abs((q - u) / (x - u))), z + 0.026, 0.106, m.oak)
      line(x * 0.93, y + 0.061, q, y + rise * 0.375, z + 0.032, 0.117, m.oak)
      if (trim) {
        line(x, y + 0.017, u, Y + 0.024, z + 0.052, 0.164, m.frame)
        for (let k = 0; k < 3; k++) {
          const f = 0.179 + 0.116 * k
          line(span(x, u, f), y + f * rise, q, y + 0.09 + rise * (f - 0.148), z + 0.041, 0.065, m.oak)
        }
      }
    } else line(a, A, u, y + 0.28 * rise, z + 0.031, 0.09, m.oak)
  }
}

function roofRun(b, m, w, z0, z1, eave, rise, r, trim) {
  const { rect, line } = facade(b)
  const { roof, roofTint, near, thatch, oak, frame } = m
  const offset = w * pitch(r, -0.023, 0.023)
  const Y = eave + rise
  const frontExtra = m.frontGable ? 0.223 : 0.121,
    backExtra = 0.111
  const F = z1 + frontExtra,
    B = z0 - backExtra
  gable(b, m, w, eave, z1, rise, true, offset, trim)
  b.local(0, 0, 0, PI, () => gable(b, m, w, eave, -z0, rise, false, -offset, false))
  const drop = thatch ? 0.199 : 0.107
  for (const side of sides) {
    const over = m.twins ? 0 : !m.frontGable ? 0.264 : m.farm ? 0.286 : 0.114
    const a = (w / 2 + over) * side
    const fall = eave - (rise * over) / abs((side * w) / 2 - offset) + drop * 0.53
    const top = Y + drop * 0.53
    const X = [a, fall, F],
      Q = [a, fall, B],
      A = [offset, top, B],
      C = [offset, top, F]
    b.face(X, Q, A, C, roofTint, roof, undefined, [0.86, 0.75, 0.92, 1.099])
    if (!near) {
      // The verge closes the tile edge against the sky.
      b.face([a, fall - drop, F], [a, fall, F], [offset, top, F], [offset, top - drop, F], thatch ? 0x916634 : oak)
      continue
    }
    // Fascia and ridge are solid from below, even on the back lane.
    b.face(
      [a, fall - drop, F],
      [a, fall - drop, B],
      [offset, top - drop, B],
      [offset, top - drop, F],
      tint(roofTint, 0.42),
      roof,
    )
    b.wall([a, F], [a, B], fall - drop, fall, thatch ? 0xd1ab79 : m.frame, thatch ? 'straw' : 'wood')
    for (const z of [F, B]) {
      b.beam(
        [a, fall - drop * 0.5, z],
        [offset, top - drop * 0.5, z],
        drop + 0.087,
        0.14,
        thatch ? 0x916634 : oak,
      )
    }
    line(a, fall - 0.089, offset, top - 0.089, F + 0.101, 0.188, m.frame)
    line(a, fall - 0.049, offset, top - 0.049, F + 0.102, 0.032, trim ? m.mould : oak)
    if (trim && m.frontGable) {
      const n = max(5, round(hypot(a - offset, fall - top) / 0.23))
      for (let k = 0; k < n; k++) {
        const x = span(a, offset, (k + 0.5) / n),
          y = span(fall, top, (k + 0.5) / n) - 0.13
        b.face(
          [x - 0.065, y, F + 0.109],
          [x, y - 0.063, F + 0.109],
          [x + 0.065, y, F + 0.109],
          [x, y + 0.062, F + 0.109],
          m.mould,
        )
      }
    }
    if (thatch) {
      const n = ceil((F - B) / 0.052)
      for (let j = 0; j < n; j++) {
        const x = a + side * 0.005,
          z = span(B, F, (j + 0.5) / n)
        b.face(
          [x, fall - 0.113, z - 0.013],
          [x, fall - 0.112, z + 0.023],
          [x, fall - 0.185 - r() * 0.065, z + 0.011],
          [x, fall - 0.191 - r() * 0.051, z - 0.019],
          tint(0xecbb78, r() * 0.59 + 0.6),
          'straw',
        )
      }
    }
  }
  if (!near) {
    // Ridge tiles, a darker line along the top.
    const cap = thatch ? 0xaa793c : tint(roofTint, 0.72)
    for (const side of sides)
      b.face([offset, Y + drop * 0.53 + 0.05, B], [offset, Y + drop * 0.53 + 0.05, F],
        [offset + side * 0.16, Y + drop * 0.53 - 0.045, F], [offset + side * 0.16, Y + drop * 0.53 - 0.045, B], cap, roof)
  }
  if (near) {
    b.rod(
      [offset, Y + drop * 0.46, B],
      [offset, Y + drop * 0.46, F],
      thatch ? 0.136 : 0.108,
      thatch ? 0xaa793c : 0x94482c,
      6,
    )
    rect(offset, Y - 0.049, F + 0.093, 0.108, 0.457, 0.132, m.frame)
    if (trim) {
      rect(offset, Y + 0.187, F + 0.097, 0.181, 0.074, 0.182, m.mould)
      b.ball(offset, Y + 0.284, F + 0.096, 0.154, 0.173, 0.154, frame, null, 6)
      b.cyl(offset, Y + 0.429, F + 0.096, 0.02, 0.075, 0.235, m.mould, 6)
    }
    if (!m.twins) {
      const n = ceil((F - B) / 0.699)
      for (let j = 0; j < n; j++) {
        const z = span(B, F, (j + 0.5) / n),
          over = !m.frontGable ? 0.264 : m.farm ? 0.286 : 0.114
        for (const s of sides) {
          const a = w / 2 + over
          b.beam(
            [(w / 2 - 0.054) * s, eave - 0.056, z],
            [a * s, eave - 0.056 - (rise * over) / (w / 2), z],
            0.093,
            0.081,
            oak,
          )
        }
      }
    }
  }
}

function attic(b, m) {
  const { w, d, jetty, eave, ridge } = m
  const rise = ridge - eave
  const r = rng(m.seed ^ 0x2110d),
    trim = m.fine || (m.room && !m.farm)
  if (m.frontGable) {
    if (m.twins)
      for (const s of sides)
        b.local(s * w * 0.25, 0, 0, 0, () => roofRun(b, m, w / 2, -d, jetty, eave, rise, r, trim))
    else roofRun(b, m, w, -d, jetty, eave, rise, r, trim)
  } else {
    b.local(0, 0, (jetty - d) / 2, PI / 2, () => roofRun(b, m, d + jetty, -w / 2, w / 2, eave, rise, r, trim))
    if (m.dormer) {
      const count = w > 6.8 && r() < 0.45 ? 2 : 1
      for (let i = 0; i < count; i++) {
        const x = count === 1 ? 0 : (i - 0.5) * w * 0.45,
          ww = min(1.66, w * 0.29),
          hw = ww * 0.5,
          y = eave + 0.193
        b.local(x, y, jetty + 0.027, 0, () => {
          b.wall([-hw, 0], [hw, 0], -0.215, 1.143, m.wash)
          for (const s of sides) {
            const X = s * hw
            const end = min(d * 0.5, 2.731)
            b.wall([X, 0], [X, -end], -0.245, 1.198, tint(m.wash, 0.77))
            if (m.near) b.post([X, 0.015], -0.214, 1.193, 0.089, m.oak)
          }
          light(b, m, 0, 0.207, 0, ww * 0.693, 0.791, 3, 0xe8dfd5)
          roofRun(
            b,
            { ...m, twins: true, frontGable: true },
            ww,
            -min(d * 0.5, 2.731),
            0.024,
            1.143,
            0.759,
            r,
            false,
          )
        })
      }
    }
  }
}

function stack(b, m) {
  if (!m.chimney) return
  const [x, top, z] = m.chimney
  const tall = m.stack !== 'plain' && m.near
  const lower = top - (tall ? 0.827 : 0.162)
  const w = tall ? 0.901 : 0.627,
    d = 0.598
  const color = 0xfcd9b2
  b.box(x, (m.eave + lower) * 0.5, z, w, lower - m.eave, d, color, null, 'brick')
  b.box(x, lower, z, w + 0.176, 0.136, d + 0.149, color, null, 'brick')
  if (!tall) {
    if (m.near) {
      b.box(x, top - 0.059, z, w + 0.068, 0.127, d + 0.079, 0xac6343)
      b.box(x, top + 0.043, z, w + 0.151, 0.086, d + 0.148, 0x9a5337)
    }
    b.box(x, m.near ? top + 0.091 : lower + 0.071, z, w - 0.124, 0.026, d - 0.118, soot)
    return
  }
  const sides = m.stack === 'pair' ? 8 : 4
  for (const j of [-1, 1]) {
    const X = x + j * 0.225
    b.cyl(X, lower + 0.397, z, 0.211, 0.211, 0.75, color, sides, [0, PI / 8, 0], 'brick')
    b.cyl(X, lower + 0.763, z, 0.243, 0.245, 0.09, 0xb76742, sides, [0, PI / 8, 0])
    b.cyl(X, lower + 0.855, z, 0.228, 0.214, 0.101, 0x9e5435, sides, [0, PI / 8, 0])
    b.cyl(X, lower + 0.903, z, 0.126, 0.126, 0.019, soot, sides, [0, PI / 8, 0])
  }
}

// One call per plot. Only the near version is intended for walk-in trade
// rooms. Buildings return local coordinates so effects can follow a stack.
export function building(b, o) {
  const m = design({ ...o, quality: o.room ? 'near' : o.quality })
  encase(b, m)
  attic(b, m)
  stack(b, m)
  return { chimney: m.chimney, eave: m.eave, ridge: m.ridge, jetty: m.jetty, windows: m.windows, leadwork: m.leadwork }
}
