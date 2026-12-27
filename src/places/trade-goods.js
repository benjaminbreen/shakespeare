// The goods of four trades of the wider city: leather, iron, meat and
// arrows. One small set of pieces serves the window, the shelves and the
// counter, so what stands outside a shop is what is sold in it.
import { stock, every } from '../things/stock.js'
import { of, on, cord, seal, strokes, merchant, sewn, fly } from '../things/fine/details.js'
import { legOfMutton, sideOfBeef, pie as raisedPie } from './market-fare.js'
import { roastJoint, puddingString } from './victuals/flesh.js'
import { glove, gloveTie, revolve, grid, tube, path, tone, TAU } from './shapes.js'
import { knife as drawKnife, horseshoe as drawShoe, kettle as drawKettle, sheaf as drawSheaf, stave as drawStave, nailBox, sheathed, vane } from './ironware.js'

const { sin, cos, abs, floor, round, max, min, PI } = Math
const iron = 0x4a4643, steel = 0xa9adb0, brass = 0xc89440, ash = 0xc79a5e, oak = 0x7a4a2a, bone = 0xe9dcc0
const hides = [0x8a5630, 0x6d4426, 0xa9713f, 0x3a2a20, 0xc39a68]
const choose = (list, i) => list[abs(i) % list.length]

