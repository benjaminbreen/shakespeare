// What lies in an opened crate, made to be looked at from close by. Metres,
// life size. `pack(what, w, h)` fills a box of half width `w` and depth `h`
// whose floor is at the origin and whose front, where Will stands, is +z.
//
// It gives back { group, items, step }. `items` are the things that can be
// taken one at a time, each a group of its own. `step(t, call)` moves what
// is alive.
import * as T from 'three'
import { sweep, sheet, rings } from '../players/sculpt.js'
import { rng } from '../motion.js'
import { finish as F } from '../things/surfaces.js'
import { made, grown } from '../ideas/stages/props.js'
import { sheetOf, words, rule, type, script, Fell, ink } from '../ideas/stages/paper.js'
import { ball, rod, clamp, ease, lumps, mix } from '../creatures/small/kit.js'

const { sin, cos, PI, max, min, abs } = Math
const tau = PI * 2
const straws = [0xd9bd74, 0xc9a857, 0xb08c42, 0xe6cf90, 0xa88746]

// A bed of straw filling the box at height `y`, heaped a little at the sides.
function straw(b, w, y, r, n = 170, dip = 0.03) {
  b.kind = F.plain
  const lie = (x, z) => y + dip * max(abs(x), abs(z)) / w + 0.012 * sin(x * 31 + z * 17)
  sheet(b, 14, 14, (u, v) => {
    const x = (u * 2 - 1) * w, z = (v * 2 - 1) * w
    return [x, lie(x, z) - 0.012, z, 0.62 + 0.2 * sin(x * 90) * sin(z * 70)]
  }, 0xa98a48)
  for (let i = 0; i < n; i++) {
    const a = r() * tau, len = 0.07 + 0.13 * r()
    const x = (r() * 2 - 1) * (w - 0.03), z = (r() * 2 - 1) * (w - 0.03), up = 0.004 + 0.022 * r() * r()
    const at = (k, lift) => {
      const X = clamp(x + sin(a + k * 0.25) * len * k, -w + 0.006, w - 0.006), Z = clamp(z + cos(a + k * 0.25) * len * k, -w + 0.006, w - 0.006)
      return [X, lie(X, Z) + up * lift, Z, 0.0021]
    }
    sweep(b, [at(-0.5, 0.2), at(-0.1, 1), at(0.5, 0.3)], straws[(r() * 5) | 0], 3)
  }
}
const bed = (w, y, n, dip) => made((b) => straw(b, w, y, rng(1593 + n), n, dip))
const put = (o, x, y, z, rx = 0, ry = 0, rz = 0) => (o.position.set(x, y, z), o.rotation.set(rx, ry, rz, 'YXZ'), o)
const wrap = (...list) => {
  const g = new T.Group()
  g.add(...list)
  return g
}
// Copies of one thing share its geometry.
const again = (o) => o.clone()
const page = (material, w, h) => {
  const m = new T.Mesh(new T.PlaneGeometry(w, h).rotateX(-PI / 2), material)
  m.receiveShadow = true
  return m
}

// ---- Oranges -----------------------------------------------------------
const skins = [0xdd7d17, 0xd4700f, 0xe28a22, 0xcf6a12]
const orange = (i = 0) => made((b) => {
  b.kind = F.plain
  b.ball(0, 0, 0, 0.074, 0.068, 0.074, skins[i % 4], null, 18)
  b.cyl(0, 0.0325, 0, 0.0035, 0.005, 0.004, 0x5e6a2c, 6)
})
const bay = (b, x, y, z, a, tip) => b.local(x, y, z, a, () => {
  b.kind = F.plain
  sheet(b, 2, 6, (u, v) => {
    const wide = 0.013 * sin(PI * min(1, v * 0.97 + 0.02)) ** 0.8
    return [(u * 2 - 1) * wide, 0.004 * abs(u * 2 - 1) + tip * v * v, (v - 0.5) * 0.085, u === 0.5 ? 1.25 : 0.9]
  }, 0x4a6230)
})
function oranges(w, h) {
  const y = h * 0.62, r = rng(77), group = new T.Group(), items = []
  const kinds = [0, 1, 2, 3].map(orange), step = 0.083, n = max(3, Math.floor((w * 2 - 0.04) / step))
  const taking = [[n - 1, (n / 2) | 0], [n - 1, 1], [n - 2, n - 2], [n - 2, 0], [n - 1, n - 1], [n - 2, (n / 2) | 0]]
  group.add(bed(w, y, 90, 0.02))
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const one = again(kinds[(i * 3 + j * 5 + ((r() * 4) | 0)) % 4])
    put(one, (i - (n - 1) / 2) * step + 0.006 * sin(j * 3), y + 0.036 + 0.007 * sin(i * 5 + j * 3), (j - (n - 1) / 2) * step, 0.5 * r() - 0.2, r() * 6, 0.5 * r() - 0.2)
    group.add(one)
    const k = taking.findIndex(([a, c]) => a === j && c === i)
    if (k >= 0) items[k] = one
  }
  group.add(made((b) => {
    for (let i = 0; i < 16; i++) bay(b, (r() * 2 - 1) * (w - 0.06), y + 0.066 + 0.008 * r(), (r() * 2 - 1) * (w - 0.06), r() * tau, 0.012 * r())
  }))
  const bill = sheetOf('crate-bill', 0.19, 0.12, (c, W, H, q) => {
    words(c, 'Orenges of Civil', W / 2, H * 0.42, W * 0.12, { style: 'italic', colour: '#3a2618' })
    script(c, q, W * 0.12, H * 0.62, W * 0.5, 1, W * 0.045)
    words(c, 'iiij C', W * 0.78, H * 0.76, W * 0.1, { style: 'italic', colour: '#3a2618' })
  })
  group.add(put(page(bill, 0.19, 0.12), -0.055, y + 0.083, -0.05, 0.1, 0.16, -0.06))
  return { group, items }
}

