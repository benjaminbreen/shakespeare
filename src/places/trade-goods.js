// The goods of four trades of the wider city: leather, iron, meat and
// arrows. One small set of pieces serves the window, the shelves and the
// counter, so what stands outside a shop is what is sold in it.
import { mark } from '../things/labels.js'
import { goods } from '../things/catalogue.js'

const { sin, cos, abs, floor, max, min, PI } = Math
const iron = 0x4a4643, steel = 0xa9adb0, brass = 0xc89440, ash = 0xc79a5e, oak = 0x7a4a2a, bone = 0xe9dcc0
const hides = [0x8a5630, 0x6d4426, 0xa9713f, 0x3a2a20, 0xc39a68]
const choose = (list, i) => list[abs(i) % list.length]

// A low shoe with a round toe, open at the ankle and tied with a latchet.
function shoe(b, x, y, z, turn, color) {
  b.local(x, y, z, turn, () => {
    b.box(0, 0.007, 0.005, 0.078, 0.014, 0.23, 0x4b3222, null, 'cloth')
    b.oval(0, 0.032, 0.07, 0.092, 0.062, 0.13, color)
    b.oval(0, 0.044, -0.045, 0.084, 0.086, 0.15, color)
    b.oval(0, 0.081, -0.05, 0.05, 0.022, 0.098, 0x2a1c14)
    b.beam([-0.032, 0.078, 0.008], [0.032, 0.078, 0.008], 0.018, 0.009, 0x2f2018, 'cloth')
  })
}
function glove(b, x, y, z, turn, color) {
  b.local(x, y, z, turn, () => {
    b.box(0, 0.012, -0.03, 0.085, 0.02, 0.1, color, null, 'cloth')
    b.box(0, 0.012, -0.115, 0.115, 0.018, 0.08, color, null, 'cloth')
    b.box(0, 0.023, -0.148, 0.118, 0.006, 0.012, brass, null, 'cloth')
    for (let i = 0; i < 4; i++) b.box(-0.032 + i * 0.0215, 0.011, 0.056, 0.018, 0.017, 0.08 - abs(i - 1.4) * 0.012, color, null, 'cloth')
    b.box(0.055, 0.011, -0.012, 0.018, 0.016, 0.062, color, [0, 0.5, 0], 'cloth')
  })
}
const roll = (b, x, y, z, w, color) => {
  b.cyl(x, y + 0.055, z, 0.055, 0.055, w, color, 10, [0, 0, PI / 2], 'cloth')
  for (const s of [-1, 1]) b.cyl(x + s * w * 0.3, y + 0.055, z, 0.057, 0.057, 0.012, 0x3a2a20, 10, [0, 0, PI / 2], 'cloth')
}

// A knife lying flat, its handle towards the buyer.
function knife(b, x, y, z, turn, i) {
  b.local(x, y, z, turn, () => {
    b.box(0, 0.006, -0.075, 0.021, 0.005, 0.15, steel, null, 'metal')
    b.box(0, 0.008, 0.003, 0.026, 0.013, 0.012, brass, null, 'metal')
    b.box(0, 0.009, 0.053, 0.021, 0.016, 0.092, choose([oak, bone, 0x2c211b], i))
  })
}
function horseshoe(b, at, r, flat) {
  const p = (a) => flat
    ? [at[0] + r * sin(a), at[1] + 0.008, at[2] - r * 1.1 * cos(a)]
    : [at[0] + r * sin(a), at[1] + r * 1.1 * cos(a), at[2]]
  for (let i = 0; i < 9; i++) b.beam(p(-2.5 + i * 5 / 9), p(-2.5 + (i + 1.06) * 5 / 9), 0.021, 0.012, iron, 'metal')
}
function kettle(b, x, y, z, size) {
  b.lathe(x, y, z, [[0.03, 0.05 * size], [0.05, 0.1 * size], [0.13 * size, 0.125 * size], [0.2 * size, 0.108 * size], [0.215 * size, 0.118 * size]], iron, 12, 1)
  for (let i = 0; i < 3; i++) b.rod([x + 0.075 * size * cos(i * 2.1), y, z + 0.075 * size * sin(i * 2.1)], [x + 0.06 * size * cos(i * 2.1), y + 0.06, z + 0.06 * size * sin(i * 2.1)], 0.01, iron, 5)
}

