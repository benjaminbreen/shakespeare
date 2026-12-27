import { setItem, setTable } from '../things/ware-batch.js'
import { by } from './silver.js'
import { tallow, candlesticks, wrappedPaper } from './room-goods.js'
import { bearded } from './earthenware.js'
import { wall, strap } from './wheelwork.js'
import { firewood } from '../things/ware-model.js'
import { fitting, coffer } from '../things/fittings.js'
import * as T from 'three'
import { rng } from '../motion.js'
import { mul, texture } from '../rose/fabric.js'
import { mark, fronted } from '../things/labels.js'
import { stock } from '../things/stock.js'
import * as ware from '../things/fine/grocery.js'
import { Ware } from '../things/ware.js'
import { foods, wares } from '../things/catalogue.js'
import { bookFor, byId } from '../things/books.js'
import { greyhoundShop } from '../west/greyhound.js'
import { blaze } from './hearth.js'
import { streetRoom } from './street-rooms.js'
import { candleFlame } from './wicks.js'
import { beaker, dish, pitcher, splitLoaf, turned } from './turnery.js'
import { carving, dresser, field, trestle } from './joinery.js'
import { panel as clothPanel } from './house-cloth.js'
import { looseStool } from './room-objects.js'
import { tavern } from '../south/pauls-head.js'

// All dimensions in metres. The front door is at (0,0), with the room
// extending along -Z. Furniture registers its bounds in this coordinate
// system before the house rotates into its place on the street.
const { PI, sin, cos, floor, abs } = Math
const oak = 0x86502b,
  edge = 0xaa6c36,
  chestnut = 0x613523,
  walnut = 0x492820,
  ash = 0xbf9057,
  iron = 0x393332,
  brass = 0xd69c42,
  gold = 0xf2c566,
  tin = 0xb7bebb,
  straw = 0xdca444,
  linen = 0xf2e1b8,
  ink = 0x251718,
  earth = 0x98452a,
  honey = 0xbf7036,
  red = 0xa63727,
  wine = 0x702836,
  leaf = 0x375941,
  blue = 0x304760,
  indigo = 0x1f4450,
  sea = 0x2c6b68,
  willow = 0x8b833d,
  butter = 0xffedab
const pair = [-1, 1],
  dyes = [wine, sea, red, blue, willow, leaf, 0xd39237, 0xb96349, linen]

