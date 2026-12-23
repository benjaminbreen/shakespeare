// The kitchen court and upper lodgings, October 1593. The castle is much
// larger. The short route through the courts, working rooms and stair is
// conjectural. See Crosby-and-Windsor.md for the dates and comparisons.
import { Frame, mul } from '../places/craft.js'
import { dayGlass } from '../places/quarries.js'
import { rng } from '../motion.js'
import { longGallery, valley } from './windsor-gallery.js'
import { furnish } from './windsor-work.js'
import { finishMasonry } from './windsor-surfaces.js'
import { plain } from '../places/shell.js'

const { PI, sin, cos } = Math
const ground = 0.04,
  upper = 4.2
const ashlar = 0xffe5bf,
  freestone = 0xdec59a,
  lime = 0xffefd1,
  dark = 0x462818

// Slabs in the centre of a threshold have worn lower and paler. The
// joints continue over the bevels on both sides of the opening.
function threshold(b, width, floor) {
  const count = Math.max(2, Math.round(width / 0.67))
  b.box(0, floor, 0, width, 0.012, 0.502, 0x665444)
  for (let i = 0; i < count; i++) {
    const a = width * (i / count - 0.5) + 0.003
    const c = a + width / count - 0.006
    const wear = 1 - ((a + c) / width) ** 2
    const y = floor + 0.03 - 0.014 * wear
    const colour = mul(freestone, 0.96 + 0.48 * wear)
    b.face([a, y, 0.246], [c, y, 0.246], [c, y, -0.246], [a, y, -0.246], colour, 'plaster')
    for (const s of [-1, 1]) {
      b.face(
        [a, floor, s * 0.27], [c, floor, s * 0.27], [c, y, s * 0.246], [a, y, s * 0.246],
        colour, 'plaster', null, [0.49, 0.49, 1.1, 1.1],
      )
    }
  }
}

