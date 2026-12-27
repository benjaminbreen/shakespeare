import * as T from 'three'
import { rng } from '../motion.js'
import { Frame, mul } from './craft.js'
import { S } from '../settings.js'

const iron = 0x383531, brass = 0xe0a44b, bronze = 0xb17539, cut = 0xe4b26f
const { PI, cos, sin, min, max, round } = Math
const towardStreet = [PI / 2, 0, 0]

// Origin on the hinge pin. +Z faces the street and +X reaches the latch.
// Draw the inside as well: that is the side usually seen in the taverns.
export function makeLeaf({ doorWidth: w, doorHeight: h, stain = 0x88472d, seed, broken }) {
  const leaf = new T.Group()
  leaf.name = broken ? 'Splintered door' : 'Door'
  const b = new Frame(leaf)
  const r = rng(seed ^ 0xb37ac01)
  const count = max(5, round(w / (0.143 + 0.045 * r())))
  const width = (w - 0.012) / count
  const strap = w * (0.57 + r() * 0.17)
  const low = h * (0.124 + r() * 0.057), high = h * (0.77 + r() * 0.078)
  const pull = w - min(0.217, width * 1.3), latch = min(1.095, h * 0.48)
  const stud = r() > 0.4 ? brass : 0xae906b
  const batten = mul(0x874d2e, 0.79 + r() * 0.53)
  const breaks = rng(seed ^ 0x38ea1d)
  const wear = rng(seed ^ 0x24534)
  const dress = (seed >>> 4) % 3
  const plate = (x, y, z, a, d, t, colour = iron, turn = 0) =>
    b.box(x, y, z, a, d, t, colour, turn ? [0, 0, turn] : null, 'metal')
  const boss = (x, y, z, rad, depth, colour, n = 8) =>
    b.cyl(x, y, z, rad * 0.74, rad, depth, colour, n, towardStreet, 'metal')

  for (let i = 0; i < count; i++) {
    const x = 0.006 + width * (i + 0.5)
    const c = mul(stain, 0.85 + r() * 0.31)
    const board = (bottom, top) => {
      // Run the grain up each plank. A narrow rebate keeps the seam dark.
      b.beam([x, bottom, 0], [x, top, 0], width - 0.006, 0.069, c)
      b.beam([x, bottom, 0], [x, top, 0], width, 0.042, mul(c, 0.34))
      b.beam([x - width / 2 + 0.006, bottom, 0.034], [x - width / 2 + 0.006, top, 0.034],
        0.006, 0.004, mul(c, 1.49))
      // Short streaks where boots and the latch have worn off the paint.
      for (let k = 0; k < 3; k++) {
        const u = x + (wear() - 0.5) * (width - 0.026)
        const y = bottom + wear() * min(0.29, top - bottom)
        const v = u + (wear() - 0.5) * 0.013
        const tip = [v, min(top, y + 0.017 + 0.147 * wear()), 0.035]
        b.face([u - 0.004, y, 0.035], [u + 0.004, y, 0.035], tip, tip, k ? mul(c, 1.76) : 0xae7744)
      }
    }
    if (!broken || i < count - 2) board(0.037, h - 0.008)
    else {
      // A blow tears through both boards at the lock. Unequal shards on
      // each side of the hole expose the raw wood through the paint.
      for (const sign of [-1, 1]) {
        const y = latch + sign * (i === count - 1 ? 0.395 : 0.262)
        if (sign < 0) board(0.037, y)
        else board(y, h - 0.008)
        const dx = (width - 0.006) / 5
        for (let j = 0; j < 5; j++) {
          const u = x + (j - 2) * dx
          const tip = y - sign * (0.023 + breaks() * 0.19)
          const z = (breaks() - 0.66) * 0.095
          const point = [u + (breaks() - 0.5) * dx, tip, z]
          const end = (k) => [u + k * dx / 2, y, k * 0.034]
          for (const side of [-1, 1]) {
            const a = end(side), p = [a[0] - side * dx, y, a[2]]
            b.face(a, p, point, point, j % 3 ? c : cut)
            b.face(p, end(-side), point, point, cut)
          }
        }
      }
    }
  }

  // The inner ledges and brace carry the weight of the latch side.
  const braceEnd = broken ? pull - width : w - 0.099
  b.beam([0.095, low + 0.091, -0.055], [braceEnd, high - 0.091, -0.055], 0.105, 0.045, batten)
  for (const y of [low, high]) {
    b.box(w / 2, y, -0.061, w - 0.06, 0.152, 0.056, batten, null, 'wood')
    b.box(w / 2, y + 0.055, -0.09, w - 0.071, 0.011, 0.004, mul(batten, 1.51), null, 'wood')
    plate(strap / 2, y, 0.045, strap, 0.071, 0.022)
    if (dress === 1) {
      for (const sign of [-1, 1])
        b.beam([strap - 0.12, y, 0.044], [strap, y + sign * 0.082, 0.044], 0.034, 0.019, iron, 'metal')
      boss(strap, y, 0.048, 0.056, 0.026, iron)
    } else {
      plate(strap, y, 0.047, 0.102, 0.102, 0.023, iron, PI / 4)
      if (dress === 2) plate(strap + 0.081, y, 0.05, 0.051, 0.051, 0.021, bronze, PI / 4)
    }
    plate(strap / 2, y + 0.033, 0.059, strap, 0.004, 0.004, 0x95856c)
    b.cyl(0, y, 0.021, 0.028, 0.028, 0.162, iron, 8, null, 'metal')
    for (const sign of [-1, 1])
      b.cyl(0, y + sign * 0.074, 0.021, 0.031, 0.031, 0.018, bronze, 8, null, 'metal')
    for (let j = 0; j < count; j++) {
      const x = 0.006 + (j + 0.5) * width
      if (x < strap - 0.049) plate(x, y, 0.058, 0.021, 0.021, 0.01, stud, PI / 4)
      plate(x, y, -0.091, 0.025, 0.025, 0.01, iron, PI / 4)
    }
    boss(strap, y, 0.063, 0.017, 0.014, stud)
  }

  if (!broken) {
    plate(pull, latch, 0.041, 0.15, 0.15, 0.018, iron, PI / 4)
    for (const sign of [-1, 1]) {
      boss(pull + sign * 0.079, latch, 0.055, 0.01, 0.011, stud)
      boss(pull, latch + sign * 0.079, 0.055, 0.01, 0.011, stud)
    }
    // A turned iron ring on a round back plate, hanging from a staple. It
    // draws the door to; the thumb lever inside lifts the bar.
    boss(pull, latch, 0.059, 0.052, 0.027, bronze, 14)
    boss(pull, latch, 0.078, 0.014, 0.036, iron, 10)
    const point = (i) => {
      const angle = 2 * PI * i / 16
      const drop = 1 - cos(angle)
      return [pull + 0.066 * sin(angle), latch + 0.066 * (cos(angle) - 1), 0.098 - 0.009 * drop]
    }
    for (let i = 0; i < 16; i++) b.beam(point(i), point(i + 1), 0.017, 0.017, iron, 'metal')
    plate(pull, latch - 0.207, 0.041, 0.061, 0.087, 0.016, bronze)
    boss(pull, latch - 0.191, 0.051, 0.013, 0.007, 0x1e1714)
    plate(pull, latch - 0.213, 0.052, 0.014, 0.031, 0.006, 0x211c19)
    // The thumb lever lifts the bar from its keeper on the jamb.
    plate(pull - 0.035, latch, -0.042, 0.105, 0.21, 0.019)
    plate((pull + w) / 2 - 0.029, latch, -0.068, w - pull + 0.058, 0.037, 0.031, 0x685546)
    plate(w - 0.077, latch, -0.074, 0.032, 0.121, 0.038)
    boss(pull - 0.037, latch, -0.102, 0.024, 0.083, bronze)
    plate(pull - 0.037, latch - 0.069, -0.135, 0.033, 0.148, 0.025, brass)
  }
  b.complete()
  return leaf
}

