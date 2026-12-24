// The vertex shader of src/town/crowd/draw.js worked out here, so that the
// checks can ask where a figure of the crowd has its feet, its hat or its
// basket. `figureOf(draw, k)` gives the pieces the kth person drawn wears,
// each with its vertices as they stand in the street and their colours.
import { stock } from '../../src/town/crowd/store.js'
import { stanceTexels } from '../../src/town/crowd/draw.js'
import { lookTexels } from '../../src/town/crowd/dress.js'

const { abs, cos, floor, sin } = Math
function ramp(a, b, value) {
  const t = Math.min(1, Math.max(0, (value - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function fitHead(p, joint, look) {
  const [x, y, z] = p.map((v, i) => v - joint[i])
  const [, breadth, length, jaw] = look(21), [tip, chin, lips, mid] = look(22)
  const front = ramp(0.028, 0.079, z), lower = 1 - ramp(-0.027, 0.053, y)
  const mouth = front * (1 - ramp(0.006, 0.024, abs(y - 0.008))) * (1 - ramp(0.027, 0.051, abs(x)))
  const eyes = front * (1 - ramp(0.01, 0.027, abs(y - 0.072))) * ramp(0, 0.019, abs(x)) * (1 - ramp(0.04, 0.065, abs(x)))
  const nose = front * (1 - ramp(0.002, 0.02, abs(x))) * (1 - ramp(0.002, 0.03, abs(y - 0.043)))
  p[0] += x * (breadth * (1 - 0.77 * ramp(0.05, 0.145, y)) + 0.74 * jaw * lower + 0.66 * lips * mouth) + Math.sign(x) * eyes * look(23)[3]
  p[1] += length * Math.min(0, y - 0.091) + mid * (1 - ramp(0.009, 0.06, abs(y - 0.021)))
  p[2] += tip * nose + chin * lower * front
}
function half(x) {
  const s = x >> 15, e = (x >> 10) & 31, f = x & 1023
  return (s ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : (f / 1024) * 2 ** -14)
}
function bone(b, row, p) {
  const { width, data } = stock.table
  const r = floor(row), k = row - r, out = []
  for (let line = 0; line < 3; line++) {
    let sum = 0
    for (let c = 0; c < 4; c++) {
      const at = (y) => half(data[4 * (width * y + 3 * b + line) + c])
      sum += (at(r) * (1 - k) + (k ? at(r + 1) * k : 0)) * (c < 3 ? p[c] : 1)
    }
    out.push(sum)
  }
  return out
}
const part = (b) => (b < 0.5 || (b > 8.5 && b < 14.5) || b > 17.5 ? 0 : b < 2.5 || b > 16.5 ? 1 : b < 5.5 || (b > 14.5 && b < 15.5) ? 2 : 3)
function posed(p, bones, rows, build, bearing, armsOut, yaw, nod) {
  const { joints, man } = stock
  const hip = bone(0, rows[0], [0, man.hip, 0]), out = [0, 0, 0]
  for (let i = 0; i < 2; i++) {
    const w = i ? bones[2] / 255 : 1 - bones[2] / 255
    if (w < 0.002) continue
    const b = bones[i], group = part(b)
    let q = [...p]
    if (b > 1.5 && b < 2.5 && (yaw || nod)) {
      const o = q.map((v, k) => v - joints[2][k])
      let c = cos(nod), s = sin(nod)
      ;[o[1], o[2]] = [c * o[1] - s * o[2], s * o[1] + c * o[2]]
      c = cos(yaw)
      s = sin(yaw)
      ;[o[0], o[2]] = [c * o[0] + s * o[2], c * o[2] - s * o[0]]
      q = o.map((v, k) => v + joints[2][k])
    }
    if (group > 1 && armsOut) {
      const a = group === 2 ? -armsOut : armsOut, c = cos(a), s = sin(a)
      const o = joints[group === 2 ? 3 : 6], from = b > 14.5 ? joints[Math.round(b)] : q
      const x = from[0] - o[0], y = from[1] - o[1]
      q[0] += c * x - s * y - x
      q[1] += s * x + c * y - y
    }
    q = bone(b, rows[group], q)
    if (!group) {
      q[1] *= build[0]
      q[2] *= build[0]
      if (b > 8.5 && b < 14.5) q[0] += (b < 11.5 ? -1 : 1) * bearing[1]
    } else {
      if (group > 1) {
        q[1] += build[2]
        q[0] += (group === 2 ? -1 : 1) * bearing[0]
      } else if (b > 1.5 && b < 2.5) q[1] += build[3]
      const c = cos(bearing[2]), s = sin(bearing[2]), y = q[1] - man.hip
      ;[q[1], q[2]] = [c * y - s * q[2] + man.hip, s * y + c * q[2]]
      q = bone(0, rows[0], q)
      q[1] += (build[0] - 1) * hip[1]
      q[2] += (build[0] - 1) * hip[2]
    }
    for (let k = 0; k < 3; k++) out[k] += w * q[k]
  }
  return out
}

// Everybody the update has just put down, by their place in the textures.
export const drawn = (draw) => [...draw.crowd.present()]
export function figureOf(draw, slot, tier = 0) {
  const { crowd } = draw
  const looks = crowd.textures.looks.image.data.subarray(4 * lookTexels * slot, 4 * lookTexels * (slot + 1))
  const stance = crowd.textures.stances.image.data.subarray(4 * stanceTexels * slot, 4 * stanceTexels * (slot + 1))
  const look = (i) => looks.subarray(4 * i, 4 * i + 4)
  const [x, y, z, height, sn, cs, yaw, blend] = stance, now = stance.subarray(8, 12), was = stance.subarray(12, 16)
  const [stride, nod, breadth, resting] = stance.subarray(16, 20)
  const build = look(19), armsOut = look(21)[0] * (1 - resting), bearing = [...look(20)]
  bearing[2] += (bearing[3] - bearing[2]) * stride
  const { joints, man } = stock
  return crowd.worn(slot).map((number) => {
    const [first, count] = stock.ranges[number][tier]
    const seen = new Map(), vertices = []
    for (let k = first; k < first + count; k++) {
      const v = stock.index[k]
      if (seen.has(v)) continue
      seen.set(v, vertices.length)
      const bones = stock.bone.subarray(4 * v, 4 * v + 4), zone = bones[3] / 17, i = floor(zone)
      const width = (n) => look(11 + (n >> 1)).subarray(2 * (n & 1), 2 * (n & 1) + 2)
      let wide = [...width(i)]
      if (zone > i) wide = wide.map((a, c) => a + (width(i + 1)[c] - a) * (zone - i))
      const home = bones[0]
      let joint = joints[home] || [0, 0, 0]
      if (home < 3 && zone < 13.5) joint = [0, man.hip, 0]
      const p = [...stock.position.subarray(3 * v, 3 * v + 3)]
      if (i === 14) fitHead(p, joint, look)
      p[0] = joint[0] + (p[0] - joint[0]) * wide[0]
      p[2] = joint[2] + (p[2] - joint[2]) * wide[1]
      if (zone > 13.5 && zone < 14.5) p[1] = joint[1] + (p[1] - joint[1]) * wide[0]
      if (home === 1 && p[1] > man.hip) p[1] = man.hip + (p[1] - man.hip) * build[1]
      let q = posed(p, bones, now, build, bearing, armsOut, yaw, nod)
      if (blend > 0.002) {
        const before = posed(p, bones, was, build, bearing, armsOut, yaw, nod)
        q = q.map((a, c) => a + (before[c] - a) * blend)
      }
      q = q.map((a) => a * height)
      const paint = stock.paint.subarray(4 * v, 4 * v + 4), region = paint[3] % 16
      vertices.push({
        x: (cs * q[0] + sn * q[2]) * breadth + x, y: q[1] + y, z: (cs * q[2] - sn * q[0]) * breadth + z, bone: home,
        region, colour: paint[3] >= 112 ? [...look(23).subarray(0, 3)] : region ? [...look(region).subarray(0, 3)] : null,
      })
    }
    return { name: stock.names[number], vertices }
  })
}
export const span = (vertices, axis) => {
  let low = Infinity, high = -Infinity
  for (const v of vertices) {
    low = Math.min(low, v[axis])
    high = Math.max(high, v[axis])
  }
  return [low, high]
}
