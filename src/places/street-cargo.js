// A street's loose deliveries belong to the addresses where they start.
// Each shop uses its own random sequence, independent of the street plan.
import * as T from 'three'
import { rng } from '../motion.js'
import { contact } from '../inn.js'
import { objectsFor } from '../things/scene.js'
import { heightAt, slopeAt } from '../world/ground.js'
import { inside } from '../world/limits.js'
import { Frame, mul, stocks } from './craft.js'

const { abs, cos, sin, PI, min, max, round, hypot } = Math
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
function cask(b) {
  const n = 16, arc = 2 * PI / n
  const radius = h => 0.4 - 0.224 * (h - 0.5) ** 2
  const at = (i, y, r = radius(y)) => [sin(i * arc) * r, y, cos(i * arc) * r]
  const dye = [0xd59a58, 0xb67544, 0xc88a4a, 0xe1a568, 0xb37746]
  const bands = [0.067, 0.297, 0.703, 0.933]
  for (let i = 0; i < n; i++) {
    const oak = dye[i % 5]
    const stave = (a, top, aTone, bTone) => {
      b.face(at(i + 1, a), at(i + 1, top), at(i, top), at(i, a), oak, 'wood',
        [0.7 * (top - a), 0.18, i * 0.17], [aTone, bTone, bTone * 0.77, aTone * 0.77])
      const { uv } = b.bins.get('wood')
      for (let k = uv.length - 8; k < uv.length; k += 2) uv[k] += a * 0.7
    }
    const strip = (y, r, h, t, c, shade) =>
      b.face(at(i, y, r), at(i + 1, y, r), at(i + 1, h, t), at(i, h, t), c, 'wood', [0.07, 0.02], shade)
    // The hoops replace the wood underneath. Model the thin upper bevel,
    // and bake the dirt trapped at the iron into the next length of stave.
    let from = 0
    for (let j = 0; j <= bands.length; j++) {
      const to = j === bands.length ? 1 : bands[j] - 0.024
      const low = j ? 0.96 : 0.36, high = j === bands.length ? 1.15 : 0.72
      if (j === 2) {
        stave(from, 0.5, low, 1.05)
        stave(0.5, to, 1.05, high)
      } else stave(from, to, low, high)
      if (j === bands.length) break
      const lip = to + 0.047
      strip(to, radius(to), to + 0.005, radius(to) + 0.01, 0x342720)
      strip(to + 0.005, radius(to) + 0.01, lip, radius(lip) + 0.01,
        i === j * 4 ? 0x66524a : 0x504643, [0.62, 0.62, 1.1, 1])
      from = lip + 0.005
      strip(lip, radius(lip) + 0.01, from, radius(from), 0x98816a)
    }
    // The cut ends surround the recessed head. No diagonal grain across it.
    b.face(at(i, 1), at(i + 1, 1), at(i + 1, 1, 0.316), at(i, 1, 0.316), oak)
    b.face(at(i, 1, 0.316), at(i + 1, 1, 0.316), at(i + 1, 0.951, 0.316), at(i, 0.951, 0.316),
      oak, 'wood', null, [0.83, 0.94, 0.31, 0.24])
  }
  // Cut parallel planks just past the inside of the rim, with narrow joints.
  const end = z => Math.sqrt(0.322 ** 2 - z ** 2)
  const board = (a, z, color, shade) => {
    const A = end(a), B = end(z)
    b.face([-A, 0.956, a], [A, 0.956, a], [B, 0.956, z], [-B, 0.956, z],
      color, 'wood', [A + B, 1.5 * (a - z), a], shade)
  }
  for (let i = 0; i < 12; i++) {
    const a = 0.32 * cos(i * PI / 12), z = 0.32 * cos((i + 1) * PI / 12)
    const seam = i % 2 && i < 11
    board(a, seam ? z + 0.006 : z, dye[Math.floor(i / 2) % 5], i % 2 ? [1, 1, 0.82, 0.82] : [0.96, 0.96, 1, 1])
    if (seam) board(z + 0.006, z, 0x56331c)
  }
  b.cyl(0, 0.5, 0.403, 0.04, 0.045, 0.023, 0x543620, 8, [PI / 2, 0, 0], 'wood')
  b.cyl(0, 0.5, 0.416, 0.032, 0.034, 0.01, 0xd09b60, 8, [PI / 2, 0, 0], 'wood')
}

