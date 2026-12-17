import * as T from 'three'
import { Batch, vec, tint } from '../players/geometry.js'
import { rng } from '../motion.js'

const { PI, sin, cos, sqrt } = Math
const oak = 0xb86730,
  willow = 0xd8ab67,
  coal = 0x412c22,
  band = 0x463d36,
  brass = 0xd7a153,
  red = 0xab3224

// Narrow staves bulge between the hoops. The irregular colour, split seams,
// oak bung and cooper's slashes make the rotation legible when a cask rolls.
function cask(b, random, mark) {
  const n = 16,
    arc = (2 * PI) / n,
    edge = 0.292
  const radius = (y) => 0.228 - 0.035 * (y / edge) ** 2
  const slats = [0xba6429, 0xa65227, 0xc97836, 0x984624, 0xc16a33]
  for (let i = 0; i < n; i++) {
    const ang = i * arc
    const dye = slats[Math.floor(random() * slats.length)]
    b.local(0, 0, 0, ang, () => {
      for (let j = 0; j < 6; j++) {
        const y0 = ((2 * j) / 6 - 1) * edge,
          y1 = y0 + edge / 3,
          r0 = radius(y0),
          r1 = radius(y1)
        const tilt = -Math.atan2(r1 - r0, y1 - y0)
        const h = Math.hypot(y1 - y0, r1 - r0)
        const r = (r0 + r1) * 0.5
        b.box(0, (y0 + y1) / 2, r - 0.009, 2 * r * Math.tan(arc / 2), h + 0.0008, 0.018, dye, [tilt, 0, 0])
        b.rod(
          [r0 * Math.tan(arc / 2), y0, r0 - 0.001],
          [r1 * Math.tan(arc / 2), y1, r1 - 0.001],
          0.0019,
          coal,
          4,
        )
        if (i % 3 !== 0 && j > 0 && j < 5) {
          const x = 0.014 * cos(ang * 3) + 0.001 * cos(j * 3)
          b.rod([x, y0, r0], [x + 0.001, y1, r1], 0.00095, tint(dye, 1.19), 3)
        }
      }
    })
  }
  for (const s of [-1, 1]) {
    b.cyl(0, s * 0.27, 0, 0.192, 0.192, 0.024, 0x743715, n)
    for (let j = -3; j <= 3; j++) {
      const x = 0.05 * j
      const l = 2 * sqrt(0.18 ** 2 - (Math.abs(x) + 0.022) ** 2)
      b.box(x, s * 0.281, 0, 0.049, 0.007, l, tint(willow, 0.72 + random() * 0.3))
    }
    for (const y of [0.099, 0.247]) {
      const top = s * y + 0.017,
        bottom = s * y - 0.017
      b.cyl(0, s * y, 0, radius(top) + 0.011, radius(bottom) + 0.011, 0.034, band, n, [0, arc / 2, 0])
      b.cyl(0, top, 0, radius(top) + 0.012, radius(top) + 0.012, 0.0038, 0x8b7861, n, [0, arc / 2, 0])
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3 + s * y,
          r = radius(y) + 0.009
        b.oval(r * sin(a), s * y, r * cos(a), 0.016, 0.013, 0.016, brass)
      }
    }
    for (const z of [-0.048, 0, 0.048]) b.box(0.012, s * 0.286, z, 0.143, 0.002, 0.009, coal, [0, 0.39, 0])
  }
  b.cyl(0, 0.002, 0.228, 0.031, 0.031, 0.019, coal, 10, [PI / 2, 0, 0])
  b.cyl(0, 0.002, 0.237, 0.024, 0.024, 0.014, willow, 10, [PI / 2, 0, 0])
  for (let i = 0; i < 4; i++)
    b.local(0, 0, 0, (i * PI) / 2 + PI / 4, () => {
      for (const y of [-0.048, 0.048]) b.box(0, y, 0.228, 0.078, 0.007, 0.002, mark)
      b.box(0, 0, 0.23, 0.039, 0.039, 0.003, mark, [0, 0, PI / 4])
    })
}

