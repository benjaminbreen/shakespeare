// One painted sheet of cut-out sprigs for every climber, bush and potted herb
// in the game, and the card that carries one of them. craft.js makes the
// material, which is the skin called 'ivy'.
//
// A tile holds a whole sprig of several leaves, so that a wall of ivy costs a
// few dozen cards. The cut end of the sprig is at the top of its tile. A card
// is held by that end wherever it points, and the wind moves the other.
//
// The sheet is 2048 x 1024, in two rows. The scale of a tile is given in
// pixels to a centimetre, so an ivy leaf comes out 4 to 8 cm long, a vine
// leaf 9 to 14 cm and a marigold head about 4 cm.
import * as T from 'three'
import { rng } from '../motion.js'
import { bin } from './stem.js'

const { sin, cos, PI, max, min } = Math
const WIDE = 2048, HIGH = 1024, ROW = 512
// Left edge, row and width in pixels, then pixels to a centimetre.
const tiles = {
  ivy: [0, 0, 512, 15],
  ivy2: [512, 0, 512, 15],
  young: [1024, 0, 256, 15],
  runner: [1280, 0, 256, 15],
  bay: [1536, 0, 256, 17],
  rue: [1792, 0, 256, 20],
  vine: [0, 1, 512, 11],
  redvine: [512, 1, 512, 11],
  rosemary: [1024, 1, 256, 18],
  sage: [1280, 1, 256, 18],
  marigold: [1536, 1, 256, 16],
  gillyflower: [1792, 1, 256, 16],
}
// The width and height a tile covers, in metres.
export const spread = Object.fromEntries(
  Object.entries(tiles).map(([k, [, , w, s]]) => [k, [w / s / 100, ROW / s / 100]]))

let g, r
const rr = (a, b) => a + (b - a) * r()
const pick = (a) => a[Math.floor(r() * a.length)]
const css = ([a, b, c], k = 1, alpha = 1) =>
  `rgba(${min(255, a * k) | 0},${min(255, b * k) | 0},${min(255, c * k) | 0},${alpha})`
