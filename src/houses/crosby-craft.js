// Local +Z faces the viewer. The glazing, carved ribs and pavement follow
// the survey. Painted colours and patterns are interpretations for the game.
import * as T from 'three'
import { texture, glow, wet, wind } from '../places/craft.js'
import { rng } from '../motion.js'

const { PI, cos, sin } = Math
const both = [-1, 1]
const pale = 0xf4dfb8,
  dark = 0x42271f,
  oak = 0x764024,
  maple = 0xb27a44
const stone = 0xd9bb92,
  shadow = 0x897161,
  bronze = 0xa16b2c,
  gold = 0xedb652

// Paint the full-resolution maps in strips. The two broad waves of
// pigment use sin(x+y), with the column terms shared across rows.
function* pigment(g, n, r, wool) {
  const image = g.getImageData(0, 0, n, n)
  const data = image.data
  const sx = new Float64Array(n), cx = new Float64Array(n)
  const dx = new Float64Array(n), ex = new Float64Array(n)
  for (let x = 0; x < n; x++) {
    sx[x] = sin(x * (wool ? 2 : 0.088))
    cx[x] = cos(x * (wool ? 2 : 0.088))
    dx[x] = sin(x * 0.014)
    ex[x] = cos(x * 0.014)
  }
  for (let y = 0, p = 0; y < n; y++) {
    if (y % 48 === 0) yield
    const a = wool ? y : sin(y * 0.12) * 2.5
    const c = cos(a), s = sin(a)
    const u = cos(y * 0.041), v = sin(y * 0.041)
    const thread = 9 * cos(y * PI)
    for (let x = 0; x < n; x++, p += 4) {
      const wave = sx[x] * c + cx[x] * s
      const k = 15 * (r() - 0.5) + (wool
        ? thread + 12 * wave
        : 6 * wave + 5 * (dx[x] * u + ex[x] * v))
      data[p] += k
      data[p + 1] += k
      data[p + 2] += k
    }
  }
  g.putImageData(image, 0, 0)
}

function lozenges(g, n) {
  const r = rng(1466)
  const tile = n / 10
  g.fillStyle = '#685347'
  g.fillRect(0, 0, n, n)
  for (let j = 0; j <= 20; j++)
    for (let i = 0; i <= 10; i++) {
      const x = (i + (j % 2) / 2) * tile,
        y = (j * tile) / 2
      g.save()
      g.translate(x, y)
      g.rotate(PI / 4)
      const a = tile * 0.34
      g.fillStyle = '#fff3d1'
      g.fillRect(-a - 0.8, -a - 0.8, 2 * a + 0.8, 2 * a + 0.8)
      g.fillStyle = ['#b29f80', '#baa788', '#d8c3a3', '#ccaf8a', '#aea08b', '#c2ac8c'][Math.floor(r() * 6)]
      g.fillRect(-a, -a, 2 * a, 2 * a)
      for (let f = 0; f < 25; f++) {
        g.fillStyle = f % 2 ? '#61432b14' : '#fffedd23'
        g.fillRect((r() - 0.5) * 2 * a, (r() - 0.5) * 2 * a, 1 + r() * 9, r() * 2)
      }
      g.restore()
    }
  for (const d of [0, PI / 2]) {
    g.save()
    g.translate(n / 2, n / 2)
    g.rotate(d)
    for (const s of both) {
      g.fillStyle = '#5b493a'
      g.fillRect(-n / 2, (s * n) / 2 - 23, n, 46)
      g.fillStyle = '#8c7f70'
      g.fillRect(-n / 2, (s * n) / 2 - 19, n, 38)
      g.fillStyle = '#e1cc9e'
      g.fillRect(-n / 2, s * (n / 2 - 18), n, 2)
      g.fillStyle = '#634d45'
      for (let i = -2; i < 3; i++) g.fillRect((n * i) / 4, (s * n) / 2 - 19, 2, 38)
    }
    g.restore()
  }
  return r
}

