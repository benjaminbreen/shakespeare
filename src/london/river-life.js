// The craft that lie at the stairs and in the Pool, and the swans and
// ducks on the river. Everything here is in Bankside's own numbers, the
// frame of the group that holds the reach (src/world/thames.js); places
// are written in the City's numbers and turned with toLocal.
//
// London Bridge stopped every masted sea-going ship. Above it the river
// belonged to wherries, western barges, lighters, private barges and
// fishing boats; below it, in the Pool, ships lay at their moorings in
// tiers. See notes/river-craft.md for the evidence.
//
// Each kind of moored craft is one instanced mesh for the reach above the
// bridge and one for the Pool, so a view costs one draw per kind in sight.
// Every hull is registered for the swimmer and the camera.
import * as T from 'three'
import { toLocal } from '../world/thames.js'
import { surfaceAt, registerHull, hulls, level } from '../thames-water.js'
import { bridgeZ } from '../bridge/plan.js'
import {
  Batch, vessel, roughly, wherry, westernBarge, lighter, peterBoat, privateBarge, hoy, shipsBoat, tiltBoat, ship,
} from '../reach.js'

const { PI, sin, cos, atan2, hypot, min, max, abs } = Math
// Bow directions in the City's terms: towards the City (n), towards
// Bankside (s), upstream (w) and downstream (e).
const bows = { n: PI, s: 0, w: -PI / 2, e: PI / 2 }
const bridge = toLocal(0, bridgeZ)[0]

function seeded(key) {
  let s = key >>> 0 || 1
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
}

// The north wall's face and Bankside's quay line, as distances out.
const wall = -261.1
// Wherries lie nosed in at a stair, in a row either side of it, clear of
// the stair itself and of anyone swimming in to it.
function stairs(list, z0, west, east, r, opts = {}) {
  const { kinds = ['empty', 'empty', 'waiting'], gap = 3.3, x = wall - 3.95 } = opts
  for (const [side, count] of [[-1, west], [1, east]]) {
    for (let i = 0; i < count; i++) {
      const z = z0 + side * (gap + i * 1.78 + r() * 0.12)
      const [lx, lz] = toLocal(x - r() * 0.5, z)
      list.push({ kind: kinds[Math.floor(r() * kinds.length)], x: lx, z: lz, yaw: bows.n + (r() - 0.5) * 0.12, tie: side })
    }
  }
}
// The same on Bankside, where the quay line is z = 0 in its own numbers.
function bankStairs(list, x0, side, count, r) {
  for (let i = 0; i < count; i++) {
    const x = x0 + side * i * 1.78
    list.push({ kind: r() < 0.35 ? 'waiting' : 'empty', x, z: -4.1 - r() * 0.3, yaw: bows.s + (r() - 0.5) * 0.1, bank: true })
  }
}