const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// Half outlines, from the stalk at 0,0 to the tip at 0,1. Ivy has five
// lobes, the hindmost short and round.
function ivyHalf(p, s) {
  p.moveTo(0, 0.02)
  p.quadraticCurveTo(0.08 * s, -0.17, 0.33 * s, -0.21)
  p.quadraticCurveTo(0.5 * s, -0.12, 0.41 * s, 0.07)
  p.quadraticCurveTo(0.57 * s, 0.1, 0.72 * s, 0.3)
  p.quadraticCurveTo(0.45 * s, 0.32, 0.31 * s, 0.47)
  p.quadraticCurveTo(0.2 * s, 0.74, 0, 1)
  p.closePath()
}
// A vine leaf is as broad as it is long, with teeth all round.
function vineHalf(p, s) {
  p.moveTo(0, 0.06)
  const n = 26
  for (let i = 0; i <= n; i++) {
    const a = PI * (0.93 - 0.93 * (i / n))
    let far = 0.6
    for (const [at, long, wide] of [[0, 0.98, 0.72], [1.1, 0.86, 0.66], [2.15, 0.7, 0.74]])
      far = max(far, long * (1 - (Math.abs(a - at) / wide) ** 1.8 * 0.3))
    far *= i % 2 ? 1 : 0.93
    p.lineTo(sin(a) * far * 0.86 * s, cos(a) * far)
  }
  p.closePath()
}
const shapes = {}
function halves(name) {
  return (shapes[name] ??= [-1, 1].map((s) => {
    const p = new Path2D()
    ;(name === 'vine' ? vineHalf : ivyHalf)(p, s)
    return p
  }))
}
const ribs = {
  ivy: [[0, 0.96], [0.62, 0.28], [-0.62, 0.28], [0.32, -0.15], [-0.32, -0.15]],
  vine: [[0, 0.94], [0.62, 0.38], [-0.62, 0.38], [0.5, -0.24], [-0.5, -0.24]],
}
// One leaf hung by its stalk at x, y. `turn` is 0 when its tip points down
// the sheet. `narrow` draws it as if turned away. The heart keeps its colour
// longer than the edge, as a vine does in October.
function leaf(name, x, y, long, turn, narrow, heart, edge, k, vein) {
  const [left, right] = halves(name)
  const place = (dx = 0, dy = 0) => {
    g.translate(x + dx, y + dy)
    g.rotate(turn)
    g.scale(long * narrow, long)
  }
  // Its shade, only on the leaves already painted below it.
  g.save()
  g.globalCompositeOperation = 'source-atop'
  g.filter = `blur(${(long * 0.06).toFixed(1)}px)`
  place(long * 0.04, long * 0.09)
  g.fillStyle = 'rgba(12,16,6,.62)'
  g.fill(left)
  g.fill(right)
  g.restore()
  g.save()
  place()
  const lit = cos(turn) > 0 === r() > 0.2
  for (const [half, side] of [[left, -1], [right, 1]]) {
    // The leaf is folded along its rib, so one half takes more light.
    const tone = k * ((side > 0) === lit ? 1.12 : 0.86)
    const wash = g.createRadialGradient(0, 0.05, 0.05, 0, 0.15, 0.85)
    wash.addColorStop(0, css(heart, tone * 1.05))
    wash.addColorStop(0.5, css(blend(heart, edge, 0.35), tone))
    wash.addColorStop(1, css(edge, tone * 0.92))
    g.fillStyle = wash
    g.fill(half)
  }
  g.lineCap = 'round'
  for (const [i, [u, v]] of ribs[name].entries()) {
    g.strokeStyle = css(vein, k, i ? 0.62 : 0.85)
    g.lineWidth = i ? 0.017 : 0.026
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(u * 0.5, v * 0.42, u, v)
    g.stroke()
    // The small veins off each rib.
    g.strokeStyle = css(vein, k, 0.26)
    g.lineWidth = 0.011
    g.beginPath()
    for (const t of [0.35, 0.55, 0.74])
      for (const s of [-1, 1]) {
        g.moveTo(u * t, v * t)
        const l = 0.19 * (1.1 - t), d = Math.atan2(v, u) + s * 0.72
        g.lineTo(u * t + cos(d) * l, v * t + sin(d) * l)
      }
    g.stroke()
  }
  g.restore()
}
function stalk(points, w0, w1, c) {
  g.lineCap = g.lineJoin = 'round'
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    g.strokeStyle = css(c, 0.9 + 0.2 * (i % 2))
    g.lineWidth = w0 + ((w1 - w0) * i) / points.length
    g.beginPath()
    g.moveTo(...a)
    g.lineTo(...b)
    g.stroke()
  }
}
// A bent line of points from x, y, heading `a` from straight down the sheet.
function line(x, y, long, a, bend, n = 7) {
  const out = [[x, y]]
  for (let i = 0; i < n; i++) {
    a += bend / n + rr(-0.12, 0.12)
    x += (sin(a) * long) / n
    y += (cos(a) * long) / n
    out.push([x, y])
  }
  return out
}

const greens = [[52, 78, 40], [62, 90, 46], [44, 68, 38], [70, 98, 50]]
const pale = [[98, 124, 60], [112, 134, 66], [86, 114, 56]]
const bark = [92, 76, 54]