// A leaf can occupy the clear rectangle of any square-headed opening.
// The offset of the reveal and the blocking stone are set together.
function masonry(site) {
  const { b, house } = site
  const clear = new Frame(site.root)
  clear.material('quarries', dayGlass())
  const random = rng(1583)
  function wall(x, z, width, depth, lo, hi, colour = ashlar, skin = 'stone') {
    b.box(x, (lo + hi) / 2, z, width, hi - lo, depth, colour, null, skin)
    house.box(x, z, width, depth, lo, hi)
  }
  function strip(x, z, yaw, width, bottom, top, features = [], skin = 'stone', colour = ashlar) {
    const along = cos(yaw),
      across = -sin(yaw)
    const timber = skin !== 'stone'
    const thick = 0.34
    function piece(a, e, lo, hi) {
      if (e - a < 0.001 || hi - lo < 0.001) return
      const t = (a + e) / 2
      const w = Math.abs(along) * (e - a) + Math.abs(across) * thick
      const d = Math.abs(across) * (e - a) + Math.abs(along) * thick
      wall(x + along * t, z + across * t, w, d, lo, hi, colour, skin)
    }
    let a = -width / 2
    for (const [u, w, h, sill = 0, lights = 2] of features) {
      const left = u - w / 2,
        right = u + w / 2
      piece(a, left, bottom, top)
      piece(left, right, bottom, bottom + sill)
      piece(left, right, bottom + h, top)
      a = right
      // The reveals and the sill shelter a narrow strip of wall on each
      // side. Their shadows share the floor contact batch.
      clear.local(x + along * u, bottom, z + across * u, yaw, () => {
        const edge = w / 2 + (sill ? 0.035 : 0.185)
        for (const z of [-0.172, 0.172]) {
          for (const s of [-1, 1]) {
            const p = s * edge
            const q = p + s * (sill ? 0.082 : 0.17)
            clear.face(
              [p, sill, z], [p, h, z], [q, h, z], [q, sill, z],
              0xffffff, 'wall contact', [1, 0.79, 0.21],
            )
          }
          if (sill) {
            const p = w / 2 + 0.18
            const v = sill - 0.122
            const low = Math.max(0, v - 0.38)
            clear.face(
              [-p, v, z], [p, v, z], [p + 0.06, low, z], [-p - 0.06, low, z],
              0xffffff, 'wall contact', [1, 0.93, 0.07],
            )
          }
        }
      })
      if (sill) {
        house.box(
          x + along * u,
          z + across * u,
          Math.abs(along) * w + Math.abs(across) * 0.1,
          Math.abs(across) * w + Math.abs(along) * 0.1,
          bottom + sill,
          bottom + h,
        )
        glass(x + along * u, bottom + sill, z + across * u, yaw, w, h - sill, lights)
      } else {
        b.local(x + along * u, bottom, z + across * u, yaw, () => {
          const c = timber ? 0x794427 : freestone
          const edging = timber ? 0xc48443 : 0xf6deb1
          const mat = timber ? 'wood' : 'plaster'
          for (const s of [-1, 1]) {
            // The jamb must stand proud of the opening on the inside too,
            // otherwise its face and the end of the wall flicker together.
            b.box(s * (w / 2 + 0.095), h / 2, 0, 0.206, h, 0.414, c, null, mat)
            b.box(s * (w / 2 + 0.17), h / 2, 0, 0.046, h, 0.46, edging, null, mat)
            b.box(s * (w / 2 + 0.05), h / 2, 0, 0.042, h, 0.445, edging, null, mat)
            b.box(s * (w / 2 + 0.12), 0.13, 0, 0.26, 0.26, 0.48, c, null, mat)
          }
          b.box(0, h + 0.112, 0, w + 0.4, 0.224, 0.445, c, null, mat)
          b.box(0, h + 0.215, 0, w + 0.57, 0.066, 0.53, edging, null, mat)
          b.box(0, h + 0.278, 0, w + 0.62, 0.061, 0.58, c, null, mat)
          // The court paving is four centimetres above the wall datum.
          const step = bottom === 0 ? ground : 0
          if (timber) b.box(0, step, 0, w, 0.031, 0.54, c, null, mat)
          else threshold(b, w, step)
          if (!timber) {
            // Shallow four-centred heads in the masonry of the court.
            // At each spring the arris turns down almost vertically.
            for (const s of [-1, 1]) {
              const arch = (i, d) => {
                const t = i / 10
                return [s * (w / 2) * sin((PI * t) / 2), h - 0.446 * t ** 1.43, d]
              }
              for (let i = 0; i < 10; i++) {
                const l = arch(i, -0.23),
                  r = arch(i + 1, -0.23)
                const L = arch(i, 0.23),
                  R = arch(i + 1, 0.23)
                b.face(l, r, R, L, 0xd8bd8d, mat)
                for (const d of [-0.23, 0.23]) {
                  const p = arch(i, d),
                    q = arch(i + 1, d)
                  b.face(p, q, [q[0], h + 0.12, d], [p[0], h + 0.12, d], c, mat)
                  b.beam(p, q, 0.079, 0.087, edging, 'base')
                }
              }
              for (const d of [-0.243, 0.243]) {
                b.box(s * (w / 2 + 0.257), h + 0.092, d, 0.079, 0.293, 0.113, c)
                b.oval(s * (w / 2 + 0.257), h - 0.066, d, 0.139, 0.169, 0.151, c)
              }
            }
          }
        })
      }
    }
    piece(a, width / 2, bottom, top)
  }
  // Wall in the x direction, or running south (+z), using world positions for the openings.
  const run = (axis, v, a, e, y, h, holes, timber) =>
    strip(
      axis ? v : (a + e) / 2,
      axis ? (a + e) / 2 : v,
      axis ? -PI / 2 : 0,
      e - a,
      y,
      h,
      holes?.map(([u, ...rest]) => [u - (e + a) / 2, ...rest]),
      timber ? 'plaster' : 'stone',
      timber ? lime : ashlar,
    )
  function glass(x, y, z, yaw, w, h, n = 2) {
    b.local(x, y, z, yaw, () => {
      for (const v of [0, h]) {
        b.box(0, v + (v ? 0.034 : -0.034), 0, w + 0.32, 0.077, 0.49, freestone, null, 'plaster')
        b.box(0, v + (v ? 0.105 : -0.105), 0, w + 0.38, 0.064, 0.543, 0xf6ddaf, null, 'plaster')
      }
      for (let i = 0; i <= n; i++) {
        const m = w * (i / n - 0.5)
        b.box(m, h / 2, 0, 0.1, h, 0.296, freestone)
        b.box(m, h / 2, 0, 0.053, h, 0.385, 0xffebbb)
        b.box(m, h / 2, 0, 0.145, h, 0.139, 0xb19875)
      }
      if (h > 1.5) {
        b.box(0, h * 0.59, 0, w, 0.119, 0.29, freestone)
        b.box(0, h * 0.59, 0, w, 0.057, 0.361, 0xffe6bd)
      }
      for (let i = 0.41; i < h; i += 0.62) b.box(0, i, 0.018, w, 0.014, 0.029, 0x403430)
    })
    clear.local(x, y, z, yaw, () => {
      clear.wall([-w / 2, 0], [w / 2, 0], 0, h, 0xffffff, 'quarries', null, [w / 0.844, h / 1.18])
    })
  }
  function deck(x1, z1, x2, z2, y, cobbles = false) {
    const w = x2 - x1,
      d = z2 - z1
    b.box(x1 + w / 2, y - 0.085, z1 + d / 2, w, 0.15, d, 0x321e16)
    if (cobbles) {
      b.face([x1, y, z2], [x2, y, z2], [x2, y, z1], [x1, y, z1], 0xe6d4bd, 'cobble')
      return
    }
    const n = Math.ceil(d / 0.258)
    for (let j = 0; j < n; j++) {
      const v = z1 + (d * j) / n
      for (let p = x1; p < x2;) {
        const q = Math.min(x2, p + 3 + 2.5 * random())
        const shade = 0.73 + random() * 0.34
        b.face(
          [p, y, v + d / n - 0.003],
          [q - 0.004, y, v + d / n - 0.003],
          [q - 0.004, y, v],
          [p, y, v],
          mul(y === upper ? 0xb37040 : 0x9b6d42, shade),
          'wood',
          [(q - p) / 3.24, 0.414],
          [0.84, 1, 0.98, 0.91],
        )
        p = q
      }
    }
  }
  function ceiling(x1, z1, x2, z2, y) {
    const w = x2 - x1,
      d = z2 - z1
    b.box(x1 + w / 2, y + 0.1, z1 + d / 2, w, 0.2, d, lime, null, 'plaster')
    for (let x = x1 + 0.37; x < x2; x += 0.78)
      b.box(x, y - 0.051, z1 + d / 2, 0.117, 0.155, d, 0x7f4e2d, null, 'wood')
    for (let z = z1 + 0.19; z < z2; z += 3.18)
      b.box(x1 + w / 2, y - 0.196, z, w, 0.25, 0.248, dark, null, 'wood')
  }
  return {
    wall,
    glass,
    deck,
    ceiling,
    finish: () => finishMasonry(site, clear),
    ew: (...a) => run(false, ...a),
    ns: (...a) => run(true, ...a),
  }
}

