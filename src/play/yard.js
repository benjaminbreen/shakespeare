// The Magpie. The playwright's lodgings overlook the boards and the
// inn's store of costumes. The green gate opens east onto Bishopsgate Street.
import * as T from 'three'
import { Frame, stocks, texture } from '../places/craft.js'
import { building } from '../places/building.js'
import { candleFlame, hornPanes } from '../places/wicks.js'
import { atelier } from '../houses/textiles.js'
import { rng } from '../motion.js'
import { yardDecks, yardRope, deskBook } from './route.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const oak = 0x76452b,
  dark = 0x4a3026,
  iron = 0x392d2a,
  brass = 0xd39a44,
  chalk = 0xffefcb
const green = 0x1f564e,
  wine = 0x8c2931,
  gold = 0xffbc36,
  flax = 0xe8bc77
const board = (b, x, y, z, w, h, d, color = oak) => b.box(x, y, z, w, h, d, color, null, 'wood')

// The magpie with its stolen ring marks the stage and the gate.
function device() {
  const { c, path, oval, line, finish } = atelier(256, 256, 2)
  const ink = '#142433',
    ivory = '#ffeed1',
    gilt = '#fbc155'
  c.fillStyle = '#1d504c'
  c.fillRect(0, 0, 256, 256)
  for (const r of [97, 101]) oval(128, 121, r, r, r === 97 ? '#ac3c2a' : null, gilt, r === 97 ? 2 : 5)
  for (const x of [21, 235])
    for (const y of [21, 235]) path('M' + x + ' ' + (y - 10) + 'l7 10 -7 10 -7 -10z', gilt)
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12
    oval(128 + 88 * cos(a), 121 + 88 * sin(a), 1.85, 1.85, gilt)
  }
  path('M74 148L20 214 96 163 39 190 103 157Z', ink, ivory)
  line('M58 177L96 153M152 146L137 172 145 176M121 153L107 174 120 177', ink, 5)
  line('M80 179H172', gilt, 4)
  path(
    'M78 153Q82 112 125 88C143 78 136 50 162 49Q177 47 187 64L222 71 188 80Q181 82 178 101C181 154 145 183 78 153Z',
    ink,
    ivory,
    3,
  )
  path('M171 118Q170 159 120 160L147 106Z M151 88Q116 89 98 125Q137 108 151 88Z', ivory)
  path('M152 91Q163 131 85 151Q108 125 152 91Z', '#28677a', ink, 3)
  line('M94 145L140 113 M101 147L143 121 M120 142L142 130', ink, 2)
  oval(169, 63, 4, 4, ivory)
  oval(170, 63, 2, 2, ink)
  oval(208, 90, 14, 17, null, gilt, 5)
  path('M202 108L208 103 214 108 208 116Z', ivory, gilt)
  c.font = 'bold 21px Georgia, serif'
  c.fillStyle = gilt
  c.textAlign = 'center'
  c.fillText('T H E   M A G P I E', 128, 245)
  return new T.MeshPhongMaterial({ map: finish(), side: T.DoubleSide })
}

function lantern(b, lamps, x, y, z, drop, power = 2.15) {
  b.rod([x, y + 0.22, z], [x, y + drop, z], 0.014, iron)
  hornPanes(b, () => b.cyl(x, y, z, 0.115, 0.106, 0.31, 0xffb54f, 6, null, 'flame'))
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3
    b.post([x + 0.112 * sin(a), z + 0.112 * cos(a)], y - 0.174, y + 0.18, 0.016, dark)
  }
  b.cyl(x, y + 0.195, z, 0.063, 0.182, 0.096, brass, 6, null, 'metal')
  b.cyl(x, y - 0.18, z, 0.153, 0.082, 0.071, iron, 6)
  b.ball(x, y - 0.24, z, 0.085, 0.09, 0.085, brass)
  lamps.push([[x, y, z], power])
}