// A joint of mutton on the bone, a string of puddings, or a raised pie.
function joint(b, x, y, z, turn, size = 1) {
  b.local(x, y, z, turn, () => {
    b.oval(0, 0.06 * size, 0.02, 0.17 * size, 0.125 * size, 0.27 * size, 0x9c4a3b)
    b.oval(0, 0.079 * size, 0.035, 0.15 * size, 0.1 * size, 0.21 * size, 0xe2c6a2)
    b.rod([0, 0.055 * size, 0.12 * size], [0, 0.05 * size, 0.24 * size], 0.014, bone, 6)
    b.ball(0, 0.05 * size, 0.246 * size, 0.04, 0.034, 0.034, bone, null, 6)
  })
}
function pie(b, x, y, z, r) {
  b.cyl(x, y + 0.045, z, r, r * 0.93, 0.09, 0xb57a3c, 14)
  b.oval(x, y + 0.09, z, r * 2.06, 0.05, r * 2.06, 0xc98d49)
  for (let i = 0; i < 10; i++) b.ball(x + r * 0.96 * cos(i * PI / 5), y + 0.094, z + r * 0.96 * sin(i * PI / 5), 0.036, 0.027, 0.036, 0xd39d58, null, 5)
  b.cyl(x, y + 0.118, z, 0.017, 0.02, 0.022, 0x9a632f, 7)
}
// A joint from the spit, on a wooden dish.
function roast(b, x, y, z, turn, size = 1) {
  b.cyl(x, y + 0.012, z, 0.15 * size, 0.13 * size, 0.024, ash, 14)
  b.local(x, y + 0.014, z, turn, () => {
    b.oval(0, 0.062 * size, 0, 0.17 * size, 0.12 * size, 0.23 * size, 0x7a3f20)
    b.oval(0, 0.082 * size, 0.01, 0.13 * size, 0.09 * size, 0.17 * size, 0x9c5a2c)
    b.rod([0, 0.06 * size, 0.1 * size], [0, 0.066 * size, 0.2 * size], 0.012, bone, 6)
  })
}
function puddings(b, x, top, z, n) {
  for (let i = 0; i < n; i++) b.oval(x + 0.012 * sin(i * 2.4), top - 0.055 - i * 0.092, z, 0.045, 0.1, 0.045, i % 2 ? 0x8f4a35 : 0xa65a41)
}

// A sheaf of arrows laid along x, feathers to the left.
function sheaf(b, x, y, z, count, length = 0.74) {
  for (let i = 0; i < count; i++) {
    const row = floor((Math.sqrt(8 * i + 1) - 1) / 2), k = i - (row * (row + 1)) / 2
    const Z = z + (k - row / 2) * 0.017, Y = y + 0.012 + (4 - min(4, row)) * 0.014
    b.rod([x - length / 2, Y, Z], [x + length / 2, Y, Z], 0.0045, ash, 4)
    b.rod([x + length / 2, Y, Z], [x + length / 2 + 0.035, Y, Z], 0.006, iron, 4, 0.001)
    b.box(x - length / 2 + 0.07, Y + 0.006, Z, 0.1, 0.012, 0.003, i % 3 ? 0xe9e2d2 : 0x9b9186)
  }
  for (const s of [-0.2, 0.2]) b.box(x + s * length, y + 0.043, z, 0.012, 0.084, 0.088, 0x5e4128, null, 'cloth')
}
const stave = (b, x, z, y, h, k) => {
  for (let i = 0; i < 6; i++) {
    const p = (t) => [x + 0.05 * sin(PI * t) * k, y + h * t, z]
    b.rod(p(i / 6), p((i + 1) / 6), 0.008 + 0.008 * sin(PI * (i + 0.5) / 6), 0xb8713a, 5)
  }
}

const cook = /Cook/, cutler = /Cutler/, glover = /Glover/
export const newTrades = ['leather', 'iron', 'meat', 'arrows']