// A number from 0 to 1 that both shoes of a pair share, being at one height
// and depth.
const lot = (b, y, z, color) => {
  const at = b.frame.elements, v = sin((at[12] * 1.7 + at[14] * 3.1) * 7.3 + y * 191 + z * 83 + (color & 255) * 0.7) * 43758.5
  return v - floor(v)
}
// A low shoe with a round toe, open at the ankle and tied with a latchet. The
// upper is one skin from the welt to the mouth, and the toe is to +z. Some
// are slashed to show a lining, some pinked, some raised on a cork sole. Both
// feet are made on one straight last, as most shoes then were.
function shoe(b, x, y, z, turn, color) {
  const k = lot(b, y, z, color), way = floor(k * 4), cork = floor(k * 37) % 3 === 0 ? 0.014 : 0
  const under = [0x8f3527, 0xd9ceb2, 0xb99232, 0x36516f][floor(k * 101) % 4], broad = 0.96 + 0.1 * ((k * 13) % 1)
  b.local(x, y, z, turn, () => {
    // Along the foot, from the heel: half the width, and how high it stands.
    const wide = (t) => (0.033 + 0.012 * sin(min(1, t * 1.1) * PI * 0.85 + 0.35) - 0.004 * sin(t * TAU)) * broad
    const high = (t) => (t < 0.42 ? 0.075 - 0.012 * sin((t / 0.42) * PI) : 0.066 - 0.034 * ((t - 0.42) / 0.58) ** 0.8)
    const at = (a, m) => {
      const c = cos(a), q = 0.5 + 0.5 * c, end = Math.sign(sin(a)) * abs(sin(a)) ** 0.8
      return [end * wide(q) * m, -0.118 + 0.236 * q, q]
    }
    // A cork sole is thickest under the heel.
    const lift = (Z) => cork * max(0, min(1, (0.05 - Z) / 0.11))
    const upper = (u, v) => {
      // The mouth lies towards the heel, so the skin draws back as it rises.
      const [X, Z, q] = at(u * TAU, 1), up = min(1, v / 0.72), over = max(0, (v - 0.72) / 0.28)
      const belly = 1 + 0.07 * sin(up * PI * 0.8) - 0.34 * up * up, t = up ** 1.6
      const bx = X * belly, mz = -0.06 + Z * 0.42
      const Zs = Z + (mz - Z) * t
      return [bx + (X * 0.62 - bx) * t, 0.009 + lift(Zs) + high(q) * sin(up * PI * 0.5) - over * 0.026, Zs]
    }
    grid(b, 20, 2, (u, v) => { const [X, Z] = at(u * TAU, v > 0.9 ? 1.1 : 1.08); return [X, (0.011 + lift(Z)) * [0, 0.5, 1][round(v * 2)], Z] }, cork ? 0xa9845a : 0x4b3222, 'base', { round: true, shade: (u, v) => (v > 0.4 && v < 0.6 ? 0.8 : 1) })
    grid(b, 20, 7, upper, color, 'base', { round: true, shade: (u, v) => (v > 0.8 ? 0.62 : v < 0.1 ? 0.7 : 0.9 + 0.16 * sin(v * PI)) })
    // The lining within, and the insole at the bottom of it.
    grid(b, 20, 2, (u, v) => {
      const p = upper(u, 1), j = round(v * 2)
      return j === 0 ? [p[0], p[1], p[2]] : j === 1 ? [p[0] * 0.9, 0.022 + lift(p[2]), p[2]] : [0, 0.018 + lift(-0.06), -0.06]
    }, 0x4a3322, 'base', { round: true, shade: (u, v) => 0.9 - 0.45 * v })
    // The binding round the mouth.
    tube(b, path(b.near ? 30 : 12, (t) => upper(t, 1)), 0.0026, tone(color, 0.7), 'base', 3)
    // The latchet: two straps from the quarters, tied over the instep.
    const tie = [0x2f2018, 0x2f2018, 0x4b3222, 0x1d1a18][way]
    for (const e of [-1, 1]) tube(b, path(5, (t) => [e * 0.038 * (1 - t) + e * 0.002, 0.052 + lift(0) + 0.028 * sin(t * PI * 0.5), -0.012 + 0.014 * t]), 0.0038, tie, 'base', 4)
    for (const e of [-1, 1]) tube(b, path(4, (t) => [e * (0.003 + 0.02 * t), 0.081 + lift(0) - 0.012 * t * t, 0.003 + 0.022 * t]), 0.002, tie, 'base', 3)
    b.ball(0, 0.081 + lift(0), 0.003, 0.009, 0.007, 0.009, tie, null, 6)
    // A place on the top of the toe: s across, t from the mouth to the tip.
    const vamp = (s, t, out = 0.0008) => {
      const Z = 0.028 + 0.08 * t
      const q = (Z + 0.118) / 0.236, top = high(q), half = wide(q) * 0.95
      return [s * half, 0.009 + lift(Z) + top * Math.sqrt(max(0, 1 - s * s * 0.8)) * (1 - 0.12 * t) + out, Z]
    }
    if (way === 1) {
      // Slashes across the toe, with the lining drawn through.
      for (let i = -2; i <= 2; i++) {
        const line = path(8, (t) => vamp(i * 0.17 + 0.05 * i * t, 0.1 + 0.55 * t, 0.0004))
        tube(b, line, (v) => 0.0004 + 0.0022 * sin(v * PI), under, 'cloth', 3)
      }
    } else if (way === 2) {
      for (let i = 0; i < (b.near ? 5 : 3); i++) for (let j = 0; j < (b.near ? 4 : 2); j++)
        b.ball(...vamp((i - (b.near ? 2 : 1)) * 0.2 + (j % 2) * 0.08, 0.12 + j * (b.near ? 0.16 : 0.3), -0.0002), 0.0042, 0.0016, 0.0042, 0x1d130c, null, 6)
    }
    if (b.near) {
      // The welt stitching round the sole.
      sewn(b, path(70, (t) => { const [X, Z] = at(t * TAU, 1.055); return [X, 0.0125 + lift(Z), Z] }), 0xc9b88e, 0.0008)
      // The seams where the quarters join the vamp.
      for (const u of [0.24, 0.76]) sewn(b, path(16, (t) => upper(u, 0.06 + 0.9 * t)), tone(color, 1.7), 0.0007)
      b.near.tell(way === 1 ? 'The toes are slashed, and the lining shows through.' : way === 2 ? 'The toes are pinked with small holes.' : 'Waxed stitches run round the welt.')
      if (cork) b.near.tell('The heel is raised on a sole of cork.')
      if (b.near.some(0.08)) on(b, vamp(0.2, 0.55, 0.0006), [0, 1, 0], 2, () => fly(b))
    }
  })
}
const roll = every((b, x, y, z, w, color) => (color > 0xc00000 ? 'canvas' : 'leather'), (b, x, y, z, w, color) => {
  const canvas = color > 0xc00000, k = lot(b, y, z, color), R = 0.053 + 0.004 * ((k * 7) % 1)
  const inside = canvas ? tone(color, 0.72) : 0xc69c6c
  b.local(x, y + 0.056, z, 0, () => {
    b.cyl(0, 0, 0, R, R, w * 0.98, color, 12, [0, 0, PI / 2], 'cloth')
    // The end of each turn shows at either side.
    for (const s of [-1, 1]) tube(b, path(b.near ? 60 : 16, (t) => { const a = t * TAU * (b.near ? 3.6 : 2), r = R * (0.95 - 0.8 * t); return [s * (w * 0.49 + 0.001 + 0.004 * t), cos(a) * r, sin(a) * r] }), canvas ? 0.0022 : 0.0035, inside, 'cloth', 3)
    // The loose edge lies along the front.
    grid(b, 8, 2, (u, v) => {
      const a = 0.55 + v * 0.95, r = R + 0.002 + (v > 0.9 ? 0.005 : 0)
      return [(u - 0.5) * w * 0.98, cos(a) * r + (v > 0.9 ? 0.002 * sin(u * 19 + k * 9) : 0), sin(a) * r]
    }, canvas ? tone(color, 1.06) : tone(color, 0.88), 'cloth', { shade: (u, v) => (v > 0.9 ? 1.2 : 1) })
    for (const s of [-1, 1]) {
      const X = s * w * 0.3
      tube(b, path(b.near ? 24 : 10, (t) => [X, cos(t * TAU) * (R + 0.004), sin(t * TAU) * (R + 0.004)]), 0.0038, canvas ? 0x8d6c46 : 0x3a2a20, 'base', 3)
      if (b.near) {
        b.ball(X, cos(0.7) * (R + 0.008), sin(0.7) * (R + 0.008), 0.012, 0.01, 0.012, 0x8d6c46, null, 6)
        cord(b, [[X, cos(0.7) * (R + 0.008), sin(0.7) * (R + 0.008)], [X + 0.008 * s, cos(1.3) * (R + 0.014), sin(1.3) * (R + 0.014)], [X + 0.012 * s, cos(2) * (R + 0.012), sin(2) * (R + 0.012)]], 0.0018, 0x8d6c46)
      }
    }
    if (!b.near) return
    const front = (X, a, out = 0.003) => [X, cos(a) * (R + out), sin(a) * (R + out)]
    if (canvas) {
      // The merchant's mark in red ochre, and the woven edges.
      on(b, front(0, 0.95, 0.004), [0, cos(0.95), sin(0.95)], 0, () => strokes(b, merchant(b.near.r), { size: 0.038, thick: 0.0024, color: 0x8c3a24 }))
      for (const s of [-1, 1]) tube(b, path(20, (t) => front(s * w * 0.46, 0.55 + 0.95 * t)), 0.0012, 0x6e5a43, 'base', 3)
      b.near.tell('A merchant’s mark is painted on it in red.')
    } else {
      sewn(b, path(30, (t) => front((t - 0.5) * w * 0.94, 1.36, 0.0032)), tone(color, 1.7), 0.0006)
      if (b.near.some(0.6)) {
        // The searcher's seal, without which it could not be sold.
        cord(b, [front(0.01, 1.3), front(0.016, 1.8, 0.012)], 0.0007, 0xbc9763)
        on(b, front(0.016, 1.9, 0.014), [0, 0.3, 1], 0, () => seal(b, 0.0125, { lead: true, device: b.near.pick([0, 1, 2]) }))
        b.near.tell('A lead seal hangs from the roll to show that it has been searched.')
      } else b.near.tell('The end of the roll shows the paler flesh side, turn within turn.')
    }
  })
})

