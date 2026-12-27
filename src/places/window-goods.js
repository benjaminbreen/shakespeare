// What stands in a shop window in October 1593. Each shop's seed chooses one
// of several ways of setting out its stock, and then the counts, sizes,
// colours and gaps within it, so two men of one trade do not look alike.
// The caller draws the board, pole, shelf, back and frame.
//
// Positions are in the front's own metres: x along it, y up, +z towards the
// street, z = 0 the face of the wall.
import { Vector3 } from 'three'
import { rng } from '../motion.js'
import { TAU, tone, grid, soft, revolve, tube, ring, path, tipped, glove, gloveTie, heap } from './shapes.js'
import { turned, scales, splitLoaf } from './turnery.js'
import { brownLoaf, manchetLoaf } from './victuals/bread.js'
import { coarser } from './victuals/kit.js'
import { balance } from './goods.js'
import { plate } from './plate.js'
import { quires, goose, inkhorn as inkpot, pounce, parchmentBond, writingSlope, ledgerFittings } from './stationery.js'
import { penknife } from './ironware.js'
import { silverSpoon, goldChain, ringRoll } from './silver.js'
import { jug, bottle, chafing, pipkin, pile, dish, greens, browns } from './earthenware.js'
import { orchard } from './produce.js'
import { panel as print } from './house-cloth.js'
import { unmark } from '../things/labels.js'
import { stock, each, dealing } from '../things/stock.js'
import { printed, unbound, bill, ballad } from '../things/books.js'
import { of, on, stitches, cord, tassel, strokes, tally, merchant, strip, scatter, fly, wasp, sewn, seal } from '../things/fine/details.js'
import * as ware from '../things/fine/grocery.js'
import { onCloth, clothStuff, foldedCloth, boltCloth } from './cloth-near.js'

const { sin, cos, abs, floor, ceil, round, min, max, sqrt, hypot, PI } = Math
const pick = (r, a) => a[floor(r() * a.length)]
const span = (a, b, t) => a + (b - a) * t
const between = (r, a, b) => a + (b - a) * r()

const oak = 0x7d5434, ash = 0xbd9060, iron = 0x4a4541, brass = 0xbd8b3e, hemp = 0xbc9763,
  linen = 0xd9ceb2, paper = 0xd8ccab, straw = 0xc29a52, leather = 0x6b4128
const madder = 0x8f3527, woad = 0x36516f, weld = 0xb99232, green = 0x50663a, crimson = 0x761f2b,
  sable = 0x2e2927, tawny = 0x9c612e, murrey = 0x5d2b41, russet = 0x754731, grey = 0x827b6f
const rich = [madder, woad, weld, green, crimson, sable, tawny, murrey, 0xc7a46c, 0x6f8a8c, 0xa9544a]
const wools = [russet, grey, 0x5c4b3a, woad, madder, green, sable, 0xb9a684, 0x8d6c46]
const coarse = [russet, grey, 0xb6a482, 0x6e5a43, 0x98825f]
const dull = [0x5c4a3b, 0x4a4540, 0x6b5a48, 0x3e3430, 0x735038, 0x56574a, 0x8a7a64, 0x66393a, 0x45505c]

// ---- the window

// Several pieces that are one thing for sale: a pair of gloves, a pie on its
// dish. Everything else is labelled by the function that draws it.
const as = (c, kind, draw, o) => stock(c.b, kind, draw, { made: c.made, ...o })

// Places along the front, some left bare when trade is poor.
function bays(c, typical, keep = c.full, l = c.l, h = c.h) {
  const r = c.r, wide = h - l - 0.06
  const edge = min(0.17, typical * 0.45)
  // A very wide front is not stocked any fuller, only spread further.
  const n = max(1, floor(min(wide, 2.25) / typical + r() * 0.5))
  // They are set out between the posts of the window, not behind them, unless
  // they are too wide for that.
  const all = [], posts = (c.posts || []).filter((x) => x > l + 0.12 && x < h - 0.12)
  const ends = [l + 0.03, ...(typical < (wide / (posts.length + 1)) * 1.1 ? posts : []), h - 0.03]
  for (let k = 1; k < ends.length; k++) {
    const from = ends[k - 1], to = ends[k], till = (x) => round((n * (x - ends[0])) / wide)
    const sizes = Array.from({ length: till(to) - till(from) }, () => 0.7 + 0.6 * r())
    const total = sizes.reduce((a, s) => a + s, 0)
    let x = from
    for (const s of sizes) {
      const w = (s / total) * (to - from)
      all.push({ x: max(from - 0.03 + edge, min(to + 0.03 - edge, x + w / 2)), w, i: all.length })
      x += w
    }
  }
  // A wide place with a post before it is cut down to its larger side.
  if (ends.length === 2) for (const q of all) for (const X of posts) {
    const from = q.x - q.w / 2, to = q.x + q.w / 2
    if (X <= from || X >= to) continue
    const [a, z] = X - from > to - X ? [from, X] : [X, to]
    q.x = (a + z) / 2
    q.w = z - a
  }
  const kept = all.filter(() => r() < keep * c.thin)
  return kept.length ? kept : [pick(r, all)]
}
// A depth on the board, 0 at the back and 1 at the lip, for a thing of depth d.
const deep = (c, t, d = 0) => span(c.back + 0.03 + d / 2, c.lip - 0.02 - d / 2, t)
// How tall a thing may stand on the board at depth z.
function clear(c, z) {
  let top = c.high - 0.04
  if (c.shelf && z < -0.02) top = min(top, c.shelf - 0.03)
  if (c.rail && z < -0.06) top = min(top, c.rail - 0.05)
  return top - c.low
}
const onShelf = (c) => c.shelf + 0.017
const shelfRoom = (c) => (c.rail && c.rail > c.shelf ? c.rail - 0.04 : c.high - 0.03) - onShelf(c)
// The level things hang from, and the lowest their ends may reach.
function hanging(c) {
  const top = c.rail ?? c.high - 0.09
  const z = c.rail ? -0.18 : c.back + 0.11
  const floorY = c.shelf && c.shelf < top ? c.shelf + 0.04 : c.low + 0.2
  return { top, z, drop: top - floorY, floorY }
}
// Without a pole, a lath along the back to hang from.
function lath(c, t, x0 = c.l + 0.04, x1 = c.h - 0.04) {
  if (!c.rail) c.b.box((x0 + x1) / 2, t.top + 0.012, t.z - 0.02, x1 - x0, 0.026, 0.02, oak, null, 'wood')
}

// Large things with much on them are cut less finely, to keep them light.
const lightly = (k, draw) => (c, ...a) => {
  const near = c.b.near, was = near?.fine
  if (near) near.fine *= k
  draw(c, ...a)
  if (near) near.fine = was
}

// ---- cloth

const folded = each((c) => ({ Broker: 'oldcloth', Weaver: 'web' })[c.trade] || 'piece', foldedCloth)
// A length laid on the board and let fall over its front edge.
const over = each((c) => (c.trade === 'Broker' ? 'oldcloth' : 'hung'), (c, x, w, color, { from = 0.32, drop = between(c.r, 0.16, 0.42), stripe, y = c.low } = {}) => {
  const { b, r, lip } = c
  const z0 = max(c.back + 0.06, lip - from), phase = r() * 6, folds = between(r, 2, 3.6)
  const flat = lip - z0, turn = 0.05, total = flat + turn + drop
  // Three rows on the board, five round the edge and the rest falling.
  const along = (j) => j < 3 ? (flat * j) / 3 : j < 8 ? flat + (turn * (j - 3)) / 4 : flat + turn + (drop * (j - 7)) / 8
  const rows = b.near ? 36 : 15, step = (v) => (b.near ? v * total : along(round(v * 15)))
  const cloth = (u, v) => {
    const s = step(v)
    const fall = max(0, s - flat - turn) / drop
    const wave = sin(u * folds * TAU + phase)
    const gather = 1 - 0.16 * fall * (1 - fall * 0.5)
    const X = x + (u - 0.5) * w * gather
    if (s <= flat) return [X, y + 0.012 + 0.007 * wave * (s / flat), z0 + s]
    if (s <= flat + turn) {
      const a = ((s - flat) / turn) * PI / 2
      return [X, y - 0.02 + 0.034 * cos(a) + 0.005 * wave, lip + 0.028 * sin(a)]
    }
    const hem = fall * 0.028 * sin(u * 7 + phase)
    return [X, y - 0.02 - fall * (drop - 0.02) + hem, lip + 0.034 + (0.032 + 0.026 * wave) * sqrt(fall)]
  }
  of(b, b.near ? clothStuff(c) : b.stuff, () => grid(b, 12, rows, cloth, color, 'cloth', {
    size: [w, total],
    shade: (u, v) => {
      const fall = max(0, step(v) - flat - turn) / drop
      const band = stripe && (b.near ? abs(step(v) - flat - turn - drop * 0.75) < drop / 18 : round(v * 15) === 13)
      return (band ? 1.7 : 1) * (0.94 + 0.2 * fall * sin(u * folds * TAU + phase))
    },
  }))
  if (!b.near) return
  const top = (X, f) => {
    const s = max(0, min(flat, (f + 0.5) * flat))
    return [x + X, y + 0.012 + 0.007 * sin((X / w + 0.5) * folds * TAU + phase) * (s / (flat || 1)), z0 + s]
  }
  const front = (X, k) => {
    const u = X / w + 0.5, wave = sin(u * folds * TAU + phase), fall = max(0.02, min(1, 1 - k))
    return [x + X * (1 - 0.16 * fall * (1 - fall * 0.5)), y - 0.02 - fall * (drop - 0.02) + fall * 0.028 * sin(u * 7 + phase), lip + 0.034 + (0.032 + 0.026 * wave) * sqrt(fall)]
  }
  if (c.trade !== 'Broker' && b.near.some(0.85)) {
    const list = b.near.pick([linen, weld, crimson, sable, green].filter((n) => n !== color))
    for (const u of [1 / 12, 11 / 12]) strip(b, path(rows, (v) => { const p = cloth(u, v); return [p[0], p[1] + 0.0016, p[2] + 0.0016] }), 0.009, list, [1, 0, 0], 0.0004)
    b.near.tell('A selvage in another colour runs down each edge.')
  }
  onCloth(c, top, front, w, color, { tied: false, edge: false })
})
// A length thrown over the pole, the long end to the street.
const swag = each('hung', (c, x, w, color, front, behind = front * between(c.r, 0.35, 0.7)) => {
  const { b, r } = c, t = hanging(c)
  const phase = r() * 6, folds = between(r, 1.6, 2.8), total = front + behind
  of(b, b.near ? clothStuff(c) : b.stuff, () => grid(b, 12, 14, (u, v) => {
    const s = v * total - behind
    const out = abs(s), side = s > 0 ? 1 : -1
    const k = min(1, out / 0.07), fall = out / (s > 0 ? front : behind)
    const wave = sin(u * folds * TAU + phase + side)
    const wide = w * (0.7 + 0.3 * min(1, fall * 1.6))
    const depth = c.rail ? side * (0.03 * k + 0.008) : s > 0 ? 0.036 * k : -0.008
    return [x + (u - 0.5) * wide + 0.012 * fall * sin(phase),
      t.top + 0.028 * (1 - k * k) - out + 0.022 * sin(u * 5 + phase) * fall,
      t.z + depth + 0.032 * wave * k * (0.4 + fall)]
  }, color, 'cloth', {
    size: [w, total],
    shade: (u) => 0.95 + 0.38 * sin(u * folds * TAU + phase + 1),
  }))
  if (!b.near) return
  // A place on the side to the street, `down` below the pole.
  const face = (u, down, out = 0.002) => {
    const k = min(1, down / 0.07), fall = down / front, wave = sin(u * folds * TAU + phase + 1)
    return [x + (u - 0.5) * w * (0.7 + 0.3 * min(1, fall * 1.6)) + 0.012 * fall * sin(phase),
      t.top + 0.028 * (1 - k * k) - down + 0.022 * sin(u * 5 + phase) * fall,
      t.z + (c.rail ? 0.03 * k + 0.008 : 0.036 * k) + 0.032 * wave * k * (0.4 + fall) + out]
  }
  const list = b.near.pick([linen, weld, crimson, sable].filter((n) => n !== color))
  if (b.near.some(0.8)) {
    for (const u of [0.035, 0.965]) strip(b, path(20, (q) => face(u, q * front)), 0.008, list, [1, 0, 0], 0.0005)
    b.near.tell('A selvage in another colour runs down each edge.')
  }
  if (b.near.some(0.5)) {
    const u = b.near.pick([0.18, 0.8]), at = face(u, front * 0.72, 0.012)
    cord(b, [face(u, front * 0.72 - 0.05), at], 0.001, 0xbc9763)
    on(b, at, [0, 0.1, 1], 0, () => seal(b, 0.014, { lead: true, device: b.near.pick([0, 1, 2, 3]) }))
    b.near.tell('A lead cloth-seal hangs on a cord from the length.')
  }
  if (b.near.some(0.6)) {
    // The end, left in a fringe of its own threads.
    for (let i = 0; i <= 60; i++) {
      const p = face(i / 60, front, 0), long = b.near.between(0.008, 0.02)
      b.rod(p, [p[0] + b.near.between(-0.003, 0.003), p[1] - long, p[2]], 0.0007, i % 4 ? color : tone(color, 1.35), 3)
    }
    b.near.tell('The cut end is frayed into a short fringe.')
  }
})
const bolt = each('bolt', boltCloth)
// The loose end of a bolt, let down from its top in soft folds and left to
// lie on the board.
function tail(c, x, z, h, wide, color, to) {
  const { b, r } = c, phase = r() * 6
  const run = max(0.05, to - z), total = h + run
  grid(b, 10, 16, (u, v) => {
    const s = v * total, down = min(1, s / h), on = max(0, s - h)
    const wave = sin(u * TAU * 2.3 + phase)
    const width = wide * (0.55 + 0.45 * down)
    const Y = s < h ? c.low + 0.012 + (h - 0.012) * (1 - down) ** 1.25 : c.low + 0.012 + 0.012 * sin(on * 40) * on / run
    return [x + (u - 0.5) * width * (1 + 0.3 * on / run) + 0.02 * sin(phase + v * 4),
      Y + 0.008 * wave * (s < h ? 1 - down : 1) + (s >= h ? 0.008 * wave : 0),
      z + on + 0.04 * sin(down * PI / 2) * (s < h ? down : 0) + (s >= h ? 0.04 : 0) + 0.014 * wave * down]
  }, color, 'cloth', { size: [wide, total], shade: (u) => 0.98 + 0.26 * sin(u * TAU * 2.3 + phase) })
}
// A roll lying front to back, its wound end to the street.
const lying = each((c) => (c.trade === 'Weaver' ? 'web' : 'roll'), (c, x, y, z, rad, long, color) => {
  const { b } = c
  tipped(b, x, y + rad * 0.94, z, PI / 2, 0, 0, () => {
    // Close by, the end is flat and every turn of the cloth shows in it.
    if (b.near) of(b, clothStuff(c), () => {
      revolve(b, 0, -long / 2, 0, [[0, 0.01, 0.7], [0.004, rad * 0.9, 0.8], [0.02, rad], [long / 2, rad * 1.02], [long - 0.012, rad], [long - 0.002, rad * 0.965], [long, rad * 0.9], [long, 0.004]], color, 'cloth', 14)
      const turns = rad / 0.0065
      for (const [k, wide, light] of [[0, 0.0013, 0.42], [0.5, 0.0019, 1.12]]) tube(b, path(150, (t) => {
        const a = (t * turns + k) * TAU, q = rad * (0.955 - 0.86 * t) + 0.0012 * sin(a * 2 + 9 * t)
        return [sin(a) * q, long / 2 + 0.0002 + (k ? 0.0004 : 0), cos(a) * q]
      }), wide, tone(color, light), 'cloth', 3)
    })
    else of(b, b.stuff, () => revolve(b, 0, -long / 2, 0, [[0, 0.01, 0.7], [0, rad * 0.5, 0.9], [0.004, rad * 0.9, 0.8], [0.02, rad],
      [long / 2, rad * 1.03], [long - 0.02, rad], [long - 0.004, rad * 0.92, 0.75], [long, rad * 0.72, 1.2],
      [long - 0.006, rad * 0.62, 0.5], [long + 0.002, rad * 0.44, 1.2], [long - 0.006, rad * 0.32, 0.5], [long + 0.002, 0.008]],
    color, 'cloth', 14))
    // The heart of the roll is closed.
    if (b.near) b.ball(0, long / 2, 0, 0.012, 0.003, 0.012, tone(color, 0.4), null, 8)
  })
  if (!b.near) return
  const Y = y + rad * 0.94
  const round1 = (a, f, out = 0) => [x + sin(a) * (rad * 1.02 + out), Y + cos(a) * (rad * 1.02 + out), z + f * long]
  // Across the top of the roll is a place a little round from the crown.
  onCloth(c, (X, f) => round1(max(-1.3, min(1.3, X / rad)), f * 0.96, 0.001), (X, k) => [x + X * 0.7, Y - rad * 0.8 + k * rad * 1.3, z + long / 2 + 0.004], rad * 2.1, color, { tied: false, edge: false })
  if (b.near.some(0.5)) {
    for (const f of [-0.28, 0.26]) {
      strip(b, path(64, (t) => round1(t * TAU, f, 0.0006 - rad * 0.006)), 0.01, hemp, [0, 0, 1], 0.0007)
      const k = round1(0.25, f, 0.003)
      b.ball(...k, 0.01, 0.006, 0.01, hemp, null, 8)
      for (const e of [-1, 1]) strip(b, [k, round1(0.38, f + e * 0.022, 0.002), round1(0.52, f + e * 0.04, 0.001)], 0.005, hemp, [0, 0, 1], 0.0005)
    }
    b.near.tell('The roll is tied in two places.')
  }
})
// Lace wound on a spool or on a card, with the loose end run out on the
// board: two sound edges, openwork between and a scalloped end.
const lace = each('lace', (c, x, y, z, color = linen) => {
  const { b, r } = c
  const card = r() < 0.45, work = floor(r() * 3), R = 0.0372
  // The way the lace runs: over the spool or card, down and along the board.
  const run = card
    ? [[0.0088, -0.04], [0.009, 0.02], [0.0084, 0.042], [0.0028, 0.052], [0.0026, 0.085], [0.0028, 0.114]]
    : [-0.9, -0.3, 0.3, 0.9, 1.45, 1.95].map((q) => [0.036 + cos(q) * R, sin(q) * R]).concat([[0.008, 0.047], [0.0028, 0.062], [0.0028, 0.114]])
  const lengths = run.slice(1).reduce((all, p, i) => [...all, all[i] + hypot(p[0] - run[i][0], p[1] - run[i][1])], [0]), long = lengths.at(-1)
  // u is across it, from -1 to 1, and s is how far along.
  const at = (u, s, up = 0) => {
    let i = 1
    while (i < run.length - 1 && lengths[i] < s) i++
    const t = max(0, min(1.2, (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1])))
    return [x + u * 0.031, y + span(run[i - 1][0], run[i][0], t) + up, z + span(run[i - 1][1], run[i][1], t)]
  }
  if (card) {
    b.box(x, y + 0.0042, z - 0.004, 0.082, 0.0075, 0.094, 0xcbb98e)
  } else {
    b.cyl(x, y + 0.036, z, 0.034, 0.034, 0.07, tone(color, 0.55), 8, [0, 0, PI / 2], 'cloth')
    for (const s of [-1, 1]) b.cyl(x + s * 0.04, y + 0.038, z, 0.039, 0.039, 0.006, oak, 8, [0, 0, PI / 2], 'wood')
  }
  if (!b.near) {
    grid(b, 4, 7, (u, v) => at(u * 2 - 1, v * long, 0.0004), color, 'cloth', { shade: (u, v) => ((round(u * 4) + round(v * 7)) % 2 ? 0.66 : 1.12) })
    for (let i = 0; i < 4; i++)
      b.face(at(-1 + i / 2, long), at(-0.75 + i / 2, long + 0.014), at(-0.75 + i / 2, long + 0.014), at(-0.5 + i / 2, long), color, 'base')
    return
  }
  // Behind the threads, the dark of the board or of the turns below.
  if (card) of(b, 'plain', () => grid(b, 2, 8, (u, v) => at(u * 2 - 1, v * 0.082, -0.0006), tone(color, 0.5)))
  const gilt = color !== linen && work !== 1
  const line = (pts, thick = 0.00075, col = color) => tube(b, pts, thick, col, 'base', 3)
  of(b, 'linen', () => {
    for (const u of [-1, -0.88, 0.88, 1]) line(path(26, (t) => at(u, t * long, 0.0008)), abs(u) === 1 ? 0.0011 : 0.0007)
    const cell = 0.0155, rows = floor(long / cell), step = long / rows
    for (let j = 0; j < rows; j++) {
      const s = (j + 0.5) * step
      if (work === 0) {
        // Wheels of six spokes, joined edge to edge.
        for (const u of [-0.47, 0.47]) {
          line(path(12, (t) => at(u + sin(t * TAU) * 0.36, s + cos(t * TAU) * step * 0.45, 0.001)), 0.0008)
          for (let k = 0; k < 3; k++) {
            const q = (k / 3) * PI
            line([at(u - sin(q) * 0.34, s - cos(q) * step * 0.43, 0.001), at(u + sin(q) * 0.34, s + cos(q) * step * 0.43, 0.001)], 0.0005)
          }
          b.ball(...at(u, s, 0.0012), 0.0028, 0.0018, 0.0028, color)
        }
        line([at(-0.11, s, 0.001), at(0.11, s, 0.001)])
      } else if (work === 1) {
        // A net of diamonds, knotted where the bars cross.
        for (const e of [-1, 1]) for (const k of [-0.5, 0.5]) line(path(4, (t) => at(k - 0.38 * e + 0.76 * e * t, s - step / 2 + step * t, 0.001)), 0.0007)
        for (const u of [-0.5, 0, 0.5]) b.ball(...at(u, u ? s : s - step / 2, 0.0012), 0.0032, 0.002, 0.0032, color)
      } else {
        // Fans one above another, with a bar between.
        for (const u of [-0.45, 0.45]) {
          line(path(8, (t) => at(u - cos(t * PI) * 0.4, s - step * 0.4 + sin(t * PI) * step * 0.75, 0.001)), 0.0008)
          for (const k of [-0.28, 0, 0.28]) line([at(u, s - step * 0.4, 0.001), at(u + k, s + step * (k ? 0.14 : 0.33), 0.001)], 0.0005)
        }
        line([at(-0.88, s - step / 2, 0.001), at(0.88, s - step / 2, 0.001)], 0.0006)
      }
    }
    // The edge: scallops, each with a picot or two.
    for (let i = 0; i < 4; i++) {
      const u = -0.75 + i / 2
      line(path(10, (t) => at(u - cos(t * PI) * 0.25, long + sin(t * PI) * 0.013, 0.0008)), 0.001)
      for (const k of [-0.13, 0, 0.13]) b.ball(...at(u + k, long + (k ? 0.0125 : 0.0148), 0.0008), 0.0026, 0.0018, 0.0026, color)
    }
  })
  if (gilt) {
    of(b, 'metal', () => line(path(60, (t) => at(0.68 * (1 + 0.14 * sin(t * 70)), t * long, 0.0016)), 0.0006, 0xd6b45a))
    b.near.tell('A gilt thread is worked down one side of the lace.')
  } else b.near.tell(['The openwork is small wheels, with a scalloped edge.', 'The openwork is a knotted net, with a scalloped edge.', 'The openwork is rows of little fans, with a scalloped edge.'][work])
  if (b.near.some(0.45)) {
    const head = at(0.3, long - 0.008, 0.005)
    of(b, 'metal', () => {
      b.rod([head[0] - 0.012, y + 0.002, head[2] + 0.004], head, 0.0006, 0xc79a45, 5)
      b.ball(...head, 0.0036, 0.0034, 0.0036, 0xc79a45)
    })
    b.near.tell('A brass pin holds down the loose end.')
  }
})
// A bound book lying flat, its leaves to the street and its spine within.
const book = each((c, x, y, z, w, h, d, cover) => (c.trade === 'Mercer' && cover === leather ? 'ledger' : 'book'), (c, x, y, z, w, h, d, cover, turn = 0) => {
  const { b } = c
  b.local(x, y, z, turn, () => {
    for (const s of [0.004, h - 0.004]) soft(b, 0, s, 0, w, 0.008, d, cover, 'cloth', { e1: 0.6, e2: 0.14, n: 8, m: 2 })
    b.box(0, h / 2, -d / 2 + 0.008, w * 0.98, h, 0.016, cover, null, 'cloth')
    b.box(0, h / 2, 0, w - 0.016, h - 0.014, d - 0.012, paper)
    for (let k = 1; k < 4; k++) b.box(0, 0.007 + k * (h - 0.014) / 4, d / 2 - 0.0055, w - 0.018, 0.0016, 0.001, 0x9c8d6c)
    b.box(w * 0.22, h / 2, d / 2 - 0.004, 0.012, h + 0.002, 0.004, leather)
    if (c.trade === 'Mercer' && cover === leather) ledgerFittings(b, w, h, d)
  })
}, (c, x, y, z, w, h, d, cover) => (c.trade === 'Mercer' && cover === leather ? {} : { thing: printed }))
// Shears lying open.
const shears = each('shears', (c, x, y, z, turn) => {
  const { b } = c
  b.local(x, y + 0.008, z, turn, () => {
    for (const s of [-1, 1]) {
      tube(b, [[s * 0.028, 0, 0.07], [s * 0.012, 0, 0.02], [0, 0, 0]], 0.006, iron, 'metal', 4)
      b.beam([0, 0.001 * s, 0], [-s * 0.035, 0.001 * s, -0.13], 0.006, 0.016, 0x8d8c89, 'metal')
      ring(b, s * 0.038, 0, 0.092, 0.024, 0.0055, iron, 'metal', 8, true)
    }
    b.cyl(0, 0.004, 0, 0.007, 0.007, 0.012, brass, 6, null, 'metal')
    if (!b.near) return
    of(b, 'metal', () => {
      // The steel laid along each edge, the rivet and the cutler's mark.
      for (const s of [-1, 1]) b.beam([-s * 0.003, 0.001 * s + 0.004, -0.006], [-s * 0.037, 0.001 * s + 0.004, -0.128], 0.0018, 0.0022, 0xd6d4cc, 'metal')
      b.ball(0, 0.011, 0, 0.008, 0.004, 0.008, 0xd9b765)
    })
    on(b, [-0.0085, 0.0095, -0.031], [0, 1, 0], -1.31, () => strokes(b, merchant(b.near.r), { size: 0.009, thick: 0.0007, color: 0x1c1a19 }))
    b.near.tell('A maker’s mark is struck into one blade.')
    if (b.near.some(0.5)) {
      cord(b, [[0.012, 0.012, -0.004], [0, 0.0135, 0.006], [-0.016, 0.006, 0.016], [-0.03, -0.004, 0.035], [-0.05, -0.006, 0.03]], 0.0007, b.near.pick([linen, crimson, woad]))
      b.near.tell('A snipped thread is caught by the rivet.')
    }
  })
})

