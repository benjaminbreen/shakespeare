import * as T from 'three'
import { Frame, profile, texture, mul, oak, dark, black, red, yellow, green, lime, plank } from './fabric.js'
import { at, deck, mix, dist, col, ground, along, tiers } from './plan.js'
import { rng } from '../motion.js'
const { PI, sin, cos, abs } = Math,
  tau = PI * 2
const brass = 0xd49a41,
  slate = 0x374645,
  vermilion = 0x99342a
function pigment(map) {
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide, vertexColors: true, roughness: 1 })
}
function painted() {
  // The paint expense is documented. These particular designs are original.
  const R = rng(188)
  function distress(g, w, h) {
    for (let k = 0; k < (w * h) / 7; k++) {
      g.fillStyle = k % 2 ? '#22100421' : '#fffbc021'
      g.fillRect(w * R(), h * R(), 1 + R() * 3, 1 + R() * 1.7)
    }
  }
  function star(g, x, y, r, n = 5) {
    g.beginPath()
    for (let k = 0; k < 2 * n; k++) {
      const a = (k * PI) / n,
        R = k % 2 ? r * 0.3 : r
      g.lineTo(x + R * cos(a), y + R * sin(a))
    }
    g.fill()
  }
  const heaven = texture(1536, 1024, (g, w, h) => {
    g.fillStyle = '#214858'
    g.fillRect(0, 0, w, h)
    for (let j = 0; j < 600; j++) {
      g.fillStyle = '#f2d188'
      star(g, w * R(), h * R(), 1 + R() ** 2 * 9, 4)
    }
    g.translate(w / 2, h / 2)
    for (let i = 0; i < 32; i++) {
      g.rotate(tau / 32)
      g.fillStyle = i % 2 ? '#bc7430' : '#ffe197'
      g.beginPath()
      g.moveTo(3, -98)
      g.quadraticCurveTo(42, -162, 0, -260 - 105 * (i % 2))
      g.lineTo(-12, -90)
      g.fill()
    }
    for (const r of [268, 303, 400, 410]) {
      g.strokeStyle = '#deaa54'
      g.lineWidth = r === 400 ? 7 : 3
      g.beginPath()
      g.arc(0, 0, r, 0, tau)
      g.stroke()
    }
    for (let i = 0; i < 16; i++) {
      g.rotate(tau / 16)
      star(g, 0, 369, 20, 8)
    }
    g.fillStyle = '#e8ae50'
    g.beginPath()
    g.arc(0, 0, 116, 0, tau)
    g.fill()
    g.strokeStyle = '#823e27'
    g.lineWidth = 7
    g.stroke()
    for (const d of [-1, 1]) {
      g.beginPath()
      g.moveTo(d * 17, -18)
      g.quadraticCurveTo(d * 47, -50, d * 84, -23)
      g.stroke()
      g.beginPath()
      g.ellipse(d * 50, -7, 18, 8, 0, 0, tau)
      g.stroke()
      g.fillStyle = '#67341b'
      g.beginPath()
      g.arc(d * 50, -6, 7, 0, tau)
      g.fill()
    }
    g.beginPath()
    g.moveTo(-8, -10)
    g.lineTo(-14, 23)
    g.lineTo(10, 25)
    g.moveTo(-40, 47)
    g.quadraticCurveTo(3, 67, 40, 43)
    g.stroke()
    g.setTransform(1, 0, 0, 1, 0, 0)
    distress(g, w, h)
  })
  const frieze = texture(1024, 128, (g, w, h) => {
    g.fillStyle = '#66211f'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 8; i++) {
      g.fillStyle = '#eab95f'
      g.strokeStyle = '#eab95f'
      g.lineWidth = 4
      const x = i * 128
      g.beginPath()
      g.moveTo(x, 64)
      g.bezierCurveTo(x + 58, -75, x + 67, 202, x + 128, 64)
      g.stroke()
      for (const d of [-1, 1]) {
        g.save()
        g.translate(x + 64 + d * 23, 64 - d * 16)
        g.rotate(-0.58)
        g.beginPath()
        g.ellipse(0, 0, 24, 8, 0, 0, tau)
        g.fill()
        g.restore()
      }
      star(g, x, 64, 18, 6)
    }
    g.fillRect(0, 4, w, 4)
    g.fillRect(0, h - 8, w, 4)
    distress(g, w, h)
  })
  const painting = texture(512, 512, (g, w, h) => {
    g.fillStyle = '#385757'
    g.fillRect(0, 0, w, h)
    g.translate(w / 2, h / 2)
    g.strokeStyle = '#edbc62'
    g.lineWidth = 7
    g.beginPath()
    g.arc(0, 0, 220, 0, tau)
    g.stroke()
    for (let k = 0; k < 10; k++) {
      g.rotate(PI / 5)
      g.fillStyle = '#e2ae49'
      g.beginPath()
      g.ellipse(0, -154, 13, 53, 0, 0, tau)
      g.fill()
    }
    for (let r of [130, 74]) {
      g.rotate(PI / 5)
      for (let k = 0; k < 5; k++) {
        g.rotate(tau / 5)
        g.fillStyle = r === 130 ? '#ac3828' : '#ffebb3'
        g.lineWidth = 5
        g.beginPath()
        g.ellipse(0, -r * 0.73, 0.633 * r, 0.68 * r, 0, 0, tau)
        g.fill()
        g.stroke()
      }
    }
    g.fillStyle = '#da912a'
    star(g, 0, 0, 53, 16)
    g.setTransform(1, 0, 0, 1, 0, 0)
    distress(g, w, h)
  })
  return { sky: pigment(heaven), scroll: pigment(frieze), rose: pigment(painting) }
}
let paints
function hang(b, x, w, h, z, parted = false) {
  const n = 56
  for (const d of [-1, 1]) {
    function pos(i, j) {
      const v = j / 16,
        u = i / n,
        r = parted ? 0.13 + 0.52 * Math.sin(v * PI * 0.88) : 0.018
      const a = PI * 10 * u
      return [
        x + d * w * 0.5 * (u + (1 - u) * r),
        h * (1 - v) + 0.02 * cos(a) + 0.059,
        z + 0.055 * cos(a) + 0.038 * sin(v * 4 + u * 2),
      ]
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 16; j++) {
        const c = mul(j === 14 ? brass : 0xaf2425, 0.48 + 0.52 * (1 + cos((10 * PI * (i + 0.5)) / n)) * 0.5)
        b.face(pos(i, j), pos(i + 1, j), pos(i + 1, j + 1), pos(i, j + 1), c, 'base')
      }
  }
}
// One leaf of a side door, from the middle of the doorway to the jamb on side `d`.
function doorLeaf(b, d, o) {
  const m = o * 0.5 * d
  b.box(m, 1.26, 0, o - 0.018, 2.515, 0.114, dark)
  for (let j = 0; j < 4; j++) {
    const y = j * 0.56 + 0.384
    b.box(m, y, 0.063, o - 0.164, 0.465, 0.034, 0x395954)
    b.box(m, y, 0.083, o - 0.22, 0.412, 0.021, 0x89613e, null, 'wood')
    b.box(m, y, 0.105, o - 0.315, 0.342, 0.037, 0x4e4940)
    b.box(m, y, 0.135, 0.123, 0.123, 0.044, yellow, [0, 0, 0.785])
  }
  b.ball(0.128 * d, 1.2, 0.179, 0.075, 0.092, 0.094, brass)
  for (const y of [0.31, 2.01]) b.box(m, y, -0.077, 0.738, 0.083, 0.055, black)
}
const doorHalf = 0.79, curtainHalf = 1.27
function frons(b, p, q, center, h, moving) {
  b.along(p, q, deck, (w) => {
    const l = w / 2,
      o = center ? curtainHalf : doorHalf
    // Inner and outer faces of the three planes and the two lateral doorways.
    for (let d of [-1, 1]) {
      const x = (d * (o + l)) / 2
      b.box(x, 1.56, 0, l - o, 3.12, 0.167, 0xb4815e, null, 'wood')
      for (let u = 0; u < 7; u++) {
        b.box(
          x,
          u * 0.423 + 0.225,
          0.098,
          l - o - 0.012,
          0.413,
          0.054,
          u < 2 ? 0x935240 : 0xd49e72,
          null,
          'plaster',
        )
      }
      const col = d * (o + 0.136)
      b.box(col, 1.32, 0.17, 0.233, 2.64, 0.2, green)
      b.box(col, 1.395, 0.28, 0.123, 2.02, 0.035, 0x668174)
      for (let k of [-1, 1]) b.box(col + k * 0.086, 1.35, 0.286, 0.012, 2.46, 0.033, yellow)
      for (let y of [0.11, 0.25, 2.42, 2.57])
        b.box(col, y, 0.196, 0.329, 0.095, 0.268, y % 1 > 0.2 ? yellow : 0xae6137)
      b.box(d * (l - 0.048), 1.47, 0.099, 0.117, 3.07, 0.209, dark)
    }
    b.box(0, 2.864, 0, w, 0.741, 0.168, oak)
    b.box(0, 2.583, 0.208, 2 * o + 0.608, 0.21, 0.23, 0x733126)
    b.box(0, 2.708, 0.22, 2 * o + 0.73, 0.07, 0.29, brass)
    if (center) {
      if (!moving) hang(b, 0, o * 2, 2.467, 0.068)
      for (let k = 0; k < 13; k++) b.ball((k - 6) * 0.185, 2.363, 0.124, 0.269, 0.23, 0.072, 0x792320)
    } else if (!moving) for (const d of [-1, 1]) doorLeaf(b, d, o)
    for (const [y, d, k] of [
      [2.813, 0.076, black],
      [2.881, 0.088, yellow],
      [3.264, 0.087, brass],
      [3.37, 0.148, red],
      [3.472, 0.091, oak],
    ]) {
      b.box(0, y, 0.12, w + 0.075, d, 0.434, k)
    }
    b.wall([-l, 0.293], [l, 0.293], 2.927, 3.226, 0xffffff, 'scroll', undefined, [2, 1])
    const length = h - deck - 3.5
    const base = 3.51
    b.box(0, base + 0.445, 0, w, 0.885, 0.24, green)
    for (const y of [base + 0.071, base + 0.812, base + 0.935])
      b.box(0, y, 0.021, w, 0.093, 0.392, y === base + 0.812 ? brass : oak)
    const n = center ? 5 : 4
    for (let j = 0; j < n; j++) {
      const x = w * ((j + 0.5) / n - 0.5)
      b.box(x, base + 0.438, 0.132, w / n - 0.065, 0.633, 0.042, 0x873c29)
      b.wall(
        [x - 0.266, 0.158],
        [x + 0.266, 0.158],
        base + 0.171,
        base + 0.703,
        0xffffff,
        'rose',
        undefined,
        [1, 1],
      )
    }
    for (let d of [-1, 1]) b.box(d * (l - 0.079), base + length / 2, 0, 0.18, length, 0.273, red)
    if (center) {
      b.box(0, length + base - 0.177, 0.121, w, 0.332, 0.366, red)
      b.local(0, base, 0, 0, () => hang(b, 0, w - 0.19, length - 0.16, -0.113, true))
      for (let d of [-1, 1]) b.box(d * (l - 0.19), base + length / 2, 0.151, 0.042, length, 0.049, yellow)
    } else {
      b.box(0, base + (length + 1) / 2, 0.061, w - 0.12, length - 1, 0.19, 0xbf8556, null, 'plaster')
      b.wall([-0.75, 0.161], [0.75, 0.161], base + 1.261, base + 2.761, 0xffffff, 'rose', undefined, [1, 1])
    }
  })
}
// The leaves of the two side doors and the hangings between them as pieces that
// move, for players who have to come through them. `boards` leaves them out if
// it is told to. Left and right are the player's, facing the yard.
export function openings(parent, p) {
  const [a, n, e, d] = p.stage
  const doors = {}
  for (const [name, u, v] of [
    ['right', a, n],
    ['left', e, d],
  ]) {
    const frame = new T.Group()
    const m = mix(u, v, 0.5)
    frame.position.set(m[0], deck, m[1])
    frame.rotation.y = Math.atan2(u[1] - v[1], v[0] - u[0])
    parent.add(frame)
    doors[name] = [-1, 1].map((side) => {
      const leaf = new T.Group()
      leaf.position.x = side * doorHalf
      frame.add(leaf)
      const b = new Frame(leaf)
      b.local(-side * doorHalf, 0, 0, 0, () => {
        doorLeaf(b, side, doorHalf)
        // A strip on one leaf covers the join.
        if (side > 0) b.box(0, 1.26, -0.05, 0.07, 2.515, 0.03, dark)
      })
      b.complete()
      return { side, leaf }
    })
  }
  // Two widths of cloth on one rod. They are gathered towards the ends.
  const across = 56, down = 16
  const place = mix(n, e, 0.5)
  const hangings = new T.Group()
  hangings.position.set(place[0], deck, place[1])
  hangings.rotation.y = Math.atan2(n[1] - e[1], e[0] - n[0])
  parent.add(hangings)
  const geometry = new T.BufferGeometry()
  const count = 2 * (across + 1) * (down + 1)
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3), color = new Float32Array(count * 3), index = []
  const at = (w, i, j) => ((w * (across + 1) + i) * (down + 1) + j)
  for (const w of [0, 1])
    for (let i = 0; i <= across; i++)
      for (let j = 0; j <= down; j++) {
        const c = mul(j > 13 && j < 16 ? brass : 0xaf2425, 0.48 + 0.52 * (1 + cos((10 * PI * i) / across)) * 0.5)
        color.set([c.r, c.g, c.b], at(w, i, j) * 3)
        if (i < across && j < down) {
          // The two run opposite ways, and both show their faces to the yard.
          const [a, b, c, d] = [at(w, i, j), at(w, i + 1, j), at(w, i + 1, j + 1), at(w, i, j + 1)]
          if (w) index.push(a, d, c, a, c, b)
          else index.push(a, b, c, a, c, d)
        }
      }
  geometry.setAttribute('position', pos)
  geometry.setAttribute('color', new T.BufferAttribute(color, 3))
  geometry.setIndex(index)
  const cloth = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, side: T.DoubleSide }))
  hangings.add(cloth)
  let drawn = -1
  // Nought is closed, and one is open wide enough for a bed.
  function draw(k, sway = 0) {
    if (abs(k - drawn) < 0.002 && !sway) return
    drawn = k
    for (const w of [0, 1])
      for (let i = 0; i <= across; i++)
        for (let j = 0; j <= down; j++) {
          const v = j / down, u = i / across, fold = 10 * PI * u
          const gap = -0.012 + k * (0.52 + 0.2 * sin(v * PI * 0.8))
          const deep = 0.055 + 0.05 * k
          pos.setXYZ(at(w, i, j),
            (w ? 1 : -1) * curtainHalf * (u + (1 - u) * gap),
            2.467 * (1 - v) + 0.02 * cos(fold) + 0.059,
            0.068 + deep * cos(fold) + 0.038 * sin(v * 4 + u * 2) + sway * v * sin(3 * u + 2 * v))
        }
    pos.needsUpdate = true
    geometry.computeVertexNormals()
  }
  draw(0)
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius += 0.5
  // The pelmet that hides the rod stays with the wall.
  return { doors, hangings: { mesh: cloth, draw } }
}
export function boards(parent, p, moving = false) {
  const b = new Frame(parent),
    R = rng(171)
  paints ??= painted()
  const [a, n, e, d, r, l] = p.stage
  profile(parent, p.stage, deck - 0.014, 0x37241b)
  // Horizontal courses close against every turn of the rear facade.
  const cut = (u, v, z) => mix(u, v, (z - u[1] + along(u[0])) / (v[1] - along(v[0]) - u[1] + along(u[0])))
  const bounds = (z) => [
    z > a[1] - along(a[0]) ? cut(l, a, z) : cut(a, n, z),
    z > d[1] - along(d[0]) ? cut(r, d, z) : cut(d, e, z),
  ]
  const zz = [-5.435, ...Array.from({ length: 25 }, (_, i) => -5.43 + (5.43 * (i + 1)) / 25)]
  b.face(at(n, deck), at(e, deck), at(bounds(zz[0])[1], deck), at(bounds(zz[0])[0], deck), plank)
  for (let j = 1; j < zz.length; j++) {
    const [f, g] = bounds(zz[j - 1] + 0.006),
      [i, k] = bounds(zz[j])
    b.face(at(f, deck), at(g, deck), at(k, deck), at(i, deck), mul(0xbd8954, 0.76 + R() * 0.27))
    for (let u of [0.046, 0.33, 0.66, 0.953])
      b.cyl(...at(mix(f, g, u), deck + 0.001), 0.008, 0.008, 0.002, black)
  }
  for (const [u, v] of [
    [a, l],
    [l, r],
    [r, d],
  ]) {
    const w = dist(u, v),
      n = Math.round(w / 0.168)
    b.wall(u, v, -0.044, 0.152, 0x968473, 'floor')
    b.bar(u, v, 0.123, 0.162, 0.097, dark)
    b.bar(u, v, deck - 0.067, 0.145, 0.135, plank)
    b.bar(u, v, deck - 0.17, 0.058, 0.131, yellow)
    for (let k = 0; k < n; k++) {
      b.wall(
        mix(u, v, k / n),
        mix(u, v, (k + 1) / n),
        0.15,
        deck - 0.13,
        mul(k % 9 === 0 ? 0x774236 : 0x914333, R() * 0.27 + 0.82),
        'wood',
        [0.48, 0.48, 1, 1],
        [0.15, 0.88],
      )
    }
    for (let k = 0; k < n; k += 5)
      b.bar(mix(u, v, k / n), mix(u, v, Math.min(1, (k + 5) / n)), 0.998, 0.042, 0.076, 0xb07e43)
  }
  const h = 8.11
  for (const [x, z] of col) {
    b.box(x, deck + 0.16, z, 0.623, 0.32, 0.623, 0x745443)
    b.box(x, deck + 0.346, z, 0.66, 0.075, 0.66, brass)
    b.lathe(
      x,
      deck,
      z,
      [
        [0.37, 0.324],
        [0.46, 0.33],
        [0.499, 0.26],
        [0.536, 0.251],
        [0.599, 0.286],
        [0.669, 0.248],
        [1.27, 0.247],
        [3.4, 0.234],
        [5.83, 0.19],
        [5.9, 0.21],
        [6, 0.22],
        [6.12, 0.24],
        [6.22, 0.326],
        [6.32, 0.357],
        [6.37, 0.33],
      ],
      red,
      40,
    )
    for (const [y, r] of [
      [0.444, 0.34],
      [0.597, 0.292],
      [0.737, 0.254],
      [5.76, 0.202],
      [5.887, 0.215],
      [6.15, 0.278],
      [6.275, 0.351],
    ])
      b.cyl(x, deck + y, z, r, r, 0.049, brass, 40)
    b.box(x, h - 0.346, z, 0.743, 0.22, 0.743, green)
    b.box(x, h - 0.239, z, 0.81, 0.076, 0.81, yellow)
    for (const side of [-1, 1])
      b.beam([x, h - 0.515, z], [x + side * 0.88, h - 0.092, z], 0.13, 0.153, 0x8e3e27)
  }
  for (const [u, v, center] of [
    [a, n, false],
    [n, e, true],
    [e, d, false],
  ])
    frons(b, u, v, center, h, moving)
  // A light pitched cover. Slight skew retained where the stage meets the rear wall.
  const ridge = 11.49
  const left = [-5.396, 1.2 + along(-5.396)],
    right = [5.31, 1.2 + along(5.31)]
  const topL = [-5.396, -2.77],
    topR = [5.31, -2.25]
  const backL = [-5.19, -5.59],
    backR = [5.29, -5.72]
  b.face(at(left, h), at(right, h), at(backR, h), at(backL, h), 0xffffff, 'sky', [1, 1])
  for (const [u, v] of [
    [left, right],
    [backL, backR],
  ]) {
    b.face(at(u, h + 0.34), at(v, h + 0.34), at(topR, ridge), at(topL, ridge), 0xf3eee5, 'shingles')
    b.bar(u, v, h + 0.289, 0.15, 0.197, dark)
    for (let s = 0; s <= 20; s++)
      b.beam(at(mix(u, v, s / 20), h + 0.265), at(mix(topL, topR, s / 20), ridge - 0.139), 0.088, 0.117, oak)
  }
  b.bar(topL, topR, ridge, 0.195, 0.276, oak)
  for (const [u, v, t] of [
    [left, backL, topL],
    [right, backR, topR],
  ]) {
    b.face(
      at(u, h + 0.286),
      at(v, h + 0.286),
      at(t, ridge),
      at(mix(t, u, 0.001), ridge - 0.002),
      lime,
      'plaster',
    )
    b.beam(at(t, h + 0.27), at(t, ridge), 0.21, 0.21, dark)
    for (const w of [u, v]) b.beam(at(w, h + 0.254), at(t, ridge), 0.184, 0.171, oak)
    b.bar(u, v, h - 0.011, 0.375, 0.314, red)
  }
  for (const [u, v, offset] of [
    [left, right, 0],
    ...[
      [0.065, -0.93],
      [0.098, -5.1],
    ].map(([v, z]) => [[-5.27, z], [5.26, z + 0.45], v]),
  ]) {
    b.bar(u, v, h - 0.058, 0.328, 0.328, red)
    b.bar(u, v, h - 0.234, 0.065, 0.359, yellow)
  }
  const off = [left, right].map(([x, z]) => [x, z + 0.17])
  b.wall(...off, h - 0.184, h + 0.148, 0xffffff, 'scroll', undefined, [4, 1])
  for (const t of [0.021, 0.23, 0.77, 0.979])
    b.bar(mix(left, right, t), mix(backL, backR, t), h - 0.032, 0.141, 0.137, 0xc4914f)
  for (let i = 14; i < 17; i++) {
    const u = p.ring(i, 0),
      v = p.ring(i + 1, 0)
    if (p.eave > h + 0.265) b.wall(u, v, h, p.eave, 0xdaba8e)
    b.post(u, h, p.eave, 0.218, dark)
  }
  // Clear access behind the playing wall with a rail of clothes and two chests.
  b.bar([-2.49, -8.21], [2.09, -8.21], deck + 2.07, 0.056, 0.064, oak)
  for (let i = 0; i < 9; i++) {
    const x = -2.27 + i * 0.496
    if (Math.abs(x) < 0.58) continue
    const shade = [0x95432a, 0xdbb367, 0x315458, 0x63252b, 0xd2994f][i % 5]
    b.rod([x, deck + 2.077, -8.21], [x, deck + 1.909, -8.21], 0.018, brass)
    b.lathe(
      x,
      deck,
      -8.21,
      [
        [0.25 + 0.43 * R(), 0.223],
        [0.9, 0.189],
        [1.39, 0.141],
        [1.73, 0.202],
        [1.83, 0.217],
        [1.902, 0.051],
      ],
      shade,
      32,
      0.61,
      0.15,
    )
    b.cyl(x, deck + 1.822, -8.21, 0.142, 0.077, 0.064, lime)
    for (let s of [-1, 1])
      b.rod(
        [x + s * 0.153, deck + 1.724, -8.21],
        [x + s * 0.239, deck + 1.121, -8.209],
        0.073,
        shade,
        12,
        0.041,
      )
  }
  for (let x of [-3.24, 2.56]) {
    b.box(x, deck + 0.288, -7.31, 1.246, 0.57, 0.63, oak, null, 'wood')
    b.box(x, deck + 0.591, -7.31, 1.279, 0.079, 0.652, plank)
    for (const s of [-1, 1]) b.box(x + s * 0.459, deck + 0.316, -7.31, 0.048, 0.649, 0.665, black)
    b.box(x, deck + 0.436, -6.982, 0.082, 0.11, 0.036, brass)
  }
  // A Rose sign is described later. Its image and location are proposals.
  b.along(p.outer[8], p.outer[9], deck, () => {
    b.box(0, 3.02, -0.23, 1.24, 1.178, 0.14, dark, null, 'wood')
    b.box(0, 3.02, -0.31, 1.127, 1.092, 0.057, brass)
    b.wall([0.51, -0.344], [-0.51, -0.344], 2.508, 3.532, 0xffffff, 'rose', undefined, [1, 1])
    b.box(0, 3.637, -0.239, 1.41, 0.099, 0.454, plank)
  })
  b.complete(paints)
}
export function earth(parent, p) {
  const R = rng(249),
    b = new Frame(parent)
  profile(parent, p.yard, (x, z) => ground(x, z) - 0.001, 0xa98a6b, 'floor', 0.405)
  profile(parent, p.outer, -0.067, 0x83603e, 'floor')
  // Fine dark channels below eaves at the yard edge and the front of the stage cover.
  for (let i = 2; i <= 13; i++) {
    const a = p.ring(i, -0.18),
      c = p.ring(i + 1, -0.18)
    for (let k = 0; k < 120; k++) {
      const [x, z] = mix(a, c, R())
      b.ball(
        x + 0.15 * (R() - 0.5),
        ground(x, z),
        z + 0.16 * (R() - 0.5),
        0.19,
        0.013,
        0.14,
        mul(0x907755, 0.6 + R() * 0.72),
        null,
        4,
      )
    }
  }
  for (let i = 0; i < 9500; i++) {
    const x = (R() - 0.5) * 16.36,
      z = R() * 13.4 - 1.68,
      h = ground(x, z)
    const channel = Math.abs(z - along(x) - 1.2) < 0.157
    const r = channel ? 0.026 + R() * 0.086 : 0.006 + R() ** 3 * 0.035
    const c = channel
      ? 0x664d39
      : [0x423b30, 0x735339, 0xb8905d, 0xc19e67, 0xaa906f, 0xc6ae87, 0x614737][i % 7]
    if (z < along(x) && Math.abs(x) < 4.7) continue
    b.oval(x, h + 0.001, z, r, 0.004 + 0.17 * r, r * 0.74, c, [0, R() * PI, 0])
  }
  // A sample money pot and its conjectural shelf at the western passage.
  const loc = p.doors[1].loc
  b.box(loc[0] - 0.272, deck + 0.83, loc[1] + 0.986, 0.623, 0.064, 0.297, plank)
  b.box(loc[0] - 0.412, deck + 0.39, loc[1] + 0.986, 0.073, 0.889, 0.18, oak)
  const x = loc[0] - 0.192,
    z = loc[1] + 0.966,
    y = deck + 0.865
  b.lathe(
    x,
    y,
    z,
    [
      [0, 0.023],
      [0.01, 0.028],
      [0.031, 0.039],
      [0.045, 0.039],
    ],
    0xd98143,
    22,
  )
  b.lathe(
    x,
    y,
    z,
    [
      [0.045, 0.039],
      [0.065, 0.033],
      [0.076, 0.02],
      [0.08, 0.012],
      [0.084, 0.009],
      [0.089, 0.012],
      [0.098, 0.011],
      [0.104, 0.003],
    ],
    0x53663a,
    22,
  )
  b.box(x + 0.037, y + 0.046, z, 0.003, 0.027, 0.003, 0x211511)
  b.complete()
}
