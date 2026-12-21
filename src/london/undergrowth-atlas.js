// A colour atlas of English October plants, painted once on a canvas.
// 8 x 4 tiles of 256 x 512 px (canvas 2048 x 2048), row 0 at the top.
// Upright plants are seen from the side with the root at the bottom centre of
// the tile. Four tiles are seen from above and drawn squashed (circles are
// ellipses twice as tall as wide) so they look right laid flat on a square.
// Everything is seeded, so the atlas is the same on every run.
import * as T from 'three'
import { finishBuild } from '../world/build.js'

export const columns = 8
export const rows = 4
const TW = 256
const TH = 512
const SIZE = 2048

export const tiles = {
  tussock: 0, deadgrass: 1, fieldgrass: 2, nettle: 3, dock: 4, thistle: 5, teasel: 6, burdock: 7,
  mallow: 8, umbel: 9, plantain: 10, dandelion: 11, bramble: 12, tangle: 13, bracken: 14, rush: 15,
  sedge: 16, reed: 17, leaves: 18, yellowleaves: 19, ivy: 20, elder: 21, hawthorn: 22, blackthorn: 23,
  rose: 24, wands: 25, fungi: 26, weeds: 27, flattened: 28, clematis: 29, ragwort: 30, clover: 31,
}

// ---------------------------------------------------------------- helpers

let seed = 1
function rand() {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const rr = (a, b) => a + (b - a) * rand()
const pick = (a) => a[(rand() * a.length) | 0]
const hs = (h, s, l) => `hsl(${h.toFixed(0)},${Math.max(0, Math.min(100, s)).toFixed(0)}%,${Math.max(0, Math.min(100, l)).toFixed(0)}%)`
const sin = Math.sin
const cos = Math.cos
const PI = Math.PI

let g // the 2d context being painted

function grad(x0, y0, x1, y1, a, b) {
  const q = g.createLinearGradient(x0, y0, x1, y1)
  q.addColorStop(0, a)
  q.addColorStop(1, b)
  return q
}

// A filled ellipse. rot turns it clockwise (the long axis is the y axis).
function disc(x, y, rx, ry, fill, rot = 0) {
  g.fillStyle = fill
  g.beginPath()
  g.ellipse(x, y, rx, ry, rot, 0, PI * 2)
  g.fill()
}

// A point and heading (clockwise from straight up) on a quadratic curve.
function bez(a, c, b, t) {
  const m = 1 - t
  const x = m * m * a[0] + 2 * m * t * c[0] + t * t * b[0]
  const y = m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]
  const dx = 2 * m * (c[0] - a[0]) + 2 * t * (b[0] - c[0])
  const dy = 2 * m * (c[1] - a[1]) + 2 * t * (b[1] - c[1])
  return [x, y, Math.atan2(dx, -dy)]
}

// A tapering curved stroke from (x0,y0) to (x1,y1) bent through (cx,cy).
function taper(x0, y0, cx, cy, x1, y1, w0, w1, fill) {
  const N = 9
  const A = []
  const B = []
  for (let i = 0; i <= N; i++) {
    const [x, y, an] = bez([x0, y0], [cx, cy], [x1, y1], i / N)
    const w = (w0 + (w1 - w0) * (i / N)) / 2
    A.push([x - cos(an) * w, y - sin(an) * w])
    B.push([x + cos(an) * w, y + sin(an) * w])
  }
  g.fillStyle = fill
  g.beginPath()
  g.moveTo(A[0][0], A[0][1])
  for (const p of A) g.lineTo(p[0], p[1])
  for (let i = B.length - 1; i >= 0; i--) g.lineTo(B[i][0], B[i][1])
  g.closePath()
  g.fill()
}
const branch = (a, c, b, w0, w1, fill) => taper(a[0], a[1], c[0], c[1], b[0], b[1], w0, w1, fill)

// A straight stem between two points.
const stem = (x0, y0, x1, y1, w, fill, w1 = w) => taper(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1, w, w1, fill)

// A grass blade: starts at (x,y), leans `ang`, and arcs further by `bend`.
function blade(x, y, ang, len, w, bend, c0, c1) {
  const mx = x + sin(ang) * len * 0.5
  const my = y - cos(ang) * len * 0.5
  const ex = mx + sin(ang + bend) * len * 0.5
  const ey = my - cos(ang + bend) * len * 0.5
  taper(x, y, mx, my, ex, ey, w, Math.max(1.2, w * 0.2), grad(x, y, ex, ey, c0, c1))
}

// A leaf from (x,y) pointing `ang` from vertical. wid is the half-width.
// p moves the widest point (below 1 toward the base, above 1 toward the tip);
// teeth add an edge pattern; bend swings the tip sideways.
function leaf(x, y, ang, len, wid, c0, c1, o = {}) {
  const { p = 1, teeth = 0, amp = 0.2, saw = false, bend = 0, vein = null, veins = 0, holes = 0, spots = null } = o
  g.save()
  g.translate(x, y)
  g.rotate(ang)
  const N = teeth ? teeth * 6 : 14
  const L = []
  const R = []
  const mid = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    let w = wid * sin(PI * Math.pow(t, p))
    if (teeth && w > 0) {
      const ph = (t * teeth) % 1
      w *= 1 + amp * (saw ? (ph - 0.5) * 2 : sin(ph * PI * 2))
    }
    const cx = bend * len * t * t
    mid.push([cx, -len * t, w])
    L.push([cx - w, -len * t])
    R.push([cx + w, -len * t])
  }
  g.fillStyle = grad(0, 0, 0, -len, c0, c1)
  g.beginPath()
  g.moveTo(L[0][0], L[0][1])
  for (const q of L) g.lineTo(q[0], q[1])
  for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1])
  g.closePath()
  g.fill()
  if (vein) {
    g.strokeStyle = vein
    g.lineWidth = Math.max(1.4, wid * 0.07)
    g.beginPath()
    g.moveTo(0, 0)
    for (const m of mid) g.lineTo(m[0], m[1])
    g.stroke()
    if (veins) {
      g.lineWidth = 1.2
      g.beginPath()
      for (let k = 1; k <= veins; k++) {
        const m = mid[Math.round((k / (veins + 1)) * N * 0.9)]
        for (const s of [-1, 1]) {
          g.moveTo(m[0], m[1])
          g.lineTo(m[0] + s * m[2] * 0.85, m[1] - len * 0.09)
        }
      }
      g.stroke()
    }
  }
  if (spots) {
    for (let k = 0; k < 7; k++) {
      const m = mid[(2 + rand() * (N - 5)) | 0]
      disc(m[0] + rr(-0.6, 0.6) * m[2], m[1], rr(1.5, 3.5), rr(1.5, 3.5), spots)
    }
  }
  if (holes) {
    g.globalCompositeOperation = 'destination-out'
    for (let k = 0; k < holes; k++) {
      const m = mid[(3 + rand() * (N - 6)) | 0]
      disc(m[0] + rr(-0.5, 0.5) * m[2], m[1], rr(2, 4.5), rr(2, 4.5), '#000')
    }
    g.globalCompositeOperation = 'source-over'
  }
  g.restore()
}

// A leaf on a thin stalk. (x,y) is where the stalk joins the plant.
function stalked(x, y, ang, plen, len, wid, c0, c1, o = {}, stemCol = '#5a6a30') {
  const ex = x + sin(ang) * plen
  const ey = y - cos(ang) * plen
  if (plen > 0) stem(x, y, ex, ey, 2.4, stemCol, 2)
  leaf(ex, ey, ang, len, wid, c0, c1, o)
}

function berry(x, y, r, c, light) {
  const q = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r)
  q.addColorStop(0, light)
  q.addColorStop(0.35, c)
  q.addColorStop(1, c)
  g.fillStyle = q
  g.beginPath()
  g.arc(x, y, r, 0, PI * 2)
  g.fill()
}

// A little star of dried petal or hair strokes around a point.
function sprig(x, y, n, len, w, col, ang0 = 0, spread = PI * 2) {
  for (let i = 0; i < n; i++) {
    const a = ang0 - spread / 2 + (spread * (i + rand() * 0.6)) / n
    const L = len * rr(0.7, 1.1)
    stem(x, y, x + sin(a) * L, y - cos(a) * L, w, col, 1.4)
  }
}

// Paint a tile at `index`; each tile reseeds so edits stay local.
function paintTile(index, fn) {
  seed = 7919 * (index + 3)
  const c = index % columns
  const r = (index / columns) | 0
  g.save()
  g.beginPath()
  g.rect(c * TW, r * TH, TW, TH)
  g.clip()
  g.translate(c * TW, r * TH)
  fn()
  g.restore()
}

// Draw in a centred 256 x 256 square that is stretched to 256 x 512.
function topDown(fn) {
  g.save()
  g.translate(128, 256)
  g.scale(1, 2)
  fn()
  g.restore()
}

// A fan of grass blades from the bottom centre.
function tuft(n, spread, l0, l1, w0, w1, pal, bendMax, spreadX = 14) {
  for (let i = 0; i < n; i++) {
    const side = rand() < 0.5 ? -1 : 1
    const a = side * Math.pow(rand(), 0.8) * spread
    const L0 = rr(l0, l1) * (1 - Math.abs(a) * 0.22)
    const L = Math.min(L0, fit(a, L0) * 0.8)
    const [c0, c1] = pal(a, L)
    blade(128 + rr(-spreadX, spreadX), 512 + 2, a, L, rr(w0, w1), side * rr(0.15, bendMax), c0, c1)
  }
}

