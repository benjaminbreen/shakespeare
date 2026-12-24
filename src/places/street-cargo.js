// A street's loose deliveries belong to the addresses where they start.
// Each shop uses its own random sequence, independent of the street plan.
import * as T from 'three'
import { rng } from '../motion.js'
import { floorShadows, fourFeet } from '../things/shadows.js'
import { objectsFor } from '../things/scene.js'
import { heightAt, slopeAt } from '../world/ground.js'
import { inside } from '../world/limits.js'
import { Frame, mul, stocks } from './craft.js'

const { abs, cos, sin, PI, min, max, round, floor, hypot } = Math
const sides = [-1, 1]
const washes = [0xfff6e5, 0xbac6ce, 0xeec4a5, 0xc6bcae, 0xe9dec0]
const key = (x, z) => round(x * 100) + '/' + round(z * 100)

// Side streets can run far outside the main rectangle. Find the stretch
// of connected ground around this delivery, stopping short of every edge.
// Solid walls within it are still resolved by the street solver.
function streetBounds(x, z, r, open) {
  let minX = x, maxX = x, minZ = z, maxZ = z
  while (z - minZ < 15 && open(x, minZ - 0.5, r)) minZ -= 0.5
  while (maxZ - z < 15 && open(x, maxZ + 0.5, r)) maxZ += 0.5
  function clear(X) {
    for (let Z = minZ; Z <= maxZ; Z += 0.5) if (!open(X, Z, r)) return false
    return true
  }
  while (x - minX < 15 && clear(minX - 0.5)) minX -= 0.5
  while (maxX - x < 15 && clear(maxX + 0.5)) maxX += 0.5
  return { minX: minX - r, minZ: minZ - r, maxX: maxX + r, maxZ: maxZ + r }
}

export function cargoSites(district, road, limits, goods = [], folk = []) {
  const { entries, rooms, blocks, gates, people, recipe, seed, house } = district
  const sites = [], loads = [], reserved = []
  const keep = ([x, z], r) => reserved.push({ x, z, r })
  function doorway(x, z, a, half) {
    for (const d of [0, 1, 2, 3]) keep([x + d * sin(a), z + d * cos(a)], half + 0.39)
  }
  keep(recipe.start, 2)
  keep(recipe.marker, 1.5)
  for (const [, x, z] of goods) keep([x, z], 1.28)
  for (const p of people) keep([p.x, p.z], 0.75)
  for (const person of folk) for (const p of person.stops) keep([p.x, p.z], 0.57)
  for (const b of blocks) if (b.booth) {
    // Leave the serving side and the market aisle open. Keep the same
    // sites after the booths come down at the end of the day.
    const x = (b.x + b.X) / 2, z = (b.z + b.Z) / 2
    const across = b.X - b.x > b.Z - b.z
    sites.push({ x, z, a: across ? 0 : PI / 2, width: max(b.X - b.x, b.Z - b.z), end: true, priority: 2 })
  }
  for (const q of rooms) {
    if (!q.plot) continue
    doorway(q.x, q.z, q.a, 0.86)
    sites.push({ x: q.x, z: q.z, a: q.a, width: q.plot[0], trade: q.key, priority: 2 })
  }
  for (const q of entries.lots) {
    doorway(...q.at(q.doorX, 0), q.a, q.doorWidth / 2)
    keep(q.at(q.windowX, q.lip - 0.38), 0.72)
    const priority = q.trade === 'house' ? 0 : q.trade === 'inn' ? 1.5 : 1
    sites.push({ x: q.x, z: q.z, a: q.a, width: q.width, trade: q.trade, shop: q.shop, priority })
  }
  for (const site of sites) {
    site.roll = rng(seed ^ (round(site.x * 100) * 1709) ^ (round(site.z * 100) * 7919))
    site.priority += site.roll()
  }
  sites.sort((a, b) => b.priority - a.priority)
  const count = min(18, 1 + Math.ceil(Math.sqrt(sites.length)))
  const spacing = max(8.5, count * 1.23)
  const open = (x, z, r) => inside(limits, x, z, r) || district.stream?.open(x, z, r)
  function clear(x, z, r) {
    return open(x, z, r) && !district.roomAt(x, z) && road.clear({ x, z }, r) && (!house || house.permits(x, z, r))
  }
  for (const { x: X, z: Z, a, width, roll, trade, shop, end } of sites) {
    if (loads.length >= count) break
    const c = cos(a), s = sin(a)
    const barrel = trade === 'inn' || trade === 'farm' || roll() < 0.46
    const r = 0.344 + 0.084 * roll()
    const h = r * (barrel ? 2.49 + 0.21 * roll() : 1.83)
    const first = roll() < 0.5 ? 1 : -1
    for (const side of [first, -first]) {
      const along = side * (width / 2 + (end ? r + 0.15 : -r - 0.22))
      const forward = end ? 0 : r + (shop ? 0.67 : 0.38)
      const x = X + along * c + forward * s
      const z = Z - along * s + forward * c
      const dx = end ? side * c : s, dz = end ? -side * s : c
      if (!clear(x, z, r + 0.08) || !clear(x + dx, z + dz, 0.62)) continue
      if (gates.some(g => abs(g.across(x, z)) < 5.6 && abs(g.forward(x, z)) < 12)) continue
      if (reserved.some(q => abs(x - q.x) < r + q.r && abs(z - q.z) < r + q.r)) continue
      if (loads.some(p => hypot(x - p.x, z - p.z) < spacing)) continue
      if (hypot(slopeAt(x, z, 1, 0), slopeAt(x, z, 0, 1)) > 0.045) continue
      const bounds = inside(limits, x, z, r) ? limits : streetBounds(x, z, r, open)
      loads.push({ id: 'delivery/' + key(X, Z), kind: barrel ? 'barrel' : 'crate', x, z, r, h, bounds })
      break
    }
  }
  return loads
}

