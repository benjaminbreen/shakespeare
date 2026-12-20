import { Group, Vector3 } from 'three'
import { Frame } from '../places/craft.js'
import { rng } from '../motion.js'
import { mark } from '../things/labels.js'
import { wares } from '../things/catalogue.js'
import { drift, herbPot, ivy, lantern, silks, sweepings, washing, weeds } from '../west/dressing.js'
import { church } from './church.js'
import { lodging } from './lodging.js'
import { gate } from './gate.js'

export const marsh =
  'https://edinburghuniversitypress.com/media/resources/9781474479738_Living_with_Shakespeare_Introduction.pdf#page=29'
export const roll = 'https://shakespearedocumented.folger.edu/node/372'
export const parishWalk = {
  name: 'St Helen’s',
  label: 'Bishopsgate',
  north: 0,
  start: [-32.5, 2.84, 0.992, -0.119],
  shops: ['chamber', 'yard', 'gate', 'crosby'],
  marker: [-27, -4],
  subject: 'The house on the close',
  text: 'A tax record dated 15 November 1597 places William Shakespeare in St Helen’s parish, or recently gone from it. Nobody has found his address for October 1593. Geoffrey Marsh suggests lodgings among the Leathersellers’ properties on the north side of the close. We have given Will one upper chamber here.',
  url: roll,
  credit: 'Shakespeare Documented · 1597 default roll',
}

const { PI, sin, cos } = Math
const oak = 0x774227,
  iron = 0x3e342d
// A domestic water point on the south edge of the burial ground. Its
// position comes from Marsh fig. I.11. The lifting gear is conjectural.
function pump({ root, b, block, land }, x, z) {
  const lever = new Frame(new Group())
  root.add(lever.g)
  const rim = 0xc6ad8d
  block(x, z, 1.63, 1.38, false)
  mark(b, x, 1.05, z, 0.5, wares.pump, 0.75)
  land.spot(x, z, 2.35, 2.15, 0.84)
  b.local(x, 0, z, 0, () => {
    b.cyl(0, 0.066, 0, 1.04, 1.14, 0.145, rim, 12, null, 'stone')
    b.cyl(0, 0.188, 0, 0.88, 1, 0.122, 0xa69079, 12, null, 'stone')
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      b.box(0.73 * sin(a), 0.31, 0.73 * cos(a), 0.39, 0.171, 0.24, i % 2 ? rim : 0xb6a190, [0, a, 0], 'stone')
    }
    b.cyl(0, 0.302, 0, 0.66, 0.67, 0.125, 0x726752, 12, null, 'wood')
    for (let i = -3; i <= 3; i++)
      b.box(0, 0.368, 0.17 * i, 1.33 - 0.048 * i * i, 0.05, 0.161, i % 2 ? oak : 0x94603c, null, 'wood')
    b.cyl(0.17, 1.333, 0, 0.148, 0.184, 1.91, 0x8a5130, 9, null, 'wood')
    for (const y of [0.54, 0.68, 1.37, 1.58, 2.16]) b.cyl(0.17, y, 0, 0.19, 0.19, 0.064, iron, 10)
    b.cyl(0.17, 2.299, 0, 0.025, 0.22, 0.235, 0x976438, 8, null, 'wood')
    b.ball(0.17, 2.456, 0, 0.068, 0.085, 0.068, 0xc28b46)
    b.rod([0.17, 1.446, 0], [-0.371, 1.38, 0], 0.081, 0x966e46)
    b.rod([-0.37, 1.41, 0], [-0.37, 1.284, 0], 0.066, iron)
    b.cyl(-0.37, 0.613, 0, 0.206, 0.163, 0.438, 0xb17b48, 13, null, 'wood')
    b.cyl(-0.37, 0.836, 0, 0.185, 0.185, 0.016, 0x628589)
    for (const y of [0.465, 0.728, 0.821]) b.cyl(-0.37, y, 0, 0.209, 0.209, 0.023, iron, 12)
  })
  lever.g.position.set(x + 0.17, 1.93, z)
  lever.rod([-0.115, 0, 0], [0.42, 0, 0], 0.054, iron)
  lever.rod([0.42, 0, 0], [0.85, -0.32, 0], 0.047, iron)
  lever.rod([0.85, -0.32, 0], [1.24, -0.36, 0], 0.053, 0xa8642c)
  lever.rod([0, 0, -0.21], [0, 0, 0.21], 0.064, 0xbd8c45)
  lever.complete()
  const flow = new Frame(new Group())
  root.add(flow.g)
  flow.g.position.set(x - 0.37, 1.29, z)
  flow.cyl(0, -0.225, 0, 0.017, 0.022, 0.45, 0xbadeda, 6)
  for (let i = 0; i < 11; i++)
    flow.ball(
      0.07 * sin(i * 3),
      -0.41 - 0.018 * sin(i * 7),
      0.07 * cos(i * 3),
      0.013,
      0.026,
      0.013,
      0xb5d2dd,
      null,
      4,
    )
  flow.complete({}, false)
  let lift = 0
  return {
    draw() {
      lift = 2.4
    },
    step(dt) {
      lift = Math.max(0, lift - dt)
      lever.g.rotation.z = -0.15 + Math.sin(lift * 9) * Math.min(0.42, lift, 2.4 - lift)
      flow.g.visible = lift > 0.07
      flow.g.scale.y = Math.min(1, (2.4 - lift) * 6)
      flow.g.rotation.y = lift * 11
    },
  }
}

