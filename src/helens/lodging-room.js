// A conjectural rented chamber in the south-east corner. Local floor y = 0.
// Positioning a scene here says nothing about Will's actual possessions.
import * as T from 'three'
import { mul, texture, glow, wet, wind } from '../places/craft.js'
import { rng } from '../motion.js'
import { mark } from '../things/labels.js'
import { wares } from '../things/catalogue.js'
import { bookFor } from '../things/books.js'

const { PI, sin, cos, abs, min, max } = Math
const old = 0x4e2b1c,
  oak = 0x845032,
  elm = 0x9d6538,
  edge = 0xba824d,
  black = 0x22191b,
  grey = 0x49413e,
  brass = 0xae7336,
  linen = 0xe6cfa3,
  wool = 0x315a54,
  lime = 0xf2d8af,
  brick = 0xcca58e,
  rust = 0x9f4432,
  sides = [-1, 1]

// Marks are drawn as pen strokes. They imply a working leaf, without
// fabricating a transcript, title, signature or documentary source.
function scratch(b) {
  const random = rng(1593)
  const map = texture(512, 704, (g, w, h) => {
    const paper = g.createLinearGradient(0, 0, w, h)
    paper.addColorStop(0, '#e4cd9c')
    paper.addColorStop(0.54, '#ffe8b9')
    paper.addColorStop(1, '#ead5a0')
    g.fillStyle = paper
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < w; i += 4) {
      g.fillStyle = i % 32 ? '#60430c0b' : '#44290916'
      g.fillRect(i, 0, 1, h)
    }
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = i % 5 ? '#774d2b14' : '#fffce259'
      g.fillRect(random() * w, random() * h, random() * 4, random() * 2)
    }
    g.strokeStyle = '#342219df'
    g.lineJoin = 'round'
    function stroke(x, y, scale) {
      g.beginPath()
      g.moveTo(x, y)
      const n = 3 + random() * 6
      for (let i = 0; i < n; i++) {
        const jump = 5 + random() * 7
        const high = scale * (random() < 0.19 ? 26 : 9)
        g.bezierCurveTo(x + 4, y - 6, x + 5 + jump, y - high, x + jump, y - high)
        g.bezierCurveTo(x - 3, y - high, x, y + 6, x + jump, y - 2)
        x += jump
      }
      g.lineWidth = 1.55 + random()
      g.stroke()
      return x + 10
    }
    for (let i = 0; i < 8; i++) {
      const y = 94 + i * 37 + (i >= 3 ? 29 : 0)
      let a = 58 + (i === 3 ? 40 : 0)
      const end = i === 7 ? 257 : 367 + 42 * random()
      while (a < end) a = stroke(a, y + random() * 5, 0.86)
      if (i === 4 || i === 1) {
        g.beginPath()
        g.moveTo(135, y - 5)
        g.lineTo(302, y - 12)
        g.lineTo(141, y + 4)
        g.lineTo(296, y - 4)
        g.stroke()
      }
    }
    g.beginPath()
    g.moveTo(279, 156)
    g.bezierCurveTo(437, 171, 315, 135, 416, 144)
    g.stroke()
    g.fillStyle = '#432c20'
    for (let i = 0; i < 8; i++) {
      g.beginPath()
      g.arc(416 + random() * 22, 385 + random() * 21, random() * 4, 0, 2 * PI)
      g.fill()
    }
  })
  b.material(
    'ink trials',
    new T.MeshPhongMaterial({ map, side: T.DoubleSide, vertexColors: true, shininess: 2 }),
  )
  // Preserve the pen trials. Below them the most recent lines of the
  // player's own text are laid onto the same paper in the world.
  const ctx = map.image.getContext('2d')
  const empty = ctx.getImageData(0, 410, 512, 294)
  let previous
  return (text) => {
    if (previous === text) return
    previous = text
    ctx.putImageData(empty, 0, 410)
    ctx.font = 'italic 26px Quill,Georgia,serif'
    ctx.fillStyle = '#301b13'
    const rows = []
    for (const part of text.slice(-640).split('\n')) {
      let line = ''
      for (const word of part.split(/\s+/)) {
        const next = line ? line + ' ' + word : word
        if (line && ctx.measureText(next).width > 421) {
          rows.push(line)
          line = word
        } else line = next
      }
      rows.push(line)
    }
    rows.slice(-7).forEach((line, i) => ctx.fillText(line, 47 + 2 * Math.sin(i), 451 + i * 32, 425))
    map.needsUpdate = true
  }
}

