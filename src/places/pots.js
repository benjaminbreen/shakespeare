// Pots of herbs by a door: plain red-brown earthenware, or buff ware with a
// green glaze run down from the rim, both thrown quickly and none quite
// round. The herbs are those Gerard and Tusser name for a kitchen garden,
// as they stand in October, most of them out of flower.
import * as T from 'three'
import { rng } from '../motion.js'
import { mark } from '../things/labels.js'
import { plants } from '../things/catalogue.js'
import { bin } from './stem.js'
import { card, spread } from './sprigs.js'

const { sin, cos, PI, max } = Math

// Height and radius up the outside, over the rim and down to the soil.
const shape = [[0, 0.6], [0.05, 0.64], [0.45, 0.83], [0.8, 0.95], [0.85, 1.05], [0.93, 1.08], [0.98, 1.03], [0.96, 0.92], [0.84, 0.86]]
const v = new T.Vector3()
function ware(b, x, y, z, high, wide, glazed, r) {
  const out = bin(b, 'base'), first = out.pos.length / 3, n = 14
  const clay = new T.Color(glazed ? 0xa58f66 : [0x68422f, 0x5b3c2e, 0x704a37][Math.floor(r() * 3)])
  const green = new T.Color(0x4d5a2c), tint = new T.Color(), run = Array.from({ length: n }, () => 0.35 + 0.35 * r())
  const lob = r() * 6, tilt = (r() - 0.5) * 0.05
  shape.forEach(([h, w], j) => {
    const [h0, w0] = shape[max(0, j - 1)], [h1, w1] = shape[Math.min(shape.length - 1, j + 1)]
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * PI, k = w * wide * (1 + 0.022 * sin(a * 2 + lob) + 0.012 * sin(a * 3 + h * 9))
      v.set(x + sin(a) * k + tilt * h * high, y + h * high, z + cos(a) * k).applyMatrix4(b.frame)
      out.pos.push(v.x, v.y, v.z)
      const up = (w0 - w1) * wide, across = (h1 - h0) * high
      v.set(sin(a) * across, up, cos(a) * across).transformDirection(b.frame)
      out.norm.push(v.x, v.y, v.z)
      // Damp and moss at the foot, thumb marks and soot above.
      tint.copy(clay)
      if (glazed) tint.lerp(green, h > run[i % n] ? 0.9 : 0.1)
      tint.multiplyScalar((0.72 + 0.34 * h) * (0.9 + 0.16 * sin(a * 5 + h * 13 + lob)) * (j > 6 ? 0.55 : 1))
      out.color.push(tint.r, tint.g, tint.b)
      out.uv.push(i / n, h)
      if (!i || !j) continue
      const e = first + j * (n + 1) + i
      out.index.push(e - n - 2, e - n - 1, e, e - n - 2, e, e - 1)
    }
  })
  b.cyl(x, y + high * 0.86, z, wide * 0.87, wide * 0.87, 0.012, 0x2f251c, 10)
}

// For each herb: how many shoots, how tall, and how far they lean out.
const herbs = {
  rosemary: [13, 1.1, 0.55],
  sage: [11, 0.92, 0.75],
  bay: [10, 1.35, 0.42],
  rue: [11, 0.95, 0.6],
  marigold: [10, 0.95, 0.62],
  gillyflower: [10, 0.92, 0.6],
}
export const potted = Object.keys(herbs)

// A pot `wide` across at x, y, z, with its herb.
export function pot(b, x, y, z, { wide = 0.36, herb = 'sage', seed = 1 } = {}) {
  const r = rng(Math.imul(seed + 13, 2654435761) >>> 0), high = wide * (0.72 + 0.16 * r())
  ware(b, x, y, z, high, wide / 2.16, r() < 0.4, r)
  const [n, tall, lean] = herbs[herb], size = tall * (0.75 + 0.7 * wide)
  mark(b, x, y + high + spread[herb][1] * size * 0.4, z, wide * 0.75, plants[herb])
  const turn = r() * 6
  for (let i = 0; i < n; i++) {
    // The middle shoots stand up; the outer ones lean over the rim.
    const a = turn + i * 2.39996, out = Math.sqrt(i / n), k = lean * out + 0.06
    const way = [sin(a) * sin(k), cos(k), cos(a) * sin(k)], face = [sin(a) * cos(k), -sin(k), cos(a) * cos(k)]
    const s = size * (1.05 - 0.25 * out) * (0.85 + 0.3 * r())
    card(b, herb, [x + sin(a) * out * wide * 0.24, y + high * 0.82, z + cos(a) * out * wide * 0.24], way, face,
      { size: s, fold: 0.3, shade: [0.5, 1.04], colour: i % 3 ? 0xffffff : 0xe4dfc4, flip: r() < 0.5 })
  }
}

// A pot by a wall, just clear of it, with the damp it leaves on the ground.
// Its place chooses the herb. The front of the wall is z = 0.
export function herbPot(b, x, land) {
  b.local(x, 0, 0.25, 0, () => {
    const at = v.setFromMatrixPosition(b.frame), seed = Math.abs(Math.round(at.x * 7 + at.z * 13))
    land.spot(at.x, at.z, 0.38, 0.38, 0.73)
    pot(b, 0, 0, 0, { wide: 0.3 + 0.02 * (seed % 5), herb: potted[seed % potted.length], seed })
  })
}