// ---- mercer, draper, haberdasher, tailor, broker, weaver

function mercer(c, v) {
  const { b, r } = c
  const own = Array.from({ length: 4 }, () => pick(r, rich))
  const dye = () => (r() < 0.78 ? pick(r, own) : pick(r, rich))
  const t = hanging(c)
  if (v === 0) {
    // Bolts on end, with lace and a pattern book before them.
    for (const s of bays(c, 0.36)) {
      const rad = min(between(r, 0.072, 0.11), s.w / 2 - 0.02)
      const z = max(-0.02 + r() * 0.03, c.back + 0.1)
      const h = min(between(r, 0.38, 0.72), clear(c, z) - 0.05)
      const x = s.x + (r() - 0.5) * 0.06, color = dye()
      let loose = false
      as(c, 'bolt', () => {
        bolt(c, x, c.low, z, h, rad, color, (r() - 0.5) * 0.04)
        if (c.lip - z > 0.22 && r() < 0.4) tail(c, x + 0.02, z + rad * 0.6, h - 0.01, rad * 1.7, color, c.lip - 0.16)
        else loose = true
      }, { color })
      if (loose && c.lip > 0.26 && r() < 0.7) {
        const front = deep(c, 0.95, 0.17)
        if (r() < 0.55) folded(c, s.x, c.low, front, min(s.w - 0.03, 0.27), between(r, 0.045, 0.09), 0.16, dye(), { turn: (r() - 0.5) * 0.2 })
        else for (let k = 0; k < 2; k++) lace(c, s.x + (k - 0.5) * 0.11, c.low, front - 0.03, r() < 0.7 ? linen : 0xc9a85a)
      }
    }
  } else if (v === 1) {
    // Lengths shown hanging, velvets folded below.
    lath(c, t)
    for (const s of bays(c, 0.46, max(0.45, c.full - 0.15))) {
      const w = min(0.34, s.w - 0.05)
      swag(c, s.x, w, dye(), min(t.drop - 0.04, between(r, 0.4, 0.85)))
    }
    for (const s of bays(c, 0.36)) {
      const z = deep(c, 0.82, 0.24), h = between(r, 0.035, 0.13)
      folded(c, s.x, c.low, z, min(0.34, s.w - 0.03), h, min(0.24, c.lip - c.back - 0.1), dye(), { layers: h > 0.08 ? 3 : 2 })
      if (r() < 0.35) lace(c, s.x, c.low + h, z - 0.03)
    }
  } else {
    // A few good pieces, one silk left to run over the edge.
    const slots = bays(c, 0.44)
    const run = floor(r() * slots.length)
    slots.forEach((s, i) => {
      const w = min(0.4, s.w - 0.04)
      if (i === run) {
        over(c, s.x, w * 0.85, dye(), { stripe: r() < 0.5, from: 0.4 })
        const z = max(c.back + 0.09, c.lip - 0.4)
        bolt(c, s.x, c.low + 0.016, z, min(0.4, clear(c, z) - 0.05), 0.058, dye())
        return
      }
      const d = min(between(r, 0.26, 0.36), c.lip - c.back - 0.08)
      let y = c.low
      for (let k = 0, n = 1 + floor(r() * 3); k < n; k++) {
        const h = between(r, 0.035, 0.065)
        folded(c, s.x, y, deep(c, 0.7, d), w - k * 0.02, h, d, dye(), { turn: (r() - 0.5) * 0.14 })
        y += h
      }
    })
    if (r() < 0.8) {
      // The pattern book, at the end of the board.
      const x = r() < 0.5 ? c.l + 0.13 : c.h - 0.13
      if (slots.every((q) => abs(q.x - x) > q.w / 2 + 0.06)) book(c, x, c.low, deep(c, 0.55, 0.22), 0.2, 0.04, 0.22, leather, 0.2)
    }
  }
  if (c.shelf) {
    for (const s of bays(c, 0.3, c.full * 0.8)) {
      const k = r()
      if (k < 0.45) lying(c, s.x, onShelf(c), -0.235, between(r, 0.05, 0.075), 0.27, dye())
      else if (k < 0.75) folded(c, s.x, onShelf(c), -0.23, min(0.26, s.w - 0.02), between(r, 0.05, min(0.12, shelfRoom(c))), 0.24, dye())
      else if (k < 0.82) lace(c, s.x, onShelf(c), -0.25, r() < 0.6 ? linen : 0xc9a85a)
      else book(c, s.x, onShelf(c), -0.24, 0.19, 0.05, 0.23, pick(r, [leather, crimson, sable]))
    }
  }
}

function draper(c, v) {
  const { b, r, poor } = c
  const set = poor ? coarse : wools
  const own = Array.from({ length: 4 }, () => pick(r, set))
  const dye = () => pick(r, own)
  const slots = bays(c, v === 1 ? 0.42 : 0.56)
  const hung = floor(r() * slots.length)
  slots.forEach((s, i) => {
    const w = min(0.52, s.w - 0.035)
    const d = min(between(r, 0.3, 0.42), c.lip - c.back - 0.08)
    if (i === hung) {
      over(c, s.x, min(0.44, w), dye(), { from: 0.42, stripe: false })
      if (r() < 0.6) folded(c, s.x, c.low + 0.022, max(c.back + d / 2 + 0.02, c.lip - 0.42), w, 0.09, d * 0.8, dye())
      return
    }
    if (v === 1) {
      // Broadcloths rolled and stacked, the ends outwards.
      const rad = between(r, 0.07, 0.095), n = max(1, floor(w / (rad * 2.05)))
      const rows = 1 + floor(r() * (poor ? 1.6 : 2.8))
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < n - j; k++) {
          const x = s.x + (k - (n - j - 1) / 2) * rad * 2.05
          lying(c, x, c.low + j * rad * 1.68, deep(c, 0.65, d) + (r() - 0.5) * 0.03, rad * between(r, 0.94, 1), d, dye())
        }
      return
    }
    if (v === 2 && r() < 0.45 && clear(c, 0) > 0.5) {
      const z = max(0, c.back + 0.1)
      for (const k of [-1, 1])
        if (r() < 0.8) bolt(c, s.x + k * 0.09, c.low, z + 0.02 * k, min(clear(c, z) - 0.04, between(r, 0.5, 0.8)), 0.078, dye(), k * 0.015)
      return
    }
    let y = c.low
    for (let k = 0, n = 1 + floor(r() * (poor ? 2 : 4)); k < n; k++) {
      const h = between(r, 0.065, 0.095)
      if (y + h - c.low > clear(c, deep(c, 0.55, d))) break
      folded(c, s.x + (r() - 0.5) * 0.02, y, deep(c, 0.6, d), w - r() * 0.04, h, d, dye(), { turn: (r() - 0.5) * 0.09 })
      y += h
    }
  })
  if (v === 2) {
    // The ell wand and the shears.
    const z = c.lip - 0.05, x = between(r, c.l + 0.5, c.h - 0.5)
    as(c, 'rod', () => {
      const long = min(0.9, c.h - c.l - 0.2)
      b.cyl(x, c.low + 0.008, z, 0.008, 0.008, long, ash, 6, [0, 0, PI / 2], 'wood')
      if (!b.near) return
      const L = ware.lot(), Y = c.low + 0.008
      // Nails of the yard, two and a quarter inches, cut round the wand.
      for (let i = 1, X = x - long / 2 + 0.057; X < x + long / 2 - 0.02; i++, X += 0.057)
        L.line(path(14, (t) => [X, Y + cos(t * TAU) * 0.0083, z + sin(t * TAU) * 0.0083]), i % 4 ? 0.0009 : 0.0019, 0x3a2414, 4)
      L.draw(b, 'wood')
      of(b, 'metal', () => {
        for (const k of [-1, 1]) b.cyl(x + k * (long / 2 - 0.012), Y, z, 0.0092, 0.0092, 0.026, brass, 14, [0, 0, PI / 2])
      })
      b.near.tell('The nails of the measure are cut round the wand, every fourth one deeper.')
      if (b.near.some(0.6)) {
        of(b, 'plain', () => b.ball(x - long * 0.18, Y + 0.0078, z, 0.012, 0.0018, 0.009, 0x6a1c18))
        b.near.tell('A dab of red on it shows where the measure was tried.')
      }
    })
  }
  if (c.shelf && !poor)
    for (const s of bays(c, 0.45, c.full * 0.75))
      folded(c, s.x, onShelf(c), -0.24, min(0.4, s.w - 0.04), min(shelfRoom(c), between(r, 0.06, 0.17)), 0.27, dye(), { layers: 3 })
}