function crate(b) {
  b.box(0, 0.494, 0, 0.702, 0.975, 0.702, 0x704527, null, 'wood')
  for (let j = -2; j <= 2; j++)
    b.box(0, 0.968, j * 0.145, 0.734, 0.037, 0.141, mul(0xd99b5a, 1 + 0.09 * j), null, 'wood')
  for (const sign of sides) {
    b.box(0.318 * sign, 0.984, 0, 0.093, 0.05, 0.768, 0xe2ac69, null, 'wood')
    for (const z of [-0.296, 0, 0.296]) {
      const x = 0.318 * sign
      b.face([x - 0.01, 1.011, z + 0.01], [x + 0.01, 1.011, z + 0.01],
        [x + 0.01, 1.011, z - 0.01], [x - 0.01, 1.011, z - 0.01], 0x614536)
    }
  }
  for (let i = 0; i < 4; i++) b.local(0, 0, 0, i * PI / 2, () => {
    // The battens cover the ends of the planks. Just the fronts and
    // the shadow lines between them need to be drawn.
    for (let j = 0; j < 5; j++) {
      const y = 0.006 + j * 0.192, top = y + 0.185
      b.face([-0.355, y, 0.37], [0.355, y, 0.37], [0.355, top, 0.37], [-0.355, top, 0.37],
        j % 2 ? 0xd19a5c : 0xc3884d, 'wood', [0.46, 0.22, 0.18 * j], [0.68, 0.73, 0.95, 1.02])
    }
    for (const s of sides)
      b.beam([s * 0.322, 0, 0.38], [s * 0.322, 1, 0.38], 0.087, 0.038, 0xf0b978)
    b.beam([-0.28, 0.074, 0.38], [0.28, 0.917, 0.38], 0.074, 0.037, 0xdda663)
    for (const s of sides) for (const y of [0.079, 0.916]) {
      const x = s * 0.322
      b.face([x - 0.01, y - 0.012, 0.401], [x + 0.01, y - 0.012, 0.401],
        [x + 0.01, y + 0.012, 0.401], [x - 0.01, y + 0.012, 0.401], 0x563f32)
    }
  })
}

export function placeCargo(root, loads, owner = root) {
  if (!loads.length) return
  const scene = objectsFor(owner)
  const shadows = contact(root, 1, 1, 0, loads.length)
  shadows.name = 'Shadows under deliveries'
  const frame = new T.Matrix4(), pose = new T.Object3D()
  const axis = new T.Vector3(), up = new T.Vector3(0, 1, 0), slope = new T.Quaternion()
  let index = 0
  for (const [kind, model] of [['barrel', cask], ['crate', crate]]) {
    const pieces = loads.filter(p => p.kind === kind)
    if (!pieces.length) continue
    const b = new Frame(new T.Group())
    model(b)
    b.finish(b.g, stocks())
    const mesh = new T.InstancedMesh(b.g.children[0].geometry, stocks().wood, pieces.length)
    mesh.name = kind === 'barrel' ? 'Bound casks' : 'Packing cases'
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
    for (const [i, p] of pieces.entries()) {
      const { x, y, z, r, h } = p
      const seed = rng(round(x * 13001 + z * 6197))
      const angle = kind === 'barrel' ? seed() * 2 * PI : 0
      mesh.setColorAt(i, mul(washes[Math.floor(seed() * washes.length)], 0.84 + 0.33 * seed()))
      const shade = index++
      const spread = r * (kind === 'barrel' ? 3.35 : 4.03)
      function draw(X, Z, leanX = 0, leanZ = 0, yaw = 0) {
        const Y = y ?? heightAt(X, Z)
        if (y == null) slope.setFromUnitVectors(up, axis.set(-slopeAt(X, Z, 1, 0), 1, -slopeAt(X, Z, 0, 1)).normalize())
        else slope.identity()
        pose.position.set(X, Y + 0.007, Z)
        frame.compose(pose.position, slope, axis.set(spread, 1, spread))
        shadows.setMatrixAt(shade, frame)
        shadows.instanceMatrix.needsUpdate = true
        shadows.boundingSphere = null
        const tilt = hypot(leanX, leanZ)
        pose.position.y = Y + 0.86 * r * sin(tilt)
        pose.quaternion.copy(slope)
        if (tilt) pose.rotateOnAxis(axis.set(leanZ / tilt, 0, -leanX / tilt), tilt)
        pose.rotateY(angle + yaw)
        pose.scale.set(r / 0.4, h, r / 0.4)
        pose.updateMatrix()
        mesh.setMatrixAt(i, pose.matrix)
        mesh.instanceMatrix.needsUpdate = true
        mesh.boundingSphere = null
      }
      draw(x, z)
      if (!p.fixed) scene.add({ ...p, draw })
    }
  }
}

export function streetCargo(district, road, limits, goods, folk) {
  placeCargo(district.root, cargoSites(district, road, limits, goods, folk))
}