// ---- Sugar -------------------------------------------------------------
const loaf = (licked) => made((b) => {
  b.kind = F.plain
  const tip = licked ? 0.021 : 0.011
  rings(b, 22, [[-0.13, 0], [-0.13, 0.054], [-0.122, 0.058], [0.02, 0.037], [0.11, tip + 0.004], [0.122, tip], [0.129, tip * 0.6], [0.131, 0]], 0xf3eee2)
  // Coarse blue-grey paper about the foot, tied with thread.
  b.kind = F.paper
  rings(b, 14, [[-0.1335, 0], [-0.1335, 0.057], [-0.124, 0.0615], [0.012, 0.0425], [0.026, 0.0425]], 0x5d6c80, ([x, y, z], a) => {
    const f = 1 + 0.02 * sin(a * 7) * (y > 0 ? 1.8 : 1)
    return [x * f, y + (y > 0.02 ? 0.008 * sin(a * 5) : 0), z * f, 0.92 + 0.14 * sin(a * 7)]
  })
  b.kind = F.twine
  sweep(b, Array.from({ length: 25 }, (_, i) => [0.05 * sin((i / 24) * tau), -0.045, 0.05 * cos((i / 24) * tau), 0.0017]), 0xcdb98c, 5)
})
function sugar(w, h) {
  const y = h * 0.6, group = wrap(bed(w, y, 170, 0.05))
  const plain = loaf(false)
  const lay = [[loaf(true), 0.05, 0.11, 1.42, 0.35], [again(plain), -0.13, 0.06, 1.46, -0.3], [again(plain), 0.13, -0.1, 1.44, 0.9], [again(plain), -0.09, -0.15, 1.45, -1.2]]
  const all = lay.map(([o, x, z, lean, turn]) => put(o, x * (w / 0.32), y + 0.052, z * (w / 0.32), lean, turn))
  group.add(...all)
  return { group, items: [all[1], all[2]] }
}

// ---- Looking-glasses -----------------------------------------------------
// The glass gives back a sky with a cloud in it.
function sky(cracked) {
  const m = sheetOf('crate-glass-' + cracked, 0.13, 0.13, (c, W, H) => {
    const half = (dx, dy) => {
      const g = c.createLinearGradient(0, dy, W * 0.3, H + dy)
      g.addColorStop(0, '#7e97a8')
      g.addColorStop(0.55, '#c3ced0')
      g.addColorStop(1, '#5d6a6d')
      c.fillStyle = g
      c.fillRect(0, 0, W, H)
      for (let i = 0; i < 9; i++) {
        const x = W * (0.2 + 0.075 * i) + dx, y = H * (0.42 + 0.05 * sin(i * 2)) + dy, s = W * (0.07 + 0.05 * sin(i * 1.3) ** 2)
        const q = c.createRadialGradient(x, y - s * 0.3, s * 0.1, x, y, s)
        q.addColorStop(0, 'rgba(246,244,236,.95)')
        q.addColorStop(1, 'rgba(236,234,226,0)')
        c.fillStyle = q
        c.fillRect(x - s, y - s, 2 * s, 2 * s)
      }
    }
    half(0, 0)
    if (!cracked) return
    // The lower half is a hand's turn off, so its cloud is in another place.
    const line = [[0, 0.62], [0.17, 0.57], [0.36, 0.61], [0.55, 0.47], [0.74, 0.43], [1, 0.31]]
    c.save()
    c.beginPath()
    line.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * W, y * H))
    c.lineTo(W, H)
    c.lineTo(0, H)
    c.clip()
    half(W * 0.2, H * 0.2)
    c.restore()
    const draw = (pts, wide, col) => {
      c.beginPath()
      pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * W, y * H))
      c.lineWidth = wide
      c.strokeStyle = col
      c.stroke()
    }
    draw(line, 9, '#20282a')
    draw(line.map(([x, y]) => [x, y - 0.008]), 3, '#f4f6f2')
    draw([[0.55, 0.47], [0.62, 0.7], [0.58, 0.95]], 5, '#2a3335')
    draw([[0.36, 0.61], [0.3, 0.42]], 4, '#2a3335')
  }, { across: 512 })
  m.shininess = 120
  m.specular.set(0x9aa4a4)
  return m
}
const glass = (cracked = false, dark = 0x2a1c14) => {
  const g = made((b) => {
    b.kind = F.oak
    sweep(b, Array.from({ length: 37 }, (_, i) => [0.071 * sin((i / 36) * tau), 0, 0.071 * cos((i / 36) * tau), 0.0105]), dark, 9)
    b.kind = F.chased
    sweep(b, Array.from({ length: 37 }, (_, i) => [0.0605 * sin((i / 36) * tau), 0.006, 0.0605 * cos((i / 36) * tau), 0.0032]), 0xc79a3e, 6)
    b.kind = F.oak
    b.cyl(0, -0.004, 0, 0.07, 0.07, 0.004, dark, 24)
    b.cyl(0, 0, 0.107, 0.0085, 0.007, 0.06, dark, 9, [PI / 2, 0, 0])
    b.ball(0, 0, 0.139, 0.021, 0.02, 0.018, dark)
  })
  const face = new T.Mesh(new T.CircleGeometry(0.061, 36).rotateX(-PI / 2), sky(cracked))
  face.position.y = 0.004
  g.add(face)
  return g
}
function glasses(w, h) {
  const y = h * 0.62, k = w / 0.32, group = wrap(bed(w, y, 210, 0.05))
  const all = [
    put(glass(true), -0.035 * k, y + 0.036, 0.075 * k, 0.24, -0.35, 0.03),
    put(glass(), 0.15 * k, y + 0.034, 0.02 * k, 0.2, 0.7, 0.1),
    put(glass(false, 0x5b2a1a), -0.17 * k, y + 0.036, -0.08 * k, 0.26, -1.1, 0.06),
    put(glass(false, 0x5b2a1a), 0.05 * k, y + 0.03, -0.15 * k, 0.3, 2.5, 0.05),
  ]
  group.add(...all)
  return { group, items: [all[1], all[2]] }
}