// Leaded diamond quarries. Pale amber and blue border strips reflect into
// the cool light on the paving below. Keep the night view translucent in tone.
function glazing(g, n) {
  const r = rng(1501)
  g.fillStyle = '#23363c'
  g.fillRect(0, 0, n, n)
  const a = n / 8,
    h = n / 6
  for (let i = 0; i < 9; i++)
    for (let j = 0; j <= 12; j++) {
      const x = a * (i + 0.5 * (j % 2)),
        y = (h * j) / 2
      g.fillStyle = ['#f4eabe', '#c6e6df', '#aacfcf', '#d6e1c9', '#b7d9d3'][Math.floor(r() * 5)]
      g.beginPath()
      g.moveTo(x, y - h / 2 + 2.5)
      g.lineTo(x + a / 2 - 2, y)
      g.lineTo(x, y + h / 2 - 2.5)
      g.lineTo(x - a / 2 + 2, y)
      g.fill()
      g.fillStyle = '#f8d180'
      g.beginPath()
      g.arc(x + a / 2, y, 3.6, 0, 2 * PI)
      g.fill()
    }
  for (const x of [0, n - 17]) {
    g.fillStyle = '#223543'
    g.fillRect(x, 0, 17, n)
    for (let j = 0; j < 12; j++) {
      g.fillStyle = j % 2 ? '#f4ae4e' : '#9a342a'
      g.fillRect(x + 2, (j * n) / 12, 13, 39)
    }
  }
  return r
}

function brocade(g, n) {
  g.fillStyle = '#862327'
  g.fillRect(0, 0, n, n)
  for (let j = 0; j <= 4; j++)
    for (let i = 0; i <= 4; i++) {
      g.save()
      g.translate(((i + (j % 2) / 2) * n) / 4, (j * n) / 4)
      const design = new Path2D(
        'M0-63 C28-39 19-24 61 0 C26 28 24 44 0 63 C-30 39-21 26-61 0 C-28-26-22-42 0-63Z',
      )
      g.fillStyle = '#561c28'
      g.fill(design)
      g.lineWidth = 3
      g.strokeStyle = '#d69b48'
      g.stroke(design)
      for (let k = 0; k < 4; k++) {
        g.rotate(PI / 2)
        g.fillStyle = '#b26137'
        g.fill(new Path2D('M0-47 C-8-31-30-18 0-8 C27-22 9-33 0-47Z'))
        g.fillStyle = '#efbe60'
        g.fill(new Path2D('M0-37 L-5-20 L0-13 L5-20Z'))
        g.fillRect(16, 16, 5, 5)
      }
      g.fillStyle = '#ffdc9c'
      g.beginPath()
      g.arc(0, 0, 5, 0, 2 * PI)
      g.fill()
      g.restore()
    }
  return rng(117)
}

export function* finishes() {
  function* finish(n, draw) {
    let wash
    const map = texture(n, n, (g) => {
      const random = draw(g, n)
      wash = pigment(g, n, random, draw === brocade)
    })
    yield
    yield* wash
    return new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, map, shininess: 12 })
  }
  const lights = yield* finish(512, glazing)
  lights.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { night: glow, shower: wet })
    s.fragmentShader =
      'uniform float night,shower;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight = diffuseColor.rgb * mix(vec3(1.52,1.65,1.58)*(1.-.43*shower),vec3(.113,.151,.21),night) + .18*outgoingLight;\n#include <opaque_fragment>',
      )
  }
  const sunlight = new T.MeshBasicMaterial({
    map: texture(512, 512, (g, n) => {
      g.filter = 'blur(6px)'
      g.fillStyle = '#fff3cf'
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * 224 + 40,
            y = j * 118 + 29
          g.beginPath()
          g.roundRect(x, y, 206, 108, j === 0 ? [78, 78, 0, 0] : 0)
          g.fill()
        }
    }),
    vertexColors: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
  })
  sunlight.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { night: glow, shower: wet })
    s.fragmentShader =
      'uniform float night,shower;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        'diffuseColor.a *= (1.-night)*(1.-.75*shower);\n#include <opaque_fragment>',
      )
  }
  yield
  return {
    lights,
    coals: flames(),
    arms: yield* finish(1024, achievement),
    lozenges: yield* finish(1024, lozenges),
    brocade: yield* finish(512, brocade),
    sunlight,
  }
}

