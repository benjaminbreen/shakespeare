// What a tenant has made of the front of a shop: how the window is divided
// and shut, the board the goods are set out on, the roof over it and the
// wall beneath. Every shop in the world takes its front from here, whether
// its house comes from the survey, a street laid out by hand or the great
// frame of Goldsmiths' Row, so no two neighbours need be alike. The evidence
// for each part is in Shopfronts.md.
//
// tenancy(o) settles the front from the address alone. The rest draw it.
import { rng } from '../motion.js'
import { tint } from '../players/geometry.js'
import { facade } from './facade.js'
import { glazing, paneUV } from './glazing.js'
import { newTrades } from './trade-goods.js'

const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math
const sides = [-1, 1]
const iron = 0x3d3834
const span = (a, b, t) => a + (b - a) * t
const choose = (r, list) => list[floor(r() * list.length)]

// One of a table of [value, share for the poor, share for the rich].
function weigh(t, table, wealth) {
  const shares = table.map(([, poor, rich]) => max(0, span(poor, rich, wealth)))
  let at = t * shares.reduce((a, b) => a + b, 0)
  for (const [i, share] of shares.entries()) if ((at -= share) < 0) return table[i][0]
  return table[0][0]
}

const divisions = [['open', 34, 24], ['posts', 26, 28], ['arched', 6, 30], ['bars', 12, 6], ['lattice', 22, 12]]
const boards = [['falling', 40, 18], ['legs', 20, 36], ['struts', 14, 28], ['narrow', 12, 10], ['bulk', 14, 8]]
const covers = [['shutter', 40, 20], ['boards', 26, 16], ['tiles', 6, 28], ['cloth', 10, 14], ['lead', 0, 14], ['none', 18, 8]]
const walls = [['studs', 30, 14], ['boards', 34, 16], ['panels', 2, 30], ['brick', 10, 20], ['stone', 6, 10], ['cellar', 18, 10]]
// Joinery a tenant has painted, limed or left bare. Bare and weathered oak
// come first; red ochre was the cheap paint, and green cost more.
const plain = [0x8b7355, 0x7b6650, 0x9a7a55, 0x6d5a48, 0x8a6a48, 0x5d4a3b]
const paints = [0x8c3b28, 0x7a3a26, 0x6b3f2a, 0x4d5a42, 0x3f4e4a, 0xa89a80, 0x3a312b, 0x7d5a2c]
const canvas = [0xcdbd98, 0xb9a57e, 0xd6c7a4, 0xa8967a, 0x8f5a40, 0x5f6f63, 0x6d7480]
const tiles = [0xe6d2c0, 0xd2c0b0, 0xccb9aa, 0xc6b5a8, 0xb3a79c, 0xb0b89a, 0xbba9a8]
const weathered = [0x8f8069, 0x7d6b56, 0x99866a, 0x6d5c4a, 0x857a6b, 0xa08a68]

// Trades whose goods hang from the head of the opening and need its full
// height, and lie out on a deep board (places/trade-goods.js, goods.js).
const tall = ['fish', ...newTrades]