function court({ b, house, chimneys }, { deck, ew, ns, ceiling, wall }) {
  // The medieval arrangement puts kitchen north, offices east, hall south.
  // Compress the journey to Horn Court, keeping a real rise to the lodgings.
  deck(8, 8, 24, 21, ground, true)
  house.room('kitchen-court', 'Kitchen Court', 8, 8, 24, 21, ground, 24)
  const upperWindows = (a) => a.map((x) => [x, 1.75, 3.35, 1.21, 3])
  ew(8, 8, 24, 0, upper, [
    [11.5, 2, 2.96, 1],
    [16, 2.4, 2.91],
    [20.5, 2, 2.96, 1],
  ])
  ew(8, 8, 24, upper, 9.4, upperWindows([10.4, 14.05, 17.8, 21.5]))
  ns(24, 8, 21, 0, upper, [
    [10, 1.66, 2.67, 1],
    [14, 1.95, 2.48],
    [18.35, 1.94, 2.67, 1],
  ])
  ns(24, 8, 21, upper, 9.4, upperWindows([10, 14.15, 18.3]))
  ns(8, 8, 21, 0, upper, [[13, 2.33, 2.76]])
  ns(8, 8, 21, upper, 9.4, upperWindows([10.1, 13.98, 18]))
  ew(21, 8, 24, 0, 9.4, [
    [11.3, 3.27, 8.37, 4.65, 5],
    [16, 3.27, 8.37, 4.65, 5],
    [20.8, 3.27, 8.37, 4.65, 5],
  ])
  // The hall and the upper service ranges continue beyond the walk.
  // A dark return behind each window keeps the sky out of these rooms.
  for (const [x, z, w, d] of [
    [24.85, 14.5, 1.23, 13],
    [7.15, 14.5, 1.23, 13],
    [16, 21.85, 16, 1.23],
  ]) {
    b.box(x, 6.83, z, w, 5.32, d, 0x482c1b, null, 'wood')
  }
  // A small north-facing gate, barred, at the base of the taller hall.
  b.local(16, 0, 20.8, PI, () => {
    b.box(0, 1.6, 0, 3.55, 3.2, 0.2, 0x322117)
    for (let i = 0; i < 12; i++) {
      const u = (i - 5.5) * 0.252
      const h = 3.09 - 0.29 * u * u
      b.box(u, h / 2, 0.103, 0.248, h, 0.09, i % 3 ? 0x885233 : 0x9c6940, null, 'wood')
    }
    for (const s of [-1, 1]) {
      b.box(s * 1.635, 1.41, 0.158, 0.267, 2.83, 0.32, freestone)
      for (const y of [0.42, 1.23, 2.27]) {
        b.box(s * 0.825, y, 0.183, 1.32, 0.12, 0.075, 0x292523, null, 'metal')
        for (let j = 0; j < 4; j++) b.oval(s * (0.28 + 0.34 * j), y, 0.228, 0.06, 0.06, 0.03, 0xbb8d47)
      }
      for (let j = 0; j < 8; j++) {
        const edge = (t) => [s * 1.645 * Math.sin((t * PI) / 2), 3.24 - 0.61 * t ** 1.3, 0.2]
        b.beam(edge(j / 8), edge((j + 1) / 8), 0.271, 0.28, j % 2 ? freestone : 0xe6d0a3, 'base')
      }
    }
  })
  house.box(16, 20.58, 3.51, 0.42, 0, 3.36)
  for (const [x, z, angle, w] of [
    [16, 8, 0, 16],
    [24, 14.5, -PI / 2, 13],
    [8, 14.5, PI / 2, 13],
    [16, 21, PI, 16],
  ]) {
    b.local(x, 0, z, angle, () => {
      for (const y of [3.93, 8.98, 9.35]) {
        b.box(0, y, 0, w, 0.162, 0.61, freestone)
        b.box(0, y + 0.099, 0, w, 0.048, 0.69, 0xffedc4)
      }
      for (let j = 0; j < Math.round(w / 1.6); j++) {
        const p = ((j + 0.5) * w) / Math.round(w / 1.6) - w / 2
        b.box(p, 9.83, 0, 0.89, 0.89, 0.412, ashlar, null, 'stone')
        b.box(p, 10.26, 0, 0.972, 0.083, 0.518, freestone)
      }
      for (const s of [-1, 1]) {
        const u = (w / 2 - 0.58) * s
        b.box(u, 4.69, 0.134, 0.62, 9.4, 0.571, ashlar, null, 'stone')
        b.box(u, 1.8, 0.178, 0.81, 3.6, 0.63, ashlar, null, 'stone')
        b.box(u, 3.621, 0.19, 0.88, 0.11, 0.687, freestone)
        b.box(u, 0.326, 0.24, 0.91, 0.65, 0.7, freestone, null, 'stone')
      }
    })
  }
  for (const x of [8.57, 23.43]) for (const z of [8.56, 20.44]) house.box(x, z, 1.23, 1.18, 0, 9.5)
  for (const x of [15.36, 16.64]) {
    b.box(x, 6.644, 1.28, 1.28, 6.91, 1.34, ashlar, null, 'stone')
    for (const u of [-0.32, 0.32]) {
      b.cyl(x + u, 11.06, 1.28, 0.25, 0.25, 2.39, 0xca8062, 8, null, 'brick')
      for (const y of [10.1, 11.68, 12.13]) b.cyl(x + u, y, 1.28, 0.316, 0.327, 0.14, 0xbd7756, 8)
      chimneys.push([x + u, 12.15, 1.28])
    }
  }
  // A working kitchen, tall and undivided to the roof.
  house.room('kitchen', 'The Great Kitchen', 8, 0.5, 24, 8.02, ground, 8.83)
  deck(8, 0.5, 24, 8.02, ground, true)
  ceiling(8, 0.5, 24, 8, 8.83)
  ew(0.5, 8, 24, 0, 9.4, [
    [11.2, 2.3, 5.61, 2.23, 3],
    [20.8, 2.3, 5.61, 2.23, 3],
  ])
  wall(24, 4.25, 0.36, 7.51, 0, 9.4)
  // The lodging. The pallet near the door and who belongs here are guesses.
  house.room('work', 'The servants’ lodging', 23.98, 8, 30.54, 20, ground, 3.51)
  deck(24, 8, 30.54, 20, ground)
  ceiling(24, 8, 30.54, 20, 3.51)
  wall(27.27, 8, 6.54, 0.34, 0, 5)
  wall(27.27, 20, 6.54, 0.34, 0, 5)
  wall(30.54, 14, 0.34, 12, 0, 5)
}