// Shorten a length so a leaf that leans `ang` stays inside the tile's side margins.
const fit = (ang, len, wid = 0, plen = 0) => Math.min(len, Math.max(30, (116 - wid) / Math.max(0.2, Math.abs(sin(ang))) - plen))

// Oat-like seed head along a heading.
function seedhead(x, y, ang, len, w, col, n = 9) {
  for (let k = 0; k < n; k++) {
    const t = k / n
    const off = (k % 2 ? 1 : -1) * w * 0.6
    disc(x + sin(ang) * len * t + cos(ang) * off, y - cos(ang) * len * t + sin(ang) * off, w * (1 - t * 0.45), len / n * 0.9, col, ang)
  }
}

// A daisy flower seen face-on.
function daisy(x, y, r, petal, centre, n = 10) {
  for (let k = 0; k < n; k++) {
    const a = (PI * 2 * k) / n + rr(-0.1, 0.1)
    disc(x + cos(a) * r * 0.7, y + sin(a) * r * 0.7, r * 0.55, r * 0.2, petal, a)
  }
  disc(x, y, r * 0.42, r * 0.42, centre)
}

// An ivy-shaped leaf with five pointed lobes.
function ivyLeaf(x, y, rot, size, c0, c1, vein) {
  const P = [[0, 0.05], [-0.32, 0.08], [-0.62, -0.1], [-0.38, -0.3], [-0.72, -0.5], [-0.28, -0.58], [0, -1],
    [0.28, -0.58], [0.72, -0.5], [0.38, -0.3], [0.62, -0.1], [0.32, 0.08]]
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  g.scale(size, size)
  g.fillStyle = grad(0, 0.1, 0, -1, c0, c1)
  g.beginPath()
  g.moveTo(P[0][0], P[0][1])
  for (const q of P) g.lineTo(q[0], q[1])
  g.closePath()
  g.fill()
  g.strokeStyle = vein
  g.lineWidth = 1.3 / size
  g.beginPath()
  for (const q of [P[2], P[4], P[6], P[8], P[10]]) {
    g.moveTo(0, 0)
    g.lineTo(q[0] * 0.8, q[1] * 0.8)
  }
  g.stroke()
  g.restore()
}

// A round scalloped leaf (mallow, clover) with spoke veins.
function roundLeaf(x, y, r, lobes, c0, c1, vein, rot = 0) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  g.fillStyle = g.createRadialGradient(0, 0, 0, 0, 0, r)
  g.fillStyle.addColorStop(0, c0)
  g.fillStyle.addColorStop(1, c1)
  g.beginPath()
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * PI * 2
    const rad = r * (1 - 0.14 * Math.abs(sin((a * lobes) / 2)))
    g.lineTo(cos(a) * rad, sin(a) * rad)
  }
  g.fill()
  if (vein) {
    g.strokeStyle = vein
    g.lineWidth = 1.4
    g.beginPath()
    for (let i = 0; i < lobes; i++) {
      const a = ((i + 0.5) / lobes) * PI * 2
      g.moveTo(0, 0)
      g.lineTo(cos(a) * r * 0.85, sin(a) * r * 0.85)
    }
    g.stroke()
  }
  g.restore()
}

// A bracken frond: a curved spine with pairs of pinnae, each with pinnules.
function frond(x0, y0, cx, cy, x1, y1, maxL, cols) {
  const a = [x0, y0]
  const c = [cx, cy]
  const b = [x1, y1]
  branch(a, c, b, 5, 2.4, cols.rib)
  const n = 13
  for (let i = 1; i <= n; i++) {
    const t = 0.14 + (i / n) * 0.84
    const [px, py, an] = bez(a, c, b, t)
    const L = maxL * sin(PI * Math.pow((t - 0.05) / 0.95, 0.75)) * 0.95 + 8
    for (const s of [-1, 1]) {
      const pa = an + s * rr(1.0, 1.25)
      const ex = px + sin(pa) * L
      const ey = py - cos(pa) * L
      stem(px, py, ex, ey, 2.2, cols.rib, 1.6)
      for (let k = 1; k <= 7; k++) {
        const u = k / 7.4
        const qx = px + (ex - px) * u
        const qy = py + (ey - py) * u
        const pl = L * 0.3 * (1 - u * 0.75) + 6
        for (const s2 of [-1, 1]) {
          leaf(qx, qy, pa + s2 * 1.0, pl, pl * 0.3, pick(cols.lo), pick(cols.hi), { p: 0.9 })
        }
      }
    }
  }
}

// ----------------------------------------------------------------- plants

// 0: a dense tuft of rough grass, green and straw-dead blades mixed.
function tussock() {
  tuft(120, 1.15, 160, 430, 4, 9, (a, L) => {
    return rand() < 0.38
      ? [hs(38, 30, 32), hs(46, 38, rr(58, 70))]
      : [hs(90, 38, 17), hs(rr(78, 96), 42, 28 + L / 18)]
  }, 1.1, 18)
}

// 1: long pale dead grass, flopping over, with a few spent seed heads.
function deadgrass() {
  tuft(70, 0.7, 250, 470, 3.5, 6, () => [hs(34, 25, 30), hs(44, 32, rr(58, 78))], 1.6, 12)
  for (let i = 0; i < 7; i++) {
    const side = rand() < 0.5 ? -1 : 1
    const a = [128 + rr(-14, 14), 512]
    const tip = [128 + side * rr(30, 95), 512 - rr(280, 410)]
    const c = [a[0] + side * rr(5, 30), 512 - rr(200, 280)]
    branch(a, c, tip, 4, 2.4, hs(40, 30, rr(55, 68)))
    const ang = bez(a, c, tip, 1)[2] + side * 0.25
    seedhead(tip[0], tip[1], ang, rr(34, 50), 4.5, hs(42, 35, rr(62, 75)))
  }
}

// 2: short fine grass tuft with a few seed heads, mostly green-olive.
function fieldgrass() {
  tuft(70, 0.95, 90, 260, 2.8, 5, (a, L) => [hs(82, 38, 17), hs(rr(70, 90), 42, 32 + L / 12)], 0.9, 10)
  for (let i = 0; i < 6; i++) {
    const a = rr(-0.35, 0.35)
    const L = rr(240, 340)
    const x = 128 + rr(-12, 12)
    const tx = x + sin(a) * L
    const ty = 512 - cos(a) * L
    stem(x, 512, tx, ty, 2.6, hs(75, 28, 36), 1.8)
    seedhead(tx, ty, a, rr(34, 50), 3.4, hs(62, 32, 52), 10)
    sprig(tx + sin(a) * 40, ty - cos(a) * 40, 5, 10, 1.6, hs(58, 25, 60), a, 0.9)
  }
}

// 3: stinging nettles dying back.
function nettle() {
  for (let s = 0; s < 6; s++) {
    const x0 = 128 + rr(-34, 34)
    const lean = (x0 - 128) / 180 + rr(-0.12, 0.12)
    const h = rr(250, 470)
    const a = [x0, 512]
    const b = [x0 + sin(lean) * h, 512 - cos(lean) * h]
    const c = [x0 + sin(lean) * h * 0.2, 512 - h * 0.5]
    branch(a, c, b, 5, 3.2, hs(78, 24, 26))
    for (let y = 70, k = 0; y < h - 24; y += rr(44, 58), k++) {
      const t = y / h
      const [px, py] = bez(a, c, b, t)
      const size = 92 - 48 * t
      for (const side of [-1, 1]) {
        const dead = rand()
        const col = dead < 0.3 ? [hs(55, 55, 34), hs(52, 60, 50)] : dead < 0.4 ? [hs(30, 45, 28), hs(36, 50, 42)] : [hs(100, 40, 20), hs(rr(88, 100), 40, 38)]
        stalked(px, py, side * rr(0.95, 1.3), size * 0.22, size, size * 0.4, col[0], col[1], {
          p: 0.6, teeth: 9, amp: 0.4, saw: true, bend: side * rr(0.08, 0.25), vein: hs(90, 30, 52), veins: 3, holes: rand() < 0.4 ? 3 : 0,
        })
      }
      if (t > 0.35 && rand() < 0.7) {
        const side = rand() < 0.5 ? -1 : 1
        const len = rr(40, 58)
        const ex = px + side * len * 0.45
        const ey = py + len * 0.7
        taper(px, py, px + side * len * 0.5, py - 6, ex, ey, 2.2, 1.6, hs(80, 25, 35))
        for (let j = 0; j < 7; j++) {
          const q = bez([px, py], [px + side * len * 0.5, py - 6], [ex, ey], 0.2 + j * 0.12)
          disc(q[0] + rr(-2, 2), q[1] + 2, 3, 3.6, hs(rr(60, 78), 30, rr(38, 55)))
        }
      }
    }
  }
}