// A hat. Its crown sits on y and the brim spreads from there. The forms are
// the tall sugar-loaf, the low crown with a wide brim, the gathered bonnet,
// the flat knitted cap and the night cap.
const crowns = {
  tall: [[0.003, 0.01, 0.5], [0.004, 0.088, 0.55], [0.012, 0.089, 0.8], [0.06, 0.079], [0.11, 0.067], [0.142, 0.056, 1.1], [0.16, 0.036, 1.15], [0.164, 0, 1.1]],
  broad: [[0.003, 0.01, 0.5], [0.004, 0.088, 0.55], [0.012, 0.087, 0.8], [0.052, 0.084], [0.083, 0.072, 1.1], [0.098, 0.044, 1.2], [0.101, 0]],
  bonnet: [[0.002, 0.01, 0.5], [0, 0.086, 0.6], [0.02, 0.083, 0.6], [0.033, 0.124], [0.058, 0.133, 1.1], [0.083, 0.102, 1.2], [0.092, 0.05, 0.9], [0.087, 0.014, 0.6], [0.091, 0]],
  cap: [[0.002, 0.01, 0.5], [0, 0.092, 0.6], [0.006, 0.099], [0.027, 0.097, 1.05], [0.031, 0.083, 0.6], [0.046, 0.11], [0.07, 0.108, 1.1], [0.083, 0.078, 1.15], [0.086, 0, 1.1]],
  nightcap: [[0.002, 0.01, 0.5], [0, 0.089, 0.6], [0.004, 0.095], [0.028, 0.093, 1.05], [0.031, 0.084, 0.6], [0.058, 0.082], [0.084, 0.065, 1.1], [0.098, 0.036, 1.15], [0.102, 0, 1.1]],
}
const hat = each('hat', (c, x, y, z, kind, color) => {
  const { b, r } = c
  const trim = pick(r, [weld, crimson, sable, linen, tawny]), lining = pick(r, [crimson, green, weld, woad])
  const way = floor(r() * 5), tallness = between(r, 0.86, 1.14), wide = between(r, 0.9, 1.08)
  const side = (r() < 0.5 ? -1 : 1) * between(r, 0.6, 1.25), up = r() < 0.4, plume = r() < 0.36, cock = r() < 0.45
  const phase = r() * 6
  const brimmed = kind === 'tall' || kind === 'broad'
  const sz = kind === 'broad' ? 0.94 : 1
  const rows = crowns[kind].map(([h, rad, sh], i) => [i > 2 && kind === 'tall' ? h * tallness : h, rad, sh])
  const radiusAt = (h) => {
    for (let i = 2; i < rows.length; i++) if (rows[i][0] >= h) return span(rows[i - 1][1], rows[i][1], (h - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0] || 1))
    return rows[2][1]
  }
  of(b, 'felt', () => revolve(b, x, y, z, rows, color, 'base', b.near ? 9 : 11, { sz, fold: kind === 'bonnet' ? 0.075 : 0, phase, lean: kind === 'bonnet' ? side * 0.14 : 0 }))
  // The brim, turned up at one side on some to show its lining.
  const rin = 0.085, rout = (kind === 'tall' ? 0.132 : 0.168) * wide
  const rim = (a, f) => {
    const lift = up ? max(0, cos(a - side)) ** 3 : 0
    const R = rin + (rout - rin) * f * (1 - 0.3 * lift)
    return [x + sin(a) * R, y + 0.066 * lift * f ** 1.3 + 0.003 * sin(a * 2 + phase) * f, z + cos(a) * R * sz]
  }
  if (brimmed) of(b, 'felt', () => {
    const lift = (p, h) => [p[0], p[1] + h, p[2]]
    grid(b, b.near ? 22 : 14, b.near ? 3 : 2, (u, v) => { const j = round(v * (b.near ? 3 : 2)) + (b.near || !v ? 0 : 1); return lift(rim(u * TAU, [1, 0.99, 0.55, 0][j]), [0.004, 0.009, 0.01, 0.012][j]) }, color, 'base', { round: true, shade: (u, v) => (v < 0.2 ? 1.2 : v > 0.9 ? 0.72 : 1) })
    if (b.near || up) grid(b, b.near ? 22 : 14, 2, (u, v) => { const j = round(v * 2); return lift(rim(u * TAU, [0, 0.55, 1][j]), [0.003, 0.001, 0.004][j]) }, up ? lining : color, 'base', { round: true, shade: (u, v) => 0.72 + 0.2 * v })
  })
  const bh = kind === 'bonnet' ? 0.052 : 0.028, br = radiusAt(bh) * (kind === 'bonnet' ? 1.03 : 1) + 0.002
  const bx = x + (kind === 'bonnet' ? side * 0.14 * bh : 0)
  const around = (a, h = bh, out = 0) => [bx + sin(a) * (radiusAt(h) + 0.002 + out), y + h, z + cos(a) * (radiusAt(h) + 0.002 + out) * sz]
  const flat = way > 2
  if (brimmed) {
    const bandColor = way === 1 ? (r() < 0.6 ? sable : linen) : way === 4 ? leather : trim
    if (!b.near) {
      if (way === 0 || way === 2) ring(b, bx, y + bh, z, br, 0.0055, bandColor, 'base', 11, true)
      else grid(b, 12, 1, (u, v) => around(u * TAU, bh - 0.009 + v * 0.018, 0.001), bandColor, 'base', { round: true })
      if (way === 3) b.box(bx + sin(side * 0.5) * (br + 0.004), y + bh, z + cos(side * 0.5) * br * sz + 0.004, 0.022, 0.022, 0.004, brass, [0, side * 0.5, 0], 'metal')
    } else if (way === 0 || way === 2) {
      // A twisted cord of two, or a plait of three.
      const n = way === 0 ? 2 : 3
      for (let k = 0; k < n; k++)
        cord(b, path(60, (t) => {
          const q = t * TAU * (way === 0 ? 20 : 12) + (k * TAU) / n
          return around(t * TAU, bh + 0.0036 * sin(q), 0.0026 + 0.0022 * cos(way === 0 ? q : q * 2))
        }), way === 0 ? 0.0032 : 0.0026, k && way === 2 ? tone(trim, 0.7) : trim)
      b.near.tell(way === 0 ? 'The band is a twisted cord.' : 'The band is plaited silk, in three strands.')
    } else {
      of(b, way === 4 ? 'leather' : 'silk', () => grid(b, 34, 3, (u, v) => {
        const crape = way === 1 ? 0.0024 * sin(u * 150 + v * 9) + 0.0014 * sin(u * 61 - v * 21) : 0
        return around(u * TAU, bh - 0.01 + v * 0.02 + crape * 0.5, 0.0014 + crape + (v > 0 && v < 1 ? 0.0012 : 0))
      }, bandColor, 'base', { round: true, shade: (u, v) => (way === 1 ? 0.85 + 0.3 * abs(sin(u * 75 + v * 4)) : v > 0.2 && v < 0.8 ? 1 : 0.75) }))
      if (way === 1) {
        for (const k of [-1, 1]) of(b, 'silk', () => strip(b, path(6, (t) => around(side + k * 0.06 + k * t * 0.2, bh - t * 0.02, 0.005 + t * 0.012)), 0.012, bandColor, [1, 0, 0]))
        b.near.tell('A band of crinkled cypress is tied round the crown.')
      }
      if (way === 3) {
        const a = side * 0.5
        on(b, around(a, bh, 0.006), [sin(a), 0.2, cos(a)], 0, () => of(b, 'metal', () => {
          for (const s of [-1, 1]) b.rod([-0.013, 0, s * 0.012], [0.013, 0, s * 0.012], 0.0022, brass, 6), b.rod([s * 0.013, 0, -0.012], [s * 0.013, 0, 0.012], 0.0022, brass, 6)
          b.rod([-0.013, 0.002, 0], [0.01, 0.002, 0.001], 0.0014, brass, 5)
        }))
        b.near.tell('The band is fastened with a brass buckle.')
      }
      if (way === 4) {
        for (let k = 0; k < 26; k++) {
          const a = (k / 26) * TAU
          of(b, 'metal', () => b.ball(...around(a, bh, 0.0032), 0.0085, 0.0085, 0.0085, 0xc99f45))
        }
        b.near.tell('The leather band is set with gilt studs.')
      }
    }
  }
  if (kind === 'cap') of(b, 'felt', () => b.ball(x, y + 0.089, z, 0.022, 0.014, 0.022, color))
  if (plume && kind !== 'cap' && kind !== 'nightcap') {
    // An ostrich feather curls over; a cock's stands in a sickle.
    const col = cock ? pick(r, [0x233a30, 0x2b2623, 0x6b3a26]) : pick(r, [linen, crimson, weld, sable])
    const a = side, tall = cock ? 0.17 : 0.13
    const spine = (t) => {
      const out = radiusAt(bh) + 0.014 + (cock ? 0.02 * t + 0.035 * t * t : 0.03 * t)
      const swing = a + (a > 0 ? 1 : -1) * t * t * (cock ? 1.15 : 0.9)
      return [bx + sin(swing) * out, y + bh + tall * sin(t * (cock ? 2.1 : 2.3)), z + cos(swing) * out * sz]
    }
    const half = (t) => (cock ? 0.02 : 0.034) * sin(PI * min(1, t * 0.86 + 0.08))
    if (!b.near) grid(b, 2, 7, (u, v) => { const p = spine(v); return [p[0] + (u - 0.5) * 2 * half(v), p[1], p[2] + 0.002] }, col)
    else of(b, 'feather', () => {
      const n = b.near.level < 1 ? 18 : 34
      tube(b, path(14, spine), (v) => 0.0019 * (1 - v) + 0.0004, tone(col, 1.25), 'base', 5)
      for (let i = 1; i < n; i++) {
        const t = i / n, p = spine(t), q = spine(min(1, t + 0.02))
        const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...d) || 1
        // Out to each side of the quill, leaning towards its tip.
        for (const k of [-1, 1]) {
          const s = [(-d[1] / l) * k, (d[0] / l) * k], w = half(t) * (0.8 + 0.4 * b.near.r())
          const lean = cock ? 0.8 : 0.5 + 0.3 * sin(i * 7), curl = cock ? 0.004 : 0.024
          tube(b, path(2, (e) => [p[0] + (s[0] * e + (d[0] / l) * lean * e) * w, p[1] + (s[1] * e + (d[1] / l) * lean * e) * w - curl * e * e, p[2] + (d[2] / l) * w * lean * e + 0.006 * e * e * sin(i * 3)]),
            (v) => (cock ? 0.0013 : 0.001) * (1 - v * 0.7), i % 7 ? col : tone(col, 1.3), 'base', 3)
        }
      }
      b.near.tell(cock ? 'A cock’s tail feather is stuck in the band.' : 'An ostrich feather curls from the band.')
    })
  }
  if (b.near) {
    if (brimmed && up) b.near.tell('The brim is turned up on one side to show the lining.')
    if (brimmed && b.near.some(0.45)) {
      sewn(b, path(64, (t) => { const p = rim(t * TAU, 0.91); return [p[0], p[1] + 0.0115, p[2]] }), tone(color, 1.9), 0.0007)
      b.near.tell('The brim is stitched round near its edge.')
    }
    if (brimmed && b.near.some(0.3)) {
      // The price chalked on the brim, in tallies. A guess at a shopman’s way.
      const p = rim(-side * 0.35, 0.56)
      on(b, [p[0], p[1] + 0.012, p[2]], [0, 1, 0], -side * 0.35, () => strokes(b, tally(b.near.pick([3, 4, 6, 7])), { size: 0.024, thick: 0.0018, color: 0xe6e0d0 }))
      b.near.tell('A price is scored in chalk on the brim.')
    }
    if (kind !== 'cap' && kind !== 'nightcap' && b.near.some(0.3)) {
      const a = -side * 0.55, p = around(a, bh, 0.008)
      on(b, p, [sin(a), 0.15, cos(a)], 0, () => of(b, 'metal', () => {
        b.lathe(0, 0, 0, [[0, 0], [0, 0.012], [0.003, 0.0125], [0.004, 0.009], [0.002, 0]], 0xc99f45)
        for (let k = 0; k < 8; k++) b.ball(sin((k / 8) * TAU) * 0.0105, 0.004, cos((k / 8) * TAU) * 0.0105, 0.004, 0.004, 0.004, 0xe0b95c)
        of(b, 'glaze', () => b.ball(0, 0.004, 0, 0.0095, 0.007, 0.0095, b.near.pick([0x7a1c24, 0x1f4a3a, 0xd8d0c0])))
      }))
      b.near.tell('A small brooch with a set stone is pinned to the hat.')
    }
    if (kind === 'nightcap') {
      // Four gores, the seams laid over with silk. Some have sprigs.
      const sewn = b.near.pick([0xc79a3a, 0xd9ceb2, 0x8f3527])
      for (let k = 0; k < 4; k++) {
        const a = k * PI / 2 + PI / 4
        stitches(b, path(12, (t) => { const h = span(0.033, 0.099, t); return around(a, h, 0.0012) }), { long: 0.0035, gap: 0.002, thick: 0.0008, color: sewn })
      }
      if (b.near.some(0.5)) {
        for (let k = -1; k <= 1; k++) {
          const a = k * 0.55, h = 0.058 + 0.008 * abs(k), p = around(a, h, 0.001)
          on(b, p, [sin(a), 0.3, cos(a)], 0, () => of(b, 'cord', () => {
            for (let j = 0; j < 5; j++) b.ball(sin((j / 5) * TAU) * 0.0055, 0.001, cos((j / 5) * TAU) * 0.0055, 0.0065, 0.0025, 0.0065, sewn)
            b.ball(0, 0.002, 0, 0.004, 0.003, 0.004, 0x50663a)
          }))
        }
        b.near.tell('Small flowers are worked in silk between the seams.')
      } else b.near.tell('The night cap is sewn in four parts, with silk over the seams.')
    }
    if (kind === 'cap' && b.near.some(0.6)) {
      stitches(b, path(40, (t) => [x + sin(t * TAU) * 0.099, y + 0.018, z + cos(t * TAU) * 0.099]), { long: 0.003, gap: 0.003, thick: 0.0007, color: tone(color, 1.6) })
      b.near.tell('The turned edge of the cap is run round with thread.')
    }
    if (c.trade === 'Broker' && brimmed && b.near.some(0.6)) {
      const a = side * 0.2, h = 0.062, p = around(a, h, 0.0006)
      on(b, p, [sin(a), 0.25, cos(a)], 0, () => of(b, 'cord', () => {
        for (let k = -3; k <= 3; k++) b.rod([-0.009, 0.0006, k * 0.0028], [0.009, 0.0006, k * 0.0028], 0.0009, trim, 4), b.rod([k * 0.0028, 0.001, -0.009], [k * 0.0028, 0.001, 0.009], 0.0008, tone(trim, 0.75), 4)
      }))
      b.near.tell('A moth hole in the crown has been darned in another colour.')
    } else if (brimmed && b.near.some(0.08)) {
      // A sprig of rosemary, worn for remembrance and at weddings.
      const a = -side * 0.2
      of(b, 'leaf', () => {
        for (let k = 0; k < 2; k++) {
          const tip = around(a + k * 0.14 - 0.07, 0.085 - k * 0.012, 0.016)
          const foot = around(a, bh, 0.006)
          b.rod(foot, tip, 0.0011, 0x6b5a3a, 4)
          for (let j = 1; j < 11; j++) {
            const p = [0, 1, 2].map((q) => span(foot[q], tip[q], j / 11))
            for (const s of [-1, 1]) b.rod(p, [p[0] + s * 0.008, p[1] + 0.006, p[2] + 0.002], 0.0011, j % 2 ? 0x5d7048 : 0x748a5c, 4)
          }
        }
      })
      b.near.tell('Someone has stuck a sprig of rosemary in the band.')
    }
  }
}, (c, x, y, z, kind, color) => ({ form: kind, color }))
const hatKinds = ['tall', 'broad', 'bonnet', 'cap', 'nightcap']
const felts = [0x2b2623, 0x3d3029, 0x6a4a33, 0x55514b, 0x7d2b27, 0x2f4158, 0x8a7350]
// A wooden block on a turned foot, for a hat to stand on.
function hatStand(c, x, z, h, kind, color) {
  const { b } = c
  revolve(b, x, c.low, z, [[0, 0.01], [0, 0.062, 0.8], [0.016, 0.06], [0.026, 0.018, 0.8], [h - 0.02, 0.016], [h, 0.078], [h + 0.05, 0.07], [h + 0.07, 0]], ash, 'wood', 8)
  hat(c, x, c.low + h, z, kind, color)
}
// A hank of ribbon, inkle tape or braided lace over the pole.
const hank = each('hank', (c, x, top, z, long, color, strands = 4) => {
  const { b, r } = c
  const form = floor(r() * 3), second = pick(r, [linen, crimson, weld, woad, sable])
  const fall = []
  for (let k = 0; k < strands; k++) {
    const off = (k - (strands - 1) / 2) * (form === 2 ? 0.009 : 0.013), l = long * between(r, 0.86, 1), phase = r() * 6
    fall.push({ pts: (n) => path(n, (t) => {
      const s = sin(PI * t)
      return [x + off + (t - 0.5) * 0.012 + 0.008 * sin(phase + t * 5) * s,
        top + 0.02 - 0.02 * abs(2 * t - 1) - l * (1 - abs(2 * t - 1) ** 1.6),
        z + (t - 0.5) * 0.04 + (k % 2) * 0.003]
    }) })
  }
  fall.forEach(({ pts }, k) => {
    const col = form === 1 && k % 2 ? second : color
    if (form === 2) {
      if (!b.near) tube(b, pts(7), 0.0055, col, 'cloth', 4, (u, v) => 1.15 - 0.3 * v)
      else of(b, 'cord', () => {
        // A flat lace of three strands, plaited.
        const line = pts(14)
        for (let j = 0; j < 3; j++) tube(b, path(90, (t) => {
          const p = along(line, t), q = t * 150 + (j * TAU) / 3
          return [p[0] + 0.0042 * sin(q), p[1], p[2] + 0.0018 * sin(q * 2)]
        }), 0.0022, j ? col : tone(col, 1.2), 'base', 3)
      })
      return
    }
    if (!b.near) strip(b, pts(6), form ? 0.011 : 0.014, col, [1, 0, 0], 0.0012, (u, v) => 1.15 - 0.3 * v, 4)
    else of(b, form ? 'linen' : 'silk', () => {
      const w = form ? 0.011 : 0.0135
      strip(b, pts(20), w, col, [1, 0, 0], 0.0007, (u, v) => 0.92 + 0.22 * sin(v * 17 + k))
      // The selvages, or the stripes woven into inkle.
      for (const e of form ? [-0.28, 0, 0.28] : [-0.46, 0.46]) strip(b, pts(20).map((p) => [p[0] + e * w, p[1], p[2] + 0.0009]), 0.0011, form ? second : tone(col, 1.35), [1, 0, 0], 0.0004)
    })
  })
  if (!b.near) return ring(b, x, top - 0.07, z, 0.022, 0.006, hemp, 'base', 8, true)
  const wide = strands * 0.0075 + 0.008
  of(b, 'cord', () => {
    for (const k of [0, 0.006]) tube(b, path(24, (t) => [x + sin(t * TAU) * wide, top - 0.066 - k, z + cos(t * TAU) * 0.024]), 0.0022, hemp, 'base', 4)
  })
  if (b.near.some(0.5)) {
    const at = [x + wide * 0.4, top - 0.1, z + 0.028]
    cord(b, [[x + wide * 0.3, top - 0.069, z + 0.025], [at[0], at[1] + 0.016, at[2]]], 0.0007, hemp)
    of(b, 'paper', () => b.box(...at, 0.024, 0.032, 0.001, paper))
    on(b, [at[0], at[1], at[2] + 0.001], [0, 0, 1], 0, () => strokes(b, merchant(b.near.r), { size: 0.02, thick: 0.0012 }))
    b.near.tell('A paper ticket with a merchant’s mark hangs from the tie.')
  }
  b.near.tell(form === 0 ? 'The ribbon has a brighter edge down each side.' : form === 1 ? 'The tapes are inkle, with stripes woven along them.' : 'These are flat braids of three strands.')
})
// The place a part of the way along a line of points.
function along(pts, t) {
  const i = min(pts.length - 2, floor(t * (pts.length - 1))), f = t * (pts.length - 1) - i
  return [0, 1, 2].map((k) => span(pts[i][k], pts[i + 1][k], f))
}
const partway = (a, c, t) => [span(a[0], c[0], t), span(a[1], c[1], t), span(a[2], c[2], t)]
// Points: laces with metal tags, a dozen tied in a bunch.
const points = each('points', (c, x, top, z, long) => {
  const { b, r } = c
  const color = pick(r, [sable, crimson, linen, woad, tawny, leather]), form = color === leather ? 2 : floor(r() * 2)
  const laces = []
  for (let k = 0; k < 12; k++) laces.push({ dx: (k - 5.5) * 0.0065 + (r() - 0.5) * 0.014, dz: (r() - 0.5) * 0.034, l: long * between(r, 0.78, 1), phase: r() * 6 })
  laces.forEach(({ dx, dz, l, phase }, k) => {
    const at = (t) => [x + dx * t ** 0.7 + 0.004 * sin(phase + t * 6) * t, top - 0.02 - (l - 0.02) * t, z + dz * t ** 0.7]
    const end = at(1), tip = [end[0] + dx * 0.04, end[1] - 0.024, end[2]]
    if (!b.near) {
      if (k % 3 === 2) return
      tube(b, [at(0), at(0.45), end], 0.0028, color, 'base', 3)
      b.rod(end, tip, 0.0026, brass, 4, 0.0012)
      return
    }
    of(b, form === 2 ? 'leather' : form ? 'silk' : 'cord', () => {
      if (form === 0) for (const e of [0, PI]) tube(b, path(44, (t) => { const p = at(t), q = t * 105 + e; return [p[0] + 0.0012 * sin(q), p[1], p[2] + 0.0012 * cos(q)] }), 0.0012, e ? tone(color, 1.18) : color, 'base', 3)
      else strip(b, path(14, at), form === 2 ? 0.0034 : 0.0052, color, [cos(phase * 0.5), 0, sin(phase * 0.5)], form === 2 ? 0.0012 : 0.0005, (u, v) => 0.9 + 0.2 * sin(v * 13 + k))
    })
    // The aglet: thin brass crimped round the lace, a little wider at the top.
    of(b, 'metal', () => {
      const tarnish = b.near.some(0.3) ? 0x8a6b33 : 0xc79a45
      b.rod(end, tip, 0.0021, tarnish, 8, 0.0011)
      for (const q of [0.1, 0.26]) b.rod(partway(end, tip, q), partway(end, tip, q + 0.06), 0.0025, tone(tarnish, 0.8), 8)
    })
  })
  // The head of the bunch, bound round with thread.
  if (!b.near) b.cyl(x, top - 0.03, z, 0.01, 0.01, 0.02, color, 6, null, 'cloth')
  else of(b, 'cord', () => {
    b.cyl(x, top - 0.03, z, 0.0075, 0.009, 0.026, color, 10)
    for (let i = 0; i < 6; i++) tube(b, path(20, (t) => [x + sin(t * TAU) * 0.0092, top - 0.027 - i * 0.0028, z + cos(t * TAU) * 0.0092]), 0.0012, linen, 'base', 4)
    tube(b, [[x + 0.004, top - 0.043, z + 0.009], [x + 0.014, top - 0.07, z + 0.02], [x + 0.012, top - 0.1, z + 0.022]], 0.0008, linen, 'base', 4)
  })
  b.rod([x, top + 0.012, z], [x, top - 0.03, z], 0.004, hemp, 4)
  if (b.near) {
    b.near.tell('A dozen are bound together at the head with thread.')
    b.near.tell(form === 2 ? 'The points are thin thongs of leather, each tagged with brass.' : form ? 'These are ribbon points, each with a crimped brass tag.' : 'Each lace is twisted of two strands and tagged with brass.')
  }
})
// A purse, its neck near y + 0.09 for the strings it hangs by: a drawn pouch
// with tassels, one framed on a metal bar, a small netted one, or one of
// pinked leather with a flap.
const purse = each('purse', (c, x, y, z, color, size = 1) => {
  const { b, r } = c
  const form = floor(r() * 4), phase = r() * 6
  const second = pick(r, [weld, crimson, linen, sable, green].filter((q) => q !== color))
  const s = size
  const string = (pts, col = second, thick = 0.0025) => (b.near ? cord(b, pts, thick * 0.75, col) : tube(b, pts, thick, col, 'base', 3))
  if (form === 1) {
    // Framed: the bag hangs from a bar of iron or brass.
    const metal = r() < 0.5 ? brass : iron
    const rows = [[0.002, 0.02], [0.004, 0.058], [0.02, 0.07], [0.05, 0.06], [0.078, 0.044], [0.09, 0.046, 0.7]]
    revolve(b, x, y, z, rows.map(([h, q, sh]) => [h * s, q * s, sh]), color, 'cloth', 10, { sz: 0.4, fold: 0.04, phase })
    const bar = path(10, (t) => [x + (t - 0.5) * 0.11 * s, y + (0.092 + 0.012 * sin(PI * t)) * s, z])
    tube(b, bar, 0.0045 * s, metal, 'metal', 4)
    for (const e of [-1, 1]) b.ball(x + e * 0.055 * s, y + 0.092 * s, z, 0.012, 0.012, 0.012, metal, null, 6)
    b.ball(x, y + 0.11 * s, z, 0.011, 0.016, 0.011, metal, null, 6)
    if (b.near) {
      of(b, 'metal', () => {
        for (let i = 1; i < 9; i++) b.ball(x + (i / 9 - 0.5) * 0.11 * s, y + (0.092 + 0.012 * sin((PI * i) / 9)) * s, z + 0.005 * s, 0.0036, 0.0036, 0.003, metal === brass ? 0xe0b95c : 0x9a948c)
      })
      for (const e of [-1, 1]) tassel(b, x + e * 0.05 * s, y + 0.038 * s, z + 0.03 * s, 0.035 * s, second)
      b.near.tell(`The mouth is set on a frame of ${metal === brass ? 'brass' : 'iron'}, with a knob to open it.`)
    } else for (const e of [-1, 1]) b.rod([x + e * 0.05 * s, y + 0.036 * s, z + 0.03 * s], [x + e * 0.054 * s, y + 0.004, z + 0.036 * s], 0.005, second, 4, 0.008)
  } else if (form === 2) {
    // Netted silk, small and long, with a tassel under it.
    const up = 0.014
    const rows = [[0.002, 0.008], [0.012, 0.03], [0.032, 0.041], [0.052, 0.036], [0.066, 0.022], [0.072, 0.014, 0.6], [0.084, 0.022, 1.1]]
    const rad = (h) => { for (let i = 1; i < rows.length; i++) if (rows[i][0] >= h) return span(rows[i - 1][1], rows[i][1], (h - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])); return rows.at(-1)[1] }
    of(b, 'silk', () => revolve(b, x, y + up * s, z, rows.map(([h, q, sh]) => [h * s, q * s, sh]), color, 'cloth', 10, { phase }))
    if (b.near) {
      for (const e of [-1, 1]) for (let k = 0; k < 12; k++)
        cord(b, path(12, (t) => {
          const h = 0.004 + 0.066 * t, a = (k / 12) * TAU + e * t * 2.6, q = (rad(h) + 0.0011) * s
          return [x + sin(a) * q, y + (up + h) * s, z + cos(a) * q]
        }), 0.0009 * s, second)
      tassel(b, x, y + (up + 0.006) * s, z + 0.004, 0.03 * s, second)
      b.near.tell('It is netted of silk in a diamond mesh, with a tassel below.')
    } else b.ball(x, y + 0.008, z, 0.018, 0.016, 0.018, second, null, 6)
    for (const e of [-1, 1]) {
      string([[x, y + 0.087 * s, z + 0.02 * s], [x + e * 0.022 * s, y + 0.07 * s, z + 0.038 * s], [x + e * 0.03 * s, y + 0.04 * s, z + 0.046 * s], [x + e * 0.031 * s, y + 0.008, z + 0.049 * s]], second, 0.0022)
      b.ball(x + e * 0.031 * s, y + 0.008, z + 0.049 * s, 0.0085, 0.0085, 0.0085, second, null, 6)
    }
  } else {
    // A drawn pouch of leather or cloth, or a flat one with a flap.
    const rows = form === 0 ? [[0.002, 0.012], [0.005, 0.05], [0.028, 0.064], [0.058, 0.053], [0.078, 0.028], [0.089, 0.019, 0.6], [0.098, 0.027, 1.1], [0.108, 0.03], [0.104, 0.021, 0.35], [0.094, 0.003, 0.2]]
      : [[0.002, 0.03], [0.004, 0.056], [0.024, 0.064], [0.06, 0.056], [0.084, 0.044], [0.09, 0.038, 0.6], [0.094, 0.024, 0.5], [0.095, 0.003, 0.4]]
    const sz = form === 0 ? 0.62 : 0.42
    revolve(b, x, y, z, rows.map(([h, q, sh]) => [h * s, q * s, sh]), color, 'cloth', 10, { sz, fold: form === 0 ? 0.075 : 0.02, phase })
    const rad = (h) => { for (let i = 1; i < 6; i++) if (rows[i][0] >= h) return span(rows[i - 1][1], rows[i][1], (h - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])); return rows[5][1] }
    const face = (a, h, out = 0.0015) => [x + sin(a) * (rad(h) + out) * s, y + h * s, z + cos(a) * (rad(h) + out) * s * sz]
    if (form === 0) {
      tube(b, path(14, (t) => [x + sin(t * TAU) * 0.0215 * s, y + 0.089 * s, z + cos(t * TAU) * 0.014 * s]), 0.0028, second, 'base', 3)
      for (const e of [-1, 1]) {
        string([face(e * 0.2, 0.088, 0.004), face(e * 0.55, 0.066, 0.006), face(e * 0.75, 0.036, 0.009), [x + e * 0.056 * s, y + 0.012, z + 0.05 * s], [x + e * 0.064 * s, y + 0.008, z + 0.062 * s]])
        if (b.near) tassel(b, x + e * 0.065 * s, y + 0.022 * s, z + 0.064 * s, 0.03 * s, second)
        else b.ball(x + e * 0.064 * s, y + 0.008, z + 0.062 * s, 0.015, 0.015, 0.015, second, null, 6)
      }
      if (b.near) b.near.tell('Two drawstrings hang from the neck, each ending in a tassel.')
    } else {
      // The flap comes down from the mouth, scalloped, and buttons shut.
      grid(b, 12, 3, (u, v) => face((u - 0.5) * 2.1, 0.09 - v * (0.032 + 0.008 * abs(sin(u * PI * 4))), 0.0035),
        tone(color, 0.8), 'cloth', { shade: (u, v) => (v > 0.8 ? 0.75 : 1) })
      b.ball(...face(0, 0.06, 0.007), 0.011 * s, 0.011 * s, 0.007, second, null, 6)
      for (const e of [-1, 1]) {
        const end = [x + e * 0.064 * s, y + 0.014, z + 0.022 * s]
        string([face(e * 1.3, 0.082, 0.002), face(e * 1.4, 0.056, 0.01), [end[0], y + 0.034 * s, end[2]], end], tone(color, 0.65), 0.002)
        b.ball(...end, 0.008, 0.009, 0.008, tone(color, 0.65), null, 6)
      }
      if (b.near) {
        // Holes punched in rows, and a flower pricked in the middle.
        for (const [h, n] of [[0.02, 11], [0.031, 10]])
          for (let i = 0; i < n; i++) b.ball(...face(((i + 0.5) / n - 0.5) * 2, h, 0.0004), 0.0042, 0.0042, 0.0042, i % 2 ? 0x1d1410 : 0x32241a)
        for (let j = 0; j < 6; j++) b.ball(...face(sin((j / 6) * TAU) * 0.2, 0.046 + cos((j / 6) * TAU) * 0.008, 0.0004), 0.0036, 0.0036, 0.0036, 0x1d1410)
        stitches(b, path(30, (t) => face((t - 0.5) * 2, 0.064 - 0.006 * abs(sin(t * PI * 4)), 0.0045)), { long: 0.0028, gap: 0.0022, color: second })
        b.near.tell('The leather is pinked with rows of small holes below a scalloped flap.')
      }
    }
    if (b.near && b.near.some(0.25)) {
      of(b, 'metal', () => b.cyl(x + 0.075 * s, y + 0.0015, z + 0.032, 0.011, 0.011, 0.002, 0xb9bab6, 16))
      b.near.tell('A silver coin lies on the board beside it.')
    }
  }
}, (c, x, y, z, color) => ({ color }))
const kid = [0xc9a878, 0xd8c49c, 0x9a7048, 0x5a3f2e, 0x2f2825]
// A paper stuck with rows of brass pins. Each pin goes down through a fold at
// the head and comes up through another near the point.
const pins = each('pins', (c, x, y, z, turn) => {
  const { b, r } = c
  const sheet = pick(r, [0xc9b78f, 0xbda878, 0xc4b59a]), two = r() < 0.55, ink = r() < 0.5 ? 0x1f1a18 : 0x8c2a20
  b.local(x, y, z, turn, () => {
    b.box(0, 0.0015, 0, 0.12, 0.003, 0.092, sheet)
    const rows = two ? [-0.027, 0.029] : [0.004]
    rows.forEach((at) => {
      const half = 0.0115
      for (const k of [-half, half]) {
        b.box(0, 0.0038, at + k, 0.116, 0.0028, 0.0055, tone(sheet, 0.93))
        if (b.near) b.box(0, 0.0054, at + k - 0.0016, 0.116, 0.0008, 0.0016, tone(sheet, 1.08))
      }
      const n = b.near ? 17 : 5
      const gone = b.near && b.near.some(0.55) ? floor(b.near.r() * (n - 4)) : -9, many = gone < 0 ? 0 : 1 + floor(b.near.r() * 3)
      for (let i = 0; i < n; i++) {
        const u = -0.051 + (i * 0.102) / (n - 1) + (b.near ? (b.near.r() - 0.5) * 0.0016 : 0)
        const lean = b.near ? (b.near.r() - 0.5) * 0.0026 : 0
        const head = at - half - 0.0055, point = at + half + 0.0075
        if (i >= gone && i < gone + many) {
          // The holes where pins have been sold.
          for (const k of [-half, half]) of(b, 'plain', () => b.ball(u, 0.0056, at + k, 0.0022, 0.0006, 0.0022, 0x3a2c20))
          continue
        }
        const metal = b.near && b.near.some(0.06) ? 0x8d6c33 : 0xd6aa52
        if (!b.near) {
          b.box(u, 0.0055, (head + point) / 2, 0.0018, 0.0018, point - head, metal, null, 'metal')
          b.box(u, 0.006, head, 0.0045, 0.0045, 0.0045, metal, null, 'metal')
          continue
        }
        of(b, 'metal', () => {
          b.rod([u - lean, 0.0064, head], [u + lean, 0.0064, point - 0.005], 0.00065, metal, 5)
          b.rod([u + lean, 0.0064, point - 0.005], [u + lean * 1.3, 0.0052, point], 0.00065, metal, 5, 0.0001)
          // The head is a second wire wound twice round and struck.
          b.ball(u - lean, 0.0064, head, 0.0033, 0.003, 0.0031, metal)
          if (b.near.level === 1) tube(b, path(8, (t) => [u - lean + sin(t * TAU) * 0.0012, 0.0064 + cos(t * TAU) * 0.0012, head + 0.0019]), 0.00045, tone(metal, 0.8), 'base', 3)
        })
      }
      if (gone >= 0) b.near.tell('A few pins are gone from a row, leaving their holes in the paper.')
    })
    if (b.near) {
      on(b, [two ? 0 : 0.036, 0.0032, two ? 0.001 : -0.032], [0, 1, 0], 0, () => strokes(b, merchant(b.near.r), { size: two ? 0.016 : 0.019, thick: 0.0012, color: ink }))
      b.near.tell(`A maker’s mark is stamped on the paper in ${ink === 0x1f1a18 ? 'black' : 'red'}.`)
      if (b.near.some(0.2)) {
        of(b, 'metal', () => {
          tube(b, [[0.028, 0.0045, 0.043], [0.038, 0.004, 0.045], [0.048, 0.0045, 0.043], [0.056, 0.008, 0.039]], 0.0007, 0xc79a45, 'base', 4)
          b.ball(0.028, 0.0048, 0.043, 0.0034, 0.0032, 0.0032, 0xc79a45)
        })
        b.near.tell('One bent pin lies loose at the edge of the paper.')
      }
    }
  })
})

function haberdasher(c, v) {
  const { b, r, poor } = c
  const t = hanging(c)
  const some = () => pick(r, poor ? coarse : rich)
  const small = (x, z, w) => {
    const k = r()
    if (k < 0.34) {
      const col = pick(r, kid)
      for (let j = 0, n = w > 0.24 && r() < 0.6 ? 2 : 1; j < n; j++)
        as(c, 'gloves', () => {
          for (const s of [-1, 1]) glove(b, x + s * 0.072, c.low + j * 0.02, z - j * 0.015, s * 0.14, col)
          if (b.near && b.near.some(0.5)) gloveTie(b, x, c.low + j * 0.02, z - j * 0.015 - 0.085, 0.072, b.near.pick([crimson, woad, green, sable]))
        }, { color: col })
    } else if (k < 0.62) for (let j = -1; j <= 1; j += 2) purse(c, x + j * 0.064, c.low, z + (r() - 0.5) * 0.05, pick(r, [leather, sable, crimson, green, 0x8a6a40]), between(r, 0.85, 1.1))
    else if (k < 0.82) for (let j = 0, n = 2 + floor(r() * 2); j < n; j++) pins(c, x + (r() - 0.5) * 0.08, c.low + j * 0.009, z + (r() - 0.5) * 0.09, (r() - 0.5) * 0.7)
    else for (let j = 0; j < 4; j++) lace(c, x + (j % 2 - 0.5) * 0.1, c.low, z - 0.07 + floor(j / 2) * 0.11, some())
  }
  if (v === 0) {
    // Hats on blocks, ribbons overhead.
    for (const s of bays(c, 0.36)) {
      const z = max(deep(c, 0.45), -0.02), h = min(between(r, 0.08, 0.34), clear(c, z) - 0.2)
      hatStand(c, s.x, z, h, pick(r, hatKinds), pick(r, felts))
      if (c.lip > 0.34 && r() < 0.55) small(s.x, deep(c, 0.95, 0.12), s.w)
    }
    lath(c, t)
    for (const s of bays(c, 0.17, c.full * 0.65)) hank(c, s.x, t.top, t.z, min(t.drop - 0.05, between(r, 0.18, 0.4)), some())
  } else if (v === 1) {
    // Hats hung on pegs, small wares on the board.
    lath(c, t)
    for (const s of bays(c, 0.34)) {
      const y = t.top - 0.2 - (s.i % 2) * min(0.13, max(0, t.drop - 0.4))
      b.rod([s.x, y + 0.085, c.back], [s.x, y + 0.075, t.z + 0.01], 0.008, oak, 5)
      tipped(b, s.x, y + 0.04, t.z + 0.05, 0.75, 0, (r() - 0.5) * 0.3, () => hat(c, 0, 0, 0, pick(r, hatKinds.slice(0, 3)), pick(r, felts)))
    }
    for (const s of bays(c, 0.25)) small(s.x, deep(c, between(r, 0.6, 0.9), 0.16), s.w)
  } else {
    // Points and purses hung in a row, a hat or two among the trifles.
    lath(c, t)
    for (const s of bays(c, 0.14, c.full * 0.85)) {
      if (r() < 0.6) points(c, s.x, t.top, t.z, min(t.drop - 0.08, between(r, 0.22, 0.45)))
      else {
        const y = t.top - between(r, 0.2, min(0.36, t.drop - 0.02))
        tube(b, [[s.x - 0.015, y + 0.09, t.z], [s.x, t.top + 0.012, t.z], [s.x + 0.015, y + 0.09, t.z]], 0.003, hemp, 'base', 3)
        purse(c, s.x, y, t.z, pick(r, [leather, sable, crimson, 0x8a6a40]))
      }
    }
    let hats = 0
    for (const s of bays(c, 0.27)) {
      if (hats < 2 && r() < 0.3 && ++hats) hat(c, s.x, c.low, max(deep(c, 0.4), c.back + 0.19), pick(r, hatKinds), pick(r, felts))
      else small(s.x, deep(c, between(r, 0.5, 0.95), 0.16), s.w)
    }
  }
  if (c.shelf)
    for (const s of bays(c, 0.34, c.full * 0.7)) {
      if (shelfRoom(c) > 0.18 && r() < 0.7) hat(c, s.x, onShelf(c), -0.23, pick(r, hatKinds), pick(r, felts))
      else for (let j = 0; j < 3; j++) lace(c, s.x + (j - 1) * 0.09, onShelf(c), -0.27, some())
    }
}