// Where everything lies. `x, z` are Bankside's numbers, `yaw` its heading.
export function fleetPlan() {
  const r = seeded(1593)
  const wherries = []
  stairs(wherries, -194, 3, 2, r) // Paul's Wharf; the playable wherry lies at the stair itself
  stairs(wherries, -117, 3, 2, r) // Queenhithe
  stairs(wherries, -31, 3, 3, r) // Old Swan stairs, above the bridge
  stairs(wherries, 77, 2, 3, r) // Billingsgate
  stairs(wherries, 264, 2, 2, r) // Tower Stairs
  bankStairs(wherries, -3.05, -1, 2, r) // Bankside's west stairs
  bankStairs(wherries, 32.4, 1, 3, r) // and its east stairs
  bankStairs(wherries, 18.7, 1, 2, r) // beside the stepped wharf east of them
  const at = (x, z, bow, extra = {}) => {
    const [lx, lz] = toLocal(x, z)
    return { x: lx, z: lz, yaw: bows[bow] + (extra.turn || 0), ...extra }
  }
  return {
    wherries,
    // Queenhithe, the old harbour for the corn and malt of the western barges.
    barges: [at(wall - 7.2, -133.9, 'n'), at(wall - 7.4, -137.7, 'n', { turn: 0.03 }), at(wall - 7.1, -67.2, 'n')],
    lighters: [at(wall - 1.85, -86, 'w'), ...[[250, -40.4], [286, -55.2]].map(([x, z]) => ({ x, z, yaw: bows.w }))],
    // The Earl of Pembroke's barge at the water gate of Baynard's Castle.
    privateBarge: [at(-282.4, -289.5, 'w')],
    peterBoats: [{ x: -95, z: -14, yaw: 2.6 }, { x: -128, z: -11.5, yaw: 2.2 }, { ...at(-266.5, -240, 'w', { turn: 0.4 }) }],
    // The Pool: ships head to the tide in tiers, a little apart.
    ships: [[250, -45], [285, -40], [326, -56], [420, -48]].map(([x, z], i) => ({ x, z, yaw: bows.w + (i % 2 ? 0.03 : -0.02) })),
    barks: [[250, -54.5], [326, -46], [372, -52]].map(([x, z]) => ({ x, z, yaw: bows.w + 0.02, scale: 0.82 })),
    colliers: [[285, -50.5], [372, -42]].map(([x, z]) => ({ x, z, yaw: bows.w - 0.02, scale: 0.86 })),
    hoys: [
      ...[[196, -16], [238, -18], [302, -15.5]].map(([x, z]) => ({ x, z, yaw: bows.w + 0.05 })),
      // Smacks from the oyster grounds and the fishing towns off Billingsgate.
      ...[[219, -86], [226.5, -85], [241, -86.5], [248, -85.5]].map(([x, z]) => ({ x, z, yaw: bows.w - 0.04, scale: 0.62 })),
    ],
    boats: [[263, -45], [298.5, -40.6], [339.5, -56], [262, -50.2], [432, -48]].map(([x, z], i) => ({ x, z, yaw: bows.w + 0.2 * sin(i * 2.3) })),
    tiltBoats: [at(wall - 1.6, 92.5, 'e')],
  }
}

// The eye, in these numbers, as of the last frame drawn.
const eye = new T.Vector3(1e6, 0, 1e6)
const near = 55

// An instanced mesh of one kind for each part of the river, bobbing.
// Kinds with many boats have a coarse build too; each frame the boats
// near the eye take the full one.
function moor(group, make, spots, name, lod = false) {
  const built = make()
  const geometry = built.geometry, hull = built.userData.hull
  const far = lod ? roughly(make).geometry : null
  const out = []
  for (const part of [spots.filter((s) => s.x < bridge), spots.filter((s) => s.x >= bridge)]) {
    if (!part.length) continue
    const mesh = new T.InstancedMesh(geometry, vessel, part.length)
    mesh.name = name
    group.add(mesh)
    let distant = null
    if (far) {
      distant = new T.InstancedMesh(far, vessel, part.length)
      distant.name = name + ' (far)'
      group.add(distant)
    }
    const bodies = part.map((s) => {
      const o = new T.Object3D()
      o.position.set(s.x, 0, s.z)
      o.rotation.order = 'YXZ'
      o.rotation.y = s.yaw
      o.scale.setScalar(s.scale || 1)
      return { o, s, p: (s.x * 7.13 + s.z * 3.7) % (2 * PI) }
    })
    out.push({ mesh, distant, bodies, hull, ready: false })
  }
  return out
}