// 4: broad dock: big basal leaves and tall stalks of rusty seed whorls.
function dock() {
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1
    const a = side * rr(0.15, 0.95)
    const wd = rr(26, 36)
    const len = fit(a, rr(150, 270), wd)
    const rusty = rand() < 0.35
    leaf(128 + rr(-8, 8), 512, a, len, wd, rusty ? hs(8, 55, 24) : hs(95, 38, 20), rusty ? hs(22, 60, 40) : hs(88, 42, 40), {
      p: 1.05, teeth: 14, amp: 0.1, bend: side * rr(0.1, 0.35), vein: rusty ? hs(20, 50, 50) : hs(85, 30, 62), veins: 5, spots: rusty ? hs(5, 65, 26) : null,
    })
  }
  for (const [x1, h] of [[150, 490], [100, 410]]) {
    const a = [128, 512]
    const b = [x1, 512 - h]
    const c = [128 + (x1 - 128) * 0.3, 512 - h * 0.5]
    branch(a, c, b, 6, 3, hs(14, 50, 30))
    for (let t = 0.45; t < 0.98; t += 0.055) {
      const [px, py] = bez(a, c, b, t)
      for (const s of [-1, 1]) {
        const ex = px + s * 22
        const ey = py - 26
        stem(px, py, ex, ey, 2.2, hs(16, 50, 32), 1.6)
        for (let k = 0; k < 7; k++) {
          disc(ex + rr(-9, 9), ey + rr(-9, 9), rr(3.2, 4.6), rr(4, 6.2), hs(rr(14, 30), rr(50, 68), rr(30, 48)), rr(-0.5, 0.5))
        }
      }
    }
  }
}

// 5: spear thistle gone to seed, with white-buff down.
function thistle() {
  const a = [128, 512]
  const b = [134, 76]
  const c = [118, 300]
  branch(a, c, b, 7, 3, hs(88, 22, 32))
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1
    leaf(128 + rr(-6, 6), 512, side * rr(0.3, 1.0), 118, rr(18, 24), hs(100, 25, 22), hs(92, 22, 46), {
      p: 1, teeth: 8, amp: 0.55, saw: true, bend: side * 0.18, vein: hs(80, 18, 70),
    })
  }
  for (let t = 0.2; t < 0.8; t += 0.14) {
    const [px, py] = bez(a, c, b, t)
    const side = rand() < 0.5 ? -1 : 1
    leaf(px, py, side * 1.0, rr(70, 110), rr(15, 20), hs(100, 25, 24), hs(92, 22, 46), { p: 1, teeth: 6, amp: 0.55, saw: true, bend: side * 0.2, vein: hs(80, 18, 70) })
  }
  const heads = [[b[0], b[1] + 26, 0], [92, 190, -1], [176, 168, 1], [164, 280, 1], [84, 310, -1]]
  for (const [hx, hy, s] of heads) {
    if (s) {
      const q = bez(a, c, b, 0.55)
      branch([q[0], q[1] + 80 * (hy / 300)], [q[0] + s * 24, hy + 40], [hx, hy + 14], 3.4, 2.6, hs(88, 22, 32))
    }
    sprig(hx, hy - 14, 20, rr(26, 36), 2, hs(44, 25, rr(82, 92)), 0, 2.4)
    disc(hx, hy - 4, 14, 12, hs(42, 25, 80))
    disc(hx, hy + 8, 14, 17, hs(92, 28, 30))
    g.strokeStyle = hs(92, 30, 18)
    g.lineWidth = 1.6
    g.beginPath()
    for (let k = 0; k < 14; k++) {
      const an = rr(-1.4, 1.4) + PI
      g.moveTo(hx + sin(an) * 9, hy + 8 - cos(an) * 12)
      g.lineTo(hx + sin(an) * 18, hy + 8 - cos(an) * 23)
    }
    g.stroke()
  }
  disc(b[0] - 6, b[1] + 8, 8, 5, hs(310, 40, 50))
}

// 6: dead teasel: pale stalks, spiny oval heads, cupped dead leaves.
function teasel() {
  const stalks = [[100, 490], [160, 440], [130, 520 - 150]]
  for (const [x1, h] of stalks) {
    const a = [128, 512]
    const b = [x1, 512 - Math.min(h, 480)]
    const c = [128 + (x1 - 128) * 0.2, 512 - Math.min(h, 480) * 0.5]
    branch(a, c, b, 6, 3.6, hs(36, 26, 52))
    g.fillStyle = hs(34, 28, 40)
    for (let t = 0.1; t < 0.9; t += 0.05) {
      const [px, py] = bez(a, c, b, t)
      disc(px + rr(-3, 3), py, 1.3, 1.3, hs(34, 28, 38))
    }
    for (let t = 0.25; t < 0.8; t += 0.23) {
      const [px, py] = bez(a, c, b, t)
      for (const s of [-1, 1]) {
        leaf(px, py, s * 0.75, rr(80, 110), 13, hs(38, 25, 40), hs(46, 30, 66), { p: 0.8, bend: -s * 0.22, vein: hs(40, 20, 72), teeth: 5, amp: 0.2 })
      }
    }
    const top = bez(a, c, b, 1)
    const hy = top[1] - 6
    // spiny oval head
    g.save()
    g.translate(top[0], hy)
    g.rotate(top[2])
    g.fillStyle = grad(0, 0, 0, -80, hs(28, 38, 24), hs(36, 36, 46))
    g.beginPath()
    g.moveTo(0, 8)
    g.quadraticCurveTo(24, -30, 0, -80)
    g.quadraticCurveTo(-24, -30, 0, 8)
    g.fill()
    g.strokeStyle = hs(40, 30, 66)
    g.lineWidth = 2
    g.beginPath()
    for (let r = 0; r < 12; r++) {
      const y = -6 - r * 6
      const wd = 17 * sin(PI * (0.1 + r / 12.8))
      for (let c2 = -2; c2 <= 2; c2++) {
        const x = (c2 + (r % 2) * 0.5) * (wd / 2.4)
        g.moveTo(x, y)
        g.lineTo(x * 1.25, y - 6)
      }
    }
    g.stroke()
    // long curved bracts under the head
    g.strokeStyle = hs(38, 28, 50)
    g.lineWidth = 2.2
    for (const s of [-1, 1]) {
      g.beginPath()
      g.moveTo(s * 4, 8)
      g.quadraticCurveTo(s * 46, -10, s * 24, -70)
      g.stroke()
    }
    g.restore()
  }
}

// 7: burdock: huge low heart leaves, a branching stalk with round brown burs.
function burdock() {
  const cols = [[hs(100, 30, 18), hs(96, 36, 36)], [hs(95, 25, 24), hs(88, 20, 54)], [hs(70, 40, 24), hs(60, 45, 42)]]
  for (let i = 0; i < 5; i++) {
    const side = i % 2 ? 1 : -1
    const a = side * rr(0.15, 0.9)
    const c = pick(cols)
    const pl = rr(40, 80)
    stalked(128, 512, a, pl, fit(a, rr(120, 160), 50, pl), rr(46, 56), c[0], c[1], {
      p: 0.55, bend: side * 0.12, vein: hs(90, 20, 62), veins: 5,
    }, hs(92, 30, 34))
  }
  const a = [128, 512]
  const b = [140, 90]
  const c = [114, 300]
  branch(a, c, b, 8, 3, hs(35, 30, 30))
  const spots = [[b[0], b[1]], [86, 170], [186, 150], [176, 260], [78, 280]]
  spots.forEach(([bx, by], k) => {
    if (k) branch(bez(a, c, b, 0.35 + k * 0.1), [bx - (bx - 128) * 0.2, by + 70], [bx, by + 12], 4, 3, hs(35, 30, 30))
    const col = k === 4 ? hs(88, 28, 34) : hs(30, 45, 28)
    disc(bx, by, 17, 17, col)
    g.strokeStyle = hs(34, 55, 50)
    g.lineWidth = 2
    g.beginPath()
    for (let j = 0; j < 30; j++) {
      const an = rr(0, PI * 2)
      g.moveTo(bx + cos(an) * 12, by + sin(an) * 12)
      g.lineTo(bx + cos(an) * 23, by + sin(an) * 23)
    }
    g.stroke()
    disc(bx, by, 12, 12, hs(28, 45, 22))
  })
  leaf(150, 330, 0.9, 60, 20, hs(70, 30, 26), hs(55, 40, 40), { p: 0.6, vein: hs(60, 30, 60) })
}

// 8: common mallow: sprawling rounded leaves, a few pale mauve flowers.
function mallow() {
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1
    const a = [128 + rr(-8, 8), 512]
    const tip = [128 + side * rr(55, 118), 512 - rr(110, 280)]
    const c = [128 + side * rr(15, 60), 512 - rr(180, 260)]
    branch(a, c, tip, 4.2, 2.6, hs(95, 25, 32))
    for (let t = 0.25; t <= 1.001; t += 0.25) {
      const [px, py] = bez(a, c, tip, t)
      const r = rr(24, 38)
      const x = px + side * r * 0.4
      const y = py + 10
      const yl = rand() < 0.2
      roundLeaf(x, y, r, 7, yl ? hs(60, 50, 40) : hs(100, 38, 22), yl ? hs(50, 55, 52) : hs(95, 36, 40), hs(95, 25, 55), rr(0, 6))
    }
  }
  for (const [x, y] of [[70, 330], [188, 250], [120, 190]]) {
    for (let k = 0; k < 5; k++) {
      const a = (PI * 2 * k) / 5 - PI / 2
      disc(x + cos(a) * 13, y + sin(a) * 13, 14, 11, hs(318, 45, 82), a)
      g.strokeStyle = hs(322, 45, 48)
      g.lineWidth = 1.4
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + cos(a) * 22, y + sin(a) * 22)
      g.moveTo(x + cos(a) * 8 - sin(a) * 4, y + sin(a) * 8 + cos(a) * 4)
      g.lineTo(x + cos(a) * 20 - sin(a) * 6, y + sin(a) * 20 + cos(a) * 6)
      g.stroke()
    }
    disc(x, y, 4, 4, hs(300, 25, 40))
  }
}

