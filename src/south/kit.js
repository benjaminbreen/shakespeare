// A small kit for the stone, brick and timber buildings of the way down to
// Paul's Wharf. Everything draws into a craft.js Frame, so a whole street of
// buildings shares one mesh for each material, as the City's rows do.
//
// A facade has its own frame: local x runs along the wall from 0 to its
// length, y is the world height, and the wall looks out along local +z.
// Openings are real holes with reveals, so a window or a door has depth.
import * as T from 'three'
import { fall } from './plan.js'
import { scale } from '../places/craft.js'
import { tint } from '../players/geometry.js'

const { PI, sin, cos, max, min, abs, hypot, floor, sqrt, atan2 } = Math
export const both = [-1, 1]

// Tints laid over the City's stock textures. The textures carry the colour of
// the stone, brick or tile; these keep each material close to its own.
export const tone = {
  ashlar: 0xfbf1dc,
  dressing: 0xfff6e2,
  rag: 0xcfc6b4,
  flint: 0xa9a294,
  lime: 0xf7ecd4,
  wash: 0xf0dcb4,
  ochre: 0xe7c48e,
  brick: 0xf6d3bd,
  darkBrick: 0xd9ac98,
  tile: 0xf1c7ad,
  oldTile: 0xd6ab98,
  slate: 0x9ea3a8,
  lead: 0x6f7c84,
  seam: 0x8f9ca2,
  oak: 0x6b4531,
  greyOak: 0x8a7663,
  tar: 0x3a2a22,
  iron: 0x34302c,
  glass: 0x5e6c6d,
  dark: 0x241d19,
  soot: 0x4a4038,
  green: 0x4c5a33,
}

// Ground height under local u of the current facade.
let groundAt = () => 0

// One flat quad with texture coordinates in metres along and up the wall,
// so the courses of neighbouring quads line up.
export function quad(b, a, q, r, d, c, skin, uv) {
  const k = scale[skin] || [1, 1]
  let bin = b.bins.get(skin)
  if (!bin) b.bins.set(skin, (bin = { pos: [], norm: [], color: [], uv: [], index: [] }))
  const pts = [a, q, r, d].map((p) => new T.Vector3(...p).applyMatrix4(b.frame))
  const n = pts[1].clone().sub(pts[0]).cross(pts[3].clone().sub(pts[0]))
  if (n.lengthSq() < 1e-10) n.copy(pts[2]).sub(pts[1]).cross(pts[3].clone().sub(pts[1]))
  n.normalize()
  const start = bin.pos.length / 3,
    col = new T.Color(c)
  pts.forEach((p, i) => {
    bin.pos.push(p.x, p.y, p.z)
    bin.norm.push(n.x, n.y, n.z)
    bin.color.push(col.r, col.g, col.b)
    const t = uv ? uv[i] : [0, 0]
    bin.uv.push(t[0] / k[0], t[1] / k[1])
  })
  bin.index.push(start, start + 1, start + 2, start, start + 2, start + 3)
}
// A thin flat band in the plane z from point p to point q, [u, y], w wide.
export function strip(b, p, q, w, z, c, skin) {
  const dx = q[0] - p[0],
    dy = q[1] - p[1],
    l = hypot(dx, dy)
  const nx = (-dy / l) * (w / 2),
    ny = (dx / l) * (w / 2)
  quad(b, [p[0] - nx, p[1] - ny, z], [q[0] - nx, q[1] - ny, z], [q[0] + nx, q[1] + ny, z], [p[0] + nx, p[1] + ny, z], c, skin, [
    [p[0], p[1]],
    [q[0], q[1]],
    [q[0], q[1] + w],
    [p[0], p[1] + w],
  ])
}
// A quad in the facade plane z, from (u0, y0) to (u1, y1), its texture fixed to the wall.
export function plane(b, u0, y0, u1, y1, z, c, skin, lo0 = y0, lo1 = y0) {
  if (u1 - u0 < 1e-4 || y1 - max(lo0, lo1) < -1e-4) return
  quad(b, [u0, lo0, z], [u1, lo1, z], [u1, y1, z], [u0, y1, z], c, skin, [
    [u0, lo0],
    [u1, lo1],
    [u1, y1],
    [u0, y1],
  ])
}

// Run fn in the frame of a wall from world point p to q, [x, z]. The wall
// looks out to the right of the way from p to q on a plan with north up.
export function facade(b, p, q, fn) {
  const dx = q[0] - p[0],
    dz = q[1] - p[1],
    len = hypot(dx, dz)
  const saved = groundAt
  groundAt = (u) => fall(p[0] + (dx * u) / len)
  b.local(p[0], 0, p[1], atan2(-dz / len, dx / len), () => fn(len, groundAt))
  groundAt = saved
}
// The four walls of a plan [x, X, z, Z] as facade ends: n, s, e and w.
export function sides([x0, x1, z0, z1]) {
  return {
    n: [
      [x1, z1],
      [x1, z0],
    ],
    s: [
      [x0, z0],
      [x0, z1],
    ],
    e: [
      [x0, z1],
      [x1, z1],
    ],
    w: [
      [x1, z0],
      [x0, z0],
    ],
  }
}

