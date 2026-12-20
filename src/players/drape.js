// Every loose panel follows a small cage in the hips' coordinates. Each
// meridian is free to trail, but a knee, shin or the ground can stop it.
// The fitted mesh, borders and stitches all sample this same displacement.
import { Vector3 } from 'three'
import { S } from '../settings.js'
import { gust, streetGust, wind } from '../world/air.js'
import { outerMark } from './layers.js'

const { sin, cos, atan2, min, max, abs, PI, hypot, floor } = Math
const sides = 20,
  rows = 7,
  da = (2 * PI) / sides
const sx = Array.from({ length: sides }, (_, i) => sin(i * da))
const sz = Array.from({ length: sides }, (_, i) => cos(i * da))
const cache = new WeakMap()
const clamp = (x, a, b) => min(b, max(a, x))
const mix = (a, b, t) => a + (b - a) * t
function ramp(t) {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}
function makeCloth(actor) {
  const { profile, hip, gown, satchel, root, limbs } = actor
  const mesh = root.getObjectByName('Costume')
  const { position, normal, skinIndex, uv } = mesh.geometry.attributes
  const parts = mesh.skeleton.bones
  const bag = satchel && satchel.position.clone()
  // A long cloak or gown on a man falls like a skirt; a short cloak hangs
  // from the shoulders and swings as one piece.
  const outer = profile.outer || 'none'
  const long = profile.female || outer === 'gown' || outer === 'longcloak',
    cover = profile.apron !== 'none'
  const cape = outer === 'cloak'
  const apron = profile.apron === 'leather'
  const first = parts.indexOf(gown)
  const list = [],
    swing = []
  let hem = 0,
    apronHem = 0
  if (gown)
    for (let i = 0; i < skinIndex.count; i++) {
      if (skinIndex.getX(i) !== first) continue
      const depth = hip - position.getY(i)
      if (cape && uv.getY(i) > outerMark - 0.5) {
        swing.push(i)
        continue
      }
      const loose = uv.getX(i) > 1.5
      if (depth <= 0 && (!loose || depth <= -0.055)) continue
      if (loose) apronHem = max(apronHem, depth)
      hem = max(hem, depth)
      list.push(i)
    }
  // Match the sparse rows of the cut pattern. The pleats retain their
  // original radial profile rather than being pressed into a cylinder.
  const length = actor.L / 0.438
  const ring = long
    ? [0, 0.12 * length, 0.29 * length, 0.49 * length, hem - 0.12 * length, hem - 0.019 * length, hem]
    : [0, 0.16, 0.31, 0.5, 0.7, 0.87, 1].map((k) => k * hem)
  const count = rows * sides
  const radius = new Float32Array(count).fill(1)
  const nodes = Array.from({ length: count }, () => ({
    x: 0,
    y: 0,
    z: 0,
    nx: 0,
    ny: 0,
    nz: 0,
    dx: 0,
    dy: 0,
    dz: 0,
  }))
  const vertices = list.map((i) => {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i),
      depth = hip - y
    const r = hypot(x, z),
      angle = (atan2(x, z) / da + sides) % sides
    let row = 0
    while (row < rows - 2 && depth > ring[row + 1]) row++
    const v = max(0, depth - ring[row]) / max(0.001, ring[row + 1] - ring[row])
    const col = floor(angle),
      u = angle - col
    const a = row * sides + col,
      b = row * sides + ((col + 1) % sides)
    const sample = (row + Number(v > 0.5)) * sides + (Math.round(angle) % sides)
    radius[sample] = min(radius[sample], r)
    const loose = uv.getX(i) > 1.5
    const edge = loose ? ramp(depth / apronHem) ** 2 : 0
    return {
      k: i * 3,
      x,
      y,
      z,
      nx: normal.getX(i),
      ny: normal.getY(i),
      nz: normal.getZ(i),
      a,
      b,
      c: a + sides,
      d: b + sides,
      wa: (1 - u) * (1 - v),
      wb: u * (1 - v),
      wc: (1 - u) * v,
      wd: u * v,
      tx: z / r,
      tz: -x / r,
      edge,
      seam: loose ? 0.011 * ramp((depth + 0.055) / 0.031) * (1 - ramp((depth - 0.018) / 0.115)) : 0,
      across: clamp(0.5 + x * 2, 0, 1),
    }
  })
  for (let j = 0; j < count; j++) {
    // An opening between a coat's tails has no vertices.
    if (radius[j] > 0.65) radius[j] = 0.2 + (0.08 * floor(j / sides)) / (rows - 1)
  }
  const feet = limbs.map(() => ({ knee: new Vector3(), shoe: new Vector3(), toe: new Vector3() }))
  const from = (list[0] ?? 0) * 3,
    size = list.length ? (list.at(-1) - list[0] + 1) * 3 : 0
  const folds = []
  for (const limb of limbs) {
    for (const arm of [true, false]) {
      if (!arm && (long || profile.breeches === 'plain')) continue
      const bone = arm ? limb.shoulder : limb.thigh
      const idx = parts.indexOf(bone)
      const center = hip + (arm ? bone.position.y : 0)
      const end = arm ? 0.296 : (profile.breeches === 'trunk' ? 0.268 : 0.364) * length
      const verts = []
      for (let i = 0; i < skinIndex.count; i++) {
        if (skinIndex.getX(i) !== idx) continue
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i)
        const u = (center - y) / end
        if (u <= 0.12 || u >= 1) continue
        const w = sin((PI * (u - 0.12)) / 0.88) ** 2
        // Elbows concertina the inside of the sleeve. Keep the puffed shoulder,
        // cuff and knee bands anchored at both ends.
        const inside = ramp(0.5 + (arm ? z : -z) * 7)
        const wave = sin(u * 15.5)
        const compression = inside * w * (0.04 + 0.06 * wave)
        verts.push({
          k: i * 3,
          x,
          y,
          z,
          dx: (x - bone.position.x) * compression,
          dy: w * inside * (0.009 + 0.003 * wave),
          dz: z * compression,
          w,
        })
      }
      if (verts.length) folds.push({ arm, verts, side: limb.d, limb })
    }
  }
  // The short cloak turns about the shoulders: the further below them,
  // the more a vertex moves with the swing.
  let capeTop = -Infinity,
    capeHem = Infinity
  for (const i of swing) {
    capeTop = max(capeTop, position.getY(i))
    capeHem = min(capeHem, position.getY(i))
  }
  const cloak = swing.map((i) => {
    const y = position.getY(i)
    return {
      k: i * 3,
      x: position.getX(i),
      y,
      z: position.getZ(i),
      w: ramp((capeTop - 0.03 - y) / max(0.05, capeTop - capeHem)) ** 1.2,
    }
  })
  const capeFrom = swing.length ? swing[0] * 3 : 0,
    capeSize = swing.length ? (swing.at(-1) - swing[0] + 1) * 3 : 0
  return {
    cloak,
    capeFrom,
    capeSize,
    folds,
    bag,
    hem,
    ring,
    radius,
    nodes,
    feet,
    position,
    normal,
    vertices,
    from,
    size,
    long,
    cover,
    apron,
    tempo: long ? (profile.outfit === 'gown' ? 8.5 : 10.5) : apron ? 15 : 13,
  }
}

