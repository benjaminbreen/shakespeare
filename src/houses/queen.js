// An imagined limning in a shagreen case. The blue ground, painted pearls
// and gold are taken from the practice of Nicholas Hilliard. No such object
// is recorded on this desk.
import * as T from 'three'
import { Batch, group, tau } from '../players/geometry.js'
import { rings } from '../players/sculpt.js'
import { random } from '../players/random.js'
import { atelier } from './textiles.js'

function limning() {
  const { c, path, line, oval, at, finish } = atelier(360, 440, 2)
  const gold = '#e8b957',
    ivory = '#fffbdf',
    dark = '#292331',
    auburn = '#973616'
  const roll = random(1593)
  // Pearls have a fleck of lead white on one side and a warm reflected light.
  function pearl(x, y, r) {
    oval(x, y, r, r * 1.06, '#c0a490', dark, 0.7)
    oval(x - r * 0.16, y - r * 0.22, r * 0.8, r * 0.8, '#f3e9cf')
    oval(x - r * 0.41, y - r * 0.48, r * 0.32, r * 0.33, '#ffffff')
  }
  const ground = c.createRadialGradient(180, 170, 38, 180, 240, 241)
  ground.addColorStop(0, '#2469a4')
  ground.addColorStop(1, '#0e285b')
  path('M0 0H360V440H0Z', ground)
  // The pearl-edged lace fans rise behind the temples.
  for (const side of [-1, 1])
    at(180, 250, 0, 1, () => {
      c.scale(side, 1)
      for (let i = 0; i < 24; i++)
        at(0, 2, -0.89 + i * 0.081, 1, () => {
          const len = 151 + Math.sin(i / 2) * 4
          oval(len * 0.62, 0, len * 0.43, 9.3, i % 2 ? '#b4a996' : '#e3ddc7', ivory, 1.1)
          oval(len * 0.87, 0, 17, 5, '#807d78', ivory, 1.4)
          oval(len * 0.85, 0, 7, 3, ivory)
          line(`M26 0L${len * 0.73} 0`, ivory, 1.9)
          pearl(len * 1.049, 0, 2.3)
        })
    })
  path('M8 433Q11 288 75 301Q184 255 272 302Q343 284 365 440Z', dark, gold, 2)
  for (let i = 0; i < 17; i++) {
    const x = i * 23
    for (let y = 306; y < 465; y += 23)
      at(x, y, Math.PI / 4, 1, () => {
        path('M-7-7H7V7H-7Z', '#72382c', gold, 2)
        pearl(0, 0, 4.1)
        oval(13, 0, 3.1, 3.1, gold)
      })
  }
  // High forehead, parted curls, coif and jewelled billiments.
  path('M106 179Q81 99 169 68Q282 53 273 161L252 204L114 203Z', auburn, dark, 3)
  path('M131 189Q156 230 133 280L107 302L182 366L259 295Q208 288 209 186Z', '#edc8ac', auburn)
  const face = c.createLinearGradient(109, 148, 221, 201)
  face.addColorStop(0, '#f4d7bb')
  face.addColorStop(0.56, '#fff0d6')
  face.addColorStop(1, '#eab598')
  path(
    'M125 112Q148 83 200 92Q238 95 239 144L237 178Q255 151 257 176Q251 198 230 203Q211 239 174 252Q153 259 138 246Q120 226 113 201L115 171Q109 146 125 112Z',
    face,
    '#703729',
    1.6,
  )
  for (const [x, y] of [
    [127, 199],
    [198, 200],
  ]) {
    const rouge = c.createRadialGradient(x, y, 1, x, y, 21)
    rouge.addColorStop(0, '#cb66556e')
    rouge.addColorStop(1, '#cb665500')
    oval(x, y, 21, 21, rouge)
  }
  for (const [x, k] of [
    [134, 0.79],
    [192, 1],
  ])
    at(x, 167, 0, k, () => {
      line('M-16-10Q-4-24 18-17', '#934326', 2.4)
      line('M-14 0Q-4-10 12-3', '#b47a63', 1.3)
      path('M-14 5Q-4-6 14 3Q3 11-14 5', ivory, '#b9846d', 1)
      oval(-3, 3.2, 5, 5, dark)
      oval(-5, 1.5, 1.7, 1.8, ivory)
      line('M-14 5Q-4-6 17 3', '#4d251e', 1.6)
      line('M-8 12Q-2 15 7 11', '#dfad96', 1)
    })
  line('M157 166Q154 183 146 196Q147 201 154 202M159 201Q168 195 168 200', '#b9795f', 1.5)
  path('M140 218L151 213L156 214L161 212L178 217Q157 232 140 218', '#bd463e')
  line('M141 218Q156 217 176 217', '#752720', 1.6)
  line('M150 221L159 221', '#f2a49a', 1.4)
  for (let i = 0; i < 104; i++) {
    const a = Math.PI * (roll() * 1.16 - 0.58),
      f = roll()
    const x = 180 + (64 + 29 * f) * Math.sin(a)
    const y = 155 - (90 + 28 * f) * Math.cos(a) + 31 * Math.exp(-78 * a * a)
    at(x, y, a, 0.54 + 0.61 * f, () => {
      oval(0, 0, 12, 11, i % 3 ? auburn : '#822e15', '#692618', 1.1)
      line('M-8 2C-7-14 15-5 6 5Q-2 10-3 1Q-2-3 3 1', '#e79342', 1.2)
      line('M-8 4Q-3 13 6 8', '#ce6520', 1.1)
    })
  }
  for (let i = -13; i <= 13; i++) {
    const a = i * 0.096
    pearl(180 + 92 * Math.sin(a), 152 - 113 * Math.cos(a) + 23 * Math.exp(-13 * a * a), i % 3 ? 3.8 : 5.5)
  }
  oval(180, 53, 13, 19, gold, dark)
  oval(180, 53, 9, 15, '#9b2921', ivory, 1.5)
  pearl(177, 47, 2.5)
  pearl(181, 76, 5.5)
  pearl(245, 196, 4.3)
  pearl(245, 208, 6.5)
  for (let i = 0; i < 47; i++) {
    const u = i / 46
    const x = 112 + 136 * u
    const y = 272 + 26 * Math.sin(Math.PI * u)
    pearl(x, y, 3.2)
    pearl(75 + 212 * u, y + 18 + 74 * Math.sin(Math.PI * u), 4.6)
  }
  at(179, 318, Math.PI / 4, 1, () => {
    path('M-13-13H13V13H-13Z', gold, ivory)
    path('M-9-9H9V9H-9Z', '#9e1523', dark)
    line('M-6 6V-6H6', '#fe9387', 2)
  })
  pearl(179, 342, 6)
  return finish()
}

