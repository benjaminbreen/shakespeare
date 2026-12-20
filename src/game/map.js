// The map of the walk. Under the pointer the compass opens into a glass
// with the streets about Will drawn in it, turned the way he looks. A press
// opens the whole walk on a plate, north at the top, to drag and draw nearer.
//
// It is drawn as an engraver's copper: bright line on a dark ground, the
// houses hatched, their roofs ruled along the ridge. The houses are the
// place's own solid boxes (src/places/place.js), so the map is always the
// street as it is built, whatever the layout number. In town the ground
// Will cannot reach is ruled faintly as the rest of the city, and the
// streets and yards he can walk are left clear through it.
//
// Everything is kept in the world's numbers, x and z in metres. A view is
// { x, z, s, turn }: the point at the middle of the plate, pixels to a
// metre, and how far the world is turned on the page. With no turn x runs
// to the right and z down the page. To put a bearing b at the top of the
// page the turn is -b, so the glass, which looks the way the camera looks,
// turns by -yaw, and the plate, north up, by -north.
import { G, $, sin, cos, PI, hypot, min, max, clamp, atan2, vec } from './session.js'
import { streets, landmarks as bankMarks, bounds as southBounds } from '../bankside/plan.js'
import { bridgeZ, bridgeHalf, northRoads, landings, bay, spans, landingHalf } from '../bridge/plan.js'
import { bank } from '../places/bankside.js'
import { frame as south, width as river } from '../world/thames.js'
import { wharfEdge, axis, ways, fronts } from '../south/plan.js'
import { lanes } from '../world/east.js'
import { bounds } from '../places/place.js'
import { greyhound, cross, crossing } from '../west/walk.js'
import { farShore } from './travel.js'
import { close } from './panels.js'
import { paused } from './front.js'

const TAU = PI * 2
// A remainder that is never negative.
const mod = (a, n) => ((a % n) + n) % n
const gold = (a) => 'rgba(236,208,154,' + a + ')'
const cream = (a) => 'rgba(255,241,205,' + a + ')'
const red = '#d2593b'
const dark = 'rgba(20,15,14,'
// Metres from Will to the rim of the glass.
const reach = 54

// ---- The survey: what there is to draw in the place Will is in.

// Streets read from west to east and from north to south. An angle is the
// way the words run, as a turn from the world's x towards its z.
const EW = PI / 2
// The names of London, at the points the walk itself gives them
// (src/west/walk.js, src/south/plan.js, src/places/bankside.js).
const london = () => [
  { t: 'St Paul’s', x: crossing[0], z: crossing[1] + 41, a: EW, k: 'great' },
  { t: 'Cheapside', x: 0, z: 14, a: EW, k: 'street', run: [-7, 66] },
  { t: 'Poultry', x: 0, z: 86, a: EW, k: 'street' },
  { t: 'Cornhill', x: 0, z: 118, a: EW, k: 'street' },
  { t: 'To St Helen’s', x: 34, z: 136, k: 'lane' },
  { t: 'Paul’s Churchyard', x: 9, z: -121, a: EW, k: 'street', or: [18, 0.5] },
  { t: 'Thames', x: wharfEdge - river * 0.5, z: axis + 22, a: EW, k: 'water' },
  { t: 'Bankside', x: south.x - 3.6, z: south.z + 44, a: EW, k: 'street', run: [south.z - 110, south.z + 110] },
  { t: 'London Bridge', x: (south.x + wharfEdge)/2, z: bridgeZ, a: 0, k: 'street' },
  { t: 'Maiden Lane', x: south.x - 71, z: south.z - 12, a: EW, k: 'street' },
  { t: 'Long Southwark', x: south.x - 57, z: bridgeZ, a: 0, k: 'street' },
  { t: 'Winchester cellars', x: south.x - 35, z: south.z + 77, a: EW, k: 'door' },
  ...bankMarks.map(({ name, x, z }) => ({ t: name, x: south.x-z, z: south.z+x, k: 'place' })),
  ...streets.filter(s => ['Palace yards','Gravel Lane','Clink Street','Tooley Street'].includes(s.name)).map(s => {
    const [x,z] = s.points[0], [X,Z] = s.points.at(-1)
    return { t: s.name, x: south.x-(z+Z)/2, z: south.z+(x+X)/2, a: x===X ? 0 : EW, k: 'lane' }
  }),
  ...northRoads.map(([x,X,z,Z,t]) => ({
    x:(x+X)/2, z:(z+Z)/2, t, a: X-x > Z-z ? 0 : EW,
    k: t === 'Thames Street' ? 'street' : 'lane',
  })),
  ...landings.map(l => ({ t: l.name + (l.name.endsWith('stairs') ? '' : ' stairs'), x: wharfEdge-9, z: l.z, k: 'place' })),
  { t: 'Paul’s Cross', x: cross[0], z: cross[1], k: 'place' },
  { t: 'Cheap Cross', x: -0.85, z: -11, k: 'place' },
  { t: 'Little Conduit', x: 0, z: -46, k: 'place', under: true },
  { t: 'St Michael le Querne', x: 0, z: -60, k: 'place' },
  { t: 'Stocks Market', x: -21, z: 69.7, k: 'place' },
  { t: 'The Crow', x: south.x - 12, z: south.z - 8.5, k: 'place' },
  { t: 'South churchyard', x: -62.3, z: -101, a: EW, k: 'lane' },
  { t: 'Paul’s Chain', x: -121.5, z: axis + 5, a: EW, k: 'lane', left: true },
  { t: 'Carter Lane', x: -134, z: axis - 17, a: EW, k: 'lane' },
  { t: 'Knightrider Street', x: -164.5, z: axis + 19, a: EW, k: 'lane' },
  { t: 'Paul’s Wharf Hill', x: -200, z: axis + 5, a: EW, k: 'lane', left: true },
  { t: 'Thames Street', x: -237.5, z: axis - 21, a: EW, k: 'lane' },
  { t: 'Paul’s Wharf', x: -250.5, z: axis + 12, a: EW, k: 'lane', left: true },
  { t: 'Water stairs', x: south.x + 3.4, z: south.z + 6.5, a: EW, k: 'lane', left: true },
]