// A garment hung flat from (x, y). rows are [drop, half width, depth of fold].
function garment(c, x, y, z, rows, color, phase, thick = 0.035) {
  const { b } = c
  grid(b, 20, rows.length - 1, (u, v) => {
    const [drop, half, fold = 0.01] = rows[round(v * (rows.length - 1))]
    const a = u * TAU
    const k = fold * sin(a * 5 + phase)
    return [x + sin(a) * (half + k * 0.6), y - drop + 0.008 * sin(a * 3 + phase) * v, z + cos(a) * (thick * (0.3 + min(1, drop * 5)) + k)]
  }, color, 'cloth', {
    round: true, size: [rows[2][1] * 4, rows.at(-1)[0]],
    shade: (u, v) => 0.9 + 0.2 * sin(u * TAU * 5 + phase) * min(1, v * 1.5) - 0.08 * (1 - v),
  })
}
// A sleeve, a leg or a finger of cloth along a line. Its rings are turned
// from one fixed side, so it does not pinch where the line runs upright.
function limb(b, pts, radius, color, skin = 'cloth', n = 9, shade, squash = 1) {
  const last = pts.length - 1
  grid(b, n, last, (u, v) => {
    const j = round(v * last), p = pts[j], a = pts[max(0, j - 1)], d = pts[min(last, j + 1)]
    const t = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], l = hypot(...t) || 1
    const sl = hypot(t[1], t[0]) || 1, side = [-t[1] / sl, t[0] / sl, 0]
    const over = [(t[1] * side[2] - t[2] * side[1]) / l, (t[2] * side[0] - t[0] * side[2]) / l, (t[0] * side[1] - t[1] * side[0]) / l]
    const g = u * TAU, rad = typeof radius === 'function' ? radius(v) : radius
    return [0, 1, 2].map((k) => p[k] + rad * (cos(g) * side[k] - sin(g) * over[k] * squash))
  }, color, skin, { round: true, shade, size: [0.2, 0.4] })
}
// A line of points made closer, for a limb.
const finer = (pts, n) => path(n, (t) => along(pts, t))
// A doublet: plain and braided, slashed to show a lining, pinked, or with a
// low belly. All have wings at the shoulders and tabs below the waist.
const doublet = each('doublet', lightly(0.5, (c, x, y, z, color, s = 1) => {
  const { b, r } = c
  const trim = pick(r, [sable, linen, tawny, weld]), under = pick(r, [linen, weld, crimson, sable].filter((q) => q !== color))
  const form = floor(r() * 4), phase = r() * 6
  const belly = form === 3 ? 0.03 : 0.006
  const rows = [[0, 0.03 * s], [0.012 * s, 0.082 * s], [0.045 * s, 0.14 * s], [0.13 * s, 0.128 * s], [0.24 * s, 0.108 * s], [0.335 * s, 0.096 * s, 0.003], [0.358 * s, 0.099 * s, 0.003]]
  // A place on the front, X from the middle and `drop` below the neck.
  const front = (X, drop, out = 0.002) => {
    let i = 1
    while (i < rows.length - 1 && rows[i][0] < drop) i++
    const k = max(0, min(1, (drop - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])))
    const half = span(rows[i - 1][1], rows[i][1], k), d = drop / s
    const sin_ = max(-0.97, min(0.97, X / half)), cz = sqrt(1 - sin_ * sin_)
    const swell = belly * s * max(0, 1 - (X / (0.07 * s)) ** 2) * max(0, 1 - ((d - 0.28) / 0.11) ** 2)
    return [x + X, y - drop, z + cz * (0.04 * s * (0.3 + min(1, drop * 5))) + swell + out]
  }
  grid(b, 24, 14, (u, v) => {
    const drop = v * 0.358 * s, a = u * TAU
    let i = 1
    while (i < rows.length - 1 && rows[i][0] < drop) i++
    const k = max(0, min(1, (drop - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])))
    const half = span(rows[i - 1][1], rows[i][1], k)
    if (cos(a) > 0.2) return front(half * sin(a), drop, 0)
    return [x + sin(a) * half, y - drop, z + cos(a) * 0.04 * s * (0.3 + min(1, drop * 5))]
  }, color, 'cloth', { round: true, size: [0.5, 0.36], shade: (u, v) => 0.93 + 0.1 * cos(u * TAU) - 0.06 * sin(u * TAU * 5 + phase) * v })
  // The tabs of the skirt, one by one.
  const tabs = 9
  for (let i = 0; i < tabs; i++) {
    const a = (i / tabs) * TAU + 0.02
    const at = (u, v) => {
      const g = a + (u - 0.5) * (TAU / tabs) * (0.94 - 0.2 * v * v), half = (0.101 + 0.028 * v) * s
      return [x + sin(g) * half, y - (0.352 + 0.062 * v * (1 - 0.18 * (u * 2 - 1) ** 2)) * s, z + cos(g) * (0.042 + 0.012 * v) * s]
    }
    grid(b, 2, 2, at, color, 'cloth', { shade: (u, v) => (v > 0.9 ? 0.8 : 0.96) + 0.08 * u })
    if (b.near && cos(a) > 0) sewn(b, [...path(4, (t) => at(0.08, t * 0.9)), ...path(4, (t) => at(0.08 + 0.84 * t, 0.9)), ...path(4, (t) => at(0.92, 0.9 - 0.9 * t))].map((p) => [p[0], p[1], p[2] + 0.0012]), tone(color, 1.7), 0.0006)
  }
  // The girdle seam, the collar band and a narrow edge of linen.
  tube(b, path(14, (t) => front((t - 0.5) * 0.19 * s, 0.345 * s, 0.003)), 0.005 * s, tone(color, 0.72), 'cloth', 3)
  revolve(b, x, y - 0.012 * s, z, [[0, 0.034 * s], [0.03 * s, 0.031 * s]], color, 'cloth', 10, { sz: 0.8 })
  ring(b, x, y + 0.018 * s, z, 0.029 * s, 0.0035, linen, 'cloth', 10, true)
  for (const k of [-1, 1]) {
    const arm = [[x + k * 0.118 * s, y - 0.05 * s, z], [x + k * 0.17 * s, y - 0.105 * s, z + 0.012], [x + k * 0.197 * s, y - 0.2 * s, z + 0.02],
      [x + k * 0.204 * s, y - 0.29 * s, z + 0.024], [x + k * 0.196 * s, y - 0.37 * s, z + 0.028]]
    const thick = (t) => (0.047 - 0.025 * t) * s
    limb(b, b.near ? finer(arm, 16) : arm, thick, color, 'cloth', 9, (u, v) => 0.92 + 0.1 * sin(v * 9))
    limb(b, [arm[4], [arm[4][0] + k * 0.001, arm[4][1] - 0.014 * s, arm[4][2]]], 0.024 * s, linen, 'cloth', 9)
    // The wing stands out over the head of the sleeve.
    tube(b, path(10, (t) => { const q = (t - 0.5) * 2.7; return [x + k * (0.11 + 0.052 * cos(q * 0.7)) * s, y - (0.062 - 0.035 * sin(q * 0.75) + 0.0) * s, z + 0.047 * s * sin(q)] }), (t) => (0.004 + 0.009 * sin(t * PI)) * s, trim === linen ? color : trim, 'cloth', 5)
    if (b.near) {
      for (let i = 0; i < 6; i++) {
        const p = along(arm, 0.62 + i * 0.062)
        b.ball(p[0] - k * thick(0.7 + i * 0.05) * 0.2, p[1], p[2] + thick(0.62 + i * 0.062) + 0.001, 0.008 * s, 0.008 * s, 0.006, trim, null, 8)
      }
    }
  }
  // Small covered buttons close set from the neck to the waist.
  const n = b.near ? 17 : 8
  for (let i = 0; i < n; i++) {
    const p = front(0, (0.025 + (i * 0.31) / (n - 1)) * s, 0.004)
    b.ball(p[0], p[1], p[2], (b.near ? 0.01 : 0.013) * s, (b.near ? 0.01 : 0.013) * s, 0.009, trim, null, b.near ? 8 : 6)
  }
  if (form === 1) {
    // Slashes down the breast, with the lining pulled through.
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
      const line = path(8, (t) => front(k * (0.026 + i * 0.02 - 0.004 * t) * s, (0.07 + 0.16 * t + 0.006 * i) * s, 0.002))
      tube(b, line, (v) => 0.0005 + (b.near ? 0.0038 : 0.0032) * sin(v * PI) * s, under, 'cloth', 3)
    }
  } else if (form === 2) {
    const rowsOf = b.near ? 7 : 3
    for (const k of [-1, 1]) for (let i = 0; i < rowsOf; i++) for (let j = 0; j < (b.near ? 5 : 2); j++) {
      const p = front(k * (0.02 + j * (b.near ? 0.017 : 0.04) + (i % 2) * 0.008) * s, (0.07 + i * (b.near ? 0.036 : 0.08)) * s, 0.0006)
      b.ball(p[0], p[1], p[2], 0.0046 * s, 0.0046 * s, 0.0016, tone(color, 0.35), null, 6)
    }
  } else {
    for (const k of [-1, 1]) for (const at of form === 0 ? [0.022, 0.06] : [0.022])
      tube(b, path(10, (t) => front(k * (at + 0.012 * sin(t * PI)) * s, (0.05 + 0.29 * t) * s, 0.0025)), 0.003 * s, trim === linen ? tone(color, 0.6) : trim, 'base', 3)
  }
  if (b.near) {
    // Eyelets at the waist for the points that hold up the hose.
    for (let i = -4; i <= 4; i++) if (i) of(b, 'cord', () => {
      const p = front(i * 0.018 * s, 0.331 * s, 0.003)
      tube(b, path(8, (t) => [p[0] + sin(t * TAU) * 0.0034, p[1] + cos(t * TAU) * 0.0034, p[2]]), 0.0012, linen, 'base', 3)
      b.ball(p[0], p[1], p[2] - 0.0006, 0.0042, 0.0042, 0.0012, 0x1d1410, null, 6)
    })
    b.near.tell(['Braid is laid down the breast beside the buttons.', 'The breast is slashed to show a lining of another colour.', 'The breast is pinked with rows of small holes.', 'It is padded low in front, in the peascod fashion.'][form])
    b.near.tell('Wings stand out at the shoulders and a row of tabs below the waist.')
    if (c.trade === 'Broker' && b.near.some(0.5)) {
      const p = front(0.05 * s, 0.2 * s, 0.003)
      grid(b, 3, 3, (u, v) => front(0.035 * s + u * 0.038 * s, (0.18 + v * 0.04) * s, 0.003), tone(color, 0.72), 'cloth')
      stitches(b, [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]].map(([u, v]) => front(0.037 * s + u * 0.034 * s, (0.183 + v * 0.034) * s, 0.0045)), { long: 0.004, gap: 0.003, thick: 0.0008, color: linen })
    }
  }
}), (c, x, y, z, color) => ({ color }))
// A peg or hook and a string up to the pole.
function hook(c, x, y, t) {
  const { b } = c
  b.rod([x, t.top, t.z], [x, y - 0.01, t.z], 0.004, iron, 4)
  b.beam([x - 0.08, y - 0.028, t.z], [x + 0.08, y - 0.028, t.z], 0.012, 0.016, ash, 'wood')
}
// Hose: breeches sewn to the stockings, round paned trunk hose over them,
// or full venetians to the knee.
const hose = each('hose', lightly(0.6, (c, x, y, z, color, long) => {
  const { b, r } = c
  const sway = (r() - 0.5) * 0.03, form = floor(r() * 3), phase = r() * 6
  const under = pick(r, [linen, weld, crimson, sable, tawny].filter((q) => q !== color))
  const knee = long * 0.6
  // The waistband, with its row of eyelets.
  revolve(b, x, y - 0.045, z, [[0, 0.09], [0.045, 0.086]], tone(color, 0.86), 'cloth', 12, { sz: 0.42 })
  for (const k of [-1, 1]) {
    const cx = x + k * 0.052
    if (form === 0) {
      revolve(b, cx, y - 0.17, z, [[0, 0.04, 0.75], [0.012, 0.052], [0.07, 0.062], [0.125, 0.05]], color, 'cloth', 11, { sz: 0.7, fold: 0.05, phase })
    } else if (form === 1) {
      // Trunk hose: the lining shows between the panes.
      const rows = [[0, 0.036], [0.01, 0.064], [0.055, 0.082], [0.1, 0.07], [0.135, 0.046]]
      revolve(b, cx, y - 0.175, z, rows.map(([h, q]) => [h, q * 0.9]), under, 'cloth', 11, { sz: 0.72, fold: 0.05, phase })
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3
        grid(b, 1, 6, (u, v) => {
          const j = v * 4, m = min(3, floor(j)), f = j - m, q = span(rows[m][1], rows[m + 1][1], f) + 0.001, h = span(rows[m][0], rows[m + 1][0], f), g = a + (u - 0.5) * 0.52
          return [cx + sin(g) * q, y - 0.175 + h, z + cos(g) * q * 0.72]
        }, color, 'cloth', { shade: (u) => 0.92 + 0.14 * u })
      }
      tube(b, path(14, (t) => [cx + sin(t * TAU) * 0.035, y - 0.175, z + cos(t * TAU) * 0.026]), 0.006, tone(color, 0.8), 'cloth', 3)
    } else {
      // Venetians, full at the hip and close at the knee.
      limb(b, finer([[x + k * 0.046, y - 0.045, z], [x + k * 0.063, y - 0.14, z], [x + k * 0.063 + sway * 0.4, y - knee * 0.72, z], [x + k * 0.058 + sway * 0.6, y - knee, z]], 12),
        (t) => 0.043 + 0.018 * sin(min(1, t * 1.3) * PI) - 0.014 * t, color, 'cloth', 11, (u) => 0.94 + 0.1 * sin(u * TAU * 4 + phase), 0.75)
      for (let i = 0; i < (b.near ? 4 : 2); i++) b.ball(x + k * 0.092 + sway * 0.6, y - knee + 0.012 + i * (b.near ? 0.016 : 0.03), z + 0.012, 0.009, 0.009, 0.009, under, null, 6)
    }
    // The stocking, from the thigh to the toe.
    const stock_ = form === 1 && b.near ? tone(color, 1.12) : color
    const leg = [[x + k * 0.053, y - (form === 2 ? knee - 0.01 : 0.16), z], [x + k * 0.062 + sway * 0.4, y - long * 0.6, z + 0.004],
      [x + k * 0.064 + sway * 0.7, y - long * 0.73, z - 0.004], [x + k * 0.064 + sway, y - long * 0.9, z], [x + k * 0.066 + sway, y - long * 0.945, z + 0.008],
      [x + k * 0.088 + sway, y - long * 0.985, z + 0.022], [x + k * 0.112 + sway, y - long, z + 0.03]]
    limb(b, b.near ? finer(leg, 18) : leg, (t) => (t < 0.3 ? 0.034 - 0.04 * t : t < 0.5 ? 0.022 + 0.04 * (t - 0.3) : max(0.013, 0.03 - 0.03 * (t - 0.5))) * (t > 0.97 ? 0.6 : 1), stock_, 'cloth', 9, null, 0.7)
    // The garter below the knee.
    tube(b, path(10, (t) => [x + k * 0.063 + sway * 0.55 + sin(t * TAU) * 0.0285, y - knee - 0.028, z + cos(t * TAU) * 0.022]), 0.0038, under, 'cloth', 3)
    if (b.near) {
      const gx = x + k * 0.063 + sway * 0.55, gy = y - knee - 0.028
      for (const e of [-1, 1]) strip(b, [[gx + k * 0.022, gy, z + 0.018], [gx + k * 0.032 + e * 0.006, gy - 0.02, z + 0.024], [gx + k * 0.03 + e * 0.014, gy - 0.05, z + 0.022]], 0.009, under, [1, 0, 0], 0.0006)
      b.ball(gx + k * 0.022, gy, z + 0.02, 0.012, 0.01, 0.009, under, null, 8)
    }
  }
  if (b.near) {
    of(b, 'cord', () => {
      for (let i = -3; i <= 3; i++) b.ball(x + i * 0.022, y - 0.018, z + 0.037 * sqrt(1 - (i * 0.022 / 0.09) ** 2) + 0.001, 0.005, 0.005, 0.002, linen, null, 6)
    })
    b.near.tell(['Full breeches are sewn to the stockings, with eyelets round the waist.', 'The trunk hose are cut in panes, with the lining showing between.', 'The venetians button at the side of each knee.'][form])
    if (b.near.some(0.45)) {
      // Clocks worked up the ankles of the stockings.
      const silk = b.near.pick([weld, linen, crimson].filter((q) => q !== color))
      for (const k of [-1, 1]) {
        const at = (t, e) => [x + k * 0.064 + sway * (0.7 + 0.3 * t) + e * (1 - t) * 0.01, y - long * (0.93 - 0.13 * t), z + 0.0135 + 0.002 * t]
        for (const e of [-1, 0, 1]) sewn(b, path(14, (t) => at(t * (e ? 0.6 : 1), e)), silk, 0.0009)
      }
      b.near.tell('Clocks are worked in silk up the ankles.')
    } else b.near.tell('Ribbon garters are tied below each knee.')
  }
}))
// A boot of the time: close to the leg, wrinkled at the ankle, seamed up the
// back, on a thin flat sole. Some tops are wide and turned down, some are
// short buskins, and some old legs have been given new feet.
function boot(c, x, y, z, turn, color) {
  const { b } = c, q = b.near
  const k = abs(sin((b.frame.elements[12] + b.frame.elements[14] * 3.1) * 7.3 + z * 83 + y * 191)) * 977 % 1
  const form = floor(k * 3), foot = form === 2 ? tone(color, 1.3) : color
  const was = q?.fine
  if (q) q.fine *= 0.3
  b.local(x, y, z, turn, () => {
    soft(b, 0, 0.03, 0.045, 0.078, 0.056, 0.19, foot, 'base', { e1: 0.85, e2: 0.75, floorAt: -0.8, n: q ? 14 : 10 })
    soft(b, 0, 0.0075, 0.045, 0.08, 0.007, 0.192, 0x3a2a1c, 'base', { e1: 0.3, e2: 0.75, n: 10 })
    const top = form === 1 ? 0.15 : 0.22
    // [height, radius], creased above the ankle.
    const rows = [[0.02, 0.037], [0.043, 0.0345], [0.052, 0.037], [0.061, 0.034], [0.07, 0.036], [0.079, 0.0345],
      [0.1, 0.037], [0.13, 0.044], [0.165, 0.039], [top, 0.043]].filter(([h]) => h <= top)
    revolve(b, 0, 0, -0.01, [...rows.map(([h, r]) => [h, r]), [top + 0.002, 0.038, 0.45], [top - 0.04, 0.001, 0.3]],
      color, 'base', q ? 14 : 10, q ? { fold: 0.025, phase: k * 40 } : {})
    // Turned down wide at the head, the paler flesh side out.
    const cuff = form === 1 ? [] : [[top - 0.056, 0.058], [top - 0.05, 0.06, 0.8], [top - 0.02, 0.052], [top + 0.006, 0.046], [top + 0.006, 0.041, 0.6]]
    if (cuff.length) revolve(b, 0, 0, -0.01, cuff, tone(color, 1.3), 'base', q ? 14 : 10)
    if (!q) return
    // A point on the leg, `a` round from the front.
    const leg = (a, h, out = 0.0012) => {
      let i = 1
      while (i < rows.length - 1 && rows[i][0] < h) i++
      const r = span(rows[i - 1][1], rows[i][1], max(0, min(1, (h - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]))))
      return [sin(a) * (r + out), h, -0.01 + cos(a) * (r + out)]
    }
    const seam = form === 1 ? top - 0.004 : top - 0.06
    sewn(b, path(36, (t) => leg(PI, 0.035 + (seam - 0.035) * t)), tone(color, 0.7), 0.0011)
    q.tell('One seam runs up the back of the leg.')
    if (form === 2) {
      sewn(b, path(30, (t) => leg(t * TAU, 0.04, 0.0016)), 0xc9b88e, 0.0008)
      q.tell('New feet have been sewn to the old legs.')
    } else if (form === 0) {
      q.tell('The wide tops are turned down, showing the pale side of the leather.')
    } else {
      sewn(b, path(30, (t) => leg(t * TAU, top - 0.008, 0.0002)), tone(color, 0.7), 0.0009)
      q.tell('They are short buskins, reaching only to the calf.')
    }
    if (q.some(0.4)) {
      // A patch over the toe joint, lying on the shape of the foot.
      const patch = (u, v) => {
        const X = (u - 0.5) * 0.034, Z = 0.077 + v * 0.03
        const cp = min(1, (abs(X / 0.039) ** (2 / 0.75) + abs((Z - 0.045) / 0.095) ** (2 / 0.75)) ** (0.75 / 2 / 0.85))
        return [X, 0.031 + 0.028 * sqrt(1 - cp * cp) ** 0.85 + 0.0006, Z]
      }
      grid(b, 6, 6, patch, tone(foot, 0.72))
      sewn(b, [...path(8, (t) => patch(t, 0)), ...path(8, (t) => patch(1, t)), ...path(8, (t) => patch(1 - t, 1)), ...path(8, (t) => patch(0, 1 - t))].map((p) => [p[0], p[1] + 0.0008, p[2]]), tone(foot, 1.5), 0.0005)
      q.tell('A patch covers a worn place over the toes.')
    }
  })
  if (q) q.fine = was
}

// What shows on a gown or a petticoat that has had one owner already.
function wornGown(c, x, y, z, long, color) {
  const { b } = c, q = b.near
  const front = (X, drop, out = 0.004) => [x + X, y - drop, z + 0.035 + 0.018 * min(1, drop / long) + out]
  if (q.some(0.6)) {
    // Faced down the front with fur.
    const fur = q.pick([0x6a4a33, 0x8a8178, 0x2b2623])
    of(b, 'fleece', () => {
      for (const s of [-1, 1]) tube(b, path(14, (t) => front(s * (0.012 + 0.05 * t), 0.03 + (long - 0.05) * t, 0.008 + 0.01 * t)), 0.011, fur, 'base', 6)
    })
    q.tell('The gown is faced down the front with fur.')
  } else {
    for (const s of [-1, 1]) sewn(b, path(40, (t) => front(s * (0.012 + 0.05 * t), 0.03 + (long - 0.05) * t, 0.012 + 0.01 * t)), linen, 0.0016)
    q.tell('It is edged down the front with a stitched braid.')
  }
  if (q.some(0.5)) darn(b, front(q.between(-0.07, 0.07), long * q.between(0.68, 0.85), 0.03), color)
}
function wornPetticoat(c, x, y, z, long, color) {
  const { b } = c, q = b.near, guard = q.pick([linen, sable, weld, crimson].filter((n) => n !== color))
  const at = (a, drop, half) => [x + sin(a) * half, y - drop, z + cos(a) * (0.072 + 0.035 * drop / long)]
  for (const k of [0.84, 0.9]) strip(b, path(24, (t) => at((t - 0.5) * 2.2, long * k, 0.195 * (0.55 + 0.45 * k))), 0.008, guard, [0, 1, 0], 0.001)
  q.tell('Two bands of another colour are sewn above the hem.')
  if (q.some(0.55)) darn(b, at(q.between(-0.4, 0.4), long * q.between(0.45, 0.7), 0.13), color)
}
// A hole darned across in a thread that does not quite match.
function darn(b, p, color) {
  of(b, 'cord', () => {
    for (let k = -3; k <= 3; k++) {
      b.rod([p[0] - 0.014, p[1] + k * 0.0042, p[2]], [p[0] + 0.014, p[1] + k * 0.0042, p[2]], 0.0013, tone(color, 1.6), 4)
      b.rod([p[0] + k * 0.0042, p[1] - 0.014, p[2] + 0.0014], [p[0] + k * 0.0042, p[1] + 0.014, p[2] + 0.0014], 0.0012, tone(color, 0.65), 4)
    }
  })
  b.near.tell('A hole has been darned in a thread that does not match.')
}

function broker(c, v) {
  const { b, r } = c
  const t = hanging(c), phase = () => r() * 6
  let last
  const old = () => {
    let color
    do color = pick(r, dull)
    while (color === last)
    return (last = color)
  }
  const hung = v !== 1
  if (hung) {
    lath(c, t)
    // Crowded, each garment half before the next.
    let k = 0
    for (let x = c.l + 0.2; x < c.h - 0.18; x += between(r, 0.2, 0.3) * max(1, (c.h - c.l) / 2.2), k++) {
      if (r() > (c.full + (v === 0 ? 0.15 : -0.2)) * c.thin) continue
      const color = old(), y = t.top - 0.06, z = t.z + (k % 2 ? 0.05 : -0.04)
      const room = y - t.floorY, kind = floor(r() * 4)
      hook(c, x, y, { top: t.top, z })
      if (kind === 0) {
        const long = min(room - 0.01, between(r, 0.65, 0.98))
        as(c, 'garment', () => {
          garment(c, x, y, z, [[0, 0.03], [0.02, 0.1], [0.06, 0.15], [0.14, 0.11], [long * 0.34, 0.082], [long * 0.55, 0.125, 0.02],
            [long * 0.8, 0.16, 0.028], [long, 0.19, 0.034]], color, phase())
          ring(b, x, y - long * 0.34, z, 0.066, 0.009, pick(r, [sable, leather, tawny]), 'cloth', 12, true)
          for (const s of [-1, 1]) limb(b, finer([[x + s * 0.12, y - 0.06, z], [x + s * 0.17, y - long * 0.3, z + 0.015], [x + s * 0.16, y - long * 0.52, z + 0.02]], b.near ? 10 : 4),
            (q) => 0.042 - 0.016 * q, color, 'cloth', 8)
          if (b.near) wornGown(c, x, y, z, long, color)
        }, { form: 'gown', color })
      } else if (kind === 1) {
        const long = min(room - 0.01, between(r, 0.55, 0.85))
        as(c, 'garment', () => {
          garment(c, x, y, z, [[0, 0.02], [0.015, 0.075], [0.06, 0.11, 0.012], [0.18, 0.13, 0.02], [long * 0.6, 0.165, 0.03], [long, 0.2, 0.038]], color, phase())
          ring(b, x, y - 0.02, z, 0.07, 0.016, color, 'cloth', 10, true)
          if (b.near) wornPetticoat(c, x, y, z, long, color)
        }, { form: 'petticoat', color })
      } else if (kind === 2) hose(c, x, y, z, color, min(room - 0.05, between(r, 0.55, 0.8)))
      else {
        doublet(c, x, y, z, color, min(1, (room - 0.02) / 0.43))
        if (room > 0.75 && r() < 0.5) hose(c, x + 0.02, y - 0.45, z - 0.02, pick(r, dull), min(room - 0.5, 0.42))
      }
    }
  }
  if (v === 0) {
    for (const s of bays(c, 0.5, c.full * 0.7)) {
      const z = deep(c, 0.85, 0.3)
      if (r() < 0.5) {
        const col = pick(r, [leather, sable, 0x8a5a35])
        as(c, 'boots', () => { for (const k of [-1, 1]) boot(c, s.x + k * 0.055, c.low, z - 0.04, k * 0.12, col) })
      } else folded(c, s.x, c.low, z, min(0.34, s.w - 0.05), between(r, 0.05, 0.12), min(0.28, c.lip - c.back - 0.1), pick(r, dull), { turn: (r() - 0.5) * 0.3 })
    }
  } else {
    // Old clothes heaped as they came in.
    for (const s of bays(c, v === 1 ? 0.34 : 0.42)) {
      const d = min(0.34, c.lip - c.back - 0.1), z = deep(c, between(r, 0.5, 0.8), d)
      const w = min(0.38, s.w - 0.02)
      if (r() < 0.2) {
        const col = pick(r, [leather, sable, 0x8a5a35])
        as(c, 'boots', () => { for (const k of [-1, 1]) boot(c, s.x + k * 0.055, c.low, z, k * 0.14, col) })
        continue
      }
      let y = c.low
      for (let j = 0, n = 1 + floor(r() * 4); j < n; j++) {
        const h = between(r, 0.035, 0.08)
        folded(c, s.x + (r() - 0.5) * 0.05, y, z + (r() - 0.5) * 0.03, w * between(r, 0.75, 1), h, d * between(r, 0.7, 0.9),
          pick(r, dull), { turn: (r() - 0.5) * 0.45 })
        y += h
      }
      if (r() < 0.3) over(c, s.x + 0.04, 0.16, pick(r, dull), { drop: between(r, 0.12, 0.34), y: c.low })
      if (v === 1 && r() < 0.25) hat(c, s.x, y - 0.01, z, pick(r, hatKinds), pick(r, felts))
    }
    if (v === 1) {
      lath(c, t)
      for (const s of bays(c, 0.6, 0.7)) {
        const y = t.top - 0.06
        hook(c, s.x, y, t)
        if (s.i % 2) doublet(c, s.x, y, t.z, old(), min(1, (t.drop - 0.08) / 0.43))
        else hose(c, s.x, y, t.z, old(), min(t.drop - 0.12, 0.7))
      }
    }
  }
  if (c.shelf && v === 1)
    for (const s of bays(c, 0.4, 0.55)) {
      if (r() < 0.5 && shelfRoom(c) > 0.18) hat(c, s.x, onShelf(c), -0.23, pick(r, hatKinds), pick(r, felts))
      else folded(c, s.x, onShelf(c), -0.24, min(0.3, s.w - 0.05), min(0.09, shelfRoom(c)), 0.24, pick(r, dull))
    }
}