// 9: dead umbellifer stalks (hemlock, cow parsley) with dry seed umbels.
function umbel() {
  for (let i = 0; i < 4; i++) {
    const lean = (i - 1.5) * 0.09 + rr(-0.04, 0.04)
    const h = rr(340, 490)
    const x0 = 128 + (i - 1.5) * 16
    const a = [x0, 512]
    const b = [x0 + sin(lean) * h, 512 - cos(lean) * h]
    const c = [x0 + sin(lean) * h * 0.4, 512 - h * 0.5]
    branch(a, c, b, 6, 3.6, hs(46, 40, 60))
    if (i % 2 === 0) {
      for (let t = 0.08; t < 0.7; t += 0.07) {
        const [px, py, an] = bez(a, c, b, t)
        disc(px + rr(-1.2, 1.2), py, 2.6, rr(4, 7), hs(322, 30, 26), an)
      }
    }
    for (let t = 0.2; t < 0.8; t += 0.2) {
      const [px, py] = bez(a, c, b, t)
      disc(px, py, 4.5, 2.4, hs(40, 30, 40))
      sprig(px, py, 3, 22, 2, hs(40, 25, 50), rr(-1, 1), 1.6)
    }
    const top = bez(a, c, b, 1)
    const col = hs(42, 32, rr(50, 62))
    const seed = hs(35, 38, rr(30, 42))
    const arm = (t, sdir) => {
      const q = bez(a, c, b, t)
      const tip = [q[0] + sdir * 30, q[1] - 40]
      branch([q[0], q[1]], [q[0] + sdir * 4, q[1] - 24], tip, 2.6, 2, col)
      return tip
    }
    for (const [t, s] of [[0.78, -1], [0.88, 1]]) {
      const tip = arm(t, s)
      umbelTop(tip[0], tip[1], 24, 7, 1.2, col, seed)
    }
    umbelTop(top[0], top[1], 44, 12, 1.25, col, seed)
  }
  for (let k = 0; k < 4; k++) {
    const side = k % 2 ? 1 : -1
    leaf(128 + rr(-18, 18), 512, side * rr(0.3, 0.9), rr(70, 120), 9, hs(30, 35, 22), hs(38, 35, 38), { p: 0.9, teeth: 6, amp: 0.5, saw: true, bend: side * 0.3 })
  }
}

// An umbrella of spokes with small seed clusters at the tips.
function umbelTop(x, y, len, n, spread, col, seed) {
  for (let k = 0; k < n; k++) {
    const a = -spread + (2 * spread * k) / (n - 1) + rr(-0.05, 0.05)
    const L = len * rr(0.85, 1.1) * (1 - 0.3 * Math.abs(a) / spread)
    const tx = x + sin(a) * L
    const ty = y - cos(a) * L * 0.8
    taper(x, y, x + sin(a) * L * 0.35, y - cos(a) * L * 0.5, tx, ty, 2.2, 2, col)
    for (let j = 0; j < 5; j++) {
      const b = a - 0.8 + (1.6 * j) / 4
      const sx = tx + sin(b) * 9
      const sy = ty - cos(b) * 9
      stem(tx, ty, sx, sy, 2, col)
      disc(sx, sy, 2.8, 3.8, seed, b)
    }
    disc(tx, ty, 3, 3, seed)
  }
}

// 10 (top-down): a rosette of broad ribbed plantain leaves with seed spikes.
function plantain() {
  topDown(() => {
    for (let ring = 0; ring < 2; ring++) {
      const n = ring ? 7 : 8
      for (let i = 0; i < n; i++) {
        const a = (PI * 2 * (i + (ring ? 0.5 : 0))) / n + rr(-0.12, 0.12)
        const brown = rand() < 0.18
        const len = ring ? 78 : rr(104, 120)
        g.save()
        g.rotate(a)
        leaf(0, 0, 0, len, ring ? 24 : 32, brown ? hs(35, 40, 28) : hs(100, 38, 22 + ring * 4), brown ? hs(40, 50, 40) : hs(90, 40, 38 + ring * 5), { p: 0.85, vein: hs(85, 30, 62) })
        g.strokeStyle = hs(85, 30, rr(48, 58))
        g.lineWidth = 1.5
        g.beginPath()
        for (const o of [-0.45, -0.22, 0.22, 0.45]) {
          g.moveTo(0, -5)
          g.quadraticCurveTo(o * len * 0.65, -len * 0.5, o * len * 0.22, -len * 0.88)
        }
        g.stroke()
        g.restore()
      }
    }
    for (const a of [0.5, 2.2, 4.0]) {
      g.save()
      g.rotate(a)
      stem(0, -20, 0, -118, 3, hs(70, 30, 38), 2.4)
      taper(0, -70, 0, -90, 0, -118, 8, 5, hs(25, 45, 22))
      g.restore()
    }
  })
}

// 11 (top-down): a rosette of toothed dandelion leaves, one flower and one seed clock.
function dandelion() {
  topDown(() => {
    for (let i = 0; i < 13; i++) {
      const a = (PI * 2 * i) / 13 + rr(-0.1, 0.1)
      g.save()
      g.rotate(a)
      const len = rr(95, 118)
      leaf(0, 0, 0, len, 20, hs(95, 40, 22), hs(85, 48, rr(36, 46)), { p: 1.5, teeth: 6, amp: 0.7, saw: true, vein: hs(80, 30, 62) })
      g.restore()
    }
    daisy(-22, 6, 34, hs(48, 96, 54), hs(40, 95, 42), 20)
    daisy(-22, 6, 22, hs(52, 98, 62), hs(38, 95, 40), 14)
    const x = 56
    const y = -34
    disc(x, y, 6, 6, hs(80, 20, 55))
    g.strokeStyle = hs(50, 12, 90)
    g.lineWidth = 2
    g.beginPath()
    for (let k = 0; k < 40; k++) {
      const a = (PI * 2 * k) / 40
      g.moveTo(x, y)
      g.lineTo(x + cos(a) * 30, y + sin(a) * 30)
    }
    g.stroke()
    for (let k = 0; k < 20; k++) {
      const a = (PI * 2 * k) / 20 + 0.1
      disc(x + cos(a) * 31, y + sin(a) * 31, 3.5, 3.5, hs(50, 10, 95))
    }
  })
}

// Compound bramble leaf: three or five leaflets on a stalk, in autumn colour.
function brambleLeaf(x, y, ang, size, tone) {
  const pal = [
    [hs(100, 30, 20), hs(96, 34, 36)], [hs(335, 32, 22), hs(340, 40, 36)], [hs(2, 55, 28), hs(10, 62, 44)], [hs(60, 45, 28), hs(52, 55, 46)],
  ][tone]
  const n = rand() < 0.5 ? 5 : 3
  const ex = x + sin(ang) * size * 0.4
  const ey = y - cos(ang) * size * 0.4
  stem(x, y, ex, ey, 2.4, hs(10, 30, 28), 1.8)
  for (let i = 0; i < n; i++) {
    const o = n === 3 ? (i - 1) * 0.95 : (i - 2) * 0.7
    const L = size * (i === (n - 1) / 2 ? 0.8 : 0.6)
    leaf(ex, ey, ang + o, L, L * 0.34, pal[0], pal[1], { p: 0.8, teeth: 8, amp: 0.15, saw: true, vein: hs(90, 25, 58) })
  }
}

// A cluster of drupes.
function blackberry(x, y, r, black) {
  for (let i = 0; i < 9; i++) {
    const a = rr(0, PI * 2)
    const d = rr(0, r * 1.4)
    const c = black ? hs(280, 25, 11) : hs(0, 72, 34)
    berry(x + cos(a) * d * 0.8, y + sin(a) * d * 1.1, r * 0.7, c, black ? hs(260, 20, 40) : hs(5, 70, 55))
  }
}

// 12: bramble canes arching from the base with leaves and blackberries.
function bramble() {
  for (let i = 0; i < 3; i++) {
    const side = i - 1
    const a = [128 + side * 12, 512]
    const tip = [128 + side * rr(55, 95) + rr(-12, 12), 512 - rr(190, 330)]
    const c = [128 + side * rr(10, 30), 512 - rr(330, 440)]
    branch(a, c, tip, 8, 3, grad(0, 512, 0, 200, hs(8, 40, 26), hs(40, 30, 38)))
    g.fillStyle = hs(5, 45, 26)
    for (let t = 0.1; t < 1; t += 0.09) {
      const [px, py, an] = bez(a, c, tip, t)
      const s = rand() < 0.5 ? -1 : 1
      leaf(px, py, an + s * 1.5, 9, 3, hs(5, 50, 22), hs(10, 55, 36), {})
    }
    for (let t = 0.2; t <= 1.001; t += 0.16) {
      const [px, py, an] = bez(a, c, tip, t)
      const s = rand() < 0.5 ? -1 : 1
      brambleLeaf(px, py, an + s * rr(0.7, 1.2), rr(52, 70), (rand() * 4) | 0)
    }
    const [bx, by] = bez(a, c, tip, 0.62)
    blackberry(bx + side * 14, by + 12, 6, true)
    blackberry(tip[0] + side * 8, tip[1] + 18, 5.5, false)
  }
}

