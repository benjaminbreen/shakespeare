// Painted house signs. A London house was known by its sign, which seldom
// named the trade, so these are devices found on London houses of the time.
import { rng } from '../motion.js'
const { PI, sin, cos, atan2, hypot } = Math

const W = 256,
  H = 288
const gold = '#eab441', goldDark = '#a66c1c',
  white = '#f0e8d2', whiteDark = '#b7a888',
  red = '#b03a2b', redDark = '#741f1a',
  green = '#54843c', greenDark = '#2e5027',
  brown = '#97612f', brownDark = '#5d3819',
  steel = '#b9c2c0', steelDark = '#737f82',
  black = '#322a27', blackDark = '#141110',
  skin = '#e8b98f', skinDark = '#b57f5b',
  blue = '#3d6a92', blueDark = '#234462',
  ink = '#211710'

const path = (d) => (typeof d === 'string' ? new Path2D(d) : d)
function fill(g, colour, ...shapes) {
  g.fillStyle = colour
  for (const d of shapes) g.fill(path(d))
}
function line(g, colour, width, ...shapes) {
  g.strokeStyle = colour
  g.lineWidth = width
  g.lineCap = g.lineJoin = 'round'
  for (const d of shapes) g.stroke(path(d))
}
function oval(x, y, rx, ry = rx, turn = 0) {
  const p = new Path2D()
  p.ellipse(x, y, rx, ry, turn, 0, 2 * PI)
  return p
}
const dot = (g, colour, x, y, r) => fill(g, colour, oval(x, y, r))
// A limb, neck or tail: a chain of [x, y, width] that tapers from each point
// to the next.
function limb(points) {
  const out = []
  for (let i = 0; i < points.length; i++) {
    const [x, y, w] = points[i]
    out.push(oval(x, y, w / 2))
    if (!i) continue
    const [u, v, z] = points[i - 1]
    const a = atan2(y - v, x - u) + PI / 2
    const p = new Path2D()
    p.moveTo(u + (cos(a) * z) / 2, v + (sin(a) * z) / 2)
    p.lineTo(x + (cos(a) * w) / 2, y + (sin(a) * w) / 2)
    p.lineTo(x - (cos(a) * w) / 2, y - (sin(a) * w) / 2)
    p.lineTo(u - (cos(a) * z) / 2, v - (sin(a) * z) / 2)
    p.closePath()
    out.push(p)
  }
  return out
}
function sheet() {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  g.translate(W / 2, H / 2)
  return [c, g]
}
// Several shapes painted as one body: a dark line round the whole, and the
// side away from the light left in shadow.
function body(g, colour, shade, ...shapes) {
  const list = shapes.flat(2).map(path)
  const [flat, a] = sheet()
  fill(a, colour, ...list)
  const [round, b] = sheet()
  const [edge, c] = sheet()
  for (const [to, tint] of [
    [b, shade],
    [c, ink],
  ]) {
    to.drawImage(flat, -W / 2, -H / 2)
    to.globalCompositeOperation = 'source-in'
    to.fillStyle = tint
    to.fillRect(-W / 2, -H / 2, W, H)
  }
  b.globalCompositeOperation = 'source-atop'
  b.drawImage(flat, -W / 2 - 7, -H / 2 - 5)
  for (let i = 0; i < 12; i++)
    g.drawImage(edge, -W / 2 + 3.6 * cos((i * PI) / 6), -H / 2 + 3.6 * sin((i * PI) / 6))
  g.drawImage(round, -W / 2, -H / 2)
}
function mound(g) {
  body(g, green, greenDark, 'M-96 116 Q-60 94 0 98 Q64 94 96 116 Z')
}
function eye(g, x, y, r = 6, iris = ink) {
  dot(g, ink, x, y, r + 2)
  dot(g, iris, x, y, r)
  dot(g, ink, x, y, r * 0.55)
  dot(g, white, x - r * 0.3, y - r * 0.3, r * 0.25)
}
function crown(g, x, y, s = 1) {
  g.save()
  g.translate(x, y)
  g.scale(s, s)
  body(g, gold, goldDark, 'M-42 22 L-48 -26 L-24 -4 L-16 -30 L0 -6 L16 -30 L24 -4 L48 -26 L42 22 Z', 'M-44 20 H44 V36 H-44 Z', oval(-48, -29, 7), oval(-16, -33, 7), oval(16, -33, 7), oval(48, -29, 7))
  line(g, ink, 3, 'M-42 20 H42')
  for (const [u, c] of [
    [-26, red],
    [0, blue],
    [26, red],
  ])
    dot(g, c, u, 28, 5.5)
  g.restore()
}

// ---- The devices ----

function falcon(g) {
  body(g, brown, brownDark, 'M-92 74 H62 V90 H-92 Z', 'M-22 90 H-4 L0 116 H-26 Z')
  body(g, '#6d6a72', '#423f49', 'M0 28 L44 114 L60 108 L72 112 L44 20 Z')
  line(g, ink, 4, 'M32 82 L58 74', 'M40 98 L66 90')
  body(g, white, whiteDark, 'M-42 -66 C-66 -30 -62 30 -24 52 C-2 64 26 60 34 42 C48 0 34 -50 0 -78 Z')
  for (let y = -26; y <= 36; y += 15) line(g, brownDark, 4, `M-46 ${y} q7 7 14 0 q7 7 14 0`)
  body(g, '#6d6a72', '#423f49', 'M-14 -46 C28 -52 52 -14 52 26 C52 56 66 82 78 96 C40 82 4 50 -10 14 C-20 -10 -24 -34 -14 -46 Z')
  line(g, '#a9a6ac', 4, 'M2 -20 Q32 -6 40 26', 'M-4 2 Q20 14 34 40', 'M14 36 Q36 58 62 80')
  body(g, '#54505a', '#302d36', oval(-22, -72, 29, 27))
  fill(g, white, 'M-44 -62 Q-28 -40 -6 -52 Q-16 -62 -20 -70 Z')
  fill(g, '#302d36', 'M-34 -70 Q-28 -52 -32 -44 Q-42 -56 -42 -68 Z')
  body(g, gold, goldDark, 'M-42 -88 C-66 -90 -80 -74 -72 -54 C-68 -66 -60 -68 -44 -66 Z')
  fill(g, ink, 'M-72 -72 C-77 -66 -75 -58 -72 -54 C-69 -62 -66 -65 -64 -66 Z')
  eye(g, -28, -76, 7, gold)
  body(g, gold, goldDark, limb([[-24, 52, 13], [-26, 72, 10]]), limb([[10, 54, 13], [8, 72, 10]]), limb([[-42, 82, 7], [-30, 73, 11], [-16, 73, 10], [-10, 84, 7]]), limb([[-8, 82, 7], [2, 73, 11], [18, 73, 10], [24, 84, 7]]))
  line(g, red, 5, 'M-26 66 q-16 20 -8 44', 'M8 66 q10 18 2 38')
  dot(g, gold, -34, 66, 7)
  dot(g, gold, 17, 66, 7)
}

function lion(g) {
  const tail = limb([[34, 46, 15], [66, 42, 13], [82, 14, 12], [66, -14, 11], [58, -44, 11], [70, -70, 10]])
  body(g, gold, goldDark, tail)
  body(g, gold, goldDark, 'M68 -62 C46 -78 58 -100 76 -114 C76 -100 98 -92 84 -68 Z')
  // the far legs
  body(g, goldDark, '#77490f', limb([[-8, -6, 24], [-38, 14, 17], [-68, 2, 14]]), oval(-72, 0, 12, 10), limb([[26, 40, 32], [-20, 54, 20], [-28, 84, 14], [-52, 88, 13]]))
  body(g, gold, goldDark, limb([[-20, -34, 56], [0, -8, 46], [20, 24, 38], [30, 46, 40]]), limb([[30, 46, 34], [4, 72, 21], [32, 92, 15], [14, 108, 15]]), oval(6, 108, 17, 9), limb([[-22, -30, 25], [-56, -20, 17], [-74, -46, 15]]), oval(-78, -50, 13, 11))
  // mane
  let mane = 'M'
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12,
      r = i & 1 ? 34 : 49
    mane += `${-14 + r * cos(a)} ${-62 + r * sin(a) * 1.04} L`
  }
  body(g, '#c27f22', '#8a5212', mane.slice(0, -1) + 'Z')
  body(g, gold, goldDark, oval(-30, -67, 28, 27), 'M-42 -82 L-72 -76 Q-82 -68 -76 -56 L-48 -48 L-34 -58 Z', 'M-64 -48 Q-58 -30 -34 -38 L-36 -52 Z', oval(-12, -92, 10, 11))
  fill(g, redDark, 'M-70 -54 L-42 -52 L-46 -40 Q-60 -38 -66 -46 Z')
  fill(g, red, 'M-62 -46 q-8 12 -20 8 q6 -2 10 -12 Z')
  fill(g, white, 'M-64 -54 l5 9 4 -8 Z', 'M-52 -52 l4 8 3 -8 Z')
  dot(g, ink, -76, -71, 6.5)
  line(g, ink, 3.5, 'M-75 -66 L-72 -55 Q-60 -52 -46 -54', 'M-46 -84 Q-34 -88 -24 -80')
  eye(g, -36, -76, 4.5, white)
  line(g, ink, 3, 'M-86 -58 l-10 -2', 'M-89 -50 l-9 2', 'M-84 -42 l-6 7', 'M-82 -6 l-10 -3', 'M-84 4 l-10 1', 'M-10 110 l-9 4', 'M-8 103 l-10 0', 'M-60 82 l-10 -3', 'M-62 92 l-10 2')
}