// The half outline of an arch from the left jamb (t = 0) to the crown (t = 1).
// 'round', 'point' (two-centred) and 'four' (a flat Tudor arch).
export function curve(head, cx, half, spring, rise) {
  return (t) => {
    if (head === 'round') return [cx - half * cos((PI * t) / 2), spring + rise * sin((PI * t) / 2)]
    if (head === 'point') {
      const a = (t * PI) / 3
      return [cx - half * (2 * cos(a) - 1), spring + rise * (sin(a) / 0.866)]
    }
    // A four-centred arch: steep at the jamb, then a nearly straight run to a blunt point.
    return [cx - half * (1 - t), spring + rise * (0.78 * sqrt(1 - (1 - t) ** 2) + 0.22 * t)]
  }
}
const riseOf = (head, half) => (head === 'round' ? half : head === 'point' ? half * 1.25 : head === 'four' ? min(half * 0.42, 0.62) : 0)

// A wall with holes. base(u) is the foot of the wall, top its head. Each
// hole is { u0, u1, y0, y1, head, spring } where an arched hole is cut to its
// crown y1 and the wall fills back the spandrels above the springing.
export function pierced(b, len, top, holes, c, skin, base = groundAt, from = 0) {
  const xs = new Set([from, len])
  for (const h of holes) xs.add(max(from, h.u0)).add(min(len, h.u1))
  const cuts = [...xs].sort((a, b) => a - b)
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i],
      q = cuts[i + 1]
    if (q - a < 1e-4) continue
    const m = (a + q) / 2
    const here = holes.filter((h) => h.u0 <= m && h.u1 >= m).sort((p, r) => p.y0 - r.y0)
    let y = null
    for (const h of here) {
      if (y === null) plane(b, a, 0, q, h.y0, 0, c, skin, base(a) - 0.4, base(q) - 0.4)
      else plane(b, a, y, q, h.y0, 0, c, skin)
      y = h.y1
    }
    if (y === null) plane(b, a, 0, q, top, 0, c, skin, base(a) - 0.4, base(q) - 0.4)
    else plane(b, a, y, q, top, 0, c, skin)
  }
  for (const h of holes) if (h.head && h.head !== 'flat') spandrels(b, h, 0, c, skin)
}
// Fill between an arch and the square corners of its hole, in the plane z.
function spandrels(b, h, z, c, skin, n = 6) {
  const half = (h.u1 - h.u0) / 2,
    cx = h.u0 + half
  const k = curve(h.head, cx, half, h.spring, h.y1 - h.spring)
  for (const s of both)
    for (let i = 0; i < n; i++) {
      const [u, v] = k(i / n),
        [U, V] = k((i + 1) / n)
      const p = [cx + s * (u - cx), v],
        r = [cx + s * (U - cx), V]
      const a = s < 0 ? p : r,
        e = s < 0 ? r : p
      quad(b, [a[0], a[1], z], [e[0], e[1], z], [e[0], h.y1, z], [a[0], h.y1, z], c, skin, [
        [a[0], a[1]],
        [e[0], e[1]],
        [e[0], h.y1],
        [a[0], h.y1],
      ])
    }
}

