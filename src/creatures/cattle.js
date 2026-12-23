// Cattle and sheep. See body.js for how an animal is built, net.js for the
// mesh and hoofed.js for the eyes, ears, horns and gait.
import * as T from 'three'
import { finishBuild } from '../world/build.js'
import { sides, smooth, clamp, wave, template, bones, clothe, finish } from './body.js'
import { mesh } from './net.js'
import { along, chance, weighted, clay, limbs, sheet, stem, eye, ear, lock, mark, nostril, graze, step, vectors } from './hoofed.js'
import { jawed, lining, chinned, lid, spare } from './near.js'

const { sin, cos, PI, max, min, abs, sqrt, hypot, round } = Math
const { unit, plus, sub } = vectors
const C = (c) => new T.Color(c)

// ---- Cattle.

// Cattle of the 1590s were smaller than modern breeds, long-horned or
// short-horned, in reds, browns, blacks, brindles, duns and pied mixtures.
// `odds` are a judgement: plain red and brown beasts the most common.
const cattleCoats = [
  { odds: 3, body: 0x634b42, dark: 0x3b2923, light: 0x94755f }, // deep red
  { odds: 3, body: 0x705a4b, dark: 0x43352c, light: 0x9c8570 }, // red-brown
  { odds: 2, body: 0x37302c, dark: 0x201c1a, light: 0x54463c }, // black
  { odds: 2, body: 0x8c7b68, dark: 0x54493e, light: 0xab9d88 }, // dun
  { odds: 1.5, body: 0x7d6552, dark: 0x3c312a, light: 0x9f8872, brindle: true },
  { odds: 1, body: 0x6b4c41, dark: 0x3b2620, light: 0x94705a, pied: 0xb8ad9a },
  { odds: 1, body: 0x38312d, dark: 0x201c1a, light: 0x4a3f38, pied: 0xb4aa98 },
  { odds: 1, body: 0x6c4f44, dark: 0x3e2820, light: 0x977360, face: 0xb8ae9b },
]