// Ivy as it hangs from its stem: the old leaves behind, large and dark, the
// fresh ones in front and lower.
function ivySprig(w, n) {
  const mid = w / 2, stems = []
  for (let i = 0; i < 5; i++) stems.push(line(mid, 6, rr(250, 400), (i - 2) * 0.42 + rr(-0.12, 0.12), -(i - 2) * 0.2))
  const spots = []
  for (let i = 0; i < n; i++) {
    const s = stems[i % 5], t = 0.12 + 0.86 * ((i * 0.618) % 1), q = s[min(s.length - 1, Math.round(t * (s.length - 1)))]
    spots.push([q[0] + rr(-34, 34), q[1] + rr(-22, 16), i / n])
  }
  for (const [x, y, t] of spots) {
    if (t > 0.42 && t < 0.46) for (const s of stems) stalk(s, 5, 2, bark)
    const long = rr(62, 104) * (1.08 - 0.34 * t)
    const X = max(long * 0.75, min(w - long * 0.75, x)), Y = max(20, min(ROW - long * 1.05, y))
    const c = t > 0.8 && r() < 0.6 ? pick(pale) : pick(greens)
    leaf('ivy', X, Y, long, rr(-0.75, 0.75) - (X - mid) / w, rr(0.66, 1), c, blend(c, [30, 46, 28], 0.35),
      0.62 + 0.5 * t, [150, 166, 118])
  }
}
// A shoot with its leaves set left and right along it.
function shoot(w, big, count, pal, long, wander) {
  const s = line(w / 2, 4, long, 0, wander, 10)
  stalk(s, 4.5, 1.6, [112, 88, 58])
  for (let i = 0; i < count; i++) {
    const t = (i + 0.6) / count, q = s[min(10, Math.round(t * 10))], side = i % 2 ? 1 : -1
    const size = big * (1.12 - 0.55 * t) * rr(0.85, 1.12), X = max(size * 0.72, min(w - size * 0.72, q[0] + side * size * 0.42))
    const Y = min(ROW - size * 1.1, q[1] + 4), c = pick(pal)
    stalk([q, [X, Y]], 2, 2, [118, 104, 62])
    leaf('ivy', X, Y, size, -side * rr(0.25, 0.8), rr(0.74, 1), c, blend(c, [52, 60, 30], 0.3), 0.94 + 0.2 * t, [168, 178, 128])
  }
}
// October vine leaves. The green goes from the edge inwards.
function vineSprig(red) {
  const cane = [122, 86, 52]
  const stems = [line(256, 4, 380, -0.3, 0.5), line(256, 4, 330, 0.55, -0.3), line(256, 4, 300, -0.95, 0.4)]
  for (const s of stems) stalk(s, 7, 3, cane)
  const hearts = red ? [[118, 84, 44], [102, 48, 36], [112, 98, 46], [88, 40, 36]] : [[86, 102, 48], [112, 114, 54], [78, 94, 46], [128, 118, 56]]
  const edges = red ? [[108, 44, 34], [80, 34, 32], [122, 70, 38], [94, 58, 38]] : [[132, 114, 54], [116, 84, 44], [98, 106, 50], [108, 80, 46]]
  const n = 17
  for (let i = 0; i < n; i++) {
    const s = stems[i % 3], q = s[1 + Math.floor(((i * 0.618) % 1) * 6)], long = rr(92, 136) * (1.12 - 0.02 * i)
    const X = max(long * 0.78, min(512 - long * 0.78, q[0] + rr(-70, 70))), Y = max(34, min(ROW - long * 1.06, q[1] + rr(-10, 40)))
    stalk([q, [X, Y]], 3, 3, blend(cane, [150, 70, 44], 0.5))
    const j = Math.floor(r() * 4)
    leaf('vine', X, Y, long, rr(-0.7, 0.7) - (X - 256) / 560, rr(0.62, 0.98), hearts[j], edges[(j + (i % 2)) % 4],
      0.66 + 0.44 * (i / n), red ? [190, 140, 74] : [186, 172, 98])
  }
}

// --- Pot herbs. They stand up from the cut end. ----------------------------