// 13: a low dense bramble and weed tangle, wider than tall.
function tangle() {
  for (let i = 0; i < 9; i++) {
    const s = i % 2 ? 1 : -1
    const a = [128 + rr(-20, 20), 512]
    const tip = [128 + s * rr(40, 120), 512 - rr(60, 150)]
    branch(a, [128 + s * rr(10, 60), 512 - rr(150, 230)], tip, 5, 2.2, hs(5, 35, 28))
  }
  const items = []
  for (let i = 0; i < 90; i++) {
    const a = rr(0, PI * 2)
    const d = Math.sqrt(rand())
    items.push([128 + cos(a) * d * 118, 512 - 14 - (1 + sin(a)) * 0.5 * d * 190 - rr(0, 20)])
  }
  items.sort((p, q) => p[1] - q[1])
  for (const [x, y] of items) {
    const lift = (512 - y) / 200
    const r = rand()
    const L = rr(26, 48)
    if (r < 0.18) {
      blade(x, y + 6, rr(-0.8, 0.8), rr(50, 90), 3.4, rr(-0.5, 0.5), hs(80, 35, 24), hs(70, 38, 42 + lift * 8))
    } else {
      const red = r < 0.45
      const c0 = red ? hs(rr(0, 14), 55, 22 + lift * 8) : hs(rr(80, 105), 36, 18 + lift * 8)
      const c1 = red ? hs(rr(5, 18), 62, 36 + lift * 12) : hs(rr(80, 105), 40, 32 + lift * 14)
      leaf(x, y, rr(0, PI * 2), L, L * 0.34, c0, c1, { p: 0.8, teeth: 7, amp: 0.15, saw: true, vein: hs(90, 20, 56) })
    }
  }
  blackberry(80, 400, 5.5, true)
  blackberry(180, 380, 5.5, false)
  blackberry(130, 330, 5, true)
}

// 14: bracken fronds, golden-rust and brown.
function bracken() {
  const cols = [
    { rib: hs(18, 50, 24), lo: [hs(22, 70, 32), hs(28, 72, 38)], hi: [hs(34, 80, 48), hs(40, 85, 52)] },
    { rib: hs(15, 40, 22), lo: [hs(18, 55, 24), hs(24, 55, 30)], hi: [hs(24, 62, 38), hs(30, 66, 42)] },
    { rib: hs(26, 45, 28), lo: [hs(38, 75, 36), hs(44, 75, 42)], hi: [hs(46, 85, 54), hs(52, 85, 56)] },
  ]
  frond(138, 512, 190, 400, 188, 190, 62, cols[1])
  frond(118, 512, 70, 380, 66, 170, 62, cols[0])
  frond(128, 512, 124, 300, 136, 40, 66, cols[2])
}

// 15: soft rush clump, dark smooth stems, brown flower tufts below the tips.
function rush() {
  for (let i = 0; i < 70; i++) {
    const a = rr(-0.38, 0.38)
    const L = rr(260, 470) * (1 - Math.abs(a) * 0.35)
    const x = 128 + rr(-16, 16)
    const tx = x + sin(a + a * 0.3) * L
    const ty = 512 - cos(a) * L
    const w = rr(3.4, 5)
    taper(x, 514, x + sin(a) * L * 0.5, 512 - L * 0.5, tx, ty, w, 1.6, grad(x, 512, tx, ty, hs(100, 35, 16), hs(rr(100, 112), 45, 28)))
    stem(x, 514, x + sin(a) * 28, 486, w + 0.4, hs(24, 40, 24))
    if (i % 5 === 0) {
      const q = bez([x, 514], [x + sin(a) * L * 0.5, 512 - L * 0.5], [tx, ty], 0.88)
      const s = a < 0 ? -1 : 1
      stem(q[0], q[1], q[0] + s * 16, q[1] - 24, 2.4, hs(100, 38, 24), 2)
      sprig(q[0] + s * 16, q[1] - 24, 7, 15, 2.2, hs(28, 45, 28), s * 0.4, 1.8)
      for (let k = 0; k < 5; k++) disc(q[0] + s * 16 + rr(-9, 9), q[1] - 24 - rr(4, 18), 3.5, 3.5, hs(26, 50, rr(26, 40)))
    }
  }
}

// 16: sedge tussock, arching broad yellow-green blades, brown flower spikes.
function sedge() {
  tuft(60, 1.0, 160, 400, 7, 12, (a, L) => (rand() < 0.2 ? [hs(48, 40, 30), hs(48, 45, 52)] : [hs(75, 45, 24), hs(rr(58, 72), 55, 44 + L / 22)]), 1.2, 14)
  for (let i = 0; i < 5; i++) {
    const s = rand() < 0.5 ? -1 : 1
    const a = [128 + rr(-10, 10), 512]
    const tip = [128 + s * rr(20, 80), 512 - rr(300, 440)]
    branch(a, [a[0] + s * 6, 512 - 260], tip, 4, 2.4, hs(70, 38, 34))
    for (let k = 0; k < 3; k++) {
      const q = bez(a, [a[0] + s * 6, 512 - 260], tip, 1 - k * 0.04)
      disc(q[0] + (k - 1) * 3, q[1] - 6 + k * 3, 3.8, 11, hs(26, 50, rr(24, 34)), (q[2] || 0) + (k - 1) * 0.3)
    }
  }
}

// 17: common reed: tall stems, leaves held out sideways, purple-brown plumes.
function reed() {
  for (let i = 0; i < 7; i++) {
    const x0 = 128 + (i - 3) * 9
    const lean = (i - 3) * 0.04 + rr(-0.02, 0.02)
    const h = rr(380, 490)
    const a = [x0, 512]
    const b = [x0 + sin(lean) * h, 512 - cos(lean) * h]
    const c = [x0 + sin(lean) * h * 0.4, 512 - h * 0.5]
    branch(a, c, b, 5, 3.4, hs(46, 28, 46))
    for (let t = 0.12; t < 0.78; t += 0.095) {
      const [px, py] = bez(a, c, b, t)
      const s = rand() < 0.5 ? -1 : 1
      const L = rr(120, 175) * (1.1 - t * 0.5)
      blade(px, py, s * rr(0.9, 1.35), L, 10, s * rr(0.4, 0.9), hs(72, 24, 36), hs(66, 28, 58))
    }
    const top = bez(a, c, b, 1)
    plume(top[0], top[1] + 12, top[2], 70)
  }
}

// A feathery reed plume.
function plume(x, y, ang, len) {
  g.save()
  g.translate(x, y)
  g.rotate(ang)
  disc(0, -len * 0.45, 8, len * 0.5, hs(335, 18, 30))
  for (let i = 0; i < 70; i++) {
    const t = rand()
    const s = rand() < 0.5 ? -1 : 1
    const w = (1 - Math.abs(t - 0.4) * 1.2) * 20 + 4
    const y0 = -t * len
    const col = rand() < 0.3 ? hs(30, 18, 62) : hs(rr(325, 345), 20, rr(26, 44))
    taper(0, y0, s * w * 0.5, y0 - 8, s * w, y0 + rr(4, 18), 2.2, 1.6, col)
  }
  g.restore()
}

// 18 (top-down): drift of fallen oak, elm and hawthorn leaves.
function leaves() {
  topDown(() => {
    const browns = [hs(25, 60, 30), hs(30, 65, 40), hs(18, 55, 28), hs(38, 62, 44), hs(45, 72, 48), hs(20, 40, 20), hs(12, 55, 34)]
    const lift = [hs(30, 65, 48), hs(38, 70, 54), hs(26, 60, 40)]
    for (let i = 0; i < 135; i++) {
      const a = rr(0, PI * 2)
      const d = Math.pow(rand(), 0.7) * 108 * (0.8 + 0.2 * sin(a * 3 + 1))
      const kind = (rand() * 3) | 0
      const size = i < 30 ? rr(48, 66) : rr(30, 56)
      const base = pick(browns)
      const up = pick(lift)
      const o = kind === 0 ? { p: 1, teeth: 5, amp: 0.38, vein: hs(30, 40, 20) } : kind === 1 ? { p: 0.9, teeth: 9, amp: 0.2, saw: true, vein: hs(30, 40, 22) } : { p: 0.8, teeth: 3, amp: 0.4, saw: true, vein: hs(28, 40, 22) }
      leaf(cos(a) * d, sin(a) * d, rr(0, PI * 2), size * (kind === 2 ? 0.7 : 1), size * (kind === 0 ? 0.3 : 0.28), base, i < 30 ? hs(22, 40, 20) : up, o)
    }
  })
}

