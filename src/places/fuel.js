// Firewood: split billets stacked in a rick, and faggots of brushwood. Every
// place in the game uses these.
//
// The assize of fuel (7 Edw. VI c. 7, and 43 Eliz. c. 14 later) set the
// lengths and girths: a billet about 3 ft 4 in long and 7 to 14 in round, a
// faggot 3 ft long with a band of 24 in. The stacks by house walls are of
// billets sawn again for the hearth, which is our guess.
//
// A stack is packed once, as a wall of billet ends. Each billet is dropped to
// the lowest place where it will lie on the ones below, as a man would lay
// it. A rick is a window cut from that wall, so no two look alike and none
// has to be packed again.
import * as T from 'three'
import { rng } from '../motion.js'
import { bin, placed, stem } from './stem.js'

const { sin, cos, PI, abs, max, min, floor, ceil, hypot } = Math
const both = [-1, 1]

// The section of a billet: the corners in order, which sides carry bark, and
// the heart of the tree, from which the rings and the cracks run.
function cleft(r) {
  const roll = r(), pts = [], bark = []
  const arc = (from, to, far, n) => {
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n, k = far * (0.95 + 0.1 * r())
      pts.push([cos(a) * k, sin(a) * k])
      bark.push(i < n)
    }
  }
  if (roll < 0.34) {
    // Cleft once: half a round.
    arc(0.04, PI - 0.04, 0.046 + 0.022 * r(), 4)
    return { pts, bark, heart: [0, 0.004] }
  }
  if (roll < 0.86) {
    // Cleft again to a quarter or a third.
    const wide = 1.15 + 0.85 * r()
    pts.push([0, 0])
    bark.push(false)
    arc(PI / 2 - wide / 2, PI / 2 + wide / 2, 0.076 + 0.034 * r(), 3)
    bark[bark.length - 1] = false
    return { pts, bark, heart: pts[0] }
  }
  // A pole too small to cleave.
  const far = 0.026 + 0.018 * r()
  for (let i = 0; i < 6; i++) {
    pts.push([cos((i * PI) / 3) * far, sin((i * PI) / 3) * far * 0.94])
    bark.push(true)
  }
  return { pts, bark, heart: [0.1 * far, 0.12 * far] }
}
const spun = (q, a) => [q[0] * cos(a) - q[1] * sin(a), q[0] * sin(a) + q[1] * cos(a)]

// The packed wall repeats from side to side.
const cell = 0.01, wideWall = 2.8, tallWall = 1.7
let wall
function packed() {
  if (wall) return wall
  const r = rng(1553), n = floor(wideWall / cell), sky = new Float32Array(n)
  wall = []
  for (let tries = 0; tries < 900; tries++) {
    const cut = cleft(r)
    let best = null
    for (let k = 0; k < 3; k++) {
      const a = r() * 2 * PI, pts = cut.pts.map((q) => spun(q, a))
      const x0 = min(...pts.map((q) => q[0])), x1 = max(...pts.map((q) => q[0])), wide = ceil((x1 - x0) / cell)
      // Its under and upper side, column by column.
      const under = new Float32Array(wide).fill(9), over = new Float32Array(wide).fill(-9)
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length], steps = ceil(abs(q[0] - p[0]) / cell) * 2 + 1
        for (let j = 0; j <= steps; j++) {
          const t = j / steps, c = min(wide - 1, floor((p[0] + (q[0] - p[0]) * t - x0) / cell)), y = p[1] + (q[1] - p[1]) * t
          under[c] = min(under[c], y)
          over[c] = max(over[c], y)
        }
      })
      for (let at = floor(r() * 3); at < n; at += 3) {
        let y = 0
        for (let c = 0; c < wide; c++) y = max(y, sky[(at + c) % n] - under[c])
        const score = y + 0.4 * max(...over) + 0.015 * r()
        if (!best || score < best.score) best = { score, at, y, a, x0, under, over, wide }
      }
    }
    if (best.y > tallWall) break
    for (let c = 0; c < best.wide; c++) sky[(best.at + c) % n] = max(sky[(best.at + c) % n], best.y + best.over[c])
    // Each is kept about the middle of its own width.
    const half = (best.wide * cell) / 2, centre = ([x, y]) => [x - best.x0 - half, y]
    wall.push({
      pts: cut.pts.map((q) => centre(spun(q, best.a))), bark: cut.bark, heart: centre(spun(cut.heart, best.a)),
      x: best.at * cell + half, y: best.y, top: best.y + max(...best.over), half,
    })
  }
  return wall
}