function stair({ b, house }, { wall, ew, ns, ceiling, deck }) {
  const x = 4.5,
    z = 11.2,
    w = 2.94,
    run = 8
  house.room('passage', 'The passage to Horn Court', 2, 11.18, 8.02, 15.14, ground, 3.8)
  deck(2, 11.2, 8, 15.14, ground, true)
  ceiling(2, 11.2, 8, 15.14, 3.8)
  wall(5, 15.14, 6, 0.34, 0, 5)
  wall(2, 11, 0.34, 8.3, 0, 5)
  wall(7.05, 11.2, 1.89, 0.34, 0, 4)
  wall(2.46, 11.2, 0.92, 0.34, 0, 4)
  house.stair(x, z, ground, x, z - run, upper, w)
  for (let i = 0; i < 24; i++) {
    const py = ground + ((i + 0.5) * (upper - ground)) / 24
    const pz = z - (run * (i + 0.5)) / 24
    b.box(x, py - 0.095, pz, w, 0.19, 0.343, i % 3 ? 0xe0bc89 : 0xd9b78b, null, 'stone', [1.08, 0.06])
    b.box(x, py - 0.022, pz + 0.156, w, 0.045, 0.064, 0xf3d5a1)
  }
  for (const s of [-1, 1]) {
    const u = x + (s * w) / 2
    wall(u + s * 0.17, z - run / 2, 0.34, run, 0, 8.7)
    b.beam([u, 1, z], [u, upper + 0.96, z - run], 0.092, 0.092, dark)
    for (let j = 0; j <= 8; j++) {
      const y = ground + (j * (upper - ground)) / 8,
        v = z - (run * j) / 8
      b.box(u, y + 0.517, v, 0.11, 1.179, 0.11, 0x714628, null, 'wood')
      b.oval(u, y + 1.15, v, 0.134, 0.198, 0.134, 0xc39143)
    }
  }
  // Return the reveals around both corners of the stair, closing the void.
  const landing = house.room('landing', 'The head of the stair', 2, 0.48, 8, 3.27, upper, 8.31)
  // On the stair the camera has the flight and the landing it climbs to.
  house.well = {
    ...plain(x - w / 2 + 0.07, 0.74, x + w / 2 - 0.07, z - 0.2, ground, 8.34),
    back: -Infinity,
    wide: { left: 2.24, right: 7.76, back: 0.74, front: z - 0.2, floor: ground, top: 8.34 },
  }
  deck(2, 0.46, 8, 3.21, upper)
  ceiling(2, 0.5, 8, 11.2, 8.31)
  deck(2, 3.2, 2.96, 4.08, upper)
  house.room('landing', 'The head of the stair', 2, 3.17, 2.96, 4.08, upper, 8.31).joins = landing
  wall(2.49, 4.08, 0.98, 0.22, 0, 8.48)
  wall(7.01, 3.31, 2.02, 0.22, 0, 8.48)
  wall(8, 1.78, 0.34, 12.94, 0, 9.4)
  wall(4.5, 11.25, 3.6, 0.29, 3.78, 8.55)
  ns(2, 0.5, 7, upper, 8.49, [[2.7, 1.6, 2.35]], true)
  house.room('chamberers', 'The chamberers’ room', -8, 0.48, 2.02, 7, upper, 8.31)
  deck(-8, 0.5, 2, 7, upper)
  ceiling(-8, 0.5, 2, 7, 8.31)
  ns(-8, 0.5, 7, upper, 8.5, [], true)
  ew(7, -8, 2, upper, 8.5, [
    [-5.8, 2.37, 3.26, 1.03, 3],
    [-1.3, 2.37, 3.26, 1.03, 3],
  ])
  house.room('presence', 'The Presence Chamber', -9, -6.5, 8, 0.51, upper, 9.1)
  deck(-9, -6.5, 8, 0.5, upper)
  ew(
    0.5,
    -9,
    8,
    upper,
    9.36,
    [
      [-5, 1.71, 2.35],
      [4.5, 2, 2.6],
    ],
    true,
  )
  ew(
    -6.5,
    -9,
    8,
    upper,
    9.36,
    [-6.56, -2.55, 1.83, 5.64].map((u) => [u, 2.44, 3.91, 0.94, 3]),
  )
  wall(8, -5.63, 0.34, 1.87, 0, 9.4)
  ns(-9, -6.5, 0.5, upper, 9.36, [[-1.5, 2, 2.6]], true)
  house.room('closet', 'A writing closet', -17.45, 0.47, -12.55, 6.1, upper, 7.69)
  deck(-17.45, 0.5, -12.55, 6.1, upper)
  ceiling(-17.45, 0.5, -12.55, 6.1, 7.69)
  for (const x of [-17.45, -12.55]) ns(x, 0.5, 6.1, upper, 8, [], true)
  ew(6.1, -17.45, -12.55, upper, 8, [[-15, 2.32, 2.85, 0.82, 3]])
}