function candle(b, x, y, z, h) {
  mark(b, x, y + 0.1 + h / 2, z, 0.07, wares.candle, h / 2)
  b.lathe(
    x,
    y,
    z,
    [
      [0, 0.025],
      [0.01, 0.072],
      [0.034, 0.094],
      [0.045, 0.095],
      [0.039, 0.085],
      [0.025, 0.04],
      [0.064, 0.031],
      [0.089, 0.028],
    ],
    brass,
    14,
  )
  b.cyl(x, y + 0.089 + h * 0.5, z, 0.016, 0.022, h, 0xfbe8b1, 9)
  for (let i = 0; i < 5; i++)
    b.ball(
      x + 0.019 * cos(i * 1.3),
      y + h + 0.054,
      z + 0.019 * sin(i * 1.3),
      0.012,
      0.062 + 0.05 * sin(i * 2),
      0.014,
      0xf5db9f,
    )
  const flame = y + 0.096 + h
  b.rod([x, flame - 0.01, z], [x + 0.003, flame + 0.014, z], 0.0028, black)
  b.cyl(x, flame + 0.022, z, 0.009, 0.015, 0.029, 0xffeca8, 7, null, 'flame')
  b.cyl(x + 0.003, flame + 0.048, z, 0.001, 0.009, 0.027, 0xfdb94d, 7, [0, 0, -0.2], 'flame')
  return flame + 0.024
}

function birdQuill(b, foot, tip) {
  const p = new T.Vector3(...foot),
    q = new T.Vector3(...tip)
  const axis = q.clone().sub(p).normalize()
  const wide = new T.Vector3(axis.y, -axis.x, 0.19).normalize()
  const point = (t, d = 0) => p.clone().lerp(q, t).addScaledVector(wide, d).toArray()
  const shaft = point(0.14)
  b.rod(foot, shaft, 0.0016, black, 5, 0.003)
  b.rod(shaft, tip, 0.0038, linen, 5, 0.0013)
  for (const s of sides) {
    const curve = (t) => (0.024 + 0.005 * s) * Math.pow(max(0, sin(PI * t)), 0.67)
    for (let i = 0; i < 17; i++) {
      const a = i / 17,
        c = (i + 1) / 17
      const vanes = (t, split) =>
        point(0.41 + 0.59 * t + 0.06 * sin(t * PI), s * curve(t) * (split ? 0.69 : 1))
      const A = point(0.41 + 0.59 * a),
        B = point(0.41 + 0.59 * c)
      b.face(
        A,
        B,
        vanes(c, (i + 3 * s) % 5 === 0),
        vanes(a, false),
        s < 0 ? 0xceb998 : 0xffefca,
        'base',
        null,
        [1, 1, 0.86, 1],
      )
    }
  }
}

function book(b, x, y, z, angle, colour) {
  b.local(x, y, z, angle, () => {
    mark(b, 0, 0.024, 0, 0.13, bookFor(x * 911 + y * 53 + z * 17, 0.25, 'room'))
    b.box(0, 0.024, 0, 0.172, 0.037, 0.248, linen)
    for (const h of [0.003, 0.045]) b.box(0, h, 0, 0.182, 0.006, 0.258, colour)
    b.box(-0.091, 0.024, 0, 0.015, 0.048, 0.257, colour)
    for (let i = -1; i <= 1; i++) b.box(-0.099, 0.024, i * 0.087, 0.008, 0.052, 0.01, mul(colour, 0.68))
    for (const s of sides) b.box(0.097, 0.049, s * 0.074, 0.064, 0.003, 0.008, 0xb89e71, [0, -0.21 * s, 0])
  })
}

