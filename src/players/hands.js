import { Color, MathUtils } from 'three'
import { rings, sheet, sweep } from './sculpt.js'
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
      [-0.095, 0, 0],
      [-0.093, 0.006, 0.031],
      [-0.089, 0.011, 0.039],
      [-0.082, 0.016, 0.042],
      [-0.072, 0.018, 0.043],
      [-0.055, 0.019, 0.042],
      [-0.039, 0.022, 0.038],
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
      const pad = ramp(c, 0, 0.7) * inner * sin(PI * ramp(-y, 0.01, 0.085))
      // Round the heel and flatten the palm across the four knuckles.
      // Base the curve on the actual width of this section. At the closed
      // end all the vertices must meet, regardless of their angle.
      const across = z / 0.043
      const breadth = 1 + 0.11 * grip * (2 * sn * c) ** 2
      const back = Math.max(0, side * sn)
      const knuckle = back * ramp(-y, 0.045, 0.082) * sin(PI * z / 0.0205) ** 2
      return [
        x * breadth - side * (0.009 * grip * across ** 2 + 0.01 * pad - 0.0016 * knuckle),
        y + grip * (0.006 * across ** 2 - 0.005 * across),
        z * breadth,
        1 - 0.14 * inner * grip + 0.12 * pad + 0.065 * knuckle,
      ]
    },
  )
}

// A nail follows the curve of the fingertip. Round the corners in plan
// and sink the cuticle just under the skin.
function nailPlate(b, fine, colour, at) {
  sheet(b, fine ? 6 : 4, fine ? 5 : 3, (u, v) => {
    const t = 2 * u - 1
    const w = t * (1 - 0.38 * (2 * v - 1) ** 4)
    const h = v + (0.15 - 0.23 * v) * t * t
    return [...at(w, h), 0.91 + 0.1 * v + 0.14 * v ** 8]
  }, colour)
}

// Both joints of each finger belong to the costume mesh. Blending across
// the knuckle keeps the skin continuous as the hand opens to make a point.
export function fingers(rig, wrist, side, skin, scale, fine) {
  const { part, blend, nails = true } = rig
  const slim = S.figures.build === 'tailored'
  const nail = new Color(skin).lerp(new Color(0xffceba), 0.17)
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
          section(1, 0.44, 1.02),
          section(0.95, 0.72, 1.05),
          section(0.87, 0.81, 1.03),
          section(0.76, 0.8, 0.98),
          section(0.7, 0.87, 1),
          section(0.57, 0.87, 1),
          section(0.46, 0.98, 1.04),
          section(0.38, 0.96, 1),
          section(0.2, 1.01, 0.98),
          section(0.08, 1.12, 0.96),
          section(-0.04, 1.2, 0.99),
          section(-0.18, 1.02, 0.93),
          section(-0.28, 0, 0.88),
        ]
        // Street hands keep the same bends with fewer rings between them.
        const profile = fine ? rows : [0, 1, 2, 3, 5, 7, 9, 11, 13].map((j) => rows[j])
        rings(b, fine ? 12 : 8, profile, skin)
        if (nails) nailPlate(b, fine, nail, (w, h) => {
          const t = 0.775 + h * 0.187
          const r = width * scale
          return [
            side * (r * (0.865 - 0.19 * w * w - 0.09 * h ** 3) - curl * ramp(t, 0.65, 1)),
            -len * t,
            w * r * 0.5 * side,
          ]
        })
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
        [0.008, 0.019, -0.013, 0, 0.88],
        [0.004, 0.012, -0.009, 0.015, 0.9],
        [-0.003, 0.003, -0.002, 0.019],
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
    if (nails) nailPlate(b, fine, nail, (w, h) => [
      (-0.021 - 0.006 * h - 0.0066 * w * side) * scale * side,
      -0.036 - 0.014 * h + 0.0027 * w * side,
      (0.0346 - 0.002 * w * w - 0.002 * h * h) * scale,
    ])
  })
  blend(thumb, wrist, (y) => ramp(y, -0.018, 0.009))

  return grasping(joints, thumb, side)
}

// With a rigid handle the short outer fingers and the long middle ones
// reach it at different angles. Each pair gives the bend at the knuckle
// and the next joint. The last three values turn the opposing thumb.
const grips = {
  book: [[0.06, 0.05], [0.12, 0.1], [0.16, 0.05], [0.04, 0.1], [0.29, 0.32, 0.4]],
  corner: [[0.53, 1.08], [0.58, 1], [0.55, 1.08], [0.34, 1.03], [-0.07, 0.11, -0.31]],
  bow: [[0.64, 1.8], [1.06, 1.35], [1.04, 1.2], [0.42, 1.35], [0.46, 0.32, 0.18]],
  staff: [[0.6, 1.45], [0.3, 1.7], [0.16, 1.75], [0.2, 1.25], [0.55, 0.32, 0.58]],
}

// How a hand closes: `curl` bends the fingers, `spread` parts them and
// `paper` lays them flat to hold a sheet.
export function grasping(joints, thumb, side) {
  // Across a sheet the fingertips must lie in one plane. The short
  // outside finger extends a little further and the thumb opposes them.
  const flat = [0.363, 0.404, 0.36, 0.16]
  function grasp(curl, spread, paper = 0, support = 0) {
    for (let i = 0; i < joints.length; i++) {
      const { root, tip } = joints[i]
      const bend = MathUtils.lerp(curl * (0.84 + i * 0.135), flat[i], paper)
      root.rotation.set((i - 1.5) * (0.037 + 0.085 * spread), 0, -side * 0.68 * bend)
      tip.rotation.z = -side * 1.23 * bend
    }
    // Oppose the fingertips around a handle. Under a weight the thumb
    // lies out nearly level with the heel of the hand.
    const grip = ramp(curl, 0.64, 1.12)
    thumb.rotation.set(
      0.32 * curl - 0.24 * spread + 0.39 * grip - 0.33 * support,
      -side * (0.28 * curl + 0.16 * grip),
      side * (0.74 * support - 0.16 * spread - 0.22 * grip),
    )
    if (paper) {
      thumb.rotation.x = MathUtils.lerp(thumb.rotation.x, 0.29, paper)
      thumb.rotation.y = MathUtils.lerp(thumb.rotation.y, -side * 0.05, paper)
      thumb.rotation.z = MathUtils.lerp(thumb.rotation.z, side * 0.04, paper)
    }
  }
  grasp.around = (kind) => {
    const angles = grips[kind]
    for (let i = 0; i < joints.length; i++) {
      const { root, tip } = joints[i]
      root.rotation.set(0, 0, -side * angles[i][0])
      tip.rotation.z = -side * angles[i][1]
    }
    const [x, y, z] = angles[4]
    thumb.rotation.set(x, -side * y, -side * z)
  }
  return grasp
}