// 19 (top-down): sparser scatter of fallen yellow ash and elm leaves.
function yellowleaves() {
  topDown(() => {
    for (let i = 0; i < 38; i++) {
      const a = rr(0, PI * 2)
      const d = Math.sqrt(rand()) * 112
      const x = cos(a) * d
      const y = sin(a) * d
      const rot = rr(0, PI * 2)
      if (i % 3 === 0) {
        // ash: a spine with leaflets in pairs
        g.save()
        g.translate(x, y)
        g.rotate(rot)
        stem(0, 0, 0, -50, 2.2, hs(50, 40, 50), 1.6)
        for (let k = 1; k <= 4; k++) {
          for (const s of [-1, 1]) leaf(0, -k * 11, s * 1.1, 24 - k, 8, hs(50, 80, 46), hs(54, 85, 60), { p: 0.9, vein: hs(46, 60, 40) })
        }
        leaf(0, -50, 0, 22, 7, hs(50, 80, 46), hs(54, 85, 60), { vein: hs(46, 60, 40) })
        g.restore()
      } else {
        const green = rand() < 0.3
        leaf(x, y, rot, rr(34, 52), 14, green ? hs(75, 55, 36) : hs(48, 80, 44), green ? hs(66, 60, 50) : hs(54, 88, 62), { p: 0.95, teeth: 8, amp: 0.2, saw: true, vein: hs(40, 50, 40) })
      }
    }
  })
}

// 20: an ivy mat at the foot of a wall, glossy dark leaves on wiry stems.
function ivy() {
  for (let i = 0; i < 9; i++) {
    const s = rand() < 0.5 ? -1 : 1
    const a = [128 + rr(-30, 30), 512]
    stem(a[0], 512, a[0] + s * rr(10, 90), 512 - rr(90, 260), 3.2, hs(30, 25, 22), 2.2)
  }
  const items = []
  for (let i = 0; i < 200; i++) {
    const x = 128 + rr(-98, 98)
    const maxH = 110 + 130 * Math.max(0, 1 - Math.abs(x - 128) / 110) + rr(0, 40)
    items.push([x, 512 - Math.pow(rand(), 1.3) * maxH - 6])
  }
  items.sort((p, q) => p[1] - q[1])
  for (const [x, y] of items) {
    const lift = (512 - y) / 260
    ivyLeaf(x, y + 10, rr(-1.5, 1.5) + (x < 128 ? -0.4 : 0.4) * lift, rr(32, 50), hs(130, 42, 12 + lift * 6), hs(rr(115, 130), 42, 22 + lift * 12), hs(90, 28, rr(40, 55)))
    if (rand() < 0.15) disc(x - 6, y - 12, 3, 8, hs(125, 30, 40), rr(-1, 1))
  }
}

// An elder-like compound leaf: leaflets on a spine.
function pinnate(x, y, ang, len, c0, c1) {
  const ex = x + sin(ang) * len
  const ey = y - cos(ang) * len
  stem(x, y, ex, ey, 2.4, hs(330, 25, 30), 1.8)
  for (let k = 1; k <= 2; k++) {
    const t = 0.25 + k * 0.25
    for (const s of [-1, 1]) leaf(x + (ex - x) * t, y + (ey - y) * t, ang + s * 0.9, len * 0.5, len * 0.17, c0, c1, { p: 0.9, teeth: 8, amp: 0.2, saw: true, vein: hs(70, 30, 56) })
  }
  leaf(ex, ey, ang, len * 0.5, len * 0.17, c0, c1, { p: 0.9, teeth: 8, amp: 0.2, saw: true, vein: hs(70, 30, 56) })
}

// A drooping flat cluster of berries on red stalks.
function cluster(x, y, n, spread, stalk, berryCol, light, r) {
  for (let i = 0; i < n; i++) {
    const a = -spread + (2 * spread * i) / (n - 1)
    const L = 30 + rr(0, 16) - Math.abs(a) * 6
    const ex = x + sin(a) * L * 1.5
    const ey = y + 8 + (1 - cos(a)) * L * 0.4 + rr(-3, 3)
    taper(x, y, x + sin(a) * L * 0.6, y - 16, ex, ey, 2.2, 2, stalk)
    for (let k = 0; k < 3; k++) berry(ex + rr(-8, 8), ey + rr(0, 12), r, berryCol, light)
  }
}

// 21: an elder branch: yellowing pinnate leaves, black berries on red stalks.
function elder() {
  const a = [128, 512]
  const b = [158, 70]
  const c = [96, 300]
  branch(a, c, b, 12, 3.4, grad(0, 512, 0, 70, hs(320, 20, 24), hs(50, 25, 36)))
  for (const t of [0.3, 0.45, 0.6, 0.75, 0.9]) {
    const [px, py] = bez(a, c, b, t)
    for (const s of [-1, 1]) {
      const yl = rand() < 0.5
      pinnate(px, py, s * rr(0.9, 1.3), rr(70, 100) * (1.1 - t * 0.4), yl ? hs(58, 60, 36) : hs(95, 35, 24), yl ? hs(54, 65, 54) : hs(90, 40, 38))
    }
  }
  for (const [t, s] of [[0.4, -1], [0.62, 1], [0.84, -1]]) {
    const [px, py] = bez(a, c, b, t)
    const tip = [px + s * 40, py - 50]
    branch([px, py], [px + s * 8, py - 40], tip, 5, 3, hs(330, 25, 30))
    cluster(tip[0], tip[1], 9, 1.15, hs(350, 55, 34), hs(300, 28, 11), hs(280, 20, 48), 6)
  }
  const top = bez(a, c, b, 1)
  cluster(top[0], top[1] + 4, 9, 1.2, hs(350, 55, 34), hs(300, 28, 11), hs(280, 20, 48), 6)
}

// A hawthorn leaf: small, three-lobed, toothed.
const hawLeaf = (x, y, ang, s, orange) =>
  leaf(x, y, ang, s, s * 0.45, orange ? hs(18, 70, 32) : hs(100, 30, 22), orange ? hs(32, 78, 48) : hs(92, 34, 40), { p: 0.8, teeth: 3, amp: 0.55, saw: true, vein: hs(70, 30, 52) })

// 22: hawthorn twig spray, dull and orange leaves, many dark red haws.
function hawthorn() {
  const main = [[128, 512], [80, 330], [150, 70]]
  branch(...main, 8, 3, hs(25, 25, 24))
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1
    const t = 0.18 + i * 0.13
    const q = bez(...main, t)
    const tip = [q[0] + s * rr(50, 90), q[1] - rr(40, 90)]
    const c2 = [q[0] + s * 10, q[1] - 40]
    branch([q[0], q[1]], c2, tip, 4.4, 2.4, hs(25, 25, 26))
    for (let k = 0; k < 6; k++) {
      const [px, py, an] = bez([q[0], q[1]], c2, tip, 0.25 + k * 0.14)
      const o = rand() < 0.35
      hawLeaf(px, py, an + (k % 2 ? 1 : -1) * 0.9, rr(26, 38), o)
      if (k % 2) {
        stem(px, py, px - s * 3, py - 14, 2.2, hs(30, 30, 30), 1.8)
        leaf(px, py, an - 1.5, 7, 2, hs(30, 25, 22), hs(30, 25, 22), {})
      }
    }
    const [hx, hy] = bez([q[0], q[1]], c2, tip, 0.85)
    for (let k = 0; k < 6; k++) haw(hx + rr(-14, 14), hy + 4 + rr(0, 24))
  }
  for (let t = 0.35; t < 0.95; t += 0.15) {
    const [px, py] = bez(...main, t)
    for (let k = 0; k < 5; k++) haw(px + rr(-18, 18), py + rr(0, 20))
    hawLeaf(px, py, rr(-1.6, 1.6), 30, rand() < 0.4)
  }
}
function haw(x, y) {
  berry(x, y, 6.2, hs(355, 70, 28), hs(2, 75, 50))
  disc(x, y + 5.6, 2.2, 1.8, hs(25, 30, 14))
}

// 23: blackthorn: dark spiny twigs, few leaves, blue-black sloes with a bloom.
function blackthorn() {
  const twig = hs(25, 20, 14)
  const main = [[128, 512], [100, 300], [140, 60]]
  branch(...main, 9, 3, twig)
  for (let i = 0; i < 11; i++) {
    const s = i % 2 ? 1 : -1
    const q = bez(...main, 0.12 + i * 0.08)
    const tip = [q[0] + s * rr(40, 100), q[1] - rr(30, 80)]
    const c2 = [q[0] + s * 30, q[1] - rr(0, 30)]
    branch([q[0], q[1]], c2, tip, 4.4, 2.2, twig)
    for (let k = 0; k < 4; k++) {
      const [px, py, an] = bez([q[0], q[1]], c2, tip, 0.3 + k * 0.2)
      const sp = k % 2 ? 1 : -1
      stem(px, py, px + sin(an + sp * 1.2) * 18, py - cos(an + sp * 1.2) * 18, 3, twig, 1.4)
    }
    for (let k = 0; k < 2; k++) {
      const [px, py] = bez([q[0], q[1]], c2, tip, 0.5 + k * 0.4)
      if (rand() < 0.6) leaf(px, py, rr(-1.6, 1.6), rr(24, 32), 8, hs(85, 28, 26), hs(72, 38, 42), { p: 0.8, teeth: 7, amp: 0.2, saw: true, vein: hs(80, 20, 55) })
    }
    const [sx, sy] = bez([q[0], q[1]], c2, tip, 0.65)
    for (let k = 0; k < 3; k++) sloe(sx + rr(-8, 8), sy + 6 + rr(0, 16))
  }
  for (let t = 0.3; t < 1; t += 0.2) {
    const [px, py] = bez(...main, t)
    sloe(px + 8, py + 8)
    sloe(px - 6, py + 16)
  }
}
function sloe(x, y) {
  berry(x, y, 7, hs(245, 28, 16), hs(215, 18, 62))
  disc(x - 2, y - 2, 4, 3, hs(215, 20, 62))
  berry(x + 0.5, y + 1, 5.5, hs(245, 28, 16), hs(240, 24, 30))
}

