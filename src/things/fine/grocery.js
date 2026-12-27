// The close look at what grocers, chandlers, fruiterers and market people
// sell: grains, spices, candles, casks, baskets, roots and herbs. Metres.
// Nothing here is drawn in the street. Many small pieces are gathered into one
// mesh with a colour at every point (lot), so that hundreds of grains cost
// only their own few triangles.
import { Color, Euler, Quaternion, Vector3 } from 'three'
import { raw } from '../../players/geometry.js'
import { tinted, tone, path, tube, tipped } from '../../places/shapes.js'
import { of, on, strokes, merchant, tally, stitches, wasp, ladybird } from './details.js'

const { sin, cos, abs, min, max, sqrt, floor, round, hypot, PI } = Math
const TAU = PI * 2

// A number from 0 to 1 that belongs to a place.
export const chance = (a, b = 0, c = 0) => {
  const v = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return v - floor(v)
}

// ---- small shapes, a metre across

const G = (1 + sqrt(5)) / 2
const icoP = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]]
  .map((p) => p.map((v) => (v / hypot(1, G)) * 0.5))
const icoF = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]
const lumpy = (rough, seed = 0) => ({ p: icoP.map((p, i) => p.map((v) => v * (1 + rough * (chance(i, seed) - 0.5) * 2))), f: icoF })
const oct = { p: [[0.5, 0, 0], [-0.5, 0, 0], [0, 0.5, 0], [0, -0.5, 0], [0, 0, 0.5], [0, 0, -0.5]], f: [0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0, 4, 3, 0, 1, 3, 4, 5, 3, 1, 0, 3, 5] }
// A cube with flat faces, for crystals.
const cube = (() => {
  const p = [], f = []
  for (let k = 0; k < 3; k++)
    for (const s of [-1, 1]) {
      const first = p.length
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const q = [0, 0, 0]
        q[k] = s * 0.5, q[(k + 1) % 3] = a * 0.5, q[(k + 2) % 3] = b * 0.5
        p.push(q)
      }
      f.push(...(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => i + first))
    }
  return { p, f }
})()
// A ball with rings, for fruit and bulbs: shape(v, angle) gives the radius.
function ball(shape, n = 14, m = 9) {
  const p = [], f = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const lat = (j / m - 0.5) * PI, a = (i / n) * TAU, y = sin(lat) * 0.5, r = cos(lat) * 0.5 * shape(j / m, a)
      p.push([sin(a) * r, y, cos(a) * r])
      if (i && j) {
        const k = j * (n + 1) + i
        f.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    }
  return { p, f }
}

// Draw on an upright face that looks a round from the front: x to the right,
// y out of it and z down it.
export const facing = (b, [x, y, z], a, fn) => tipped(b, x, y, z, PI / 2, a, 0, fn)

// ---- a lot: many pieces in one mesh

const ink = new Color(), q = new Quaternion(), e = new Euler(), v = new Vector3()
export function lot() {
  const pos = [], tint = [], index = []
  const point = (p, c, k = 1) => (pos.push(p[0], p[1], p[2]), tint.push(c[0] * k, c[1] * k, c[2] * k))
  const rgb = (color) => ink.set(color).toArray()
  const L = {
    // A shape, scaled, turned and set down. `light(x, y, z)` shades it.
    put(shape, x, y, z, w, h, d, rot, color, light) {
      const c = rgb(color), first = pos.length / 3
      if (rot) q.setFromEuler(e.set(rot[0], rot[1], rot[2], 'YXZ'))
      else q.identity()
      for (const [a, b, g] of shape.p) {
        v.set(a * w, b * h, g * d).applyQuaternion(q)
        point([x + v.x, y + v.y, z + v.z], c, light ? light(a, b, g) : 1)
      }
      for (const i of shape.f) index.push(first + i)
    },
    // A rod, cord or stem through a line of points.
    line(pts, radius, color, sides = 4, shade) {
      const c = rgb(color), first = pos.length / 3, last = pts.length - 1
      for (let j = 0; j <= last; j++) {
        const a = pts[max(0, j - 1)], b = pts[min(last, j + 1)]
        let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
        const len = hypot(...t) || 1
        t = t.map((s) => s / len)
        const up = abs(t[1]) > 0.93 ? [1, 0, 0] : [0, 1, 0]
        let s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]
        const sl = hypot(...s) || 1
        s = s.map((n) => n / sl)
        const u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]
        const r = typeof radius === 'function' ? radius(j / last) : radius
        for (let i = 0; i < sides; i++) {
          const g = (i / sides) * TAU
          point([0, 1, 2].map((m) => pts[j][m] + r * (cos(g) * s[m] + sin(g) * u[m])), c, shade ? shade(i / sides, j / last) : 1)
        }
        if (j)
          for (let i = 0; i < sides; i++) {
            const o = first + j * sides + i, n = first + j * sides + ((i + 1) % sides)
            index.push(o - sides, n - sides, n, o - sides, n, o)
          }
      }
    },
    // A leaf from its stalk to its tip, both faces, with a paler midrib.
    // `side` is half its width, as a direction; `cup` lifts the edges.
    leaf(root, tip, side, color, { cup = 0, frill = 0, rib = 1.35, steps = 4 } = {}) {
      const c = rgb(color)
      for (const face of [1, -1]) {
        const first = pos.length / 3
        for (let j = 0; j <= steps; j++) {
          const t = j / steps, wide = sin(PI * (0.06 + 0.9 * t)) ** 0.8 * (1 + frill * sin(j * 4.3 + tip[0] * 900))
          for (const s of [-1, 0, 1]) {
            const k = (s ? 0.92 + 0.16 * chance(j, s, tip[0]) : rib) * (face > 0 ? 1 : 0.72)
            point([0, 1, 2].map((m) => root[m] + (tip[m] - root[m]) * t + side[m] * s * wide + (m === 1 ? (s ? cup * wide : 0) + (face < 0 ? -0.0004 : 0) : 0)), c, k)
          }
          if (!j) continue
          const o = first + j * 3
          for (let i = 0; i < 2; i++) {
            const a = o - 3 + i, b = a + 1, d = o + i, g = d + 1
            if (face > 0) index.push(a, g, b, a, d, g)
            else index.push(a, b, g, a, g, d)
          }
        }
      }
    },
    draw(b, stuff, skin = 'base') {
      if (!index.length) return
      const mesh = raw(pos, new Float32Array((pos.length / 3) * 2), index)
      // It is as fine as it was built, so it is not cut again.
      const was = b.near.fine
      b.near.fine = 0
      of(b, stuff, () => tinted(b, mesh, tint, 0, 0, 0, [1, 1, 1], 0xffffff, null, skin))
      b.near.fine = was
      mesh.dispose()
    },
  }
  return L
}

// ---- dry goods

const wrinkled = [lumpy(0.3, 1), lumpy(0.3, 2), lumpy(0.3, 3)]
const pitted = [lumpy(0.14, 4), lumpy(0.14, 5)]
const smooth = [lumpy(0.06, 7), lumpy(0.06, 8)]
const goods = {
  pepper: { size: [0.0088, 0.0082, 0.0086], colors: [0x3a2c24, 0x261d19, 0x4c3727, 0x5d4632], shapes: pitted, n: 345, stuff: 'leather' },
  currants: { size: [0.0098, 0.0088, 0.0094], colors: [0x2b1a1d, 0x1c1014, 0x3d2229, 0x4a2a26], shapes: wrinkled, n: 300, stuff: 'leather', stalks: true },
  raisins: { size: [0.021, 0.0115, 0.0145], colors: [0x4d2c20, 0x693a22, 0x3a1f1b, 0x7a4a26], shapes: wrinkled, n: 170, stuff: 'leather', stalks: true },
  prunes: { size: [0.031, 0.022, 0.024], colors: [0x2b141c, 0x3a1b22, 0x22101a, 0x46232a], shapes: smooth, n: 88, stuff: 'leather', stones: true },
  rice: { size: [0.012, 0.0044, 0.005], colors: [0xe4dac0, 0xd3c6a2, 0xece5d0], shapes: [oct], n: 480, stuff: 'bone' },
  ginger: { size: [0.02, 0.012, 0.015], colors: [0xb79c70, 0xa68a5c, 0xc7b086, 0x96794e], shapes: wrinkled, n: 50, stuff: 'wood', hand: true },
  baysalt: { size: [0.0095, 0.0085, 0.0095], colors: [0xb8b6ae, 0x97958e, 0xd2d0c8, 0xaca596], shapes: [cube, cube, lumpy(0.45, 9)], n: 380, stuff: 'clay' },
  corn: { size: [0.01, 0.0052, 0.006], colors: [0xc9a24e, 0xb68c3c, 0xd8b566], shapes: smooth, n: 440, stuff: 'straw' },
  meal: { size: [0.008, 0.0045, 0.008], colors: [0xe9e0c8, 0xd9cfb2, 0xf0eadb], shapes: [lumpy(0.4, 11)], n: 260, stuff: 'paper' },
  sand: { size: [0.0024, 0.0016, 0.0024], colors: [0xc2a878, 0x9d855c, 0xd8c396], shapes: [oct], n: 140, stuff: 'clay' },
}