// Make one model of each kind in the street's timber material. The
// board grain runs up the staves and across the planks of a packing case.
// Flat gouge cuts used to tally a delivery. The marks are drawn from
// line segments so they share the timber batch even on a moving case.
function tally(b, x, y, z, width) {
  for (const [u, v, w, h] of [
    [0, 0.6, 0, -0.63], [-0.4, -0.28, 0.38, -0.28],
    [0, 0.56, 0.37, 0.24], [0.38, 0.25, -0.39, -0.35],
  ]) {
    const k = 0.036 / hypot(w - u, h - v)
    const cut = (a, c, s) => [x + width * (a + s * k * (v - h)), y, z + width * (c + s * k * (w - u))]
    b.face(cut(u, v, 1), cut(w, h, 1), cut(w, h, -1), cut(u, v, -1),
      0x683d25, 'wood', [0.04, 0.02], [0.63, 0.8, 1.6, 1.23])
  }
}

// Oak staves and split hazel hoops with overlapping, bound ends. See the
// construction of cask W.71, Exeter excavations, fig. 178. The distribution
// of lashings and the tally on the head are our own.
function cask(b) {
  const n = 16, arc = 2 * PI / n
  const radius = h => 0.4 - 0.224 * (h - 0.5) ** 2
  const at = (i, y, r = radius(y)) => [sin(i * arc) * r, y, cos(i * arc) * r]
  const dye = [0xdcb47e, 0xc99261, 0xcf9e67, 0xdfb774, 0xba8759]
  const bands = [0.067, 0.277, 0.723, 0.933]
  for (let i = 0; i < n; i++) {
    const oak = dye[(i + floor(i / 3)) % 5]
    const grain = 0.43 * sin(i * 4.23)
    const stave = (a, top, low, high) => {
      const edge = top - a > 0.081 ? i + 0.033 : i
      b.face(at(i + 1, a), at(i + 1, top), at(edge, top), at(edge, a), oak, 'wood',
        [0.59 * (top - a), 0.169, i * 0.17], [low, high, high * 0.78, low * 0.78])
      const { uv } = b.bins.get('wood')
      for (let k = uv.length - 8; k < uv.length; k += 2) uv[k] += a * 0.59 + grain
      if (edge > i) b.face(at(i, a), at(i + 0.033, a), at(i + 0.033, top), at(i, top), 0x563620, 'wood', null,
        [0.66, 1.43, 1.34, 0.8])
    }
    function strip(y, r, h, t, c, shade) {
      b.face(at(i, y, r), at(i + 1, y, r), at(i + 1, h, t), at(i, h, t), c, 'wood', [0.08, 0.031, i * 0.027], shade)
    }
    let from = 0
    for (let j = 0; j <= bands.length; j++) {
      const inner = j === 1 || j === 2
      const to = j === bands.length ? 0.989 : bands[j] - (inner ? 0.021 : 0.041)
      const low = j ? 0.93 : 0.43, high = j === bands.length ? 1.18 : 0.56
      if (j === 2) {
        stave(from, 0.5, low, 1.05)
        stave(0.5, to, 1.05, high)
      } else stave(from, to, low, high)
      if (j === bands.length) break
      from = to
      // The thicker end hoops sit next to a second, narrower rod.
      for (let k = 0; k < (inner ? 1 : 2); k++) {
        const y = from, t = y + 0.043
        const c = tintHoop[(i + 2 * j + k) % 4]
        strip(y, radius(y), y + 0.009, radius(y) + 0.011, 0x59331e)
        strip(y + 0.009, radius(y) + 0.011, t - 0.008, radius(t) + 0.012, c, [0.68, 0.61, 1, 1.13])
        strip(t - 0.008, radius(t) + 0.012, t, radius(t), 0xcba064)
        if (i === (3 + 5 * j + 7 * k) % n) {
          // Wraps follow the flat facet to avoid lifting away from the hoop.
          const loop = (u, v) => {
            const h = y + 0.043 * v
            const r = radius(h) + 0.016
            const a = at(i, h, r), c = at(i + 1, h, r)
            return [a[0] + u * (c[0] - a[0]), h, a[2] + u * (c[2] - a[2])]
          }
          for (let u = 0.15; u < 0.84; u += 0.16)
            b.face(loop(u, 0), loop(u + 0.115, 0), loop(u + 0.161, 1), loop(u + 0.046, 1),
              0xebc381, 'wood', null, [0.54, 0.75, 1.28, 0.85])
        }
        from = t
      }
    }
    strip(0.989, radius(0.989), 1, 0.338, 0xf3c38c)
    strip(1, 0.338, 1, 0.317, oak, [1.06, 0.84, 0.86, 1.22])
    strip(1, 0.317, 0.951, 0.317, oak, [0.87, 0.94, 0.27, 0.31])
  }
  // Cut continuous grain across the recessed, jointed head.
  const end = z => Math.sqrt(0.321 ** 2 - z ** 2)
  const board = (a, z, color, shade) => {
    const A = end(a), B = end(z)
    b.face([-A, 0.956, a], [A, 0.956, a], [B, 0.956, z], [-B, 0.956, z], color, 'wood', null, shade)
    const { uv } = b.bins.get('wood')
    uv.splice(-8, 8, 0.5 - A, a, 0.5 + A, a, 0.5 + B, z, 0.5 - B, z)
  }
  for (let i = 0; i < 12; i++) {
    const a = 0.32 * cos(i * PI / 12), z = 0.32 * cos((i + 1) * PI / 12)
    const seam = i % 2 && i < 11
    board(a, seam ? z + 0.006 : z, dye[floor(i / 2) % 5], i % 2 ? [1, 1, 0.65, 0.65] : [0.92, 0.92, 1, 1])
    if (seam) board(z + 0.006, z, 0x54311c)
  }
  tally(b, 0.035, 0.957, -0.079, 0.127)
  b.cyl(-0.088, 0.959, 0.178, 0.027, 0.031, 0.009, 0x65412b, 8, null, 'wood')
  b.cyl(-0.088, 0.966, 0.178, 0.022, 0.023, 0.01, 0xd5ad71, 8, null, 'wood')
  const bung = [PI / 2, arc * 0.5, 0]
  b.cyl(...at(0.5, 0.5, 0.397), 0.04, 0.045, 0.023, 0x543620, 8, bung, 'wood')
  b.cyl(...at(0.5, 0.5, 0.411), 0.032, 0.034, 0.01, 0xd09b60, 8, bung, 'wood')
}
const tintHoop = [0x86532c, 0x7a4629, 0x654123, 0x75492c]