function desk(b, R, lamp) {
  // Trestles and two planks. The sitter faces the church across the close.
  b.local(5.34, 0, -2.2, -PI / 2, () => {
    for (const s of sides) {
      const x = 0.64 * s
      b.box(
        0,
        0.78,
        s * 0.206,
        1.862,
        0.077,
        0.408,
        s === 1 ? 0x975827 : 0xaf753e,
        null,
        'wood',
        [1.42, 0.72],
      )
      b.box(x, 0.682, 0, 0.137, 0.127, 0.714, old, null, 'wood')
      for (const end of sides) {
        b.beam([x, 0.674, end * 0.193], [x, 0.014, end * 0.354], 0.092, 0.11, oak)
        b.cyl(x + 0.07 * s, 0.671, end * 0.197, 0.013, 0.013, 0.047, grey, 8, [0, 0, PI / 2])
      }
      b.box(x, 0.171, 0, 0.067, 0.079, 0.581, old, null, 'wood')
      b.box(0, 0.644, s * 0.247, 1.512, 0.092, 0.059, oak, null, 'wood')
    }
    b.box(0, 0.307, 0, 1.533, 0.078, 0.083, oak, null, 'wood')
    for (let i = 0; i < 21; i++) {
      const a = R() - 0.5
      b.box(a * 1.414, 0.8188, R() * 0.69 - 0.34, 0.021 + 0.066 * R(), 0.001, 0.0035, 0x694324, [
        0,
        a * 0.52,
        0,
      ])
    }
    b.local(-0.031, 0.821, 0.052, 0.056, () => {
      // Two loose leaves, a copy with folded corner and a half-empty sheet.
      mark(b, -0.03, 0.01, -0.01, 0.24, wares.paper)
      b.box(-0.041, 0.002, -0.038, 0.383, 0.004, 0.5, 0xdac396, [0, -0.177, 0])
      b.box(-0.025, 0.005, 0.009, 0.349, 0.003, 0.468, 0xf1dfb9, [0, 0.032, 0])
      b.face(
        [-0.168, 0.009, 0.237],
        [0.168, 0.009, 0.237],
        [0.168, 0.009, -0.237],
        [-0.168, 0.009, -0.237],
        0xfff9eb,
        'ink trials',
        [1, 1],
      )
      b.face(
        [-0.168, 0.01, -0.233],
        [-0.122, 0.01, -0.233],
        [-0.166, 0.024, -0.184],
        [-0.168, 0.024, -0.184],
        0xdcb88c,
        'base',
      )
    })
    b.local(0.491, 0.821, -0.108, -0.241, () => {
      b.box(0, 0.007, 0, 0.213, 0.014, 0.252, 0xe3ceab)
      b.box(0.01, 0.017, -0.002, 0.193, 0.006, 0.219, 0xf6e7bd)
      b.box(0.01, 0.02, -0.002, 0.017, 0.006, 0.229, 0x88432a)
      b.cyl(0.006, 0.029, 0.023, 0.026, 0.024, 0.011, 0xa82817, 11)
    })
    book(b, -0.612, 0.819, -0.188, 0.066, 0x582f25)
    book(b, -0.632, 0.867, -0.173, -0.236, 0x7c4929)
    lamp(-0.49, -0.053, candle(b, -0.49, 0.819, -0.053, 0.173))
    b.lathe(
      0.253,
      0.818,
      -0.136,
      [
        [0, 0.042],
        [0.021, 0.062],
        [0.073, 0.061],
        [0.092, 0.042],
        [0.108, 0.034],
        [0.11, 0.046],
        [0.131, 0.045],
        [0.128, 0.031],
        [0.113, 0.031],
      ],
      0x273538,
    )
    b.cyl(0.253, 0.927, -0.136, 0.033, 0.033, 0.003, black)
    mark(b, 0.253, 0.875, -0.136, 0.075, wares.ink)
    for (const k of [0.3, 0.55, 0.8]) mark(b, 0.253 + 0.191 * k, 0.912 + 0.468 * k, -0.136 - 0.092 * k, 0.055, wares.quill)
    birdQuill(b, [0.253, 0.912, -0.136], [0.444, 1.38, -0.228])
    b.local(0.299, 0.821, 0.132, 0.37, () => {
      b.box(0, 0.007, 0, 0.025, 0.013, 0.119, 0x582f21)
      b.box(0, 0.009, -0.105, 0.02, 0.005, 0.097, 0xb3b7b0)
      b.box(0, 0.008, -0.058, 0.035, 0.014, 0.015, brass)
    })
    // Sand shaker with piercings, for drying ink.
    b.lathe(
      0.707,
      0.819,
      0.129,
      [
        [0, 0.046],
        [0.023, 0.046],
        [0.064, 0.026],
        [0.117, 0.043],
        [0.121, 0.039],
      ],
      0x9d6030,
    )
    b.cyl(0.707, 0.942, 0.129, 0.04, 0.04, 0.007, 0xc49358)
    for (let i = 0; i < 7; i++)
      b.cyl(
        0.707 + 0.023 * sin(i * 0.898),
        0.946,
        0.129 + 0.023 * cos(i * 0.898),
        0.003,
        0.003,
        0.002,
        black,
        5,
      )
    // Just a slight skew to the stool.
    b.local(0.012, 0, 0.751, -0.139, () => {
      b.box(0, 0.459, 0, 0.438, 0.054, 0.369, elm, null, 'wood')
      for (const s of sides) {
        b.box(0, 0.402, s * 0.121, 0.355, 0.071, 0.042, old, null, 'wood')
        for (const q of sides)
          b.beam([0.185 * q, 0.019, 0.171 * s], [0.142 * q, 0.426, 0.126 * s], 0.053, 0.054, oak)
        b.box(0.17 * s, 0.164, 0, 0.037, 0.041, 0.31, elm, null, 'wood')
      }
    })
  })
}