// An opening: the reveals round a hole and what fills it. o.fill is 'glass',
// 'door', 'gate', 'dark' or 'louvre'. Returns the hole for pierced().
// o: u (centre), y (sill or threshold), w, h (to the crown), head, depth,
// lights, transom, dress (colour of the reveals), frame ('stone' or 'oak').
export function hole(o) {
  const half = o.w / 2,
    head = o.head || 'flat'
  const rise = riseOf(head, half)
  return { u0: o.u - half, u1: o.u + half, y0: o.y, y1: o.y + o.h, head, spring: o.y + o.h - rise, o }
}
export function opening(b, hl) {
  const { o } = hl
  const d = o.depth ?? 0.32,
    dress = o.dress ?? tone.dressing,
    skin = o.skin ?? 'stone'
  const { u0, u1, y0, y1, head, spring } = hl
  const half = (u1 - u0) / 2,
    cx = u0 + half
  // Jambs, sill and head, from the wall face back to the fill.
  plane2(b, [u0, y0, 0], [u0, y0, -d], [u0, spring, -d], [u0, spring, 0], dress, skin)
  plane2(b, [u1, y0, -d], [u1, y0, 0], [u1, spring, 0], [u1, spring, -d], dress, skin)
  plane2(b, [u0, y0, 0], [u1, y0, 0], [u1, y0, -d], [u0, y0, -d], tint(dress, 0.92), skin)
  if (head === 'flat') plane2(b, [u0, y1, -d], [u1, y1, -d], [u1, y1, 0], [u0, y1, 0], tint(dress, 0.7), skin)
  else {
    const k = curve(head, cx, half, spring, y1 - spring),
      n = 6
    for (const s of both)
      for (let i = 0; i < n; i++) {
        const [u, v] = k(i / n),
          [U, V] = k((i + 1) / n)
        const p = [cx + s * (u - cx), v],
          r = [cx + s * (U - cx), V]
        const [a, e] = s < 0 ? [p, r] : [r, p]
        plane2(b, [a[0], a[1], 0], [e[0], e[1], 0], [e[0], e[1], -d], [a[0], a[1], -d], tint(dress, 0.78), skin)
      }
  }
  const fill = o.fill ?? 'glass'
  const back = -d
  if (fill === 'glass' || fill === 'louvre' || fill === 'dark') {
    const glassy = fill === 'glass'
    const c = glassy ? (o.glass ?? tone.glass) : fill === 'dark' ? tone.dark : 0x2a2522
    const s = glassy ? 'glass' : 'base'
    plane(b, u0, y0, u1, spring, back, c, s)
    if (head !== 'flat') spandrelsBack(b, hl, back, c, s)
    if (fill === 'louvre')
      for (let y = y0 + 0.2; y < spring - 0.05; y += 0.24) b.box(cx, y, back + 0.07, u1 - u0, 0.035, 0.16, 0x5f4a3a, [-0.5, 0, 0], 'wood')
    if (glassy) mullions(b, hl, back, o)
  } else if (fill === 'door' || fill === 'gate') door(b, hl, back, o)
  // The threshold or sill: a worn stone across the foot of the opening.
  if (fill === 'door' || fill === 'gate') {
    b.box(cx, y0 - 0.06, -d / 2 + 0.06, u1 - u0 + 0.06, 0.14, d + 0.14, 0xbdb3a2, null, 'stone')
    b.box(cx, y0 + 0.012, -d / 2 + 0.08, (u1 - u0) * 0.55, 0.012, d * 0.7, 0x8f8676, null, 'stone')
  } else if (o.sill !== false) b.box(cx, y0 - 0.05, 0.04, u1 - u0 + 0.22, 0.1, 0.16, tint(dress, 0.96), null, 'stone')
  // A hood mould over the head, returned at the ends.
  if (o.label) {
    if (head === 'flat') {
      b.box(cx, y1 + 0.09, 0.05, u1 - u0 + 0.36, 0.12, 0.12, dress, null, 'stone')
      for (const s of both) b.box(cx + s * (half + 0.12), y1 - 0.12, 0.05, 0.12, 0.34, 0.12, dress, null, 'stone')
    } else {
      const k = curve(head, cx, half + 0.12, spring, y1 - spring + 0.12)
      for (const s of both)
        for (let i = 0; i < 4; i++) {
          const [u, v] = k(i / 4),
            [U, V] = k((i + 1) / 4)
          b.beam([cx + s * (u - cx), v, 0.05], [cx + s * (U - cx), V, 0.05], 0.11, 0.12, dress, 'stone')
        }
    }
  }
  // A dressed surround in brick or plastered walls.
  if (o.surround)
    for (const s of both) b.box(cx + s * (half + 0.09), (y0 + spring) / 2, 0.012, 0.18, spring - y0, 0.04, o.surround, null, 'stone')
}
function plane2(b, a, q, r, d, c, skin) {
  const len = (p, s) => hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2])
  const w = len(a, q),
    h = len(q, r)
  quad(b, a, q, r, d, c, skin, [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ])
}
function spandrelsBack(b, hl, z, c, s) {
  // The fill under the arch at the back of the reveal, in level strips.
  const half = (hl.u1 - hl.u0) / 2,
    cx = hl.u0 + half
  const k = curve(hl.head, cx, half, hl.spring, hl.y1 - hl.spring),
    n = 6
  for (let i = 0; i < n; i++) {
    const [u, v] = k(i / n),
      [U, V] = k((i + 1) / n)
    quad(b, [u, v, z], [2 * cx - u, v, z], [2 * cx - U, V, z], [U, V, z], c, s, [
      [u, v],
      [2 * cx - u, v],
      [2 * cx - U, V],
      [U, V],
    ])
  }
}
// Stone mullions and a transom, with a small arched head to each light.
// In an arched window the mullions run up into the head as panel tracery.
function mullions(b, hl, back, o) {
  const { u0, u1, y0, y1, head, spring } = hl
  const n = o.lights ?? 2,
    w = (u1 - u0) / n,
    c = o.mullion ?? o.dress ?? tone.dressing
  const z = back + 0.07,
    t = o.timber ? 0.075 : 0.11
  const skin = o.timber ? 'wood' : 'stone'
  const k = head === 'flat' ? null : curve(head, (u0 + u1) / 2, (u1 - u0) / 2, spring, y1 - spring)
  const cx = (u0 + u1) / 2
  // Height of the arch over u, from samples along its outline.
  const crownAt = (u) => {
    if (!k) return y1
    let best = spring,
      gap = Infinity
    for (let i = 0; i <= 48; i++) {
      const [p, v] = k(i / 48),
        g = abs(abs(p - cx) - abs(u - cx))
      if (g < gap) {
        gap = g
        best = v
      }
    }
    return best
  }
  for (let i = 1; i < n; i++) {
    const u = u0 + i * w,
      top = crownAt(u)
    b.box(u, (y0 + top) / 2, z, t, top - y0, 0.14, c, null, skin)
  }
  const tr = o.transom ?? (spring - y0 > 1.9 ? y0 + (spring - y0) * 0.62 : null)
  if (tr) b.box((u0 + u1) / 2, tr, z, u1 - u0, t * 0.9, 0.13, c, null, skin)
  // Each light ends in a small arched head below the transom and the head.
  if (o.cusps !== false && !o.timber)
    for (const level of [spring]) {
      const r = w / 2 - t / 2,
        rise = min(r * 0.9, 0.3)
      for (let i = 0; i < n; i++) {
        const cx = u0 + (i + 0.5) * w
        const h = { u0: cx - r, u1: cx + r, y1: level, spring: level - rise, head: 'four' }
        spandrels(b, h, z - 0.01, c, 'stone', 3)
      }
    }
  // Leading. The glass texture draws the quarries; a dark bar marks each saddle bar.
  for (let y = y0 + 0.42; y < spring - 0.1; y += 0.42) plane(b, u0, y - 0.01, u1, y + 0.01, back + 0.02, 0x2c2a2a, 'base')
}
// Boarded leaves on strap hinges, a wicket in a gate, a ring to lift the latch.
function door(b, hl, back, o) {
  const { u0, u1, y0, head, spring, y1 } = hl
  const c = o.leaf ?? tone.oak,
    z = back
  plane(b, u0, y0, u1, spring, z, c, 'wood')
  if (head !== 'flat') spandrelsBack(b, hl, z, c, 'wood')
  const w = u1 - u0,
    boards = max(3, floor(w / 0.18))
  for (let i = 1; i < boards; i++) {
    const u = u0 + (i * w) / boards
    b.box(u, (y0 + spring) / 2, z + 0.012, 0.018, spring - y0, 0.02, tint(c, 0.55))
  }
  const leaves = o.fill === 'gate' || w > 1.6 ? 2 : 1
  if (leaves === 2) b.box((u0 + u1) / 2, (y0 + y1) / 2, z + 0.03, 0.07, y1 - y0, 0.05, tint(c, 0.6), null, 'wood')
  for (const y of [y0 + 0.32, (y0 + spring) / 2, spring - 0.3])
    for (let l = 0; l < leaves; l++) {
      const a = leaves === 2 ? (l ? u1 : u0) : u0,
        dir = l ? -1 : 1
      const len = (leaves === 2 ? w / 2 : w) * 0.72
      b.box(a + (dir * len) / 2 + dir * 0.05, y, z + 0.035, len, 0.06, 0.025, tone.iron, null, 'metal')
      b.box(a + dir * (len + 0.05), y, z + 0.035, 0.11, 0.11, 0.025, tone.iron, [0, 0, PI / 4], 'metal')
    }
  // A wicket in one leaf of a gate, and a ring to lift the latch.
  if (o.fill === 'gate') {
    const ww = min(0.9, w / 2 - 0.25)
    const wu = (u0 + u1) / 2 + w / 4
    b.box(wu, y0 + 0.08 + 1.75 / 2, z + 0.05, ww, 1.75, 0.03, tint(c, 0.82), null, 'wood')
    for (const s of both) b.box(wu + (s * ww) / 2, y0 + 0.08 + 1.75 / 2, z + 0.06, 0.05, 1.75, 0.03, tint(c, 0.5), null, 'wood')
    b.box(wu, y0 + 0.08 + 1.75, z + 0.06, ww + 0.05, 0.05, 0.03, tint(c, 0.5), null, 'wood')
  }
  const ring = leaves === 2 ? (u0 + u1) / 2 - 0.22 : u1 - 0.22
  b.cyl(ring, y0 + 1.05, z + 0.07, 0.07, 0.07, 0.025, tone.iron, 10, [PI / 2, 0, 0], 'metal')
  b.box(ring, y0 + 1.12, z + 0.045, 0.06, 0.06, 0.02, tone.iron, null, 'metal')
}

