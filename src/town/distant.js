import * as T from 'three'
import { arcTime, bearing, stepRate, supportTime } from '../players/footing.js'
import { measure } from '../players/measure.js'
import { forWork } from './folk.js'

// Radii and the main colour of the goods in wares.js. The last flag is
// for goods held in one hand, leaving the other arm free to swing.
const stock = {
  porter: [0.211, 0.149, 0.148, 0xd4b480],
  carrier: [0.145, 0.072, 0.095, 0xf6dfaf, true],
  apple: [0.2, 0.111, 0.15, 0xeab265],
  bread: [0.2, 0.111, 0.15, 0xc88c44],
  mercer: [0.222, 0.096, 0.09, 0x314671],
  apothecary: [0.052, 0.096, 0.052, 0xf4e6c6, true],
  goldsmith: [0.037, 0.1, 0.037, 0xdad7ce, true],
  ballad: [0.148, 0.155, 0.018, 0xffebbd, true],
  books: [0.18, 0.112, 0.14, 0x803c26],
}
const held = {
  basket: [0.139, 0.143, 0.114, 0xa88a58],
  pail: [0.111, 0.16, 0.111, 0x7a5a3a],
  lantern: [0.07, 0.13, 0.07, 0xe8cf94],
  book: [0.033, 0.11, 0.091, 0x5a3424],
  bundle: [0.132, 0.158, 0.115],
  bowl: [0.096, 0.051, 0.096, 0x7a5a3a],
}