function hart(g) {
  mound(g)
  body(g, whiteDark, '#8d806a', limb([[-6, 36, 18], [2, 70, 10], [-12, 100, 8]]), limb([[38, 34, 22], [44, 72, 11], [32, 102, 8]]))
  body(g, white, whiteDark, oval(14, 22, 52, 31, 0.06), limb([[-16, 18, 42], [-38, -14, 28], [-44, -34, 24]]), limb([[-22, 34, 22], [-30, 70, 10], [-30, 104, 9]]), limb([[50, 26, 30], [68, 66, 12], [56, 104, 9]]), 'M60 4 Q82 -10 80 14 L64 22 Z')
  for (const [x, y] of [[-30, 108], [-12, 103], [32, 105], [56, 108]]) fill(g, ink, `M${x - 10} ${y + 5} L${x - 4} ${y - 6} L${x + 6} ${y - 6} L${x + 6} ${y + 5} Z`)
  body(g, gold, goldDark, limb([[-40, -56, 11], [-30, -82, 10], [-8, -96, 9], [12, -112, 5]]), limb([[-30, -82, 8], [-36, -112, 4]]), limb([[-12, -94, 8], [-14, -114, 4]]), limb([[-34, -70, 8], [-6, -72, 4]]))
  body(g, gold, goldDark, limb([[-50, -56, 10], [-66, -80, 9], [-64, -102, 8], [-72, -114, 4]]), limb([[-66, -80, 8], [-88, -90, 4]]), limb([[-65, -100, 7], [-52, -114, 4]]))
  body(g, white, whiteDark, 'M-34 -50 Q-24 -68 -4 -62 Q-14 -44 -32 -40 Z', 'M-30 -40 Q-32 -62 -52 -58 L-86 -30 Q-90 -18 -76 -16 L-44 -22 Q-30 -26 -30 -40 Z')
  dot(g, ink, -83, -24, 7)
  line(g, ink, 3, 'M-80 -18 L-64 -20')
  eye(g, -52, -42, 4.5, brown)
  line(g, ink, 17, 'M-58 -12 Q-40 2 -20 -16')
  line(g, gold, 11, 'M-58 -12 Q-40 2 -20 -16')
  line(g, ink, 9, 'M-40 -4 h.1')
  line(g, gold, 5, 'M-40 -4 h.1')
  line(g, ink, 7, 'M-40 -2 Q-34 40 4 36 Q30 30 40 6')
  line(g, gold, 3.5, 'M-40 -2 Q-34 40 4 36 Q30 30 40 6')
  g.setLineDash([5, 4])
  line(g, goldDark, 3.5, 'M-40 -2 Q-34 40 4 36 Q30 30 40 6')
  g.setLineDash([])
}

function crane(g) {
  mound(g)
  line(g, ink, 15, 'M10 30 L2 70 L8 108 L-18 110 M8 108 L22 112')
  line(g, '#c0503a', 8, 'M10 30 L2 70 L8 108 L-18 110 M8 108 L22 112')
  body(g, '#8d99a0', '#59666e', oval(10, 2, 52, 32, 0.18), limb([[-20, -4, 34], [-42, -30, 18], [-28, -56, 16], [-28, -76, 17]]))
  body(g, black, blackDark, 'M36 -16 C72 -20 92 14 88 66 L74 46 L70 70 L58 44 L46 56 L40 20 Z')
  body(g, '#75838c', '#4b5860', 'M-22 -12 C14 -32 56 -8 64 36 C30 32 -8 18 -22 -12 Z')
  line(g, white, 3.5, 'M-6 -6 Q24 -2 48 24', 'M-12 4 Q12 14 34 26')
  body(g, black, blackDark, limb([[-36, -24, 9], [-32, -52, 9], [-32, -74, 12]]))
  body(g, '#b9c2c0', '#78858a', oval(-32, -84, 19, 16))
  fill(g, red, 'M-44 -96 Q-28 -110 -14 -94 Q-28 -98 -44 -96 Z')
  body(g, gold, goldDark, 'M-46 -92 L-96 -74 L-46 -76 Z')
  eye(g, -36, -86, 4, gold)
  body(g, '#a7a196', '#6e685f', oval(-28, 66, 19, 16))
  line(g, ink, 14, 'M20 30 L-12 52 L-24 54')
  line(g, '#c0503a', 8, 'M20 30 L-12 52 L-24 54')
  line(g, ink, 9, 'M-24 54 Q-46 54 -46 72', 'M-24 54 Q-12 56 -10 72')
  line(g, '#c0503a', 4, 'M-24 54 Q-46 54 -46 72', 'M-24 54 Q-12 56 -10 72')
}

function bell(g) {
  body(g, brown, brownDark, 'M-86 -106 H86 L80 -76 H-80 Z')
  line(g, ink, 4, 'M-70 -94 Q0 -88 70 -96')
  body(g, black, blackDark, 'M-48 -108 h14 v36 h-14 Z', 'M34 -108 h14 v36 h-14 Z')
  body(g, gold, goldDark, 'M-22 -78 H22 V-58 H-22 Z', 'M-36 -58 C-20 -68 20 -68 36 -58 C62 -24 48 36 90 60 Q96 74 82 78 Q0 66 -82 78 Q-96 74 -90 60 C-48 36 -62 -24 -36 -58 Z')
  line(g, '#ffe39a', 7, 'M-32 -44 C-46 -10 -36 28 -66 58')
  line(g, ink, 3.5, 'M-46 -32 Q0 -22 46 -32', 'M-46 -20 Q0 -10 46 -20', 'M-68 48 Q0 36 68 48', 'M-82 66 Q0 52 82 66')
  body(g, black, blackDark, limb([[0, 74, 12], [6, 92, 12]]), oval(9, 98, 17))
}

function sun(g) {
  const rays = []
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    const at = (u, v) => `${v * cos(a) - u * sin(a)} ${v * sin(a) + u * cos(a)}`
    rays.push(
      i & 1
        ? `M${at(-9, 50)} C${at(-18, 68)} ${at(8, 70)} ${at(0, 96)} C${at(20, 74)} ${at(-2, 68)} ${at(9, 50)} Z`
        : `M${at(-13, 52)} L${at(0, 108)} L${at(13, 52)} Z`,
    )
  }
  body(g, gold, goldDark, rays)
  body(g, gold, goldDark, oval(0, 0, 59))
  body(g, '#f6cd5c', gold, oval(0, 0, 48))
  dot(g, '#e0763a88', -26, 12, 11)
  dot(g, '#e0763a88', 26, 12, 11)
  eye(g, -18, -9, 6, brown)
  eye(g, 18, -9, 6, brown)
  line(g, ink, 4.5, 'M-32 -20 Q-18 -30 -6 -20', 'M6 -20 Q18 -30 32 -20', 'M-2 -16 Q-4 2 -9 11 Q0 18 8 12')
  fill(g, redDark, 'M-20 27 Q-8 20 0 26 Q8 20 20 27 Q0 44 -20 27 Z')
}

function star(g) {
  g.scale(1.14, 1.14)
  const p = (a, r) => `${r * sin(a)} ${-r * cos(a)}`
  const ray = (a, r, half) => [`M0 0 L${p(a, r)} L${p(a - half, 30)} Z`, `M0 0 L${p(a, r)} L${p(a + half, 30)} Z`]
  const all = []
  for (let i = 0; i < 8; i++) all.push(...ray((i * PI) / 4, i & 1 ? 70 : 110, PI / 8))
  body(g, gold, gold, all)
  for (let i = 0; i < 8; i++) {
    const [left, right] = ray((i * PI) / 4, i & 1 ? 70 : 110, PI / 8)
    fill(g, '#ffe08a', left)
    fill(g, goldDark, right)
  }
}

function ship(g) {
  line(g, ink, 9, 'M-6 -108 V40', 'M-56 -66 V40', 'M54 -60 V30', 'M-70 26 L-104 -2')
  line(g, brown, 4, 'M-6 -108 V40', 'M-56 -66 V40', 'M54 -60 V30', 'M-70 26 L-104 -2')
  const sails = ['M-38 -84 Q-6 -92 28 -84 Q14 -58 34 -34 Q-6 -24 -44 -34 Q-28 -58 -38 -84 Z', 'M-36 -22 Q-6 -28 26 -22 Q16 -2 34 18 Q-6 28 -44 18 Q-30 -2 -36 -22 Z', 'M-82 -52 Q-58 -58 -36 -52 Q-48 -24 -34 2 Q-58 10 -84 2 Q-72 -24 -82 -52 Z', 'M40 -50 L74 -48 Q68 -24 80 -2 Q58 6 36 0 Q48 -24 40 -50 Z']
  body(g, white, whiteDark, sails[0])
  body(g, white, whiteDark, sails[1])
  body(g, white, whiteDark, sails[2])
  body(g, white, whiteDark, sails[3])
  line(g, red, 9, 'M-6 -82 V-34', 'M-32 -60 H22')
  body(g, red, redDark, 'M-6 -108 Q22 -116 46 -104 L32 -100 L44 -92 Q20 -100 -6 -94 Z', 'M54 -62 Q72 -70 92 -60 L80 -56 L90 -50 Q72 -56 54 -50 Z')
  body(g, brown, brownDark, 'M-84 20 L-58 26 L-54 40 L30 42 L36 14 L96 4 L88 36 Q76 74 48 82 L-40 82 Q-66 62 -84 20 Z')
  line(g, ink, 4, 'M-70 46 Q10 62 86 30', 'M-56 64 Q10 76 74 56', 'M40 24 L92 16')
  for (const x of [-40, -14, 12, 38]) dot(g, ink, x, 62, 5)
  body(g, blue, blueDark, 'M-104 84 q18 -18 35 0 q18 -18 35 0 q18 -18 35 0 q18 -18 35 0 q18 -18 35 0 q15 -16 29 -2 V104 Q0 118 -104 104 Z')
  line(g, white, 4, 'M-92 90 q14 -12 26 0', 'M-22 90 q14 -12 26 0', 'M48 90 q14 -12 26 0')
}