// Grouped trades share a room envelope, casework, table construction,
// vessels and lighting. Only the fittings and work in progress are unique.
export function kit(b, o) {
  const R = rng(Math.imul(o.seed | 0, 0x9e3779b9) ^ 0x6ad0),
    pick = (a) => a[Math.floor(R() * a.length)],
    flip = R() < 0.5 ? -1 : 1,
    W = o.width,
    D = o.depth,
    L = W * 0.5 - 0.2,
    K = 0.22 - D
  const box = (x, y, z, w, h, d, c = oak, s = 'wood', a = null) =>
    b.box(x, y, z, w, h, d, c, a, s, s === 'wood' ? [w * 0.6, h * 0.86] : undefined)
  const post = (x, z, y, h, w, c = oak) => b.post([x, z], y, h, w, c)
  const band = (x, y, z, r, h, c, n = 12) => b.cyl(x, y, z, r, r, h, c, n)
  const disc = (x, y, z, r, c) => band(x, y, z, r, 0.003, c, 14)
  const table = (w, d, h = 0.87, c = oak, ornate = false) => {
    b.tabletop(w, d, h, o.room)
    const n = Math.ceil(d / 0.245)
    for (let j = 0; j < n; j++)
      box(0, h - 0.037, ((j + 0.5) / n - 0.5) * d, w, 0.074, d / n - 0.004, mul(c, 0.92 + 0.23 * R()))
    box(0, h - 0.115, 0, w - 0.136, 0.103, d - 0.092, chestnut)
    // Even an ordinary stool has a projecting lip above its rails.
    box(0, h - 0.065, 0, w + 0.006, 0.012, d + 0.006, mul(c, 1.24))
    for (const u of pair) {
      const x = u * (w * 0.5 - 0.133)
      for (const v of pair) {
        const z = v * (d * 0.5 - 0.101)
        if (ornate) trestle(b, box, x, z, h, c)
        else post(x, z, 0, h - 0.11, h < 0.5 ? 0.064 : 0.082, c)
      }
      box(x, 0.126, 0, 0.074, 0.073, d - 0.087, c)
      box(0, 0.176, u * (d * 0.5 - 0.101), w - 0.248, 0.065, 0.064, c)
    }
    if (ornate) {
      for (const y of [h - 0.095, h - 0.13, h - 0.172]) box(0, y, 0, w - 0.12, 0.014, d - 0.063, edge)
      for (const u of pair) box(u * (w / 2 - 0.042), h - 0.036, 0, 0.081, 0.075, d, c)
    }
  }
  const block = (x, z, w, d, draw, a = 0, high = false) => {
    const co = Math.abs(cos(a)),
      si = Math.abs(sin(a))
    o.block(x, z, co * w + si * d, co * d + si * w, high)
    b.local(x, 0, z, a, draw)
  }
  const tableBlock = (x, z, w, d, h, draw, tippable = true) =>
    block(x, z, w, d, () => {
      const f = setTable(b, o, w, d, h, draw, tippable)
      if (f && o.level && o.lot) f.solid = o.solids.find(([u,v]) => u === x && v === z)
    })
  const stool = (x, z, w = 0.46, d = 0.395, a = 0, floor) => {
    const h = 0.477, seat = () => table(w, d, h, chestnut)
    if (floor && looseStool(b, o, x, z, w, d, h, a, seat, floor)) return
    fitting(b,'seat',x,h,z,{w,d,yaw:a})
    block(x, z, w, d, seat, a)
  }
  const candle = (x, y, z, h = 0.244, power = 1.8) =>
    setItem(b, o, 'candle', x, y, z, () => candlestick(x, y, z, h, power), { h: h + .286 })
  const candlestick = (x, y, z, h, power) => {
    turned(
      b, x, y, z,
      candlesticks[Math.floor(by(x, y, z) * candlesticks.length)],
      brass, 'metal', 12,
    )
    if (by(x, y, z) < 1 / 3) band(x, y + 0.148, z, 0.041, 0.023, honey)
    b.cyl(x, y + 0.286 + h / 2, z, 0.021, 0.024, h, 0xffdb91, 10)
    if (b.near) tallow(b, x, y + 0.286, z, h, 0.0222, y + 0.249)
    const a = y + 0.286 + h
    b.rod([x, a - 0.01, z], [x + 0.003, a + 0.024, z], 0.003, ink, 5)
    for (let i = 0; i < 3; i++) {
      const t = h * 120 + i * 2.21
      const end = a - (0.036 + 0.011 * i)
      const u = x + 0.02 * cos(t), v = z + 0.02 * sin(t)
      b.rod([u, a - 0.004, v], [u, end, v], 0.0042, 0xffe2ab, 6, 0.0025)
      b.oval(u, end, v, 0.008, 0.014, 0.008, 0xffedc4)
    }
    candleFlame(b, x, a + 0.014, z, 0.059)
    o.lamp(x, y + 0.337 + h, z, power, 'wick')
    return mark(b, x, y + (h + .286) * .5, z, .093, wares.candle, (h + .286) * .5)
  }
  const hang = (x, z, y = 1.96, power = 2.1) => {
    mark(b, x, y + 0.16, z, 0.2, wares.lantern)
    b.rod([x, y + 0.38, z], [x, 2.96, z], 0.011, iron, 6)
    for (const h of [y, y + 0.312]) band(x, h, z, 0.127, 0.032, iron, 6)
    b.cyl(x, y + 0.377, z, 0.042, 0.164, 0.112, iron, 6)
    for (let i = 0; i < 6; i++) {
      const u = x + 0.117 * sin((i * PI) / 3),
        v = z + 0.117 * cos((i * PI) / 3)
      b.rod([u, y, v], [u, y + 0.308, v], 0.009, iron, 5)
    }
    // A banded crown and crossed wires give each face a dark edge
    // against the light inside the horn.
    for (const h of [y + 0.027, y + 0.285]) band(x, h, z, 0.127, 0.012, brass, 6)
    b.cyl(x, y - 0.029, z, 0.091, 0.032, 0.047, iron, 6)
    b.ball(x, y - 0.067, z, 0.061, 0.081, 0.061, brass, null, 6)
    for (let j = 0; j < 6; j++) {
      const a = j * PI / 3, u = a + PI / 3
      const v = (a + u) / 2
      const p = [x + 0.132 * sin(v), y + 0.158, z + 0.132 * cos(v)]
      for (const t of [a, u])
        b.rod([x + 0.117 * sin(t), y + 0.283, z + 0.117 * cos(t)], p, 0.0047, iron, 4)
    }
    b.box(x, y + 0.151, z, 0.119, 0.267, 0.119, 0xffba58, null, 'flame')
    b.box(x, y + 0.151, z, 0.149, 0.278, 0.149, 0xffd47d, [0, 0.78, 0], 'flame')
    o.lamp(x, y + 0.156, z, power, 'horn')
  }
  const crate = (x, z, w = 1.26, d = 0.66, h = 0.59, a = 0) =>
    block(
      x,
      z,
      w,
      d,
      () => {
        if (!o.street) {
          for (let i = 0; i < 4; i++) R()
          return coffer(b,0,0,0,w,d,0,h)
        }
        for (let i = 0; i < 4; i++)
          box(0, (i + 0.5) * h * 0.24, 0, w - 0.039, h * 0.24 - 0.003, d - 0.019, mul(oak, 0.82 + 0.2 * R()))
        box(0, h - 0.034, 0, w, 0.069, d, edge)
        for (const u of pair) {
          box(u * (w * 0.34), h * 0.49, 0, 0.051, h * 1.024, d + 0.009, iron, 'metal')
          box(0, h * u * 0.38 + h * 0.48, 0, w - 0.022, 0.067, d + 0.011, chestnut)
          for (let k = 0; k < 4; k++)
            b.cyl(u * w * 0.34, (k + 1) * 0.203 * h, d * 0.5 + 0.008, 0.011, 0.01, 0.011, brass, 5, [
              PI / 2,
              0,
              0,
            ])
        }
        box(0, h * 0.71, d / 2 + 0.019, 0.11, 0.142, 0.023, iron, 'metal')
        b.ball(0, h * 0.7, d * 0.5 + 0.044, 0.035, 0.036, 0.024, brass, null, 6)
      },
      a,
    )
  const shelf = (x, z, w, d, n, y0 = 0.48, pitch = 0.381, stock, a = 0) => {
    const h = y0 + n * pitch + 0.07
    block(
      x,
      z,
      w,
      d,
      () => {
        box(0, h / 2, -d / 2 + 0.016, w, h, 0.029, walnut)
        for (const s of pair) box(s * (w / 2 - 0.033), h / 2, 0, 0.069, h, d, chestnut)
        for (const [top, width, c] of [
          [0.05, w + 0.04, chestnut],
          [h - 0.066, w + 0.093, oak],
          [h, w + 0.171, edge],
        ])
          box(0, top, 0, width, 0.067, d + 0.033, c)
        dresser(b, box, w, h, d, y0)
        for (let k = 0; k < n; k++) {
          const y = y0 + k * pitch
          box(0, y - 0.031, 0, w - 0.045, 0.061, d, oak)
          box(0, y - 0.011, d / 2, w, 0.021, 0.017, edge)
          stock(y, k, w - 0.204)
        }
      },
      a,
      true,
    )
  }
  const cupboard = (x, z, a = 0) => {
    const w = 1.43
    shelf(
      x,
      z,
      w,
      0.42,
      3,
      0.873,
      0.415,
      (y, k, span) => {
        if (k === 0) {
          for (const u of pair) {
            box(u * 0.32, 0.449, 0.153, 0.619, 0.709, 0.08, oak)
            box(u * 0.32, 0.45, 0.199, 0.517, 0.597, 0.03, chestnut)
            box(u * 0.32, 0.45, 0.222, 0.478, 0.546, 0.029, edge)
            box(u * 0.32, 0.45, 0.24, 0.41, 0.48, 0.016, oak)
            carving(b, u * 0.32, 0.45, 0.249, 0.184)
            for (const h of [0.243, 0.647]) box(u * 0.537, h, 0.257, 0.174, 0.027, 0.015, iron, 'metal')
            b.ball(u * 0.113, 0.47, 0.263, 0.036, 0.041, 0.062, brass, null, 6)
          }
        }
        if (k === 0 || k === 2)
          for (let i = 0; i < 4; i++)
            jug((i - 1.5) * 0.29, y, 0.0, 0.66 + 0.29 * R(), pick([willow, sea, honey, earth]), true)
        if (k === 1)
          for (let i = 0; i < 4; i++) {
            const x = (i - 1.5) * 0.305
            b.cyl(x, y + 0.168, -0.088, 0.151, 0.154, 0.027, tin, 16, [1.44, 0, 0])
            b.cyl(x, y + 0.168, -0.067, 0.112, 0.105, 0.017, 0x727779, 16, [1.44, 0, 0])
          }
      },
      a,
    )
  }
  const at = (x, y, z) => o.seed + x * 911 + y * 53 + z * 17
  const jug = (x, y, z, s = 1, c = honey, onShelf = false) =>
    setItem(b, o, 'jug', x, y, z, () => {
      pitcher(b, x, y, z, s, c, onShelf)
      return mark(b, x, y + 0.13 * s, z, 0.13 * s, new Ware('jug', at(x, y, z), { color: c }))
    }, { r: .096 * s, h: .268 * s, color: c })
  const bowl = (x, y, z, r, c = earth, food = null, onShelf = false, contents) =>
    setItem(b, o, 'bowl', x, y, z, () => {
      dish(b, x, y, z, r, c, food, onShelf)
      return contents?.() || mark(b, x, y + 0.04, z, r * 1.05, new Ware('bowl', at(x, y, z), { color: c }))
    }, { r, h: .6 * r, color: c })
  const cup = (x, y, z, c = tin) =>
    setItem(b, o, 'cup', x, y, z, () => {
      beaker(b, x, y, z, c, c === tin || c === 0xc1c2b7)
      return mark(b, x, y + 0.06, z, 0.07, new Ware('cup', at(x, y, z), { color: c, form: c === tin || c === 0xc1c2b7 ? 'pewter' : '' }))
    }, { color: c })
  const tub = (x, z, s = 1, y = 0) => {
    const d = 0.64 * s,
      h = 0.834 * s
    const pr = [
      [0, 0.26],
      [0.062, 0.27],
      [0.33, 0.309],
      [0.51, 0.31],
      [0.79, 0.274],
      [0.83, 0.27],
    ].map(([v, r]) => [v * s, r * s])
    // Meet the hoops with individually shaded staves, leaving a dark
    // thread between neighbouring boards.
    const color = pick([oak, honey, edge])
    for (let j = 0; j < 14; j++) {
      const a = j * PI / 7, u = a + PI / 7
      const P = (t, [h, r]) => [x + r * sin(t), y + h, z + r * cos(t)]
      const wood = mul(color, 0.957 + 0.174 * sin(j * 15.26))
      for (let k = 1; k < pr.length; k++) {
        const lo = pr[k - 1], hi = pr[k]
        b.face(P(a + 0.018, lo), P(u, lo), P(u, hi), P(a + 0.018, hi), wood, 'wood', [0.155, 0.56], [0.67, 0.97, 1, 0.73])
        b.face(P(a, lo), P(a + 0.018, lo), P(a + 0.018, hi), P(a, hi), walnut, 'base')
      }
      if (!(j % 2))
        b.oval(x + 0.304 * s * sin(a), y + 0.66 * s, z + 0.304 * s * cos(a), 0.028, 0.025, 0.028, brass)
    }
    for (const [a, r] of [
      [0.057, 0.281],
      [0.158, 0.304],
      [0.66, 0.304],
      [0.777, 0.286],
    ])
      band(x, y + a * s, z, r * s, 0.041 * s, iron, 14)
    disc(x, y + h, z, 0.272 * s, chestnut)
    for (let j = -3; j <= 3; j++) {
      const dx = j * 0.071 * s,
        l = 2 * Math.sqrt(0.263 ** 2 * s ** 2 - dx ** 2)
      box(x + dx, y + h + 0.007, z, 0.068 * s, 0.013, l, mul(edge, 0.68 + 0.32 * R()))
    }
    if (!y) o.block(x, z, d, d)
  }
  const herbs = (x, y, z, n = 7) => {
    const form = ware.herbForms[abs(Math.round(x * 7 + z * 3)) % 4]
    stock(b, 'herbs', () => {
    const rr = rng((R() * 2147483647) | 0), sprays = []
    b.rod([x, y + 0.085, z], [x, 2.93, z], 0.006, ash, 5)
    for (let k = 0; k < n; k++) {
      const a = k * 2.4,
        ox = x + 0.135 * sin(a) * rr(),
        oz = z + 0.135 * cos(a) * rr()
      b.rod([x, y + 0.09, z], [ox, y - 0.24, oz], 0.004, willow, 4)
      if (b.near) sprays.push([[x, y + 0.02, z], [ox, y - 0.28, oz]])
      for (let j = 0; j < 3; j++) {
        // Rolled either way, so both drawings use the same numbers.
        const long = 0.094 + rr() * 0.094, c = pick([willow, leaf, 0x5b6625, 0x9d933b]), tilt = [rr() - 0.5, a, rr() - 0.5]
        if (!b.near) b.oval(ox, y - 0.091 * j, oz, 0.052, long, 0.045, c, tilt)
      }
    }
    band(x, y + 0.012, z, 0.041, 0.018, ash)
    if (b.near) {
      const kinds = ware.herbKinds(form)
      kinds.forEach((kind, k) => ware.sprigs(b, kind, sprays.filter((_, i) => i % kinds.length === k)))
    }
    }, { form })
  }
  return {
    b,
    o,
    R,
    pick,
    W,
    D,
    L,
    K,
    flip,
    box,
    post,
    band,
    disc,
    table,
    tableBlock,
    block,
    stool,
    candle,
    hang,
    crate,
    shelf,
    cupboard,
    jug,
    bowl,
    cup,
    tub,
    herbs,
  }
}