let plan = null

// A solid box, sorted by what it is on the map.
function sort(b) {
  if (b.high === 'lintel') return ''
  const w = b.X - b.x,
    d = b.Z - b.z,
    small = min(w, d),
    big = max(w, d)
  if (b.booth) return 'booth'
  if (big < 1.7) return 'post'
  if (b.high === false) return small < 0.5 ? '' : 'low'
  // A long blind wall behind a row closes the walk off from the rest of
  // the city, and is ruled as part of it.
  if (small < 2.6) return big > 30 ? 'mass' : 'wall'
  if (big <= 17) return 'house'
  // A church or a hall. A long narrow front is a row of houses built as
  // one. The long blind masses behind the rows stand for the yards and
  // backs that the walk never shows.
  if (small >= 12 && big / small <= 7) return 'great'
  return small >= 7 && big / small <= 6 ? 'row' : 'mass'
}

// The ridge of a roof along the longer side of a box, and for a great
// building the four hips that run down to its corners.
function roof(ridge, hips, b, inset) {
  const w = b.X - b.x,
    d = b.Z - b.z,
    x = (b.x + b.X) / 2,
    z = (b.z + b.Z) / 2
  const i = min(w, d) * inset
  const ends =
    w >= d
      ? [
          [b.x + i, z],
          [b.X - i, z],
        ]
      : [
          [x, b.z + i],
          [x, b.Z - i],
        ]
  ridge.moveTo(...ends[0])
  ridge.lineTo(...ends[1])
  if (!hips) return
  const corners =
    w >= d
      ? [
          [b.x, b.z, b.x, b.Z],
          [b.X, b.z, b.X, b.Z],
        ]
      : [
          [b.x, b.z, b.X, b.z],
          [b.x, b.Z, b.X, b.Z],
        ]
  ends.forEach(([ex, ez], n) => {
    const c = corners[n]
    hips.moveTo(c[0], c[1])
    hips.lineTo(ex, ez)
    hips.lineTo(c[2], c[3])
  })
}

