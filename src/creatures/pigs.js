// Pigs. livestock.js moves them; pigPose bends them.
import { loft, card, tint } from './rig.js'

const { sin, cos, abs, floor } = Math
const sides = [-1, 1]
// An ellipsoid given by its half sizes (Batch.ball takes whole sizes).
const ball = (b, x, y, z, rx, ry, rz, c, rot, n) => b.ball(x, y, z, 2 * rx, 2 * ry, 2 * rz, c, rot, n)

// Pigs of the time were long-legged, long-snouted and bristled, more like a
// wild boar than a modern pig, and came in many colours: sandy, red-brown,
// black, and spotted or belted. Town pigs foraged in lanes and yards.
const pigCoats = [
  { body: 0xb08a68, dark: 0x6e5038, spot: null },
  { body: 0x8a5a3c, dark: 0x553422, spot: null },
  { body: 0x3a302c, dark: 0x221c1a, spot: null },
  { body: 0xc9a88a, dark: 0x7d6048, spot: 0x3a302c },
  { body: 0x3a302c, dark: 0x221c1a, belt: 0xcab59c },
]

export function pig(rig, r) {
  const c = pigCoats[floor(r() * pigCoats.length)]
  const size = 0.85 + r() * 0.3
  const root = rig.joint(rig.top)
  root.scale.setScalar(size)
  const paint = (z, x, y) => {
    if (c.belt && z > 0.02 && z < 0.2) return c.belt
    if (c.spot && sin(z * 23 + x * 5) * cos(y * 7 + z * 9) > 0.55) return c.spot
    return y < -0.4 ? tint(c.body, 0.85) : c.body
  }
  const body = rig.joint(root, 0, 0.44, 0, (b) => {
    loft(
      b,
      [
        [-0.36, 0.02, 0.02, 0.02],
        [-0.33, 0.02, 0.1, 0.12, 0.85],
        [-0.22, 0.03, 0.15, 0.17, 0.8],
        [0.0, 0.03, 0.155, 0.18, 0.82],
        [0.18, 0.04, 0.14, 0.18, 0.85],
        [0.3, 0.05, 0.11, 0.15, 0.9],
        [0.36, 0.05, 0.06, 0.08],
      ],
      paint,
      12,
    )
    // A ridge of bristle along the back.
    for (let k = 0; k < 6; k++) {
      const z = -0.25 + k * 0.1
      card(b, [0, 0.2, z], [0, 0.25, z - 0.04], 0.025, 0.01, c.dark, [1, 0, 0])
    }
    // A curl of tail.
    b.rod([0, 0.05, -0.34], [0, -0.02, -0.4], 0.012, c.dark, 4)
  })
  const head = rig.joint(body, 0, 0.06, 0.34, (b) => {
    ball(b, 0, 0, 0.06, 0.08, 0.09, 0.1, c.body, null, 8)
    b.rod([0, -0.02, 0.1], [0, -0.05, 0.27], 0.035, tint(c.body, 0.95), 8, 0.05)
    b.cyl(0, -0.05, 0.275, 0.036, 0.036, 0.012, 0x8e6a5c, 8, null)
    for (const s of sides) {
      ball(b, s * 0.06, 0.08, 0.05, 0.045, 0.012, 0.06, c.dark, [0.6, s * 0.4, s * 0.5], 6)
      ball(b, s * 0.05, 0.03, 0.13, 0.008, 0.008, 0.008, 0x121010, null, 4)
    }
  })
  const legs = []
  for (const [x, z] of [
    [0.08, 0.2],
    [-0.08, 0.2],
    [0.08, -0.22],
    [-0.08, -0.22],
  ])
    legs.push(
      rig.joint(body, x, -0.08, z, (b) => {
        b.rod([0, 0, 0], [0, -0.33, 0.01], 0.022, tint(c.body, 0.9), 5, 0.035)
        b.cyl(0, -0.345, 0.015, 0.02, 0.022, 0.03, 0x2a2420, 5)
      }),
    )
  return { kind: 'pig', pose: pigPose, root, body, head, legs, size, low: 0.44, speed: 0.45, run: 2.2, reach: 0.5 }
}

// Walking: the legs swing in diagonal pairs. Feeding: rooting, with the
// snout down and working at the ground. `swing` runs -1 to 1 with the steps
// and `k` 0 to 1 with the pace.
function pigPose(a, t, swing, k) {
  a.legs.forEach((l, i) => (l.rotation.x = swing * 0.45 * k * (i === 0 || i === 3 ? 1 : -1)))
  a.head.rotation.x = a.dip * (0.75 + 0.12 * sin(t * 6 + a.seed * 9)) - 0.1 * (1 - a.dip)
  a.head.rotation.y = a.dip * 0.2 * sin(t * 1.7 + a.seed * 5)
  a.body.position.y = a.low + abs(swing) * 0.012 * k
}