function lining(m, finish) {
  const { b, o, W, D, L, K, R, box, post } = m
  const { panel, stone } = finish || roomTypes[o.room]
  // Keep fire on the frame of this house, including the beams above a hanging.
  if (!stone) {
    const nx = Math.ceil(W/1.65), nz = Math.ceil(D/1.65)
    for (const s of pair) for (let i=0;i<nz;i++)
      fitting(b,'timber',s*(L-.14),1.24,-D*(i+.5)/nz,{w:D/nz,h:2.45,d:.18,yaw:-s*PI/2})
    for (let i=0;i<nx;i++)
      fitting(b,'timber',-L+W*(i+.5)/nx,1.24,K+.14,{w:W/nx,h:2.45,d:.18})
  }
  const shop = panel === 'tall'
  const n = stone ? 14 : Math.round(D / 0.274)
  const painted = shop || o.trade === 'inn' || (o.trade === 'house' && ((o.seed >>> 3) & 1)) || o.room === 'paulshead'
  for (let j = 0; j < n; j++) {
    const a = (-D * j) / n,
      c = (-D * (j + 1)) / n + 0.003
    const cols = finish ? Math.ceil(W / (stone ? 0.58 : 2.6)) : stone ? 13 : 3
    let x = -W / 2
    for (let k = 1; k <= cols; k++) {
      const u = k === cols ? W * 0.5 : -W * 0.5 + (W * k) / cols + (R() - 0.5) * (stone ? 0.065 : Math.min(1.7, 0.75 * W / cols))
      const fade = (l) => 0.48 + 0.53 * Math.min(1, l * 6, (1 - l) * 6)
      const v1 = fade((x + W * 0.5) / W),
        v2 = fade((u + W * 0.5) / W)
      const y1 = 0.58 + 0.42 * Math.min(1, j / 3, (n - j) / 3),
        y2 = 0.58 + 0.42 * Math.min(1, (j + 1) / 3, (n - j - 1) / 3)
      const mat = stone ? 'flags' : 'wood',
        color = mul(stone ? 0xbca082 : 0x99623e, 0.83 + 0.26 * R())
      b.face(
        [x, 0.008, a],
        [u - 0.003, 0.008, a],
        [u - 0.003, 0.008, c],
        [x, 0.008, c],
        color,
        mat,
        stone ? [1, 1] : [0.38 * (u - x), 0.91 * (a - c)],
        [v1 * y1, v2 * y1, v2 * y2, v1 * y2],
      )
      if (!stone && j % 2 === 0 && x > -W / 2 && u - x > 0.3) {
        for (const l of [a - 0.053, c + 0.053]) {
          const u = x + 0.032, y = 0.0092, r = 0.008
          b.face([u-r, y, l], [u, y, l+r], [u+r, y, l], [u, y, l-r], walnut)
        }
      }
      x = u
    }
  }
  box(0, -0.037, -D * 0.5, W, 0.07, D, walnut)
  const h = shop ? 1.11 : 0.89
  for (const [x, z, w, a] of [
    [0, K, W - 0.4, 0],
    [-L, -D * 0.5, D - 0.4, PI / 2],
    [L, -D * 0.5, D - 0.4, -PI / 2],
  ]) {
    b.local(x, 0, z, a, () => {
      if (x === 0 && o.yardX != null) {
        const u = o.yardX
        for (const [l,r] of [[-w/2,u-.56],[u+.56,w/2]]) {
          b.wall([l,0],[r,0],0,2.87,finish.wash,'plaster')
          box((l+r)/2,.45,0,r-l,.9,.079,oak)
          box((l+r)/2,.91,0,r-l,.074,.13,walnut)
        }
        b.wall([u-.56,0],[u+.56,0],2.16,2.87,finish.wash,'plaster')
        box(u,2.21,.03,1.53,.17,.16,walnut)
        for (const j of [-1,1]) post(u+j*.614,.02,0,2.16,.14,walnut)
        return
      }
      if (finish) b.wall([-w / 2, 0], [w / 2, 0], 0, 2.85, finish.wash, 'plaster', [0.48, 0.55, 0.87, 0.8])
      for (const [y, t] of [
        [0.085, 0.17],
        [2.802, 0.197],
        [2.664, 0.053],
      ])
        box(0, y, 0, w, t, 0.124, y > 2.69 ? walnut : oak)
      if (panel) {
        const count = Math.round(w / 0.58)
        box(0, h / 2, 0, w, h, 0.051, chestnut)
        for (let j = 0; j < count; j++) {
          const u = ((j + 0.5) / count - 0.5) * w
          field(b, u, h * 0.5 + 0.013, 0.034, w / count - 0.046, h - 0.211, mul(oak, 0.96 + R() * 0.34), 0.037)
          post(u + w / count / 2 - 0.007, 0.036, 0.075, h - 0.044, 0.045, oak)
        }
        for (const y of [h - 0.076, h]) box(0, y, 0, w, 0.06, 0.153, y === h ? edge : walnut)
      }
      // Run the vine between the posts above the dado. Keep the wall
      // beside the fireplace plain, where soot would cover the painting.
      if (painted && (x || (o.trade !== 'inn' && o.trade !== 'house' && !roomTypes[o.room]?.hearth))) {
        const y = panel ? h + 0.054 : 0.969
        const count = Math.max(1, Math.round(w / 0.88))
        for (let i = 0; i < count; i++) {
          const a = w * (i / count - 0.5), c = a + w / count
          clothPanel(b, 9, [[a, y + 0.22, 0.006], [c, y + 0.22, 0.006], [c, y, 0.006], [a, y, 0.006]])
        }
      }
      for (let j = -2; j <= 2; j++) {
        const u = (j * (w - 0.15)) / 4
        post(u, 0.024, 0, 2.97, 0.145, walnut)
        for (const y of [2.17, 2.688]) {
          const r = 0.017
          b.face([u-r,y,0.098],[u,y-r,0.098],[u+r,y,0.098],[u,y+r,0.098],edge)
        }
        for (const v of pair)
          if (j * v < 2) b.beam([u, 2.084, 0.048], [u + v * 0.614, 2.768, 0.048], 0.134, 0.099, chestnut)
      }
    })
  }
  // A street room has a single shop window or shutter and an offset door.
  // The facade builder supplies their jambs and reveals.
  if (finish) {
    // Streamed houses cut a hatch around the ladder after fitting out
    // the ground floor, once the position of each press and hearth is known.
    if (o.architecture) return
    box(0, 2.855, -D / 2, W, 0.07, D, 0xc7ab88, 'plaster')
    const count = Math.ceil(D / 0.63)
    for (let j = 0; j < count; j++)
      box(0, 2.775, (-D * (j + 0.5)) / count, W - 0.28, 0.11, 0.104, chestnut)
    for (const s of W > 5 ? pair : [0]) {
      const x = s * W * 0.22
      box(x, 2.708, -D / 2, 0.182, 0.189, D - 0.29, walnut)
      for (const t of pair)
        box(x + t * 0.076, 2.615, -D / 2, 0.017, 0.011, D - 0.289, shop ? edge : chestnut)
    }
    return
  }
  for (const s of pair) {
    const x = s * W * 0.305
    box(x, 1.006, -0.245, W * 0.24 + 0.192, 0.087, 0.23, edge)
    box(x, 2.376, -0.222, W * 0.24 + 0.198, 0.121, 0.176, chestnut)
    for (const v of [-1, 0, 1]) post(x + v * W * 0.12, -0.205, 1.02, 2.35, 0.056, oak)
    post(s * 0.943, -0.228, 0, 2.497, 0.134, chestnut)
    box((s * (L + 0.86)) / 2, 0.08, -0.193, L - 0.86, 0.16, 0.138, walnut)
  }
  box(0, 2.414, -0.222, 2.09, 0.179, 0.18, chestnut)
}

