import { setItem } from '../things/ware-batch.js'
import { firewood } from '../things/ware-model.js'
import { fitting, coffer as chest } from '../things/fittings.js'
// Furniture and the work of the household. Only the places given in the
// records are known. The beds, press and tables are particular to this walk.
import * as T from 'three'
import { Frame, texture } from '../places/craft.js'
import { roastingFire } from './roasting.js'
import { carving } from '../places/joinery.js'
import { turned, pitcher } from '../places/turnery.js'
import { orchard } from '../places/produce.js'
import { blaze } from '../places/hearth.js'
import { candleFlame } from '../places/wicks.js'
import { placeCargo } from '../places/street-cargo.js'
import { rng } from '../motion.js'

const { PI, sin, cos } = Math
const timber = 0x86502b,
  oak = 0x62321c,
  edge = 0xa76e3a,
  dark = 0x331f17
const brass = 0xca913e,
  gold = 0xf2bf50,
  iron = 0x392f2b,
  copper = 0xb7633a
const linen = 0xffeac2,
  velvet = 0x9f2030,
  wool = 0x305d57
const ground = 0.04,
  upper = 4.2
const sides = [-1, 1]

function damask() {
  const map = texture(512, 512, (g) => {
    g.fillStyle = '#a22a28'
    g.fillRect(0, 0, 512, 512)
    for (let x = 0; x <= 512; x += 128)
      for (let y = x % 256; y <= 512; y += 256) {
        g.save()
        g.translate(x, y)
        g.fillStyle = '#c53d2c'
        g.strokeStyle = '#edb658'
        g.lineWidth = 2.4
        for (let j = 0; j < 4; j++) {
          g.rotate(PI / 2)
          g.beginPath()
          g.moveTo(0, 0)
          g.bezierCurveTo(-20, -42, -7, -55, 0, -91)
          g.bezierCurveTo(7, -55, 20, -42, 0, 0)
          g.fill()
          g.stroke()
          g.beginPath()
          g.moveTo(0, -106)
          g.quadraticCurveTo(31, -34, 106, 0)
          g.stroke()
          g.beginPath()
          g.arc(37, -37, 11, 0, 2 * PI)
          g.stroke()
        }
        g.restore()
      }
  })
  return new T.MeshPhongMaterial({ map, bumpMap: map, bumpScale: 0.011, side: T.DoubleSide })
}

// A painted device for the cloth of estate. Compare the four quarters and
// Garter of Elizabeth's arms, Pitts Digital Image Archive, Emory ID 18201.
function device() {
  const map = texture(640, 768, (g) => {
    const yellow = '#f9ca51',
      border = '#653310',
      blue = '#193d7a'
    g.translate(320, 452)
    function circle(x, y, r, c) {
      g.beginPath()
      g.arc(x, y, r, 0, PI * 2)
      g.fillStyle = c
      g.fill()
    }
    const disc = g.createRadialGradient(0, 0, 40, 0, 0, 312)
    disc.addColorStop(0, '#ffdda6')
    disc.addColorStop(1, '#e89b25')
    circle(0, 0, 311, border)
    circle(0, 0, 305, disc)
    circle(0, 0, 292, blue)
    circle(0, 0, 237, disc)
    circle(0, 0, 229, '#77231e')
    const motto = 'HONI SOIT QUI MAL Y PENSE'
    g.font = 'bold 42px Georgia, serif'
    g.textAlign = 'center'
    g.fillStyle = yellow
    for (let i = 0; i < motto.length; i++) {
      g.save()
      g.rotate((i - 12) * 0.2)
      g.fillText(motto[i], 0, -251)
      g.restore()
    }
    const escutcheon = new Path2D('M-153 -145 H153 V3 Q150 129 0 200 Q-150 129 -153 3Z')
    const lily = new Path2D(
      'M-5 19 C-4 -4 -38 -2 -25 14 C-55 1 -29 -37 -7 -6 C-16 -25 -12 -31 0 -49 C12 -31 16 -25 7 -6 C29 -37 55 1 25 14 C38 -2 4 -4 5 19 L12 25 L0 39 L-12 25 Z',
    )
    const beast = new Path2D(
      'M-41 -9 C-25 -17 -4 -3 21 -10 C42 -14 26 -22 17 -18 C0 -10 -15 -29 5 -26 C-6 -21 8 -17 20 -22 C54 -33 53 -8 32 -3 L44 16 L17 16 Q7 12 31 9 L12 2 L7 15 L-10 15 L-8 10 L-2 9 L-5 3 L-22 0 L-44 14 L-60 14 L-54 7 L-46 7 L-38 -1 Z',
    )
    g.save()
    g.clip(escutcheon)
    g.fillStyle = '#bd2826'
    g.fillRect(-158, -154, 316, 356)
    g.fillStyle = blue
    g.fillRect(-158, -152, 158, 152)
    g.fillRect(0, 0, 158, 209)
    g.fillStyle = yellow
    g.strokeStyle = border
    g.lineWidth = 1.8
    for (const s of sides) {
      for (const [x, y] of [
        [-32, -28],
        [32, -28],
        [-18 * s, 29],
      ]) {
        g.save()
        g.translate(s * 72 + x, s * 73 + y)
        g.scale(0.694, 0.687)
        g.fill(lily)
        g.stroke(lily)
        g.fillRect(-15, 7, 30, 7)
        g.restore()
      }
      for (let i = 0; i < 3; i++) {
        g.save()
        g.translate(-s * (s > 0 ? 74 - 10 * i : 85), 33 + 45 * i + (s < 0 ? -145 : 0))
        if (s > 0) g.scale(1.1 - 0.14 * i, 1)
        g.fill(beast)
        g.stroke(beast)
        circle(-38, -13, 12.5, yellow)
        for (const d of sides) circle(-38 + d * 5, -15, 2.4, border)
        circle(-38, -7, 2.3, border)
        g.fillStyle = yellow
        g.restore()
      }
    }
    g.restore()
    g.lineWidth = 7
    g.strokeStyle = yellow
    g.stroke(escutcheon)
    g.fillStyle = disc
    g.strokeStyle = border
    const crown = new Path2D(
      'M-110 -274 L-145 -380 L-84 -345 L-62 -395 L-24 -354 L0 -427 L24 -354 L62 -395 L84 -345 L145 -380 L110 -274 Z',
    )
    g.fill(crown)
    g.stroke(crown)
    for (const x of [-78, 0, 78]) circle(x, -306, 14, x ? blue : '#99231d')
    circle(0, -424, 14, yellow)
  })
  return new T.MeshPhongMaterial({ map, alphaTest: 0.4, side: T.DoubleSide, shininess: 8 })
}