// All the playable lips have the same narrow length of dyed canvas.
// Orient each face with its outside towards local +Z.
function stand(b, deck, r) {
  const { w, d, top: h, name } = deck
  const chest = name === 'chest',
    stage = name === 'stage',
    gallery = name === 'gallery',
    awning = name === 'awning'
  const paint = chest ? green : stage ? 0x8e3125 : gallery ? 0x275065 : awning ? green : 0x88512e
  board(b, 0, (h - 0.06) / 2, 0, w - 0.2, h - 0.06, d - 0.2, dark)
  for (const s of sides) {
    for (const side of [true, false]) {
      const W = side ? d : w
      b.local(side ? (s * w) / 2 : 0, 0, side ? 0 : (s * d) / 2, side ? (s * PI) / 2 : s > 0 ? 0 : PI, () => {
        const n = Math.ceil(W / 0.22)
        if (name === 'bales') {
          for (let i = 0; i < 3; i++) {
            const y = (h / 3) * (i + 0.5)
            b.box(
              0,
              y,
              -0.067,
              W - 0.074,
              h / 3 - 0.021,
              0.121,
              [0xc5a374, 0xe5ae71, 0xdebf8b][i],
              null,
              'cloth',
            )
            for (const dir of sides) {
              b.box(W * dir * 0.32, y, 0.005, 0.045, h / 3, 0.036, dark, null, 'cloth')
              b.box(0, y + dir * 0.177, 0.003, W, 0.044, 0.032, oak, null, 'cloth')
            }
          }
        } else
          for (let j = 0; j < n; j++) {
            const color = !awning ? paint : j % 5 < 3 ? green : 0xd8ba86
            const x = W * ((j + 0.5) / n - 0.5)
            board(b, x, h / 2 - 0.06, -0.075, W / n - 0.006, h - 0.12, 0.06, color)
            if (awning) {
              const left = x - W / (2 * n),
                right = x + W / (2 * n)
              const low = h - 0.41 - 0.05 * cos(((j % 5) - 2) * 1.2)
              b.wall([left, -0.009], [right, -0.009], low, h - 0.09, color, 'cloth')
              b.wall([left, -0.006], [right, -0.006], low, low + 0.025, flax, 'cloth')
            }
          }
        const bays = Math.ceil(W / 2.5)
        if (!chest && name !== 'bales') {
          for (let j = 0; j < bays; j++) {
            const a = -W / 2 + (W * j) / bays + 0.092,
              c = a + W / bays - 0.184
            b.beam([a, 0.156, -0.034], [c, h - 0.253, -0.034], 0.122, 0.073, oak)
            if (gallery || stage) b.beam([a, h - 0.253, -0.038], [c, 0.156, -0.038], 0.11, 0.075, oak)
          }
          for (let j = 0; j <= bays; j++) {
            const x = (W - 0.18) * (j / bays - 0.5)
            b.post([x, -0.076], 0, h, 0.158, oak)
            for (const y of [0.13, h - 0.24]) b.ball(x, y, 0.008, 0.06, 0.06, 0.022, brass)
          }
        } else if (chest) {
          for (const dir of sides) {
            board(b, dir * W * 0.362, h / 2, -0.009, 0.082, h, 0.043, iron)
            for (const y of [0.12, 0.57]) b.ball(dir * W * 0.362, y, 0.018, 0.027, 0.027, 0.022, brass)
          }
          b.box(0, 0.56, 0, 0.158, 0.24, 0.037, brass, null, 'metal')
          b.cyl(0, 0.56, 0.029, 0.024, 0.024, 0.027, iron, 7, [PI / 2, 0, 0])
        }
        board(b, 0, 0.068, -0.034, W, 0.105, 0.076, dark)
        board(b, 0, h - 0.138, -0.045, W, 0.147, 0.112, dark)
        b.box(0, h - 0.072, -0.033, W, 0.097, 0.098, gold, null, 'binding')
        for (let j = 0; j < bays * 3; j++) {
          const x = W * ((j + 0.5) / (bays * 3) - 0.5)
          b.box(x, h - 0.071, 0.021, 0.045, 0.045, 0.008, chalk, [0, 0, PI / 4])
        }
        if (!side && (stage || gallery)) {
          board(b, 0, h / 2, 0.003, 1.16, 1.16, 0.06, dark)
          b.wall([-0.545, 0.038], [0.545, 0.038], h / 2 - 0.545, h / 2 + 0.545, chalk, 'magpie', null, [1, 1])
        }
      })
    }
  }
  const count = Math.round(d / 0.228)
  for (let i = 0; i < count; i++) {
    const z = d * ((i + 0.5) / count - 0.5)
    board(
      b,
      0,
      h - 0.047,
      z,
      w,
      0.094,
      d / count - 0.005,
      [0xbc804c, 0xb17442, 0xa5683b, 0xd49051][Math.floor(r() * 4)],
    )
    for (const s of sides) b.cyl(s * (w / 2 - 0.144), h, z, 0.014, 0.014, 0.006, iron, 5)
  }
  for (const s of sides) {
    b.box(0, h - 0.003, s * (d / 2 - 0.046), w, 0.011, 0.094, gold, null, 'binding')
    b.box(s * (w / 2 - 0.046), h - 0.003, 0, 0.094, 0.011, d - 0.188, gold, null, 'binding')
    if (chest) b.box(s * w * 0.362, h, 0, 0.082, 0.012, d, iron, null, 'metal')
  }
}