function survey() {
  const here = G.place
  const inLondon = here.id === 'bank' || here.id === 'city'
  const city = inLondon ? (G.district?.id === 'city' ? G.district : farShore()) : null
  const key = here.id + '/' + G.seed + '/' + (inLondon ? !!city : '')
  if (plan?.key === key) return plan

  const boxes = []
  const rooms = (inLondon ? city?.rooms : G.district?.rooms) || []
  if (inLondon) {
    if (city) boxes.push(...city.blocks)
    // Bankside's boxes, from its own numbers into the world's.
    for (const b of bank.blocks)
      boxes.push({ x: south.x - b.Z, X: south.x - b.z, z: south.z + b.x, Z: south.z + b.X, high: b.high })
  } else boxes.push(...here.blocks)
  // Show the ranges from the street. The roofs conceal the interior plan.
  const ranges =
    here.id === 'helen'
      ? [[-52, 5, -36, 15], [-45, 15, -36, 32], [-36, 26, -28, 33], [-56, 27, -52, 33]]
      : here.id === 'windsor'
        ? [[-37, -4, -9, 0.5], [-9, -6, 8, 5], [1, 5, 8, 17], [8, 2, 24, 8], [24, 8, 31, 21], [8, 21, 24, 26]]
        : []
  for (const [x, z, X, Z] of ranges) boxes.push({ x, z, X, Z, high: true })
  // A shop is an open room on the walk. On the map it is a house like its neighbours.
  for (const q of rooms) {
    if (!q.plot) continue
    const [w, d] = q.plot,
      c = cos(q.a),
      s = sin(q.a),
      wide = w * Math.abs(c) + d * Math.abs(s),
      deep = d * Math.abs(c) + w * Math.abs(s),
      x = q.x - (s * d) / 2,
      z = q.z - (c * d) / 2
    boxes.push({ x: x - wide / 2, X: x + wide / 2, z: z - deep / 2, Z: z + deep / 2, high: true, shop: true })
  }

  const kinds = ['house', 'great', 'mass', 'wall', 'low', 'post', 'booth']
  let far = 1
  const paths = Object.fromEntries(kinds.map((k) => [k, new Path2D()]))
  const ridge = new Path2D(),
    spine = new Path2D(),
    hips = new Path2D()
  const edge = { x: Infinity, X: -Infinity, z: Infinity, Z: -Infinity }
  const solid = []
  for (const b of boxes) {
    const k = sort(b)
    // Inside a shop the counters and presses are not the map's business.
    if (!k || (k !== 'house' && rooms.some((q) => q.has?.((b.x + b.X) / 2, (b.z + b.Z) / 2)))) continue
    const built = k === 'house' || k === 'row' || k === 'great'
    paths[k === 'row' ? 'house' : k].rect(b.x, b.z, b.X - b.x, b.Z - b.z)
    if (k === 'house' || k === 'row') roof(ridge, null, b, 0.24)
    if (k === 'great') roof(spine, hips, b, 0.5)
    if (built) {
      edge.x = min(edge.x, b.x)
      edge.X = max(edge.X, b.X)
      edge.z = min(edge.z, b.z)
      edge.Z = max(edge.Z, b.Z)
      solid.push(b)
    }
  }
  // The middle of what is built, and how far the farthest corner lies from it.
  const mid = { x: (edge.x + edge.X) / 2, z: (edge.z + edge.Z) / 2 }
  for (const b of solid)
    for (const x of [b.x, b.X]) for (const z of [b.z, b.Z]) far = max(far, hypot(x - mid.x, z - mid.z))

  // The Thames between Paul's Wharf and Bankside's quay: both banks, and
  // the water ruled in long uneven lines as an engraver cuts it.
  let lanesSouth, crossings
  let water = null,
    waves = null,
    banks = null,
    boats = null
  if (inLondon) {
    const lo = south.x,
      hi = wharfEdge,
      a = axis - 620,
      b = axis + 620
    lanesSouth = new Path2D()
    for (const s of streets) {
      s.points.forEach(([x,z], i) => lanesSouth[i ? 'lineTo' : 'moveTo'](lo-z, south.z+x))
    }
    crossings = new Path2D()
    crossings.rect(lo, bridgeZ - bridgeHalf, river, bridgeHalf * 2)
    for (let i=1; i<spans; i++) for (const side of [-1,1]) {
      const x = lo+i*bay, z = bridgeZ + side*bridgeHalf
      crossings.moveTo(x-1,z)
      crossings.lineTo(x,z+side*4)
      crossings.lineTo(x+1,z)
    }
    for (const { z } of landings) crossings.rect(hi-6.5, z-landingHalf, 6.5, landingHalf*2)
    crossings.rect(hi-6.5,axis-1.5,6.5,3)
    for (const u of [0,29]) crossings.rect(lo,south.z+u-1.53,8,3.06)
    water = new Path2D()
    water.rect(lo, a, hi - lo, b - a)
    banks = new Path2D()
    for (const x of [lo, hi]) {
      banks.moveTo(x, a)
      banks.lineTo(x, b)
    }
    waves = new Path2D()
    const rows = 11
    for (let i = 1; i < rows; i++) {
      const x = lo + ((hi - lo) * i) / rows
      // Broken strokes of differing length, each with a slow swell.
      for (let z = a + ((i * 37) % 23); z < b; ) {
        const run = 16 + mod(i * 53 + Math.floor(z), 29)
        for (let u = 0; u <= run; u += 2) {
          const zz = z + u,
            xx = x + 0.75 * sin(zz * 0.31 + i * 1.7)
          if (u) waves.lineTo(xx, zz)
          else waves.moveTo(xx, zz)
        }
        z += run + 5 + mod(i * 17 + Math.floor(z), 13)
      }
    }
    // A few wherries on the water, as the old plans of London show them.
    boats = new Path2D()
    for (const [u, z, lean] of [
      [0.3, axis - 96, 0.5],
      [0.62, axis - 44, -0.3],
      [0.42, axis + 71, 0.2],
      [0.74, axis + 128, 0.6],
      [0.2, axis + 176, -0.5],
    ]) {
      const x = lo + (hi - lo) * u,
        c = cos(lean),
        d = sin(lean)
      // A hull seven metres long, pointed at both ends, with its thwart.
      const hull = [
        [0, -3.6],
        [0.85, -1.2],
        [0.85, 1.4],
        [0, 3.4],
        [-0.85, 1.4],
        [-0.85, -1.2],
      ]
      hull.forEach(([i, k], n) => {
        const X = x + i * c + k * d,
          Z = z - i * d + k * c
        if (n) boats.lineTo(X, Z)
        else boats.moveTo(X, Z)
      })
      boats.closePath()
      boats.moveTo(x - 0.85 * c, z + 0.85 * d)
      boats.lineTo(x + 0.85 * c, z - 0.85 * d)
    }
  }

  // The ground Will may walk, as rectangles: the City's level streets, the
  // way down the hill, Bankside's lane and stairs. The solid boxes inside
  // them are drawn over. Out of town there is no city to rule round it.
  let ground = null,
    roads = null,
    kerbs = null
  const lay = (x, X, z, Z) => ground.rect(x, z, X - x, Z - z)
  // A street that runs on past where Will can go, with its two sides ruled.
  const road = (x, X, z = -1500, Z = 1500) => {
    roads ||= new Path2D()
    kerbs ||= new Path2D()
    roads.rect(x, z, X - x, Z - z)
    for (const side of [x, X]) {
      kerbs.moveTo(side, z)
      kerbs.lineTo(side, Z)
    }
  }
  if (inLondon) {
    // Cheapside east between its rows, the three streets that cross the
    // way down to the river, and Bankside along the water.
    const past = solid.filter((b) => b.z > bounds.city[3] && b.x > -30 && b.X < 30)
    const north = min(9, ...past.filter((b) => b.x > 0).map((b) => b.x)),
      low = max(-9, ...past.filter((b) => b.X < 0).map((b) => b.X))
    road(low, north, bounds.city[3], 69)
    for (const k of ['carter', 'knight', 'thames']) road(...fronts[k])
    road(south.x - 6.9, south.x - 0.25, south.z + southBounds.west, south.z + southBounds.east)
    ground = new Path2D()
    lay(...bounds.city)
    for (const box of lanes) lay(...box)
    lay(34,42,130.55,141.45)
    for (const k in ways) lay(...ways[k])
    for (const box of northRoads) lay(...box)
    for (const [a, b, c, d] of [
      [southBounds.west, southBounds.east, 0, southBounds.south],
      [-1.53, 1.53, -8, 0.25],
      [27.47, 30.53, -8, 0.25],
    ])
      lay(south.x - d, south.x - c, south.z + a, south.z + b)
  } else if (here.id === 'magpie') {
    ground = new Path2D()
    lay(...bounds.magpie)
  } else if (here.id === 'helen') {
    // Bishopsgate Street runs on between its two rows.
    road(-68, -56.4)
    ground = new Path2D()
    lay(...bounds.helen)
    lay(-67.45,-56.55,-41,41)
  } else if (here.id === 'windsor') {
    ground = new Path2D()
    lay(...bounds.windsor)
  }

  const labels = inLondon ? london() : []
  if (here.id === 'magpie') labels.push(
    { t: 'The playwright’s desk', x: 0, z: -14, k: 'place' },
    { t: 'The green gate', x: 0, z: 15.9, k: 'place' },
  )
  if (here.id === 'helen') labels.push(
    { t: 'Crosby Place', x: -46, z: 22, k: 'place' },
    { t: 'To Cheapside', x: -62, z: 39, k: 'lane' },
    { t: 'To Spital Fields', x: -62, z: -39, k: 'lane' },
  )
  if (here.id === 'edge') labels.push(
    { t: 'To St Helen’s', x: 0, z: 39, k: 'lane' },
    { t: 'To Shacklewell', x: -1.8, z: -39, k: 'lane' },
  )
  if (here.id === 'hamlet') labels.push(
    { t: 'To Spital Fields', x: 1, z: 39, k: 'lane' },
    { t: 'To Stoke Newington', x: 5.4, z: -39, k: 'lane' },
  )
  if (here.id === 'village') labels.push({ t: 'To Shacklewell', x: 0, z: 39, k: 'lane' })
  if (here.id === 'windsor')
    labels.push(
      { t: 'Kitchen Court', x: 16, z: 14, k: 'place' },
      { t: 'Long Gallery', x: -23, z: -2, k: 'great' },
    )
  // A shop's name stands on the side of its door where the house is.
  for (const q of rooms)
    if (q.name) labels.push({ t: q.name, x: q.x, z: q.z, k: 'door', hx: -sin(q.a), hz: -cos(q.a) })
  // The greater names are set first and the lesser fitted about them.
  const rank = ['great', 'street', 'water', 'place', 'door', 'lane']
  labels.sort((a, b) => rank.indexOf(a.k) - rank.indexOf(b.k))

  plan = {
    key,
    paths,
    ridge,
    spine,
    hips,
    water,
    waves, crossings, lanesSouth,
    banks,
    boats,
    ground,
    roads,
    kerbs,
    labels,
    edge,
    mid,
    far,
    north: here.north || 0,
    title: inLondon ? 'London' : here.name,
    kicker: (inLondon ? 'From Cheapside to Bankside' : here.label) + ' \u00a0·\u00a0 October 1593',
  }
  return plan
}