// One of them, set down.
function one(L, g, r, x, y, z, k = 1) {
  const [w, h, d] = g.size, s = (0.8 + 0.4 * r()) * k
  const color = g.colors[floor(r() * g.colors.length)], rot = [(r() - 0.5) * 1.2, r() * TAU, (r() - 0.5) * 0.9]
  const shape = g.shapes[floor(r() * g.shapes.length)]
  if (g.hand) {
    // A race of ginger: a stout middle and two or three knobs from it.
    const a = rot[1]
    L.put(shape, x, y, z, w * s * 1.35, h * s, d * s * 0.9, [rot[0] * 0.3, a, 0], color)
    const knobs = 2 + floor(r() * 2)
    for (let i = 0; i < knobs; i++) {
      const out = a + (i - 1) * 1.5 + 0.5 * r(), px = x + cos(out) * w * s * 0.62, pz = z - sin(out) * w * s * 0.62
      L.put(shape, px, y + 0.002 * i, pz, w * s * 0.8, h * s * 0.75, d * s * 0.55, [0, out, 0.15], tone(color, 0.92 + 0.2 * r()), (u) => (u > 0.3 ? 0.78 : 1))
    }
    return
  }
  L.put(shape, x, y, z, w * s, h * s, d * s, rot, color)
  if (g.stalks && r() < 0.07) L.line([[x, y + h * 0.4, z], [x + (r() - 0.5) * 0.012, y + h * 0.9, z + (r() - 0.5) * 0.012]], 0.0007, 0x7a5a32, 3)
  if (g.stones && r() < 0.06) {
    // Split, and the stone showing.
    L.put(smooth[0], x, y + h * s * 0.45, z, w * s * 0.72, h * s * 0.3, d * s * 0.34, [0, rot[1], 0], 0x6b2f22)
    L.put(smooth[1], x, y + h * s * 0.6, z, w * s * 0.42, h * s * 0.22, d * s * 0.2, [0, rot[1], 0], 0xc29a62)
  }
}
// The top of a heap: a bed, and many of them lying over it. top(q) is the
// height at q of the way out, from 0 in the middle to 1 at the edge.
export function pile(b, what, x, z, rad, top, share = 1, big = 1) {
  const g = goods[what], r = b.near.r
  const bed = lot()
  const rings = 6, n = 22
  const shape = { p: [], f: [] }
  for (let j = 0; j <= rings; j++)
    for (let i = 0; i <= n; i++) {
      const s = j / rings, a = (i / n) * TAU
      shape.p.push([x + sin(a) * rad * s, top(s) - g.size[1] * 0.35, z + cos(a) * rad * s])
      if (i && j) {
        const k = j * (n + 1) + i
        shape.f.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
      }
    }
  bed.put(shape, 0, 0, 0, 1, 1, 1, null, tone(g.colors[0], 0.8))
  bed.draw(b, g.stuff)
  const close = b.near.level < 1
  const L = lot(), count = round(g.n * share * min(1.25, (rad / (0.105 * big)) ** 2 + 0.15) * (close ? 0.3 : 1))
  for (let i = 0; i < count; i++) {
    const s = sqrt((i + 0.5) / count) * 0.97, a = i * 2.39996 + r() * 0.5
    one(L, g, r, x + sin(a) * s * rad, top(s) + g.size[1] * big * (r() * 0.45 - 0.1), z + cos(a) * s * rad, big * (close ? 1.6 : 1))
  }
  L.draw(b, g.stuff)
}
// Some that have been let fall, round (x, y, z).
export function spill(b, what, x, y, z, wide, n = 24, k = 1) {
  const g = goods[what], r = b.near.r, L = lot()
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = wide * r() ** 1.6
    one(L, g, r, x + sin(a) * d, y + g.size[1] * k * 0.42, z + cos(a) * d * 0.7, k)
  }
  L.draw(b, g.stuff)
}

// A scoop, its mouth at (x, y, z) and its handle up and out towards `a`.
export function scoop(b, x, y, z, a, horn, long = 1) {
  const L = lot(), sa = sin(a) * long, ca = cos(a) * long, color = horn ? 0x8a6a3e : 0x9a6c40
  L.line(path(5, (t) => [x + sa * 0.05 * t, y - 0.008 + 0.03 * t * long, z + ca * 0.05 * t]), (t) => (0.021 - 0.01 * t) * long, color, 8, (u, v) => (horn ? 0.75 + 0.5 * v + 0.12 * sin(u * 31) : 1 + 0.08 * sin(u * 19)))
  L.line(path(5, (t) => [x + sa * (0.048 + 0.05 * t), y + (0.02 + 0.045 * t) * long, z + ca * (0.048 + 0.05 * t)]), (t) => (0.006 + 0.0025 * sin(t * PI) + (t > 0.9 ? 0.002 : 0)) * long, tone(color, 0.82), 6)
  L.draw(b, horn ? 'bone' : 'wood')
}

// A slate leaning, or a paper on a stick, with the price scored on it.
export function priceMark(b, x, y, z, turn, slate, n) {
  if (slate) {
    const tilt = -0.28
    on(b, [x, y + 0.032 * cos(tilt), z], [0, -sin(tilt), cos(tilt)], 0, () => {
      // Here +y is out of the face of the slate.
      of(b, 'clay', () => b.box(0, 0, 0, 0.09, 0.008, 0.064, 0x3b4246))
      on(b, [0, 0.0046, 0], [0, 1, 0], 0, () => strokes(b, tally(n), { size: 0.04, thick: 0.0022, color: 0xd9d6cc }))
      of(b, 'wood', () => {
        for (const s of [-1, 1]) b.box(s * 0.047, 0, 0, 0.007, 0.011, 0.07, 0x8a6440), b.box(0, 0, s * 0.0345, 0.099, 0.011, 0.007, 0x8a6440)
      })
    })
  } else {
    of(b, 'wood', () => b.rod([x, y, z], [x, y + 0.085, z], 0.0028, 0xb38a58, 5))
    on(b, [x, y + 0.085, z + 0.004], [0, 0.12, 1], 0, () => {
      of(b, 'paper', () => b.box(0, 0, 0, 0.062, 0.0012, 0.04, 0xd9cda8, [0, turn, 0]))
      on(b, [0, 0.0009, 0], [0, 1, 0], -turn, () => strokes(b, tally(n), { size: 0.028, thick: 0.0016, color: 0x2a1f18 }))
    })
  }
}

// What an open sack has about it. `face(a, v)` is a point on the cloth at the
// angle a round from the front and the height v (0 to 1), and the way out.
export function sackThings(b, what, x, y, z, rad, h, face, cloth) {
  const r = b.near.r, top = y + h * 0.9
  // A tied sack has nothing to scoop from and nowhere to stick a label.
  if (what && b.near.some(0.6)) {
    const a = b.near.pick([-1, 1]) * b.near.between(0.6, 1.1), horn = b.near.some(0.4)
    scoop(b, x + sin(a) * rad * 0.45, top + 0.062, z + cos(a) * rad * 0.45, a, horn, 1.15)
    b.near.tell(horn ? 'A horn scoop has been left pushed into the heap.' : 'A wooden scoop has been left pushed into the heap.')
  }
  if (b.near.some(0.55)) {
    const slate = b.near.some(0.55) || !what, n = 2 + floor(r() * 7)
    const a = (r() - 0.5) * 0.5
    if (slate) priceMark(b, x + a * rad, y, z + rad * 1.2 + 0.03, a, true, n)
    else priceMark(b, x + sin(a * 2) * rad * 0.6, top + 0.03, z + cos(a * 2) * rad * 0.6, a * 0.5, false, n)
    b.near.tell(slate ? 'The price is chalked in strokes on a slate leaning by the sack.' : 'The price is inked on a slip of paper on a stick.')
  }
  if (goods[what] && b.near.some(0.7)) spill(b, what, x + (r() - 0.5) * rad, y, z + rad * 1.2, 0.06, 10 + floor(r() * 18))
  // Stitched up where it has worn through.
  if (b.near.some(0.4)) {
    const a = (r() - 0.5) * 0.9, v = b.near.between(0.36, 0.5), [p] = face(a, v)
    facing(b, p, a, () => {
      const color = tone(cloth, b.near.pick([0.68, 0.8, 1.2])), w = 0.032 + 0.014 * r(), d = 0.028 + 0.012 * r()
      of(b, 'canvas', () => b.box(0, -0.0008, 0, w, 0.0016, d, color))
      stitches(b, [[-w * 0.42, 0.0006, -d * 0.4], [w * 0.42, 0.0006, -d * 0.4], [w * 0.42, 0.0006, d * 0.4], [-w * 0.42, 0.0006, d * 0.4], [-w * 0.42, 0.0006, -d * 0.4]], { color: 0x5b4630, thick: 0.0008, long: 0.004, gap: 0.0035 })
    })
    b.near.tell('A hole in the sackcloth has been patched and sewn.')
  }
  if (b.near.some(0.55)) {
    const a = (r() - 0.5) * 0.4, [p] = face(a, 0.52)
    facing(b, p, a, () => strokes(b, merchant(r), { size: min(0.075, h * 0.45), thick: 0.0045, color: b.near.pick([0x2a1f1a, 0x6e2a1f, 0x2b3444]) }))
    b.near.tell('A merchant’s mark is painted on the front of the sack.')
  }
  if (b.near.some(0.22)) {
    const a = b.near.pick([-1, 1]) * 0.55, [p, out] = face(a, 0.13)
    facing(b, p, a, () => of(b, 'plain', () => {
      // A ragged hole: several bites, and a thread or two left across it.
      for (let i = 0; i < 7; i++) b.ball((r() - 0.5) * 0.014, -0.001, (r() - 0.5) * 0.01, 0.008 + 0.006 * r(), 0.003, 0.007 + 0.006 * r(), 0x1d140d)
      for (let i = 0; i < 3; i++) b.rod([(r() - 0.5) * 0.02, 0.001, -0.008], [(r() - 0.5) * 0.012, 0.0012, -0.008 + 0.012 * r()], 0.0005, tone(cloth, 1.1), 3)
    }))
    if (goods[what]) spill(b, what, p[0] + out[0] * 0.022, y, p[2] + out[2] * 0.022, 0.025, 16, 0.85)
    of(b, 'plain', () => {
      for (let i = 0; i < 5; i++) b.ball(p[0] + 0.03 + r() * 0.02, y + 0.002, p[2] + 0.02 + r() * 0.015, 0.006, 0.0028, 0.0028, 0x2b221a, [0, r() * 3, 0])
    })
    b.near.tell('A mouse has gnawed a hole low in the sack.')
  }
}