export function miniature(root, [x, y, z, yaw]) {
  const mount = group(root, x, y, z)
  mount.rotation.y = yaw
  mount.name = 'The Queen in miniature'
  const b = new Batch()
  const green = 0x23413b,
    gold = 0xdaa452,
    velvet = 0x76192c
  rings(
    b,
    48,
    [
      [0, 0.117, 0.136],
      [0.01, 0.118, 0.137],
      [0.032, 0.113, 0.132],
    ],
    green,
  )
  rings(
    b,
    48,
    [
      [0.022, 0.117, 0.136],
      [0.026, 0.117, 0.136],
      [0.027, 0.112, 0.131],
    ],
    gold,
  )
  rings(
    b,
    48,
    [
      [0.032, 0.113, 0.132],
      [0.034, 0.105, 0.124],
      [0.03, 0.102, 0.12],
      [0.029, 0, 0],
    ],
    velvet,
  )
  b.rod([-0.039, 0.034, -0.12], [0.039, 0.034, -0.12], 0.01, gold, 12)
  const metal = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.43,
    metalness: 0.17,
    side: T.DoubleSide,
  })
  b.finish(mount, { base: metal })
  const lid = group(mount, 0, 0.034, -0.12)
  lid.rotation.x = -0.47
  b.ball(0, 0.131, -0.018, 0.234, 0.269, 0.041, green, null, 40)
  b.ball(0, 0.131, -0.009, 0.218, 0.256, 0.041, gold, null, 40)
  b.ball(0, 0.131, 0, 0.209, 0.246, 0.032, velvet, null, 40)
  b.ball(0, 0.131, 0.006, 0.177, 0.215, 0.024, gold, null, 40)
  for (let i = 0; i < 38; i++) {
    const a = (i * tau) / 38
    b.ball(
      0.094 * Math.sin(a),
      0.131 + 0.111 * Math.cos(a),
      0.007,
      0.012,
      0.012,
      0.013,
      i % 2 ? 0xffe7ba : gold,
    )
  }
  b.finish(lid, { base: metal })
  const map = limning()
  const face = new T.Mesh(
    new T.CircleGeometry(1, 80),
    new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0x868383, roughness: 0.67 }),
  )
  face.position.set(0, 0.131, 0.019)
  face.scale.set(0.081, 0.099, 1)
  lid.add(face)
}