// The billets of a stack `long` by `high`, seen on their ends: where each
// lies, and whether its whole length shows. The ends of the stack fall away
// unless stakes hold them. `coarse` makes them larger and fewer, for a load
// seen far off.
export function pile(long, high, { seed = 1, staked = false, coarse = 1 } = {}) {
  const r = rng(Math.imul(seed + 3, 2654435761) >>> 0), shift = r() * wideWall, turn = r() < 0.5 ? -1 : 1
  const lumps = r() * 6, out = []
  const limit = (x) => {
    const end = min(x, long - x)
    return high * (0.93 + 0.07 * sin(x * 5 + lumps)) * (staked ? 1 : min(1, 0.3 + end / (0.42 * min(1, high))))
  }
  const span = wideWall * coarse
  for (let copy = 0; copy < ceil(long / span) + 1; copy++)
    for (const q of packed()) {
      const x = (((q.x + shift) % wideWall) + copy * wideWall) * coarse
      const half = q.half * coarse
      if (x - half < 0 || x + half > long || q.top * coarse > limit(x)) continue
      const flip = ([u, v]) => [turn * u * coarse, v * coarse]
      out.push({ x: turn < 0 ? long - x : x, y: q.y * coarse, top: q.top * coarse, half, pts: q.pts.map(flip), bark: q.bark, heart: flip(q.heart), turn })
    }
  // Those with nothing above them, and those at the ends, show their length.
  const n = ceil(long / 0.03) + 1, highest = Array(n).fill(null)
  for (const q of out)
    for (let c = floor((q.x - q.half) / 0.03); c <= (q.x + q.half) / 0.03; c++)
      if (highest[c] !== undefined && (!highest[c] || highest[c].top < q.top)) highest[c] = q
  const open = new Set(highest)
  for (const q of out) q.open = open.has(q) || q.x < 0.16 * coarse || q.x > long - 0.16 * coarse
  return Object.assign(out, { level: highest.map((q) => q?.top || 0) })
}

// Oak, beech, elm and birch as they come from the wood: bark, then the split
// face fresh and weathered.
const kinds = [
  [0x6d5d4c, 0xd2a873, 0xa58f74],
  [0x85745f, 0xd8b283, 0xab9374],
  [0x5e4a3a, 0xc18f5e, 0x937a60],
  [0x9c8c76, 0xdcba8c, 0xb29a7a],
]
const c = new T.Color(), v = new T.Vector3()