// ---- Spectacles ------------------------------------------------------------
let lens = null
const pair = () => {
  const g = made((b) => {
    b.kind = F.plain
    for (const d of [-1, 1]) sweep(b, Array.from({ length: 21 }, (_, i) => [d * 0.0245 + 0.0195 * sin((i / 20) * tau), 0.0195 * cos((i / 20) * tau), 0, 0.0025]), 0x3b2314, 6)
    sweep(b, Array.from({ length: 9 }, (_, i) => [0.0085 * (i / 4 - 1), 0.0105 + 0.0075 * sin((i / 8) * PI), 0, 0.0023]), 0x3b2314, 6)
  })
  lens ??= Object.assign(new T.MeshPhongMaterial({ color: 0xdfe8e4, transparent: true, opacity: 0.42, shininess: 140, specular: 0xffffff, side: T.DoubleSide, depthWrite: false }), { userData: { persistent: true } })
  for (const d of [-1, 1]) {
    const m = new T.Mesh(new T.CircleGeometry(0.018, 20), lens)
    m.position.x = d * 0.0245
    g.add(m)
  }
  return g
}
function spectacles(w, h) {
  const y = h * 0.66, one = pair(), group = wrap(bed(w, y - 0.03, 110, 0.03)), items = []
  // Slotted in rows between rolls of paper, all looking up.
  const rows = 5, gap = (w * 1.86) / rows, across = max(3, Math.floor((w * 1.9) / 0.112))
  group.add(made((b) => {
    b.kind = F.paper
    for (let j = 0; j <= rows; j++) b.cyl(0, y - 0.004, (j - rows / 2) * gap, 0.02, 0.02, w * 1.94, j % 2 ? 0xc9b88f : 0xd6c7a1, 12, [0, 0, PI / 2])
  }))
  for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) {
    const o = put(again(one), (i - (across - 1) / 2) * 0.112 + 0.004 * sin(j * 4 + i), y + 0.02, (j - (rows - 1) / 2) * gap - 0.004, -0.92 + 0.06 * sin(i * 3 + j), 0.05 * sin(i * 5 + j * 2), 0)
    group.add(o)
    if (j === rows - 1 && items.length < 3) items.push(o)
  }
  return { group, items }
}

// ---- Tennis balls ------------------------------------------------------------
const tennisBall = (split) => made((b) => {
  b.kind = F.hide
  b.ball(0, 0, 0, 0.063, 0.063, 0.063, 0xe6dcc6, null, 18)
  b.kind = F.twine
  for (const turn of [0, PI / 2]) b.local(0, 0, 0, turn, () => sweep(b, Array.from({ length: 29 }, (_, i) => [0.0314 * sin((i / 28) * tau), 0.0314 * cos((i / 28) * tau), 0, 0.0009]), 0x9a8a6c, 4))
  if (!split) return
  b.kind = F.plain
  b.oval(0.002, 0.026, 0.0145, 0.03, 0.011, 0.012, 0x30180c, [0.5, 0, 0.1])
  const r = rng(9)
  for (let i = 0; i < 46; i++) {
    const x = (r() - 0.5) * 0.024, a = (r() - 0.5) * 2.2, l = 0.012 + 0.014 * r()
    sweep(b, [[x, 0.026, 0.0145, 0.0006], [x + sin(a) * l * 0.5, 0.026 + l * 0.8, 0.017 + 0.006 * r(), 0.0005], [x + sin(a) * l, 0.03 + l * 0.75, 0.021 + 0.012 * r(), 0.0003]], [0xa8481a, 0xc05c22, 0x8a3a14][i % 3], 3)
  }
})
function tennis(w, h) {
  const y = h * 0.64, one = tennisBall(), group = wrap(bed(w, y - 0.01, 70, 0.02)), items = []
  const step = 0.068, n = max(4, Math.floor((w * 2 - 0.03) / step)), mid = n >> 1
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const split = j === mid + 1 && i === mid - 1
    const o = put(split ? tennisBall(true) : again(one), (i - (n - 1) / 2) * step, y + 0.033 + 0.003 * sin(i * 7 + j), (j - (n - 1) / 2) * step, split ? 0.12 : i * 2.1, split ? 0.1 : i + j * 1.7, split ? 0 : j)
    group.add(o)
    if (!split && j === n - 1 && i % 2 === 0 && items.length < 5) items.push(o)
    if (!split && j === n - 2 && i === 0) items.push(o)
  }
  return { group, items }
}

