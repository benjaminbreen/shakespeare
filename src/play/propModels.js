import * as T from 'three'
import { Batch, vec, tint, raw } from '../players/geometry.js'
import { sheet, sweep } from '../players/sculpt.js'
import { finish as F, finishObject, objectFinish } from '../things/surfaces.js'
import { rng } from '../motion.js'

const { PI, sin, cos, sqrt } = Math
const oak = 0xb86730,
  willow = 0xd8ab67,
  coal = 0x412c22,
  band = 0x463d36,
  brass = 0xd7a153,
  red = 0xab3224

// Each stave has a bevel down both edges. The end boards meet the inside
// of the rim all the way round, including when Will tips the cask over.
function cask(b, random, mark) {
  const n = 18, arc = 2 * PI / n, edge = 0.292
  const radius = (y) => 0.223 - 0.031 * (y / edge) ** 2
  const slats = [0x975327, 0x88431f, 0xa86836, 0x824123, 0xa05a2b]
  b.kind = F.oak
  for (let i = 0; i < n; i++) {
    const start = 0.67 * random()
    const dye = slats[Math.floor(random() * slats.length)]
    sheet(b, 4, 8, (u, v, k) => {
      const a = arc * (i + [0, 0.045, 0.5, 0.955, 1][k])
      const y = (2 * v - 1) * edge
      const seam = k === 0 || k === 4
      const r = radius(y) - (seam ? 0.002 : 0)
      const shade = 1 - 0.49 * Math.abs(2 * v - 1) ** 3
      return [r * sin(a), y, r * cos(a), shade * (seam ? 0.19 : 1), start + u * 0.28, v]
    }, dye)
  }
  for (const s of [-1, 1]) {
    b.kind = F.hoop
    b.lathe(0, 0, 0, [
      [s * 0.282, 0.192], [s * edge, 0.192], [s * edge, 0.178],
      [s * 0.29, 0.174], [s * 0.267, 0.178], [s * 0.267, 0],
    ], 0x7f4722, n * 2)
    b.kind = F.oak
    for (let j = 0; j < 7; j++) {
      const start = random() * 0.67
      sheet(b, 6, 2, (u, v, i) => {
        const x = ((j + 0.016 + u * 0.968) / 7 - 0.5) * 0.358
        const z = (2 * v - 1) * sqrt(0.179 ** 2 - x * x)
        const light = 1 - 0.68 * ((x * x + z * z) / 0.032) ** 4
        return [x, s * 0.274, z, light * (i && i < 6 ? 1 : 0.68), start + 0.31 * u, v]
      }, tint(0xae733d, 0.8 + 0.35 * random()), { reverse: s > 0 })
    }
    // An incised house mark, readable while the barrel rolls.
    b.kind = F.plain
    for (const [x, z, w, a] of [[0, 0, 0.155, PI / 2], [0, 0, 0.107, 0],
        [-0.029, -0.028, 0.084, 0.79], [0.029, 0.028, 0.084, 0.79], [0.023, -0.058, 0.062, -0.68]]) {
      b.box(x + 0.0015, s * 0.2744, z, w, 0.0006, 0.007, willow, [0,a,0])
      b.box(x, s * 0.275, z, w, 0.0008, 0.006, coal, [0,a,0])
    }
    // Split wooden hoops bound at the overlaps. Two narrower strips
    // take the strain just inside the chime.
    for (const y of [0.103, 0.227, 0.253]) {
      const h = y < 0.2 ? 0.016 : 0.011
      b.kind = F.hoop
      sheet(b, 27, 5, (u, v, i, j) => {
        const [lift, thick, light] = [[-1, -0.002, 0.21], [-1, 0.007, 0.4], [-0.82, 0.011, 1],
          [0.78, 0.011, 1], [1, 0.007, 1.34], [1, -0.002, 0.53]][j]
        const Y = s * y + lift * h, r = radius(Y) + thick
        return [r * sin(2 * PI * u), Y, r * cos(2 * PI * u), light]
      }, y < 0.2 ? 0x573723 : 0x714226, { wrap: true })
      b.kind = F.twine
      b.local(0, s * y, 0, 7 * s * y + (s > 0 ? 0 : 1.7), () => {
        for (let i = -2; i <= 2; i++) {
          const x = i * 0.0082
          b.box(x, 0, radius(y) + 0.011 - x * x * 2, 0.0074, 2 * h + 0.004, 0.005, 0xc1894f, [0, 4 * x, 0.105])
        }
      })
    }
  }
  b.kind = F.hoop
  b.cyl(0, 0.002, 0.222, 0.033, 0.033, 0.01, coal, 14, [PI / 2, 0, 0])
  b.cyl(0, 0.002, 0.228, 0.025, 0.027, 0.01, willow, 14, [PI / 2, 0, 0])
  b.kind = F.plain
  for (const a of [1.23, 4.37]) b.local(0, 0, 0, a, () => {
    for (const s of [-1, 1]) {
      b.box(0, s * 0.044, 0.223, 0.058, 0.005, 0.002, mark)
      b.box(0, 0, 0.224, 0.076, 0.006, 0.002, mark, [0, 0, s * 0.77])
    }
  })
}

