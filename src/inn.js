import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng } from './motion.js'
import { mark } from './things/labels.js'
import { bookFor } from './things/books.js'
import { wares } from './things/catalogue.js'

const R = rng(1593),
  { sin, cos, PI } = Math
const wood = 0xb68765,
  beam = 0x694434,
  black = 0x281b1a,
  brass = 0xc39145,
  paper = 0xf6dbab,
  green = 0x264941
function paint(w, h, fn) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  fn(c.getContext('2d'), w, h)
  const m = new T.CanvasTexture(c)
  m.anisotropy = 4
  m.colorSpace = T.SRGBColorSpace
  return m
}
function asset(name) {
  const t = new T.TextureLoader().load(window.art?.[name] || '/art/' + name)
  t.wrapT = t.wrapS = T.RepeatWrapping
  t.anisotropy = 4
  t.colorSpace = T.SRGBColorSpace
  return t
}
function builder(scene) {
  const solids = [],
    oak = [],
    tex = asset('teak.webp')
  const insert = (g, x, y, z, color, timber = false, rotate = 0) => {
    if (rotate) g.rotateY(rotate)
    g.translate(x, y, z)
    const p = g.attributes.position,
      c = new T.Color(color)
    const colors = new Float32Array(3 * p.count)
    for (let i = 0; i < p.count; i++) {
      c.toArray(colors, i * 3)
      if (timber) {
        const n = g.attributes.normal
        let u = p.getX(i),
          v = p.getZ(i)
        if (Math.abs(n.getY(i)) < 0.5) {
          u += v
          v = p.getY(i)
        }
        g.attributes.uv.setXY(i, u * 0.49, v * 0.7)
      }
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    ;(timber ? oak : solids).push(g)
  }
  function box(x, y, z, w, h, d, c, t = false, r = 0) {
    insert(new T.BoxGeometry(w, h, d), x, y, z, c, t, r)
  }
  function pot(x, y, z, r, h, c, top = r, n = 12) {
    insert(new T.CylinderGeometry(top, r, h, n), x, y, z, c)
  }
  function rod(a, b, r, c, end = r, n = 8) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a))
    const g = new T.CylinderGeometry(end, r, d.length(), n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))
    insert(g, ...b.map((k, i) => (k + a[i]) / 2), c)
  }
  const end = () => {
    let plain
    for (const list of [solids, oak]) {
      if (!list.length) continue
      const m = new T.Mesh(
        mergeGeometries(list),
        new T.MeshLambertMaterial({ vertexColors: true, map: list === oak ? tex : null }),
      )
      if (list === oak)
        m.material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `
      vec3 grain=texture2D(map,vMapUv).rgb;
      float g=dot(grain,vec3(.25,.6,.15));
      diffuseColor.rgb*=vec3(.069,.064,.06)+g*vec3(1.1,.91,.83);
     `,
          )
        }
      m.castShadow = m.receiveShadow = true
      if (list === solids) plain = m.geometry
      scene.add(m)
      list.length = 0
    }
    return plain
  }
  const cursor = () => solids.reduce((n, g) => n + g.attributes.position.count, 0)
  return { box, pot, rod, insert, end, cursor }
}
const shadowMap = () =>
  paint(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 1, 32, 32, 32)
    g.addColorStop(0, '#1d1012e8')
    g.addColorStop(0.54, '#22161c80')
    g.addColorStop(1, '#27182100')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