function cot(b) {
  // Plain tester rails with a woollen coverlet over a pale linen sheet.
  b.local(1.051, 0, -2.5, 0, () => {
    const box = (x, y, z, w, h, d, c, s = 'wood') => b.box(x, y, z, w, h, d, c, null, s)
    for (const t of sides) {
      for (const u of sides) {
        b.post([t * 0.597, u * 1.031], 0.03, 1.979, 0.083, old)
        b.ball(t * 0.597, 2.008, u * 1.031, 0.124, 0.139, 0.124, elm)
        b.post([t * 0.597, u * 1.031], 0.308, 0.435, 0.129, oak)
      }
      box(t * 0.566, 0.362, 0, 0.099, 0.19, 2.068, oak)
      box(t * 0.59, 1.903, 0, 0.082, 0.084, 2.111, oak)
      box(0, t < 0 ? 0.623 : 0.353, t * 1.045, 1.185, t < 0 ? 0.74 : 0.246, 0.088, oak)
      box(0, 1.92, t * 1.034, 1.25, 0.093, 0.081, oak)
    }
    box(0, 0.463, 0, 1.051, 0.227, 1.987, linen, 'cloth')
    b.ball(0, 0.605, -0.752, 0.986, 0.214, 0.383, 0xf8e8cc, [0, 0.017, 0.037], 16)
    box(0, 1.937, 0, 1.204, 0.029, 2.06, 0xcab08b, 'cloth')
    // The coverlet bends over the mattress. Alternate warp stripes
    // follow the same folds rather than lying on a second flat plane.
    const profile = [
      [-0.604, 0.232],
      [-0.56, 0.531],
      [-0.497, 0.596],
      [-0.278, 0.614],
      [0.02, 0.609],
      [0.32, 0.619],
      [0.505, 0.596],
      [0.563, 0.527],
      [0.6, 0.245],
    ]
    const edgePoint = (j, z) => {
      let [x, y] = profile[j]
      const fold = sin(z * 16 + 0.4 * j) + 0.27 * cos(z * 8 - j * 0.38)
      return [x + 0.018 * fold * abs(x), y + 0.018 * fold + (z < -0.391 ? 0.029 : 0), z + 0.015 * sin(j)]
    }
    const rows = [-0.516, -0.39, -0.28, -0.13, 0, 0.17, 0.35, 0.52, 0.662, 0.71, 0.744, 0.81, 0.894, 1.042]
    for (let i = 1; i < rows.length; i++) {
      const c = i === 1 ? linen : i === 9 || i === 11 ? 0xba8854 : i === 10 ? rust : 0x3e6d6a
      for (let j = 1; j < profile.length; j++) {
        b.face(
          edgePoint(j - 1, rows[i - 1]),
          edgePoint(j, rows[i - 1]),
          edgePoint(j, rows[i]),
          edgePoint(j - 1, rows[i]),
          c,
          'cloth',
        )
      }
    }
    // Short cloth head hanging gathered with a cord on the room side.
    const veil = (i, j) => {
      const pull = sin((j * PI) / 4) ** 2
      return [
        0.62 + 0.037 * cos(i * 2.59),
        1.92 - (1.27 * j) / 4 - 0.036 * sin(i),
        -1.009 + (i * (0.94 - 0.722 * pull)) / 12 + 0.11 * pull,
      ]
    }
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 4; j++)
        b.face(
          veil(i, j),
          veil(i + 1, j),
          veil(i + 1, j + 1),
          veil(i, j + 1),
          wool,
          'cloth',
          null,
          [0.86, 1, 1, 0.86],
        )
    b.rod([0.679, 1.28, -0.953], [0.679, 1.236, -0.626], 0.024, 0xbb864d)
    b.rod([0.683, 1.23, -0.631], [0.688, 1.024, -0.604], 0.009, edge)
    b.cyl(0.687, 0.968, -0.604, 0.014, 0.038, 0.102, edge, 8)
  })
}

// A pair of low shoes under the foot rail. Rose hips and a few apples
// give the sill a little colour without covering the view to the south.
function rushes(b) {
  // An inexpensive woven rush mat. Worn bindings let the ends
  // project a little beyond the weave along both short sides.
  const r = rng(46541)
  b.local(2.443, 0, -2.464, -0.071, () => {
    b.box(0, 0.001, 0, 1.159, 0.002, 2.026, 0x94713f, null, 'straw')
    for (let i = 0; i < 59; i++) {
      const x = (i - 29) * 0.0195
      const h = 2.053 + r() * 0.077
      b.box(
        x,
        0.0023 + r() * 0.0007,
        (r() - 0.5) * 0.065,
        0.0197,
        0.002,
        h,
        mul(0xcf9757, 0.65 + 0.38 * r()),
        null,
        'straw',
        [0.171, 3],
      )
    }
    for (let i = -8; i <= 8; i++) {
      const a = abs(i)
      b.box(
        0,
        0.0045,
        i * 0.113,
        1.169,
        0.001,
        a === 7 ? 0.047 : 0.017,
        a === 7 ? 0x964f34 : a === 6 ? 0xc78643 : 0x996333,
        null,
        'straw',
      )
    }
    for (const s of sides) b.box(s * 0.578, 0.003, 0, 0.038, 0.005, 1.997, 0x9b764d, null, 'straw')
  })
}