// The top of a packing case: five planks held by two battens, nailed down.
function crateLid(b) {
  for (let j = -2; j <= 2; j++)
    b.box(0, 0.968, j * 0.145, 0.734, 0.037, 0.141, mul(0xd99b5a, 1 + 0.09 * j), null, 'wood')
  tally(b, -0.062, 0.988, 0.045, 0.176)
  for (const sign of sides) {
    b.box(0.318 * sign, 0.984, 0, 0.093, 0.05, 0.768, 0xe2ac69, null, 'wood')
    for (const z of [-0.296, 0, 0.296]) {
      const x = 0.318 * sign
      b.face([x - 0.01, 1.011, z + 0.01], [x + 0.01, 1.011, z + 0.01],
        [x + 0.01, 1.011, z - 0.01], [x - 0.01, 1.011, z - 0.01], 0x614536)
    }
  }
}
// Its four sides. With `stove` the upper boards of the front (+z) are
// broken through.
function crateSides(b, stove = false) {
  const wood = [0x91623d, 0xb5845c, 0xd1a870, 0xc89a5f, 0xc18b5b]
  for (let i = 0; i < 4; i++) b.local(0, 0, 0, i * PI / 2, () => {
    const gone = stove && !i
    // The battens cover the ends of the planks. Just the fronts and
    // the shadow lines between them need to be drawn.
    for (let j = 0; j < 5; j++) {
      const y = 0.006 + j * 0.192, top = y + 0.185
      if (gone && j > 1) {
        // What is left at each end, split along the grain.
        for (const s of sides) {
          const end = s * (0.355 - 0.1 - 0.075 * ((j * 7 + s) % 3))
          for (const [a, c, cut] of [[y, y + 0.07, 0.03], [y + 0.07, y + 0.12, -0.05], [y + 0.12, top, 0.012]]) {
            const p = [[s * 0.355, a, 0.37], [end - s * cut, a, 0.366], [end - s * cut * 0.4, c, 0.376], [s * 0.355, c, 0.37]]
            b.face(...(s < 0 ? p : p.reverse()), wood[j], 'wood', [0.2, 0.1, 0.18 * j], [0.8, 1, 1, 0.9])
          }
        }
        continue
      }
      b.face([-0.355, y, 0.37], [0.355, y, 0.37], [0.355, top, 0.37], [-0.355, top, 0.37],
        wood[j], 'wood', [0.46, 0.22, 0.18 * j], [0.68, 0.73, 0.95, 1.02])
    }
    for (const s of sides)
      b.beam([s * 0.322, 0, 0.38], [s * 0.322, 1, 0.38], 0.087, 0.038, 0xe9bb87)
    const lean = i % 2 ? -1 : 1
    if (!gone) b.beam([-0.255 * lean, 0.123, 0.387], [0.255 * lean, 0.868, 0.387], 0.077, 0.033, 0xdca76b)
    for (const y of gone ? [0.071] : [0.071, 0.919]) {
      b.beam([-0.282, y, 0.386], [0.282, y, 0.386], 0.083, 0.031, 0xbb8656)
      for (const x of [-0.18, 0.18])
        b.face([x - 0.012, y, 0.403], [x, y - 0.013, 0.403], [x + 0.012, y, 0.403], [x, y + 0.014, 0.403],
          0x655546, 'wood', null, [0.41, 0.59, 1.43, 1.88])
    }
    for (const s of sides) for (const y of [0.079, 0.916]) {
      const x = s * 0.322
      b.face([x - 0.01, y - 0.012, 0.401], [x + 0.01, y - 0.012, 0.401],
        [x + 0.01, y + 0.012, 0.401], [x - 0.01, y + 0.012, 0.401], 0x563f32)
    }
  })
}
function crate(b) {
  b.box(0, 0.494, 0, 0.702, 0.975, 0.702, 0x402719, null, 'wood')
  crateLid(b)
  crateSides(b)
}