function upload(c) {
  for (const a of [c.position, c.normal]) {
    a.clearUpdateRanges()
    if (c.size) a.addUpdateRange(c.from, c.size)
    if (c.capeSize && a === c.position) a.addUpdateRange(c.capeFrom, c.capeSize)
    if (a === c.position)
      for (const { verts } of c.folds) {
        const k = verts[0].k
        a.addUpdateRange(k, verts.at(-1).k + 3 - k)
      }
    if (a.updateRanges.length) a.needsUpdate = true
  }
}

export function undrape(actor) {
  const c = cache.get(actor)
  if (!c) return
  c.pending = null
  if (c.bag) actor.satchel.position.copy(c.bag)
  for (const f of c.folds) for (const v of f.verts) c.position.setXYZ(v.k / 3, v.x, v.y, v.z)
  for (const v of c.vertices) {
    c.position.setXYZ(v.k / 3, v.x, v.y, v.z)
    c.normal.setXYZ(v.k / 3, v.nx, v.ny, v.nz)
  }
  for (const v of c.cloak) c.position.setXYZ(v.k / 3, v.x, v.y, v.z)
  upload(c)
}

// A damped spring with a velocity impulse at a change of direction.
// Fixed small steps make the response stable on slow frames.
function spring() {
  return { x: 0, v: 0 }
}
function pull(s, target, impulse, omega, limit, dt) {
  let x = s.x,
    v = s.v + impulse
  const n = max(1, Math.ceil(dt * 100)),
    h = dt / n
  for (let i = 0; i < n; i++) {
    v += (omega * omega * (target - x) - omega * 0.94 * v) * h
    x += v * h
    if (abs(x) > limit) {
      x = clamp(x, -limit, limit)
      v *= -0.07
    }
  }
  s.v = v
  return (s.x = x)
}