// `ledge` is the furthest a board may stand out, where that was limited.
export function tenancy({ seed, trade = '', fine = false, poor = false, city = true, wealth, ledge }) {
  const r = rng((seed ^ 0x5f0f3d) >>> 0)
  for (let i = 0; i < 3; i++) r()
  const means = wealth ?? min(1, max(0, (fine ? 0.82 : poor ? 0.12 : 0.44) + (r() - 0.5) * 0.3))
  const p = { seed, wealth: means }
  p.division = weigh(r(), divisions, means)
  p.stall = weigh(r(), boards, means)
  p.cover = weigh(r(), covers, means)
  p.under = weigh(r(), walls, means)
  p.wood = r() < 0.5 - means * 0.15 ? choose(r, plain) : choose(r, paints)
  p.low = 0.93 + r() * 0.12
  p.high = r() < 0.45 ? 2.3 : 1.97 + r() * 0.2
  const upper = r(), glass = r()
  p.upper = upper < 0.62 && p.high < 2.25 ? (glass < 0.2 + means * 0.8 ? 'glass' : 'lattice') : null
  p.grain = 0.62 + r() * 0.5
  p.round = r() < 0.45
  const depth = r()
  p.lip = { narrow: 0.12 + depth * 0.12, bulk: 0.34 + depth * 0.14, falling: 0.36 + depth * 0.2, legs: 0.42 + depth * 0.14, struts: 0.4 + depth * 0.16 }[p.stall]
  p.reach = (p.cover === 'shutter' ? 0.62 : 0.72) + r() * (city ? 0.24 : 0.16)
  p.slope = r()
  p.tone = r()
  // One light still boarded up. Trade was thin after a plague summer.
  p.idle = r() < 0.24 - means * 0.1 ? r() : null
  const hung = r(), shelf = r()
  p.rail = hung < 0.55 ? p.high - 0.09 : null
  p.shelf = shelf < 0.62 ? p.low + (p.high - p.low) * (0.4 + shelf * 0.14) : null
  p.hand = r() < 0.5 ? -1 : 1
  if (tall.includes(trade)) {
    p.high = 2.3
    p.low = 1.015
    p.upper = p.rail = p.shelf = null
    p.lip = max(p.lip, 0.5)
    if (p.stall === 'narrow') p.stall = 'struts'
    if (p.division === 'arched' || p.division === 'lattice') p.division = 'open'
  }
  if (ledge) Object.assign(p, { stall: 'narrow', lip: ledge, reach: min(p.reach, 0.6) })
  return p
}

// The boards of one light put up to close it.
function shut({ rect }, x0, x1, low, high, c) {
  const n = max(2, round((x1 - x0) / 0.19)), w = (x1 - x0) / n
  for (let i = 0; i < n; i++)
    rect(x0 + (i + 0.5) * w, (low + high) / 2, 0.012, w - 0.008, high - low, 0.036, tint(c, 0.88 + 0.2 * abs(sin(i * 2.4 + x0))))
  for (const t of [0.2, 0.8]) rect((x0 + x1) / 2, span(low, high, t), 0.038, x1 - x0, 0.07, 0.03, tint(c, 0.8))
}

// A round or four-centred head cut from a board, filling the light above it.
function head(b, x0, x1, top, p, c) {
  const half = (x1 - x0) / 2, x = (x0 + x1) / 2
  const rise = p.round ? min(half, 0.42) : min(half * 0.62, 0.27)
  const f = p.round ? (t) => sqrt(max(0, 1 - t * t)) : (t) => 1 - abs(t) ** 2.7
  const at = (i) => {
    const t = i / 6 - 1
    return [x + t * half, top - rise + rise * f(t)]
  }
  for (let i = 0; i < 12; i++) {
    const [u, y] = at(i), [v, z] = at(i + 1)
    b.face([u, y, 0.03], [v, z, 0.03], [v, top, 0.03], [u, top, 0.03], c, 'wood', [0.05, 0.12])
    b.face([u, y, -0.03], [v, z, -0.03], [v, z, 0.03], [u, y, 0.03], tint(c, 0.66), 'wood', [0.05, 0.05])
    b.face([u, y, 0.034], [v, z, 0.034], [v, z + 0.02, 0.034], [u, y + 0.02, 0.034], tint(c, 1.24), 'wood', [0.05, 0.02])
  }
}

// A row of small lights over the opening, below the beam of the house.
function clerestory(b, m, p, l, h) {
  const { plane, rect } = facade(b)
  const y = p.high + 0.15, H = p.uh ?? 0.33, n = max(2, round((h - l) / 0.42))
  const lattice = p.upper === 'lattice'
  plane(l, h, y, y + H, 0.03, lattice ? 0xc5b9a2 : 0xccd3c6, lattice ? 'lattice' : 'glass',
    lattice ? [(h - l) / 0.62, H / 0.62] : paneUV(m.glazing ?? glazing(p.seed, p.wealth > 0.6, false), h - l, H, n), [0.72, 0.82, 0.96, 0.8])
  for (let i = 0; i <= n; i++) rect(span(l, h, i / n), y + H / 2, 0.05, 0.05, H, 0.06, p.wood)
  for (const v of [y, y + H]) rect((l + h) / 2, v, 0.055, h - l + 0.13, 0.062, 0.1, m.oak)
}

