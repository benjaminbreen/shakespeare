import * as T from 'three'
import { finish as F, finishObject } from '../things/surfaces.js'
import { sheet, sweep } from '../players/sculpt.js'
import { Batch, vec } from '../players/geometry.js'
import { hold } from './propModels.js'

const { min, max, sin, exp, acos, atan2, hypot } = Math
const { lerp, smoothstep } = T.MathUtils

// The grip runs through the curled fingers, with the point on the thumb side.
function knife(wrist, watch) {
  const hand = new T.Group(),
    b = new Batch()
  hand.name = watch ? 'Watchman’s dagger' : 'Will’s dagger'
  hand.position.set(0.032, -0.071, 0.002)
  wrist.add(hand)
  const brass = watch ? 0xc69246 : 0xedbd64
  const blued = watch ? 0x493f3a : 0x3e424c
  b.kind = F.hide
  b.rod([0, 0, -0.083], [0, 0, 0.078], 0.015, 0x422520, 10)
  b.kind = F.metal
  for (let i = -5; i <= 5; i++) b.cyl(0, 0, i * 0.012, 0.016, 0.016, 0.002, brass, 8, [1.57, 0, 0.23])
  b.ball(0, 0, -0.094, 0.049, 0.049, 0.063, blued, null, 10)
  b.ball(0, 0, -0.123, 0.026, 0.026, 0.018, brass)
  b.box(0, 0, 0.072, 0.036, 0.055, 0.027, blued)
  for (const d of [-1, 1]) {
    // Recurved quillons and a small side ring, after the Met's 26.145.94.
    sweep(b, [[0,d*0.017,0.071,0.014], [0,d*0.063,0.071,0.01],
      [0,d*0.091,0.071+d*0.013,0.007], [0,d*0.105,0.071+d*0.027,0.008]], blued, 8)
    b.ball(0, d * 0.105, 0.071 + d * 0.027, 0.024, 0.024, 0.024, brass)
    b.oval(d * 0.018, 0, 0.072, 0.007, 0.024, 0.024, brass)
  }
  sweep(b, Array.from({ length: 11 }, (_, i) => {
    const a = i * Math.PI / 10
    return [-0.029 * sin(a), 0.063 * Math.cos(a), 0.071 + 0.004 * sin(a), 0.005]
  }), blued, 6, [0,0,1])
  // The thicker unsharpened heel meets a pair of narrow bright bevels.
  // Preserve the contact point used by the existing glint and blade trail.
  b.box(0, 0, 0.103, 0.019, 0.041, 0.04, 0x97a8b7)
  for (const side of [-1,1]) for (const face of [-1,1]) {
    const bevel = (u, v) => {
      const taper = 1 - v
      return [face * (0.011 - u * 0.011) * taper, side * 0.024 * u * taper, 0.122 + 0.335 * v]
    }
    const opts = { reverse: side !== face }
    sheet(b, 1, 1, (u,v) => bevel(0.74 * u, v), side > 0 ? 0xe6edf3 : 0x9caec2, opts)
    sheet(b, 1, 1, (u,v) => bevel(0.74 + 0.26 * u, v), 0xf9fbff, opts)
    sheet(b, 1, 1, (u,v) => {
      const xyz = bevel(0.13 + 0.085 * u, 0.03 + 0.47 * v)
      xyz[0] += face * 0.0003
      return xyz
    }, 0x626a74, opts)
  }
  finishObject(b, hand)
  const star = new Batch()
  for (const d of [-1, 1]) {
    for (const axis of [
      [0.125, 0, 0],
      [0, 0.125, 0],
      [0, 0, 0.18],
    ])
      star.rod(
        [0, 0, 0],
        axis.map((x) => x * d),
        0.019,
        0xffe691,
        5,
        0,
      )
  }
  star.finish(hand, { base: new T.MeshBasicMaterial({ color: 0xffecaa }) }, false)
  const glint = hand.children[1]
  glint.position.z = 0.436
  hand.visible = false
  return { hand, glint }
}