// A feather or a cuff only needs two bending angles. The weights along
// its length turn the angle into a curve without another mesh upload.
function bend(bone, dt, pitch, roll, rate, limit) {
  const p = (bone.flex ??= { pitch: spring(), roll: spring() })
  if (!dt) p.pitch.x = p.pitch.v = p.roll.x = p.roll.v = 0
  bone.rotation.x = pull(p.pitch, pitch, 0, rate, limit, dt)
  bone.rotation.z = pull(p.roll, roll, 0, rate * 0.91, limit, dt)
}

// Run this on the common pose, including a stationary speaker. A nod or a
// change of pace produces a short tug, while wind keeps pressing the tips.
export function followThrough(actor, dt, speed, turn, gait, phase) {
  const { root, spine, head, limbs, pen, plumes, sheltered } = actor
  const p = (actor.air ??= { drive: 0, nod: 0 })
  const pitch = spine.rotation.x + head.rotation.x
  if (!(dt > 0 && dt < 0.17) || p.speed === undefined) {
    dt = 0
    p.drive = p.nod = 0
  } else {
    const decay = Math.exp(-11 * dt)
    p.drive = clamp(p.drive * decay + 0.42 * (speed - p.speed), -1, 1)
    p.nod = clamp(p.nod * decay + pitch - p.pitch, -0.4, 0.4)
  }
  p.pitch = pitch
  p.speed = speed
  const t = wind.value
  // Residents crossing a threshold have their own shelter state. Will
  // and untagged figures inherit the weather pass's gradual indoor fade.
  let force = 0
  if (t && dt && !sheltered) {
    const { x, z } = root.position
    force = sheltered === false ? streetGust(t, x, z) : gust(t, x, z)
  }
  if (force) {
    const s = sin(root.rotation.y),
      c = cos(root.rotation.y)
    p.x = force * (0.9 * c - 0.43 * s)
    p.z = force * (0.9 * s + 0.43 * c)
    const yaw = spine.rotation.y + head.rotation.y
    const sy = sin(yaw),
      cy = cos(yaw)
    p.headX = p.x * cy - p.z * sy
    p.headZ = p.x * sy + p.z * cy
  } else p.x = p.z = p.headX = p.headZ = 0
  if (!pen && !plumes && !limbs[0].lace && !limbs[1].lace) return p
  const pace = gait * min(1, speed * 0.32)
  const bounce = pace * cos(2 * phase)
  if (pen) {
    const tug = S.motion.satchel
    bend(
      pen,
      dt,
      0.11 * p.z - tug * (0.14 * p.drive + 0.066 * pace + 0.076 * bounce),
      -0.15 * p.x - tug * (0.17 * turn + 0.089 * pace * sin(phase)),
      24,
      0.18,
    )
  }
  if (plumes)
    for (let i = 0; i < plumes.length; i++) {
      const flutter = force && force * sin(10 * t + i) * 0.044
      bend(
        plumes[i],
        dt,
        0.23 * p.headZ - 0.86 * p.nod - 0.21 * p.drive - 0.14 * pace + 0.073 * bounce + flutter,
        -0.25 * p.headX - 0.41 * turn + 0.061 * pace * sin(phase) - flutter,
        18 - i * 3,
        0.31,
      )
    }
  for (const { lace, elbow, shoulder, wrist } of limbs) {
    if (!lace) continue
    const angle = elbow.rotation.x + shoulder.rotation.x
    const lag = dt ? clamp((lace.angle - angle) / dt, -7, 7) : 0
    lace.angle = angle
    bend(
      lace,
      dt,
      0.018 * lag + 0.16 * wrist.rotation.x - 0.054 * p.z,
      0.27 * wrist.rotation.z + 0.072 * p.x,
      27,
      0.15,
    )
  }
  return p
}