const textile = (o, key, w, h, draw) => {
  const map = texture(w, h, draw)
  o.material(
    key,
    new T.MeshStandardMaterial({ vertexColors: true, map, side: T.DoubleSide, roughness: 0.83 }),
  )
  return key
}
// An original rendering for the tiny leaf on the counter. Only the title,
// date, anchor device and names from the imprint are set on the model.
function title(o) {
  return textile(o, 'book1593', 600, 850, (g, w, h) => {
    const R = rng(1563)
    g.fillStyle = '#f8e5b7'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#2e1f1c'
    g.strokeStyle = '#2e1f1c'
    g.textAlign = 'center'
    const line = (s, y, size, ital = '') => {
      g.font = ital + ' ' + size + 'px Georgia, serif'
      g.fillText(s, w * 0.5, y)
    }
    line('V E N V S', 113, 78)
    line('A N D', 173, 43)
    line('A D O N I S.', 269, 78)
    for (const y of [305, 313, 634, 641]) g.fillRect(50, y, 500, 2)
    g.save()
    g.translate(w / 2, 474)
    for (let i = 0; i < 4; i++) {
      g.lineWidth = i % 2 ? 2 : 7
      g.beginPath()
      g.ellipse(0, 0, 98 + 8 * i, 129 + 7 * i, 0, 0, 2 * PI)
      g.stroke()
    }
    g.font = '22px Georgia, serif'
    g.fillText('ANCHORA', 0, -73)
    g.fillText('SPEI', 0, 99)
    g.lineWidth = 10
    g.beginPath()
    g.arc(0, -44, 12, 0, PI * 2)
    g.moveTo(0, -32)
    g.lineTo(0, 64)
    g.moveTo(-43, -22)
    g.lineTo(43, -22)
    g.moveTo(-62, 16)
    g.bezierCurveTo(-59, 70, 59, 70, 62, 16)
    g.stroke()
    for (const s of pair) {
      g.beginPath()
      g.moveTo(62 * s, 0)
      g.lineTo(42 * s, 28)
      g.lineTo(78 * s, 27)
      g.fill()
      for (let k = 0; k < 17; k++) {
        g.save()
        g.translate((149 + 13 * cos(0.41 * k)) * s, k * 14 - 113)
        g.rotate(0.82 * sin(k))
        g.beginPath()
        g.ellipse(0, 0, 4, 21, 0, 0, PI * 2)
        g.fill()
        g.restore()
      }
    }
    g.restore()
    line('L O N D O N', 698, 36)
    line('Imprinted by Richard Field', 747, 31, 'italic')
    line('1 5 9 3.', 801, 37)
    for (let i = 0; i < 12000; i++) {
      g.fillStyle = i % 2 ? '#fffbe635' : '#6b372c15'
      g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 3)
    }
  })
}
function stationer(m) {
  const { b, o, R, pick, K, L, W, D, flip, box, band, shelf, block, table, candle, crate, stool, hang } = m
  const leather = [0x7b3925, 0x6c342e, 0x4b3426, 0x674537, 0x926036, 0x33494a, 0x73371e]
  function stack(x, y, z, n) {
    for (let i = 0; i < n; i++)
      b.local(x, y + i * 0.049, z, (R() - 0.5) * 0.39, () => {
        const c = pick(leather)
        fronted(b, mark(b, 0, 0.025, 0, 0.13, bookFor(o.seed + x * 911 + y * 53 + z * 17 + i * 7.7, 0.27)))
        box(0, 0.025, 0, 0.194, 0.036, 0.261, linen, 'base')
        box(0.095, 0.025, 0, 0.019, 0.043, 0.271, c, 'base')
        for (const h of [0.004, 0.045]) box(0, h, 0, 0.204, 0.007, 0.28, c, 'base')
        if (i === n - 1)
          for (const d of pair)
            for (const v of pair)
              box(d * 0.073, 0.05, v * 0.106, 0.032, 0.003, 0.032, brass, 'metal', [0, 0.785, 0])
      })
  }
  function books(y, k, w) {
    const l = w / -2,
      r = w / 2
    let x = l
    while (x < r - 0.068) {
      if (x < r - 0.277 && R() < 0.065) {
        stack(x + 0.131, y, 0.017, 2 + floor(3 * R()))
        x += 0.262
        continue
      }
      const a = 0.047 + 0.072 * R(),
        h = 0.17 + 0.144 * R(),
        z = 0.134 + 0.039 * R(),
        c = pick(leather),
        fore = R() > 0.32
      box(x + a * 0.5, y + h / 2, z - 0.117, a - 0.006, h, 0.234, c, 'base')
      fronted(b, mark(b, x + a * 0.5, y + h / 2, z - 0.03, a * 0.5 + 0.014, bookFor(o.seed + x * 911 + y * 53 + w * 29, h), h / 2 - a * 0.5))
      if (fore) {
        b.wall(
          [x + a * 0.14, z + 0.007],
          [x + a * 0.86, z + 0.007],
          y + 0.009,
          y + h - 0.009,
          mul(linen, 0.59 + 0.35 * R()),
          'base',
        )
        if (R() < 0.29) b.wall([x, z + 0.012], [x + a, z + 0.012], y + 0.084, y + 0.099, c, 'base')
      } else
        for (const v of [0.024, 0.063, h - 0.039])
          b.wall([x, z + 0.007], [x + a, z + 0.007], y + v - 0.003, y + v + 0.003, gold, 'metal')
      x += a
    }
  }
  for (const u of pair) shelf(u * W * 0.203, K + 0.391, W * 0.387, 0.43, 5, 0.42, 0.387, books)
  shelf(-flip * (L - 0.377), -D * 0.488, 2.68, 0.428, 4, 0.742, 0.387, books, flip * PI * 0.5)
  const x = flip * (0.09 + 0.24 * R()),
    z = K + 2.16 + 0.366 * R(),
    y = 0.937
  block(
    x,
    z,
    3.42,
    0.97,
    () => {
      table(3.42, 0.97, y, oak, true)
      box(0, y - 0.476, 0.386, 3.1, 0.725, 0.079, walnut)
      for (let j = -2; j <= 2; j++) {
        box(j * 0.591, y - 0.468, 0.44, 0.548, 0.647, 0.065, edge)
        box(j * 0.591, y - 0.468, 0.481, 0.479, 0.552, 0.032, oak)
        box(j * 0.591, y - 0.466, 0.51, 0.172, 0.172, 0.015, chestnut, 'wood', [0, 0, 0.785])
      }
      for (let j = 0; j < 3; j++) stack(-1.364 + j * 0.315, y, 0.033 + 0.17 * sin(j * 4), j + 3)
      stack(0.978, y, -0.134, 5)
      stack(1.253, y, -0.019, 2)
      for (let j = 0; j < 8; j++)
        box(0.696, y + 0.017 * j + 0.009, 0.293, 0.337, 0.013, 0.221, linen, 'base', [
          0,
          (R() - 0.5) * 0.24,
          0,
        ])
      box(0.696, y + 0.138, 0.294, 0.012, 0.006, 0.227, walnut)
      box(0.696, y + 0.138, 0.294, 0.359, 0.007, 0.014, walnut)
      band(0.696, y + 0.146, 0.294, 0.028, 0.012, red)
      b.lathe(
        -0.42,
        y,
        0.266,
        [
          [0, 0.048],
          [0.051, 0.061],
          [0.08, 0.039],
          [0.095, 0.052],
          [0.107, 0.038],
        ],
        leaf,
        10,
      )
      band(-0.42, y + 0.113, 0.266, 0.049, 0.008, brass)
      band(-0.42, y + 0.118, 0.266, 0.036, 0.005, ink)
      for (const d of pair) {
        b.rod([-0.42, y + 0.113, 0.266], [-0.42 + d * 0.121, y + 0.43, 0.244], 0.0037, ash)
        b.oval(-0.42 + d * 0.099, y + 0.381, 0.244, 0.035, 0.204, 0.012, linen, [0, 0, -0.355 * d])
      }
      // The book plane and the stand share endpoints. Looking from the
      // door, the head of the leaf falls at the higher, farther edge.
      const yy = y + 0.101
      box(0, yy + 0.143, -0.104, 0.29, 0.341, 0.059, chestnut, 'wood', [-0.545, 0, 0])
      box(0, y + 0.037, -0.126, 0.33, 0.073, 0.239, oak)
      box(0, yy + 0.157, -0.081, 0.218, 0.306, 0.028, linen, 'base', [-0.545, 0, 0])
      for (const d of pair)
        box(d * 0.113, yy + 0.161, -0.083, 0.008, 0.321, 0.032, walnut, 'base', [-0.545, 0, 0])
      const point = (u, k) => [u, yy + 0.173 + 0.15 * cos(0.545) * k, -0.06 - 0.15 * sin(0.545) * k]
      b.face(
        point(-0.106, -1),
        point(0.106, -1),
        point(0.106, 1),
        point(-0.106, 1),
        0xffffff,
        title(o),
        [1, 1],
      )
      box(0, y + 0.094, 0.028, 0.33, 0.045, 0.088, edge)
    },
    0,
  )
  candle(x + 0.364, y, -0.112 + z, 0.285, 1.65)
  crate(flip * (L - 0.627), -D * 0.48, 1.11, 0.715, 0.65, PI / 2)
  stock(b, 'paper', () => {
    if (!b.near) for (let i = 0; i < 5; i++) box(flip * (L - 0.627), 0.682 + i * 0.065, -D * 0.48, 0.428, 0.063, 0.55, linen, 'base', [0, R() * 0.17, 0])
    else b.local(flip * (L - 0.627), 0.682 - 0.0315, -D * 0.48, 0.06, () => wrappedPaper(b, 0.428, 0.55, 0.325))
  })
  stool(x - 1.186, z - 0.977)
  hang(-flip * 1.821, -1.66, 2.13, 2.27)
  const focus = [x, y + 0.274, z - 0.06]
  mark(b, ...focus, 0.24, byId('venus-and-adonis-1593'))
  return {
    title: 'Venus and Adonis',
    detail:
      'Richard Field printed the poem in 1593. His anchor is on the title page. Shakespeare’s name appears at the end of the dedication. This title leaf is a new rendering.',
    source: 'Shakespeare Documented · Bodleian Arch. G. e. 31 (2)',
    url: 'https://shakespearedocumented.folger.edu/node/114',
    focus,
    view: [x + 0.037, y + 0.539, z + 0.416],
  }
}