// The blow is local to the hinge and exists only for the current visit.
// A saved broken door loads in its resting position.
const blows = new WeakMap()

function sawdust(r, x, y) {
  const points = [], speeds = []
  for (let i = 0; i < 36; i++) {
    points.push(x + (r() - 0.5) * 0.18, y + (r() - 0.5) * 0.35, 0.06)
    speeds.push((r() - 0.62) * 3.9, (r() - 0.4) * 3.5, (r() - 0.42) * 5.3)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('drift', new T.Float32BufferAttribute(speeds, 3))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { age: { value: 0 }, amount: { value: S.motion.dust } },
    vertexShader: `
      attribute vec3 drift;
      uniform float age;
      void main(){
        vec3 p = position + drift * (1.0 - exp(-4.9 * age)) / 4.9;
        p.y += age * (0.27 - age * 0.18);
        vec4 eye = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp((27. + 137. * age) / max(.33, -eye.z), 3., 150.);
      }`,
    fragmentShader: `
      uniform float age, amount;
      void main(){
        float soft = 1. - smoothstep(.05, .5, length(gl_PointCoord - .5));
        float fade = 1. - smoothstep(.04, .84, age);
        gl_FragColor = vec4(.67,.41,.19, .19 * amount * fade * fade * soft);
      }`,
  })
  return new T.Points(geometry, material)
}