// ---- Drawing.

// The hatching of the houses, as small tiles. A tile is cut for the
// screen's own pixels and laid in the world's numbers, so the lines keep
// their spacing at any scale and turn with the plate.
const tiles = {}
function hatch(g, name, dpr, s) {
  const key = name + dpr
  if (!tiles[key]) {
    const [step, weight, alpha, crossed] = {
      house: [4.6, 0.6, 0.46, false],
      great: [5.2, 0.55, 0.36, true],
      mass: [6.4, 0.55, 0.2, false],
    }[name]
    const n = Math.round(step * dpr),
      c = document.createElement('canvas')
    c.width = c.height = n
    const t = c.getContext('2d')
    t.strokeStyle = gold(alpha)
    t.lineWidth = weight * dpr
    t.beginPath()
    for (const o of [-n, 0, n]) {
      t.moveTo(o, n)
      t.lineTo(o + n, 0)
      if (crossed) {
        t.moveTo(o, 0)
        t.lineTo(o + n, n)
      }
    }
    t.stroke()
    tiles[key] = g.createPattern(c, 'repeat')
  }
  tiles[key].setTransform(new DOMMatrix().scale(1 / (s * dpr)))
  return tiles[key]
}

const fonts = {
  great: (n) => n * 1.38 + 'px Fell, Georgia, serif',
  street: (n) => n + 'px Fell, Georgia, serif',
  water: (n) => 'italic ' + n * 1.9 + 'px Quill, Georgia, serif',
  lane: (n) => 'italic ' + n * 1.22 + 'px Quill, Georgia, serif',
  place: (n) => 'italic ' + n * 1.3 + 'px Quill, Georgia, serif',
  door: (n) => 'italic ' + n * 1.22 + 'px Quill, Georgia, serif',
}
const spacing = { great: 0.34, street: 0.24, water: 0.62 }