function pomegranates(o) {
  return textile(o, 'silk1593', 384, 512, (g, w, h) => {
    g.fillStyle = '#7d1524'
    g.fillRect(0, 0, w, h)
    const path = (x, y, scale) => {
      g.save()
      g.translate(x, y)
      g.scale(scale, scale)
      for (const d of pair) {
        g.save()
        g.scale(d, 1)
        g.beginPath()
        g.moveTo(0, -250)
        g.bezierCurveTo(61, -173, 163, -172, 168, -61)
        g.bezierCurveTo(181, 71, 33, 171, 0, 250)
        g.lineWidth = 14
        g.strokeStyle = '#ecb969'
        g.stroke()
        for (let j = 0; j < 10; j++) {
          g.save()
          g.rotate(-0.734 + j * 0.155)
          g.translate(0, -124)
          g.fillStyle = '#db9447'
          g.beginPath()
          g.ellipse(0, 0, 6, 21, 0, 0, 2 * PI)
          g.fill()
          g.restore()
        }
        for (let j = 0; j < 11; j++) {
          g.save()
          g.rotate(0.386 + j * 0.164)
          g.translate(0, 117)
          g.fillStyle = '#e9ba61'
          g.beginPath()
          g.ellipse(0, 0, 7, 32, 0, 0, 2 * PI)
          g.fill()
          g.restore()
        }
        g.restore()
      }
      for (let i = 0; i < 3; i++) {
        g.fillStyle = ['#e1a857', '#9f2531', '#c77a45'][i]
        g.beginPath()
        g.ellipse(0, 0, 69 - 9 * i, 89 - 10 * i, 0, 0, 2 * PI)
        g.fill()
      }
      g.fillStyle = '#ffe3a0'
      for (let j = -3; j <= 3; j++)
        for (let k = -3; k <= 3; k++)
          if (j * j + k * k <= 10) {
            g.beginPath()
            g.ellipse(j * 13, k * 17, 3.1, 6, 0.67 * j, 0, 2 * PI)
            g.fill()
          }
      g.restore()
    }
    path(w / 2, h / 2, 1)
    for (let j = 0; j <= 1; j++) for (let k = 0; k <= 1; k++) path(j * w, k * h, 0.52)
    for (let j = 0; j < h; j += 2) {
      g.fillStyle = '#e4b06429'
      g.fillRect(0, j, w, 1)
    }
  })
}
function clothDrop(m, x, y, z, w, h, c, skin = 'cloth', periods = 3) {
  const { b } = m
  const cols = 28,
    rows = 11
  const point = (i, j) => {
    const u = i / cols,
      v = j / rows,
      t = (u * 8 + 0.5 * sin(v * PI)) * PI
    return [
      x + w * (u - 0.5) * (1 - 0.08 * sin(v * PI)),
      y - v * h + 0.038 * v * cos(t),
      z + 0.126 * sin(t) * (0.93 + 0.124 * cos(v * 2 * PI)) + 0.147 * v * v,
    ]
  }
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const shade = (k, v) =>
        0.658 + 0.264 * cos(((k / cols) * 8 + 0.5 * sin((v / rows) * PI)) * PI) + 0.081 * sin(v * 0.32)
      const vs = [shade(i, j), shade(i + 1, j), shade(i + 1, j + 1), shade(i, j + 1)]
      const P = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ].map(([a, d]) => point(a, d))
      const slot = b.bins.get(skin)?.uv.length || 0
      b.face(...P, c, skin, [1, 1], vs)
      const uv = b.bins.get(skin).uv
      for (const [idx, [u, v]] of [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ].entries()) {
        uv[slot + 2 * idx] = (u / cols) * 2
        uv[slot + 2 * idx + 1] = 1 - (v / rows) * periods
      }
    }
  for (let i = 0; i < cols; i++) b.beam(point(i, rows), point(i + 1, rows), 0.024, 0.013, brass, 'metal')
}
function mercer(m) {
  const { b, o, K, L, D, W, R, pick, flip, box, table, shelf, block, crate, hang, candle } = m
  const silk = pomegranates(o),
    col = pick([blue, leaf, indigo])
  b.rod([-2.366, 2.493, K + 0.39], [2.366, 2.493, K + 0.39], 0.045, edge, 10)
  for (const s of pair) {
    b.rod([s * 2.226, 2.493, K + 0.39], [s * 2.226, 2.88, K + 0.39], 0.012, iron)
    clothDrop(m, s * 1.474, 2.465, K + 0.323, 1.185, 1.77 + 0.31 * R(), s === flip ? col : 0xe79840)
    b.ball(s * 2.413, 2.493, K + 0.39, 0.148, 0.149, 0.159, gold)
  }
  clothDrop(m, 0, 2.509, K + 0.36, 1.694, 2.21, 0xffffff, silk, 2)
  const fold = (x, y, z, w, d, c) => {
    box(x, y + 0.045, z, w, 0.09, d, c, 'cloth')
    b.cyl(x, y + 0.045, z + d * 0.5, 0.044, 0.044, w, c, 8, [0, 0, PI / 2])
    for (const a of pair)
      box(x + a * (w / 2 - 0.043), y + 0.045, z, 0.014, 0.093, d + 0.075, 0xd7a75c, 'cloth')
  }
  const x = -flip * (0.27 + 0.318 * R()),
    y = 0.924,
    z = K + 2.52 + 0.214 * R()
  block(x, z, 3.133, 1.12, () => {
    table(3.133, 1.12, y, edge, true)
    for (let i = 0; i < 5; i++) fold(-0.985, y + i * 0.093, 0.047, 0.756, 0.616, pick(dyes))
    box(0.15, y + 0.013, 0.017, 1.113, 0.024, 1.071, col, 'cloth')
    clothDrop(m, 0.15, y + 0.024, 0.53, 1.127, 0.704, 0xffffff, silk, 1)
    b.cyl(0.152, y + 0.102, -0.216, 0.098, 0.098, 1.09, 0xbf4540, 14, [0, 0, PI / 2])
    b.cyl(0.152, y + 0.103, -0.216, 0.021, 0.021, 1.165, ash, 10, [0, 0, PI / 2])
    box(0.142, y + 0.046, 0.207, 1.484, 0.031, 0.035, ash, 'wood', [0, -0.181, 0])
    for (let i = -11; i < 12; i++)
      box(0.142 + 0.063 * i, y + 0.064, 0.207 + 0.01146 * i, 0.004, 0.002, 0.03, ink)
    for (let i = 0; i < 3; i++) {
      b.cyl(1.197 + i * 0.042, y + 0.076, i * 0.117, 0.076, 0.076, 0.236, pick(dyes), 12, [0, 0, 1.57])
    }
  })
  for (const s of pair)
    shelf(
      s * (L - 0.407),
      -D * 0.498,
      2.776,
      0.565,
      4,
      0.384,
      0.454,
      (v, j, w) => {
        for (let i = 0; i < 4; i++)
          for (let k = 0; k < 2 + floor(2 * R()); k++)
            fold(w * (i - 1.5) * 0.25, v + 0.093 * k, 0.007, w * 0.219, 0.415, pick(dyes))
      },
      -s * PI * 0.5,
    )
  candle(x + 1.407, y, z - 0.37, 0.34, 2.6)
  hang(flip * 1.634, K + 1.46, 1.976, 3.1)
  crate(flip * W * 0.298, -1.02, 1.517, 0.687)
  return {
    title: 'Pomegranate velvet',
    detail:
      'London mercers imported silks, velvets and fine linen. This pattern takes its pointed ovals and fruit from a sixteenth-century Spanish or Italian silk velvet woven with metal thread.',
    source: 'The Metropolitan Museum of Art · Length of velvet',
    url: 'https://www.metmuseum.org/art/collection/search/227208',
    focus: [0, 1.655, K + 0.416],
    view: [0.58, 1.697, K + 1.98],
  }
}