export function contact(parent, w = 1, d = 0.75, y = 0.038, count) {
  const Mesh = count ? T.InstancedMesh : T.Mesh
  const blob = new Mesh(
    new T.PlaneGeometry(w, d).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      map: (contact.tex ??= shadowMap()),
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    }),
    count,
  )
  blob.position.y = y
  parent.add(blob)
  return blob
}
export function quay(scene, cargo) {
  const { box, pot, rod, end, insert, cursor } = builder(scene)
  const parts = []
  box(0, -1, 0.02, 222, 1.89, 0.32, 0x4a382d, true)
  for (let i = -78; i <= 78; i++) {
    const x = i * 1.31
    box(x, -0.04, 0.058, 1.302, 0.165, 0.36, wood, true)
    if (i % 2 === 0) pot(x, -0.82, -0.17, 0.128, 2.1, 0x493129, 0.158, 9)
  }
  for (const x of [0, 29]) {
    for (const i of [-1, 0, 1]) box(x + i * 1.29, -0.19, -4, 0.17, 0.25, 8, beam, true)
    for (let j = 0; j < 31; j++) {
      const z = (-(j + 0.5) * 8) / 31
      box(
        x,
        0.0,
        z,
        3.06 + R() * 0.08,
        0.113,
        0.251,
        new T.Color(0xeed8b7).multiplyScalar(0.65 + 0.31 * R()),
        true,
      )
      for (const k of [-1, 1]) pot(x + k * 1.29, 0.058, z, 0.018, 0.007, 0x44352d)
    }
    for (let i of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const u = x + i * 1.49,
          v = -0.45 - j * 2.38
        pot(u, -0.54, v, 0.13, 2.04, 0x544033, 0.137, 9)
        pot(u, 0.485, v, 0.14, 0.04, 0x96674b, 0.134, 9)
        for (let n = 0; n < 3; n++) pot(u, 0.31 + n * 0.038, v, 0.151, 0.035, 0xb0935f, 0.15, 14)
        if (j < 3 && i === -1)
          for (let k = 0; k < 10; k++) {
            let pt = (a) => [u, 0.39 - 0.23 * sin((PI * a) / 10), v - (2.38 * a) / 10]
            rod(pt(k), pt(k + 1), 0.024, 0x9b8059)
          }
      }
    for (let j = 0; j < 6; j++) {
      insert(
        new T.TorusGeometry(0.22 + j * 0.014, 0.022, 5, 26).rotateX(PI / 2),
        x - 0.97,
        0.081 + j * 0.034,
        -1.34,
        0xb49969,
      )
    }
    // The three casks at each landing share the quay's unpainted batch.
    for (let j = 0; j < 3; j++) {
      const a = x + (x > 0 ? -1 : 1) * (2.4 + j * 0.77),
        b = 0.89 + R() * 0.2
      const start = cursor()
      pot(a, 0.27, b, 0.324, 0.55, 0x9a5a2d, 0.375)
      pot(a, 0.77, b, 0.375, 0.48, 0x99592e, 0.312)
      for (const [h, r] of [
        [0.12, 0.35],
        [0.36, 0.37],
        [0.69, 0.37],
        [0.92, 0.34],
      ])
        pot(a, h, b, r, 0.066, 0x322b29, r)
      pot(a, 1.014, b, 0.295, 0.016, 0x714b32)
      const part = { start, end: cursor() }
      parts.push(part)
      const tag = mark(scene, a, 0.51, b, 0.435, wares.cask, 0.135)
      cargo.push({ kind: 'barrel', x: a, z: b, r: 0.375, h: 1.022, tag, parts: [part] })
    }
  }
  const geo = end()
  for (const part of parts) part.geo = geo
}