// One plate: the ground, the map, the names, Will, the errand and the rim.
// `size` is the plate across in CSS pixels. `soft` is 0 to 1, how far the
// names and marks have come up: they follow the rim as the glass opens.
function plate(g, size, dpr, v, t, opt = {}) {
  const p = survey()
  const r = size / 2,
    band = max(11.5, r * 0.072),
    rim = r - band - 1.5
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, size, size)
  g.lineJoin = g.lineCap = 'round'

  // The map itself, in the world's numbers.
  g.save()
  g.beginPath()
  g.arc(r, r, rim, 0, TAU)
  g.clip()
  g.translate(r, r)
  g.rotate(v.turn)
  g.scale(v.s, v.s)
  g.translate(-v.x, -v.z)
  const px = 1 / v.s
  const near = clamp((v.s - 1.25) / 0.9, 0, 1)
  if (p.ground) {
    // The rest of the city, ruled faintly over everything, then the
    // ground Will may walk and the river cut clear of it.
    const span = (r / v.s) * 1.05
    g.fillStyle = hatch(g, 'mass', dpr, v.s)
    g.fillRect(v.x - span, v.z - span, span * 2, span * 2)
    g.globalCompositeOperation = 'destination-out'
    if (p.roads) {
      g.fillStyle = 'rgba(0,0,0,0.8)'
      g.fill(p.roads)
      g.globalCompositeOperation = 'source-over'
      g.strokeStyle = gold(0.2)
      g.lineWidth = 0.8 * px
      g.stroke(p.kerbs)
      g.globalCompositeOperation = 'destination-out'
    }
    g.fillStyle = '#000'
    g.fill(p.ground)
    if (p.water) g.fill(p.water)
    // Whatever is built stands on clean ground and is ruled once.
    g.fill(p.paths.mass)
    g.fill(p.paths.house)
    g.fill(p.paths.great)
    g.globalCompositeOperation = 'source-over'
  }
  if (p.water) {
    g.fillStyle = 'rgba(120,150,170,0.075)'
    g.fill(p.water)
    g.strokeStyle = gold(0.3)
    g.lineWidth = 0.75 * px
    g.stroke(p.waves)
    g.strokeStyle = gold(0.9)
    g.lineWidth = 1.5 * px
    g.stroke(p.banks)
    g.fillStyle = dark + '0.9)'
    g.fill(p.boats)
    g.strokeStyle = gold(0.8)
    g.lineWidth = 0.9 * px
    g.stroke(p.boats)
    g.fillStyle = dark + '0.98)'
    g.fill(p.crossings)
    g.strokeStyle = gold(.88)
    g.stroke(p.crossings)
    g.strokeStyle = gold(.085)
    g.lineWidth = 3.45
    g.stroke(p.lanesSouth)
    g.strokeStyle = gold(.23)
    g.lineWidth = .66*px
    g.stroke(p.lanesSouth)
  }
  g.fillStyle = hatch(g, 'mass', dpr, v.s)
  g.fill(p.paths.mass)
  g.fillStyle = gold(0.13)
  g.fill(p.paths.wall)
  g.strokeStyle = gold(0.3)
  g.lineWidth = 0.6 * px
  g.stroke(p.paths.wall)

  g.fillStyle = gold(0.1)
  g.fill(p.paths.house)
  g.fillStyle = hatch(g, 'house', dpr, v.s)
  g.fill(p.paths.house)
  g.strokeStyle = gold(0.86)
  g.lineWidth = (0.7 + 0.25 * near) * px
  g.stroke(p.paths.house)
  if (near > 0) {
    g.strokeStyle = cream(0.62 * near)
    g.lineWidth = 0.8 * px
    g.stroke(p.ridge)
  }

  g.fillStyle = gold(0.16)
  g.fill(p.paths.great)
  g.fillStyle = hatch(g, 'great', dpr, v.s)
  g.fill(p.paths.great)
  g.strokeStyle = cream(0.95)
  g.lineWidth = 1.3 * px
  g.stroke(p.paths.great)
  g.strokeStyle = cream(0.8)
  g.lineWidth = 1 * px
  g.stroke(p.spine)
  g.strokeStyle = cream(0.45)
  g.lineWidth = 0.75 * px
  g.stroke(p.hips)

  g.fillStyle = gold(0.8)
  g.fill(p.paths.post)
  g.strokeStyle = gold(0.55)
  g.lineWidth = 0.7 * px
  g.stroke(p.paths.low)
  g.fillStyle = gold(0.3)
  g.fill(p.paths.booth)
  g.stroke(p.paths.booth)
  g.restore()

  // Behind it all the ground: smoked glass, a little of the street showing through.
  g.save()
  g.globalCompositeOperation = 'destination-over'
  const ground = g.createRadialGradient(r, r * 0.86, 0, r, r, r)
  ground.addColorStop(0, 'rgba(46,36,31,' + (opt.solid ? 0.97 : 0.92) + ')')
  ground.addColorStop(0.72, 'rgba(28,22,20,' + (opt.solid ? 0.98 : 0.95) + ')')
  ground.addColorStop(1, 'rgba(16,12,11,0.98)')
  g.fillStyle = ground
  g.beginPath()
  g.arc(r, r, r - 0.75, 0, TAU)
  g.fill()
  g.restore()

  // From the world to the page.
  const c = cos(v.turn),
    s = sin(v.turn)
  const at = (x, z) => {
    const dx = (x - v.x) * v.s,
      dz = (z - v.z) * v.s
    return [r + dx * c - dz * s, r + dx * s + dz * c]
  }
  const soft = opt.soft ?? 1
  const n = opt.type || 10

  // The names. Each fades as it nears the rim, and the lesser give way
  // where they would lie over a greater one, over Will or over the errand.
  const taken = []
  const clear = (x, y, w, h) => !taken.some((b) => x - w < b[2] && x + w > b[0] && y - h < b[3] && y + h > b[1])
  const take = (x, y, w, h) => taken.push([x - w, y - h, x + w, y + h])
  // Will, and the errand's star with the name beside it, are placed first.
  // `busy` is what a street's name slides along its street to clear: a
  // spot on the page and the room to leave round it.
  const busy = []
  let star = null
  const me = opt.will && at(opt.will.x, opt.will.z)
  if (me) {
    take(...me, 13, 13)
    busy.push([...me, 15])
  }
  if (opt.quest && soft > 0.05) {
    // Past the rim the star waits at the edge.
    let [x, y] = at(opt.quest.x, opt.quest.z)
    const far = hypot(x - r, y - r),
      out = far > rim - 12
    if (out) {
      x = r + ((x - r) / far) * (rim - 9)
      y = r + ((y - r) / far) * (rim - 9)
    }
    star = { x, y, out, name: out ? '' : opt.quest.name, side: 1 }
    take(x, y, 10, 10)
    if (star.name) {
      g.font = fonts.place(n)
      g.letterSpacing = '0px'
      const half = g.measureText(star.name).width / 2
      // The name stands on the side of the star away from Will.
      if (me && me[0] > x && me[0] - x < half * 2 + 30 && Math.abs(me[1] - y) < 18) star.side = -1
      const mid = x + star.side * (12 + half)
      take(mid, y, half + 3, n * 0.8)
      busy.push([mid - star.side * 6, y, half + 12])
    } else busy.push([x, y, 11])
  }
  g.save()
  g.beginPath()
  g.arc(r, r, rim, 0, TAU)
  g.clip()
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  for (const l of p.labels) {
    const minor = l.k === 'lane' || l.k === 'door',
      least = minor ? 1.6 : l.k === 'place' ? 1.45 : 0
    const [x, y] = at(l.x, l.z)
    const far = hypot(x - r, y - r)
    const show = clamp((rim - far - (minor ? 14 : 6)) / 26, 0, 1) * soft * clamp((v.s - least) / 0.3, 0, 1)
    if (show <= 0.02) continue
    const upright = l.k === 'place' || l.k === 'door'
    let a = upright ? 0 : v.turn + l.a
    a = atan2(sin(a), cos(a))
    let left = !!l.left
    if (a > PI / 2 + 0.01 || a < -PI / 2 - 0.01) {
      a += PI
      left = false
    }
    g.font = fonts[l.k](n)
    g.letterSpacing = (spacing[l.k] || 0) * n + 'px'
    const text = l.k === 'great' || l.k === 'street' ? l.t.toUpperCase() : l.t
    const wide = g.measureText(text).width / 2,
      tall = n * 0.72
    // The middle of the words on the page: above or under a mark, or
    // beginning beside the street.
    const under = l.hx === undefined ? l.under : l.hx * s + l.hz * c > 0
    const dy = upright ? (under ? 1 : -1) * (n * 0.95 + 3) : 0,
      along = left ? wide : 0,
      mx = x + cos(a) * along - sin(a) * dy,
      my = y + sin(a) * along + cos(a) * dy,
      w = Math.abs(cos(a)) * wide + Math.abs(sin(a)) * tall + 3,
      h = Math.abs(sin(a)) * wide + Math.abs(cos(a)) * tall + 2
    let room = clear(mx, my, w, h),
      sx = mx,
      sy = my
    // A name with other lines to stand on takes the first that is free.
    for (const x2 of l.or || []) {
      if (room) break
      const [ox, oy] = at(x2, l.z)
      sx = mx + ox - x
      sy = my + oy - y
      room = clear(sx, sy, w, h)
    }
    if (!room && l.run) {
      // A street's name moves along the street to stand clear of Will and
      // the errand, by the least it can within the street's length.
      const ux = cos(a),
        uy = sin(a),
        ends = l.run.map((z) => at(l.x, z)).map(([ex, ey]) => (ex - mx) * ux + (ey - my) * uy),
        lo = min(...ends) + wide,
        hi = max(...ends) - wide
      let least = Infinity
      for (const [bx, by, round] of busy) {
        const t = (bx - mx) * ux + (by - my) * uy
        for (const d of [t - wide - round - 2, t + wide + round + 2]) {
          if (d < lo || d > hi || Math.abs(d) >= least || !clear(mx + ux * d, my + uy * d, w, h)) continue
          least = Math.abs(d)
          sx = mx + ux * d
          sy = my + uy * d
          room = true
        }
      }
    }
    g.save()
    g.globalAlpha = show
    if (upright) {
      // A small mark at the spot, whether or not there is room for its name.
      g.fillStyle = cream(0.95)
      g.strokeStyle = dark + '0.9)'
      g.lineWidth = 2
      g.beginPath()
      if (l.k === 'door') {
        g.moveTo(x, y - 3.2)
        g.lineTo(x + 3.2, y)
        g.lineTo(x, y + 3.2)
        g.lineTo(x - 3.2, y)
        g.closePath()
      } else g.arc(x, y, 2.1, 0, TAU)
      g.stroke()
      g.fill()
    }
    if (room) {
      take(sx, sy, w, h)
      g.translate(sx, sy)
      g.rotate(a)
      g.lineWidth = n * 0.34
      g.strokeStyle = dark + '0.82)'
      g.strokeText(text, 0, 0)
      g.fillStyle = l.k === 'water' ? gold(0.62) : l.k === 'great' ? cream(1) : l.k === 'street' ? cream(0.9) : cream(0.84)
      g.fillText(text, 0, 0)
    }
    g.restore()
  }
  g.letterSpacing = '0px'
  g.restore()

  // The errand: a star where it leads.
  if (star) {
    const { x, y, out } = star
    const k = (out ? 4.6 : 6.4) * (1 + 0.13 * sin(t * 3.1))
    g.save()
    g.globalAlpha = soft
    g.translate(x, y)
    g.rotate(sin(t * 0.9) * 0.16)
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        d = i % 2 ? k * 0.3 : k
      g.lineTo(sin(a) * d, -cos(a) * d)
    }
    g.closePath()
    g.strokeStyle = dark + '0.9)'
    g.lineWidth = 2.4
    g.stroke()
    g.fillStyle = '#ffe9b4'
    g.fill()
    if (star.name) {
      g.font = fonts.place(n)
      g.textAlign = star.side > 0 ? 'left' : 'right'
      g.textBaseline = 'middle'
      g.lineWidth = n * 0.34
      g.rotate(-sin(t * 0.9) * 0.16)
      g.strokeText(star.name, star.side * 12, 0)
      g.fillText(star.name, star.side * 12, 0)
    }
    g.restore()
  }

  // Will: a dart the way he looks, in the one red of the compass.
  if (opt.will) {
    const [x, y] = at(opt.will.x, opt.will.z)
    if (hypot(x - r, y - r) < rim - 4) {
      const beat = (t * 0.55) % 1
      g.save()
      g.translate(x, y)
      g.strokeStyle = gold(0.55 * (1 - beat) * soft)
      g.lineWidth = 1
      g.beginPath()
      g.arc(0, 0, 7 + beat * 13, 0, TAU)
      g.stroke()
      g.rotate(v.turn + opt.will.yaw)
      g.beginPath()
      g.moveTo(0, -8.4)
      g.lineTo(5.4, 6)
      g.lineTo(0, 2.9)
      g.lineTo(-5.4, 6)
      g.closePath()
      g.strokeStyle = dark + '0.95)'
      g.lineWidth = 3.2
      g.stroke()
      g.fillStyle = red
      g.fill()
      g.strokeStyle = cream(0.95)
      g.lineWidth = 1
      g.stroke()
      g.restore()
    }
  }

  // The glass darkens a little toward its edge.
  const shade = g.createRadialGradient(r, r, rim * 0.55, r, r, rim)
  shade.addColorStop(0, 'rgba(12,9,9,0)')
  shade.addColorStop(1, 'rgba(12,9,9,0.5)')
  g.fillStyle = shade
  g.beginPath()
  g.arc(r, r, rim, 0, TAU)
  g.fill()

  // The rim: the ring of the compass, its marks, and north in red.
  const top = v.turn + p.north
  g.save()
  g.translate(r, r)
  g.strokeStyle = gold(0.95)
  g.lineWidth = 1.15
  g.beginPath()
  g.arc(0, 0, r - 1, 0, TAU)
  g.stroke()
  g.lineWidth = 0.7
  g.beginPath()
  g.arc(0, 0, rim + 0.5, 0, TAU)
  g.stroke()
  g.rotate(top)
  g.beginPath()
  const marks = r > 200 ? 72 : 32
  for (let i = 0; i < marks; i++) {
    const a = (i * TAU) / marks,
      long = i % (marks / 8) === 0,
      cardinal = i % (marks / 4) === 0
    if (cardinal) continue
    const d = band * (long ? 0.56 : 0.3)
    g.moveTo(sin(a) * (rim + 0.5), -cos(a) * (rim + 0.5))
    g.lineTo(sin(a) * (rim + 0.5 + d), -cos(a) * (rim + 0.5 + d))
  }
  g.strokeStyle = gold(0.8)
  g.lineWidth = 0.8
  g.stroke()
  g.font = band * 0.82 + 'px Fell, Georgia, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ;['N', 'E', 'S', 'W'].forEach((letter, i) => {
    g.save()
    g.rotate((i * PI) / 2)
    g.translate(0, -(rim + band / 2 + 0.9))
    // Each letter stands upright on the page.
    g.rotate(-(top + (i * PI) / 2))
    g.fillStyle = i ? gold(0.82) : cream(1)
    g.fillText(letter, 0, band * 0.06)
    g.restore()
  })
  // The north point, just inside the ring.
  g.beginPath()
  g.moveTo(0, -(rim - 0.5))
  g.lineTo(band * 0.36, -(rim - band * 0.78))
  g.lineTo(-band * 0.36, -(rim - band * 0.78))
  g.closePath()
  g.fillStyle = red
  g.fill()
  g.strokeStyle = cream(0.9)
  g.lineWidth = 0.7
  g.stroke()
  g.restore()
}

