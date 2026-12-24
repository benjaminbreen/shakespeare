// Ivy and vine on a wall, and the bush of cut ivy that was the sign of drink
// for sale. Every place in the game uses these.
//
// A climber grows from soil at the foot of its wall. The stems are grown
// first, branching and thinning as they go, and sprigs of leaves (sprigs.js)
// are then hung from them in three depths: old dark ones close to the wall,
// the main body lying like shingles over those, and a few fresh ones in
// front. Long runners make the ragged edge.
//
// The forms are our own. For which walls carried climbers in 1593 we have
// guessed: few in the shopping streets, more on back walls, gable ends and
// old stone.
import { rng } from '../motion.js'
import { mark, fronted } from '../things/labels.js'
import { plants } from '../things/catalogue.js'
import { card, spread } from './sprigs.js'
import { stem } from './stem.js'

const { sin, cos, PI, abs, max, min, hypot, ceil } = Math

// Grow one stem and whatever branches from it. `room(y, side)` is how
// far the plant may reach to one side of `axis(y)` at a height.
function grow(r, list, x, y, a, long, thick, o, depth = 0) {
  const step = 0.13, path = [[x, y, thick]]
  const n = ceil(long / step)
  let side = r() < 0.5 ? 1 : -1
  for (let i = 1; i <= n; i++) {
    const off = x - o.axis(y), width = o.room(y, off)
    a += (r() - 0.5) * 0.62 - a * 0.1
    if (abs(off) > width * 0.86) a -= Math.sign(off) * 0.34
    if (!o.free(x + sin(a) * step, y + cos(a) * step)) {
      // Turned back from a window or the edge of the wall, it tries upwards.
      a = -a * 0.25
      if (!o.free(x + sin(a) * step, y + cos(a) * step)) break
    }
    x += sin(a) * step
    y += cos(a) * step
    if (y > o.high || (y < 0.12 && cos(a) < 0)) break
    path.push([x, y, thick * (1 - 0.72 * (i / n))])
    // Shoots leave on alternate sides once the stem is clear of the ground.
    if (depth < 2 && y > o.bare && i % (depth ? 4 : 2) === 0 && r() < 0.86) {
      side = -side
      const far = (o.room(y, side) - side * off) * (0.55 + 0.75 * r())
      if (far > 0.2) grow(r, list, x, y, side * (0.75 + 0.55 * r()), min(1.5, far), thick * 0.45, o, depth + 1)
    }
  }
  if (path.length > 1) list.push({ path, depth })
}

const old = [0x8d9478, 0x9aa07e, 0x7f8a74]
const body = [0xd6dcc0, 0xc6d2b2, 0xe6e2c0, 0xbccaa6]
const fresh = [0xffffff, 0xf4f6d8, 0xfff2c8]