function besom(b, r) {
  b.cyl(0, -0.09, 0, 0.021, 0.017, 0.986, oak, 9)
  b.cyl(0, -0.408, 0, 0.021, 0.021, 0.268, 0x803c26, 9)
  for (const y of [-0.565, -0.535, -0.289, -0.265]) b.cyl(0, y, 0, 0.023, 0.023, 0.011, brass, 9)
  b.lathe(
    0,
    0,
    0,
    [
      [0.19, 0.022],
      [0.253, 0.048],
      [0.33, 0.053],
      [0.46, 0.092],
      [0.58, 0.1],
      [0.596, 0.002],
    ],
    0x835227,
    15,
    0.8,
  )
  for (let i = 0; i < 50; i++) {
    const a = (i * 2 * PI) / 50
    const end = 0.087 + 0.041 * r()
    const twig = tint(willow, 0.38 + r() * 0.74)
    b.rod([0.04 * sin(a), 0.202, 0.034 * cos(a)], [0.055 * sin(a), 0.33, 0.046 * cos(a)], 0.007, twig, 5)
    b.rod(
      [0.055 * sin(a), 0.33, 0.046 * cos(a)],
      [end * sin(a), 0.56 + r() * 0.07, 0.81 * end * cos(a)],
      0.009,
      twig,
      5,
      0.006,
    )
  }
  for (const y of [0.223, 0.238, 0.311, 0.33]) {
    const radius = y > 0.3 ? 0.064 : 0.054
    b.cyl(0, y, 0, radius + 0.002, radius, 0.015, y > 0.3 ? red : coal, 13)
  }
  b.cyl(0, 0.302, 0, 0.065, 0.063, 0.008, brass, 13)
}
function cudgel(b) {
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
  for (const y of [-0.383, -0.166, 0.26, 0.367]) {
    const radius = y < 0 ? 0.028 : 0.06
    b.cyl(0, y, 0, radius, radius, 0.021, band, 11)
    b.cyl(0, y + 0.012, 0, radius + 0.001, radius, 0.005, brass, 11)
  }
  for (let j = 0; j < 15; j++)
    b.cyl(0, -0.366 + 0.0134 * j, 0, 0.025, 0.024, 0.013, j % 3 ? red : 0x93311e, 10, [0.067, 0, 0.1])
  for (let i = 0; i < 11; i++) {
    const a = (i * 2 * PI) / 11
    b.rod(
      [0.029 * sin(a), -0.05, 0.029 * cos(a)],
      [0.058 * sin(a), 0.31, 0.058 * cos(a)],
      0.0023,
      0x7f411d,
      4,
    )
  }
}

export function propAssets(group) {
  const wood = new T.MeshPhongMaterial({ vertexColors: true, shininess: 16, specular: 0x271914 })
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
      b.finish(g, { base: wood })
      templates.set(model, g.children[0])
    }
    const mesh = templates.get(model).clone()
    const shade = new T.Mesh(
      ground,
      new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }),
    )
    mesh.name = kind
    group.add(mesh, shade)
    return { mesh, shade }
  }
}

// Two-link IK in the actor’s shoulder frame. Rotate the upper arm so the
// elbow bends out and down. The hinge never straightens past its stop.
export function hold(limb, point, amount) {
  if (amount <= 0) return
  const { shoulder, elbow, wrist, d } = limb
  const hand = new T.Quaternion().setFromEuler(new T.Euler(-1.47, -0.29 * d, 0.09 * d, 'YXZ'))
  const aim = point.sub(shoulder.position).sub(vec(-0.016 * d, -0.083, 0.006).applyQuaternion(hand))
  const a = elbow.position.length(),
    b = wrist.position.length(),
    r = T.MathUtils.clamp(aim.length(), Math.abs(a - b) + 0.003, a + b - 0.002)
  aim.normalize()
  const axis = vec()
    .crossVectors(aim, vec(0.93 * d, -0.86, -0.37))
    .normalize()
  const bend = vec().crossVectors(axis, aim)
  const along = (r * r + a * a - b * b) / (2 * r)
  const up = aim
    .multiplyScalar(along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)))
    .normalize()
    .negate()
  const q = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(axis, up, vec().crossVectors(axis, up)),
  )
  const angle = -Math.acos(T.MathUtils.clamp((r * r - a * a - b * b) / (2 * a * b), -1, 1))
  shoulder.quaternion.slerp(q, amount)
  elbow.rotation.x += (angle - elbow.rotation.x) * amount
  q.multiply(new T.Quaternion().setFromAxisAngle(vec(1, 0, 0), angle))
  wrist.quaternion.slerp(hand.premultiply(q.invert()), amount)
}
