// What a close look adds to the cups, bowls, jugs and candlesticks of rooms,
// and to the paper on their tables. Each is drawn over what stands there in
// the street. Metres.
import { tube, path, tone, ring, soft } from './shapes.js'
import { wall, at, coat, line, strap, etch, disc } from './wheelwork.js'
import { by } from './silver.js'
import { of, merchant, strokes, tally, scatter } from '../things/fine/details.js'

const { sin, cos, abs, max, min, floor, hypot, PI } = Math
const TAU = PI * 2
const rows = (shape, w, h) => wall(shape.map(([y, r, k]) => [y * h, r * w, k]))

// Brass candlesticks of three patterns, all one height: with a wide drip pan
// half way, a bell foot, or a plain turned stem.
export const candlesticks = [
  [[0, 0.103], [0.014, 0.106], [0.031, 0.081], [0.042, 0.039], [0.072, 0.024], [0.142, 0.022], [0.162, 0.049], [0.185, 0.024], [0.229, 0.024], [0.237, 0.091], [0.26, 0.092], [0.26, 0.077], [0.248, 0.056], [0.258, 0.039], [0.29, 0.037]],
  [[0, 0.098], [0.012, 0.102], [0.03, 0.09], [0.058, 0.064], [0.09, 0.03], [0.1, 0.044], [0.11, 0.022], [0.19, 0.02], [0.215, 0.034], [0.228, 0.078], [0.244, 0.08], [0.244, 0.064], [0.236, 0.034], [0.255, 0.031], [0.29, 0.036]],
  [[0, 0.09], [0.01, 0.094], [0.02, 0.06], [0.05, 0.028], [0.075, 0.042], [0.095, 0.02], [0.125, 0.036], [0.15, 0.018], [0.18, 0.038], [0.2, 0.019], [0.232, 0.024], [0.245, 0.062], [0.256, 0.058], [0.262, 0.031], [0.29, 0.034]],
]
// An earthen jug from the tavern shelf: the bare foot and the potter's thumb.
export function pitcherMarks(b, x, y, z, shape, w, h, color) {
  const R = rows(shape, w, h), phase = b.near.r() * 6, run = b.near.between(-0.9, 0.9)
  of(b, 'clay', () => coat(b, x, y, z, R, 0.001, (a) => h * 0.042 * (1 + 0.25 * sin(a * 3 + phase) + 0.12 * sin(a * 8)) * (1 - 0.8 * Math.exp(-(((a - run) / 0.1) ** 2))), 0xc4976e, { nu: 40, nv: 8, off: 0.003, from: -PI, to: PI }))
  of(b, 'glaze', () => b.ball(x + w * 0.079, y + h * 0.118, z, 0.01 * w, 0.022 * w, 0.028 * w, tone(color, 0.62)))
  b.near.tell('The glaze stops short of the foot and has run in one place.')
  if (b.near.some(0.4)) {
    of(b, 'glaze', () => line(b, x, y, z, R, (t) => [t * TAU, h * 0.128 + h * 0.005 * sin(t * TAU * 9 + phase)], 0.0017, 0xd7b468, 40, 'base', 0.0002))
    b.near.tell('A wavy line of pale slip goes round the shoulder.')
  }
}

// A drinking cup: beaten pewter or earthen, with what has happened to it.
export function cupMarks(b, x, y, z, shape, color, metal) {
  const R = wall(shape)
  if (metal) {
    of(b, 'metal', () => { for (const h of [0.044, 0.049, 0.106]) line(b, x, y, z, R, (t) => [t * TAU, h], 0.0008, tone(color, 0.7), 60, 'base', 0) })
    if (b.near.some(0.5)) {
      of(b, 'plain', () => etch(b, x, y, z, R, b.near.between(-0.5, 0.5), 0.078, merchant(b.near.r), 0.026, 0.0006, tone(color, 0.45)))
      b.near.tell('A house mark is scratched on the side, against thieves.')
    }
    if (b.near.some(0.5)) {
      const a = b.near.between(-0.7, 0.7)
      b.ball(...at(x, y, z, R, a, 0.066, -0.0022), 0.02, 0.016, 0.005, tone(color, 0.6), [0, a, 0.5], 8, 'metal')
      b.near.tell('It has a dent in its side.')
    }
  } else {
    if (b.near.some(0.55)) {
      strap(b, x, y, z, b.near.some(0.5) ? 1 : -1, [[R(0.128) - 0.003, 0.128], [0.092, 0.138], [0.09, 0.05], [R(0.044) - 0.003, 0.044]], 0.009, 0.0048, color, 'glaze', { n: 12, m: 8 })
      b.near.tell('A small loop handle is pressed on at one side.')
    }
    of(b, 'glaze', () => line(b, x, y, z, R, (t) => [t * TAU, 0.092], 0.0012, 0xd7b468, 56, 'base', 0))
    if (b.near.some(0.4)) {
      const a = b.near.between(-0.6, 0.6)
      of(b, 'clay', () => coat(b, x, y, z, () => 0.056, (w) => 0.162 - 0.009 * max(0, 1 - ((w - a) / 0.16) ** 2), 0.1628, 0xc79a74, { nu: 14, nv: 2, off: 0.001, from: a - 0.16, to: a + 0.16 }))
      b.near.tell('A chip in the lip shows the clay under the glaze.')
    }
  }
}