// ---- spices

const spiceColors = { cloves: 0x4a2a18, mace: 0xc4662a, pepper: 0x34271f, saffron: 0xa62c16, nutmeg: 0x8a6440, cinnamon: 0x8d4b28 }
export function spiceTop(b, what, x, y, z, rad, high) {
  const r = b.near.r, top = (s) => y + high * (1 - s ** 1.7)
  if (what === 'pepper') return pile(b, 'pepper', x, z, rad, top)
  if (what === 'nutmegs') what = 'nutmeg'
  const L = lot(), color = spiceColors[what] ?? 0x8a5a30
  L.put(ball(() => 1, 14, 5), x, y, z, rad * 1.9, high * 1.4, rad * 1.9, null, tone(color, what === 'cinnamon' ? 0.6 : 0.8))
  const n = { cloves: 110, mace: 70, saffron: 320, nutmeg: 17, cinnamon: 13 }[what] ?? 60
  for (let i = 0; i < n; i++) {
    const s = sqrt((i + 0.5) / n) * 0.92, a = i * 2.39996, X = x + sin(a) * s * rad, Z = z + cos(a) * s * rad, Y = top(s), t = r() * TAU
    const c = tone(color, 0.75 + 0.55 * r())
    if (what === 'cloves') {
      const end = [X + cos(t) * 0.011, Y + 0.002 + r() * 0.005, Z + sin(t) * 0.011]
      L.line([[X, Y, Z], end], 0.0014, c, 4)
      L.put(pitted[0], end[0], end[1], end[2], 0.0046, 0.0046, 0.0046, null, tone(c, 1.35))
    } else if (what === 'mace') {
      for (let k = 0; k < 3; k++) {
        const u = t + (k - 1) * 0.7
        L.leaf([X, Y + 0.002, Z], [X + cos(u) * 0.016, Y + 0.004 + r() * 0.008, Z + sin(u) * 0.016], [-sin(u) * 0.0026, 0, cos(u) * 0.0026], c, { steps: 3, frill: 0.5 })
      }
    } else if (what === 'saffron') {
      L.line([[X, Y, Z], [X + cos(t) * 0.007, Y + 0.002 + r() * 0.004, Z + sin(t) * 0.007], [X + cos(t + 0.8) * 0.014, Y + r() * 0.004, Z + sin(t + 0.8) * 0.014]], 0.0006, r() < 0.06 ? 0xd9a32e : c, 3)
    } else if (what === 'nutmeg') {
      L.put(wrinkled[i % 3], X, Y + 0.008, Z, 0.027, 0.019, 0.02, [(r() - 0.5), t, 0], c)
    } else {
      // Quills of bark, curled in on themselves.
      const long = rad * 0.9, mid = [X * 0.3 + x * 0.7, y + high * 0.5 + floor(i / 5) * 0.009, z + (i % 5 - 2) * rad * 0.32]
      const along = [cos(t * 0.08) * long * 0.5, 0, sin(t * 0.08) * long * 0.5]
      const A = [mid[0] - along[0], mid[1], mid[2] - along[2]], B = [mid[0] + along[0], mid[1] + (r() - 0.5) * 0.008, mid[2] + along[2]]
      L.line([A, B], 0.0055, c, 8, (u) => (u < 0.15 ? 0.55 : 1 + 0.15 * sin(u * 25)))
      for (const E of [A, B]) L.line([E, [E[0] + (E === A ? -0.0006 : 0.0006), E[1], E[2]]], 0.0034, tone(c, 0.45), 8)
    }
  }
  L.draw(b, 'wood')
}

