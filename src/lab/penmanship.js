// The same pen strokes drive both the moving nib and the ink. Coordinates
// describe an informal sloping hand, not a facsimile of a surviving document.
// One of the small squares runs from 0 at the waist to 10 at the baseline.
import { rng } from '../motion.js'
const letters = {
  a: '10,1 7,-1 2,1 0,6 1,10 5,10 10,1 9,8 10,11 13,7',
  b: '0,4 3,1 6,-7 3,-9 1,-5 0,7 1,11 7,9 11,3 9,-1 4,2 4,6 9,7 13,4',
  c: '9,3 10,0 6,-1 1,3 0,9 3,11 8,9 11,6',
  d: '9,1 3,0 0,6 2,11 7,9 10,3 9,-3 4,-7 10,-7 10,7 10,11 14,7',
  e: '0,6 6,5 10,1 6,-1 1,2 0,7 2,11 7,9 11,6',
  f: '0,5 6,-7 11,-8 8,-5 4,-2 2,16 -1,18 -3,15 0,12 9,7|-1,2 9,2',
  g: '10,2 6,-1 1,2 0,8 3,11 9,3 10,0 10,11 8,17 1,19 -2,16 1,13 14,7',
  h: '0,6 6,-3 5,-9 1,-6 0,10 3,4 8,-1 10,2 9,12 6,16 4,14 12,8',
  i: '0,3 3,-1 4,1 3,10 5,10 8,6|4,-4 5,-5',
  j: '0,2 4,-1 4,12 2,18 -3,18 -4,15 8,8|4,-5 5,-6',
  k: '0,7 6,-5 4,-9 1,-6 0,10|1,6 8,-1 11,1 7,4 3,5 6,6 9,11 13,8',
  l: '0,6 6,-4 4,-9 1,-6 0,7 2,11 7,6',
  m: '0,4 3,-1 4,1 3,10 8,0 10,0 10,10 15,0 18,0 17,10 20,10 22,7',
  n: '0,3 3,-1 4,1 3,10 9,-1 12,0 11,9 12,11 16,7',
  o: '5,0 0,3 0,9 3,11 8,9 10,3 8,0 4,0 6,3 11,4 13,3',
  p: '0,4 5,-1 4,16 3,19 1,15 4,6 10,-1 13,2 12,7 7,11 4,8 16,7',
  q: '10,1 6,-1 1,2 0,9 3,11 10,3 9,17 12,16 8,10 13,6',
  r: '0,4 3,-1 4,2 3,10 5,4 9,-1 12,0 9,3 7,2',
  s: '0,4 5,0 9,1 3,1 1,3 8,7 8,10 2,11 0,8 11,7',
  t: '0,6 5,-5 4,8 5,11 11,6|-1,1 10,0',
  u: '0,3 3,-1 3,7 4,11 10,5 11,0 11,9 12,11 15,7',
  v: '0,1 3,-1 4,10 6,10 12,0 10,0 10,3 14,4',
  w: '0,4 3,-1 3,9 5,11 10,1 10,9 12,11 19,4 19,0 17,-1 17,3 22,4',
  x: '0,3 3,0 6,2 9,10 13,7|11,0 0,10',
  y: '0,2 4,-1 3,10 7,9 11,1 11,10 8,17 1,20 -2,16 14,7',
  z: '0,3 3,-1 10,1 3,8 9,7 12,12 8,18 1,18 2,14 14,7',
  ſ: '0,4 5,-6 10,-8 11,-6 6,-6 3,-2 2,10 1,16 -2,18 -3,14 1,11 9,7',
  A: '0,9 3,10 14,-9 16,7 20,10|-1,6 17,2',
  B: '2,-3 6,-7 4,10|0,-4 6,-9 15,-8 16,-4 13,0 6,1 15,0 18,5 11,10 0,10 3,7 19,9',
  C: '13,-3 19,-9 9,-8 2,-2 1,7 6,11 14,9 18,5',
  D: '0,-5 7,-8 5,10|0,-4 4,-9 14,-6 20,2 16,8 6,10 1,8 4,6 18,10',
  E: '16,-4 16,-8 10,-9 2,-4 4,0 10,0 3,2 1,7 5,11 13,9 18,4',
  F: '-1,-3 3,-9 14,-7 20,-10|13,-7 8,10 5,13 1,12 0,9|1,3 16,0',
  G: '15,-3 18,-9 10,-8 2,-2 1,7 6,10 15,5 15,13 8,17 2,12|10,3 20,1',
  H: '1,-4 8,-9 5,10|19,-9 15,9 19,7|1,4 20,0',
  I: '1,-4 6,-8 13,-9 9,-4 7,8 3,12 0,8 5,9 13,8',
  J: '0,-4 5,-8 18,-8 12,-7 10,11 5,18 0,16 1,12 12,9',
  K: '0,-4 6,-8 9,-8 5,10|20,-8 15,-9 8,1 4,3 10,0 15,9 21,10',
  L: '1,1 7,-3 10,-9 7,-9 4,7 1,10 8,8 14,11 20,7',
  M: '0,8 4,7 6,-8 8,-9 12,9 20,-8 22,-6 21,9 25,7',
  N: '0,8 4,9 5,-8 8,-7 16,10 18,-7 22,-8',
  O: '10,-8 2,-2 1,5 5,10 13,9 19,0 16,-7 9,-9 5,-4',
  P: '0,-4 7,-9 4,12|2,-3 9,-8 16,-8 18,-4 13,2 6,2 17,0',
  Q: '11,-8 2,-2 1,7 7,10 15,8 18,-2 13,-9 8,-7|4,8 10,6 16,14 21,13',
  R: '1,-3 7,-8 4,10|1,-5 10,-9 18,-7 15,-1 6,2 10,0 16,10 20,10',
  S: '15,-3 19,-8 11,-9 3,-6 2,-2 14,3 16,7 11,11 3,10 1,7 5,6',
  T: '0,-2 3,-9 14,-6 22,-9|12,-7 8,9 4,11 2,8 15,8',
  U: '0,-4 7,-8 5,7 7,11 15,7 19,-8 18,9 22,6',
  V: '0,-4 4,-9 8,-4 10,10 20,-9 22,-7',
  W: '0,-3 3,-9 7,-8 8,10 16,-7 18,10 25,-5 24,-9 21,-8',
  X: '1,-6 7,-9 14,10 20,9|19,-8 2,11',
  Y: '1,-7 5,-8 9,2 12,2 17,-8 14,6 9,12 1,11 0,7',
  Z: '0,-4 4,-8 19,-7 2,10 9,8 19,10',
  '.': '1,9 2,10',
  ',': '2,9 3,10 0,14',
  "'": '3,-7 2,-3',
  '!': '4,-8 2,5|2,9 3,10',
  '?': '0,-4 3,-8 9,-6 8,-2 4,1 3,5|3,9 4,10',
  '-': '1,5 9,4',
  ';': '2,2 3,3|3,8 1,12',
  ':': '2,2 3,3|2,8 3,9',
}
const glyphs = {}
for (const [key, strokes] of Object.entries(letters)) {
  const parts = strokes.split('|').map((s) => s.split(' ').map((x) => x.split(',').map(Number)))
  glyphs[key] = {
    parts,
    width:
      Math.max(...parts.flat().map((p) => p[0])) +
      (key.match(/[A-Z]/) ? 1 : key.match(/[.,:;?!']/) ? 4 : -0.35),
  }
}
export function phrase(text, x0, y0, width, size) {
  const rnd = rng(817 + Math.floor(y0))
  const chars = Array.from(text.replace(/s(?=[a-z])/g, 'ſ')).map((c) =>
    c === ' ' ? { parts: [], width: 7 } : glyphs[c] || glyphs['?'],
  )
  const k = Math.min(
    size,
    width /
      Math.max(
        1,
        chars.reduce((s, c) => s + c.width, 0),
      ),
  )
  let x = x0,
    length = 0,
    prev
  const strokes = []
  function add(p, up = false) {
    let d = prev ? Math.hypot(p[0] - prev[0], p[1] - prev[1]) : 0
    if (d > 0) {
      const line = { a: prev, b: p, up, from: length, len: d * (up ? 0.58 : 1) }
      length += line.len
      strokes.push(line)
    }
    prev = p
  }
  for (const c of chars) {
    const y = y0 + Math.sin((x - x0) * 0.016) * 2 + rnd() * 3
    const h = size * (0.93 + rnd() * 0.13)
    const slant = 0.17 + rnd() * 0.14
    for (const part of c.parts) {
      const pts = part.map(([u, v]) => [x + k * (u - v * slant), y + (v - 10) * h])
      add(pts[0], true)
      let [u, v] = pts[0]
      for (let j = 1; j < pts.length; j++) {
        const [a, b] = pts[j],
          end = pts[j + 1] || pts[j]
        const X = (a + end[0]) / 2,
          Y = (b + end[1]) / 2
        for (let n = 1; n <= 6; n++) {
          const t = n / 6,
            q = 1 - t
          add([u * q * q + 2 * a * q * t + X * t * t, v * q * q + 2 * b * q * t + Y * t * t])
        }
        u = X
        v = Y
      }
    }
    x += c.width * k
  }
  return { strokes, length, size }
}
export function stroke(pg, frac, ctx, ink = '#33211c') {
  const progress = frac * pg.length
  let pos = [0, 0, 0]
  if (ctx) {
    ctx.lineCap = 'round'
    ctx.strokeStyle = ink
  }
  for (const l of pg.strokes) {
    const t = Math.min(1, Math.max(0, (progress - l.from) / l.len))
    const [x, y] = l.a,
      dx = l.b[0] - x,
      dy = l.b[1] - y
    pos = [x + dx * t, y + dy * t, l.up ? Math.sin(Math.PI * t) : 0]
    if (ctx && !l.up && t > 0) {
      ctx.beginPath()
      ctx.lineWidth =
        pg.size * (0.53 + (1.08 * Math.abs(0.8 * dy - 0.3 * dx)) / Math.max(0.1, Math.hypot(dx, dy)))
      ctx.moveTo(x, y)
      ctx.lineTo(pos[0], pos[1])
      ctx.stroke()
    }
    if (t < 1) break
  }
  return pos
}
export function cancelLine(line) {
  const [x, y] = line.strokes[0].a
  const X = line.strokes.at(-1).b[0]
  const a = [x - 12, y + 4],
    b = [X + 24, y - 3],
    c = [x - 9, y + 10],
    d = [X + 10, y + 3]
  return {
    length: 2.46,
    size: 2.5,
    strokes: [
      { a, b, from: 0, len: 1 },
      { a: b, b: c, from: 1, len: 1 },
      { a: c, b: d, from: 2, len: 0.46, up: true },
    ],
  }
}