// The pulley and beam stay fixed. The rope, its red seizings and the
// ash handbar share one pivot with the pendulum in the movement code.
function hoist(root, b, lamps) {
  const { x, y, z, length } = yardRope
  board(b, 0, y + 0.39, z, 16.28, 0.32, 0.38, dark)
  board(b, 0, y + 0.52, z, 16.32, 0.061, 0.41, brass)
  for (const s of sides) {
    b.beam([s * 7.8, 4.62, z], [s * 5.45, 7.03, z], 0.227, 0.267, oak)
    b.cyl(x + s * 0.138, y + 0.075, z, 0.22, 0.22, 0.074, oak, 16, [0, 0, PI / 2], 'wood')
    b.cyl(x + s * 0.178, y + 0.075, z, 0.069, 0.069, 0.033, brass, 12, [0, 0, PI / 2])
    lantern(b, lamps, s * 3.85, 5.36, z, 1.68)
  }
  b.cyl(x, y + 0.075, z, 0.154, 0.154, 0.21, iron, 14, [0, 0, PI / 2])
  const pivot = new T.Group()
  pivot.name = 'Tackle'
  root.add(pivot)
  pivot.position.set(x, y, z)
  const cord = new Frame(pivot)
  cord.cyl(0, -length / 2, 0, 0.041, 0.041, length, 0xc98a39, 9)
  let prev = [0, 0, 0.039]
  for (let i = 1; i <= 144; i++) {
    const a = (i * PI) / 3
    const tip = [0.039 * sin(a), (-length * i) / 144, 0.039 * cos(a)]
    cord.rod(prev, tip, 0.014, 0xffdb83, 4)
    prev = tip
  }
  cord.rod([-0.55, -length, 0], [0.55, -length, 0], 0.046, gold, 10)
  for (const s of sides) {
    cord.rod([0, 0.48 - length, 0], [s * 0.416, -length, 0], 0.022, flax)
    cord.ball(s * 0.536, -length, 0, 0.08, 0.136, 0.136, brass)
    for (let i = 0; i < 4; i++) {
      const c = i % 3 ? 0xbf3522 : chalk
      cord.cyl(s * (0.438 + i * 0.02), -length, 0, 0.061, 0.061, 0.021, c, 8, [0, 0, PI / 2])
      cord.cyl(0, -length + 0.49 + i * 0.028, 0, 0.083, 0.083, 0.027, c, 8)
    }
  }
  cord.ball(0, -length, 0, 0.174, 0.155, 0.153, flax)
  cord.complete()
  // Take the last angular velocity with us when Will releases the bar.
  // Draw it back to vertical for another reach, in time for his fingers.
  let omega = 0
  return (dt, angle, reaching) => {
    const p = pivot.rotation
    if (angle != null) {
      if (dt > 0) omega = T.MathUtils.clamp((angle - p.x) / dt, -1.4, 1.4)
      p.x = angle
    } else if (reaching) {
      const k = 21,
        decay = Math.exp(-k * dt),
        impulse = (omega + k * p.x) * dt
      p.x = (p.x + impulse) * decay
      omega = (omega - k * impulse) * decay
    } else {
      omega -= ((9.81 / length) * sin(p.x) + 1.26 * omega) * dt
      p.x += omega * dt
    }
  }
}