// A stepped buttress against a wall at local u, from the ground to height h.
export function buttress(b, u, h, w = 0.7, d = 0.9, c = tone.ashlar, skin = 'stone', base = groundAt(u)) {
  let y = base - 0.3,
    k = 1
  for (const [f, dd] of [
    [0.42, d],
    [0.34, d * 0.78],
    [0.24, d * 0.56],
  ]) {
    const top = base + h * (f === 0.42 ? 0.42 : f === 0.34 ? 0.76 : 1)
    b.box(u, (y + top) / 2, dd / 2, w * k, top - y, dd, c, null, skin)
    b.box(u, top + 0.02, dd / 2 + 0.02, w * k + 0.06, 0.12, dd + 0.06, tint(c, 0.92), [0.5, 0, 0], skin)
    y = top
    k *= 0.94
  }
}
// A course or set-off along the wall: a projecting band at y.
export function course(b, u0, u1, y, c = tone.dressing, h = 0.16, d = 0.12) {
  b.box((u0 + u1) / 2, y, d / 2, u1 - u0, h, d, c, null, 'stone')
}
// A chamfered plinth along a wall whose foot follows the ground, level on top.
export function plinth(b, u0, u1, top, c = tone.rag, d = 0.14) {
  const lo0 = groundAt(u0) - 0.4,
    lo1 = groundAt(u1) - 0.4
  plane(b, u0, lo0, u1, top, d, c, 'stone', lo0, lo1)
  quad(b, [u0, top, d], [u1, top, d], [u1, top + 0.12, 0], [u0, top + 0.12, 0], tint(c, 1.08), 'stone')
  for (const [u, s] of [
    [u0, -1],
    [u1, 1],
  ])
    quad(b, [u, lo0, 0], [u, lo0, d], [u, top, d], [u, top, 0], tint(c, 0.85), 'stone')
}
// Quoins: long and short dressed blocks up the corner at u.
export function quoins(b, u, y0, y1, side, c = tone.dressing) {
  let y = y0,
    i = 0
  while (y < y1 - 0.1) {
    const h = min(0.32, y1 - y)
    const w = i % 2 ? 0.32 : 0.55
    plane(b, side < 0 ? u : u - w, y + 0.01, side < 0 ? u + w : u, y + h - 0.01, 0.03, c, 'stone')
    y += h
    i++
  }
}
// Battlements along a wall head: a coping course and merlons.
export function battlement(b, u0, u1, y, c = tone.ashlar, merlon = 0.75) {
  b.box((u0 + u1) / 2, y + 0.35, -0.1, u1 - u0, 0.7, 0.45, c, null, 'stone')
  b.box((u0 + u1) / 2, y + 0.72, -0.1, u1 - u0 + 0.06, 0.1, 0.55, tint(c, 1.05), null, 'stone')
  const n = max(2, floor((u1 - u0) / (merlon * 2)))
  const p = (u1 - u0) / n
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + 0.5) * p
    b.box(u, y + 1.12, -0.1, p * 0.5, 0.7, 0.45, c, null, 'stone')
    b.box(u, y + 1.5, -0.1, p * 0.5 + 0.06, 0.08, 0.52, tint(c, 1.05), null, 'stone')
  }
}
// A plain parapet with a coping.
export function parapet(b, u0, u1, y, h = 0.8, c = tone.ashlar) {
  b.box((u0 + u1) / 2, y + h / 2, -0.12, u1 - u0, h, 0.4, c, null, 'stone')
  b.box((u0 + u1) / 2, y + h + 0.05, -0.12, u1 - u0 + 0.08, 0.1, 0.52, tint(c, 1.06), null, 'stone')
}