// The head: poll at `poll`, face sloping down at `slope`.
const cowHead = along([0, 1.195, 0.975], 0.86)
// `near`: with a mouth that opens, for a close look (near.js).
export function cowShape(near = false) {
  const { shapes, ell, cone } = clay()
  const b = {
    trunk: [null, 0, 0.95, 0],
    neck: ['trunk', 0, 0.91, 0.46],
    nape: ['neck', 0, 1.0, 0.73],
    head: ['nape', 0, 1.11, 0.95],
    tail: ['trunk', 0, 1.18, -0.77],
    dock: ['tail', 0, 0.8, -0.87],
    earL: ['head', 0.076, 1.12, 0.96],
    earR: ['head', -0.076, 1.12, 0.96],
  }
  if (near) {
    b.jaw = ['head', ...cowHead.at(0, -0.085, 0.085)]
    // The skin at the corners of the mouth goes half as far as the jaw.
    b.gape = ['head', ...cowHead.at(0, -0.085, 0.085)]
  }
  limbs(b, [
    ['F', [0.16, 0.99, 0.4], [0.158, 0.36, 0.445], [0.16, 0.1, 0.43]],
    ['H', [0.15, 0.98, -0.58], [0.158, 0.49, -0.775], [0.16, 0.105, -0.745]],
  ])
  // The barrel hangs from a long level back.
  ell([0, 0.87, 0.02], [0.235, 0.29, 0.5], 'trunk', 'body')
  ell([0, 0.76, -0.03], [0.225, 0.215, 0.37], 'trunk', 'belly', { rot: [0.1, 0, 0] })
  ell([0, 0.83, 0.36], [0.18, 0.27, 0.25], 'trunk', 'body')
  ell([0, 1.03, -0.36], [0.17, 0.12, 0.3], 'trunk', 'body')
  // The bones of the back: withers, spine, the hooks of the hips, the pins
  // either side of the tail.
  const fine = { k: 0.016 }
  ell([0, 1.12, 0.36], [0.05, 0.09, 0.17], 'trunk', 'back', { k: 0.03 })
  cone([0, 1.15, 0.3], [0, 1.125, -0.06], 0.05, 0.04, 'trunk', 'back', { k: 0.02, sx: 0.8 })
  cone([0, 1.125, -0.06], [0, 1.165, -0.44], 0.04, 0.045, 'trunk', 'back', { k: 0.02, sx: 0.8 })
  cone([0, 1.165, -0.44], [0, 1.175, -0.74], 0.05, 0.036, 'trunk', 'back', { k: 0.02, sx: 0.9 })
  for (const s of sides) {
    cone([s * 0.05, 1.135, -0.41], [s * 0.185, 1.105, -0.43], 0.038, 0.032, 'trunk', 'hip', { k: 0.026 })
    cone([s * 0.185, 1.1, -0.43], [s * 0.15, 0.95, -0.52], 0.036, 0.06, 'trunk', 'hip', { k: 0.03 })
    cone([s * 0.17, 1.06, -0.46], [s * 0.09, 1.06, -0.78], 0.045, 0.04, 'trunk', 'hip', { k: 0.03 })
    ell([s * 0.085, 1.075, -0.808], [0.028, 0.034, 0.034], 'trunk', 'pin', fine)
    // The hollow of the flank, between the last rib and the hip.
    ell([s * 0.3, 1.01, -0.285], [0.07, 0.1, 0.08], 'trunk', 'body', { k: 0.036, cut: true })
    // Ribs, only just to be made out.
    for (let i = 0; i < 5; i++) {
      const z = 0.19 - i * 0.066
      cone([s * (0.15 + 0.012 * i), 1.03 - 0.006 * i, z + 0.02], [s * (0.212 + 0.004 * min(i, 3)), 0.8, z - 0.05], 0.02, 0.0188 - 0.0006 * i, 'trunk', 'body', { k: 0.009 })
    }
  }
  // Rump, falling away behind.
  ell([0, 1.0, -0.6], [0.155, 0.16, 0.21], 'trunk', 'body', { k: 0.03 })
  // Neck, with a thin crest above and the dewlap below, from the jaw to the
  // brisket between the forelegs.
  const lean = { k: 0.026, sx: 0.6 }
  cone([0, 0.99, 0.42], [0, 1.03, 0.73], 0.17, 0.125, 'neck', 'neck', lean)
  cone([0, 1.03, 0.73], [0, 1.09, 0.97], 0.125, 0.096, 'nape', 'neck', { k: 0.022, sx: 0.62 })
  cone([0, 1.145, 0.4], [0, 1.145, 0.73], 0.05, 0.042, 'neck', 'neck', { k: 0.02, sx: 0.8 })
  ell([0, 0.66, 0.53], [0.085, 0.13, 0.13], 'trunk', 'brisket', { k: 0.03 })
  cone([0, 0.6, 0.6], [0, 0.8, 0.7], 0.05, 0.05, 'trunk', 'dewlap', { k: 0.014, sx: 0.36 })
  cone([0, 0.8, 0.7], [0, 0.93, 0.82], 0.05, 0.034, 'neck', 'dewlap', { k: 0.014, sx: 0.4 })
  cone([0, 0.93, 0.82], [0, 0.985, 0.98], 0.034, 0.028, 'nape', 'dewlap', { k: 0.014, sx: 0.6 })

  // Head. Measured from the poll: eyes at 0.16, nose at 0.46.
  const H = cowHead
  const h = (c, r, tag, o = {}) => ell(H.at(...c), r, 'head', tag, { rot: H.rot, k: 0.013, ...o })
  const hc = (a, z, ra, rb, tag, o = {}) => cone(H.at(...a), H.at(...z), ra, rb, 'head', tag, { k: 0.013, ...o })
  h([0, -0.06, 0.06], [0.082, 0.058, 0.09], 'head', { k: 0.02 })
  hc([-0.045, -0.016, 0.005], [0.045, -0.016, 0.005], 0.03, 0.03, 'head') // poll
  h([0, -0.006, 0], [0.045, 0.028, 0.034], 'head')
  h([0, -0.03, 0.12], [0.07, 0.035, 0.09], 'head')
  hc([0, -0.055, 0.14], [0, -0.052, 0.36], 0.068, 0.046, 'face', { sx: 0.96 })
  hc([0, -0.022, 0.18], [0, -0.02, 0.4], 0.03, 0.026, 'face')
  h([0, -0.055, 0.405], [0.07, 0.046, 0.05], 'muzzle')
  h([0, -0.052, 0.44], [0.062, 0.039, 0.028], 'muzzle', { k: 0.008 })
  if (!near) h([0, -0.11, 0.39], [0.044, 0.021, 0.055], 'lip', { k: 0.006 })
  else {
    const j = (c, r, tag, o = {}) => ell(H.at(...c), r, 'jaw', tag, { rot: H.rot, k: 0.008, ...o })
    j([0, -0.115, 0.4], [0.045, 0.02, 0.036], 'lip')
    j([0, -0.131, 0.375], [0.037, 0.025, 0.05], 'lip')
    j([0, -0.141, 0.27], [0.036, 0.029, 0.11], 'jaw')
    for (const s of sides) {
      cone(H.at(s * 0.044, -0.155, 0.12), H.at(s * 0.03, -0.128, 0.36), 0.031, 0.024, 'jaw', 'jaw', { k: 0.012 })
      ell(H.at(s * 0.046, -0.13, 0.225), [0.016, 0.047, 0.105], 'gape', 'cheek', { rot: H.rot, k: 0.012 })
    }
  }
  for (const s of sides) {
    h([s * 0.07, -0.036, 0.148], [0.031, 0.026, 0.044], 'head', { k: 0.01 }) // brow
    h([s * 0.099, -0.062, 0.164], [0.018, 0.017, 0.022], 'head', { k: 0.006, cut: true }) // socket
    hc([s * 0.062, -0.1, 0.17], [s * 0.05, -0.075, 0.3], 0.018, 0.012, 'face', { k: 0.012 }) // cheek bone
    h([s * 0.045, -0.13, 0.11], [0.032, 0.062, 0.075], 'cheek', { k: 0.014 })
    if (!near) hc([s * 0.042, -0.165, 0.13], [s * 0.022, -0.112, 0.37], 0.026, 0.017, 'jaw', { k: 0.014 })
    h([s * 0.048, -0.04, 0.45], [0.02, 0.019, 0.02], 'muzzle', { k: 0.006 }) // wing of the nostril
  }
  // Tail: a thin rope from between the pins.
  cone([0, 1.175, -0.74], [0, 1.1, -0.845], 0.034, 0.026, 'tail', 'tail', { k: 0.014 })
  cone([0, 1.1, -0.845], [0, 0.8, -0.87], 0.026, 0.017, 'tail', 'tail', { k: 0.01 })
  cone([0, 0.8, -0.87], [0, 0.56, -0.87], 0.017, 0.015, 'dock', 'tail', { k: 0.01 })

  for (const [s, side] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const u = side + 'Fu',
      l = side + 'Fl',
      f = side + 'Ff',
      U = side + 'Hu',
      L = side + 'Hl',
      G = side + 'Hf'
    // Foreleg: shoulder blade, point of the shoulder, upper arm, elbow.
    cone([s * 0.1, 1.09, 0.33], [s * 0.15, 0.86, 0.54], 0.045, 0.06, u, 'shoulder', { k: 0.024, sx: 0.8 })
    cone([s * 0.15, 0.98, 0.33], [s * 0.16, 0.76, 0.4], 0.075, 0.08, u, 'shoulder', { k: 0.03, sx: 0.6 })
    cone([s * 0.15, 0.85, 0.54], [s * 0.16, 0.7, 0.4], 0.058, 0.068, u, 'shoulder', { k: 0.024, sx: 0.8 })
    ell([s * 0.145, 0.69, 0.335], [0.026, 0.042, 0.036], u, 'leg', { k: 0.014 })
    // Forearm, knee, cannon with its tendon behind, fetlock, pastern.
    cone([s * 0.16, 0.68, 0.41], [s * 0.158, 0.43, 0.44], 0.068, 0.036, u, 'leg', { k: 0.018, sx: 0.76 })
    ell([s * 0.158, 0.365, 0.445], [0.037, 0.05, 0.034], l, 'leg', { k: 0.01 })
    ell([s * 0.158, 0.36, 0.458], [0.031, 0.036, 0.026], l, 'leg', { k: 0.008 })
    cone([s * 0.158, 0.34, 0.442], [s * 0.16, 0.13, 0.438], 0.026, 0.023, l, 'shank', { k: 0.009 })
    cone([s * 0.158, 0.35, 0.42], [s * 0.16, 0.12, 0.414], 0.014, 0.014, l, 'shank', { k: 0.008 })
    ell([s * 0.16, 0.105, 0.43], [0.034, 0.03, 0.033], f, 'shank', { k: 0.01 })
    // Hind leg: thigh, stifle, gaskin, the cord to the point of the hock.
    cone([s * 0.125, 0.98, -0.58], [s * 0.165, 0.74, -0.44], 0.12, 0.072, U, 'haunch', { k: 0.026, sx: 0.62 })
    cone([s * 0.1, 1.02, -0.755], [s * 0.145, 0.72, -0.69], 0.045, 0.052, U, 'haunch', { k: 0.024, sx: 0.8 })
    ell([s * 0.125, 0.86, -0.62], [0.075, 0.15, 0.12], U, 'haunch', { k: 0.028 })
    ell([s * 0.178, 0.725, -0.42], [0.036, 0.048, 0.04], U, 'haunch', { k: 0.018 })
    cone([s * 0.165, 0.73, -0.49], [s * 0.158, 0.52, -0.755], 0.074, 0.032, U, 'leg', { k: 0.018, sx: 0.62 })
    cone([s * 0.15, 0.7, -0.7], [s * 0.156, 0.55, -0.82], 0.026, 0.014, U, 'leg', { k: 0.014 })
    cone([s * 0.155, 0.68, -0.65], [s * 0.157, 0.54, -0.79], 0.03, 0.018, U, 'leg', { k: 0.014, sx: 0.5 })
    ell([s * 0.157, 0.535, -0.826], [0.02, 0.028, 0.018], L, 'leg', { k: 0.008 })
    cone([s * 0.157, 0.53, -0.82], [s * 0.158, 0.44, -0.79], 0.02, 0.022, L, 'leg', { k: 0.009 })
    ell([s * 0.158, 0.485, -0.775], [0.032, 0.045, 0.036], L, 'leg', { k: 0.01 })
    cone([s * 0.158, 0.46, -0.772], [s * 0.16, 0.13, -0.742], 0.028, 0.024, L, 'shank', { k: 0.01, sx: 0.86 })
    cone([s * 0.158, 0.46, -0.797], [s * 0.16, 0.12, -0.765], 0.013, 0.013, L, 'shank', { k: 0.008 })
    ell([s * 0.16, 0.11, -0.747], [0.034, 0.03, 0.034], G, 'shank', { k: 0.01 })
    for (const [bone, z, w] of [
      [f, 0.43, 1.04],
      [G, -0.747, 0.96],
    ]) {
      for (const e of sides) {
        const x = s * 0.16 + e * 0.0215
        cone([x, 0.09, z + 0.008], [x, 0.058, z + 0.026], 0.019 * w, 0.021 * w, bone, 'shank', { k: 0.006 })
        cone([x, 0.036, z + 0.018], [x - e * 0.003, 0.014, z + 0.062], 0.022 * w, 0.0135 * w, bone, 'hoof', { k: 0.004, sx: 0.86 })
        cone([x, 0.016, z + 0.004], [x, 0.012, z + 0.05], 0.0185 * w, 0.013 * w, bone, 'hoof', { k: 0.004, sx: 0.9 })
        ell([s * 0.16 + e * 0.02, 0.088, z - 0.036], [0.01, 0.014, 0.01], bone, 'hoof', { k: 0.004 })
      }
    }
  }
  const nose = H.at(0, -0.07, 0.475)
  const share = [1.33, 0.42, -1.08]
  return {
    bones: b,
    shapes,
    k: 0.034,
    mesh: near ? jawed : mesh,
    jaw: { most: [1500] },
    finest: 0.0088,
    // Small cells for the feet and the head, middling for the legs.
    cell: (x, y, z) => (y < 0.13 ? 0.01 : z > 0.98 && y > 0.7 ? 0.01 : z < -0.82 ? 0.013 : y < 0.62 ? 0.02 : z > 0.88 || z < -0.78 ? 0.02 : 0.036),
    care: (x, y, z) => (z > 0.9 && y > 0.7 ? 5 : y < 0.6 ? 2.5 : 1),
    wider: 2.2,
    most: [11000, 1560],
    soft: 0.03,
    head: H,
    gait: { stride: 1.18, duty: 0.64, lift: 0.075, foot: 1, swish: 0.3, sink: 0.01, graze: graze(b, nose, share) },
  }
}