// The two upper doors open onto narrow walks. Linen and lengths of
// coloured cloth hang over their rails between performances.
function walk(b, w) {
  board(b, 0, -0.074, 0.493, w, 0.148, 1.17, oak)
  board(b, 0, 1.033, 1.018, w, 0.102, 0.136, dark)
  board(b, 0, 0.154, 1.018, w, 0.124, 0.136, green)
  const n = Math.round(w / 1.14)
  for (let i = 0; i <= n; i++) {
    const x = (w - 0.134) * (i / n - 0.5)
    b.post([x, 1.018], 0, 1.125, 0.126, dark)
    b.ball(x, 1.167, 1.018, 0.169, 0.179, 0.169, brass)
    if (i < n) {
      const bay = (w - 0.134) / n
      for (const dir of sides)
        b.beam(
          [x + 0.086, 0.566 + dir * 0.364, 1.014],
          [x + bay - 0.086, 0.566 - dir * 0.364, 1.014],
          0.086,
          0.066,
          oak,
        )
      if (i % 3 === 1) {
        const tone = [0x952438, chalk, 0x244f6c][Math.floor(i / 3) % 3]
        const u = x + 0.2,
          v = x + bay - 0.2,
          hem = -0.091 + sin(i * 1.7) * 0.174
        b.wall([u, 1.125], [v, 1.125], hem, 1.102, tone, 'cloth')
        b.box((u + v) / 2, 1.094, 1.054, v - u, 0.024, 0.144, tone, null, 'cloth')
        b.wall([u, 1.128], [v, 1.128], hem + 0.052, hem + 0.094, brass, 'cloth')
      }
    }
    if (!(i % 2)) b.beam([x, -0.792, -0.07], [x, -0.126, 0.915], 0.125, 0.139, dark)
  }
}

function yardWalls({ b, plot, land, block, lamps }) {
  for (const s of sides) {
    // Timber houses provide the roof line and lit leaded casements.
    for (const [z, w, n] of [
      [-5.8, 6.5, 3],
      [0.65, 6.4, 3],
      [6.87, 6.04, s < 0 ? 2 : 3],
      [12.96, 6.14, 2],
    ])
      plot(8.14 * s, z, (-s * PI) / 2, w, 6.7, n, null, false, 'city', true)
    plot(s * 6.58, -9.22, 0, 3.16, 6.6, 2, null, false, 'city', true)
    plot(s * 5.18, 16.2, PI, 5.82, 5.8, s > 0 ? 3 : 2, null, false, 'city', true)
  }
  land.fill(0, 0, 17, 33, '#ffb000')
  land.way(
    [
      [0, 16],
      [3.6, 11],
      [4.48, 4],
      [4, -4],
      [3.47, -8],
      [0, -13],
    ],
    3.4,
    0.88,
    true,
  )
  land.way(
    [
      [-4, 16],
      [-4.83, 6],
      [-3.14, -6.8],
      [0, -12],
    ],
    3.7,
    0.74,
  )
  for (const s of sides) {
    land.spot(8 * s, 3, 1.9, 21, 0.9)
    // The inn galleries carry a projecting row of balusters.
    for (const z of [0.65, 12.9]) {
      const x = s * 6.92
      board(b, s * 7.55, 3.02, z, 1.54, 0.21, 6.21, oak)
      for (const y of [3.22, 4.11]) board(b, x, y, z, 0.112, 0.113, 6.24, green)
      for (const p of sides) {
        board(b, s * 7.45, 4.11, z + p * 3.04, 1.06, 0.112, 0.113)
        b.beam([s * 7.98, 2.03, z + p * 2.93], [x, 3.05, z + p * 2.93], 0.17, 0.15, oak)
      }
      for (let i = -15; i <= 15; i++) {
        const Z = z + i * 0.202
        if (i % 5 === 0) {
          b.post([x, Z], 3, 4.25, 0.125, dark)
          b.ball(x, 4.289, Z, 0.162, 0.162, 0.162, brass)
        } else {
          b.post([x, Z], 3.24, 4.09, 0.047, oak)
          b.oval(x, 3.64, Z, 0.092, 0.364, 0.146, oak)
        }
      }
      lantern(b, lamps, x, 2.211, z - 2.93, 0.74)
    }
    for (const z of [15.94, -8.71]) {
      const x = (z > 0 ? 1.95 : 4.74) * s
      board(b, x, 3.07, z - 0.13, 0.09, 0.09, 1.01)
      lantern(b, lamps, x, 2.35, z - 0.47, 0.74)
    }
  }
  block(0, 16.1, 4.64, 0.26)
  b.local(0, 0, 16.13, PI, () => greenGate(b))
}