export function floor(b, x, z, X, Z, y, skin, c = 0xffffff) {
  const u = skin === 'lozenges' ? [2, 4] : [(X - x) / 2.4, (Z - z) / (skin === 'wood' ? 0.74 : 2.1)]
  b.face([x, y, Z], [X, y, Z], [X, y, z], [x, y, z], c, skin, u)
}

export function spill(b, x, z, width, depth, h = 0.045, skew = 0.4) {
  b.face(
    [x, h, z],
    [x + skew, h, z + width],
    [x + skew + depth, h, z + width - 0.54],
    [x + depth, h, z - 0.54],
    0xf2dfba,
    'sunlight',
    [1, 1],
    [0.82, 0.97, 0.47, 0.38],
  )
}

// A flattened pointed curve, with narrower returns on the jambs.
export function arch(b, w, y, rise, z, size, c, skin = 'base') {
  for (const s of both) {
    let last = [(s * w) / 2, y, z]
    for (let j = 1; j <= 5; j++) {
      const t = (j * PI) / 10
      const p = [((s * w) / 2) * cos(t), y + rise * (0.68 * sin(t) + 0.32 * (1 - cos(t))), z]
      b.beam(last, p, size, size, c, skin)
      last = p
    }
  }
}

export function surround(b, width, h) {
  const a = width / 2
  for (const s of both) {
    b.box(s * (a + 0.1), h / 2, 0.216, 0.202, h, 0.125, stone)
    b.box(s * (a + 0.048), h / 2, 0.279, 0.059, h, 0.074, pale)
    b.box(s * (a + 0.121), 0.25, 0.25, 0.225, 0.5, 0.181, shadow)
    b.box(s * (a + 0.11), h - 0.019, 0.267, 0.26, 0.126, 0.15, pale)
  }
  b.box(0, h + 0.193, 0.238, width + 0.43, 0.394, 0.096, stone)
  b.box(0, h + 0.408, 0.25, width + 0.55, 0.105, 0.18, pale)
  arch(b, width + 0.13, h - 0.07, 0.355, 0.319, 0.063, pale)
  arch(b, width + 0.226, h - 0.07, 0.448, 0.306, 0.066, shadow)
  b.box(0, 0.003, 0, width, 0.022, 0.53, shadow, null, 'stone')
}

export function windowLights(b, w, h, n = 2, blind = false) {
  const dx = w / n
  b.box(0, h / 2, 0.03, w + 0.06, h, 0.086, shadow)
  for (let i = 0; i < n; i++) {
    const x = dx * (i - (n - 1) / 2)
    const darkened = blind === true || (blind === 'half' && i === 0)
    b.wall(
      [x - dx / 2, 0.081],
      [x + dx / 2, 0.081],
      0.041,
      h - 0.03,
      darkened ? 0xcab79b : 0xeff9ee,
      darkened ? 'stone' : 'lights',
      [0.66, 0.66, 1, 1],
      [1, h / 0.99],
    )
    const crown = h - dx * 0.65
    b.local(x, 0, 0, 0, () => arch(b, dx - 0.06, crown, dx * 0.59, 0.13, 0.054, stone))
    for (const s of both) {
      b.beam(
        [x + s * dx * 0.46, crown, 0.134],
        [x + s * dx * 0.19, crown + dx * 0.138, 0.14],
        0.061,
        0.05,
        pale,
        'base',
      )
      b.beam([x + s * dx * 0.19, crown + dx * 0.138, 0.14], [x, h - 0.115, 0.14], 0.04, 0.045, pale, 'base')
    }
  }
  for (let i = 0; i <= n; i++)
    b.box(i * dx - w / 2, h / 2, 0.126, i === 0 || i === n ? 0.12 : 0.087, h + 0.05, 0.185, stone)
  for (const v of [-0.042, h + 0.048]) b.box(0, v, 0.115, w + 0.21, 0.121, 0.28, pale)
  const cross = h > 5 ? [0.335, 0.678] : [0.649]
  for (const t of cross) b.box(0, h * t, 0.152, w, 0.073, 0.123, pale)
  for (let j = 0.63; j < h - 0.52; j += 0.69) b.box(0, j, 0.092, w, 0.022, 0.035, 0x554438)
}