function smallThings(b, R) {
  for (const s of sides)
    b.local(1.14 + s * 0.112, 0, -1.261, 0.57 + 0.19 * s, () => {
      b.ball(0, 0.021, 0, 0.142, 0.044, 0.299, 0x28191a, null, 10)
      b.ball(0, 0.063, 0.015, 0.144, 0.102, 0.249, 0x623624, null, 12)
      b.lathe(
        0,
        0.034,
        -0.067,
        [
          [0, 0.053],
          [0.033, 0.07],
          [0.085, 0.065],
          [0.09, 0.062],
          [0.093, 0.056],
          [0.044, 0.046],
        ],
        0x69422b,
        10,
        1.18,
      )
      b.cyl(0, 0.108, -0.067, 0.054, 0.047, 0.006, black, 9)
      for (const t of sides) b.rod([0.04 * t, 0.109, 0.019], [-0.038 * t, 0.112, 0.049], 0.004, edge, 5)
    })
  b.local(4.319, 0.916, -0.018, 0, () => {
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.091],
        [0.017, 0.136],
        [0.051, 0.161],
        [0.055, 0.161],
        [0.057, 0.151],
        [0.026, 0.117],
        [0.019, 0.001],
      ],
      0xb57741,
      14,
    )
    for (const [i, k, c] of [
      [-0.061, 0.019, rust],
      [0.053, 0.041, 0xbca13f],
      [0.036, -0.062, 0x96402e],
    ]) {
      b.ball(i, 0.078, k, 0.107, 0.104, 0.107, c, [0.09, 0.44, 0.327], 10)
      b.rod([i, 0.124, k], [i + 0.011, 0.148, k], 0.0042, oak)
    }
  })
  b.local(1.979, 0.914, -0.025, 0, () => {
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.061],
        [0.024, 0.074],
        [0.107, 0.092],
        [0.176, 0.054],
        [0.2, 0.043],
        [0.217, 0.049],
        [0.225, 0.041],
        [0.184, 0.036],
      ],
      0x526749,
    )
    for (let j = 0; j < 5; j++) {
      const p = [0.209 * R() - 0.085, 0.442 + R() * 0.211, 0.142 * R() - 0.084]
      b.rod([0, 0.167, 0], p, 0.0037, 0x697043, 5)
      for (let i = 0; i < 3; i++) {
        const a = R() * 6.28
        const u = p[0] + 0.053 * cos(a),
          v = p[2] + 0.053 * sin(a),
          h = p[1] - 0.089 * R()
        b.rod([p[0], p[1], p[2]], [u, h, v], 0.0027, 0x916940, 5)
        b.oval(u, h, v, 0.022, 0.034, 0.021, i === 1 ? 0x9b3224 : 0xcc4b2e)
        b.oval(u, h - 0.031, v, 0.025, 0.066, 0.014, 0x788445, [0.81, a, 0.57])
      }
    }
  })
}

function boxAndBasin(b) {
  // Coffer, stoneware jug, bowl and a towel.
  b.local(5.605, 0, -4.321, -PI / 2, () => {
    const box = (x, y, z, w, h, d, c, s = 'wood') => b.box(x, y, z, w, h, d, c, null, s)
    box(0, 0.31, 0, 1.15, 0.537, 0.58, oak)
    for (const q of sides) {
      box(q * 0.417, 0.307, 0, 0.048, 0.598, 0.596, grey, 'metal')
      box(q * 0.472, 0.088, 0, 0.094, 0.156, 0.479, old)
      for (let j = 0; j < 3; j++) b.ball(q * 0.417, 0.149 + 0.141 * j, 0.305, 0.022, 0.022, 0.014, brass)
    }
    box(0, 0.593, 0, 1.196, 0.069, 0.62, elm)
    box(0, 0.482, 0.311, 0.118, 0.176, 0.031, grey, 'metal')
    b.ball(0, 0.484, 0.342, 0.046, 0.053, 0.04, brass)
    b.lathe(
      -0.246,
      0.628,
      -0.028,
      [
        [0, 0.076],
        [0.024, 0.086],
        [0.111, 0.123],
        [0.163, 0.096],
        [0.218, 0.058],
        [0.294, 0.052],
        [0.307, 0.065],
        [0.324, 0.062],
        [0.314, 0.041],
        [0.26, 0.037],
      ],
      0x95512d,
    )
    for (let j = 0; j < 8; j++) {
      const p = (t) => [-0.288 - 0.105 * sin(t * PI), 0.803 + 0.1 * cos(t * PI), -0.028]
      b.rod(p(j / 8), p((j + 1) / 8), 0.014, 0x764027)
    }
    b.lathe(
      0.173,
      0.638,
      0.014,
      [
        [0, 0.092],
        [0.049, 0.148],
        [0.094, 0.169],
        [0.101, 0.171],
        [0.102, 0.154],
        [0.082, 0.149],
        [0.027, 0.093],
        [0.023, 0.001],
      ],
      0xc49264,
    )
    b.cyl(0.173, 0.683, 0.014, 0.111, 0.105, 0.004, 0x849a94)
    box(0.449, 0.636, 0.08, 0.194, 0.011, 0.498, linen, 'cloth')
    box(0.449, 0.518, 0.327, 0.194, 0.244, 0.017, linen, 'cloth')
    box(0.449, 0.441, 0.339, 0.191, 0.018, 0.006, 0x484c59, 'cloth')
  })
}