function anchor(g) {
  line(g, ink, 22, oval(0, -88, 20))
  line(g, steel, 13, oval(0, -88, 20))
  body(g, steel, steelDark, 'M-9 -68 H9 L12 80 H-12 Z', 'M-90 24 L-58 30 L-64 44 Q-44 76 0 76 Q44 76 64 44 L58 30 L90 24 L84 62 L76 52 Q52 100 0 108 Q-52 100 -76 52 L-84 62 Z')
  body(g, brown, brownDark, 'M-64 -60 Q0 -68 64 -60 L64 -44 Q0 -48 -64 -44 Z', oval(-66, -52, 11), oval(66, -52, 11))
  const rope = 'M16 -96 C62 -86 44 -34 -4 -22 C-52 -8 -40 30 4 28 C48 28 50 58 26 70'
  line(g, ink, 15, rope)
  line(g, '#c9a35f', 9, rope)
  g.setLineDash([3, 9])
  line(g, brownDark, 9, rope)
  g.setLineDash([])
}

function keys(g) {
  for (const [s, c, d] of [
    [1, steel, steelDark],
    [-1, gold, goldDark],
  ]) {
    g.save()
    g.rotate((s * PI) / 4.6)
    const ring = (x, y) => oval(x, y, 21)
    body(g, c, d, 'M-9 -104 H9 V54 H-9 Z', 'M0 -104 H' + -s * 46 + ' V-92 H' + -s * 30 + ' V-82 H' + -s * 46 + ' V-62 H0 Z', ring(0, 100), ring(-23, 76), ring(23, 76), 'M-15 48 H15 V62 H-15 Z')
    for (const [x, y] of [[0, 101], [-23, 76], [23, 76]]) dot(g, ink, x, y, 9)
    line(g, ink, 4, 'M-10 36 H10', 'M-10 -44 H10')
    g.restore()
  }
}

function hand(g) {
  const fingers = [
    limb([[-30, 6, 28], [-39, -72, 22]]),
    limb([[-6, -4, 28], [-8, -96, 22]]),
    limb([[19, -2, 27], [23, -86, 21]]),
    limb([[40, 10, 24], [52, -54, 19]]),
    limb([[-26, 52, 34], [-58, 24, 25], [-76, -12, 20]]),
  ]
  body(g, skin, skinDark, fingers, 'M-44 0 Q0 -18 52 6 Q52 50 32 82 L-28 82 Q-50 52 -44 0 Z')
  line(g, skinDark, 4, 'M-26 -6 L-32 -40', 'M5 -8 L5 -50', 'M32 0 L36 -38')
  line(g, skinDark, 4, 'M-36 24 Q-4 10 40 22', 'M-32 40 Q-6 26 34 36', 'M-22 6 Q-2 40 -14 76')
  body(g, red, redDark, 'M-38 88 H42 L54 116 H-50 Z')
  body(g, white, whiteDark, 'M-42 76 l12 -6 10 7 12 -7 10 7 10 -7 12 7 12 -7 10 8 -2 16 H-40 Z')
}

function tiger(g) {
  const orange = '#da7a24', orangeDark = '#9a4a12'
  body(g, orange, orangeDark, 'M-78 -40 Q-96 -96 -68 -102 Q-44 -100 -34 -72 Z', 'M78 -40 Q96 -96 68 -102 Q44 -100 34 -72 Z')
  fill(g, ink, 'M-72 -56 Q-82 -88 -66 -90 Q-52 -86 -48 -70 Z', 'M72 -56 Q82 -88 66 -90 Q52 -86 48 -70 Z')
  body(g, orange, orangeDark, 'M0 -86 C52 -86 80 -52 80 -10 L100 24 L78 24 L92 54 L66 50 C52 86 26 102 0 102 C-26 102 -52 86 -66 50 L-92 54 L-78 24 L-100 24 L-80 -10 C-80 -52 -52 -86 0 -86 Z')
  fill(g, white, 'M-92 30 L-66 24 L-76 42 L-48 40 Q-60 70 -52 72 L-64 50 L-84 52 L-72 30 Z', 'M92 30 L66 24 L76 42 L48 40 Q60 70 52 72 L64 50 L84 52 L72 30 Z')
  fill(g, white, oval(-21, 45, 27, 24), oval(21, 45, 27, 24), oval(0, 78, 29, 18))
  fill(g, white, oval(-32, -34, 22, 12, 0.3), oval(32, -34, 22, 12, -0.3))
  for (const s of [-1, 1]) {
    g.save()
    g.scale(s, 1)
    fill(g, ink, 'M5 -84 Q16 -66 8 -40 Q2 -62 -2 -82 Z', 'M28 -82 Q36 -62 24 -46 Q26 -64 18 -83 Z', 'M58 -66 Q52 -46 36 -42 Q48 -56 48 -74 Z', 'M80 -20 Q62 -16 50 -26 Q66 -26 76 -36 Z', 'M86 4 Q66 14 50 4 Q68 4 82 -10 Z', 'M80 34 Q62 40 50 28 Q64 30 76 20 Z', 'M14 -58 Q30 -56 40 -66 Q34 -48 16 -50 Z')
    g.restore()
  }
  for (const s of [-1, 1]) {
    fill(g, ink, `M${s * 12} -12 Q${s * 28} -38 ${s * 58} -28 Q${s * 40} 0 ${s * 12} -12 Z`)
    fill(g, '#f2d03c', `M${s * 17} -14 Q${s * 30} -32 ${s * 50} -26 Q${s * 36} -5 ${s * 17} -14 Z`)
    dot(g, ink, s * 32, -18, 6.5)
    dot(g, white, s * 32 - 2, -21, 2)
    line(g, ink, 3, `M${s * 20} 48 Q${s * 60} 40 ${s * 98} 50`, `M${s * 20} 56 Q${s * 58} 60 ${s * 88} 74`)
  }
  body(g, '#c8604e', redDark, 'M-18 18 H18 Q14 34 0 42 Q-14 34 -18 18 Z')
  line(g, ink, 6, 'M-18 16 L-14 -14', 'M18 16 L14 -14', 'M0 40 V54')
  fill(g, ink, 'M-30 62 Q-14 52 0 54 Q14 52 30 62 Q24 92 0 92 Q-24 92 -30 62 Z')
  fill(g, red, oval(0, 82, 14, 8))
  fill(g, white, 'M-24 60 L-17 77 L-11 57 Z', 'M24 60 L17 77 L11 57 Z')
}

function bear(g) {
  g.translate(0, -42)
  g.scale(1.12, 1.12)
  mound(g)
  body(g, whiteDark, '#8d806a', limb([[-24, 30, 34], [-20, 92, 22]]), oval(-30, 97, 20, 11), limb([[38, 20, 46], [30, 66, 28], [34, 92, 24]]), oval(24, 97, 22, 11))
  body(g, white, whiteDark, oval(20, 8, 66, 48, -0.04), oval(-24, -4, 46, 44), limb([[-30, -4, 58], [-58, 6, 40]]), limb([[-38, 26, 36], [-46, 68, 25], [-50, 94, 23]]), oval(-60, 99, 22, 11), limb([[60, 24, 46], [74, 62, 28], [62, 94, 23]]), oval(52, 99, 22, 11), oval(86, -12, 9))
  body(g, white, whiteDark, oval(-46, -18, 11), oval(-72, -16, 11))
  body(g, white, whiteDark, oval(-60, 8, 30, 27), 'M-72 -8 Q-94 8 -104 26 Q-102 40 -86 40 L-54 34 Z')
  dot(g, skinDark, -46, -17, 4)
  dot(g, ink, -100, 28, 9)
  line(g, ink, 4, 'M-98 38 Q-84 40 -68 32')
  eye(g, -72, 8, 4)
  for (const x of [-60, -30, 24, 52]) line(g, ink, 2.5, `M${x - 18} 105 v5 M${x - 10} 107 v5 M${x - 2} 107 v5`)
  line(g, ink, 16, 'M-44 -22 Q-20 4 -34 34')
  line(g, red, 10, 'M-44 -22 Q-20 4 -34 34')
  line(g, ink, 9, 'M-34 34 h.1')
  line(g, gold, 5, 'M-34 34 h.1')
  line(g, ink, 7, 'M-34 34 Q-6 66 30 46 Q52 30 70 40')
  line(g, gold, 3.5, 'M-34 34 Q-6 66 30 46 Q52 30 70 40')
  g.setLineDash([5, 4])
  line(g, goldDark, 3.5, 'M-34 34 Q-6 66 30 46 Q52 30 70 40')
  g.setLineDash([])
}

function swan(g) {
  body(g, whiteDark, '#94886f', 'M-2 -6 C16 -70 62 -92 96 -88 L76 -66 L92 -62 L70 -42 L84 -34 L48 6 Z')
  body(g, white, whiteDark, 'M-58 30 C-50 2 -10 -4 30 10 C54 16 78 4 98 -14 C96 40 74 74 20 78 C-30 82 -64 62 -58 30 Z', limb([[-38, 34, 38], [-68, 4, 26], [-58, -30, 21], [-32, -54, 20], [-32, -80, 21], [-50, -92, 25]]))
  body(g, white, whiteDark, 'M-22 24 C-6 -20 30 -54 72 -62 L58 -40 L76 -36 L54 -18 L72 -10 L46 8 L58 18 C34 46 -4 48 -22 24 Z')
  line(g, whiteDark, 4, 'M-4 18 Q20 -18 58 -42', 'M6 28 Q28 4 54 -14', 'M18 36 Q32 24 48 12')
  body(g, '#e2752a', '#a84a14', 'M-58 -100 L-94 -68 Q-92 -60 -82 -62 L-50 -80 Z')
  fill(g, ink, 'M-62 -102 Q-52 -108 -46 -94 L-58 -84 L-70 -94 Z')
  eye(g, -46, -96, 3.5)
  body(g, blue, blueDark, 'M-100 66 q25 -12 50 0 q25 12 50 0 q25 -12 50 0 q25 12 50 0 V98 Q0 114 -100 98 Z')
  line(g, white, 4, 'M-80 80 q20 8 40 0', 'M10 82 q22 8 44 -2', 'M-28 94 q20 7 40 0')
}

