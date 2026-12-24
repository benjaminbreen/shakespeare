// Interpretive timber lodging. Metres from the centre of the south door.
// Nothing in this elevation or its furnishings is a surviving house plan.
import * as T from 'three'
import { Frame, mul, texture, timber } from '../places/craft.js'
import { hornPanes } from '../places/wicks.js'
import { rng } from '../motion.js'
import { mark } from '../things/labels.js'
import { plants, wares } from '../things/catalogue.js'
import { chamber } from './lodging-room.js'

const { PI, cos, sin, abs } = Math
// The frame is warm brown oak from the palette every house shares: a well
// kept house, a generation old. The deep members are in shade and the
// arrises catch the light.
const oak = timber(0.53).colour,
  old = mul(oak, 0.74),
  edge = mul(oak, 1.2),
  lime = 0xf4d9ac,
  lead = 0x322f2d,
  verdigris = 0x2a6256,
  ochre = 0xc6924f,
  stone = 0xdac8a8,
  sides = [-1, 1]

// Transparent quarry glass. The mullions throw shadows across the room.
// A pair of casements over the desk stand ajar.
function quarries(b) {
  const map = texture(128, 168, (g, w, h) => {
    const draw = (x, y) => {
      g.beginPath()
      g.moveTo(x - w / 2, y)
      g.lineTo(x, y - h / 2)
      g.lineTo(x + w / 2, y)
      g.lineTo(x, y + h / 2)
      g.closePath()
      g.fillStyle = '#6fbdc72b'
      g.fill()
      g.lineWidth = 9
      g.strokeStyle = '#282525ee'
      g.stroke()
      g.beginPath()
      g.moveTo(x - w / 2 + 8, y)
      g.lineTo(x, y - h / 2 + 9)
      g.lineWidth = 3
      g.strokeStyle = '#fff4cf93'
      g.stroke()
    }
    g.fillStyle = '#e7db9b12'
    g.fillRect(0, 0, w, h)
    draw(w / 2, h / 2)
  })
  b.material(
    'quarries',
    new T.MeshPhongMaterial({
      map,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      specular: 0x729797,
      shininess: 57,
    }),
  )
}