// A round box of bent chip, or a square one. `open` leaves its lid off.
export function spiceBox(b, x, y, z, s, what, color, round, open) {
  const r = b.near.r, dark = tone(color, 0.68), paint = b.near.pick([0x7e2e23, 0x3b4a32, 0x2f3a4c, 0xa8772a])
  const R = 0.072 * s, H = (round ? 0.09 : 0.084) * s, W = 0.15 * s, D = 0.13 * s
  const rz = round ? R * 1.07 : D * 0.53
  // The lid, its under side at cy.
  const lid = (cx, cy, cz, under) => {
    if (round) {
      b.cyl(cx, cy + 0.012 * s, cz, rz, rz, 0.024 * s, color, 30)
      b.cyl(cx, cy + 0.0248 * s, cz, rz * 0.9, rz * 0.9, 0.002, tone(color, 1.1), 30)
    } else b.box(cx, cy + 0.012 * s, cz, W * 1.05, 0.024 * s, D * 1.06, tone(color, 0.9))
    if (under) return
    const k = b.near.pick([0, 1, 2])
    on(b, [cx, cy + 0.027 * s - (round ? 0 : 0.002), cz], [0, 1, 0], 0, () => {
      if (k === 0) {
        // A painted flower of six leaves in a ring.
        of(b, 'plain', () => {
          for (let i = 0; i < 6; i++) b.ball(sin((i / 6) * TAU) * rz * 0.3, 0, cos((i / 6) * TAU) * rz * 0.3, rz * 0.2, 0.001, rz * 0.42, paint, [0, (i / 6) * TAU, 0])
          b.ball(0, 0.0004, 0, rz * 0.2, 0.0012, rz * 0.2, 0xc9a54e)
        })
        for (const f of [0.62, 0.72]) of(b, 'plain', () => tube(b, path(28, (t) => [sin(t * TAU) * rz * f, 0, cos(t * TAU) * rz * f]), 0.001, paint, 'base', 4))
      } else if (k === 1) strokes(b, merchant(r), { size: rz * 1.1, thick: 0.003, color: 0x231a14 })
      else of(b, 'plain', () => {
        // Rings and a cross, inked with a reed.
        for (const f of [0.66, 0.4]) tube(b, path(28, (t) => [sin(t * TAU) * rz * f, 0, cos(t * TAU) * rz * f]), 0.0013, paint, 'base', 4)
        for (const t of [0, PI / 2]) b.box(0, 0, 0, rz * 0.02 + 0.002, 0.0008, rz * 1.3, paint, [0, t + PI / 4, 0])
      })
    })
  }
  of(b, 'wood', () => {
    if (round) {
      if (open) b.lathe(x, y, z, [[0, 0.01], [0, R * 0.94], [0.006, R], [H, R], [H + 0.003, R * 0.95], [H - 0.004, R * 0.9], [0.012, R * 0.9], [0.01, 0]], color, 26)
      else b.cyl(x, y + H / 2, z, R, R, H, color, 30)
      // The chip laps over itself and is laced with split withy.
      const a = b.near.between(-0.5, 0.5)
      facing(b, [x + sin(a) * R, y + H * 0.48, z + cos(a) * R], a, () => {
        b.box(-0.008, 0.0004, 0, 0.022, 0.0016, H * 0.92, tone(color, 1.08))
        of(b, 'cord', () => {
          for (let i = 0; i < 6; i++) {
            const v = (i / 6 - 0.45) * H * 0.9
            b.rod([-0.001, 0.0018, v], [0.008, 0.0018, v + 0.006], 0.001, 0x4a3420, 4)
          }
        })
      })
      for (const k of [0.04, 0.9]) tube(b, path(36, (t) => [x + sin(t * TAU) * R, y + H * k, z + cos(t * TAU) * R]), 0.0022, dark, 'base', 4)
    } else {
      if (open) {
        for (const k of [-1, 1]) b.box(x + k * (W / 2 - 0.004), y + H / 2, z, 0.008, H, D, color), b.box(x, y + H / 2, z + k * (D / 2 - 0.004), W - 0.016, H, 0.008, color)
        b.box(x, y + 0.006, z, W - 0.012, 0.008, D - 0.012, dark)
      } else b.box(x, y + H / 2, z, W, H, D, color)
      // Finger joints at the corners, pegged.
      for (const k of [-1, 1]) {
        for (let i = 0; i < 5; i++) b.box(x + k * (W / 2 - 0.005), y + H * (0.1 + 0.2 * i), z + D / 2 + 0.0004, 0.01, H * 0.1, 0.001, tone(color, i % 2 ? 1.2 : 0.7))
        for (const v of [0.22, 0.75]) of(b, 'iron', () => b.ball(x + k * (W / 2 - 0.016), y + H * v, z + D / 2, 0.0045, 0.0045, 0.002, 0x4a4038))
      }
    }
    if (open) {
      spiceTop(b, what, x, y + H * 0.72, z, (round ? R : D * 0.52) * 0.86, H * 0.32)
      // The lid leans against the box.
      const tilt = 1.18, side = b.near.pick([-1, 1])
      on(b, [x + side * ((round ? R : W / 2) + 0.03), y + rz * sin(tilt), z + 0.01], [side * sin(tilt), cos(tilt), 0], 0, () => lid(0, -0.012 * s, 0, false))
      scoop(b, x, y + H + 0.006, z, -side * 0.7, b.near.some(0.6), 0.6 * s)
      b.near.tell('The lid is off and a small scoop stands in the spice.')
    } else {
      lid(x, y + H - 0.002, z, false)
      b.near.tell('The lid is painted or inked with its own mark.')
      if (!round) b.lathe(x + W * 0.32, y + H + 0.02 * s, z + D * 0.32, [[0, 0.006], [0.006, 0.005], [0.01, 0.008], [0.015, 0.006], [0.016, 0]], dark, 10)
    }
  })
  if (b.near.some(0.75)) {
    const a = round ? b.near.between(0.15, 0.4) * b.near.pick([-1, 1]) : 0
    const at = round ? [x + sin(a) * (R + 0.001), y + H * 0.5, z + cos(a) * (R + 0.001)] : [x, y + H * 0.46, z + D / 2 + 0.001]
    facing(b, at, a, () => {
      of(b, 'paper', () => b.box(0, 0, 0, 0.042 * s, 0.0012, 0.034 * s, 0xd6c8a0, [0, (r() - 0.5) * 0.2, 0]))
      // A drawn mark for what is in it, and a line of writing under it.
      on(b, [0, 0.001, -0.005 * s], [0, 1, 0], 0, () => strokes(b, merchant(r), { size: 0.018 * s, thick: 0.0012 }))
      on(b, [0, 0.001, 0.011 * s], [0, 1, 0], 0, () => strokes(b, [[[-0.5, 0], [-0.2, 0.12], [0, -0.05], [0.25, 0.1], [0.5, 0]]], { size: 0.026 * s, thick: 0.0009 }))
    })
  }
}

// ---- sugar

// Loose grains over the bare cone. radius(y) is the loaf's radius at height y.
export function crystals(b, x, y, z, y0, y1, radius, color, n) {
  const L = lot(), r = b.near.r
  for (let i = 0; i < n; i++) {
    const h = y0 + (y1 - y0) * r() ** 1.2, a = r() * TAU, k = radius(h) * 1.002, s = 0.0016 + 0.0022 * r()
    L.put(r() < 0.5 ? cube : oct, x + sin(a) * k, y + h, z + cos(a) * k, s, s, s, [r() * 3, r() * 3, r() * 3], tone(color, 0.92 + 0.16 * r()))
  }
  L.draw(b, 'sugar')
}
// The broken end of a loaf, and pieces off it.
export function broken(b, x, y, z, R, color) {
  const L = lot(), r = b.near.r
  for (let i = 0; i < 70; i++) {
    const s = sqrt((i + 0.5) / 70) * R * 0.85, a = i * 2.39996, k = 0.006 + 0.008 * r()
    L.put(i % 3 ? wrinkled[i % 3] : cube, x + sin(a) * s, y + (1 - s / R) * 0.012 * r() + 0.001, z + cos(a) * s, k, k * (0.6 + r()), k, [r() * 2, r() * 3, r() * 2], tone(color, 0.92 + 0.16 * r()))
  }
  L.draw(b, 'sugar')
}
// Sugar nippers lying on the board: two arms crossed on a rivet, curved jaws.
export function nippers(b, x, y, z, turn) {
  b.local(x, y, z, turn, () => of(b, 'iron', () => {
    const c = 0x5c5854
    for (const s of [-1, 1]) {
      tube(b, path(12, (t) => [s * (0.002 + 0.02 * sin(t * PI * 0.85)), 0.006, 0.095 * t]), 0.0038, c, 'base', 6)
      tube(b, path(9, (t) => [-s * (0.002 + 0.017 * sin(t * PI * 0.8)), 0.006, -0.046 * t]), (v) => 0.0068 - 0.005 * v, c, 'base', 6)
      b.ball(s * 0.011, 0.006, 0.098, 0.011, 0.008, 0.011, tone(c, 0.9))
    }
    b.cyl(0, 0.011, 0, 0.006, 0.006, 0.006, 0x8a8580, 10)
    b.ball(0, 0.0145, 0, 0.006, 0.003, 0.006, 0x9a958c)
  }))
}

// ---- candles

// A dipped candle hanging from `top`: thicker low down, uneven, with runs.
export function dip(b, L, [x, y, z], long, rad, color, { drips = 0, gnawed = false, sides = 10, steps = 20 } = {}) {
  const r = b.near.r, phase = r() * 9
  const radius = (t) => {
    let k = rad * (0.72 + 0.36 * t) * (1 + 0.09 * sin(t * 13 + phase) + 0.06 * sin(t * 31 + phase * 2))
    if (t < 0.02) k *= 0.45
    if (t > 0.94) k *= 1 - (t - 0.94) * 7
    if (gnawed && abs(t - 0.72) < 0.08) k *= 0.45 + 5 * abs(t - 0.72)
    return k
  }
  const lean = (r() - 0.5) * 0.008
  L.line(path(steps, (t) => [x + lean * t + 0.001 * sin(t * 7 + phase), y - long * t, z + 0.0012 * sin(t * 5 + phase)]), radius, color, sides,
    (u, v) => (gnawed && abs(v - 0.72) < 0.08 ? 1.2 - 0.25 * (floor(u * sides) % 2) : 0.96 + 0.06 * sin(u * 19 + phase) + (v > 0.95 ? -0.04 : 0)))
  L.line([[x + lean, y - long, z], [x + lean, y - long - 0.002, z]], rad * 0.35, color, 6)
  for (let i = 0; i < drips; i++) {
    const a = (r() - 0.5) * 2.4, from = 0.15 + 0.6 * r(), run = 0.08 + 0.22 * r(), end = min(0.99, from + run)
    L.line(path(5, (t) => { const v = from + (end - from) * t, k = radius(v); return [x + lean * v + sin(a) * k, y - long * v, z + cos(a) * k] }), (t) => 0.0007 + 0.0019 * t ** 2, tone(color, 1.04), 5)
    const k = radius(end)
    L.put(smooth[0], x + lean * end + sin(a) * k, y - long * end, z + cos(a) * k, 0.0052, 0.0068, 0.0052, null, tone(color, 1.04))
  }
}

// ---- soap