function settle(fleet, t, register) {
  for (const part of fleet) {
    const { mesh, distant, bodies, hull } = part
    let a = 0, b = 0
    for (let i = 0; i < bodies.length; i++) {
      const { o, s, p } = bodies[i]
      const k = s.scale || 1
      const l = hull.length * k * 0.6, w = hull.beam * k
      const fx = sin(o.rotation.y), fz = cos(o.rotation.y)
      const { x, z } = o.position
      const bow = surfaceAt(x + fx * l, z + fz * l, t), stern = surfaceAt(x - fx * l, z - fz * l, t)
      const port = surfaceAt(x + fz * w, z - fx * w, t), star = surfaceAt(x - fz * w, z + fx * w, t)
      o.position.y = (bow + stern + port + star) * 0.25 - 0.006
      o.rotation.x = (stern - bow) / (2 * l)
      o.rotation.z = (port - star) / (2 * w)
      // A slow swing at the painter or the mooring.
      o.rotation.y = s.yaw + 0.022 * sin(0.21 * t + p) / k
      o.updateMatrix()
      const close = !distant || !part.ready || hypot(x - eye.x, z - eye.z) < near * k
      if (close) mesh.setMatrixAt(a++, o.matrix)
      if (distant && (!close || !part.ready)) distant.setMatrixAt(part.ready ? b++ : i, o.matrix)
      if (register) registerHull(register.next++, o, { length: hull.length, beam: hull.beam, height: hull.height })
    }
    if (!part.ready) {
      // Bound every boat once, so culling never loses one, then split.
      mesh.computeBoundingSphere()
      distant?.computeBoundingSphere()
      part.ready = true
      if (distant) {
        mesh.count = 0
        distant.count = bodies.length
      }
    } else if (distant) {
      mesh.count = a
      distant.count = b
      distant.instanceMatrix.needsUpdate = true
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

// Free-standing mooring posts off the stairs, each with the painters of
// the boats made fast to it.
function posts(group, wherries) {
  const m = new Batch()
  const groups = new Map()
  for (const w of wherries) {
    const key = `${Math.round(w.x / 12)}:${w.bank ? 'b' : 'n'}:${w.tie ?? 0}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(w)
  }
  for (const boats of groups.values()) {
    const end = boats.reduce((a, b) => (Math.abs(b.x - boats[0].x) > Math.abs(a.x - boats[0].x) ? b : a))
    const dir = Math.sign(end.x - boats[0].x) || (boats[0].tie ?? 1)
    const px = end.x + dir * 1.1
    const pz = boats[0].bank ? -1.1 : toLocal(wall - 0.9, 0)[1]
    const top = level + 1.25
    m.rod([px, level - 1.5, pz], [px, top, pz], 0.15, 0x3a2e26, 0.13, 6, true)
    m.rod([px, level - 0.06, pz], [px, level + 0.1, pz], 0.165, 0x2a2420, 0.165, 6)
    m.rod([px, top - 0.25, pz], [px, top - 0.15, pz], 0.15, 0x6a5a44, 0.15, 6)
    for (const b of boats) {
      const tipZ = b.z + cos(b.yaw) * 3.45, tipX = b.x + sin(b.yaw) * 3.45
      const mid = [(px + tipX) / 2, level + 0.6, (pz + tipZ) / 2]
      m.rod([px, top - 0.2, pz], mid, 0.014, 0x8a7a5a, 0.014, 3)
      m.rod(mid, [tipX, level + 0.92, tipZ], 0.014, 0x8a7a5a, 0.014, 3)
    }
  }
  const mesh = m.mesh('Mooring posts')
  group.add(mesh)
}

export function moorings(group) {
  const plan = fleetPlan()
  const kinds = { empty: [], waiting: [] }
  for (const w of plan.wherries) kinds[w.kind].push(w)
  const make = (f) => f
  const fleet = [
    ...moor(group, make(() => wherry('empty', 0)), kinds.empty, 'Moored wherries', true),
    ...moor(group, make(() => wherry('waiting', 2)), kinds.waiting, 'Watermen waiting', true),
    ...moor(group, make(() => westernBarge(false)), plan.barges, 'Moored western barges'),
    ...moor(group, make(() => lighter(false)), plan.lighters, 'Moored lighters'),
    ...moor(group, make(() => privateBarge()), plan.privateBarge, 'Private barge'),
    ...moor(group, make(() => peterBoat(true)), plan.peterBoats, 'Peter-boats'),
    ...moor(group, make(() => ship({ ensign: 'george' })), plan.ships, 'Ships'),
    ...moor(group, make(() => ship({ ensign: 'striped' })), plan.barks, 'Barks'),
    ...moor(group, make(() => ship({ ensign: 'george', coal: true })), plan.colliers, 'Colliers'),
    ...moor(group, make(() => hoy()), plan.hoys, 'Hoys and smacks', true),
    ...moor(group, make(() => shipsBoat()), plan.boats, "Ships' boats"),
    ...moor(group, make(() => tiltBoat()), plan.tiltBoats, 'Tilt-boat'),
  ]
  posts(group, plan.wherries)
  return { fleet, settle: (t, register) => settle(fleet, t, register) }
}

// ---------------------------------------------------------------------------
// Swans. Visitors in the 1590s remarked on the number of swans on the
// Thames at London. Mute swans in pairs with their grey cygnets of the
// year, and small flocks of adults, near both banks and by the starlings.
const swanTime = { value: 0 }
function featherMaterial() {
  const m = new T.MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = (s) => {
    s.uniforms.swanTime = swanTime
    s.vertexShader = `
      uniform float swanTime;
      attribute vec2 rig;
      attribute vec2 bird;
      varying float hen;
    ` + s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      // bird.x: phase; bird.y: 1 for a mallard duck. rig.x: weight of
      // the neck's bend, rig.y: 1 on the bill.
      hen = bird.y * (1. - rig.y);
      float feed = smoothstep(.82, .97, sin(swanTime * .19 + bird.x * 6.283));
      float a = rig.x * (feed * 2.05 + .12 * sin(swanTime * .7 + bird.x * 9.));
      vec2 q = transformed.yz - vec2(.17, .3);
      transformed.yz = vec2(.17, .3) + vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
      float turn = rig.x * .35 * sin(swanTime * .23 + bird.x * 4.);
      transformed.x += turn * (transformed.z - .3) * .6;
    `)
    s.fragmentShader = 'varying float hen;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .27, .18), hen * .9);
    `)
  }
  return m
}

// Built with the bow towards +z and the waterline at y = 0.
function swanBody(m) {
  const white = 0xeeeae0
  const n = 9, around = 8
  const ring = (k) => {
    const t = k / (n - 1)
    const z = -0.56 + t * 0.98
    const w = 0.235 * Math.max(0.12, sin(PI * (0.06 + 0.86 * t))) ** 0.7
    const h = 0.25 * Math.max(0.16, sin(PI * (0.08 + 0.84 * t))) ** 0.8
    const c = 0.05 + 0.15 * (1 - t) ** 3 + 0.04 * sin(PI * min(1, t * 1.3))
    return Array.from({ length: around }, (_, i) => {
      const a = (i / around) * 2 * PI
      const up = sin(a) > 0 ? 1 + 0.18 * sin(PI * t) : 1
      return [w * cos(a), c + h * sin(a) * up * 0.62, z]
    })
  }
  const rings = Array.from({ length: n }, (_, k) => ring(k))
  m.tag = 0
  for (let k = 0; k < n - 1; k++)
    for (let i = 0; i < around; i++) {
      const j = (i + 1) % around
      m.quad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i], white)
    }
  // Folded wings, a little raised over the back.
  for (const s of [-1, 1]) {
    m.tri([s * 0.05, 0.25, 0.2], [s * 0.21, 0.2, -0.05], [s * 0.04, 0.27, -0.42], 0xf3f0e8)
    m.tri([s * 0.21, 0.2, -0.05], [s * 0.12, 0.2, -0.44], [s * 0.04, 0.27, -0.42], 0xe2ddd2)
  }
  // The neck in its S, the head and the bill.
  const neck = [[0, 0.16, 0.3], [0, 0.32, 0.39], [0, 0.47, 0.4], [0, 0.58, 0.36], [0, 0.645, 0.37]]
  for (let i = 0; i < neck.length - 1; i++) {
    m.tag = (i + 1) / neck.length
    m.rod(neck[i], neck[i + 1], 0.06 - i * 0.006, white, 0.054 - i * 0.006, 6)
  }
  m.tag = 1
  m.rod([0, 0.64, 0.33], [0, 0.625, 0.47], 0.045, white, 0.036, 6, true)
  m.rod([0, 0.632, 0.43], [0, 0.618, 0.485], 0.03, 0x1c1816, 0.026, 5, true)
  m.pivot = 1
  m.rod([0, 0.615, 0.47], [0, 0.565, 0.6], 0.027, 0xc8602c, 0.01, 5, true)
  m.rod([0, 0.575, 0.575], [0, 0.563, 0.603], 0.012, 0x1c1816, 0.006, 4)
  m.pivot = 0
  m.tag = 1
  for (const s of [-1, 1]) m.rod([s * 0.03, 0.63, 0.44], [s * 0.032, 0.63, 0.45], 0.008, 0x1c1816, 0.008, 3)
  m.tag = 0
}

function duckBody(m) {
  const n = 6, around = 7
  const rings = Array.from({ length: n }, (_, k) => {
    const t = k / (n - 1)
    const z = -0.24 + t * 0.44
    const w = 0.11 * Math.max(0.15, sin(PI * (0.05 + 0.9 * t))) ** 0.7
    const h = 0.1 * Math.max(0.2, sin(PI * (0.08 + 0.84 * t)))
    return Array.from({ length: around }, (_, i) => {
      const a = (i / around) * 2 * PI
      return [w * cos(a), 0.04 + 0.05 * (1 - t) ** 3 + h * sin(a) * 0.7, z]
    })
  })
  for (let k = 0; k < n - 1; k++)
    for (let i = 0; i < around; i++) {
      const j = (i + 1) % around
      const tone = k === 0 ? 0x2a2624 : k === n - 2 ? 0x6a3a2a : 0x948e84
      m.quad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i], tone)
    }
  m.rod([0, 0.1, 0.17], [0, 0.2, 0.19], 0.04, 0xe8e4da, 0.04, 5)
  m.rod([0, 0.19, 0.17], [0, 0.26, 0.21], 0.045, 0x2a5236, 0.04, 6, true)
  m.pivot = 1
  m.rod([0, 0.24, 0.24], [0, 0.225, 0.31], 0.017, 0xb8a03a, 0.012, 4, true)
  m.pivot = 0
}

function flock(group, build, birds, name) {
  const m = new Batch(true)
  build(m)
  const geometry = m.geometry()
  const mesh = new T.InstancedMesh(geometry, featherMaterial(), birds.length)
  mesh.name = name
  mesh.frustumCulled = false
  const phase = new Float32Array(birds.length * 2)
  birds.forEach((b, i) => {
    phase[2 * i] = b.phase
    phase[2 * i + 1] = b.hen ? 1 : 0
    mesh.setColorAt(i, new T.Color(b.tint ?? 0xffffff))
  })
  geometry.setAttribute('bird', new T.InstancedBufferAttribute(phase, 2))
  group.add(mesh)
  return mesh
}

// Homes of the groups in Bankside's numbers, with how many adults and
// cygnets. They keep near the banks and the starlings, out of the lanes
// the boats use in mid-river and the wherry's crossing.
const swanHomes = [
  // North bank, above the bridge
  [toLocal(-266, -150), 2, 3], [toLocal(-267, -232), 3, 0], [toLocal(-266.5, -75), 2, 2], [toLocal(-266, -48), 3, 0],
  // South bank
  [[-110, -10], 2, 3], [[-30, -9.5], 3, 0], [[63, -11], 2, 3], [[95, -9], 3, 0], 
  // Above and below the starlings
  [[136, -24], 3, 0], [[134, -58], 2, 2], [[168, -36], 2, 3],
  // The Pool, near the banks
  [[205, -8], 2, 0], [[285, -90], 2, 0],
]
const duckHomes = [[[-60, -7], 4], [toLocal(-264, -160), 3], [[120, -9], 3], [toLocal(-264.5, -98), 3]]

function birdsFor(homes, r, duck) {
  const out = []
  homes.forEach(([home, adults, young = 0], g) => {
    for (let i = 0; i < adults + young; i++) {
      out.push({
        home, group: g, x: home[0] + (r() - 0.5) * 5, z: home[1] + (r() - 0.5) * 3, heading: r() * 2 * PI,
        phase: r(), speed: (duck ? 0.18 : 0.12) + r() * 0.08, young: i >= adults, hen: duck && i % 2 === 1,
        tint: i >= adults ? 0x8e8a84 : 0xffffff, scale: duck ? 1 : i >= adults ? 0.9 : 0.96 + r() * 0.1, vx: 0, vz: 0,
      })
    }
  })
  return out
}

export function wildfowl(group, movers) {
  const r = seeded(1066)
  const swans = birdsFor(swanHomes, r, false)
  const ducks = birdsFor(duckHomes, r, true)
  const swanMesh = flock(group, swanBody, swans, 'Mute swans')
  // The swans are always drawn when the river is, so they note the eye.
  swanMesh.onBeforeRender = (renderer, scene, camera) => {
    eye.setFromMatrixPosition(camera.matrixWorld)
    group.worldToLocal(eye)
  }
  const duckMesh = flock(group, duckBody, ducks, 'Mallard')
  const o = new T.Object3D()
  o.rotation.order = 'YXZ'
  function step(list, mesh, t, dt) {
    for (let i = 0; i < list.length; i++) {
      const b = list[i]
      // Each group wanders slowly about its home; the young keep close.
      const g = b.group * 1.7 + (list === ducks ? 40 : 0)
      const tx = b.home[0] + 6 * sin(t * 0.017 + g) + 2.2 * sin(t * 0.041 + g * 3) + (i % 3) * 1.1 - 1.1
      const tz = b.home[1] + 1.6 * sin(t * 0.023 + g * 2) + ((i % 2) - 0.5) * 1.3
      let ax = tx - b.x, az = tz - b.z
      const d = hypot(ax, az)
      const want = min(b.speed, d * 0.08)
      ax = d > 0.01 ? (ax / d) * want : 0
      az = d > 0.01 ? (az / d) * want : 0
      // Give way to boats under way, and to one another.
      for (const m of movers()) {
        const dx = b.x - m.x, dz = b.z - m.z, q = dx * dx + dz * dz
        if (q > 100 || q < 1e-4) continue
        const k = (1 - Math.sqrt(q) / 10) * 1.1 / Math.sqrt(q)
        ax += dx * k
        az += dz * k
      }
      for (let j = Math.max(0, i - 6); j < min(list.length, i + 6); j++) {
        if (j === i) continue
        const dx = b.x - list[j].x, dz = b.z - list[j].z, q = dx * dx + dz * dz
        if (q < 1.4 && q > 1e-4) {
          ax += (dx / q) * 0.05
          az += (dz / q) * 0.05
        }
      }
      const k = 1 - Math.exp(-dt * 0.8)
      b.vx += (ax - b.vx) * k
      b.vz += (az - b.vz) * k
      b.x += b.vx * dt
      b.z += b.vz * dt
      const v = hypot(b.vx, b.vz)
      if (v > 0.03) {
        const a = atan2(b.vx, b.vz)
        b.heading += atan2(sin(a - b.heading), cos(a - b.heading)) * min(1, dt * 1.2)
      } else b.heading += 0.02 * dt * sin(t * 0.1 + b.phase * 7)
      const y = surfaceAt(b.x, b.z, t)
      const fx = sin(b.heading), fz = cos(b.heading)
      o.position.set(b.x, y - 0.03, b.z)
      o.rotation.set((surfaceAt(b.x - fx * 0.4, b.z - fz * 0.4, t) - surfaceAt(b.x + fx * 0.4, b.z + fz * 0.4, t)) * 1.2, b.heading, 0)
      o.scale.setScalar(b.scale)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return function update(t, dt) {
    swanTime.value = t
    const step0 = Math.min(0.1, dt || 0)
    step(swans, swanMesh, t, step0)
    step(ducks, duckMesh, t, step0)
  }
}

export { hulls }