// Timber framing over a plastered wall: posts, rails at each floor and the
// sill, studs between, and a brace in the end panels. Members stand 3 cm proud.
export function framing(b, u0, u1, y0, y1, { storeys = [], studs = 0.62, c = tone.oak, braces = true, holes = [] } = {}) {
  const z = 0.03
  const rails = [y0, ...storeys, y1]
  const clear = (a, e, p, q) => !holes.some((h) => h.u1 > a - 0.06 && h.u0 < e + 0.06 && h.y1 > p && h.y0 < q)
  for (const y of rails) b.box((u0 + u1) / 2, y, z, u1 - u0, 0.2, 0.08, c, null, 'wood')
  for (let j = 0; j < rails.length - 1; j++) {
    const a = rails[j],
      e = rails[j + 1]
    const n = max(2, Math.round((u1 - u0) / studs))
    for (let i = 0; i <= n; i++) {
      const u = u0 + ((u1 - u0) * i) / n
      const end = i === 0 || i === n
      if (!end && !clear(u, u, a + 0.1, e - 0.1)) continue
      b.box(u, (a + e) / 2, z, end ? 0.22 : 0.13, e - a, 0.07, c, null, 'wood')
    }
    if (braces && e - a > 1.6)
      for (const s of both) {
        const u = s < 0 ? u0 + 0.1 : u1 - 0.1,
          v = u - s * min(1.4, (u1 - u0) / 3)
        if (clear(min(u, v), max(u, v), a, e)) b.beam([u, a + 0.15, z + 0.01], [v, e - 0.15, z + 0.01], 0.14, 0.06, c, 'wood')
      }
  }
}

