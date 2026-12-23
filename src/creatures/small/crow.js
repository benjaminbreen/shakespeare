// A carrion crow that sits on something and is not afraid of it: it turns its
// head in jerks, looks down at what it is standing on, and settles its wings.
// Not one of the creatures that come and go (small.js): sights.js in the
// country puts it on the arm of a scarecrow.
import { Model, skinned, rod, ball, eye, limb, mix, ease, lerp, lumps } from './kit.js'
import { sweep, hug, patch, feather } from '../plumage.js'

const { sin, PI, abs, exp } = Math

// [y, z, half width, above, below], tail to bill, in metres.
const line = [
  [0.172, -0.128, 0.012, 0.012, 0.012],
  [0.176, -0.098, 0.033, 0.028, 0.03],
  [0.184, -0.047, 0.056, 0.047, 0.056],
  [0.198, 0.007, 0.066, 0.055, 0.068],
  [0.216, 0.054, 0.063, 0.053, 0.069],
  [0.242, 0.088, 0.051, 0.048, 0.057],
  [0.268, 0.11, 0.04, 0.041, 0.045],
  [0.289, 0.127, 0.036, 0.037, 0.037],
  [0.299, 0.149, 0.033, 0.032, 0.032],
  [0.298, 0.171, 0.0245, 0.0245, 0.023],
  [0.293, 0.189, 0.0135, 0.0145, 0.0135],
  [0.289, 0.212, 0.0092, 0.0112, 0.0085],
  [0.28, 0.24, 0.0012, 0.002, 0.0014],
]
const black = 0x111215, blue = 0x1b1e2a
const paint = (u, up, side, [x, y, z]) => (u > 9.8 ? { color: up > 0 ? 0x1d1c1d : 0x141314, nap: 'horn' } : { color: mix(black, blue, 0.6 * lumps(x * 90, y * 90, z * 90) * ease(-0.2, 0.7, up)), nap: 'feather' })