function hearth(b, R) {
  b.local(4.31, 0, -6.296, 0, () => {
    const box = (x, y, z, w, h, d, c, s = 'wood') => b.box(x, y, z, w, h, d, c, null, s)
    box(0, 1.588, 0.21, 1.76, 3.171, 0.42, brick, 'brick')
    box(0, 0.529, 0.431, 1.243, 1.022, 0.028, 0x281c17, 'brick')
    box(0, 2.344, 0.494, 1.426, 1.568, 0.218, lime, 'plaster')
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++)
        box(
          (i - 2.5) * 0.316,
          0.022,
          0.64 + j * 0.212,
          0.311,
          0.044,
          0.209,
          mul(0xa0624c, 0.86 + 0.26 * R()),
          'brick',
        )
    for (const s of sides) {
      for (let i = 0; i < 5; i++)
        box(
          s * 0.73,
          0.124 + i * 0.242,
          0.584,
          0.281,
          0.238,
          0.376,
          mul(0xc4a489, 0.86 + 0.18 * R()),
          'stone',
        )
      box(s * 0.733, 1.131, 0.587, 0.329, 0.087, 0.454, 0xcda888, 'stone')
      b.rod([s * 0.372, 0.106, 0.728], [s * 0.372, 0.406, 0.728], 0.021, grey)
      b.rod([s * 0.372, 0.174, 0.73], [s * 0.369, 0.174, 0.483], 0.016, grey)
      b.ball(s * 0.372, 0.425, 0.728, 0.067, 0.067, 0.067, grey)
      for (let p of sides) b.rod([s * 0.372, 0.173, 0.73], [s * 0.372 + 0.106 * p, 0.059, 0.808], 0.017, grey)
    }
    box(0, 1.301, 0.571, 1.805, 0.282, 0.409, 0xc2ae8e, 'stone')
    box(0, 1.098, 0.546, 1.206, 0.16, 0.229, 0x4f3227, 'brick')
    for (const [y, w, h] of [
      [1.443, 1.946, 0.097],
      [1.544, 2.047, 0.117],
    ])
      box(0, y, 0.55, w, h, 0.59, old)
    box(0, 1.581, 0.819, 2.054, 0.032, 0.067, elm)
    // A low fire and a few glowing coals beneath the grate.
    for (let i = 0; i < 13; i++) {
      const x = (R() - 0.5) * 0.714,
        z = 0.524 + 0.26 * R()
      b.oval(x, 0.102, z, 0.192, 0.089, 0.108, 0x392427)
      b.box(x, 0.142, z, 0.083, 0.015, 0.028, i % 3 ? 0xff6532 : 0xffb02c, [0, 2 * R(), 0], 'flame')
      if (i % 2)
        b.cyl(x, 0.182, z, 0.005, 0.033, 0.13 + 0.196 * R(), 0xff9829, 6, [0.049, 0.02, 0.33 * R()], 'flame')
    }
    b.rod([-0.464, 0.174, 0.653], [0.423, 0.197, 0.712], 0.062, 0x432823, 7)
    b.rod([-0.473, 0.252, 0.543], [0.452, 0.236, 0.631], 0.049, 0x5a3328, 7)
    for (const [u, dy] of [
      [-0.54, 0.18],
      [-0.71, 0.139],
      [0.641, 0.164],
    ]) {
      b.lathe(
        u,
        1.605,
        0.702,
        [
          [0, 0.038],
          [0.019, 0.049],
          [dy - 0.024, 0.063],
          [dy, 0.064],
          [dy, 0.058],
          [dy - 0.052, 0.05],
        ],
        0x925a3a,
      )
      b.cyl(u, 1.606 + dy - 0.031, 0.702, 0.053, 0.053, 0.002, 0x322323)
    }
    b.rod([0.978, 0.046, 0.941], [0.968, 1.174, 0.574], 0.013, grey)
  })
}