// A pitched roof over a wall head at height y, with its ridge along local x
// from 0 to len, the walls at z = 0 and z = -span (a facade frame looking out
// at z = 0). Tiles or lead, a ridge, and either coped gables or bargeboards.
export function roof(b, len, span, y, o = {}) {
  const { pitch = 0.95, skin = 'tiles', c = tone.tile, eave = 0.35, ends = 'barge', wall = tone.lime, wallSkin = 'plaster', hip = false } = o
  const rise = (span / 2) * pitch,
    mid = -span / 2,
    top = y + rise
  const drop = (rise * eave) / (span / 2)
  const L0 = ends === 'coped' ? 0 : -0.25,
    L1 = ends === 'coped' ? len : len + 0.25
  const h0 = hip ? span / 2 : 0
  for (const s of both) {
    const ez = s > 0 ? eave : -span - eave
    const pts = s > 0 ? [[L1, y - drop, ez], [L0, y - drop, ez], [L0 + h0, top, mid], [L1 - h0, top, mid]] : [[L0, y - drop, ez], [L1, y - drop, ez], [L1 - h0, top, mid], [L0 + h0, top, mid]]
    const slope = hypot(rise + drop, span / 2 + eave)
    quad(b, ...pts, c, skin, s > 0 ? [[L1, 0], [L0, 0], [L0 + h0, slope], [L1 - h0, slope]] : [[L0, 0], [L1, 0], [L1 - h0, slope], [L0 + h0, slope]])
    // The eaves board and the shadow line under it.
    b.box(len / 2, y - drop - 0.06, ez, L1 - L0, 0.14, 0.06, tint(tone.oak, 0.8), null, 'wood')
  }
  if (skin === 'tiles') b.box((L0 + h0 + L1 - h0) / 2, top + 0.06, mid, L1 - L0 - 2 * h0 + 0.1, 0.16, 0.26, tint(c, 0.85), [0, 0, 0], 'tiles')
  else {
    b.box((L0 + L1) / 2, top + 0.04, mid, L1 - L0, 0.1, 0.16, tone.seam)
    const n = floor((L1 - L0) / 0.8)
    for (let i = 1; i < n; i++)
      for (const s of both) {
        const u = L0 + ((L1 - L0) * i) / n
        b.beam([u, y - drop + 0.03, s > 0 ? eave : -span - eave], [u, top + 0.03, mid], 0.05, 0.05, tone.seam)
      }
  }
  if (hip) {
    for (const u of [L0, L1]) {
      const inward = u === L0 ? 1 : -1
      quad(b, [u, y - drop, eave], [u, y - drop, -span - eave], [u + inward * h0, top, mid], [u + inward * h0, top, mid], c, skin, [[0, 0], [span, 0], [span / 2, hypot(rise, h0)], [span / 2, hypot(rise, h0)]])
    }
    return top
  }
  // Gable ends.
  for (const u of [0, len]) {
    quad(b, [u, y, 0], [u, y, -span], [u, top, mid], [u, top, mid], wall, wallSkin, [
      [0, y],
      [span, y],
      [span / 2, top],
      [span / 2, top],
    ])
    if (ends === 'coped')
      for (const s of both) {
        const ez = s > 0 ? 0.15 : -span - 0.15
        b.beam([u, y + 0.05, ez], [u, top + 0.2, mid], 0.26, 0.5, tone.dressing, 'stone')
      }
    else
      for (const s of both) {
        const ez = s > 0 ? eave : -span - eave,
          uu = u === 0 ? L0 : L1
        b.beam([uu, y - drop, ez], [uu, top + 0.05, mid], 0.26, 0.05, tone.oak, 'wood')
      }
    if (ends === 'coped') b.box(u, top + 0.45, mid, 0.3, 0.5, 0.3, tone.dressing, null, 'stone')
  }
  return top
}
// A lead roof of low pitch behind a parapet, with rolls down the slope.
export function leads(b, len, span, y, pitch = 0.25) {
  return roof(b, len, span, y, { pitch, skin: 'plaster', c: tone.lead, eave: -0.1, ends: 'coped' })
}

// A brick chimney stack from y0 to y1 at (x, z) in the current frame, with
// oversailing courses and one or more shafts.
export function chimney(b, x, z, y0, y1, { shafts = 2, c = 0xf3c9ad, w = 1.1, d = 0.7 } = {}) {
  b.box(x, (y0 + y1) / 2, z, w, y1 - y0, d, c, null, 'brick')
  b.box(x, y1, z, w + 0.16, 0.14, d + 0.16, tint(c, 0.9), null, 'brick')
  const p = w / shafts
  for (let i = 0; i < shafts; i++) {
    const u = x - w / 2 + p * (i + 0.5)
    b.cyl(u, y1 + 0.55, z, 0.17, 0.19, 1, c, 8, [0, PI / 8, 0], 'brick')
    b.cyl(u, y1 + 1.08, z, 0.22, 0.2, 0.1, tint(c, 0.85), 8, [0, PI / 8, 0], 'brick')
    b.cyl(u, y1 + 1.135, z, 0.12, 0.12, 0.02, 0x221d1a, 8, [0, PI / 8, 0])
  }
}