// A pair, one each side of x.
const pair = (b, draw, x, y, z, gap, turn, splay, color) =>
  stock(b, draw === shoe ? 'shoes' : 'gloves', () => {
    for (const s of [-1, 1]) draw(b, x + s * gap, y, z, turn + s * splay, color)
    // The cuffs lie away from the fingers.
    if (draw === glove && b.near && b.near.some(0.5)) gloveTie(b, x, y, z + (cos(turn) < 0 ? 0.085 : -0.085), gap, b.near.pick([0x761f2b, 0x36516f, 0x50663a, 0x2e2927]))
  }, { color })

const knife = every('knife', drawKnife)
const horseshoe = every('horseshoe', drawShoe)
const kettle = every('kettle', drawKettle)

// A tanned hide hung from the pole by its neck. The outline keeps the stumps
// of the legs, and it hangs in soft folds.
function hungHide(b, x, top, z, w, h, color, i) {
  const at = (u, v) => {
    const q = u * 2 - 1, limb = Math.exp(-(((v - 0.2) / 0.08) ** 2)) + Math.exp(-(((v - 0.82) / 0.08) ** 2))
    const half = (w / 2) * (0.7 + 0.09 * sin(v * 9 + i) + 0.3 * limb - 0.28 * max(0, 0.1 - v) / 0.1)
    const fold = 0.016 * sin(q * 7 + i * 2 + v * 2) * (0.3 + v)
    return [x + q * half, top - v * h * (1 - 0.09 * q * q) - 0.012 * sin(q * 5 + i), z + fold]
  }
  grid(b, 16, 14, at, color, 'base', { shade: (u, v) => (min(u, 1 - u, v, 1 - v) < 0.03 ? 1.4 : 0.9 + 0.14 * sin(u * 14 + i * 2 + v * 2) - 0.14 * Math.exp(-(((u - 0.5) * 7) ** 2))) })
  // A thong through the neck holds it to the pole.
  tube(b, [at(0.42, 0.04), [x - 0.006, top + 0.022, z - 0.004], [x + 0.006, top + 0.022, z - 0.004], at(0.58, 0.04)], 0.004, 0x3a2a20, 'base', 3)
  if (!b.near) return
  const face = (u, v, out = 0.002) => { const p = at(u, v); return [p[0], p[1], p[2] + out] }
  // The raw edge, paler where the tan has not struck through.
  tube(b, path(60, (t) => {
    const s = t * 4, k = min(3, floor(s)), f = s - k
    return face(...[[f, 0], [1, f], [1 - f, 1], [0, 1 - f]][k], 0.0008)
  }), 0.0017, tone(color, 1.5), 'base', 3)
  if (b.near.some(0.55)) {
    // A little hair left on where the knife missed it.
    const hair = b.near.pick([0x8a5a35, 0x2e241d, 0xb09a78])
    of(b, 'fleece', () => {
      for (let n = 0; n < 46; n++) {
        const v = 0.3 + 0.28 * b.near.r(), p = face(0.012 + 0.03 * b.near.r(), v, 0.002)
        b.rod(p, [p[0] - 0.006 - 0.008 * b.near.r(), p[1] - 0.012 * b.near.r(), p[2] + 0.004], 0.0007, tone(hair, 0.8 + 0.4 * b.near.r()), 3, 0.0001)
      }
    })
    b.near.tell('A little of the beast’s hair is left along one edge.')
  }
  if (b.near.some(0.5)) {
    const p = face(0.5 + b.near.between(-0.15, 0.15), 0.3, 0.004)
    on(b, p, [0, 0, 1], 0, () => strokes(b, merchant(b.near.r), { size: 0.05, thick: 0.003, color: 0x231711 }))
    b.near.tell('A mark is stamped into the leather below the neck.')
  }
  if (b.near.some(0.45)) {
    // Warble flies bore through the backs of cattle.
    for (let n = 0; n < 4; n++) on(b, face(0.38 + 0.25 * b.near.r(), 0.45 + 0.2 * b.near.r(), 0.0022), [0, 0, 1], 0, () => {
      of(b, 'plain', () => b.ball(0, 0, 0, 0.006, 0.0008, 0.0046, 0x1d130c))
    })
    b.near.tell('Small holes show where warble flies bored through the living beast.')
  }
}