const spot = vec()
// Where Will is and the way the camera looks. On the water his place is the boat's.
const where = () => {
  const at = G.ride ? G.will.root.getWorldPosition(spot) : G.p
  return { x: at.x, z: at.z, yaw: G.yaw }
}
const errand = () => (G.city && !$('hue').hidden ? G.city.quest?.() || shopErrand() : null)
// The errand to the bookshop leads to its door.
const shopErrand = () =>
  $('task').textContent === 'White Greyhound' ? { x: greyhound[0], z: greyhound[1], name: 'White Greyhound' } : null

function fit(canvas, size) {
  const dpr = min(devicePixelRatio || 1, 2)
  const n = Math.round(size * dpr)
  if (canvas.width !== n) canvas.width = canvas.height = n
  return dpr
}

// ---- The glass in the compass.

let button,
  glass,
  glassOpen = false,
  glassShut = 0,
  glassOpened = 0

function openGlass(on) {
  if (glassOpen === on) return
  glassOpen = on
  button.classList.toggle('open', on)
  if (on) {
    glassOpened = performance.now()
    // The name of the place moves aside. If that would carry it under the
    // keys, they stand down while the glass is open.
    const name = $('where').lastElementChild.getBoundingClientRect(),
      keys = $('legend').getBoundingClientRect(),
      c = button.offsetWidth
    document.body.classList.toggle('charted', keys.width > 0 && name.right + c * 2.6 + 18 > keys.left)
  } else {
    glassShut = performance.now()
    document.body.classList.remove('charted')
  }
}