function carpentry(b, R) {
  const box = (x, y, z, w, h, d, c, s = 'wood') => b.box(x, y, z, w, h, d, c, null, s)
  const post = (x, z, bottom, top, w, c) => b.post([x, z], bottom, top, w, c)
  box(3.12, -0.056, -3.134, 6.113, 0.095, 6.6, old)
  const fade = (x, z) => 0.58 + 0.42 * min(1, max(0, min(x - 0.08, 6.16 - x, z + 6.344, 0.106 - z)))
  for (let i = 0; i < 26; i++) {
    const k = 0.143 - i * 0.251,
      t = k - 0.246
    const split = 1.4 + R() * 3.1
    for (const [a, c] of [
      [0.063, split],
      [split + 0.006, 6.152],
    ]) {
      b.face(
        [a, 0, k],
        [c, 0, k],
        [c, 0, t],
        [a, 0, t],
        mul(0x9d6741, 0.83 + R() * 0.323),
        'wood',
        [(c - a) * 0.57, 0.311],
        [fade(a, k), fade(c, k), fade(c, t), fade(a, t)],
      )
      for (const m of [a + 0.075, c - 0.075]) b.cyl(m, 0.001, k - 0.123, 0.009, 0.01, 0.001, old, 5)
    }
  }
  box(0.102, 1.607, -3.164, 0.192, 3.216, 6.542, lime, 'plaster')
  box(3.1, 1.603, -6.415, 6.19, 3.21, 0.23, lime, 'plaster')
  // Exposed tie beams, joists and unpainted board ceiling.
  for (let i = 0; i <= 9; i++) box(0.287 + i * 0.622, 3.109, -3.122, 0.091, 0.146, 6.577, old)
  for (const k of [-6.236, -3.63, -0.031]) {
    box(3.138, 2.976, k, 6.023, 0.215, 0.203, old)
    box(3.138, 2.874, k, 6.031, 0.037, 0.231, oak)
    for (const [a, s] of [
      [0.212, 1],
      [6.028, -1],
    ]) {
      post(a, k, 0, 2.913, 0.156, oak)
      b.beam([a, 2.15, k], [a + s * 0.734, 2.906, k], 0.121, 0.096, oak)
    }
  }
  for (const [x, k, w, angle] of [
    [0.197, -3.13, 6.39, PI / 2],
    [6.065, -3.13, 6.39, -PI / 2],
    [3.126, 0.096, 5.97, PI],
    [3.126, -6.296, 5.97, 0],
  ]) {
    b.local(x, 0, k, angle, () => {
      box(0, 0.081, 0.031, w, 0.161, 0.078, old)
      box(0, 0.74, 0.038, w, 0.116, 0.091, oak)
      for (let i = -2; i <= 2; i++) post(i * 1.25, 0.034, 0.127, 0.709, 0.083, oak)
      for (const [y, h, c] of [
        [2.78, 0.132, oak],
        [2.69, 0.051, elm],
      ])
        box(0, y, 0.048, w, h, 0.122, c)
    })
  }
  for (const x of [0.534, 1.427, 4.82, 5.889]) post(x, 0.029, 0.701, 2.719, 0.097, oak)
  for (const k of [-0.93, -3.611, -5.937]) post(6.017, k, 0.705, 2.729, 0.105, oak)
  post(0.248, -1.165, 0.716, 2.726, 0.116, oak)
  box(3.127, 0.871, -0.01, 3.407, 0.088, 0.341, elm)
  box(5.993, 0.87, -2.28, 0.211, 0.074, 2.634, elm)
  // Door into shared upper passage, with a simple thumb latch.
  b.local(1.46, 0, -6.296, 0, () => {
    box(0, 1.118, 0.107, 1.456, 2.236, 0.054, old)
    for (let i = -3; i <= 3; i++)
      box(0.181 * i, 1.088, 0.133, 0.176, 2.156, 0.046, mul(oak, 0.93 + 0.228 * R()))
    for (const s of sides) post(s * 0.713, 0.135, 0, 2.323, 0.149, old)
    box(0, 2.239, 0.164, 1.596, 0.136, 0.177, old)
    box(0, 2.318, 0.192, 1.734, 0.056, 0.168, elm)
    for (let y of [0.359, 1.818]) {
      box(-0.312, y, 0.165, 0.668, 0.047, 0.017, grey, 'metal')
      for (let j = 0; j < 4; j++) b.ball(-0.56 + j * 0.161, y, 0.179, 0.022, 0.021, 0.011, brass)
    }
    box(0.548, 0.996, 0.17, 0.069, 0.187, 0.024, grey, 'metal')
    box(0.563, 1.012, 0.214, 0.212, 0.026, 0.043, grey, 'metal')
    b.ball(0.477, 1.009, 0.258, 0.061, 0.052, 0.056, brass)
  })
  // A rail at the bed foot for a spare mantle and a soft cap.
  b.local(0.246, 0, -4.854, PI / 2, () => {
    box(0, 1.74, 0.048, 1.68, 0.109, 0.067, oak)
    for (let j = -2; j <= 2; j++)
      b.rod([0.318 * j, 1.73, 0.072], [0.318 * j, 1.79, 0.213], 0.018, edge, 7, 0.025)
    const fold = (i, j) => [
      -0.314 + (i / 14 - 0.5) * (0.072 + j * 0.205),
      1.761 - 0.351 * j - 0.05 * cos(i * 1.69),
      0.143 + 0.069 * cos(i * 2) + 0.064 * sin(j * 0.884),
    ]
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 4; j++)
        b.face(
          fold(i, j),
          fold(i + 1, j),
          fold(i + 1, j + 1),
          fold(i, j + 1),
          i % 3 ? 0xa44936 : 0x8b3325,
          'cloth',
        )
    b.ball(0.331, 1.68, 0.222, 0.338, 0.361, 0.133, 0x484136, [0.138, 0, 0.151])
    b.ball(0.314, 1.53, 0.236, 0.364, 0.09, 0.179, 0x3b302b, [0.138, 0, 0.151])
  })
}