function cock(g) {
  mound(g)
  for (const [d, c, s] of [
    ['M20 0 C36 -72 80 -100 104 -68 C78 -76 60 -54 52 20 Z', '#2f6158', '#173a35'],
    ['M26 16 C56 -50 104 -44 100 8 C90 -18 66 -20 52 34 Z', blue, blueDark],
    ['M30 28 C60 -14 100 8 94 52 C82 26 64 24 46 46 Z', '#2f6158', '#173a35'],
    ['M26 34 C58 14 86 44 74 76 C68 52 54 46 34 54 Z', black, blackDark],
  ])
    body(g, c, s, d)
  line(g, ink, 16, 'M-12 52 L-20 84 L-20 102', 'M18 54 L24 80 L14 102')
  line(g, gold, 9, 'M-12 52 L-20 84 L-20 102', 'M18 54 L24 80 L14 102')
  for (const x of [-20, 14]) {
    line(g, ink, 11, `M${x} 102 l-20 8 M${x} 102 l0 12 M${x} 102 l18 8`)
    line(g, gold, 5, `M${x} 102 l-20 8 M${x} 102 l0 12 M${x} 102 l18 8`)
  }
  line(g, gold, 5, 'M-18 86 l14 -6', 'M22 82 l14 -10')
  body(g, red, redDark, oval(6, 24, 47, 36, 0.2), limb([[-16, 18, 52], [-36, -28, 30], [-38, -56, 30]]))
  body(g, gold, goldDark, 'M-48 -68 C-20 -76 -10 -44 -8 -18 L8 18 L-10 6 L-12 24 L-24 4 L-36 16 L-38 -8 C-54 -22 -56 -44 -48 -68 Z')
  body(g, brown, brownDark, 'M-8 8 C20 -4 48 14 58 44 C32 58 2 48 -8 8 Z')
  line(g, gold, 3.5, 'M2 18 Q28 20 46 40', 'M4 32 Q18 40 32 44')
  body(g, red, redDark, 'M-58 -76 L-62 -108 L-48 -96 L-40 -116 L-30 -98 L-16 -108 L-20 -84 L-12 -76 L-28 -70 Z')
  body(g, gold, goldDark, oval(-38, -64, 20, 19))
  body(g, gold, goldDark, 'M-52 -76 L-88 -82 L-56 -64 Z', 'M-55 -60 L-80 -46 L-50 -50 Z')
  body(g, red, redDark, 'M-52 -50 Q-70 -20 -54 -16 Q-38 -18 -38 -46 Z')
  eye(g, -44, -68, 4.5, gold)
}

function angel(g) {
  for (const s of [-1, 1]) {
    g.save()
    g.scale(s, 1)
    body(g, gold, goldDark, 'M14 -30 C36 -88 74 -112 104 -108 C96 -92 102 -76 92 -68 C104 -52 92 -36 84 -32 C90 -14 76 -2 66 -2 C68 16 54 26 44 24 C44 44 30 52 18 48 Z')
    line(g, ink, 3.5, 'M26 -26 Q54 -76 92 -96', 'M28 -10 Q52 -40 88 -66', 'M28 8 Q48 -12 80 -32', 'M26 24 Q42 12 62 -2')
    g.restore()
  }
  body(g, '#e2a92f', goldDark, oval(0, -64, 40))
  dot(g, '#f8dc85', 0, -64, 31)
  body(g, brown, brownDark, 'M-28 -66 C-30 -108 30 -108 28 -66 L36 -30 L14 -34 L-14 -34 L-36 -30 Z')
  body(g, skin, skinDark, oval(0, -62, 20, 24), 'M-9 -44 H9 V-28 H-9 Z')
  fill(g, brown, 'M-21 -68 Q-12 -90 4 -84 Q18 -86 21 -68 Q6 -80 -2 -76 Q-12 -74 -21 -68 Z')
  dot(g, ink, -8, -62, 3)
  dot(g, ink, 8, -62, 3)
  line(g, ink, 2.5, 'M0 -60 V-52 H3')
  line(g, redDark, 3, 'M-6 -46 Q0 -43 6 -46')
  body(g, white, whiteDark, 'M-18 -34 H18 C34 -20 40 20 46 62 L58 112 Q0 100 -58 112 L-46 62 C-40 20 -34 -20 -18 -34 Z')
  line(g, whiteDark, 6, 'M-22 30 Q-28 70 -34 102', 'M0 36 V104', 'M22 30 Q28 70 34 102')
  body(g, white, whiteDark, limb([[-26, -18, 26], [-36, 20, 24], [-10, 8, 18]]), limb([[26, -18, 26], [36, 20, 24], [10, 8, 18]]))
  body(g, skin, skinDark, 'M-10 14 L-6 -14 Q0 -24 6 -14 L10 14 Z')
  line(g, ink, 2.5, 'M0 -18 V14')
  line(g, red, 7, 'M-18 -32 L0 -20 L18 -32')
}

function mermaid(g) {
  body(g, gold, goldDark, 'M-18 -96 C16 -118 44 -90 42 -60 C40 -30 60 -20 66 2 C44 2 34 -8 28 -24 C24 -4 36 8 34 24 C14 14 10 -6 14 -30 L-14 -34 C-24 -18 -20 4 -40 16 C-46 -6 -30 -16 -36 -44 C-40 -70 -36 -86 -18 -96 Z')
  const tail = limb([[-2, 24, 46], [10, 52, 40], [28, 76, 30], [54, 82, 21], [74, 64, 14], [78, 42, 11]])
  body(g, green, greenDark, tail)
  body(g, green, greenDark, 'M76 48 C56 36 46 12 56 -6 C66 8 74 16 80 18 C82 6 90 -6 104 -10 C108 16 100 40 84 48 Z')
  line(g, ink, 2.5, 'M78 42 L62 4', 'M80 42 L82 20', 'M82 44 L98 4')
  for (const [x, y] of [[-12, 34], [6, 34], [-4, 46], [14, 46], [6, 58], [22, 60], [18, 70], [34, 70], [42, 78], [56, 76], [66, 70]]) line(g, gold, 3, `M${x - 7} ${y} q7 10 14 0`)
  body(g, skin, skinDark, 'M-20 -40 H16 C22 -20 14 -4 18 24 Q-2 34 -24 24 C-18 -4 -28 -22 -20 -40 Z', 'M-9 -52 H7 V-36 H-9 Z')
  line(g, skinDark, 3, 'M-18 -16 Q-10 -6 -2 -16', 'M-2 -16 Q6 -6 14 -16')
  dot(g, skinDark, -3, 12, 2.5)
  body(g, skin, skinDark, limb([[-18, -34, 15], [-44, -12, 12], [-64, -42, 10]]))
  body(g, skin, skinDark, limb([[14, -34, 15], [42, -30, 12], [42, -66, 10]]))
  body(g, gold, goldDark, oval(-68, -70, 22, 25), limb([[-66, -46, 9], [-64, -34, 8]]))
  fill(g, '#c5dbe0', oval(-68, -70, 15, 18))
  line(g, white, 4, 'M-76 -74 Q-74 -82 -66 -84')
  body(g, white, whiteDark, 'M24 -92 H60 V-78 H24 Z')
  line(g, ink, 8, 'M28 -78 v13 M36 -78 v13 M44 -78 v13 M52 -78 v13')
  line(g, white, 3.5, 'M28 -79 v13 M36 -79 v13 M44 -79 v13 M52 -79 v13')
  body(g, skin, skinDark, oval(-1, -68, 19, 23))
  fill(g, gold, 'M-20 -74 Q-16 -96 0 -92 Q18 -96 19 -74 Q6 -86 0 -82 Q-10 -80 -20 -74 Z')
  dot(g, ink, -8, -69, 3)
  dot(g, ink, 7, -69, 3)
  line(g, ink, 2.5, 'M-1 -67 V-59 H2')
  line(g, redDark, 3.5, 'M-7 -53 Q-1 -50 5 -53')
}

function rose(g) {
  const turn = (n, offset, paint) => {
    for (let i = 0; i < n; i++) {
      g.save()
      g.rotate((2 * PI * i) / n + offset)
      paint()
      g.restore()
    }
  }
  turn(5, PI / 5, () => body(g, green, greenDark, 'M-15 -60 Q-4 -90 0 -112 Q4 -90 15 -60 Z'))
  turn(5, 0, () => {
    body(g, red, redDark, 'M0 0 L-52 -68 C-62 -96 -24 -112 0 -92 C24 -112 62 -96 52 -68 Z')
    line(g, '#d8705a', 5, 'M-38 -82 Q-20 -96 -6 -84')
  })
  turn(5, PI / 5, () => body(g, white, whiteDark, 'M0 0 L-32 -40 C-40 -62 -14 -70 0 -56 C14 -70 40 -62 32 -40 Z'))
  body(g, gold, goldDark, oval(0, 0, 22))
  for (let i = 0; i < 7; i++) dot(g, brownDark, i ? 12 * cos(i) : 0, i ? 12 * sin(i) : 0, 3.5)
}

function unicorn(g) {
  body(g, gold, goldDark, 'M6 -74 C54 -82 66 -48 62 -30 C86 -28 92 -4 84 12 C104 18 108 46 94 62 C106 74 100 92 88 98 C86 76 68 80 58 66 C40 40 30 -10 6 -40 Z')
  body(g, white, whiteDark, 'M-6 -74 C22 -72 38 -46 46 -10 C56 34 76 54 80 96 Q40 118 -40 108 C-38 72 -14 46 -14 6 L-34 -18 Z', 'M20 -70 L34 -104 L4 -82 Z', 'M2 -80 C-26 -84 -38 -54 -54 -30 L-86 6 Q-92 24 -76 30 Q-62 36 -52 26 C-36 12 -14 12 2 -6 C22 -30 24 -60 2 -80 Z')
  body(g, white, whiteDark, 'M2 -74 L2 -112 L-18 -80 Z')
  fill(g, skinDark, 'M-2 -82 L-1 -101 L-11 -83 Z')
  body(g, gold, goldDark, 'M-24 -74 L-86 -114 L-10 -62 Z')
  line(g, ink, 3, 'M-30 -77 l8 8', 'M-44 -87 l7 8', 'M-58 -96 l5 7', 'M-71 -105 l3 5')
  body(g, gold, goldDark, 'M-42 24 Q-46 58 -28 64 Q-34 44 -20 20 Z', 'M-14 -76 Q-30 -66 -30 -44 Q-18 -64 2 -66 Z')
  line(g, goldDark, 4, 'M22 -62 Q48 -46 54 -24', 'M44 -16 Q70 -8 76 12', 'M58 22 Q88 36 88 62', 'M62 54 Q84 64 90 86')
  eye(g, -20, -48, 6, brown)
  line(g, ink, 4, 'M-32 -56 Q-20 -64 -8 -54')
  dot(g, ink, -74, 9, 5.5)
  line(g, ink, 3.5, 'M-82 22 Q-66 24 -56 16')
  line(g, whiteDark, 4, 'M-38 4 Q-8 6 -4 -34', 'M2 30 Q8 66 -8 92')
}

