import { Group } from 'three'
import { rng } from '../motion.js'
import { Frame } from '../places/craft.js'
import { cart, stall } from '../places/goods.js'
import { grove } from '../places/grove.js'
import { roof, tone, both } from '../south/kit.js'
import { horseKind, horseSteps, rider } from '../creatures/horse.js'
import { herd } from '../creatures/rig.js'
import { frame, toWorld } from '../world/thames.js'
import { bounds, core, maidenAt, towpath } from './plan.js'
import { westWater, eastWater } from '../world/riverways.js'
import { quarter } from '../london/plots.js'

const { PI, ceil, min, max, hypot } = Math
const oak = 0x715037,
  pale = 0xac8053
const wood = (b, x, y, z, w, h, d, c = oak) => b.box(x, y, z, w, h, d, c, null, 'wood')

// The field boundaries are built between the paths. At an opening neither
// the masonry nor the collision volume crosses the road.
function fringe(b, block) {
  const { west, east, south } = core
  function barrier(x, z, X, Z, brick = false) {
    const h = brick ? 1.78 : 1.24
    const n = ceil(hypot(X-x, Z-z)/3.6)
    block(x-.12, z-.12, X+.12, Z+.12).top = h
    for (let i = 0; i <= n; i++) {
      const u = x + (X-x)*i/n, v = z + (Z-z)*i/n
      b.box(u, h/2, v, .24, h+.25, .24, brick ? tone.darkBrick : oak, null, brick ? 'brick' : 'wood')
      if (!i) continue
      const p = [u-(X-x)/n, v-(Z-z)/n]
      if (brick) {
        b.bar(p, [u,v], h/2, h, .2, tone.brick, 'brick')
        b.bar(p, [u,v], h, .102, .3, tone.ashlar, 'stone')
      } else for (const y of [.41, h-.14]) b.bar(p, [u,v], y, .16, .115, pale)
    }
  }
  barrier(west, 5.5, west, south)
  barrier(west, south, -78.6, south)
  barrier(-73.4, south, 71.4, south)
  barrier(76.6, south, 96, south)
  barrier(96, south, 146.3, south, true)
  barrier(155.7, south, east, south, true)
  barrier(east, 0, east, 8.1, true)
  barrier(east, 15.9, east, 75.5, true)
  barrier(east, 80.5, east, south, true)
  // Continue the timber revetment from inn.js. Leave bridge foot clear.
  for (let i = 0; i < 21; i++)
    b.box(113 + 4 * i, -1, 0.02, 4, 1.89, 0.32, 0x4a382d, null, 'wood')
  for (let j = 79; j < 149; j++) {
    const x = j * 1.31
    wood(b, x, -0.04, 0.058, 1.302, 0.165, 0.36)
    if (j % 2 === 0 && Math.abs(x - 151.5) > 7) b.cyl(x, -0.82, -0.17, 0.128, 0.158, 2.1, 0x493129, 9, null, 'wood')
  }
}

// Run the foreshore past the wharves into the open ground on either side.
// Short strips follow the bends in the river. A single long box across
// several bends would leave a gap between the bank and the water.
function outskirts(scene, block, green) {
  const { west, east, south } = bounds
  const r = rng(7047)
  const b = new Frame(scene)
  function paling(x, z, X, Z) {
    b.wall([x-.072,z-.072], [x+.072,z+.072], 0, 1.4, oak, 'wood')
    b.wall([x-.072,z+.072], [x+.072,z-.072], 0, 1.4, oak, 'wood')
    for (const y of [.4, 1.04]) b.wall([x,z], [X,Z], y, y+.14, pale, 'wood')
  }
  const first = westWater-frame.z, last = eastWater-frame.z
  for (let x = first-156; x < last+156; x += 4) {
    if (x < west || x+4 > core.east) {
      b.wall([x,0], [x+4,0], -1.35, -.005, x < 293 && x > west ? oak : 0x766444, 'wood')
      if (x > core.east && x < 293) wood(b, x,-.48,.01,.22,1.53,.23)
    }
    if (x >= west && x <= east) continue
    const z = towpath(x)
    paling(x,z,x+4,towpath(x+4))
    if (r()<.31) green.patch(x,z+.19,.75,9)
    if (r()<.15) green.tree(x,0,z+3+12*r(),6+8*r(),r()<.5 ? 'willow' : 'elm',true)
  }
  for (const x of [first, last]) paling(x,0,x,towpath(x))
  for (let x = west; x < east; x+=4) {
    paling(x,south,x+4,south)
    if (r()<.11) green.tree(x,0,south+6+8*r(),8+9*r(),'elm',true)
  }
  for (const x of [west,east]) {
    for (let z = x === west ? core.south : towpath(x); z<south; z+=4) paling(x,z,x,min(z+4,south))
  }
  b.complete()

  // Keep willow stands out of the alleys, mapped buildings and inns.
  const land = quarter('bank')
  for (let i=0; i<145; i++) {
    const x = west+5+r()*(east-west-10), z = 10+r()*(south-15)
    if (x<core.east+4 && z<core.south+4) continue
    const [n,e] = toWorld(x,z)
    if (land.street(n,e,3) || land.obstruction(n,e,1)) continue
    const h = 4 + 7*r()
    green.tree(x,0,z,h,r()<.44?'willow':r()<.4?'elm':'oak',true)
    green.patch(x,z,1.3,9)
    block(x-.24,z-.24,x+.24,z+.24).top = h
  }
}