// Low-detail walkers use the same live traveller, colours and measurements
// as the close figure. Share two geometries across the entire distant cast.
// `ground(x, z)` is the height they stand at, where the street is not level.
export function distant(group, capacity, ground = null) {
  const mat = new T.MeshLambertMaterial()
  const round = new T.InstancedMesh(new T.SphereGeometry(1, 8, 5), mat, capacity * 20)
  const flared = new T.InstancedMesh(new T.CylinderGeometry(0.56, 1, 1, 10), mat, capacity)
  const matrix = new T.Matrix4(), colours = new Map()
  let originX, originY, originZ, scale, right, forward
  for (const mesh of [round, flared]) {
    mesh.limit = mesh.count
    mesh.count = 0
    mesh.tints = []
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    group.add(mesh)
  }
  function part(x, y, z, w, h, l, tint, a = 0, mesh = round) {
    // Every part pitches around the same right axis. Compose that single
    // rotation with the walker's heading once, without a scene node per limb.
    const c = Math.cos(a), s = Math.sin(a)
    matrix.set(
      right * w, forward * s * h, forward * c * l, originX + right * x + forward * z,
      0, scale * c * h, -scale * s * l, originY + scale * y,
      -forward * w, right * s * h, right * c * l, originZ - forward * x + right * z,
      0, 0, 0, 1,
    )
    // A full mesh draws no more; the rest of that walker is left out.
    if (mesh.count >= mesh.limit) return
    const i = mesh.count++
    mesh.setMatrixAt(i, matrix)
    if (mesh.tints[i] === tint) return
    if (!colours.has(tint)) colours.set(tint, new T.Color(tint))
    mesh.setColorAt(i, colours.get(tint))
    mesh.tints[i] = tint
    mesh.tintsChanged = true
  }
  // Head and covering share the rig's head scale. Only the felt hats and
  // flat caps need a brim. A hood uses that instance for the hanging cloth.
  function head(d, y, h) {
    part(0, y + 0.073 * h, 0.03, 0.091 * h, 0.12 * h, 0.107 * h, d.skin)
    const hat = d.hat === 'none' && d.under && d.under !== 'none' ? 'coif' : d.hat
    const cloth = hat === 'coif' ? 0xeee2c6 : d.hatColor
    if (hat === 'broad' || hat === 'felt' || hat === 'copotain') {
      const brim = hat === 'broad' ? 0.249 : 0.192
      const crown = hat === 'copotain' ? 0.33 : hat === 'broad' ? 0.21 : 0.25
      part(0, y + 0.14 * h, 0.009, brim * h, 0.011 * h, brim * 1.11 * h, cloth)
      part(0, y + (crown + 0.113) * h / 2, 0.009, 0.123 * h, (crown - 0.113) * h / 2, 0.139 * h, cloth)
    } else if (hat === 'flat' || hat === 'square') {
      part(0, y + 0.135 * h, 0.02, 0.131 * h, 0.025 * h, 0.16 * h, cloth)
      part(0.014 * h, y + (hat === 'square' ? 0.205 : 0.176) * h, 0, 0.164 * h, 0.061 * h, 0.173 * h, cloth)
    } else {
      const hood = hat === 'hood' || hat === 'rail' || hat === 'mantle'
      const radius = hat === 'none' ? 0.111 : hood ? 0.139 : 0.122
      part(0, y + 0.131 * h, -0.026 * h, radius * h, radius * h, 1.13 * radius * h, hat === 'none' ? d.hair : cloth)
      if (hood) part(0, y - 0.027, -0.074, 0.178 * h, 0.161 * h, 0.111 * h, cloth)
    }
  }

  // Keep a step clock per walker. Multiplying world time by the current
  // speed would swap the leading foot whenever someone started running.
  const strides = new WeakMap()
  function draw(s, t) {
    let stride = strides.get(s)
    if (!stride || s.d !== stride.profile || s.job !== stride.job || s.carry !== stride.carry) {
      const d = forWork(s.d, s.job, s.carry)
      stride = { d, profile: s.d, job: s.job, carry: s.carry, size: measure(d), b: bearing(d), time: -Infinity }
      strides.set(s, stride)
    }
    const { d, b } = stride
    const [body, sleeve, legs, , hose] = d.colors
    const { height, breadth, bulk, waist, hipSpan, arm, calfScale, headSize, leg, hip, L, torso } = stride.size
    const dt = t - stride.time
    const speed = Math.min(5.35, Math.abs(s.speed)) / height
    if (dt > 0.23 || dt < 0) {
      stride.phase = (s.feet?.phase ?? s.index) / (2 * Math.PI)
      stride.speed = speed
    } else stride.speed += (speed - stride.speed) * (1 - Math.exp(-17 * dt))
    const v = stride.speed, run = T.MathUtils.smoothstep(v, 1.86, 3.65)
    const energy = T.MathUtils.smoothstep(v, 0, 0.89)
    const rate = Math.min(4.68, stepRate(v, run, b, d))
    const support = supportTime(v, rate) / 2
    const travel = 2 * v / rate, reachZ = travel * support * 0.5
    stride.time = t
    if (dt > 0 && dt <= 0.23) stride.phase += dt * rate * 0.5 * Math.min(1, v * 4)
    stride.phase -= Math.floor(stride.phase)
    const gait = Math.sin(stride.phase * 2 * Math.PI) * Math.min(1, v * 0.69)
    const dip = Math.cos((stride.phase - 0.3) * 4 * Math.PI)
    const bounce = energy * ((-0.02 - 0.018 * run) - (0.016 + 0.031 * run) * dip)
    originX = s.x
    originY = ground ? ground(s.x, s.z) : 0
    originZ = s.z
    scale = height
    right = Math.cos(s.angle) * scale
    forward = Math.sin(s.angle) * scale

    // At most six round parts above the hips, twelve for the limbs, two
    // for work or carried things, and one flared piece for the longest hem.
    const hips = hip + bounce
    const neck = hips + 0.639 * torso - 0.01
    const shoulder = hips + 0.45 * torso
    const long = d.outer === 'gown' || d.outer === 'longcloak'
    const coat = d.outfit === 'coat'
    const cover = long ? d.outerColor : body
    const sleeves = long ? cover : coat || d.outfit === 'shirt' ? body : sleeve
    part(0, hips + 0.245 * torso, 0, 0.219 * bulk, 0.343 * torso, 0.156 * bulk, cover)
    const collar = d.collar === 'ruff' ? 0.157 : d.collar === 'open' ? 0.086 : 0.112
    part(0, neck - 0.057, 0.016, collar, 0.044, collar, 0xeee2c6)
    head(d, neck, headSize)
    if (d.outer === 'cloak') {
      part(0, hips + 0.085, -0.124, 0.359 * Math.max(1, breadth), 0.45, 0.134, d.outerColor, 0.1)
    } else if (!long && d.apron && d.apron !== 'none') {
      const cloth = d.apron === 'leather' ? 0x8e5030 : 0xe0d3b6
      part(0, hips - (d.female ? 0.325 : 0.196) * leg, d.female ? 0.236 : 0.144,
        0.161 * hipSpan, (d.female ? 0.405 : 0.285) * leg, 0.04, cloth, d.female ? -0.19 : 0)
    } else if (!long && !d.female) part(0, hips + 0.09 * torso, 0, 0.195 * waist, 0.033, 0.16 * waist, 0x563622)
    if (long || d.female || coat) {
      const width = d.female ? (d.outfit === 'gown' ? 0.479 : d.outfit === 'waistcoat' ? 0.381 : 0.358) : 0.281
      const span = long ? (width + 0.066) * Math.max(1, breadth, hipSpan) : width * (1 + 0.095 * d.hips + 0.036 * d.weight)
      const top = hips + (long ? 0.376 : 0.086) * torso
      const hem = hips - (d.female ? 0.864 : long ? 0.787 : 0.286) * leg
      const color = long ? d.outerColor : d.female ? legs : body
      part(0, (top + hem) / 2, -0.008, span, top - hem, span * (d.female ? 0.93 : 0.8), color, gait * 0.048, flared)
    }

    // A trader puts goods down and picks them up again on the live round.
    // A porter's knot and a water bearer's tankard stay on the shoulders.
    const job = s.carry ? 'books' : s.loaded ? s.job : null
    const goods = stock[job]
    const sign = Math.cos((d.personalSeed ?? d.slot) * 2.7) < 0 ? -1 : 1
    const hand = job === 'sweep' ? sign : goods?.[4] ? -sign : 0
    const reach = 0.332 + Math.max(0, d.weight * 0.035 + d.waist * 0.025)
    if (goods) {
      const [w, h, depth, color] = goods
      part(hand * 0.197, hips + 0.22, reach, w, h, depth, color)
    } else if (job === 'sweep') {
      part(hand * 0.2, 0.83, 0.382, 0.018, 0.734, 0.018, 0x96542c, -0.16)
      part(hand * 0.2, 0.207, 0.486, 0.088, 0.147, 0.088, 0xa17b39, -0.16)
    } else if (d.carry === 'knot') part(0, hips + 0.365, -0.225, 0.22, 0.302, 0.158, 0xb39d76, -0.15)
    else if (d.carry === 'tankard') part(-0.15, shoulder, -0.17, 0.113, 0.393, 0.113, 0x7d6040, 0.28)

    for (let side = -1; side <= 1; side += 2) {
      const item = side < 0 ? d.carry : d.aid
      const staff = item === 'staff' || item === 'oar' || item === 'stick' || item === 'crutch' || item === 'bill'
      const bag = held[item]
      const water = side > 0 && s.job === 'water'
      const lifting = (goods && (!hand || side === hand)) || (job === 'sweep' && side === hand) || water
      const a = gait * (0.4 * b.arms + 0.24 * run) * side
      const x = side * (0.197 * breadth + (lifting ? 0 : 0.032))
      const swing = lifting ? 0 : bag || staff ? 0.25 * a : a
      const forwardHand = lifting || (long && (staff || bag)) || item === 'bowl' || item === 'bill'
      const handY = water ? (s.loaded ? shoulder + 0.09 : hips + 0.05) : forwardHand ? hips + 0.164 : shoulder - 0.602 + 0.12 * swing * swing + 0.153 * run
      const handZ = water ? 0.175 : forwardHand ? reach : 0.105 + 0.12 * run - 0.48 * swing
      const elbowY = shoulder - 0.291, elbowZ = forwardHand ? 0.074 : -0.29 * swing
      part(x, shoulder - 0.129, elbowZ / 2, 0.082 * arm, 0.199, 0.089 * arm, sleeves, forwardHand ? -0.25 : swing)
      const dy = elbowY - handY, dz = elbowZ - handZ
      const forearm = !long && d.sleeves === 'rolled' ? d.skin : sleeves
      part(x, (elbowY + handY) / 2, (elbowZ + handZ) / 2, 0.058 * arm, 0.036 + 0.5 * Math.hypot(dy, dz),
        0.061 * arm, forearm, Math.atan2(dz, dy))
      part(x, handY, handZ, 0.044, 0.07, 0.047, d.skin)
      if (water) {
        // The empty tankard hangs by its loop. The full one rides on the shoulder.
        if (s.loaded) part(x + 0.04, shoulder + 0.14, 0.04, 0.136, 0.265, 0.137, 0x7d6040, 1.11)
        else part(x + 0.105, hips - 0.14, handZ, 0.136, 0.265, 0.137, 0x7d6040, 0.12)
      } else if (bag) {
        const [w, h, depth, color] = bag
        part(x, handY - h, handZ, w, h, depth, color ?? legs)
      } else if (item === 'bill') {
        part(x, handY + 0.6, handZ - 0.368, 0.018, 1.157, 0.018, 0x7a5a3a, -0.55)
      } else if (staff) {
        const top = item === 'stick' ? handY + 0.055 : item === 'crutch' ? handY + 0.42 : 1.59
        part(x, top / 2, handZ, 0.018, top / 2, 0.018, 0x7a5a3a)
      }
      // Spend the support interval travelling backwards at street speed.
      // Fold the knee on the return using the existing two leg instances.
      const cycle = (stride.phase + (side > 0 ? 0.75 : 0.25)) % 1
      const u = Math.max(0, (cycle - support) / (1 - support))
      const lift = Math.sin(u * Math.PI)
      const ankleZ = reachZ - cycle * travel + travel * arcTime(u)
      const ankleY = 0.066 + energy * (0.105 + 0.223 * run) * lift * lift * (1.51 - u)
      const stance = 0.104 * side * hipSpan
      if (!d.female) {
        const down = hips - ankleY, chord = down * down + ankleZ * ankleZ
        const bend = Math.sqrt(Math.max(0, L * L / chord - 0.25))
        const kneeZ = ankleZ / 2 + down * bend, kneeY = (hips + ankleY) / 2 + ankleZ * bend
        if (!long) part(stance, (hips + kneeY) / 2, kneeZ / 2, 0.125 * hipSpan, 0.29 * leg, 0.147, legs,
          Math.atan2(-kneeZ, hips - kneeY))
        part(stance, (kneeY + ankleY) / 2, (kneeZ + ankleZ) / 2, 0.063 * calfScale, 0.26 * leg,
          0.073 * calfScale, d.shoes === 'boots' ? 0x57331e : hose, Math.atan2(kneeZ - ankleZ, kneeY - ankleY))
      }
      part(stance, ankleY, ankleZ + 0.068, 0.072, 0.066, 0.151, 0x3c2318, energy * lift * lift * (0.54 - 0.78 * u))
    }
  }
  function update(people, will, t, threshold) {
    round.count = flared.count = 0
    for (const p of people) {
      const d = Math.hypot(will.x - p.x, will.z - p.z)
      // `waiting`: in range of a full figure that is not built yet.
      if ((p.waiting || d >= (p.detail ?? threshold)) && d < 93 && !p.away) draw(p, t)
    }
    for (const mesh of [round, flared]) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16)
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.tintsChanged) {
        mesh.instanceColor.needsUpdate = true
        mesh.tintsChanged = false
      }
    }
  }
  return update
}