export function panel(b, length, height, n, painted = false) {
  const dx = length / n
  b.box(0, height / 2, 0.021, length, height, 0.05, dark, null, 'wood')
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * dx
    b.box(x, height / 2, 0.053, dx - 0.056, height - 0.185, 0.048, oak, null, 'wood')
    b.box(x, height / 2, 0.081, dx - 0.148, height - 0.31, 0.031, painted ? 0x235054 : 0x8d5535, null, 'wood')
    for (const s of both)
      b.box(
        x + s * (dx / 2 - 0.066),
        height / 2,
        0.081,
        0.024,
        height - 0.211,
        0.043,
        painted ? bronze : 0xad7543,
      )
    if (painted) b.box(x, height * 0.51, 0.121, 0.132, 0.132, 0.035, gold, [0, 0, PI / 4])
  }
  for (const h of [0.09, height - 0.08]) b.box(0, h, 0.096, length, 0.071, 0.119, oak, null, 'wood')
  b.box(0, height, 0.11, length + 0.048, 0.064, 0.162, maple)
}

export function screen(b, house) {
  // Two openings into the hall, each flanked by a narrow carved post.
  const mid = -40.585,
    z = 28.15
  for (const [x, width] of [
    [-44.4, 0.6],
    [mid, 3.43],
    [-36.77, 0.6],
  ]) {
    b.box(x, 1.74, z, width, 3.45, 0.17, dark, null, 'wood')
    house.box(x, z, width, 0.3, 0, 3.53)
    for (const d of both)
      b.local(x, 0.04, z + d * 0.09, d > 0 ? 0 : PI, () => {
        panel(b, width, 1.21, Math.round(width / 0.58))
        b.local(0, 1.243, 0, 0, () => panel(b, width, 1.63, Math.round(width / 0.58), true))
      })
  }
  for (const x of [-43.2, -37.97]) {
    for (const s of both) {
      b.box(x + s * 0.9, 1.47, z, 0.18, 2.94, 0.475, oak, null, 'wood')
      b.box(x + s * 0.9, 2.22, z, 0.243, 0.18, 0.51, maple)
    }
    for (const s of both)
      b.local(x, 0, 0, 0, () => arch(b, 1.76, 2.22, 0.54, z + s * 0.149, 0.124, maple, 'wood'))
    house.box(x, z, 1.87, 0.35, 2.46, 3.74)
  }
  b.box(mid, 3.14, z, 8.25, 0.75, 0.39, oak, null, 'wood')
  for (const h of [2.79, 3.39, 3.64, 4.52]) b.box(mid, h, z, 8.29, 0.13, 0.57, maple, null, 'wood')
  for (let i = -7; i <= 7; i++) {
    const x = mid + 0.54 * i
    b.box(x, 3.1, z, 0.358, 0.358, 0.409, 0x1a393a, [0, 0, PI / 4])
    for (const s of both) b.cyl(x, 3.1, z + s * 0.221, 0.083, 0.134, 0.078, gold, 8, [PI / 2, 0, 0])
  }
  for (let i = -20; i <= 20; i++)
    b.lathe(
      mid + i * 0.2,
      3.72,
      z,
      [
        [0, 0.072],
        [0.09, 0.072],
        [0.13, 0.042],
        [0.25, 0.06],
        [0.58, 0.033],
        [0.68, 0.062],
        [0.76, 0.064],
      ],
      oak,
      6,
    )
}

