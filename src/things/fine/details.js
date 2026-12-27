// Small things that goods have about them, for the functions that draw goods
// to add where there is a `b.near`. Metres. Nothing here is drawn in the
// street. Say what it is with b.near.tell(), if a buyer would notice it.
import { grid, tube, path, tone } from '../../places/shapes.js'
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'

const { sin, cos, min, max, floor, hypot, PI } = Math
const TAU = PI * 2

// Draw the next pieces in one stuff, and then go back to the last.
export function of(b, stuff, draw) {
  const was = b.stuff
  b.stuff = stuff
  draw()
  b.stuff = was
}
// Draw on a surface: the frame is set with +y along `up`, out of it, at
// (x, y, z), and turned about that by `turn`.
export function on(b, [x, y, z], up, turn, draw) {
  const saved = b.frame, q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...up).normalize())
  b.frame = saved.clone().multiply(new Matrix4().compose(new Vector3(x, y, z), q.multiply(new Quaternion().setFromEuler(new Euler(0, turn, 0))), new Vector3(1, 1, 1)))
  draw()
  b.frame = saved
}

// A place part of the way along a line of points, and the way it runs there.
function along(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], c = pts[i], l = hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    if (d <= l || i === pts.length - 1) return [0, 1, 2].map((k) => a[k] + (c[k] - a[k]) * min(1, d / (l || 1)))
    d -= l
  }
}
const length = (pts) => pts.slice(1).reduce((s, p, i) => s + hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0)

// Stitches along a line that lies on the surface.
export function stitches(b, pts, { long = 0.0035, gap = 0.0025, thick = 0.0005, color = 0xd9ceb2 } = {}) {
  const L = length(pts), n = min(160, floor(L / (long + gap)))
  of(b, 'cord', () => {
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) / n) * L
      b.rod(along(pts, max(0, s - long / 2)), along(pts, min(L, s + long / 2)), thick, color, 4)
    }
  })
}
// Stitches laid across the edge between two pieces.
export function whipped(b, pts, out, { every = 0.004, wide = 0.004, thick = 0.0005, color = 0xd9ceb2 } = {}) {
  const L = length(pts), n = min(140, floor(L / every))
  of(b, 'cord', () => {
    for (let i = 0; i <= n; i++) {
      const p = along(pts, (i / n) * L), q = along(pts, min(L, (i / n) * L + every * 0.6))
      b.rod([p[0] - out[0] * wide / 2, p[1] - out[1] * wide / 2, p[2] - out[2] * wide / 2], [q[0] + out[0] * wide / 2, q[1] + out[1] * wide / 2, q[2] + out[2] * wide / 2], thick, color, 4)
    }
  })
}
// A twisted cord.
export function cord(b, pts, r, color) {
  of(b, 'cord', () => tube(b, pts, r, color, 'base', 7))
}
// A tassel hanging from (x, y, z).
export function tassel(b, x, y, z, long, color, head = tone(color, 0.7)) {
  const n = 22, r = long * 0.16
  of(b, 'cord', () => {
    b.ball(x, y - long * 0.1, z, r * 1.5, long * 0.2, r * 1.5, color)
    b.cyl(x, y - long * 0.21, z, r * 0.62, r * 0.62, long * 0.05, head, 10)
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, k = r * (0.25 + 0.75 * ((i * 0.618) % 1))
      tube(b, path(3, (t) => [x + sin(a) * k * (0.6 + 0.6 * t), y - long * (0.22 + (0.72 + 0.06 * sin(i * 5)) * t), z + cos(a) * k * (0.6 + 0.6 * t)]), 0.0007, i % 3 ? color : tone(color, 1.2), 'base', 4)
    }
  })
}

// Strokes of a pen, a brush of tar, a lump of chalk or a hot iron: lines on
// the plane y = 0 of the frame, from [x, z] to [x, z].
export function strokes(b, lines, { size = 0.02, thick = 0.0012, high = 0.0003, color = 0x1f1a18, stuff = 'plain' } = {}) {
  of(b, stuff, () => {
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const [x0, z0] = line[i - 1].map((v) => v * size), [x1, z1] = line[i].map((v) => v * size)
        b.box((x0 + x1) / 2, 0, (z0 + z1) / 2, hypot(x1 - x0, z1 - z0) + thick * 0.7, high, thick, color, [0, Math.atan2(z0 - z1, x1 - x0), 0])
      }
  })
}
// A merchant's own mark, as was painted on bales and burnt into casks: a mast
// with a figure like a 4 at its head, and something at its foot.
export function merchant(r) {
  const lines = [[[0, 0.5], [0, -0.5]], [[0, -0.5], [-0.3, -0.16], [0.22, -0.16]]]
  const k = floor(r() * 4)
  if (k === 0) lines.push([[-0.24, 0.5], [0, 0.18], [0.24, 0.5]])
  if (k === 1) lines.push([[-0.22, 0.28], [0.22, 0.28]], [[-0.16, 0.5], [0.16, 0.5]])
  if (k === 2) lines.push(Array.from({ length: 13 }, (_, i) => [0.17 * sin((i / 12) * TAU), 0.5 - 0.17 + 0.17 * cos((i / 12) * TAU)]))
  if (k === 3) lines.push([[-0.24, 0.1], [0, 0.44], [0.24, 0.1]], [[-0.24, 0.44], [0, 0.1], [0.24, 0.44]])
  return lines
}
// Numbers as a tradesman scored them.
export function tally(n) {
  const out = []
  for (let i = 0; i < n; i++) out.push(i % 5 === 4 ? [[(i - 4.6) * 0.2, 0.3], [(i - 0.4) * 0.2, -0.3]] : [[i * 0.2, 0.34], [i * 0.2 + 0.03, -0.34]])
  return out
}