// One billet, its length along z from `back` to `front`.
function billet(b, q, back, front, tone, r, { ends = [1], bow = 0 } = {}) {
  const out = bin(b, 'wood'), [bark, fresh, grey] = tone
  const split = c.set(fresh).lerp(new T.Color(grey), r()).multiplyScalar(0.86 + 0.24 * r()).clone()
  const rind = c.set(bark).multiplyScalar(0.8 + 0.4 * r()).clone(), phase = r(), offset = r()
  const point = (p, z, n, tint, k, uu, vv) => {
    v.set(...p, z).applyMatrix4(b.frame)
    out.pos.push(v.x, v.y, v.z)
    v.set(...n).transformDirection(b.frame)
    out.norm.push(v.x, v.y, v.z)
    out.color.push(tint.r * k, tint.g * k, tint.b * k)
    out.uv.push(uu, vv)
    return out.pos.length / 3 - 1
  }
  const n = q.pts.length, taper = 0.92 + 0.12 * r()
  const steps = bow ? [[back, taper, 0], [(back + front) / 2, 1, bow], [front, 1, 0]] : [[back, 1, 0], [front, 1, 0]]
  const at = (p, k, off) => [p[0] * k + off, p[1] * k + abs(off) * 0.5]
  let run = 0
  for (let i = 0; i < n; i++) {
    const p = q.pts[i], o = q.pts[(i + 1) % n], wide = hypot(o[0] - p[0], o[1] - p[1])
    if (wide < 0.004) continue
    const face = [((o[1] - p[1]) / wide) * q.turn, ((p[0] - o[0]) / wide) * q.turn]
    const round = (a) => {
      const d = [a[0] - q.heart[0], a[1] - q.heart[1]], l = hypot(...d) || 1
      return [d[0] / l, d[1] / l, 0]
    }
    const [tint, na, no] = q.bark[i] ? [rind, round(p), round(o)] : [split, [...face, 0], [...face, 0]]
    // Bark is furrowed along the billet, so its grain is drawn finer.
    const fine = q.bark[i] ? 2.6 : 1.3
    for (let j = 1; j < steps.length; j++) {
      const [z0, k0, f0] = steps[j - 1], [z1, k1, f1] = steps[j]
      const s0 = 0.7 + (0.3 * (j - 1)) / (steps.length - 1), s1 = 0.7 + (0.3 * j) / (steps.length - 1)
      const A = point(at(p, k0, f0), z0, na, tint, s0, phase + z0 / 2.2, offset + run)
      const B = point(at(o, k0, f0), z0, no, tint, s0, phase + z0 / 2.2, offset + run + wide * fine)
      const C = point(at(o, k1, f1), z1, no, tint, s1, phase + z1 / 2.2, offset + run + wide * fine)
      const D = point(at(p, k1, f1), z1, na, tint, s1, phase + z1 / 2.2, offset + run)
      if (q.turn > 0) out.index.push(A, B, C, A, C, D)
      else out.index.push(A, C, B, A, D, C)
    }
    run += wide * fine
  }
  // The sawn ends. The grain is laid round the heart, which draws the rings:
  // dark heartwood, pale sapwood and a rim of bark.
  for (const s of ends) {
    const z = s > 0 ? front : back, k = s > 0 ? 1 : steps[0][1], way = [0, 0, s]
    const tilt = (r() - 0.5) * 0.25
    const Z = (p) => z + p[0] * tilt
    const put = (a, e, tint, near, far, ring) => {
      const list = [...a, ...e]
      const ids = list.map((p, i) => point(at(p, k, 0), Z(p) + (ring ? 0 : s * 0.0006), way, tint, i < a.length ? near : far,
        phase + i * 0.03, offset + hypot(p[0] - q.heart[0], p[1] - q.heart[1]) * 2.4))
      const order = list.length === 3 ? [0, 1, 2] : [0, 2, 3, 0, 3, 1]
      if ((q.turn > 0) === s > 0) out.index.push(...order)
      else for (let i = 0; i < order.length; i += 3) out.index.push(order[i], order[i + 2], order[i + 1])
      // The corners were counted from nought.
      for (let i = out.index.length - order.length; i < out.index.length; i++) out.index[i] = ids[out.index[i]]
    }
    const inner = (p, i) => {
      // Inside the bark, where this corner has any.
      const d = q.bark[i] || q.bark[(i + n - 1) % n] ? 0.88 : 1
      return [q.heart[0] + (p[0] - q.heart[0]) * d, q.heart[1] + (p[1] - q.heart[1]) * d]
    }
    const middle = split.clone().multiplyScalar(0.96)
    for (let i = 0; i < n; i++) {
      const p = q.pts[i], o = q.pts[(i + 1) % n]
      const twice = abs((p[0] - q.heart[0]) * (o[1] - q.heart[1]) - (o[0] - q.heart[0]) * (p[1] - q.heart[1]))
      if (twice < 0.0002) continue
      const [pi, oi] = [inner(p, i), inner(o, (i + 1) % n)]
      put([q.heart], [pi, oi], middle, 0.62, 1.04, false)
      if (q.bark[i]) put([pi, oi], [p, o], rind, 0.7, 0.62, true)
    }
    // A crack or two where it has dried.
    if (r() < 0.55) {
      const i = floor(r() * n), p = inner(q.pts[i], i), d = [p[0] - q.heart[0], p[1] - q.heart[1]], l = hypot(...d)
      if (l > 0.02) {
        const w = 0.0022 / l, a = [p[0] - d[1] * w, p[1] + d[0] * w], e = [p[0] + d[1] * w, p[1] - d[0] * w]
        const dark = rind.clone().multiplyScalar(0.35), from = [q.heart[0] + d[0] * 0.15, q.heart[1] + d[1] * 0.15]
        const ids = [from, a, e].map((m) => point(at(m, k, 0), Z(m) + s * 0.0018, way, dark, 1, 0, 0))
        out.index.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[1])
      }
    }
  }
}

