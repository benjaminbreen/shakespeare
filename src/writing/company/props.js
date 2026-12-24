// Things held in the hand on the rehearsal stage. A thing's origin is where it
// sits in the closed hand, +Y is up as it is naturally held and +Z faces away
// from the holder. `way` tells the stage how to turn it: 'face' to be read,
// 'upright' whatever the hand does, 'hang' from the grip, 'hand' with the fist.
import * as T from 'three'
import { rng } from '../../motion.js'
import { Batch, tau } from '../../players/geometry.js'
import { sheet } from '../../players/sculpt.js'
import { build, cord, drawn, felt, fringe, hoop, orb, poly, pour, stamp, turn } from './furniture.js'

export { disposeProps, furniture, makeFurniture } from './furniture.js'

const { sin, cos, abs, min, max, PI } = Math
const gilt = 0xc69a45,
  silver = 0xc9c5ba,
  pewter = 0x8d8a82,
  iron = 0x4a4441,
  madder = 0x93291f,
  russet = 0x8a4526,
  linen = 0xe6dcc2,
  wax = 0x9e1f18

// Quill lines that stay scribble at any distance.
function hand(g, R, x, y, width, size) {
  let u = x
  g.lineWidth = size * 0.17
  while (u < x + width) {
    const word = Math.min(x + width - u, size * (0.8 + R() * 2.6))
    g.beginPath()
    g.moveTo(u, y)
    for (let at = u; at < u + word; at += size * 0.34) {
      const tall = R() > 0.78 ? size * (R() > 0.5 ? 1.15 : -0.8) : size * 0.45
      g.quadraticCurveTo(at + size * 0.05, y - tall, at + size * 0.2, y - tall * 0.3)
      g.quadraticCurveTo(at + size * 0.2, y + size * 0.1, at + size * 0.34, y)
    }
    g.stroke()
    u += word + size * 0.55
  }
}
function page(key, width, height, ground, seed, draw) {
  return drawn(key, width, height, (g, w, h) => {
    const R = rng(seed)
    g.fillStyle = ground
    g.fillRect(0, 0, w, h)
    // Foxing.
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(140,95,45,${0.025 + R() * 0.05})`
      g.beginPath()
      g.arc(R() * w, R() * h, 1 + R() * R() * 14, 0, tau)
      g.fill()
    }
    g.strokeStyle = g.fillStyle = '#3f2a1c'
    g.lineCap = 'round'
    draw(g, R, w, h)
  })
}
const letterPage = () =>
  page('letter', 256, 360, '#ecdcb4', 1593, (g, R) => {
    hand(g, R, 40, 40, 90, 12)
    for (let i = 0; i < 17; i++) hand(g, R, i ? 26 : 56, 70 + i * 14.5, i === 16 ? 90 : i ? 204 : 174, 8)
    hand(g, R, 132, 326, 96, 10)
  })
const willPage = () =>
  page('will', 256, 468, '#d9c08a', 1594, (g, R) => {
    hand(g, R, 36, 46, 180, 18)
    for (let i = 0; i < 29; i++) hand(g, R, 22, 78 + i * 11.6, i % 9 === 8 ? 120 : 210, 7)
    hand(g, R, 130, 434, 90, 11)
  })
const bookPage = () =>
  page('book', 200, 264, '#e8d9b4', 1595, (g, R) => {
    g.fillRect(24, 24, 152, 2)
    for (let i = 0; i < 17; i++) hand(g, R, i % 6 ? 24 : 36, 46 + i * 12, i % 6 ? 150 : 138, 7)
  })

// A written surface whose face is turned to the holder (-Z). Its back, which
// the house sees, is a second plain sheet just behind.
function leafOf(group, material, columns, rows, point, back) {
  const b = new Batch()
  sheet(b, columns, rows, point, 0xffffff)
  b.finish(group, { base: material })
  const plain = new Batch()
  sheet(plain, columns, rows, (u, v) => {
    const [x, y, z, light = 1] = point(u, v)
    return [x, y, z + 0.0007, light]
  }, back, { reverse: true })
  pour(plain, group)
}
// One written sheet, creased where it was folded and curling at the corners.
function written(group, material, w, h, foot, back) {
  const point = (u, v) => {
    const s = 2 * u - 1
    const fold = (at, centre) => max(0, 1 - abs(at - centre) * 14)
    const crease = max(fold(v, 1 / 3), fold(v, 2 / 3), fold(u, 0.5) * 0.7)
    const z =
      -0.012 * s * s -
      0.007 * sin(v * 3 * PI) +
      0.004 * crease -
      0.018 * max(0, v - 0.78) ** 2 * 12 -
      0.014 * (s > 0 ? s : 0) ** 4 * (1 - v)
    return [
      (0.5 - u) * w * (1 - 0.012 * sin(v * 9)),
      foot + v * h + 0.003 * sin(u * 7) * (v - 0.5),
      z,
      1 - 0.16 * crease + 0.05 * sin(v * 3 * PI),
    ]
  }
  leafOf(group, material, 16, 24, point, back)
}
// A disc of wax, or the half of one that is left when a seal is broken.
function seal(b, x, y, z, r, from = 0, sweep = tau) {
  const n = 14
  for (const side of [-1, 1]) {
    const rim = []
    for (let i = 0; i <= n; i++) {
      const a = from + (sweep * i) / n
      const k = r * (1 + 0.09 * sin(5 * a + side))
      rim.push([x + k * cos(a), y + k * sin(a), z + side * 0.0022])
    }
    for (let i = 0; i < n; i++) {
      const face = [[x, y, z + side * 0.0026], rim[i], rim[i + 1]]
      poly(b, side > 0 ? face : face.reverse(), wax, 'leather')
      const edge = (p) => [p[0], p[1], z]
      poly(b, [rim[i], edge(rim[i]), edge(rim[i + 1]), rim[i + 1]], 0x74130f, 'leather')
    }
  }
}

function letter(b, group) {
  written(group, letterPage(), 0.2, 0.28, -0.045, 0xdcc795)
  seal(b, -0.002, -0.036, -0.004, 0.019, PI * 0.52, PI * 0.98)
  seal(b, 0.0035, -0.038, -0.004, 0.019, -PI * 0.48, PI * 0.97)
}
function will(b, group) {
  written(group, willPage(), 0.23, 0.42, -0.1, 0xc4a771)
  // The seal hangs on a tag threaded through the folded foot.
  for (const [dx, c] of [[-0.008, 0xd2b67e], [0.008, 0xbd9f68]])
    poly(b, [[dx - 0.008, -0.075, 0.004], [dx + 0.008, -0.075, 0.004], [dx * 0.4 + 0.007, -0.165, 0.002], [dx * 0.4 - 0.007, -0.165, 0.002]], c)
  seal(b, 0, -0.18, 0.001, 0.029)
  hoop(b, 0, -0.18, 0.0045, 0.015, 0.0022, 0x6f100d, 'leather', null, 16, 5)
  hoop(b, 0, -0.18, -0.0025, 0.015, 0.0022, 0x6f100d, 'leather', null, 16, 5)
}
function book(b, group) {
  const paper = bookPage()
  const height = 0.2,
    foot = -0.025,
    width = 0.145
  // The pages rise out of the gutter and fall away to the fore-edge.
  const curve = (t) => -0.004 - 0.2 * width * t - 0.016 * sin(PI * min(1, t * 1.35)) * (1 - t * 0.5)
  for (const side of [1, -1]) {
    // u runs from the holder's left, which is +X, to their right.
    const point = (u, v) => {
      const t = side > 0 ? 1 - u : u
      return [side * t * width, foot + v * height, curve(t), 0.72 + 0.28 * min(1, t * 5)]
    }
    const face = new Batch()
    sheet(face, 12, 4, point, 0xffffff)
    face.finish(group, { base: paper })
    // The thickness of the leaves at head, foot and fore-edge.
    for (const v of [0, 1])
      sheet(b, 12, 1, (u, k) => {
        const [x, y, z] = point(u, v)
        const t = abs(x) / width
        return [x, y, z + k * (0.006 + 0.008 * t), 0.8 + 0.2 * k]
      }, 0xd8c493)
    const z = curve(1)
    poly(b, [[side * width, foot, z], [side * width, foot + height, z], [side * width, foot + height, z + 0.014], [side * width, foot, z + 0.014]], 0xc9b27e)
    // The calf board behind, ruled in blind.
    const inner = [0, 0.012],
      outer = [side * (width + 0.009), curve(1) + 0.017]
    const at = (t, y, o = 0) => [inner[0] + (outer[0] - inner[0]) * t, y, inner[1] + (outer[1] - inner[1]) * t + o]
    const lo = foot - 0.008,
      hi = foot + height + 0.008
    for (const o of [0, 0.006]) {
      const face = [at(0, lo, o), at(1, lo, o), at(1, hi, o), at(0, hi, o)]
      poly(b, side > 0 === o > 0 ? face : face.reverse(), 0x633420, 'leather')
    }
    poly(b, [at(1, lo), at(1, hi), at(1, hi, 0.006), at(1, lo, 0.006)], 0x633420, 'leather')
    poly(b, [at(0, hi), at(1, hi), at(1, hi, 0.006), at(0, hi, 0.006)], 0x71402a, 'leather')
    poly(b, [at(0, lo), at(1, lo), at(1, lo, 0.006), at(0, lo, 0.006)], 0x4e2818, 'leather')
    const rule = [at(0.1, lo + 0.016, 0.007), at(0.88, lo + 0.016, 0.007), at(0.88, hi - 0.016, 0.007), at(0.1, hi - 0.016, 0.007)]
    cord(b, [...rule, rule[0]], 0.0017, 0xa9783a, 'leather', 4)
  }
  cord(b, [[0, foot - 0.008, 0.014], [0, foot + height + 0.008, 0.014]], 0.009, 0x572c1b, 'leather', 8)
}

function purse(b) {
  const leather = 0x8a4a2c
  const profile = [
    [-0.14, 0.001], [-0.139, 0.024], [-0.131, 0.039], [-0.116, 0.046], [-0.098, 0.043],
    [-0.078, 0.028], [-0.064, 0.016], [-0.056, 0.0135], [-0.048, 0.02], [-0.04, 0.027], [-0.037, 0.022, 0.4],
  ]
  turn(b, 0, 0, 0, profile, leather, {
    skin: 'leather',
    n: 32,
    deform: (p, a, j) => {
      const pleat = sin(a * 9) * [0, 0.02, 0.05, 0.06, 0.1, 0.19, 0.24, 0.22, 0.2, 0.22, 0.2][j]
      p[0] *= 1 + pleat
      p[2] *= 0.72 * (1 + pleat)
      p[1] += j > 8 ? 0.003 * sin(a * 9 + 1) : 0
      p[3] *= 1 + pleat * 1.3
      return p
    },
  })
  hoop(b, 0, -0.058, 0, 0.0145, 0.0028, 0xc9a35c, 'base', [PI / 2, 0, 0], 16, 5)
  for (const s of [-1, 1]) {
    cord(b, [[s * 0.012, -0.058, 0.008], [s * 0.015, -0.034, 0.004], [s * 0.006, -0.006, 0], [0, 0.004, 0]], 0.0022, 0xc9a35c)
    // Loose ends with a tassel.
    cord(b, [[s * 0.004, -0.058, 0.012], [s * 0.014, -0.075, 0.032], [s * 0.02, -0.093, 0.037]], 0.002, 0xc9a35c)
    turn(b, s * 0.02, -0.116, 0.037, [[0, 0.008, 0.7], [0.018, 0.005], [0.026, 0.005, 1.15], [0.031, 0]], madder, { skin: 'base', n: 8 })
  }
}

function coin(b) {
  const n = 24,
    r = 0.0155,
    y = 0.011
  for (const side of [-1, 1]) {
    const ring = (k, z) => {
      const out = []
      for (let i = 0; i < n; i++) {
        // Hand-struck money is never quite round.
        const a = (i / n) * tau,
          rr = r * k * (1 + 0.025 * sin(a * 3))
        out.push([rr * cos(a), y + rr * sin(a), side * z])
      }
      return out
    }
    const outer = ring(1, 0.0016),
      lip = ring(0.82, 0.0016),
      field = ring(0.76, 0.0009),
      edge = ring(1, 0)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const quad = (a, c, color) => {
        const p = [a[i], a[j], c[j], c[i]]
        poly(b, side > 0 ? p : p.reverse(), color, 'metal')
      }
      quad(edge, outer, 0xaaa69b)
      quad(outer, lip, 0xe2dfd3)
      quad(lip, field, 0x77736a)
      const t = [[0, y, side * 0.0009], field[i], field[j]]
      poly(b, side > 0 ? t : t.reverse(), silver, 'metal')
      // The beaded circle where the legend runs.
      if (i % 2) orb(b, lip[i][0] * 0.93, y + (lip[i][1] - y) * 0.93, side * 0.0016, 0.0011, 0.0011, 0.0008, 0xe8e5da, 'metal', 4)
    }
    // A long cross, and over it the quartered shield of arms.
    const z = side * 0.0012
    b.box(0, y, z, 0.0011, 0.023, 0.0005, 0xdedbd0, null, 'metal')
    b.box(0, y, z, 0.023, 0.0011, 0.0005, 0xdedbd0, null, 'metal')
    const f = side * 0.0018
    const rim = [[-0.0052, 0.0058], [0.0052, 0.0058], [0.0052, -0.001], [0.0032, -0.0048], [0, -0.0068], [-0.0032, -0.0048], [-0.0052, -0.001]]
    const at = rim.map(([px, py]) => [px, y + py, f])
    poly(b, side > 0 ? [...at].reverse() : at, 0xbdb9ae, 'metal')
    for (const [px, py] of [[-0.0024, 0.0028], [0.0024, -0.0018]])
      b.box(px, y + py, side * 0.0019, 0.0036, 0.0034, 0.0003, 0xa39f95, null, 'metal')
  }
}

function cup(b) {
  const metal = { skin: 'metal', n: 28 }
  turn(b, 0, -0.052, 0, [
    [0, 0.001], [0, 0.033], [0, 0.033], [0.005, 0.034, 1.2], [0.01, 0.027, 0.65], [0.017, 0.024],
    [0.026, 0.028], [0.05, 0.031], [0.078, 0.034], [0.096, 0.038], [0.101, 0.041, 1.25], [0.102, 0.037],
    [0.102, 0.037], [0.078, 0.031, 0.55], [0.04, 0.028, 0.35], [0.028, 0.001, 0.25],
  ], pewter, metal)
  for (const [y, r] of [[-0.001, 0.0305], [0.03, 0.035], [-0.035, 0.025]])
    hoop(b, 0, y, 0, r, 0.0016, 0xb0ada3, 'metal', [PI / 2, 0, 0], 28, 5)
  turn(b, 0, -0.052, 0, [[0.083, 0.0325], [0.083, 0.001]], 0x5d1018, { skin: 'leather', n: 20 })
}

// A flame: a slim glowing drop, pale at the heart and orange above.
// The mesh sits at the wick, so that a flicker can scale it about its foot.
function flame(group, x, y, z, s) {
  const b = new Batch()
  const profile = [[0, 0.001], [0.004, 0.0062], [0.011, 0.0072], [0.02, 0.0052], [0.03, 0.0024], [0.038, 0]]
  const hues = [0xff9a3c, 0xffc45a, 0xffe9a0, 0xffd46a, 0xff9d34, 0xff7a1e]
  for (let j = 1; j < profile.length; j++)
    sheet(b, 10, 1, (u, v) => {
      const [h, r] = profile[j - 1 + v]
      return [r * s * sin(u * tau), h * s, r * s * cos(u * tau)]
    }, hues[j], { wrap: true, material: 'glow' })
  pour(b, group, 'flame')
  group.children.at(-1).position.set(x, y, z)
}
function candle(b, group) {
  const brass = 0xb58a3e
  turn(b, 0, -0.058, 0, [
    [0, 0.001], [0, 0.047], [0, 0.047], [0.006, 0.05, 1.2], [0.011, 0.044, 0.7], [0.008, 0.026, 0.6],
    [0.016, 0.014], [0.025, 0.01, 0.8], [0.05, 0.0095], [0.058, 0.015, 1.2], [0.066, 0.0095, 0.8],
    [0.085, 0.009], [0.09, 0.033, 0.7], [0.096, 0.036, 1.2], [0.095, 0.014, 0.7], [0.116, 0.0135], [0.118, 0.016, 1.2], [0.118, 0.001, 0.4],
  ], brass, { skin: 'metal', n: 20 })
  turn(b, 0, 0.055, 0, [[0, 0.0105], [0.07, 0.01], [0.082, 0.0105, 1.1], [0.086, 0.008, 1.1], [0.083, 0.001, 0.85]], 0xe9d6a2, { skin: 'leather', n: 14 })
  // Tallow runs down one side.
  for (const [a, l] of [[0.4, 0.03], [2.5, 0.016], [4.4, 0.022]]) {
    cord(b, [[0.0105 * sin(a), 0.139, 0.0105 * cos(a)], [0.0108 * sin(a), 0.139 - l, 0.0108 * cos(a), 0.0028]], 0.0018, 0xf0e0b0, 'leather')
  }
  cord(b, [[0, 0.137, 0], [0.0008, 0.146, 0], [0.0022, 0.151, 0]], 0.0008, 0x241a14)
  flame(group, 0.001, 0.146, 0, 1.15)
}

function lantern(b, group) {
  const sides = 8,
    R = 0.066
  const flat = { skin: 'metal', n: 24 }
  hoop(b, 0, -0.018, 0, 0.021, 0.0042, iron)
  hoop(b, 0, -0.043, 0, 0.008, 0.0035, iron, 'metal', [0, PI / 2, 0], 12, 5)
  turn(b, 0, 0, 0, [[-0.122, 0.081, 0.6], [-0.118, 0.084, 1.3], [-0.11, 0.074], [-0.085, 0.046], [-0.066, 0.02], [-0.062, 0.014, 0.6], [-0.058, 0.019, 1.2], [-0.049, 0.008], [-0.046, 0]], iron, flat)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau
    orb(b, 0.056 * sin(a), -0.093, 0.056 * cos(a), 0.011, 0.014, 0.011, 0x0d0a08, 'base', 6)
  }
  for (const [y, h] of [[-0.128, 0.014], [-0.198, 0.008], [-0.27, 0.014]])
    turn(b, 0, y, 0, [[-h / 2, R], [-h / 2, R + 0.007], [h / 2, R + 0.007, 1.3], [h / 2, R]], iron, flat)
  for (let i = 0; i < sides; i++) {
    const a = ((i + 0.5) / sides) * tau
    cord(b, [[(R + 0.004) * sin(a), -0.122, (R + 0.004) * cos(a)], [(R + 0.004) * sin(a), -0.274, (R + 0.004) * cos(a)]], 0.0045, iron, 'metal')
  }
  turn(b, 0, -0.3, 0, [[0, 0.001], [0, 0.07], [0, 0.07], [0.008, 0.079, 1.3], [0.014, 0.07, 0.7], [0.024, 0.074], [0.026, 0.001]], iron, flat)
  // The horn: glowing, brightest about the candle and browner at the edges.
  const glow = new Batch()
  for (let i = 0; i < sides; i++) {
    const a0 = ((i - 0.5) / sides) * tau,
      a1 = ((i + 0.5) / sides) * tau
    sheet(glow, 4, 8, (u, v) => {
      const p = [R * sin(a0), R * cos(a0)],
        q = [R * sin(a1), R * cos(a1)]
      const heat = max(0, 1 - ((v - 0.4) * 1.9) ** 2) * (1 - 0.6 * abs(u - 0.5))
      return [p[0] + (q[0] - p[0]) * u, -0.27 + 0.142 * v, p[1] + (q[1] - p[1]) * u, 0.42 + 0.66 * heat + 0.05 * sin(i * 4 + u * 9)]
    }, 0xffb24a, { material: 'glow' })
  }
  pour(glow, group, 'flame')
}

function dagger(b) {
  const steel = 0xbdbcb6
  // Wire-bound grip between a wheel pommel and curved quillons.
  turn(b, 0, 0, 0, [[-0.048, 0.012], [-0.02, 0.0145], [0.02, 0.0135], [0.046, 0.0115]], 0x4a2416, { skin: 'leather', n: 12 })
  for (let i = 0; i < 11; i++)
    hoop(b, 0, -0.042 + i * 0.0084, 0, 0.0138 - abs(i - 4) * 0.00025, 0.0013, i % 2 ? 0x6b3a20 : 0xa58446, 'leather', [PI / 2 + 0.1, 0, 0], 12, 4)
  turn(b, 0, 0, 0, [[-0.082, 0], [-0.078, 0.008], [-0.072, 0.007], [-0.069, 0.018, 1.2], [-0.059, 0.021], [-0.052, 0.012, 0.7], [-0.046, 0.014]], gilt, { skin: 'metal', n: 14, depth: 0.7 })
  cord(b, [[-0.058, 0.07, 0, 0.004], [-0.04, 0.056, 0, 0.0065], [-0.015, 0.052, 0, 0.0085], [0.015, 0.052, 0, 0.0085], [0.04, 0.056, 0, 0.0065], [0.058, 0.07, 0, 0.004]], 0.007, 0x8d8981, 'metal', 8)
  for (const x of [-0.058, 0.058]) orb(b, x, 0.072, 0, 0.012, 0.012, 0.012, gilt, 'metal', 8)
  // A blade of diamond section.
  const rows = [[0.056, 0.017], [0.12, 0.0145], [0.22, 0.0115], [0.29, 0.0075]]
  const point = [0, 0.338, 0]
  const at = (y, w) => [[-w, y, 0], [0, y, w * 0.34], [w, y, 0], [0, y, -w * 0.34]]
  const shade = [steel, 0xd8d7d0, 0x8c8b86, 0xa9a8a2]
  for (let j = 0; j < rows.length; j++) {
    const low = at(...rows[j])
    const high = j + 1 < rows.length ? at(...rows[j + 1]) : null
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4
      poly(b, high ? [low[i], low[k], high[k], high[i]] : [low[i], low[k], point], shade[i], 'metal')
    }
  }
}

const worn = 0.1
function crown(b) {
  const R = worn,
    n = 64
  const points = 8
  const rise = (a) => {
    // Tall fleurs alternate with low points.
    const t = (a / tau) * points
    const k = Math.round(t),
      off = abs(t - k) * 2
    const tall = k % 2 ? 0.026 : 0.05
    return 0.03 + tall * max(0, 1 - off * 1.35) ** 1.3
  }
  const at = (a, y, r) => [r * sin(a), y, R - r * cos(a)]
  sheet(b, n, 1, (u, v) => {
    const a = -u * tau
    const y = v ? rise(a) : -0.012
    return [...at(a, y, R + v * (rise(a) - 0.03) * 0.25), v ? 1.15 : 0.85]
  }, gilt, { wrap: true, material: 'metal' })
  for (const y of [-0.01, 0.022])
    hoop(b, 0, y, R, R + 0.0015, 0.0038, 0xe0b45a, 'metal', [PI / 2, 0, 0], 40, 6)
  for (let i = 0; i < points; i++) {
    const a = (i / points) * tau
    const tall = i % 2 ? 0.026 : 0.05
    const p = at(a, 0.031 + tall, R + tall * 0.25)
    orb(b, ...p, 0.013, 0.013, 0.013, i % 2 ? 0xe9ddc0 : 0xf0c768, 'metal', 8)
    if (!(i % 2)) {
      for (const s of [-1, 1]) orb(b, ...at(a + s * 0.1, 0.05, R + 0.006), 0.014, 0.012, 0.009, 0xe0b45a, 'metal', 6)
    }
    // Glass stones set round the band.
    orb(b, ...at(a, 0.006, R + 0.004), 0.018, 0.022, 0.011, [wax, 0x1f4a39, wax, 0x22385a][i % 4], 'leather', 8)
    orb(b, ...at(a + PI / points, 0.006, R + 0.003), 0.008, 0.008, 0.006, 0xe9ddc0, 'metal', 6)
  }
}

// A cloak folded over the forearm, which lies across the body along X.
function coat(b) {
  const layer = (long, short, width, gap, color, shift) =>
    sheet(b, 26, 20, (u, v) => {
      const x = (v - 0.5) * width
      // u runs from the back hem over the arm to the front hem.
      const s = u * (short + long) - short
      const front = s > 0
      const down = max(0, abs(s) - 0.05)
      const over = min(1, abs(s) / 0.05)
      const hang = down / (front ? long : short)
      const wave = sin(v * 5 * tau + shift + 1.3 * sin(hang * 4))
      const z = (front ? 1 : -1) * (sin(over * PI / 2) * (0.043 + gap) + hang * 0.025 + wave * 0.02 * min(1, hang * 2.2))
      const y = 0.035 + gap - (1 - cos(over * PI / 2)) * 0.04 - down - 0.018 * hang ** 6 * sin(v * 7 + shift)
      return [
        x * (0.8 + 0.3 * hang) + 0.012 * sin(hang * 6 + v * 9),
        y,
        z,
        0.86 + 0.26 * wave * min(1, hang * 2) - (front ? 0 : 0.1),
      ]
    }, color)
  layer(0.42, 0.3, 0.26, 0, russet, 0.4)
  layer(0.31, 0.24, 0.23, 0.012, 0x9a5230, 2.1)
  // A dark velvet guard along both hems of the outer cloth.
  for (const [end, sign] of [[0.42, 1], [0.3, -1]]) {
    const pts = []
    for (let i = 0; i <= 20; i++) {
      const v = i / 20,
        wave = sin(v * 5 * tau + 0.4 + 1.3 * sin(4))
      pts.push([
        (v - 0.5) * 0.26 * 1.1 + 0.012 * sin(6 + v * 9),
        0.035 - 0.04 - (end - 0.05) - 0.018 * sin(v * 7 + 0.4) + 0.018,
        sign * (0.043 + ((end - 0.05) / end) * 0.025 + wave * 0.02 + 0.003),
      ])
    }
    cord(b, pts, 0.007, 0x3d1d14, 'leather', 5)
  }
}

// The same coat on somebody's back: a short cloak of the 1590s, open before, so
// that the arms are free. The origin is at the root of the neck, +Z forward.
function cloak(b) {
  const at = (lift) => (u, v) => {
    // Round from the left breast, behind, to the right breast.
    const a = (u - 0.5) * 2 * 2.02, over = min(1, v / 0.26), down = max(0, (v - 0.26) / 0.74)
    const s = sin(over * PI / 2), fold = sin(a * 6.5 + 0.7 * sin(a * 2)) * min(1, down * 1.6)
    const wide = 0.085 + 0.148 * s + 0.085 * down + 0.014 * fold + lift
    const deep = 0.075 + 0.075 * s + 0.115 * down + 0.02 * fold + lift
    return [
      wide * sin(a),
      0.012 - 0.075 * (1 - cos(over * PI / 2)) - 0.56 * down - 0.02 * down * abs(sin(a / 2)),
      -deep * cos(a) - 0.012,
      0.9 + 0.17 * fold,
    ]
  }
  const skin = at(0), band = (from, to, color, lift) => {
    const p = at(lift)
    sheet(b, 48, 2, (u, v) => p(u, from + (to - from) * v), color)
  }
  sheet(b, 56, 20, skin, russet)
  band(0.93, 1, 0x3d1d14, 0.004)
  band(0.84, 0.865, 0x3d1d14, 0.004)
  // A falling collar, and the lace that ties it across.
  sheet(b, 32, 4, (u, v) => {
    const a = (u - 0.5) * 2 * 1.75, r = 0.082 + 0.052 * v
    return [r * 1.08 * sin(a), 0.03 - 0.042 * v * v, -r * cos(a) - 0.01, 1.05 - 0.1 * v]
  }, 0x4a241a)
  cord(b, [[-0.085, 0.004, 0.03], [-0.04, -0.03, 0.112], [0, -0.04, 0.125], [0.04, -0.03, 0.112], [0.085, 0.004, 0.03]], 0.0035, 0xc9a35c)
}

// Held by the near edge of its brim, the crown turned a little to the side.
function hat(b) {
  const g = new Batch()
  felt(g, 0x4a3426, 0x8a2a22, 0.125)
  // A small jewelled brooch and a feather on the band.
  orb(g, 0.06, 0.03, 0.062, 0.02, 0.02, 0.012, gilt, 'metal', 8)
  cord(g, [[0.064, 0.03, 0.064, 0.003], [0.078, 0.075, 0.062, 0.011], [0.072, 0.118, 0.042, 0.015], [0.05, 0.148, 0.008, 0.013], [0.022, 0.156, -0.032, 0.008], [0.002, 0.145, -0.062, 0.001]], 0.007, 0xcbb68c, 'base', 7)
  const m = new T.Matrix4().makeRotationY(1.22).multiply(new T.Matrix4().makeRotationX(PI / 2 - 0.12))
  m.setPosition(0, -0.12, 0)
  stamp(b, g, m)
}

function key(b) {
  const black = 0x5a534d
  hoop(b, 0, 0, 0, 0.021, 0.0047, black, 'metal', null, 24, 8)
  turn(b, 0, 0, 0, [[0.02, 0.009], [0.026, 0.0095, 1.2], [0.031, 0.005], [0.098, 0.0052], [0.101, 0.0085, 1.2], [0.108, 0.0055], [0.122, 0.0058], [0.124, 0.004], [0.128, 0]], black, { skin: 'metal', n: 10 })
  // The bit, cut with wards.
  for (const [x, y, w, h] of [[0.011, 0.114, 0.018, 0.022], [0.025, 0.121, 0.012, 0.008], [0.025, 0.107, 0.012, 0.008]])
    b.box(x, y, 0, w, h, 0.006, black, null, 'metal')
}

function spoon(b) {
  const bright = 0xd8d4c8
  // Fig-shaped bowl below, apostle above.
  const rows = [[-0.064, 0.003], [-0.062, 0.012], [-0.057, 0.019], [-0.048, 0.0225], [-0.038, 0.0212], [-0.028, 0.0152], [-0.019, 0.008], [-0.01, 0.0042]]
  for (const back of [0, 1])
    sheet(b, 14, rows.length - 1, (u, v, i, j) => {
      const [y, w] = rows[j]
      const s = 2 * u - 1
      return [s * w, y, -0.007 * (1 - s * s) * (w / 0.0225) * (back ? 1.35 : 0.7) - 0.001 * back, back ? 1 : 0.75 + 0.35 * u]
    }, bright, { material: 'metal' })
  cord(b, rows.map(([y, w]) => [-w, y, 0]).concat([...rows].reverse().map(([y, w]) => [w, y, 0])), 0.0013, bright, 'metal')
  cord(b, [[0, -0.02, -0.004, 0.0045], [0, -0.004, 0, 0.0036], [0, 0.04, 0, 0.0036], [0, 0.078, 0, 0.0044]], 0.004, bright, 'metal', 6)
  turn(b, 0, 0.076, 0, [[0, 0.004], [0.003, 0.0075, 1.2], [0.006, 0.0045, 0.7], [0.012, 0.0078], [0.021, 0.0055], [0.024, 0.003, 0.7]], gilt, { skin: 'metal', n: 10, depth: 0.7 })
  orb(b, 0, 0.104, 0, 0.009, 0.01, 0.009, gilt, 'metal', 8)
  hoop(b, 0, 0.108, -0.001, 0.0062, 0.0009, gilt, 'metal', [0.5, 0, 0], 14, 4)
}

function flower(b) {
  const green = 0x61724a
  const stem = [[0.002, -0.055, 0], [0, 0, 0], [-0.003, 0.07, 0.003], [0.003, 0.125, 0.008], [0.006, 0.142, 0.012]]
  cord(b, stem, 0.0022, green)
  // A frilled, clove-scented head, its petals pinked at the edge.
  const head = (x, y, z, r, tilt, color, lift, turnBy) => {
    const g = new Batch()
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * tau + turnBy
      const at = (k, da, h) => [r * k * sin(a + da), h, r * k * cos(a + da)]
      const edge = [at(0.82, -0.46, lift), at(1.02, -0.27, lift * 1.3), at(0.88, -0.1, lift), at(1.05, 0.08, lift * 1.2), at(0.9, 0.24, lift), at(1, 0.44, lift * 1.1)]
      for (let e = 1; e < edge.length; e++) {
        poly(g, [at(0.14, 0, 0), edge[e - 1], edge[e]], color)
      }
    }
    orb(g, 0, 0.001, 0, r * 0.5, r * 0.4, r * 0.5, 0x8d2447)
    stamp(b, g, new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt[0], 0, tilt[1])).setPosition(x, y, z))
  }
  head(0.008, 0.157, 0.015, 0.031, [0.95, -0.1], 0xc44a6c, 0.006, 0)
  head(0.008, 0.16, 0.017, 0.022, [0.95, -0.1], 0xdb7490, 0.008, 0.45)
  turn(b, 0.006, 0.138, 0.011, [[0, 0.0025], [0.004, 0.0062], [0.015, 0.0056], [0.019, 0.0075]], green, { skin: 'base', n: 8 })
  for (const [from, to] of [
    [[-0.002, 0.052, 0.002], [-0.034, 0.112, 0.012]],
    [[0, 0.083, 0.004], [0.036, 0.13, 0.002]],
  ]) {
    cord(b, [from, [from[0] + (to[0] - from[0]) * 0.55, from[1] + (to[1] - from[1]) * 0.4, to[2]], to], 0.0014, green)
    turn(b, to[0], to[1], to[2], [[-0.002, 0.0018], [0.004, 0.0058], [0.015, 0.005], [0.018, 0.0036]], 0x6f8252, { skin: 'base', n: 8 })
    turn(b, to[0], to[1], to[2], [[0.017, 0.0038], [0.028, 0.0024], [0.031, 0]], 0xb4486a, { skin: 'base', n: 8 })
  }
  for (const [y, x, l] of [[-0.01, -1, 0.06], [-0.006, 1, 0.05], [0.052, 1, 0.043], [0.085, -1, 0.033]]) {
    const tip = [x * l * 0.75, y + l * 0.7, 0.006],
      mid = [x * l * 0.45, y + l * 0.32, 0.004]
    poly(b, [[0, y, 0], [mid[0] + 0.004 * x, mid[1] - 0.005, mid[2]], tip, [mid[0] - 0.004 * x, mid[1] + 0.005, mid[2] + 0.002]], 0x72845c)
  }
}

function bread(b) {
  const r = 0.065
  const profile = [
    [-0.022, 0.001, 0.5], [-0.022, 0.72, 0.55], [-0.014, 0.93, 0.75], [0, 1, 0.95], [0.017, 0.95, 1.05],
    [0.031, 0.77, 1.12], [0.041, 0.52, 1.2], [0.047, 0.26, 1.22], [0.049, 0.001, 1.2],
  ].map(([h, k, l]) => [h, k * r, l])
  turn(b, 0, 0, 0, profile, 0xa9652c, {
    skin: 'base',
    n: 28,
    deform: (p, a, j) => {
      const lump = 1 + 0.035 * sin(3 * a + 1) + 0.02 * sin(7 * a + j)
      p[0] *= lump
      p[2] *= lump
      return p
    },
  })
  // Two cuts across the top, opened pale in the oven.
  for (const s of [-1, 1]) {
    const pts = []
    for (let i = 0; i <= 6; i++) {
      const z = (i / 3 - 1) * 0.038
      const x = s * 0.017 + z * 0.12
      const out = Math.hypot(x, z) / r
      const y = out < 0.52 ? 0.049 - 0.015 * out : 0.0412 - 0.04 * (out - 0.52)
      pts.push([x, y - 0.0008, z, 0.0008 + 0.0036 * sin((i / 6) * PI)])
    }
    cord(b, pts, 0.003, 0xe3b06a)
  }
}

// Four corners of a cloth tied over something round. The yard may guess.
function bundle(b) {
  const at = (u, v) => {
    const a = u * tau, k = v * v * (3 - 2 * v)
    const pull = sin(a * 7 + 0.5) * (1 - v) ** 2 * 0.35 + sin(a * 3 + 1.2) * 0.05
    const r = 0.014 + 0.088 * sin(min(1, v * 1.02) * PI * 0.94) ** 0.62 * (0.35 + 0.65 * k ** 0.4)
    return [cos(a) * r * (1 + pull), -0.012 - 0.205 * v, sin(a) * r * (0.92 + pull), 0.92 + 0.42 * pull]
  }
  sheet(b, 42, 18, at, 0x9a7f52, { wrap: true })
  orb(b, 0, -0.006, 0, 0.034, 0.026, 0.03, 0x8a7048)
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + 0.5, x = cos(a), z = sin(a)
    poly(b, [[0, -0.004, 0], [x * 0.03 - z * 0.022, 0.03, z * 0.03 + x * 0.022], [x * 0.062, 0.05 - 0.01 * (i % 2), z * 0.062], [x * 0.03 + z * 0.02, 0.018, z * 0.03 - x * 0.02]], i % 2 ? 0xa98d5e : 0x927748)
    poly(b, [[x * 0.03 + z * 0.02, 0.018, z * 0.03 - x * 0.02], [x * 0.062, 0.05 - 0.01 * (i % 2), z * 0.062], [x * 0.03 - z * 0.022, 0.03, z * 0.03 + x * 0.022], [0, -0.004, 0]], 0x7d653f)
  }
}

function napkin(b) {
  // Pinched at one corner, the rest falling in folds to three more.
  const point = (u, v) => {
    const s = 2 * u - 1
    const spread = 0.008 + 0.092 * v ** 0.75
    const wave = sin(s * PI * 3.2 + 0.6)
    const length = 0.24 - 0.085 * abs(s) ** 1.2 + 0.012 * cos(s * 8)
    return [
      s * spread * (1 - 0.1 * abs(wave)),
      0.006 - v * length,
      wave * 0.022 * min(1, v * 1.7) - 0.01 * s * s,
      0.9 + 0.17 * wave * min(1, v * 3),
    ]
  }
  const band = (from, to, color, lift = 0, rows = 1) =>
    sheet(b, 30, rows, (u, v) => {
      const p = point(u, from + (to - from) * v)
      p[2] += lift
      return p
    }, color, { reverse: true })
  band(0, 0.8, linen, 0, 12)
  band(0.8, 0.84, 0x2c2421)
  band(0.84, 0.88, linen)
  band(0.88, 0.95, linen)
  band(0.95, 1, madder)
  // Blackwork sprigs between the two lines.
  for (let i = 0; i < 15; i++) {
    const u = (i + 0.5) / 15
    for (const lift of [-0.0008, 0.0008]) {
      const p = [point(u, 0.885), point(u - 0.018, 0.912), point(u, 0.942), point(u + 0.018, 0.912)]
      poly(b, p.map(([x, y, z]) => [x, y, z + lift]), 0x2c2421)
    }
  }
  orb(b, 0, 0.002, 0, 0.022, 0.024, 0.018, linen)
}

function flask(b, group) {
  const body = [
    [-0.128, 0.001], [-0.127, 0.022], [-0.118, 0.038], [-0.1, 0.047], [-0.082, 0.047], [-0.064, 0.038],
    [-0.048, 0.021], [-0.035, 0.013], [0.02, 0.012], [0.032, 0.016], [0.04, 0.023], [0.042, 0.02],
  ]
  turn(b, 0, 0, 0, body, 0xbfd6c6, { skin: 'glass', n: 24 })
  turn(b, 0, 0, 0, [[-0.124, 0.001], [-0.122, 0.022], [-0.114, 0.035], [-0.098, 0.044], [-0.081, 0.044], [-0.074, 0.041], [-0.074, 0.001]], 0xdcb545, { skin: 'leather', n: 24 })
  // Lip, foot ring and the gleam that shows it is glass.
  hoop(b, 0, 0.042, 0, 0.021, 0.0022, 0xc4d8ca, 'metal', [PI / 2, 0, 0], 20, 5)
  hoop(b, 0, -0.035, 0, 0.0135, 0.0012, 0xa9c4b2, 'metal', [PI / 2, 0, 0], 16, 4)
  hoop(b, 0, -0.074, 0, 0.041, 0.0009, 0xf1dc86, 'leather', [PI / 2, 0, 0], 28, 4)
  cord(b, [[-0.02, -0.058, 0.031, 0.0006], [-0.031, -0.076, 0.033, 0.0024], [-0.033, -0.096, 0.032, 0.0022], [-0.024, -0.112, 0.029, 0.0006]], 0.002, 0xf4f8ee, 'metal')
  // A twist of tow stops the mouth.
  orb(b, 0, 0.044, 0, 0.026, 0.02, 0.026, 0xb59a68)
}

function staff(b) {
  turn(b, 0, -1.05, 0, [[0, 0.001], [0, 0.015], [0.005, 0.019], [0.07, 0.019, 1.2], [0.072, 0.0165]], iron, { skin: 'metal', n: 12 })
  turn(b, 0, -1.05, 0, [[0.07, 0.0165], [0.5, 0.018], [1.05, 0.019], [1.18, 0.02]], 0x9a7044, { n: 12 })
  // The painted head.
  const paint = (from, to, r, color) =>
    turn(b, 0, -1.05, 0, [[from, r * 0.9], [from, r], [to, r], [to, r * 0.9]], color, { n: 14 })
  paint(1.17, 1.19, 0.025, gilt)
  paint(1.19, 1.3, 0.022, madder)
  paint(1.3, 1.325, 0.0225, linen)
  paint(1.325, 1.42, 0.022, 0x1f3a2a)
  paint(1.42, 1.44, 0.026, gilt)
  turn(b, 0, -1.05, 0, [[1.44, 0.018], [1.455, 0.032], [1.475, 0.033, 1.1], [1.49, 0.02], [1.5, 0]], gilt, { skin: 'metal', n: 14 })
}

function ring(b) {
  hoop(b, 0, 0.011, 0, 0.0105, 0.0022, 0xe2ae45, 'metal', null, 28, 8)
  turn(b, 0, 0.021, 0, [[0, 0.003], [0.004, 0.0062, 1.2], [0.0065, 0.0058], [0.0065, 0.0045, 0.7]], 0xe2ae45, { skin: 'metal', n: 8 })
  orb(b, 0, 0.0285, 0, 0.0085, 0.007, 0.0085, 0xb01e28, 'leather', 8)
}

const makers = {
  letter, will, book, purse, coin, cup, candle, lantern, dagger, crown, coat, hat, key,
  spoon, flower, bread, napkin, flask, staff, ring, bundle, cloak,
}
export const things = {
  letter: { name: 'a letter', way: 'face' },
  will: { name: 'a will', way: 'face' },
  book: { name: 'a book', way: 'face' },
  purse: { name: 'a purse', way: 'hang' },
  coin: { name: 'a shilling', way: 'hand' },
  cup: { name: 'a cup', way: 'upright' },
  candle: { name: 'a candle', way: 'upright' },
  lantern: { name: 'a lantern', way: 'hang' },
  dagger: { name: 'a dagger', way: 'hand' },
  crown: { name: 'a crown', way: 'hand', worn: { y: -0.012, z: worn } },
  coat: { name: 'a cloak', way: 'hang' },
  cloak: { name: 'a cloak, worn', way: 'hang' },
  hat: { name: 'a hat', way: 'hang' },
  key: { name: 'a key', way: 'hand' },
  spoon: { name: 'an apostle spoon', way: 'hand' },
  flower: { name: 'a gillyflower', way: 'hand' },
  bread: { name: 'a loaf', way: 'upright' },
  napkin: { name: 'a handkerchief', way: 'hang' },
  flask: { name: 'a urinal', way: 'upright' },
  staff: { name: "a constable's staff", way: 'upright' },
  ring: { name: 'a ring', way: 'hand' },
  bundle: { name: 'something in a cloth', way: 'hang' },
}
export function makeThing(id) {
  return build(things[id].name, makers[id])
}