// A joint of mutton on the bone, a string of puddings, or a raised pie.
const joint = every('joint', (b, x, y, z, turn, size = 1) => legOfMutton(b, x, y + 0.075 * size, z + 0.2 * size, { size: 0.86 * size, turn: [PI / 2, turn, 0] }))
const pie = every('pie', (b, x, y, z, r) => raisedPie(b, x, y, z, x * 7, 1, r / 0.153))
// A joint from the spit, on a wooden dish.
const roast = every('roast', (b, x, y, z, turn, size = 1) => {
  b.cyl(x, y + 0.012, z, 0.15 * size, 0.13 * size, 0.024, ash, 14)
  roastJoint(b, x, y + 0.024, z, turn, size)
})
const puddings = every('puddings', puddingString)

const sheaf = every('arrows', drawSheaf)
const stave = every('bow', drawStave)

const cook = /Cook/, cutler = /Cutler/, glover = /Glover/
export const newTrades = ['leather', 'iron', 'meat', 'arrows']

// One place on a shelf.
export function shelfPiece(m, x, y, i, w) {
  const { b, o } = m
  if (o.trade === 'leather') {
    if (glover.test(o.name) && i % 3 < 2) pair(b, glove, x, y, 0.03, 0.066, PI, 0.14, choose([0xd8b98a, 0xe5d3ac, 0xb98a55], i))
    else if (i % 3 === 2) for (let k = 0; k < 3; k++) roll(b, x, y + (k === 2 ? 0.1 : 0), k === 2 ? 0 : (k - 0.5) * 0.12, w, choose(hides, i + k))
    else pair(b, shoe, x, y, 0.02, 0.062, 0, 0.06, choose(hides, i))
  } else if (o.trade === 'iron') {
    if (cutler.test(o.name)) for (let k = 0; k < 3; k++) knife(b, x + (k - 1) * 0.075, y, 0.02, 0.1 * (k - 1), i + k)
    else if (i % 3 === 0) kettle(b, x, y, 0, 1.05)
    else if (i % 3 === 1) for (const s of [-1, 1]) horseshoe(b, [x + s * 0.08, y + 0.085, 0.07 - 0.04 * s], 0.068, false)
    else stock(b, 'nails', () => nailBox(b, x, y, 0, w))
  } else if (o.trade === 'meat') {
    if (cook.test(o.name)) i % 3 === 2 ? roast(b, x, y, 0, 0.5 * sin(i), 0.95) : pie(b, x, y, 0, 0.108)
    else if (i % 2) pie(b, x, y, 0, 0.108)
    else joint(b, x, y, -0.02, 0.4 * sin(i), 0.92)
  } else if (i % 2) sheaf(b, x, y, 0, 10, w * 0.9)
  else for (let k = 0; k < 4; k++) roll(b, x, y + (k > 2 ? 0.1 : 0), k > 2 ? 0 : (k - 1) * 0.11, w * 0.8, k % 2 ? 0xe6dcc4 : 0xcdbd9b)
}