export function inn(scene, block) {
  const inside = new T.Group()
  scene.add(inside)
  const { box, pot, rod, insert, end } = builder(inside)
  const blaze = [],
    halos = []
  const wisp = paint(96, 208, (c, w, h) => {
    for (let j = 0; j < 15; j++) {
      let f = j / 15
      c.beginPath()
      c.moveTo(49, 201 - j * 3)
      c.bezierCurveTo(2 + 42 * f, 202, 4 + 52 * f, 162, 47, 4 + 98 * f)
      c.bezierCurveTo(45 - 19 * f, 85 + 52 * f, 139 - 59 * f, 158, 49, 201 - j * 3)
      c.fillStyle = 'rgba(255,' + (64 + 155 * f) + ',' + (17 + 91 * f) + ',' + (0.07 + f * 0.3) + ')'
      c.fill()
    }
  })
  const firemat = new T.SpriteMaterial({
    map: wisp,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const gold = 0xd69944,
    brown = 0x55301f
  const solid = (x, z, w, d) => block(x - w / 2, z - d / 2, x + w / 2, z + d / 2, false)
  const haloMap = paint(88, 88, (c) => {
    let g = c.createRadialGradient(44, 44, 0, 44, 44, 44)
    g.addColorStop(0, '#fff1bba8')
    g.addColorStop(0.24, '#ffac3b51')
    g.addColorStop(1, '#f70a0000')
    c.fillStyle = g
    c.fillRect(0, 0, 88, 88)
  })
  function fire(x, y, z, s, glow = true) {
    const f = new T.Sprite(firemat)
    f.scale.set(s * 2.93, s * 6.5, 1)
    f.position.set(x, y, z)
    inside.add(f)
    blaze.push([f, s, x, z])
    if (glow) {
      let halo = new T.Sprite(
        new T.SpriteMaterial({
          map: haloMap,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      )
      halo.position.copy(f.position)
      halo.scale.setScalar((s > 0.04 ? 15 : 26) * s)
      inside.add(halo)
      halos.push(halo)
    }
  }
  function candle(x, y, z, tall = 0.195) {
    pot(x, y + 0.012, z, 0.094, 0.024, brass, 0.08)
    pot(x, y + 0.072, z, 0.032, 0.13, brass, 0.018)
    pot(x, y + 0.139, z, 0.056, 0.025, brass, 0.058)
    pot(x, y + 0.142 + tall / 2, z, 0.029, tall, 0xfce1a7)
    fire(x, y + 0.18 + tall, z, 0.018)
  }
  for (let i = 0; i < 30; i++) {
    box(
      -8.5,
      -0.02,
      8 + ((i + 0.5) * 8) / 30,
      9,
      0.105,
      0.258,
      new T.Color(0xdbb489).multiplyScalar(0.59 + R() * 0.27),
      true,
    )
    box(-8.5, 3.38, 8 + ((i + 0.5) * 8) / 30, 9, 0.1, 0.26, 0x9d7358, true)
  }
  for (let j = 0; j < 6; j++) box(-12.82 + j * 1.72, 3.18, 12, 0.175, 0.32, 7.94, beam, true)
  box(-8.5, 3.05, 12, 9, 0.23, 0.23, 0x654231, true)
  for (const z of [8.14, 15.86]) {
    for (let i = 0; i < 42; i++) box(-12.78 + i * 0.208, 0.51, z, 0.203, 0.99, 0.06, wood, true)
    for (const y of [0.15, 1.045, 2.93]) box(-8.5, y, z, 8.87, 0.12, 0.12, beam, true)
    for (const x of [-12.75, -9.19, -7.8, -4.26]) box(x, 1.6, z, 0.14, 3.2, 0.19, beam, true)
  }
  // Quarto at the long table, binding to the left, quills and seal to the right.
  function table(x, z, w, d, h = 0.78) {
    box(x, h - 0.047, z, w, 0.094, d, 0xdfac72, true)
    box(x, h - 0.126, z, w - 0.11, 0.104, d - 0.127, wood, true)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        const u = x + a * (w / 2 - 0.12),
          v = z + b * (d / 2 - 0.12)
        pot(u, h * 0.48, v, 0.052, h * 0.9, beam, 0.077, 8)
        pot(u, h * 0.6, v, 0.088, 0.122, wood, 0.079)
        pot(u, 0.101, v, 0.082, 0.15, wood, 0.068)
      }
    solid(x, z, w, d)
    contact(inside, w * 1.56, d * 2).position.set(x, 0.041, z)
  }
  function cup(x, y, z) {
    pot(x, y + 0.092, z, 0.064, 0.18, 0xbb7040, 0.073)
    pot(x, y + 0.183, z, 0.074, 0.012, paper)
    pot(x, y + 0.19, z, 0.061, 0.004, black)
    insert(new T.TorusGeometry(0.054, 0.012, 5, 10), x + 0.074, y + 0.117, z, 0x994b2c)
  }
  function flask(x, y, z, c) {
    pot(x, y + 0.101, z, 0.073, 0.196, c, 0.09)
    pot(x, y + 0.222, z, 0.09, 0.052, c, 0.034)
    pot(x, y + 0.31, z, 0.034, 0.14, c, 0.032)
    pot(x, y + 0.38, z, 0.043, 0.029, c)
  }
  const bookcase = (x, z) => {
    box(x, 1, z, 2, 1.98, 0.39, beam, true)
    for (let i = 0; i < 5; i++) box(x, 0.151 + 0.43 * i, z - 0.15, 2.08, 0.052, 0.45, wood, true)
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 20; j++) {
        if (R() < 0.1) continue
        const y = 0.177 + 0.43 * i,
          u = x - 0.9 + j * 0.095,
          h = 0.22 + R() * 0.158
        mark({ root: inside }, u, y + h / 2, z - 0.33, 0.055, bookFor(i * 37 + j * 3.3 + 5, h * 0.72, 'room'), h / 2 - 0.05)
        box(
          u,
          y + h / 2,
          z - 0.272,
          0.086,
          h,
          0.186,
          [0x522723, 0x7b3525, 0x875033, 0x314439, 0x3d2321, 0x946737][Math.floor(R() * 6)],
        )
        for (let q of [0.044, h - 0.05]) box(u, y + q, z - 0.369, 0.08, 0.01, 0.009, gold)
      }
    }
    for (let j = 0; j < 4; j++) flask(x - 0.73 + j * 0.224, 1.47, z - 0.243, j % 2 ? green : 0x935431)
    candle(x + 0.61, 1.47, z - 0.272)
    solid(x, z - 0.125, 2.1, 0.69)
  }
  bookcase(-9.86, 15.51)
  function page(map, x, y, z, w, d, a = 0) {
    let p = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-PI / 2), new T.MeshLambertMaterial({ map }))
    p.rotation.y = a
    p.position.set(x, y, z)
    p.receiveShadow = true
    inside.add(p)
  }
  // Small woodcut and letterpress impressions on the open pages.
  function leaf(verso) {
    return paint(512, 720, (c, w, h) => {
      c.fillStyle = '#fff1c8'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#522d21'
      c.strokeRect(30, 30, w - 60, h - 60)
      c.strokeRect(35, 35, w - 70, h - 70)
      c.fillStyle = '#442118'
      c.textAlign = 'center'
      const type = (s, y, size) => {
        c.font = size + 'px Fell, Georgia, serif'
        c.fillText(s, 256, y)
      }
      if (verso) {
        type('THE  XV.  BOOKES', 105, 32)
        type('OF', 165, 21)
        type('P. OVIDIVS NASO', 234, 41)
        type('Entituled,', 290, 27)
        type('Metamorphoſis.', 365, 51)
        type('Translated by', 434, 25)
        type('ARTHVR GOLDING', 481, 33)
        type('❦', 555, 49)
        type('A T   L O N D O N', 618, 23)
        type('1593', 658, 23)
      } else {
        type('THE FOURTH BOOKE', 97, 29)
        type('Pyramus & Thisbe', 188, 44)
        c.lineWidth = 4
        c.strokeRect(85, 233, 342, 188)
        for (let i = 0; i < 9; i++)
          for (let j = 0; j < 4; j++) c.strokeRect(213 + j * 19 + (i % 2) * 9, 243 + i * 18, 18, 17)
        for (let k of [-1, 1]) {
          c.save()
          c.translate(256, 0)
          c.scale(k, 1)
          c.beginPath()
          c.arc(109, 306, 22, 0, 7)
          c.fill()
          c.beginPath()
          c.moveTo(79, 411)
          c.lineTo(92, 321)
          c.lineTo(129, 328)
          c.lineTo(151, 411)
          c.fill()
          c.lineWidth = 9
          c.beginPath()
          c.moveTo(108, 340)
          c.lineTo(78, 358)
          c.lineTo(44, 318)
          c.stroke()
          c.restore()
        }
        type('The wall that parted', 516, 34)
        type('house from house had', 562, 34)
        type('riven therein a cranny', 607, 34)
        type('✦', 660, 26)
      }
      const fold = c.createLinearGradient(verso ? w : 0, 0, verso ? w - 60 : 60, 0)
      fold.addColorStop(0, '#5a371772')
      fold.addColorStop(1, '#61362800')
      c.fillStyle = fold
      c.fillRect(0, 0, w, h)
    })
  }
  table(-9.67, 9.62, 2.94, 1.08)
  box(-9.55, 0.806, 9.73, 0.81, 0.048, 0.56, 0x5c2818)
  for (let a of [-1, 1]) {
    box(-9.55 + 0.189 * a, 0.845, 9.73, 0.365, 0.066, 0.525, paper)
    page(leaf(a < 0), -9.55 + 0.189 * a, 0.88, 9.73, 0.364, 0.52)
  }
  for (let i = 0; i < 5; i++) {
    const a = -0.2 + R() * 0.4,
      y = 0.836 + i * 0.103
    box(-10.59, y, 9.61, 0.405, 0.071, 0.527, paper, false, a)
    for (const side of [-1, 1])
      box(-10.59, y + side * 0.042, 9.61, 0.43, 0.014, 0.55, i % 2 ? green : 0x67291d, false, a)
    box(
      -10.59 - 0.207 * cos(a),
      y,
      9.61 + 0.207 * sin(a),
      0.018,
      0.087,
      0.55,
      i % 2 ? green : 0x67291d,
      false,
      a,
    )
  }
  for (let i = 0; i < 3; i++) candle(-8.58 + i * 0.107, 0.78, 9.29 + R() * 0.203, 0.18 + R() * 0.23)
  pot(-8.824, 0.835, 9.85, 0.082, 0.11, 0x1b1713, 0.045)
  rod([-8.82, 0.88, 9.86], [-8.62, 1.31, 9.85], 0.006, paper)
  insert(new T.SphereGeometry(1, 7, 8).scale(0.041, 0.195, 0.009).rotateZ(-0.44), -8.679, 1.218, 9.85, paper)
  table(-6.21, 14.36, 2.39, 1.03)
  table(-6.21, 15.26, 2.24, 0.41, 0.44)
  for (const a of [-1, 1]) {
    cup(-6.21 + a * 0.76, 0.782, 14.41)
    flask(-6.22 + a * 0.21, 0.782, 14.33, a > 0 ? green : 0x73301d)
    pot(-6.52 + a * 0.29, 0.81, 14.02, 0.125, 0.036, 0xb77e48, 0.184)
  }
  for (const x of [-7.16, -6.81, -6.47]) candle(x, 0.78, 14.67)
  for (const [x, z] of [
    [-10.98, 10.55],
    [-5.47, 13.37],
    [-11.84, 14.02],
  ]) {
    pot(x, 0.48, z, 0.302, 0.092, wood)
    for (let j = 0; j < 3; j++)
      rod(
        [x + 0.22 * cos((2 * PI * j) / 3), 0.01, z + 0.22 * sin((2 * PI * j) / 3)],
        [x + 0.17 * cos((2 * PI * j) / 3), 0.481, z + 0.17 * sin((2 * PI * j) / 3)],
        0.046,
        beam,
      )
    solid(x, z, 0.5, 0.5)
  }
  // Brick hearth, andirons and a warming pot.
  box(-12.78, 1.64, 11.77, 0.28, 3.28, 2.7, 0x442725)
  box(-12.18, 0.089, 11.77, 1.46, 0.153, 2.93, 0x81705c)
  for (let j = 0; j < 21; j++) {
    for (let i = 0; i < 8; i++) {
      if (i > 0 && i < 7 && j < 8) continue
      box(
        -12.48,
        0.245 + j * 0.149,
        10.545 + i * 0.35,
        0.762,
        0.143,
        0.342,
        [0x944527, 0x783823, 0xb15b35, 0x9f5030][Math.floor(R() * 4)],
      )
    }
  }
  box(-12.086, 1.51, 11.77, 0.404, 0.193, 2.942, beam, true)
  box(-12.025, 1.395, 11.77, 0.36, 0.105, 2.77, brass, true)
  for (let i = 0; i < 3; i++) cup(-12.05, 1.611, 10.79 + i * 0.182)
  flask(-12.05, 1.611, 12.34, 0x42472c)
  flask(-12.07, 1.611, 12.59, 0x713424)
  candle(-12.06, 1.611, 12.93, 0.26)
  // A carved rose over the mantel, with two rings of lobed petals.
  rod([-12.1, 2.37, 11.77], [-12.03, 2.37, 11.77], 0.458, brown, 0.452, 32)
  rod([-12.035, 2.37, 11.77], [-12.01, 2.37, 11.77], 0.405, 0x293b36, 0.41, 32)
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * PI) / 5 + k * 0.63,
        r = 0.222 - k * 0.116
      insert(
        new T.SphereGeometry(1, 10, 8).scale(0.046, 0.172 - k * 0.077, 0.123 - k * 0.04).rotateX(a),
        -11.97 + 0.04 * k,
        2.37 + r * cos(a),
        11.77 + r * sin(a),
        k ? 0xffe0a4 : 0xb4381f,
      )
    }
  rod([-11.92, 2.37, 11.77], [-11.856, 2.37, 11.77], 0.069, gold)
  // Oak-settle and pegs.
  for (const z of [9.17, 14.43]) {
    box(-12.78, 1.53, z, 0.125, 0.137, 1.74, wood, true)
    for (let i = -2; i <= 2; i++) rod([-12.738, 1.53, z + i * 0.32], [-12.57, 1.57, z + i * 0.32], 0.03, beam)
  }
  for (let i = 0; i < 5; i++) {
    const z = 9.02 + i * 0.27
    box(-12.4, 0.27, z, 0.62, 0.48, 0.265, wood, true)
    box(-12.45, 0.56, z, 0.78, 0.092, 0.265, 0xd0b892, true)
  }
  solid(-12.4, 9.53, 0.8, 1.43)
  for (let j = 0; j < 19; j++)
    rod(
      [-11.98, 0.203 + Math.floor(j / 5) * 0.143, 12.89 + 0.122 * (j % 5)],
      [-11.48 + R() * 0.09, 0.217 + Math.floor(j / 5) * 0.143, 12.89 + 0.122 * (j % 5)],
      0.076,
      0x744b35,
      0.067,
      8,
    )
  for (let i = 0; i < 9; i++)
    rod(
      [-12.334 + R() * 0.388, 0.253, 11.23 + R() * 0.71],
      [-12.16 + R() * 0.3, 0.32, 11.9 + R() * 0.44],
      0.081,
      0x321616,
    )
  for (let i = 0; i < 19; i++)
    fire(-12.24 + 0.31 * R(), 0.42 + R() * 0.104, 11.21 + R() * 1.19, 0.046 + R() * 0.096, i % 5 === 0)
  for (let i = 0; i < 4; i++)
    rod(
      [-11.92 + R() * 0.14, 0.212 + R() * 0.092, 11.07 + R() * 0.21],
      [-11.9 + R() * 0.085, 0.18 + R() * 0.11, 12.36 + R() * 0.099],
      0.051,
      0x331c13,
    )
  rod([-12.235, 1.19, 10.742], [-12.235, 1.19, 12.799], 0.022, black)
  rod([-12.235, 1.19, 11.49], [-12.235, 0.77, 11.49], 0.026, black)
  pot(-12.235, 0.766, 11.49, 0.19, 0.292, black, 0.24)
  solid(-12.28, 11.76, 1.48, 2.9)
  const light = (x, y, z, k, color = 0xffa140, d = 5) => {
    const l = new T.PointLight(color, k, d, 1.68)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  const hearth = light(-11.49, 0.67, 11.71, 6.1, 0xff8b2c, 5.6),
    desk = light(-8.62, 1.44, 9.69, 1.24)
  light(-6.78, 1.47, 14.255, 1.92)
  const pattern = paint(512, 324, (c, w, h) => {
    c.fillStyle = '#812d1f'
    c.fillRect(0, 0, w, h)
    for (let n = 0; n < 9; n++) {
      c.strokeStyle = n % 2 ? '#d29046' : '#311b18'
      c.lineWidth = n === 2 ? 8 : 2
      c.strokeRect(4 * n, 4 * n, w - 8 * n, h - 8 * n)
    }
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 4; j++) {
        c.save()
        c.translate(70 + 62 * i, 70 + 61 * j)
        c.rotate(0.7854)
        for (let k = 40; k > 3; k -= 8) {
          c.fillStyle = ['#251d26', '#dca059', '#97311b', '#bd7741', '#3b4a3e'][k / 8 - 1]
          c.fillRect(-k / 2, -k / 2, k, k)
        }
        c.restore()
      }
    for (let j = 0; j < 324; j += 3) {
      c.fillStyle = '#170e0e40'
      c.fillRect(0, j, w, 1)
    }
  })
  page(pattern, -8.412, 0.041, 12.14, 3.74, 2.16, 0.021)
  end()
  const middle = new T.Vector3(-8, 1, 12)
  // `eye` is where the camera stands, in Bankside's own numbers.
  return (t, eye) => {
    inside.visible = eye.distanceToSquared(middle) < 36 * 36
    for (let i = 0; i < blaze.length; i++) {
      let [f, s, x, z] = blaze[i]
      f.scale.y = s * (5.71 + 1.34 * sin(8 * t + i) + 0.84 * sin(11 * t + i * 4))
      f.position.z = z + s * 0.37 * sin(t * 6 + i)
      if (s > 0.04) f.position.y = 0.281 + f.scale.y * 0.332
    }
    hearth.intensity = 5.05 + 0.54 * sin(t * 7) + 0.34 * sin(t * 13)
    desk.intensity = 1.13 + 0.08 * sin(t * 7.6)
  }
}
