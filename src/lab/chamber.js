// The street's upper storey. Interior elevations are drawn in their own
// horizontal/vertical coordinates, with depth measured into the room.
import * as T from 'three'
import { Batch, vec, tint } from '../players/geometry.js'
import { rng } from '../motion.js'

const { PI, sin, cos, abs, min, max, floor } = Math
const tau = 2 * PI
const oak = 0x643c29,
  shadow = 0x361f1d,
  honey = 0xab7246,
  brass = 0xd29952
const iron = 0x39302e,
  paper = 0xe3c79b,
  teal = 0x294441,
  red = 0x83362c
const lime = 0xf1d2a6
const skins = [0x713023, 0x572c22, 0x87482a, 0x633329, 0x314844, 0x5a3625, 0x302725, 0xb68454, 0xceac7d]

function image(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}

function surfaces(R) {
  const grain = image(512, 256, (c, w, h) => {
    c.fillStyle = '#e2e2e2'
    c.fillRect(0, 0, w, h)
    const knots = Array.from({ length: 7 }, () => [w * R(), h * R(), 0.5 + R()])
    for (let k = 0; k < 740; k++) {
      const y = R() * h,
        offset = R() * tau
      c.strokeStyle = R() < 0.35 ? '#fff9e9' : '#471505'
      c.globalAlpha = R() ** 2 * 0.47
      c.lineWidth = 0.17 + R() ** 5 * 2.6
      c.beginPath()
      for (let x = 0; x <= w; x += 4) {
        let v = y + sin(offset + (x * tau) / w) * 1.6 + cos((x * 2 * tau) / w + y * 0.14) * 1.9
        for (const [u, b, s] of knots) {
          let d = (x - u) / s,
            e = (y - b) * 2.2
          v += e * Math.exp((-d * d) / 1350 - (e * e) / 370) * 0.9
        }
        c.lineTo(x, v)
      }
      c.stroke()
    }
    for (const [x, y, s] of knots)
      for (let k = 7; k > 0; k--) {
        c.globalAlpha = 0.07
        c.fillStyle = '#351702'
        c.beginPath()
        c.ellipse(x, y, k * 2.75 * s, k * 0.84, s * 0.08, 0, tau)
        c.fill()
      }
  })
  const wall = image(512, 512, (c, w, h) => {
    c.fillStyle = '#fcf9f6'
    c.fillRect(0, 0, w, h)
    for (let k = 0; k < 4; k++) {
      const m = 2 ** (k + 2)
      const d = document.createElement('canvas')
      d.width = d.height = m
      const a = d.getContext('2d')
      for (let i = 0; i < m; i++)
        for (let j = 0; j < m; j++) {
          a.globalAlpha = R() * 0.22
          a.fillStyle = '#592900'
          a.fillRect(i, j, 1, 1)
        }
      c.drawImage(d, 0, 0, w, h)
    }
    for (let i = 0; i < 27000; i++) {
      c.fillStyle = R() > 0.5 ? '#61210717' : '#ffffff52'
      c.fillRect(w * R(), R() * h, 2.4 * R(), 1.9 * R())
    }
    c.strokeStyle = '#4e18043c'
    c.lineWidth = 0.8
    for (let j = 0; j < 13; j++) {
      let x = R() * w,
        y = R() * h
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 15; k++) c.lineTo((x += R() * 9 - 3), (y += R() * 7 - 2))
      c.stroke()
    }
  })
  return {
    base: new T.MeshLambertMaterial({ vertexColors: true }),
    metal: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.36, roughness: 0.46 }),
    grain: new T.MeshLambertMaterial({ vertexColors: true, map: grain }),
    wall: new T.MeshLambertMaterial({ vertexColors: true, map: wall }),
    glow: new T.MeshBasicMaterial({ vertexColors: true }),
  }
}