// 24: dog rose: arching thorny canes, a few leaves, bright orange-red hips.
function rose() {
  for (let i = 0; i < 3; i++) {
    const s = i - 1
    const a = [128 + s * 10, 512]
    const tip = [128 + s * rr(60, 100), 512 - rr(210, 330)]
    const c = [128 + s * rr(0, 24), 512 - rr(350, 470)]
    branch(a, c, tip, 7.5, 3, grad(0, 512, 0, 200, hs(85, 22, 24), hs(70, 30, 36)))
    for (let t = 0.1; t < 1; t += 0.12) {
      const [px, py, an] = bez(a, c, tip, t)
      const sd = rand() < 0.5 ? -1 : 1
      taper(px, py, px + sin(an + sd * 1.2) * 5, py - cos(an + sd * 1.2) * 5, px + sin(an + sd * 1.0) * 11 + sd * 3, py - cos(an + sd * 1.0) * 11 + 5, 5, 1.2, hs(8, 45, 32))
    }
    for (let t = 0.3; t <= 1.001; t += 0.22) {
      const [px, py, an] = bez(a, c, tip, t)
      const sd = rand() < 0.5 ? -1 : 1
      const ang = an + sd * 1.1
      const ex = px + sin(ang) * 30
      const ey = py - cos(ang) * 30
      stem(px, py, ex, ey, 2.4, hs(90, 25, 30), 2)
      const yl = rand() < 0.25
      for (let k = 0; k < 5; k++) {
        const o = (k - 2) * 0.7
        const L = k === 2 ? 34 : 28
        leaf(px + (ex - px) * (k === 2 ? 1 : 0.6 + (k % 2) * 0.1), py + (ey - py) * (k === 2 ? 1 : 0.6), ang + o * (k === 2 ? 0 : 1.3), L, 11, yl ? hs(55, 55, 34) : hs(110, 32, 22), yl ? hs(50, 60, 50) : hs(100, 36, 38), { p: 0.8, teeth: 8, amp: 0.15, saw: true, vein: hs(90, 20, 56) })
      }
    }
    for (const t of [0.55, 0.72, 0.9]) {
      const [px, py, an] = bez(a, c, tip, t)
      const sd = rand() < 0.5 ? -1 : 1
      hip(px + sd * 16, py + 18, sd)
      stem(px, py, px + sd * 14, py + 10, 2.2, hs(90, 25, 30), 2)
    }
  }
}
function hip(x, y, s) {
  berry(x, y, 7.5, hs(8, 88, 42), hs(26, 95, 62))
  disc(x, y, 6.5, 10, hs(8, 88, 42), 0.2 * s)
  berry(x - 2, y - 2, 4, hs(10, 90, 48), hs(30, 95, 66))
  sprig(x, y + 10, 5, 4, 1.8, hs(20, 40, 18))
}

// 25: pollard willow regrowth: long thin wands fanning up, narrow leaves.
function wands() {
  for (let i = 0; i < 16; i++) {
    const a = ((i - 7.5) / 7.5) * 0.36 + rr(-0.05, 0.05)
    const L = rr(290, 490)
    const x0 = 128 + (i - 7.5) * 3.5
    const tip = [x0 + sin(a) * L, 512 - cos(a) * L]
    const c = [x0 + sin(a) * L * 0.35, 512 - L * 0.5]
    const col = pick([hs(46, 40, 34), hs(18, 50, 34), hs(68, 42, 38), hs(30, 45, 30)])
    branch([x0, 512], c, tip, 5.6, 2.4, col)
    for (let t = 0.22; t <= 1.001; t += 0.045) {
      const [px, py, an] = bez([x0, 512], c, tip, t)
      const s = rand() < 0.5 ? -1 : 1
      const yl = rand() < 0.4
      leaf(px, py, an + s * rr(0.45, 1.0), rr(44, 66), 7, yl ? hs(58, 55, 40) : hs(88, 22, 34), yl ? hs(52, 70, 58) : hs(78, 25, 58), { p: 1, bend: s * rr(0.1, 0.3), vein: hs(70, 25, 66) })
    }
  }
}

// A toadstool: cap on a stem, seen from the side.
function toadstool(x, base, h, rx, ry, tilt, cap0, cap1, stemC) {
  g.save()
  g.translate(x, base)
  g.rotate(tilt)
  stem(0, 0, 0, -h, rx * 0.34, stemC, rx * 0.26)
  g.fillStyle = hs(30, 30, 18)
  g.beginPath()
  g.ellipse(0, -h, rx * 0.95, ry * 0.25, 0, 0, PI)
  g.fill()
  g.fillStyle = grad(0, -h - ry, 0, -h, cap1, cap0)
  g.beginPath()
  g.ellipse(0, -h, rx, ry, 0, PI, 0)
  g.closePath()
  g.fill()
  for (let k = 0; k < 4; k++) disc(rr(-rx * 0.6, rx * 0.6), -h - rr(ry * 0.25, ry * 0.8), rr(2, 3.5), rr(1.5, 2.5), hs(40, 30, 78))
  g.restore()
}

// 26: a small cluster of brown and buff toadstools (bottom third only).
function fungi() {
  const set = [[70, 506, 44, 30, 20, -0.15], [182, 506, 56, 36, 25, 0.12], [128, 508, 76, 42, 30, 0], [100, 508, 32, 24, 14, -0.3], [158, 508, 34, 22, 13, 0.3], [40, 508, 22, 17, 11, -0.2], [216, 508, 26, 18, 12, 0.2]]
  for (const [x, b, h, rx, ry, tilt] of set) {
    const buff = rand() < 0.4
    toadstool(x, b, h, rx, ry, tilt, buff ? hs(36, 45, 50) : hs(24, 52, 24), buff ? hs(42, 50, 70) : hs(30, 48, 42), hs(42, 25, rr(72, 82)))
  }
}

// 27: a low mix of scruffy small weeds.
function weeds() {
  // shepherd's purse: a base rosette and a stalk of heart-shaped pods
  for (let k = 0; k < 6; k++) leaf(70, 512, rr(-1.4, 1.4), rr(40, 60), 9, hs(100, 30, 22), hs(92, 34, 40), { p: 1, teeth: 5, amp: 0.5, saw: true })
  stem(70, 512, 76, 360, 2.6, hs(90, 30, 34), 2)
  for (let k = 0; k < 8; k++) {
    const y = 380 + k * 14
    const s = k % 2 ? 1 : -1
    stem(76 - (k * 0.7), y, 76 + s * 14, y - 8, 2, hs(90, 30, 34))
    leaf(76 + s * 14, y - 8, PI, 12, 6.5, hs(85, 45, 36), hs(80, 50, 50), { p: 0.5 })
  }
  // groundsel: ragged leaves and yellow-white tufted heads
  for (let k = 0; k < 7; k++) leaf(150 + rr(-8, 8), 512, rr(-1, 1), rr(40, 70), 11, hs(95, 30, 24), hs(85, 36, 44), { p: 1, teeth: 5, amp: 0.65, saw: true })
  stem(150, 512, 156, 380, 2.6, hs(90, 30, 36), 2)
  for (const [x, y] of [[156, 376], [140, 410], [172, 404]]) {
    stem(150, 480, x, y + 6, 2, hs(90, 30, 36))
    sprig(x, y, 12, 13, 2.2, hs(46, 25, 82), 0, 2.2)
    disc(x, y + 5, 4.5, 7, hs(90, 30, 34))
    disc(x, y - 2, 4, 4, hs(48, 80, 56))
  }
  // knotgrass: wiry sprawling stems with small bluish leaves
  for (let k = 0; k < 4; k++) {
    const s = k % 2 ? 1 : -1
    const tip = [200 + s * rr(10, 40), 512 - rr(40, 100)]
    const c = [200, 512 - rr(60, 100)]
    branch([200, 512], c, tip, 2.8, 2, hs(30, 35, 38))
    for (let t = 0.2; t <= 1; t += 0.12) {
      const [px, py, an] = bez([200, 512], c, tip, t)
      leaf(px, py, an + (t * 10 % 2 < 1 ? 1 : -1) * 1.0, 20, 4.4, hs(120, 22, 32), hs(110, 28, 48), { p: 1 })
    }
  }
  // chickweed: pale green mat of small pairs of leaves
  for (let k = 0; k < 40; k++) {
    const x = 20 + rr(0, 80)
    const y = 512 - Math.pow(rand(), 1.4) * 60
    leaf(x, y, rr(-2.4, 2.4), 18, 6.5, hs(90, 45, 36), hs(84, 50, 54), { p: 0.7 })
  }
  for (let k = 0; k < 4; k++) disc(rr(30, 100), 512 - rr(10, 40), 3, 3, hs(60, 15, 94))
}