// Flat cut pieces, a little thick so their edges show.
const cut = each('cut', (c, x, y, z, turn, shape, color) => {
  const { b } = c
  b.local(x, y, z, turn, () => {
    const n = shape.length
    of(b, 'felt', () => grid(b, n, 3, (u, v) => {
      const [px, pz] = shape[round(u * n) % n].map((q) => q * 1.3), j = round(v * 3)
      const k = j < 2 ? 1 : j === 2 ? 0.94 : 0
      return [px * k, [0.001, 0.009, 0.011, 0.011][j], pz * k]
    }, color, 'cloth', { size: [0.8, 0.1], shade: (u, v) => (v < 0.2 ? 0.55 : v < 0.5 ? 0.8 : 1.05) }))
    if (!b.near) return
    // The seam allowance marked in chalk, and a pin or two through it.
    const inner = (k) => shape[k % n].map((q) => q * 1.3 * 0.84)
    for (let k = 0; k < n; k++) {
      const [x0, z0] = inner(k), [x1, z1] = inner(k + 1), l = hypot(x1 - x0, z1 - z0), parts = floor(l / 0.012) || 1
      for (let i = 0; i < parts; i++) b.rod([x0 + (x1 - x0) * (i / parts), 0.0122, z0 + (z1 - z0) * (i / parts)], [x0 + (x1 - x0) * ((i + 0.6) / parts), 0.0122, z0 + (z1 - z0) * ((i + 0.6) / parts)], 0.0009, 0xe9e4d4, 3)
    }
    for (let i = 0; i < 2; i++) {
      const [px, pz] = inner(1 + i * 4)
      of(b, 'metal', () => {
        b.rod([px - 0.016, 0.0124, pz], [px + 0.016, 0.0124, pz + 0.004], 0.0006, 0xc79a45, 5)
        b.ball(px - 0.016, 0.0126, pz, 0.0034, 0.0032, 0.0032, 0xc79a45)
      })
    }
    b.near.tell('The seams are marked in chalk and the pieces pinned.')
  })
})
const forepart = [[-0.11, -0.14], [-0.03, -0.165], [0.01, -0.12], [0.09, -0.11], [0.1, -0.03], [0.075, 0.05], [0.095, 0.15], [-0.015, 0.17], [-0.1, 0.13], [-0.085, 0.01]]
const sleeve = [[-0.04, -0.17], [0.05, -0.15], [0.085, -0.05], [0.04, 0.04], [0.025, 0.16], [-0.02, 0.165], [-0.045, 0.05], [-0.07, -0.08]]
function scrap(c, x, y, z, color) {
  const { b, r } = c
  const a = r() * TAU, long = between(r, 0.05, 0.14), wide = between(r, 0.008, 0.022), point = r() < 0.5
  const at = (t) => [x + (t - 0.5) * long * cos(a), y + 0.0025 + 0.004 * abs(sin(t * 5)), z + (t - 0.5) * long * sin(a) + 0.01 * sin(t * 6)]
  grid(b, 2, 5, (u, v) => {
    const p = at(v), w = wide * (point ? 1 - 0.85 * v : 1 - 0.3 * sin(v * 9) ** 2) * (u - 0.5)
    return [p[0] - w * sin(a), p[1] + 0.002 * (u - 0.5), p[2] + w * cos(a)]
  }, color, 'cloth')
  if (b.near) for (let i = 0; i < 5; i++) {
    const p = at(point ? 0 : 1), s = (i - 2) * 0.0035
    b.rod([p[0] - s * sin(a), p[1], p[2] + s * cos(a)], [p[0] - s * 1.7 * sin(a) + (point ? -1 : 1) * 0.012 * cos(a), y + 0.001, p[2] + s * 1.7 * cos(a) + (point ? -1 : 1) * 0.012 * sin(a)], 0.0005, tone(color, 1.4), 3)
  }
}
// Thread wound on a turned bobbin, or in a ball, which was called a bottom.
const spool = each('thread', (c, x, y, z, color, s = 1) => {
  const { b, r } = c
  const ball = r() < 0.34, tall = between(r, 0.9, 1.2), phase = r() * 6
  const wood = pick(r, [ash, 0x9a6a3e, 0xd8ccaa])
  if (ball) {
    const R = 0.027 * s, cy = y + R * 0.94
    soft(b, x, cy, z, R * 2, R * 1.9, R * 2, color, 'cloth', { e1: 1, e2: 1, n: 8, m: 3 })
    if (!b.near) return
    // Turns laid over one another at a slant.
    for (let k = 0; k < 9; k++) {
      const tilt = 0.5 + 0.9 * sin(k * 2.3 + phase), round1 = k * 1.9
      of(b, 'cord', () => tube(b, path(24, (t) => {
        const a = t * TAU, u = cos(a), v = sin(a) * cos(tilt), w = sin(a) * sin(tilt), q = R * (1.01 + 0.012 * (k % 3))
        return [x + (u * cos(round1) + w * sin(round1)) * q, cy + v * q * 0.95, z + (-u * sin(round1) + w * cos(round1)) * q]
      }), 0.0011 * s, tone(color, k % 2 ? 1.14 : 0.9), 'base', 3))
    }
  } else {
    const h = 0.07 * s * tall
    revolve(b, x, y, z, [[0, 0.004], [0, 0.022 * s], [0.007 * s, 0.022 * s], [0.012 * s, 0.009 * s], [h - 0.012 * s, 0.008 * s], [h - 0.007 * s, 0.019 * s], [h, 0.017 * s], [h + 0.004 * s, 0.006 * s], [h + 0.016 * s, 0.008 * s], [h + 0.02 * s, 0]], wood, 'wood', 8)
    const full = (t) => 0.0135 * s + 0.0085 * s * sin(PI * (0.08 + 0.84 * t))
    revolve(b, x, y, z, [0, 0.2, 0.5, 0.8, 1].map((t) => [0.011 * s + (h - 0.022 * s) * t, full(t)]), color, 'cloth', 9)
    if (!b.near) return
    for (const way of [1, -1])
      of(b, 'cord', () => tube(b, path(110, (t) => {
        const a = way * t * TAU * 9 + phase, at = way > 0 ? t : 1 - t, q = full(at) + 0.0006
        return [x + sin(a) * q, y + 0.012 * s + (h - 0.024 * s) * at, z + cos(a) * q]
      }), 0.0007 * s, tone(color, way > 0 ? 1.18 : 0.86), 'base', 3))
  }
  if (b.near) {
    cord(b, [[x + 0.018 * s, y + 0.022 * s, z + 0.014 * s], [x + 0.03 * s, y + 0.004, z + 0.026], [x + 0.044, y + 0.0015, z + 0.02 * sin(phase)], [x + 0.058, y + 0.0015, z + 0.035]], 0.0007, color)
    if (b.near.some(0.3)) {
      of(b, 'metal', () => b.rod([x - 0.022 * s, y + 0.032 * s, z + 0.022 * s], [x + 0.012 * s, y + 0.046 * s, z + 0.022 * s], 0.0007, 0xc8c6bd, 6, 0.0002))
      b.near.tell('A needle has been left stuck through the thread.')
    } else b.near.tell(ball ? 'The thread is wound crosswise into a ball.' : 'The thread is wound on a turned bobbin.')
  }
}, (c, x, y, z, color) => ({ color }))

function tailor(c, v) {
  const { b, r, poor } = c
  const t = hanging(c)
  const own = Array.from({ length: 3 }, () => pick(r, poor ? coarse : rich))
  const dye = () => pick(r, own)
  const bench = (s, w) => {
    const z = deep(c, 0.72, min(0.36, c.lip - c.back - 0.1))
    const turn = (r() < 0.5 ? PI / 2 : 0) + (r() - 0.5) * 0.3
    const narrow = c.lip - c.back < 0.62 ? PI / 2 : turn
    const col = dye()
    cut(c, s.x, c.low, z, narrow, r() < 0.5 ? forepart : sleeve, col)
    const way = between(r, -1, 1)
    shears(c, s.x + 0.03, c.low + 0.012, z + 0.02, way)
    tube(b, path(6, (q) => [s.x - 0.05 + q * 0.09, c.low + 0.012, z - 0.04 + 0.018 * sin(q * 4)]), 0.0016, 0xe6e0d0, 'base', 3)
    as(c, 'scraps', () => {
      // The chalk lies beside the shears, clear of the handles.
      soft(b, s.x + 0.03 + 0.1 * cos(way), c.low + 0.0175, z + 0.02 - 0.1 * sin(way), 0.034, 0.012, 0.026, 0xe6e0d0, 'base', { e1: 0.5, e2: 0.6, turn: r() * 3, lump: 0.05 })
      for (let k = 0, n = 2 + floor(r() * 5); k < n; k++)
        scrap(c, s.x + (r() - 0.5) * min(w, 0.4), c.low, deep(c, between(r, 0.7, 1), 0.14), r() < 0.7 ? col : dye())
    })
  }
  const slots = bays(c, 0.46, max(0.6, c.full))
  if (v === 0 || (v === 1 && t.drop > 0.5)) {
    lath(c, t)
    const at = v === 0 ? bays(c, 0.55, c.full * 0.8) : bays(c, 0.7, 0.6)
    for (const s of at) {
      const y = t.top - 0.07, size = min(1.05, (t.drop - 0.09) / 0.43)
      hook(c, s.x, y, t)
      if (v === 1 && r() < 0.5) hose(c, s.x, y, t.z, dye(), min(t.drop - 0.14, 0.72))
      else doublet(c, s.x, y, t.z, dye(), size)
    }
  }
  slots.forEach((s, i) => {
    const w = min(0.44, s.w - 0.02)
    const job = v === 2 ? (i % 2 ? floor(r() * 3) : 0) : i === 0 ? 0 : 1 + floor(r() * 3)
    if (job === 0) bench(s, w)
    else if (job === 1) {
      const d = min(0.28, c.lip - c.back - 0.1)
      let y = c.low
      for (let k = 0, n = 1 + floor(r() * 3); k < n; k++) {
        folded(c, s.x, y, deep(c, 0.6, d), min(w, 0.32), 0.045, d, dye(), { turn: (r() - 0.5) * 0.2 })
        y += 0.045
      }
    } else if (job === 2) {
      // Thread, and a sleeve half made up.
      const z = deep(c, 0.82, 0.14), col = dye()
      as(c, 'sleeve', () => {
        tube(b, [[s.x - 0.15, c.low + 0.04, z - 0.03], [s.x - 0.04, c.low + 0.042, z + 0.01], [s.x + 0.07, c.low + 0.03, z + 0.01], [s.x + 0.17, c.low + 0.025, z - 0.02]],
          (q) => 0.044 - 0.022 * q, col, 'cloth', 9)
        ring(b, s.x + 0.17, c.low + 0.025, z - 0.02, 0.02, 0.006, linen, 'cloth', 8)
      }, { color: col })
      for (let k = 0; k < 3; k++) spool(c, s.x - 0.07 + k * 0.07, c.low, deep(c, 0.25, 0.08), k ? dye() : linen)
    } else {
      // A pressing cushion and a pincushion.
      as(c, 'cushion', () => {
        soft(b, s.x - 0.06, c.low + 0.035, deep(c, 0.6, 0.16), 0.2, 0.075, 0.13, pick(r, coarse), 'cloth', { e1: 0.8, e2: 0.7, lump: 0.05 })
        soft(b, s.x + 0.11, c.low + 0.03, deep(c, 0.8, 0.09), 0.085, 0.06, 0.085, crimson, 'cloth', { e1: 0.9, e2: 1 })
        for (let k = 0; k < 7; k++) {
          const x = s.x + 0.11 + 0.028 * sin(k * 2.4), z = deep(c, 0.8, 0.09) + 0.024 * cos(k * 2.4)
          b.rod([x, c.low + 0.05, z], [x + 0.006 * sin(k), c.low + (b.near ? 0.072 : 0.082), z], b.near ? 0.0006 : 0.0016, 0xd0ccc0, 3)
          if (b.near) of(b, 'metal', () => b.ball(x + 0.006 * sin(k), c.low + 0.072, z, 0.0042, 0.004, 0.0042, k % 3 ? 0xc79a45 : 0xd9ceb2))
        }
        if (b.near) {
          const X = s.x - 0.06, Z = deep(c, 0.6, 0.16), Y = c.low + 0.073
          sewn(b, path(40, (t) => [X + 0.085 * cos(t * TAU), c.low + 0.0365, Z + 0.062 * sin(t * TAU)]), linen, 0.0011)
          sewn(b, path(20, (t) => [X - 0.08 + 0.16 * t, Y + 0.0008 - 0.012 * (2 * t - 1) ** 4, Z]), linen, 0.0009)
          for (const e of [-1, 1]) tassel(b, X + e * 0.098, c.low + 0.042, Z + 0.01, 0.034, c.trade === 'Tailor' ? crimson : sable)
          if (b.near.some(0.6)) {
            // Singed where the hot iron has stood on it.
            of(b, 'plain', () => b.ball(X - 0.024, Y - 0.0025, Z + 0.014, 0.036, 0.004, 0.022, 0x33241a, [0, 0.5, 0]), b.ball(X - 0.008, Y - 0.002, Z + 0.02, 0.018, 0.003, 0.014, 0x4a3222))
            b.near.tell('A scorch mark shows where the hot iron has stood.')
          } else b.near.tell('The seams of the pressing cushion are sewn round with strong thread.')
        }
      })
    }
  })
  if (r() < 0.5) over(c, pick(r, slots).x, 0.2, dye(), { drop: between(r, 0.14, 0.38), from: 0.16 })
  if (c.shelf)
    for (const s of bays(c, 0.4, c.full * 0.6)) {
      if (r() < 0.6) folded(c, s.x, onShelf(c), -0.24, min(0.3, s.w - 0.04), min(0.11, shelfRoom(c)), 0.25, dye(), { layers: 3 })
      else for (let k = 0; k < 4; k++) spool(c, s.x + (k - 1.5) * 0.065, onShelf(c), -0.22 - (k % 2) * 0.07, k % 2 ? linen : dye())
    }
}

// A skein of yarn twisted on itself, hung or laid down.
const skein = each('yarn', lightly(0.3, (c, x, y, z, long, color, thick = 0.028) => {
  const { b, r } = c
  const phase = r() * 6
  for (const k of [0, PI]) {
    const ply = (t) => {
      const wide = thick * 1.05 * sin(PI * min(0.93, max(0.07, t)))
      return [x + wide * cos(t * 7 + k + phase), y - t * long, z + wide * sin(t * 7 + k + phase)]
    }
    const fat = (t) => thick * (0.45 + 0.55 * sin(PI * t) ** 0.5)
    if (!b.near) {
      limb(b, path(9, ply), fat, color, 'cloth', 6, (u, v) => 0.86 + 0.24 * sin(v * 22 + k))
      continue
    }
    // Each half of the twist is a bundle of separate threads.
    of(b, 'cord', () => {
      for (let i = 0; i < 7; i++) tube(b, path(14, (t) => {
        const p = ply(t), a = (i / 7) * TAU + t * 9, q = fat(t) * 0.78
        return [p[0] + cos(a) * q, p[1], p[2] + sin(a) * q]
      }), fat(0.5) * 0.33, tone(color, 0.86 + 0.07 * (i % 4)), 'base', 3)
    })
  }
  // The loop at the head, and the tie that keeps the count.
  of(b, b.near ? 'cord' : 'wool', () => ring(b, x, y + 0.012, z, 0.016, b.near ? 0.0045 : 0.006, color, 'cloth', b.near ? 14 : 6))
  if (!b.near) return
  const tie = b.near.pick([linen, madder, woad, hemp].filter((q) => q !== color))
  cord(b, path(18, (t) => [x + sin(t * TAU) * thick * 1.75, y - long * 0.34 + 0.003 * sin(t * TAU * 2), z + cos(t * TAU) * thick * 1.75]), 0.0019, tie)
  for (const e of [-1, 1]) cord(b, [[x + 0.006 * e, y - long * 0.34, z + thick * 1.75], [x + 0.014 * e, y - long * 0.34 - 0.018, z + thick * 1.85]], 0.0014, tie)
  b.near.tell('The threads are tied round in one place to keep the count.')
  if (b.near.some(0.3)) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.3, t = 0.55 + 0.04 * i, at = [x + thick * 1.6 * sin(a * 0.3), y - long * t, z + thick * 1.6]
      b.rod(at, [at[0] + 0.006 * sin(a), at[1] + 0.004 * cos(a * 2), at[2] + 0.002], 0.0006, straw, 3)
    }
    b.near.tell('Bits of straw are still caught in the yarn.')
  }
}))
const yarns = [0xd6c9a6, 0x9b8a6a, madder, woad, weld, green, russet, grey, tawny]
// A table loom for tape and narrow cloth.
const loom = each('loom', lightly(0.2, (c, x, w, z, d, color) => {
  const { b, r } = c, y = c.low
  const h = min(0.34, clear(c, z - d / 2) - 0.04)
  for (const k of [-1, 1]) {
    const X = x + k * w / 2
    b.box(X, y + 0.02, z, 0.032, 0.04, d, oak, null, 'wood')
    b.box(X, y + h / 2, z - d * 0.1, 0.032, h, 0.032, oak, null, 'wood')
    b.box(X, y + 0.065, z + d / 2 - 0.03, 0.03, 0.09, 0.03, oak, null, 'wood')
    b.box(X, y + 0.065, z - d / 2 + 0.03, 0.03, 0.09, 0.03, oak, null, 'wood')
  }
  b.box(x, y + h - 0.02, z - d * 0.1, w, 0.032, 0.026, oak, null, 'wood')
  b.box(x, y + h * 0.56, z - d * 0.1, w - 0.04, 0.018, 0.016, ash, null, 'wood')
  b.box(x, y + 0.08, z - d * 0.1, w - 0.04, 0.02, 0.02, ash, null, 'wood')
  for (const [k, col] of [[-1, 0xd6c9a6], [1, color]])
    b.cyl(x, y + 0.11, z + k * (d / 2 - 0.03), 0.034, 0.034, w - 0.06, col, 10, [0, 0, PI / 2], 'cloth')
  const n = floor((w - 0.1) / 0.018)
  for (let i = 0; i < n; i++) {
    const X = x - (w - 0.1) / 2 + (i + 0.5) * (w - 0.1) / n
    b.rod([X, y + 0.143, z - d / 2 + 0.03], [X, y + (i % 2 ? 0.2 : 0.14), z - d * 0.1], 0.0022, 0xd6c9a6, 3)
    b.rod([X, y + (i % 2 ? 0.2 : 0.14), z - d * 0.1], [X, y + 0.145, z + 0.02], 0.0022, 0xd6c9a6, 3)
  }
  const second = pick(r, yarns)
  grid(b, 8, 10, (u, v) => [x + (u - 0.5) * (w - 0.1), y + 0.145 + 0.004 * sin(u * 9), z + 0.02 + v * (d / 2 - 0.05)], color, 'cloth', {
    size: [w, d / 2], shade: (u, v) => (floor(v * 9.9) % 3 === 0 ? 0.66 : 1) * (u < 0.1 || u > 0.9 ? 0.6 : 1),
  })
  b.box(x + w * 0.18, y + 0.158, z + 0.045, 0.13, 0.016, 0.028, ash, [0, 0.2, 0], 'wood')
  b.box(x + w * 0.18, y + 0.168, z + 0.045, 0.06, 0.008, 0.02, second, [0, 0.2, 0])
}))
// A shallow basket. The weave is in the shading of its own rings.
const basket = each('basket', (c, x, y, z, rx, rz, h, color = 0xab7e42) => {
  const { b } = c
  // Some bellied, some straight, and some with a handle at each end.
  const bow = ware.chance(x, z, y) * 0.1, handled = ware.chance(z, x) < 0.35
  if (handled)
    for (const k of [-1, 1])
      tube(b, path(6, (t) => [x + k * (rx + 0.016 * sin(PI * t)), y + h + 0.026 * sin(PI * t), z + (t - 0.5) * rz * 0.7]), 0.0065, tone(color, 0.85), 'base', 4)
  if (b.near) return wicker(b, x, y, z, rx, rz, h, color, bow)
  grid(b, 20, 4, (u, v) => {
    const j = round(v * 4), a = u * TAU
    const k = 0.78 + 0.22 * sqrt(v) + bow * sin(PI * v) + ((round(u * 20) + j) % 2 ? 0.03 : -0.015)
    return [x + sin(a) * rx * k, y + v * h, z + cos(a) * rz * k]
  }, color, 'base', { round: true, shade: (u, v) => ((round(u * 20) + round(v * 4)) % 2 ? 1.12 : 0.74) })
  tube(b, path(14, (t) => [x + sin(t * TAU) * rx, y + h, z + cos(t * TAU) * rz]), 0.012, color, 'base', 4,
    (u, v) => (round(v * 14) % 2 ? 1.2 : 0.85))
})

// The same basket woven for a close look, with what has happened to it.
function wicker(b, x, y, z, rx, rz, h, color, bow) {
  b.stuff = 'straw'
  ware.weave(b, x, y, z, [rx * 0.78, rz * 0.78], [rx, rz], h, color, { bow })
  const r = b.near.r
  const at = (a, v, out = 0) => {
    const k = 0.78 + 0.22 * v + bow * sin(PI * v)
    return [x + sin(a) * (rx * k + out), y + h * v, z + cos(a) * (rz * k + out)]
  }
  if (b.near.some(0.3)) {
    // Mended with new rods, still pale.
    const a0 = (r() - 0.5) * 1.6, L = ware.lot()
    for (let j = 0; j < 3; j++) {
      const v = 0.3 + j * 0.17
      L.line(path(14, (t) => at(a0 - 0.3 + 0.6 * t, v + 0.02 * sin(t * 9 + j), 0.0062 * abs(sin(t * 11 + j)) + 0.002)), 0.0034, 0xe0c890, 5)
    }
    L.draw(b, 'straw')
    b.near.tell('A broken place in the side has been mended with new, pale rods.')
  } else if (b.near.some(0.3)) {
    const a0 = (r() - 0.5) * 1.8, p = at(a0, 0.6, 0.003), L = ware.lot()
    L.line([p, at(a0 + 0.06, 0.66, 0.018), at(a0 + 0.1, 0.8, 0.028)], 0.0028, 0xc8a466, 5)
    L.draw(b, 'straw')
    b.near.tell('One rod has sprung out of the weave.')
  }
  if (b.near.some(0.25)) {
    // A rag tag on the rim with the owner’s score.
    const a0 = (r() - 0.5) * 1.2, p = at(a0, 1.02, 0.008)
    cord(b, [p, at(a0, 0.86, 0.012), at(a0, 0.74, 0.012)], 0.0009, hemp)
    ware.facing(b, at(a0, 0.6, 0.012), a0, () => {
      of(b, 'wood', () => b.box(0, 0, 0, 0.026, 0.004, 0.042, 0xb89262))
      on(b, [0, 0.0024, 0], [0, 1, 0], 0, () => strokes(b, tally(2 + floor(r() * 4)), { size: 0.018, thick: 0.0013, color: 0x2a1c12 }))
    })
    b.near.tell('A wooden tally with a few scores cut on it hangs from the rim.')
  }
  b.stuff = undefined
}