// A hand-painted distant bank beyond the glass. It sits several streets
// away from the window. Nearby chimneys are built separately, for parallax.
function riverbank(R) {
  const map = image(4096, 1536, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, h)
    ;[
      [0, '#78adc2'],
      [0.31, '#9ec6d2'],
      [0.48, '#ffedca'],
      [0.63, '#fbe4b7'],
      [1, '#7a8582'],
    ].forEach(([i, v]) => grad.addColorStop(i, v))
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 190; j++) {
      c.fillStyle = '#fff6d724'
      let x = R() * w,
        y = R() * 680 + 55
      c.beginPath()
      c.ellipse(x, y, 50 + R() * 250, 2 + R() * 34, -0.04, 0, tau)
      c.fill()
    }
    function triangle(x, y, a, b) {
      c.beginPath()
      c.moveTo(x - a, y)
      c.lineTo(x, y - b)
      c.lineTo(x + a, y)
      c.closePath()
      c.fill()
    }
    for (let k = 0; k < 3; k++) {
      const levels = [
        ['#b5b2a7', '#d0c2a4', '#dfd3b8'],
        ['#949595', '#c6ad97', '#cabb9d'],
        ['#727d82', '#a68e76', '#ad9e85'],
      ][k]
      for (let x = 0; x < w; ) {
        const a = 27 + k * 12 + R() * 65,
          y = 655 + 83 * k + R() * 94
        const b = (0.4 + 0.31 * R()) * a
        c.fillStyle = levels[0]
        if (R() > 0.935) {
          c.fillRect(x, y - 152, 38, 180)
          triangle(x + 19, y - 152, 24, 121 + R() * 70)
          for (let i = 0; i <= 4; i++) c.fillRect(x + i * 8, y - 163, 5, 18)
          c.fillStyle = '#fae5bd'
          for (let i = 0; i < 3; i++) c.fillRect(x + 5 + 10 * i, y - 113, 5, 19)
        }
        c.fillStyle = levels[0]
        c.fillRect(x + a * 0.7, y - b, 9, 2 * b)
        c.fillRect(x + a * 0.67, y - b - 6, 14, 6)
        triangle(x + a * 0.5, y, a * 0.54, b)
        c.fillStyle = levels[1 + floor(2 * R())]
        c.fillRect(x, y, a, 530)
        if (R() > 0.25) triangle(x + a * 0.5, y, a * 0.436, b * 0.85)
        c.fillStyle = levels[0]
        for (let j = 0; j < 3; j++) {
          if (k === 2) c.fillRect(x, y + j * 33, a, 4)
          for (let i = 0; i < a - 12; i += 16) c.fillRect(x + 5 + i, y + 8 + j * 33, 9, 16)
        }
        x += a
      }
    }
    c.fillStyle = '#a8abaa'
    c.fillRect(0, 953, w, 583)
    for (let i = 0; i < 5500; i++) {
      c.fillStyle = R() < 0.47 ? '#f4dfbb5c' : '#71767251'
      c.fillRect(R() * w, 955 + R() * 581, 7 + R() * 70, 1 + R() * 5)
    }
    for (let k = 0; k < 15; k++) {
      const x = R() * w,
        y = 976 + R() * 157,
        a = R() * 65 + 39
      c.fillStyle = '#514940'
      c.fillRect(x, y - a * 2.27, 4, a * 2.29)
      c.beginPath()
      c.moveTo(x - a, y - 17)
      c.lineTo(x + a, y - 18)
      c.lineTo(x + a * 0.76, y)
      c.lineTo(x - a * 0.84, y)
      c.fill()
      c.fillStyle = R() > 0.5 ? '#bd6444' : '#edd1a2'
      c.beginPath()
      c.moveTo(x + 6, y - 28)
      c.lineTo(x + 6, y - a * 2.16)
      c.lineTo(x + a * 1.31, y - 54)
      c.fill()
    }
  })
  const m = new T.MeshBasicMaterial({ map, fog: false })
  const painting = new T.Mesh(new T.PlaneGeometry(67, 25.125), m)
  painting.position.set(12.5, 2.05, 0)
  painting.rotation.y = -PI / 2
  return painting
}