function weaver(m) {
  const { b, D, W, K, L, flip, pick, R, box, post, band, shelf, block, stool, crate, hang, candle, table } = m
  const x = -flip * (0.236 + 0.27 * R()),
    z = K + 1.78 + 0.342 * R()
  const silk = pick([sea, wine, blue]),
    trim = pick([linen, straw, 0xe5b766])
  const bobbin = (x, y, z, h, c) => {
    band(x, y + h / 2, z, 0.061, h, c, 9)
    for (const v of [y + 0.012, y + h - 0.012]) band(x, v, z, 0.079, 0.024, ash, 9)
    for (let k = 1; k < 6; k++) band(x, y + (h * k) / 6, z, 0.062, 0.007, mul(c, 0.67), 8)
  }
  block(x, z, 2.339, 2.559, () => {
    for (const s of pair) {
      const u = s * 1.014
      for (const q of pair) {
        post(u, q * 1.105, 0, 2.182, 0.132, oak)
        box(u, 0.117, q * 1.105, 0.148, 0.196, 0.195, chestnut)
        box(u, 2.079, q * 1.105, 0.163, 0.141, 0.196, edge)
        b.beam([u, 1.694, q * 1.105], [u, 2.068, q * 0.69], 0.086, 0.1, ash)
        b.beam([u, 1.687, q * 1.105], [s * 0.696, 2.083, q * 1.105], 0.074, 0.074, oak)
      }
      box(u, 0.168, 0, 0.104, 0.153, 2.554, chestnut)
      box(u, 2.071, 0, 0.118, 0.118, 2.575, oak)
      box(0, 2.116, s * 1.116, 2.332, 0.109, 0.112, chestnut)
      box(0, 0.159, s * 1.118, 2.315, 0.086, 0.103, oak)
      box(s * 0.15, 0.186, 0.555, 0.169, 0.054, 1.448, edge, 'wood', [-0.096, 0, 0])
      box(0, 2.115, s * 0.173, 2.293, 0.097, 0.106, edge)
      b.cyl(0, 0.848, s * 1.071, 0.089, 0.089, 2.332, oak, 12, [0, 0, PI * 0.5])
      b.cyl(0, 0.848, s * 1.071, 0.148, 0.148, 1.532, s > 0 ? silk : linen, 18, [0, 0, PI * 0.5])
      for (let i = 0; i < 7; i++) {
        const a = (i * PI) / 7,
          pt = (k) => [1.172, 0.848 + k * 0.207 * cos(a), s * 1.071 + k * 0.207 * sin(a)]
        b.rod(pt(-1), pt(1), 0.019, ash)
      }
      for (const y of [0.825, 1.374]) {
        box(0, y, s * 0.135, 1.681, 0.043, 0.055, ash)
        for (let d of pair) b.rod([d * 0.683, y, s * 0.135], [d * 0.683, 2.067, s * 0.18], 0.008, linen, 4)
      }
      b.rod([s * 0.15, 0.17, -0.148], [s * 0.15, 0.82, s * 0.135], 0.01, linen)
      box(u * 0.87, 1.543, 0.423, 0.064, 1.036, 0.051, chestnut, 'wood', [0.09, 0, 0])
    }
    for (let y of [1.022, 1.327]) box(0, y, 0.394, 1.841, 0.068, 0.068, edge)
    for (let i = 0; i < 86; i++) {
      const u = (i / 85 - 0.5) * 1.51,
        s = i % 2 ? 1 : -1,
        thread = i % 14 < 2 ? trim : linen
      const a = [u, 1, -1.082],
        c = [u, 1.132 + 0.074 * s, s * 0.135],
        d = [u, 1.06, 0.517]
      b.rod(a, c, 0.005, thread, 3)
      b.rod(c, d, 0.005, thread, 3)
      b.rod([u, 0.836, s * 0.135], [u, 1.37, s * 0.135], 0.003, ash, 3)
      b.rod([u, 1.051, 0.394], [u, 1.303, 0.394], 0.0035, walnut, 3)
    }
    b.face(
      [-0.756, 1.06, 0.517],
      [0.756, 1.06, 0.517],
      [0.756, 0.994, 1.092],
      [-0.756, 0.994, 1.092],
      silk,
      'cloth',
    )
    for (const v of pair)
      for (let k = 0; k < 4; k++) {
        const x = (0.685 - 0.024 * k) * v
        b.beam([x, 1.065, 0.518], [x, 0.997, 1.074], 0.012, 0.011, trim, 'cloth')
        b.cyl(x, 0.848, 1.071, 0.151, 0.151, 0.013, trim, 14, [0, 0, PI / 2])
      }
    b.oval(0.151, 1.059, 0.799, 0.47, 0.059, 0.109, edge, [0, -0.14, 0])
    b.cyl(0.15, 1.087, 0.799, 0.027, 0.027, 0.216, trim, 8, [0, -0.14, PI * 0.5])
  }, 0, true)
  stool(x, z + 1.584, 1.538, 0.379)
  shelf(
    flip * (L - 0.343),
    -D * 0.46,
    2.582,
    0.42,
    4,
    0.438,
    0.368,
    (v, k, w) => {
      const c = pick(dyes)
      for (let i = 0; i < 8; i++)
        bobbin(((i - 3.5) * w) / 8, v, 0, 0.189 + R() * 0.093, i % 3 === 0 ? pick(dyes) : c)
    },
    -flip * PI * 0.5,
  )
  const t = flip * W * 0.298
  block(t, -1.021, 1.394, 0.642, () => {
    table(1.394, 0.642)
    for (let k = 0; k < 4; k++) bobbin(-0.4 + k * 0.19, 0.871, 0.083 * sin(k * 4), 0.278, pick(dyes))
  })
  candle(t + 0.49, 0.87, -0.93, 0.28, 1.6)
  crate(-flip * W * 0.312, -1.316)
  hang(-flip * 1.871, z + 1.308, 1.774, 2.56)
  return {
    title: 'The treadle loom',
    detail:
      'At the weaver’s feet, treadles move sets of warp threads apart. The shuttle carries the weft through the gap. A German woodcut of 1568 suggests one possible arrangement.',
    source: 'Jost Amman · Der Weber, 1568',
    url: 'https://commons.wikimedia.org/wiki/File:St%C3%A4nde_Amman_Der_Weber.png',
    focus: [x, 1.044, z + 0.561],
    view: [x + 0.621, 1.597, z + 2.181],
  }
}