// The southern end of a former convent range, now a physician's house.
// The west return is set back to leave a view east from the rented room.
function cloister({ b, block, tree, lamps, land }, r) {
  block(-3.47, -19.8, 7.06, 25.8)
  b.local(-3.48, 0, -7, 0, () => {
    b.box(0, 3.8, -12.7, 7, 7.58, 25.4, 0xe2b999, null, 'brick')
    for (const s of [-1, 1]) {
      b.face(
        [0, 9.95, 0.3],
        [3.91 * s, 7.54, 0.3],
        [3.91 * s, 7.54, -25.4],
        [0, 9.95, -25.4],
        0xc9b9a4,
        'tiles',
        [2.4, 13],
      )
      b.beam([0, 9.94, 0.3], [3.92 * s, 7.54, 0.3], 0.23, 0.19, 0x653c24)
      for (let j = 0; j < 10; j++) {
        const x = j * 0.347,
          h = 2.29 - x * 0.625
        b.box(s * x, 7.56 + h / 2, 0, 0.35, h, 0.17, 0xf4d9a4, null, 'plaster')
      }
      if (s === 1)
        for (const y of [0, 0.72, 3.94, 7.55]) b.box(0, y, 0.12, 7.11, 0.114, 0.17, 0xc5aa83, null, 'stone')
    }
    for (const y of [1.16, 4.57])
      for (const x of [-2.12, 0, 2.12]) {
        if (x === 0 && y < 2) {
          b.box(0, 1.412, 0.09, 1.57, 2.83, 0.28, 0x5b3023, null, 'wood')
          b.box(0, 2.85, 0.162, 1.89, 0.22, 0.37, 0xe2caa1, null, 'stone')
          for (const s of [-1, 1]) b.box(s * 0.84, 1.38, 0.16, 0.166, 2.79, 0.35, 0xe4d1ab, null, 'stone')
          b.ball(0.57, 1.26, 0.284, 0.067, 0.067, 0.057, 0xd6974b)
        } else {
          b.box(x, y + 0.953, 0.04, 1.546, 1.86, 0.21, 0x8b9497, null, 'glass')
          for (const dx of [-0.828, 0, 0.828])
            b.box(x + dx, y + 0.945, 0.189, 0.132, 1.934, 0.213, 0xd9c09d, null, 'stone')
          for (const dy of [0, 1.33, 1.93]) b.box(x, y + dy, 0.188, 1.89, 0.13, 0.29, 0xe4cda6, null, 'stone')
        }
      }
    for (let i = 0; i < 7; i++) {
      const z = -1.91 - 3.54 * i
      b.box(-3.54, 1.79, z, 0.48, 3.58, 0.57, 0xb39975, null, 'stone')
      for (const h of [2.07, 5.88]) {
        b.box(-3.55, h, z - 1.824, 0.18, 1.882, 1.62, 0x798a89, null, 'glass')
        for (const d of [-0.82, 0, 0.82])
          b.box(-3.67, h, z - 1.824 + d, 0.174, 2, 0.14, 0xd2bf99, null, 'stone')
      }
    }
    lantern(b, 1.161, lamps)
    ivy(b, -2.72, r, 2.5)
    herbPot(b, 1.5, r, land)
  })
  tree(-15.5, -12.3, 8.52, 'apple')
}