// What is pressed into the top of a cake: its maker’s stamp.
export function soapStamp(b, x, y, z, turn, device, color) {
  on(b, [x, y, z], [0, 1, 0], turn, () => of(b, 'wax', () => {
    const c = tone(color, 0.62), R = 0.019
    tube(b, path(30, (t) => [sin(t * TAU) * R, 0, cos(t * TAU) * R]), 0.0013, c, 'base', 4)
    if (device === 0) {
      for (let i = 0; i < 5; i++) b.ball(sin((i / 5) * TAU) * 0.0075, 0, cos((i / 5) * TAU) * 0.0075, 0.0085, 0.0022, 0.0085, c)
      b.ball(0, 0.0006, 0, 0.0055, 0.003, 0.0055, tone(color, 1.05))
    } else if (device === 1) {
      b.box(0, 0, 0, 0.026, 0.0018, 0.0038, c)
      b.box(0, 0, 0, 0.0038, 0.0018, 0.026, c)
      for (const [i, k] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.ball(i * 0.0075, 0, k * 0.0075, 0.0036, 0.002, 0.0036, c)
    } else {
      for (let i = 0; i < 3; i++) b.box(0, 0.0002 * i, 0, 0.028, 0.0018, 0.0034, c, [0, (i / 3) * PI + PI / 6, 0])
    }
  }))
}

// ---- casks and tubs

// Hoops, stave joints and the head of a cask standing at (x, y, z). at(v) is
// its radius at v of the way up.
export function casking(b, x, y, z, h, at, color, { iron = false, hoops = [0.1, 0.27, 0.73, 0.9], staves = 16, head = true, brand = 0.6 } = {}) {
  const r = b.near.r, pale = floor(r() * 5) - 2, L = lot()
  for (let i = 0; i < staves; i++) {
    const a = (i / staves) * TAU + 0.1
    L.line(path(10, (t) => [x + sin(a) * (at(t) + 0.0006), y + h * t, z + cos(a) * (at(t) + 0.0006)]), 0.0013, tone(color, 0.5), 3)
  }
  L.draw(b, 'wood')
  // One stave newer than the rest.
  const a = (pale / staves) * TAU + 0.1 + PI / staves, half = PI / staves - 0.02
  of(b, 'wood', () => {
    for (let k = 0; k < 8; k++) {
      const p = (s, t) => [x + sin(a + s * half) * (at(t) + 0.0004), y + h * t, z + cos(a + s * half) * (at(t) + 0.0004)]
      b.face(p(-1, k / 8), p(1, k / 8), p(1, (k + 1) / 8), p(-1, (k + 1) / 8), tone(color, 1.22), 'base')
    }
  })
  const H = lot()
  for (const [i, v] of hoops.entries()) {
    const circle = (dy, out) => path(40, (t) => [x + sin(t * TAU) * (at(v) + out), y + h * v + dy, z + cos(t * TAU) * (at(v) + out)])
    if (iron) {
      for (const dy of [-0.004, 0.004]) H.line(circle(dy, 0.003), 0.0048, 0x4c4742, 5)
      for (let k = -1; k <= 1; k++) {
        const t = k * 0.5 + i * 0.13
        H.put(smooth[0], x + sin(t) * (at(v) + 0.008), y + h * v, z + cos(t) * (at(v) + 0.008), 0.008, 0.008, 0.008, null, 0x8a8078)
      }
    } else {
      // Split hazel with its bark on, the ends notched and tied.
      for (const [dy, c] of [[-0.0055, 0x5a4330], [0.0045, 0x6d5138]]) H.line(circle(dy, 0.0045), (s) => 0.0052 + 0.0006 * sin(s * 90 + i), c, 6, (u, s) => 0.82 + 0.36 * chance(floor(s * 40), i, floor(u * 4)))
      const t = (r() - 0.5) * 1.8, R = at(v) + 0.011
      for (let k = 0; k < 4; k++) {
        const u = t + k * 0.022
        H.line([[x + sin(u) * R, y + h * v - 0.011, z + cos(u) * R], [x + sin(u + 0.03) * R, y + h * v + 0.01, z + cos(u + 0.03) * R]], 0.0018, 0xa98c5a, 5)
      }
    }
  }
  H.draw(b, iron ? 'iron' : 'wood')
  if (head) {
    const top = y + h - 0.011, R = at(1) * 0.9
    of(b, 'wood', () => {
      for (const k of [-0.42, 0.08, 0.53]) b.box(x, top + 0.0004, z + k * R, sqrt(max(0, 1 - k * k)) * R * 1.96, 0.001, 0.0016, tone(color, 0.5))
    })
    if (b.near.some(brand)) {
      on(b, [x, top + 0.001, z], [0, 1, 0], (r() - 0.5) * 0.6, () => strokes(b, merchant(r), { size: R * 0.95, thick: 0.0042, color: 0x2c1a10 }))
      b.near.tell('A merchant’s mark is burnt into the head of the cask.')
    }
  }
}

// ---- baskets

// A woven basket side: upright stakes, rods passing before and behind them in
// turn, a plaited rim and the cut ends inside. The foot is at (x, y, z) with
// radii [fx, fz], the mouth h higher with radii [tx, tz].
export function weave(b, x, y, z, [fx, fz], [tx, tz], h, color, { floor: bed = true, stakes = 21, bow = 0 } = {}) {
  const r = b.near.r, L = lot()
  // A neighbour's basket is woven more coarsely.
  const coarse = b.near.level < 1
  const at = (a, v, out = 0) => {
    const k = 1 + bow * sin(PI * v)
    return [x + sin(a) * ((fx + (tx - fx) * v) * k + out), y + h * v, z + cos(a) * ((fz + (tz - fz) * v) * k + out)]
  }
  const rows = max(4, round(h / (coarse ? 0.016 : 0.0095))), steps = stakes * (coarse ? 4 : 6), sides = coarse ? 3 : 5
  for (let j = 0; j < rows; j++) {
    const c = tone(color, 0.82 + 0.36 * chance(j, x, z) + (j % 5 === 0 ? -0.18 : 0))
    L.line(path(steps, (t) => {
      const a = t * TAU
      return at(a, (j + 0.5 + 0.12 * sin(a * 3 + j)) / rows, 0.0042 * sin((a * stakes) / 2 + j * PI))
    }), (h / rows) * 0.4, c, sides, (u) => 0.82 + 0.3 * abs(sin(u * PI)))
  }
  // The stakes, standing up into the rim and showing at the foot.
  for (let i = 0; i < stakes; i++) {
    const a = (i / stakes) * TAU
    L.line(path(4, (t) => at(a, t * 1.02, -0.0005)), 0.0034, tone(color, 0.72), sides)
  }
  // The plait: two stout rods twisted round each other.
  const rim = (phase, dy, thick, c) => L.line(path(steps + stakes * 2, (t) => {
    const a = t * TAU, w = a * stakes + phase, p = at(a, 1, 0.0048 * cos(w))
    return [p[0], p[1] + dy + 0.0042 * sin(w), p[2]]
  }), thick, c, sides, (u) => 0.85 + 0.25 * abs(sin(u * PI)))
  rim(0, 0.004, 0.0058, tone(color, 1.06))
  rim(PI, 0.004, 0.0058, tone(color, 0.9))
  if (!coarse) rim(PI / 2, 0.009, 0.0038, color)
  for (let j = 0; j < 2; j++)
    L.line(path(steps, (t) => at(t * TAU, 0.02 + j * 0.06, 0.003 + 0.002 * sin(t * TAU * stakes + j * PI))), 0.0048, tone(color, 0.78), sides)
  // The inside, and the ends of the rods cut off there.
  const n = 30, wall = { p: [], f: [] }
  for (let j = 0; j <= 3; j++)
    for (let i = 0; i <= n; i++) {
      wall.p.push(at((i / n) * TAU, j / 3, -0.009))
      if (i && j) {
        const k = j * (n + 1) + i
        wall.f.push(k - n - 2, k, k - n - 1, k - n - 2, k - 1, k)
      }
    }
  L.put(wall, 0, 0, 0, 1, 1, 1, null, tone(color, 0.55))
  for (let i = 0; i < 7; i++) {
    const a = r() * TAU, v = 0.25 + 0.6 * r(), p = at(a, v, -0.006)
    L.line([p, [p[0] - sin(a) * 0.012 + (r() - 0.5) * 0.008, p[1] + 0.005, p[2] - cos(a) * 0.012]], 0.0026, tone(color, 1.18), sides)
  }
  if (bed)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI
      L.line([at(a, 0.05, -0.008), at(a + PI, 0.05, -0.008)], 0.004, tone(color, 0.45 + 0.2 * (i % 2)), 4)
    }
  L.draw(b, 'straw')
}

// ---- fruit