// A range on the plan [x, X, z, Z], h metres from its floor to the wall
// head, stepped down the hill as the blockout's ranges were: a range whose
// ridge runs down the slope is cut into lengths, each floored at its upper
// end, with a plinth to the ground below. o.faces maps a side (n, s, e, w)
// to a function that returns the openings of that wall. It is given the
// length of the wall, its floor and head, and at(v) for the local u of a
// world x (on e and w walls) or z (on n and s walls).
export function hall(b, plan, h, o = {}) {
  const [x0, x1, z0, z1] = plan
  const { wall = tone.lime, skin = 'plaster', step = 10, base = 0.45 } = o
  const alongX = (o.ridge ?? (x1 - x0 >= z1 - z0 ? 'x' : 'z')) === 'x'
  const n = alongX && fall(x1) - fall(x0) > 0.6 ? Math.ceil((x1 - x0) / step) : 1
  const tops = []
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n,
      c = x0 + ((x1 - x0) * (i + 1)) / n
    const floorY = fall(c),
      top = floorY + h
    tops.push(top)
    const ends = sides([a, c, z0, z1])
    for (const side of ['n', 's', 'e', 'w']) {
      // A wall that faces a closed court, out of every line of sight, is left out.
      if (o.skip?.includes(side)) continue
      const inner = (side === 'n' && i < n - 1) || (side === 's' && i > 0)
      const [p, q] = ends[side]
      facade(b, p, q, (len, g) => {
        const at = (v) => (side === 'e' ? v - a : side === 'w' ? c - v : side === 'n' ? z1 - v : v - z0)
        const f = { len, floor: floorY, top, i, n, ground: g, at, inner }
        const holes = (!inner && o.faces?.[side]?.(f)) || []
        const list = (f.holes = holes.map((x) => (x.o ? x : hole(x))))
        pierced(b, len, top, list, wall, skin)
        for (const hl of list) opening(b, hl)
        if (!inner) {
          plinth(b, 0, len, floorY + base, o.plinth ?? tone.rag)
          // Quoins only at the true corners, not where one length steps down to the next.
          const first = side === 'e' ? i === 0 : side === 'w' ? i === n - 1 : true,
            last = side === 'e' ? i === n - 1 : side === 'w' ? i === 0 : true
          if (o.quoins)
            for (const [u, s, k] of [
              [0, -1, first],
              [len, 1, last],
            ])
              if (k) quoins(b, u, floorY + base, top, s, o.quoins)
          o.dress?.(side, f)
        }
        if (o.parapet && !inner) {
          if (o.parapet === 'battle') battlement(b, -0.2, len + 0.2, top, o.parapetTone ?? tone.ashlar)
          else parapet(b, -0.2, len + 0.2, top, 0.8, o.parapetTone ?? tone.ashlar)
        }
        if (o.cornice && !inner) course(b, -0.1, len + 0.1, top - 0.08, o.cornice, 0.2, 0.18)
      })
    }
    // The roof, in the frame of the east wall for a ridge along x, of the south wall otherwise.
    const r = o.roof ?? {}
    const [p, q] = alongX ? ends.e : ends.s
    facade(b, p, q, (len) => {
      const span = alongX ? z1 - z0 : c - a
      const y = o.parapet ? top - 0.1 : top
      if (r.flat) leads(b, len, span, y, 0.2)
      else roof(b, len, span, y, { wall, wallSkin: skin, ends: o.parapet ? 'coped' : 'barge', ...r })
    })
  }
  for (const [x, z, above = 1.2, opts] of o.chimneys || []) {
    const i = n === 1 ? 0 : Math.min(n - 1, Math.max(0, floor(((x - x0) / (x1 - x0)) * n)))
    const span = alongX ? z1 - z0 : x1 - x0
    chimney(b, x, z, tops[i] - 1, tops[i] + (span / 2) * ((o.roof?.pitch ?? 0.95)) + above, opts)
  }
  return tops
}

