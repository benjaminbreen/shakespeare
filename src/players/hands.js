import { Color, MathUtils } from 'three'
import { rings, sweep } from './sculpt.js'
import { kinds } from './surface.js'
import { S } from '../settings.js'

const { sin, PI } = Math
const ramp = MathUtils.smoothstep

// The fingers start inside the knuckles. The heel of the palm is rounder
// on the thumb side, with a shallow cup on the inside of the hand.
export function palm(b, side, skin, bare) {
  b.kind = kinds.skin
  rings(
    b,
    24,
    [
      [-0.091, 0, 0],
      [-0.088, 0.009, 0.032],
      [-0.081, 0.016, 0.041],
      [-0.071, 0.019, 0.044],
      [-0.055, 0.021, 0.041],
      [-0.039, 0.023, 0.038],
      [-0.025, 0.024, 0.034],
      [-0.011, 0.023, 0.031],
      [0, 0.024 * (bare || 1), 0.029 * (bare || 1)],
      ...(bare
        ? []
        : [
            [0.018, 0.022, 0.026],
            [0.03, 0, 0],
          ]),
    ],
    skin,
    ([x, y, z], a, sn, c) => {
      const grip = ramp(-y, 0.01, 0.072)
      const inner = Math.max(0, -side * sn)
      const pad = ramp(c, 0, 0.7) * inner * sin(PI * ramp(-y, 0.01, 0.075))
      return [
        x - side * (0.008 * grip * c * c + 0.009 * pad),
        y + grip * (0.008 * c * c - 0.004 * c),
        z + 0.002 * grip,
        1 - 0.11 * inner * grip + 0.08 * pad,
      ]
    },
  )
}

// Both joints of each finger belong to the costume mesh. Blending across
// the knuckle keeps the skin continuous as the hand opens to make a point.
export function fingers(rig, wrist, side, skin, scale, fine) {
  const { part, blend } = rig
  const slim = S.figures.build === 'tailored'
  const nail = new Color(skin).lerp(new Color(0xffceba), 0.23)
  const joints = []
  for (let i = 0; i < 4; i++) {
    const len = [0.072, 0.08, 0.074, 0.059][i]
    const width = [0.0107, 0.011, 0.0104, 0.0092][i] * (slim ? 1 : 1.07)
    const z = (1.5 - i) * 0.0205
    const root = part(
      wrist,
      -side * 0.004 * (1.5 - i) ** 2,
      -0.079 + (i === 3 ? 0.009 : 0),
      z * scale,
      'Finger',
      (b) => {
        b.kind = kinds.skin
        const curl = S.figures.fingerCurl * (0.004 + 0.001 * i)
        const section = (u, r, light) => [
          -u * len,
          width * r * scale,
          width * r * 0.94 * scale,
          -side * curl * ramp(u, 0.65, 1),
          0,
          light,
        ]
        const rows = [
          section(1.02, 0, 0.97),
          section(1, 0.48, 1.04),
          section(0.96, 0.72, 1.07),
          section(0.89, 0.82, 1.06),
          section(0.76, 0.8, 0.97),
          section(0.7, 0.86, 1),
          section(0.57, 0.87, 1),
          section(0.46, 0.98, 1.04),
          section(0.38, 0.96, 1),
          section(0.19, 0.99, 0.98),
          section(0.06, 1.08, 0.97),
          section(-0.08, 1.12, 0.95),
          section(-0.22, 0.85, 0.86),
        ]
        // Street hands keep the same bends with fewer rings between them.
        const profile = fine ? rows : [0, 2, 3, 5, 7, 9, 10, 12].map((j) => rows[j])
        rings(b, fine ? 10 : 7, profile, skin)
        if (fine)
          b.ball(
            side * (width * 0.73 * scale - 0.72 * curl),
            -len * 0.883,
            0,
            0.0027,
            0.012,
            width * 1.15 * scale,
            nail,
            [0, 0, -side * curl * 52],
          )
      },
    )
    const tip = part(root, 0, -0.45 * len, 0, 'Fingertip')
    blend(root, wrist, (y) => ramp(y, -0.009, 0.011))
    blend(root, tip, (y) => ramp(-y / len, 0.31, 0.6))
    joints.push({ root, tip })
  }
  const thumb = part(wrist, -side * 0.012 * scale, -0.035, 0.024 * scale, 'Thumb', (b) => {
    b.kind = kinds.skin
    sweep(
      b,
      [
        [0, 0.017, -0.012, 0.015, 0.88],
        [-0.003, 0.003, 0, 0.018],
        [-0.009, -0.009, 0.01, 0.016],
        [-0.014, -0.019, 0.017, 0.014],
        [-0.019, -0.032, 0.021, 0.012],
        [-0.023, -0.04, 0.023, 0.011],
        [-0.026, -0.048, 0.023, 0.009],
        [-0.027, -0.052, 0.023, 0.005],
        [-0.027, -0.054, 0.023, 0],
      ].map(([x, y, z, r, l]) => [side * x * scale, y, z * scale, r * scale, l]),
      skin,
      fine ? 12 : 8,
    )
    if (fine)
      b.ball(-side * 0.023 * scale, -0.042, 0.033 * scale, 0.013, 0.014, 0.003, nail, [0, 0, -0.35 * side])
  })
  blend(thumb, wrist, (y) => ramp(y, -0.018, 0.009))

  return grasping(joints, thumb, side)
}

// How a hand closes: `curl` bends the fingers, `spread` parts them and
// `paper` lays them flat to hold a sheet.
export function grasping(joints, thumb, side) {
  // Across a sheet the fingertips must lie in one plane. The short
  // outside finger extends a little further and the thumb opposes them.
  const flat = [0.363, 0.404, 0.36, 0.16]
  return (curl, spread, paper = 0) => {
    for (let i = 0; i < joints.length; i++) {
      const { root, tip } = joints[i]
      const bend = MathUtils.lerp(curl * (0.84 + i * 0.135), flat[i], paper)
      root.rotation.set((i - 1.5) * (0.037 + 0.085 * spread), 0, -side * 0.68 * bend)
      tip.rotation.z = -side * 1.23 * bend
    }
    thumb.rotation.set(0.32 * curl - 0.24 * spread, -side * 0.28 * curl, -side * 0.16 * spread)
    if (paper) {
      thumb.rotation.x = MathUtils.lerp(thumb.rotation.x, 0.29, paper)
      thumb.rotation.y = MathUtils.lerp(thumb.rotation.y, -side * 0.05, paper)
      thumb.rotation.z = MathUtils.lerp(thumb.rotation.z, side * 0.04, paper)
    }
  }
}