// Eight bays by four divisions, with 27 pendant positions including the
// ends. See Caröe, pp. 58–60, plates 10–12, 28, 29. The tracery is reduced
// to the outlines visible from below. The roof ends at the gallery face.
export function* vault(b, mid, z0, width, pitch) {
  const x = (i) => mid + ((i - 2) * width) / 4
  const z = (i) => z0 + pitch * i
  const y = (i) => 9.28 + 1.24 * (1 - ((i - 2) / 2) ** 2)
  for (let i = 0; i < 16; i++) {
    const a = i / 4,
      c = (i + 1) / 4
    b.face(
      [x(a), y(a), z(0)],
      [x(c), y(c), z(0)],
      [x(c), y(c), z(8)],
      [x(a), y(a), z(8)],
      i % 2 ? 0x94603d : 0x865234,
      'wood',
    )
    b.beam([x(a), y(a) - 0.08, z(0)], [x(a), y(a) - 0.08, z(8)], 0.115, i % 2 ? 0.08 : 0.151, dark)
    if (i % 4 === 0) b.box(x(a), y(a) - 0.16, z(4), 0.067, 0.066, pitch * 8, maple, null, 'wood')
  }
  for (let j = 0; j <= 16; j++) {
    if (j % 4 === 0) yield
    for (let i = 0; i < 8; i++) {
      const a = i / 2,
        c = (i + 1) / 2
      b.beam([x(a), y(a) - 0.11, z(j / 2)], [x(c), y(c) - 0.11, z(j / 2)], 0.179, j % 2 ? 0.066 : 0.17, dark)
      if (j % 2 === 0)
        b.beam([x(a), y(a) - 0.209, z(j / 2)], [x(c), y(c) - 0.209, z(j / 2)], 0.061, 0.068, maple)
      if (i && (j % 2 || i % 2)) b.cyl(x(a), y(a) - 0.228, z(j / 2), 0.131, 0.068, 0.124, bronze, 6)
    }
    if (j % 2) continue
    for (let i = 0; i <= 4; i++) {
      const px = x(i),
        pz = z(j / 2),
        py = y(i)
      if (i === 0 || i === 4) {
        if (!(i === 0 && j === 6))
          b.lathe(
            px,
            py - 1.42,
            pz,
            [
              [0, 0.05],
              [0.17, 0.131],
              [0.55, 0.16],
              [0.66, 0.28],
              [0.83, 0.22],
              [1.24, 0.3],
              [1.38, 0.37],
            ],
            stone,
            8,
          )
        continue
      }
      b.lathe(
        px,
        py - 1.39,
        pz,
        [
          [0, 0.014],
          [0.099, 0.094],
          [0.19, 0.061],
          [0.235, 0.179],
          [0.31, 0.156],
          [0.385, 0.217],
          [0.49, 0.095],
          [1.22, 0.17],
        ],
        oak,
        10,
        1,
        0.18,
      )
      for (const h of [0.96, 1.17]) b.cyl(px, py - h, pz, 0.16, 0.15, 0.052, gold, 8)
      b.ball(px, py - 1.35, pz, 0.171, 0.177, 0.171, bronze, null, 6)
      if (j < 16)
        b.local(px, py - 1.0, pz + pitch / 2, PI / 2, () => arch(b, pitch, 0, 0.79, 0, 0.133, oak, 'wood'))
    }
    for (let i = 0; i < 4; i++) {
      const a = y(i) - 1,
        c = y(i + 1) - 1
      const point = (t) => [
        x(i + t),
        a + (c - a) * t + 0.81 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
        z(j / 2),
      ]
      for (let k = 0; k < 8; k++) b.beam(point(k / 8), point((k + 1) / 8), 0.121, 0.131, oak)
    }
  }
  // Over the fifth bay a stopped hexagonal lantern. Its 1593 use is unknown.
  b.cyl(mid, 10.16, z(4.5), 0.71, 0.64, 0.18, dark, 6)
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3
    b.beam([mid, 10.07, z(4.5)], [mid + 0.65 * sin(a), 10.07, z(4.5) + 0.65 * cos(a)], 0.07, 0.073, maple)
  }
  for (const s of both) {
    const px = x(s < 0 ? 0 : 4) - 0.12 * s
    for (const [h, d, c] of [
      [8.87, 0.15, maple],
      [9.1, 0.35, dark],
      [9.31, 0.12, oak],
    ])
      b.box(px, h, z(4), 0.28, d, pitch * 8, c, null, 'wood')
    for (let j = 0; j < 8; j++) {
      b.local(px - s * 0.16, 9.1, z(j + 0.5), (-s * PI) / 2, () => {
        for (let k = -3; k <= 3; k++) {
          const dx = (k * pitch) / 7
          b.box(dx, 0, 0, 0.173, 0.173, 0.026, maple, [0, 0, PI / 4])
          b.cyl(dx, 0, 0.026, 0.091, 0.077, 0.052, bronze, 6, [PI / 2, 0, 0])
        }
        if (s > 0 || (j !== 2 && j !== 3)) arch(b, pitch, -0.91, 0.61, -0.056, 0.122, oak, 'wood')
      })
    }
  }
}