function kings(g) {
  crown(g, -54, -46, 0.9)
  crown(g, 54, -46, 0.9)
  crown(g, 0, 48, 1.22)
}

function dragon(g) {
  const wing = 'M-6 -4 C-4 -56 24 -100 76 -112 L100 -106 Q84 -90 88 -58 Q68 -64 62 -36 Q46 -44 38 -16 Q24 -24 18 10 Z'
  body(g, greenDark, '#1c3418', 'M-30 -8 C-52 -46 -40 -80 -10 -108 Q-6 -84 8 -78 Q-6 -66 6 -52 Q-10 -46 0 -28 L0 -4 Z')
  body(g, green, greenDark, limb([[30, 36, 36], [66, 50, 24], [88, 30, 15], [80, 4, 11], [92, -18, 7]]), 'M90 -40 L104 -12 L92 -18 L76 -12 Z')
  body(g, greenDark, '#1c3418', limb([[-20, 36, 20], [-38, 62, 13], [-32, 92, 11]]), limb([[36, 40, 26], [20, 66, 14], [34, 92, 11]]))
  body(g, green, greenDark, oval(8, 26, 46, 30, 0.14), limb([[-18, 18, 40], [-52, -2, 24], [-58, -30, 20], [-46, -50, 22]]), limb([[-28, 34, 24], [-58, 64, 15], [-58, 96, 12]]), limb([[34, 34, 32], [62, 68, 16], [50, 98, 12]]))
  for (const x of [-60, -32, 34, 50]) line(g, ink, 6, `M${x} ${x > 30 && x < 40 ? 92 : 98} l-18 8 M${x} ${x > 30 && x < 40 ? 92 : 98} l-10 15 M${x} ${x > 30 && x < 40 ? 92 : 98} l6 14`)
  body(g, red, redDark, wing)
  line(g, ink, 12, 'M-4 -2 C4 -54 34 -96 90 -108', 'M14 -56 Q40 -60 62 -38', 'M4 -34 Q26 -34 38 -18', 'M36 -86 Q66 -84 86 -60')
  line(g, green, 7, 'M-4 -2 C4 -54 34 -96 90 -108', 'M14 -56 Q40 -60 62 -38', 'M4 -34 Q26 -34 38 -18', 'M36 -86 Q66 -84 86 -60')
  body(g, green, greenDark, 'M-28 -68 Q-22 -90 0 -96 Q-12 -76 -12 -58 Z')
  body(g, green, greenDark, 'M-32 -70 C-46 -86 -68 -76 -80 -68 L-104 -60 Q-108 -50 -96 -48 L-64 -46 L-92 -28 Q-90 -18 -78 -22 L-42 -30 Q-22 -46 -32 -70 Z')
  line(g, red, 5, 'M-66 -40 Q-88 -40 -100 -30 l-6 -8 M-100 -30 l-2 10')
  fill(g, white, 'M-94 -49 l5 11 5 -10 Z', 'M-78 -48 l5 10 4 -10 Z', 'M-84 -29 l2 -10 7 7 Z')
  eye(g, -52, -64, 5.5, gold)
  line(g, ink, 4, 'M-64 -72 Q-52 -78 -42 -68')
  dot(g, ink, -96, -57, 3.5)
  line(g, gold, 5, 'M-44 6 Q-18 46 30 50')
  for (const [x, y] of [[-6, 16], [14, 20], [34, 26], [4, 34], [24, 38]]) line(g, greenDark, 3.5, `M${x - 8} ${y} q8 10 16 0`)
}

function pelican(g) {
  for (const s of [-1, 1]) {
    g.save()
    g.translate(12, 0)
    g.scale(s, 1)
    body(g, whiteDark, '#908368', 'M20 -6 C30 -60 56 -92 92 -108 C90 -88 100 -80 86 -68 C96 -54 82 -44 74 -42 C82 -24 66 -16 58 -16 C62 4 46 14 26 24 Z')
    line(g, ink, 3, 'M30 -8 Q48 -60 82 -92', 'M32 4 Q52 -30 72 -58', 'M32 14 Q46 0 60 -26')
    g.restore()
  }
  body(g, white, whiteDark, 'M-22 4 C-16 -28 40 -30 48 6 C54 40 34 62 12 64 C-12 62 -28 40 -22 4 Z', limb([[20, -6, 34], [26, -48, 22], [8, -74, 20], [-18, -68, 24]]))
  body(g, white, whiteDark, oval(-20, -60, 18, 18))
  body(g, gold, goldDark, 'M-34 -62 C-44 -40 -28 -8 -2 14 C-14 -16 -18 -36 -6 -54 Z')
  eye(g, -20, -64, 4.5)
  fill(g, red, 'M-2 10 q14 14 6 22 q-12 6 -14 -6 q0 -8 8 -16 Z')
  for (const [x, y] of [[-12, 42], [4, 52], [18, 44]]) fill(g, red, `M${x} ${y - 9} q9 12 0 15 q-9 -3 0 -15 Z`)
  for (const [x, y, s] of [[-46, 62, -1], [4, 70, -1], [54, 62, 1]]) {
    const to = x < 0 ? 1 : -1
    body(g, '#c6b79a', '#8c7c60', oval(x, y + 12, 17, 18), oval(x + to * 4, y - 8, 13))
    body(g, gold, goldDark, `M${x + to * 10} ${y - 18} L${x + to * 32} ${y - 30} L${x + to * 16} ${y - 9} Z`, `M${x + to * 15} ${y - 6} L${x + to * 32} ${y - 6} L${x + to * 10} ${y} Z`)
    dot(g, ink, x + to * 5, y - 11, 3)
  }
  body(g, brown, brownDark, 'M-84 72 Q0 92 90 72 Q76 112 2 112 Q-70 112 -84 72 Z')
  line(g, gold, 3, 'M-74 80 L-20 104', 'M-48 80 L20 108', 'M-6 86 L-46 104', 'M22 86 L-10 108', 'M40 82 L62 102', 'M76 80 L26 106')
}

function dolphin(g) {
  g.translate(-3, -12)
  g.scale(1.04, 1.04)
  const sea = '#4d9385', seaDark = '#255248'
  // flukes, back fin and side fin lie behind the body
  body(g, red, redDark, 'M52 42 C40 62 16 68 2 96 Q28 86 42 92 Q48 106 62 114 Q62 90 76 84 Q96 82 108 92 C104 62 82 56 76 40 Z')
  body(g, red, redDark, 'M-18 -66 C-4 -100 24 -108 58 -108 Q36 -90 40 -54 Z')
  body(g, sea, seaDark, 'M-100 46 Q-80 26 -68 14 C-70 -38 -34 -76 8 -74 C62 -72 98 -28 90 22 C86 42 80 52 70 62 L48 46 C58 20 46 -8 18 -14 C-10 -18 -26 2 -40 26 C-52 46 -70 52 -96 54 Z')
  body(g, white, whiteDark, 'M-72 42 C-50 38 -38 6 -16 -10 C8 -26 46 -18 58 6 C64 20 62 34 54 46 L48 46 C58 20 46 -8 18 -14 C-10 -18 -26 2 -40 26 C-48 40 -58 48 -72 50 Z')
  body(g, red, redDark, 'M-32 -2 C-22 20 -24 44 -44 70 Q-42 46 -60 40 Z')
  line(g, ink, 4, 'M-98 49 Q-78 42 -60 26')
  for (const [x, y] of [[-20, -52], [8, -54], [36, -46], [-4, -36], [24, -34], [56, -26], [52, -4], [70, 2]]) line(g, '#a3d4c0', 3.5, `M${x - 9} ${y + 3} q8 -11 17 0`)
  eye(g, -46, -8, 8, gold)
  line(g, ink, 4.5, 'M-62 -14 Q-50 -30 -32 -20')
  line(g, gold, 5, 'M-78 26 q-18 -6 -16 -24')
}

function bull(g) {
  g.translate(2, -24)
  g.scale(1.11, 1.11)
  mound(g)
  const tail = 'M64 -10 C96 -16 100 24 90 62'
  line(g, ink, 17, tail)
  line(g, black, 10, tail)
  body(g, blackDark, ink, limb([[-14, 36, 26], [-6, 68, 13], [-10, 100, 11]]), limb([[46, 24, 30], [38, 68, 15], [42, 100, 11]]))
  body(g, black, blackDark, oval(84, 74, 9, 16, -0.2))
  body(g, black, blackDark, oval(-16, -2, 50, 52), oval(22, 10, 48, 36), oval(52, 10, 32, 36), limb([[-34, 30, 34], [-42, 70, 17], [-40, 102, 13]]), limb([[58, 24, 42], [78, 62, 18], [66, 102, 13]]), 'M-44 -48 Q-70 -22 -72 0 L-52 46 L-28 34 Z')
  for (const x of [-40, -10, 42, 66]) fill(g, '#8a7a66', `M${x - 11} ${111} L${x - 6} ${99} H${x + 7} L${x + 8} 111 Z`)
  line(g, '#6c5d55', 5, 'M-30 -40 Q10 -46 34 -22', 'M42 -10 Q70 2 70 34')
  body(g, white, whiteDark, 'M-52 -28 C-34 -34 -18 -50 -24 -74 C-6 -48 -26 -20 -50 -16 Z')
  body(g, black, blackDark, 'M-54 -28 C-82 -28 -84 -6 -86 12 L-94 36 Q-90 52 -74 48 L-60 40 C-46 26 -36 8 -38 -12 Q-40 -26 -54 -28 Z', oval(-34, -10, 16, 8, -0.5))
  body(g, white, whiteDark, 'M-68 -26 C-92 -32 -102 -52 -94 -76 C-90 -54 -74 -46 -58 -42 Z')
  body(g, '#a77b68', '#6e4b3e', oval(-83, 36, 14, 13, 0.4))
  dot(g, ink, -88, 36, 4)
  eye(g, -68, -2, 5.5, red)
  line(g, ink, 4, 'M-80 -10 Q-68 -16 -58 -8')
  line(g, ink, 8, oval(-84, 52, 10))
  line(g, gold, 4, oval(-84, 52, 10))
}