function dresser({ b, root, house, lamps }) {
  const contact = new Frame(root)
  contact.material(
    'contact',
    new T.MeshBasicMaterial({
      map: texture(128, 128, (g) => {
        const a = g.createRadialGradient(64, 64, 2, 64, 64, 64)
        a.addColorStop(0, '#200d00bf')
        a.addColorStop(0.61, '#2412076b')
        a.addColorStop(1, '#28130700')
        g.fillStyle = a
        g.fillRect(0, 0, 128, 128)
      }),
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  b.material('cloth of estate', damask())
  b.material('garter', device())
  function piece(x, y, z, w, h, d, yaw, work) {
    const c = Math.abs(cos(yaw)),
      s = Math.abs(sin(yaw))
    const obstacle = house.box(x, z, w * c + d * s, d * c + w * s, y, y + h, 'furniture')
    const u = w * 0.763 + 0.11,
      v = d * 0.838 + 0.15
    contact.local(x, y + 0.006, z, yaw, () =>
      contact.face([-u, 0, -v], [u, 0, -v], [u, 0, v], [-u, 0, v], 0xffffff, 'contact', [1, 1]),
    )
    b.local(x, y, z, yaw, work)
    return obstacle
  }
  const wood = (x, y, z, w, h, d, c = timber) => b.box(x, y, z, w, h, d, c, null, 'wood')
  const owner = { objectsRoot:root, id:'windsor', lamps }
  function candle(x,y,z,power=1.25) {
    setItem(b,owner,'candle',x,y,z,()=>fixedCandle(x,y,z,power),{h:.536})
  }
  function fixedCandle(x, y, z, power) {
    turned(b,
      x,
      y,
      z,
      [
        [0, 0.11],
        [0.026, 0.12],
        [0.048, 0.062],
        [0.077, 0.036],
        [0.139, 0.028],
        [0.157, 0.044],
        [0.19, 0.03],
        [0.237, 0.027],
        [0.266, 0.082],
        [0.279, 0.079],
        [0.268, 0.039],
      ],
      brass, 'metal', 14,
    )
    b.cyl(x, y + 0.39, z, 0.024, 0.027, 0.245, linen)
    b.cyl(x, y + 0.535, z, 0.005, 0.005, 0.051, dark)
    candleFlame(b, x, y + 0.523, z, 0.084)
    lamps.push([new T.Vector3(x, y + 0.561, z).applyMatrix4(b.frame).toArray(), power])
  }
  function bracket(x, y, z, a, n = 1) {
    b.local(x, y, z, a, () => {
      b.box(0, -0.064, 0.049, 0.12, 0.5, 0.077, iron, null, 'metal')
      b.rod([0, -0.241, 0.093], [0, -0.034, 0.303], 0.018, brass)
      b.rod([0, -0.02, 0.074], [0, -0.02, 0.339], 0.026, iron)
      for (let j = 0; j < n; j++) {
        const u = (j - (n - 1) / 2) * 0.238
        b.rod([0, -0.038, 0.24], [u, -0.01, 0.34], 0.017, brass)
        fixedCandle(u, 0, 0.34, 1.97 / n)
      }
    })
  }
  function table(w, d, h) {
    fitting(b,h<.56?'seat':'table',0,h,0,{w,d})
    b.tabletop(w, d, h, 'Windsor')
    for (const s of sides) {
      const u = (w / 2 - 0.17) * s
      wood(u, h - 0.125, 0, 0.13, 0.166, d - 0.122, oak)
      for (const t of sides) {
        const z = (d / 2 - 0.108) * t
        b.lathe(
          u,
          0,
          z,
          [
            [0, 0.044],
            [0.086, 0.044],
            [0.124, 0.06],
            [0.184, 0.038],
            [h - 0.34, 0.052],
            [h - 0.285, 0.08],
            [h - 0.19, 0.064],
            [h - 0.132, 0.082],
            [h - 0.054, 0.079],
          ],
          oak,
          8,
        )
      }
      wood(u, 0.135, 0, 0.07, 0.066, d - 0.181, oak)
      wood(0, h - 0.125, (d / 2 - 0.104) * s, w - 0.159, 0.116, 0.066, oak)
      wood(0, h - 0.026, (s * d) / 4, w, 0.052, d / 2 - 0.005, s === 1 ? timber : edge)
    }
    wood(0, 0.147, 0, w - 0.189, 0.064, 0.06)
  }
  function coffer() {
    wood(0, 0.309, 0, 1.42, 0.502, 0.662, oak)
    for (let j = -1; j <= 1; j++) {
      wood(j * 0.416, 0.317, 0.335, 0.346, 0.346, 0.025, dark)
      wood(j * 0.416, 0.317, 0.347, 0.308, 0.307, 0.028)
      carving(b,j*.416,.317,.362,.147)
    }
    for (const s of sides) {
      wood(s * 0.634, 0.307, 0, 0.111, 0.595, 0.709)
      b.box(s * 0.446, 0.576, 0, 0.061, 0.061, 0.743, iron, null, 'metal')
    }
    wood(0, 0.583, 0, 1.486, 0.074, 0.727, edge)
    b.box(0, 0.497, 0.371, 0.114, 0.177, 0.029, iron, null, 'metal')
    b.ball(0, 0.514, 0.396, 0.045, 0.045, 0.019, brass)
  }
  function linenStack(x, y, z, n = 4) {
    for (let i = 0; i < n; i++) {
      const d = 0.38 + 0.036 * sin(i),
        h = y + 0.067 * i
      b.local(x + 0.023 * sin(4 * i), h, z, 0.062 * cos(i), () => {
        b.box(0, 0.033, 0, 0.52, 0.063, d, linen, null, 'cloth')
        b.cyl(0, 0.034, d / 2, 0.032, 0.032, 0.51, 0xf2dcac, 9, [0, 0, PI / 2])
        for (const s of sides) b.box(s * 0.174, 0.034, 0.014, 0.012, 0.069, d + 0.036, 0x535658)
      })
    }
  }
  function bed(x, y, z, tint, pallet) {
    const obstacle = piece(x, y, z, 1.26, 0.63, 2.16, 0, () => {
      const h = pallet ? 0.039 : 0.38
      if (!pallet) {
        fitting(b,'bed',0,.56,0,{w:1.26,d:2.16})
        for (const s of sides) {
          wood(0, s < 0 ? 0.47 : 0.303, 1.038 * s, 1.168, s < 0 ? 0.774 : 0.383, 0.112, oak)
          wood(s * 0.558, 0.284, 0, 0.104, 0.218, 2.076)
          for (const t of sides) {
            const a = t < 0 ? 1.16 : 0.616
            wood(s * 0.589, a / 2, t * 1.028, 0.097, a, 0.097, oak)
            turned(b,s*.589,a-.04,t*1.028,[[0,.05],[.012,.069],[.041,.04],[.102,.077],[.146,.045],[.171,.006]],edge,'wood',10)
            wood(s*.589,a-.056,t*1.028,.123,.031,.123,edge)
          }
        }
      }
      const cloth = pallet || b
      cloth.box(0, h + 0.072, 0, 1.089, 0.154, 1.966, linen, null, 'cloth')
      cloth.ball(-0.056, h + 0.203, -0.715, 0.916, 0.17, 0.414, 0xffeecf, [0, 0.086, 0])
      // The woven bands follow the blanket down over the rail.
      const hem = (i, j) => {
        const x = (i - 7) * (i % 14 === 0 ? .092 : .094)
        return [
          x,
          h + 0.177 + 0.013 * cos(3 * i + j * 0.3) - (i % 14 === 0 ? h * 0.57 + 0.126 : 0),
          [-0.48, -0.358, -0.313, 0.541, 0.562, 0.623, 0.649, 0.995][j] + 0.019 * sin(i * 2),
        ]
      }
      for (let i = 0; i < 14; i++)
        for (let j = 0; j < 7; j++)
          cloth.face(
            hem(i, j),
            hem(i + 1, j),
            hem(i + 1, j + 1),
            hem(i, j + 1),
            j === 0 ? linen : j === 3 || j === 5 ? 0xdb9d54 : tint,
            'cloth',
          )
    })
    return obstacle
  }
  function jug(x, y, z) {
    setItem(b,owner,'jug',x,y,z,()=>pitcher(b,x,y,z,1.57,0xa9562a),{h:.427})
  }
  return {
    piece,
    candle,
    bracket,
    table,
    coffer,
    linenStack,
    bed,
    jug,
    wood,
    finish: () => contact.complete({}, false),
  }
}

// These three men belong to the fiction. The names on the sheet are legible
// from the bed end of the table. The fuller text is in the inspection panel.
function lodgingList(b) {
  const map = texture(416, 528, (g) => {
    g.fillStyle = '#f7d9a6'
    g.fillRect(0, 0, 416, 528)
    g.fillStyle = '#38190f'
    g.font = 'italic 49px Georgia,serif'
    g.fillText('Lodgings', 98, 73)
    g.fillRect(33, 92, 337, 2)
    const rows = [
      ['Barnaby', 'half a bed'],
      ['Hugh', 'at the cooper’s'],
      ['Nicholas', 'a pallet within'],
    ]
    rows.forEach(([name, where], i) => {
      g.font = 'italic 44px Georgia,serif'
      g.fillText(name, 46 + i * 6, 159 + i * 114)
      g.font = 'italic 31px Georgia,serif'
      g.fillText(where, 111 - i * 6, 198 + i * 114)
    })
    g.fillStyle = '#b7845466'
    g.fillRect(7, 252, 405, 4)
  })
  b.material('lodgings', new T.MeshPhongMaterial({ map, side: T.DoubleSide }))
  b.local(0, 0.785, 0.044, 0.119, () => {
    b.box(0, -0.002, 0, 0.38, 0.006, 0.479, linen)
    b.face(
      [-0.19, 0.002, 0.239],
      [0.19, 0.002, 0.239],
      [0.19, 0.002, -0.239],
      [-0.19, 0.002, -0.239],
      linen,
      'lodgings',
      [1, 1],
    )
  })
}

function household(
  { b, house, root },
  { piece, candle, table, coffer, bed, linenStack, jug, wood, bracket },
) {
  piece(27.5, ground, 11.2, 1.481, 0.62, 0.72, 0, () => chest(b,0,0,0,1.48,.72,0,.62))
  piece(28.9, ground, 12.75, 1.492, 0.78, 0.73, -PI / 2, () => {
    table(1.492, 0.73, 0.78)
    lodgingList(b)
    candle(-0.546, 0.78, -0.108)
    jug(0.487, 0.78, -0.048)
  })
  bed(29, ground, 15.3, 0x844228)
  bed(27.87, ground, 18.38, wool)
  // Pegs on the wall by the beds. Towels hang with the same blue edging
  // as the bundle resting on the chest.
  b.local(30.36, ground, 14.54, -PI / 2, () => {
    wood(0, 1.761, 0.033, 5.084, 0.123, 0.082, oak)
    for (let i = -4; i <= 4; i++) b.rod([i * 0.58, 1.764, 0.068], [i * 0.58, 1.824, 0.251], 0.021, edge)
    for (const u of [-3, -2, 2, 4]) {
      const cape = u === 2
      const place = (i, j) => [
        0.58 * u + (i - 8) * (0.006 + j * (cape ? 0.013 : 0.008)) + 0.042 * sin(j * 0.71),
        1.826 - ((cape ? 1.153 : 0.743) * j) / 4 - 0.032 * cos(i + u),
        0.197 + 0.051 * sin(i * 1.91 + u) + 0.029 * cos(j * 0.809),
      ]
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 4; j++)
          b.face(
            place(i, j),
            place(i + 1, j),
            place(i + 1, j + 1),
            place(i, j + 1),
            cape ? 0x663829 : i === 2 || i === 13 ? 0x30527f : linen,
            'cloth',
          )
    }
  })
  piece(25.88, ground, 8.76, 1.42, 1.09, 0.72, 0, () => {
    coffer()
    linenStack(-0.32, 0.62, 0)
    linenStack(0.214, 0.62, 0.014, 6)
  })
  bracket(29.16, 1.574, 8.17, 0)
  bracket(25.61, 1.546, 19.83, PI)
  // The small chamber next to those on duty has a pallet and a press.
  const pallet = new T.Group()
  const bedding = new Frame(pallet)
  root.add(pallet)
  pallet.name = 'Nicholas’s pallet'
  pallet.position.set(-6.85, upper, 4.38)
  const occupied = bed(-6.85, upper, 4.38, 0x625b4a, bedding)
  bedding.complete()
  const folded = new T.Group()
  root.add(folded)
  folded.name = 'Bedding taken up'
  const roll = new Frame(folded)
  folded.position.set(-7.339, upper, 3.855)
  for (let i = 0; i < 3; i++) {
    roll.box(0, 0.084 + i * 0.163, 0, 0.653, 0.161, 1.01, 0xe3ca9e, null, 'cloth')
    roll.cyl(i % 2 ? -0.319 : 0.319, 0.083 + i * 0.163, 0, 0.081, 0.081, 1.01, linen, 10, [PI / 2, 0, 0])
  }
  roll.cyl(0, 0.592, 0, 0.135, 0.135, 1.063, 0x625b4a, 14, [PI / 2, 0, 0])
  for (const s of sides) roll.cyl(0, 0.592, s * 0.379, 0.138, 0.138, 0.021, 0xbe9554, 14, [PI / 2, 0, 0])
  roll.complete()
  const stored = house.box(-7.339, 3.855, 0.804, 1.083, upper, upper + 0.73, 'furniture')
  house.night = (night, p) => {
    if (night === pallet.visible) return
    // Wait to lay it down or fold it until Will steps out of the way.
    const next = night ? occupied : stored
    if (
      p &&
      Math.abs(p.y - upper) < 0.8 &&
      p.x > next.x - 0.32 &&
      p.x < next.X + 0.32 &&
      p.z > next.z - 0.32 &&
      p.z < next.Z + 0.32
    )
      return
    folded.visible = occupied.off = !night
    pallet.visible = stored.off = night
  }
  house.night(false)
  piece(-2.16, upper, 5.091, 2.21, 1.078, 0.811, PI, () => {
    table(2.21, 0.811, 0.84)
    linenStack(0.562, 0.84, 0.014)
    linenStack(-0.083, 0.84, -0.075, 3)
    candle(-0.828, 0.84, 0)
  })
  piece(-2.54, upper, 1.086, 1.69, 2.414, 0.688, 0, () => {
    wood(0, 1.26, 0, 1.689, 2.395, 0.57, dark)
    for (const h of [0.156, 0.863, 1.34, 2.316]) wood(0, h, 0, 1.778, 0.097, 0.724)
    for (const s of sides) {
      wood(s * 0.39, 1.807, 0.315, 0.742, 0.839, 0.079)
      wood(s * 0.39, 1.807, 0.357, 0.61, 0.696, 0.056, oak)
      wood(s * 0.39, 0.512, 0.332, 0.748, 0.605, 0.097)
      b.ball(s * 0.107, 1.762, 0.406, 0.067, 0.067, 0.067, brass)
    }
    linenStack(0, 0.913, 0.224)
  })
  bracket(1.84, upper + 1.534, 4.315, -PI / 2)
  // A rush mat for the pallet, shoes left beside it.
  b.box(-6.942, upper + 0.006, 4.391, 1.484, 0.01, 2.411, 0xb38346, null, 'straw')
  for (const s of sides) {
    b.oval(-6.321 + s * 0.119, upper + 0.049, 5.853, 0.167, 0.112, 0.323, 0x502716, [0, s * 0.213, 0])
    b.oval(-6.335 + s * 0.119, upper + 0.117, 5.803, 0.156, 0.132, 0.214, 0x44271b)
  }
  // Passage and stair lit from wall brackets. The entrance on the right
  // leads to the Presence Chamber. The door to the left is for the linen.
  bracket(2.17, 1.65, 13.19, PI / 2)
  bracket(5.96, 2.854, 9.3, -PI / 2)
  bracket(3.04, 4.844, 5.48, PI / 2)
  bracket(6.09, upper + 1.64, 0.67, 0, 2)
  bracket(23.83, 1.86, 15.731, -PI / 2)
  bracket(8.17, 1.86, 11.264, PI / 2)
  bracket(14.17, 1.89, 8.17, 0)
  bracket(18.261, 1.86, 20.83, PI)
}

function kitchens({ root, b, lamps, house }, { piece, table, jug, wood, bracket }) {
  const r = rng(1901)
  // The court floor ends at the gate and corner piers. Leave the
  // passage by the porter's desk clear as the casks move about.
  const court = house.rooms.find(q => q.key === 'kitchen-court')
  const bounds = { minX: court.x + 1.2, maxX: court.X - 1.2, minZ: court.z + 0.38, maxZ: court.Z - 1.36 }
  const casks = [
    [9.64, 9.01],
    [10.44, 8.91],
    [22.39, 9.038],
    [9.64, 18.32],
    [10.37, 18.79],
    [9.64, 19.22],
  ]
  placeCargo(root, casks.map(([x, z], i) => ({
    id: 'kitchen-court/' + i, kind: 'barrel', x, z, y: ground, r: 0.371, h: 0.915, bounds,
  })))
  piece(16, ground, 1.78, 4.414, 3.383, 2.22, 0, () => {
    b.box(0, 1.196, -0.79, 4.394, 2.42, 0.619, 0x3c2924, null, 'brick')
    b.box(0, 0.079, 0, 4.375, 0.151, 2.13, 0xa67555, null, 'stone')
    for (const s of sides) {
      b.box(s * 1.957, 1.289, 0, 0.521, 2.59, 2.071, 0xe6c99b, null, 'stone')
      b.box(s * 1.97, 2.172, 0.02, 0.67, 0.196, 2.184, 0xdec29b)
      b.rod([s * 1.217, 0.146, .584], [s * 1.217, 1.467, .584], 0.033, iron)
    }
    b.box(0, 2.857, -0.013, 4.534, 0.746, 2.16, 0xe3c294, null, 'stone')
    b.box(0, 2.509, 0.84, 4.619, 0.181, 0.544, 0xd9b582)
    b.rod([-1.33, 1.378, .584], [1.33, 1.378, .584], .035, iron)
    roastingFire(b)
    firewood(b,{objectsRoot:root,id:'windsor'},.19,.36,.71,.073)
  })
  lamps.push([[16, 0.951, 2.657], 3.9])
  for (const x of [11.54, 20.46]) {
    piece(x, ground, 4.332, 3.672, 0.913, 1.209, 0, () => {
      table(3.672, 1.209, 0.913)
      jug(1.376, 0.913, 0.326)
      for (let j = -1; j < 2; j++) {
        b.lathe(
          j * 0.72,
          0.914,
          -0.184,
          [
            [0, 0.122],
            [0.112, 0.25],
            [0.156, 0.276],
            [0.158, 0.261],
            [0.046, 0.11],
            [0.032, 0.001],
          ],
          j ? timber : copper,
        )
        for (let i = 0; i < 11; i++) {
          const a = (i%7) * 2*PI/7 + j, d = i<7 ? .158 : .067
          orchard(b,j*.72+d*sin(a), (i<7 ? 1.056 : 1.127)+.026*r(), -.184+d*cos(a),.12,
            [0xab4431,0x908737,0xc48e3d][j+1],j===0,a,i===8)
        }
      }
      for (let i = 0; i < 4; i++) b.ball(i * 0.372 - 1.376, 0.98, 0.296, 0.361, 0.198, 0.245, 0xc88738)
    })
  }
  // Iron hooks, copper pans and ladles at the dressers.
  for (const s of sides) {
    house.box(16 + s * 7.59, 4.35, 0.436, 5.96, 0, 0.872, 'furniture')
    b.local(16 + s * 7.795, 0, 4.35, (-s * PI) / 2, () => {
      wood(0, 2.296, 0.042, 5.67, 0.14, 0.113, oak)
      for (let i = -4; i <= 4; i++) {
        const x = i * 0.572,
          pan = i % 3 !== 0
        const h = 1.555 + 0.16 * cos(3.52 * i)
        b.rod([x, 2.27, 0.067], [x, 2.287, 0.243], 0.018, iron)
        b.rod([x, 2.289, 0.219], [x, h, 0.164], 0.026, pan ? iron : edge)
        if (pan) {
          b.cyl(x, h, 0.18, 0.226, 0.169, 0.117, copper, 16, [PI / 2, 0, 0], 'metal')
          b.cyl(x, h, 0.241, 0.196, 0.189, 0.02, 0x713622, 16, [PI / 2, 0, 0], 'metal')
        } else {
          b.ball(x, h, 0.179, 0.17, 0.291, 0.082, edge)
        }
      }
      wood(0, 0.814, 0.198, 5.96, 0.102, 0.436)
      for (const x of [-2.3, -0.76, 0.75, 2.31]) {
        wood(x, 0.395, 0.343, 0.104, 0.789, 0.104, oak)
        jug(x - 0.131, 0.864, 0.25)
      }
    })
  }
  for (const x of [11, 16, 21]) {
    wood(x, 6.516, 4.298, 0.287, 0.326, 7.502, oak)
    for (const s of sides) b.beam([x, 4.375, 4.25 + s * 3.6], [x, 6.51, 4.25 + s * 1.786], 0.213, 0.267, oak)
  }
  bracket(8.17, 1.659, 7.369, PI / 2)
  bracket(23.83, 1.659, 7.369, -PI / 2)
}

function pennib(b, x, y, z, turn) {
  b.local(x, y, z, turn, () => {
    const point = (t, edge = 0) => [0.124 * t + 0.029 * t * t + edge, 0.354 * t - 0.025 * t * t, -0.085 * t]
    b.rod(point(0), point(1), 0.005, linen, 6, 0.001)
    for (let i = 0; i < 12; i++) {
      const a = 0.31 + i * 0.057,
        u = a + 0.057
      for (const s of sides) {
        const p = (t, d = 1) =>
          point(t + 0.045, d * s * 0.036 * Math.max(0, sin((PI * (t - 0.31)) / 0.684)) ** 0.75)
        b.face(
          point(a),
          point(u),
          p(u),
          p(a, i === 5 || i === 9 ? 0.4 : 1),
          s > 0 ? 0xf6eacb : 0xe2c8a1,
          'base',
        )
      }
    }
  })
}

// An invented watch table. These are gestures of handwriting on a working
// sheet, not a transcription of a surviving document.
function duty({ b }, { piece, table, candle, wood }) {
  const map = texture(640, 512, (g) => {
    const r = rng(150)
    g.fillStyle = '#ffeec4'
    g.fillRect(0, 0, 640, 512)
    g.fillStyle = '#4c2d1a'
    g.font = 'italic 58px Georgia,serif'
    g.textAlign = 'center'
    g.fillText('The Court', 320, 83)
    g.fillRect(49, 104, 544, 2)
    g.fillStyle = '#a14538a1'
    g.fillRect(187, 104, 2, 351)
    for (let i = 0; i < 7; i++) {
      const y = 144 + i * 46
      g.fillStyle = '#74563b44'
      g.fillRect(47, y + 7, 547, 1.4)
      g.beginPath()
      for (const left of [52, 215, 361, 482]) {
        let x = left
        g.moveTo(x, y)
        for (let k = 0; k < 8; k++) {
          const w = 5 + 9 * r()
          g.bezierCurveTo(x + w, y + 14 * r(), x + w + 9, y - 40 * r(), x + w, y - 16 * r())
          g.quadraticCurveTo(x + w - 11, y + 9 * r(), x + w + 3, y)
          x += w + 2
        }
      }
      g.strokeStyle = '#472513d9'
      g.lineWidth = 1.85
      g.stroke()
    }
    g.fillStyle = '#a97c4145'
    g.fillRect(315, 0, 4, 512)
    g.fillStyle = '#fffbe554'
    g.fillRect(319, 0, 4, 512)
  })
  b.material('duty list', new T.MeshPhongMaterial({ map, side: T.DoubleSide }))
  piece(13.1, ground, 20.3, 1.67, 0.84, 0.76, PI, () => {
    table(1.67, 0.76, 0.84)
    wood(0, 0.714, 0.33, 1.409, 0.114, 0.038, edge)
    for (let j = -7; j <= 7; j++) {
      b.box(j * 0.084, 0.713, 0.356, 0.057, 0.057, 0.013, oak, [0, 0, PI / 4])
      b.oval(j * 0.084, 0.713, 0.366, 0.018, 0.018, 0.011, brass)
    }
    candle(-0.701, 0.84, -0.229, 1.53)
    b.box(-0.026, 0.847, 0.059, 0.643, 0.014, 0.494, 0xdebd85, [0, 0.096, 0])
    b.box(0.02, 0.856, 0.037, 0.641, 0.005, 0.486, linen, [0, -0.055, 0])
    b.face(
      [-0.289, 0.862, 0.284],
      [0.326, 0.862, 0.284],
      [0.326, 0.862, -0.21],
      [-0.289, 0.862, -0.21],
      linen,
      'duty list',
      [1, 1],
    )
    // A folded packet held shut by its own paper and marked with wax.
    b.local(-0.513, 0.841, 0.131, -0.17, () => {
      b.box(0, 0.008, 0, 0.309, 0.014, 0.209, 0xe9cd9d)
      b.face(
        [-0.151, 0.018, -0.101],
        [0.151, 0.018, -0.101],
        [0.013, 0.021, 0.019],
        [-0.009, 0.021, 0.019],
        linen,
        'base',
      )
      b.cyl(0, 0.024, 0.03, 0.038, 0.036, 0.011, 0x993629, 11)
      b.cyl(0, 0.031, 0.03, 0.026, 0.026, 0.003, 0xbd4930, 11)
    })
    b.lathe(
      0.409,
      0.841,
      -0.174,
      [
        [0, 0.065],
        [0.041, 0.076],
        [0.081, 0.063],
        [0.091, 0.034],
        [0.124, 0.028],
        [0.127, 0.04],
      ],
      0x273630,
    )
    b.cyl(0.409, 0.972, -0.174, 0.043, 0.043, 0.006, brass, 10)
    pennib(b, 0.409, 0.972, -0.174, 0.2)
    b.lathe(
      0.619,
      0.841,
      0.123,
      [
        [0, 0.103],
        [0.017, 0.108],
        [0.028, 0.091],
        [0.067, 0.076],
        [0.139, 0.055],
        [0.16, 0.026],
        [0.185, 0.033],
        [0.197, 0.018],
        [0.253, 0.018],
        [0.271, 0.03],
        [0.288, 0.023],
        [0.294, 0.001],
      ],
      brass,
      16,
    )
    for (const [h, radius] of [
      [0.025, 0.099],
      [0.049, 0.087],
      [0.117, 0.062],
    ])
      b.cyl(0.619, 0.841 + h, 0.123, radius, radius, 0.005, gold, 16)
  })
}

// The volume can be seen even before the Queen begins her translation.
// The Latin is a new exercise about how a report changes as it travels.
// It gives this prop some legible type without claiming to reproduce a
// particular volume or any of Elizabeth's writing.
function reading(b) {
  b.material(
    'leaves of a book',
    new T.MeshPhongMaterial({
      side: T.DoubleSide,
      map: texture(768, 576, (g) => {
        const leaves = [
          'Audivi heri duos amicos in horto inter se colloquentes. Alter ad flumen iter parabat, alter domi manere volebat. Puer quidam, qui forte sub arbore sedebat, extrema tantum verba audivit. Is statim ad portam cucurrit et ambos ante noctem discessuros esse dixit. Quaero igitur quid ipse viderit, quid ex aliis audiverit, quid denique sua sponte addiderit. Non enim omnia quae ad nos perveniunt eadem sunt quae primus ille nuntius audivit.',
          'Est prope flumen parva domus, in qua senex cum duobus filiis habitat. Ad eum quoque fama illa pervenit. Cum autem de via quaereret, nemo ei respondere potuit. Tum senex ridens ad filios conversus est. Si quis vobis aliquid narraverit, primum quaerite unde id sciat. Deinde, si res dubia videbitur, ad ipsum fontem redite. Haec verba senis saepe mecum reputo, cum in foro multos de rebus incertis disputantes audio.',
        ]
        g.fillStyle = '#fae6bd'
        g.fillRect(0, 0, 768, 576)
        for (const x of [0, 384]) {
          const page = leaves[x ? 1 : 0]
          const words = page.slice(1).split(' ')
          g.fillStyle = '#60381f'
          g.strokeStyle = '#805427'
          g.strokeRect(x + 41, 53, 302, 452)
          g.font = 'italic 19px Georgia,serif'
          g.textAlign = 'center'
          g.fillText(x ? 'XXIX' : 'XXVIII', x + 192, 36)
          g.textAlign = 'left'
          for (let i = 0; i < 19 && words.length; i++) {
            const u = x + 53 + (i < 3 ? 64 : 0)
            g.fillStyle = i === 12 ? '#962b24' : '#432719'
            let line = words.shift()
            while (words.length && g.measureText(line + ' ' + words[0]).width < x + 332 - u)
              line += ' ' + words.shift()
            g.fillText(line, u, 81 + i * 22)
          }
          g.font = 'bold 59px Georgia,serif'
          g.fillStyle = '#a3221a'
          g.fillText(page[0], x + 54, 114)
          g.strokeStyle = '#af7526'
          g.strokeRect(x + 51, 64, 54, 58)
        }
        const shade = g.createLinearGradient(0, 0, 768, 0)
        shade.addColorStop(0, '#51260b1c')
        shade.addColorStop(0.36, '#65341300')
        shade.addColorStop(0.5, '#3212008c')
        shade.addColorStop(0.64, '#45210a00')
        shade.addColorStop(1, '#59310a25')
        g.fillStyle = shade
        g.fillRect(0, 0, 768, 576)
      }),
    }),
  )
  b.local(-0.322, 0.84, 0.136, 0.097, () => {
    b.box(0, 0.014, 0, 0.566, 0.026, 0.432, 0x502412, null, 'wood')
    b.box(0, 0.048, 0, 0.54, 0.052, 0.406, 0xd7b680)
    for (const side of sides) {
      for (let k = 0; k < 5; k++)
        b.box(side * 0.137, 0.027 + 0.009 * k, 0, 0.266, 0.002, 0.41, k % 2 ? 0xa57d47 : linen)
      b.box(side * 0.286, 0.021, 0.088, 0.053, 0.025, 0.032, brass)
    }
    const a = (j, z) => [j * 0.045, 0.075 + 0.024 * sin(Math.abs(j) * 0.563), z]
    for (let j = -6; j < 6; j++) {
      b.face(
        a(j, 0.206),
        a(j + 1, 0.206),
        a(j + 1, -0.206),
        a(j, -0.206),
        0xffffff,
        'leaves of a book',
        [1, 1],
      )
      const uv = b.bins.get('leaves of a book').uv,
        k = uv.length
      uv[k - 8] = uv[k - 2] = (j + 6) / 12
      uv[k - 6] = uv[k - 4] = (j + 7) / 12
    }
    b.box(0.011, 0.067, 0.25, 0.017, 0.006, 0.11, 0x94332a, null, 'cloth')
  })
  b.box(0.328, 0.846, -0.226, 0.379, 0.009, 0.344, linen, [0, 0.095, 0])
  b.cyl(0.536, 0.856, -0.185, 0.037, 0.037, 0.018, 0xa2382d, 11)
  for (const s of sides) {
    b.box(0.649 + s * 0.018, 0.848, 0.187, 0.029, 0.015, 0.36, 0x813827, [0, -0.37, 0])
    b.rod([0.708 + s * 0.018, 0.854, 0.021], [0.742 + s * 0.018, 0.857, -0.053], 0.007, brass, 6, 0.002)
  }
}

function canopy(b) {
  // The cloth of estate hangs just in front of the oak rail. Two lengths
  // of cut velvet fall in shallow folds over the edges of the damask.
  b.face(
    [-1.45, 0.179, -0.719],
    [1.45, 0.179, -0.719],
    [1.45, 3.92, -0.719],
    [-1.45, 3.92, -0.719],
    linen,
    'cloth of estate',
    [2.7, 3.48],
  )
  b.face(
    [-0.591, 1.946, -0.706],
    [0.591, 1.946, -0.706],
    [0.591, 3.364, -0.706],
    [-0.591, 3.364, -0.706],
    gold,
    'garter',
    [1, 1],
  )
  for (const s of sides) {
    const edge = (j, k) => {
      const gather = Math.exp(-((k - 5) ** 2) / 5)
      const v = j / 28
      return [
        s * (1.431 - v * (0.404 - 0.216 * gather) + 0.05 * gather),
        0.166 + k * 0.313,
        -0.614 + 0.044 * cos((j * PI) / 3.5) + 0.036 * v,
      ]
    }
    for (let k = 0; k < 12; k++) {
      for (let j = 0; j < 28; j++) {
        const c = j === 26 || j === 1 ? gold : j % 7 < 3 ? 0xa32526 : 0x861322
        b.face(edge(j, k), edge(j + 1, k), edge(j + 1, k + 1), edge(j, k + 1), c, 'cloth')
      }
    }
    b.box(s * 1.382, 1.737, -0.545, 0.227, 0.044, 0.073, brass)
    for (const d of sides) {
      const x = s * (1.237 + d * 0.037),
        y = 1.457 + d * 0.04
      b.rod([1.341 * s, 1.739, -0.501], [x, y, -0.493], 0.011, gold, 7)
      b.lathe(
        x,
        y - 0.146,
        -0.493,
        [
          [0, 0.041],
          [0.091, 0.019],
          [0.111, 0.027],
          [0.146, 0.013],
        ],
        gold,
        7,
      )
    }
  }
  // A narrow matching strip, with gold braid and small flower bosses
  // along the valance. The chair has a loose cushion on its seat.
  b.face(
    [-1.516, 3.677, 0.973],
    [1.516, 3.677, 0.973],
    [1.516, 3.918, 0.973],
    [-1.516, 3.918, 0.973],
    gold,
    'cloth of estate',
    [5.49, 0.445],
  )
  for (const v of [3.668, 3.916, 3.966]) b.box(0, v, 0.978, 3.073, 0.022, 0.019, gold)
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.324
    for (let k = 0; k < 5; k++)
      b.oval(
        x + 0.038 * sin(k * PI * 0.4),
        3.797 + 0.038 * cos(k * PI * 0.4),
        0.987,
        0.066,
        0.066,
        0.036,
        gold,
      )
    b.oval(x, 3.797, 1.009, 0.046, 0.046, 0.026, 0x563b23)
  }
  b.oval(0, 0.819, 0.023, 0.831, 0.157, 0.681, 0xb33e29)
  for (const s of sides) {
    b.box(0.305 * s, 1.26, -0.224, 0.019, 0.634, 0.018, gold)
    b.box(0, 1.26 + s * 0.31, -0.224, 0.62, 0.019, 0.018, gold)
    for (let j = 0; j < 8; j++) b.oval(s * 0.305, 0.952 + j * 0.087, -0.201, 0.032, 0.032, 0.026, gold)
  }
  b.face(
    [-0.29, 0.961, -0.225],
    [0.29, 0.961, -0.225],
    [0.29, 1.558, -0.225],
    [-0.29, 1.558, -0.225],
    linen,
    'cloth of estate',
    [0.936, 0.96],
  )
}

function stateRooms({ b }, { piece, table, candle, bracket, wood, coffer }) {
  // A chair of estate beneath cloth and canopy.
  piece(-0.366, upper, -0.586, 3.51, 1.8, 1.75, PI, () => {
    wood(0, 0.079, 0, 3.47, 0.158, 1.713, oak)
    b.box(0, 0.165, 0.043, 3.39, 0.033, 1.749, velvet, null, 'cloth')
    for (const s of sides) {
      b.box(s * 1.565, 0.186, 0.045, 0.054, 0.01, 1.74, gold)
      b.box(0, 0.186, 0.045 + s * 0.759, 3.109, 0.01, 0.03, gold)
    }
    canopy(b)
    for (const s of sides) {
      b.box(s * 1.434, 2.014, -0.698, 0.048, 3.78, 0.059, gold)
      b.box(s * 1.394, 3.864, 0, 0.126, 0.363, 1.82, velvet, null, 'cloth')
      b.box(s * 1.394, 3.676, 0, 0.141, 0.042, 1.859, gold)
      b.box(s * 0.387, 1.081, 0, 0.106, 0.065, 0.65, brass)
      for (const t of sides) {
        b.lathe(
          s * 0.381,
          0.183,
          t * 0.286,
          [
            [0, 0.057],
            [0.076, 0.049],
            [0.217, 0.035],
            [0.34, 0.069],
            [0.372, 0.043],
            [0.538, 0.063],
            [0.596, 0.042],
            [0.904, 0.037],
          ],
          brass,
          9,
        )
        if (t === -1) {
          b.cyl(s * 0.387, 1.318, -0.286, 0.051, 0.046, 0.83, gold, 10)
          b.ball(s * 0.387, 1.753, -0.286, 0.147, 0.169, 0.147, gold)
        }
      }
    }
    b.box(0, 1.284, -0.279, 0.701, 0.744, 0.1, velvet, null, 'cloth')
    fitting(b,'seat',0,.816,0,{w:.84,d:.64,fixed:true})
    fitting(b,'hanging',0,1.938,-.69,{w:2.67,h:3.11,d:.12})
    b.box(0, 0.736, 0, 0.843, 0.164, 0.643, velvet, null, 'cloth')
    b.box(0, 1.635, -0.29, 0.766, 0.058, 0.144, gold)
    b.box(0, 3.979, 0, 3.068, 0.144, 1.98, velvet, null, 'cloth')
    b.box(0, 3.785, 0.907, 3.068, 0.341, 0.127, velvet, null, 'cloth')
    b.box(0, 3.61, 0.907, 3.098, 0.061, 0.15, gold)
    for (let j = -14; j <= 14; j++) b.cyl(j * 0.104, 3.505, 0.912, 0.014, 0.043, 0.165, gold, 6)
  })
  for (const x of [-7.81, -3.18, 2.13, 6.73]) bracket(x, upper + 1.513, 0.317, PI, 2)
  for (const x of [-6.546, -2.547, 1.83, 5.64]) {
    piece(x, upper, -5.807, 2.245, 0.47, 0.577, 0, () => {
      table(2.245, 0.577, 0.47)
      b.box(0, 0.502, 0, 2.106, 0.066, 0.527, wool, null, 'cloth')
      for (const s of sides) b.box(s * 0.935, 0.506, 0, 0.032, 0.072, 0.533, gold)
    })
  }
  // Keep both passages along the arras open. The candlelight comes from
  // the side of each window and the fireplace.
  for (const x of [-12.73, -16.98, -22.966, -27.85, -35.175]) bracket(x, upper + 1.322, 0.33, PI)
  for (const x of [-31.85, -22.92, -13.67]) {
    piece(x - 1.966, upper, -4.754, 1.896, 0.47, 0.511, PI / 2, () => {
      table(1.896, 0.511, 0.47)
      b.box(0.23, 0.517, 0, 0.751, 0.094, 0.493, velvet, null, 'cloth')
      for (const s of sides) b.box(0.23 + s * 0.313, 0.518, 0, 0.019, 0.097, 0.504, gold)
    })
  }
  piece(-15, upper, 4.65, 2.22, 0.84, 1.026, PI, () => {
    table(2.22, 1.026, 0.84)
    candle(-0.966, 0.84, -0.332)
    candle(0.901, 0.84, -0.3)
    reading(b)
    for (let i = 0; i < 3; i++) {
      const x = -0.757 + 0.028 * sin(i),
        y = 0.866 + i * 0.05
      b.box(x, y, 0.052, 0.228, 0.044, 0.303, linen)
      for (const s of sides) b.box(x, y + s * 0.023, 0.052, 0.244, 0.005, 0.315, i !== 1 ? oak : velvet)
      b.box(x + 0.117, y, 0.052, 0.016, 0.052, 0.315, oak)
    }
    b.lathe(
      -0.044,
      0.841,
      -0.21,
      [
        [0, 0.051],
        [0.067, 0.053],
        [0.107, 0.025],
        [0.121, 0.034],
      ],
      0x212b29,
      9,
    )
    pennib(b, -0.044, 0.951, -0.21, 2.24)
  })
  piece(-16.946, upper, 2.69, 1.486, 0.621, 0.726, PI / 2, () => chest(b,0,0,0,1.48,.72,0,.62))
  bracket(-12.72, upper + 1.39, 2.966, -PI / 2)
}

// Two staggered banks of flame rise between the physical billets. Faster
// little tongues break away at the top. Both fires use the district clock.
function fires(root) {
  const b = new Frame(root)
  b.material('blaze', blaze())
  for (const [x, y, z, w, h] of [
    [16, 0.294, 2.04, 2.68, 1.14],
    [-30.5, 4.453, -0.577, 1.35, 0.747],
  ])
    for (const s of sides) {
      const d = z + s * 0.139
      b.face(
        [x - w / 2, y, d],
        [x + w / 2, y, d],
        [x + w / 2, y + h, d],
        [x - w / 2, y + h, d],
        0xffffff,
        'blaze',
        [1, 1],
      )
    }
  b.complete({}, false)
}

export function furnish(site) {
  const kit = dresser(site)
  household(site, kit)
  kitchens(site, kit)
  duty(site, kit)
  stateRooms(site, kit)
  kit.finish()
  fires(site.root)
}