function init(actor, state) {
  return {
    yaw: actor.root.rotation.y,
    hipX: actor.hips.position.x,
    hipY: actor.hips.position.y,
    rise: 0,
    vx: state.vx || 0,
    vz: state.vz || 0,
    sway: spring(),
    trail: spring(),
    spin: spring(),
    flutter: spring(),
    left: spring(),
    right: spring(),
    bagSide: spring(),
    bagBack: spring(),
    bagLift: spring(),
    pressures: Array.from({ length: sides }, spring),
    kneeDrive: Array(sides * rows).fill(0),
    sleeves: [spring(), spring()],
    capeX: spring(),
    capeZ: spring(),
    cape: { x: 0, y: 0, z: 0 },
    breeches: [spring(), spring()],
  }
}
function pleats(c, p, dt, ax, az, hit, breeze) {
  for (const panel of c.folds) {
    const { arm, limb, side } = panel
    const lag = (arm ? p.sleeves : p.breeches)[Number(side === 1)]
    const angle = (arm ? limb.shoulder : limb.thigh).rotation.x
    const throwBack = clamp(angle - (lag.angle ?? angle), -0.5, 0.5)
    lag.angle = angle
    const bend = arm ? abs(limb.elbow.rotation.x) : limb.knee.rotation.x
    panel.fold = clamp(0.8 * bend + 0.26 * hit, 0, 1.38)
    const impulse = 0.8 * throwBack - 0.041 * az + 0.014 * ax * side
    panel.ripple = pull(lag, arm ? 0.006 * breeze : 0, impulse, 18, 0.016, dt)
  }
}