// Open lanes on the marsh were flanked by drains. Keep the crossovers
// in the same list for the boards and the passable gaps between banks.
function watercourse(b, block, green, r, x, z, length, crossings, alongZ = false, bend = () => 0) {
  const at = (u, v) => (alongZ ? [x - v, z + u] : [x + u, z + v])
  b.local(x, 0, z, alongZ ? -PI / 2 : 0, () => {
    // Cut a sloping bank into short boxes so a diagonal drain doesn't
    // block a whole corner of the footpath. Leave the bridge gaps open.
    function reach(start, end, bridge) {
      const count = ceil((end - start) / 1.5)
      for (let i = 0; i < count; i++) {
        const a = start + (end-start)*i/count, c = start + (end-start)*(i+1)/count
        const v = bend(a), w = bend(c)
        b.face([a,.014,v+.65],[c,.014,w+.65],[c,.014,w-.65],[a,.014,v-.65],0x394135,'glaze')
        if (bridge) continue
        const [A,B] = at(a,min(v,w)-.58), [C,D] = at(c,max(v,w)+.58)
        block(min(A,C),min(B,D),max(A,C),max(B,D),false).top = .16
        for (const s of both)
          b.bar([a,v+s*.66],[c,w+s*.66],.034,.107,.23,0x68523a,'earth')
      }
    }
    let start = 0
    for (const [u, w] of [...crossings, [length, 0]]) {
      const end = u - w / 2
      reach(start, end, false)
      for (const s of both) {
        for (let i = start + .3; i < end; i += 2.2 + r()) {
          const v = bend(i)
          b.post([i, v + s*.58], -.08, .17 + r()*.19, .11, oak)
          if (r() < .5) green.patch(...at(i, v + .87*s), .56, 8)
          const t = v + r()*.44 - .22
          b.face([i,.016,t],[i+.63,.016,t+.024],[i+.92,.016,t+.024],[i+.33,.016,t],0x657160,'base')
        }
      }
      const n = ceil(w / .25)
      reach(end, end + w, true)
      for (let j = 0; j < n; j++) {
        const q = end + w * (j + .5) / n, v = bend(q)
        wood(b, q, .022, v, w / n - .011, .061, 1.91 + r()*.06, j % 3 ? pale : 0x936339)
        for (const s of both) b.box(q, .055, v + .69*s, .033, .009, .036, 0x4a3a2f)
      }
      start = u + w / 2
    }
  })
}

