// The goods of four trades of the wider city: leather, iron, meat and
// arrows. One small set of pieces serves the window, the shelves and the
// counter, so what stands outside a shop is what is sold in it.
import { stock, every } from '../things/stock.js'
import { legOfMutton, sideOfBeef, pie as raisedPie } from './market-fare.js'
import { glove, revolve, grid, tube, path, TAU } from './shapes.js'

const { sin, cos, abs, floor, round, max, min, PI } = Math
const iron = 0x4a4643, steel = 0xa9adb0, brass = 0xc89440, ash = 0xc79a5e, oak = 0x7a4a2a, bone = 0xe9dcc0
const hides = [0x8a5630, 0x6d4426, 0xa9713f, 0x3a2a20, 0xc39a68]
const choose = (list, i) => list[abs(i) % list.length]

// A low shoe with a round toe, open at the ankle and tied with a latchet. The
// upper is one skin from the welt to the mouth, and the toe is to +z.
function shoe(b, x, y, z, turn, color) {
  b.local(x, y, z, turn, () => {
    // Along the foot, from the heel: half the width, and how high it stands.
    const wide = (t) => 0.033 + 0.012 * sin(min(1, t * 1.1) * PI * 0.85 + 0.35) - 0.004 * sin(t * TAU)
    const high = (t) => (t < 0.42 ? 0.075 - 0.012 * sin((t / 0.42) * PI) : 0.066 - 0.034 * ((t - 0.42) / 0.58) ** 0.8)
    const at = (a, k) => {
      const c = cos(a), q = 0.5 + 0.5 * c, end = Math.sign(sin(a)) * abs(sin(a)) ** 0.8
      return [end * wide(q) * k, -0.118 + 0.236 * q, q]
    }
    grid(b, 20, 1, (u, v) => { const [X, Z] = at(u * TAU, 1.09); return [X, 0.011 * v, Z] }, 0x4b3222, 'base', { round: true })
    grid(b, 20, 7, (u, v) => {
      // The mouth lies towards the heel, so the skin draws back as it rises.
      const [X, Z, q] = at(u * TAU, 1), up = min(1, v / 0.72), over = max(0, (v - 0.72) / 0.28)
      const belly = 1 + 0.07 * sin(up * PI * 0.8) - 0.34 * up * up, mouth = 0.62
      const bx = X * belly, bz = Z
      const mx = X * mouth, mz = -0.06 + (Z + 0.0) * 0.42
      const t = up ** 1.6
      return [bx + (mx - bx) * t, 0.009 + high(q) * sin(up * PI * 0.5) - over * 0.026, bz + (mz - bz) * t]
    }, color, 'base', { round: true, shade: (u, v) => (v > 0.8 ? 0.35 : v < 0.1 ? 0.7 : 0.9 + 0.16 * sin(v * PI)) })
    b.oval(0, 0.05, -0.058, 0.05, 0.02, 0.1, 0x241812)
    // The latchet and its ends.
    tube(b, path(8, (t) => { const q = t * 2 - 1; return [0.036 * q, 0.075 - 0.02 * q * q, -0.004 + 0.012 * (1 - q * q)] }), 0.0032, 0x2f2018, 'base', 4)
    for (const e of [-1, 1]) tube(b, path(4, (t) => [e * 0.024 * t, 0.077 - 0.02 * t * t, 0.008 + 0.022 * t]), 0.0024, 0x2f2018, 'base', 4)
  })
}
const roll = every((b, x, y, z, w, color) => (color > 0xc00000 ? 'canvas' : 'leather'), (b, x, y, z, w, color) => {
  b.cyl(x, y + 0.055, z, 0.055, 0.055, w, color, 10, [0, 0, PI / 2], 'cloth')
  for (const s of [-1, 1]) b.cyl(x + s * w * 0.3, y + 0.055, z, 0.057, 0.057, 0.012, 0x3a2a20, 10, [0, 0, PI / 2], 'cloth')
})

// A pair, one each side of x.
const pair = (b, draw, x, y, z, gap, turn, splay, color) =>
  stock(b, draw === shoe ? 'shoes' : 'gloves', () => {
    for (const s of [-1, 1]) draw(b, x + s * gap, y, z, turn + s * splay, color)
  }, { color })