export function placeCargo(root, loads, owner = root) {
  if (!loads.length) return
  const scene = objectsFor(owner)
  const shadows = floorShadows(root, 'Shadows under deliveries', loads.map(({ kind, r }) =>
    kind === 'barrel'
      ? [[0, 0, r * 4.18], [0, 0, r * 2.41]]
      : fourFeet(r * 4.03, r * 4.03, r * 0.66, r * 0.66, r * 1.36),
  ))
  const pieces = loads.map((p, i) => ({ p, shade: shadows[i] }))
  const pose = new T.Object3D()
  const axis = new T.Vector3(), up = new T.Vector3(0, 1, 0), slope = new T.Quaternion()
  for (const [kind, model] of [['barrel', cask], ['crate', crate]]) {
    const group = pieces.filter(({ p }) => p.kind === kind)
    if (!group.length) continue
    const b = new Frame(new T.Group())
    model(b)
    b.finish(b.g, stocks())
    const mesh = new T.InstancedMesh(b.g.children[0].geometry, stocks().wood, group.length)
    mesh.name = kind === 'barrel' ? 'Bound casks' : 'Packing cases'
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
    for (const [i, { p, shade }] of group.entries()) {
      const { x, y, z, r, h } = p
      const seed = rng(round(x * 13001 + z * 6197))
      const angle = kind === 'barrel' ? seed() * 2 * PI : 0
      const tint = mul(washes[Math.floor(seed() * washes.length)], 0.84 + 0.33 * seed())
      mesh.setColorAt(i, tint)
      let body = null
      function draw(X, Z, leanX = 0, leanZ = 0, yaw = 0) {
        const Y = y ?? heightAt(X, Z)
        if (y == null) slope.setFromUnitVectors(up, axis.set(-slopeAt(X, Z, 1, 0), 1, -slopeAt(X, Z, 0, 1)).normalize())
        else slope.identity()
        shade(X, Y + 0.007, Z, angle + yaw, slope)
        const tilt = hypot(leanX, leanZ)
        pose.position.set(X, Y + 0.86 * r * sin(tilt), Z)
        pose.quaternion.copy(slope)
        if (tilt) pose.rotateOnAxis(axis.set(leanZ / tilt, 0, -leanX / tilt), tilt)
        pose.rotateY(angle + yaw)
        pose.scale.set(r / 0.4, h, r / 0.4)
        // One that has been opened is drawn by its casing (src/hands/crate.js).
        if (body?.casing) {
          body.casing.put(root, pose.position, pose.quaternion)
          pose.scale.setScalar(0)
        }
        pose.updateMatrix()
        mesh.setMatrixAt(i, pose.matrix)
        mesh.instanceMatrix.needsUpdate = true
        mesh.boundingSphere = null
      }
      draw(x, z)
      if (!p.fixed) scene.add({ ...p, tint, draw, bind: (b) => (body = b) })
    }
  }
}