// `coarse` above 1 gives the lighter body used for the many beasts of the
// streets and of Smithfield.
export function cow(rig, parent, seed, coarse = 1) {
  return finishBuild(cowSteps(rig, parent, seed, coarse))
}
export function* cowSteps(rig, parent, seed, coarse = 1) {
  const fine = coarse <= 1, near = coarse === 0
  const t = near ? yield* template('cow, near', () => cowShape(true)) : yield* template('cow', cowShape, fine ? 1 : 3)
  const r = chance(seed, 1)
  const c = weighted(r, cattleCoats)
  // About 1.14 to 1.26 m at the withers.
  const size = 0.95 + r() * 0.1
  const female = r() < 0.55
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const body = C(c.body).multiplyScalar(0.9 + 0.2 * r()),
    dark = C(c.dark),
    light = C(c.light),
    white = c.pied ? C(c.pied) : null,
    face = c.face ? C(c.face) : null,
    mud = C(0x74644e),
    hoof = C(0x2b241e),
    col = C(0)
  const pink = c.pied || c.face
  const nose = C(pink ? 0x9a7a6e : 0x574b45)
  const mealy = c.brindle ? 0.1 : r() < 0.4 ? 0.65 : 0.15
  const ring = C(c.light).lerp(C(0xbfb29c), 0.4)
  const off = r() * 10
  const wet = 0.4 + 0.6 * r()
  const H = t.head
  const paint = (x, y, z, tag, nx, ny) => {
      const m = wave(x + off, y, z, 9)
      if (tag === 'hoof') return col.copy(hoof).lerp(mud, 0.35 * smooth(0.05, 0, y))
      col.copy(body)
      const headed = tag === 'head' || tag === 'face' || tag === 'muzzle' || tag === 'cheek' || tag === 'jaw' || tag === 'lip'
      // Darker on the neck, head and legs, paler below and inside the legs.
      col.lerp(dark, 0.3 * smooth(0.4, 0.75, z) + 0.12 * m)
      col.lerp(dark, 0.35 * smooth(1.08, 1.17, y) * (1 - smooth(0.6, 0.8, z)))
      col.lerp(light, 0.55 * smooth(0.05, -0.75, ny) * smooth(0.45, 0.62, y))
      if (white) {
        const edge = wave(x * 0.55 + off, y * 0.9, z * 0.8, 5.2) + 0.12 * wave(x, y, z + off, 34)
        const low = 0.4 * smooth(0.75, 0.5, y) - 0.25 * smooth(0.75, 0.95, z)
        col.lerp(white, smooth(0.16, 0.24, edge + low))
      }
      if (headed) {
        const v = (y - H.at(0, 0, 0)[1]) * cos(H.rot[0]) + (z - H.at(0, 0, 0)[2]) * sin(H.rot[0])
        const u = -(y - H.at(0, 0, 0)[1]) * sin(H.rot[0]) + (z - H.at(0, 0, 0)[2]) * cos(H.rot[0])
        if (face) {
          const w = 0.054 + 0.05 * smooth(0.17, 0.3, u) + 0.008 * wave(x + off, y, z, 55)
          col.lerp(face, smooth(w + 0.014, w - 0.012, abs(x)) * smooth(-0.16, -0.12, v) + smooth(-0.15, -0.17, v) * 0.8)
        } else col.lerp(dark, 0.3 * smooth(0.2, 0.36, u))
        // A pale ring round the muzzle, and dark skin round the eyes.
        if (!face) col.lerp(ring, mealy * smooth(0.35, 0.4, u) * (tag === 'muzzle' || tag === 'face' ? 1 : 0.4))
        if (tag === 'lip') col.lerp(ring, 0.4)
        // The bare wet skin between and below the nostrils.
        col.lerp(nose, smooth(0.446, 0.456, u - 0.12 * max(0, abs(x) - 0.03)) * smooth(-0.092, -0.08, v))
        col.lerp(dark, 0.6 * smooth(0.045, 0.022, hypot(abs(x) - 0.09, v + 0.062, u - 0.162)))
      }
      if (tag === 'tail') col.lerp(dark, 0.55 * smooth(1.0, 0.7, y))
      // Mud from the road: caked on the feet, splashed to the hocks and on
      // the belly and the backs of the thighs.
      const splash = smooth(0.6, 0.16, y + 0.12 * m) + 0.35 * smooth(0.75, 0.6, y) * smooth(-0.3, -0.7, ny)
      return col.lerp(mud, clamp(splash * wet) * 0.8)
    }
  // The front of the muzzle is wet skin.
  const cover = (tag, y) => (tag === 'muzzle' && y < H.at(0, -0.045, 0.45)[1] ? 'wet' : c.brindle && tag !== 'muzzle' && tag !== 'lip' ? 'brindle' : 'hair')
  const maw = near && { H, v: -0.1, half: 0.04, from: 0.17, to: 0.43 }
  const inside = near && lining(H, maw)
  clothe(rig, t, named, near ? inside.lined(paint) : paint, cover)
  if (near) chinned(rig, t, named, paint, cover, { ...maw, ...inside, tongue: { wide: 0.024, high: 0.012, to: 0.408, color: pink ? 0x9d6660 : 0x6a4a4a }, teeth: { n: 8, half: 0.026, tall: 0.012, back: 0.014, round: 0.016 } })
  const black = C(0x0d0908)
  for (const s of sides) {
    const nose = near ? (named[s > 0 ? 'noseL' : 'noseR'] = spare(rig, named.head, H.at(s * 0.046, -0.038, 0.455), at.head)) : named.head
    nostril(rig, nose, t, H.at(s * 0.046, -0.036, 0.462), H.way(s * 0.42, 0.12, 0.9), H.way(s * 0.75, 0.6, -0.3), 0.019, 0.0105, black, fine)
    // The line of the mouth, back from under the nose.
    const lipLine = [0.44, 0.41, 0.375, 0.335, 0.3].map((u, i) => [u, -0.096 + 0.004 * i])
    const strip = [0.0025, -0.0025].map((w) => lipLine.map(([u, v]) => H.at(s * 0.11, v + w, u)))
    if (!near) mark(rig, named.head, t, strip, H.way(-s, 0, 0), black.clone().lerp(dark, 0.4), { kind: 'bare', flip: s > 0, rise: fine ? 0.0012 : 0.005 })
  }

  const lids = []
  // Horns: the old cattle carried both long and short ones, and some none.
  const horned = r()
  const long = horned < 0.1 ? 0 : horned < 0.5 ? 0.3 + r() * 0.12 : 0.15 + r() * 0.1
  const lift = 0.25 + r() * 0.5,
    sweep = 0.2 + r() * 0.5
  const pale = C(0xc6b492).multiplyScalar(0.85 + 0.2 * r()),
    base = C(0x6e5e49),
    tip = C(0x221c18)
  for (const s of sides) {
    if (long) {
      const N = near ? 20 : fine ? 9 : 5
      const pts = []
      let p = H.at(s * 0.06, -0.022, 0.01)
      for (let i = 0; i <= N; i++) {
        pts.push(p)
        const f = i / N
        // Out and a little back from the poll, round to the front, then up.
        const d = unit([s * cos(1.35 * f * (0.7 + lift)), 0.02 + (0.15 + lift) * f * 1.5, -0.25 + sweep * sin(PI * min(1, f * 1.1)) * 1.3 - 0.2 * f])
        p = plus(p, d, long / N)
      }
      stem(rig, named.head, pts, (f) => (0.026 - 0.021 * f ** 1.15) * (0.75 + long) + 0.0015, (f) => col.copy(base).lerp(pale, smooth(0, 0.25, f)).lerp(tip, smooth(0.62, 0.95, f)).multiplyScalar(near ? 1 - 0.1 * (round(f * N) % 2) * (1 - f) : 1), { n: near ? 14 : fine ? 8 : 5 })
    }
    const inner = C(pink ? 0xa98a78 : 0x6d5648).lerp(light, 0.35)
    ear(rig, named[s > 0 ? 'earL' : 'earR'], H.at(s * 0.076, -0.06, 0.05), H.way(s, -0.16, -0.05), H.way(s * 0.25, 0.1, 1), { long: 0.2, wide: 0.056, cup: 0.75, hang: 0.2, back: body.clone().lerp(dark, 0.3), inside: inner, tip: dark, fine })
    eye(rig, named.head, H.at(s * 0.0785, -0.062, 0.164), H.way(s, 0.22, 0.3), H.way(0, -0.25, 1), 0.0215, { iris: C(0x1d120c), lid: body.clone().lerp(dark, 0.55), open: 0.62, fine })
    if (near) lids.push(lid(rig, named.head, at.head, H.at(s * 0.0785, -0.062, 0.164), H.way(s, 0.22, 0.3), H.way(0, -0.25, 1), 0.0215, { color: body.clone().lerp(dark, 0.5), open: 0.62 }))
  }
  // The tuft of the tail, and rough hair on the poll.
  const tuft = C(c.dark).lerp(mud, 0.2)
  const strands = fine ? 20 : 8
  for (let i = 0; i < strands; i++) {
    const a = (i / strands) * PI * 2 + r()
    const w = fine ? 0.034 : 0.055
    lock(rig, named.dock, [0.012 * sin(a), 0.68 - 0.13 * r(), -0.87 + 0.012 * cos(a)], [0.026 * sin(a), 0.37 + 0.1 * r(), -0.87 + 0.026 * cos(a)], w, col.copy(tuft).multiplyScalar(0.8 + 0.4 * r()), { face: [sin(a), 0, cos(a)], sag: [0.022 * sin(a) * (r() - 0.3), 0, 0.022 * cos(a) * (r() - 0.3)], steps: fine ? 3 : 2 })
  }
  for (let i = 0; i < (fine ? 12 : 0); i++) {
    const x = (r() - 0.5) * 0.09
    lock(rig, named.head, H.at(x, 0.006, -0.005 + 0.02 * r()), H.at(x * 1.5, 0.014, 0.06 + 0.03 * r()), 0.026, col.copy(face || body).lerp(dark, 0.1 + 0.3 * r()), { face: H.way(0, 1, 0.2), sag: H.way(0, -0.012, 0), steps: 2 })
  }
  // A cow's udder; a bullock's sheath.
  const skin = C(pink ? 0xa88474 : 0x8a6c5c).lerp(mud, 0.25)
  udder(rig, named.trunk, female, skin, body.clone().lerp(dark, 0.4), fine)
  const stand = {}
  for (const n of ['LF', 'RF', 'LH', 'RH']) stand[n] = (r() - 0.5) * (n[1] === 'F' ? 0.12 : 0.16)
  return finish({ kind: 'cow', root, named, at, size, gait: t.gait, coat: c, step, stand, female, lids, again: (rig) => cowSteps(rig, rig.top, seed, 0) })
}