function besom(b, r) {
  b.kind = F.oak
  b.cyl(0, -0.09, 0, 0.021, 0.017, 0.986, 0x905125, 11)
  b.kind = F.hide
  b.cyl(0, -0.408, 0, 0.021, 0.021, 0.268, 0x803c26, 9)
  b.kind = F.twine
  for (const y of [-0.565, -0.535, -0.289, -0.265]) b.cyl(0, y, 0, 0.023, 0.023, 0.011, 0xb88b4d, 9)
  b.kind = F.oak
  b.lathe(
    0,
    0,
    0,
    [
      [0.19, 0.022],
      [0.253, 0.048],
      [0.33, 0.053],
      [0.426, 0.082],
      [0.52, 0.076],
      [0.558, 0.002],
    ],
    0x835227,
    15,
    0.8,
  )
  for (let i = 0; i < 58; i++) {
    const a = (i * 2 * PI) / 58
    const end = 0.091 + 0.026 * r()
    const twig = tint(willow, 0.27 + r() * 0.79)
    const tip = 0.538 + r() * 0.083
    sweep(b, [
      [0.033 * sin(a), 0.172 + r()*0.047, 0.027 * cos(a), 0.002],
      [0.044 * sin(a), 0.238, 0.04 * cos(a), 0.008],
      [0.052 * sin(a), 0.322, 0.046 * cos(a), 0.01],
      [0.086 * sin(a), 0.432, 0.073 * cos(a), 0.008],
      [end * sin(a + 0.11), tip, 0.82 * end * cos(a + 0.11), 0.002],
    ], twig, 4)
  }
  b.kind = F.twine
  for (const y of [0.229, 0.32]) {
    const radius = y > 0.3 ? 0.064 : 0.054
    for (let j = -1; j <= 1; j++)
      b.cyl(0, y + j * 0.01, 0, radius + 0.002 * j, radius + 0.002 * j, 0.0095, j ? 0x684327 : 0x91472b, 16)
    b.oval(0, y, radius, 0.018, 0.019, 0.012, 0xb2783d)
  }
}
// A single helical wrap. The edges darken where one turn of hide
// tucks underneath the next. No end caps inside the grip.
function grip(b, y, turn, count, radius) {
  b.kind = F.hide
  sheet(b, 9, count * 2, (u, v, i, j) => {
    const a = 2 * PI * u
    const rise = y + (v * count + u) * turn
    const r = radius - (j % 2 ? 0 : 0.001)
    return [r * sin(a), rise, r * cos(a), j % 2 ? 1.05 : 0.52]
  }, 0x89432a)
}

function cudgel(b) {
  b.kind = F.oak
  b.lathe(
    0,
    0,
    0,
    [
      [-0.414, 0],
      [-0.411, 0.029],
      [-0.392, 0.03],
      [-0.373, 0.022],
      [-0.159, 0.023],
      [-0.06, 0.029],
      [0.17, 0.046],
      [0.32, 0.059],
      [0.399, 0.05],
      [0.411, 0.036],
      [0.411, 0],
    ],
    oak,
    11,
  )
  b.kind = F.metal
  for (const y of [-0.383, -0.166, 0.26, 0.367]) {
    const radius = y < 0 ? 0.028 : 0.06
    b.cyl(0, y, 0, radius, radius, 0.021, band, 11)
    b.cyl(0, y + 0.012, 0, radius + 0.001, radius, 0.005, brass, 11)
  }
  grip(b, -0.374, 0.0135, 15, 0.025)
  b.kind = F.oak
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * PI) / 9
    const ring = (r, y) => [r * sin(a), y, r * cos(a), 0.0019]
    sweep(b, [ring(0.031, -0.029), ring(0.046, 0.17), ring(0.055, 0.275)], 0x66331c, 4)
  }
}