// Open bays for carriers, hay and materials. Keep only the posts, sides
// and manger solid, so a person can walk into the empty stalls.
function sheds(b, block, x, z, bays, width, depth, stable = false) {
  const h = stable ? 3.37 : 2.75
  const w = bays * width
  b.local(x, 0, z, 0, () => {
    wood(b, 0, h / 2, -depth, w, h, 0.16)
    block(x - w / 2, z - depth - 0.08, x + w / 2, z - depth + 0.08).top = h
    for (const s of both) {
      const u = (s * w) / 2
      wood(b, u, h / 2, -depth / 2, 0.15, h, depth)
      block(x + u - 0.08, z - depth, x + u + 0.08, z).top = h
    }
    for (let i = 0; i <= bays; i++) {
      const u = i * width - w / 2
      b.post([u, 0], 0, h, 0.21, oak)
      block(x + u - 0.11, z - 0.11, x + u + 0.11, z + 0.11).top = h
      if (i < bays) {
        for (const side of both) {
          const q = u + (side > 0 ? 0 : width)
          b.beam([q, h - 0.76, 0], [q + side * 0.67, h - 0.12, 0], 0.14, 0.14, oak)
        }
        if (stable) {
          if (i > 0) {
            wood(b, u, 0.56, -depth / 2, 0.132, 1.12, depth)
            block(x + u - 0.07, z - depth, x + u + 0.07, z).top = 1.12
          }
          b.box(u + width / 2, 0.012, -depth / 2, width - 0.16, 0.038, depth - 0.13, 0xe8c579, null, 'straw')
          if (i % 2 === 1) {
            for (let j = 0; j < 4; j++) wood(b, u + width / 2, 0.18 + j * 0.235, 0, width - 0.14, 0.228, 0.12, pale)
            b.beam([u, 0.13, 0.09], [u + width, 0.93, 0.09], 0.105, 0.09, oak)
            block(x + u, z - 0.1, x + u + width, z + 0.1).top = 1
          }
        }
      }
    }
    if (stable) {
      // Rack, water trough and iron tie rings.
      for (let i = 0; i < bays; i++) {
        const u = (i + 0.5) * width - w / 2
        wood(b, u, 0.91, -depth + 0.36, width - 0.32, 0.17, 0.62, pale)
        for (let j = -5; j <= 5; j++)
          b.beam([u + j * 0.21, 0.97, -depth + 0.56], [u + j * 0.21, 1.82, -depth + 0.79], 0.056, 0.076, oak)
        wood(b, u, 1.82, -depth + 0.79, width - 0.34, 0.107, 0.11, pale)
        b.box(u, 1.35, -depth + 0.32, width - 0.46, 0.91, 0.49, 0xe9bf67, null, 'straw')
        const pin = (t) => [u - width / 2 + 0.082 * Math.cos((t * PI) / 4), 1.44 + 0.09 * Math.sin((t * PI) / 4), 0.145]
        for (let j = 0; j < 8; j++) b.rod(pin(j), pin(j + 1), 0.014, 0x322f30, 5)
      }
      const u = -w / 2 - 0.49
      for (const s of both) {
        wood(b, u + 0.32 * s, 0.34, -1.4, 0.08, 0.68, 2.61, pale)
        wood(b, u, 0.34, -1.4 + 1.27 * s, 0.68, 0.68, 0.077)
      }
      b.box(u, 0.52, -1.4, 0.56, 0.014, 2.46, 0x45565b, null, 'glaze')
      block(x + u - 0.37, z - 2.72, x + u + 0.37, z - 0.08).top = 0.69
    }
    wood(b, 0, h - 0.12, 0, w, 0.26, 0.23)
    b.local(-w / 2, 0, 0, 0, () =>
      roof(b, w, depth, h, { pitch: 0.81, c: stable ? tone.tile : tone.oldTile, wall: tone.wash }),
    )
    block(x - w / 2, z - depth, x + w / 2, z, 'lintel').bottom = h - 0.24
  })
}

// Use the traffic horse and its breathing, ear and tail motion. The
// one-off surface build is spread across frames on the approach.
function stableHorse(scene, block) {
  const x = 172.5,
    z = 70.92
  block(x - 0.42, z - 1, x + 0.42, z + 1.35).top = 1.79
  const world = new Group()
  world.applyMatrix4(scene.matrix.clone().invert())
  scene.add(world)
  const rig = herd(world, 'Southwark · stable horse')
  const build = horseSteps(rig, rig.top, horseKind(9123, 'pack'))
  const [X, Z] = toWorld(x, z)
  const body = { x: X, z: Z, a: frame.turn, speed: 0, ground: () => frame.y + 0.024 }
  let gait, prev
  return (t, px, pz) => {
    const d = hypot(x - px, z - pz)
    world.visible = d < 47
    if (!world.visible) return
    if (!gait) {
      const part = build.next()
      if (!part.done) return
      gait = rider(part.value)
      rig.bake(5).boundingSphere.center.set(X, frame.y + 1, Z)
    }
    gait.update(t, prev ? min(0.08, t - prev) : 0, body)
    prev = t
  }
}