// A small bag with four teats between the thighs, or a tuft under the belly.
function udder(rig, bone, female, skin, coat, fine) {
  if (!female) {
    for (const s of sides) lock(rig, bone, [s * 0.01, 0.575, -0.2], [0, 0.51, -0.18], 0.045, coat, { face: [s, 0, 0], tip: 0.2 })
    return
  }
  const n = fine ? 9 : 6,
    m = fine ? 5 : 3
  const rows = Array.from({ length: m + 1 }, (_, i) => {
    const f = (i / m) * PI * 0.5
    return Array.from({ length: n }, (_, j) => {
      const a = (j / n) * PI * 2
      const cleft = 1 - 0.12 * abs(cos(a)) ** 6
      return [0.088 * cos(f * 0.96) * cos(a) * 1.02, 0.7 - 0.14 * sin(f) * cleft, -0.5 + 0.12 * cos(f * 0.96) * sin(a)]
    })
  })
  sheet(rig, bone, rows, { closed: true, kind: 'bare', color: () => skin, shade: (i) => 0.7 + 0.3 * (1 - i / m), flip: false })
  for (const s of sides)
    for (const z of [-0.455, -0.545]) stem(rig, bone, [[s * 0.042, 0.59, z], [s * 0.046, 0.56, z], [s * 0.047, 0.535, z]], (f) => 0.012 - 0.004 * f, () => skin, { n: fine ? 5 : 3, kind: 'bare' })
}
// ---- Sheep.

