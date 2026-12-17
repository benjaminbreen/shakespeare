import * as T from 'three'
import { Batch, vec } from '../players/geometry.js'
import { sheet } from '../players/sculpt.js'
import { rng } from '../motion.js'
import { finish } from './joinery.js'
import { phrase, stroke, cancelLine } from './penmanship.js'
const { PI, cos, sin, min, max, abs } = Math
const sat = (t) => max(0, min(1, t))
const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
const mix = (a, b, t) => a + (b - a) * t
const wave = (t, a, b, c, d) => smooth(t, a, b) - smooth(t, c, d)
const width = 900,
  height = 1180,
  inkX = -0.258,
  inkZ = 0.514
const blank = () => {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c
}
export const initial = ['I sold it for a shirt.', 'My tailor wears it.']
function manuscript(lines) {
  const rnd = rng(1811),
    c = blank(),
    ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(445, 501, 75, 450, 640, 738)
  g.addColorStop(0, '#fff1ca')
  g.addColorStop(0.87, '#efd59c')
  g.addColorStop(1, '#d5a666')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, width, height)
  const paper = ctx.getImageData(0, 0, width, height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4,
        k = (rnd() - 0.5) * 12 + sin(x * 0.89) * 2 + sin(y * 0.09) * 0.75
      for (let j = 0; j < 3; j++) paper.data[i + j] += k - (x % 78 < 2 ? 3 : 0)
    }
  }
  ctx.putImageData(paper, 0, 0)
  for (let i = 0; i < 3800; i++) {
    const x = width * rnd(),
      y = height * rnd()
    ctx.fillStyle = rnd() < 0.4 ? '#ffffdd38' : '#6d4c2815'
    ctx.fillRect(x, y, 1 + 2 * rnd(), 0.8 + 2 * rnd())
  }
  ctx.save()
  ctx.strokeStyle = '#92724055'
  ctx.beginPath()
  ctx.moveTo(139, 158)
  ctx.lineTo(129, 1070)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(836, 166)
  ctx.lineTo(839, 1054)
  ctx.stroke()
  ctx.restore()
  const put = (text, x, y, size, w = width - 54 - x, ink = '#3f2921') =>
    stroke(phrase(text, x, y, w, size), 1, ctx, ink)
  put('The King in his Shirt', 163, 110, 3.25, 606)
  put('Enter the King at his own gate.', 210, 209, 1.74, 578, '#743d2a')
  put('K.', 64, 304, 2.35)
  put('Open, I say.', 161, 304, 2.15)
  put('Por.', 26, 383, 2.28)
  put('Thy name?', 161, 383, 2.24)
  put('K.', 58, 460, 2.18)
  put('Why, man, I am thy King.', 161, 461, 2.1)
  put('Por.', 23, 536, 2.27)
  put('Then where is thy crown?', 161, 539, 2.14)
  put('K.', 62, 681, 2.28)
  put('i', 432, 1130, 2.5)
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = '#36211895'
    ctx.beginPath()
    ctx.arc(775 + rnd() * 75, 980 + rnd() * 84, rnd() ** 3 * 5 + 0.5, 0, 2 * PI)
    ctx.fill()
  }
  const first = phrase(lines[0], 165, 681, 643, 2.48),
    second = phrase(lines[1], 190, 615, 619, 2.21)
  const cross = cancelLine(first)
  const page = blank()
  const p = page.getContext('2d'),
    tx = new T.CanvasTexture(page)
  tx.colorSpace = T.SRGBColorSpace
  tx.anisotropy = 8
  let previous = ''
  function draw(t) {
    const a = sat((t - 2.5) / 5.9),
      b = sat((t - 11.55) / 0.79),
      d = sat((t - 14.8) / 6.07)
    const stamp = [a, b, d].join()
    if (stamp === previous) return
    previous = stamp
    p.drawImage(c, 0, 0)
    if (a > 0) stroke(first, a, p)
    if (b > 0) stroke(cross, b, p, '#241611')
    if (d > 0) stroke(second, d, p, '#2c2019')
    tx.needsUpdate = true
  }
  draw(0)
  return { tx, page, draw, first, second, cross }
}
export function quill(parent) {
  const feather = new T.Group(),
    b = new Batch()
  const axis = (u) => [-0.037 * u * u, 0.335 * u, 0.039 * u * u]
  function edge(u, side, v) {
    const a = axis(u)
    const f = sat((u - 0.218) / 0.782)
    const cut = 1 - 0.24 * Math.pow(Math.max(0, sin(110 * f + side)), 15)
    const w = (side === 1 ? 0.022 : 0.014) * Math.pow(Math.max(0.0001, sin(PI * f)), 0.61) * v * cut
    return [
      a[0] + side * w,
      a[1] + 0.014 * v * (1 - f),
      a[2] + 0.007 * v * v,
      0.9 + 0.09 * sin(u * 384 + side) + 0.25 * v,
    ]
  }
  for (const side of [-1, 1]) {
    sheet(b, 120, 6, (u, v) => edge(0.218 + 0.781 * u, side, v), side === 1 ? 0xffefc5 : 0xdcb678, {
      reverse: side > 0,
    })
    for (let i = 0; i < 54; i++) {
      const u = 0.253 + i / 74
      const p = edge(u, side, 0.96)
      b.rod(axis(u), p.slice(0, 3), 0.00032, i % 4 === 1 ? 0xaf8553 : 0xfff1cd, 4, 0.00012)
    }
  }
  for (let i = 0; i < 19; i++) {
    const u = i / 19
    b.rod(
      axis(u),
      axis((i + 1) / 19),
      i === 0 ? 0.0007 : 0.0039 - 0.0031 * u,
      i === 0 ? 0x3a251a : 0xe6c181,
      10,
      0.0039 - (0.0031 * (i + 1)) / 19,
    )
  }
  b.rod([0, 0, 0], [0.0006, 0.012, 0.0005], 0.00075, 0x261912, 6, 0.0027)
  finish(feather, b)
  parent.add(feather)
  return feather
}
function stillLife(group, Y) {
  const g = new T.Group()
  g.position.y = Y
  group.add(g)
  const b = new Batch(),
    gold = 0xd3a758
  // Ink cup on a small tray
  const x = inkX,
    z = inkZ
  b.lathe(
    x,
    0,
    z,
    [
      [0, 0.053],
      [0.005, 0.058],
      [0.011, 0.053],
      [0.012, 0.032],
      [0.014, 0],
    ],
    0x855524,
    32,
  )
  b.lathe(
    x,
    0,
    z,
    [
      [0.01, 0.035],
      [0.02, 0.045],
      [0.051, 0.049],
      [0.068, 0.033],
      [0.078, 0.029],
      [0.083, 0.035],
      [0.084, 0.022],
      [0.052, 0.022],
    ],
    0x2b3732,
    16,
  )
  for (const [h, r] of [
    [0.018, 0.044],
    [0.029, 0.048],
    [0.056, 0.046],
  ])
    b.cyl(x, h, z, r, r, 0.003, gold, 20)
  b.lathe(
    x,
    0,
    z,
    [
      [0.082, 0.034],
      [0.083, 0.036],
      [0.091, 0.036],
      [0.091, 0.023],
      [0.088, 0.022],
      [0.083, 0.022],
    ],
    gold,
    32,
  )
  b.cyl(x, 0.085, z, 0.022, 0.022, 0.002, 0x120c11, 32)
  // A crescent of reflected window light on the ink.
  for (let i = 0; i < 10; i++) {
    const pt = (a) => [x + 0.018 * sin(a), 0.0861, z + 0.018 * cos(a)]
    b.rod(pt(0.4 + i * 0.138), pt(0.4 + (i + 1) * 0.138), 0.00086, 0x918a81, 5)
  }
  // Stacked books, some letter packets, a wafer and a seal.
  let dy = 0
  for (const [w, d, tilt, c] of [
    [0.288, 0.205, 0.12, 0x693121],
    [0.265, 0.189, -0.16, 0x324835],
    [0.221, 0.156, 0.06, 0x773b22],
  ]) {
    b.local(0.49, dy, 0.628, tilt, () => {
      for (const sy of [0.006, 0.07]) b.box(0, sy, 0, w, 0.011, d, c)
      b.box(0, 0.038, 0, w - 0.012, 0.056, d - 0.013, 0xe3c38d)
      b.box(0, 0.038, d * 0.48, w, 0.075, 0.021, c)
      for (const a of [-0.39, -0.32, 0.32, 0.39])
        b.box(w * a, 0.038, d * 0.48 + 0.012, 0.004, 0.068, 0.003, gold)
      b.box(0, 0.038, d * 0.48 + 0.012, 0.091, 0.034, 0.002, 0x43201b)
      b.box(0, 0.038, d * 0.48 + 0.014, 0.014, 0.014, 0.002, gold, [0, 0, 0.785])
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          b.box(sx * (w * 0.5 - 0.014), 0.077, sz * (d * 0.5 - 0.014), 0.029, 0.003, 0.029, gold)
      b.box(0.074, 0.036, -d * 0.64, 0.011, 0.005, 0.071, 0x8e2d23)
    })
    dy += 0.077
  }
  for (let i = 0; i < 5; i++) {
    b.local(0.468, 0.003 + i * 0.003, 0.337, 0.5 * sin(i * 1.34), () => {
      b.box(0, 0, 0, 0.205, 0.0027, 0.119, 0xecd3a2)
      if (i === 4) {
        for (let j = 0; j < 6; j++)
          b.box(-0.038, 0.0018, j * 0.008 - 0.025, 0.082 + 0.017 * sin(j * 31), 0.0005, 0.0014, 0x806540)
        b.cyl(0.051, 0.005, 0, 0.02, 0.023, 0.008, 0x9a291a, 13)
        b.cyl(0.051, 0.01, 0, 0.017, 0.016, 0.002, 0xc3432b, 13)
        b.box(0.051, 0.006, 0.041, 0.011, 0.002, 0.108, 0xae361b)
      }
    })
  }
  for (let i = 0; i < 4; i++)
    b.box(0.006 - 0.002 * i, 0.001 + i * 0.0011, 0.488, 0.317, 0.001, 0.41, 0xc5a977, [
      0,
      -0.066 + 0.052 * sin(4 * i),
      0,
    ])
  b.lathe(
    -0.489,
    0,
    0.607,
    [
      [0, 0.031],
      [0.012, 0.03],
      [0.018, 0.021],
      [0.032, 0.016],
      [0.065, 0.012],
      [0.094, 0.026],
      [0.095, 0.028],
      [0.1, 0.027],
      [0.106, 0.007],
    ],
    0x44231a,
  )
  b.cyl(-0.489, 0.01, 0.607, 0.032, 0.032, 0.011, gold)
  const cx = -0.682,
    cz = 0.414
  b.lathe(
    cx,
    0,
    cz,
    [
      [0, 0.088],
      [0.013, 0.09],
      [0.016, 0.082],
      [0.028, 0.062],
      [0.032, 0.034],
      [0.052, 0.023],
      [0.094, 0.029],
      [0.106, 0.018],
      [0.138, 0.02],
      [0.143, 0.05],
      [0.151, 0.053],
      [0.154, 0.036],
      [0.184, 0.029],
      [0.191, 0.031],
    ],
    0xa06a2c,
    32,
  )
  for (const yy of [0.02, 0.072, 0.1, 0.153, 0.187])
    b.cyl(
      cx,
      yy,
      cz,
      yy < 0.03 ? 0.077 : yy === 0.153 ? 0.053 : 0.031,
      yy === 0.02 ? 0.08 : 0.029,
      0.006,
      gold,
      24,
    )
  b.cyl(cx, 0.252, cz, 0.018, 0.023, 0.141, 0xffe6b6, 18)
  for (let i = 0; i < 18; i++) {
    let x = cx + 0.018 * sin(i * 2),
      z = cz + 0.018 * cos(i * 2)
    const height = 0.007 + 0.031 * Math.pow(sin(i * 5), 4)
    b.ball(x, 0.312 - height / 2, z, 0.007, height, 0.007, 0xfdd598)
  }
  b.rod([cx, 0.314, cz], [cx + 0.004, 0.337, cz], 0.002, 0x241414)
  finish(g, b)
  const flame = new T.Mesh(new T.SphereGeometry(1, 12, 10), new T.MeshBasicMaterial({ color: 0xffe299 }))
  flame.position.set(cx + 0.003, 0.35, cz)
  const glow = new T.PointLight(0xffa438, 0.38, 1.6, 1.62)
  glow.position.set(cx, 0.391, cz)
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const p = c.getContext('2d'),
    gradient = p.createRadialGradient(48, 48, 3, 48, 48, 48)
  gradient.addColorStop(0, '#fff6adcc')
  gradient.addColorStop(0.32, '#ff982452')
  gradient.addColorStop(1, '#ff771000')
  p.fillStyle = gradient
  p.fillRect(0, 0, 96, 96)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(c),
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  halo.position.copy(flame.position)
  halo.scale.setScalar(0.18)
  g.add(flame, halo, glow)
  const ao = document.createElement('canvas')
  ao.width = ao.height = 128
  const a = ao.getContext('2d'),
    shade = a.createRadialGradient(64, 64, 12, 64, 64, 64)
  shade.addColorStop(0, '#1a0b05d9')
  shade.addColorStop(0.44, '#1a0b0588')
  shade.addColorStop(1, '#1a0b0500')
  a.fillStyle = shade
  a.fillRect(0, 0, 128, 128)
  const sm = new T.MeshBasicMaterial({ map: new T.CanvasTexture(ao), transparent: true, depthWrite: false })
  for (const [x, z, w, d] of [
    [cx, cz, 0.251, 0.264],
    [-0.489, 0.607, 0.112, 0.112],
    [inkX, inkZ, 0.189, 0.189],
    [0.487, 0.626, 0.526, 0.329],
    [0.462, 0.337, 0.38, 0.274],
    [0, 0.488, 0.493, 0.6],
  ]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), sm)
    m.position.set(x - 0.009, 0.00035, z - 0.006)
    g.add(m)
  }
  return (t) => {
    const spark = 1 + 0.08 * sin(t * 14) + 0.04 * sin(t * 22)
    flame.scale.set(0.009, 0.024 * spark, 0.009)
    flame.rotation.z = 0.105 * sin(t * 9)
    glow.intensity = 0.22 * spark
  }
}
export const writing = {
  id: 'write',
  title: 'Draft a scene',
  job: 'Playwright',
  seated: true,
  seconds: 24,
  beats: [
    [0, 'Dip the quill'],
    [2.5, 'Write the line'],
    [8.4, 'Pause to think'],
    [11.55, 'Strike it out'],
    [12.55, 'Take more ink'],
    [14.8, 'Revise the line'],
    [20.87, 'Mouth the line'],
  ],
  build(group, Y, lines = initial) {
    const props = stillLife(group, Y)
    const pg = manuscript(lines)
    const plane = new T.Mesh(
      new T.PlaneGeometry(0.314, 0.412).rotateX(-PI / 2).rotateY(PI),
      new T.MeshStandardMaterial({ map: pg.tx, roughness: 1 }),
    )
    plane.position.set(0, Y + 0.0067, 0.488)
    plane.rotation.y = -0.068
    plane.receiveShadow = true
    group.add(plane)
    const pen = quill(group)
    const ink = vec(inkX, Y + 0.071, inkZ)
    const drop = new T.Mesh(
      new T.SphereGeometry(1, 10, 8),
      new T.MeshStandardMaterial({ color: 0x1d1016, roughness: 0.21 }),
    )
    pen.add(drop)
    function point(line, f) {
      const [x, y, up] = stroke(line, f)
      return vec((0.5 - x / width) * 0.314, 0.001 + 0.0031 * up, (0.5 - y / height) * 0.412)
        .applyEuler(plane.rotation)
        .add(plane.position)
    }
    const A = point(pg.first, 0),
      B = point(pg.first, 1)
    const C = point(pg.cross, 0),
      D = point(pg.cross, 1)
    const E = point(pg.second, 0),
      F = point(pg.second, 1)
    const rest = vec(-0.124, Y + 0.074, 0.4),
      mind = vec(-0.255, Y + 0.309, 0.289)
    function movement(t) {
      const mov = (a, b, lo, hi, arc) => {
        const u = smooth(t, lo, hi),
          v = a.clone().lerp(b, u)
        v.y += arc * sin(PI * u)
        return v
      }
      if (t < 1.04) return mov(rest, ink, 0, 1.04, 0.072)
      if (t < 1.57) return mov(ink, ink, 1.04, 1.57, 0.006)
      if (t < 2.5) return mov(ink, A, 1.57, 2.5, 0.094)
      if (t < 8.4) return point(pg.first, (t - 2.5) / 5.9)
      if (t < 9.54) return mov(B, mind, 8.4, 9.54, 0.05)
      if (t < 10.49) return mind.clone().add(vec(0.004 * sin(t * 8), 0.006 * sin(t * 6), 0))
      if (t < 11.55) return mov(mind, C, 10.49, 11.55, 0.01)
      if (t < 12.34) return point(pg.cross, (t - 11.55) / 0.79)
      if (t < 13.43) return mov(D, ink, 12.34, 13.43, 0.083)
      if (t < 13.9) return mov(ink, ink, 13.43, 13.9, 0.006)
      if (t < 14.8) return mov(ink, E, 13.9, 14.8, 0.082)
      if (t < 20.87) return point(pg.second, (t - 14.8) / 6.07)
      return mov(F, rest, 20.87, 23.01, 0.069)
    }
    const sample = (t) => {
      const think = wave(t, 8.51, 9.41, 10.37, 11.61)
      const recite = wave(t, 20.87, 21.55, 23.25, 24)
      const dip = wave(t, 0, 0.8, 1.61, 2.34) + wave(t, 12.33, 13.36, 13.97, 14.8)
      const strike = wave(t, 11.35, 11.63, 12.25, 12.59)
      const nib = movement(t)
      pg.draw(t)
      props(t)
      const writing = wave(t, 1.75, 2.51, 8.4, 9.19) + wave(t, 13.93, 14.78, 20.9, 21.6)
      pen.position.copy(nib)
      const wet = wave(t, 1.5, 1.72, 2.2, 2.51) + wave(t, 13.82, 14.02, 14.55, 14.81)
      drop.visible = wet > 0.02
      drop.scale.set(0.0029 * wet, 0.0051 * wet, 0.0029 * wet)
      pen.rotation.set(
        -0.31 + 0.18 * dip + 0.19 * think + 0.06 * sin(t * 4),
        0.09 * sin(t * 3.5) + think * (0.18 + 0.43 * sin(t * 5.2)),
        0.625 - 0.55 * dip - (0.54 + 0.07 * sin(t * 5.1)) * think + 0.045 * cos(t * 6.5) + 0.092 * strike,
        'ZXY',
      )
      const grip = vec(0, 0.059, 0).applyQuaternion(pen.quaternion).add(nib)
      const weight = writing + strike
      return {
        body: [
          0.238 + 0.086 * weight - 0.304 * think - 0.151 * recite - 0.027 * dip,
          0.061 * writing - 0.145 * dip + 0.112 * think,
          -0.024 - 0.085 * nib.x + 0.021 * sin(t * 2.3),
        ],
        head: [
          0.338 + 0.056 * weight - 0.535 * think - 0.211 * recite,
          -0.16 * dip + 0.57 * think + nib.x * 1.17 + recite * (0.165 - 0.225 * smooth(t, 21.5, 23.23)),
          0.025 * sin(t * 1.7) + 0.105 * think,
        ],
        right: [grip.x, grip.y, grip.z, 'pinch', 0.54 - 0.42 * dip - 0.33 * think + 0.51 * nib.x],
        left: [
          0.164 + 0.028 * think,
          Y + 0.0076 + 0.006 * think,
          0.366 + 0.036 * recite + 0.006 * sin((t * PI) / 6),
          'flat',
          -0.54,
        ],
        emotion: think > 0.45 ? 'wary' : '',
        blink: wave(t, 8.75, 8.85, 8.87, 8.94),
        gaze:
          0.82 * nib.x +
          0.345 * think +
          recite * (0.23 - 0.37 * smooth(t, 21.32, 23.18) + 0.035 * sin(t * 8)),
        brow: 0.96 * think + 0.45 * recite - 0.45 * strike,
        smile: 0.45 * recite - 0.24 * strike - 0.19 * think,
        jaw: recite * (0.18 + 0.56 * abs(sin(13 * t) * cos(7 * t))),
        nib: nib.toArray(),
        ink: dip > 0.97 && nib.y < Y + 0.084,
        scratch: weight > 0.98 && nib.y < Y + 0.009,
      }
    }
    sample.page = pg.page
    return sample
  },
}