// The edge leaves a faint reflection for a tenth of a second. Sample
// the actual blade in world space, including the turn of the shoulders.
function reflection(root, hand, watch) {
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(36), 3)
  const indices = []
  for (let i = 0; i < 10; i += 2) indices.push(i, i + 1, i + 2, i + 1, i + 2, i + 3)
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  const ribbon = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color: watch ? 0xffd783 : 0xe5f7ff,
      transparent: true,
      opacity: 0.23,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  root.add(ribbon)
  ribbon.frustumCulled = ribbon.visible = false
  const inverse = new T.Matrix4(),
    point = vec()
  const history = Array.from({ length: 6 }, () => ({ tip: vec(), heel: vec(), age: 1 }))
  function update(dt, active) {
    for (const f of history) f.age += dt
    if (active && dt && history[0].age >= 0.014) {
      const f = history.pop()
      hand.updateWorldMatrix(true, false)
      f.tip.set(0, 0, 0.452).applyMatrix4(hand.matrixWorld)
      f.heel.set(0, 0, 0.15).applyMatrix4(hand.matrixWorld)
      f.age = 0
      history.unshift(f)
    }
    let n = 0
    while (n < history.length && history[n].age < 0.143) n++
    ribbon.visible = n > 1
    if (!ribbon.visible) return
    inverse.copy(root.matrixWorld).invert()
    for (let i = 0; i < n; i++) {
      const { age, tip, heel } = history[i]
      point.copy(tip).applyMatrix4(inverse)
      positions.setXYZ(2 * i, point.x, point.y, point.z)
      point.lerpVectors(heel, tip, age / 0.143).applyMatrix4(inverse)
      positions.setXYZ(2 * i + 1, point.x, point.y, point.z)
    }
    positions.needsUpdate = true
    geometry.setDrawRange(0, (n - 1) * 6)
  }
  return {
    update,
    dispose() {
      root.remove(ribbon)
      geometry.dispose()
      ribbon.material.dispose()
    },
  }
}

// Targets in the doublet's frame. The first five values set the point of
// grip and the turn of the wrist, then the free palm, the turn of the chest,
// the bend of the knees and the travel of the hips over the front foot.
const frames = {
  guard: [-0.29, 0.26, 0.36, 0.26, 0.14, 0.21, 0.48, 0.4, 0.12, -0.24, 0.01, 0.08, 0],
  draw: [-0.45, 0.5, 0.12, -0.12, -0.32, 0.13, 0.37, 0.48, 0.04, -0.54, 0.1, 0.11, -0.08],
  sweep: [-0.25, 0.47, 0.57, 0.89, -0.23, 0.41, 0.38, 0.01, 0.2, 0.18, -0.04, 0.13, 0.12],
  cut: [0.14, 0.32, 0.52, 0.72, 0.63, 0.39, 0.28, 0.16, 0.27, 0.32, -0.07, 0.13, 0.11],
  low: [-0.33, 0.05, 0.14, 0.8, -0.26, 0.15, 0.52, 0.49, 0.27, -0.53, -0.14, 0.2, -0.05],
  point: [-0.25, 0.41, 0.64, 1, -0.23, 0.46, 0.14, -0.28, 0.36, 0.45, 0.04, 0.19, 0.21],
  ward: [0.04, 0.39, 0.44, 0.16, -0.86, 0.26, 0.36, 0.2, 0.02, -0.14, 0.17, 0.15, -0.04],
  beat: [-0.55, 0.61, 0.29, 0.51, -0.52, 0.09, 0.44, 0.42, 0.18, -0.34, -0.13, 0.07, 0.05],
  drop: [-0.38, 0.82, 0.05, -0.69, -0.15, 0.56, 0.44, -0.21, 0.17, -0.43, 0.13, 0.06, 0],
  land: [-0.15, 0.2, 0.53, 1.04, -0.18, 0.16, 0.16, 0.44, 0.77, 0.28, -0.16, 0.33, 0.18],
  seize: [-0.4, 0.19, 0.31, 0.18, -0.22, 0.11, 0.54, 0.62, 0.38, -0.29, 0.08, 0.14, 0.12],
  bind: [-0.08, 0.3, 0.54, 0.22, 0.8, 0.07, 0.46, 0.59, 0.24, 0.12, 0.06, 0.16, 0.15],
  recoil: [-0.6, 0.21, 0.09, 0.7, -0.38, 0.08, 0.22, 0.23, -0.2, -0.34, 0.17, 0.11, -0.13],
  yield: [-0.32, -0.01, 0.21, 0.8, -0.53, 0.06, 0.59, 0.21, 0.72, 0.19, -0.11, 0.44, 0],
  high: [-0.32, 0.9, 0.09, -0.87, -0.12, 0.27, 0.44, 0.43, -0.12, -0.37, 0.14, 0.09, -0.06],
  chop: [-0.08, 0.53, 0.57, 1.02, 0.21, 0.47, 0.22, 0.01, 0.43, 0.22, -0.16, 0.23, 0.13],
  spent: [0.12, 0.23, 0.45, 1.12, 0.64, 0.46, 0.17, -0.04, 0.51, 0.35, -0.09, 0.23, 0.12],
}
const weight = (a, b, t) => frames[a].map((v, i) => lerp(v, frames[b][i], t))