// The same timber, studs and sign on the street and in the yard.
export function greenGate(b, street = false) {
  if (street) b.material('magpie', device())
  const span = street ? 6.77 : 4.65
  board(b, 0, 1.88, 0, span, 3.77, 0.2, dark)
  for (const s of sides) {
    for (let j = 0; j < 9; j++) board(b, s * (j + 0.5) * 0.179, 1.57, 0.12, 0.172, 3.14, 0.08, green)
    for (const y of [0.38, 1.55, 2.77]) {
      b.box(s * 0.935, y, 0.174, 1.32, 0.107, 0.04, iron, null, 'metal')
      for (let j = 0; j < 6; j++) b.ball(s * (0.32 + j * 0.241), y, 0.201, 0.045, 0.045, 0.045, brass)
    }
    b.post([s * 1.74, 0.16], 0, 3.86, 0.238, oak)
    b.ball(s * 0.237, 1.17, 0.21, 0.16, 0.16, 0.16, brass)
  }
  board(b, 0, 3.22, 0.12, 4.61, 0.196, 0.32)
  board(b, 0, 2.95, 0.291, 1.28, 1.28, 0.11, brass)
  b.wall([-0.612, 0.348], [0.612, 0.348], 2.338, 3.562, chalk, 'magpie', null, [1, 1])
  b.local(0, 3.75, 0.48, 0, () => {
    building(b, { district: 'city', trade: 'house', seed: 195, width: span - .07, depth: 6.2, levels: street ? 2 : 1 })
    walk(b, span - .03)
  })
}