// x is east, z is south. Keep the sequence from west to east in Marsh
// fig. I.11 but straighten the approach and shorten the run to the gate.
export function* greatHelens(site) {
  const { root, seed, plot, b, tree, lamps, land, plants, goods, block, people, rooms, enclosure } = site
  const r = rng(seed ^ 0x527a)
  const x = -27,
    z = -4
  const east = PI / 2,
    west = -east
  const rect = (x, z, w, d) => land.plot(x, z, w, d, 0)
  land.fill(0, 0, 174, 174, '#ad5700')
  land.fill(-6, 2, 104, 27, '#a02e00')
  land.fill(5, 5.3, 68, 16.9, '#151000')
  land.fill(-13, -10.8, 17, 14, '#251400')
  land.way(
    [
      [-62, -86],
      [-62, -20],
      [-62, 15],
      [-62, 84],
    ],
    11.9,
    0.92,
    true,
  )
  land.way(
    [
      [-60, 0],
      [-47, 0],
      [-38, 2],
      [-23, 6],
      [-7, 8],
      [10, 11.12],
      [17, 12.33],
      [16, 31],
      [19, 43],
    ],
    4.81,
    0.76,
    true,
  )
  land.way(
    [
      [-37, 1.94],
      [-26, -0.9],
      [-14, -0.11],
      [-4, 2.29],
      [-0.12, 4.3],
    ],
    2.42,
    0.55,
  )
  land.way(
    [
      [-4, 7.78],
      [-3, -3.89],
      [0.22, -4.77],
    ],
    2.42,
    0.7,
  )
  land.way(
    [
      [-26.96, 4.95],
      [-27, -4.2],
    ],
    1.91,
    0.72,
  )
  land.way(
    [
      [-6.4, 8.24],
      [-5.46, -3.65],
      [-3.48, -7.11],
    ],
    1.3,
    0.34,
  )
  land.way(
    [
      [-36, 13.1],
      [-22, 12.12],
      [1, 12.66],
      [15, 12.12],
    ],
    2.42,
    0.61,
  )
  land.way(
    [
      [14, 12.12],
      [20, 15.91],
      [21, 21.44],
      [41, 22.51],
      [42, 2],
    ],
    2.69,
    0.36,
  )
  rect(19, -0.6, 39, 18.1)
  rect(31.7, 13.19, 15.41, 10.41)
  rect(-3.46, -19.5, 7, 25)
  rect(-52.7, 0, 6, 10)
  // Carry the paved approach through the open bay of the belfry.
  land.way(
    [
      [-57.16, 0],
      [-48.93, 0],
    ],
    2.86,
    0.94,
  )
  rect(x, z - 4.5, 12.5, 9)
  yield
  yield* church(site)
  yield
  yield* gate(site)
  yield
  cloister(site, r)
  yield
  // The rear houses face lanes along the backs of the church and
  // lodgings. There is a footway at either end of the former convent.
  for (let i = 0; i < 6; i++) {
    yield
    plot(3.51 + 5.83 * i, -16, 0, 5.76, 12, i % 3 === 2 ? 3 : 2, null, false, 'city', true)
  }
  for (let i = 0; i < 6; i++) {
    yield
    plot(-39 + i * 5.62, -19.2, 0, 5.5, 8, 2 + (i % 2), null, false, 'city', true)
  }
  yield
  enclosure(-20.75, -6.7, -7.02, -6.7, 1.62)
  enclosure(-49.98, -3.96, -47, -3.96, 2.29)
  enclosure(-44.62, -3.96, -42.4, -3.96, 2.29)
  for (const X of [-20.97, -7.22]) {
    plants.hedge(X, -11, X, -17, 1.71)
  }
  yield
  plants.garden(-12, -14.5, 6.6, 6.3)
  yield
  plants.hedge(-19, -7.4, -8, -7.4, 1.72)
  for (let i = 0; i < 23; i++) plants.patch(-20 + r() * 12, -6.19 + r() * 0.42, 0.42, 10)
  yield
  for (const i of [0, 1]) plot(-40.08 + i * 4.53, -4, 0, 4.45, 8, 2, null, false, 'city', true)
  enclosure(-33.15, -4, -33.15, -15, 3.12)
  // The Crane estate. Ten distinct residential frontages face the yard.
  for (let i = 0; i < 10; i++) {
    const X = -33.64 + 4.694 * i
    const Z = 14.81 + 0.18 * sin(i * 3.61)
    yield
    plot(X, Z, PI, 4.622, 8.94, i === 0 || i === 1 || i === 6 || i === 9 ? 3 : 2, null, false, 'city', true)
    b.local(X, 0, Z, PI, () => {
      if (i % 3 === 0) lantern(b, 1.67, lamps)
      if (i % 3 === 1 || i === 7) ivy(b, -1.69, r, 1.6)
      if (i % 2 === 1) herbPot(b, 1.11, r, land)
      if (i % 4 === 1) herbPot(b, 1.56, r, land)
    })
    weeds(b, X + 0.51, Z - 0.4, r)
    sweepings(b, land, X, Z - 0.55, r, 18)
  }
  yield
  // South exit, further yards and a glimpse of the garden to the east.
  for (let i = 0; i < 5; i++) {
    yield
    plot(10.96, 26.9 + 6.08 * i, east, 5.93, 8, 2 + (i % 2), null, i > 1, 'city', true)
  }
  for (let i = 0; i < 5; i++) {
    yield
    plot(22.15, 29.48 + 5.08 * i, west, 4.91, 7.3, 3, null, i > 1, 'city', true)
  }
  yield
  for (let i = 0; i < 4; i++) plot(32.98 + 6.44 * i, 27.21, PI, 6.29, 9, 2, null, true, 'city', true)
  yield
  for (let i = 0; i < 10; i++)
    plot(54.35, -36 + 7.22 * i, west, 7.15, 7, 2 + (i % 2), null, true, 'city', true)
  enclosure(45, -23, 45, 26.54, 2.46)
  enclosure(39.4, -9.18, 41.48, -9.18, 3)
  enclosure(43.68, -9.18, 45, -9.18, 3)
  enclosure(21.91, 26.46, 45, 26.46, 2.16)
  // Shops crowd both sides of the through street. Leave the gate passage free.
  for (let i = -10; i < 10; i++) {
    yield
    const Z = i * 6.83 + 3.42
    plot(-68.4, Z, east, 6.77, 9.5, 2 + (i % 3 ? 1 : 0), null, Math.abs(Z) > 32, 'city')
    if (Z < -7 || Z > 41) plot(-56, Z, west, 6.76, 8.44, 2 + (i % 2 ? 1 : 0), null, Math.abs(Z) > 32, 'city')
    if (Math.abs(Z) < 32)
      b.local(-68.35, 0, Z, east, () => {
        if (i % 2) lantern(b, 2.42, lamps)
        if (i % 3 === 1 || i === -1) silks(b, -0.68, r, 1)
        if (i % 3 === 0) ivy(b, 2.86, r, 1.69)
      })
  }
  yield
  enclosure(-56, -5, -56, -6.6, 3.3)
  enclosure(-56, 37, -56, 41, 3.3)
  plot(-51, -66, 0, 18, 8, 3, null, true, 'city')
  plot(-65, 64, PI, 18, 8, 3, null, true, 'city')
  plot(16, 56, PI, 17, 8, 2, null, true, 'city')
  yield
  goods(-65.3, 13.62, 0.014, true, false)
  goods(-58.65, -16.29, west, false, true)
  goods(-65.87, -9.82, east, false, false)
  goods(19.28, 28.7, 0, true, false)
  washing(b, 10.79, 27.53, 22.17, 29.3, 5.08, r)
  // No stone markers on the churchyard grass. See Marsh, note 24.
  const ashes = [
    [-12.51, 5.91, 9.56],
    [-29.6, 8.77, 8.92],
    [-7.72, -3.52, 6.63],
    [21.74, 13.55, 9.3],
    [41.77, 10, 8.65],
  ]
  const leaves = []
  for (const [X, Z, H] of ashes) {
    yield
    tree(X, Z, H, 'ash')
    for (let i = 0; i < 8; i++) sweepings(b, land, X + (r() - 0.5) * 5, Z + (r() - 0.5) * 4, r, 28, true)
    leaves.push([X, Z, 5, 5, 12])
  }
  yield
  for (let i = 0; i < 12; i++) plants.tree(47 + r() * 4, 0, 22 - i * 4.1, 6 + r() * 7, 'elm', true)
  for (let i = 0; i < 54; i++) {
    const X = -25 + r() * 21,
      Z = -3 + r() * 8
    if (Math.abs(X + 14.5) < 4.01 && Z > 1) plants.patch(X, Z, 0.48, 9)
  }
  yield
  for (let i = 0; i < 23; i++) sweepings(b, land, -66.6 + r() * 8.7, -28 + 59 * r(), r, 21)
  for (let i = 0; i < 7; i++) sweepings(b, land, -33.1 + 1.81 * i, -3.42, r, 22, true)
  yield
  const rustle = drift(root, r, leaves)
  const well = pump(site, -18.77, 10.44)
  const laundry = new Group()
  root.add(laundry)
  const linens = new Frame(laundry)
  for (const i of [-13.95, -8.54]) {
    b.post([i, -5.8], 0, 2.49, 0.091, 0x64412a)
    block(i, -5.8, 0.134, 0.134)
  }
  washing(linens, -13.95, -5.8, -8.54, -5.8, 2.34, r)
  yield
  linens.complete()
  yield
  const upstairs = yield* lodging({ ...site, x, z })
  const [left, back, right, front] = upstairs.bounds
  const point = ([u, v]) => [x + u, z + v]
  const camera = ([u, y, v]) => [x + u, y, z + v]
  const entry = ([u, v, ...angles]) => [x + u, z + v, ...angles]
  // Solid perimeter works on both levels. The stair door changes the
  // player's floor, so this approach needs no duplicate hidden room.
  block(x - 3.125, z - 4.5, 6.25, 9)
  block(x + 3.125, z + (back - 9) / 2, 6.25, 9 + back)
  block(x + 3.125, z + 0.015, 6.25, 0.19)
  block(x + 6.19, z - 4.5, 0.23, 9)
  block(x + left - 0.08, z - 4.5, 0.18, 9)
  for (const [u, v, w, d, h] of upstairs.furniture) block(x + u, z + v, w, d, h)
  const room = {
    key: 'chamber',
    id: 'helen.chamber',
    name: 'Will’s chamber',
    x,
    z,
    a: 0,
    floor: 3.2,
    approach: [x, z + 2.09, 0, -0.13],
    view: camera(upstairs.view),
    focus: camera(upstairs.focus),
    write: upstairs.write,
    lighting: {
      width: 6.25, depth: 6.3, doorX: 1.46 - 3.125, swing: 0, windowX: 0.305,
      viewAt: ([i, j, k]) => [x + 3.125 + i, 3.2 + j, z + k],
      windows: [[0.305, 1.63, -0.45], [2.64, 1.63, -2.2, true]],
      sky: new Vector3(x + 4.87, 5.04, z - 1.4),
      solids: upstairs.furniture.map(([u,...rest]) => [u - 3.125,...rest]),
      lamps: upstairs.fixtures,
    },
    door: point(upstairs.door),
    window: point(upstairs.window),
    desk: point(upstairs.desk),
    has: (X, Z) => X > x + left && X < x + right && Z > z + back && Z < z + front,
  }
  rooms.push(room)
  const person = (kind, x, z, a, story, path) => people.push({ kind, x, z, a, story, path })
  person('woman', -20.36, 10.16, 2.31, 'pump')
  person('porter', -37.5, -2.6, 0.76, 'keys')
  person('player', -1.87, 2.09, -1.72, 'book')
  person('woman', -14.95, -4.81, 1.42, 'cloth')
  person('porter', -62.4, 10.09, 0, 'errand', { x: 0, z: 20, phase: 0.24 })
  person('woman', -60.36, -13.7, 0, 'silk', { x: 0, z: 16, phase: 3.14 })
  person('porter', -65.86, -3.53, 1.61, 'pack')
  person('player', -57.84, 28.65, -1.43, 'bill')
  person('woman', -15, 8.11, 1.56, 'note', { x: 18, z: 0, phase: 1.82 })
  person('porter', 15, 19.62, 0, 'key', { x: 0, z: 8.18, phase: 3.8 })
  person('player', -40.55, 0.11, -1.54, 'player', { x: 9, z: 0, phase: 2.37 })
  const stops = {
    chamber: entry(upstairs.entry),
    desk: [room.desk[0] - 1.88, room.desk[1], Math.PI / 2, 0.08],
    yard: [-16.6, 6.54, 1.31, -0.151],
    gate: [-62.71, 0.26, 1.57, -0.21],
  }
  let last = 0
  return {
    room,
    stops,
    well,
    laundry,
    name: (p) =>
      p.x < -55 ? 'Bishopsgate' : p.z > 19 ? 'Great St Helen’s' : p.x < -32 ? 'The close' : 'St Helen’s',
    update(t, p) {
      rustle(t, p)
      well.step(Math.max(0, t - last))
      last = t
    },
  }
}