function fox(g) {
  const russet = '#c96322', russetDark = '#8a3b10'
  mound(g)
  body(g, russet, russetDark, limb([[36, 30, 24], [68, 36, 40], [86, 12, 38], [90, -20, 24]]))
  body(g, white, whiteDark, 'M78 -16 Q80 -46 94 -54 Q108 -34 102 -10 L92 -18 L86 -8 Z')
  body(g, black, blackDark, limb([[-18, 34, 17], [-10, 74, 9], [-22, 100, 8]]), limb([[30, 34, 20], [22, 68, 10], [30, 100, 8]]))
  body(g, russet, russetDark, oval(10, 26, 46, 24, 0.04), limb([[-18, 22, 40], [-42, -10, 26]]), limb([[-28, 32, 22], [-36, 66, 11]]), limb([[42, 32, 30], [60, 66, 13]]))
  body(g, black, blackDark, limb([[-36, 66, 11], [-40, 102, 8]]), oval(-44, 104, 9, 6), limb([[60, 66, 13], [50, 102, 9]]), oval(45, 104, 9, 6))
  body(g, russet, russetDark, 'M-50 -44 L-44 -94 L-20 -48 Z', 'M-72 -38 L-80 -88 L-46 -50 Z', 'M-30 -30 C-28 -62 -74 -64 -80 -34 L-108 -6 Q-108 4 -96 4 L-62 0 Q-32 -4 -30 -30 Z')
  fill(g, ink, 'M-46 -56 L-44 -80 L-31 -54 Z', 'M-71 -52 L-76 -74 L-57 -51 Z')
  fill(g, white, 'M-104 -1 Q-82 -10 -62 -18 L-34 -14 Q-42 2 -62 0 L-96 4 Z', 'M-42 -2 Q-40 20 -24 34 Q-20 14 -28 -4 Z')
  dot(g, ink, -105, -5, 7)
  line(g, ink, 3, 'M-100 2 Q-84 -2 -70 -8')
  eye(g, -66, -30, 4.5, gold)
}

function hedgehog(g) {
  g.translate(0, -34)
  g.scale(1.1, 1.1)
  mound(g)
  let spines = 'M-42 82'
  for (let i = 0; i <= 20; i++) {
    const a = PI * 1.04 + (i / 20) * PI * 0.98
    const b = a - PI * 0.025
    spines += ` L${18 + 68 * cos(b)} ${38 + 66 * sin(b)} L${20 + 90 * cos(a + 0.07)} ${40 + 92 * sin(a + 0.07)}`
  }
  body(g, brown, brownDark, spines + ' L86 74 Q60 92 20 86 Z')
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 11 - r * 2; i++) {
      const a = PI * 1.1 + (i / (10 - r * 2)) * PI * 0.82,
        k = 52 - r * 18
      const x = 20 + k * cos(a),
        y = 44 + k * sin(a)
      line(g, r & 1 ? ink : '#e2c48a', 4.5, `M${x} ${y} l${16 * cos(a + 0.3)} ${16 * sin(a + 0.3)}`)
    }
  body(g, '#d6b184', '#9a754c', 'M-18 16 C-46 10 -62 32 -74 46 L-102 62 Q-104 74 -90 76 L-58 80 Q-32 94 -12 80 C-2 60 -2 32 -18 16 Z')
  body(g, '#d6b184', '#9a754c', oval(-26, 32, 11, 13, 0.3), limb([[-38, 78, 16], [-44, 98, 10]]), oval(-50, 100, 12, 6), limb([[40, 80, 18], [36, 98, 11]]), oval(30, 100, 12, 6))
  fill(g, skinDark, oval(-25, 33, 5, 7, 0.3))
  dot(g, ink, -100, 66, 8)
  eye(g, -52, 50, 5.5)
  line(g, ink, 3, 'M-92 74 Q-76 74 -66 68')
}

function tun(g, x, y, s) {
  g.save()
  g.translate(x, y)
  g.scale(s, s)
  body(g, brown, brownDark, 'M-38 -45 Q0 -56 38 -45 Q58 0 38 45 Q0 56 -38 45 Q-58 0 -38 -45 Z')
  line(g, brownDark, 3.5, 'M-18 -49 Q-28 0 -18 49', 'M2 -50 V50', 'M20 -49 Q30 0 20 49')
  for (const d of ['M-42 -33 Q0 -44 42 -33', 'M-47 -14 Q0 -22 47 -14', 'M-47 16 Q0 24 47 16', 'M-42 34 Q0 46 42 34']) {
    line(g, ink, 10, d)
    line(g, gold, 4.5, d)
  }
  dot(g, ink, 0, 2, 6)
  g.restore()
}
function tuns(g) {
  tun(g, -52, 46, 1.02)
  tun(g, 52, 46, 1.02)
  tun(g, 0, -55, 1.06)
}

function bible(g) {
  // back board and the edges of the leaves
  body(g, redDark, '#4a120f', 'M-50 -100 H84 V82 L60 108 H-74 V-74 Z')
  body(g, '#eadcb4', '#b8a374', 'M62 -74 L78 -92 V80 L62 100 Z', 'M-70 -76 L-54 -94 H78 L62 -76 Z')
  line(g, '#98835a', 2.5, 'M-62 -83 H70', 'M67 -76 V92', 'M72 -83 V86')
  body(g, red, redDark, 'M-74 -76 H62 V108 H-74 Z')
  line(g, gold, 4, 'M-58 -60 H46 V92 H-58 Z')
  line(g, gold, 3, 'M-6 -30 L30 16 L-6 62 L-42 16 Z')
  dot(g, gold, -6, 16, 11)
  for (const [x, y] of [[-58, -60], [46, -60], [-58, 92], [46, 92]]) {
    body(g, gold, goldDark, oval(x, y, 9))
  }
  for (const y of [-26, 58]) {
    body(g, brown, brownDark, `M26 ${y - 10} H66 L80 ${y - 24} V${y - 4} L66 ${y + 10} H26 Z`)
    body(g, gold, goldDark, `M22 ${y - 13} H42 V${y + 13} H22 Z`, `M58 ${y - 13} L72 ${y - 24} V${y + 2} L58 ${y + 13} Z`)
    dot(g, ink, 32, y, 4)
  }
}

function maiden(g) {
  body(g, gold, goldDark, 'M0 -92 C48 -94 56 -50 52 -20 C50 14 74 34 70 70 C60 62 56 66 54 82 C40 64 26 52 24 22 L-24 22 C-26 52 -40 64 -54 82 C-56 66 -60 62 -70 70 C-74 34 -50 14 -52 -20 C-56 -50 -48 -94 0 -92 Z')
  body(g, skin, skinDark, 'M-15 -6 H15 L16 30 L42 46 Q40 74 0 76 Q-40 74 -42 46 L-16 30 Z')
  body(g, red, redDark, 'M-64 112 C-68 70 -50 44 -30 40 L-28 66 H28 L30 40 C50 44 68 70 64 112 Z')
  line(g, gold, 7, 'M-30 42 L-28 68 H28 L30 42', 'M0 72 V108')
  body(g, skin, skinDark, oval(0, -36, 33, 41))
  fill(g, gold, 'M-36 -40 Q-34 -86 0 -80 Q34 -86 36 -40 Q20 -70 1 -66 Q-20 -68 -36 -40 Z')
  dot(g, '#d9786066', -18, -20, 9)
  dot(g, '#d9786066', 18, -20, 9)
  for (const s of [-1, 1]) {
    fill(g, white, oval(s * 13, -36, 8, 5.5))
    dot(g, ink, s * 13, -36, 4.5)
    line(g, ink, 2.5, `M${s * 5} -37 Q${s * 13} -44 ${s * 22} -38`, `M${s * 5} -47 Q${s * 14} -52 ${s * 23} -47`)
  }
  line(g, skinDark, 4, 'M2 -34 Q-1 -22 -5 -16 Q0 -13 5 -16')
  fill(g, red, 'M-12 -5 Q-6 -11 0 -7 Q6 -11 12 -5 Q0 6 -12 -5 Z')
  for (let i = -3; i <= 3; i++) dot(g, white, i * 8, 24 + 6 - i * i, 4)
  crown(g, 0, -87, 0.72)
}