export function windsor(site) {
  site.b.boards = []
  const kit = masonry(site)
  court(site, kit)
  stair(site, kit)
  longGallery(site, kit)
  valley(site)
  furnish(site)
  kit.finish()
  site.house.anchors = {
    start: [14, 19, 0.42, 0.06],
    porter: [12, ground, 18.4, 1.4],
    coat: [26, ground, 16.75, PI],
    bed: [29, ground, 15.3, -PI / 2],
    linen: [27.5, 0.66, 11.2, 0],
    washing: [-33.816, 4.705, -5.39, PI / 2],
    keeper: [25.4, ground, 12.4, 0.35],
    letter: [28.9, 0.82, 12.75, -PI / 2],
    patrol: [
      [-5, upper, 4],
      [-5, upper, -3],
    ],
    usher: [1.25, upper, 3.28, PI / 2],
    closet: [-15, upper, 4, PI],
    miniature: [-15.38, 5.04, 4.65, PI],
    arras: [-20, upper, -0.7, PI, 4.2, 3.2],
    man: [-19.4, upper, -1.95, -PI / 2],
    clerk: [-20.8, upper, -1.95, PI / 2],
    guest: [-11.5, upper, -1.8, PI / 2],
    hearth: [-30.5, 4.31, -0.95],
  }
}
