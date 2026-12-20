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
  const at = (i, h) => [sin(i * arc) * radius(h), h, cos(i * arc) * radius(h)]
  const dye = [0xd99450, 0xbb713e, 0xc87b3a, 0xdf9854, 0xac673b]
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 4; j++) {
      const u = j / 4, v = u + 0.25
      b.face(at(i + 1, u), at(i + 1, v), at(i, v), at(i, u), dye[i % 5], 'wood', [0.16, 0.2], [1, 1, 0.82, 0.82])
      // Continue the grain through the bend in each stave.
      const { uv } = b.bins.get('wood')
      for (let k = uv.length - 8; k < uv.length; k += 2) {
        uv[k] += j * 0.16
        uv[k + 1] += i * 0.21
      }
    }
  }
  for (const y of [0.067, 0.297, 0.703, 0.933]) {
    b.cyl(0, y, 0, radius(y + 0.027) + 0.012, radius(y - 0.027) + 0.012, 0.054, 0x453632, n, null, 'wood')
    b.cyl(0, y + 0.025, 0, radius(y + 0.025) + 0.014, radius(y + 0.025) + 0.014, 0.006, 0x928071, n, null, 'wood')
  }
  b.cyl(0, 0.987, 0, 0.344, 0.344, 0.025, 0xbe874b, n, null, 'wood')
  for (const z of [-0.21, -0.07, 0.07, 0.21]) {
    b.box(0, 1, z, 2 * Math.sqrt(0.335 ** 2 - z ** 2), 0.001, 0.006, 0x684428, null, 'wood')
  }
  b.cyl(0, 0.5, 0.411, 0.033, 0.034, 0.03, 0x8a5028, 10, [PI / 2, 0, 0], 'wood')
}

function crate(b) {
  b.box(0, 0.494, 0, 0.702, 0.975, 0.702, 0x704527, null, 'wood')
  for (let j = -2; j <= 2; j++)
    b.box(0, 0.975, j * 0.145, 0.734, 0.05, 0.141, mul(0xd99b5a, 1 + 0.09 * j), null, 'wood')
  for (let i = 0; i < 4; i++) b.local(0, 0, 0, i * PI / 2, () => {
    for (let j = 0; j < 5; j++)
      b.box(0, 0.098 + j * 0.192, 0.355, 0.712, 0.185, 0.031, j % 2 ? 0xcf9054 : 0xc48649, null, 'wood')
    for (const s of sides)
      b.beam([s * 0.322, 0, 0.38], [s * 0.322, 1, 0.38], 0.087, 0.038, 0xf0b978)
    b.beam([-0.28, 0.074, 0.38], [0.28, 0.917, 0.38], 0.074, 0.037, 0xdda663)
    for (const s of sides) for (const y of [0.079, 0.916])
      b.box(s * 0.322, y, 0.401, 0.018, 0.023, 0.004, 0x563f32, null, 'wood')
  })
}

export function placeCargo(root, loads) {
  if (!loads.length) return
  const scene = objectsFor(root)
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
      mesh.setColorAt(i, mul(seed() < 0.48 ? 0xfff6e5 : 0xc7c6bf, 0.89 + 0.32 * seed()))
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
      scene.add({ ...p, draw })
    }
  }
}

export function streetCargo(district, road, limits, goods, folk) {
  placeCargo(district.root, cargoSites(district, road, limits, goods, folk))
}