// ---- Dolls ---------------------------------------------------------------
const doll = (hair = 0x2b1a10) => made((b) => {
  const flesh = 0xd9ab7c
  b.kind = F.plain
  // A turned body: head, neck, breast, waist and a bell for hips.
  rings(b, 18, [[-0.03, 0], [-0.03, 0.021], [-0.012, 0.025], [0.008, 0.017], [0.028, 0.013], [0.052, 0.02], [0.066, 0.018], [0.074, 0.007], [0.08, 0.0065]], flesh)
  b.ball(0, 0.098, 0, 0.038, 0.044, 0.038, flesh, null, 16)
  b.ball(0, 0.104, -0.0035, 0.0405, 0.041, 0.0385, hair, null, 14)
  b.ball(0, 0.123, -0.009, 0.018, 0.013, 0.018, hair, null, 10)
  // A painted face.
  for (const d of [-1, 1]) {
    b.oval(d * 0.0068, 0.1, 0.0172, 0.0052, 0.0036, 0.002, 0x17110d)
    b.oval(d * 0.0068, 0.1055, 0.0168, 0.0075, 0.0011, 0.002, hair, [0, 0, d * -0.16])
    b.oval(d * 0.0098, 0.0925, 0.0157, 0.0068, 0.0055, 0.002, 0xce6a52)
  }
  b.oval(0, 0.0955, 0.0192, 0.0032, 0.007, 0.004, 0xcf9d70)
  sweep(b, [[-0.0058, 0.0885, 0.0165, 0.0008], [-0.0028, 0.0868, 0.0181, 0.0011], [0.0028, 0.0868, 0.0181, 0.0011], [0.0058, 0.0885, 0.0165, 0.0008]], 0xa42a24, 5)
  // Pegged arms and legs.
  for (const d of [-1, 1]) {
    b.ball(d * 0.022, 0.06, 0, 0.011, 0.011, 0.011, flesh)
    b.rod([d * 0.024, 0.058, 0], [d * 0.031, 0.022, 0.004], 0.0036, flesh, 8)
    b.rod([d * 0.031, 0.02, 0.004], [d * 0.029, -0.014, 0.01], 0.0031, flesh, 8)
    b.oval(d * 0.029, -0.018, 0.011, 0.007, 0.011, 0.005, flesh)
    b.rod([d * 0.011, -0.03, 0], [d * 0.011, -0.068, 0], 0.0053, flesh, 8)
    b.rod([d * 0.011, -0.071, 0], [d * 0.011, -0.108, 0], 0.0044, flesh, 8)
    b.oval(d * 0.011, -0.111, 0.005, 0.009, 0.008, 0.02, 0x7a2218)
  }
})
function dolls(w, h) {
  const y = h * 0.6, group = wrap(bed(w, y, 200, 0.05)), items = []
  const heads = [doll(0x2b1a10), doll(0x8a5a22), doll(0x4a2412)], n = 6, gap = (w * 1.75) / n
  for (let i = 0; i < n; i++) {
    const o = again(heads[i % 3]), up = i % 2 ? -1 : 1
    // Laid on their backs, head to foot.
    o.rotation.order = 'YXZ'
    o.rotation.set(-PI / 2 + 0.06, up > 0 ? 0 : PI, 0)
    o.position.set((i - (n - 1) / 2) * gap, y + 0.03, up * 0.012)
    o.scale.setScalar(min(1.35, gap / 0.066))
    group.add(o)
    if (i === 1 || i === 4) items.push(o)
  }
  return { group, items }
}

// ---- Unsewn sheets of his own book -------------------------------------------
const leaf = [0.142, 0.192]
const title = () => sheetOf('crate-venus', ...leaf, (c, W, H) => {
  words(c, 'VENVS', W / 2, H * 0.14, W * 0.15)
  words(c, 'AND ADONIS', W / 2, H * 0.235, W * 0.115)
  words(c, 'Vilia miretur vulgus: mihi flauus Apollo', W / 2, H * 0.305, W * 0.043, { style: 'italic' })
  words(c, 'Pocula Castalia plena ministret aqua.', W / 2, H * 0.345, W * 0.043, { style: 'italic' })
  // The printer's anchor.
  c.strokeStyle = c.fillStyle = ink
  c.lineWidth = W * 0.012
  c.beginPath()
  c.ellipse(W / 2, H * 0.55, W * 0.15, H * 0.13, 0, 0, tau)
  c.stroke()
  c.lineWidth = W * 0.02
  c.beginPath()
  c.moveTo(W / 2, H * 0.46)
  c.lineTo(W / 2, H * 0.635)
  c.moveTo(W * 0.445, H * 0.495)
  c.lineTo(W * 0.555, H * 0.495)
  c.stroke()
  c.beginPath()
  c.arc(W / 2, H * 0.575, W * 0.085, 0.25, PI - 0.25)
  c.stroke()
  words(c, 'LONDON', W / 2, H * 0.755, W * 0.075)
  words(c, 'Imprinted by Richard Field, and are to be sold at', W / 2, H * 0.805, W * 0.041)
  words(c, 'the signe of the white Greyhound in', W / 2, H * 0.842, W * 0.041)
  words(c, 'Paules Church-yard.', W / 2, H * 0.879, W * 0.041)
  words(c, '1593.', W / 2, H * 0.925, W * 0.05)
})
const text = () => sheetOf('crate-verse', ...leaf, (c, W, H, r) => {
  words(c, 'VENVS AND ADONIS.', W / 2, H * 0.08, W * 0.06)
  rule(c, W * 0.12, H * 0.1, W * 0.76, 2)
  for (let i = 0; i < 4; i++) type(c, r, W * 0.14, H * (0.16 + i * 0.205), W * 0.72, 6, H * 0.021, { verse: true })
})
const stack = (b, x, y, z, turn, tall, tone = 0xe9dfc4) => b.local(x, y, z, turn, () => {
  b.kind = F.pages
  for (let i = 0; i < 6; i++) b.box(0.0012 * sin(i * 3), tall * (i + 0.5) / 6, 0.0012 * cos(i * 5), leaf[0], tall / 6 - 0.0008, leaf[1], i % 2 ? tone : 0xdccfae)
  b.kind = F.twine
  for (const k of [-0.055, 0.055]) {
    b.box(0, tall / 2, k, leaf[0] + 0.003, tall + 0.003, 0.0026, 0xb59c66)
  }
  b.box(0, tall / 2, 0, 0.0026, tall + 0.003, leaf[1] + 0.003, 0xb59c66)
})
const quire = () => {
  const g = made((b) => {
    b.kind = F.pages
    b.box(0, 0, 0, leaf[0], 0.006, leaf[1], 0xe9dfc4)
  })
  g.add(put(page(title(), ...leaf), 0, 0.0036, 0))
  return g
}
function sheets(w, h) {
  const y = h * 0.5, k = w / 0.32, group = new T.Group()
  const lay = [[-0.155, -0.1, 0.02, 0.12], [0, -0.1, -0.03, 0.135], [0.155, -0.1, 0.03, 0.11], [-0.155, 0.11, -0.02, 0.125], [0, 0.11, 0.02, 0.13], [0.155, 0.11, 0.05, 0.12]]
  group.add(made((b) => {
    b.kind = F.paper
    b.box(0, y - 0.01, 0, w * 1.98, 0.012, w * 1.98, 0x8d8468)
    for (const [x, z, a, t] of lay) stack(b, x * k, y, z * k, a, t)
  }))
  const items = []
  for (const [i, [x, z, a, t]] of lay.entries()) {
    const front = i === 4 || i === 3 || i === 2 || i === 0
    group.add(put(page(front ? title() : text(), ...leaf), x * k, y + t + 0.0022, z * k, 0, a))
    if (i === 4 || i === 3 || i === 2) {
      const q = put(quire(), x * k, y + t + 0.006, z * k, 0, a + 0.05 * (i - 3))
      group.add(q)
      items.push(q)
    }
  }
  return { group, items }
}