// How high the front of the shop reaches, for whatever goes above it.
export const headOf = (p) => p.high + (p.upper ? 0.15 + (p.uh ?? 0.33) + 0.06 : 0.14)

// How an opening from l to h is divided: into how many lights, and which of
// them, the first or the last, has its leaf shut.
function lights(p, l, h) {
  const w = h - l
  const n = p.division === 'open' ? 1 : max(w < 1.15 ? 1 : 2, min(5, round(w / (p.division === 'arched' ? 0.72 : 0.86))))
  return { n, light: w / n, idle: p.idle != null && n > 1 && !p.shutUp ? (p.idle < 0.5 ? 0 : n - 1) : -1 }
}
// The part of it where goods can be seen, and where its posts stand.
export function showing(p, l, h) {
  const { n, light, idle } = lights(p, l, h)
  const posts = Array.from({ length: n - 1 }, (_, i) => l + (i + 1) * light)
  return [idle === 0 ? l + light : l, idle === n - 1 && idle > 0 ? h - light : h, posts]
}

// The opening from l to h: the dark of the shop behind it, its frame and
// how it is divided. Shop windows were not glazed.
export function opening(b, m, p, l, h) {
  const { plane, rect, line } = facade(b)
  const { low, high, wood } = p, x = (l + h) / 2, w = h - l, H = high - low, mid = (low + high) / 2
  plane(l, h, low, high, -0.422, tint(0x4a2f20, p.grain))
  for (const X of [l, h]) {
    b.wall([X, -0.429], [X, 0.02], low, high, tint(m.frame, 0.48), 'wood')
    rect(X, mid, 0.029, 0.108, H + 0.15, 0.198, m.oak)
  }
  for (const y of [low, high]) b.face([l, y, -0.44], [h, y, -0.44], [h, y, 0.053], [l, y, 0.053], tint(m.frame, y === high ? 0.55 : 1))
  rect(x, high + 0.057, 0.029, w + 0.235, 0.148, 0.25, m.oak)
  // The sill lies just under the board, so that thin wares are not sunk in it.
  rect(x, low - 0.0715, 0.022, w + 0.21, 0.145, 0.212, m.oak)
  if (p.wealth > 0.66) {
    // Carved at the head of each post and along the beam.
    for (const X of [l, h]) for (const [y, a, d] of [[high - 0.07, 0.17, 0.25], [high - 0.13, 0.15, 0.225], [low + 0.09, 0.15, 0.225]])
      rect(X, y, 0.035, a, 0.045, d, tint(m.frame, 1.25))
    line(l, high + 0.057, h, high + 0.057, 0.157, 0.03, m.mould ?? 0xc79a5e)
  }
  if (p.upper) clerestory(b, m, p, l, h)
  if (p.rail && !p.shutUp) b.rod([l, p.rail, -0.18], [h, p.rail, -0.18], 0.015, tint(wood, 0.8), 6)
  if (p.shelf && !p.shutUp) {
    rect(x, p.shelf - 0.016, -0.24, w, 0.032, 0.3, wood)
    for (const s of sides) rect(x + s * w * 0.32, p.shelf - 0.07, -0.33, 0.04, 0.1, 0.12, tint(wood, 0.75))
  }

  // A house shut up for the plague has its shop boarded and barred.
  if (p.shutUp) {
    shut({ rect }, l + 0.05, h - 0.05, low, high, wood)
    rect(x, low + H * 0.52, 0.066, w + 0.06, 0.085, 0.034, tint(m.oak, 1.15))
    return
  }
  const { n, light, idle } = lights(p, l, h)
  // Bars and lattice fill the upper part only. The goods stand under them.
  const sill = low + H * 0.5, up = (sill + high) / 2
  for (let i = 1; i < n; i++) {
    const X = l + i * light
    rect(X, mid, 0, 0.07, H, 0.092, p.division === 'arched' ? wood : m.oak)
    line(X - 0.024, low, X - 0.024, high, 0.048, 0.011, tint(wood, 1.4))
  }
  for (let i = 0; i < n; i++) {
    const x0 = l + i * light + (i ? 0.035 : 0.05), x1 = l + (i + 1) * light - (i < n - 1 ? 0.035 : 0.05)
    if (i === idle) shut({ rect }, x0, x1, low, high, wood)
    else if (p.division === 'arched') head(b, x0, x1, high, p, wood)
    else if (p.division === 'bars' && (i === (p.hand > 0 ? n - 1 : 0) || w < 1.6)) {
      // Square bars set cornerwise in the head and a rail.
      const k = max(3, round((x1 - x0) / 0.125))
      for (let j = 1; j < k; j++) b.box(span(x0, x1, j / k), up, 0.004, 0.032, high - sill, 0.032, wood, [0, PI / 4, 0], 'wood')
      rect((x0 + x1) / 2, sill, 0.004, x1 - x0, 0.045, 0.045, wood)
    } else if (p.division === 'lattice' && n > 1 && i === (p.hand > 0 ? n - 1 : 0)) {
      plane(x0, x1, sill, high, 0.012, 0xb9a88c, 'lattice', [(x1 - x0) / 0.62, (high - sill) / 0.62])
      for (const y of [sill, high - 0.03]) rect((x0 + x1) / 2, y, 0.022, x1 - x0, 0.05, 0.04, wood)
    }
  }
}