// The springs and the knees solve on every step. A long frame can take
// several steps, but only its last solution needs to reach the mesh.
function draw(c) {
  const p = c.pending
  if (!p) return
  c.pending = null
  const pos = c.position.array
  for (const { verts, fold, ripple } of c.folds) {
    for (const v of verts) {
      pos[v.k] = v.x + v.dx * fold
      pos[v.k + 1] = v.y + v.dy * fold
      pos[v.k + 2] = v.z + v.dz * fold + v.w * ripple
    }
  }
  if (c.cloak.length) {
    const { x: dx, y: dy, z: dz } = p.cape
    for (const v of c.cloak) {
      pos[v.k] = v.x + v.w * dx
      pos[v.k + 1] = v.y + v.w * dy
      pos[v.k + 2] = v.z + v.w * dz
    }
  }
  if (c.hem) apply(c, p)
  upload(c)
}
function updateFeet(c, actor) {
  // Use local transforms directly. The actor can be anywhere on the
  // street; terrain height does not change the bend of a planted knee.
  for (let i = 0; i < 2; i++) {
    const { thigh, knee, ankle } = actor.limbs[i],
      p = c.feet[i]
    p.knee.copy(knee.position).applyQuaternion(thigh.quaternion).add(thigh.position)
    p.shoe.copy(ankle.position).applyQuaternion(knee.quaternion).applyQuaternion(thigh.quaternion).add(p.knee)
    p.toe
      .set(0, -0.022, 0.156)
      .applyQuaternion(ankle.quaternion)
      .applyQuaternion(knee.quaternion)
      .applyQuaternion(thigh.quaternion)
      .add(p.shoe)
  }
}
function support(p, sx, sz) {
  return p.x * sx + p.z * sz
}
// Hang a smooth tent over each knee, then clear the swinging shin.
// Project the leg onto each meridian of the skirt instead of forcing
// every fold to swing in response to a single raised foot.
function envelope(p, x, z, kneeSize, hemSize) {
  const near = clamp(-p.knee.y + 0.037, 0.212, 0.445)
  const toeUp = ramp((p.toe.y + 0.82) / 0.165)
  const top = support(p.knee, x, z) + 0.111 - kneeSize
  const low =
    max(0, support(p.shoe, x, z) + 0.088, support(p.toe, x, z) + 0.045 - 0.22 * (1 - toeUp)) - hemSize
  return { near, top, low, foot: clamp(-p.shoe.y, 0.415, 0.84) }
}
function pressure(leg, d) {
  const t = min(1, d / (leg.near + 0.044))
  const knee = leg.top * t * (1.64 - 0.64 * t) * (1 - 1.13 * ramp((d - leg.near) / 0.62))
  const heel = leg.low * ramp(d / leg.foot)
  return max(-0.06 * d, knee, heel)
}
function solve(c, p, actor, state, dt, forces) {
  const { sway, trail, spin, flutter, velocity, across, run } = forces
  const { long, nodes, ring, hem, radius } = c
  updateFeet(c, actor)
  const [l, r] = c.feet
  const hip = actor.hips.position.y
  const pace = clamp((state.speed ?? hypot(velocity, across)) / 2, 0, 1)
  const legBias = clamp((r.knee.z - l.knee.z) * 1.9, -1, 1)
  const toeBias = clamp((l.shoe.z - r.shoe.z) * 1.5, -1, 1)
  const direction = max(0.1, hypot(velocity, across))
  const lift = pace * (0.012 + 0.024 * run)
  const release = Math.exp(-dt * (actor.profile.outfit === 'gown' ? 13 : 18))
  const lAngle = atan2(l.knee.z, -l.knee.y),
    rAngle = atan2(r.knee.z, -r.knee.y)
  // A walker's legs show through a long skirt even where they do not
  // touch it: the leading knee carries the front folds forward and the
  // trailing heel draws the back of the hem after it.
  const step = long ? clamp(pace * 3, 0, 1) : 0
  const lShin = atan2(l.shoe.z, -l.shoe.y),
    rShin = atan2(r.shoe.z, -r.shoe.y)
  for (let i = 0; i < sides; i++) {
    const x = sx[i],
      z = sz[i],
      push = (x * across + z * velocity) / direction
    const rear = clamp(-push, 0, 1),
      edge = 1 - abs(push)
    const phase = (state.clock || 0) * 8.1 + i * da * 3 + (actor.profile.personalSeed ?? actor.profile.slot)
    const billow = rear * (0.022 * pace + 0.058 * run) + 0.052 * abs(spin)
    const wave = flutter * sin(phase) * 0.016 + sin(phase * 1.05) * (0.005 * pace + 0.008 * run)
    const shake = 0.041 * legBias * x * (1 + z) * 0.5 + 0.021 * toeBias * x * (1 - z) * 0.5
    const free = billow + wave + shake + 0.014 * edge * pace
    const radial = pull(p.pressures[i], free, 0, c.tempo * 1.52, 0.19, dt)
    const tug = sway * x + trail * z
    const drift = (sway * z - trail * x) * 0.45 + spin * 0.3
    const kneeSize = mix(radius[sides * 2 + i], radius[sides * 3 + i], 0.6)
    const hemSize = radius[sides * 4 + i]
    const left = long && envelope(l, x, z, kneeSize, hemSize),
      right = long && envelope(r, x, z, kneeSize, hemSize)
    const over = mix(lAngle, rAngle, ramp(0.5 + x * 1.8))
    const lead = mix(max(lAngle, rAngle), over, c.cover ? 0.3 : 1)
    const flick = z > 0 ? clamp(lead - 0.17, 0, 1.26) : clamp(over + 0.2, -0.7, 0)
    const heel = mix(lShin, rShin, ramp(0.5 + x * 1.8))
    const stride = step * (max(0, z) * 0.45 * max(0, over) + max(0, -z) * 0.3 * max(0, -heel - 0.05))
    for (let j = 1; j < rows; j++) {
      const k = j * sides + i
      const n = nodes[k],
        depth = ring[j],
        d = depth / hem
      const blend = d * (0.5 + 0.5 * d)
      // The skirt follows the leg only where it makes contact. Away from
      // contact the cloth retains its momentum, especially across a turn.
      const natural = (tug + radial + stride) * blend
      const tangent = (drift + shake * 0.4) * blend
      if (long) {
        const clear = max(pressure(left, depth), pressure(right, depth))
        // The knee raises the cloth straight away. The weight of the folds
        // carries it forward a little after the leg has withdrawn.
        const touch = (p.kneeDrive[k] = max(clear, mix(clear, p.kneeDrive[k], release)))
        const out = max(natural, touch)
        const rise = min(
          depth * 0.31,
          0.25 * out + (0.14 * (out * out + tangent * tangent)) / max(0.18, depth),
        )
        const sideLift =
          blend * (lift * (1 + 0.56 * rear + 0.25 * sin(phase)) + 0.043 * abs(spin) + 0.016 * abs(flutter))
        n.x = x * out + z * tangent
        n.z = z * out - x * tangent
        n.y = max(depth - hip + 0.009, rise + sideLift)
      } else {
        // Let the two coat tails ride different thighs. An apron lifts as
        // a wider sheet, leaving the leather on the advancing knee.
        const move = flick * ramp((abs(z) + 0.06) / 0.72) * ramp((depth + 0.095) / 0.206)
        const q = sin(move),
          b = cos(move)
        const hinge = radius[k] * z - 0.075 * Math.sign(z)
        const height = depth * (1 - b) + hinge * q
        const advance = depth * q + hinge * (b - 1)
        const billow = natural * 0.46
        n.z = advance + z * billow - x * tangent * 0.28
        n.x = x * max(0, billow * 0.53) + z * tangent * 0.29
        n.y = height + blend * (0.24 * abs(billow) + 0.18 * abs(tangent))
      }
    }
  }
  // The lighting gradients wrap at the angular seam.
  for (let j = 1; j < rows; j++) {
    for (let i = 0; i < sides; i++) {
      const n = nodes[j * sides + i]
      const a = nodes[j * sides + ((i + sides - 1) % sides)],
        b = nodes[j * sides + ((i + 1) % sides)]
      const width = 0.5 / (da * radius[j * sides + i])
      n.nx = (b.x - a.x) * width
      n.ny = (b.y - a.y) * width
      n.nz = (b.z - a.z) * width
      const top = max(0, j - 1),
        bottom = min(rows - 1, j + 1)
      const above = nodes[top * sides + i],
        below = nodes[bottom * sides + i]
      const h = 1 / (ring[bottom] - ring[top])
      n.dx = clamp((below.x - above.x) * h, -1.15, 1.15)
      n.dy = clamp((below.y - above.y) * h, -0.65, 0.65)
      n.dz = clamp((below.z - above.z) * h, -1.15, 1.15)
    }
  }
}