function drawGlass(t) {
  const now = performance.now()
  if (!glassOpen && now - glassShut > 520) return
  const size = glass.offsetWidth
  if (!size) return
  const dpr = fit(glass, size)
  const me = where()
  const r = size / 2,
    rim = r - max(11.5, r * 0.072) - 1.5
  plate(glass.getContext('2d'), size, dpr, { x: me.x, z: me.z, s: rim / reach, turn: -G.yaw }, t, {
    will: me,
    quest: errand(),
    type: clamp(size / 27, 8.6, 10.5),
    soft: glassOpen ? clamp((now - glassOpened - 160) / 300, 0, 1) : clamp(1 - (now - glassShut) / 180, 0, 1),
  })
}

// ---- The plate: the whole walk.

let sheet = null,
  open = false,
  view = null,
  from = null,
  began = 0,
  grab = null,
  watch = 0
const rise = 760

function build() {
  sheet = document.createElement('div')
  sheet.id = 'survey'
  sheet.hidden = true
  sheet.setAttribute('role', 'dialog')
  sheet.setAttribute('aria-modal', 'true')
  sheet.setAttribute('aria-label', 'Map of the walk')
  sheet.innerHTML =
    '<canvas aria-hidden="true"></canvas>' +
    '<div class="mast"><b></b><small></small></div>' +
    '<div class="keys"><span><kbd>Drag</kbd>Move</span><span><kbd>Scroll</kbd>Nearer or wider</span><button data-do="will"><kbd>W</kbd>Find Will</button><button data-do="shut"><kbd>Esc</kbd>Return</button></div>' +
    '<button class="x" data-do="shut" aria-label="Close the map">×</button>'
  $('hud').after(sheet)
  const canvas = sheet.firstChild
  sheet.addEventListener('click', (e) => {
    const act = e.target.closest('[data-do]')?.dataset.do
    if (act === 'will') centre()
    else if (act === 'shut' || e.target === sheet) close()
  })
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY }
    from = null
  })
  canvas.addEventListener('pointermove', (e) => {
    if (grab?.id !== e.pointerId) return
    // A drag on the page, turned back into the world's numbers.
    const dx = (e.clientX - grab.x) / view.s,
      dy = (e.clientY - grab.y) / view.s,
      c = cos(-view.turn),
      s = sin(-view.turn)
    view.x -= dx * c - dy * s
    view.z -= dx * s + dy * c
    grab.x = e.clientX
    grab.y = e.clientY
    bound()
  })
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => (grab = null)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      from = null
      const box = canvas.getBoundingClientRect()
      // Hold the point under the pointer where it is while the scale changes.
      const ox = e.clientX - box.left - box.width / 2,
        oy = e.clientY - box.top - box.height / 2,
        c = cos(-view.turn),
        s = sin(-view.turn),
        wx = ox * c - oy * s,
        wz = ox * s + oy * c
      const next = clamp(view.s * Math.exp(-e.deltaY * 0.0016), whole().s, 9)
      view.x += wx / view.s - wx / next
      view.z += wz / view.s - wz / next
      view.s = next
      bound()
    },
    { passive: false },
  )
  // The game's own keys are stopped while a panel is open, so the plate
  // listens for its one key itself.
  addEventListener('keydown', (e) => {
    if (open && e.code === 'KeyW' && !e.repeat) centre()
  })
  addEventListener('resize', () => {
    if (open) from = null
  })
}