export function* crow() {
  const m = new Model(30)
  const trunk = m.bone('trunk', [0, 0.13, 0])
  const head = m.bone('head', [0, 0.25, 0.092], 'trunk')
  const tail = m.bone('tail', [0, 0.18, -0.1], 'trunk')
  const wings = [-1, 1].map((d) => m.bone('wing' + d, [d * 0.055, 0.225, 0.055], 'trunk'))
  const neck = (p, s) => {
    const k = ease(4.8, 6.8, s)
    return k >= 1 ? [[head, 1]] : k <= 0 ? [[trunk, 1]] : [[head, k], [trunk, 1 - k]]
  }
  m.on(neck, (k) => sweep(k, line, { around: 32, fine: (i) => (i > 9 ? 3 : 2), feathers: 34, paint }))
  yield
  m.on(head, (k) => {
    for (const d of [-1, 1]) {
      ball(k, [d * 0.0285, 0.306, 0.158], [0.0042, 0.0068, 0.0068], 12, 7, 0x1a191c, { nap: 'bare' })
      eye(k, [d * 0.0308, 0.306, 0.158], 0.0054, 0x120d0a, { out: [d, 0.45, 0.5], n: 12 })
      // Bristles laid over the root of the bill.
      for (let i = 0; i < 4; i++) rod(k, [[d * (0.004 + i * 0.0026), 0.3045 - i * 0.0035, 0.178], [d * (0.0045 + i * 0.0026), 0.3045 - i * 0.0038, 0.206]], 0.0011, 5, 3, 0x101116, { nap: 'horn' })
    }
    rod(k, [[0, 0.2805, 0.239], [0, 0.2872, 0.212], [0, 0.289, 0.186]], 0.0009, 5, 5, 0x080708, { nap: 'horn' })
  })
  for (const [i, d] of [[0, -1], [1, 1]]) {
    yield
    m.on(wings[i], (k) => {
      patch(k, (p, q) => hug(line, lerp(4.8, 1.1, p), lerp(0.62 - 0.32 * p, lerp(1.72, 1.2, p), q), -0.004 + ease(0, 0.2, p) * (0.008 + 0.009 * sin(PI * q))), {
        rows: 14, cols: 8, feather: 0.021, side: d, s: 3,
        paint: (p, q) => ({ color: mix(black, blue, 0.75 * lumps(p * 9, q * 6, 2) + 0.2 * (1 - q)), nap: 'feather' }),
      })
      for (let j = 0; j < 6; j++)
        feather(k, { root: [0.069 - 0.007 * j, 0.201 + 0.007 * j, -0.02], tip: [0.03 - 0.003 * j, 0.172 + 0.0095 * j, -0.215 + 0.02 * j], up: [0.8, 0.6, 0], width: 0.03, sag: 0.05, color: 0x191b22, end: 0x0f1014, side: d, long: 5 })
    })
  }
  yield
  m.on(tail, (k) => {
    for (let i = 0; i < 9; i++) {
      const f = (i / 8) * 2 - 1
      feather(k, { root: [f * 0.014, 0.182 - 0.003 * abs(f), -0.095], tip: [f * 0.04, 0.166 - 0.008 * abs(f), -0.262 + 0.02 * f * f], width: 0.032, sag: 0.02, camber: 0.2, color: 0x181a21, end: 0x0f1014, long: 5 })
    }
  })
  yield
  // Feathered to the hock, then black scaled legs, and toes round the sleeve.
  m.on(0, (k) => {
    for (const d of [-1, 1]) {
      limb(k, [[d * 0.028, 0.135, 0.012], [d * 0.031, 0.075, -0.012]], [0.019, 0.007], 9, 0x15161b)
      limb(k, [[d * 0.031, 0.078, -0.012], [d * 0.034, 0.008, 0.014]], [0.0048, 0.0042], 7, 0x17171a)
      for (const [x, z] of [[0.014, 0.046], [0, 0.053], [-0.013, 0.044], [0.002, -0.03]])
        limb(k, [[d * 0.034, 0.008, 0.014], [d * (0.034 + x * 0.6), 0.0085, 0.014 + z * 0.55], [d * (0.034 + x), -0.012, 0.014 + z]], [0.0036, 0.003, 0.0013], 6, 0x17171a, { knob: 0 })
    }
  })
  return m.done()
}

// One of them, on its perch.
export function perched(made, seed = 1) {
  const { mesh, bone } = skinned(made)
  let look = 0, gaze = 0, tilt = 0, nod = 0, n = seed * 7, ruffle = 3 + seed
  mesh.name = 'A crow'
  return {
    mesh,
    step(t, dt, toward) {
      look -= dt
      if (look <= 0) {
        // Round about, down at the sleeve, and at whoever has come.
        n++
        const u = (sin(n * 12.9898) * 43758.5453) % 1, v = abs(u)
        gaze = toward !== null && n % 3 === 0 ? toward : (v - 0.5) * 2.4
        tilt = n % 3 === 0 ? 0.35 : (((v * 7) % 1) - 0.5) * 0.5
        nod = n % 5 === 0 ? 0.7 : 0
        look = 0.5 + 1.7 * ((v * 13) % 1)
      }
      const quick = 1 - exp(-dt * 20)
      bone.head.rotation.y += (gaze - bone.head.rotation.y) * quick
      bone.head.rotation.z += (tilt - bone.head.rotation.z) * quick
      bone.head.rotation.x += (nod - bone.head.rotation.x) * quick
      ruffle -= dt
      if (ruffle < 0) ruffle = 7 + (n % 5)
      const f = ruffle < 0.9 ? sin((ruffle / 0.9) * PI) : 0
      bone.trunk.position.y = bone.trunk.rest.y + 0.0016 * sin(t * 2.6)
      bone.trunk.rotation.x = 0.05 * nod - 0.08 * f
      bone.tail.rotation.x = -0.2 * f * sin(t * 30) - 0.12 * nod
      for (const d of [-1, 1]) bone['wing' + d].rotation.set(0, d * 0.22 * f, d * 0.24 * f)
    },
  }
}