// Sealing wax, or a lead seal with `lead`, lying on y = 0. The device is a
// rose, a crown, a cross or a letter, raised.
export function seal(b, r, { color = 0x8c1f1c, lead = false, device = 0 } = {}) {
  of(b, lead ? 'iron' : 'wax', () => {
    const c = lead ? 0x8d9094 : color
    b.lathe(0, 0, 0, [[0, 0], [0, r * 0.96], [r * 0.12, r], [r * 0.2, r * 0.9], [r * 0.13, r * 0.74], [r * 0.12, 0]], c)
    const y = r * 0.13, up = r * 0.14
    if (device === 0) {
      for (let i = 0; i < 5; i++) b.ball(sin((i / 5) * TAU) * r * 0.36, y, cos((i / 5) * TAU) * r * 0.36, r * 0.4, up, r * 0.4, c)
      b.ball(0, y, 0, r * 0.3, up * 1.6, r * 0.3, c)
    } else if (device === 1) {
      b.box(0, y, r * 0.3, r * 0.9, up, r * 0.16, c)
      for (const x of [-0.38, 0, 0.38]) b.rod([x * r * 0.9, y, r * 0.3], [x * r * 1.15, y, -r * (x ? 0.24 : 0.42)], r * 0.07, c), b.ball(x * r * 1.15, y, -r * (x ? 0.28 : 0.46), r * 0.16, up, r * 0.16, c)
    } else if (device === 2) {
      b.box(0, y, 0, r * 1.05, up, r * 0.2, c)
      b.box(0, y, 0, r * 0.2, up, r * 1.05, c)
    } else for (const [a, d] of [[[-0.4, 0.45], [0, -0.5]], [[0, -0.5], [0.4, 0.45]], [[-0.24, 0.1], [0.24, 0.1]]]) b.rod([a[0] * r, y, a[1] * r], [d[0] * r, y, d[1] * r], r * 0.08, c)
  })
}
// Round-headed nails or studs at the given places on y = 0.
export function studs(b, places, r = 0.002, color = 0xb98b3c) {
  of(b, 'metal', () => {
    for (const [x, z] of places) b.ball(x, 0, z, r * 2, r * 1.3, r * 2, color)
  })
}
// Crumbs, husks or grains let fall about the foot of a thing.
export function scatter(b, r, { x = 0, y = 0, z = 0, wide = 0.05, from = 0, n = 18, size = 0.0015, color = 0xc79a5a, stuff = 'crust' } = {}) {
  of(b, stuff, () => {
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = from + (wide - from) * Math.sqrt(r()), s = size * (0.5 + r())
      b.ball(x + sin(a) * d, y + s * 0.3, z + cos(a) * d, s * 1.4, s * 0.8, s, tone(color, 0.75 + 0.5 * r()), [r(), r() * 6, 0])
    }
  })
}

// ---- what has settled on it. All stand on y = 0 with the head to +z.