// ---- A lion for the stage ------------------------------------------------------
// A head of canvas on wicker with a wool mane. The player looks out through
// the hole in its neck.
export function lionHead() {
  const r = rng(41)
  return made((b) => {
    const hide = 0xb58443
    b.kind = F.linen
    b.ball(0, 0.02, 0, 0.21, 0.2, 0.2, hide, null, 20)
    // Brows, muzzle and cheeks.
    for (const d of [-1, 1]) {
      b.ball(d * 0.043, 0.066, 0.072, 0.066, 0.034, 0.05, 0xc2914d, [0, 0, d * 0.25], 12)
      b.ball(d * 0.034, -0.012, 0.103, 0.066, 0.055, 0.06, 0xd9b67c, null, 14)
      b.ball(d * 0.088, 0.108, -0.004, 0.056, 0.058, 0.028, hide, [0, 0, -d * 0.4], 12)
      b.ball(d * 0.088, 0.106, 0.009, 0.032, 0.036, 0.014, 0x8a4a34, [0, 0, -d * 0.4], 10)
    }
    b.ball(0, 0.03, 0.1, 0.05, 0.075, 0.06, 0xc2914d, null, 12)
    b.kind = F.plain
    b.ball(0, 0.022, 0.13, 0.042, 0.026, 0.024, 0x241512, null, 12)
    // Painted eyes, a good deal too large.
    for (const d of [-1, 1]) {
      b.ball(d * 0.043, 0.05, 0.085, 0.044, 0.034, 0.02, 0x20120c, [0, d * 0.3, d * 0.2], 12)
      b.ball(d * 0.043, 0.05, 0.0885, 0.036, 0.026, 0.018, 0xf0e2b8, [0, d * 0.3, d * 0.2], 12)
      b.ball(d * 0.04, 0.05, 0.097, 0.013, 0.015, 0.006, 0x150d0a, null, 10)
    }
    // The mouth, with teeth cut from board.
    b.ball(0, -0.046, 0.082, 0.082, 0.05, 0.06, 0x6e1a16, null, 14)
    for (let i = -3; i <= 3; i++) {
      if (i) b.cyl(i * 0.0105, -0.034, 0.107 - 0.0016 * i * i, 0.0047, 0.0008, abs(i) === 2 ? 0.021 : 0.012, 0xf1e8cf, 6)
      if (i) b.cyl(i * 0.0098, -0.06, 0.1 - 0.0016 * i * i, 0.0008, 0.0044, abs(i) === 2 ? 0.017 : 0.01, 0xf1e8cf, 6)
    }
    b.kind = F.linen
    b.ball(0, -0.077, 0.068, 0.088, 0.026, 0.07, 0xd9b67c, null, 12)
    // The mane: combed wool in locks, thicker below.
    b.kind = F.plain
    const wool = [0x7a4518, 0x935a22, 0x5d3210, 0xa86a2c]
    for (let i = 0; i < 210; i++) {
      const ring = i % 3, a = (i / 210) * tau * 3 + r() * 0.14, out = 0.096 + 0.012 * ring, z = 0.035 - 0.045 * ring + 0.02 * r()
      const x = sin(a), y = cos(a), l = (0.07 + 0.05 * r()) * (y < 0 ? 1.45 : 1)
      if (y < -0.6 && ring < 2 && abs(x) < 0.52) continue
      sweep(b, [[x * out, 0.02 + y * out, z, 0.007], [x * (out + l * 0.55), 0.02 + y * (out + l * 0.5), z - 0.012, 0.0085], [x * (out + l) + 0.02 * (r() - 0.5), 0.02 + y * (out + l * 0.85) - 0.026, z - 0.045, 0.0015]], wool[(r() * 4) | 0], 5)
    }
    // The neck, and the hole in it with its hem.
    b.kind = F.linen
    rings(b, 20, [[-0.25, 0.115, 0.085], [-0.16, 0.098, 0.082, 0, 0.006], [-0.085, 0.082, 0.08, 0, 0.004]], hide, ([x, y, z], a) => [x * (1 + 0.05 * sin(a * 6)), y, z, 0.86 + 0.16 * sin(a * 6 + 1)])
    b.kind = F.plain
    b.ball(0, -0.158, 0.076, 0.108, 0.082, 0.034, 0x080504, null, 18)
    b.kind = F.linen
    sweep(b, Array.from({ length: 31 }, (_, i) => [0.055 * sin((i / 30) * tau), -0.158 + 0.042 * cos((i / 30) * tau), 0.086 - 0.012 * abs(sin((i / 30) * tau)), 0.0045]), 0xd6b076, 6)
    b.kind = F.twine
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * tau
      sweep(b, [[0.051 * sin(a), -0.158 + 0.038 * cos(a), 0.092, 0.0008], [0.063 * sin(a + 0.06), -0.158 + 0.05 * cos(a + 0.06), 0.087, 0.0008]], 0x4a2a14, 4)
    }
  })
}
function lion(w, h) {
  const y = h * 0.52, group = new T.Group()
  // The skin, folded under it.
  group.add(made((b) => {
    b.kind = F.linen
    for (let j = 0; j < 4; j++) sheet(b, 16, 10, (u, v) => {
      const x = (u * 2 - 1) * (w - 0.012 - j * 0.02), z = (v * 2 - 1) * (w - 0.012 - j * 0.014)
      return [x, y - 0.06 + j * 0.02 + 0.013 * sin(x * 24 + j * 2) * sin(z * 19 + j) + 0.02 * max(0, abs(x) / w - 0.6), z, 0.86 + 0.18 * sin(x * 24 + j * 2)]
    }, [0x9c6f38, 0xb58443, 0xa67739, 0xb98a49][j])
    // Its tail, with a tuft.
    b.kind = F.linen
    const tail = Array.from({ length: 14 }, (_, i) => [w * 0.72 * cos(0.3 + i * 0.13), y + 0.022, -w * 0.1 + w * 0.72 * sin(0.3 + i * 0.13) * (i / 13), 0.0095])
    sweep(b, tail, 0xb58443, 7)
    b.ball(tail[13][0], y + 0.028, tail[13][2], 0.05, 0.035, 0.05, 0x5d3210)
  }))
  const head = lionHead()
  head.scale.setScalar(min(1.12, w / 0.27))
  put(head, 0, y + 0.115, -0.045, -0.98, 0.12, 0.05)
  group.add(head)
  return { group, items: [], head }
}