// `x` is the root, `z` the face of the wall and `y` the ground, in the frame
// of the wall, whose outward side is +z.
//   high, wide   how far it reaches up, and half its width at the fullest
//   lean         how far the top stands to one side of the root
//   wall(y)      how far the wall stands forward at a height, for a jetty
//   full         how thick with leaves, 1 for an old plant
//   edge         the ends of the wall, measured from the root
//   clear        windows and doors kept clear of it, [left, foot, right, head]
export function ivy(b, { x = 0, y = 0, z = 0, high = 3, wide = 0.5, lean = 0, wall = () => 0, full = 1, edge = [-9, 9], clear = [], seed = 1 }) {
  const r = rng(Math.imul(seed + 11, 2654435761) >>> 0), list = []
  const lumps = [r() * 6, r() * 6, r() * 6, r() * 6]
  // Whether a point is on open wall, with `by` to spare.
  const free = (u, h, by = 0.02) => u > edge[0] + by && u < edge[1] - by &&
    !clear.some(([l, foot, q, head]) => u > l - by && u < q + by && h > foot - by && h < head + by)
  const o = {
    high,
    free,
    bare: 0.4 + 0.45 * r(),
    axis: (h) => lean * min(1, h / high) ** 1.4,
    // Narrow at the root and full above, with bays and long arms on each
    // side that do not answer one another.
    room: (h, side) => {
      const k = side > 0 ? 0 : 1
      return wide * min(1, 0.25 + (1.1 * h) / high) * max(0.22, 0.74 + 0.36 * sin(h * 2.1 + lumps[k]) + 0.26 * sin(h * 4.9 + lumps[k + 2]))
    },
  }
  fronted(b, mark(b, x + lean * 0.6, y + high * 0.55, z + 0.1, max(0.3, wide), plants.ivy, high * 0.45))
  const stems = wide > 0.7 ? 4 : 3
  for (let i = 0; i < stems; i++)
    grow(r, list, (i - (stems - 1) / 2) * 0.07, -0.04, (i - (stems - 1) / 2) * 0.36 * min(1, wide), high * (i === 1 ? 1.06 : 0.55 + 0.45 * r()), 0.026 - 0.005 * i, o)
  const at = (px, py, out) => [x + px, y + py, z + wall(py) + out]
  // A sprig is hung only where its middle and its tip lie on open wall.
  const sprig = (name, px, py, out, way, face, look) => {
    const long = spread[name][1] * look.size
    if (free(px + way[0] * long * 0.5, py + way[1] * long * 0.5, 0.05) && free(px + way[0] * long, py + way[1] * long))
      card(b, name, at(px, py, out), way, face, { ...look, flip: r() < 0.5 })
  }
  for (const { path, depth } of list) {
    // Only the old wood at the foot shows as round stems.
    const low = depth ? path.length : path.findLastIndex((p) => p[1] < o.bare + 0.9) + 2
    if (depth < 2)
      stem(b, path.slice(0, max(2, low)).filter((_, i) => i % 2 === 0 || i === low - 1).map(([px, py, w]) => at(px, py, w * 0.7 + 0.004).concat(w)), 0x75634c, depth ? 3 : 5)
    for (let i = 1; i < path.length; i++) {
      const [px, py] = path[i], tip = i === path.length - 1
      if (py < o.bare - 0.1) continue
      const rim = min(1, abs(px - o.axis(py)) / max(0.1, o.room(py, px - o.axis(py)))), top = py / high
      // A sprig leans away from the middle of the plant, and turns to the light.
      const hang = (loose) => (px - o.axis(py)) * 0.9 + (r() - 0.5) * loose
      const lay = (a, tilt) => {
        const way = [sin(a) * cos(tilt), -cos(a) * cos(tilt), sin(tilt)]
        return [way, [sin(a) * -sin(tilt) * 0.2 + (r() - 0.5) * 0.3, cos(a) * sin(tilt), cos(tilt)]]
      }
      if (r() < 0.62 * full * (1.1 - 0.5 * rim)) {
        const [way, out] = lay(hang(1.5), 0.05)
        sprig(r() < 0.5 ? 'ivy' : 'ivy2', px + (r() - 0.5) * 0.12, py + 0.1, 0.012 + 0.02 * r(), way, out,
          { size: 0.92 + 0.3 * r(), fold: 0.08, shade: [0.42, 0.62], colour: old[(i + depth) % 3] })
      }
      if (r() < (0.8 - 0.42 * rim) * full) {
        const [way, out] = lay(hang(1.2), 0.16 + 0.2 * r())
        sprig(r() < 0.5 ? 'ivy' : 'ivy2', px + (r() - 0.5) * 0.1, py + 0.06, 0.035 + 0.05 * r(), way, out,
          { size: 0.72 + 0.3 * r(), fold: 0.24, shade: [0.72, 1], colour: body[(i * 3 + depth) % 4] })
      }
      if (r() < 0.16 * full + 0.14 * top) {
        const [way, out] = lay(hang(1.7), 0.3 + 0.3 * r())
        sprig('young', px, py + 0.04, 0.09 + 0.05 * r(), way, out,
          { size: 0.7 + 0.35 * r(), fold: 0.3, shade: [0.9, 1.12], colour: fresh[i % 3] })
      }
      if (tip && r() < 0.9) {
        // The leading shoot, flat to the wall and still climbing.
        const [ax, ay] = path[i - 1], a = Math.atan2(px - ax, py - ay) + (r() - 0.5) * 0.5
        sprig('runner', px - sin(a) * 0.05, py - cos(a) * 0.05, 0.02, [sin(a), cos(a), 0.05], [0, 0.05, 1],
          { size: 0.75 + 0.4 * r(), fold: 0.16, shade: [0.85, 1.05], colour: fresh[(i + 1) % 3] })
      }
    }
  }
}