// The wall below the sill, from l to h.
export function wainscot(b, m, p, l, h) {
  const { plane, rect, line } = facade(b)
  const low = 0.34, top = p.low - 0.12, w = h - l, x = (l + h) / 2
  if (w < 0.3) return
  if (p.stall === 'bulk') return
  const { under, wood } = p
  if (under === 'boards') {
    const n = max(3, round(w / 0.2)), a = w / n
    for (let i = 0; i < n; i++)
      rect(l + (i + 0.5) * a, (low + top) / 2, 0.018, a - 0.007, top - low, 0.036, tint(wood, 0.86 + 0.24 * abs(sin(i * 1.9 + p.seed))))
  } else if (under === 'panels') {
    const n = max(2, round(w / 0.56)), a = w / n
    plane(l, h, low, top, 0.012, tint(wood, 0.72))
    for (let i = 0; i < n; i++) {
      const X = l + (i + 0.5) * a
      rect(X, (low + top) / 2, 0.022, a - 0.17, top - low - 0.17, 0.03, wood)
      line(X - a / 2 + 0.09, top - 0.085, X + a / 2 - 0.09, top - 0.085, 0.04, 0.014, tint(wood, 0.45))
    }
    for (let i = 0; i <= n; i++) rect(l + i * a, (low + top) / 2, 0.026, 0.085, top - low, 0.06, tint(wood, 1.08))
    for (const y of [low + 0.03, top - 0.03]) rect(x, y, 0.028, w, 0.07, 0.064, tint(wood, 1.08))
  } else if (under === 'stone' || under === 'brick') {
    const s = under === 'brick' ? [w / 2.24, (top - low + 0.1) / 1.39] : undefined
    plane(l, h, low, top + 0.05, 0.012, under === 'brick' ? 0xf2d9c4 : 0xe6d8c0, under, s, [0.7, 0.8, 0.96, 0.92])
    if (under === 'brick') for (let i = 0; i <= round(w / 0.72); i++) rect(span(l, h, i / round(w / 0.72)), (low + top) / 2, 0.02, 0.1, top - low, 0.05, m.oak)
  } else {
    const n = max(2, ceil(w / 0.534))
    for (let k = under === 'cellar' ? 0 : 1; k < n; k++) line(span(l, h, k / n), 0.437, span(l, h, k / n), 0.977, 0.027, 0.081, m.oak)
    if (under !== 'cellar') return
    // A low door to the cellar, for barrels and coals. It has two leaves.
    const a = min(0.78, w * 0.42), X = p.hand > 0 ? h - a / 2 - 0.06 : l + a / 2 + 0.06
    plane(X - a / 2, X + a / 2, 0.06, top - 0.04, 0.034, 0x1c1512)
    for (const s of sides) {
      rect(X + s * a * 0.25, (top + 0.02) / 2, 0.05, a / 2 - 0.02, top - 0.12, 0.03, tint(wood, 0.92 + 0.1 * s))
      rect(X + s * a * 0.3, top * 0.75, 0.07, a * 0.3, 0.04, 0.014, iron, 'metal')
      rect(X + s * a * 0.3, top * 0.28, 0.07, a * 0.3, 0.04, 0.014, iron, 'metal')
      rect(X + s * (a / 2 + 0.035), top / 2, 0.045, 0.075, top, 0.09, m.oak)
    }
    rect(X, top - 0.01, 0.05, a + 0.16, 0.085, 0.11, m.oak)
  }
}