// A plain pointed leaf from x, y, along `a`.
function blade(x, y, long, wide, a, c, k, rib = 0.2) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  for (const s of [-1, 1]) {
    g.fillStyle = css(c, k * (s * cos(a * 0.5) > 0 ? 1.1 : 0.88))
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(s * wide, long * 0.25, s * wide * 0.9, long * 0.75, 0, long)
    g.closePath()
    g.fill()
  }
  g.strokeStyle = css(blend(c, [220, 220, 170], 0.5), k, rib)
  g.lineWidth = max(1, wide * 0.14)
  g.beginPath()
  g.moveTo(0, 0)
  g.lineTo(0, long * 0.9)
  g.stroke()
  g.restore()
}
// Stems from the root, most of them short, each clothed with `dress`.
function herb(n, tall, fan, w, c, dress) {
  for (let i = 0; i < n; i++) {
    const a = ((i * 0.618) % 1 - 0.5) * fan, k = 0.66 + (0.42 * i) / n
    const s = line(128 + a * 34, 2, tall * rr(0.62, 1), a, -a * 0.5 + rr(-0.12, 0.12), 12)
    stalk(s, w, w * 0.45, c)
    dress(s, k, i)
  }
}
const along = (s, t) => {
  const q = min(s.length - 1.001, t * (s.length - 1)), i = Math.floor(q), f = q - i
  const [a, b] = [s[i], s[i + 1]]
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(-(b[0] - a[0]), b[1] - a[1])]
}
const herbs = {
  rosemary: () => herb(7, 480, 0.62, 5, [104, 86, 66], (s, k) => {
    for (let i = 0; i < 74; i++) {
      const [x, y, a] = along(s, 0.05 + (0.95 * i) / 74), side = i % 2 ? 1 : -1
      blade(x, y, rr(24, 38) * (1.1 - (0.4 * i) / 74), 3.1, a + side * rr(0.35, 1.05), pick([[72, 92, 66], [88, 106, 78], [62, 80, 58], [122, 134, 108]]), k * rr(0.9, 1.1), 0)
    }
  }),
  sage: () => herb(6, 430, 0.8, 6, [112, 104, 80], (s, k) => {
    for (let i = 0; i < 9; i++)
      for (const side of [-1, 1]) {
        const [x, y, a] = along(s, 0.1 + (0.9 * i) / 9), l = rr(62, 92) * (1.15 - 0.075 * i)
        blade(x, y, l, l * 0.23, a + side * rr(0.5, 1.15), pick([[122, 134, 100], [136, 146, 112], [108, 122, 92], [142, 134, 94]]), k * rr(0.92, 1.08), 0.5)
      }
  }),
  bay: () => herb(5, 490, 0.7, 7, [86, 80, 56], (s, k) => {
    for (let i = 0; i < 13; i++) {
      const [x, y, a] = along(s, 0.12 + (0.88 * i) / 13), side = i % 2 ? 1 : -1, l = rr(88, 124)
      blade(x, y, l, l * 0.2, a + side * rr(0.35, 0.95), pick([[56, 82, 44], [68, 94, 50], [46, 70, 40], [88, 110, 56]]), k * rr(0.92, 1.1), 0.55)
    }
  }),
  // Rue: blue-green, each leaf cut into small round lobes.
  rue: () => herb(9, 440, 0.95, 4.5, [104, 116, 84], (s, k) => {
    for (let i = 0; i < 10; i++) {
      const [x, y, a] = along(s, 0.2 + (0.8 * i) / 10), side = i % 2 ? 1 : -1, d = a + side * rr(0.5, 1), c = pick([[96, 122, 98], [84, 110, 92], [116, 134, 98], [136, 138, 84]])
      for (let j = 0; j < 7; j++) {
        const t = 16 + j * 9, off = (j % 2 ? 1 : -1) * 9 * (j < 6 ? 1 : 0)
        blade(x - sin(d) * t + cos(d) * off * 0.3, y + cos(d) * t + sin(d) * off * 0.3, 22, 6.5, d + (off ? Math.sign(off) * 0.8 : 0), c, k * rr(0.92, 1.1), 0.2)
      }
    }
  }),
  // The last flowers of the year: one or two heads, others gone to seed.
  marigold: () => herb(6, 440, 0.8, 6, [112, 124, 64], (s, k, i) => {
    for (let j = 0; j < 8; j++) {
      const [x, y, a] = along(s, 0.08 + (0.8 * j) / 8), l = rr(70, 104) * (1.1 - 0.07 * j)
      blade(x, y, l, l * 0.17, a + (j % 2 ? 1 : -1) * rr(0.4, 1), pick([[106, 122, 56], [92, 112, 52], [122, 130, 62], [134, 120, 62]]), k * rr(0.92, 1.08), 0.4)
    }
    const [x, y, a] = s.at(-1).concat(along(s, 0.99)[2])
    if (i === 5 || i === 2)
      for (let ring = 0; ring < 3; ring++)
        for (let j = 0; j < 15; j++) blade(x, y, 34 - ring * 8, 5, a + j * 0.419 + ring * 0.2, pick([[206, 128, 36], [216, 146, 44], [190, 108, 32]]), k * (0.86 + 0.1 * ring), 0)
    g.fillStyle = css([112, 84, 44], k)
    g.beginPath()
    g.ellipse(x, y, i === 5 || i === 2 ? 9 : 13, 9, 0, 0, 7)
    g.fill()
  }),
  // Clove gillyflowers: grey grassy leaves and a few last pinks.
  gillyflower: () => {
    herb(34, 300, 1.7, 3, [118, 132, 112], (s, k) => {
      for (const t of [0.1, 0.35]) {
        const [x, y, a] = along(s, t)
        blade(x, y, rr(110, 190), 5, a + rr(-0.35, 0.35), pick([[118, 136, 116], [104, 124, 106], [138, 146, 118]]), k, 0.3)
      }
    })
    herb(4, 470, 0.75, 4, [122, 136, 104], (s, k, i) => {
      const [x, y] = s.at(-1)
      if (i === 1) return blade(x, y - 14, 34, 8, 0, [128, 118, 78], k, 0)
      for (let j = 0; j < 12; j++) blade(x, y, 27, 10, j * 0.524, i % 2 ? [168, 84, 96] : [150, 58, 72], k * rr(0.95, 1.15), 0)
      blade(x, y - 24, 26, 8, 0, [120, 134, 104], k, 0)
    })
  },
}
const painters = {
  ivy: () => ivySprig(512, 34),
  ivy2: () => ivySprig(512, 30),
  young: () => shoot(256, 92, 11, [...pale, greens[3]], 420, 0.3),
  runner: () => shoot(256, 58, 9, [...pale, [126, 132, 70], [120, 98, 54]], 470, 0.5),
  vine: () => vineSprig(false),
  redvine: () => vineSprig(true),
  ...herbs,
}