function envelope(b, lamps, chimneys, x, z) {
  const box = (i, y, k, w, h, d, c = oak, mat = 'wood', rot) => b.box(i, y, k, w, h, d, c, rot, mat)
  const rail = (i, y, k, w, h, d, c) => box(i, y, k, w, h, d, c)
  const post = (i, k, a, h, w = 0.13, c = old) => b.post([i, k], a, h, w, c)
  const brace = (i, y, u, v, k, w = 0.12, c = oak) => b.beam([i, y, k], [u, v, k], w, 0.093, c)
  function mullions(cx, y, w, h, n, open = false) {
    const bw = w / n
    const low = y + 0.69 * h
    const lights = (width, height, key) => {
      b.wall(
        [-width / 2, 0],
        [width / 2, 0],
        0,
        height,
        0xfafaf4,
        key,
        null,
        key === 'quarries' ? [2, Math.round(height / 0.32)] : [width / 0.97, height / 1.21],
      )
    }
    for (let j = 0; j < n; j++) {
      const p = cx - w / 2 + (j + 0.5) * bw
      b.local(p, y, 0, 0, () => {
        const side = j < n / 2 ? -1 : 1,
          moving = open && abs(j + 0.5 - n / 2) < 1
        const pane = () => {
          lights(bw, low - y, open ? 'quarries' : 'glass')
          if (moving) {
            for (const s of sides) post((s * bw) / 2, 0, 0, low - y, 0.027, lead)
            for (const q of [0, low - y]) rail(0, q, 0, bw, 0.026, 0.026, lead)
            b.ball(-side * 0.42 * bw, 0.38, 0, 0.038, 0.077, 0.024, ochre)
          }
        }
        if (moving)
          b.local((side * bw) / 2, 0, 0, side * 0.99, () => b.local((-side * bw) / 2, 0, 0, 0, pane))
        else pane()
        b.local(0, low - y, 0, 0, () => lights(bw, y + h - low, open ? 'quarries' : 'glass'))
      })
    }
    for (let j = 0; j <= n; j++) {
      const u = cx - w / 2 + j * bw
      post(u, 0, y, y + h, j === 0 || j === n ? 0.126 : 0.077, oak)
      post(u, 0.056, y, y + h, 0.029, edge)
    }
    for (const [level, rise, d, colour] of [
      [y - 0.082, 0.14, 0.35, old],
      [y + 0.006, 0.049, 0.42, edge],
      [low, 0.077, 0.184, oak],
      [y + h + 0.05, 0.122, 0.27, old],
      [y + h + 0.118, 0.04, 0.26, edge],
    ]) {
      rail(cx, level, 0, w + 0.23, rise, d, colour)
    }
  }

  // Cut a small running lozenge ornament into the moulding of each bay.
  function frieze(cx) {
    for (let i = -5; i <= 5; i++) {
      const u = cx + i * 0.482,
        h = 6.122
      rail(u, h, 0.138, 0.449, 0.244, 0.058, old)
      for (const s of sides)
        for (const t of sides) brace(u + t * 0.177, h, u, h + s * 0.079, 0.174, 0.025, edge)
      box(u, h, 0.187, 0.063, 0.063, 0.019, ochre, 'wood', [0, 0, PI / 4])
    }
  }

  function groundWall(width, centre, door = false) {
    box(centre, 1.46, -0.126, width, 2.87, 0.24, lime, 'plaster')
    box(centre, 0.29, -0.12, width, 0.58, 0.31, 0xe1c7b7, 'brick')
    for (const y of [0.59, 2.77]) rail(centre, y, 0.037, width, 0.133, 0.131, old)
    const n = Math.round(width / 1.75)
    for (let j = 0; j <= n; j++) {
      const u = centre - width / 2 + (j * width) / n
      if (door && abs(u) < 1) continue
      post(u, 0.079, 0.5, 2.92, 0.149)
      box(u, 0.3, 0.034, 0.218, 0.6, 0.228, stone, 'stone')
    }
    if (!door) return
    for (const s of sides) {
      b.local(s * 3.61, 0, 0.177, 0, () => {
        box(0, 1.667, -0.038, 2.184, 1.58, 0.042, old)
        mullions(0, 1.018, 2, 1.31, 4)
        for (const t of sides) {
          const v = t * 1.37
          box(v, 1.67, 0.015, 0.472, 1.34, 0.056, verdigris)
          for (const dy of [-0.48, 0.48]) rail(v, 1.67 + dy, 0.041, 0.473, 0.062, 0.042, 0x1e493b)
          b.cyl(v + t * 0.12, 1.67, 0.078, 0.028, 0.027, 0.042, lead, 6, [PI / 2, 0, 0])
        }
      })
      post(s * 0.891, 0.15, 0, 2.64, 0.211)
      box(s * 0.911, 0.269, 0.163, 0.286, 0.538, 0.31, stone, 'stone')
      brace(s * 0.765, 2.076, s * 0.469, 2.411, 0.254, 0.139, oak)
      for (const u of [1.57, 5.26]) brace(s * u, 2.75, s * (u + 0.79), 1.99, 0.042)
    }
    // Planked entrance, iron pintles, wicket handle and shallow canopy.
    box(0, 1.235, 0.089, 1.72, 2.47, 0.091, 0x281913)
    for (let i = -4; i <= 4; i++)
      box(0.176 * i, 1.196, 0.149, 0.171, 2.38, 0.061, mul(verdigris, 0.98 + 0.1 * sin(4 * i)))
    for (const h of [0.42, 1.97]) {
      box(-0.353, h, 0.196, 0.862, 0.078, 0.024, lead, 'metal')
      box(0.053, h, 0.202, 0.117, 0.117, 0.024, lead, 'metal', [0, 0, PI / 4])
      for (let i = 0; i < 5; i++) b.ball(-0.707 + 0.167 * i, h, 0.215, 0.031, 0.031, 0.014, ochre)
    }
    box(0.53, 1.15, 0.191, 0.149, 0.23, 0.046, lead, 'metal')
    b.ball(0.53, 1.203, 0.24, 0.076, 0.076, 0.076, ochre)
    for (let i = 0; i < 12; i++) {
      const ring = (j) => [0.53 + 0.071 * cos((j * PI) / 6), 1.13 + 0.071 * sin((j * PI) / 6), 0.252]
      b.rod(ring(i), ring(i + 1), 0.014, ochre)
    }
    for (const [h, w, d] of [
      [2.47, 2.12, 0.32],
      [2.563, 2.21, 0.44],
      [2.636, 2.31, 0.51],
    ])
      rail(0, h, 0.12, w, 0.108, d, h === 2.563 ? edge : old)
    box(0, 0.057, 0.359, 2.178, 0.114, 0.697, stone, 'stone')
    box(0, 0.015, 0.761, 2.348, 0.074, 0.327, stone, 'stone')
    b.local(-1.25, 1.98, 0.404, 0, () => {
      rail(0, 0.507, -0.1, 0.067, 0.065, 0.735, old)
      mark(b, 0, 0.18, 0, 0.26, wares.lantern)
      for (const h of [0, 0.35]) box(0, h, 0, 0.227, 0.045, 0.227, lead, 'metal')
      hornPanes(b, () => box(0, 0.176, 0, 0.19, 0.327, 0.19, 0xffcb74, 'flame'))
      for (const s of sides) for (const q of sides) post(s * 0.094, q * 0.094, 0, 0.35, 0.025, lead)
      b.cyl(0, 0.405, 0, 0.051, 0.165, 0.102, lead, 4, [0, PI / 4, 0])
      post(0, 0, 0.437, 0.523, 0.032, lead)
    })
    lamps.push([[x - 1.25, 2.14, z + 0.404], 1.18])
  }
  groundWall(12.5, 0, true)
  for (const s of sides) b.local(s * 6.12, 0, -4.5, (s * PI) / 2, () => groundWall(9, 0))
  box(0, 1.56, -8.9, 12.5, 3.12, 0.18, lime, 'plaster')

  // A modest jetty at the street. Only the eastern chamber is accessible.
  box(0, 3.016, -4.36, 12.56, 0.31, 9.38, old)
  for (let j = -9; j <= 9; j++) rail(j * 0.667, 2.988, 0.216, 0.183, 0.229, 0.464, oak)
  for (const s of sides) {
    for (const u of [0.9, 3.61, 5.995])
      b.beam([s * u, 2.433, 0.122], [s * u, 2.967, 0.393], 0.132, 0.148, oak)
  }
  for (const [y, d, c] of [
    [3.114, 0.164, old],
    [3.219, 0.127, edge],
    [3.264, 0.049, old],
    [6.391, 0.167, old],
    [6.48, 0.097, edge],
  ])
    rail(0, y, 0.361, 12.66, d, 0.177, c)
  const winH = 1.594,
    sill = 4.09
  function front(cx, open) {
    const width = 3.091
    for (const [a, b] of [
      [3.2, sill],
      [sill + winH, 6.44],
    ])
      box(cx, (a + b) / 2, 0, 6.248, b - a, 0.192, lime, 'plaster')
    for (const s of sides) {
      const l = 3.125 - width / 2
      box(cx + (s * (width + l)) / 2, sill + winH / 2, 0, l, winH, 0.192, lime, 'plaster')
      post(cx + s * 3.05, 0.109, 3.193, 6.46, 0.156)
      for (let j = 0; j <= 2; j++)
        post(cx + s * (width / 2 + 0.106 + j * 0.463), 0.099, 3.22, 6.402, 0.108, oak)
      brace(cx + s * 2.934, 6.35, cx + s * 1.719, 5.228, 0.186, 0.163, old)
      brace(cx + s * 2.899, 3.253, cx + s * 1.708, 4.197, 0.186, 0.112)
      for (let j = 0; j < 3; j++) post(cx + s * (j * 0.488 + 0.251), 0.114, 3.26, 4.05, 0.077)
    }
    rail(cx, 3.94, 0.12, 6.25, 0.092, 0.116, old)
    frieze(cx)
    b.local(cx, 0, 0.05, 0, () => mullions(0, sill, width, winH, 6, open))
  }
  b.local(0, 0, 0.198, 0, () => {
    front(3.125, true)
    front(-3.125, false)
  })
  // The east face is visible both from St Helen's and from the writing stool.
  b.local(6.158, 0, -2.28, PI / 2, () => {
    for (const [lo, hi] of [
      [3.2, sill],
      [sill + winH, 6.45],
    ])
      box(2.088, (lo + hi) / 2, 0, 9.27, hi - lo, 0.183, lime, 'plaster')
    for (const [lo, hi] of [
      [-2.54, -1.19],
      [1.19, 6.72],
    ])
      box((lo + hi) / 2, sill + winH / 2, 0, hi - lo, winH, 0.183, lime, 'plaster')
    mullions(0, sill, 2.38, winH, 4, true)
    for (let k of [-2.4, -1.33, 1.33, 2.76, 4.09, 5.4, 6.55]) post(k, 0.09, 3.2, 6.44, 0.133)
    for (let y of [3.2, 4.02, 5.8, 6.387]) rail(2.088, y, 0.107, 9.22, 0.13, 0.108, oak)
    for (const p of [1.39, 4.13]) brace(p, 4.087, p + 1.14, 5.76, 0.111)
  })
  box(-6.15, 4.82, -4.37, 0.19, 3.24, 9.25, lime, 'plaster')
  box(0, 4.82, -8.91, 12.5, 3.24, 0.184, lime, 'plaster')
  box(0, 6.472, -4.34, 12.61, 0.168, 9.44, oak)

  for (const s of sides) {
    b.local(s * 3.124, 0, 0, 0, () => {
      for (const face of [0.307, -8.976])
        b.face(
          [-3.124, 6.42, face],
          [3.124, 6.42, face],
          [0.002, 9.52, face],
          [-0.002, 9.52, face],
          lime,
          'plaster',
        )
      box(0, 7.394, 0.367, 1.57, 1.16, 0.09, old)
      b.local(0, 0, 0.433, 0, () => mullions(0, 6.856, 1.423, 1.07, 3))
      for (const q of sides) {
        const arris = q * 3.173
        b.face(
          [arris, 6.431, 0.758],
          [arris, 6.431, -9.215],
          [0, 9.601, -9.215],
          [0, 9.601, 0.758],
          0xffddc5,
          'tiles',
        )
        brace(arris, 6.395, 0, 9.565, 0.75, 0.205, old)
        brace(arris, 6.351, 0, 9.521, 0.871, 0.028, ochre)
        for (const i of [1, 2, 3, 4])
          post(q * i * 0.517, 0.363, i === 1 ? 7.963 : 6.491, 9.43 - i * 0.497, 0.108)
        brace(q * 2.416, 6.49, q * 0.956, 7.367, 0.47, 0.107, oak)
      }
      post(0, 0.37, 7.97, 9.486, 0.144)
      b.beam([0, 9.602, -9.27], [0, 9.602, 0.839], 0.158, 0.156, 0xa05b41, 'brick')
      b.ball(0, 9.65, 0.84, 0.227, 0.289, 0.227, ochre)
    })
  }
  box(4.324, 7.688, -6.34, 1.31, 2.73, 0.838, 0xe8c9ad, 'brick')
  for (const s of sides) {
    const u = 4.324 + s * 0.31
    box(u, 9.454, -6.34, 0.39, 1.834, 0.39, 0xffd4be, 'brick', [0, PI / 4, 0])
    for (const y of [9.307, 10.18, 10.333])
      box(u, y, -6.34, 0.519, 0.112, 0.519, 0xeebf9c, 'brick', [0, PI / 4, 0])
    box(u, 10.406, -6.34, 0.306, 0.034, 0.306, lead, 'base', [0, PI / 4, 0])
  }
  chimneys.push([x + 4.324, 10.46, z - 6.34])
}