// A knife lying flat, its handle towards the buyer.
const knife = every('knife', (b, x, y, z, turn, i) => {
  b.local(x, y, z, turn, () => {
    // The blade is straight along the back and comes up to a point. It is
    // thick at the back and thin at the edge.
    grid(b, 6, 9, (u, v) => {
      const point = v > 0.7 ? 1 - ((v - 0.7) / 0.3) ** 1.7 : 1, k = [0, 0.5, 1, 1, 0.5, 0, 0][round(u * 6)], over = u > 0.45 ? 0 : 1
      return [-0.0105 + 0.021 * k * point, 0.004 + (over ? 1 : -1) * 0.0016 * (1 - k), -0.004 - 0.155 * v]
    }, steel, 'metal', { shade: (u, v) => (abs(u - 0.4) < 0.2 ? 1.25 : 0.85 + 0.1 * sin(v * 60)) })
    b.cyl(0, 0.0075, 0.003, 0.0125, 0.0115, 0.013, brass, 12, [PI / 2, 0, 0], 'metal')
    // The handle swells a little to the end, with two pins through it.
    tube(b, path(6, (t) => [0, 0.0085, 0.009 + 0.092 * t]), (v) => 0.0088 + 0.003 * v - (v > 0.95 ? 0.006 : 0), choose([oak, bone, 0x2c211b], i), 'base', 8, (u, v) => 0.92 + 0.12 * sin(v * 40 + u * 9))
    for (const t of [0.035, 0.07]) b.ball(0, 0.0185, t, 0.005, 0.003, 0.005, brass, null, 6)
  })
})
const horseshoe = every('horseshoe', (b, at, r, flat) => {
  // One bar bent round, broad at the toe, with four nail holes a side in a
  // groove and the heels turned over.
  grid(b, 6, 26, (u, v) => {
    const a = -2.55 + 5.1 * v, wide = 0.0135 - 0.0035 * abs(v * 2 - 1), corner = [[-1, -1], [-1, 1], [-0.2, 1], [0.2, 1], [1, 1], [1, -1], [-1, -1]][round(u * 6)]
    const out = r + corner[0] * wide, thick = corner[1] * (0.0055 + (abs(v * 2 - 1) > 0.95 ? 0.003 : 0))
    const X = at[0] + out * sin(a), up = 1.12 * out * cos(a)
    return flat ? [X, at[1] + 0.008 + thick, at[2] - up] : [X, at[1] + up, at[2] + thick]
  }, iron, 'base', { shade: (u, v) => {
    const s = abs(v * 2 - 1)
    return s > 0.22 && s < 0.8 && round(u * 6) > 1 && round(u * 6) < 4 ? (round(v * 26) % 3 ? 0.62 : 0.2) : 0.95 + 0.16 * sin(v * 47)
  } })
})
const kettle = every('kettle', (b, x, y, z, size) => {
  const pot = [[0.034, 0.02], [0.036, 0.06], [0.05, 0.092], [0.08, 0.115], [0.115, 0.125], [0.15, 0.122], [0.18, 0.111], [0.196, 0.104], [0.203, 0.107], [0.215, 0.119], [0.219, 0.119], [0.217, 0.112], [0.2, 0.099], [0.15, 0.113], [0.08, 0.1], [0.05, 0.001]]
  revolve(b, x, y, z, pot.map(([h, r], j) => [h * size, r * size, j > 11 ? 0.45 : j === 8 ? 0.7 : 1]), iron, 'base', 14)
  revolve(b, x, y, z, [[0.128 * size, 0.1255 * size], [0.133 * size, 0.129 * size], [0.138 * size, 0.1255 * size]], iron, 'base', 14)
  for (let i = 0; i < 3; i++) b.rod([x + 0.082 * size * cos(i * 2.1), y, z + 0.082 * size * sin(i * 2.1)], [x + 0.066 * size * cos(i * 2.1), y + 0.065 * size, z + 0.066 * size * sin(i * 2.1)], 0.007 * size, iron, 7, 0.013 * size)
  // An ear at each side for the bail to hook in.
  for (const e of [-1, 1]) tube(b, path(7, (t) => [x + e * size * (0.112 + 0.026 * sin(t * PI)), y + size * (0.165 + 0.045 * t), z]), 0.0055 * size, iron, 'base', 5)
})

// A tanned hide hung from the pole by its neck. The outline keeps the stumps
// of the legs, and it hangs in soft folds.
const hungHide = (b, x, top, z, w, h, color, i) => grid(b, 16, 14, (u, v) => {
  const q = u * 2 - 1, limb = Math.exp(-(((v - 0.2) / 0.08) ** 2)) + Math.exp(-(((v - 0.82) / 0.08) ** 2))
  const half = (w / 2) * (0.7 + 0.09 * sin(v * 9 + i) + 0.3 * limb - 0.28 * max(0, 0.1 - v) / 0.1)
  const fold = 0.016 * sin(q * 7 + i * 2 + v * 2) * (0.3 + v)
  return [x + q * half, top - v * h * (1 - 0.09 * q * q) - 0.012 * sin(q * 5 + i), z + fold]
}, color, 'base', { shade: (u, v) => (min(u, 1 - u, v, 1 - v) < 0.03 ? 1.4 : 0.9 + 0.14 * sin(u * 14 + i * 2 + v * 2) - 0.14 * Math.exp(-(((u - 0.5) * 7) ** 2))) })