// A single piece of figured velvet. The near edge follows a player
// brushing past it. Its rings remain fixed to the pole.
function hanging({ b, root, block }) {
  const x = 3.45,
    z = -12,
    y = 2.85
  block(x, z, 2.5, 0.14)
  b.rod([x - 1.42, y, z], [x + 1.49, y, z], 0.036, brass)
  for (const s of sides) {
    b.ball(x + s * 1.42, y, z, 0.138, 0.138, 0.138, brass)
    b.post([x + 1.09 * s, z], y + 0.022, 4.5, 0.032, iron)
  }
  for (let i = 0; i <= 9; i++)
    b.cyl(x - 1.25 + (2.5 * i) / 9, y - 0.037, z, 0.085, 0.085, 0.031, brass, 10, [0, 0, PI / 2], 'metal')
  const velvet = texture(512, 576, (c, w, h) => {
    c.fillStyle = '#b02739'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#ffd479'
    for (const i of [6, 16, 38]) {
      c.lineWidth = i === 16 ? 6 : 2
      c.strokeRect(i, i, w - 2 * i, h - 2 * i)
    }
    c.fillStyle = '#e6a05c'
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < (j % 2 ? 6 : 7); i++) {
        c.save()
        c.translate(64 + 64 * i + (j % 2) * 32, 64 + 56 * j)
        c.fill(
          new Path2D(
            'M0 -19 Q8 -7 0 5 C13 -20 24 3 11 2 Q14 -6 4 5 L9 6 0 16 -9 6 -4 5 Q-14 -6 -11 2 C-24 3 -13 -20 0 5 Q-8 -7 0 -19',
          ),
        )
        c.restore()
      }
    c.fillStyle = '#45212c33'
    for (let i = 0; i < w; i += 3) c.fillRect(i, 0, 1, h)
  })
  const geometry = new T.PlaneGeometry(2.5, 2.72, 90, 12)
  const fabric = new T.Mesh(
    geometry,
    new T.MeshPhongMaterial({ map: velvet, side: T.DoubleSide, shininess: 17, specular: 0x3e1a0d }),
  )
  fabric.castShadow = fabric.receiveShadow = true
  fabric.position.set(x, y - 0.091, z)
  root.add(fabric)
  const { uv, position } = geometry.attributes
  position.setUsage(T.DynamicDrawUsage)
  let pull = 0,
    velocity = 0
  function update(t, dt, hidden) {
    velocity += (((hidden ? 1 : 0) - pull) * 46 - velocity * 8) * dt
    pull += velocity * dt
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = 1 - uv.getY(i)
      const fold = PI * 18 * u + v * 0.45 * sin(11 * u + t)
      const sway = pull * (1 - u) ** 3 * v
      position.setXYZ(
        i,
        (u - 0.5) * 2.5 + 0.205 * sway,
        -2.716 * v + v * (0.084 * sway + 0.014 * cos(fold)),
        0.093 * sin(fold) + 0.027 * v * sin(15 * u + 2.11 * t) - 0.19 * sway,
      )
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
  }
  update(0, 0, false)
  return update
}

function desk({ b, root, block, lamps }) {
  block(0, -14, 2.12, 0.95, false)
  b.local(0, 0, -14, 0, () => {
    board(b, 0, 0.84, 0, 2.12, 0.08, 0.95, 0xac6030)
    board(b, 0, 0.777, 0, 2.03, 0.049, 0.87, dark)
    board(b, 0, 0.63, 0, 1.87, 0.24, 0.71)
    board(b, 0, 0.157, 0, 1.88, 0.087, 0.076)
    for (const s of sides) {
      board(b, 0.45 * s, 0.636, 0.366, 0.798, 0.178, 0.026, 0xb86730)
      b.ball(0.45 * s, 0.628, 0.414, 0.07, 0.07, 0.092, brass)
      for (const end of sides) {
        const x = 0.87 * s,
          z = end * 0.316
        b.post([x, z], 0, 0.775, 0.093, dark)
        b.ball(x, 0.358, z, 0.148, 0.245, 0.148, oak)
      }
    }
    b.box(-0.03, 0.884, 0.013, 1.04, 0.008, 0.88, green, null, 'cloth')
    for (let i = 0; i < 4; i++) {
      const y = 0.91 + 0.058 * i
      b.local(-0.771, y, -0.096, -0.32 + 0.095 * i, () => {
        board(b, 0, 0, 0, 0.287, 0.045, 0.36, chalk)
        const color = [green, dark, wine, 0x9e6027][i]
        for (const s of sides) board(b, 0, s * 0.025, 0, 0.302, 0.008, 0.38, color)
        board(b, -0.145, 0, 0, 0.026, 0.05, 0.375, color)
      })
    }
    b.lathe(
      0.57,
      0.88,
      0.19,
      [
        [0, 0.05],
        [0.055, 0.077],
        [0.099, 0.033],
        [0.12, 0.041],
      ],
      0x181e1c,
    )
    b.rod([0.57, 0.96, 0.19], [0.804, 1.469, 0.135], 0.007, flax)
    b.oval(0.733, 1.316, 0.145, 0.088, 0.376, 0.029, chalk, [-0.071, -0.1, -0.435])
    b.lathe(
      0.826,
      0.88,
      -0.215,
      [
        [0, 0.09],
        [0.032, 0.12],
        [0.059, 0.045],
        [0.156, 0.024],
        [0.182, 0.085],
        [0.21, 0.068],
      ],
      brass,
    )
    b.cyl(0.826, 1.223, -0.215, 0.039, 0.043, 0.289, chalk)
    candleFlame(b, 0.826, 1.366, -0.215, 0.094)
    lamps.push([[0.826, 1.415, -14.215], 1.8])
  })
}