// Most sheep then were small, lean and often horned; fleeces were white,
// grey, brown or black, and faces and legs white, tan, dark or speckled.
const fleeces = [
  { odds: 5, wool: 0xb3a994, deep: 0x7f745f },
  { odds: 3, wool: 0xa79b83, deep: 0x72664f },
  { odds: 1.2, wool: 0x7d766b, deep: 0x504a42 },
  { odds: 1, wool: 0x5b4a3c, deep: 0x372c24 },
  { odds: 0.7, wool: 0x3e3631, deep: 0x26201d },
]
const faces = [
  { odds: 3, hair: 0xb7ac98, dark: 0x8c7f6c },
  { odds: 2, hair: 0x6d6050, dark: 0x483c32 },
  { odds: 2, hair: 0x302a27, dark: 0x1c1817 },
  { odds: 1.5, hair: 0xaba08c, dark: 0x2f2926, speckled: true },
]
const sheepHead = along([0, 0.752, 0.4], 0.78)
// Locks of wool: ropes that hang down the sides, broken into lumps, with a
// parting along the back.
function locks(x, y, z) {
  const side = abs(x) > 0.001 ? (x > 0 ? 3.1 : 0) : 0
  const rope = sin(z * 112 + 3.1 * sin(y * 23 + z * 17 + side) + 2.3 * sin(z * 31 + side) + x * 40)
  const lump = sin(y * 63 + 2.6 * sin(z * 27 + side) + z * 21) * sin(z * 49 + 1.9 * sin(y * 31 + side) + x * 47)
  const part = max(0, 1 - (abs(x) / 0.02) ** 2) * smooth(0.5, 0.56, y) * smooth(0.36, 0.3, z)
  const thin = smooth(0.2, 0.34, y) * 0.6 + 0.4
  return thin * (0.003 * rope + 0.0042 * lump - 0.009 * part)
}
export function sheepShape(near = false) {
  const { shapes, ell, cone } = clay()
  const b = {
    trunk: [null, 0, 0.46, 0],
    neck: ['trunk', 0, 0.44, 0.19],
    nape: ['neck', 0, 0.55, 0.3],
    head: ['nape', 0, 0.695, 0.385],
    tail: ['trunk', 0, 0.54, -0.35],
    dock: ['tail', 0, 0.38, -0.39],
    earL: ['head', 0.03, 0.715, 0.4],
    earR: ['head', -0.03, 0.715, 0.4],
  }
  if (near) b.jaw = b.gape = ['head', ...sheepHead.at(0, -0.045, 0.045)]
  limbs(b, [
    ['F', [0.075, 0.5, 0.17], [0.07, 0.17, 0.2], [0.07, 0.052, 0.194]],
    ['H', [0.08, 0.48, -0.24], [0.074, 0.232, -0.335], [0.074, 0.054, -0.317]],
  ])
  const w = (o = {}) => ({ k: 0.026, ...o })
  // The fleece: a level back, sides that fall straight, a flat belly line.
  ell([0, 0.45, -0.03], [0.158, 0.145, 0.31], 'trunk', 'wool', w())
  ell([0, 0.375, -0.02], [0.13, 0.09, 0.25], 'trunk', 'wool', w())
  ell([0, 0.45, 0.17], [0.125, 0.15, 0.14], 'trunk', 'wool', w())
  ell([0, 0.36, 0.245], [0.08, 0.1, 0.08], 'trunk', 'wool', w())
  ell([0, 0.475, -0.25], [0.135, 0.125, 0.13], 'trunk', 'wool', w())
  cone([0, 0.565, 0.2], [0, 0.56, -0.02], 0.042, 0.042, 'trunk', 'wool', w({ sx: 1.2 }))
  cone([0, 0.56, -0.02], [0, 0.565, -0.29], 0.042, 0.045, 'trunk', 'wool', w({ sx: 1.4 }))
  // The neck rises from the shoulders; the wool is thick at the throat.
  cone([0, 0.475, 0.2], [0, 0.565, 0.3], 0.118, 0.085, 'neck', 'wool', w({ sx: 0.82 }))
  cone([0, 0.565, 0.3], [0, 0.683, 0.378], 0.08, 0.043, 'nape', 'wool', w({ sx: 0.82, k: 0.018 }))
  ell([0, 0.49, 0.325], [0.045, 0.075, 0.045], 'neck', 'wool', w({ k: 0.02 }))
  // Tail, left long.
  cone([0, 0.545, -0.335], [0, 0.39, -0.39], 0.036, 0.03, 'tail', 'wool', w({ k: 0.018 }))
  cone([0, 0.39, -0.39], [0, 0.215, -0.395], 0.028, 0.02, 'dock', 'wool', w({ k: 0.014, sx: 1.15 }))

  const H = sheepHead
  const h = (c, r, tag, o = {}) => ell(H.at(...c), r, 'head', tag, { rot: H.rot, k: 0.0065, ...o })
  const hc = (a, z, ra, rb, tag, o = {}) => cone(H.at(...a), H.at(...z), ra, rb, 'head', tag, { k: 0.0065, ...o })
  h([0, -0.034, 0.03], [0.035, 0.034, 0.045], 'head', { k: 0.01 })
  h([0, -0.011, 0.004], [0.03, 0.02, 0.028], 'poll', { k: 0.01 })
  h([0, -0.019, 0.068], [0.03, 0.019, 0.038], 'head')
  hc([0, -0.038, 0.07], [0, -0.041, 0.168], 0.032, 0.0172, 'face', { sx: 0.92 })
  // The nose, a little arched.
  h([0, -0.02, 0.118], [0.0165, 0.017, 0.062], 'face')
  h([0, -0.041, 0.178], [0.0185, 0.0165, 0.02], 'muzzle')
  if (!near) h([0, -0.062, 0.165], [0.0125, 0.0085, 0.022], 'lip', { k: 0.004 })
  else {
    ell(H.at(0, -0.0635, 0.174), [0.0122, 0.0062, 0.0155], 'jaw', 'lip', { rot: H.rot, k: 0.003 })
    ell(H.at(0, -0.0685, 0.155), [0.0095, 0.0085, 0.026], 'jaw', 'lip', { rot: H.rot, k: 0.004 })
    ell(H.at(0, -0.0735, 0.115), [0.0115, 0.009, 0.045], 'jaw', 'jaw', { rot: H.rot, k: 0.005 })
  }
  for (const s of sides) {
    h([s * 0.031, -0.02, 0.07], [0.0125, 0.011, 0.02], 'head', { k: 0.005 })
    h([s * 0.0425, -0.031, 0.077], [0.0085, 0.008, 0.011], 'head', { k: 0.003, cut: true })
    h([s * 0.02, -0.055, 0.05], [0.014, 0.026, 0.034], 'cheek')
    if (!near) hc([s * 0.017, -0.072, 0.06], [s * 0.007, -0.06, 0.155], 0.0125, 0.0085, 'jaw')
    else {
      cone(H.at(s * 0.0165, -0.076, 0.055), H.at(s * 0.0075, -0.069, 0.15), 0.0115, 0.0075, 'jaw', 'jaw', { k: 0.0055 })
      ell(H.at(s * 0.0165, -0.067, 0.098), [0.0062, 0.0195, 0.036], 'gape', 'cheek', { rot: H.rot, k: 0.005 })
    }
  }
  for (const [s, side] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const u = side + 'Fu',
      l = side + 'Fl',
      f = side + 'Ff',
      U = side + 'Hu',
      L = side + 'Hl',
      G = side + 'Hf'
    const fine = { k: 0.005 }
    // Shoulder and forearm; the wool stops above the knee.
    cone([s * 0.082, 0.49, 0.17], [s * 0.076, 0.335, 0.185], 0.064, 0.046, u, 'wool', w({ sx: 0.8 }))
    cone([s * 0.074, 0.33, 0.188], [s * 0.07, 0.2, 0.199], 0.031, 0.0175, u, 'leg', { k: 0.009, sx: 0.8 })
    ell([s * 0.07, 0.173, 0.202], [0.0165, 0.024, 0.0165], l, 'leg', fine)
    cone([s * 0.07, 0.16, 0.2], [s * 0.07, 0.065, 0.197], 0.0112, 0.0102, l, 'shank', fine)
    cone([s * 0.07, 0.165, 0.191], [s * 0.07, 0.06, 0.187], 0.0065, 0.0065, l, 'shank', { k: 0.004 })
    ell([s * 0.07, 0.053, 0.194], [0.0155, 0.015, 0.0155], f, 'shank', fine)
    // Haunch, gaskin and hock.
    cone([s * 0.082, 0.47, -0.235], [s * 0.084, 0.35, -0.2], 0.09, 0.056, U, 'wool', w({ sx: 0.72 }))
    cone([s * 0.06, 0.47, -0.32], [s * 0.074, 0.33, -0.3], 0.04, 0.036, U, 'wool', w({ k: 0.02 }))
    cone([s * 0.08, 0.35, -0.225], [s * 0.074, 0.25, -0.322], 0.041, 0.0165, U, 'leg', { k: 0.01, sx: 0.62 })
    cone([s * 0.074, 0.33, -0.315], [s * 0.074, 0.262, -0.355], 0.012, 0.008, U, 'leg', { k: 0.006 })
    ell([s * 0.074, 0.255, -0.357], [0.0095, 0.014, 0.009], L, 'leg', fine)
    ell([s * 0.074, 0.233, -0.336], [0.0145, 0.023, 0.0165], L, 'leg', fine)
    cone([s * 0.074, 0.215, -0.334], [s * 0.074, 0.067, -0.32], 0.0122, 0.0106, L, 'shank', { ...fine, sx: 0.9 })
    cone([s * 0.074, 0.225, -0.346], [s * 0.074, 0.062, -0.33], 0.006, 0.006, L, 'shank', { k: 0.004 })
    ell([s * 0.074, 0.055, -0.317], [0.0155, 0.015, 0.0155], G, 'shank', fine)
    for (const [bone, x0, z] of [
      [f, 0.07, 0.194],
      [G, 0.074, -0.317],
    ])
      for (const e of sides) {
        const x = s * x0 + e * 0.0095
        cone([x, 0.045, z + 0.003], [x, 0.03, z + 0.012], 0.0088, 0.0094, bone, 'shank', { k: 0.003 })
        cone([x, 0.0185, z + 0.008], [x - e * 0.0015, 0.007, z + 0.032], 0.0102, 0.006, bone, 'hoof', { k: 0.002, sx: 0.84 })
        cone([x, 0.008, z + 0.001], [x, 0.006, z + 0.026], 0.0085, 0.006, bone, 'hoof', { k: 0.002, sx: 0.9 })
      }
  }
  const nose = H.at(0, -0.045, 0.2)
  return {
    bones: b,
    shapes,
    k: 0.026,
    mesh: near ? jawed : mesh,
    jaw: { most: [1500], rough: null, cell: () => 0.0052, finest: 0.0052 },
    finest: 0.0052,
    cell: (x, y, z) => (y < 0.07 ? 0.0052 : z > 0.41 && y > 0.52 ? 0.0052 : y < 0.27 ? 0.0104 : 0.0208),
    care: (x, y, z) => (z > 0.39 && y > 0.52 ? 14 : y < 0.27 ? 7 : 1),
    wider: 1.9,
    most: [9000, 1330],
    soft: (x, y) => (y > 0.36 ? 0.024 : 0.01),
    relief: locks,
    rough: ['wool', 'poll'],
    ragged: (x, y, z, tag) => (tag === 'wool' || tag === 'poll' ? 0.009 * wave(x, y, z, 130) : 0),
    // The wool falls to either side from the parting.
    flow: (x, y, z, tag) => (tag === 'wool' ? [x > 0 ? 0.35 : -0.35, -1, -0.12] : tag === 'poll' ? [0, 0.3, 1] : tag === 'leg' || tag === 'shank' ? [0, -1, -0.15] : [0, 0.45, -1]),
    head: H,
    gait: { stride: 0.6, duty: 0.62, lift: 0.045, foot: 0.5, swish: 0.12, sink: 0.012, carry: 0.14, graze: graze(b, nose, [1.76, 0.47, -1.62], 0.012) },
  }
}