export function fruitLeaf(b, p, a, long, color = 0x6c8a34) {
  const L = lot(), tip = [p[0] + cos(a) * long, p[1] - long * 0.3, p[2] + sin(a) * long]
  L.leaf(p, tip, [-sin(a) * long * 0.32, 0, cos(a) * long * 0.32], color, { cup: long * 0.08, rib: 1.5, steps: 7, frill: 0.06 })
  L.line([p, [(p[0] + tip[0]) / 2, (p[1] + tip[1]) / 2 + 0.0015, (p[2] + tip[2]) / 2], tip], 0.0006, tone(color, 1.6), 4)
  for (let i = 1; i < 4; i++)
    for (const s of [-1, 1]) {
      const at = [0, 1, 2].map((k) => p[k] + (tip[k] - p[k]) * (i / 4.6))
      L.line([[at[0], at[1] + 0.001, at[2]], [at[0] + cos(a) * long * 0.14 - sin(a) * s * long * 0.2, at[1] - long * 0.06, at[2] + sin(a) * long * 0.14 + cos(a) * s * long * 0.2]], 0.0004, tone(color, 1.4), 3)
    }
  L.draw(b, 'leaf')
}
// What an apple or a pear has on it. (x, y, z) is its middle, `size` across.
export function fruitMarks(b, x, y, z, size, color, long, tip) {
  const r = b.near.r, R = size * 0.49
  const skin = (a, up, out = 0) => [x + sin(a) * cos(up) * (R + out), y + sin(up) * (R * 0.82 + out), z + cos(a) * cos(up) * (R + out)]
  const way = (a, up) => [sin(a) * cos(up), sin(up), cos(a) * cos(up)]
  const spot = (a, up, w, h, c, lift = 0) => on(b, skin(a, up, lift - 0.0012 - w * 0.02), way(a, up), 0, () => b.ball(0, 0, 0, w, 0.002, h, c, [0, r() * 3, 0]))
  if (long && b.near.some(0.8)) {
    // A pear keeps a long stalk.
    const lean = (r() - 0.5) * 0.9, l = size * 0.32, L = lot()
    L.line(path(4, (t) => [tip[0] + lean * l * t * t, tip[1] + l * t, tip[2] + lean * 0.5 * l * t]), (t) => 0.0019 - 0.0006 * t + (t > 0.9 ? 0.0008 : 0), 0x5e4020, 6)
    L.draw(b, 'wood')
  }
  if (b.near.some(0.4)) fruitLeaf(b, tip, r() * TAU, size * (0.55 + 0.25 * r()), b.near.pick([0x6c8a34, 0x80903a, 0x9a8a38]))
  const front = (r() - 0.5) * 1.8
  if (b.near.some(0.4)) {
    // Russet: a rough brown patch with freckles round it.
    of(b, 'wood', () => {
      // A pear narrows upwards, so its patch sits lower.
      const up = long ? -0.25 + 0.3 * r() : 0.15 + 0.5 * r()
      for (let i = 0; i < 40; i++) spot(front + (r() - 0.5) * 0.8, up + (r() - 0.5) * 0.5, size * (0.02 + 0.05 * r()), size * (0.02 + 0.04 * r()), tone(0x8f6b36, 0.8 + 0.4 * r()), -0.0002 * r())
    })
    b.near.tell('There is a rough russet patch on the skin.')
  }
  if (b.near.some(0.14)) {
    of(b, 'fruit', () => {
      spot(front + 0.3, -0.1, size * 0.26, size * 0.22, tone(color, 0.7))
      spot(front + 0.3, -0.1, size * 0.15, size * 0.13, tone(color, 0.5), 0.0003)
    })
    b.near.tell('One side is bruised brown.')
  } else if (b.near.some(0.12)) {
    const up = 0.35
    of(b, 'plain', () => {
      spot(front, up, 0.0085, 0.0085, 0x8c6a38, 0.0004)
      spot(front, up, 0.0042, 0.0042, 0x1c120a, 0.0008)
    })
    if (b.near.some(0.5)) {
      on(b, skin(front + 0.45, up + 0.15), way(front + 0.45, up), r() * TAU, () => ladybird(b))
      b.near.tell('There is a worm hole, with a ladybird beside it.')
    } else b.near.tell('A worm has made a small round hole in it.')
  } else if (b.near.some(0.05)) {
    on(b, skin(front, 0.8), way(front, 0.9), r() * TAU, () => wasp(b))
    b.near.tell('A wasp has settled on top.')
  }
}
// The dry eye of the fruit, on the side turned to us.
export function fruitEye(b, p, out) {
  on(b, p, out, 0, () => {
    const L = lot()
    L.put(smooth[0], 0, 0, 0, 0.008, 0.004, 0.008, null, 0x3a2814)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU
      L.line([[sin(a) * 0.0028, 0, cos(a) * 0.0028], [sin(a) * 0.0058, 0.0038, cos(a) * 0.0058]], (t) => 0.0012 * (1 - t) + 0.0002, 0x4a3418, 4)
    }
    L.draw(b, 'wood')
  })
}

export function medlar(b, x, y, z, s, color, turn, tilt) {
  const r = b.near.r
  on(b, [x, y, z], [sin(turn) * sin(tilt), cos(tilt), cos(turn) * sin(tilt)], turn, () => {
    const body = lot()
    body.put(ball((v) => (v > 0.82 ? 1.1 - (v - 0.82) * 2 : v > 0.7 ? 1.04 : 1 - 0.1 * (1 - v) ** 3), 20, 12), 0, 0, 0, s, s * 0.86, s, null, color, (a, h, d) => 0.9 + 0.25 * chance(floor(a * 17), floor(h * 17), floor(d * 17)) - (h > 0.42 ? 0.3 : 0))
    body.draw(b, 'leather')
    const L = lot(), top = s * 0.38
    L.put(ball(() => 1, 12, 5), 0, top, 0, s * 0.48, s * 0.13, s * 0.48, null, 0x2e1b0e)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3 * r()
      L.leaf([sin(a) * s * 0.23, top + 0.002, cos(a) * s * 0.23], [sin(a) * s * (0.32 + 0.18 * r()), top + s * (0.2 + 0.1 * r()), cos(a) * s * (0.32 + 0.18 * r())], [cos(a) * s * 0.07, 0, -sin(a) * s * 0.07], 0x6a4a24, { steps: 4 })
      L.line([[sin(a + 0.6) * 0.004, top, cos(a + 0.6) * 0.004], [sin(a + 0.6) * s * 0.13, top + s * 0.14, cos(a + 0.6) * s * 0.13]], 0.0006, 0x8a6a3a, 3)
    }
    L.draw(b, 'wood')
  })
}

export function walnut(b, x, y, z, s, color, turn, cracked) {
  const r = b.near.r, L = lot()
  if (cracked) {
    // Broken open: half a shell, and the wrinkled kernel in it.
    const cup = { p: [], f: [] }, n = 24, m = 6
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU, p = (j / m) * PI * 0.5, k = 1 + 0.06 * sin(a * 7 + j * 2) + (j === m ? 0.04 * sin(a * 13) : 0)
        cup.p.push([sin(a) * cos(p) * 0.5 * k, -sin(p) * 0.42, cos(a) * cos(p) * 0.5 * k])
        if (i && j) {
          const o = j * (n + 1) + i
          cup.f.push(o - n - 2, o, o - n - 1, o - n - 2, o - 1, o)
        }
      }
    L.put(cup, x, y + s * 0.08, z, s, s, s * 1.1, [0.12, turn, 0], color)
    L.line(path(30, (t) => { const a = t * TAU; return [x + sin(a) * s * 0.49, y + s * 0.085 - cos(a) * s * 0.055, z + cos(a) * s * 0.53] }), s * 0.035, tone(color, 1.3), 5)
    for (const k of [-1, 1]) for (const d of [-1, 1])
      L.put(wrinkled[(k + d + 2) % 3], x + k * s * 0.17, y + s * 0.11, z + d * s * 0.2, s * 0.32, s * 0.24, s * 0.4, [0, turn + k * d * 0.3, k * 0.2], 0xc49a5a, (a, h) => 0.9 + h * 0.4)
    L.line([[x, y + s * 0.08, z - s * 0.36], [x, y + s * 0.13, z + s * 0.36]], s * 0.028, 0x8a6434, 4)
    L.draw(b, 'wood')
    return
  }
  const tx = (r() - 0.5) * 0.9
  const furrows = (x0, y0, z0) => 0.9 + 0.3 * sin(x0 * 23 + 4 * sin(y0 * 17)) * sin(y0 * 19 + z0 * 21)
  L.put(ball((v, a) => 1 + 0.1 * sin(a * 7 + v * 19) * sin(v * 23 + a * 3) + 0.05 * sin(a * 17 - v * 31) - 0.02, 28, 16), x, y, z, s * 0.96, s * 0.94, s * 1.06, [tx, turn, tx * 0.6], color, furrows)
  // The seam where the halves meet stands up as a ridge.
  const lie = new Quaternion().setFromEuler(e.set(tx, turn, tx * 0.6, 'YXZ'))
  L.line(path(36, (t) => {
    const a = t * TAU
    v.set(0, sin(a) * s * 0.475, cos(a) * s * 0.535).applyQuaternion(lie)
    return [x + v.x, y + v.y, z + v.z]
  }), s * 0.014, tone(color, 1.08), 5)
  L.draw(b, 'wood')
}

// ---- onions and garlic