// A bale sewn in canvas and corded: w by d and h high, standing at the
// origin. The sides belly out, the cords are sunk in the cloth, the sewn
// corners stick out as ears and a merchant's mark is stencilled on two
// faces. The mark is invented.
function baleShape(x, y, z) {
  const at = (v, n) => abs(abs(v) - n) < 1e-6
  const corner = at(x, 1) && at(y, 1) && at(z, 1) ? 1.1 : 1
  const top = at(y, 1) && y > 0
  return [
    x * (0.9 + 0.1 * (1 - y * y) * (1 - z * z) - (z === 0 && at(x, 1) ? 0.07 : 0)) * corner,
    y < -0.999 ? -1 : y * (0.93 + 0.07 * (1 - x * x) * (1 - z * z) - (top && (at(x, 0.5) || z === 0) ? 0.08 : 0)),
    z * (0.9 + 0.1 * (1 - x * x) * (1 - y * y) - (at(x, 0.5) && at(z, 1) ? 0.07 : 0)) * corner,
  ]
}
let sack
function baleGeometry() {
  if (sack) return sack
  sack = new T.BoxGeometry(2, 2, 2, 4, 4, 4)
  const p = sack.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...baleShape(p.getX(i), p.getY(i), p.getZ(i)))
  sack.computeVertexNormals()
  return sack
}
export function baleModel(b, w, h, d, c, cord = 0x6a5a40) {
  b.add(baleGeometry(), 0, h / 2, 0, w / 2, h / 2, d / 2, c, null, 'cloth', [Math.max(w, d) / 0.54, h / 0.45])
  const put = ([x, y, z]) => [(x * w) / 2, ((y + 1) * h) / 2, (z * d) / 2]
  // A point of the surface, lifted a little along one axis.
  const over = (x, y, z, axis, sign) => {
    const v = baleShape(x, y, z)
    v[axis] += sign * 0.012
    return v
  }
  // Two cords go round from front to back and one from side to side. Each
  // is a flat strip over the two upright faces and the top.
  const loop = (faces, across) => {
    for (const face of faces)
      for (let i = 0; i < 4; i++) {
        const p = face(-1 + i / 2), q = face(-0.5 + i / 2)
        const off = (v, k) => put(v.map((n, j) => n + across[j] * k))
        b.face(off(p, -0.035), off(q, -0.035), off(q, 0.035), off(p, 0.035), cord, 'cloth')
      }
  }
  for (const x of [-0.5, 0.5])
    loop([(t) => over(x, t, 1, 2, 1), (t) => over(x, 1, -t, 1, 1), (t) => over(x, -t, -1, 2, -1)], [1, 0, 0])
  loop([(t) => over(-1, t, 0, 0, -1), (t) => over(t, 1, 0, 1, 1), (t) => over(1, -t, 0, 0, 1)], [0, 0, 1])
  // The corners of the cloth, left out where it was sewn up.
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      for (const y of [-1, 1]) {
        const [u, v, t] = baleShape(x, y, z)
        const tip = put([u + x * 0.09, y > 0 ? v + 0.09 : v, t + z * 0.09])
        const a = put([u - x * 0.2, v, t]), e = put([u, v - y * 0.2, t]), f = put([u, v, t - z * 0.2])
        const tone = mul(c, y > 0 ? 1.04 : 0.86)
        for (const [p, q] of [[a, e], [e, f], [f, a]]) b.face(p, q, tip, tip, tone, 'cloth')
      }
  // The mark: a staff with a crossbar and pennon on a forked foot.
  const strokes = [[0, -0.42, 0, 0.5], [-0.24, 0.16, 0.24, 0.16], [0, 0.5, -0.24, 0.16],
    [-0.2, -0.56, 0, -0.36], [0.2, -0.56, 0, -0.36], [0.08, 0.34, 0.26, 0.34]]
  for (const z of [-1, 1])
    for (const [x, y, X, Y] of strokes) {
      const len = hypot(X - x, Y - y), nx = ((y - Y) / len) * 0.028, ny = ((X - x) / len) * 0.028
      for (let i = 0; i < 2; i++) {
        const at = (k, s) => put(over((x + ((X - x) * k) / 2 + s * nx) * z, y + ((Y - y) * k) / 2 + s * ny, z, 2, z))
        b.face(at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1), 0x2e2620, 'cloth')
      }
    }
}

// The same cask and packing case, for builders that keep their own
// instanced batches (src/london/loose/models.js).
export { cask as caskModel, crate as crateModel, crateLid, crateSides }

export function streetCargo(district, road, limits, goods, folk) {
  placeCargo(district.root, cargoSites(district, road, limits, goods, folk))
}