export function chamber(scene) {
  const R = rng(16931593),
    pick = (a) => a[floor(a.length * R())]
  const b = new Batch(),
    mats = surfaces(R)
  const box = (...args) => b.box(...args)
  const timber = (x, y, z, w, h, d, c = oak, a) => {
    const up = h > max(w, d)
    if (up) b.box(x, y, z, h, w, d, c, [0, 0, PI / 2], 'grain', [max(h * 0.58, 1), max(w * 1.9, 0.2)])
    else b.box(x, y, z, w, h, d, c, a, 'grain', [max(w * 0.58, 0.2), max(h * 1.9, 0.31)])
  }
  const spike = (x, y, z, r, c = iron) => b.cyl(x, y, z, r, r, 0.018, c, 8, [PI / 2, 0, 0], 'metal')
  const peg = (...a) => b.rod(...a)
  const mould = (x, y, z, w, d, c = oak) => {
    timber(x, y, z, w, 0.076, d, c)
    timber(x, y + 0.044, z, w + 0.028, 0.015, d + 0.038, tint(c, 1.31))
    timber(x, y - 0.037, z, w - 0.022, 0.014, d + 0.017, tint(c, 0.5))
  }
  const soft = image(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 1, 64, 64, 64)
    g.addColorStop(0, '#271110ed')
    g.addColorStop(0.51, '#2a180f8e')
    g.addColorStop(1, '#16090800')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  function floorShade(x, z, w, d, alpha = 0.84) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, d).rotateX(-PI / 2),
      new T.MeshBasicMaterial({ map: soft, transparent: true, opacity: alpha, depthWrite: false }),
    )
    m.position.set(x, 0.002, z)
    scene.add(m)
  }
  const wallDark = 0x462d24
  // Long softwood boards with paired fixings over each joist.
  box(0, -0.095, 0, 8, 0.11, 8, 0x291d17)
  for (let i = 0; i < 30; i++) {
    const z = -3.64 + i * 0.264
    for (let x = -4; x < 3.85; ) {
      const d = min(4 - x, 2.4 + R() * 2.25)
      b.box(
        x + d / 2,
        -0.032,
        z,
        d - 0.005,
        0.064,
        0.26,
        tint(0xac7950, (0.72 + 0.38 * R()) * (1 - 0.32 * (z / 4) ** 2)),
        null,
        'grain',
        [d * 0.45, 0.58],
      )
      for (const t of [-1, 1])
        for (const u of [-1, 1])
          b.cyl(x + d / 2 + (d / 2 - 0.043) * t, 0, z + 0.081 * u, 0.008, 0.006, 0.0026, iron, 6)
      x += d
    }
  }
  floorShade(0, 0, 4.3, 3.3, 0.29)
  floorShade(0.1, -3.2, 8.4, 2.6)
  floorShade(-3.4, 0, 2, 10)
  floorShade(3.48, 0, 2, 9)
  box(0, 3.46, 0, 8, 0.18, 8, 0x3d281d)
  for (let i = 0; i < 8; i++) timber(0, 3.28, -3.41 + i * 1.03, 7.9, 0.21, 0.155, oak)
  function elevation(x, z, turn, w, n, opening = false) {
    b.local(x, 0, z, turn, () => {
      const plane = (u, y, width, height) =>
        b.box(u, y, -0.075, width, height, 0.12, lime, null, 'wall', [width * 0.39, height * 0.51])
      if (!opening) plane(0, 1.67, w, 3.6)
      else {
        plane(0, 0.371, w, 0.762)
        plane(0, 3.095, w, 0.85)
        for (let s of [-1, 1]) plane(((w / 2 + 1.734) * s) / 2, 1.74, w / 2 - 1.734, 2.04)
      }
      for (let k = 0; k < n; k++) {
        const u = ((k - (n - 1) / 2) * w) / n
        box(u, 0.377, 0.01, w / n, 0.71, 0.045, shadow)
        timber(u, 0.358, 0.042, w / n - 0.061, 0.585, 0.029, tint(oak, 0.76 + 0.32 * R()))
        timber(u, 0.362, 0.065, w / n - 0.112, 0.52, 0.019, tint(0x754329, 0.86 + 0.21 * R()))
        timber(u + w / (2 * n), 0.355, 0.074, 0.055, 0.65, 0.04, 0x523020)
      }
      mould(0, 0.703, 0.064, w, 0.126)
      mould(0, 0.075, 0.073, w, 0.114, wallDark)
      timber(0, 2.803, 0.046, w, 0.205, 0.138)
      mould(0, 3.191, 0.079, w, 0.168)
      for (let i = 0; i <= 4; i++) {
        if (opening && i === 2) continue
        const u = ((i - 2) * (w - 0.14)) / 4
        timber(u, 1.687, 0.044, 0.18, 3.37, 0.159, tint(0x623b28, 0.73 + R() * 0.29))
        for (const y of [1.086, 2.76, 2.84, 3.145]) spike(u, y, 0.13, 0.016)
        if (i !== 0 && i !== 4) continue
        const side = i === 0 ? 1 : -1
        timber(u + 0.538 * side, 2.31, 0.042, 1.45, 0.117, 0.11, oak, [0, 0, side * 0.81])
      }
    })
  }
  elevation(0, -3.54, 0, 7.82, 18)
  elevation(0, 4.03, PI, 7.82, 18)
  elevation(-3.84, 0.22, PI / 2, 7.66, 17)
  elevation(3.84, 0, -PI / 2, 8.45, 20, true)
  // Iron-latched glazed casements. Keep the lead lines out of the
  // shadow pass so they don't project pinstripes over small handwriting.
  b.finish(scene, mats)
  const river = riverbank(R)
  scene.add(river)
  b.local(3.84, 0, 0, -PI / 2, () => {
    const width = 0.84,
      lo = 0.791,
      hi = 2.674
    for (let s of [-1, 1]) {
      mould(0, s === 1 ? hi : lo, 0.087, 3.72, 0.284, 0x77452a)
      timber(s * 1.71, 1.75, 0.05, 0.116, 2, 0.243)
    }
    mould(0, 2.031, 0.055, 3.46, 0.152)
    for (let k = 0; k < 5; k++) {
      const x = (k - 2) * width
      timber(x, 1.705, 0.065, 0.088, 1.882, 0.19, oak)
      timber(x, 1.701, 0.17, 0.038, 1.875, 0.042, 0x985e35)
      for (let y of [1.096, 1.756]) spike(x, y, 0.195, 0.011, brass)
    }
    for (let i = 0; i < 4; i++)
      for (const [bottom, top] of [
        [lo + 0.04, 1.995],
        [2.074, hi - 0.046],
      ]) {
        const W = 0.756,
          H = top - bottom,
          L = (i - 2) * width + 0.042
        const nx = 3.8,
          ny = H / 0.286
        for (let s of [-1, 1])
          for (let k = -6; k <= 10; k++) {
            const a = max(0, s > 0 ? -k : k - ny),
              v = min(nx, s > 0 ? ny - k : k)
            if (v <= a) continue
            peg(
              [L + (W * a) / nx, bottom + 0.286 * (k + s * a), 0.016],
              [L + (W * v) / nx, bottom + 0.286 * (k + s * v), 0.016],
              0.006,
              iron,
              5,
            )
          }
        timber(L + W * 0.5, top, 0.044, W, 0.032, 0.072)
        timber(L + W * 0.5, bottom, 0.044, W, 0.031, 0.072)
        if (bottom > 1) continue
        for (const j of [1, 2]) {
          const y = bottom + j * 0.386
          peg([L, y, 0.027], [L + W, y, 0.027], 0.0095, iron)
        }
        b.rod([L + 0.07, 1.16, 0.128], [L + 0.059, 1.29, 0.029], 0.012, brass)
        b.ball(L + 0.071, 1.155, 0.134, 0.044, 0.04, 0.04, brass)
      }
  })
  b.finish(scene, mats, false)

  // The cupboard is assembled around the books. Raised bands, loose
  // gatherings, paper-covered boards and cloth ties break the even spines.
  const bundle = (x, y, z, width = 0.25, depth = 0.2) => {
    const count = 4 + floor(R() * 6)
    for (let i = 0; i < count; i++)
      box(x + 0.01 * R(), y + 0.003 + i * 0.006, z, width, 0.006, depth, tint(paper, 0.82 + 0.19 * R()), [
        0,
        0.1 * R(),
        0,
      ])
    for (const f of [-0.22, 0.22])
      box(x + f * width, y + 0.003 * count, z, 0.008, 0.006 * count + 0.003, depth + 0.011, 0xa48355)
  }
  const ledger = (x, y, z, w, d, c) => {
    box(x, y + 0.026, z, w - 0.014, 0.039, d - 0.013, paper)
    for (let i = 0; i < 2; i++) box(x, i * 0.046 + y + 0.003, z, w, 0.008, d, c)
    box(x, y + 0.026, z + d * 0.5, w, 0.054, 0.016, c)
    for (let s of [-1, 1])
      for (let f of [0.39, 0.33])
        box(x + s * w * f, y + 0.026, z + d * 0.5 + 0.01, 0.005, 0.051, 0.006, brass)
  }
  const cupboard = (x, z, width) => {
    b.local(x, 0, z, 0, () => {
      for (const s of [-1, 1]) {
        timber((width / 2 - 0.044) * s, 1.16, 0, 0.082, 2.32, 0.397)
        b.lathe(
          (width / 2 - 0.044) * s,
          2.369,
          0.136,
          [
            [0, 0.06],
            [0.047, 0.066],
            [0.077, 0.032],
            [0.12, 0.058],
            [0.165, 0.023],
            [0.179, 0],
          ],
          honey,
        )
      }
      mould(0, 2.328, 0, width + 0.048, 0.419)
      mould(0, 0.117, 0, width, 0.419, shadow)
      box(0, 1.183, -0.145, width - 0.066, 2.192, 0.046, 0x2b1d17)
      for (const level of [0.741, 1.143, 1.503, 1.893, 2.258]) {
        mould(0, level - 0.057, 0, width - 0.09, 0.403, 0x75452b)
        if (level > 2.2) continue
        for (let u = -width / 2 + 0.117; u < width / 2 - 0.224; ) {
          if (R() < 0.34 && u < width / 2 - 0.5) {
            const layers = floor(R() * 4) + 1
            for (let i = 0; i < layers; i++) {
              b.local(u + 0.158 + 0.012 * R(), level + i * 0.06, 0.064, 0.24 * (R() - 0.5), () => {
                if (R() > 0.52) ledger(0, 0, 0, 0.308, 0.236, pick(skins))
                else bundle(0, 0, 0, 0.282, 0.215)
              })
            }
            u += 0.355
            continue
          }
          const w = 0.038 + 0.075 * R(),
            h = 0.183 + 0.139 * R(),
            d = 0.137 + h * 0.211
          const lean = R() < 0.184
          const c = pick(skins)
          const back = R() < 0.324
          b.local(u + w * 0.5 + (lean ? 0.073 : 0), level, 0.046 + 0.038 * R(), R() * 0.13 - 0.065, () => {
            const book = (y, z, a, breadth, C) => {
              const rot = lean ? 0.34 : 0.009
              box((h * 0.5 - y) * sin(rot), 0.014 + y * cos(rot), z, a, breadth, 0.012, C, [0, 0, rot])
            }
            const roll = lean ? 0.34 : 0.009
            box(0, 0.01 + h * 0.5, 0.004, w - 0.005, h - 0.012, d, back ? paper : c, [0, 0, roll])
            for (const s of [-1, 1]) box(s * w * 0.5, 0.01 + h * 0.5, 0, 0.006, h, d + 0.014, c, [0, 0, roll])
            if (!back) {
              book(h * 0.5, d * 0.5 + 0.006, w, h, c)
              for (const f of [0.11, 0.2, 0.72, 0.87])
                book(h * f, d * 0.5 + 0.013, w, 0.006, R() < 0.54 ? brass : tint(c, 1.56))
              if (R() > 0.66) book(h * 0.534, d * 0.5 + 0.015, w * 0.71, h * 0.125, 0xc79c62)
            } else if (R() > 0.6) {
              book(h * 0.54, d * 0.5 + 0.012, w, 0.009, 0x713225)
            }
          })
          u += w + 0.014 + (lean ? 0.11 : 0)
        }
      }
      for (const side of [-1, 1]) {
        const u = side * width * 0.228
        timber(u, 0.408, 0.143, width * 0.437, 0.452, 0.057, oak)
        timber(u, 0.41, 0.179, width * 0.369, 0.344, 0.038, tint(oak, 1.47))
        for (let j = 0; j < 5; j++)
          timber(u + (j - 2) * width * 0.065, 0.408, 0.206, 0.023, 0.309, 0.023, 0x6b4031)
        box(u * 0.43, 0.438, 0.213, 0.061, 0.09, 0.025, iron)
        spike(u * 0.43, 0.436, 0.232, 0.018, brass)
      }
      for (let j = 0; j < 4; j++)
        ledger(-width * 0.23 + 0.032 * R(), 2.382 + j * 0.052, 0, 0.308, 0.2, pick(skins))
      for (let j = 0; j < 5; j++)
        b.cyl(
          width * 0.25 + (j - 2) * 0.054,
          2.405 + (j % 2) * 0.024,
          0.031,
          0.036,
          0.033,
          0.399,
          paper,
          11,
          [PI / 2, 0.094 * (R() - 0.5), 0.133],
        )
    })
  }
  cupboard(0.16, -3.098, 1.774)
  cupboard(-2.69, -3.118, 1.49)
  function flask(x, y, z, s = 1, c = teal) {
    b.lathe(
      x,
      y,
      z,
      [
        [0, 0.089],
        [0.028, 0.092],
        [0.041, 0.077],
        [0.099, 0.104],
        [0.164, 0.109],
        [0.23, 0.07],
        [0.254, 0.042],
        [0.302, 0.035],
        [0.311, 0.052],
        [0.332, 0.052],
        [0.336, 0],
      ].map((pair) => pair.map((t) => t * s)),
      c,
      14,
    )
    b.cyl(x, y + 0.34 * s, z, 0.031 * s, 0.027 * s, 0.05 * s, 0x774726)
    for (const v of [0.082, 0.192]) b.cyl(x, y + v * s, z, s * 0.101, s * 0.102, 0.012 * s, tint(c, 1.74))
  }
  const lanterns = []
  function sconce(x, z, a, y) {
    b.local(x, y, z, a, () => {
      box(0, 0, 0.03, 0.093, 0.31, 0.054, iron)
      for (const t of [-1, 1]) spike(0, t * 0.129, 0.057, 0.013, brass)
      peg([0, -0.09, 0.06], [0, 0.039, 0.237], 0.022, iron)
      b.cyl(0, 0.042, 0.24, 0.115, 0.056, 0.038, brass, 16)
      b.cyl(0, 0.078, 0.24, 0.061, 0.046, 0.04, iron, 10)
      b.cyl(0, 0.178, 0.24, 0.028, 0.031, 0.184, 0xffe3af, 14)
      b.cyl(0, 0.274, 0.24, 0.003, 0.004, 0.02, iron)
      const p = vec(0, 0.301, 0.24).applyMatrix4(b.frame)
      b.cyl(0, 0.299, 0.24, 0.004, 0.021, 0.067, 0xffde87, 9, null, 'glow')
      lanterns.push(p)
    })
  }
  sconce(1.85, -3.355, 0, 1.282)
  sconce(-3.68, 1.927, PI / 2, 1.285)
  sconce(0.04, 3.884, PI, 1.45)
  function chest(x, z, a, w) {
    b.local(x, 0, z, a, () => {
      timber(0, 0.334, 0, w, 0.471, 0.598)
      mould(0, 0.581, 0, w + 0.051, 0.596)
      mould(0, 0.098, 0, w + 0.03, 0.613)
      for (let q = 0; q < 4; q++) {
        const u = (q - 1.5) * w * 0.226
        timber(u, 0.337, 0.315, w * 0.192, 0.342, 0.048, 0x835337)
        for (let s of [-1, 1]) box(u, 0.337, 0.343, 0.025, 0.236, 0.012, oak, [0, 0, s * 0.651])
        if (q === 0 || q === 3) {
          timber(u, 0.079, 0, 0.139, 0.158, 0.594)
          box(u, 0.581, 0.352, 0.053, 0.156, 0.015, iron)
          box(u, 0.633, 0.012, 0.053, 0.014, 0.622, iron)
          spike(u, 0.554, 0.363, 0.008, brass)
        }
      }
      box(0, 0.47, 0.338, 0.118, 0.167, 0.02, iron)
      spike(0, 0.478, 0.353, 0.026, brass)
      flask(-0.29, 0.63, 0.02, 0.96, 0x875035)
      flask(-0.125, 0.63, 0.145, 0.64, teal)
      ledger(0.218, 0.635, 0.062, 0.325, 0.245, 0x4d3027)
      bundle(0.245, 0.695, 0.051)
    })
    floorShade(x, z, w * 1.53, 1.35)
  }
  chest(2.262, -2.96, -0.052, 1.676)
  chest(-3.165, -0.792, PI / 2, 1.81)
  chest(3.198, 1.38, -PI / 2, 1.29)
  // Curtains, confined to one side of the opening, ochre braid at the hem.
  function hanging(x, y, z, w, h, angle, color) {
    const nx = 52,
      ny = 35
    {
      const g = new T.PlaneGeometry(1, 1, nx, ny)
      const attr = g.attributes.position
      const colors = []
      for (let i = 0; i < attr.count; i++) {
        const u = attr.getX(i),
          v = 0.5 - attr.getY(i)
        const a = (u + 0.5) * tau * 7.25 + sin(v * 4 + u) * 0.65
        const xsize = w * (0.89 + 0.23 * v - 0.31 * Math.exp(-105 * (v - 0.52) ** 2))
        const fx = u * xsize - 0.132 * sin(v * PI),
          fy = -h * v + 0.023 * sin(a) * v + 0.034 * v * cos(u * PI * 2)
        const fz = 0.057 * cos(a) + 0.014 * sin(2 * a + v) + 0.046 * cos(7 * v)
        attr.setXYZ(i, fx, fy, fz)
        const stripe = abs(u) > 0.43 || [1, 2, 6, 30, 31, 34].includes(floor(v * ny + 0.1))
        const pale = stripe ? (abs(u) > 0.43 ? 0xa56e37 : 0xc8924c) : color
        tint(pale, 0.83 + 0.122 * sin(a - 0.15) + 0.06 * R()).toArray(colors, 3 * i)
      }
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      g.computeVertexNormals()
      const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
      mesh.position.set(x, y, z)
      mesh.rotation.y = angle
      mesh.receiveShadow = true
      scene.add(mesh)
    }
    b.local(x, y, z, angle, () => {
      peg([-w * 0.62, 0, 0], [w * 0.62, 0, 0], 0.023, iron)
      for (const s of [-1, 1]) b.ball(s * w * 0.63, 0, 0, 0.081, 0.081, 0.081, brass)
      for (let j = 0; j < 3; j++)
        peg(
          [-0.42 * w - 0.132, -0.53 * h + j * 0.017, 0.12],
          [0.4 * w - 0.132, -0.49 * h + j * 0.017, 0.12],
          0.011,
          brass,
        )
    })
  }
  hanging(3.49, 2.892, -1.759, 0.822, 2.66, -PI / 2, 0x83362c)
  hanging(3.482, 2.892, 1.924, 0.666, 2.21, -PI / 2, 0x83362c)
  hanging(-2.928, 2.874, 3.733, 1.517, 2.7, PI, teal)
  // A wall-mounted stock of bolts and the chest under it.
  b.local(-3.606, 0, -0.49, PI / 2, () => {
    for (let j = 0; j < 2; j++) {
      const v = 1.258 + 0.448 * j
      mould(0, v, 0.135, 1.912, 0.31)
      for (let k = 0; k < 10; k++) {
        const r = 0.058 + R() * 0.032
        b.cyl(
          -0.813 + k * 0.18,
          v + 0.049 + r,
          0.176,
          r,
          r,
          0.305,
          pick([red, teal, brass, paper, 0x35434d, 0x764833]),
          16,
          [PI / 2, 0.02, 0],
        )
        b.cyl(-0.813 + k * 0.18, v + 0.049 + r, 0.333, r * 0.69, r * 0.69, 0.008, 0xbe986b, 16, [
          PI / 2,
          0,
          0,
        ])
        b.cyl(-0.813 + k * 0.18, v + 0.049 + r, 0.338, r * 0.294, r * 0.294, 0.004, 0x49301c, 8, [
          PI / 2,
          0,
          0,
        ])
      }
      for (let s of [-1, 1]) peg([s * 0.7, v - 0.29, 0.026], [s * 0.7, v, 0.267], 0.024, honey)
    }
    for (let k = 0; k < 6; k++)
      flask(-0.72 + k * 0.26, 1.763, 0.123, 0.59 + R() * 0.72, pick([teal, 0x804027, 0x8f622c]))
  })
  // Boarded door with straps and turn ring.
  b.local(0.97, 0, 3.861, PI, () => {
    for (let i = -4; i <= 4; i++)
      timber(i * 0.152, 1.096, 0.085, 0.147, 2.192, 0.106, tint(0x784631, 0.79 + 0.28 * R()))
    for (let s of [-1, 1]) {
      timber(s * 0.708, 1.152, 0.059, 0.127, 2.32, 0.195, wallDark)
      for (const y of [0.37, 1.843]) {
        box(0.423, y, 0.158, 0.551, 0.066, 0.046, iron)
        for (let k = 0; k < 5; k++) spike(0.21 + k * 0.103, y, 0.191, 0.011, brass)
      }
    }
    timber(0, 2.258, 0.097, 1.53, 0.156, 0.132, wallDark)
    box(-0.458, 0.98, 0.159, 0.12, 0.214, 0.046, iron)
    spike(-0.458, 1.026, 0.224, 0.024, brass)
    b.add(new T.TorusGeometry(0.057, 0.009, 5, 18), -0.459, 0.97, 0.234, 1, 1, 1, brass, null, 'metal')
  })
  b.finish(scene, mats)

  // A little hearth opposite the books for the view over the shoulder.
  const hearth = vec(2.736, 0.424, 3.342)
  b.local(hearth.x, 0, 3.801, PI, () => {
    const stone = 0xa78161
    box(0, 1.726, 0, 1.614, 3.446, 0.326, lime, null, 'wall', [0.625, 1.36])
    box(0, 0.546, 0.224, 1.281, 1.101, 0.244, 0x25181b)
    box(0, 0.054, 0.539, 1.767, 0.108, 0.942, 0x704736)
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 3; j++) {
        const q = 0.61 - j * 0.21 + 0.18
        const c = j === 0 ? 0xa16d4a : 0x5f4032
        b.box(
          (i - 3) * 0.24,
          0.127,
          q,
          0.235,
          0.041,
          0.206,
          tint(c, 0.81 + 0.31 * R()),
          null,
          'wall',
          [0.159, 0.26],
        )
      }
    for (let q = 0; q < 11; q++)
      for (let j = 0; j < 6; j++) {
        const s = (j - 2.5) * 0.22 + (q % 2) * 0.053
        b.box(
          s,
          0.174 + q * 0.084,
          0.337,
          0.214,
          0.078,
          0.063,
          tint(0x44231e, 0.61 + 0.48 * R() + 0.11 * q),
          null,
          'wall',
          [0.221, 0.15],
        )
      }
    for (let s of [-1, 1]) {
      box(s * 0.685, 0.615, 0.313, 0.25, 1.025, 0.546, stone, null, 'wall')
      box(s * 0.587, 0.526, 0.559, 0.105, 0.864, 0.104, 0x755741)
      for (let j = 0; j < 5; j++) {
        b.box(
          0.698 * s,
          0.253 + 0.183 * j,
          0.587,
          0.185,
          0.175,
          0.122,
          tint(stone, 0.81 + 0.29 * R()),
          null,
          'wall',
          [0.18, 0.294],
        )
      }
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 9
        b.box(
          s * (0.469 * cos(a) + 0.076),
          0.948 + 0.144 * sin(a),
          0.552,
          0.184,
          0.235,
          0.156,
          stone,
          [0, 0, -a * s],
          'wall',
        )
      }
      box(0.671 * s, 0.176, 0.577, 0.28, 0.158, 0.232, stone)
      box(0.673 * s, 0.958, 0.533, 0.254, 0.076, 0.232, honey)
      peg([s * 0.367, 0.14, 0.412], [s * 0.367, 0.14, 0.782], 0.035, iron)
      peg([s * 0.367, 0.139, 0.758], [s * 0.367, 0.41, 0.758], 0.024, iron)
      b.ball(s * 0.367, 0.424, 0.758, 0.064, 0.084, 0.064, brass)
    }
    box(0, 1.128, 0.389, 1.641, 0.163, 0.525, stone, null, 'wall')
    mould(0, 1.276, 0.369, 1.768, 0.688)
    for (let k = 0; k < 4; k++)
      peg(
        [-0.477, 0.194 + 0.028 * k, 0.44 + k * 0.063],
        [0.467, 0.214 + 0.093 * (k % 2), 0.482 + (k + 0.66) * 0.055],
        0.068,
        k % 2 ? 0x281711 : 0x331811,
        8,
        0.05,
      )
    for (let n = 0; n < 41; n++) {
      const x = (R() - 0.5) * 0.611,
        z = 0.459 + 0.173 * R()
      b.cyl(
        x,
        0.29 + 0.045 * R(),
        z,
        0.028,
        0.062,
        0.079,
        pick([0xde6333, 0xeb9737, 0x902a0c, 0x53220d, 0xfabc5b]),
        7,
        null,
        'glow',
      )
    }
    for (let i = 0; i < 3; i++)
      flask(0.304 + i * 0.155, 1.342, 0.542, 0.614 + R() * 0.32, pick([teal, 0x5a3826, 0x894421]))
    b.lathe(
      -0.502,
      1.342,
      0.433,
      [
        [0, 0.083],
        [0.014, 0.092],
        [0.071, 0.144],
        [0.129, 0.171],
        [0.139, 0.181],
        [0.14, 0.159],
        [0.124, 0.153],
        [0.026, 0.076],
      ],
      0x92644a,
    )
    for (let i = 0; i < 4; i++)
      b.ball(
        -0.506 + 0.069 * sin((i * PI) / 2),
        1.467,
        0.437 + 0.069 * cos((i * PI) / 2),
        0.138,
        0.133,
        0.129,
        pick([red, 0xb45123, 0xa57232]),
      )
    // A cast iron pot hangs just above the coals.
    b.lathe(
      -0.092,
      0.437,
      0.494,
      [
        [0, 0.074],
        [0.061, 0.141],
        [0.135, 0.149],
        [0.214, 0.114],
        [0.237, 0.118],
        [0.243, 0.134],
        [0.257, 0.134],
        [0.259, 0.116],
        [0.231, 0.103],
      ],
      0x282223,
    )
    for (let s of [-1, 1]) peg([s * 0.143 - 0.092, 0.611, 0.51], [-0.092, 0.837, 0.51], 0.01, iron)
    peg([-0.092, 0.819, 0.51], [-0.092, 1.113, 0.51], 0.015, iron)
  })
  b.finish(scene, mats)
  const embers = new T.PointLight(0xff8226, 0.51, 2.14, 1.95)
  embers.position.copy(hearth).add(vec(0, -0.035, -0.38))
  scene.add(embers)
  floorShade(2.714, 3.143, 2.649, 1.862, 0.72)
  // Broadside prints pinned between pieces of oak trim.
  const port = image(768, 512, (c, w, h) => {
    const line = (x, y, X, Y) => {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.stroke()
    }
    c.fillStyle = '#e3bc86'
    c.fillRect(0, 0, w, h)
    c.fillStyle = c.strokeStyle = '#5d3c29'
    for (let i of [15, 19, 24, 36]) c.strokeRect(i, i, w - i * 2, h - i * 2)
    for (let k = 0; k < 1100; k++) {
      const x = 37 + R() * 671,
        y = 332 + R() * 126
      line(x, y, x + 7 + R() * 23, y + R() * 2)
    }
    for (let j = 0; j < 2; j++)
      for (let x = 46; x < 713; ) {
        const y = 189 + 78 * j + floor(R() * 47),
          W = 21 + floor(R() * 26),
          H = j === 1 ? 338 - y : 298 - y
        if (R() > 0.853) {
          const Wt = W * 0.464
          c.fillRect(x, y - 66, Wt, 69)
          c.beginPath()
          c.moveTo(x - 4, y - 65)
          c.lineTo(x + Wt / 2, y - 120)
          c.lineTo(x + Wt + 4, y - 65)
          c.fill()
        }
        c.fillStyle = '#e4bf8a'
        c.fillRect(x, y, W, H)
        c.strokeRect(x, y, W, H)
        c.fillStyle = '#54321f'
        for (let k = 0; k < H / 22; k++)
          for (let u = 5; u < W - 4; u += 11) c.fillRect(x + u, y + 6 + 19 * k, 6, 9)
        c.beginPath()
        c.moveTo(x - 2, y)
        c.lineTo(x + W * 0.42, y - W)
        c.lineTo(x + W + 2, y)
        c.fill()
        x += W
      }
    for (let j = 0; j < 7; j++) {
      const x = 86 + 91 * j,
        y = 362 + R() * 75
      line(x - 31, y, x + 38, y)
      line(x, y, x, y - 72)
      c.beginPath()
      c.moveTo(x + 2, y - 18)
      c.lineTo(x + 29, y - 20)
      c.lineTo(x + 2, y - 63)
      c.fill()
    }
    c.font = '29px serif'
    c.textAlign = 'center'
    c.fillText('L O N D I N I V M', w * 0.5, 94)
    for (let i = 0; i < 36000; i++) {
      c.fillStyle = R() > 0.5 ? '#fff9d126' : '#5a231e27'
      c.fillRect(R() * w, R() * h, 1.4, 1.4)
    }
  })
  for (const [x, y, z, a] of [
    [2.776, 1.763, -3.45, 0],
    [-1.735, 1.766, 3.879, PI],
  ]) {
    const mounted = new T.Mesh(new T.PlaneGeometry(1.353, 0.905), new T.MeshLambertMaterial({ map: port }))
    mounted.position.set(x, y, z)
    mounted.rotation.y = a
    mounted.receiveShadow = true
    scene.add(mounted)
    b.local(x, y, z, a, () => {
      for (let s of [-1, 1]) {
        timber(0, s * 0.456, 0.004, 1.43, 0.043, 0.059, oak)
        for (let q of [-1, 1]) spike(q * 0.552, s * 0.46, 0.036, 0.013, iron)
      }
    })
  }
  b.finish(scene, mats)
  const glow = image(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff4dfeb')
    g.addColorStop(0.15, '#ffce898c')
    g.addColorStop(0.37, '#ffba6b61')
    g.addColorStop(1, '#ff893000')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const lamps = lanterns.map((p) => {
    const fire = new T.PointLight(0xff9842, 0.89, 2.45, 1.65)
    fire.position.copy(p)
    const flare = new T.Sprite(
      new T.SpriteMaterial({ map: glow, depthWrite: false, transparent: true, blending: T.AdditiveBlending }),
    )
    flare.position.copy(p)
    flare.scale.setScalar(0.68)
    scene.add(fire, flare)
    return { fire, flare }
  })
  const key = new T.DirectionalLight(0xffeed8, 2.52)
  const fill = new T.DirectionalLight(0xffd7b1, 1.07)
  const ambient = new T.HemisphereLight(0xebeaff, 0xc88f71, 1.18)
  const wax = new T.PointLight(0xffab62, 0, 3.35)
  wax.position.set(-0.762, 1.48, 0.972)
  fill.position.set(-2.7, 3.014, 4.3)
  key.position.set(9, 3.13, 2.45)
  key.target.position.set(0, 0.91, 0.152)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -2.9, right: 2.9, bottom: -2.1, top: 2.1, near: 0.5, far: 17 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.00017
  key.shadow.normalBias = 0.00325
  key.shadow.radius = 3
  key.shadow.intensity = 0.81
  scene.add(key, key.target, fill, ambient, wax)
  scene.fog = new T.Fog(0xaa8372, 2.7, 14)
  // Thin illuminated air nearest the light, graded to disappear behind the desk.
  const air = image(512, 256, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, w, 0)
    gradient.addColorStop(0, '#fff7ce00')
    gradient.addColorStop(0.44, '#ffe7b82d')
    gradient.addColorStop(0.81, '#fff3c9bb')
    gradient.addColorStop(1, '#fffce6ff')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = 'destination-in'
    const fade = c.createLinearGradient(0, 0, 0, h)
    for (const [v, a] of [
      [0, '00'],
      [0.04, '55'],
      [0.26, 'ff'],
      [0.61, '5c'],
      [1, '00'],
    ])
      fade.addColorStop(v, '#ffffff' + a)
    c.fillStyle = fade
    c.fillRect(0, 0, w, h)
  })
  const gleams = []
  for (let i = 0; i < 4; i++) {
    const plane = new T.PlaneGeometry(5.871, 1.85)
    const p = plane.attributes.position
    for (let j = 0; j < 4; j++) {
      const x = p.getX(j) - 2.9355
      p.setXYZ(j, x + 3.678, p.getY(j) + 1.76 + x * 0.246, (i - 1.5) * 0.82 + x * 0.252)
    }
    const light = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({
        map: air,
        color: 0xffefca,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    gleams.push(light)
    scene.add(light)
  }
  const motes = new T.BufferGeometry()
  const dust = new Float32Array(228 * 3)
  const grains = Array.from({ length: 228 }, () => [R() * 4.97 - 1.5, R() * 2.35, R() * 4.2 - 2.5, R() * tau])
  motes.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const particles = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xffe7ab,
      size: 0.0077,
      opacity: 0.44,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  particles.frustumCulled = false
  scene.add(particles)
  const looks = {
    day: [
      0xfff3d8, 3.23, 0xd9e7ff, 0xdfab8c, 1.21, 0xffdfc1, 1.014, 0.128, 0.49, 0x948171, 0xffffff, 0.069,
      0xffefce,
    ],
    gold: [
      0xffb666, 1.86, 0xc1bbd1, 0xa8664a, 1.087, 0xffc086, 0.763, 1.227, 1.18, 0x825235, 0xffbf87, 0.112,
      0xffbd72,
    ],
    moon: [
      0x96c2ff, 1.93, 0xc0cbff, 0x946a6a, 0.826, 0x9aa8cb, 0.39, 1.806, 1.329, 0x38344d, 0x54657c, 0.051,
      0xc8dafe,
    ],
  }
  let candle = 0.4,
    lamp = 0.62
  function lighting(mode) {
    const [sun, keyI, sky, ground, ambientI, front, fillI, deskI, wallI, mist, tone, glowI, ray] =
      looks[mode] || looks.day
    key.color.set(sun)
    key.intensity = keyI
    fill.color.set(front)
    fill.intensity = fillI
    ambient.color.set(sky)
    ambient.groundColor.set(ground)
    ambient.intensity = ambientI
    scene.fog.color.set(mist)
    river.material.color.set(tone)
    for (const q of gleams) {
      q.material.opacity = glowI
      q.material.color.set(ray)
    }
    candle = deskI
    lamp = wallI
  }
  function update(t) {
    const p = motes.attributes.position
    grains.forEach(([x, y, z, q], i) => {
      p.setXYZ(
        i,
        x + 0.073 * cos(t * 0.59 + q),
        0.1 + ((y + 2.35 + sin(q) + t * 0.018) % 2.35),
        z + 0.081 * sin(t * 0.44 + q),
      )
    })
    p.needsUpdate = true
    wax.intensity = candle * (1 + 0.04 * sin(11.27 * t) + 0.017 * cos(23.1 * t))
    embers.intensity = (0.362 + 0.377 * lamp) * (0.886 + 0.116 * sin(7.1 * t) + 0.087 * sin(8.43 * t + 0.73))
    lamps.forEach(({ fire, flare }, i) => {
      fire.intensity = lamp * (1 + 0.067 * sin(t * 9.4 + i) + 0.036 * cos(t * 16.1 - i))
      flare.material.opacity = 0.232 + 0.521 * fire.intensity
    })
  }
  lighting('day')
  update(0)
  return { update, lighting }
}