// An onion with its papery coat, dry roots below and the neck drawn up to
// `tie`, or standing on its own.
export function onion(b, x, y, z, s, color, { tie, turn = 0, peel = false, flat = 1 } = {}) {
  const r = b.near.r, L = lot()
  const H = 0.066 * s * flat, W = 0.076 * s
  const shape = ball((v) => 1 + (v > 0.85 ? -(v - 0.85) : 0), 20, 11)
  L.put(shape, x, y + H * 0.48, z, W, H, W, [0, turn, 0], color, (a, h, d) => {
    const m = Math.atan2(a, d)
    return (1 + 0.16 * sin(m * 17 + turn * 5) ** 8 + 0.08 * sin(m * 7 + 2)) * (1.05 - 0.2 * max(0, h))
  })
  // Veins of the skin, from the root to the neck.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + turn + 0.3 * r()
    L.line(path(8, (t) => {
      const lat = (t * 0.94 - 0.47) * PI
      return [x + sin(a) * cos(lat) * W * 0.503, y + H * 0.48 + sin(lat) * H * 0.503, z + cos(a) * cos(lat) * W * 0.503]
    }), 0.00045 * s, tone(color, r() < 0.5 ? 1.35 : 0.72), 3)
  }
  for (let i = 0; i < 11; i++) {
    const a = r() * TAU, d = 0.004 * s * r()
    L.line([[x + sin(a) * d, y + 0.003, z + cos(a) * d], [x + sin(a) * (d + 0.006), y - 0.004 - 0.004 * r(), z + cos(a) * (d + 0.006)], [x + sin(a + 0.7) * (d + 0.014), y - 0.006 - 0.005 * r(), z + cos(a + 0.7) * (d + 0.012)]], 0.00055, 0xb69a6a, 3)
  }
  const top = [x, y + H * 0.96, z], end = tie || [x + (r() - 0.5) * 0.02, y + H + 0.024 * s, z + (r() - 0.5) * 0.02]
  L.line([top, [(top[0] * 2 + end[0]) / 3, top[1] + 0.014 * s, (top[2] * 2 + end[2]) / 3], end], (t) => 0.0062 * s * (1 - 0.6 * t), tone(color, 1.25), 7, (u) => 0.85 + 0.3 * sin(u * 25) ** 2)
  for (let i = 0; i < 2; i++) {
    const a = r() * TAU
    L.leaf(top, [x + sin(a) * 0.018, top[1] + 0.008 + 0.014 * r(), z + cos(a) * 0.018], [cos(a) * 0.0032, 0, -sin(a) * 0.0032], 0xb89c60, { frill: 0.3 })
  }
  if (peel) {
    const a = (r() - 0.5) * 2
    L.leaf([x + sin(a) * W * 0.42, y + H * 0.82, z + cos(a) * W * 0.42], [x + sin(a + 0.3) * W * 0.72, y + H * 0.3, z + cos(a + 0.3) * W * 0.72], [cos(a) * W * 0.2, 0, -sin(a) * W * 0.2], tone(color, 1.3), { frill: 0.35, cup: -0.002, steps: 6 })
  }
  L.draw(b, 'fruit')
}

export function garlicHead(b, x, y, z, s, color, { tie, turn = 0, split = false } = {}) {
  const r = b.near.r, L = lot(), W = 0.052 * s, H = 0.048 * s, cloves = 8
  const shape = ball((v, a) => (1 + 0.2 * (abs(sin((a * cloves) / 2)) ** 0.6 - 0.6) * sin(PI * min(1, v * 1.15))) * (v > 0.85 ? 1 - (v - 0.85) * 1.8 : 1), 40, 9)
  L.put(shape, x, y + H * 0.5, z, W, H, W, [0, turn, 0], color, (a, h, d) => {
    const m = Math.atan2(a, d)
    return 0.72 + 0.34 * abs(sin((m * cloves) / 2)) ** 0.35 - (h < -0.3 ? 0.15 : 0)
  })
  for (let i = 1; i < cloves; i += 2) {
    const a = ((i + 0.5) / cloves) * TAU + turn
    L.line(path(6, (t) => { const lat = (t * 0.8 - 0.45) * PI; return [x + sin(a) * cos(lat) * W * 0.54, y + H * 0.5 + sin(lat) * H * 0.5, z + cos(a) * cos(lat) * W * 0.54] }), 0.0004, 0x8a5a74, 3)
  }
  for (let i = 0; i < 14; i++) {
    const a = r() * TAU, d = 0.006 * s * r()
    L.line([[x + sin(a) * d, y + 0.002, z + cos(a) * d], [x + sin(a) * (d + 0.008), y - 0.005 - 0.003 * r(), z + cos(a) * (d + 0.008)]], 0.0005, 0xa88c5c, 3)
  }
  const top = [x, y + H * 0.96, z], end = tie || [x, y + H + 0.026 * s, z]
  L.line([top, [(top[0] + end[0]) / 2, top[1] + 0.012, (top[2] + end[2]) / 2], end], (t) => 0.005 * s * (1 - 0.5 * t), 0xc4ac78, 6, (u) => 0.85 + 0.3 * sin(u * 25) ** 2)
  if (split) {
    // One clove come loose, lying by it.
    const a = (r() - 0.5) * 1.6
    L.put(smooth[1], x + sin(a) * W * 0.9, y + 0.006, z + cos(a) * W * 0.9, 0.013, 0.012, 0.026, [0.2, a + 1.3, 0.4], 0xd8c6b0, (u, h) => 1 + h * 0.2)
  }
  L.draw(b, 'fruit')
}

// The dried tops plaited together down the middle of a rope.
export function plait(b, x, top, z, long, color = 0xb99e62, thick = 0.0062) {
  const L = lot(), turns = long / 0.045
  for (let k = 0; k < 3; k++)
    L.line(path(round(turns * 14), (t) => {
      const a = t * turns * TAU + (k / 3) * TAU
      return [x + sin(a) * thick * 1.05, top - long * t, z + sin(a * 2) * thick * 0.55]
    }), thick * 0.72, tone(color, 0.85 + 0.15 * k), 5, (u) => 0.8 + 0.35 * sin(u * 19) ** 2)
  // A loop to hang it by, and the straggling ends below.
  L.line(path(16, (t) => [x + sin(t * TAU) * 0.012, top + 0.016 - 0.018 * cos(t * TAU), z]), 0.0032, tone(color, 0.8), 5)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4
    L.leaf([x, top - long, z], [x + sin(a) * 0.022, top - long - 0.035 - 0.02 * chance(i, x), z + cos(a) * 0.022], [cos(a) * 0.0032, 0, -sin(a) * 0.0032], color, { steps: 4, frill: 0.3 })
  }
  L.draw(b, 'straw')
}

// ---- herbs