// The board under the open shutter: `l` to `h` along the front, `low` its
// height, and a rail over it with what hangs there.
export function windowPieces(b, m, l, h, low) {
  const w = h - l, top = 2.19, n = max(2, floor(w / 0.36)), name = m.entry?.name || ''
  b.beam([l, top, -0.2], [h, top, -0.2], 0.04, 0.04, m.frame)
  for (let i = 0; i < n; i++) {
    const x = l + (w * (i + 0.5)) / n, y = low + 0.035, k = i + (m.seed & 7)
    if (m.trade === 'leather') {
      if (glover.test(name) || k % 3 === 2) pair(b, glove, x, y, 0.23, 0.066, PI, 0.14, choose([0xd8b98a, 0xe5d3ac, 0xb98a55], k))
      else pair(b, shoe, x, y, 0.24, 0.058, 0, 0.1, choose(hides, k))
      stock(b, 'hide', () => hungHide(b, x, top, -0.2, (w / n) * 0.8, 0.6, choose(hides, k + 1), k))
    } else if (m.trade === 'iron') {
      if (cutler.test(name) || k % 2) for (let j = 0; j < 3; j++) knife(b, x + (j - 1) * 0.07, y, 0.22, 0.1 * (j - 1), k + j)
      else kettle(b, x, y, 0.2, 0.94)
      if (cutler.test(name)) {
        // Knives in their sheaths, hung by the handle.
        for (const s of [-1, 1]) stock(b, 'sheathed', () => sheathed(b, x + s * 0.06, top, -0.2, k + s))
      } else if (k % 3) horseshoe(b, [x, top - 0.13, -0.19], 0.07, false)
      else b.rod([x, top, -0.19], [x, top - 0.5, -0.19], 0.012, iron, 6, 0.006)
    } else if (m.trade === 'meat') {
      const hot = cook.test(name)
      if (hot) k % 3 === 2 ? roast(b, x, y, 0.2, 0.4 * sin(k), 1) : pie(b, x, y, 0.21, 0.118)
      else if (k % 3 === 1) pie(b, x, y, 0.21, 0.115)
      else joint(b, x, y, 0.2, 0.3 * sin(k * 2), 1)
      if (hot || k % 2) puddings(b, x, top, -0.2, 4)
      else stock(b, 'beef', () => {
        b.rod([x, top, -0.2], [x, top - 0.09, -0.2], 0.008, iron, 5)
        sideOfBeef(b, x, top - 0.08, -0.2, { size: 0.52, turn: 0.3 * sin(k * 3) })
      })
    } else {
      if (k % 2) sheaf(b, x, y, 0.2, 10, min(0.6, (w / n) * 0.86))
      for (const s of [-1, 1]) stave(b, x + s * 0.07, -0.2, low + 0.05, 1.08, s)
    }
  }
}