function weaver(c, v) {
  const { b, r, poor } = c
  const t = hanging(c)
  const own = Array.from({ length: 4 }, () => pick(r, poor ? [0xd6c9a6, 0x9b8a6a, russet, grey] : yarns))
  const dye = () => pick(r, own)
  const slots = bays(c, 0.34)
  const at = floor(r() * slots.length)
  const d = min(0.52, c.lip - c.back - 0.06)
  const lw = min(0.5, c.h - c.l - 0.2)
  const loomX = v === 0 ? max(c.l + lw / 2 + 0.05, min(c.h - lw / 2 - 0.05, slots[at].x)) : null
  if (v === 0) loom(c, loomX, lw, deep(c, 0.6, d), d, dye())
  slots.forEach((s) => {
    if (loomX !== null && abs(s.x - loomX) < (lw + min(0.3, s.w)) / 2) return
    const k = v === 2 ? (r() < 0.6 ? 2 : 0) : r() < 0.5 ? 0 : 1
    if (k === 0) {
      // Skeins laid along the board, one resting on two.
      const long = min(0.28, s.w - 0.02), z = deep(c, 0.75, 0.16)
      for (let j = 0; j < 3; j++) {
        if (j === 2 && r() < 0.4) continue
        tipped(b, s.x, c.low + (j === 2 ? 0.08 : 0.032), z + [-0.033, 0.033, 0][j], 0, 0, PI / 2, () =>
          skein(c, 0, long / 2, 0, long, dye(), 0.024))
      }
    } else if (k === 1) {
      const z = deep(c, 0.7, 0.24)
      basket(c, s.x, c.low, z, min(0.14, s.w / 2 - 0.01), 0.11, 0.085)
      for (let j = 0; j < 5; j++) {
        const x = s.x + 0.07 * sin(j * 2.4), u = z + 0.055 * cos(j * 2.4)
        tipped(b, x, c.low + 0.07 + (j % 3) * 0.02, u, 0.9 + r(), r() * 3, 0.6, () => spool(c, 0, -0.035, 0, dye()))
      }
    } else {
      const dd = min(0.3, c.lip - c.back - 0.1), rad = between(r, 0.05, 0.07)
      lying(c, s.x - rad, c.low, deep(c, 0.7, dd), rad, dd, dye())
      if (s.w > 0.28) lying(c, s.x + rad, c.low, deep(c, 0.7, dd), rad, dd, dye())
      if (s.w > 0.28 && r() < 0.6) lying(c, s.x, c.low + rad * 1.65, deep(c, 0.7, dd), rad, dd, dye())
    }
  })
  lath(c, t)
  for (const s of bays(c, 0.15, v === 2 ? c.full * 0.4 : c.full * 0.8)) {
    if (loomX !== null && abs(s.x - loomX) < lw / 2 && t.floorY < c.low + 0.4) continue
    skein(c, s.x, t.top - 0.016, t.z, min(t.drop - 0.05, between(r, 0.26, 0.42)), dye())
  }
  if (c.shelf)
    for (const s of bays(c, 0.32, c.full * 0.65)) {
      if (r() < 0.5) for (let k = 0; k < 4; k++) spool(c, s.x + (k - 1.5) * 0.065, onShelf(c), -0.22 - (k % 2) * 0.07, dye(), 1.2)
      else folded(c, s.x, onShelf(c), -0.24, min(0.28, s.w - 0.04), min(0.11, shelfRoom(c)), 0.25, dye(), { layers: 3 })
    }
}

// ---- grocer, chandler, baker, fruiterer

// Sugar came in hard cones, wrapped in blue paper to show how white it was.
const sugar = each('sugar', (c, x, y, z, s, bare) => {
  const { b, r } = c
  const blue = pick(r, [0x566173, 0x4d5a70, 0x66707c])
  // Coarser sugar is brown. Some have had the top knocked off, some are squat.
  const k = ware.chance(x, z, y), white = ware.chance(z, x) < 0.3 ? 0xd9c39a : 0xe9e3d3
  const snapped = bare && k < 0.45, wide = k > 0.75 ? 1.14 : 1, tall = k > 0.75 ? s * 0.84 : s
  const wrap = [[0, 0.02], [0, 0.074, 0.7], [0.012, 0.078], [0.11, 0.064], [0.21, 0.043], [0.212, 0.038, 0.9]].map(([h, q, t]) => [h * tall, q * s * wide, t])
  const top = (snapped
    ? [[0.2, 0.04], [0.235, 0.036], [0.262, 0.031, 1.05], [0.264, 0, 0.9]]
    : [[0.2, 0.04], [0.254, 0.031, 1.05], [0.292, 0.022, 1.08], [0.314, 0.012], [0.323, 0]]).map(([h, q, t]) => [h * tall, q * s * wide, t])
  revolve(b, x, y, z, wrap, blue, 'base', 14)
  revolve(b, x, y, z, top, bare ? white : blue, 'base', 14)
  if (bare) ring(b, x, y + 0.212 * tall, z, 0.043 * s * wide, 0.005, blue, 'base', 14, true)
  else ring(b, x, y + 0.2 * tall, z, 0.047 * s * wide, 0.0032, hemp, 'base', 14, true)
  if (!b.near) return
  const n = b.near.r
  // The radius of the loaf at a height.
  const line = [...wrap.slice(1, -1), ...top]
  const radius = (h) => {
    let i = 1
    while (i < line.length - 1 && line[i][0] < h) i++
    const [h0, q0] = line[i - 1], [h1, q1] = line[i]
    return q0 + (q1 - q0) * min(1, max(0, (h - h0) / (h1 - h0 || 1)))
  }
  const on_ = (a, h, out = 0.001) => [x + sin(a) * (radius(h) + out), y + h, z + cos(a) * (radius(h) + out)]
  const L = ware.lot()
  // The creases in the paper, and its edge lapped over at one side.
  for (let i = 0; i < 9; i++) {
    const a = n() * TAU, h0 = (0.02 + 0.1 * n()) * tall, h1 = h0 + (0.03 + 0.08 * n()) * tall
    L.line(path(5, (t) => on_(a + 0.3 * (t - 0.5), h0 + (min(h1, 0.198 * tall) - h0) * t, 0)), (t) => 0.0002 + 0.0006 * sin(PI * t), tone(blue, i % 2 ? 0.86 : 1.14), 3)
  }
  const lap = (n() - 0.5) * 1.4
  L.line(path(10, (t) => on_(lap + 0.5 * t, (0.008 + 0.19 * t) * tall, 0.0006)), 0.0013, tone(blue, 1.4), 4)
  // The top of the paper folded down in points.
  of(b, 'paper', () => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2, h = (bare ? 0.209 : 0.197) * tall, deep_ = (0.024 + 0.016 * n()) * tall
      const tip = on_(a + 0.3, h - deep_, 0.0018)
      b.face(on_(a + 0.55, h, 0.0022), on_(a - 0.1, h, 0.0022), tip, tip, tone(blue, 1.04 + 0.14 * (i % 2)), 'base')
    }
  })
  // The string, twice round and knotted.
  const tie = (0.095 + 0.03 * n()) * tall
  for (const d of [0, 0.006]) L.line(path(36, (t) => on_(t * TAU, tie + d + 0.003 * sin(t * TAU), 0.0016)), 0.0016, hemp, 5)
  const knot = (n() - 0.5) * 0.9
  L.put(ware.smooth[0], ...on_(knot, tie + 0.003, 0.003), 0.008, 0.007, 0.006, null, hemp)
  for (const d of [-1, 1]) L.line([on_(knot, tie + 0.003, 0.004), on_(knot + d * 0.2, tie - 0.012, 0.007), on_(knot + d * 0.24, tie - 0.035, 0.004)], 0.0012, hemp, 4)
  L.draw(b, 'paper')
  if (snapped) {
    ware.broken(b, x, y + 0.264 * tall, z, 0.031 * s * wide, white)
    const side = b.near.pick([-1, 1])
    ware.nippers(b, x + side * (0.078 * s * wide + 0.03), y, z + 0.015, side * 0.35)
    scatter(b, n, { x: x + side * 0.08, y, z: z + 0.055, wide: 0.032, n: 16, size: 0.0035, color: white, stuff: 'sugar' })
    b.near.tell('The top has been nipped off, and iron nippers lie beside the loaf.')
  } else if (bare) {
    ware.crystals(b, x, y, z, 0.214 * tall, 0.318 * tall, radius, white, 150)
    b.near.tell(white === 0xd9c39a ? 'The bare top is a brownish sugar, the coarser kind.' : 'The bare top sparkles with coarse white grains.')
  }
  if (b.near.some(0.35)) {
    const a = (n() - 0.5) * 0.7
    ware.facing(b, on_(a, 0.055 * tall, 0.0016), a, () => strokes(b, merchant(n), { size: 0.038, thick: 0.0024, color: 0x1f1a20 }))
    b.near.tell('A merchant’s mark is inked on the blue paper.')
  }
  const settled = n()
  if (settled < 0.22) {
    const a = (n() - 0.5) * 1.2, h = (0.165 + 0.02 * n()) * tall
    on(b, on_(a, h, 0), [sin(a), 0.35, cos(a)], n() * TAU, () => (settled < 0.08 ? wasp : fly)(b))
    b.near.tell(settled < 0.08 ? 'A wasp is crawling on the paper.' : 'A fly has settled on the paper.')
  }
})
// An open sack, its mouth rolled down, heaped with what it holds.
const openSack = each((c, x, y, z, rad, h, what) => what[2], (c, x, y, z, rad, h, what) => {
  const { b, r } = c
  const cloth = pick(r, [0xb2946a, 0xc6ac7d, 0x9c805a])
  const phase = r() * 6
  const shape = [[0, rad * 0.55, 0.45], [0.01, rad * 0.92, 0.7], [h * 0.3, rad * 1.1], [h * 0.68, rad], [h * 0.92, rad * 0.9]]
  revolve(b, x, y, z, shape, cloth, 'cloth', 12, { fold: 0.04, phase })
  tube(b, path(20, (t) => [x + sin(t * TAU) * rad * 0.93, y + h * 0.93 + 0.008 * sin(t * TAU * 3 + phase), z + cos(t * TAU) * rad * 0.93]),
    0.022, cloth, 'cloth', 4, (u) => 0.85 + 0.3 * sin(u * TAU))
  const [color, grain, kind] = what
  if (!b.near) return heap(b, x, y + h * 0.9, z, rad * 0.93, 0.075, color, grain, phase)
  ware.pile(b, kind, x, z, rad * 0.92, (q) => y + h * 0.9 + 0.07 * (1 - q ** 1.7))
  // The rolled edge is hemmed.
  stitches(b, path(40, (t) => [x + sin(t * TAU) * (rad * 0.93 + 0.022), y + h * 0.93 + 0.006, z + cos(t * TAU) * (rad * 0.93 + 0.022)]), { color: tone(cloth, 0.6), thick: 0.0008, long: 0.006, gap: 0.005 })
  // A point on the cloth, a round from the front and v of the way up.
  const face = (a, v) => {
    let i = 1
    while (i < shape.length - 1 && shape[i][0] < v * h) i++
    const [h0, q0] = shape[i - 1], [h1, q1] = shape[i], t = min(1, max(0, (v * h - h0) / (h1 - h0)))
    const fold = (j) => 1 + 0.04 * sin(a * 5 + phase + j * 0.7)
    const q = q0 * fold(i - 1) * (1 - t) + q1 * fold(i) * t + 0.0035
    return [[x + sin(a) * q, y + v * h, z + cos(a) * q], [sin(a), 0, cos(a)]]
  }
  ware.sackThings(b, kind, x, y, z, rad, h, face, cloth)
})
const stuffs = [[0x3a2c24, 0.014, 'pepper'], [0x2b1a1d, 0.014, 'currants'], [0xd8ccaa, 0.012, 'rice'], [0xb79c70, 0.03, 'ginger'], [0x4d2c20, 0.022, 'raisins'], [0x2e1820, 0.028, 'prunes']]
const spiceNames = ['cloves', 'mace', 'pepper', 'saffron', 'nutmegs', 'cinnamon']
const spiceIn = (x, y, z) => spiceNames[floor(ware.chance(x, y, z) * 6)]
const spicebox = each('spice', (c, x, y, z, s) => {
  const { b, r } = c
  const color = pick(r, [0xa9743f, 0x8a5730, 0xbd9058, 0x7c4a35])
  const round_ = r() < 0.55, open = ware.chance(z, x, 3) < 0.3, what = spiceIn(x, y, z)
  if (b.near) return ware.spiceBox(b, x, y, z, s, what, color, round_, open)
  const dust = { cloves: 0x4a2a18, mace: 0xc4662a, pepper: 0x34271f, saffron: 0xa62c16, nutmegs: 0x8a6440, cinnamon: 0x8d4b28 }[what]
  // A lid taken off leans against the side.
  const lean = (side, fn) => tipped(b, x + side * 0.1 * s, y + 0.07 * s, z + 0.01, 0, 0, -side * 1.18, fn)
  const side = ware.chance(x, z, 9) < 0.5 ? -1 : 1
  if (round_) {
    const lid = (X, Y, Z) => revolve(b, X, Y, Z, [[0, 0.078 * s, 0.7], [0.02 * s, 0.078 * s, 1.1], [0.028 * s, 0.062 * s], [0.03 * s, 0]], color, 'wood', 12)
    revolve(b, x, y, z, [[0, 0.01], [0, 0.066 * s, 0.6], [0.012, 0.072 * s], [0.088 * s, 0.072 * s]], color, 'wood', 12)
    for (const k of [0.022, 0.066]) ring(b, x, y + k * s, z, 0.0725 * s, 0.003, 0x4d3626, 'base', 12, true)
    if (open) revolve(b, x, y + 0.072 * s, z, [[0, 0.07 * s], [0.016 * s, 0.069 * s, 0.6], [0.03 * s, 0]], dust, 'base', 12), lean(side, () => lid(0, 0, 0))
    else lid(x, y + 0.088 * s, z)
  } else {
    const lid = (X, Y, Z) => soft(b, X, Y, Z, 0.158 * s, 0.026 * s, 0.138 * s, tone(color, 0.82), 'wood', { e1: 0.2, e2: 0.15, n: 8, m: 4 })
    soft(b, x, y + 0.042 * s, z, 0.15 * s, 0.084 * s, 0.13 * s, color, 'wood', { e1: 0.15, e2: 0.15, n: 8, m: 4 })
    if (open) soft(b, x, y + 0.086 * s, z, 0.13 * s, 0.022 * s, 0.11 * s, dust, 'base', { e1: 1, e2: 0.4, n: 8, m: 3 }), lean(side, () => lid(0, 0, 0))
    else {
      lid(x, y + 0.096 * s, z)
      b.ball(x, y + 0.114 * s, z, 0.02, 0.016, 0.02, tone(color, 0.55), null, 6)
    }
  }
}, (c, x, y, z) => ({ what: spiceIn(x, y, z) }))
// Spice weighed out and twisted up in paper, the mouths towards the buyer.
function spiceTwists(c, sx) {
  const { b, r } = c
  as(c, 'cones', () => {
    for (let j = 0; j < 4; j++) {
      const x = sx + (j % 2 - 0.5) * 0.09, z = deep(c, 0.8, 0.2) + floor(j / 2) * 0.07 - 0.04
      const turn = (r() - 0.5) * 1.2, open = ware.chance(x, z) < 0.35
      const inside = [0x4a2a18, 0xc4662a, 0x34271f, 0xa62c16, 0x8d4b28][floor(ware.chance(z, x) * 5)]
      const shape = open
        ? [[0, 0.001], [0.01, 0.004], [0.05, 0.02], [0.105, 0.032], [0.112, 0.03, 0.7]]
        : [[0, 0.001], [0.01, 0.004], [0.05, 0.02], [0.105, 0.032], [0.109, 0.028, 1.1], [0.11, 0, 0.92]]
      tipped(b, x, c.low + 0.028, z, PI / 2, turn, 0, () => {
        revolve(b, 0, -0.06, 0, shape, paper, 'base', 8)
        if (open) revolve(b, 0, -0.06, 0, [[0.1, 0.031], [0.102, 0.022, 0.6], [0.11, 0, 1]], inside, 'base', 8)
        if (b.near) twist(b, shape, paper, open, inside)
      })
    }
  })
}
// What a twist of paper has on it: along +y, its top towards -z.
function twist(b, shape, color, open, inside) {
  const n = b.near.r
  const radius = (h) => {
    let i = 1
    while (i < shape.length - 1 && shape[i][0] < h + 0.06) i++
    const [h0, q0] = shape[i - 1], [h1, q1] = shape[i]
    return q0 + (q1 - q0) * min(1, max(0, (h + 0.06 - h0) / (h1 - h0 || 1)))
  }
  const at = (a, h, out = 0.0005) => [sin(a) * (radius(h) + out), h, cos(a) * (radius(h) + out)]
  const L = ware.lot()
  // The tail screwed up tight.
  for (const k of [0, PI])
    L.line(path(14, (t) => [sin(t * 9 + k) * 0.0022 * (1 - t * 0.6), -0.058 - 0.02 * t, cos(t * 9 + k) * 0.0022 * (1 - t * 0.6)]), (t) => 0.0021 - 0.0014 * t, color, 4)
  // The edge of the sheet winding round.
  L.line(path(24, (t) => at(PI - 1.6 + 2.8 * t, -0.052 + 0.092 * t, 0.0008)), 0.0009, tone(color, 1.22), 4)
  if (open) L.line(path(24, (t) => at(t * TAU, 0.05 + 0.004 * sin(t * TAU * 3), 0.0004)), 0.0011, tone(color, 1.15), 4)
  if (!open) {
    // The mouth folded over in two flaps and tucked in.
    const e = radius(0.045)
    of(b, 'paper', () => {
      b.face([e * 0.92, 0.0512, -e * 0.3], [-e * 0.92, 0.0512, -e * 0.3], [0, 0.0515, e * 0.45], [0, 0.0515, e * 0.45], tone(color, 1.07), 'base')
      b.face([-e * 0.92, 0.0512, -e * 0.3], [e * 0.92, 0.0512, -e * 0.3], [0, 0.0514, -e * 0.95], [0, 0.0514, -e * 0.95], tone(color, 0.96), 'base')
    })
    L.line([[-e * 0.92, 0.052, -e * 0.3], [0, 0.0522, e * 0.45], [e * 0.92, 0.052, -e * 0.3], [-e * 0.92, 0.052, -e * 0.3]], 0.0007, tone(color, 0.72), 3)
  }
  const tied = b.near.some(0.5)
  if (tied) {
    for (const d of [0, 0.004]) L.line(path(24, (t) => at(t * TAU, 0.008 + d, 0.0012)), 0.001, b.near.pick([0x8a5a3a, 0x6a3a30, hemp]), 4)
    for (const d of [-1, 1]) L.line([at(PI, 0.01, 0.002), at(PI + d * 0.3, 0.022, 0.006), at(PI + d * 0.55, 0.026, 0.002)], 0.0008, 0x8a5a3a, 3)
  }
  L.draw(b, 'paper')
  if (b.near.some(0.45)) {
    // Waste paper from a printer.
    const P = ware.lot()
    for (let row = 0; row < 9; row++) {
      const h = -0.034 + row * 0.0075 + (row > 4 ? 0.004 : 0)
      for (let a = PI - 0.75; a < PI + 0.7; a += 0.11 + 0.1 * n())
        P.line([at(a, h, 0.0004), at(a + 0.07, h + 0.0004, 0.0004)], 0.0007 + 0.0004 * n(), 0x2a2420, 3)
    }
    P.draw(b, 'plain')
    b.near.tell('One twist is made from a printed leaf, with its lines of type still on it.')
  }
  if (open) {
    const G = ware.lot()
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4, d = 0.026 * sqrt((i + 0.5) / 40), k = 0.003 + 0.003 * n()
      G.put(ware.wrinkled[i % 3], sin(a) * d, 0.043 + 0.008 * (1 - d / 0.026) + 0.004 * n(), cos(a) * d, k, k, k, [n() * 3, n() * 3, 0], tone(inside, 0.8 + 0.6 * n()))
    }
    for (let i = 0; i < 14; i++) G.put(ware.wrinkled[i % 3], (n() - 0.5) * 0.04, 0.06 + 0.02 * n(), 0.026 + 0.002 * n(), 0.004, 0.004, 0.004, null, tone(inside, 0.9 + 0.3 * n()))
    G.draw(b, 'leather')
  }
}

function grocer(c, v) {
  const { b, r, poor } = c
  const full = c.full
  const sack = (s) => {
    const rad = min(between(r, 0.092, 0.128), (s.w - 0.02) / 2.3, (c.lip - c.back - 0.08) / 2.4)
    openSack(c, s.x, c.low, deep(c, between(r, 0.65, 0.95), rad * 2.3), rad, between(r, 0.13, 0.24), pick(r, stuffs))
  }
  const loaves = (s, y, z, limit) => {
    const n = max(1, min(limit, floor(s.w / 0.16)))
    for (let k = 0; k < n; k++) {
      if (r() > full + 0.1) continue
      sugar(c, s.x + (k - (n - 1) / 2) * 0.165, y, z + (r() - 0.5) * 0.03, between(r, 0.78, 1.15), r() < 0.25)
    }
  }
  const balanceAt = v === 2 || (v === 1 && r() < 0.6)
  let bx = null
  if (balanceAt) {
    const top = c.rail ?? c.high - 0.06, z = c.rail ? -0.18 : -0.05
    // It hangs clear of whatever stands below.
    if (top - 0.63 > (c.shelf ? c.shelf + 0.02 : c.low + 0.2)) {
      bx = span(c.l + 0.34, c.h - 0.34, r())
      if (!c.rail) b.rod([bx, c.high - 0.005, z], [bx, top, z], 0.005, iron, 4)
      as(c, 'scales', () => balance(b, bx, top, z))
    }
  }
  const slots = bays(c, v === 0 ? 0.36 : 0.28, poor ? full : max(0.6, full))
  slots.forEach((s, i) => {
    if (v === 0) {
      if (i % 2 === 0 || r() < 0.3) {
        if (r() < 0.75 && !poor) {
          loaves(s, c.low, max(-0.01, c.back + 0.1), 3)
          if (c.lip > 0.34) openSack(c, s.x, c.low, deep(c, 1, 0.2), min(0.082, s.w / 2.5), 0.09, pick(r, stuffs))
        } else sack(s)
      } else sack(s)
    } else if (v === 1) {
      sack(s)
      if (c.lip - c.back > 0.7 && r() < 0.5) spicebox(c, s.x, c.low, deep(c, 0.08, 0.16), 1)
    } else {
      const k = r()
      if (k < 0.45) {
        const z = deep(c, 0.7, 0.16)
        spicebox(c, s.x - 0.07, c.low, z, between(r, 0.85, 1.15))
        if (s.w > 0.26) spicebox(c, s.x + 0.085, c.low, z + (r() - 0.5) * 0.08, between(r, 0.7, 1))
      } else if (k < 0.62 && !poor) sugar(c, s.x, c.low, deep(c, 0.6, 0.18), 1.1, r() < 0.5)
      else if (k < 0.85) sack(s)
      else {
        // Paper cones of spice twisted shut.
        spiceTwists(c, s.x)
      }
    }
  })
  if (c.shelf)
    for (const s of bays(c, v === 0 ? 0.3 : 0.2, full * 0.85)) {
      if (v === 1 || r() < 0.5) spicebox(c, s.x, onShelf(c), -0.23, min(1.15, shelfRoom(c) / 0.13))
      else if (!poor && shelfRoom(c) > 0.33) loaves(s, onShelf(c), -0.23, 2)
      else spicebox(c, s.x, onShelf(c), -0.23, 0.9)
    }
}