function pose(move, q) {
  if (move === 'hurt' || move === 'down') {
    if (move === 'down' && q >= 0.22) return weight('recoil', 'yield', smoothstep(q, 0.22, 0.85))
    return weight('guard', 'recoil', smoothstep(q, 0, 0.21) * (1 - smoothstep(q, 0.26, 1)))
  }
  if (move === 'dive') return frames.drop
  if (move === 'impact')
    return q < 0.23
      ? weight('drop', 'land', smoothstep(q, 0, 0.23))
      : weight('land', 'guard', smoothstep(q, 0.42, 1))
  if (move === 'parry') return weight('guard', 'ward', smoothstep(q, 0, 0.15) * (1 - smoothstep(q, 0.61, 1)))
  if (move === 'riposte') {
    if (q < 0.34) return weight('ward', 'beat', smoothstep(q, 0, 0.34))
    if (q < 0.6) return weight('beat', 'point', smoothstep(q, 0.34, 0.6))
    return weight('point', 'guard', smoothstep(q, 0.65, 1))
  }
  if (move === 'seize') {
    if (q < 0.37) return weight('guard', 'seize', smoothstep(q, 0, 0.37))
    if (q < 0.66) return weight('seize', 'bind', smoothstep(q, 0.37, 0.66))
    return weight('bind', 'guard', smoothstep(q, 0.72, 1))
  }
  if (move === 'high') {
    if (q < 0.71) return weight('guard', 'high', smoothstep(q, 0.03, 0.58))
    return weight('high', 'chop', smoothstep(q, 0.71, 1))
  }
  if (move === 'follow') {
    if (q < 0.24) return weight('chop', 'spent', smoothstep(q, 0, 0.24))
    return weight('spent', 'guard', smoothstep(q, 0.3, 0.94))
  }
  const thrust = move === 'thrust' || move === 'lunge'
  const wind = thrust ? 'low' : 'draw',
    hit = thrust ? 'point' : 'sweep'
  if (move === 'wind' || move === 'lunge') {
    if (q < 0.76) return weight('guard', wind, smoothstep(q, 0, 0.58))
    return weight(wind, hit, smoothstep(q, 0.76, 1))
  }
  if (move === 'recover')
    return q < 0.13
      ? weight('sweep', 'cut', smoothstep(q, 0, 0.13))
      : weight('cut', 'guard', smoothstep(q, 0.13, 0.85))
  if (move === 'retract') return weight('point', 'guard', smoothstep(q, 0.06, 0.85))
  if (move !== 'cut' && move !== 'thrust') return frames.guard
  const strike = thrust ? 0.59 : 0.42
  if (q < strike - 0.25) return weight('guard', wind, smoothstep(q, 0, strike - 0.25))
  if (q < strike) return weight(wind, hit, smoothstep(q, strike - 0.25, strike))
  if (!thrust && q < 0.61) return weight('sweep', 'cut', smoothstep(q, strike, 0.61))
  return weight(thrust ? 'point' : 'cut', 'guard', smoothstep(q, 0.62, 1))
}

// A short step into a fencing stance. The rear shoe stays planted while the
// front one steps out, and both legs are solved again as the hips descend.
function footing(actor, w, dip, advance, fold) {
  const { hips, limbs, hip, L } = actor
  const y = hip - dip
  hips.position.lerp(vec(0, y, advance), w)
  for (const { thigh, knee, ankle, d } of limbs) {
    const back = d > 0
    const reach = back ? -0.17 - 0.26 * fold : 0.18 + max(0, advance) + 0.13 * fold
    const forward = reach - advance
    const down = y - 0.079 - (back ? 0.103 * fold : 0.041 * sin(max(0, advance) * 14))
    const half = acos(min(0.999, hypot(down, forward, 0.083) / (2 * L)))
    const pitch = -atan2(forward, down) - half
    const spread = d * atan2(0.083, down)
    thigh.rotation.set(lerp(thigh.rotation.x, pitch, w), 0, lerp(thigh.rotation.z, spread, w), 'ZXY')
    knee.rotation.x = lerp(knee.rotation.x, 2 * half, w)
    ankle.rotation.set(
      lerp(ankle.rotation.x, -pitch - 2 * half + (back ? fold * 1.15 : 0), w),
      lerp(ankle.rotation.y, d * (back ? 0.51 : 0.11), w),
      lerp(ankle.rotation.z, -spread, w),
    )
  }
}

const cup = new T.Quaternion().setFromEuler(new T.Euler(-2.93, 0.15, -0.13))
const brim = new T.Quaternion().setFromEuler(new T.Euler(-1.95, -1.24, 0.29, 'YXZ'))
const pick = new T.Quaternion().setFromEuler(new T.Euler(-1.48, 0.04, -0.11))