// ---- Playing cards ------------------------------------------------------------
const size = [0.057, 0.088]
const red = '#a62c22', blue = '#27477a', yellow = '#d9a63a'
function pip(c, x, y, s) {
  c.fillStyle = red
  c.beginPath()
  c.moveTo(x, y + s)
  c.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.1, x, y - s * 0.35)
  c.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s)
  c.fill()
}
// The knave of hearts as the Rouen cutters drew him: whole length, looking
// to one side, with a flat cap and a feather.
const knave = () => sheetOf('crate-knave', ...size, (c, W, H) => {
  const line = (pts, fill, close = true) => {
    c.beginPath()
    pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * W, y * H))
    if (close) c.closePath()
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    c.lineWidth = W * 0.011
    c.strokeStyle = ink
    c.lineJoin = 'round'
    c.stroke()
  }
  c.lineWidth = W * 0.01
  c.strokeStyle = ink
  c.strokeRect(W * 0.06, H * 0.04, W * 0.88, H * 0.92)
  // Hose and shoes.
  line([[0.4, 0.62], [0.5, 0.62], [0.47, 0.88], [0.38, 0.88]], red)
  line([[0.52, 0.62], [0.62, 0.62], [0.68, 0.88], [0.59, 0.88]], blue)
  line([[0.38, 0.88], [0.47, 0.88], [0.46, 0.93], [0.25, 0.93]], ink)
  line([[0.59, 0.88], [0.68, 0.88], [0.8, 0.93], [0.6, 0.93]], ink)
  // Coat in stripes, with full skirts.
  line([[0.34, 0.34], [0.66, 0.34], [0.72, 0.5], [0.76, 0.68], [0.26, 0.68], [0.3, 0.5]], yellow)
  for (let i = 0; i < 5; i++) line([[0.36 + i * 0.065, 0.34], [0.395 + i * 0.065, 0.34], [0.36 + i * 0.1, 0.68], [0.3 + i * 0.1, 0.68]], i % 2 ? blue : red)
  line([[0.29, 0.5], [0.72, 0.5], [0.72, 0.53], [0.29, 0.53]], ink)
  // One hand on his hip, and a halberd in the other.
  line([[0.35, 0.35], [0.2, 0.44], [0.3, 0.52], [0.33, 0.47], [0.28, 0.44], [0.38, 0.41]], red)
  line([[0.65, 0.35], [0.8, 0.44], [0.82, 0.5], [0.77, 0.5], [0.62, 0.42]], blue)
  line([[0.79, 0.14], [0.81, 0.14], [0.81, 0.92], [0.79, 0.92]], yellow)
  line([[0.8, 0.07], [0.83, 0.15], [0.9, 0.17], [0.86, 0.23], [0.8, 0.21], [0.75, 0.24], [0.77, 0.15]], '#cfd2cc')
  // The face, in three quarters.
  line([[0.42, 0.17], [0.58, 0.17], [0.59, 0.27], [0.53, 0.32], [0.45, 0.315], [0.415, 0.25], [0.395, 0.235]], '#f1e2c6')
  line([[0.58, 0.17], [0.66, 0.2], [0.67, 0.31], [0.59, 0.31]], yellow)
  line([[0.44, 0.215], [0.475, 0.212]], null, false)
  line([[0.51, 0.212], [0.555, 0.215]], null, false)
  c.fillStyle = ink
  for (const x of [0.452, 0.525]) c.fillRect(x * W, H * 0.222, W * 0.018, H * 0.012)
  line([[0.44, 0.283], [0.5, 0.287]], null, false)
  line([[0.34, 0.16], [0.68, 0.16], [0.64, 0.105], [0.42, 0.09]], red)
  line([[0.6, 0.11], [0.74, 0.055], [0.83, 0.09], [0.72, 0.1], [0.66, 0.14]], blue)
  words(c, 'Hector', W * 0.17, H * 0.12, W * 0.08, { style: 'italic' })
  pip(c, W * 0.19, H * 0.22, W * 0.085)
}, { tone: '#f1e7cd', across: 700 })
const card = (b, x, y, z, a, tone = 0xefe5cc) => b.box(x, y, z, size[0], 0.0007, size[1], tone, [0, a, 0])
const pack = () => made((b) => {
  b.kind = F.paper
  b.box(0, 0, 0, size[0] + 0.004, 0.02, size[1] + 0.004, 0xcabb95)
  b.box(0, 0.0102, 0.012, size[0] + 0.003, 0.0008, size[1] * 0.62, 0xd8caa6)
  b.kind = F.hide
  b.cyl(0, 0.0112, -0.014, 0.0085, 0.009, 0.0025, 0x9a231a, 12)
  b.kind = F.twine
  b.box(0, 0, 0, size[0] + 0.0062, 0.0216, 0.0016, 0x6a4a2a)
  b.box(0, 0, 0, 0.0016, 0.0216, size[1] + 0.0062, 0x6a4a2a)
})
function cards(w, h) {
  const y = h * 0.62, one = pack(), group = new T.Group(), items = [], dx = 0.066, dz = 0.097
  const nx = Math.floor((w * 1.96) / dx), nz = Math.floor((w * 1.96) / dz)
  group.add(made((b) => {
    b.kind = F.paper
    b.box(0, y - 0.012, 0, w * 1.98, 0.004, w * 1.98, 0x7d7050)
  }))
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const o = put(again(one), (i - (nx - 1) / 2) * dx, y, (j - (nz - 1) / 2) * dz, 0, 0.015 * sin(i * 7 + j * 3))
    group.add(o)
    if (j === nz - 1 && i % 2 === 0 && items.length < 3) items.push(o)
  }
  // The one that has come open, spread on top of the rest.
  const at = [0.01, y + 0.0115, -0.012]
  group.add(made((b) => {
    b.kind = F.paper
    for (let i = 0; i < 9; i++) card(b, at[0] + 0.045 - i * 0.0095, at[1] + i * 0.0009, at[2] + 0.012 - 0.004 * i + 0.0009 * i * i, -0.52 + i * 0.075, i % 2 ? 0xefe5cc : 0xe6dabb)
  }))
  group.add(put(page(knave(), ...size), at[0] - 0.012, at[1] + 0.0108, at[2] + 0.022, 0, 0.14))
  return { group, items }
}