// A short pike. The socket straps continue down the shaft and a narrow
// ridge picks up the light on either face of the head as it turns.
function pike(b) {
  b.kind = F.oak
  b.cyl(0, -0.117, 0, 0.021, 0.025, 2.09, willow, 10)
  b.kind = F.metal
  b.cyl(0, -1.117, 0, 0.028, 0.032, 0.116, band, 10)
  for (const y of [-1.068, -0.542, -0.072, 0.704, 0.822])
    b.cyl(0, y, 0, 0.028, 0.028, 0.017, brass, 10)
  grip(b, -0.535, 0.0207, 21, 0.026)
  b.kind = F.metal
  for (const s of [-1, 1]) {
    b.box(0, 0.725, s * 0.021, 0.021, 0.36, 0.005, band)
    for (const y of [0.56, 0.674, 0.777])
      b.ball(0, y, s * 0.024, 0.013, 0.013, 0.009, brass, null, 5)
  }
  b.cyl(0, 0.874, 0, 0.016, 0.034, 0.12, band, 10)
  b.kind = F.hide
  b.cyl(0, 0.804, 0, 0.033, 0.033, 0.037, red, 10)
  b.kind = F.metal
  for (const y of [0.783, 0.824, 0.912])
    b.cyl(0, y, 0, y > 0.9 ? 0.024 : 0.035, y > 0.9 ? 0.026 : 0.035, 0.01, 0xffce6b, 12)
  // The two polished bevels meet a darker ridge. Each plane has a
  // separate normal so the blade flashes as it drops into line.
  const metal = (a, c, d, color) => {
    const tri = raw([...a, ...c, ...d], [0, 0, 1, 0, 0, 1], [0, 1, 2])
    b.add(tri, 0, 0, 0, 1, 1, 1, color)
    tri.dispose()
  }
  const point = [0, 1.175, 0]
  for (const side of [-1, 1]) for (const face of [-1, 1]) {
    const heel = [0, 0.904, face * 0.012], ridge = [0, 0.97, face * 0.019]
    const bevel = [side * 0.046, 0.97, face * 0.004], edge = [side * 0.056, 0.973, 0]
    const facet = (a, c, d, color) => side === face ? metal(a, c, d, color) : metal(a, d, c, color)
    facet(heel, bevel, ridge, 0x92969b)
    facet(heel, edge, bevel, 0xf8f6df)
    facet(ridge, bevel, point, side === face ? 0x8998a4 : 0xc6d4e5)
    facet(bevel, edge, point, 0xfffbee)
    if (side === 1) {
      b.rod(heel, ridge, 0.005, 0x535665, 5)
      b.rod(ridge, point, 0.005, 0x535665, 5, 0.0005)
    }
  }
}

export function propAssets(group) {
  const surface = objectFinish()
  const templates = new Map()
  const rgba = []
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      const d = Math.hypot(x - 19.5, y - 19.5) / 20
      rgba.push(32, 17, 10, Math.floor(192 * Math.max(0, 1 - d * d) ** 2))
    }
  const shadowMap = new T.DataTexture(new Uint8Array(rgba), 40, 40)
  shadowMap.magFilter = T.LinearFilter
  shadowMap.needsUpdate = true
  const ground = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  return (kind, index) => {
    const model = kind === 'barrel' ? kind + (index % 3) : kind
    if (!templates.has(model)) {
      const b = new Batch(),
        g = new T.Group()
      const r = rng(1717 + index * 331)
      if (kind === 'barrel') cask(b, r, [0xf2ce7c, 0x7e2e23, 0x284644][index % 3])
      if (kind === 'broom') besom(b, r)
      if (kind === 'club') cudgel(b)
      if (kind === 'pike') pike(b)
      finishObject(b, g, surface)
      templates.set(model, g.children[0])
    }
    // The two hands define a frame across the cask. Keep the staves at
    // the bearing they had on the ground when that frame turns to Will.
    const piece = templates.get(model).clone()
    const mesh = kind === 'barrel' ? new T.Group().add(piece) : piece
    const shade = new T.Mesh(
      ground,
      new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }),
    )
    mesh.name = kind
    group.add(mesh, shade)
    return { mesh, shade }
  }
}