// Shared chimney on the rear wall. A raised oven takes the place of the
// lower opening when the building serves as a bakehouse.
function hearth(m, bake = false) {
  const { b, o, K, R, block, box } = m
  const z = K + 0.112,
    h = bake ? 0.926 : 0.169,
    w = bake ? 2.791 : 2.363,
    r = bake ? 0.674 : 0.752
  block(0, z + 0.702, w + 0.259, 1.55, () => {
    box(0, 1.453, -0.505, w, 2.904, 0.267, 0x817372, 'brick')
    box(0, h / 2, -0.037, w, h, 1.189, 0xffe9d4, 'brick')
    for (const v of pair) {
      const a = (w / 2 + r) / 2
      box(v * a, h + 0.562, 0.018, w * 0.5 - r, 1.124, 1.217, 0xd9b59b, 'brick')
      box(v * a, h + 0.083, 0.638, w * 0.5 - r + 0.033, 0.166, 0.193, 0xc7a178, 'stone')
      box(v * (r + 0.051), h + 0.189, 0.646, 0.117, 0.389, 0.148, 0xc2a478, 'stone')
    }
    box(0, h + 0.546, -0.347, r * 2, 1.086, 0.085, 0x180e0c, 'base')
    box(0, (2.97 + h + 1.04) * 0.5, 0, w, 2.97 - h - 1.04, 1.218, 0xe2b681, bake ? 'brick' : 'plaster')
    const arc = (a, R, z) => [R * cos(a), h + 0.308 + R * sin(a) * 0.81, z]
    for (let i = 0; i < 17; i++) {
      const a = (i * PI) / 17,
        c = ((i + 1) * PI) / 17
      b.face(
        arc(a, r, 0.703),
        arc(c, r, 0.703),
        arc(c, r + 0.155, 0.703),
        arc(a, r + 0.155, 0.703),
        mul(0xc6a783, 0.74 + 0.29 * R()),
        'plaster',
      )
      b.face(arc(a, r, 0.698), arc(c, r, 0.698), arc(c, r, -0.357), arc(a, r, -0.357), 0x6e422d, 'brick')
      b.face(
        arc(a, r + 0.15, 0.62),
        arc(c, r + 0.15, 0.62),
        [cos(c) * (r + 0.15), h + 1.056, 0.62],
        [cos(a) * (r + 0.15), h + 1.056, 0.62],
        0xca9e86,
        'brick',
      )
    }
    box(0, h + 1.132, 0.05, w + 0.248, 0.172, 1.441, chestnut)
    box(0, h + 1.231, 0.067, w + 0.323, 0.061, 1.492, edge)
    box(0, h - 0.036, 0.133, w + 0.259, 0.068, 1.441, 0xcbab88, 'stone')
    for (let i = 0; i < 17; i++) {
      const x = (R() - 0.5) * r * 1.69,
        v = R() * 0.38 - 0.029
      b.oval(x, h + 0.072, v, 0.28, 0.11, 0.177, i % 4 ? 0x54261b : 0xc55022, [R() * 0.67, R(), 0])
      // Named rooms used three random numbers per coal and four per
      // tongue of fire. Preserve the layout and item positions on old saves.
      if (!o.street && i % 2 === 0) {
        R()
        R()
        R()
      }
    }
    if (!o.street) for (let i = 0; i < 14 * 4; i++) R()
    firewood(b, o, -.126, h + .112, .398, .13)
    b.material('blaze', blaze())
    for (const v of [0.12, 0.347]) {
      b.wall([-0.61, v], [0.61, v], h + 0.07, h + (v < 0.2 ? 0.81 : 0.56), 0xffffff, 'blaze', undefined, [1, 1])
    }
    if (!bake) {
      b.rod([0, h + 0.696, 0.451], [0, h + 0.963, 0.451], 0.013, iron)
      b.lathe(
        0,
        h + 0.334,
        0.451,
        [
          [0, 0.084],
          [0.042, 0.139],
          [0.116, 0.159],
          [0.233, 0.151],
          [0.265, 0.119],
          [0.292, 0.127],
          [0.314, 0.113],
          [0.306, 0.098],
        ],
        0x292426,
        12,
      )
      for (let s of pair) b.rod([0, h + 0.693, 0.448], [s * 0.134, h + 0.59, 0.452], 0.008, iron)
    }
  })
  o.lamp(0, h + 0.375, z + 1.083, 4.7)
  return [0, h + 0.304, z + 1.185]
}
function bartmann(m, x, y, z) {
  return setItem(m.b, m.o, 'jug', x, y, z, () => {
    beardedJug(m.b, x, y, z)
    return mark(m.b, x, y + 0.14, z, 0.16, foods.jug)
  }, { h: .185, r: .072, color: 0x8e5334 })
}
export function beardedJug(b, x, y, z) {
  const clay = 0x8e5334,
    relief = 0xb87a49
  turned(
    b, x, y, z,
    [
      [0, 0.037],
      [0.018, 0.037],
      [0.021, 0.044],
      [0.064, 0.066],
      [0.088, 0.067],
      [0.124, 0.052],
      [0.145, 0.028],
      [0.165, 0.028],
      [0.176, 0.032],
      [0.185, 0.032],
      [0.185, 0.025],
      [0.14, 0.024],
    ],
    clay, 'glaze', 24,
  )
  if (b.near) {
    // The mask and badge finely moulded, and the handle in one curve.
    const R = wall([[0, 0.037], [0.018, 0.037], [0.021, 0.044], [0.064, 0.066], [0.088, 0.067], [0.124, 0.052], [0.145, 0.028], [0.165, 0.028], [0.176, 0.032], [0.185, 0.032]])
    bearded(b, x, y, z, R, 0.74, clay)
    strap(b, x, y, z, 1, [[0.027, 0.163], [0.078, 0.176], [0.096, 0.108], [R(0.072) - 0.004, 0.072]], 0.009, 0.006, clay, 'glaze', { n: 16, m: 8 })
    b.near.tell('A bearded face is moulded on the shoulder, over a rose badge.')
    return
  }
  for (const [h, d] of [
    [0.016, 0.042],
    [0.075, 0.068],
    [0.084, 0.069],
    [0.168, 0.031],
    [0.181, 0.033],
  ])
    b.cyl(x, y + h, z, d, d, 0.004, relief, 22, null, 'glaze')
  for (let i = 0; i < 8; i++) {
    const u = (PI * i) / 4
    for (const h of [0.051, 0.107]) {
      b.ball(x + 0.058 * sin(u), y + h, z + 0.058 * cos(u), 0.033, 0.031, 0.01, relief, [0, u, 0], 8)
      b.oval(x + 0.064 * sin(u), y + h, z + 0.064 * cos(u), 0.014, 0.017, 0.005, clay, [0, u, 0])
    }
  }
  b.ball(x, y + 0.144, z + 0.039, 0.038, 0.044, 0.016, relief, [0.418, 0, 0])
  for (const u of pair) {
    b.ball(x + u * 0.008, y + 0.152, z + 0.044, 0.005, 0.003, 0.004, walnut, null, 6)
    b.rod([x + u * 0.004, y + 0.141, z + 0.049], [x + u * 0.011, y + 0.133, z + 0.053], 0.0024, clay, 5)
  }
  b.ball(x, y + 0.146, z + 0.049, 0.007, 0.014, 0.009, relief, [0.31, 0, 0])
  for (let i = -2; i <= 2; i++)
    b.rod(
      [x + i * 0.0039, y + 0.137, z + 0.049],
      [x + i * 0.0049, y + 0.115 + Math.abs(i) * 0.003, z + 0.065],
      0.0026,
      clay,
      5,
    )
  const pt = (a) => [x + 0.058 + 0.029 * sin(a), y + 0.108 + 0.054 * cos(a), z]
  for (let j = 0; j < 10; j++) b.rod(pt((j * PI) / 10), pt(((j + 1) * PI) / 10), 0.006, clay, 6)
  b.rod([x + 0.022, y + 0.16, z], pt(0), 0.007, clay)
}

function inn(m) {
  const { W, D, L, K, flip, R, b, box, block, table, stool, crate, cup, jug, candle, cupboard, tub, bowl } = m
  hearth(m)
  cupboard(-flip * (L - 0.359), K + 1.419, (flip * PI) / 2)
  for (let i = 0; i < 4; i++)
    jug(-0.884 + i * 0.539, 1.442, K + 1.283, 0.881 + 0.263 * R(), i % 2 === 0 ? sea : honey, true)
  const x = flip * W * (0.232 + 0.033 * R()),
    z = -D * (0.438 + 0.048 * R()),
    h = 0.858
  m.tableBlock(x, z, 1.228, 3.229, h, () => {
    table(1.228, 3.229, h, edge, true)
    for (let j = 0; j < 5; j++) {
      const a = (j - 2) * 0.62,
        s = j % 2 ? 1 : -1
      box(s * 0.371, h + 0.013, a, 0.38, 0.024, 0.322, ash)
      bowl(s * 0.371, h + 0.025, a, 0.121, j % 2 ? earth : willow, 0x9c652a)
      cup(-s * 0.437, h + 0.002, a + 0.073, j % 2 ? tin : earth)
    }
    // Front end of the table, easy to examine without a hand blocking it.
    bartmann(m, -flip * 0.057, h + 0.003, 0.927)
    jug(0.001, h + 0.003, -0.789, 1.307, earth)
    for (let i = 0; i < 4; i++) {
      const x = -flip * .224 + .116 * i, color = i % 2 ? straw : red
      setItem(b, m.o, 'apple', x, h, -.449, () =>
        b.ball(x, h + .058, -.449, .124, .109, .115, color, null, 6), { color })
    }
  })
  candle(x, h, z + 0.11, 0.371, 2.164)
  stool(x + flip * 0.861, z, 0.421, 2.843)
  stool(x - flip * 0.891, z - 0.537, 0.399, 1.737)
  tub(-flip * (L - 0.486), -D * 0.43)
  tub(-flip * (L - 0.491), -D * 0.43 + 0.739, 0.871)
  crate(-flip * W * 0.289, -0.793)
  m.tableBlock(-flip * W * 0.264, -D * 0.316, 1.237, 0.751, .87, () => {
    table(1.237, 0.751)
    jug(0.355, 0.872, 0, 0.75)
    cup(0.04, 0.872, -0.05)
  })
  return {
    title: 'A bearded jug',
    detail:
      'Cologne potters pressed little faces into salt-glazed stoneware. Decorated jugs reached London by 1510. This one takes its scale and design from a surviving wine jug.',
    source: 'London Museum · A10986',
    url: 'https://www.londonmuseum.org.uk/collections/v/object-112716/bartmann-jug/',
    focus: [x - flip * 0.057, h + 0.108, z + 0.927],
    view: [x - flip * 0.12, h + 0.193, z + 1.258],
  }
}