// A bowl of wood or clay.
export function bowlMarks(b, x, y, z, shape, color, s) {
  const R = rows(shape, s, s)
  for (const h of [0.2, 0.235, 0.4]) line(b, x, y, z, R, (t) => [t * TAU, h * s], 0.0007, tone(color, 0.6), 64, 'base', 0)
  if (b.near.some(0.3)) {
    // A crack drawn together with wire.
    const a = b.near.between(-0.5, 0.5)
    line(b, x, y, z, R, (t) => [a + 0.05 * sin(t * 17) * t, (0.585 - 0.33 * t) * s], 0.0009, 0x1e130c, 16)
    of(b, 'iron', () => {
      for (const h of [0.54, 0.45, 0.35]) line(b, x, y, z, R, (t) => [a + (t - 0.5) * 0.2, h * s], 0.0012, 0x6c6660, 5, 'base', 0.0012)
    })
    b.near.tell('A crack down the side has been stitched with wire.')
  } else if (b.near.some(0.4)) {
    of(b, 'plain', () => etch(b, x, y, z, R, b.near.between(-0.4, 0.4), 0.33 * s, merchant(b.near.r), 0.22 * s, 0.0007, tone(color, 0.4)))
    b.near.tell('The owner’s mark is cut into the side.')
  }
}

// The candle in a stick: tallow that has run, and what has dropped from it.
export function tallow(b, x, foot, z, tall, r, pan) {
  const color = 0xffdb91, top = foot + tall, phase = b.near.r() * 6
  of(b, 'wax', () => {
    const runs = 2 + floor(b.near.r() * 4)
    for (let i = 0; i < runs; i++) {
      const a = phase + i * 2.3 + b.near.between(-0.3, 0.3), long = tall * b.near.between(0.18, 0.75)
      tube(b, path(8, (t) => [x + sin(a + t * 0.2) * (r + 0.0006), top - 0.002 - long * t, z + cos(a + t * 0.2) * (r + 0.0006)]), (v) => 0.0022 + 0.0016 * max(0, v - 0.7) * 3 - 0.0012 * (v > 0.96 ? 1 : 0), tone(color, 1.05), 'base', 5)
    }
    for (let i = 0; i < 12; i++) b.ball(x + sin(i * TAU / 12) * (r - 0.003), top, z + cos(i * TAU / 12) * (r - 0.003), 0.008, 0.004 + 0.004 * b.near.r(), 0.008, tone(color, 1.04))
    if (pan !== undefined) for (let i = 0; i < 9; i++) {
      const a = b.near.r() * TAU, d = b.near.between(r + 0.004, r + 0.03)
      b.ball(x + sin(a) * d, pan + 0.001, z + cos(a) * d, 0.006 + 0.012 * b.near.r(), 0.003, 0.006 + 0.01 * b.near.r(), tone(color, 1.02), [0, a, 0])
    }
  })
  b.near.tell('The tallow has run down one side and set in drips.')
}
// Marks on a brass stick.
export function stickMarks(b, x, y, z, R, h, color) {
  of(b, 'plain', () => {
    for (const k of [0.3, 0.7]) line(b, x, y, z, R, (t) => [t * TAU, h * k], 0.0006, tone(color, 0.55), 56, 'base', 0)
  })
}