// A joint of mutton on the bone, a string of puddings, or a raised pie.
const joint = every('joint', (b, x, y, z, turn, size = 1) => legOfMutton(b, x, y + 0.075 * size, z + 0.2 * size, { size: 0.86 * size, turn: [PI / 2, turn, 0] }))
const pie = every('pie', (b, x, y, z, r) => raisedPie(b, x, y, z, x * 7, r / 0.153))
// A joint from the spit, on a wooden dish.
const roast = every('roast', (b, x, y, z, turn, size = 1) => {
  b.cyl(x, y + 0.012, z, 0.15 * size, 0.13 * size, 0.024, ash, 14)
  b.local(x, y + 0.014, z, turn, () => {
    b.oval(0, 0.062 * size, 0, 0.17 * size, 0.12 * size, 0.23 * size, 0x7a3f20)
    b.oval(0, 0.082 * size, 0.01, 0.13 * size, 0.09 * size, 0.17 * size, 0x9c5a2c)
    b.rod([0, 0.06 * size, 0.1 * size], [0, 0.066 * size, 0.2 * size], 0.012, bone, 6)
  })
})
const puddings = every('puddings', (b, x, top, z, n) => {
  for (let i = 0; i < n; i++) b.oval(x + 0.012 * sin(i * 2.4), top - 0.055 - i * 0.092, z, 0.045, 0.1, 0.045, i % 2 ? 0x8f4a35 : 0xa65a41)
})

// A sheaf of arrows laid along x, feathers to the left.
const sheaf = every('arrows', (b, x, y, z, count, length = 0.74) => {
  for (let i = 0; i < count; i++) {
    const row = floor((Math.sqrt(8 * i + 1) - 1) / 2), k = i - (row * (row + 1)) / 2
    const Z = z + (k - row / 2) * 0.017, Y = y + 0.012 + (4 - min(4, row)) * 0.014
    b.rod([x - length / 2, Y, Z], [x + length / 2, Y, Z], 0.0045, ash, 4)
    b.rod([x + length / 2, Y, Z], [x + length / 2 + 0.035, Y, Z], 0.006, iron, 4, 0.001)
    b.box(x - length / 2 + 0.07, Y + 0.006, Z, 0.1, 0.012, 0.003, i % 3 ? 0xe9e2d2 : 0x9b9186)
  }
  for (const s of [-0.2, 0.2]) b.box(x + s * length, y + 0.043, z, 0.012, 0.084, 0.088, 0x5e4128, null, 'cloth')
})
const stave = every('bow', (b, x, z, y, h, k) => {
  for (let i = 0; i < 6; i++) {
    const p = (t) => [x + 0.05 * sin(PI * t) * k, y + h * t, z]
    b.rod(p(i / 6), p((i + 1) / 6), 0.008 + 0.008 * sin(PI * (i + 0.5) / 6), 0xb8713a, 5)
  }
})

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
    else stock(b, 'nails', () => {
      b.box(x, y + 0.045, 0, w * 0.8, 0.09, 0.27, oak, null, 'wood')
      for (let k = 0; k < 12; k++) b.rod([x + w * 0.34 * sin(k * 2.4), y + 0.09, 0.1 * cos(k * 3.1)], [x + w * 0.3 * sin(k * 2.4 + 1), y + 0.112, 0.1 * cos(k * 3.1 + 1)], 0.005, iron, 4)
    })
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
        for (const s of [-1, 1]) stock(b, 'sheathed', () => {
          b.box(x + s * 0.06, top - 0.1, -0.2, 0.021, 0.095, 0.016, choose([oak, bone, 0x2c211b], k + s))
          b.box(x + s * 0.06, top - 0.24, -0.2, 0.03, 0.19, 0.012, choose(hides, k + s), null, 'cloth')
        })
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
      for (let i = 0; i < 7; i++) b.box(-0.4 + i * 0.1, 0.006, -0.2 + 0.02 * sin(i * 3), 0.026, 0.004, 0.15, i % 2 ? 0xe9e2d2 : 0xb7ad9f, [0, 0.2 * sin(i * 2), 0], 'cloth')
      return ['A sheaf of arrows', 'The arrows are tied in two places. Goose feathers lie in a row behind them, cut and ready to glue.']
    }
  }
}