// 28: grass flattened and laid over, pale straw, wider than tall.
function flattened() {
  const blades = []
  for (let i = 0; i < 170; i++) {
    const s = rand() < 0.5 ? -1 : 1
    const a = s * rr(1.05, 1.5)
    blades.push([128 + rr(-70, 70), 512 - rr(2, 70), a, rr(70, 200), rr(4, 7), -s * rr(0.1, 0.6), rand() < 0.2 ? hs(35, 20, 40) : hs(40, 35, 55), hs(44, 36, rr(60, 76))])
  }
  blades.sort((p, q) => p[1] - q[1])
  for (const [x, y, a, L, w, b, c0, c1] of blades) blade(x, y, a, L, w, b, c0, c1)
  // a few tips still upright
  for (let i = 0; i < 14; i++) {
    const s = rand() < 0.5 ? -1 : 1
    blade(128 + s * rr(10, 80), 512 - rr(10, 60), s * rr(0.1, 0.5), rr(70, 120), 4, s * 0.5, hs(40, 30, 50), hs(44, 36, 70))
  }
}

// 29: old man's beard: grey-brown scrambling stems with silvery seed heads.
function clematis() {
  const heads = []
  for (let i = 0; i < 5; i++) {
    const s = i % 2 ? 1 : -1
    let p = [128 + rr(-20, 20), 512]
    for (let seg = 0; seg < 3; seg++) {
      const tip = [Math.max(24, Math.min(232, p[0] + s * rr(-70, 90) * (seg % 2 ? -1 : 1))), p[1] - rr(100, 150)]
      const c = [p[0] + rr(-60, 60), p[1] - rr(30, 100)]
      branch(p, c, tip, seg ? 3.2 : 4.4, 2.6, grad(p[0], p[1], tip[0], tip[1], hs(30, 18, 26), hs(35, 16, 44)))
      for (let t = 0.3; t <= 1; t += 0.35) {
        const q = bez(p, c, tip, t)
        heads.push([q[0], q[1]])
        const sd = rand() < 0.5 ? -1 : 1
        stalked(q[0], q[1], q[2] + sd * 1.1, 14, 24, 8, hs(95, 30, 28), hs(70, 40, 44), { p: 0.6 }, hs(30, 18, 30))
      }
      p = tip
    }
  }
  for (const [x, y] of heads) {
    if (rand() < 0.3) continue
    const r = rr(10, 15)
    for (let k = 0; k < 18; k++) {
      const a = rr(0, PI * 2)
      const L = r * rr(1.2, 1.9)
      const ex = x + cos(a) * L
      const ey = y + sin(a) * L * 0.9 + 4
      taper(x, y, x + cos(a) * L * 0.5 + rr(-4, 4), y + sin(a) * L * 0.5 - 4, ex, ey, 2.4, 1.8, hs(40, 12, rr(76, 90)))
      disc(ex, ey, 2, 2, hs(40, 10, 92))
    }
    disc(x, y + 2, r * 0.8, r * 0.7, hs(42, 10, 88))
    disc(x, y + 3, 3, 3, hs(34, 18, 60))
  }
}

// 30: ragwort: upright stems, flat-topped yellow flower clusters, ragged leaves.
function ragwort() {
  for (let i = 0; i < 4; i++) {
    const x0 = 128 + (i - 1.5) * 20
    const lean = (i - 1.5) * 0.07
    const h = rr(300, 450)
    const a = [x0, 512]
    const b = [x0 + sin(lean) * h, 512 - cos(lean) * h]
    const c = [x0 + sin(lean) * h * 0.4, 512 - h * 0.5]
    branch(a, c, b, 5.5, 3, hs(88, 25, 30))
    for (let t = 0.05; t < 0.7; t += 0.13) {
      const [px, py] = bez(a, c, b, t)
      const s = rand() < 0.5 ? -1 : 1
      const sc = 1.15 - t
      leaf(px, py, s * rr(0.7, 1.3), rr(80, 120) * sc, 17 * sc + 3, hs(100, 32, 22), hs(92, 34, 40), { p: 1, teeth: 9, amp: 0.65, saw: true, bend: s * 0.2, vein: hs(85, 25, 60) })
    }
    const top = bez(a, c, b, 1)
    for (let k = 0; k < 11; k++) {
      const an = -1.3 + (2.6 * k) / 10
      const L = rr(26, 52) * (1 - Math.abs(an) * 0.2)
      const ex = top[0] + sin(an) * L * 1.4
      const ey = top[1] + 24 - cos(an) * L * 0.5
      stem(top[0], top[1] + 22, ex, ey, 2.2, hs(88, 25, 32), 2)
      if (rand() < 0.22) {
        sprig(ex, ey, 10, 8, 2.2, hs(45, 12, 80), 0, 2.6)
        disc(ex, ey, 3.5, 3.5, hs(40, 20, 60))
      } else {
        daisy(ex, ey, 12, hs(50, 96, 55), hs(38, 95, 44), 11)
      }
    }
  }
}

// 31 (top-down): a low patch of clover and moss with trefoil leaves.
function clover() {
  topDown(() => {
    for (let i = 0; i < 380; i++) {
      const a = rr(0, PI * 2)
      const d = Math.sqrt(rand()) * 118
      disc(cos(a) * d, sin(a) * d, rr(4, 8), rr(4, 8), hs(rr(70, 100), rr(40, 60), rr(22, 40)))
    }
    for (let i = 0; i < 55; i++) {
      const a = rr(0, PI * 2)
      const d = Math.sqrt(rand()) * 106
      const x = cos(a) * d
      const y = sin(a) * d
      const rot = rr(0, PI * 2)
      for (let k = 0; k < 3; k++) {
        const an = rot + (PI * 2 * k) / 3
        const px = x + cos(an) * 8
        const py = y + sin(an) * 8
        roundLeaf(px, py, 9, 2, hs(110, 45, 28), hs(105, 50, 20), null, 0)
        disc(px, py, 5.5, 2.4, hs(95, 25, 55), an + PI / 2)
      }
    }
    for (const [x, y] of [[-40, 20], [46, -30]]) {
      disc(x, y, 14, 14, hs(60, 12, 90))
      for (let k = 0; k < 20; k++) {
        const a = rr(0, PI * 2)
        const d = rr(2, 11)
        disc(x + cos(a) * d, y + sin(a) * d, 3.4, 3.4, hs(rr(40, 340), 15, rr(88, 98)))
      }
    }
  })
}

// ------------------------------------------------------------------ atlas

const painters = [tussock, deadgrass, fieldgrass, nettle, dock, thistle, teasel, burdock, mallow, umbel, plantain, dandelion, bramble, tangle, bracken, rush,
  sedge, reed, leaves, yellowleaves, ivy, elder, hawthorn, blackthorn, rose, wands, fungi, weeds, flattened, clematis, ragwort, clover]

// Copy colour into transparent pixels from their nearest opaque neighbour so
// mipmapping does not pull in black fringes. Alpha stays 0.
function* bleed(ctx) {
  const img = ctx.getImageData(0, 0, SIZE, SIZE)
  const d = img.data
  const filled = new Uint8Array(SIZE * SIZE)
  for (let i = 0, n = SIZE * SIZE; i < n; i++) filled[i] = d[i * 4 + 3] ? 1 : 0
  const copy = (i, j) => {
    d[i * 4] = d[j * 4]
    d[i * 4 + 1] = d[j * 4 + 1]
    d[i * 4 + 2] = d[j * 4 + 2]
    filled[i] = 1
  }
  for (let pass = 0; pass < 6; pass++) {
    yield
    for (let y = 0; y < SIZE; y++) {
      const row = y * SIZE
      for (let x = 0; x < SIZE; x++) {
        const i = row + x
        if (filled[i]) continue
        if (x > 0 && filled[i - 1]) copy(i, i - 1)
        else if (y > 0 && filled[i - SIZE]) copy(i, i - SIZE)
      }
    }
    for (let y = SIZE - 1; y >= 0; y--) {
      const row = y * SIZE
      for (let x = SIZE - 1; x >= 0; x--) {
        const i = row + x
        if (filled[i]) continue
        if (x < SIZE - 1 && filled[i + 1]) copy(i, i + 1)
        else if (y < SIZE - 1 && filled[i + SIZE]) copy(i, i + SIZE)
      }
    }
  }
  ctx.putImageData(img, 0, 0)
}

let atlas = null

export function plantAtlas() {
  return atlas || finishBuild(prepareAtlas())
}

// The same, a plant at a time, for the game as it opens.
export function* prepareAtlas() {
  if (atlas) return atlas
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  g = canvas.getContext('2d')
  g.lineJoin = 'round'
  g.lineCap = 'round'
  const ctx = g
  for (let i = 0; i < painters.length; i++) {
    g = ctx
    paintTile(i, painters[i])
    yield
  }
  yield* bleed(ctx)
  atlas = new T.CanvasTexture(canvas)
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = 4
  atlas.userData.persistent = true
  return atlas
}

// [u0, v0, u1, v1] of a tile for a quad whose bottom-left is (u0,v0), inset by 3 px.
export function tileUV(index) {
  const c = index % columns
  const r = (index / columns) | 0
  const inset = 3
  const u0 = (c * TW + inset) / SIZE
  const u1 = ((c + 1) * TW - inset) / SIZE
  const v0 = 1 - ((r + 1) * TH - inset) / SIZE
  const v1 = 1 - (r * TH + inset) / SIZE
  return [u0, v0, u1, v1]
}