const tallow = [0xe6d7a8, 0xdfcb94, 0xece0b8]
// A rod of candles hung by their wicks, dipped together.
const dips = each('candles', (c, x0, x1, y, z, long) => {
  const { b, r } = c
  b.cyl((x0 + x1) / 2, y, z, 0.008, 0.008, x1 - x0 + 0.04, ash, 5, [0, 0, PI / 2], 'wood')
  const color = pick(r, tallow)
  // Thin ones, middling ones and stout.
  const rad = [0.0092, 0.011, 0.0128][floor(ware.chance(x0, y, z) * 3)]
  const L = b.near && ware.lot(), W = b.near && ware.lot()
  const count = floor((x1 - x0) / 0.034 + 1e-6) + 1
  const gnaw = b.near && b.near.some(0.35) ? floor(b.near.r() * count) : -1
  for (let x = x0, i = 0; x <= x1; x += 0.034, i++) {
    if (r() < 0.04) continue
    const l = long * between(r, 0.94, 1.02), Z = z + (i % 2 ? 0.014 : -0.014)
    if (!b.near) {
      b.rod([x, y, z], [x, y - 0.04, Z], 0.0016, 0x8a7a5c, 3)
      b.cyl(x, y - 0.04 - l / 2, Z, rad * 0.7, rad * 1.12, l, color, 6)
      continue
    }
    // The wick looped over the rod and twisted down to the candle.
    for (const k of [-1, 1])
      W.line(path(12, (t) => {
        const a = t * PI * 1.1
        if (t < 0.6) return [x + k * 0.0026 * (1 - t), y + 0.0095 * cos(a * 1.6), z + 0.0095 * sin(a * 1.6) * (i % 2 ? 1 : -1)]
        const q = (t - 0.6) / 0.4
        return [x + k * 0.0016 * cos(q * 7), y - 0.0095 - 0.0315 * q, z + (Z - z) * q]
      }), 0.0009, 0xb6a888, 3)
    ware.dip(b, L, [x, y - 0.04, Z], l, rad, color, { drips: b.near.some(0.45) ? 1 + floor(b.near.r() * 3) : 0, gnawed: i === gnaw, sides: 12, steps: 24 })
  }
  if (!b.near) return
  L.draw(b, 'wax')
  W.draw(b, 'cord')
  b.near.tell('Each wick is looped over the rod, and the tallow has run and set in drops.')
  if (gnaw >= 0) b.near.tell('Something with small teeth has gnawed one of the candles.')
})
const soap = each('soap', (c, x, y, z, rows) => {
  const { b, r } = c
  const color = pick(r, [0xb6a06a, 0x8d8a5e, 0xc7b589, 0x6e6550])
  // Square cakes, long bars or round ones.
  const form = floor(ware.chance(x, y, z) * 3)
  const [w, h, d] = [[0.072, 0.047, 0.11], [0.06, 0.042, 0.135], [0.074, 0.044, 0.082]][form]
  const e2 = form === 2 ? 0.75 : 0.25
  const n = b.near
  const L = n && ware.lot(), device = n && floor(n.r() * 3), wrapped = n && n.some(0.5) ? floor(n.r() * 3) : -1
  let at = 0
  for (let j = 0; j < rows; j++)
    for (let k = 0; k < 3 - (j % 3); k++, at++) {
      const X = x + (k - (2 - (j % 3)) / 2) * 0.078 + (r() - 0.5) * 0.008, Y = y + 0.024 + j * 0.047, Z = z + (r() - 0.5) * 0.01
      const turn = (r() - 0.5) * 0.1
      if (!n) {
        soft(b, X, Y - (0.047 - h) / 2, Z, w, h, d, color, 'base', { e1: 0.3, e2, n: 8, m: 4, turn })
        continue
      }
      const Yc = Y - (0.047 - h) / 2, shade = tone(color, 0.92 + 0.16 * n.r()), phase = n.r() * 40
      // Edges crumbled where they have knocked together.
      const worn = (p, q, t) => 1 - 0.16 * max(0, ware.chance(floor(p * 9), floor(q * 7), floor(t * 9) + phase) - 0.7) * (abs(p) + abs(q) + abs(t) > 1 ? 1 : 0)
      const shape = form === 2 ? ware.ball(() => 1.25, 28, 14) : ware.block
      const rubbed = { p: shape.p.map(([p, q, t]) => [p, form === 2 ? max(-0.4, min(0.4, q)) / 0.8 : q, t].map((v) => v * worn(p, q, t))), f: shape.f }
      L.put(rubbed, X, Yc, Z, w, h, d, [0, turn, 0], shade, (p, q, t) => 0.95 + 0.1 * ware.chance(floor(p * 13), floor(q * 11), floor(t * 13)))
      const top = at >= (rows > 1 ? 3 : 0) || j === rows - 1
      if (at === wrapped) {
        const C = ware.lot()
        for (const s of [-1, 1]) C.line(path(30, (t) => [X + sin(t * TAU) * (w / 2 + 0.0015) * abs(sin(t * TAU)) ** -0.6, Yc + cos(t * TAU) * (h / 2 + 0.0015) * abs(cos(t * TAU) || 1e-3) ** -0.6, Z + s * 0.012]), 0.0014, hemp, 4)
        C.draw(b, 'cord')
      } else if (top) ware.soapStamp(b, X, Yc + h / 2 - 0.0004, Z + (form === 1 ? 0.02 : 0), turn + (n.r() - 0.5) * 0.3, device, shade)
    }
  if (!n) return
  L.draw(b, 'wax')
  scatter(b, n.r, { x, y, z: z + d / 2 + 0.012, wide: 0.07, n: 18, size: 0.0028, color, stuff: 'wax' })
  n.tell(device === 0 ? 'Each cake is stamped with a rose.' : device === 1 ? 'Each cake is stamped with a cross in a ring.' : 'Each cake is stamped with three towers.')
  if (wrapped >= 0) n.tell('One cake is tied round with two turns of thread.')
})
const barrel = each('firkin', (c, x, y, z, rad, h) => {
  const { b } = c
  // Bound with split hazel, or for the dearer sort with iron.
  const iron_ = ware.chance(x, z) < 0.35
  revolve(b, x, y, z, [[0, 0.01], [0, rad * 0.82, 0.6], [0.02, rad * 0.86], [h * 0.5, rad], [h - 0.02, rad * 0.86], [h, rad * 0.82, 0.8], [h - 0.014, rad * 0.74, 0.7], [h - 0.012, 0, 0.9]], 0xa67a4c, 'wood', 14)
  if (!b.near)
    for (const t of [0.1, 0.27, 0.73, 0.9])
      ring(b, x, y + h * t, z, rad * (t < 0.2 || t > 0.8 ? 0.9 : 0.956), 0.008, iron_ ? 0x4c4742 : 0x58422c, 'base', 14, true)
  b.rod([x, y + h * 0.2, z + rad * 0.9], [x, y + h * 0.2, z + rad + 0.04], 0.012, oak, 6)
  b.box(x, y + h * 0.2 + 0.016, z + rad + 0.03, 0.04, 0.012, 0.012, oak, null, 'wood')
  if (!b.near) return
  const n = b.near.r
  const profile = [[0, 0.83], [0.06, 0.875], [0.5, 1], [0.94, 0.875], [1, 0.83]]
  const at = (v) => {
    let i = 1
    while (i < 4 && profile[i][0] < v) i++
    const [v0, q0] = profile[i - 1], [v1, q1] = profile[i]
    return rad * (q0 + (q1 - q0) * (v - v0) / (v1 - v0)) + 0.0014 * sin(PI * v)
  }
  ware.casking(b, x, y, z, h, at, 0xa67a4c, { iron: iron_, brand: 0.7 })
  // Soft soap that has run from the tap and dried.
  const L = ware.lot()
  L.line(path(8, (t) => { const v = 0.19 - 0.15 * t; return [x + 0.004 * sin(t * 7), y + h * v, z + at(v) + 0.0015] }), (t) => 0.0022 + 0.002 * t * t, 0xc4a86a, 6)
  // A tide of dried soap round the foot.
  L.line(path(40, (t) => { const v = 0.05 + 0.012 * sin(t * 31) + 0.008 * sin(t * 13); return [x + sin(t * TAU) * at(v), y + h * v, z + cos(t * TAU) * at(v)] }), (t) => 0.0012 + 0.0008 * sin(t * 47) ** 2, 0xb8a070, 4)
  L.draw(b, 'glaze')
  of(b, 'glaze', () => b.ball(x, y + 0.004, z + rad + 0.028, 0.038, 0.007, 0.028, 0xc4a86a))
  b.near.tell(iron_ ? 'The cask is bound with riveted iron hoops, and one stave is newer than the rest.' : 'The hoops are split hazel with the bark left on, notched and tied.')
  b.near.tell('Soap has crept from the tap and left a little pool.')
})

// A pound of candles tied up, the wicks towards us.
function tiedCandles(c, sx, Z, l, color) {
  const { b } = c
  as(c, 'bundle', () => {
    const n = b.near, gnaw = n && n.some(0.4) ? floor(n.r() * 4) : -1
    for (let j = 0; j < 9 && !n; j++) {
      const row = j < 4 ? 0 : j < 7 ? 1 : 2, q = j - [0, 4, 7][row]
      b.cyl(sx + (q - (3 - row) / 2) * 0.025, c.low + 0.013 + row * 0.022, Z, 0.012, 0.012, l, color, 6, [PI / 2, 0, 0])
    }
    if (n) tipped(b, sx, c.low + 0.013, Z + l / 2, PI / 2, 0, 0, () => {
      // Here +y is towards the buyer and +z is down.
      const L = ware.lot(), W = ware.lot()
      for (let j = 0; j < 9; j++) {
        const row = j < 4 ? 0 : j < 7 ? 1 : 2, q = j - [0, 4, 7][row]
        const X = (q - (3 - row) / 2) * 0.025 + (n.r() - 0.5) * 0.002, Y = -row * 0.022, out = (n.r() - 0.5) * 0.012
        ware.dip(b, L, [X, out, Y], l, 0.0108, tone(color, 0.94 + 0.12 * n.r()), { gnawed: j === gnaw, sides: 14, steps: 22, drips: n.some(0.25) ? 1 : 0 })
        W.line([[X, out, Y], [X + (n.r() - 0.5) * 0.005, out + 0.008, Y - 0.002], [X + (n.r() - 0.5) * 0.012, out + 0.012, Y - 0.008 * n.r()]], 0.0011, 0xc0b293, 4)
      }
      L.draw(b, 'wax')
      W.draw(b, 'cord')
    })
    for (const e of [-0.3, 0.3]) ring(b, sx, c.low + 0.028, Z + e * l, 0.05, 0.003, hemp, 'base', 10)
    if (!n) return
    if (gnaw >= 0) {
      of(b, 'plain', () => {
        for (let i = 0; i < 5; i++) b.ball(sx + 0.06 + 0.02 * n.r(), c.low + 0.002, Z + (n.r() - 0.3) * 0.05, 0.007, 0.0028, 0.003, 0x2b221a, [0, n.r() * 3, 0])
      })
      n.tell('Mice have been at one of them.')
    }
    if (n.some(0.55)) {
      ware.priceMark(b, sx + n.pick([-0.02, 0.02]), c.low + 0.074, Z + l * 0.1, 0.2, false, 1 + floor(n.r() * 4))
      n.tell('A slip of paper on a stick is scored with the price.')
    } else n.tell('The two bands of twine are all that hold the pound together.')
  })
}
// Rushes dipped in fat, tied up.
function rushes(c, sx, z) {
  const { b, r } = c
  as(c, 'rushlights', () => {
    const n = b.near, L = n && ware.lot()
    for (let j = 0; j < 12; j++) {
      const from = [sx - 0.1 + r() * 0.02, c.low + 0.008 + (j % 3) * 0.008, z - 0.04 + (j % 5) * 0.012]
      const to = [sx + 0.11, c.low + 0.008 + (j % 4) * 0.007, z - 0.03 + (j % 6) * 0.011]
      if (!n) {
        b.rod(from, to, 0.004, j % 2 ? 0xc9b47a : 0xa89058, 3)
        continue
      }
      // Each rush of the street is three, with the pith showing along it.
      for (let k = 0; k < 3; k++) {
        const s = () => (n.r() - 0.5) * 0.012
        const A = [from[0] + s() * 2, max(c.low + 0.003, from[1] + s()), from[2] + s()], B = [to[0] + s() * 2, max(c.low + 0.003, to[1] + s()), to[2] + s()]
        const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + s() * 0.3, (A[2] + B[2]) / 2 + s() * 0.4]
        const green = n.r() < 0.25
        L.line([A, mid, B], 0.0023, green ? 0x9a9452 : n.r() < 0.5 ? 0xd2c08a : 0xb8a066, 5)
        L.line([[A[0], A[1] + 0.0021, A[2]], [mid[0], mid[1] + 0.0021, mid[2]], [B[0], B[1] + 0.0021, B[2]]], 0.0007, 0xeee6cc, 3)
        if (n.r() < 0.07) L.line([B, [B[0] + 0.006, B[1], B[2]]], 0.0021, 0x2a2018, 5)
        else if (n.r() < 0.2) L.put(ware.smooth[0], ...mid, 0.007, 0.006, 0.006, null, 0xdcd0a4)
      }
    }
    if (n) {
      for (const k of [-0.045, 0.055])
        for (let t = 0; t < 3; t++) L.line(path(24, (u) => [sx + k + t * 0.0035, c.low + 0.016 + 0.019 * sin(u * TAU), z + 0.038 * cos(u * TAU)]), 0.0015, 0x8a7240, 4)
      L.draw(b, 'straw')
      n.tell('Each rush is peeled but for a strip of green down one side, to stiffen it.')
    } else ring(b, sx, c.low + 0.02, z, 0.03, 0.004, hemp, 'base', 8)
  })
}
// An earthen crock: open, lidded with a board, or tied over with cloth or
// bladder.
function crockPot(c, x, y, z, s) {
  const { b, r } = c
  as(c, 'crock', () => {
    const color = pick(r, [0x8c4c2e, 0x6b4a32, 0x70683c])
    const form = floor(ware.chance(x, y, z) * 4)
    turned(b, x, y, z, crock, color, 'glaze', 10, s)
    if (form === 1) turned(b, x, y, z, [[1.25, 0], [1.26, 0.66], [1.32, 0.64], [1.35, 0]], 0xa47c4c, 'wood', 10, s)
    else if (form > 1) {
      const skin = form === 2 ? 0xcfc4a4 : 0xb99a78
      revolve(b, x, y, z, [[1.14 * s, 0.6 * s, 0.7], [1.2 * s, 0.68 * s], [1.3 * s, 0.66 * s], [1.34 * s, 0.4 * s], [1.3 * s, 0]], skin, 'base', 10, { fold: 0.05 })
      ring(b, x, y + 1.17 * s, z, 0.625 * s, 0.022 * s, hemp, 'base', 12, true)
    }
    if (!b.near) return
    const n = b.near.r, L = ware.lot()
    // Where the glaze has run short of the foot, and a drop of it.
    const face = (a, v, q) => [x + sin(a) * q * s, y + v * s, z + cos(a) * q * s]
    const bare = 0xb0704a
    revolve(b, x, y, z, [[0.004 * s, 0.63 * s, 0.7], [0.05 * s, 0.728 * s], [0.13 * s, 0.762 * s]], bare, 'base', 12)
    for (let i = 0; i < 5; i++) {
      const a = (n() - 0.5) * 2.6, long = 0.04 + 0.07 * n()
      L.line(path(6, (t) => { const v = 0.15 - long * t; return face(a, v, 0.766 - (0.13 - v) * 0.6) }), (t) => (0.024 - 0.012 * t + 0.01 * t ** 6) * s, color, 8)
    }
    L.draw(b, 'glaze')
    if (b.near.some(0.6)) {
      const a = 0.25 + (n() - 0.5) * 0.5
      for (let i = 0; i < 4; i++) of(b, 'clay', () => tube(b, path(10, (t) => face(a + (t - 0.5) * (0.22 - i * 0.04), 0.09 + 0.028 * i + 0.028 * sin(PI * t), 0.76 + 0.02 * i)), 0.0006, tone(color, 0.45), 'base', 4))
      b.near.tell('The potter’s fingerprint is pressed into the clay near the foot.')
    }
    if (form > 1) {
      const T = ware.lot()
      for (const d of [-1, 1]) T.line([face(d * 0.1, 1.17, 0.66), face(d * 0.25, 1.05, 0.78), face(d * 0.28, 0.82, 0.93)], 0.0011, hemp, 4)
      T.draw(b, 'cord')
      b.near.tell(form === 2 ? 'A cloth is tied down over the mouth with twine.' : 'A bladder is stretched over the mouth and tied, to keep out the air.')
    } else if (form === 1) {
      of(b, 'wood', () => b.ball(x, y + 1.36 * s, z, 0.2 * s, 0.09 * s, 0.2 * s, 0x6b4a2c))
      b.near.tell('A round of board covers the mouth.')
    }
  })
}

function chandler(c, v) {
  const { b, r, poor } = c
  const t = hanging(c)
  const rows = v === 0 ? (t.drop > 0.62 ? 2 : 1) : 1
  const long = min(0.3, t.drop / rows - 0.09)
  lath(c, t)
  for (const s of bays(c, v === 2 ? 0.55 : 0.4, v === 0 ? c.full : c.full * 0.55)) {
    const w = min(0.4, s.w - 0.07)
    for (let j = 0; j < rows; j++) {
      if (j && r() < 0.3) continue
      dips(c, s.x - w / 2, s.x + w / 2, t.top - 0.012 - j * (long + 0.09), t.z + (c.rail ? 0 : 0.02), long * between(r, 0.7, 1))
      // Cords down to a lower rod.
      if (j) for (const k of [-1, 1]) b.rod([s.x + k * (w / 2 + 0.015), t.top, t.z], [s.x + k * (w / 2 + 0.015), t.top - 0.012 - j * (long + 0.09), t.z], 0.003, hemp, 3)
    }
  }
  const slots = bays(c, 0.34)
  const cask = floor(r() * slots.length)
  slots.forEach((s, i) => {
    const d = c.lip - c.back
    const rad = min(0.14, s.w / 2 - 0.02, d / 2 - 0.08)
    if (i === cask && v !== 0 && rad > 0.08) {
      const z = max(c.back + rad + 0.03, -0.06)
      barrel(c, s.x, c.low, z, rad, min(0.34, clear(c, z - rad) - 0.03))
      return
    }
    const k = v === 2 ? floor(r() * 3) : v === 1 ? (r() < 0.7 ? 0 : 1) : r() < 0.5 ? 0 : 1
    const z = deep(c, 0.75, 0.16)
    if (k === 0) soap(c, s.x, c.low, z, 1 + floor(r() * (poor ? 2 : 3.4)))
    else if (k === 1) {
      // Candles tied in pounds.
      const color = pick(r, tallow), l = min(0.24, c.lip - c.back - 0.1), Z = deep(c, 0.8, l)
      tiedCandles(c, s.x, Z, l, color)
    } else {
      // Rushlights and a bundle of wicks.
      rushes(c, s.x, z)
    }
  })
  if (c.shelf)
    for (const s of bays(c, 0.34, c.full * 0.65)) {
      if (r() < 0.5) soap(c, s.x, onShelf(c), -0.24, min(2, 1 + floor(r() * 2)))
      else crockPot(c, s.x, onShelf(c), -0.24, min(0.11, shelfRoom(c) * 0.6))
    }
}
const crock = [[0, 0.62, 0.5], [0.05, 0.72], [0.5, 0.9], [1.0, 0.72], [1.15, 0.5, 0.7], [1.25, 0.62, 1.2], [1.27, 0.5], [1.2, 0, 0.3]]

// A penny loaf of wheat.
const penny = each('loaf', (c, x, y, z, s) => {
  splitLoaf(c.b, x, y, z, 0.078 * s, true)
})
// A great brown household loaf, coarse, crossed or torn from its neighbour.
const brown = each('brown', (c, x, y, z, rad) => {
  const { b, r } = c
  brownLoaf(b, x, y, z, rad, pick(r, [0x8a5229, 0x9a6232, 0x7b4a2a, 0x955628]))
  r()
})
// The fine white manchet, small: slashed round, nipped or cut.
const manchet = each('manchet', (c, x, y, z, s) => {
  const { b, r } = c
  manchetLoaf(b, x, y, z, s, pick(r, [0xd39a55, 0xc98a45, 0xdcab68]))
})
function crumbs(c, x, z, wide) {
  const { b, r } = c
  for (let i = 0; i < 14; i++) {
    const s = between(r, 0.005, 0.014)
    b.oval(x + (r() - 0.5) * wide, c.low + s * 0.3, deep(c, between(r, 0.4, 0.98), 0.05), s, s * 0.6, s, i % 2 ? 0xd6a864 : 0xb27a3c, [r() * 3, r() * 3, 0])
  }
}

function baker(c, v) {
  const { b, r, poor } = c
  const full = v === 2 ? c.full * 0.45 : c.full
  const depth = c.lip - c.back
  if (v === 2) crumbs(c, (c.l + c.h) / 2, 0, c.h - c.l - 0.2)
  const slots = bays(c, v === 1 ? 0.42 : 0.34, v === 2 ? max(0.4, full) : max(0.65, full))
  slots.forEach((s) => {
    const w = min(0.44, s.w - 0.015)
    const k = v === 1 ? (r() < 0.6 ? 1 : 2) : v === 2 ? floor(r() * 3) : r() < 0.65 || poor ? 0 : 2
    if (k === 0) {
      // Penny loaves in ranks.
      const nx = max(1, floor(w / 0.165)), nz = max(1, floor((depth - 0.08) / 0.17))
      const rows = v === 2 ? 1 : 1 + floor(r() * nz)
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < nx; i++) {
          if (r() > full + (v === 2 ? 0.1 : 0.15)) continue
          penny(c, s.x + (i - (nx - 1) / 2) * 0.165 + (r() - 0.5) * 0.012, c.low,
            c.lip - 0.09 - j * 0.165 - r() * 0.012, between(r, 0.92, 1.05))
        }
    } else if (k === 1) {
      const rx = min(0.2, w / 2), rz = min(0.17, depth / 2 - 0.05), z = deep(c, 0.7, rz * 2)
      as(c, 'manchets', () => {
        coarser(b, 0.5, () => basket(c, s.x, c.low, z, rx, rz, 0.085))
        const n = v === 2 ? floor(r() * 3) : 7 + floor(r() * 7)
        coarser(b, 0.4, () => { for (let i = 0; i < n; i++) {
          const row = i < 8 ? 0 : 1, a = i * 2.4
          const q = row ? 0.34 : sqrt((i + 0.4) / 8)
          manchet(c, s.x + sin(a) * q * (rx - 0.05), c.low + 0.05 + row * 0.048, z + cos(a) * q * (rz - 0.05), between(r, 0.94, 1.08))
        } })
      })
    } else {
      const rad = min(between(r, 0.105, 0.14), w / 2, depth / 2 - 0.05)
      const z = deep(c, 0.75, rad * 2)
      brown(c, s.x, c.low, z, rad)
      if (r() < 0.45 && v !== 2) brown(c, s.x + (r() - 0.5) * 0.04, c.low + rad * 0.84, z, rad * 0.86)
    }
  })
  if (c.shelf) {
    const room = shelfRoom(c)
    let x = c.l + 0.05
    while (x < c.h - 0.2) {
      const rad = min(between(r, 0.1, 0.13), room / 2)
      if (r() < (v === 2 ? 0.25 : c.full * min(1, 2 / (c.h - c.l))) * c.thin) {
        if (v !== 1 && rad > 0.075) {
          // Stood on edge, leaning on the back.
          tipped(b, x + rad, onShelf(c) + rad, -0.25, PI / 2 - 0.16, (r() - 0.5) * 0.4, 0, () => brown(c, 0, -rad * 0.45, 0, rad * 0.98))
          x += rad * 2 + 0.012
        } else {
          brown(c, x + rad, onShelf(c), -0.24, min(rad, room))
          x += rad * 2 + 0.02
        }
      } else x += between(r, 0.1, 0.25)
    }
  }
}

const skins = [[0xb0a23c, 0xbd8a2e], [0xc4a23a, 0xb35f2c], [0xa2382a, 0xb4632f], [0x96713a, 0x86702f]]
const pears = [0xa59a3a, 0x9b7a30, 0x8f8b3c]
// Fruit heaped to a low crown within an ellipse, the middle ones highest.
const heapOf = each((c, x, y, z, rx, rz, kind) => kind + 's', (c, x, y, z, rx, rz, kind, most) => {
  const { b, r } = c
  const size = kind === 'walnut' ? 0.05 : kind === 'medlar' ? 0.054 : between(r, 0.076, 0.086)
  const skin = kind === 'apple' ? pick(r, skins) : kind === 'pear' ? [pick(r, pears), pick(r, pears)] : null
  const body = skin ? skin[0] : kind === 'walnut' ? 0x8c6a3e : 0x7a5232
  const room = max(1, round((2.6 * rx * rz) / (size * size * 0.8)))
  const n = min(most, room)
  if (!n) return
  if (b.near) {
    // Straw under them, to keep them from bruising.
    const L = ware.lot(), n_ = b.near.r
    for (let i = 0; i < 150; i++) {
      const a = n_() * TAU, q = sqrt(n_()), t = n_() * TAU, h = y + size * 0.36 * max(0, 1 - q * q) + 0.003 + 0.006 * n_()
      const A = [x + sin(a) * q * rx * 0.86, h, z + cos(a) * q * rz * 0.86]
      L.line([A, [A[0] + sin(t) * 0.018, h + 0.004 * n_(), A[2] + cos(t) * 0.018], [A[0] + sin(t) * 0.036, h - 0.004, A[2] + cos(t) * 0.036]], 0.0014, tone(0xc4a056, 0.7 + 0.55 * n_()), 3)
    }
    L.draw(b, 'straw')
  }
  soft(b, x, y, z, rx * 1.7, size * 0.8, rz * 1.7, b.near ? 0x6e5228 : tone(body, 0.6), 'base', { e1: 1, e2: 1, n: 10, m: 4, floorAt: -0.1 })
  const turn = r() * TAU
  for (let i = 0; i < n; i++) {
    const a = turn + i * 2.4, d = sqrt((i + 0.35) / max(n, room * 0.6))
    const X = x + sin(a) * d * max(0, rx - size * 0.5) + (r() - 0.5) * 0.01
    const Z = z + cos(a) * d * max(0, rz - size * 0.5) + (r() - 0.5) * 0.01
    const Y = y + size * (0.55 + 0.7 * max(0, 1 - d * d) * min(1, n / 9)) + r() * 0.008
        if (skin) {
          const col = tone(skin[r() < 0.65 ? 0 : 1], between(r, 0.8, 1.12))
          orchard(b, X, Y, Z, size * between(r, 0.93, 1.06), col, kind === 'pear', r() * TAU, r() < 0.12)
        } else if (kind === 'walnut') {
          const col = tone(0xa17c48, between(r, 0.75, 1.1)), phase = r() * 6, turn_ = r() * 3
          if (!b.near) soft(b, X, Y - 0.008, Z, size, size * 0.9, size * 0.92, col, 'base', { e1: 0.9, e2: 1, n: 7, m: 4, lump: 0.08, phase, turn: turn_ })
          else {
            const cracked = i === n - 1 && b.near.some(0.7)
            ware.walnut(b, X, Y - 0.008, Z, size, col, turn_, cracked)
            if (cracked) b.near.tell('One shell is broken open and shows the wrinkled kernel.')
          }
        } else {
          const col = tone(0x855a34, between(r, 0.75, 1.15))
          if (!b.near) soft(b, X, Y - 0.008, Z, size, size * 0.86, size, col, 'base', { e1: 0.9, e2: 1, n: 7, m: 3 })
          for (let k = 0; k < 4; k++) {
            const a = k * PI / 2 + r()
            if (!b.near) b.rod([X, Y + size * 0.3 - 0.008, Z], [X + 0.012 * sin(a), Y + size * 0.56 - 0.008, Z + 0.012 * cos(a)], 0.0032, 0x49301f, 3, 0.001)
          }
          if (b.near) {
            ware.medlar(b, X, Y - 0.008, Z, size, col, b.near.r() * TAU, b.near.between(0.05, 0.6))
            b.near.tell('Each medlar ends in an open crown of five dry points.')
          }
        }
    }
})
function onion(c, x, y, z, s, color, tie, flat = 1) {
  const { b } = c
  if (b.near) return ware.onion(b, x, y, z, s, color, { tie, flat, turn: b.near.r() * TAU, peel: b.near.some(0.12) })
  revolve(b, x, y, z, [[0, 0.006, 0.6], [0.008 * s * flat, 0.028 * s, 0.85], [0.03 * s * flat, 0.038 * s], [0.052 * s * flat, 0.03 * s, 1.15], [0.066 * s * flat, 0.009 * s, 1.1], [0.09 * s, 0.004, 1.2]], color, 'base', 6)
}
const onionRope = each('onions', (c, x, top, z, n) => {
  const { b, r } = c
  const color = pick(r, [0xb1702f, 0xc28b45, 0x8e4a33])
  // Round ones or flat ones.
  const flat = ware.chance(x, top, z) < 0.4 ? 0.8 : 1
  if (b.near) ware.plait(b, x, top + 0.008, z, 0.045 * n + 0.038)
  else b.rod([x, top + 0.008, z], [x, top - 0.045 * n - 0.03, z], 0.008, straw, 4)
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1, Y = top - 0.11 - i * 0.042
    onion(c, x + s * 0.027, Y, z + 0.016 * sin(i * 2.1) + 0.006, between(r, 0.85, 1.08), tone(color, between(r, 0.85, 1.15)), [x + s * 0.004, Y + 0.082, z + 0.004], flat)
  }
  if (b.near) b.near.tell('The dried necks are plaited together, with a loop at the top to hang them by.')
})