function chamber({ b, lamps, block }, r) {
  block(0, -16.1, 10.45, 0.21)
  block(0, -9, 10, 0.16, 'lintel', 4.18)
  b.local(0, 4.69, -9.86, 0, () => {
    building(b, { district: 'city', trade: 'house', seed: 671, width: 10.26, depth: 6.44, levels: 2 })
    walk(b, 10.25)
  })
  board(b, 0, 4.639, -12.37, 10.26, 0.126, 7.64, dark)
  for (let i = 0; i <= 11; i++) board(b, 0, 4.513, -9 - 0.628 * i, 10, 0.13, 0.135)
  board(b, 0, 4.438, -8.953, 10.2, 0.314, 0.365, dark)
  board(b, 0, 4.619, -8.744, 10.2, 0.077, 0.146, brass)
  for (let i = 0; i < 28; i++) {
    const z = -9.125 - i * 0.25
    board(b, 0, -0.041, z, 10, 0.085, 0.248, [0x955830, 0x8b542d, 0xaa6336][Math.floor(r() * 3)])
  }
  for (const s of sides) {
    block(5.12 * s, -12.5, 0.246, 7.12)
    b.box(5.12 * s, 2.312, -12.5, 0.238, 4.65, 7.2, 0xffdab0, null, 'plaster')
    board(b, 4.983 * s, 0.596, -12.5, 0.072, 1.192, 7.05)
    board(b, 4.952 * s, 1.19, -12.5, 0.105, 0.085, 7.05, dark)
    for (let i = 0; i <= 4; i++) b.post([s * 4.983, -9 - i * 1.726], 0, 4.52, 0.198, dark)
    b.beam([4.956 * s, 2.992, -8.953], [3.488 * s, 4.387, -8.953], 0.23, 0.241, oak)
    b.beam([4.771 * s, 3.634, -8.953], [4.321 * s, 4.437, -8.953], 0.123, 0.123, oak)
    lantern(b, lamps, 2.586 * s, 3.188, -10.741, 1.36, 2.85)
  }
  b.box(0, 2.312, -16.1, 10, 4.65, 0.204, 0xfde3b8, null, 'plaster')
  for (const y of [1.057, 3.416]) board(b, 0, y, -15.973, 10, 0.159, 0.184, dark)
  board(b, 0, 0.505, -15.95, 10, 1.01, 0.136, oak)
  for (let i = -4; i <= 4; i++) {
    const x = 1.086 * i
    b.post([x, -15.905], 0, 4.48, 0.131, dark)
    if (i < -2 || i >= 2) {
      b.beam([x, 1.09, -15.911], [x + 1.085, 3.41, -15.911], 0.114, 0.111, dark)
      continue
    }
    b.wall([x, -15.947], [x + 1.085, -15.947], 1.1, 3.39, 0xffedc2, 'glow')
    b.post([x + 0.543, -15.889], 1.09, 3.41, 0.055, dark)
    board(b, x + 0.543, 2.651, -15.891, 1.086, 0.071, 0.087)
  }
  // Curtains of the bed are tied up. Only the crimson hanging
  // between the writing table and the wall is loose.
  const x = -3.66,
    z = -14.4
  block(x, z, 2.1, 2.45)
  board(b, x, 0.408, z, 2.044, 0.303, 2.414)
  board(b, x, 2.245, z, 2.093, 0.129, 2.436, dark)
  b.box(x, 0.611, z, 1.977, 0.171, 2.33, 0xf1ddaf, null, 'cloth')
  b.box(x, 0.698, z + 0.255, 2.028, 0.118, 1.808, green, null, 'cloth')
  b.box(x, 0.759, z - 0.545, 1.98, 0.038, 0.206, chalk, null, 'cloth')
  b.ball(x, 0.731, z - 0.892, 1.618, 0.245, 0.433, chalk)
  for (const s of sides) {
    for (const end of sides) {
      const X = x + s * 0.98,
        Z = z + end * 1.14
      b.post([X, Z], 0, 2.395, 0.103, dark)
      b.ball(X, 2.417, Z, 0.154, 0.174, 0.154, brass)
      b.cyl(X, 1.624, Z, 0.214, 0.069, 1.06, green, 9, null, 'cloth')
      b.cyl(X, 1.101, Z, 0.093, 0.094, 0.048, brass)
      b.cyl(X, 0.753, Z, 0.067, 0.181, 0.673, green, 9, null, 'cloth')
    }
    b.box(x, 2.174, z + s * 1.193, 2.076, 0.281, 0.065, green, null, 'cloth')
    board(b, x, 2.064, z + s * 1.213, 2.083, 0.033, 0.047, brass)
  }
  // Woven mat under the writing table.
  b.box(0, 0.006, -13.78, 3.415, 0.01, 2.906, wine, null, 'cloth')
  for (const s of sides) {
    b.box(1.603 * s, 0.01, -13.78, 0.06, 0.005, 2.716, flax, null, 'cloth')
    b.box(0, 0.01, -13.78 + s * 1.352, 3.241, 0.005, 0.061, flax, null, 'cloth')
    for (let i = -6; i <= 6; i++) {
      b.box(0.223 * i, 0.012, -13.78 + s * 1.183, 0.122, 0.004, 0.122, gold, [0, PI / 4, 0], 'cloth')
    }
  }
}