const across = () => min(innerWidth * 0.92, innerHeight * 0.86, 900)
const rimOf = (size) => size / 2 - max(11.5, (size / 2) * 0.072) - 1.5

// The view that shows the whole walk, which is as far out as the plate goes.
function whole() {
  const { mid, far, north } = survey()
  return { x: mid.x, z: mid.z, s: (rimOf(across()) * 0.97) / far, turn: -north }
}
// The view the plate opens on: Will in the middle and the streets for
// about 115 metres round him, or the whole walk if it is smaller than that.
function about() {
  const me = where(),
    all = whole()
  return { x: me.x, z: me.z, s: max(all.s, rimOf(across()) / 115), turn: all.turn }
}
// Keep the plate on the walk. Its rim may pass a little beyond what is
// built, so drawn right back it holds the whole walk in the middle.
function bound() {
  const { mid, far } = survey()
  const d = hypot(view.x - mid.x, view.z - mid.z),
    most = max(0, far - (rimOf(across()) / view.s) * 0.9)
  if (d > most) {
    view.x = mid.x + ((view.x - mid.x) * most) / d
    view.z = mid.z + ((view.z - mid.z) * most) / d
  }
}
// Bring Will to the middle, near enough to read the names of the lanes.
function centre() {
  const me = where()
  from = { ...view }
  began = performance.now()
  view = { x: me.x, z: me.z, s: max(view.s, 2.6), turn: view.turn }
}

function openPlate() {
  if (open || G.mode || paused() || G.writing?.active()) return
  if (!sheet) build()
  const canvas = sheet.firstChild
  // Start from the glass if it is open, or from the compass itself.
  const lit = glassOpen
  const start = (lit ? glass : button).getBoundingClientRect()
  const me = where()
  openGlass(false)
  glassShut = 0
  close()
  G.mode = 'map'
  G.keys.clear()
  open = true
  const p = survey()
  sheet.querySelector('.mast b').textContent = p.title
  sheet.querySelector('.mast small').textContent = p.kicker
  const size = across()
  sheet.style.setProperty('--d', size + 'px')
  sheet.hidden = false
  document.body.classList.add('surveying')
  // The plate begins where the glass was, the same streets at the same
  // size, and widens to the whole walk as it comes to the middle.
  const end = canvas.getBoundingClientRect(),
    k = start.width / end.width
  view = about()
  from = lit
    ? { x: me.x, z: me.z, s: rimOf(start.width) / reach / k, turn: nearest(-G.yaw, view.turn) }
    : { ...view, s: view.s * 0.9 }
  began = performance.now()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) from = null
  else {
    canvas.style.transition = 'none'
    canvas.style.transform =
      'translate(' +
      (start.left + start.width / 2 - end.left - end.width / 2) +
      'px,' +
      (start.top + start.height / 2 - end.top - end.height / 2) +
      'px) scale(' +
      k +
      ')'
    void canvas.offsetWidth
    canvas.style.transition = ''
    canvas.style.transform = ''
  }
  sheet.classList.add('open')
  sheet.querySelector('.x').focus({ preventScroll: true })
  cancelAnimationFrame(watch)
  watch = requestAnimationFrame(guard)
}
// The turn nearest to `to` that is the same as `a`.
const nearest = (a, to) => to + atan2(sin(a - to), cos(a - to))

function shutPlate() {
  if (!open) return
  open = false
  cancelAnimationFrame(watch)
  sheet.classList.remove('open')
  document.body.classList.remove('surveying')
  setTimeout(() => {
    if (!open) sheet.hidden = true
  }, 320)
  button.blur()
}
// The plate goes when anything else takes the screen: another panel, the
// writing desk, the title. The game's own close() ends the mode.
function guard() {
  if (!open) return
  if (G.mode !== 'map' || G.writing?.active() || paused()) {
    if (G.mode === 'map') G.mode = ''
    shutPlate()
    return
  }
  watch = requestAnimationFrame(guard)
}

function drawPlate(t) {
  if (!open) return
  const canvas = sheet.firstChild
  const size = across()
  const dpr = fit(canvas, size)
  let v = view
  const u = from ? clamp((performance.now() - began) / rise, 0, 1) : 1
  if (u < 1) {
    const e = 1 - (1 - u) ** 4
    // The scale goes by ratio, so the streets grow evenly.
    v = {
      x: from.x + (view.x - from.x) * e,
      z: from.z + (view.z - from.z) * e,
      s: from.s * (view.s / from.s) ** e,
      turn: from.turn + (view.turn - from.turn) * e,
    }
  } else from = null
  plate(canvas.getContext('2d'), size, dpr, v, t, {
    will: where(),
    quest: errand(),
    type: clamp(9.5 + v.s * 1.15, 11, 15.5),
    solid: true,
  })
}

export function startMap() {
  button = $('chart')
  glass = $('glass')
  document.fonts?.load('12px Fell')
  document.fonts?.load('italic 12px Quill')
  button.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') openGlass(true)
  })
  button.addEventListener('pointerleave', () => openGlass(false))
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) openGlass(true)
  })
  button.addEventListener('blur', () => openGlass(false))
  button.onclick = openPlate
}

// Each frame of play.
export function chart() {
  drawGlass(G.t)
  drawPlate(G.t)
}