const legs = (b, r, len, color) => {
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) b.rod([s * len * 0.2, len * 0.3, k * len * 0.22], [s * len * 0.62, 0, k * len * 0.5], r, color, 4)
}
export function fly(b) {
  of(b, 'glaze', () => {
    b.ball(0, 0.0022, -0.0021, 0.0034, 0.003, 0.0052, 0x2c3a4c)
    b.ball(0, 0.0026, 0.001, 0.0032, 0.0029, 0.0032, 0x34363a)
    b.ball(0, 0.0024, 0.0033, 0.0029, 0.0022, 0.0019, 0x2a2320)
    for (const s of [-1, 1]) b.ball(s * 0.0011, 0.0026, 0.0036, 0.0014, 0.0017, 0.0013, 0x7c2417)
  })
  of(b, 'plain', () => legs(b, 0.00016, 0.0068, 0x15110f))
  of(b, 'glass', () => {
    for (const s of [-1, 1]) b.ball(s * 0.0017, 0.0041, -0.0028, 0.0023, 0.0002, 0.0064, 0xa9aaa4, [0.06, s * 0.3, s * 0.12])
  })
}
export function wasp(b) {
  of(b, 'glaze', () => {
    for (let i = 0; i < 6; i++) b.ball(0, 0.0032 - i * 0.00012, -0.0018 - i * 0.0014, 0.0042 - abs2(i - 2) * 0.0005, 0.0038 - abs2(i - 2) * 0.0005, 0.0018, i % 2 ? 0x1d1510 : 0xd9a520)
    b.ball(0, 0.0036, 0.0016, 0.0036, 0.0035, 0.0044, 0x231a14)
    b.ball(0, 0.0032, 0.0046, 0.0035, 0.0028, 0.002, 0xc7981f)
    for (const s of [-1, 1]) b.rod([s * 0.0006, 0.004, 0.0054], [s * 0.0018, 0.0052, 0.0082], 0.0002, 0x1d1510, 4)
  })
  of(b, 'plain', () => legs(b, 0.0002, 0.0088, 0x6b4a14))
  of(b, 'glass', () => {
    for (const s of [-1, 1]) b.ball(s * 0.0024, 0.0056, -0.0032, 0.0026, 0.0002, 0.0088, 0xb59a6a, [0.05, s * 0.34, s * 0.1])
  })
}
const abs2 = (v) => (v < 0 ? -v : v)
export function ladybird(b) {
  of(b, 'glaze', () => {
    b.ball(0, 0.0014, 0, 0.0054, 0.0046, 0.0064, 0xa8231a)
    b.ball(0, 0.0014, 0.0031, 0.0036, 0.0026, 0.0022, 0x14100f)
    for (const [x, z] of [[-0.0014, 0.0012], [0.0014, 0.0012], [-0.0017, -0.001], [0.0017, -0.001], [0, 0.0024], [-0.0009, -0.0024], [0.0009, -0.0024]]) b.ball(x, 0.0014 + 0.0023 * Math.sqrt(max(0, 1 - (x / 0.0027) ** 2 - (z / 0.0032) ** 2)), z, 0.0011, 0.0005, 0.0011, 0x14100f)
  })
  of(b, 'plain', () => legs(b, 0.00018, 0.0062, 0x14100f))
}
export function snail(b, shell = 0xb98d52) {
  of(b, 'flesh', () => {
    tube(b, path(9, (t) => [0.001 * sin(t * 5), 0.0026, -0.014 + 0.03 * t]), (v) => 0.0033 * (v < 0.12 ? 0.4 : v > 0.94 ? 0.5 : 1) * (0.75 + 0.35 * v), 0x8c7f68, 'base', 9)
    for (const s of [-1, 1]) {
      b.rod([s * 0.0012, 0.004, 0.0152], [s * 0.0034, 0.0098, 0.0202], 0.0005, 0x8c7f68, 5)
      b.ball(s * 0.0034, 0.0099, 0.0203, 0.0014, 0.0014, 0.0014, 0x2a221c)
    }
  })
  of(b, 'glaze', () => tube(b, path(44, (t) => {
    const a = -t * TAU * 2.6, k = 0.0078 * (1 - t) ** 0.9 + 0.0004
    return [0.0052 * t - 0.0012, 0.0106 + k * cos(a), -0.002 + k * sin(a)]
  }), (v) => 0.0046 * (1 - v) ** 0.85 + 0.0006, shell, 'base', 12, (u, v) => 0.86 + 0.3 * sin(v * 120) * 0.4 + 0.12 * sin(u * TAU * 2)))
}

// A flat ribbon or tape along a line of points, `wide` across the way given.
export function strip(b, pts, wide, color, across = [1, 0, 0], thick = 0.0007, shade, sides = 8) {
  const last = pts.length - 1
  grid(b, sides, last, (u, v) => {
    const j = Math.round(v * last), p = pts[j], a = pts[Math.max(0, j - 1)], c = pts[Math.min(last, j + 1)]
    const t = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = hypot(...t) || 1
    const k = (across[0] * t[0] + across[1] * t[1] + across[2] * t[2]) / (l * l)
    let s = [across[0] - k * t[0], across[1] - k * t[1], across[2] - k * t[2]]
    const sl = hypot(...s) || 1
    s = s.map((q) => q / sl)
    const q = [(s[1] * t[2] - s[2] * t[1]) / l, (s[2] * t[0] - s[0] * t[2]) / l, (s[0] * t[1] - s[1] * t[0]) / l]
    const g = u * TAU
    return [0, 1, 2].map((i) => p[i] + s[i] * cos(g) * wide / 2 + q[i] * sin(g) * thick)
  }, color, 'base', { round: true, shade, size: [wide, length(pts)] })
}
// A long sewn line drawn as one thread with every other piece dark, which
// costs far less than stitches().
export function sewn(b, pts, color, thick = 0.0005) {
  const n = pts.length - 1
  of(b, 'cord', () => tube(b, pts, thick, color, 'base', 3, (u, v) => (Math.round(v * n) % 2 ? 0.45 : 1.1)))
}
