// Hens and geese. livestock.js moves them; birdPose bends them.
import { card, tint } from './rig.js'

const { sin, cos, PI, max, floor } = Math
const sides = [-1, 1]
// An ellipsoid given by its half sizes (Batch.ball takes whole sizes).
const ball = (b, x, y, z, rx, ry, rz, c, rot, n) => b.ball(x, y, z, 2 * rx, 2 * ry, 2 * rz, c, rot, n)

// Hens were small and of mixed colour; most geese were grey or grey and white.
const henCoats = [0x8a5a32, 0xb87a3e, 0x2f2a26, 0xd9cdb4, 0x6e6252, 0xa8642e]
const gooseCoats = [
  { body: 0xd8d2c6, back: 0xc4bcae },
  { body: 0x9a958c, back: 0x7a756c },
  { body: 0xd8d2c6, back: 0x8e887e },
]


export function hen(rig, r) {
  const col = henCoats[floor(r() * henCoats.length)]
  const cock = r() < 0.12
  const size = (cock ? 1.15 : 1) * (0.9 + r() * 0.2)
  const root = rig.joint(rig.top)
  root.scale.setScalar(size)
  const body = rig.joint(root, 0, 0.17, 0, (b) => {
    ball(b, 0, 0, 0, 0.07, 0.075, 0.1, col, [-0.2, 0, 0], 8)
    ball(b, 0, 0.015, -0.08, 0.045, 0.05, 0.05, tint(col, 0.85), null, 6)
    // Tail feathers, long and dark on a cock.
    const tail = cock ? 0x1e2a26 : tint(col, 0.8)
    for (const s of [-1, 0, 1]) card(b, [s * 0.015, 0.03, -0.1], [s * 0.03, cock ? 0.14 : 0.1, cock ? -0.2 : -0.14], 0.035, 0.02, tail, [1, 0, 0])
  })
  const wings = sides.map((s) =>
    rig.joint(body, s * 0.06, 0.02, 0, (b) => ball(b, s * 0.005, 0, -0.02, 0.012, 0.05, 0.08, tint(col, 0.9), null, 6)),
  )
  const head = rig.joint(body, 0, 0.06, 0.08, (b) => {
    ball(b, 0, 0.03, 0.01, 0.032, 0.035, 0.035, cock ? 0xb8642a : col, null, 6)
    b.rod([0, 0.025, 0.04], [0, 0.018, 0.065], 0.008, 0xd6b25a, 4, 0.001)
    // Comb and wattles.
    ball(b, 0, 0.065, 0.015, 0.006, cock ? 0.025 : 0.012, 0.025, 0xb02a22, null, 5)
    ball(b, 0, 0.0, 0.035, 0.006, cock ? 0.018 : 0.01, 0.008, 0xb02a22, null, 4)
    for (const s of sides) ball(b, s * 0.026, 0.035, 0.03, 0.005, 0.005, 0.005, 0x151010, null, 4)
  })
  const legs = sides.map((s) =>
    rig.joint(body, s * 0.03, -0.04, 0.0, (b) => {
      b.rod([0, 0, 0], [0, -0.13, 0.005], 0.007, 0xc9a24a, 4)
      for (const a of [-0.5, 0, 0.5]) b.rod([0, -0.13, 0.005], [sin(a) * 0.035, -0.13, cos(a) * 0.035], 0.004, 0xc9a24a, 3)
    }),
  )
  return { kind: 'hen', pose: birdPose, root, body, head, legs, wings, size, low: 0.17, speed: 0.35, run: 2.6, reach: 0.25, bird: true }
}

export function goose(rig, r) {
  const c = gooseCoats[floor(r() * gooseCoats.length)]
  const size = 0.9 + r() * 0.2
  const root = rig.joint(rig.top)
  root.scale.setScalar(size)
  const body = rig.joint(root, 0, 0.26, 0, (b) => {
    ball(b, 0, 0, 0, 0.11, 0.1, 0.19, c.body, [-0.1, 0, 0], 10)
    ball(b, 0, -0.04, -0.03, 0.1, 0.07, 0.15, 0xe6e0d4, null, 8)
    ball(b, 0, 0.03, -0.17, 0.05, 0.04, 0.06, c.back, [0.4, 0, 0], 6)
  })
  const wings = sides.map((s) =>
    rig.joint(body, s * 0.095, 0.03, 0.0, (b) => ball(b, s * 0.01, 0, -0.04, 0.018, 0.07, 0.15, c.back, null, 6)),
  )
  const neck = rig.joint(body, 0, 0.05, 0.15, (b) => b.rod([0, 0, 0], [0, 0.22, 0.04], 0.04, c.body, 6, 0.028))
  const head = rig.joint(neck, 0, 0.22, 0.04, (b) => {
    ball(b, 0, 0.01, 0.02, 0.035, 0.035, 0.05, c.body, null, 6)
    b.rod([0, 0.0, 0.06], [0, -0.008, 0.11], 0.015, 0xd88a3a, 5, 0.006)
    for (const s of sides) ball(b, s * 0.028, 0.02, 0.03, 0.006, 0.006, 0.006, 0x151010, null, 4)
  })
  const legs = sides.map((s) =>
    rig.joint(body, s * 0.05, -0.07, 0.02, (b) => {
      b.rod([0, 0, 0], [0, -0.19, 0.01], 0.012, 0xd88a3a, 4)
      ball(b, 0, -0.19, 0.04, 0.03, 0.004, 0.035, 0xd88a3a, null, 5)
    }),
  )
  return { kind: 'goose', pose: birdPose, root, body, head, neck, legs, wings, size, low: 0.26, speed: 0.4, run: 1.8, reach: 0.35, bird: true }
}

// Hens and geese: a two-legged walk, pecking with pauses between, and wings
// thrown out when they bolt. See pigPose for `swing` and `k`.
function birdPose(a, t, swing, k) {
  a.legs.forEach((l, i) => (l.rotation.x = (i ? swing : -swing) * 0.6 * k * (1 - a.flap)))
  const jab = a.dip * max(0, sin(t * (a.kind === 'hen' ? 7 : 3) + a.seed * 20)) ** 4
  const bob = a.kind === 'hen' ? 0.15 * sin(a.phase * PI * 2) * k : 0
  if (a.neck) {
    a.neck.rotation.x = a.dip * 1.3 + jab * 0.3 - 0.1
    a.head.rotation.x = -a.dip * 0.6
  } else a.head.rotation.x = a.dip * 0.5 + jab * 1.2 + bob
  a.body.rotation.x = a.dip * (a.neck ? 0.15 : 0.5) + jab * 0.15
  for (const [i, w] of a.wings.entries()) w.rotation.z = (i ? -1 : 1) * a.flap * (0.6 + 0.6 * sin(t * 30))
}