// A little additional occlusion under the furniture and slow motes caught
// in the casement light. Reuse the district's clock and weather uniforms.
function atmosphere(root, x, z, furniture, R) {
  const map = texture(384, 384, (g, n) => {
    g.scale(n / 6, n / 6.3)
    g.translate(-0.14, 0)
    for (const [u, v, w, d] of furniture) {
      g.save()
      g.translate(u, -v)
      g.scale(w * 0.73 + 0.117, d * 0.69 + 0.177)
      const c = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      c.addColorStop(0, '#170801b7')
      c.addColorStop(0.51, '#20110561')
      c.addColorStop(1, '#24120600')
      g.fillStyle = c
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
  })
  const quad = new T.Mesh(
    new T.PlaneGeometry(6, 6.3),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  quad.position.set(x + 3.14, 3.205, z - 3.15)
  quad.rotation.x = -PI / 2
  quad.material.map.repeat.y = -1
  root.add(quad)
  const dust = []
  for (let i = 0; i < 128; i++) dust.push(x + 1.86 + R() * 4, 3.31 + R() * 2.09, z - 0.126 - R() * 3.14)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  root.add(
    new T.Points(
      geo,
      new T.ShaderMaterial({
        uniforms: { wind, glow, wet },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
      uniform float wind;
      varying float strength;
      void main(){
        float t=position.x*27.+wind*.59;
        vec3 p=position+.14*vec3(cos(1.2*t),sin(t*.86),cos(t));
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(3.4/max(.1,-view.z),.6,2.1);
        strength=(.28+.26*sin(t*1.94))*smoothstep(.45,.94,-view.z);
      }
    `,
        fragmentShader: `
      varying float strength;
      uniform float glow,wet;
      void main(){gl_FragColor=vec4(1.,.75,.41,strength*(1.-.73*glow)*(1.-.6*wet));}
    `,
      }),
    ),
  )
}

export function chamber(b, { root, x, z, lamps, random }) {
  const furniture = [
    [1.051, -2.5, 1.344, 2.224, true],
    [5.34, -2.2, 0.826, 1.862, false],
    [4.589, -2.19, 0.427, 0.486, false],
    [5.605, -4.321, 0.625, 1.205, false],
    [4.31, -5.91, 1.96, 0.821, true],
    [0.371, -4.854, 0.328, 1.714, false],
  ]
  const write = scratch(b)
  carpentry(b, random)
  cot(b)
  boxAndBasin(b)
  smallThings(b, random)
  rushes(b)
  hearth(b, random)
  desk(b, random, (u, v, y) => lamps.push([[x + 5.34 - v, 3.2 + y, z - 2.2 + u], 0.635]))
  lamps.push([[x + 4.31, 3.697, z - 5.45], 1.267])
  atmosphere(root, x, z, furniture, random)
  return {
    write,
    entry: [1.46, -5.23, 2.53, 0.06],
    bounds: [0.2, -6.3, 6.08, -0.03],
    door: [1.46, -6.3],
    window: [3.43, -0.03],
    furniture,
    desk: [5.34, -2.2],
    view: [4.42, 4.933, -2.1],
    focus: [5.34, 4.028, -2.2],
  }
}