// A rick of billets, `long` by `high` by `deep`. It stands on y = 0 with its
// middle at the origin and the sawn ends towards +z. `behind` shows the other
// ends too, for one that can be walked round. Stakes hold up its two ends.
export function rick(b, { long = 1.2, high = 0.7, deep = 0.45, behind = false, stakes = false, coarse = 1, seed = 1 }) {
  const r = rng(Math.imul(seed + 17, 2654435761) >>> 0), list = pile(long, high, { seed, staked: stakes, coarse })
  const main = kinds[floor(r() * 4)]
  for (const q of list) {
    const tone = r() < 0.72 ? main : kinds[floor(r() * 4)]
    const front = deep / 2 + (r() - 0.62) * 0.07, back = -deep / 2 + (r() - 0.4) * 0.05
    placed(b, q.x - long / 2, q.y, 0, [0, (r() - 0.5) * 0.05, 0], () => {
      if (q.open) billet(b, q, back, front, tone, r, { ends: behind ? both : [1], bow: (r() - 0.5) * 0.02 })
      else {
        billet(b, q, front - 0.13, front, tone, r)
        if (behind) billet(b, q, back, back + 0.13, tone, r, { ends: [-1] })
      }
    })
  }
  // The dark between them, kept in from the two ends.
  const inset = 0.2 * coarse, n = max(1, floor((long - 2 * inset) / 0.24)), per = (long - 2 * inset) / n
  for (let i = 0; i < n; i++) {
    const from = inset + i * per
    const h = min(...list.level.slice(floor(from / 0.03), ceil((from + per) / 0.03) + 1)) - 0.07 * coarse
    if (h > 0.05) b.box(from + per / 2 - long / 2, h / 2, 0, per, h, deep - 0.17, 0x1d1712, null, 'wood')
  }
  if (stakes)
    for (const s of both)
      for (const d of [-0.3, 0.3])
        stem(b, [[s * (long / 2 + 0.03), -0.05, d * deep, 0.03], [s * (long / 2 + 0.035), high * 0.6, d * deep, 0.027], [s * (long / 2 + 0.06), high * 1.12, d * deep + 0.01, 0.022]], 0x7a6a56, 5)
}

// A faggot: brushwood bound with two withies. It stands on the origin, its
// length up y.
export function faggot(b, long = 0.95, wide = 0.12, seed = 1) {
  const r = rng(Math.imul(seed + 5, 2654435761) >>> 0)
  const twigs = [0x7a6550, 0x655241, 0x8a765c, 0x584739, 0x917a5a]
  const waist = (t) => 1 - 0.1 * sin(PI * t) + 0.12 * abs(t - 0.5)
  b.cyl(0, long / 2, 0, wide * 0.8, wide * 0.8, long * 0.9, 0x3d3125, 6, null, 'wood')
  // Sticks close together all round, and a few within.
  const n = 23, outer = 18
  for (let i = 0; i < n; i++) {
    const a = (i / outer) * 2 * PI + r() * 0.3, turn = (r() - 0.5) * 0.5, rim = i < outer
    const far = wide * (rim ? 0.84 + 0.14 * r() : 0.35 + 0.35 * r())
    const from = -0.03 - 0.07 * r(), to = 1.02 + 0.1 * r(), path = []
    for (let j = 0; j < 3; j++) {
      const t = from + ((to - from) * j) / 2, k = far * waist(t) * (j === 1 ? 1 : 1.06), q = a + turn * (t - 0.5)
      path.push([cos(q) * k, t * long, sin(q) * k, wide * (0.15 + 0.07 * r()) * (1.1 - 0.45 * t)])
    }
    // A stick inside the bundle shows only at its ends.
    if (rim) stem(b, path, twigs[i % 5], 3)
    else for (const [p, s] of [[path[2], 1], [path[0], -1]]) stem(b, [[p[0], p[1] - s * 0.12 * long, p[2], p[3]], p], twigs[i % 5], 3)
  }
  for (const t of [0.3, 0.7]) {
    const y = t * long, ring = []
    for (let i = 0; i <= 8; i++) ring.push([cos((i * PI) / 4) * wide * 1.04, y + 0.012 * sin(i + seed), sin((i * PI) / 4) * wide * 1.04, wide * 0.075])
    stem(b, ring, 0x9c8a62, 3)
  }
}
// Faggots thrown down in a heap, four wide, lying along z.
export function faggots(b, n, seed = 1) {
  const r = rng(seed * 31 + 9)
  for (let i = 0; i < n; i++) {
    const row = floor(i / 4), k = i % 4
    placed(b, (k - 1.5) * 0.3 + (row % 2) * 0.15 + 0.04 * (r() - 0.5), 0.13 + row * 0.22, -0.48 + 0.1 * (r() - 0.5), [PI / 2, 0.12 * (r() - 0.5), 0],
      () => faggot(b, 0.95, 0.125, seed + i))
  }
}