export function* yards(scene, block, cargo) {
  const b = new Frame(scene),
    r = rng(12203)
  const green = grove(scene, 41211)
  yield
  fringe(b, block)
  const drain = (z, crossings) =>
    watercourse(
      b,
      block,
      green,
      r,
      -71,
      z,
      141,
      crossings.map((x) => [71 + x, x === -2 ? 5.3 : 2.93]),
      false, u => maidenAt(u - 71) - 71,
    )
  yield
  drain(67, [-50, -33, -16, -2, 14, 30, 47, 64])
  yield
  drain(75, [-50, -33, -2, 14, 31, 47, 64])
  // Branch drains bend around the orchard. The cross path runs over
  // plank bridges at the two points shared with the garden track.
  const creeks = rng(474)
  yield
  watercourse(b, block, green, creeks, -17, 80, 39, [[17,3.2],[30,1.8]], true,
    u => 1.8 * Math.sin((u-17) * .19))
  yield
  watercourse(b, block, green, creeks, 38, 78, 41, [[20,3.2],[34,1.75]], true,
    u => .16 * (u - 20) + Math.sin((u - 20) * .2))
  yield
  watercourse(
    b,
    block,
    green,
    r,
    -11.74,
    41.5,
    24.7,
    [
      [3, 2],
      [5.5, 2.5],
      [23, 2.7],
    ],
    true,
  )
  const horse = stableHorse(scene, block)
  yield
  sheds(b, block, 171, 72, 4, 3, 5, true)
  yield
  sheds(b, block, -59, 37, 3, 3.4, 4.8)
  yield
  sheds(b, block, 32, 46, 3, 3.11, 4.71)
  yield
  sheds(b, block, 28, 90, 4, 3.23, 5)
  yield
  sheds(b, block, -36, 60, 2, 3.6, 4.2)
  yield
  sheds(b, block, 115, 110, 3, 3.33, 5.1)
  yield
  sheds(b, block, 177, 35, 2, 2.81, 4.9)

  // Two long fishponds to the west of the Bear Garden.
  for (const x of [-67, -58]) {
    b.box(x, 0.006, 53, 5.34, 0.02, 18, 0x3f554b, null, 'glaze')
    block(x - 2.67, 44, x + 2.67, 62, false).top = 0.15
    for (const s of both) {
      wood(b, x + s * 2.75, 0.05, 53, 0.21, 0.14, 18)
      wood(b, x, 0.05, 53 + s * 9, 5.64, 0.14, 0.24)
      for (let i = 0; i < 8; i++) {
        b.post([x + s * 2.78, 44 + i * 2.54], 0, 0.27, 0.12, oak)
        green.patch(x + s * 2.89, 44 + i * 2.54, 0.77, 9)
      }
    }
  }
  // Thin enclosures leave room for shortcuts round the ends.
  function fence(x, z, X, Z, h = 1.16) {
    const n = ceil(hypot(x - X, z - Z) / 2.3)
    for (let i = 0; i <= n; i++) b.post([x + ((X - x) * i) / n, z + ((Z - z) * i) / n], 0, h, 0.136, oak)
    for (const y of [0.42, h - 0.16]) b.bar([x, z], [X, Z], y, 0.14, 0.095, pale)
    block(min(x, X) - 0.07, min(z, Z) - 0.07, max(x, X) + 0.07, max(z, Z) + 0.07).top = h
  }
  for (const [x, z, X, Z] of [
    [-71, 40, -54, 40],
    [-51, 41, -51, 61],
    [-44, 26, -36.45, 26],
    [-33.55, 26, -22, 26],
    [-20, 30, -20, 45.5],
    [-20, 48.5, -20, 54],
    [-22, 51, -25.7, 51],
    [-28.3, 51, -41, 51],
    [16, 48, 38, 48],
    [18, 50, 18, 62],
    [43, 27, 43, 43],
    [60, 25, 70, 25],
    [70, 25, 70, 36],
    [70, 40, 70, 51],
    [60, 51, 70, 51],
    [80, 55, 89, 55],
    [95, 55, 101, 55],
    [111, 55, 139, 55],
    [112, 26, 128, 26],
    [132, 80, 132, 89],
    [174, 22, 174, 28],
    [175, 43, 175, 64],
    [159, 65, 166, 65],
    [162, 80, 177, 80],
    [-70, 93, -52, 93],
    [-45, 102, -45, 116],
    [-43, 102, -19, 102],
    [-14, 102, -6, 102],
    [-10, 78, -10, 91],
    [6, 78, 6, 91],
    [10, 92, 14.2, 92],
    [16.8, 92, 37, 92],
    [50, 81, 50, 92],
    [52, 102, 52, 117],
    [105, 73, 105, 91],
    [125, 101, 125, 118],
    [92, 113, 108, 113],
  ])
    fence(x, z, X, Z)

  b.complete()
  // A few stocked work yards in the gaps between the enclosed plots.
  // Batch detailed vehicles and stalls separately on each side of the
  // district, so they are culled together as Will leaves a street.
  const goods = [new Frame(scene), new Frame(scene)]
  const carts = [
    [160, 72],
    [46, 88],
    [-37, 29],
    [107, 84],
    [41, 1.72],
    [97, 52],
  ]
  for (const [x, z] of carts) {
    const b = goods[+(x > 76)]
    b.local(x, 0, z, 0, () => cart(b, Math.round(r() * 1e7), x === 160 || x === 46))
    block(x - 0.78, z - 1.46, x + 0.78, z + 1.52).top = 1.38
  }
  for (const [x, z] of [
    [88, 59],
    [99, 59],
    [117, 57.5],
    [123, 64.4],
    [162, 40],
    [54, 20.2],
  ]) {
    const b = goods[+(x > 76)]
    b.local(x, 0, z, 0, () => stall(b, Math.round(r() * 1e7), x % 2 === 0))
    block(x - 1.5, z - 0.63, x + 1.5, z + 0.68).top = 2.38
  }
  for (const [x, z] of [
    [-59, 35],
    [-37, 57],
    [28, 44],
    [31, 43],
    [110, 108],
    [175, 33],
    [179, 82],
    [166, 71],
    [96, 32],
    [33, 86],
    [43, 13],
    [63, 1.2],
    [96, 1.4],
    [167, 15],
  ]) {
    cargo.push({ kind: 'barrel', x, z, r: 0.436, h: 1.05 }, { kind: 'crate', x: x + 1, z: z + 0.08, r: 0.41, h: 0.75 })
  }
  for (const group of goods) group.complete()
  for (const [x, z] of [
    [-64, 85],
    [-22, 108],
    [17, 108],
    [48, 85],
    [99, 81],
  ]) {
    green.garden(x, z, 5.21, 4.34)
    for (const s of both) {
      const u = x + s * 1.61
      block(u - 1.06, z - 2.17, u + 1.06, z + 2.17, false).top = 0.49
    }
    block(x - 0.56, z - 2.17, x + 0.56, z - 2.04, false).top = 0.49
  }
  for (const [x, z] of [
    [-78, 34],
    [-70, 27],
    [-54, 26],
    [-22, 43],
    [-28, 54],
    [-16, 58],
    [19, 40],
    [42, 58],
    [62, 30],
    [67, 30],
    [62, 36],
    [67, 36],
    [63, 44],
    [68, 44],
    [87, 52],
    [113, 53],
    [119, 33],
    [138, 53],
    [138, 29],
    [178, 54],
    [173, 88],
    [-62, 104],
    [-48, 110],
    [-57, 91],
    [-34, 113],
    [-13.6, 84],
    [-3, 116],
    [8, 90],
    [57, 81],
    [97, 93],
    [126, 91],
    [112, 86],
  ]) {
    green.tree(x, 0, z, 5 + r() * 4, x < 0 ? 'willow' : x > 60 && x < 70 && z < 50 ? 'apple' : 'oak', true)
    green.patch(x, z, 1.31, 24)
    block(x - 0.26, z - 0.26, x + 0.26, z + 0.26).top = 5
  }
  yield
  outskirts(scene, block, green)
  for (let i = 0; i < 13; i++)
    green.tree(-91 + r() * 5, 0, 42 + i * 6 + r() * 3, 5 + r() * 10, i % 3 ? 'poplar' : 'oak', true)
  // Weeds gather in the shelter of fence rails and drain margins.
  for (const [x, z, X, Z] of [
    [-70, 65, -21, 65],
    [-67, 77, -48, 77],
    [6, 91, 41, 91],
    [-43, 103, -5, 103],
    [49, 45, 54, 45],
    [136, 54, 112, 54],
  ]) {
    for (let i = 0; i < 16; i++) {
      const u = (i + r()) / 16
      green.patch(x + (X - x) * u, z + (Z - z) * u + r() * 0.8, 0.4 + r(), 10)
    }
  }
  green.finish()
  return (t, x, z) => {
    green.update(t)
    horse(t, x, z)
  }
}