// Shared two-link IK for the street, households and the player. Each
// solve is independent. The temporary frame can serve every arm.
const aim = vec(), offset = vec(), axis = vec(), bend = vec(), forward = vec()
const basis = new T.Matrix4(), arm = new T.Quaternion(), hinge = new T.Quaternion()
const palm = new T.Quaternion(), rotation = new T.Euler(), across = vec(1, 0, 0)
const relaxed = d => palm.setFromEuler(rotation.set(-1.47, -0.29 * d, 0.09 * d, 'YXZ'))

// Carry a load on the pad behind the fingers. Measure the contact on its
// underside, so as the object tips and rolls the palm goes with it.
const under = vec(), cushion = vec()
export function support(limb, object, x, y, z, inward, amount = 1, tuck = 0.87) {
  if (amount <= 0) return
  const d = limb.d
  under.set(x, y, z).multiply(object.scale).applyQuaternion(object.quaternion).add(object.position)
  palm.setFromEuler(rotation.set(-PI / 2, -d * inward, -d * PI / 2, 'YZX')).premultiply(object.quaternion)
  hold(limb, under, amount, palm, cushion.set(-0.026 * d, -0.071, 0), tuck)
  limb.grasp?.(T.MathUtils.lerp(limb.curl ?? 0.4, 0.106, amount), 0.27, 0, amount)
}

// Return the nearest point a relaxed palm can reach. A lifting hand
// takes the object with it once contact has been established.
export function reachable(limb, point) {
  const { shoulder, elbow, wrist, d } = limb
  const span = elbow.position.length() + wrist.position.length() - 0.006
  offset.set(-0.016 * d, -0.083, 0.006).applyQuaternion(relaxed(d))
  aim.copy(point).sub(shoulder.position).sub(offset)
  if (aim.lengthSq() > span * span) point.copy(aim.setLength(span)).add(shoulder.position).add(offset)
  return point
}
// `tuck` (0 to 1) brings the elbow in: at nought it stands out from the
// side, as an arm reaching for a cup or a rail does; at one it hangs by
// the ribs and a little behind them, as when the hands carry a load
// against the body.
export function hold(limb, point, amount, grip, socket, tuck = 0) {
  if (amount <= 0) return
  const { shoulder, elbow, wrist, d } = limb
  // A cup, shaft or sheet supplies the orientation and the point
  // between the fingers that must follow its handle.
  const hand = grip || relaxed(d)
  if (socket) offset.copy(socket)
  else offset.set(-0.016 * d, -0.083, 0.006)
  aim.copy(point).sub(shoulder.position).sub(offset.applyQuaternion(hand))
  const a = elbow.position.length(),
    b = wrist.position.length(),
    r = T.MathUtils.clamp(aim.length(), Math.abs(a - b) + 0.003, a + b - 0.002)
  if (aim.lengthSq() < 1e-10) aim.set(0, -1, 0)
  aim.normalize()
  axis.crossVectors(aim, bend.set((0.93 - 0.75 * tuck) * d, -0.86 + 0.2 * tuck, -0.37 - 0.48 * tuck))
  if (axis.lengthSq() < 1e-8) axis.crossVectors(aim, across)
  axis.normalize()
  bend.crossVectors(axis, aim)
  const along = (r * r + a * a - b * b) / (2 * r)
  const up = aim
    .multiplyScalar(along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)))
    .normalize()
    .negate()
  arm.setFromRotationMatrix(basis.makeBasis(axis, up, forward.crossVectors(axis, up)))
  const angle = -Math.acos(T.MathUtils.clamp((r * r - a * a - b * b) / (2 * a * b), -1, 1))
  shoulder.quaternion.slerp(arm, amount)
  elbow.rotation.x += (angle - elbow.rotation.x) * amount
  // At rest the forearm falls in a little towards the thigh. A grip is
  // worked out for a plain hinge.
  elbow.rotation.y *= 1 - amount
  elbow.rotation.z *= 1 - amount
  arm.multiply(hinge.setFromAxisAngle(across, angle))
  wrist.quaternion.slerp(arm.invert().multiply(hand), amount)
}