// A parcel of paper `w` by `d` and `depth` high, standing on y = 0, seen
// closely: the quires with soft corners, coarse paper folded over both ends,
// and twine round all.
export function wrappedPaper(b, w, d, depth, { wrap = 0x9a7a55, covered = false } = {}) {
  const cut = depth / 5, white = 0xd9cdb0
  of(b, 'paper', () => {
    for (let k = 0; k < 5; k++) soft(b, b.near.between(-0.004, 0.004), (k + 0.5) * cut, b.near.between(-0.004, 0.004), w - b.near.between(0, 0.012), cut * 0.98, d, tone(white, b.near.between(0.86, 1.06)), 'base', { e1: 0.45, e2: 0.14, n: 9, m: 2 })
  })
  const front = d / 2 + 0.0035, top = depth + 0.0016
  of(b, 'paper', () => {
    for (const s of [-1, 1]) {
      const out = s * (w / 2 + 0.0035), inner = s * w * 0.3, dim = tone(wrap, s < 0 ? 0.92 : 1.04)
      // Over the top and down the end, with soft corners.
      const run = [[inner, top], [out - s * 0.012, top], [out - s * 0.003, top - 0.003], [out, top - 0.012], [out, 0.002]]
      for (let i = 1; i < run.length; i++) b.face([run[i - 1][0], run[i - 1][1], -front], [run[i - 1][0], run[i - 1][1], front], [run[i][0], run[i][1], front], [run[i][0], run[i][1], -front], tone(dim, 1 - 0.03 * i), 'base')
      // Down over the front, with the end turned in to a point upon it.
      const X = out - s * 0.0005, Z = front + 0.0006, tip = s * (w / 2 - min(0.055, w * 0.13))
      b.face([inner, 0.002, Z], [X, 0.002, Z], [X, top - 0.004, Z], [inner, top, Z], tone(dim, 0.9), 'base')
      b.face([X, 0.004, Z + 0.0012], [X, top - 0.006, Z + 0.0012], [tip, depth * 0.54, Z + 0.002], [tip, depth * 0.46, Z + 0.002], tone(dim, 1.08), 'base')
    }
  })
  of(b, 'cord', () => {
    const hemp = 0x7d5f38, Z = front + 0.0035, Y = top + 0.0018, X = w / 2 + 0.006
    // Once each way, lying close over the corners.
    tube(b, [[0, 0.002, Z], [0, Y - 0.008, Z], [0, Y, Z - 0.008], [0, Y, -Z + 0.008], [0, Y - 0.008, -Z]], 0.0022, hemp, 'base', 5)
    tube(b, [[-X, 0.002, 0.01], [-X, Y - 0.008, 0.01], [-X + 0.008, Y, 0.01], [X - 0.008, Y, 0.01], [X, Y - 0.008, 0.01], [X, 0.002, 0.01]], 0.0022, hemp, 'base', 5)
    for (const s of [-1, 1]) {
      tube(b, path(16, (t) => [s * 0.026 * sin(t * PI), Y + 0.002 + 0.008 * sin(t * PI), 0.01 + 0.013 * sin(t * TAU) * s]), 0.0021, hemp, 'base', 5)
      tube(b, [[0, Y + 0.002, 0.01], [s * 0.014, Y + 0.0015, 0.035], [s * 0.022, Y, 0.052]], 0.0018, hemp, 'base', 4)
    }
  })
  b.near.tell('The quires are wrapped at both ends in coarse paper and tied with twine.')
  if (!covered && b.near.some(0.45)) {
    const lines = merchant(b.near.r)
    of(b, 'plain', () => {
      for (const seg of lines) for (let i = 1; i < seg.length; i++) b.rod([w * 0.17 + seg[i - 1][0] * 0.05, depth * 0.5 - seg[i - 1][1] * min(0.06, depth * 0.7), d / 2 + 0.002], [w * 0.17 + seg[i][0] * 0.05, depth * 0.5 - seg[i][1] * min(0.06, depth * 0.7), d / 2 + 0.002], 0.0014, 0x3a2a20, 4)
    })
    b.near.tell('A merchant’s mark is brushed on the front of the bundle.')
  }
}

// A draft on a table: a blot, a line struck out, a corner turned.
export function draftMarks(b, y) {
  of(b, 'plain', () => {
    const x = b.near.between(-0.11, 0.08), z = b.near.between(0.05, 0.18)
    b.ball(x, y, z, 0.016, 0.0006, 0.012, 0x241a16, [0, 0.6, 0])
    for (let i = 0; i < 7; i++) b.ball(x + b.near.between(-0.02, 0.02), y, z + b.near.between(-0.018, 0.018), 0.0035, 0.0005, 0.003, 0x241a16)
    b.near.tell('There is a blot on the sheet, with small spatters round it.')
    if (b.near.some(0.6)) {
      const Z = b.near.between(-0.14, 0)
      b.rod([-0.11, y, Z], [0.06, y, Z + 0.004], 0.0008, 0x241a16, 4)
      b.rod([-0.108, y, Z + 0.004], [0.058, y, Z], 0.0007, 0x241a16, 4)
    }
  })
}