// The board the goods lie on, let down or fixed before the window.
export function stallBoard(b, m, p, l, h) {
  const { rect, line } = facade(b)
  const { low, lip, stall, wood } = p, w = h - l, x = (l + h) / 2
  const worn = tint(p.stall === 'falling' ? wood : m.frame, 1.12)
  const over = stall === 'narrow' ? 0.03 : 0.046
  // Two or three planks, hollowed and paler where goods are dragged across.
  const planks = lip > 0.4 ? 3 : 2, deep = (lip + 0.02) / planks
  rect(x, low - 0.028, lip / 2 - 0.2, w + over * 2, 0.03, lip + 0.4, tint(wood, 0.6))
  for (let i = 0; i < planks; i++)
    rect(x, low - 0.006, -0.01 + (i + 0.5) * deep, w + over * 2, 0.032, deep - 0.005, tint(worn, 0.9 + 0.12 * ((i + p.seed) % 3)))
  b.face([l, low + 0.003, -0.41], [h, low + 0.003, -0.41], [h, low + 0.003, 0], [l, low + 0.003, 0], tint(worn, 0.74))
  rect(x, low - 0.026, lip + 0.014, w + over * 2, 0.062, 0.036, p.wealth > 0.5 ? tint(wood, 1.2) : tint(wood, 0.95))
  const ends = [l + 0.12, h - 0.12], posts = w > 2.1 ? [ends[0], x, ends[1]] : ends
  if (stall === 'legs') {
    for (const X of posts) {
      rect(X, (low - 0.05 - 0.45) / 2, lip - 0.06, 0.075, low + 0.4, 0.075, tint(m.frame, 0.92))
      b.beam([X, low - 0.36, lip - 0.06], [X, low - 0.06, lip - 0.27], 0.05, 0.045, m.oak)
    }
    rect(x, low - 0.085, lip - 0.06, w - 0.1, 0.085, 0.05, m.oak)
    if (p.hand > 0) rect(x, 0.24, lip - 0.06, w - 0.2, 0.06, 0.045, m.oak)
  } else if (stall === 'struts') {
    for (const X of posts) b.beam([X, low - 0.44, 0.055], [X, low - 0.05, lip * 0.78], 0.072, 0.072, m.oak)
  } else if (stall === 'falling') {
    // Hinged at the sill. A hooked iron stay at each side holds it level.
    for (const X of [l - 0.01, h + 0.01]) {
      b.rod([X, low + lip * 1.05, 0.13], [X, low + 0.01, lip - 0.05], 0.009, iron, 5)
      b.ball(X, low + lip * 1.05, 0.13, 0.036, 0.036, 0.036, iron, null, 6)
    }
    for (const X of posts) rect(X, low - 0.045, lip / 2 + 0.02, 0.06, 0.03, lip * 0.86, iron, 'metal')
  } else if (stall === 'bulk') {
    // Boarded in to the ground, with stock kept inside it.
    const n = max(3, round(w / 0.24)), a = w / n
    for (let i = 0; i < n; i++)
      rect(l + (i + 0.5) * a, low / 2 - 0.2, lip - 0.05, a - 0.006, low + 0.3, 0.04, tint(wood, 0.8 + 0.28 * abs(sin(i * 2.7 + p.seed))))
    for (const X of [l, h]) rect(X, low / 2 - 0.2, lip / 2, 0.04, low + 0.3, lip - 0.06, tint(wood, 0.78))
    for (const y of [0.16, low - 0.16]) rect(x, y, lip - 0.02, w, 0.075, 0.032, tint(wood, 0.72))
  }
}