// A parish church tower of the kind most common in the City before the Fire:
// a level embattled parapet without pinnacles, a stair turret at one corner
// rising a little above it, and buttresses stopping at the string course
// under the belfry stage (Schofield, after the Kentish towers). w is the
// side, h the height from the highest ground under it to the wall head.
export function kentish(b, cx, cz, w, h, o = {}) {
  const { c = tone.rag, turret = 'ne', windows = [], door = null, inset = 0, crown = 'battle' } = o
  const x0 = cx - w / 2,
    x1 = cx + w / 2,
    z0 = cz - w / 2,
    z1 = cz + w / 2
  const g = max(fall(x0), fall(x1)),
    top = g + h,
    stage = top - 4.4
  const ends = sides([x0, x1, z0, z1])
  for (const side of ['n', 's', 'e', 'w']) {
    const [p, q] = ends[side]
    facade(b, p, q, (len, ground) => {
      const holes = [hole({ u: len / 2, y: stage + 0.8, w: 1.4, h: 2.5, head: 'point', fill: 'louvre', depth: 0.5, label: true })]
      if (windows.includes(side)) holes.push(hole({ u: len / 2, y: g + h * 0.42, w: 0.55, h: 1.2, head: 'point', fill: 'dark', depth: 0.4 }))
      if (door === side) holes.push(hole({ u: len / 2, y: ground(len / 2) + 0.02, w: 1.4, h: 3.0, head: 'point', fill: 'door', depth: 0.7, label: true }))
      pierced(b, len, top, holes, c, 'stone')
      for (const hl of holes) opening(b, hl)
      plinth(b, 0, len, max(ground(0), ground(len)) + 0.6, tone.rag)
      course(b, -0.05, len + 0.05, stage, tone.dressing, 0.2, 0.18)
      course(b, -0.05, len + 0.05, top - 0.1, tone.dressing, 0.18, 0.2)
      if (crown === 'battle') battlement(b, -0.05, len + 0.05, top, c, 0.6)
      else parapet(b, -0.05, len + 0.05, top, 0.9, c)
      for (const u of [0.35, len - 0.35]) buttress(b, u, stage - ground(u) - 0.2, 0.7, 0.85, c)
    })
  }
  b.box(cx, top - 0.05, cz, w - 0.3, 0.1, w - 0.3, tone.lead)
  // The stair turret, eight-sided, set on the corner and rising above the parapet.
  const sx = turret.includes('n') ? x1 : x0,
    sz = turret.includes('e') ? z1 : z0
  const r = 1.05,
    tx = sx + (sx > cx ? -0.25 - inset : 0.25 + inset),
    tz = sz + (sz > cz ? 0.55 : -0.55)
  const lo = fall(tx) - 0.4
  b.cyl(tx, (lo + top + 2.0) / 2, tz, r, r, top + 2.0 - lo, c, 8, [0, PI / 8, 0], 'stone')
  b.cyl(tx, top + 2.1, tz, r + 0.12, r + 0.12, 0.2, tone.dressing, 8, [0, PI / 8, 0], 'stone')
  for (let i = 0; i < 8; i += 2) {
    const a = (i * PI) / 4
    b.box(tx + cos(a) * r * 0.9, top + 2.55, tz + sin(a) * r * 0.9, 0.5, 0.7, 0.32, c, [0, -a, 0], 'stone')
  }
  for (let k = 0; k < 4; k++) {
    const a = atan2(tz - cz, tx - cx)
    b.box(tx + cos(a) * (r - 0.02), lo + 3 + k * (h / 4), tz + sin(a) * (r - 0.02), 0.1, 0.55, 0.14, tone.dark, [0, -a, 0])
  }
  return top
}

// A timber oriel on a wall: a glazed bay standing out d from the wall face
// at u, from y to y + h, on a moulded bracket, under a lead cap.
export function oriel(b, u, y, w, h, d = 0.7, c = tone.oak) {
  const lights = Math.max(2, Math.round(w / 0.45))
  plane(b, u - w / 2, y, u + w / 2, y + h, d, tone.glass, 'glass')
  for (const s of both) {
    const x = u + (s * w) / 2
    quad(b, [x, y, 0], [x, y, d], [x, y + h, d], [x, y + h, 0], tone.glass, 'glass', [
      [0, y],
      [d, y],
      [d, y + h],
      [0, y + h],
    ])
    b.box(x, y + h / 2, d, 0.12, h + 0.1, 0.12, c, null, 'wood')
    b.box(x, y + h / 2, d / 2, 0.08, 0.08, d, c, null, 'wood')
  }
  for (let i = 1; i < lights; i++) b.box(u - w / 2 + (i * w) / lights, y + h / 2, d + 0.01, 0.06, h, 0.06, c, null, 'wood')
  b.box(u, y + h * 0.6, d + 0.01, w, 0.07, 0.07, c, null, 'wood')
  for (let k = 0.42; k < h; k += 0.42) b.box(u, y + k * 0.999, d + 0.004, w, 0.015, 0.012, 0x2c2a2a)
  // The sill, the bracket under it, and the cap.
  b.box(u, y - 0.08, d / 2, w + 0.2, 0.16, d + 0.12, c, null, 'wood')
  quad(b, [u - w / 2, y - 0.16, d + 0.06], [u + w / 2, y - 0.16, d + 0.06], [u + w / 2 - 0.3, y - 0.9, 0], [u - w / 2 + 0.3, y - 0.9, 0], tint(c, 0.85), 'wood', [
    [0, 0],
    [w, 0],
    [w - 0.3, 1],
    [0.3, 1],
  ])
  for (const s of both) b.beam([u + s * (w / 2 - 0.1), y - 0.9, 0.02], [u + s * (w / 2 - 0.05), y - 0.16, d], 0.12, 0.12, c, 'wood')
  quad(b, [u - w / 2 - 0.1, y + h + 0.1, d + 0.12], [u + w / 2 + 0.1, y + h + 0.1, d + 0.12], [u + w / 2 + 0.1, y + h + 0.55, 0], [u - w / 2 - 0.1, y + h + 0.55, 0], tone.lead, 'plaster', [
    [0, 0],
    [w, 0],
    [w, 1],
    [0, 1],
  ])
  b.box(u, y + h + 0.05, d / 2, w + 0.12, 0.12, d + 0.1, c, null, 'wood')
}