// A grape vine in October. One old trunk rises bare, and its arms are nailed
// along the timbers: `arms` lists [height, from, to] in metres from the root.
// `red` is the share of leaves that have turned.
export function vine(b, { x = 0, y = 0, z = 0, arms = [[2.4, -1, 1]], wall = () => 0, red = 0.22, full = 1, seed = 1 }) {
  const r = rng(Math.imul(seed + 29, 2654435761) >>> 0), wood = 0x7a5f47
  const top = max(...arms.map(([h]) => h))
  const at = (px, py, out) => [x + px, y + py, z + wall(py) + out]
  fronted(b, mark(b, x, y + top * 0.55, z + 0.15, 0.5, plants.vine, top * 0.5))
  const phase = r() * 6, crook = (h) => 0.055 * sin(h * 2.3 + phase) + 0.025 * sin(h * 5.7)
  const n = ceil(top / 0.22), trunk = []
  for (let i = 0; i <= n; i++) {
    const h = -0.05 + ((top + 0.05) * i) / n
    trunk.push(at(crook(h), h, 0.05 + 0.012 * sin(h * 8)).concat(0.042 - (0.02 * i) / n + (i ? 0 : 0.014)))
  }
  stem(b, trunk, wood, 6)
  for (const [h, from, to] of arms)
    for (const end of [from, to]) {
      if (abs(end) < 0.1) continue
      const s = Math.sign(end), k = ceil(abs(end) / 0.14), arm = []
      for (let i = 0; i <= k; i++) {
        const t = i / k
        arm.push([crook(h) * (1 - t) + end * t, h + 0.05 * sin(t * 5 + phase) - 0.16 * (1 - t) ** 6, 0.05 + 0.012 * sin(i), 0.024 * (1 - 0.6 * t)])
      }
      stem(b, arm.map(([px, py, out, w]) => at(px, py, out).concat(w)), wood, 5)
      for (let i = 1; i <= k; i++) {
        const [px, py] = arm[i]
        // A cane from each joint, some hanging and some tied up.
        const up = r() < 0.45, a = s * (0.25 + 0.7 * r()) * (up ? 1 : 0.7), long = (0.22 + 0.4 * r()) * (up ? 0.8 : 1)
        const way = up ? 1 : -1, cane = [[px, py, 0.05, 0.007]]
        for (let j = 1; j <= 3; j++) cane.push([px + (sin(a) * long * j) / 3, py + (way * cos(a) * long * j) / 3, 0.06 + 0.035 * j, 0.007 - 0.001 * j])
        stem(b, cane.map(([u, w, out, q]) => at(u, w, out).concat(q)), 0x8f6646, 3)
        for (let j = 0; j < 4; j++) {
          if (r() > 0.92 * full) continue
          const q = cane[j], turn = (r() - 0.5) * 1.7 + s * 0.15, tilt = 0.12 + 0.4 * r()
          card(b, r() < red ? 'redvine' : 'vine', at(q[0] + (r() - 0.5) * 0.12, q[1] + 0.05, q[2] + 0.05 * r() - 0.02),
            [sin(turn) * cos(tilt), -cos(turn) * cos(tilt), sin(tilt)], [(r() - 0.5) * 0.5, 0.25, 1],
            { size: 0.6 + 0.35 * r(), fold: 0.26, shade: j ? [0.82, 1.05] : [0.55, 0.74], colour: j ? 0xffffff : 0xc9c2a4, flip: r() < 0.5 })
        }
      }
    }
}

// The bush that was the sign of drink for sale: ivy tied at the stalks and
// hung from a pole, its head heavier on one side. y is the underside of the
// pole. The shape is invented; see london/notes/street-furniture.md.
export function bush(b, x, y, z, seed, size = 1) {
  const r = rng(Math.imul(seed + 7, 2654435761) >>> 0)
  const lean = (r() - 0.5) * 0.1, cx = x + lean * size, cy = y - 0.3 * size
  // The dark heart, where no light comes through.
  b.oval(cx, cy + 0.02 * size, z, 0.2 * size, 0.3 * size, 0.2 * size, 0x1a2114, [0.3, 1.1, 0.2])
  // Boughs tied at the top fall outwards, the inner ones darker, and shorter
  // ones are pushed in between them all round.
  for (const [n, high, reach, scale, dark] of [[8, 0.24, 0.05, 1.02, 0.6], [13, 0.2, 0.11, 0.95, 0.9], [13, 0.02, 0.15, 0.8, 1], [8, 0.12, 0.17, 0.72, 1.14]])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI + reach * 40 + (r() - 0.5) * 0.6, fall = high - 0.08 * r()
      const out = [cos(a), 0.22, sin(a)], flare = 0.14 + 0.5 * r() ** 1.5
      const way = [out[0] * flare, -1, out[2] * flare].map((k) => k / hypot(flare, 1))
      card(b, i % 3 ? (i % 2 ? 'ivy' : 'ivy2') : 'young',
        [cx + out[0] * reach * size, cy + fall * size, z + out[2] * reach * size], way, out,
        { size: scale * size * (0.8 + 0.3 * r()), fold: 0.34, shade: [dark * 0.8, dark], colour: i % 11 === 4 ? 0xe0b070 : body[i % 4], flip: r() < 0.5 })
    }
  // The stalks come together at the binding, which is corded to the pole.
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + r()
    stem(b, [[x + 0.012 * cos(a * 2), y + 0.05 + 0.04 * r(), z + 0.012 * sin(a * 2), 0.007], [x + 0.012 * cos(a), y - 0.05, z + 0.012 * sin(a), 0.009],
      [cx + 0.1 * size * cos(a), cy + 0.06 * size, z + 0.1 * size * sin(a), 0.007]], 0x57422a, 3)
  }
  for (const dy of [-0.07, -0.045, -0.02]) b.cyl(x, y + dy, z, 0.036, 0.036, 0.02, 0xa58a60, 7)
}