// ---- Kittens ------------------------------------------------------------------
const coats = [
  (u, v, p) => mix(0x6b5a44, 0x2c241b, clamp(0.5 + 0.9 * sin(p[2] * 210 + 1.5 * sin(p[0] * 60)))),
  () => 0x1d1917,
  (u, v, p) => mix(0xb06a2c, 0xd89a55, clamp(0.5 + 0.8 * sin(p[2] * 190))),
  (u, v, p) => (lumps(p[0] * 22 + 3, p[1] * 22, p[2] * 22) > 0.52 ? mix(0xe6dccb, 0xd8ccb8, u) : mix(0x6b5a44, 0x3c3126, v)),
]
function headOf(k, coat, awake) {
  ball(k, [0, 0, 0], [0.0225, 0.0195, 0.0205], 20, 14, coat, { nap: 'fur' })
  ball(k, [0, -0.0062, 0.0165], [0.0098, 0.0072, 0.0082], 14, 10, 0xe0d2ba, { nap: 'fur' })
  ball(k, [0, -0.0022, 0.0246], [0.0027, 0.0019, 0.0017], 8, 6, 0xb8675c, { nap: 'horn' })
  for (const d of [-1, 1]) {
    // Ears: a short cone each, pink inside.
    rod(k, [[d * 0.0135, 0.0125, -0.001], [d * 0.0168, 0.0215, 0.0002], [d * 0.0192, 0.0295, 0.0002]], [0.0088, 0.0056, 0.0008], 8, 8, coat, { nap: 'fur' })
    rod(k, [[d * 0.0132, 0.0132, 0.0042], [d * 0.0162, 0.0205, 0.0044], [d * 0.0184, 0.0265, 0.0026]], [0.0052, 0.0033, 0.0006], 6, 6, 0xc98d7c, { nap: 'horn' })
    if (awake) {
      ball(k, [d * 0.0088, 0.0028, 0.0176], [0.0051, 0.0052, 0.0032], 12, 10, 0x5d83a0, { nap: 'eye' })
      ball(k, [d * 0.009, 0.0028, 0.02], [0.0016, 0.0041, 0.0011], 8, 8, 0x0c0b0b, { nap: 'eye' })
    } else rod(k, [[d * 0.0045, 0.0012, 0.0196], [d * 0.0088, -0.0005, 0.0194], [d * 0.0132, 0.002, 0.0168]], 0.0007, 5, 6, 0x17110d, { nap: 'horn' })
    for (let i = 0; i < 3; i++) rod(k, [[d * 0.007, -0.006 + i * 0.0018, 0.022], [d * 0.03, -0.009 + i * 0.006, 0.018]], [0.0002, 0.0001], 3, 3, 0xf3eee2, { nap: 'horn' })
  }
}
function sleeper(i) {
  const coat = coats[i], g = new T.Group()
  const body = grown((k) => {
    ball(k, [0, 0.026, 0], [0.036, 0.028, 0.055], 26, 18, coat, { nap: 'fur' })
    ball(k, [0.012, 0.022, -0.03], [0.03, 0.024, 0.03], 18, 14, coat, { nap: 'fur' })
    rod(k, [[0.014, 0.014, -0.055], [0.042, 0.011, -0.046], [0.05, 0.01, -0.012], [0.042, 0.01, 0.022]], [0.0075, 0.007, 0.0062, 0.0035], 8, 14, coat, { nap: 'fur' })
    for (const d of [-1, 1]) rod(k, [[d * 0.016, 0.014, 0.034], [d * 0.013, 0.007, 0.055], [d * 0.01, 0.006, 0.066]], [0.0085, 0.0066, 0.0058], 8, 8, coat, { nap: 'fur' })
  })
  const head = grown((k) => headOf(k, coat, false))
  head.position.set(0.016, 0.022, 0.054)
  head.rotation.set(0.32, 0.5, 0.3)
  g.add(body, head)
  g.body = body
  return g
}
function caller() {
  const coat = coats[3], g = new T.Group(), neck = new T.Group()
  g.add(grown((k) => {
    ball(k, [0, 0.035, -0.012], [0.03, 0.034, 0.037], 24, 18, coat, { nap: 'fur' })
    ball(k, [0, 0.05, 0.011], [0.0225, 0.03, 0.022], 18, 14, coat, { nap: 'fur' })
    for (const d of [-1, 1]) {
      rod(k, [[d * 0.011, 0.042, 0.021], [d * 0.0125, 0.02, 0.028], [d * 0.0125, 0.006, 0.031], [d * 0.0125, 0.0045, 0.039]], [0.0095, 0.0072, 0.0066, 0.0058], 8, 12, coat, { nap: 'fur' })
      ball(k, [d * 0.024, 0.017, 0.002], [0.0135, 0.0165, 0.022], 14, 10, coat, { nap: 'fur' })
    }
    rod(k, [[0.01, 0.012, -0.042], [0.036, 0.009, -0.034], [0.046, 0.008, -0.006], [0.036, 0.008, 0.018]], [0.007, 0.0065, 0.0055, 0.003], 8, 12, coat, { nap: 'fur' })
  }))
  neck.position.set(0, 0.078, 0.02)
  neck.add(grown((k) => headOf(k, coat, true)))
  // The mouth opens as he calls.
  const mouth = grown((k) => {
    ball(k, [0, 0, 0], [0.0058, 0.0068, 0.0052], 12, 10, 0x8e2f33, { nap: 'horn' })
    ball(k, [0, -0.0062, 0.0004], [0.0056, 0.0028, 0.0056], 10, 8, 0xe0d2ba, { nap: 'fur' })
  })
  mouth.position.set(0, -0.0115, 0.0196)
  neck.add(mouth)
  g.add(neck)
  Object.assign(g, { neck, mouth })
  return g
}
function kittens(w, h) {
  const y = h * 0.52, k = w / 0.32, group = wrap(bed(w, y, 260, 0.09))
  const asleep = [0, 1, 2].map(sleeper), up = caller(), size = 1.5
  put(asleep[0], -0.075 * k, y + 0.004, -0.045 * k, 0, 0.9)
  put(asleep[1], 0.0 * k, y + 0.006, -0.1 * k, 0, -0.5)
  put(asleep[2], 0.095 * k, y + 0.004, -0.045 * k, 0, 3.6)
  put(up, 0.005 * k, y + 0.004, 0.07 * k, 0, 0.12)
  for (const q of [...asleep, up]) q.scale.setScalar(size)
  group.add(...asleep, up)
  let was = 0
  return {
    group, items: [],
    // `call` sounds when he mews. He does so more when he is looked at.
    step(t, call) {
      for (const [i, q] of asleep.entries()) q.body.scale.y = 1 + 0.035 * sin(t * (2.3 + 0.3 * i) + i * 2)
      const beat = t % 3.1, open = ease(0, 0.1, beat) * (1 - ease(0.42, 0.62, beat))
      up.neck.rotation.set(-0.34 - 0.2 * open, 0.35 * sin(t * 0.7), 0.1 * sin(t * 0.43))
      up.mouth.scale.set(1, 0.18 + 0.95 * open, 0.7 + 0.4 * open)
      if (beat < was) call?.()
      was = beat
    },
  }
}

const packers = { oranges, sugar, glasses, spectacles, tennis, dolls, sheets, lion, cards, kittens, straw: (w, h) => ({ group: bed(w, h * 0.3, 330, 0.12), items: [] }) }
export function packed(what, w, h) {
  const made = packers[what](w, h)
  made.group.traverse((o) => {
    if (o.isMesh) o.receiveShadow = true
  })
  return made
}
// Take it all away again. The kept sheets and shared materials stay.
export function unpack(group) {
  group.removeFromParent()
  group.traverse((o) => o.geometry?.dispose())
}