export function sheep(rig, parent, seed, coarse = 1) {
  return finishBuild(sheepSteps(rig, parent, seed, coarse))
}
export function* sheepSteps(rig, parent, seed, coarse = 1) {
  const fine = coarse <= 1, near = coarse === 0
  const t = near ? yield* template('sheep, near', () => sheepShape(true)) : yield* template('sheep', sheepShape, fine ? 1 : 3)
  const r = chance(seed, 2)
  const c = weighted(r, fleeces)
  const f = weighted(r, faces)
  const size = 0.92 + r() * 0.16
  // Rams with heavy curled horns, some ewes with short ones, the rest none.
  const horn = r() < 0.16 ? 1 : r() < 0.3 ? 0.4 : 0
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const wool = C(c.wool).multiplyScalar(0.92 + 0.16 * r()),
    deep = C(c.deep),
    face = C(f.hair).multiplyScalar(0.9 + 0.2 * r()),
    dark = C(f.dark),
    grime = C(0x57493a),
    stain = C(0x8a7350),
    col = C(0)
  const off = r() * 10
  const mucky = 0.5 + 0.5 * r()
  const H = t.head
  const hoof = C(0x2c2620)
  const paint = (x, y, z, tag, nx, ny) => {
      if (tag === 'hoof') return col.copy(hoof).lerp(grime, 0.4 * smooth(0.02, 0, y))
      const m = wave(x + off, y, z, 14)
      if (tag !== 'wool' && tag !== 'poll') {
        col.copy(face)
        if (f.speckled) col.lerp(dark, smooth(0.05, 0.4, wave(x + off, y, z, 128) + 0.4 * wave(z, x, y + off, 210)) * (fine ? 0.75 : 0.5))
        else col.lerp(dark, 0.3 * smooth(0.3, -0.5, ny) + 0.12 * m)
        if (tag === 'muzzle' || tag === 'lip') col.lerp(dark, 0.35)
        if (y < 0.3) col.lerp(grime, clamp(0.75 * mucky * smooth(0.22, 0.03, y + 0.03 * m)))
        return col
      }
      // Clean where it parts, grey at the tips, stained below and behind.
      col.copy(wool).multiplyScalar(0.96 + 0.09 * m)
      col.lerp(deep, clamp(0.4 - 34 * locks(x, y, z)) * 0.75)
      col.lerp(stain, 0.3 * smooth(0.45, 0.33, y + 0.03 * m))
      const under = smooth(0.42, 0.28, y + 0.035 * m) + 0.8 * smooth(-0.27, -0.38, z) * smooth(0.52, 0.4, y)
      col.lerp(grime, clamp(under) * 0.62 * mucky)
      return col
    }
  const cover = (tag) => (tag === 'wool' || tag === 'poll' ? 'fleece' : 'hair')
  const maw = near && { H, v: -0.058, half: 0.0135, from: 0.09, to: 0.186 }
  const inside = near && lining(H, maw)
  clothe(rig, t, named, near ? inside.lined(paint) : paint, cover)
  if (near) chinned(rig, t, named, paint, cover, { ...maw, ...inside, tongue: { wide: 0.0075, high: 0.004, to: 0.176 }, teeth: { n: 8, half: 0.0092, tall: 0.0048, back: 0.0045, round: 0.006 } })
  const lids = []
  const black = C(0x0d0908)
  const amber = C(0x7a612f)
  for (const s of sides) {
    nostril(rig, named.head, t, H.at(s * 0.0115, -0.036, 0.192), H.way(s * 0.6, 0.15, 0.8), H.way(s * 0.6, 0.75, -0.3), 0.0085, 0.0024, black, fine)
    if (fine && !near) {
      const line = [0.186, 0.172, 0.155, 0.138].map((u, i) => [u, -0.054 + 0.001 * i])
      mark(rig, named.head, t, [0.0012, -0.0012].map((w) => line.map(([u, v]) => H.at(s * 0.05, v + w, u))), H.way(-s, 0, 0), black.clone().lerp(dark, 0.3), { kind: 'bare', flip: s > 0, rise: fine ? 0.0008 : 0.003 })
    }
    ear(rig, named[s > 0 ? 'earL' : 'earR'], H.at(s * 0.029, -0.03, 0.022), H.way(s, -0.3, -0.05), H.way(s * 0.2, -0.25, 1), { long: 0.098, wide: 0.0265, cup: 0.8, hang: 0.3, pointed: 1.7, back: face.clone().lerp(dark, 0.15), inside: face.clone().lerp(C(0x9b7867), 0.4), fine })
    eye(rig, named.head, H.at(s * 0.0322, -0.031, 0.077), H.way(s, 0.2, 0.28), [0, -0.22, 1], 0.0112, { iris: amber, pupil: black, slit: true, lid: face.clone().lerp(dark, 0.45), open: 0.56, fine })
    if (near) lids.push(lid(rig, named.head, at.head, H.at(s * 0.0322, -0.031, 0.077), H.way(s, 0.2, 0.28), [0, -0.22, 1], 0.0112, { color: face.clone().lerp(dark, 0.4), open: 0.56, reach: 1.1 }))
    if (horn) {
      // Up out of the poll, back, down and round to the front again, each
      // turn wider than the last.
      const N = fine ? (horn === 1 ? 26 : 12) : horn === 1 ? 9 : 4
      const pts = []
      const turn = horn === 1 ? PI * 1.75 : PI * 0.8
      const R = horn === 1 ? 0.062 : 0.052
      const base = H.at(s * 0.019, -0.004, 0.03)
      for (let i = 0; i <= N; i++) {
        const q = i / N,
          a = q * turn - 0.5
        const rr = R * (1 - 0.32 * q)
        pts.push([base[0] + s * (0.012 + (horn === 1 ? 0.075 : 0.05) * q ** 0.9), base[1] - R * cos(0.5) + rr * cos(a), base[2] - R * sin(0.5) - rr * sin(a)])
      }
      const pale = C(0xa2937a),
        old = C(0x6b5d4a)
      stem(rig, named.head, pts, (q, i) => (horn === 1 ? 0.0225 : 0.013) * (1 - 0.8 * q ** 1.3) * (fine ? (i % 2 ? 1.1 : 0.88) : 1), (q) => col.copy(old).lerp(pale, 0.3 + 0.7 * smooth(0, 0.5, q)).multiplyScalar(fine && round(q * N) % 2 === 0 ? 0.7 : 1), { n: fine ? 7 : 4, squash: 0.85 })
    }
  }
  // Loose locks along the edge of the fleece, at the end of the tail and
  // falling over the forehead.
  const loose = (a, b, w, face, dirt) => {
    const move = t.hold(...a).map(([n, k]) => [named[n], k])
    lock(rig, null, a, b, w, col.copy(wool).lerp(deep, 0.3 * r()).lerp(stain, 0.6 * dirt).lerp(grime, dirt * mucky), { face, kind: 'fleece', tip: 0.3, steps: 2, dark: 0.9, on: () => move })
  }
  const edge = fine ? 40 : 12
  for (const s of sides)
    for (let i = 0; i < edge; i++) {
      const z = -0.31 + (0.57 * (i + r())) / edge
      const y = 0.32 + 0.04 * r()
      const p = t.f.cast(s * 0.02, y, z, s, 0, 0, 0.4)
      const long = 0.028 + 0.03 * r()
      loose([p[0] * 0.97, y, z], [p[0] * 0.95, y - long, z + 0.02 * (r() - 0.5)], fine ? 0.024 + 0.012 * r() : 0.056, [s, 0.1, 0], 0.4 + 0.3 * r())
    }
  for (let i = 0; i < (fine ? 9 : 3); i++) {
    const a = (i / (fine ? 9 : 3)) * PI * 2
    loose([0.014 * sin(a), 0.225, -0.395 + 0.014 * cos(a)], [0.012 * sin(a), 0.16 + 0.02 * r(), -0.395 + 0.012 * cos(a)], fine ? 0.018 : 0.034, [sin(a), 0, cos(a)], 0.7)
  }
  if (fine)
    for (let i = 0; i < 16; i++) {
      const x = (r() - 0.5) * 0.054
      loose(H.at(x, 0.006 - 6 * x * x, 0.01 + 0.012 * r()), H.at(x * 1.15, 0.001 - 8 * x * x, 0.044 + 0.014 * r()), 0.014, H.way(0, 1, 0.1), 0.15)
    }
  const stand = {}
  for (const n of ['LF', 'RF', 'LH', 'RH']) stand[n] = (r() - 0.5) * (n[1] === 'F' ? 0.06 : 0.08)
  return finish({ kind: 'sheep', root, named, at, size, gait: t.gait, step, stand, lids, female: horn !== 1, again: (rig) => sheepSteps(rig, rig.top, seed, 0) })
}