// One place on a shelf.
export function shelfPiece(m, x, y, i, w) {
  const { b, o } = m
  if (o.trade === 'leather') {
    if (glover.test(o.name) && i % 3 < 2) for (const s of [-1, 1]) glove(b, x + s * 0.066, y, 0.03, PI + s * 0.14, choose([0xd8b98a, 0xe5d3ac, 0xb98a55], i))
    else if (i % 3 === 2) for (let k = 0; k < 3; k++) roll(b, x, y + (k === 2 ? 0.1 : 0), k === 2 ? 0 : (k - 0.5) * 0.12, w, choose(hides, i + k))
    else for (const s of [-1, 1]) shoe(b, x + s * 0.062, y, 0.02, s * 0.06, choose(hides, i))
  } else if (o.trade === 'iron') {
    if (cutler.test(o.name)) for (let k = 0; k < 3; k++) knife(b, x + (k - 1) * 0.075, y, 0.02, 0.1 * (k - 1), i + k)
    else if (i % 3 === 0) kettle(b, x, y, 0, 1.05)
    else if (i % 3 === 1) for (const s of [-1, 1]) horseshoe(b, [x + s * 0.08, y + 0.085, 0.07 - 0.04 * s], 0.068, false)
    else {
      b.box(x, y + 0.045, 0, w * 0.8, 0.09, 0.27, oak, null, 'wood')
      for (let k = 0; k < 12; k++) b.rod([x + w * 0.34 * sin(k * 2.4), y + 0.09, 0.1 * cos(k * 3.1)], [x + w * 0.3 * sin(k * 2.4 + 1), y + 0.112, 0.1 * cos(k * 3.1 + 1)], 0.005, iron, 4)
    }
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
      if (glover.test(name) || k % 3 === 2) for (const s of [-1, 1]) glove(b, x + s * 0.066, y, 0.23, PI + s * 0.14, choose([0xd8b98a, 0xe5d3ac, 0xb98a55], k))
      else for (const s of [-1, 1]) shoe(b, x + s * 0.058, y, 0.24, s * 0.1, choose(hides, k))
      b.box(x, top - 0.3, -0.2, (w / n) * 0.72, 0.56, 0.012, choose(hides, k + 1), null, 'cloth')
    } else if (m.trade === 'iron') {
      if (cutler.test(name) || k % 2) for (let j = 0; j < 3; j++) knife(b, x + (j - 1) * 0.07, y, 0.22, 0.1 * (j - 1), k + j)
      else kettle(b, x, y, 0.2, 0.94)
      if (cutler.test(name)) {
        // Knives in their sheaths, hung by the handle.
        for (const s of [-1, 1]) {
          b.box(x + s * 0.06, top - 0.1, -0.2, 0.021, 0.095, 0.016, choose([oak, bone, 0x2c211b], k + s))
          b.box(x + s * 0.06, top - 0.24, -0.2, 0.03, 0.19, 0.012, choose(hides, k + s), null, 'cloth')
        }
      } else if (k % 3) horseshoe(b, [x, top - 0.13, -0.19], 0.07, false)
      else b.rod([x, top, -0.19], [x, top - 0.5, -0.19], 0.012, iron, 6, 0.006)
    } else if (m.trade === 'meat') {
      const hot = cook.test(name)
      if (hot) k % 3 === 2 ? roast(b, x, y, 0.2, 0.4 * sin(k), 1) : pie(b, x, y, 0.21, 0.118)
      else if (k % 3 === 1) pie(b, x, y, 0.21, 0.115)
      else joint(b, x, y, 0.2, 0.3 * sin(k * 2), 1)
      if (hot || k % 2) puddings(b, x, top, -0.2, 4)
      else {
        b.oval(x, top - 0.31, -0.2, 0.17, 0.4, 0.13, 0x9a4637)
        b.oval(x + 0.01, top - 0.26, -0.17, 0.12, 0.29, 0.1, 0xe0c39d)
        b.rod([x, top, -0.2], [x, top - 0.14, -0.2], 0.012, bone, 5)
      }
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
        for (let i = -1; i <= 1; i++) for (const k of [-1, 1]) glove(b, i * 0.36 + k * 0.067, 0, 0.05, PI + k * 0.12, [0xe5d3ac, 0xd8b98a, 0xb98a55][i + 1])
        box(0, 0.006, -0.24, 0.6, 0.012, 0.16, 0xd8c39a, 'cloth')
        mark(b, 0, 0.03, 0.05, 0.2, goods.gloves)
        return ['Three pair of gloves', 'The pairs are laid palm down, palest on the left. Each cuff has a line of yellow stitching. A strip of kid lies uncut behind them.']
      }
      for (const k of [-1, 1]) shoe(b, s * 0.36 + k * 0.066, 0, 0.06, k * 0.08, hides[0])
      // A last, and the hammer and awl beside it.
      b.oval(-s * 0.02, 0.045, 0.05, 0.085, 0.075, 0.25, ash)
      b.cyl(-s * 0.02, 0.09, -0.04, 0.032, 0.036, 0.09, ash, 8)
      b.rod([-s * 0.3, 0.014, 0.17], [-s * 0.3, 0.014, -0.06], 0.012, oak, 6)
      b.box(-s * 0.3, 0.018, -0.07, 0.1, 0.03, 0.03, iron, null, 'metal')
      b.rod([-s * 0.44, 0.012, 0.12], [-s * 0.44, 0.012, 0.03], 0.012, oak, 6)
      b.rod([-s * 0.44, 0.012, 0.03], [-s * 0.44, 0.012, -0.05], 0.004, steel, 4, 0.001)
      mark(b, s * 0.36, 0.05, 0.05, 0.16, goods.shoes)
      return ['A pair of shoes', 'New shoes with the latchets still untied. The wooden last they were made on stands next to them, with a hammer and an awl.']
    }
    case 'iron': {
      if (cutler.test(o.name)) {
        box(0, 0.008, 0.02, 0.92, 0.016, 0.36, 0x4d2b2f, 'cloth')
        for (let i = -3; i <= 3; i++) knife(b, i * 0.12, 0.016, 0.02, 0, i + 3)
        mark(b, 0, 0.03, 0, 0.2, goods.knives)
        return ['Seven knives', 'Seven knives lie on a dark cloth with their handles to the buyer. Some handles are bone and some are wood.']
      }
      kettle(b, s * 0.38, 0, -0.03, 1.5)
      for (let i = 0; i < 3; i++) horseshoe(b, [-s * (0.1 + i * 0.19), 0, 0.05 * sin(i * 2)], 0.075, true)
      for (let i = 0; i < 9; i++) b.rod([0.09 * cos(i * 2.3) + s * 0.1, 0.006, 0.22 + 0.05 * sin(i * 1.7)], [0.09 * cos(i * 2.3) + s * 0.14, 0.006, 0.25 + 0.05 * sin(i * 1.7)], 0.004, iron, 4)
      mark(b, s * 0.38, 0.13, -0.03, 0.19, goods.ironware)
      return ['An iron pot', 'A pot on three short legs, with a row of horseshoes beside it. A few loose nails have been left at the edge of the board.']
    }
    case 'meat': {
      box(0, 0.02, 0, 0.98, 0.04, 0.5, 0xb98a5c, 'wood')
      if (cook.test(o.name)) {
        for (let i = -1; i <= 1; i++) pie(b, i * 0.31, 0.04, 0.02 * i, 0.128)
        mark(b, 0, 0.11, 0, 0.17, goods.pie)
        return ['Three pies', 'Three raised pies with crimped edges. Each has a small round hole in the lid to let out the steam.']
      }
      joint(b, s * 0.26, 0.04, 0, 0.35, 1.35)
      b.box(-s * 0.26, 0.053, -0.05, 0.13, 0.012, 0.22, steel, [0, 0.24, 0], 'metal')
      b.rod([-s * 0.24, 0.056, 0.06], [-s * 0.21, 0.056, 0.2], 0.015, oak, 6)
      mark(b, s * 0.26, 0.12, 0, 0.19, goods.mutton)
      return ['A shoulder of mutton', 'The joint lies fat side up on the block. The cleaver next to it has been wiped clean.']
    }
    case 'arrows': {
      sheaf(b, 0, 0, 0.05, 15, 0.8)
      for (let i = 0; i < 7; i++) b.box(-0.4 + i * 0.1, 0.006, -0.2 + 0.02 * sin(i * 3), 0.026, 0.004, 0.15, i % 2 ? 0xe9e2d2 : 0xb7ad9f, [0, 0.2 * sin(i * 2), 0], 'cloth')
      mark(b, 0, 0.05, 0.05, 0.2, goods.arrows)
      return ['A sheaf of arrows', 'The arrows are tied in two places. Goose feathers lie in a row behind them, cut and ready to glue.']
    }
  }
}