function apply(c, p) {
  const gather = c.gather
  const pos = c.position.array,
    norm = c.normal.array,
    n = c.nodes
  for (const v of c.vertices) {
    const { k, wa, wb, wc, wd } = v
    const a = n[v.a],
      b = n[v.b],
      e = n[v.c],
      d = n[v.d]
    const dx = wa * a.x + wb * b.x + wc * e.x + wd * d.x
    const dy = wa * a.y + wb * b.y + wc * e.y + wd * d.y
    const dz = wa * a.z + wb * b.z + wc * e.z + wd * d.z
    // Apron, border and stitched repair share the same corner weights.
    // The underlying skirt limits the cloth's travel toward the body.
    const free = v.edge * max(0, mix(p.left.x, p.right.x, v.across))
    // The apron has more rows than the skirt. As the wearer bends,
    // offset its gathers so the linen can pass over the waistband seam.
    const cover = free + v.seam
    pos[k] = v.x + dx - v.tz * cover
    pos[k + 1] = v.y + dy + free * (0.27 + free) + v.seam * gather
    pos[k + 2] = v.z + dz + v.tx * cover
    // Update the pleat normals from the tangential and vertical
    // displacement gradients. The rest mesh keeps its fine pleating.
    const na = wa * a.nx + wb * b.nx + wc * e.nx + wd * d.nx
    const nb = wa * a.ny + wb * b.ny + wc * e.ny + wd * d.ny
    const nc = wa * a.nz + wb * b.nz + wc * e.nz + wd * d.nz
    const da = wa * a.dx + wb * b.dx + wc * e.dx + wd * d.dx
    const db = wa * a.dy + wb * b.dy + wc * e.dy + wd * d.dy
    const dc = wa * a.dz + wb * b.dz + wc * e.dz + wd * d.dz
    const tangent = clamp(v.nx * na + v.ny * nb + v.nz * nc, -0.8, 0.8)
    norm[k] = v.nx - v.tx * tangent
    norm[k + 1] = v.ny + v.nx * da + v.ny * db + v.nz * dc + free * 1.2
    norm[k + 2] = v.nz - v.tz * tangent
  }
}

