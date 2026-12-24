import { mul } from './craft.js'
import { figure, pinnacle, finial, gablet, moulding, girdle, rope } from './carving.js'
const { cos, sin, PI } = Math
const both = [-1, 1],
  sand = 0xd6c6a8,
  pale = 0xf6e5bf,
  stone = 0xb4a188,
  slate = 0x575960,
  charcoal = 0x273137,
  black = 0x322422,
  wood = 0x774430,
  gilt = 0xe2af4a
// A small library of pre-Fire forms. The faces are oriented towards local +Z.
function light(b, x, y, z, w, h, n = 2, roof = 1) {
  b.local(x, y, z, 0, () => {
    const u = w * 0.5,
      top = h - u * roof
    b.box(0, top / 2, 0, w, top, 0.08, 0x384543)
    b.wall([-u, 0.046], [u, 0.046], 0, top, 0x848e88, 'glass')
    b.box(0, 0, 0, w + 0.28, 0.135, 0.29, sand)
    for (let j = 1; j < n; j++) b.box(-u + (w * j) / n, top * 0.5, 0.071, 0.063, top, 0.104, sand)
    for (let j = 0; j < Math.floor(top / 1.2); j++) b.box(0, 0.85 + j * 1.2, 0.061, w, 0.037, 0.045, slate)
    for (const s of both) {
      b.box(s * (u + 0.049), top / 2, 0.028, 0.118, top, 0.18, sand)
      const point = (t) => [s * u * (1 - t * t), top + u * roof * (2 * t - t * t), 0.052]
      for (let i = 0; i < 7; i++) {
        const a = point(i / 7),
          q = point((i + 1) / 7)
        b.face([0, top - 0.008, 0], a, q, [0, top, -0.001], 0x29393b, 'base')
        b.beam(a, q, 0.124, 0.182, i % 2 ? pale : sand, 'base')
      }
      b.beam([0, top, 0.053], [s * u * 0.813, top + 0.55 * u * roof, 0.05], 0.079, 0.083, sand, 'base')
    }
  })
}
export function tower(b, x, z, w, h, c, brick = false, spire = 0, distant = false) {
  b.local(x, 0, z, 0, () => {
    const u = w / 2
    b.box(0, h / 2, 0, w, h, w, c, null, brick ? 'brick' : 'stone')
    for (const y of [1, h * 0.47, h * 0.68, h - 0.8, h - 0.56, h - 0.226])
      b.box(0, y, 0, w + 0.38, 0.185, w + 0.38, y < h - 0.6 ? stone : sand)
    for (let i = 0; i < 4; i++)
      b.local(0, 0, 0, (i * PI) / 2, () => {
        b.box(
          -u + 0.19,
          h * 0.46,
          u,
          0.565,
          h * 0.92,
          0.54,
          brick ? 0xd5ab83 : sand,
          null,
          brick ? 'brick' : 'stone',
        )
        b.box(-u + 0.19, h * 0.925, u, 0.57, 1.05, 0.59, pale, [0.33, 0, 0])
        for (let j = 0; j < 4; j++)
          b.box(-u + ((j + 0.5) * w) / 4, h + 0.261, u - 0.13, w * 0.14, 0.574, 0.4, sand)
        const count = brick ? 1 : 3
        for (let j = 0; j < count; j++) {
          const x = (j - (count - 1) / 2) * w * 0.24
          light(b, x, h * 0.72, u + 0.03, w * (brick ? 0.249 : 0.166), h * 0.194, 2, 1.4)
        }
        if (brick) light(b, 0, 1.7, u + 0.03, 1.3, 2.41)
        else for (const s of both) light(b, s * w * 0.123, h * 0.514, u + 0.03, w * 0.162, h * 0.114, 2)
        pinnacle(b, -u, h - 0.34, u, brick ? 1.25 : 2.8, brick ? 0.247 : 0.48, sand,
          { crockets: distant ? 0 : brick ? 2 : 3 })
      })
    if (spire > 0) {
      b.cyl(0, h + spire / 2, 0, 0.084, w * 0.511, spire, slate, 8)
      b.rod([0, h + spire, 0], [0, h + spire + 1.76, 0], 0.06, gilt)
      b.box(0, h + spire + 1.146, 0, 0.86, 0.121, 0.125, gilt)
    } else {
      for (const d of both)
        b.face([-u, h, d * u], [u, h, d * u], [u, h + 0.81, 0], [-u, h + 0.81, 0], slate, 'wood')
    }
  })
}
function gable(b, x, y, z, w, h, d, color) {
  for (const s of both) {
    b.face(
      [x + (s * w) / 2, y, z + d / 2],
      [x + (s * w) / 2, y, z - d / 2],
      [x, y + h, z - d / 2],
      [x, y + h, z + d / 2],
      color,
      'tiles',
    )
    const p = [x - w / 2, y, z + (s * d) / 2],
      q = [x + w / 2, y, z + (s * d) / 2],
      a = [x, y + h, z + (s * d) / 2]
    b.face(p, q, a, [x - w / 2 + 0.001, y + 0.0001, z + (s * d) / 2], 0xf1ddbe, 'brick')
    for (const t of [p, q]) b.beam(t, a, 0.145, 0.181, sand, 'base')
  }
  b.box(x, y + h, z, 0.19, 0.168, d + 0.12, sand)
}
export function parish(b, x, z) {
  // St Mary's. Retain the low south aisle, west tower and porch.
  b.local(x, 0, z, 0, () => {
    b.box(0, 3.16, 0, 8.56, 6.32, 18.2, 0xf2ebde, null, 'brick')
    gable(b, 0, 6.28, 0, 9.33, 3.36, 18.74, 0xceb2a5)
    b.box(-4.53, 2.29, 0, 4.01, 4.58, 17.97, 0xfff9ee, null, 'brick')
    b.face(
      [-6.87, 4.53, -9.34],
      [-6.87, 4.53, 9.34],
      [-3.56, 6.58, 9.34],
      [-3.56, 6.58, -9.34],
      0xdbb99c,
      'tiles',
    )
    for (const d of both) {
      const k = d * 8.993
      b.face([-6.54, 4.58, k], [-3.71, 4.58, k], [-3.71, 6.48, k], [-6.538, 4.581, k], 0xf4ece7, 'brick')
    }
    for (let i = -2; i <= 2; i++) {
      if (i === 0 || i === 2)
        b.local(-6.578, 0, i * 3.53, -PI / 2, () => light(b, 0, 1.41, 0, 1.51, 2.38, 2, 1.15))
      for (const [u, w, h, l] of [
        [-6.765, 0.759, 3.37, 0.48],
        [-6.898, 0.856, 1.173, 0.75],
        [-6.73, 0.741, 4, 0.371],
      ]) {
        b.box(u, h / 2, i * 3.53 + 1.66, l, h, w, 0xe3cdb5, null, 'brick')
        b.box(u, h, i * 3.53 + 1.66, l + 0.096, 0.156, w + 0.054, sand, [0, 0, 0.23])
      }
    }
    b.local(-6.96, 0, -3.6, -PI / 2, () => {
      b.box(0, 1.67, 0, 3.48, 3.34, 2.18, 0xf8edda, null, 'brick')
      gable(b, 0, 3.32, 0, 3.76, 1.36, 2.53, 0xa18e8c)
      light(b, 0, 0.06, 1.124, 1.89, 2.54, 1, 0.59)
      for (let i = -4; i < 5; i++) b.box(0.2 * i, 1.057, 1.192, 0.194, 2.12, 0.104, wood, null, 'wood')
      for (const s of both) {
        b.box(0, 1.01 + s * 0.641, 1.268, 1.8, 0.081, 0.058, black)
        b.box(1.251 * s, 1.22, 1.192, 0.263, 2.44, 0.47, sand)
      }
      // The surviving commemorative datestone belongs to a later repair.
      b.beam([-1.13, 2.91, 1.153], [1.13, 2.91, 1.153], 0.123, 0.217, sand, 'stone')
    })
    b.local(-4.41, 0, 10.66, 0, () => {
      b.box(0, 1.81, 0, 4.38, 3.62, 3.27, 0xf4d5bc, null, 'brick')
      b.face(
        [-2.41, 3.52, -1.83],
        [-2.41, 3.52, 1.83],
        [2.42, 4.52, 1.83],
        [2.42, 4.52, -1.83],
        slate,
        'tiles',
      )
      for (const z of [-1.631, 1.631])
        b.face([-2.19, 3.52, z], [2.19, 3.52, z], [2.19, 4.48, z], [-2.19, 3.57, z], 0xf4d5bc, 'brick')
      light(b, 0, 1.33, 1.66, 1.27, 1.68, 2, 0.82)
    })
    light(b, 0, 1.51, 9.16, 3.75, 4.24, 5, 0.72)
    for (const s of both) b.box(s * 2.94, 2.48, 9.29, 0.72, 4.96, 0.67, sand, null, 'stone')
    tower(b, 0, -10.32, 4.921, 12.631, 0xf0e1ce, true)
  })
}
export function citySkyline(b) {
  tower(b, 28, -32, 5.64, 24, 0xe7dcd1, false, 10.56, true)
  tower(b, -39, 14, 5.45, 26.3, sand, false, 14.2, true)
  tower(b, 37, 49, 6.05, 23.44, sand, false, 3.4, true)
}
// The images round one tier, in turn. Who stood where is a guess: the
// accounts name the Virgin, the apostles and kings among them.
const images = [
  { head: 'crown', hold: 'orb', beard: true },
  { head: 'mitre', hold: 'book' },
  { head: 'veil', hold: 'pray' },
  { head: 'bare', hold: 'sword', beard: true },
  { head: 'queen', hold: 'sceptre' },
  { head: 'bare', hold: 'book', beard: true },
  { head: 'crown', hold: 'sword' },
  { head: 'hood', hold: 'book' },
]
// What the rioters of 21 June 1581 left round the lowest tier. Stow says the
// Virgin lost her Son and the arms that held him, and was haled with ropes.
function lowImage(i) {
  if (i === 3) return { head: 'queen', hold: 'child', broken: { hands: true }, mantle: true }
  if (i === 0) return { head: 'crown', hold: 'sceptre', broken: { head: true, hands: 1 } }
  if (i === 6) return { head: 'bare', hold: 'book', beard: true, broken: { face: true, hands: true } }
  // The rest are snapped off above the knees or at the waist.
  return { broken: { at: [0.4, 0.27, 0.58, 0.33, 0.22][[1, 2, 4, 5, 7].indexOf(i)] }, mantle: i % 2 === 0 }
}
// A shallow niche with a pointed head, dark enough to show the figure.
function recess(b, bottom, d, w, H) {
  const u = w / 2,
    spring = H - u * 1.33,
    back = 0xcdc0a6
  b.face([-u, bottom, d + 0.012], [u, bottom, d + 0.012], [u, bottom + spring, d + 0.012],
    [-u, bottom + spring, d + 0.012], back, 'stone', null, [0.66, 0.66, 0.46, 0.46])
  const arc = (s, t) => [s * u * (1 - t * t), bottom + spring + u * 1.33 * t * (2 - t), d + 0.012]
  for (const s of both) {
    for (let i = 0; i < 4; i++) {
      const p = arc(s, i / 4),
        q = arc(s, (i + 1) / 4)
      b.face([0, bottom + spring, d + 0.012], p, q, q, back, 'stone', null, [0.46, 0.46, 0.34, 0.34])
      b.beam([p[0], p[1], d + 0.06], [q[0], q[1], d + 0.06], 0.07, 0.11, i % 2 ? pale : sand, 'stone')
    }
    b.box(s * (u + 0.012), bottom + spring / 2, d + 0.05, 0.07, spring, 0.11, sand, null, 'stone')
    b.box(s * (u + 0.012), bottom + spring, d + 0.07, 0.12, 0.07, 0.16, pale, null, 'stone')
  }
}
export function cross(b, x, z) {
  b.local(x, 0, z, PI / 8, () => {
    for (let k = 0; k < 4; k++) {
      const r = 2.342 - k * 0.218,
        y = 0.198 + k * 0.189
      girdle(b, [[r - 0.25, y, 1.03], [r, y, 1.08], [r, y - 0.05, 0.96], [r - 0.035, y - 0.065, 0.7],
        [r - 0.035, y - 0.193, 0.84]], 0xf2e4cc)
    }
    let tier = 0
    for (const [y, rad, h] of [
      [0.742, 1.448, 3.79],
      [4.513, 0.949, 2.665],
      [7.18, 0.626, 1.974],
    ]) {
      // Rain has washed the middle of each drum and left soot under the cornice.
      girdle(b, [[rad, y + h, 0.55], [rad, y + h * 0.7, 0.92], [rad, y + 0.2, 1], [rad, y - 0.03, 0.8]], 0xf0e2c4)
      girdle(b, [[rad, y + 0.21, 1.06], [rad + 0.12, y + 0.15, 1.1], [rad + 0.12, y + 0.06, 0.98],
        [rad + 0.02, y, 0.6]], 0xfbe9bf)
      girdle(b, [[rad, y + h - 0.23, 1.05], [rad + 0.11, y + h - 0.29, 1.08], [rad + 0.11, y + h - 0.34, 0.92],
        [rad, y + h - 0.41, 0.52]], 0xdccaa8)
      girdle(b, [[rad, y + h + 0.13, 1.08], [rad + 0.245, y + h + 0.02, 1.12], [rad + 0.245, y + h - 0.06, 0.98],
        [rad + 0.13, y + h - 0.09, 0.58], [rad, y + h - 0.2, 0.5]], 0xfbe9bf)
      // The last of the gilding on the edge of each stage.
      girdle(b, [[rad + 0.249, y + h - 0.005], [rad + 0.249, y + h - 0.045]], 0xb99a52, { skin: 'base' })
      for (let i = 0; i < 8; i++)
        b.local(0, 0, 0, (i * PI) / 4, () => {
          const w = rad * 0.73,
            d = rad * 0.92388
          const bottom = y + h * 0.174,
            H = h * 0.588,
            nw = 0.691 * w
          b.local(0, 0, 0, PI / 8, () => {
            recess(b, bottom, d, nw, H)
            moulding(b, 0, bottom - 0.11, d, nw + 0.2, 0.12, 0.2, pale)
            const low = y < 1
            const who = low ? lowImage(i) : images[(i + tier * 3) % 8]
            figure(b, 0, bottom, d + 0.2, low ? 1.56 : H * 0.88, {
              ...who,
              seed: tier * 8 + i + 1,
              worn: low ? 0.75 : 0.42 + 0.2 * ((i * 5) % 3 - 1),
              broken: who.broken || ((i * 7 + tier) % 6 === 2 ? { hands: 1 } : (i * 7 + tier) % 6 === 4 ? { face: true } : {}),
              turn: ((i % 3) - 1) * 0.07,
            })
            gablet(b, 0, bottom + H * 0.76, d + 0.09, w * 0.47, bottom + H + 0.24, 0xf6e5bf,
              { thick: 0.085 * (0.5 + rad * 0.4), deep: 0.13 })
            // The Virgin is still bound where she was nearly dragged down.
            if (low && i === 3)
              for (const [v, from, to] of [[0.6, 0.86, 0.44], [0.86, 0.6, 1.18], [1.06, 1.42, 0.74]]) {
                const at = bottom + v
                rope(b, [[-0.62, bottom + from, d + 0.16], [-0.25, at - 0.02, d + 0.24], [-0.14, at, d + 0.36],
                  [0.02, at - 0.015, d + 0.4], [0.17, at + 0.01, d + 0.35], [0.26, at + 0.03, d + 0.22],
                  [0.62, bottom + to, d + 0.16]], 0.015, 0.035)
              }
          })
          b.box(0, y + h * 0.449, rad + 0.077, 0.184, h * 0.9, 0.252, 0xfff0c8, null, 'stone')
          for (const v of [0.34, 0.66]) moulding(b, 0, y + h * v, rad + 0.2, 0.22, 0.13, 0.08, pale)
          pinnacle(b, 0, y + h - 0.41, rad + 0.105, 1.61 * rad, 0.157 * rad, pale, { crockets: 3 })
        })
      tier++
    }
    // The rail of ropes from pier to pier that holds the loose stone in.
    // Knotted round each pier, and slack out in front of the images between.
    const round = (i, r, y) => [r * sin((i * PI) / 8), y, r * cos((i * PI) / 8)]
    for (const y of [1.93, 2.14])
      rope(b, Array.from({ length: 17 }, (_, i) => round(i, i % 2 ? 1.81 : 1.66, y - (i % 2 ? 0.07 : 0))), 0.012, 0.03)
    girdle(b, [[0.06, 10.55, 1.1], [0.4, 9.95, 1], [0.752, 9.12, 0.9], [0.86, 9.08, 0.6]], 0xd6c0a0)
    for (let i = 0; i < 8; i++)
      b.local(0, 0, 0, (i * PI) / 4, () => {
        b.beam([0, 9.14, 0.76], [0, 10.55, 0.07], 0.05, 0.07, pale, 'stone')
        finial(b, 0, 9.1, 0.82, 0.42, pale)
      })
    finial(b, 0, 10.4, 0, 0.45, pale)
    b.box(0, 10.982, 0, 0.122, 1.23, 0.123, gilt)
    b.box(0, 11.191, 0, 0.802, 0.13, 0.13, gilt)
  })
}
export function pulpit(b, x, z) {
  // The old preaching cross faced west. Store the local front on -X.
  b.local(x, 0, z, -PI / 2, () => {
    for (let k = 0; k < 5; k++)
      b.cyl(0, 0.09 + k * 0.194, 0, 2.125 - k * 0.156, 2.18 - k * 0.156, 0.206, 0xd1bda2, 8, null, 'stone')
    b.cyl(0, 1.384, 0, 1.438, 1.433, 0.857, wood, 8, null, 'wood')
    for (let j = 0; j < 8; j++)
      b.local(0, 0, 0, (j * PI) / 4, () => {
        b.box(0, 2.396, 1.382, 0.121, 2.88, 0.132, wood)
        b.beam([0, 3.106, 1.38], [0.445, 3.779, 1.18], 0.109, 0.091, wood)
        b.beam([0, 3.106, 1.38], [-0.445, 3.779, 1.18], 0.109, 0.091, wood)
        b.box(0.49, 1.441, 1.18, 0.626, 0.488, 0.198, 0x535040, [0, PI / 8, 0])
      })
    // A sloping book rest marks the front of the otherwise octagonal form.
    b.box(0, 1.878, 1.543, 0.97, 0.086, 0.63, 0xae7445, [0.23, 0, 0], 'wood')
    b.box(0, 1.812, 1.867, 0.993, 0.147, 0.04, wood)
    b.box(0, 1.456, 1.479, 0.824, 0.562, 0.066, 0x87472b)
    for (const u of both) b.beam([u * 0.33, 1.401, 1.488], [u * 0.33, 1.781, 1.81], 0.062, 0.064, wood)
    for (const y of [1, 1.84, 3.8]) b.cyl(0, y, 0, 1.64, 1.64, 0.151, 0xb58046, 8)
    b.cyl(0, 4.818, 0, 0.128, 2.223, 1.948, slate, 8)
    for (let i = 0; i < 8; i++)
      b.beam(
        [2.22 * cos((i * PI) / 4), 3.849, 2.22 * sin((i * PI) / 4)],
        [0, 5.917, 0],
        0.048,
        0.087,
        0xa4987c,
      )
    b.ball(0, 5.875, 0, 0.31, 0.31, 0.31, gilt)
    b.box(0, 6.38, 0, 0.098, 1.04, 0.096, darkOak)
    b.box(0, 6.489, 0, 0.707, 0.101, 0.099, darkOak)
  })
}
const darkOak = 0x372721