function fruiterer(c, v) {
  const { b, r, poor } = c
  const t = hanging(c)
  const slots = bays(c, v === 2 ? 0.3 : 0.4, max(0.55, c.full))
  const depth = c.lip - c.back
  const budget = 40 * c.thin
  const each = max(5, floor(budget / slots.length))
  slots.forEach((s, i) => {
    const kind = v === 2 ? pick(r, ['walnut', 'medlar', 'apple', 'walnut']) : r() < 0.62 ? 'apple' : 'pear'
    const rx = min(v === 2 ? 0.12 : 0.155, s.w / 2 - 0.008)
    const rz = min(v === 2 ? 0.11 : 0.14, depth / 2 - 0.04)
    const z = deep(c, between(r, 0.6, 0.95), rz * 2)
    const few = r() > c.full ? 0.35 : 1
    const n = max(2, floor(min(each, 16) * few))
    if (v === 1 && i % 2) {
      // Loose on the board.
      heapOf(c, s.x, c.low, z, rx, rz * 0.9, kind, n)
    } else {
      const h = v === 2 ? 0.07 : 0.095
      basket(c, s.x, c.low, z, rx, rz, h, pick(r, [0xab7e42, 0x8d6535, 0xbd9355]))
      heapOf(c, s.x, c.low + h - 0.035, z, rx - 0.02, rz - 0.02, kind, n)
    }
  })
  if (v !== 0 || r() < 0.4) {
    lath(c, t)
    for (const s of bays(c, 0.3, c.full * (v === 1 ? 0.75 : 0.35)))
      onionRope(c, s.x, t.top, t.z + (c.rail ? 0 : 0.03), max(3, min(10, floor((t.drop - 0.14) / 0.045), 5 + floor(r() * 5))))
  }
  if (c.shelf && !poor)
    for (const s of bays(c, 0.6, c.full * 0.55)) {
      const rx = min(0.14, s.w / 2 - 0.02)
      basket(c, s.x, onShelf(c), -0.24, rx, 0.11, 0.07)
      if (shelfRoom(c) > 0.13) heapOf(c, s.x, onShelf(c) + 0.042, -0.24, rx - 0.02, 0.09, v === 2 ? 'walnut' : pick(r, ['apple', 'walnut', 'medlar']), 3)
    }
}

// ---- potter, goldsmith

const dishShape = 0, porringer = 1
const pot = each((c, x, y, z, s, kind) => kind, (c, x, y, z, s, kind) => {
  const side = c.r() < 0.5 ? -1 : 1
  if (kind === 'jug') jug(c, x, y, z, s, side)
  else if (kind === 'bottle') bottle(c, x, y, z, s, side)
  else if (kind === 'chafer') chafing(c, x, y, z, s)
  else pipkin(c, x, y, z, s, side)
})
const stack = each((c, x, y, z, n, s, kind) => (kind === porringer ? 'porringers' : 'dishes'), (c, x, y, z, n, s, kind) => pile(c, x, y, z, n, s, kind === porringer ? 'porringers' : 'dishes'),
  (c, x, y, z, n) => ({ n }))

function potter(c, v) {
  const { b, r, poor } = c
  const depth = c.lip - c.back
  const slots = bays(c, v === 1 ? 0.3 : 0.25, max(0.5, c.full))
  const big = floor(r() * slots.length)
  slots.forEach((s, i) => {
    const size = between(r, 0.86, 1.15) * (poor ? 0.9 : 1)
    const front = depth > 0.62 && r() < 0.5
    const z = deep(c, front ? 0.28 : between(r, 0.45, 0.85), 0.2)
    const k = r()
    if (v === 0) {
      if (k < 0.72) pot(c, s.x, c.low, z, size * 1.1, k < 0.58 ? 'jug' : 'bottle')
      else stack(c, s.x, c.low, deep(c, 0.7, 0.26), 1 + floor(r() * 4), min(1, s.w / 0.28), dishShape)
    } else if (v === 1) {
      if (k < 0.52) stack(c, s.x, c.low, deep(c, 0.65, 0.27), 3 + floor(r() * (poor ? 2 : 6)), min(1.05, s.w / 0.28), dishShape)
      else if (k < 0.8) {
        pot(c, s.x - 0.055, c.low, z - 0.03, size, 'bottle')
        if (s.w > 0.24) pot(c, s.x + 0.065, c.low, z + 0.04, size * 0.8, 'bottle')
      } else stack(c, s.x, c.low, deep(c, 0.8, 0.18), 2 + floor(r() * 4), 1, porringer)
    } else {
      if (i === big) pot(c, s.x, c.low, deep(c, 0.5, 0.3), min(1.55, s.w / 0.18, clear(c, deep(c, 0.5, 0.3)) / 0.29), 'jug')
      else if (k < 0.4) pot(c, s.x, c.low, deep(c, 0.7, 0.27), min(1.1, s.w / 0.27), 'chafer')
      else if (k < 0.75) pot(c, s.x, c.low, deep(c, 0.7, 0.2), size * 1.15, 'pipkin')
      else stack(c, s.x, c.low, deep(c, 0.85, 0.18), 1 + floor(r() * 3), 1, porringer)
    }
    // A second rank of small things before the tall ones.
    if (front && r() < 0.6) pot(c, s.x + 0.05, c.low, deep(c, 1, 0.14), 0.75, pick(r, ['pipkin', 'pipkin', 'bottle']))
  })
  if (c.shelf) {
    const room = shelfRoom(c)
    for (const s of bays(c, 0.28, c.full * 0.85)) {
      if (r() < 0.28 && room > 0.27) as(c, 'dishes', () => tipped(b, s.x, onShelf(c) + 0.128, -0.33, PI / 2 - 0.2, 0, 0, () => dish(b, 0, 0, 0, 0.95, pick(r, [...greens, ...browns, 0xb9853c]), floor(r() * 3))))
      else if (r() < 0.6) pot(c, s.x, onShelf(c), -0.23, min(0.9, room / 0.27), pick(r, ['jug', 'bottle']))
      else stack(c, s.x, onShelf(c), -0.23, 1 + floor(r() * 3), min(0.95, s.w / 0.27, room / 0.13), r() < 0.5 ? porringer : dishShape)
    }
  }
}

const silver = 0xd4d4cc, gilt = 0xd9a84e
const metals = (r) => (r() < 0.42 ? gilt : r() < 0.7 ? 0xc3c2ba : silver)
const spoon = each('spoon', silverSpoon)
// A chain hung in a loop from two points of the pole.
const chain = each('chain', goldChain)
// Rings threaded on a roll of dark leather.
const rings = each('rings', (c, x, y, z, w) => ringRoll(c, x, y, z, w, metals))
const darkCloth = (c, x, w, z, d, color) =>
  soft(c.b, x, c.low + 0.006, z, w, 0.012, d, color, 'cloth', { e1: 0.6, e2: 0.12, n: 12, m: 3, lump: 0.015 })

function goldsmith(c, v) {
  const { b, r, poor } = c
  const depth = c.lip - c.back
  const t = hanging(c)
  const velvet = pick(r, [0x4e1b24, 0x1f2c25, 0x222335, 0x3a1c34])
  const piece = (x, y, z, scale, kind, room) => {
    const tall = [0.3, 0.41, 0.15, 0.2][kind]
    as(c, ['goblet', 'covered', 'salt', 'charger'][kind], () => plate(b, x, y, z, min(scale, room / tall), metals(r), kind))
  }
  if (v === 0) {
    // Cups and salts in ranks.
    for (const s of bays(c, 0.24, max(0.5, c.full))) {
      const z = deep(c, between(r, 0.45, 0.85), 0.24), kind = pick(r, [0, 0, 1, 2])
      darkCloth(c, s.x, min(0.22, s.w), z, 0.24, velvet)
      piece(s.x, c.low + 0.01, z, between(r, 0.95, 1.3), kind, clear(c, z) - 0.04)
      if (depth > 0.66 && r() < 0.4) piece(s.x + 0.08, c.low, c.lip - 0.1, 0.7, 2, 0.2)
    }
    if (c.shelf) for (const s of bays(c, 0.3, c.full * 0.75)) {
      if (r() < 0.35 && shelfRoom(c) > 0.3) as(c, 'charger', () => plate(b, s.x, onShelf(c), -0.31, 0.72, metals(r), 3))
      else piece(s.x, onShelf(c), -0.23, between(r, 0.8, 1), pick(r, [0, 1, 2]), shelfRoom(c) - 0.02)
    }
  } else if (v === 1) {
    // Spoons, rings and chains.
    const slots = bays(c, 0.42, max(0.6, c.full))
    slots.forEach((s, i) => {
      const w = min(0.42, s.w - 0.02), d = min(0.26, depth - 0.1), z = deep(c, 0.82, d)
      darkCloth(c, s.x, w, z, d, velvet)
      if (i % 2 === 0) {
        const n = floor((w - 0.04) / 0.052), color = r() < 0.7 ? silver : gilt
        for (let k = 0; k < n; k++) spoon(c, s.x + (k - (n - 1) / 2) * 0.052, c.low + 0.011, z + (r() - 0.5) * 0.015, (r() - 0.5) * 0.09, color)
      } else {
        for (let j = 0; j < (d > 0.2 ? 2 : 1); j++) rings(c, s.x, c.low + 0.01, z + (j - 0.5) * (d > 0.2 ? 0.1 : 0), w - 0.06)
      }
    })
    lath(c, t)
    for (const s of bays(c, 0.34, c.full * 0.65).slice(0, 3)) chain(c, s.x, t.top, t.z + (c.rail ? 0.02 : 0), min(0.2, s.w - 0.05), min(t.drop - 0.05, between(r, 0.14, 0.34)), r() < 0.6 ? gilt : silver)
    if (c.shelf) for (const s of bays(c, 0.45, c.full * 0.5)) piece(s.x, onShelf(c), -0.25, 0.85, pick(r, [0, 2]), shelfRoom(c) - 0.02)
  } else if (v === 2) {
    // One great cup, and the scales beside it.
    const left = r() < 0.5
    const mid = span(c.l, c.h, left ? 0.33 : 0.67)
    const z = max(deep(c, 0.6, 0.3), c.back + 0.17)
    darkCloth(c, mid, min(0.4, (c.h - c.l) * 0.4), z, min(0.36, depth - 0.08), velvet)
    as(c, 'covered', () => plate(b, mid, c.low + 0.012, z, min(1.75, (clear(c, z) - 0.05) / 0.41), gilt, 1))
    const other = span(c.l, c.h, left ? 0.72 : 0.28)
    const box = (x, y, zz, ww, h, d, color) => b.box(x, y, zz, ww, h, d, color)
    as(c, 'scales', () => b.local(other, c.low, deep(c, 0.55, 0.22), 0, () => scales({ b, box })))
    // Coin weights in a row.
    for (let i = 0; i < 5; i++) b.cyl(other - 0.12 + i * 0.055, c.low + 0.006 + i * 0.001, c.lip - 0.07, 0.022 - i * 0.002, 0.022 - i * 0.002, 0.012 - i * 0.0012, brass, 9, null, 'metal')
    if (!poor && c.h - c.l > 2.2) piece(left ? c.h - 0.2 : c.l + 0.2, c.low, z, 0.95, 0, clear(c, z) - 0.04)
  } else {
    // The plague has taken the trade: little left, behind iron bars.
    for (let x = c.l + 0.08; x < c.h - 0.05; x += 0.135) b.cyl(x, (c.low + c.high) / 2, -0.02, 0.008, 0.008, c.high - c.low - 0.01, iron, 6, null, 'metal')
    for (const y of [c.low + 0.3, c.high - 0.3]) b.box((c.l + c.h) / 2, y, -0.02, c.h - c.l - 0.01, 0.018, 0.012, iron, null, 'metal')
    const x = span(c.l + 0.2, c.h - 0.2, r())
    piece(x, c.low, min(-0.12, c.back + 0.2), 0.9, pick(r, [0, 2]), 0.3)
    if (r() < 0.6) piece(span(c.l + 0.2, c.h - 0.2, r()), c.low, c.back + 0.15, 0.8, 2, 0.2)
    darkCloth(c, span(c.l + 0.25, c.h - 0.25, r()), 0.34, deep(c, 0.85, 0.2), 0.18, velvet)
  }
}

// ---- stationer, scrivener

// A pile of unbound sheets, each quire a little askew.
const sheets = each((c) => (c.trade === 'Stationer' ? 'sheets' : 'paper'), (c, x, y, z, w, d, h) => quires(c, x, y, z, w, d, h, c.trade === 'Stationer'),
  (c) => (c.trade === 'Stationer' ? { thing: unbound } : {}))
// A printed sheet over a line, or pinned up, its foot curling forward.
const broadside = each('ballad', (c, x, top, z, w, h, turn) => {
  const { b, r } = c
  b.local(x, top, z, turn, () => {
    const curl = between(r, 0.008, 0.028), skew = (r() - 0.5) * 0.02
    const at = (u, v) => [u * w / 2 + skew * v, -v * h, curl * v * v]
    print(b, 5, [at(-1, 0), at(1, 0), at(1, 0.6), at(-1, 0.6)], 0, 1, 0, 0.6)
    print(b, 5, [at(-1, 0.6), at(1, 0.6), at(1, 1), at(-1, 1)], 0, 1, 0.6, 1)
    // Held by one split peg, or a peg at each corner.
    const pegs = r() < 0.35 ? [-0.34, 0.34] : [0]
    for (const u of pegs) for (const s of [-1, 1]) b.box(u * w + s * 0.0042, -0.006, 0.006, 0.0062, 0.038, 0.013, tone(ash, 0.9 + 0.1 * s), [0, 0, s * 0.04], 'wood')
    // A corner that has turned over.
    if (r() < 0.3) b.face(at(0.62, 1), at(1, 1), [w / 2 + skew, -h * 0.9, curl * 0.8 + 0.012], [w * 0.33 + skew, -h * 0.93, curl * 0.86 + 0.016], tone(paper, 0.82), 'base')
  })
}, (c) => ({ thing: c.bills ? bill : ballad }))
function line(c, y, z) {
  const { b } = c
  tube(b, path(14, (t) => [span(c.l + 0.02, c.h - 0.02, t), y - 0.018 * sin(PI * t), z]), 0.0035, hemp, 'base', 3)
  return (x) => y - 0.018 * sin(PI * (x - c.l - 0.02) / (c.h - c.l - 0.04))
}
const quillPot = each('quill', (c, x, y, z) => {
  const { b, r } = c
  turned(b, x, y, z, crock, pick(r, [0x6b4a32, 0x4f6b32, 0x8a7a5a]), 'glaze', 10, 0.05)
  for (let i = 0, n = 3 + floor(r() * 4); i < n; i++) quill(c, x, y + 0.045, z, x + 0.07 * sin(i * 2.4) + 0.02, y + between(r, 0.2, 0.27), z + 0.035 * cos(i * 2.4))
})
const quill = each('quill', goose)
const inkhorn = each('ink', inkpot)
// A folded bond with its tag and seal.
const bond = each('bond', parchmentBond)
// A sloped desk with a lip, a sheet on it and a pen across.
const slope = each('desk', writingSlope)

const covers = [0x6e4630, 0x8a3b2e, 0xc9b78e, 0x54371f, 0x39484a, 0xa5763f]
function stationer(c, v) {
  const { b, r, poor } = c
  const depth = c.lip - c.back
  const books = (x, y, z, w, d, most) => {
    let top = y
    for (let i = 0, n = 1 + floor(r() * most); i < n; i++) {
      const h = between(r, 0.026, 0.06), ww = w * between(r, 0.74, 1) - i * 0.008
      book(c, x + (r() - 0.5) * 0.018, top, z + (r() - 0.5) * 0.015, ww, h, d * between(r, 0.82, 1), pick(r, covers), (r() - 0.5) * 0.16)
      top += h + 0.001
    }
    return top
  }
  const hangs = v !== 1
  if (hangs) {
    const y = c.rail ?? c.high - 0.08, z = c.rail ? -0.15 : c.back + 0.05
    const low = c.shelf && c.shelf < y ? c.shelf + 0.03 : c.low + 0.3
    const at = line(c, y - 0.028, z)
    for (const s of bays(c, v === 2 ? 0.3 : 0.23, c.full * 0.75)) {
      const h = min(between(r, 0.24, 0.34), y - low - 0.07)
      if (h > 0.14) broadside(c, s.x, at(s.x) + 0.004, z, min(s.w - 0.02, h * 0.68), h, (r() - 0.5) * 0.12)
    }
  }
  if (v === 1) {
    // Title pages stuck up as bills, and the sheets they belong to.
    const y = c.shelf ? c.shelf - 0.04 : c.high - 0.12
    for (const [x, k] of [[c.l + 0.1, 0], [c.h - 0.1, 1], [c.l + 0.27, 2]]) {
      if (k === 2 && r() < 0.5) continue
      b.box(x, y + 0.012, c.back + 0.03, 0.17, 0.02, 0.016, oak, null, 'wood')
      broadside({ ...c, bills: true }, x, y - r() * 0.06, c.back + 0.045, 0.14, 0.21, 0)
    }
  }
  for (const s of bays(c, v === 1 ? 0.28 : 0.3, max(0.55, c.full))) {
    const w = min(0.23, s.w - 0.035), d = min(between(r, 0.22, 0.3), depth - 0.1)
    const z = deep(c, between(r, 0.6, 0.95), d)
    const k = r()
    if (v === 1 ? k < 0.68 : k < 0.18) {
      const h = between(r, 0.025, poor ? 0.07 : 0.15)
      sheets(c, s.x, c.low, z, w, d, h)
      if (r() < 0.3) b.box(s.x, c.low + h + 0.008, z, 0.05, 0.014, 0.07, pick(r, [iron, 0x8d8578, oak]))
    } else if (v === 0 && k < 0.34) {
      // A book laid open.
      as(c, 'book', () => {
        for (const side of [-1, 1]) {
          grid(b, 6, 1, (u, q) => [s.x + side * u * w * 0.55, c.low + 0.012 + 0.03 * sin(PI * min(1, u * 0.9 + 0.05)) * (1 - u * 0.4), z + (q - 0.5) * d * 0.9], paper)
          for (let j = -4; j <= 4; j++) b.box(s.x + side * w * 0.3, c.low + 0.036, z + j * d * 0.085, w * 0.34, 0.001, 0.004, 0x5c5143, [0, 0, -side * 0.07])
        }
        b.box(s.x, c.low + 0.006, z, w * 1.16, 0.012, d * 0.96, pick(r, covers), null, 'cloth')
      }, { thing: printed })
    } else books(s.x, c.low, z, w, d, poor ? 2 : 4)
  }
  if (c.shelf)
    for (const s of bays(c, 0.3, c.full * 0.8)) {
      const w = min(0.22, s.w - 0.04), most = max(1, min(4, floor(shelfRoom(c) / 0.062)))
      if (r() < 0.75) books(s.x, onShelf(c), -0.24, w, 0.25, most)
      else sheets(c, s.x, onShelf(c), -0.24, w, 0.24, between(r, 0.02, min(0.12, shelfRoom(c) - 0.02)))
    }
}

function scrivener(c, v) {
  const { b, r, poor } = c
  const depth = c.lip - c.back
  const t = hanging(c)
  const w = c.h - c.l
  const sw = min(0.44, w - 0.3), sd = min(0.34, depth - 0.1)
  const at = span(c.l + sw / 2 + 0.04, c.h - sw / 2 - 0.04, v === 1 ? (r() < 0.5 ? 0 : 1) : between(r, 0.2, 0.8))
  slope(c, at, deep(c, 0.6, sd), sw, sd)
  for (const s of bays(c, 0.24, max(0.45, c.full * (v === 2 ? 0.55 : 1)))) {
    if (abs(s.x - at) < sw / 2 + 0.09) continue
    const z = deep(c, between(r, 0.55, 0.9), 0.18), k = floor(r() * (v === 0 ? 4 : 3))
    if (k === 0) sheets(c, s.x, c.low, z, min(0.19, s.w - 0.03), min(0.25, depth - 0.12), between(r, 0.012, poor ? 0.03 : 0.08))
    else if (k === 1) for (let i = 0, n = 2 + floor(r() * 3); i < n; i++) bond(c, s.x + (r() - 0.5) * 0.08, c.low + i * 0.017, z - 0.02, (r() - 0.5) * 1.1, true)
    else if (k === 2) {
      quillPot(c, s.x - 0.04, c.low, z - 0.04)
      inkhorn(c, s.x + 0.06, c.low, z + 0.05)
    } else {
      // A penknife, loose quills and the sand box.
      as(c, 'quill', () => {
        for (let i = 0; i < 3; i++) quill(c, s.x - 0.07, c.low + 0.008, z + i * 0.025, s.x + 0.1, c.low + 0.016, z + i * 0.037 - 0.03)
      })
      as(c, 'sand', () => pounce(c, s.x - 0.06, c.low, z - 0.08))
      as(c, 'penknife', () => penknife(b, s.x, c.low, z + 0.09))
    }
  }
  if (v !== 0 || r() < 0.3) {
    const y = t.top, z = c.rail ? -0.16 : c.back + 0.05
    const hang = line(c, y - 0.028, z)
    for (const s of bays(c, 0.17, v === 1 ? c.full * 0.75 : c.full * 0.35))
      if (t.drop > 0.3) bond(c, s.x, hang(s.x), z, (r() - 0.5) * 0.5, false)
  }
  if (c.shelf)
    for (const s of bays(c, 0.34, c.full * (v === 2 ? 0.3 : 0.7))) {
      const k = r()
      if (k < 0.5) sheets(c, s.x, onShelf(c), -0.24, min(0.2, s.w - 0.03), 0.25, between(r, 0.02, min(0.1, shelfRoom(c) - 0.02)))
      else if (k < 0.75 && shelfRoom(c) > 0.28) quillPot(c, s.x, onShelf(c), -0.23)
      else book(c, s.x, onShelf(c), -0.24, 0.2, min(0.07, shelfRoom(c)), 0.26, pick(r, covers))
    }
}

// ----

const shops = [
  [/Mercer/, mercer, 3], [/Draper/, draper, 3], [/Haberdasher/, haberdasher, 3], [/Tailor/, tailor, 3],
  [/Broker|Upholster/, broker, 3], [/Weaver/, weaver, 3], [/Grocer/, grocer, 3], [/Chandler/, chandler, 3],
  [/Bake|Baker/, baker, 3], [/Fruiterer/, fruiterer, 3], [/Potter/, potter, 3], [/Goldsmith/, goldsmith, 4],
  [/Stationer/, stationer, 3], [/Scrivener/, scrivener, 3],
]
const trades = {
  mercer: 'Mercer', cloth: 'Draper', weaver: 'Weaver', grocer: 'Grocer', bakehouse: 'Bakehouse',
  fruit: 'Fruiterer', potter: 'Potter', goldsmith: 'Goldsmith', stationer: 'Stationer',
}

// The most triangles one window may take. A window that runs over is set
// out again with less in it.
const most = 6400

export function windowGoods(b, shop, space) {
  if (!trades[shop.trade]) return false
  const found = shops.find(([name]) => name.test(shop.name || '')) || shops.find(([name]) => name.test(trades[shop.trade]))
  const [is, draw, ways] = found
  const trade = is.source.split('|')[0]
  const wealth = shop.wealth ?? 0.5
  const poor = wealth < 0.3
  const before = sizes(b)
  for (let thin = 1; ; thin *= 0.78) {
    const r = rng((shop.seed ^ 0x51ab3c7d) >>> 0)
    for (let i = 0; i < 4; i++) r()
    const way = floor(r() * ways)
    // It is a plague year. Some men have little to show.
    const full = poor ? between(r, 0.5, 0.78) : r() < 0.12 ? between(r, 0.5, 0.7) : between(r, 0.92, 1.2)
    const made = []
    // A thing drawn again by itself is trimmed as the window was.
    const frame = b.frame
    const fit = () => {
      const now = b.frame
      b.frame = frame
      within(b, space, new Map())
      b.frame = now
    }
    dealing({ trade, wealth, fit }, () => draw({ ...space, b, r, poor, wealth, full, thin, made, trade }, way))
    if (thin < 0.2 || triangles(b, before) <= most) break
    made.forEach(unmark)
    restore(b, before)
  }
  within(b, space, before)
  return true
}

const lists = ['pos', 'norm', 'color', 'uv', 'index', 'kind', 'shade']
const sizes = (b) => new Map([...b.bins].map(([key, bin]) => [key, lists.map((k) => bin[k]?.length)]))
function triangles(b, before) {
  let n = 0
  for (const [key, bin] of b.bins) n += (bin.index.length - (before.get(key)?.[4] ?? 0)) / 3
  return n
}
function restore(b, before) {
  for (const [key, bin] of b.bins) {
    const was = before.get(key)
    if (!was) b.bins.delete(key)
    else lists.forEach((k, i) => bin[k] && (bin[k].length = was[i]))
  }
}

// A wide hat or a full sleeve at the end of a row is pressed in by the jamb.
function within(b, { l, h, back }, before) {
  const out = b.frame.clone().invert(), v = new Vector3()
  for (const [key, bin] of b.bins)
    for (let i = before.get(key)?.[0] ?? 0; i < bin.pos.length; i += 3) {
      v.set(bin.pos[i], bin.pos[i + 1], bin.pos[i + 2]).applyMatrix4(out)
      if (v.x >= l && v.x <= h && v.z >= back) continue
      v.set(max(l, min(h, v.x)), v.y, max(back, v.z)).applyMatrix4(b.frame)
      bin.pos[i] = v.x
      bin.pos[i + 1] = v.y
      bin.pos[i + 2] = v.z
    }
}