export function drape(actor, state, dt) {
  let c = cache.get(actor)
  if (!c) {
    c = makeCloth(actor)
    cache.set(actor, c)
    if (actor.root.isLOD) actor.root.drawCloth = () => draw(c)
  }
  const p = state.cloth ?? (state.cloth = init(actor, state))
  dt = clamp(dt, 0, 0.09)
  const yaw = actor.root.rotation.y,
    s = sin(yaw),
    z = cos(yaw)
  const turn = clamp(atan2(sin(yaw - p.yaw), cos(yaw - p.yaw)) / max(dt, 0.002), -10, 10)
  const vx = state.vx || 0,
    vz = state.vz || 0
  const dvx = clamp(vx - p.vx, -3, 3),
    dvz = clamp(vz - p.vz, -3, 3)
  p.vx = vx
  p.vz = vz
  p.yaw = yaw
  const ax = z * dvx - s * dvz,
    az = s * dvx + z * dvz
  const velocity = s * vx + z * vz,
    across = z * vx - s * vz
  const speed = state.speed ?? hypot(vx, vz)
  const run = state.run ?? clamp((speed - 1.72) / 2.55, 0, 1)
  const hit = state.hit || 0
  const drag = 0.008 + 0.016 * run
  const wx = actor.air?.x || 0,
    wz = actor.air?.z || 0
  const sail = c.long ? 0.091 : 0.047
  const gain = c.long ? 0.47 : 0.28
  // The pelvis turns and shifts over each standing leg. The cloth hangs
  // from it and lags behind, so the hem swings a little with every step.
  const pelvis = actor.hips.rotation.y,
    shift = actor.hips.position.x
  const slide = clamp((shift - p.hipX) / max(dt, 0.002), -1, 1)
  p.hipX = shift
  const spin = pull(p.spin, -0.035 * turn - 0.8 * pelvis, 0, c.tempo, 0.44, dt)
  const sway = pull(p.sway, sail * wx - across * drag - 0.12 * slide, -gain * ax, c.tempo, 0.22, dt)
  const trail = pull(p.trail, sail * wz - velocity * drag, -gain * az, c.tempo, 0.24, dt)
  const flutter = pull(p.flutter, hit, 0, 18, 1.2, dt)
  if (actor.satchel) {
    const bag = actor.satchel
    // A leather strap carries the bag on the left hip. Accelerating pulls
    // the flap back; the body arrests the return swing at the belt.
    const rock = actor.spine.rotation.y
    const loose = S.motion.satchel
    const side =
      loose * pull(p.bagSide, -0.18 * turn - 0.35 * across - 8 * shift - 2 * rock, -2.17 * ax, 13, 1, dt)
    const back = loose * pull(p.bagBack, velocity * 0.16 + 0.65 * hit + abs(rock), 1.42 * az, 12, 1, dt)
    // The belt catches the weight a beat after the hips rise. An impact
    // drives the bag outwards, then its weight pulls the strap taut again.
    const rise = clamp((actor.hips.position.y - p.hipY) / max(dt, 0.002), -1.2, 1.2)
    const lift = loose * pull(p.bagLift, 0.011 * hit, 0.24 * (p.rise - rise), 17, 0.017, dt)
    p.rise = rise
    p.hipY = actor.hips.position.y
    bag.position.copy(c.bag)
    bag.position.x += 0.044 * side
    bag.position.z -= 0.035 * max(0, back) + 0.014 * abs(side)
    bag.position.y += 0.014 * side * side + 0.025 * max(0, back) + lift
    bag.rotation.z += 0.29 * side
    bag.rotation.y += 0.16 * side + 0.14 * spin
    bag.rotation.x += 0.32 * back + 3 * lift
    // The exposed tip tends to stay upright as the flap kicks back.
    if (actor.pen) actor.pen.rotation.x = actor.pen.flex.pitch.x - 0.17 * back - 4 * lift
  }
  if (c.cloak.length) {
    // The cape lags a change of pace or direction and streams back a
    // little as the wearer walks, lifting at the hem as it swings.
    const back = min(0.016, 0.13 * wz) - velocity * (0.05 + 0.05 * run)
    const x = pull(p.capeX, 0.125 * wx - 0.04 * across - 0.03 * turn * 0.1, -0.35 * ax, 7.5, 0.16, dt)
    const z = pull(p.capeZ, back, -0.35 * az, 7.5, 0.2, dt)
    const flap = 0.008 * min(speed, 2) * sin((state.clock || 0) * 7.3 + (actor.profile.personalSeed ?? actor.profile.slot))
    p.cape.x = x + 0.5 * flap
    p.cape.z = z + flap
    p.cape.y = 0.6 * (x * x + z * z) / 0.3
  }
  pleats(c, p, dt, ax, az, hit, wz)
  c.pending = p
  if (!c.hem) {
    if (!actor.root.defer) draw(c)
    return
  }
  actor.gown.scale.setScalar(1)
  actor.gown.position.set(0, 0, 0)
  actor.gown.rotation.set(0, 0, 0)
  if (c.cover) {
    const soft = c.apron ? 0.36 : 1
    const freq = c.apron ? 17 : 13
    const lift = soft * (0.063 * max(0, wz) + run * 0.033 + hit * 0.042 + abs(spin) * 0.12)
    const curl = soft * (0.048 * wx + spin * 0.19 + 0.01 * sin((state.clock || 0) * 8.2) * min(speed, 1))
    pull(p.left, lift - curl, (-az + ax) * 0.32 * soft, freq, 0.135, dt)
    pull(p.right, lift + curl, (-az - ax) * 0.32 * soft, freq, 0.135, dt)
  }
  solve(c, p, actor, state, dt, { sway, trail, spin, flutter, velocity, across, run })
  c.gather = clamp(actor.spine.rotation.x * 3.5, 0, 1.5)
  if (!actor.root.defer) draw(c)
}
