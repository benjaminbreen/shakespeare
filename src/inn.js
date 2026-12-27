import { setItem, setTable } from './things/ware-batch.js'
import { tallow } from './places/room-goods.js'
import { firewood } from './things/ware-model.js'
import { fitting } from './things/fittings.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Frame } from './places/craft.js'
import { Batch } from './players/geometry.js'
import { sheet } from './players/sculpt.js'
import { binding } from './things/binding.js'
import { finish as F, finishObject } from './things/surfaces.js'
import { panel } from './places/house-cloth.js'
import { field, trestle } from './places/joinery.js'
import { beaker, pitcher, dish, turned, splitLoaf } from './places/turnery.js'
import { rng } from './motion.js'
import { mark } from './things/labels.js'
import { bookFor } from './things/books.js'
import { blaze, lamplight } from './places/hearth.js'
import { flicker, candleFlame } from './places/wicks.js'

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
      scene.add(m)
      list.length = 0
    }
  }
  return { box, pot, rod, insert, end }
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
  contact.tex.userData.persistent = true
  blob.position.y = y
  parent.add(blob)
  return blob
}
export function quay(scene, cargo) {
  const { box, pot, rod, end, insert } = builder(scene)
  for (let x=-111; x<111; x+=3) box(x+1.5, -1, 0.02, 3, 1.89, 0.32, 0x4a382d, true)
  for (let i = -78; i <= 78; i++) {
    const x = i * 1.31
    box(x, -0.04, 0.058, 1.302, 0.165, 0.36, wood, true)
    if (i % 2 === 0) pot(x, -0.82, -0.17, 0.128, 2.1, 0x493129, 0.158, 9)
  }
  for (const x of [0, 29]) {
    for (const i of [-1, 0, 1]) box(x + i * 1.29, -0.19, -4, 0.17, 0.25, 8, beam, true)
    for (let j = 0; j < 31; j++) {
      const z = (-(j + 0.5) * 8) / 31
      box(x, 0.0, z, 3.06 + R() * 0.08, 0.113, 0.251, new T.Color(0xeed8b7).multiplyScalar(0.65 + 0.31 * R()), true)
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
    for (let j = 0; j < 3; j++) {
      const a = x + (x > 0 ? -1 : 1) * (2.4 + j * 0.77),
        b = 0.89 + R() * 0.2
      cargo.push({ kind: 'barrel', x: a, z: b, r: 0.375, h: 1.022 })
    }
  }
  end()
}

export function inn(scene, block) {
  const inside = new T.Group()
  scene.add(inside)
  const b = new Frame(inside)
  b.boards = []
  const timber = (x, y, z, w, h, d, c) => b.box(x, y, z, w, h, d, c, null, 'wood')
  const box = (x, y, z, w, h, d, c, oak = false) => b.box(x, y, z, w, h, d, c, null, oak ? 'wood' : 'base')
  const rod = (a, z, r, c, top = r, n = 8) => b.rod(a, z, r, c, n, top)
  const insert = (g, x, y, z, c) => b.add(g, x, y, z, 1, 1, 1, c)
  const handle = new T.TorusGeometry(0.037, 0.0078, 5, 12)
  const candles = []
  const owner = { id: 'crow', objectsRoot: scene, onBankside: true, lamps: candles }
  const shadows = []
  const gold = 0xd69944,
    brown = 0x55301f
  const solid = (x, z, w, d) => block(x - w / 2, z - d / 2, x + w / 2, z + d / 2, false)
  function candle(x, y, z, tall = 0.195) {
    setItem(b, owner, 'candle', x, y, z, () => candlestick(x, y, z, tall), { h: .144 + tall, r: .084 })
  }
  function candlestick(x, y, z, tall) {
    turned(b, x, y, z, stand, brass, 'metal', 12)
    b.cyl(x, y + 0.144 + tall / 2, z, 0.022, 0.024, tall, 0xffdfa1, 11)
    if (b.near) tallow(b, x, y + 0.144, z, tall, 0.0232, y + 0.128)
    b.cyl(x, y + 0.146 + tall, z, 0.003, 0.003, 0.022, black, 5)
    b.ball(x + 0.018, y + 0.124 + tall, z + 0.012, 0.009, 0.051, 0.01, 0xffeabb, null, 6)
    candleFlame(b, x, y + .156 + tall, z, .061)
    candles.push({ kind: 'wick', local: [x, y + 0.184 + tall, z] })
  }
  const stand = [
    [0, 0.082],
    [0.012, 0.084],
    [0.017, 0.071],
    [0.021, 0.047],
    [0.029, 0.036],
    [0.052, 0.021],
    [0.061, 0.02],
    [0.068, 0.031],
    [0.079, 0.019],
    [0.104, 0.015],
    [0.117, 0.028],
    [0.119, 0.068],
    [0.127, 0.068],
    [0.128, 0.04],
    [0.137, 0.03],
    [0.157, 0.029],
  ]
  for (let i = 0; i < 30; i++) {
    box(
      -8.5,
      -0.02,
      8 + ((i + 0.5) * 8) / 30,
      9,
      0.105,
      0.258,
      new T.Color(0x9a6844).multiplyScalar(0.67 + R() * 0.29),
      true,
    )
    box(-8.5, 3.38, 8 + ((i + 0.5) * 8) / 30, 9, 0.1, 0.26, 0x815133, true)
  }
  for (let j = 0; j < 6; j++) box(-12.82 + j * 1.72, 3.18, 12, 0.175, 0.32, 7.94, beam, true)
  box(-8.5, 3.05, 12, 9, 0.23, 0.23, 0x654231, true)
  for (const z of [8.14, 15.86]) {
    for (let i = 0; i < 42; i++) box(-12.78 + i * 0.208, 0.51, z, 0.203, 0.99, 0.06, 0x714025, true)
    for (const y of [0.15, 1.045, 2.93]) box(-8.5, y, z, 8.87, 0.12, 0.12, beam, true)
    for (const x of [-12.75, -9.19, -7.8, -4.26]) box(x, 1.6, z, 0.14, 3.2, 0.19, beam, true)
  }
  // Draw-leaf tables and the low bench share the old footprints. Run
  // the grain along each plank and leave a fine joint between boards.
  function table(x, z, w, d, h = .78) {
    const bounds = solid(x, z, w, d)
    shadows.push([x, z, w * 1.56, d * 2])
    b.local(x, 0, z, 0, () => {
      const draw = () => trestleTable(w, d, h)
      if (h < .5) draw()
      else setTable(b, owner, w, d, h, draw, x !== -9.67, bounds)
    })
  }
  function trestleTable(w, d, h) {
    const x = 0, z = 0
    const n = Math.ceil(d / 0.285)
    for (let i = 0; i < n; i++)
      timber(x, h - 0.039, z + ((i + 0.5) / n - 0.5) * d, w, 0.078, d / n - 0.003, i % 2 ? 0x99603c : 0xac7043)
    timber(x, h - 0.134, z, w - 0.131, 0.119, d - 0.119, beam)
    for (const s of [-1, 1]) {
      timber(x, h - 0.171, z + s * (d / 2 - 0.062), w - 0.146, 0.018, 0.019, 0xb57b46)
      const u = x + s * (w / 2 - 0.15)
      timber(u, 0.115, z, 0.079, 0.079, d - 0.183, beam)
      for (const t of [-1, 1]) {
        const v = z + t * (d / 2 - 0.116)
        if (h > 0.5) trestle(b, timber, u, v, h, 0x794229)
        else timber(u, 0.19, v, 0.095, 0.36, 0.088, 0x6f3b23)
        b.oval(u, h - 0.133, z + t * (d / 2 - 0.064), 0.023, 0.023, 0.014, 0x241810)
      }
    }
    timber(x, 0.116, z, w - 0.178, 0.072, 0.059, 0x6d3c1f)
  }
  function cup(x, y, z, pewter = false) {
    const color = pewter ? 0xa9a5a1 : 0x994826
    setItem(b, owner, 'cup', x, y, z, () => {
      beaker(b, x, y, z, color, pewter)
      b.add(handle, x + 0.066, y + 0.083, z, 1, 1.21, 1, pewter ? 0xaaa8a6 : 0x863718, null, pewter ? 'metal' : 'glaze')
    }, { color })
  }
  function flask(x, y, z, c, shelf = true) {
    const s = shelf ? .9 : 1.28
    setItem(b, owner, 'jug', x, y, z, () => {
      b.local(x, y, z, .25 * cos(x * 13 + z), () => pitcher(b, 0, 0, 0, s, c, shelf))
    }, { r: .096 * s, h: .268 * s, color: c })
  }
  const bookcase = (x, z) => {
    timber(x, 1.008, z, 2, 1.956, 0.264, 0x441f13)
    for (const s of [-1, 1]) {
      timber(x + 0.995 * s, 0.992, z - 0.125, 0.077, 1.92, 0.42, 0x64351b)
      timber(x + 0.995 * s, 1.019, z - 0.337, 0.054, 1.84, 0.029, 0x975936)
    }
    for (let i = 0; i < 5; i++) {
      timber(x, 0.151 + 0.43 * i, z - 0.15, 2.08, 0.052, 0.45, 0x8e532c)
      timber(x, 0.122 + 0.43 * i, z - 0.365, 2.077, 0.018, 0.034, 0xb47944)
    }
    timber(x, 1.935, z - 0.137, 2.122, 0.076, 0.479, 0x62341e)
    timber(x, 1.976, z - 0.137, 2.173, 0.024, 0.494, 0xbc7746)
    // Keep the identity and gap of each shelf book. The visible spines
    // get raised sewing supports, with a few fore-edges turned out.
    const dyes = [0x59281f, 0x803522, 0x98572f, 0x294535, 0x421f19, 0xc29557]
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 20; j++) {
        if (R() < 0.1) continue
        const y = 0.177 + 0.43 * i,
          u = x - 0.9 + j * 0.095,
          h = 0.22 + R() * 0.158
        mark(
          { root: inside },
          u,
          y + h / 2,
          z - 0.33,
          0.055,
          bookFor(i * 37 + j * 3.3 + 5, h * 0.72, 'room'),
          h / 2 - 0.05,
        )
        const dye = dyes[Math.floor(R() * dyes.length)]
        const front = z - 0.344 - 0.023 * cos(j * 3.6 + i * 8)
        const thick = 0.032 + 0.011 * sin(j * 5.1 + i * 2.1)
        box(u, y + h / 2, front + 0.096, 2 * thick, h, 0.183, dye)
        box(u, y + h - 0.004, front + 0.096, 2 * thick - 0.012, 0.009, 0.161, 0xd7bd89)
        if ((i + j) % 7 === 1) {
          box(u, y + h / 2, front + 0.004, 2 * thick - 0.013, h - 0.013, 0.005, 0xbd9d68)
          continue
        }
        const support = (height, span, colour, radius) => {
          sheet(
            b,
            5,
            1,
            (a, v) => [
              u + thick * cos(a * PI),
              y + height + span * (v - 0.5),
              front + 0.005 - radius * sin(a * PI),
              0.69 + 0.3 * v,
            ],
            colour,
          )
        }
        support(h / 2, h, dye, 0.018)
        for (const k of [0.106, 0.307, 0.69, 0.887]) support(h * k, 0.006, j % 3 ? 0xb37738 : 0x401813, 0.0215)
      }
    }
    for (let j = 0; j < 3; j++) flask(x - 0.72 + j * 0.267, 1.467, z - 0.24, [green, 0xa86231, 0x664633][j])
    setItem(b, owner, 'bowl', x + .2, 1.467, z - .25, () =>
      dish(b, x + .2, 1.467, z - .25, .116, 0x986039, null, true), { r: .116, h: .07 })
    candle(x + 0.61, 1.467, z - 0.272, 0.106)
    solid(x, z - 0.125, 2.1, 0.69)
  }
  bookcase(-9.86, 15.51)
  function page(map, x, y, z, w, d, side, bend) {
    const geo = new T.PlaneGeometry(w, d, 24, 1).rotateX(-PI / 2)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setY(i, bend(0.5 + (side * pos.getX(i)) / w))
    geo.computeVertexNormals()
    const p = new T.Mesh(geo, new T.MeshLambertMaterial({ map }))
    p.position.set(x, y, z)
    p.receiveShadow = true
    inside.add(p)
  }
  // Small woodcut and letterpress impressions on the open pages.
  function leaf(verso) {
    return paint(512, 720, (c, w, h) => {
      c.fillStyle = '#fff1c8'
      c.fillRect(0, 0, w, h)
      const bits = rng(1559)
      c.fillStyle = '#91562117'
      for (let i = 0; i < 1300; i++) c.fillRect(bits() * w, bits() * h, 0.85 + bits() * 5, 1)
      for (let i = 0; i < 100; i++) c.fillRect(0, i * 7.2, w, 1)
      c.strokeStyle = '#522d21'
      c.strokeRect(30, 30, w - 60, h - 60)
      c.strokeRect(35, 35, w - 70, h - 70)
      for (const x of [49, w - 49])
        for (const y of [49, h - 49]) {
          c.save()
          c.translate(x, y)
          c.fillStyle = '#653224'
          for (let k = 0; k < 6; k++) {
            c.beginPath()
            c.ellipse(0, 7, 2.8, 6, 0, 0, PI * 2)
            c.fill()
            c.rotate(PI / 3)
          }
          c.restore()
        }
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
  // Spread a narrow Turkey-work carpet over the writing board. Its
  // turned ends protect the stock while leaving bare oak under the candles.
  const rug = (x, y, z) => [x - 9.59, y, z]
  panel(
    b,
    6,
    [rug(-0.622, 0.784, 9.076), rug(0.622, 0.784, 9.076), rug(0.622, 0.784, 10.164), rug(-0.622, 0.784, 10.164)],
    0,
    1,
    0,
    0.76,
  )
  panel(
    b,
    6,
    [rug(-0.622, 0.784, 10.164), rug(0.622, 0.784, 10.164), rug(0.622, 0.46, 10.177), rug(-0.622, 0.46, 10.177)],
    0,
    1,
    0.76,
    1,
  )
  for (let i = 0; i < 49; i++) {
    const x = -10.198 + i * 0.0253
    rod([x, 0.462, 10.176], [x + 0.004, 0.414 + 0.009 * sin(i * 5), 10.18], 0.004, 0xe6ca8a, 0.002, 4)
  }
  const volumes = new Batch()
  volumes.kind = F.hide
  volumes.box(-9.55, 0.805, 9.73, 0.81, 0.037, 0.56, 0x672714)
  const paperY = (v) => 0.872 + 0.016 * sin(PI * v) - 0.019 * (1 - v) ** 8
  for (const s of [-1, 1]) {
    volumes.kind = F.pages
    volumes.box(-9.55 + 0.189 * s, 0.836, 9.73, 0.365, 0.029, 0.525, paper)
    for (const side of [-1, 1]) {
      sheet(
        volumes,
        16,
        1,
        (u, v) => [
          -9.55 + s * (0.006 + u * 0.366),
          0.84 + (paperY(u) - 0.84) * v,
          9.73 + side * 0.262,
          sin(u * 2) + 0.54,
        ],
        paper,
      )
    }
    page(leaf(s < 0), -9.55 + 0.189 * s, 0, 9.73, 0.364, 0.52, s, paperY)
  }
  for (let i = 0; i < 5; i++) {
    const angle = -0.2 + R() * 0.4,
      y = 0.82 + i * 0.081
    volumes.local(-10.607, y, 9.61, angle, () => {
      volumes.frame.multiply(new T.Matrix4().makeRotationX(-PI / 2))
      binding(volumes, 0.372 - i * 0.019, 0.47 - i * 0.019, 0.079, i % 2 ? green : 0x67291d)
    })
  }
  finishObject(volumes, inside)
  for (let i = 0; i < 3; i++) candle(-8.824 + i * 0.213, 0.78, 9.244 + R() * 0.142, 0.125 + R() * 0.217)
  b.local(-8.571, 0.784, 9.79, -0.097, () => {
    panel(b, 11, [
      [-0.143, 0, -0.182],
      [0.143, 0, -0.182],
      [0.143, 0, 0.182],
      [-0.143, 0, 0.182],
    ])
    b.cyl(0.095, 0.005, 0.132, 0.028, 0.031, 0.01, 0x86211d, 11)
    b.cyl(0.095, 0.011, 0.132, 0.019, 0.02, 0.003, 0xc33221, 9)
  })
  turned(
    b,
    -8.824,
    0.78,
    9.85,
    [
      [0, 0.067],
      [0.011, 0.079],
      [0.018, 0.076],
      [0.067, 0.063],
      [0.085, 0.041],
      [0.094, 0.041],
      [0.1, 0.048],
      [0.11, 0.047],
      [0.11, 0.031],
      [0.089, 0.028],
      [0.088, 0],
    ],
    0x284038,
    'glaze',
    16,
  )
  b.cyl(-8.824, 0.873, 9.85, 0.032, 0.032, 0.008, black, 12)
  b.cyl(-8.824, 0.795, 9.85, 0.078, 0.078, 0.005, brass, 14, null, 'metal')
  b.local(-8.819, 0.873, 9.85, 0.306, () => {
    const stem = (v) => [0.171 * v + 0.079 * v * v, 0.482 * v, 0]
    rod(stem(0), stem(0.34), 0.004, 0xc19e60, 0.004)
    for (const side of [-1, 1]) {
      sheet(
        b,
        2,
        24,
        (u, v, i, j) => {
          const k = 0.25 + 0.75 * v
          const [x, y] = stem(k)
          const w = side * u * (side > 0 ? 0.051 : 0.037) * sin(PI * v) ** 0.64
          return [x + w, y - 0.44 * w, 0.013 * sin(v * PI) * u, i === 0 ? 0.68 : j % 2 ? 1.07 : 0.9]
        },
        paper,
      )
    }
  })
  table(-6.21, 14.36, 2.39, 1.03)
  fitting(b,'seat',-6.21,.44,15.26,{w:2.24,d:.41,yaw:PI})
  fitting(b,'hanging',-6,1.99,15.73,{w:2.59,h:1.27,d:.08,yaw:PI})
  table(-6.21, 15.26, 2.24, 0.41, 0.44)
  cup(-6.95, 0.781, 14.3, true)
  cup(-5.49, 0.781, 14.41)
  flask(-6.398, 0.781, 14.43, 0x96452a, false)
  flask(-5.971, 0.781, 14.52, 0x485228, false)
  setItem(b, owner, 'bowl', -6.65, .781, 14.026, () => {
    dish(b, -6.65, 0.781, 14.026, 0.168, 0x81432b, 0x795321)
    for (let i = 0; i < 12; i++) {
      const a = i * 2.34,
        r = 0.089 * sin(i * 1.35)
      b.oval(-6.65 + r * cos(a), 0.862, 14.026 + r * sin(a), 0.035, 0.016, 0.025, i % 2 ? 0xbe934d : 0x7b912b)
    }
  }, { r: .168, h: .101 })
  setItem(b, owner, 'bowl', -6.118, .781, 14.063, () =>
    dish(b, -6.118, .781, 14.063, .181, 0x9c7144), { r: .181, h: .109 })
  setItem(b, owner, 'bread', -6.118, .822, 14.063, () => splitLoaf(b, -6.118, .822, 14.063, .126))
  // A small game of hazard, with one throw left on the table.
  for (const [x, z, n] of [
    [-5.63, 14.094, 3],
    [-5.524, 14.039, 6],
  ]) {
    b.local(x, .781, z, sin(x * 3), () => setItem(b, owner, 'die', 0, 0, 0, () => {
      box(0, 0.018, 0, 0.036, 0.036, 0.036, 0xfcdeab)
      for (let i = 0; i < n; i++) {
        const u = n === 3 ? i - 1 : i % 2 ? 1 : -1
        const v = n === 3 ? i - 1 : Math.floor(i / 2) - 1
        b.cyl(u * 0.009, 0.036, 0.01 * v, 0.0027, 0.0027, 0.001, 0x351815, 6)
      }
      b.oval(0, 0.018, -0.018, 0.006, 0.006, 0.0012, 0x351815)
    }))
  }
  for (const x of [-7.16, -6.81, -6.47]) candle(x, 0.78, 14.697, 0.194 + 0.067 * sin(x * 14))
  const seat = [
    [0, 0.223],
    [0.012, 0.254],
    [0.037, 0.264],
    [0.041, 0.294],
    [0.08, 0.302],
    [0.087, 0.29],
    [0.092, 0.278],
    [0.092, 0],
  ]
  for (const [x, z] of [
    [-10.98, 10.55],
    [-5.47, 13.37],
    [-11.84, 14.02],
  ]) {
    fitting(b,'seat',x,.48,z)
    turned(b, x, 0.42, z, seat, 0x97552d, 'wood', 16)
    shadows.push([x, z, 0.89, 0.84])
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
  // A continuous brick bond runs across the jambs and chimney breast.
  // The darkest masonry is inside the opening, behind the fire.
  b.box(-12.78, 1.64, 11.77, 0.28, 3.28, 2.7, 0x3f3029, null, 'brick')
  for (let i = 0; i < 5; i++) b.box(-12.18, 0.089, 10.6 + i * 0.585, 1.46, 0.153, 0.58, 0xd8c8b2, null, 'stone')
  for (const s of [-1, 1]) {
    b.box(-12.48, 0.76, 11.77 + s * 1.225, 0.762, 1.196, 0.35, 0xc4a08b, null, 'brick', [0.173, 0.77])
    b.box(-12.46, 0.252, 11.77 + s * 1.225, 0.85, 0.18, 0.434, 0x997660, null, 'stone')
    b.box(-12.46, 1.28, 11.77 + s * 1.225, 0.85, 0.116, 0.434, 0xcead87, null, 'stone')
  }
  b.box(-12.48, 2.319, 11.77, 0.762, 1.937, 2.8, 0xd3af91, null, 'brick', [1.235, 1.184])
  for (const y of [1.406, 1.558, 1.597]) timber(-11.927, y, 11.77, 0.125, 0.026, 2.97, 0xa06331)
  box(-12.086, 1.51, 11.77, 0.404, 0.193, 2.942, beam, true)
  box(-12.025, 1.395, 11.77, 0.36, 0.105, 2.77, brass, true)
  for (let i = 0; i < 3; i++) cup(-12.05, 1.611, 10.79 + i * 0.182, i !== 1)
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
  // Joined settle with a hinged lid, panelled front and iron hasp.
  b.local(-12.435, 0.037, 9.535, PI / 2, () => {
    fitting(b,'seat',0,.5,.024,{w:1.12,d:.51,fixed:true})
    timber(0, 0.223, 0, 1.34, 0.43, 0.588, 0x63321b)
    timber(0, 0.458, 0, 1.411, 0.082, 0.698, 0x97522c)
    for (const x of [-0.628, 0, 0.628]) timber(x, 0.207, 0.309, 0.076, 0.441, 0.051, 0x89502c)
    for (const y of [0.061, 0.377]) timber(0, y, 0.303, 1.32, 0.072, 0.049, 0x965a2e)
    for (const s of [-1, 1]) {
      field(b, 0.309 * s, 0.211, 0.314, 0.502, 0.211, 0x9e5b30)
      timber(s * 0.64, 0.666, 0, 0.084, 0.076, 0.644, 0x69331d)
      timber(s * 0.64, 0.577, 0.242, 0.063, 0.212, 0.067, 0x945228)
    }
    timber(0, 0.78, -0.254, 1.35, 0.558, 0.082, 0x754829)
    for (const x of [-0.447, 0, 0.447]) field(b, x, 0.783, -0.186, 0.368, 0.382, 0x925525)
    timber(0, 1.061, -0.247, 1.453, 0.081, 0.14, 0x59341f)
    b.box(0, 0.39, 0.351, 0.048, 0.127, 0.012, 0x342624, null, 'metal')
    b.oval(0, 0.378, 0.36, 0.033, 0.028, 0.022, brass)
  })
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
  b.material('flame', blaze())
  for (const [x, height] of [
    [-12.35, 1.068],
    [-12.06, 0.793],
  ])
    b.face([x, 0.225, 12.63], [x, 0.225, 10.91], [x, height, 10.91], [x, height, 12.63], 0xffffff, 'flame', [1, 1])
  for (let i = 0; i < 4; i++)
    rod(
      [-11.92 + R() * 0.14, 0.212 + R() * 0.092, 11.07 + R() * 0.21],
      [-11.9 + R() * 0.085, 0.18 + R() * 0.11, 12.36 + R() * 0.099],
      0.051,
      0x331c13,
    )
  rod([-12.235, 1.19, 10.742], [-12.235, 1.19, 12.799], 0.022, black)
  rod([-12.235, 1.19, 11.49], [-12.235, 0.77, 11.49], 0.026, black)
  turned(
    b,
    -12.235,
    0.456,
    11.49,
    [
      [0, 0.097],
      [0.021, 0.143],
      [0.098, 0.185],
      [0.144, 0.188],
      [0.206, 0.154],
      [0.212, 0.167],
      [0.224, 0.165],
      [0.227, 0.151],
      [0.193, 0.143],
      [0.19, 0.002],
    ],
    0x352d26,
    'metal',
    16,
  )
  for (const s of [-1, 1]) rod([-12.235, 0.794, 11.49], [-12.235, 0.655, 11.49 + s * 0.148], 0.011, black)
  const fireDog = [
    [0, 0.067],
    [0.038, 0.064],
    [0.066, 0.031],
    [0.181, 0.027],
    [0.209, 0.047],
    [0.247, 0.026],
    [0.251, 0],
  ]
  for (const s of [-1, 1]) {
    const z = 11.77 + s * 0.574
    turned(b, -11.77, 0.157, z, fireDog, 0x352f2c, 'metal', 9)
    b.cyl(-11.995, 0.252, z, 0.021, 0.021, 0.535, black, 8, [0, 0, 1.571], 'metal')
  }
  firewood(b, owner, -11.83, .334, 11.88, PI / 2)
  solid(-12.28, 11.76, 1.48, 2.9)
  const light = (x, y, z, k, color = 0xffa140, d = 5) => {
    const l = new T.PointLight(color, k, d, 1.68)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  const hearth = light(-11.49, 0.67, 11.71, 6.1, 0xff8b2c, 5.6),
    desk = light(-8.62, 1.44, 9.69, 1.24)
  const supper = light(-6.78, 1.47, 14.255, 1.92)
  const atDesk = candles.filter(c => c.local[2] < 10 && c.local[1] < 1.5)
  const atTable = candles.filter(c => c.local[2] > 14 && c.local[1] < 1.5)
  const fraction = a => a.reduce((n,c) => n + Number(c.power !== 0), 0) / Math.max(1, a.length)
  // Joined lengths of plaited rush matting in the traffic across the
  // common room. Keep the drinking and writing tables out of the path.
  for (let i = 0; i < 3; i++) {
    const x = -10.28 + i * 1.243
    fitting(b,'rug',x+.62,.04,12.117,{w:1.24,d:2.146,h:.045})
    panel(b, 8, [
      [x, 0.039, 11.044],
      [x + 1.241, 0.039, 11.044],
      [x + 1.241, 0.039, 13.19],
      [x, 0.039, 13.19],
    ])
  }
  for (const z of [8.24,15.74]) for (let i=0;i<5;i++)
    fitting(b,'timber',-11.73+1.66*i,.58,z,{w:1.63,d:.11,h:.94,yaw:z>12?PI:0})
  // A painted cloth hangs between the studs above the ale table.
  rod([-7.54, 2.652, 15.736], [-4.53, 2.652, 15.736], 0.021, beam)
  for (const x of [-7.49, -4.58]) {
    b.oval(x, 2.652, 15.736, 0.039, 0.047, 0.047, brass)
    rod([x, 2.64, 15.735], [x, 2.565, 15.979], 0.018, black)
  }
  const fold = (u, y) => [-4.732 - u * 2.59, y, 15.735 + 0.028 * sin(16 * PI * u)]
  for (let i = 0; i < 32; i++) {
    const l = i / 32,
      r = (i + 1) / 32
    panel(b, 4, [fold(l, 2.65), fold(r, 2.65), fold(r, 1.327), fold(l, 1.327)], l, r)
  }
  b.complete()
  inside.add(lamplight(candles))
  const shade = contact(inside, 1, 1, 0.041, shadows.length)
  shadows.forEach(([x, z, w, d], i) => shade.setMatrixAt(i, new T.Matrix4().makeScale(w, 1, d).setPosition(x, 0, z)))
  const middle = new T.Vector3(-8, 1, 12)
  // `eye` is where the camera stands, in Bankside's own numbers.
  return (t, eye) => {
    inside.visible = eye.distanceToSquared(middle) < 36 * 36
    if (!inside.visible) return
    const flutter = flicker.value
    hearth.intensity = 5.05 + flutter * (0.54 * sin(t * 7) + 0.34 * sin(t * 13))
    desk.intensity = (1.13 + flutter * .08 * sin(t * 7.6)) * fraction(atDesk)
    supper.intensity = 1.92 * fraction(atTable)
  }
}