function farm(m) {
  const {
    W,
    D,
    L,
    K,
    flip,
    R,
    pick,
    b,
    box,
    block,
    table,
    stool,
    crate,
    jug,
    candle,
    cupboard,
    bowl,
    herbs,
    band,
  } = m
  hearth(m)
  const x = flip * W * (0.274 + 0.032 * R()),
    z = -D * (0.472 + 0.018 * R()),
    y = 0.841
  cupboard(flip * (L - 0.363), K + 1.426, (-flip * PI) / 2)
  m.tableBlock(x, z, 1.164, 2.076, y, () => {
    table(1.164, 2.076, y, ash)
    bowl(0.081, y, -0.566, 0.354, earth, linen)
    jug(-0.157, y, -0.083, 1.042, willow)
    for (let i = 0; i < 3; i++) {
      const sx = (i - 1) * 0.328
      b.lathe(
        sx,
        y,
        0.591,
        [
          [0, 0.139],
          [0.103, 0.137],
          [0.121, 0.149],
          [0.129, 0.141],
          [0.132, 0.124],
          [0.014, 0.121],
          [0.014, 0],
        ],
        edge,
        16,
      )
      band(sx, y + 0.036, 0.591, 0.14, 0.014, walnut)
      for (let j = 0; j < 9; j++) {
        const u = (PI * j) / 4.5
        b.ball(
          sx + 0.138 * sin(u),
          y + 0.079,
          0.591 + 0.138 * cos(u),
          0.013,
          0.013,
          0.005,
          walnut,
          [0, u, 0],
          4,
        )
      }
      if (i < 2) {
        band(sx, y + 0.142, 0.591, 0.124, 0.033, ash)
        box(sx, y + 0.166, 0.591, 0.08, 0.022, 0.033, chestnut)
      }
    }
  })
  const u = x - 1.138 * flip,
    v = z + 0.934
  block(u, v, 0.562, 0.561, () => {
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.239],
        [0.149, 0.228],
        [0.766, 0.19],
        [0.78, 0.184],
        [0.793, 0.168],
        [0.807, 0.163],
        [0.807, 0.023],
      ],
      ash,
      16,
    )
    for (let i = 0; i < 16; i++) {
      const a = (PI * i) / 8
      b.rod(
        [0.238 * sin(a), 0.017, 0.238 * cos(a)],
        [0.191 * sin(a), 0.759, 0.191 * cos(a)],
        0.0031,
        chestnut,
        4,
      )
    }
    for (const h of [0.049, 0.172, 0.621, 0.733]) band(0, h, 0, 0.243 - 0.064 * h, 0.037, iron, 16)
    band(0, 1.102, 0, 0.018, 0.692, oak)
    band(0, 1.452, 0, 0.028, 0.05, chestnut)
  })
  candle(x + flip * 0.368, y, z + 0.018, 0.264, 1.82)
  crate(-flip * (L - 0.53), K + 1.564, 1.451, 0.686, 0.539, PI * 0.5)
  const rack = -flip * (L - 0.428)
  m.shelf(
    rack,
    -D * 0.457,
    2.247,
    0.481,
    3,
    0.589,
    0.419,
    (h, j, w) => {
      for (let k = 0; k < 4; k++) {
        const dx = ((k - 1.5) * w) / 4
        const r = 0.183 + R() * 0.043
        if (j === 2) {
          jug(dx, h, 0, 0.79 + 0.26 * R(), pick([earth, honey, leaf]), true)
          continue
        }
        stock(b, j ? 'cheese' : 'butter', () => {
          band(dx, h + 0.064, 0, r, 0.128, j ? 0xe3b05c : butter, 14)
          band(dx, h + 0.126, 0, r * 0.942, 0.014, j ? 0xf1c670 : 0xf5d092, 14)
        })
      }
    },
    flip * PI * 0.5,
  )
  stool(-flip * W * 0.249, -1.427, 1.38, 0.435)
  for (let j = 0; j < 6; j++) herbs(-flip * (0.778 + j * 0.334), 2.33 + R() * 0.327, K + 1.969, 5)
  for (let j = 0; j < 3; j++)
    jug(-0.868 + j * 0.63, 1.437, K + 1.283, 0.7 + 0.31 * R(), pick([honey, willow, sea]), true)
  return {
    title: 'Churn and cheese moulds',
    detail:
      'A 1535 list of goods belonging to William Murshall, a labourer in West Greenwich, records one butter churn, three cheese moulds and two covers. That small group of tools inspired this household.',
    source: 'The Material Culture of English Rural Households · note 100',
    url: 'https://cardiffuniversitypress.org/en/books/12/files/de82eeb8-9980-41b5-888c-b566a943e306.pdf#page=98',
    focus: [u + flip * 0.497, 0.785, v - 0.173],
    view: [u - flip * 0.659, 1.537, v + 1.304],
  }
}
function bakehouse(m) {
  const { b, W, D, L, K, flip, R, block, shelf, table, stool, candle, bowl, jug, tub } = m
  hearth(m, true)
  function loaf(x, y, z, r = 0.145) {
    setItem(b, m.o, 'bread', x, y, z, () => {
      splitLoaf(b, x, y, z, r, true)
      return mark(b, x, y + .06, z, r * 1.1, foods.bread)
    }, { r, h: r * .78 })
  }
  // A broad peel at the mouth of the oven with a long wooden handle.
  const peeler = flip * 0.881,
    Kz = K + 1.771
  const p0 = [peeler, 1.245, Kz],
    p1 = [peeler + flip * 0.773, 0.058, Kz + 1.386]
  b.rod(p0, p1, 0.033, ash, 8)
  b.box(...p0, 0.347, 0.063, 0.541, ash, [0.708, flip * 0.4, 0], 'wood')
  m.o.block(peeler + flip * 0.348, Kz + 0.608, 1.131, 1.527)
  const x = -flip * W * (0.256 + 0.042 * R()),
    z = -D * (0.384 + 0.043 * R())
  m.tableBlock(x, z, 1.232, 2.652, .887, () => {
    table(1.232, 2.652, 0.887, edge)
    bowl(0, 0.892, -0.792, 0.356, earth, linen)
    for (let j = 0; j < 37; j++) {
      const u = R() - 0.5,
        v = R() * 0.913
      b.oval(u, 0.903, v, 0.042 + R() * 0.179, 0.004, 0.028 + R() * 0.065, 0xf0d8ab, [0, R() * 3, 0])
    }
    b.ball(0, 0.977, 0.49, 0.643, 0.199, 0.45, linen, null, 9)
    jug(-flip * 0.452, 0.891, -0.221, 0.879, willow)
    for (let j = 0; j < 4; j++) loaf((j - 1.5) * 0.269, 0.899, 1.111, 0.124)
  })
  candle(x - 0.386 * flip, 0.891, z - 0.948, 0.217, 1.51)
  shelf(
    flip * (L - 0.407),
    -D * 0.437,
    2.913,
    0.501,
    4,
    0.387,
    0.428,
    (h, j, w) => {
      for (let k = 0; k < 6; k++) {
        if (k === 1 && j === 0) continue
        const u = ((k - 2.5) * w) / 6
        loaf(u, h, 0.016, 0.178)
        if (j === 3 && k > 1 && k < 5) loaf(u + 0.108, h + 0.135, -0.012, 0.146)
      }
    },
    -flip * PI * 0.5,
  )
  for (let i = 0; i < 2; i++) tub(-flip * W * 0.32, K + 1.071 + 0.679 * i, 0.92)
  stool(flip * W * 0.297, -0.837, 1.328, 0.497)
  for (let j = 0; j < 3; j++) loaf(flip * W * 0.297 + (j - 1) * 0.372, 0.482, -0.847, 0.179)
  return {
    title: 'The bread peel',
    detail:
      'The long handle lets the baker reach deep into the oven. Jost Amman’s 1568 woodcut shows a baker moving dough into an oven while a woman carries off the bread. The print is a German comparison.',
    url: 'https://wellcomecollection.org/works/pfun34u4',
    source: 'Wellcome Collection · Jost Amman, baker',
    focus: p0,
    view: [-flip * 0.744, 1.567, K + 3.343],
  }
}
// A single registry connects the menu, sign, floor, wall finish, hearth
// location and furniture. An unlisted plot remains a closed facade.
export const roomTypes = {
  paulshead: { name: 'Paul’s Head', device: 9, panel: 'low', hearth: true, arrange: (m) => tavern(m, hearth, bartmann) },
  greyhound: { name: 'The White Greyhound', device: 8, panel: 'tall', arrange: greyhoundShop },
  stationer: { name: 'Stationer', device: 0, panel: 'tall', arrange: stationer },
  mercer: { name: 'Mercer', device: 1, panel: 'tall', arrange: mercer },
  weaver: { name: 'Weaver', device: 2, arrange: weaver },
  inn: { name: 'Alehouse', device: 4, panel: 'low', hearth: true, arrange: inn },
  farm: { name: 'Dairy', device: 3, stone: true, hearth: true, arrange: farm },
  bakehouse: { name: 'Bakehouse', device: 5, stone: true, hearth: true, arrange: bakehouse },
}
export function furnish(b, o) {
  const job = furnishSteps(b, o)
  for (;;) {
    const part = job.next()
    if (part.done) return part.value
  }
}
export function* furnishSteps(b, o) {
  const m = kit(b, o.material ? o : { ...o, material: (k, v) => b.material(k, v) })
  lining(m)
  yield
  const plan = roomTypes[o.room].arrange(m)
  return plan.next ? yield* plan : plan
}

// This room follows the footprint and trade of its street front. Keep the
// same kit as the named shops, including the labels on individual objects.
export function furnishStreet(b, o) {
  const m = kit(b, { ...o, street: true, room: o.trade })
  const fine = ['mercer', 'goldsmith', 'stationer'].includes(o.trade)
  lining(m, {
    panel: fine ? 'tall' : o.trade === 'inn' || m.R() < 0.42 ? 'low' : null,
    stone: ['fish', 'potter', 'bakehouse'].includes(o.trade),
    wash: m.pick([0xfcdca2, 0xeebe91, 0xffebc5, 0xe3dcbf, 0xf8ddb3]),
  })
  return streetRoom(m, { hearth, bartmann, clothDrop })
}