function helmet(g) {
  body(g, red, redDark, 'M4 -68 C-6 -118 60 -122 92 -88 C104 -72 100 -48 90 -36 C92 -62 76 -72 64 -68 C76 -52 70 -36 62 -30 C60 -60 40 -72 18 -62 Z')
  line(g, '#d8705a', 4, 'M14 -80 Q34 -104 70 -92', 'M36 -78 Q70 -86 86 -60')
  body(g, steel, steelDark, 'M-58 -18 C-58 -84 52 -96 64 -28 C68 0 60 26 46 42 L50 62 L-36 64 L-56 34 Z')
  body(g, steel, steelDark, 'M-62 -30 L-94 14 L-60 22 L-78 44 Q-56 66 -30 58 L-16 14 L-22 -30 Z')
  line(g, white, 6, 'M-40 -54 Q-10 -80 28 -64')
  line(g, ink, 9, 'M-78 8 L-30 -2', 'M-68 -12 L-28 -18')
  line(g, ink, 4, 'M-92 16 L-40 24', 'M-58 34 v14', 'M-48 36 v14', 'M-38 36 v12', 'M-60 -30 Q4 -44 62 -28')
  body(g, gold, goldDark, oval(-16, -6, 11))
  body(g, steel, steelDark, 'M-44 60 Q4 48 54 60 L60 80 Q6 68 -50 82 Z')
  body(g, steel, steelDark, 'M-52 80 Q6 66 62 78 L76 106 Q10 90 -66 110 Z')
  for (const [x, y] of [[-34, 71], [-6, 66], [22, 66], [44, 70], [-44, 93], [-10, 86], [28, 85], [56, 91]]) dot(g, gold, x, y, 4)
}

function castle(g) {
  const stone = '#d8cbab', shade = '#998a6c'
  mound(g)
  const tower = (x, w, top) => {
    let d = `M${x - w} 104 V${top + 18} L${x - w - 6} ${top + 10} V${top - 14} `
    const step = (2 * w + 12) / 5
    for (let i = 0; i < 5; i++) d += `H${x - w - 6 + step * (i + 1)} ${i < 4 ? 'V' + (i & 1 ? top - 14 : top) : ''} `
    return d + `V${top + 10} L${x + w} ${top + 18} V104 Z`
  }
  body(g, stone, shade, 'M-64 104 V4 H-48 V18 H-32 V4 H-12 V18 H12 V4 H32 V18 H48 V4 H64 V104 Z')
  body(g, stone, shade, tower(-70, 22, -38))
  body(g, stone, shade, tower(70, 22, -38))
  body(g, stone, shade, tower(0, 27, -74))
  line(g, shade, 2.5, 'M-92 34 H-50', 'M-92 66 H-50', 'M50 34 H92', 'M50 66 H92', 'M-24 -22 H24', 'M-46 40 H-26', 'M26 40 H46')
  fill(g, ink, 'M-27 104 V62 Q-24 34 0 32 Q24 34 27 62 V104 Z')
  line(g, gold, 4, 'M-14 40 V100 M0 34 V100 M14 40 V100 M-25 58 H25 M-25 76 H25 M-25 92 H25')
  for (const [x, y] of [[-70, -4], [70, -4], [0, -42]]) fill(g, ink, `M${x - 6} ${y + 18} V${y - 6} Q${x} ${y - 18} ${x + 6} ${y - 6} V${y + 18} Z`)
  line(g, ink, 4, 'M0 -88 V-114')
  body(g, red, redDark, 'M2 -116 L34 -108 L2 -98 Z')
}

function harrow(g) {
  g.scale(1.06, 1.06)
  const iron = '#59636a',
    ironDark = '#2f373c'
  const beams = ['M-100 78 H100 V100 H-100 Z', limb([[-90, 88, 20], [0, -82, 20]]), limb([[90, 88, 20], [0, -82, 20]]), limb([[-48, 8, 16], [48, 8, 16]]), limb([[-24, -38, 14], [24, -38, 14]]), limb([[0, -76, 15], [0, 86, 15]])]
  const spikes = []
  for (const [x, y] of [[-72, 100], [-36, 100], [0, 100], [36, 100], [72, 100]]) spikes.push(`M${x - 8} ${y - 6} H${x + 8} L${x - 3} ${y + 17} Z`)
  body(g, iron, ironDark, spikes)
  body(g, brown, brownDark, beams)
  for (const [x, y] of [[-68, 62], [-48, 24], [-26, -16], [68, 62], [48, 24], [26, -16], [0, -46], [0, 8], [0, 50], [-44, 89], [44, 89], [0, 89]]) {
    body(g, iron, ironDark, `M${x - 7} ${y - 5} H${x + 7} L${x - 2} ${y + 21} Z`)
    dot(g, white, x - 2, y - 2, 2.5)
  }
  line(g, ink, 16, oval(0, -96, 15))
  line(g, steel, 8, oval(0, -96, 15))
}

function lamb(g) {
  mound(g)
  line(g, ink, 10, 'M-6 76 L48 -104')
  line(g, gold, 5, 'M-6 76 L48 -104')
  body(g, white, whiteDark, 'M46 -102 Q70 -112 100 -94 L86 -80 L98 -62 Q64 -74 34 -62 Z')
  line(g, red, 9, 'M67 -99 L57 -68', 'M41 -84 Q64 -90 90 -80')
  line(g, ink, 6, 'M46 -116 V-98 M37 -108 H56')
  body(g, black, blackDark, limb([[0, 52, 14], [0, 102, 9]]), limb([[42, 52, 14], [38, 102, 9]]))
  const wool = [oval(18, 34, 46, 30)]
  for (let i = 0; i < 14; i++) wool.push(oval(18 + 48 * cos((i * PI) / 7), 34 + 30 * sin((i * PI) / 7), 14))
  body(g, white, whiteDark, wool, oval(-24, 14, 24, 30, 0.4), oval(72, 36, 10, 16))
  for (const [x, y] of [[-2, 24], [26, 18], [48, 34], [14, 42], [38, 54], [-6, 52]]) line(g, whiteDark, 4, `M${x - 9} ${y} q9 -12 18 0`)
  body(g, black, blackDark, limb([[-24, 52, 16], [-46, 62, 11], [-32, 78, 10]]), limb([[58, 50, 16], [66, 102, 9]]))
  body(g, gold, goldDark, oval(-46, -30, 36))
  dot(g, '#f8dc85', -46, -30, 28)
  line(g, red, 7, 'M-46 -64 V4', 'M-80 -30 H-12')
  body(g, white, whiteDark, limb([[-24, 16, 28], [-46, -18, 22]]))
  body(g, '#e6d7bc', '#a8957a', 'M-34 -36 C-40 -58 -68 -52 -70 -32 L-92 -8 Q-90 8 -74 4 L-48 -6 Q-32 -16 -34 -36 Z', 'M-42 -36 Q-20 -40 -14 -22 Q-30 -16 -44 -26 Z')
  body(g, white, whiteDark, oval(-48, -44, 14, 10), oval(-38, -38, 10))
  eye(g, -62, -24, 4.5)
  dot(g, ink, -86, -5, 4)
  line(g, ink, 3, 'M-86 2 Q-76 0 -70 -4')
}

function grasshopper(g) {
  const leaf = '#8fae3a', leafDark = '#546a1e'
  line(g, ink, 6, 'M-64 -24 Q-60 -90 -6 -108', 'M-74 -22 Q-96 -76 -62 -114')
  body(g, goldDark, '#77490f', limb([[2, 22, 18], [44, -50, 9]]), limb([[44, -50, 9], [96, 56, 7]]))
  body(g, leaf, leafDark, 'M-36 -20 C4 -30 56 -4 102 40 Q70 52 38 46 C6 50 -28 38 -36 20 Z')
  line(g, leafDark, 4, 'M18 16 Q22 34 14 45', 'M42 26 Q46 38 40 46', 'M64 34 Q68 42 64 48', 'M-12 30 Q20 32 40 46')
  body(g, gold, goldDark, 'M-20 -20 C20 -36 70 -2 100 34 C60 22 10 8 -26 6 Z')
  line(g, goldDark, 3, 'M-4 -12 Q44 -6 86 28')
  body(g, leaf, leafDark, 'M-52 -40 Q-22 -38 -20 -20 L-28 28 Q-48 30 -58 16 Z', 'M-50 -40 C-78 -40 -86 -14 -80 16 Q-74 38 -60 36 L-48 14 Q-38 -20 -50 -40 Z')
  eye(g, -64, -17, 10, brownDark)
  line(g, ink, 4, 'M-78 16 Q-70 20 -62 18', 'M-72 28 l-4 14')
  for (const leg of [[[-40, 22, 13], [-64, 56, 8], [-60, 90, 7], [-76, 98, 6]], [[-14, 36, 13], [-28, 68, 8], [-18, 94, 7], [-32, 102, 6]]]) body(g, leaf, leafDark, limb(leg))
  body(g, gold, goldDark, limb([[16, 26, 28], [34, -4, 22], [58, -62, 11]]))
  body(g, leaf, leafDark, limb([[58, -62, 12], [76, 20, 8], [84, 90, 8]]), limb([[84, 90, 8], [62, 100, 7]]), limb([[84, 90, 7], [100, 98, 6]]))
  line(g, leafDark, 3, 'M22 22 L40 -10', 'M31 26 L49 -6', 'M72 0 l8 -4', 'M76 26 l8 -3', 'M79 50 l8 -2')
  line(g, ink, 11, 'M-100 108 Q0 100 100 108')
  line(g, green, 5, 'M-100 108 Q0 100 100 108')
}

// ---- The boards ----