// The three central faces and half the south face are glazed. A short return
// against the northern range has matching stone panels. The six angular
// shafts rise to intersecting liernes and a boss with a helm and mantling.
export function bayWindow(b, house, x, z, r) {
  const shoulder = r * (Math.SQRT2 - 1)
  const h = 7.71,
    a = x - 2 * shoulder
  const pts = [
    [x, z - r],
    [a, z - r],
    [a - r + shoulder, z - shoulder],
    [a - r + shoulder, z + shoulder],
    [a, z + r],
    [x, z + r],
  ]
  const crown = [x - 1.02, 8.31, z]
  const inner = pts.map(([u, v]) => [crown[0] + 0.42 * (u - crown[0]), 8.2, z + 0.42 * (v - z)])
  // Close the fan over the entrance to the bay and cap the ridge.
  b.face([x, h, z - r], [x, h, z + r], [x, 8.5, z + r], [x, 8.5, z - r], stone, 'plaster')
  b.face([x, h, z - r], [x, h, z + r], crown, crown, pale, 'plaster')
  b.face([x, h, z - r], inner[0], crown, crown, stone, 'plaster')
  b.face([x, h, z + r], inner[5], crown, crown, stone, 'plaster')
  for (let i = 0; i < 5; i++) {
    const p = pts[i],
      q = pts[i + 1]
    b.along(p, q, 0, (span) => {
      b.box(0, h / 2 + 0.34, -0.087, span + 0.09, h + 0.76, 0.171, pale, null, 'stone')
      b.local(0, 0.87, 0, 0, () => windowLights(b, span - 0.149, 6.31, 2, i === 0 || (i === 4 && 'half')))
      b.local(0, 0.87, -0.17, PI, () =>
        windowLights(b, span - 0.146, 6.31, 2, i === 0 || (i === 4 && 'half')),
      )
      for (const t of [0.12, 0.74, 7.55, 8.29]) b.box(0, t, -0.08, span + 0.13, 0.16, 0.392, stone)
    })
    // Short chords keep the cylinder collision near the angled wall.
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.21)
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n
      house.box(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0.221, 0.221, 0, 8.4)
    }
    const u = [p[0], h, p[1]],
      v = [q[0], h, q[1]]
    b.face(u, v, inner[i + 1], inner[i], pale, 'plaster')
    b.face(inner[i], inner[i + 1], crown, crown, stone, 'plaster')
    for (const [l, m] of [
      [u, inner[i + 1]],
      [v, inner[i]],
      [inner[i], inner[i + 1]],
    ])
      b.beam(l, m, 0.062, 0.062, shadow, 'base')
    b.face([p[0], 0.04, p[1]], [q[0], 0.04, q[1]], [x, 0.04, z], [x, 0.04, z], 0xe0c9a6, 'stone')
  }
  for (const [i, [u, v]] of pts.entries()) {
    b.cyl(u, h / 2, v, 0.126, 0.151, h, stone, 8)
    for (const y of [0.3, 0.68, 6.63, 7.42]) b.cyl(u, y, v, 0.214, 0.203, 0.124, pale, 8)
    b.beam([u, h, v], inner[i], 0.128, 0.128, stone, 'base')
    b.beam(inner[i], crown, 0.121, 0.121, stone, 'base')
    b.ball(...inner[i], 0.191, 0.186, 0.191, gold, null, 6)
  }
  b.local(crown[0], crown[1] - 0.48, z, PI / 2, () => {
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.12],
        [0.088, 0.243],
        [0.126, 0.211],
        [0.171, 0.213],
        [0.302, 0.191],
        [0.343, 0.088],
      ],
      0xa19579,
      10,
    )
    b.box(0, 0.192, 0.208, 0.359, 0.067, 0.075, dark)
    b.cyl(0, 0.33, 0, 0.186, 0.174, 0.049, gold, 10)
    b.ball(0, 0.42, 0, 0.285, 0.113, 0.16, pale)
    b.ball(-0.139, 0.482, 0, 0.151, 0.128, 0.138, pale)
    for (const d of both) {
      b.cyl(-0.129, 0.506, d * 0.067, 0.053, 0.041, 0.033, gold, 7, [PI / 2, 0, 0])
      b.rod([d * 0.1, 0.4, 0], [d * 0.115, 0.345, 0], 0.016, pale)
    }
    for (const s of both)
      for (let k = 0; k < 5; k++)
        b.oval(
          s * (0.18 + k * 0.051),
          0.23 - k * 0.052,
          -0.12,
          0.326,
          0.366,
          0.131,
          k % 2 ? gold : 0x81262c,
          [0, 0, s * 0.54],
        )
  })
  b.local(x + 0.042, 7.36, z, PI / 2, () => arch(b, r * 2, 0, 0.91, 0, 0.151, stone))
  spill(b, x - 1.47, z - 1.24, 2.61, 4.6)
}