// Unarmed tells. Cup one ear, shade the eyes, or stoop and turn the
// stone over in the palm. The gait still drives the free arm on approach.
export function attend(actor, ear, shade, stoop, palm) {
  const {
    head,
    spine,
    limbs: [right, left],
  } = actor
  spine.rotation.x += 0.09 * shade + 0.16 * ear + 1.21 * stoop
  spine.rotation.y += 0.26 * ear - 0.23 * shade + 0.14 * palm
  spine.rotation.z += 0.15 * stoop - 0.11 * ear
  head.rotation.z += 0.26 * ear
  head.rotation.x -= 0.11 * shade + 0.38 * stoop
  if (ear > 0) {
    hold(left, vec(0.17, 0.68, 0.01), ear, cup)
    left.grasp?.(0.45, 1)
  }
  if (shade > 0) {
    hold(left, vec(0.091, 0.75, 0.17), shade, brim)
    left.grasp?.(0.31, 0.24)
  }
  if (palm > 0) {
    footing(actor, stoop, 0.444, 0.128, 0.66)
    hold(left, vec(0.24, 0.11, 0.28), stoop)
    hold(right, vec(-0.16 - 0.08 * stoop, 0.41 - 0.037 * stoop, 0.35 + 0.28 * stoop), palm, pick)
    right.wrist.rotateZ(-1.94 * (1 - stoop) * palm)
    right.grasp?.(0.93 - 0.76 * stoop, stoop)
  }
}

export function blade(actor, watch = false) {
  const {
    limbs: [right, left],
    spine,
    head,
  } = actor
  const { hand, glint } = knife(right.wrist, watch)
  const edge = reflection(actor.root, hand, watch)
  const grip = hand.position.clone()
  const local = new T.Matrix4(),
    fallen = new T.Quaternion()
  const flat = new T.Quaternion().setFromEuler(new T.Euler(0, 0.21, Math.PI / 2, 'YXZ'))
  let ready = 0
  function update(dt, draw, move, q, speed, flash = 0) {
    ready = lerp(ready, draw ? 1 : 0, 1 - exp(-dt * (draw ? 23 : 10)))
    hand.visible = ready > 0.09
    if (!hand.visible) return edge.update(dt, false)
    glint.visible = flash > 0.001
    glint.scale.setScalar(flash)
    const [x, y, z, tilt, yaw, u, v, w, pitch, turn, roll, dip, advance] = pose(move, q)
    if (move !== 'dive') {
      const plant = ready * (1 - smoothstep(speed, 0.15, 1.15))
      footing(actor, plant, dip, advance, move === 'down' ? smoothstep(q, 0.25, 0.85) : 0)
    }
    spine.rotation.set(
      lerp(spine.rotation.x, pitch, ready),
      lerp(spine.rotation.y, turn, ready),
      lerp(spine.rotation.z, roll, ready),
    )
    head.rotation.x = lerp(head.rotation.x, -0.72 * pitch + (move === 'down' ? 0.68 : 0), ready)
    head.rotation.y = lerp(head.rotation.y, -0.8 * turn, ready)
    hold(right, vec(x, y, z), ready)
    right.wrist.rotateX(tilt * ready)
    right.wrist.rotateY(yaw * ready)
    hand.position.copy(grip)
    hand.quaternion.identity()
    const release = move === 'down' ? smoothstep(q, 0.28, 0.96) : 0
    right.grasp?.(1.37 - release, release)
    if (release) {
      // Leave the blade on the flags even as the watchman breathes.
      right.wrist.updateWorldMatrix(true, false)
      local.copy(right.wrist.matrixWorld).invert().multiply(actor.root.matrixWorld)
      fallen.setFromRotationMatrix(local).multiply(flat)
      const y = 0.033 + 0.12 * sin(Math.PI * release)
      hand.position.lerp(vec(-0.29, y, 0.23).applyMatrix4(local), release)
      hand.quaternion.slerp(fallen, release)
    }
    hold(left, vec(u, v, w), ready)
    left.grasp?.(move === 'seize' ? q : 0.34, 0.87)
    const swing =
      ((move === 'wind' || move === 'lunge') && q > 0.73) ||
      (move === 'high' && q > 0.71) ||
      (move === 'follow' && q < 0.2) ||
      (move === 'recover' && q < 0.14) ||
      (move === 'impact' && q < 0.29) ||
      (move === 'cut' && q > 0.15 && q < 0.66) ||
      ((move === 'thrust' || move === 'riposte') && q > 0.28 && q < 0.67)
    edge.update(dt, swing)
  }
  function reset() {
    hand.visible = false
    hand.position.copy(grip)
    hand.quaternion.identity()
    edge.update(1, false)
    ready = 0
  }
  function dispose() {
    edge.dispose()
    hand.removeFromParent()
    for (const part of hand.children) {
      part.geometry.dispose()
      part.material.dispose()
    }
  }
  return { update, reset, dispose }
}