const house = (name, shape, ground, paint, border = 'line', wear = 1) => ({ name, shape, ground, paint, border, wear })
// border: line, double, none or wreath. wear: 0 fresh, 1 weathered, 2 old.
const list = [
  house('The Falcon', 'board', '#7c2b25', falcon, 'double'),
  house('The Golden Lion', 'board', '#22405c', lion, 'line', 2),
  house('The White Hart', 'square', '#2f4a2c', hart, 'none'),
  house('The Crane', 'board', '#85382a', crane, 'line', 2),
  house('The Bell', 'square', '#203a55', bell, 'double', 0),
  house('The Sun', 'round', '#27506e', sun, 'line'),
  house('The Star', 'lozenge', '#1f2c4c', star, 'double'),
  house('The Ship', 'wide', '#c2a873', ship, 'line', 2),
  house('The Anchor', 'shield', '#7c2b25', anchor, 'line'),
  house('The Cross Keys', 'board', '#8c2b26', keys, 'double'),
  house('The Hand', 'square', '#24505a', hand, 'line', 2),
  house('The Tiger’s Head', 'board', '#284a3a', tiger, 'wreath', 0),
  house('The White Bear', 'wide', '#3a2a28', bear, 'double'),
  house('The Swan', 'board', '#6d2632', swan, 'line'),
  house('The Cock', 'square', '#d5c69c', cock, 'line', 2),
  house('The Angel', 'board', '#26416a', angel, 'double'),
  house('The Mermaid', 'board', '#853027', mermaid, 'line', 2),
  house('The Rose', 'round', '#d8cba4', rose, 'wreath'),
  house('The Unicorn', 'shield', '#2c4a62', unicorn, 'none'),
  house('The Three Kings', 'square', '#5e2434', kings, 'double', 2),
  house('The Green Dragon', 'board', '#d0bd8b', dragon, 'line'),
  house('The Pelican', 'board', '#2b3f66', pelican, 'wreath'),
  house('The Dolphin', 'round', '#7d2a24', dolphin, 'double', 0),
  house('The Black Bull', 'wide', '#c79a4a', bull, 'line', 2),
  house('The Fox', 'square', '#2e4c34', fox, 'none'),
  house('The Hedgehog', 'wide', '#33526a', hedgehog, 'line'),
  house('The Three Tuns', 'board', '#cdb987', tuns, 'line', 2),
  house('The Bible', 'square', '#27434c', bible, 'double'),
  house('The Maidenhead', 'board', '#2e4a35', maiden, 'wreath', 0),
  house('The Helmet', 'shield', '#31507a', helmet, 'double'),
  house('The Castle', 'square', '#863127', castle, 'line'),
  house('The Harrow', 'lozenge', '#d3c299', harrow, 'line', 2),
  house('The Lamb', 'board', '#3b5a78', lamb, 'none'),
  house('The Grasshopper', 'square', '#77282a', grasshopper, 'double', 0),
]
// The owner's initials, on two boards.
const initials = { 'The Three Tuns': ['R', 'W'], 'The Cross Keys': ['I', 'B'] }
export const boards = list
// The edge of a board, in pixels from its middle, y down.
export function outlineOf(i) {
  const { outline } = shapes[list[i].shape]
  return outline.length > 12 ? outline.filter((_, k) => k % 3 === 0 || k === 1) : outline
}

// The outline of each shape, the size of the device on it, and its middle.
const rect = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]]
function curve(from, a, b, to, n = 24) {
  const out = []
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      s = 1 - t
    out.push([0, 1].map((k) => s * s * s * from[k] + 3 * s * s * t * a[k] + 3 * s * t * t * b[k] + t * t * t * to[k]))
  }
  return out
}
const shapes = {
  board: { outline: rect(126, 142), scale: 1 },
  square: { outline: rect(126, 126), scale: 0.92 },
  wide: { outline: rect(128, 106), scale: 0.79 },
  round: { outline: Array.from({ length: 72 }, (_, i) => [127 * cos((i * PI) / 36), 127 * sin((i * PI) / 36)]), scale: 0.84 },
  shield: {
    outline: [
      [-124, -136],
      [124, -136],
      ...curve([124, -136], [128, 30], [88, 100], [0, 142]),
      ...curve([0, 142], [-88, 100], [-128, 30], [-124, -136]),
    ],
    scale: 0.86,
    y: -14,
  },
  lozenge: { outline: [[0, -143], [127, 0], [0, 143], [-127, 0]], scale: 0.71 },
}
// The outline drawn in towards the middle by m pixels.
function inset(outline, m) {
  const xs = outline.map((p) => p[0]),
    ys = outline.map((p) => p[1])
  const w = Math.max(...xs),
    h = Math.max(...ys)
  const lozenge = outline.length === 4 && !xs[0]
  const k = lozenge ? 1 - (m * hypot(w, h)) / (w * h) : 0
  return outline.map(([x, y]) => (lozenge ? [x * k, y * k] : [x * (1 - m / w), y * (1 - m / h)]))
}
function trace(points) {
  const p = new Path2D()
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  p.closePath()
  return p
}
function wreath(g, outline) {
  const path = inset(outline, 13)
  line(g, greenDark, 5, trace(path))
  let k = 0
  path.forEach((a, i) => {
    const b = path[(i + 1) % path.length]
    const long = hypot(b[0] - a[0], b[1] - a[1]),
      turn = atan2(b[1] - a[1], b[0] - a[0])
    for (let d = 0; d < long; d += 1) {
      if (++k % 15) continue
      const x = a[0] + ((b[0] - a[0]) * d) / long,
        y = a[1] + ((b[1] - a[1]) * d) / long
      for (const s of [-1, 1]) fill(g, s < 0 ? green : '#7ea052', oval(x + 5 * cos(turn + s * 0.8), y + 5 * sin(turn + s * 0.8), 10, 4.5, turn + s * 0.65))
      if (!(k % 75)) dot(g, red, x, y, 5)
    }
  })
}
// Paint that has stood in the weather. Everything here stays on the board.
function weather(g, i, wear, outline) {
  const r = rng(1593 + i * 977)
  const xs = outline.map((p) => p[0]),
    ys = outline.map((p) => p[1])
  const w = Math.max(...xs),
    h = Math.max(...ys)
  g.save()
  g.globalCompositeOperation = 'source-atop'
  // grain and brush marks
  for (let k = 0; k < 2200; k++) {
    g.fillStyle = r() < 0.5 ? '#1a0d061c' : '#fff0cc16'
    g.fillRect(r() * W - W / 2, r() * H - H / 2, 1 + r() * 2, 2 + r() * 9)
  }
  const shade = g.createLinearGradient(-w, -h, w, h)
  shade.addColorStop(0, '#fff2c814')
  shade.addColorStop(1, '#12080244')
  g.fillStyle = shade
  g.fillRect(-W / 2, -H / 2, W, H)
  if (wear === 2) {
    g.fillStyle = '#a897732c'
    g.fillRect(-W / 2, -H / 2, W, H)
    for (let k = 0; k < 14; k++) {
      const x = r() * 2 * w - w,
        y = r() * 2 * h - h,
        size = 20 + r() * 50
      const bloom = g.createRadialGradient(x, y, 0, x, y, size)
      bloom.addColorStop(0, r() < 0.5 ? '#c4b59230' : '#2a1c102c')
      bloom.addColorStop(1, '#00000000')
      g.fillStyle = bloom
      g.fillRect(x - size, y - size, 2 * size, 2 * size)
    }
  }
  if (!wear) return g.restore()
  // rust and dirt run down from the two irons
  for (const x of [-83, 83])
    for (let k = 0; k < 4; k++) {
      const u = x + r() * 18 - 9,
        long = 30 + r() * (wear === 2 ? 130 : 70)
      const run = g.createLinearGradient(0, -h, 0, -h + long)
      run.addColorStop(0, wear === 2 ? '#35180b66' : '#35180b40')
      run.addColorStop(1, '#35180b00')
      g.fillStyle = run
      g.fillRect(u, -h - 20, 1.5 + r() * 3.5, long + 20)
    }
  // flakes to bare oak, most of them along the rubbed lower edge
  const flake = (x, y, size) => {
    const p = Array.from({ length: 7 }, (_, k) => {
      const a = (k * 2 * PI) / 7,
        d = size * (0.4 + r())
      return [x + d * cos(a), y + d * sin(a) * 0.8]
    })
    fill(g, '#3a2415', trace(p))
    fill(g, r() < 0.5 ? '#8a6038' : '#76502f', trace(p.map(([u, v]) => [u + 0.8, v + 1.2])))
  }
  const bottom = inset(outline, 3)
  for (let k = 0; k < (wear === 2 ? 90 : 30); k++) {
    const n = Math.floor(r() * bottom.length)
    const a = bottom[n],
      b = bottom[(n + 1) % bottom.length],
      t = r()
    const x = a[0] + (b[0] - a[0]) * t,
      y = a[1] + (b[1] - a[1]) * t
    if (y > h * 0.3 || r() < 0.25) flake(x, y, 1.5 + r() * (y > h * 0.5 ? 6 : 3))
  }
  for (let k = 0; k < (wear === 2 ? 12 : 3); k++) flake(r() * 2 * w - w, r() * 2 * h - h, 1.5 + r() * 3.5)
  const rub = g.createLinearGradient(0, h - 45, 0, h)
  rub.addColorStop(0, '#8a6a4400')
  rub.addColorStop(1, wear === 2 ? '#8a6a4488' : '#8a6a4444')
  g.fillStyle = rub
  g.fillRect(-W / 2, h - 45, W, 45)
  g.restore()
}

export function boardCanvas(i) {
  const { name, shape, ground, paint, border, wear } = list[i]
  const { outline, scale, y = 0 } = shapes[shape]
  const [canvas, g] = sheet()
  const whole = trace(outline)
  fill(g, ground, whole)
  g.save()
  g.clip(whole)
  const pale = parseInt(ground.slice(1, 3), 16) > 0xa0
  const trim = pale ? '#6e2a20' : '#e8bd58'
  if (border === 'line') line(g, trim, 9, trace(inset(outline, 11)))
  if (border === 'double') {
    line(g, trim, 6, trace(inset(outline, 9)))
    line(g, trim, 2.5, trace(inset(outline, 18)))
  }
  if (border === 'wreath') wreath(g, outline)
  // the sawn edge
  line(g, '#2a160baa', 5, whole)
  g.translate(0, y)
  const size = scale * (border === 'wreath' || border === 'double' ? 0.92 : 0.97)
  g.scale(size, size)
  paint(g)
  g.restore()
  const letters = initials[name]
  if (letters) {
    g.font = 'bold 34px Georgia, serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    letters.forEach((c, k) => {
      const x = k ? 86 : -86,
        at = name === 'The Cross Keys' ? 4 : -76
      g.fillStyle = ink
      g.fillText(c, x + 2, at + 2)
      g.fillStyle = trim
      g.fillText(c, x, at)
    })
  }
  weather(g, i, wear, outline)
  return canvas
}