// The three silver rams and ermine chevron are from Crosby's monument in
// St Helen's, described on p. 16. This painted decoration is conjectural.
function achievement(g, n) {
  const ink = '#231f24',
    gilt = '#efbf60',
    pale = '#efe3bf'
  function form(d, fill, stroke = ink, width = 4) {
    const p = new Path2D(d)
    if (fill) {
      g.fillStyle = fill
      g.fill(p)
    }
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke(p)
  }
  function ram(x, y) {
    g.save()
    g.translate(x, y)
    g.scale(-1, 1)
    form('M-58 2 L-31 36 L-14 1 L2 9 L9 34 L53 51 L40 61 L-1 48 L-16 22 L-39 46 L-62 25Z', '#cfc4a5')
    form(
      'M-74-29 Q-103-35-103-20 Q-94-8-82-22 C-87 1-70 28-43 21 L9 19 Q31 15 42 4 L57-29 Q85-32 87-55 Q85-74 70-77 C37-96 23-36 8-35 C-23-29-43-48-74-29Z',
      pale,
    )
    form('M-71-11 L-64 28 L-81 55 H-52 L-52 47 L-36 28 L-25 7 M19-6 L28 26 L14 63 H34 L51 20 L39-13', pale)
    form('M-79 53 L-85 61 L-56 61 L-53 53Z M14 56 L10 67 H29 L35 56Z M35 56 L47 66 L56 52 L45 48Z', gilt)
    form('M70-68 L96-41 L87-32 L68-39 L42-51', pale)
    form('M77-60C77-106 11-86 34-52C48-37 69-57 55-68Q62-51 46-56C35-76 72-85 69-59Z', gilt)
    form('M74-56l4 5M90-43l-6 4', null, ink, 4)
    for (let k = 0; k < 5; k++) {
      g.translate(16, 0)
      form('M-78-17q7 12 13-1M-72-4q7 12 13 0', null, '#aa9468', 2)
    }
    g.restore()
  }
  g.lineJoin = g.lineCap = 'round'
  g.fillStyle = '#173735'
  g.fillRect(0, 0, n, n)
  g.translate(n / 2, n / 2)
  for (const s of both) {
    g.save()
    g.scale(s, 1)
    form(
      'M45 435 C215 413 523 193 414-109 C392-182 346-194 360-342 C365-407 476-395 436-321 C416-309 412-348 418-354 C378-355 409-232 457-252 L433-178 Q478-144 462-84 Q428-154 407-115 C587 195 237 446 45 435Z',
      '#92633c',
      gilt,
      5,
    )
    for (let j = 0; j < 11; j++) {
      g.save()
      g.rotate(0.158 * j - 0.469)
      g.translate(0, -435)
      form('M0 0q-36-41-68 2q31 42 68-2Z', j % 2 ? '#be873e' : '#8c342b', gilt, 3)
      form('M0 0h-58', null, pale, 2)
      g.restore()
    }
    for (let j = 0; j < 8; j++) {
      g.save()
      g.rotate(j * 0.162 - 0.22)
      g.translate(451, 0)
      form('M0 0q58 26-8 61q-41-35 8-61Z', '#ab743c', gilt, 3)
      g.restore()
    }
    g.restore()
  }
  form('M-303-317 Q-105-289 0-327 Q105-289 303-317 L276 33 Q258 233 0 340 Q-258 233-276 33Z', ink, gilt, 18)
  form(
    'M-284-299 Q-105-271 0-309 Q105-271 284-299 L258 36 Q242 221 0 319 Q-242 221-258 36Z',
    null,
    '#a8693a',
    4,
  )
  form('M-268-27 L0-187 L268-27 L257 73 L0-91 L-257 73Z', pale)
  for (let j = -5; j <= 5; j++) {
    g.save()
    g.translate(47 * j, -142 + Math.abs(j) * 28)
    form('M0-7L-10 18L-3 13L0 21L4 12L10 18Z', ink)
    form('M-7-9h-3M7-9h3M0-17v-2', null, ink, 7)
    g.restore()
  }
  ram(-158, -184)
  ram(158, -184)
  ram(0, 104)
  g.setTransform(1, 0, 0, 1, 0, 0)
  return rng(1475)
}

// The tongues share the street animation clock. Three groups of low flames
// in each grate move independently over the fuel.
function flames() {
  const m = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  m.onBeforeCompile = (s) => {
    s.uniforms.seconds = wind
    s.vertexShader =
      'varying vec3 coal;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ncoal=vec3(uv,position.z+position.x);',
      )
    s.fragmentShader =
      'uniform float seconds; varying vec3 coal;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float t = seconds*4.1+coal.z*6.;
      float y = coal.y;
      float u = coal.x - 0.5 + 0.046*y*sin(t + y*6.);
      float w = abs(2.*u);
      float flux = sin(42.*u-t*.7-y*5.)*.118 + cos(27.*u+t+y*3.)*.124 + sin(16.*u-t+y*4.)*.084;
      float line = max(.14, .62 + flux - w*w*.48);
      float edge = 1.-smoothstep(.1*line, line+.07, y);
      float flame = edge*(1.-smoothstep(.65,1.,w))*smoothstep(.01,.25,y);
      diffuseColor.a = flame*.92;
      outgoingLight = mix(vec3(.8,.015,.003),vec3(1.,.76,.15),smoothstep(.42,1.,flame));
      #include <opaque_fragment>
    `,
      )
  }
  return m
}