// What lies on the counter inside, with its title and what Will sees.
export function counterPiece(m) {
  const { b, o, s, box } = m
  switch (o.trade) {
    case 'leather': {
      if (glover.test(o.name)) {
        for (let i = -1; i <= 1; i++) pair(b, glove, i * 0.36, 0, 0.05, 0.067, PI, 0.12, [0xe5d3ac, 0xd8b98a, 0xb98a55][i + 1])
        box(0, 0.006, -0.24, 0.6, 0.012, 0.16, 0xd8c39a, 'cloth')
        return ['Three pair of gloves', 'The pairs are laid palm down, palest on the left. Each cuff has a line of yellow stitching. A strip of kid lies uncut behind them.']
      }
      pair(b, shoe, s * 0.36, 0, 0.06, 0.066, 0, 0.08, hides[0])
      // A last, and the hammer and awl beside it.
      stock(b, 'last', () => {
        b.oval(-s * 0.02, 0.045, 0.05, 0.085, 0.075, 0.25, ash)
        b.cyl(-s * 0.02, 0.09, -0.04, 0.032, 0.036, 0.09, ash, 8)
      })
      b.rod([-s * 0.3, 0.014, 0.17], [-s * 0.3, 0.014, -0.06], 0.012, oak, 6)
      b.box(-s * 0.3, 0.018, -0.07, 0.1, 0.03, 0.03, iron, null, 'metal')
      b.rod([-s * 0.44, 0.012, 0.12], [-s * 0.44, 0.012, 0.03], 0.012, oak, 6)
      b.rod([-s * 0.44, 0.012, 0.03], [-s * 0.44, 0.012, -0.05], 0.004, steel, 4, 0.001)
      return ['A pair of shoes', 'New shoes with the latchets still untied. The wooden last they were made on stands next to them, with a hammer and an awl.']
    }
    case 'iron': {
      if (cutler.test(o.name)) {
        box(0, 0.008, 0.02, 0.92, 0.016, 0.36, 0x4d2b2f, 'cloth')
        for (let i = -3; i <= 3; i++) knife(b, i * 0.12, 0.016, 0.02, 0, i + 3)
        return ['Seven knives', 'Seven knives lie on a dark cloth with their handles to the buyer. Some handles are bone and some are wood.']
      }
      kettle(b, s * 0.38, 0, -0.03, 1.5)
      for (let i = 0; i < 3; i++) horseshoe(b, [-s * (0.1 + i * 0.19), 0, 0.05 * sin(i * 2)], 0.075, true)
      for (let i = 0; i < 9; i++) b.rod([0.09 * cos(i * 2.3) + s * 0.1, 0.006, 0.22 + 0.05 * sin(i * 1.7)], [0.09 * cos(i * 2.3) + s * 0.14, 0.006, 0.25 + 0.05 * sin(i * 1.7)], 0.004, iron, 4)
      return ['An iron pot', 'A pot on three short legs, with a row of horseshoes beside it. A few loose nails have been left at the edge of the board.']
    }
    case 'meat': {
      box(0, 0.02, 0, 0.98, 0.04, 0.5, 0xb98a5c, 'wood')
      if (cook.test(o.name)) {
        for (let i = -1; i <= 1; i++) pie(b, i * 0.31, 0.04, 0.02 * i, 0.128)
        return ['Three pies', 'Three raised pies with crimped edges. Each has a small round hole in the lid to let out the steam.']
      }
      joint(b, s * 0.26, 0.04, 0, 0.35, 1.35)
      b.box(-s * 0.26, 0.053, -0.05, 0.13, 0.012, 0.22, steel, [0, 0.24, 0], 'metal')
      b.rod([-s * 0.24, 0.056, 0.06], [-s * 0.21, 0.056, 0.2], 0.015, oak, 6)
      return ['A shoulder of mutton', 'The joint lies fat side up on the block. The cleaver next to it has been wiped clean.']
    }
    case 'arrows': {
      sheaf(b, 0, 0, 0.05, 15, 0.8)
      for (let i = 0; i < 7; i++) vane(b, -0.4 + i * 0.1, 0.002, -0.2 + 0.02 * sin(i * 3), 0.95 + 0.2 * sin(i * 2), i % 2 ? 0xd4cdbf : 0xa59c8e)
      return ['A sheaf of arrows', 'The arrows are tied in two places. Goose feathers lie in a row behind them, cut and ready to glue.']
    }
  }
}