// Sprigs of one herb, from their stalk ends to their tips.
export function sprigs(b, kind, list) {
  const L = lot(), r = b.near.r, few = b.near.level < 1 ? 0.6 : 1
  const green = { rosemary: [0x586e48, 0x6c8058, 0x475c3c], sage: [0x8a9878, 0x788a68, 0x9aa588], thyme: [0x5c6c3a, 0x6e7c46, 0x4c5c34], parsley: [0x5a7e2e, 0x6c9038, 0x4a6c28], marjoram: [0x78905a, 0x66804a, 0x889c66], bay: [0x48602c, 0x58702f, 0x3c5228] }[kind]
  for (const [from, to] of list) {
    const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], long = hypot(...d)
    const bend = [(r() - 0.5) * 0.03, (r() - 0.5) * 0.02, (r() - 0.5) * 0.03]
    const at = (t) => [0, 1, 2].map((k) => from[k] + d[k] * t + bend[k] * sin(PI * t))
    L.line(path(7, at), (t) => 0.0021 - 0.0014 * t, kind === 'parsley' ? 0x6a8434 : 0x7a6440, 4)
    // Two ways square to the stem.
    const u = d.map((s) => s / long)
    let s = [u[2], 0, -u[0]]
    const sl = hypot(...s)
    s = sl > 0.1 ? s.map((v) => v / sl) : [1, 0, 0]
    const w = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]]
    const leaf = (t, a, len, wide, c, fwd = 0.6) => {
      len *= 1.3
      wide *= 1.45
      const p = at(t), out = [0, 1, 2].map((k) => cos(a) * s[k] + sin(a) * w[k]), across = [0, 1, 2].map((k) => -sin(a) * s[k] + cos(a) * w[k])
      L.leaf(p, [0, 1, 2].map((k) => p[k] + (out[k] + u[k] * fwd) * len), across.map((v) => v * wide), c, { steps: kind === 'rosemary' || kind === 'thyme' ? 2 : 3, cup: wide * 0.25, frill: kind === 'parsley' ? 0.7 : 0.04 })
    }
    const c = () => green[floor(r() * 3)]
    const many = (n, fn) => { const m = round(n * few); for (let i = 0; i < m; i++) fn(i, i / m) }
    if (kind === 'rosemary') many(30, (i, t) => leaf(0.2 + 0.8 * t, i * 2.4, 0.019, 0.0018, c(), 1))
    else if (kind === 'thyme') many(26, (i, t) => leaf(0.22 + 0.78 * t, i * 2.4, 0.0072, 0.0024, c(), 0.3))
    else if (kind === 'sage') many(9, (i, t) => leaf(0.4 + 0.6 * t, i * PI * 0.62, 0.03 + 0.008 * r(), 0.008, c(), 0.9))
    else if (kind === 'marjoram') many(16, (i, t) => leaf(0.3 + 0.7 * t, i * PI * 0.55, 0.012, 0.0055, c(), 0.6))
    else if (kind === 'bay') many(7, (i, t) => leaf(0.3 + 0.7 * t, i * 2.4, 0.045, 0.011, c(), 1.1))
    else many(6, (i) => {
      // Parsley: a tuft of cut and curled leaflets.
      const t = 0.62 + 0.38 * r()
      for (let k = 0; k < 3; k++) leaf(t, i * 2.4 + (k - 1) * 0.7, 0.013 + 0.005 * r(), 0.0065, c(), 0.8)
    })
    if (kind === 'marjoram' && r() < 0.5) for (let i = 0; i < 5; i++) L.put(pitted[0], to[0] + (r() - 0.5) * 0.008, to[1] + r() * 0.006, to[2] + (r() - 0.5) * 0.008, 0.004, 0.005, 0.004, null, 0x9a7a72)
  }
  L.draw(b, 'leaf')
}
// The names the words use (ware.js), and what is in each bunch.
export const herbForms = ['Bunches of thyme and sage', 'Bunches of rosemary', 'Bunches of parsley and savory', 'Bunches of marjoram']
const bunchOf = [['thyme', 'sage'], ['rosemary'], ['parsley', 'thyme'], ['marjoram']]
export const herbKinds = (form) => bunchOf[max(0, herbForms.indexOf(form))]
// A strip of rush or a thread tied round a bunch.
export function tie(b, [x, y, z], [ax, ay, az], rad) {
  const a = new Vector3(ax, ay, az).normalize(), s = new Vector3(a.z, 0, -a.x)
  if (s.lengthSq() < 0.01) s.set(1, 0, 0)
  s.normalize()
  const w = new Vector3().crossVectors(a, s), c = b.near.pick([0xb59a62, 0x9a7444, 0xc8b68a])
  const L = lot(), p = [x, y, z]
  for (let k = -1; k <= 1; k++) L.line(path(16, (t) => [0, 1, 2].map((i) => p[i] + (s.getComponent(i) * cos(t * TAU) + w.getComponent(i) * sin(t * TAU)) * rad + a.getComponent(i) * (k * 0.0032 + 0.001 * sin(t * TAU + k)))), 0.0016, c, 4)
  for (const d of [-1, 1]) L.line([[x + w.x * rad, y + w.y * rad, z + w.z * rad], [x + w.x * (rad + 0.014) + s.x * d * 0.018, y + w.y * (rad + 0.014) - 0.01, z + w.z * (rad + 0.014) + s.z * d * 0.018]], 0.0012, c, 4)
  L.draw(b, 'cord')
}

// ---- roots

// Crumbs of earth on a root at (x, y, z), and root hairs at `tail`.
export function soil(b, x, y, z, R, n = 16, tail) {
  const r = b.near.r, L = lot()
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, up = (r() - 0.65) * 2, k = sqrt(max(0, 1 - up * up * 0.6)), s = 0.002 + 0.0045 * r()
    L.put(wrinkled[i % 3], x + sin(a) * R * k, y + up * R * 0.6, z + cos(a) * R * k, s, s * 0.6, s, [r() * 3, r() * 3, 0], tone(0x55402a, 0.7 + 0.7 * r()))
  }
  L.draw(b, 'clay')
  if (!tail) return
  const H = lot()
  for (let i = 0; i < 9; i++) {
    const p = [0, 1, 2].map((k) => tail[k] + (r() - 0.5) * 0.008)
    H.line([p, [p[0] + (r() - 0.5) * 0.022, p[1] - 0.006 * r(), p[2] + (r() - 0.5) * 0.022], [p[0] + (r() - 0.5) * 0.04, p[1] - 0.012 * r(), p[2] + (r() - 0.5) * 0.04]], 0.00045, 0xc6b08a, 3)
  }
  H.draw(b, 'straw')
}

// A box with its edges rubbed round, a metre each way.
const squared = (x, e) => Math.sign(x) * abs(x) ** e
export const block = (() => {
  const p = [], f = [], n = 28, m = 14
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const lat = (j / m - 0.5) * PI, a = (i / n) * TAU, c = squared(cos(lat), 0.24)
      p.push([0.5 * c * squared(sin(a), 0.22), 0.5 * squared(sin(lat), 0.24), 0.5 * c * squared(cos(a), 0.22)])
      if (i && j) {
        const k = j * (n + 1) + i
        f.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    }
  return { p, f }
})()
export { ball, smooth, wrinkled }

// An orange: a pitted skin and the dry green star where it was cut.
const pitted_ = ball((v, a) => 1 + 0.012 * sin(a * 3 + v * 9), 22, 13)
export function orange(L, x, y, z, s, color, r) {
  const phase = r() * 50
  L.put(pitted_, x, y, z, s, s * 0.93, s, [(r() - 0.5) * 0.7, r() * TAU, (r() - 0.5) * 0.7], color, (a, h, d) => (chance(floor(a * 41), floor(h * 37), floor(d * 41) + phase) > 0.8 ? 0.82 : 1.02))
  const top = [x, y + s * 0.47, z], t = r() * TAU
  L.put(smooth[0], top[0], top[1], top[2], s * 0.1, s * 0.05, s * 0.1, null, 0x6a6a2c)
  for (let i = 0; i < 5; i++) {
    const a = t + (i / 5) * TAU
    L.leaf(top, [x + sin(a) * s * 0.13, y + s * 0.47, z + cos(a) * s * 0.13], [cos(a) * s * 0.035, 0, -sin(a) * s * 0.035], 0x56682a, { steps: 2 })
  }
}

// A water-bearer’s tankard of staves, narrowing upwards, with split hoops, a
// handle and a small lid on a pin. The foot is at (x, y, z).
export function tankard(b, x, y, z, rb, rt, h, color, open) {
  const n = b.near.r
  const at = (v) => rb + (rt - rb) * v
  b.stuff = 'wood'
  b.cyl(x, y + h / 2, z, rt, rb, h, color, 28)
  casking(b, x, y, z, h, at, color, { hoops: [0.06, 0.27, 0.78, 0.96], staves: 15, head: false })
  b.cyl(x, y + h + 0.004, z, rt * 0.92, rt * 0.92, 0.008, tone(color, open ? 0.35 : 1.08), 28)
  const L = lot()
  // The handle, a bent stave end pegged at the top and the shoulder.
  L.line(path(10, (t) => [x - at(0.76 + 0.22 * t) - 0.045 * sin(PI * t * 0.9) - 0.004, y + h * (0.76 + 0.22 * t) + 0.012 * sin(PI * t), z]), 0.0115, tone(color, 0.6), 8)
  for (const v of [0.77, 0.97]) L.put(smooth[0], x - at(v) - 0.008, y + h * v, z + 0.011, 0.008, 0.008, 0.005, null, 0x3a2a1c)
  // Water run down the staves and darkened them.
  for (let i = 0; i < 6; i++) {
    const a = (n() - 0.5) * 2.6, long = 0.15 + 0.4 * n()
    L.line(path(6, (t) => { const v = 0.98 - long * t; return [x + sin(a) * (at(v) + 0.0006), y + h * v, z + cos(a) * (at(v) + 0.0006)] }), (t) => 0.0042 * (1 - t) + 0.0012, tone(color, 0.55), 4)
  }
  L.draw(b, 'wood')
  b.stuff = undefined
  const lid = x + rt * 1.35
  if (open) b.cyl(lid, y + h + 0.04, z, rt * 0.95, rt * 0.95, 0.009, tone(color, 0.85), 24, [0, 0, 1.04])
  of(b, 'iron', () => b.rod([x + rt * 0.9, y + h + 0.006, z - 0.02], [x + rt * 0.9, y + h + 0.006, z + 0.02], 0.004, 0x3c3834, 8))
  if (b.near.some(0.7)) {
    const v = 0.52
    facing(b, [x, y + h * v, z + at(v) + 0.0012], 0, () => strokes(b, merchant(n), { size: rb * 0.6, thick: 0.004, color: 0x2a180e }))
    b.near.tell('A mark is burnt into the side, to tell whose tankard it is.')
  }
  of(b, 'glass', () => b.ball(x + 0.03, y + h * 0.33, z + at(0.33) + 0.002, 0.007, 0.01, 0.004, 0xb8c8c8))
  b.near.tell('The staves are dark where water has run down from the mouth.')
}