// The timbers that carry a roof over a window: a brace from the wall to
// near the lip, straight or sawn to a curve.
function brackets(b, xs, y, lip, low, bent, c) {
  for (const X of xs) {
    b.beam([X, y - 0.02, 0.02], [X, low - 0.05, lip - 0.04], 0.07, 0.085, c)
    const foot = low - 0.56
    if (!bent) b.beam([X, foot, 0.03], [X, low - 0.06, lip * 0.76], 0.058, 0.066, c)
    else for (let i = 0; i < 4; i++) {
      const at = (t) => [X, foot + (low - 0.06 - foot) * sin(t * PI / 2), 0.03 + lip * 0.8 * (1 - cos(t * PI / 2))]
      b.beam(at(i / 4), at((i + 1.05) / 4), 0.062, 0.075, c)
    }
  }
}

// The roof over a window w wide, its middle at x. It leaves the wall at
// height y and comes down to `low` at the lip, `lip` metres out.
export function cover(b, kind, { x, w, y, low, lip, seed, wealth = 0.5, slope = 0.5, tone = 0.5, colour, oak = 0x5d4330, face = 0.02 }) {
  if (!kind || kind === 'none') return
  const r = rng((seed ^ 0x2b7e15) >>> 0)
  const l = x - w / 2, h = x + w / 2
  const run = lip - face, fall = y - low, length = hypot(run, fall), pitch = atan2(fall, run)
  const at = (t) => [y - fall * t, face + run * t]
  const xs = w > 2.5 ? [l + 0.09, x, h - 0.09] : [l + 0.09, h - 0.09]
  const c = weathered[floor(tone * weathered.length)]
  if (kind === 'shutter') {
    // The upper leaf of the shutters, hung from the head of the window and
    // held up by a prop at each side or by irons from above.
    const paint = colour ?? c, n = max(3, round(length / 0.2)), a = length / n
    for (let i = 0; i < n; i++) {
      const [v, z] = at((i + 0.5) / n)
      b.box(x, v, z, w, 0.032, a - 0.006, tint(paint, 0.86 + 0.26 * r()), [pitch, 0, 0.004 * (r() - 0.5)], 'wood')
    }
    for (const X of [l + w * 0.17, x + (r() - 0.5) * 0.1, h - w * 0.17]) {
      const [v, z] = at(0.5)
      b.box(X, v - 0.03, z, 0.09, 0.03, length - 0.05, tint(paint, 0.78), [pitch, 0, 0], 'wood')
    }
    for (const X of [l + w * 0.17, h - w * 0.17]) {
      const [v, z] = at(0.24)
      b.box(X, v + 0.02, z, 0.045, 0.01, length * 0.48, iron, [pitch, 0, 0], 'metal')
    }
    for (const X of [l + 0.05, h - 0.05]) {
      const [v, z] = at(0.9)
      if (slope < 0.5) b.beam([X, low - 0.68, 0.08], [X, v - 0.02, z], 0.036, 0.036, tint(oak, 1.2))
      else b.rod([X, y + 0.42, 0.03], [X, v + 0.02, z], 0.009, iron, 5)
    }
    return
  }
  if (kind === 'cloth') {
    // Canvas over a pole, laced at the back, with a belly in the middle.
    const cloth = canvas[floor(tone * canvas.length)], n = 8, k = 4
    const p = (i, j) => {
      const u = i / n, t = j / k, [v, z] = at(t)
      return [span(l, h, u), v - 0.075 * sin(u * PI) ** 0.8 * sin(t * PI) - 0.012 * sin(u * PI * 7 + seed) * t, z]
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < k; j++)
        b.face(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), tint(cloth, 0.94 + 0.05 * sin(i * 3 + j)), 'cloth', [w / n / 0.54, length / k / 0.45])
      const hem = (q, s) => [q[0], q[1] - 0.12 - 0.022 * sin(s * 2.3 + seed), q[2] + 0.012 * sin(s * 1.7)]
      const a = p(i, k), d = p(i + 1, k)
      b.face(hem(a, i), hem(d, i + 1), d, a, tint(cloth, 0.86), 'cloth', [w / n / 0.54, 0.26])
    }
    b.rod([l - 0.09, low - 0.005, lip], [h + 0.09, low - 0.005, lip], 0.018, tint(oak, 1.25), 6)
    for (const X of [l - 0.04, h + 0.04]) {
      b.rod([X, low - 0.42, 0.04], [X, low - 0.012, lip - 0.02], 0.015, tint(oak, 1.1), 5)
      b.rod([X, y + 0.3, 0.02], [X, low + 0.01, lip], 0.006, 0xa88d62, 4)
    }
    return
  }
  brackets(b, xs, y, lip, low, slope > 0.55, oak)
  const under = 0.03
  b.face([l, y - under, face], [h, y - under, face], [h, low - under, lip], [l, low - under, lip], tint(oak, 0.7))
  for (let X = l + 0.24; X < h - 0.1; X += 0.42) b.beam([X, y - 0.05, face], [X, low - 0.055, lip + 0.015], 0.045, 0.05, tint(oak, 0.85))
  if (kind === 'boards') {
    // Weatherboards, each lapped over the one below it.
    const n = max(3, round(length / 0.23)), a = length / n
    for (let i = n - 1; i >= 0; i--) {
      const [v, z] = at((i + 0.55) / n)
      b.box(x + 0.02 * (r() - 0.5), v + 0.012, z, w + 0.07 * r(), 0.022, a + 0.045, tint(c, 0.8 + 0.4 * r()), [pitch - 0.07, 0, 0.007 * (r() - 0.5)], 'wood')
    }
    for (const X of [l, h]) b.beam([X, y - 0.005, face], [X, low - 0.005, lip], 0.03, 0.085, tint(c, 0.75))
  } else if (kind === 'tiles') {
    const t = tiles[floor(tone * tiles.length)]
    b.face([l - 0.03, y + 0.02, face], [h + 0.03, y + 0.02, face], [h + 0.03, low + 0.02, lip + 0.05], [l - 0.03, low + 0.02, lip + 0.05], t, 'tiles', [w / 2.1, length / 1.5], [0.8, 0.8, 1, 1])
    // The bottom course shows the thickness of each tile.
    const n = round(w / 0.165)
    for (let i = 0; i < n; i++)
      b.box(span(l - 0.03, h + 0.03, (i + 0.5) / n), low + 0.012 + 0.006 * r(), lip + 0.03, 0.16, 0.017, 0.12, tint(0xa35f43, 0.72 + 0.4 * r()), [pitch, 0, 0.03 * (r() - 0.5)])
    for (const X of [l - 0.03, h + 0.03]) b.beam([X, y, face], [X, low, lip + 0.04], 0.03, 0.07, oak)
    b.box(x, y + 0.045, face + 0.03, w + 0.06, 0.05, 0.08, 0xb9ab95, [0.5, 0, 0])
  } else {
    // Lead, dressed over rolls. It weathers to a dull grey.
    const lead = [0x74787a, 0x6a6c6c, 0x7f8079][seed % 3]
    b.face([l, y + 0.012, face], [h, y + 0.012, face], [h, low + 0.012, lip], [l, low + 0.012, lip], lead, 'base', undefined, [0.86, 0.9, 1, 0.98])
    const n = max(2, round(w / 0.62))
    for (let i = 0; i <= n; i++) {
      const X = span(l + 0.02, h - 0.02, i / n)
      b.rod([X, y + 0.014, face], [X, low + 0.014, lip], 0.017, tint(lead, 1.08), 6)
    }
    b.rod([l, low + 0.002, lip], [h, low + 0.002, lip], 0.018, tint(lead, 0.92), 6)
    b.box(x, low - 0.035, lip - 0.02, w, 0.06, 0.05, wealth > 0.7 ? 0x7a4a30 : oak, null, 'wood')
  }
}

// Where the roof over a shop window goes, on a house whose floor above
// starts at `ceiling` and which has no ledge for Will to climb.
export function shelter(p, ceiling = 2.84) {
  const y = min(ceiling - 0.04, headOf(p) + 0.1 + p.slope * 0.12)
  // A shutter may stand level. A roof must throw off the rain. Either
  // leaves room for a man in a hat.
  const fall = p.cover === 'shutter' ? 0.02 + p.slope * 0.2 : p.reach * (0.3 + p.slope * 0.2)
  return { y, low: max(2.13, y - fall), lip: p.reach }
}
