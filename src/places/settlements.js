import { reachOpen, swimmable } from '../world/riverways.js'
import { links, byGate } from '../world/east.js'
import { countryRoad } from './country-road.js'
import { streetRows } from './commons.js'
import { passage } from './passage.js'
import { buildYard } from '../play/yard.js'
import { yardDecks } from '../play/route.js'
import { houseLight } from '../houses/light.js'
import { houseMotes } from './motes.js'
import { housePlan } from '../houses/plan.js'
import { windsor } from '../houses/windsor.js'
import { greatHelens, parishWalk } from '../helens/close.js'
import { westWalk } from '../west/walk.js'
import * as T from 'three'
import { rng } from '../motion.js'
import { Frame, stocks } from './craft.js'
import { earth, pool } from './land.js'
import { building, frontage } from './building.js'
import { streetEntries } from './entries.js'
import { streetCargo } from './street-cargo.js'
import { finishBuild } from '../world/build.js'
import { occupancy } from './thresholds.js'
import { furnishSteps, roomTypes } from './interiors.js'
import { citySkyline, parish, cross, pulpit } from './landmarks.js'
import { grove } from './grove.js'
import { cart, stall } from './goods.js'
import { sign, fires, windowLight } from './effects.js'
const { PI, sin, cos, abs, hypot, floor } = Math
const sides = [-1, 1],
  east = PI / 2,
  west = -east
export const shops = Object.fromEntries(Object.entries(roomTypes).map(([key, room]) => [key, room.name]))
Object.assign(shops, {
  chamber: 'Will’s room',
  yard: 'Churchyard',
  gate: 'Bishopsgate',
  crosby: 'Crosby Place',
  court: 'Kitchen Court',
  linen: 'Lodgings',
  theft: 'Players’ lodgings',
})
export const walks = {
  city: {
    name: 'Cheapside',
    label: 'City of London',
    start: [2.64, 13.02, -0.079, 0.051],
    shops: ['stationer', 'mercer', 'greyhound', 'paulshead'],
    north: east,
    marker: [-0.88, -11],
    subject: 'The broken Cross',
    text: 'In 1581 attackers mutilated the figures on Cheapside Cross. A damaged Virgin stayed bound in place until the repairs of 1595. This view looks west along the shops towards the broad, spireless tower of old St Paul’s.',
    url: 'https://mapoflondon.uvic.ca/edition/6.3/ELEA1.htm?name=STAN17&spelling=The+Standard+in+Cheapside',
    credit: 'Map of Early Modern London · Eleanor Cross',
  },
  edge: {
    name: 'Spital Fields',
    label: 'Outside Bishopsgate',
    start: [-1.15, 4.25, 0.63, -0.03],
    shops: ['weaver', 'bakehouse'],
    north: 0,
    marker: [13, -10],
    subject: 'The old pulpit',
    text: 'John Stow remembered the old pulpit looking west across the Spital churchyard. The mayor and aldermen sat to its south. In 1594 a new pulpit faced south. We are a year too early for that change.',
    url: 'https://mapoflondon.uvic.ca/stow_1598_BISH1.htm',
    credit: 'John Stow · A Survey of London, 1598',
  },
  village: {
    name: 'Stoke Newington',
    label: 'Middlesex',
    start: [-1.91, 4.64, 0.438, -0.075],
    shops: ['inn', 'farm'],
    north: 0,
    marker: [9, -15.53],
    subject: 'St Mary’s south porch',
    text: 'William Patten rebuilt St Mary’s in the sixteenth century. Look for the red brick, forked window tracery and south porch. The present north aisle, spire and dated stone on the porch all came later. The form of the earlier north side is uncertain.',
    url: 'https://historicengland.org.uk/listing/the-list/list-entry/1235419',
    credit: 'Historic England · The old church, entry 1235419',
  },
  hamlet: {
    name: 'Shacklewell',
    label: 'Middlesex',
    start: [-2.47, 7, 0.311, 0.05],
    shops: ['farm', 'bakehouse'],
    north: 0,
    marker: [4, 1],
    subject: 'At the water’s edge',
    text: 'A manor is recorded here by the turn of the sixteenth century. Later plans suggest a small settlement. The pond, green, gardens and the spacing of these cottages are one possible arrangement.',
    url: 'https://consultation.hackney.gov.uk/planning/shacklewell-green-ca/supporting_documents/Draft%20Shacklewell%20Green%20Conservation%20Area%20Appraisal.pdf#page=14',
    credit: 'Hackney · Shacklewell Green appraisal, p. 14',
  },
  helen: parishWalk,
  windsor: {
    name: 'Windsor Castle',
    label: 'Berkshire',
    start: [14, 19, 0.42, 0.06],
    shops: ['court', 'linen'],
    marker: [14, 19],
    subject: 'Elizabeth’s gallery',
    text: 'The windows looked north across the valley. The carved chimneypiece bears the date 1583. The passage from Kitchen Court to these lodgings has been shortened and its doors imagined. The servants and their errands are fictional.',
    url: 'https://historicengland.org.uk/listing/the-list/list-entry/1006996',
    credit: 'Historic England · Windsor Castle',
  },
  magpie: {
    name: 'The Magpie',
    label: 'London',
    start: [0, 12, 0, 0.085],
    shops: ['theft'],
    marker: [0, -14],
  },
}
// Streets are planned in metres. Separate random streams keep a new detail
// on one facade from changing the fields or the street plan.
export function settlement(id, seed) {
  return finishBuild(prepareSettlement(id, seed))
}