// The sheet, a tile at a time as the game opens. Clear pixels are given the
// mean colour of their tile, or the smaller copies would have dark rims.
export function* paintSprigs() {
  const data = new Uint8Array(WIDE * HIGH * 4)
  const canvas = document.createElement('canvas')
  canvas.height = ROW
  for (const [name, [left, row, w]] of Object.entries(tiles)) {
    canvas.width = w
    g = canvas.getContext('2d', { willReadFrequently: true })
    r = rng(left * 7 + row * 991 + 4021)
    painters[name]()
    const d = g.getImageData(0, 0, w, ROW).data
    const mean = [0, 0, 0]
    let solid = 0
    for (let i = 0; i < d.length; i += 16)
      if (d[i + 3] > 200) {
        solid++
        for (let c = 0; c < 3; c++) mean[c] += d[i + c]
      }
    for (let y = 0; y < ROW; y++)
      for (let x = 0; x < w; x++) {
        const from = (y * w + x) * 4, to = ((row * ROW + y) * WIDE + left + x) * 4, a = d[from + 3] / 255
        for (let c = 0; c < 3; c++) data[to + c] = d[from + c] * a + (mean[c] / solid) * (1 - a)
        data[to + 3] = d[from + 3]
      }
    yield
  }
  g = null
  const map = new T.DataTexture(data, WIDE, HIGH, T.RGBAFormat)
  map.flipY = true
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// --- Cards -------------------------------------------------------------------

const p = new T.Vector3(), n = new T.Vector3(), tint = new T.Color()
// A sprig held at `at`, running along `way`, its face turned to `out` (both of
// about unit length). `size` scales it from life. The card is creased down the
// middle by `fold`, and its light falls away on either side of the crease.
// `shade` is the tone at the held end and at the tip.
export function card(b, name, at, way, out, { size = 1, fold = 0.18, shade = [0.8, 1], colour = 0xffffff, flip = false } = {}) {
  const [left, row, w] = tiles[name], [wide, long] = spread[name]
  const sheet = bin(b, 'ivy'), first = sheet.pos.length / 3
  const s = [way[1] * out[2] - way[2] * out[1], way[2] * out[0] - way[0] * out[2], way[0] * out[1] - way[1] * out[0]]
  const e = b.frame.elements
  tint.set(colour)
  const edge = 3
  for (let j = 0; j < 2; j++)
    for (let i = -1; i < 2; i++) {
      const u = i * wide * 0.5 * size, v = j * long * size, lift = (i ? -fold : fold) * wide * 0.5 * size
      p.set(...[0, 1, 2].map((c) => at[c] + s[c] * u + way[c] * v + out[c] * lift)).applyMatrix4(b.frame)
      sheet.pos.push(p.x, p.y, p.z)
      // Leaves in a mass are lit by the sky as well as by the way they face.
      const x = out[0] + s[0] * i * 0.55, y = out[1] + s[1] * i * 0.55 + 0.42, z = out[2] + s[2] * i * 0.55
      n.set(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z).normalize()
      sheet.norm.push(n.x, n.y, n.z)
      sheet.color.push(tint.r * shade[j], tint.g * shade[j], tint.b * shade[j])
      const across = ((flip ? -i : i) + 1) / 2
      sheet.uv.push((left + edge + across * (w - 2 * edge)) / WIDE, 1 - (row * ROW + edge + j * (ROW - 2 * edge)) / HIGH)
    }
  // The crease shares its corners, wound to face `out`.
  for (const i of [0, 1]) sheet.index.push(first + i, first + i + 4, first + i + 3, first + i, first + i + 1, first + i + 4)
}