// Objects stay against the wall, clear of the stair door and the path.
function threshold(b, x, z, block, land, R) {
  const footprint = (i, k, w, d) => {
    block?.(x + i, z + k, w, d, false)
    land?.spot(x + i, z + k, w * 0.84 + 0.08, d * 1.46, 0.78)
  }
  const wood = (i, y, k, w, h, d, c) => b.box(i, y, k, w, h, d, c, null, 'wood')
  function leaf(i, h, k, w, angle, colour) {
    const a = cos(angle) * w,
      d = sin(angle) * w
    b.face(
      [i, h, k],
      [i + 0.5 * a - d * 0.38, h - w * 0.324, k + 0.5 * d + a * 0.38],
      [i + a, h - w, k + d],
      [i + 0.5 * a + d * 0.38, h - w * 0.28, k + 0.5 * d - a * 0.38],
      colour,
      'base',
      null,
      [0.52, 0.89, 1.17, 0.83],
    )
  }
  function pot(i, k, r, flowers = true) {
    footprint(i, k, 1.84 * r, 1.77 * r)
    if (flowers) mark(b, i, 1.7 * r, k, 1.5 * r, plants.marigold)
    const c = flowers ? 0xb65c38 : 0x8c462e
    const height = 1.394 * r
    b.lathe(
      i,
      0,
      k,
      [
        [0, 0.53 * r],
        [0.06, 0.56 * r],
        [height - 0.092, 0.881 * r],
        [height - 0.066, r],
        [height, r],
        [height + 0.005, 0.908 * r],
        [height - 0.052, 0.874 * r],
      ],
      c,
      12,
    )
    b.cyl(i, height - 0.047, k, 0.897 * r, 0.897 * r, 0.008, 0x322119, 12)
    for (let j = 0; j < 11; j++) {
      const a = j * 2.42,
        spread = r * (0.315 + R() * 0.839)
      const u = i + spread * cos(a),
        v = k + spread * sin(a)
      const y = height + r * (1.14 + R() * 1.22)
      const stem = [u, y, v]
      b.rod([i + 0.4 * (u - i), height - 0.056, k + 0.4 * (v - k)], stem, 0.007, 0x63722e, 4, 0.004)
      for (let p = 0; p < 4; p++) {
        const f = 0.43 + p * 0.16
        leaf(
          i + (u - i) * f,
          height + (y - height) * f,
          k + (v - k) * f,
          0.083 + 0.04 * R(),
          a + p * 2.37,
          p % 2 ? 0x70813b : 0x8e9435,
        )
      }
      if (!flowers || j === 3 || j === 6) continue
      for (let p = 0; p < 7; p++) {
        const q = (p * PI * 2) / 7
        b.oval(
          u + 0.027 * cos(q),
          y + 0.021 * sin(q),
          v + 0.019 * sin(q),
          0.041,
          0.026,
          0.021,
          j % 3 ? 0xec9b25 : 0xf4c43b,
          [0, 0, q],
        )
      }
      b.oval(u, y, v + 0.016, 0.034, 0.036, 0.041, 0xa74f1d)
    }
  }
  pot(-1.48, 0.521, 0.242)
  pot(-1.988, 0.371, 0.167, false)
  pot(1.514, 0.46, 0.227)
  pot(4.939, 0.42, 0.202, false)

  // Plain settle and an axe-split pile drying beneath the jetty.
  b.local(3.36, 0, 0.532, 0, () => {
    footprint(3.36, 0.532, 2.297, 0.452)
    wood(0, 0.467, 0, 2.312, 0.083, 0.432, oak)
    wood(0, 0.407, 0.179, 2.229, 0.085, 0.043, edge)
    for (const i of [-0.902, 0.902]) {
      b.box(i, 0.231, 0, 0.096, 0.45, 0.348, oak, [0, 0, -0.094 * Math.sign(i)], 'wood')
      for (const k of [-0.11, 0.11]) b.cyl(i, 0.506, k, 0.014, 0.014, 0.008, old, 6)
    }
    wood(0, 0.209, 0, 2.055, 0.083, 0.084, old)
  })
  for (let i = 0; i < 2; i++) {
    const u = -4.241 + 1.112 * i
    footprint(u, 0.421, 1.069, 0.529)
    const n = i ? 3 : 4
    mark(b, u, 0.3, 0.42, 0.5, wares.logs)
    for (let j = 0; j < n; j++)
      for (let q = 0; q < 7 - j; q++) {
        const h = 0.083 + j * 0.139,
          v = u + (q - (6 - j) * 0.5) * 0.144
        const k = 0.623 + 0.104 * R()
        b.rod([v, h, 0.162], [v, h, k], 0.08, mul(oak, 0.605 + R() * 0.467), 6, 0.078)
        b.rod([v, h, k], [v, h, k + 0.008], 0.066, mul(0xc29158, 0.683 + 0.462 * R()), 6)
      }
  }
  // Vine over the south-west corner, wiry stems across the fascia.
  for (const side of [-1, 1]) {
    const X = side * 5.918
    const end = side < 0 ? 4.954 : 2.937
    mark(b, X - side * 0.3, 0.2 + end * 0.5, 0.3, 0.5, plants.vine, end * 0.5)
    let prev = [X, 0.118, 0.209]
    for (let j = 0; j < 20; j++) {
      const t = j / 19
      const next = [
        X + sin(j * 0.62) * 0.113 - side * 0.936 * t * t * t,
        0.2 + t * end,
        0.239 + 0.337 * Math.min(1, t * end * 0.441),
      ]
      b.rod(prev, next, 0.025, 0x604023, 5, 0.023)
      prev = next
      if (j < 4) continue
      const len = 0.179 + R() * 0.49
      const i = next[0] + (j % 2 ? 1 : -1) * len
      b.rod(next, [i, next[1] + 0.264, next[2] + 0.055], 0.01, 0x635227, 4, 0.006)
      for (let p = 0; p < 7; p++) {
        const f = 0.24 + R() * 0.895
        leaf(
          next[0] + (i - next[0]) * f,
          next[1] + 0.268 * f + R() * 0.166,
          next[2] + 0.122 * R(),
          0.156 + R() * 0.1,
          R() * PI + 0.046,
          [0x606e2e, 0x61703a, 0x899138, 0x78843e, 0xad6f2b][Math.floor(R() * 5)],
        )
      }
    }
  }
}

export function* lodging({ root, x, z, lamps, chimneys, seed, block, land }) {
  const b = new Frame(root)
  b.boards = []
  const random = rng(seed ^ 7559)
  let room
  quarries(b)
  b.local(x, 0, z, 0, () => envelope(b, lamps, chimneys, x, z))
  yield
  b.local(x, 0, z, 0, () => threshold(b, x, z, block, land, rng(seed ^ 3982)))
  yield
  b.local(x, 3.2, z, 0, () => {
    room = chamber(b, { x, z, root, lamps, random })
  })
  yield
  b.complete()
  for (const mesh of root.children) if (mesh.material === b.accents.quarries) mesh.castShadow = false
  return room
}