export function strikeLeaf(q, kind, speed, contact) {
  const leaf = q.leaf
  const r = rng(q.seed ^ 0x134fd)
  const blow = new T.Group()
  blow.name = 'Broken latch'
  leaf.add(blow)
  const latch = q.doorWidth - 0.204, y = min(1.095, q.doorHeight * 0.48)
  const force = min(1.36, max(0.61, speed * (kind === 'barrel' ? 0.17 : 0.12)))
  const at = min(q.doorWidth - 0.05, max(0.05, (contact.x - q.hingeX) * q.hand))
  const dust = sawdust(r, latch * 0.7 + at * 0.3, y * 0.7 + contact.y * 0.3)
  blow.add(dust)

  // One mesh holds all the splinters. Each has a pointed end, two faces
  // of fresh wood and a sliver of the painted face of the door.
  const chips = [], b = new Frame(blow)
  for (let i = 0; i < 24; i++) {
    const size = 0.026 + 0.178 * r() ** 2
    const w = size * (0.045 + 0.11 * r()), h = size / 2
    const a = [-w, -h, 0], d = [w, -h * 0.47, 0]
    const e = [0, -h, -w * 0.95], tip = [(r() - 0.5) * w, h, 0]
    const raw = mul(cut, 0.74 + r() * 0.44)
    b.face(a, d, tip, tip, i % 3 ? raw : q.stain, 'wood')
    b.face(d, e, tip, tip, raw, 'wood')
    b.face(e, a, tip, tip, 0x985a32, 'wood')
    b.face(a, e, d, d, raw, 'wood')
    chips.push({
      pos: new T.Vector3(latch + (r() - 0.5) * 0.21, y + (r() - 0.5) * 0.38, 0.042),
      v: new T.Vector3((r() - 0.66) * 3.45, r() * 3.65 - 0.35, (i % 3 ? 1 : -1) * (0.51 + r() * 2.1)).multiplyScalar(force),
      spin: r() * 22 - 11, roll: r() * 31 - 15, size, land: 0, life: 1.04 + r() * 0.65,
    })
  }
  b.finish(blow, { wood: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }) }, false)
  const mesh = blow.children[1]
  const original = mesh.geometry.attributes.position.clone()
  mesh.frustumCulled = dust.frustumCulled = false
  blows.set(leaf, { time: 0, blow, chips, mesh, original, dust, force })
  stepLeaf(q, 0)
}

const point = new T.Vector3(), spin = new T.Euler(), rotation = new T.Quaternion()
export function stepLeaf(q, dt) {
  const { leaf, hand, swing } = q
  const hit = blows.get(leaf)
  // An open door stands a little short of square, or it would lie in the same
  // plane as the panels of the wall beside it.
  const quarter = PI / 2 - 0.06
  if (!hit) {
    leaf.rotation.y = q.a + hand * quarter * swing ** 2 * (3 - 2 * swing)
    return
  }
  const { blow, chips, mesh, original, dust, force } = hit
  dt = max(0, dt)
  hit.time += dt
  const t = hit.time
  // The leaf accelerates under the blow, then strikes its stop. The
  // rebound dies away without passing through the adjacent wall.
  if (swing === 1) hit.stopped ??= t
  const since = t - (hit.stopped ?? t)
  const rebound = 0.22 * force * Math.abs(sin(since * 19)) * Math.exp(-since * 6.6)
  const angle = quarter * swing * (1.37 - 0.37 * swing) - rebound
  leaf.rotation.y = q.a + hand * angle
  // Counter the hinge rotation so the fragments travel in the frame of
  // the doorway, including on a mirrored door on the opposite street.
  blow.rotation.y = -angle
  if (t >= 1.72) {
    blow.removeFromParent()
    for (const piece of [mesh, dust]) {
      piece.geometry.dispose()
      piece.material.dispose()
    }
    blows.delete(leaf)
    return
  }
  dust.visible = t < 0.84
  dust.material.uniforms.age.value = t
  const pos = mesh.geometry.attributes.position
  for (let i = 0; i < chips.length; i++) {
    const p = chips[i]
    if (p.land !== 2) {
      p.pos.addScaledVector(p.v, dt)
      p.pos.y -= 4.905 * dt * dt
      p.v.y -= 9.81 * dt
      const floor = 0.039 + p.size * 0.08
      if (p.pos.y < floor) {
        p.pos.y = floor
        p.v.multiplyScalar(0.43)
        p.v.y *= -0.5
        p.land++
      }
    }
    const scale = 1 - T.MathUtils.smoothstep(t, p.life - 0.24, p.life)
    spin.set(p.land ? PI / 2 : p.spin * t, p.roll * (p.land ? 0.59 : t), p.land ? 0 : p.roll * t)
    rotation.setFromEuler(spin)
    for (let j = i * 16; j < i * 16 + 16; j++) {
      point.fromBufferAttribute(original, j).multiplyScalar(scale).applyQuaternion(rotation).add(p.pos)
      pos.setXYZ(j, point.x, point.y, point.z)
    }
  }
  pos.needsUpdate = true
  mesh.geometry.computeVertexNormals()
}