// The same builders serve a direct visit and a district approached on
// foot. A walking approach can yield between plots and batches.
export function* prepareSettlement(id, seed, cleanup = {}) {
  const gates = links(id)
  const recipe = walks[id],
    root = new T.Group()
  cleanup.attach?.(root)
  const district = id === 'hamlet' ? 'village' : id
  const urban = id === 'city',
    r = rng(seed ^ 35127),
    detail = rng(seed ^ 48756)
  const b = new Frame(root),
    horizon = new Frame(root),
    land = earth(root, district, seed),
    plants = grove(root, seed + 518)
  const rooms = [],
    blocks = [],
    chimneys = [],
    lamps = [],
    people = [],
    plots = []
  const entries = streetEntries(root, blocks, id, seed, rooms)
  let stream,
    yard,
    close,
    number = 0,
    water = null
  const pick = (a) => a[floor(r() * a.length)]
  // Follow each side of the country road to its last detailed frontage.
  // The houses along the horizon remain beyond the end of the walk.
  const ends = []
  function block(x, z, w, d, high = true, bottom) {
    blocks.push({ x: x - w / 2, z: z - d / 2, X: x + w / 2, Z: z + d / 2, high, bottom })
  }
  function plot(...args) {
    for (const _ of plotSteps(...args)) { /* direct visit */ }
  }
  function* plotSteps(
    x,
    z,
    a,
    width,
    depth,
    levels,
    room = null,
    far = false,
    style = district,
    residential = false,
    site = {},
  ) {
    const c = cos(a),
      s = sin(a),
      u = abs(c),
      v = abs(s)
    const baseY = site.y ?? 0
    const transform = ([i, j, k]) => [x + c * i + s * k, baseY + j, z - s * i + c * k]
    function localBlock(i, k, w, d, high = true) {
      const bottom = high === 'lintel' ? baseY + 2.22 : undefined
      block(x + c * i + s * k, z - s * i + c * k, w * u + d * v, d * u + w * v, high, bottom)
    }
    // A shop has its own bounds, so its books and furnishings can
    // leave the view independently of the street or the other shops.
    const parent = site.parent ?? root
    const frame = site.parent ? new Frame(parent) : far ? horizon : b
    const interior = room && new Frame(parent)
    const solids = [], fixtures = []
    const design = {
      rearStack: roomTypes[room]?.hearth,
      objectsRoot: root,
      parts: blocks,
      lamps: fixtures,
      district: style,
      seed: site.seed ?? ((seed * 71 + ++number * 3673) | 0),
      quality: far ? 'far' : 'near',
      width,
      depth,
      levels,
      room,
      trade: residential ? 'house' : room || ['bakehouse', 'weaver', 'mercer', ''][floor(detail() * 4)],
      material: (k, m) => (interior || frame).material(k, m),
      block: (i, k, w, d, high = false) => {
        solids.push([i, k, w, d, high])
        localBlock(i, k, w, d, high)
      },
      lamp(i, j, k, power, kind) {
        const pos = transform([i, j, k])
        lamps.push([pos, power])
        if (room) fixtures.push({ pos: new T.Vector3(...pos), power, kind, street: lamps.at(-1) })
      },
    }
    // Omit only distant scenery that used to stand across the road.
    // Consume its design seed above to preserve existing house identities.
    if (far && id === 'helen' && x < -46 && abs(z) > 34) return
    const front = x - (s * depth) / 2,
      side = z - (c * depth) / 2
    plots.push([front, side, width, depth, levels])
    if (!far) land.plot(front, side, width, depth, a)
    if (id === 'city' && style === 'city' && !room && x < 0 && z > -11 && z < 24) design.trade = 'goldsmith'
    if (!room && !far) {
      if ((id === 'edge' || id === 'village') && v && abs(x) < 12 && abs(z) + width / 2 > 36)
        ends.push({ x, z: z + Math.sign(z) * width / 2 })
      design.trade = occupancy(design)
      design.entry = frontage(design)
      entries.register({ x, z, a, y: baseY, width, depth, district: style, seed: design.seed,
        trade: design.trade, ...design.entry })
    }
    yield* frame.localSteps(x, baseY, z, a, function* () {
      const { chimney, leadwork } = building(frame, design)
      if (chimney && !far && (room || detail() < 0.38)) chimneys.push(transform(chimney))
      if (!far && !residential && (room || (style === 'city' && detail() < 0.68))) {
        const device = roomTypes[room]?.device ?? (design.trade === 'goldsmith' ? 7 : 2 + floor(detail() * 6))
        if (room || design.trade !== 'house') sign(frame, -width * 0.301, roomTypes[design.trade]?.device ?? device)
      }
      if (!room) {
        if (far) localBlock(0, -depth / 2 + 0.18, width, depth + 0.49)
        return
      }
      for (const m of sides) {
        localBlock(m * (width / 4 + 0.43), -0.006, width / 2 - 0.86, 0.25)
        localBlock(m * (width / 2 - 0.063), -depth / 2, 0.19, depth)
      }
      localBlock(0, 0.016, width, 0.2, 'lintel')
      localBlock(0, -depth + 0.05, width, 0.21)
      yield
      // Even when the street is one mesh, the furniture keeps its own
      // bounds and dry materials. Only the facade catches the rain.
      interior.frame.copy(frame.frame)
      interior.boards = []
      const record = yield* furnishSteps(interior, design)
      windowLight(
        parent,
        { ...design, leadwork },
        transform,
        solids,
        (district === 'city' ? s < 0 : c > 0 || s < 0) ? 0.98 : 0.37,
      )
      const [dx, , dz] = transform([0, 0, 2.8])
      rooms.push({
        ...record,
        id: id + '.' + room,
        key: room,
        name: shops[room],
        baseY,
        transform,
        x,
        z,
        a,
        // The width of its front and how far back it runs, for the map.
        plot: [width, depth],
        lighting: {
          viewAt: transform, width, depth, doorX: 0, swing: 1, windowX: 0,
          windows: [[-width * .305, 1.58, -.62], [width * .305, 1.58, -.62]],
          sky: new T.Vector3(...transform([0, 1.86, -.54])),
          solids, lamps: fixtures,
        },
        approach: [dx, dz, -a, 0.069],
        view: transform(record.view),
        focus: transform(record.focus),
        has: (X, Z) => {
          const i = (X - x) * c - (Z - z) * s,
            k = (Z - z) * c + (X - x) * s
          return abs(i) < width / 2 && k < -0.045 && k > -depth
        },
      })
    })
    if (site.parent) frame.complete()
    if (room) {
      yield
      interior.complete()
    }
    if (!far && !urban && id !== 'helen' && id !== 'magpie')
      land.way(
        [
          [x, z],
          [x + s * 3.8, z + c * 3.8],
        ],
        room ? 1.82 : 1.25,
        0.13,
      )
  }
  function hedge(x, z, X, Z, h = 1.28) {
    plants.hedge(x, z, X, Z, h)
    block((X + x) / 2, (Z + z) / 2, abs(X - x) + 0.36, abs(Z - z) + 0.36, h > 1.3)
    land.spot((X + x) / 2, (Z + z) / 2, abs(X - x) + 1.4, abs(Z - z) + 1.4, 0.65)
  }
  function garden(x, z, w, d) {
    plants.garden(x, z, w, d)
    block(x, z, w + 0.13, d + 0.13, false)
  }
  function tree(x, z, h, type) {
    plants.tree(x, 0, z, h, type)
    block(x, z, h * 0.064, h * 0.064)
    land.spot(x, z, h * 0.35, h * 0.29, 0.8)
    plants.patch(x, z, h * 0.175, 38)
  }
  function enclosure(x, z, X, Z, h = 1.18) {
    const n = Math.ceil(hypot(X - x, Z - z) / 3.65)
    b.along([x, z], [X, Z], 0, (length) => {
      b.box(0, h * 0.5, 0, length, h, 0.31, 0xe7cfb8, null, 'brick')
      for (const side of sides) {
        b.wall(
          [(-side * length) / 2, 0.158 * side],
          [(side * length) / 2, 0.158 * side],
          0,
          h,
          0xffeae1,
          'brick',
          [0.56, 0.56, 0.86, 0.86],
        )
      }
    })
    b.bar([x, z], [X, Z], h, 0.105, 0.422, 0xe1c7aa, 'stone')
    for (let i = 0; i <= n; i++) {
      const p = [x + ((X - x) * i) / n, z + ((Z - z) * i) / n]
      b.post(p, 0, h + 0.093, 0.465, 0xeecab5, 'brick')
      b.post(p, h + 0.087, h + 0.215, 0.54, 0xf1d6b3, 'stone')
    }
    block((x + X) / 2, (z + Z) / 2, abs(X - x) + 0.444, abs(Z - z) + 0.444, h >= 1.4)
  }
  const booths = new T.Group(),
    temporary = new Frame(booths)
  if (urban) root.add(booths)
  function goods(x, z, a, wagon, produce = true) {
    const w = wagon ? 1.72 : 3.17,
      d = wagon ? 3.25 : 1.52
    const frame = urban && !wagon ? temporary : b
    frame.local(x, 0, z, a, () => (wagon ? cart : stall)(frame, seed + floor(x * 136), produce))
    const X = abs(cos(a)) * w + abs(sin(a)) * d,
      Z = abs(cos(a)) * d + abs(sin(a)) * w
    block(x, z, X, Z, !wagon || produce)
    if (frame === temporary) blocks.at(-1).booth = true
    land.spot(x, z, X, Z, 1)
  }
  function* city() {
    yield
    citySkyline(horizon)
    land.way(
      [
        [0, 86],
        [0, 38],
        [0.07, 10],
        [-0.37, -10],
        [0, -49],
      ],
      16,
      0.89,
    )
    for (const m of sides) {
      land.way(
        [
          [m * 4.55, 79],
          [m * 3.4, 5],
          [m * 3.68, -39],
          [m * 4, -48],
        ],
        3.3,
        0.49,
        true,
      )
    }
    yield
    stream = yield* westWalk({ cleanup, root, block, register: entries.register, land, plots, seed, chimneys, plot: plotSteps, tree, plants, blocks, lamps })
    cross(b, -0.88, -11)
    block(-0.88, -11, 4.26, 4.26)
    land.spot(-0.88, -11, 4.94, 4.65, 0.99)
    yield
    goods(-5.48, -3.28, east, false)
    goods(5.67, -12.15, west, false, false)
    yield
    goods(5.42, 9.44, -0.092, true, false)
    goods(-5.3, -22.37, 0.1, true, false)
    yield
    goods(5.77, 21.3, west, false)
    goods(-5.35, 16.52, east, false, false)
    yield
    goods(5.65, -35.34, west, false, false)
    goods(-5.5, -28.34, -0.12, true, true)
    temporary.complete()
    // Market-day pedestrians are assigned by cheap/street.js.
  }
  function* edge() {
    land.way(
      [
        [1, 80],
        [0.5, 28],
        [0, 4],
        [-1.2, -19],
        [-2.5, -76],
      ],
      7.82,
      0.344,
      true,
    )
    land.way(
      [
        [2, -8],
        [11, -9],
        [13, -10],
      ],
      2.87,
      0.16,
    )
    yield
    plot(-5.75, 3, east, 7.64, 7.9, 2, 'weaver')
    yield
    plot(6.51, 9.56, west, 7.64, 8.1, 2, 'bakehouse')
    for (const m of sides) {
      let z = m < 0 ? 7 : 13.6
      while (z < 62) {
        yield
        const w = 4.45 + 2.9 * r()
        plot(
          m * ((z > 35.5 ? 7.16 : 5.8) + 1.46 * r()),
          z + 0.63 + w / 2,
          -m * east,
          w,
          (z > 35.5 ? 6.45 : 8.4) + 3 * r(),
          2 + (r() < 0.31 ? 1 : 0),
          null,
          z > 35.5,
        )
        z += w + 0.69
      }
      for (let i = 0; i < 7; i++) {
        yield
        plot(m * (26 + r() * 2), 9 + i * 7.53, -m * east, 5 + r() * 2, 8.9, 1 + floor(r() * 2), null, i > 3)
      }
    }
    yield
    plot(-6.91 - r() * 0.92, -5.08, east, 6.21 + r() * 0.94, 9.45, 2)
    yield
    plot(-7.76 - r(), -14.9 + r(), east, 5.96 + r() * 1.52, 9.35, 1)
    yield
    plot(15.31, 0.24, PI, 9.66, 4.93, 2)
    yield
    pulpit(b, 13, -10)
    block(13, -10, 4.1, 4.1)
    land.spot(13, -10, 3.76, 3.5, 0.9)
    enclosure(5.24, -6.58, 5.24, 0.2)
    enclosure(5.24, -10.55, 5.24, -22.5)
    enclosure(5.24, -22.5, 25, -22.5)
    enclosure(25, -22.5, 25, 0.2)
    enclosure(5.24, 0.2, 10.45, 0.2)
    enclosure(20.18, 0.2, 25, 0.2)
    yield
    tree(20, -6, 9, 'elm')
    yield
    tree(21, -17.35, 11, 'ash')
    yield
    tree(9, -18.2, 7, 'hawthorn')
    yield
    tree(5.3, 3.04, 7.29, 'elm')
    yield
    tree(-8.66, -21.58, 9.66, 'elm')
    for (let j = 0; j < 4; j++) {
      yield
      garden(-11 - j * 6.8, -29, 5.65, 10.36)
      yield
      if (j < 3) garden(30.89, -19 + 8 * j, 7.1, 6.78)
      yield
      tree(-21.44, -18 + j * 7.1, 6.4, 'apple')
    }
    yield
    hedge(5.3, -24.6, 32, -24.6)
    for (const x of [10, 19, 28]) {
      yield
      garden(x, -31.4, 7.18, 9.27)
    }
    yield
    hedge(-6.68, -24.1, -6.68, -42)
    yield
    hedge(-34.66, -20.5, -15.6, -20.5)
    yield
    goods(4, -3, 0, true, false)
    people.push(...streetRows(id, detail))
    for (let j = 0; j < 9; j++) plot(-9 - r() * 3, -40 - j * 7, east, 4.6 + r() * 1.75, 6, 2, null, true)
  }
  function* village() {
    land.way(
      [
        [1.03, 84],
        [-0.47, 24],
        [0, 3],
        [-1, -13],
        [-2, -34],
        [0.18, -82],
      ],
      5.8,
      0.126,
      true,
    )
    land.way(
      [
        [-2, -6],
        [-17, -8],
        [-46, -6],
      ],
      3.68,
      0.04,
      true,
    )
    land.way(
      [
        [1, -15.45],
        [12, -15.45],
      ],
      2.45,
      0.21,
    )
    yield
    plot(-6.79, 1, east, 8.23, 8, 2, 'inn')
    yield
    plot(8.46, 10.28, west, 7.52, 8.49, 2, 'farm')
    yield
    parish(b, 18, -12)
    yield
    block(17, -12, 10.65, 18.33)
    block(18, -22.2, 5, 4.77)
    block(10.65, -15.5, 3.53, 3.64)
    block(13.59, -1.34, 4.39, 3.29)
    enclosure(5.21, 1.2, 5.21, -13.95, 0.92)
    enclosure(5.21, -17, 5.21, -27.21, 0.92)
    enclosure(5.21, -27.21, 26, -27.21, 0.92)
    enclosure(26, -27.21, 26, 1.2, 0.92)
    enclosure(26, 1.2, 5.21, 1.2, 0.92)
    tree(8.36, -3.12, 5.83, 'apple')
    tree(8.49, -23.86, 9.6, 'ash')
    tree(21.65, -0.51, 9, 'elm')
    tree(7.06, 4, 8.4, 'elm')
    tree(-5.17, 8.5, 9.2, 'ash')
    tree(-10, -10.91, 8, 'elm')
    yield
    garden(12.82, 19.24, 9.52, 6.57)
    hedge(4.97, 15.58, 4.97, 25.18)
    hedge(-5.45, 10.41, -5.45, 20)
    goods(-4.32, -2.74, 0.18, true, false)
    people.push(...streetRows(id, detail))
    for (const m of sides) {
      let z = m === 1 ? 25 : 21
      for (let i = 0; i < 5; i++) {
        yield
        plot(m * (6.61 + 2 * r()), z + 3, -m * east, 5 + 2.61 * r(), 9.15, pick([1, 2]), null, z > 36)
        z += 9 + 4 * r()
      }
    }
    for (let i = 0; i < 5; i++) {
      yield
      plot(-8.97 - 1.56 * r(), -16 - 9.7 * i, east, 5.5 + 2 * r(), 9.26, pick([1, 2]), null, i > 2)
    }
    yield
    plot(6.99, -35, west, 8.1, 9.1, 2)
    garden(-23, 1.77, 9.4, 8.9)
    hedge(-17.46, 10, -17.46, -3)
  }
  function* hamlet() {
    land.way(
      [
        [1, 78],
        [1.26, 22],
        [0, 7],
        [-2.5, -5],
        [-2.01, -14],
        [4, -26],
        [5.4, -39],
        [5.4, -74],
      ],
      4.22,
      0,
      true,
    )
    land.way(
      [
        [-2, -13],
        [12, -14],
        [25, -11],
        [45, -13],
      ],
      2.78,
      0,
      true,
    )
    land.way(
      [
        [1, 5],
        [12, 4],
        [23, 8],
        [36, 7],
      ],
      2.65,
      0.02,
    )
    yield
    water = pool(root, b, 6.8, -5.4, 6.29, 6.84, seed)
    for (let j = -6; j <= 6; j++) block(6.8, -5.4 + j, 12.2 * Math.sqrt(1 - (j * j) / 46.7), 1.035, false)
    tree(12.3, -1.1, 8.52, 'willow')
    tree(1.31, -9.37, 6.7, 'willow')
    tree(-6.12, 7.09, 8.9, 'elm')
    tree(16.42, -5.68, 8.2, 'ash')
    tree(20.21, 10.7, 10.7, 'oak')
    yield
    plot(-8.42, 1.31, east, 7.73, 7.66, 1, 'farm')
    yield
    plot(10.93, -17.18, 0, 7.72, 7.73, 2, 'bakehouse')
    yield
    plot(18.82 + r() * 1.8, 0.29 - r() * 0.73, west, 5.44 + 2.1 * r(), 9.1, 1)
    plot(-9.9 - r() * 1.9, -13.8 + r() * 0.45, east, 5.27 + r() * 2.9, 7.51 + r() * 1.24, pick([1, 2]))
    plot(9.55 + r() * 2, 13.95 + 1.58 * r(), PI, 6.97 + 1.25 * r(), 6.41, 1)
    yield
    plot(14.7, -34.6, 0, 11.44, 8.47, 2, null, false, 'edge')
    yield
    garden(-13, 10.7, 9.84, 6.59)
    yield
    garden(22, -18.64, 9.48, 8.35)
    hedge(-6.73, 9.33, -6.73, 24)
    hedge(-7, -5, -7, -8.91)
    yield
    hedge(-6, -17.37, -6, -31)
    hedge(16.5, -15.6, 16.5, -27.36)
    yield
    hedge(3.28, 18.21, 3.28, 31.32)
    hedge(14.23, 11.15, 37, 11.15)
    yield
    for (let i = 0; i < 12; i++)
      tree(-12 - floor(i / 4) * 4.63 + r(), -18.94 - (i % 4) * 4.72 + r(), 3.89 + 1.37 * r(), 'apple')
    for (let j = 0; j < 6; j++) {
      yield
      plot(7.54 + 8.6 * j, 23.75 + 6 * r(), PI, 4.91 + 2.28 * r(), 8.5, 1, null, j > 3)
    }
    for (let j = 0; j < 4; j++) {
      yield
      plot(-12 - j * 9.71, 20.61 + 7 * r(), PI, 4.81 + 2.51 * r(), 8.5, pick([1, 2]), null, j > 2)
    }
    goods(-5.84, -3.44, -0.21, true, true)
    people.push(...streetRows(id, detail))
  }
  function rails(x, z, X, Z) {
    const total = hypot(X - x, Z - z),
      n = Math.ceil(total / 2.1)
    let last = [x, z]
    for (let j = 0; j <= n; j++) {
      const f = j / n,
        p = [x + f * (X - x), z + f * (Z - z)]
      b.post(p, 0, 1.13 + detail() * 0.131, 0.12, 0x87603e)
      if (j > 0) for (const y of [0.436, 0.931]) b.bar(last, p, y, 0.13, 0.075, 0x8f6945)
      last = p
    }
    block((X + x) / 2, (Z + z) / 2, abs(X - x) + 0.15, abs(Z - z) + 0.15, false)
  }
  function rick(x, z, h) {
    const w = h * 0.51
    b.cyl(x, h * 0.286, z, w, w * 0.87, h * 0.574, 0xffe4a1, 12, null, 'straw')
    b.cyl(x, h * 0.76, z, 0.11, w * 1.14, h * 0.49, 0xf2d895, 12, null, 'straw')
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6
      b.beam([x, h, z], [x + w * 1.13 * cos(a), h * 0.522, z + w * 1.13 * sin(a)], 0.031, 0.032, 0x9e743e)
    }
    b.post([x, z], h - 0.15, h + 0.23, 0.061, 0x76471e)
    land.spot(x, z, 2.2 * w, 2.2 * w, 0.86)
    block(x, z, w * 1.97, w * 1.97)
  }
  // Keep the country lanes clear of the old horizon tree lines.
  const onRoad = (x,z) => gates.some(g => g.rural && abs(g.across(x,z)) < 6 && abs(g.forward(x,z)) < 26)
  function* fringe() {
    if (id === 'hamlet') {
      rails(-8.44, -3.32, -15.48, -3.32)
      rails(-7.97, -8.81, -17.17, -8.81)
      rails(17.48, -10.31, 26.17, -10.31)
      rick(-10.66, -6.43, 2.82)
      rick(-13.61, -6.64, 2.13)
      rick(23.82, -7.69, 3.22)
      for (let j = 0; j < 4; j++) tree(-5 - j * 3, -35 - r() * 3, 6 + r() * 5, pick(['ash', 'oak', 'poplar']))
    }
    if (id === 'village') {
      rails(-5.21, 10.22, -12.62, 10.22)
      rails(-6.41, -11.57, -6.41, -22.18)
      rick(-10.36, 13.31, 3.76)
      rick(-14.16, 12.91, 2.97)
    }
    if (id === 'edge') {
      rails(-14.81, -22.77, -27.68, -22.77)
      rick(21.09, -40.96, 3.48)
      rick(24.76, -41.14, 3.04)
      plants.hedge(-35, -40, -9, -40, 1.19)
    }
    // Break up the distant horizon with lines of trees along field boundaries.
    for (const side of sides) {
      for (let j = 0; j < 3; j++) {
        const z = side * (43 + j * 11 + r() * 4),
          x = side * (2 + r() * 5)
        if (id === 'edge' && side > 0) continue
        yield
        for (let k = 0; k < 14; k++) {
          const X = x + 3.53 * k * side,
            Z = z + sin(k * 0.5)
          if (onRoad(X,Z)) continue
          plants.tree(X, 0, Z, 3.42 + 5.81 * r(), pick(['hawthorn', 'ash', 'oak', 'elm']), true)
        }
      }
    }
    for (let j = 0; j < 151; j++) {
      if (j % 10 === 0) yield
      const a = r() * PI * 2,
        v = 41 + r() * 66
      const x = v * sin(a),
        z = v * cos(a)
      if (abs(x) < 6.75 || onRoad(x,z) || (id === 'edge' && z > 0 && abs(x) < 34)) continue
      plants.tree(x, 0, z, 5 + r() * 10, pick(['elm', 'oak', 'ash', 'poplar']), true)
    }
    for (let j = 0; j < 67; j++) {
      if (j % 16 === 0) yield
      const x = r() * 65 - 32.5,
        z = r() * 69 - 34
      if (abs(x) < 6.56 || plots.some(([X, Z, w, d]) => hypot(X - x, Z - z) < Math.max(w, d) * 0.89)) continue
      if (
        (id === 'hamlet' && hypot(x - 6.8, z + 5.4) < 9) ||
        (id === 'village' && x > 5 && x < 26 && z < 1 && z > -27)
      )
        continue
      plants.patch(x, z, 2.33 + r() * 1.66, 37)
    }
    for (let j = 0; j < 119; j++) {
      if (j % 24 === 0) yield
      const x = pick(sides) * (id === 'hamlet' ? 3.27 : 4.15) + r() * 1.27,
        z = r() * 66 - 33
      if ((id === 'hamlet' && x > 0 && z < 2 && z > -12) || rooms.some((q) => abs(q.z - z) < 1.5)) continue
      plants.patch(x, z, 0.93, 12)
    }
    for (let j = 0; j < 570; j++) {
      if (j % 60 === 0) yield
      const x = pick(sides) * (2.75 + r() * 18),
        z = r() * 60 - 30
      if (plots.some(([X, Z, w, d]) => abs(X - x) < d / 2 + 0.3 && abs(Z - z) < w / 2 + 0.3)) continue
      if (
        (id === 'edge' && abs(x) < 4.5) ||
        (id === 'hamlet' && hypot(x - 6.8, z + 5.4) < 6.46) ||
        (id === 'village' && x > 10 && x < 23 && z < -2 && z > -24)
      )
        continue
      plants.patch(x, z, 0.52 + r() * 0.98, 6)
    }
    for (const m of sides)
      for (let j = 0; j < 4; j++) {
        const x = m * (41 + r() * 17),
          z = -41 + j * 22
        yield
        plants.hedge(x, z, x, z + 19, 1.41 + r() * 0.51)
      }
  }
  const house = id === 'helen' || id === 'windsor' ? housePlan() : null
  if (id === 'helen')
    close = yield* greatHelens({
      root,
      b,
      horizon,
      house,
      seed,
      blocks,
      block,
      land,
      plot,
      tree,
      plants,
      lamps,
      chimneys,
      people,
      rooms,
      enclosure,
      goods,
    })
  else if (id === 'windsor') windsor({ root, b, land, house, lamps, chimneys, tree, blocks, block, plants, seed })
  else if (id === 'magpie') {
    yard = buildYard({ root, b, land, block, lamps, plot, tree })
    for (const { x, z, w, d, top } of yardDecks)
      blocks.push({ x: x - w / 2, X: x + w / 2, z: z - d / 2, Z: z + d / 2, top, high: true })
  } else if (urban || id === 'edge') yield* (urban ? city() : edge())
  else yield* ({ village, hamlet })[id]()
  yield
  for (const g of gates) {
    const join = g.rural ? countryRoad : passage
    join({root,block,lamps},g)
    yield
  }
  if (!urban) {
    if (!house && !yard) yield* fringe()
    yield
    yield* plants.finishSteps()
    yield
  }
  // Gravel, bruised leaves and straw gather where foot traffic is lighter.
  const litter = rng(seed + 734)
  for (let i = 0; i < (house || yard ? 0 : urban ? 6740 : 1930); i++) {
    if (i % 1100 === 0) yield
    const span = urban ? 7.82 : id === 'edge' ? 4.74 : 3.8
    const yard = urban && i >= 3820
    const x = yard ? -17 + 44 * litter() : (i >= 1930 ? 11 : span) * litter() ** 0.58 * (i % 2 ? -1 : 1),
      z = yard ? -76 - 74 * litter() : i >= 1930 ? -30 - 46 * litter() : (litter() - 0.5) * 61
    if (id === 'hamlet' && hypot(x - 6.8, z + 5.4) < 7) continue
    const rot = litter() * 6.28,
      len = litter() ** 2
    const size = 0.013 + len * 0.058
    if (i % 3 === 0 || (yard && i % 4 === 0)) {
      b.local(x, -0.006, z, rot, () => {
        const leaf = i % 4 === 0 || (i >= 1930 && i % 7 === 1)
        const w = leaf ? 0.52 : 0.045
        b.face(
          [-size, 0, -size * w],
          [size, 0.005, -size * w * 0.47],
          [size, 0.006, size * w * 0.56],
          [-size, 0.008, size * w],
          i % 2 ? 0x9b5726 : 0xc78d3f,
          leaf ? 'scatter' : 'base',
          leaf ? [0, 0] : undefined,
        )
      })
    } else if (i % (i >= 1930 ? 23 : 7) === 0) {
      b.ball(
        x,
        -0.012,
        z,
        size * 1.23,
        0.012 + size * 0.42,
        size * 0.85,
        [0x87674a, 0x947752, 0x806652, 0x563c29][i % 4],
        [0, rot, 0],
        4,
      )
    } else {
      land.spot(x, z, 0.05 + len * 0.11, 0.03 + len * 0.14, 0.26 + len * 0.44)
    }
  }
  yield
  entries.finish()
  yield
  horizon.complete({}, false)
  yield
  b.complete()
  yield
  land.finish()
  yield
  if (house) {
    house.light = yield* houseLight(house, lamps, id === 'windsor')
    root.add(houseMotes(house.light))
  }
  const light = fires(root, chimneys, lamps)
  // From the river and from Bankside only the south of the City can be
  // seen. Whatever stands wholly north of the cathedral's south side is not
  // drawn while Will is out there. Streets and landmarks that come and go
  // by distance look after themselves.
  let unseen = null
  function fromRiver(on) {
    if (on === !!unseen) return
    if (on) {
      unseen = []
      const box = new T.Box3()
      for (const child of root.children) {
        if (!child.visible) continue
        box.setFromObject(child)
        if (!box.isEmpty() && box.min.x > -45) {
          child.visible = false
          unseen.push(child)
        }
      }
    } else {
      for (const child of unseen) child.visible = true
      unseen = null
    }
  }
  function dispose() {
    for (const room of rooms) room.lighting?.field?.map.dispose()
    house?.light.map.dispose()
    close?.writer?.dispose()
    stream?.dispose?.()
    const shared = new Set(Object.values(stocks()))
    for (const m of [...shared]) if (m.map) shared.add(m.map)
    const dispose = new Set()
    root.traverse((o) => {
      if (o.geometry && !o.isSprite) dispose.add(o.geometry)
      if (o.isInstancedMesh) dispose.add(o)
      if (house && o.skeleton) dispose.add(o.skeleton)
      if (o.userData.surface) dispose.add(o.userData.surface)
      for (const m of [o.customDepthMaterial, o.material])
        if (m && !shared.has(m)) {
          dispose.add(m)
          if (m.map && !m.map.userData.persistent && !shared.has(m.map)) dispose.add(m.map)
        }
    })
    root.removeFromParent()
    for (const item of dispose) item.dispose()
  }
  return {
    id,
    root,
    recipe,
    gates,
    seam: land.seam,
    entries,
    house,
    yard,
    close,
    rooms,
    water,
    blocks,
    people,
    booths,
    stock: streetCargo,
    stream,
    seed,
    light,
    dispose,
    plots,
    update: (t, p) => {
      entries.update(t, p)
      plants.update(t)
      close?.update(t, p)
      stream?.detail?.(t, p)
    },
    surface: land.surface,
    // Beyond the central rectangle, include the walk down to the river,
    // the last few yards of the country road and the rooms themselves.
    swimmable: urban ? swimmable : undefined,
    open: (x, z, r) => (urban && reachOpen(x, z, r)) || stream?.open?.(x, z, r) || entries.extendsWalk(x, z) || byGate(gates,x,z,r) ||
      ends.some((p) => x * p.x >= 0 && abs(x) <= abs(p.x) && z * p.z > 0 && abs(z) <= abs(p.z)),
    fromRiver,
    roomAt: (x, z) => yard?.roomAt(x, z) || house?.roomAt(x, z) || rooms.find((q) => q.has(x, z)) || entries.roomAt(x, z),
  }
}