function strongbox(root) {
  const box = new Frame(new T.Group())
  root.add(box.g)
  box.g.position.copy(deskBook)
  board(box, 0, 0.04, 0, 0.72, 0.08, 0.7, dark)
  for (const side of sides) {
    board(box, 0, 0.12, side * 0.336, 0.72, 0.24, 0.038, green)
    board(box, side * 0.34, 0.12, 0, 0.04, 0.24, 0.64, green)
    for (const x of [-0.27, 0.27]) box.box(x, 0.12, side * 0.355, 0.05, 0.24, 0.014, brass)
  }
  box.box(0, 0.18, 0.36, 0.11, 0.12, 0.018, gold)
  box.ball(0, 0.18, 0.375, 0.035, 0.046, 0.016, iron)
  box.complete()
  const lid = new Frame(new T.Group())
  box.g.add(lid.g)
  lid.g.position.set(0, 0.24, -0.36)
  board(lid, 0, 0.034, 0.36, 0.75, 0.065, 0.73, dark)
  for (const x of [-0.27, 0.27]) lid.box(x, 0.035, 0.36, 0.05, 0.077, 0.744, brass)
  lid.complete()
  return (boxed, open) => {
    box.g.visible = boxed
    lid.g.rotation.x = -1.84 * T.MathUtils.smoothstep(open, 0.06, 0.4)
  }
}

export function buildYard(context) {
  const { root, b, land, lamps } = context
  const r = rng(516)
  b.material('magpie', device())
  b.material(
    'binding',
    new T.MeshPhongMaterial({
      map: stocks().pictures.cloth,
      vertexColors: true,
      emissive: 0x7e430a,
      shininess: 8,
    }),
  )
  yardWalls(context)
  chamber(context, r)
  yardDecks.forEach((deck) => {
    const { x, z, w, d } = deck
    land.spot(x, z, w * 0.93, d * 0.98, 1)
    b.local(x, 0, z, 0, () => stand(b, deck, r))
  })
  const tackle = hoist(root, b, lamps)
  const curtain = hanging(context)
  desk(context)
  const lock = strongbox(root)
  const room = { key: 'lodging', name: 'The playwright’s chamber', floor: 0.001, ceiling: 4.2 }
  return {
    roomAt: (x, z) => (Math.abs(x) < 5 && z < -9 && z > -16 ? room : null),
    update(t, dt, { hidden, angle, reaching, boxed, open }) {
      tackle(dt, angle, reaching)
      curtain(t, dt, hidden)
      lock(boxed, open)
    },
  }
}
