// A horse. The body, neck, head and legs are one smooth skinned surface
// blended from rounded shapes laid on anatomical landmarks (see sculpt.js);
// hooves, eyes, ears, mane, forelock, tail and feather are added on the same
// bones. It is modelled once at 1.55 m at the withers and scaled to size; the
// joints and the walk are worked out in that frame. +Z is forward, +Y up, and
// the root stands on the ground under the middle of the barrel. See README.md
// for what is modelled and on what basis.
import * as T from 'three'
import { loft, tint } from './rig.js'
import { field, surfaceSteps } from './sculpt.js'
import { rng } from '../motion.js'
import { finishBuild } from '../world/build.js'

const { sin, cos, PI, abs, max, min, sqrt, hypot, atan2, exp, floor } = Math
const tau = PI * 2
const sides = [-1, 1]
const unit = (x) => min(1, max(0, x))
const clamp = (x, a, b) => min(b, max(a, x))
const ease = (x) => unit(x) ** 2 * (3 - 2 * unit(x))
const lerp = (a, b, t) => a + (b - a) * t
const pick = (r, list) => list[floor(r() * list.length)]
const smooth = (a, b, x) => ease((x - a) / (b - a))

// Coats. `points` is the lower legs, mane and tail of a bay or dun; `skin`
// the bare muzzle and round the eyes; `sheen` the light along the top line.
const coatTable = {
  bay: { body: 0x7a4024, dark: 0x5a2c17, belly: 0x93562f, points: 0x1d1613, mane: 0x18120f, skin: 0x2e2624, pointed: true },
  darkbay: { body: 0x4e2a18, dark: 0x351c10, belly: 0x6a3f25, points: 0x17110e, mane: 0x130e0c, skin: 0x2a2220, pointed: true },
  chestnut: { body: 0x96502a, dark: 0x7a3e1d, belly: 0xa9643a, points: 0x8a4823, mane: 0x8a4722, skin: 0x3a2c28 },
  flaxen: { body: 0x9a5828, dark: 0x7c431d, belly: 0xae6c3d, points: 0x8e4f27, mane: 0xd7b987, skin: 0x3a2c28 },
  grey: { body: 0xaaa59c, dark: 0x7e7a73, belly: 0xc6c1b7, points: 0x5d5955, mane: 0xcfcac0, skin: 0x37312f, dapple: true },
  whitegrey: { body: 0xd6d1c6, dark: 0xb9b3a8, belly: 0xe2ddd2, points: 0xb7b1a6, mane: 0xe6e1d7, skin: 0x4a403d },
  black: { body: 0x1f1a17, dark: 0x16110f, belly: 0x2a221e, points: 0x141010, mane: 0x100c0b, skin: 0x201b1a, pointed: true },
  dun: { body: 0xb08a57, dark: 0x947244, belly: 0xc4a272, points: 0x241b15, mane: 0x261c15, skin: 0x2b2321, stripe: 0x4a3424, pointed: true },
  roan: { body: 0x8d5a45, dark: 0x5f3524, belly: 0xa98575, points: 0x2a1c16, mane: 0x21160f, skin: 0x2e2624, roan: true, pointed: true },
}
const white = new T.Color(0xece6da),
  horn = 0x3a3330,
  paleHorn = 0xa99a7c

// Builds, as the 1590s knew them: most working horses stood between 13 and
// 15 hands (1.32 to 1.52 m); the heavier cart horses a little over.
const builds = {
  heavy: { wide: 1.12, bone: 1.18, neck: 1.1, crest: 1.25, head: 1.0, long: 1.04, belly: 1.05, hair: 1.3, feather: true },
  light: { wide: 0.92, bone: 0.95, neck: 0.94, crest: 0.9, head: 1.08, belly: 0.95, hair: 1 },
  pony: { wide: 1.04, bone: 1.08, neck: 1.06, crest: 1.15, head: 1.18, belly: 1.08, hair: 1.5 },
}

// What a seed makes: kind is 'heavy' (cart), 'light' (pack or riding) or 'pony'.
export function horseKind(seed, use = 'cart') {
  const r = rng(seed * 7919 + 17)
  r()
  const kind =
    use === 'cart' ? (r() < 0.75 ? 'heavy' : 'light') : use === 'pack' ? (r() < 0.55 ? 'pony' : 'light') : use === 'riding' ? (r() < 0.85 ? 'light' : 'pony') : use
  const coats =
    kind === 'heavy'
      ? ['bay', 'bay', 'darkbay', 'black', 'black', 'grey', 'chestnut', 'dun', 'roan']
      : kind === 'pony'
        ? ['bay', 'dun', 'dun', 'chestnut', 'grey', 'black', 'flaxen', 'darkbay', 'roan']
        : ['bay', 'bay', 'chestnut', 'grey', 'whitegrey', 'black', 'darkbay', 'flaxen', 'dun', 'roan']
  const coat = pick(r, coats)
  const face = pick(r, ['none', 'none', 'star', 'stripe', 'blaze', 'blaze', 'snip', 'star'])
  // Socks to the fetlock or stockings to the knee, more often behind.
  const socks = [0, 1, 2, 3].map((i) => (r() < (i % 2 ? 0.16 : 0.3) ? (r() < 0.6 ? 1 : 2) : 0))
  const height = kind === 'heavy' ? 1.44 + r() * 0.1 : kind === 'pony' ? 1.2 + r() * 0.1 : 1.36 + r() * 0.12
  return { seed, kind, pulling: use === 'cart', coat, face, socks, height, side: r() < 0.5 ? -1 : 1, age: r(), mane: r() < 0.25 ? 'hogged' : r() < 0.5 ? 'short' : 'full', tail: r() < 0.2 ? 'docked' : 'full' }
}

// S is the shoulder or hip [z, y] in the trunk's frame at rest.
// Shift the fore feet forward and the hind feet back during the walk so
// that a hind hoof lands near the print of the fore hoof on the same side.
const fore = { S: [0.72, -0.12], upper: 0.266, lower: 0.385, cannon: 0.248, x: 0.16, home: 0.635, lift: 0.105, shift: 0.1 }
const hind = { S: [-0.62, 0.08], upper: 0.375, lower: 0.416, cannon: 0.343, x: 0.17, home: -0.415, lift: 0.1, shift: -0.1 }
// From the fetlock joint to the middle of the sole, and its slope from the
// vertical at rest. The pastern itself, from the fetlock to the top of the
// hoof, slopes at about 50 degrees to the ground.
const pastern = { len: 0.256, slope: 0.56 }
const trunkY = 1.12
// Footfalls in a four-beat walk: left hind, left fore, right hind, right fore.
// In a trot the legs move in diagonal pairs: left hind with right fore,
// right hind with left fore (`trot`, the same phase counted in strides).
const order = [
  { side: -1, fore: false, at: 0, trot: 0 },
  { side: -1, fore: true, at: 0.25, trot: 0.5 },
  { side: 1, fore: false, at: 0.5, trot: 0.5 },
  { side: 1, fore: true, at: 0.75, trot: 1 },
]
// A walk's stride is about 1.1 times the height at the withers, and each foot
// is on the ground for 62 percent of it.
export const walk = { stride: 1.72, duty: 0.62 }
// A working trot: a longer stride, each foot down for about 40 percent of it.
// A horse goes over into it above about 2.2 m/s (for its size); the street
// teams never go so fast, so only a ridden horse trots.
export const trot = { stride: 2.5, duty: 0.4, from: 2.2, to: 2.9 }
// The neck from its root to the poll, and the slope of the face below.
const neckLine = [
  [0, 1.27, 0.62],
  [0, 1.6, 0.97],
  [0, 1.86, 1.25],
]
const faceSlope = 0.94

// ---- The skeleton.

// Two bones from A to B with lengths l1 and l2, the joint pushed towards
// +Z (bend 1) or -Z (bend -1). Points are [y, z]. Returns the joint.
function knee(A, B, l1, l2, bend) {
  const dy = B[0] - A[0],
    dz = B[1] - A[1]
  let d = hypot(dy, dz)
  const reach = (l1 + l2) * 0.999
  if (d > reach) d = reach
  if (d < abs(l1 - l2) + 1e-3) d = abs(l1 - l2) + 1e-3
  const D = hypot(dy, dz) || 1
  const uy = dy / D,
    uz = dz / D
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const h = sqrt(max(0, l1 * l1 - a * a))
  let py = -uz,
    pz = uy
  if (pz * bend < 0) {
    py = -py
    pz = -pz
  }
  return [A[0] + uy * a + py * h, A[1] + uz * a + pz * h]
}
// Point a bone at (X, Y, Z) from (x, y, z), its length running down -Y.
function aim(part, x, y, z, X, Y, Z) {
  part.position.set(x, y, z)
  const d = hypot(Y - y, Z - z) || 1
  part.rotation.set(atan2(z - Z, y - Y), 0, atan2(X - x, d), 'XZY')
}
const w3 = new T.Vector3()
// The hind cannon hangs straight down at rest. Its angle relative to
// the thigh stays nearly constant as the hock and stifle bend together.
const hip = [trunkY + hind.S[1], hind.S[0]]
const hock = [pastern.len * cos(pastern.slope) + hind.cannon, hind.home - pastern.len * sin(pastern.slope)]
const stifle = knee(hip, hock, hind.upper, hind.lower, 1)
const hindAngle = -atan2(stifle[1] - hip[1], hip[0] - stifle[0])

// Combine two bones whose relative angle is known into one virtual bone.
// Recover the first bone's endpoint from the combined vector A -> B.
function split(A, B, a, b, angle, length) {
  const y = B[0] - A[0],
    z = B[1] - A[1]
  const scale = a / (length * length)
  const c = (a + b * cos(angle)) * scale,
    s = b * sin(angle) * scale
  return [A[0] + y * c - z * s, A[1] + y * s + z * c]
}
const combined = (a, b, angle) => sqrt(a * a + b * b + 2 * a * b * cos(angle))

// H is the middle of the sole in the root's frame. Toe tips the hoof
// and flex folds the knee or hock during the swing.
function poseLeg(trunk, l, H, toe, flex = 0) {
  const L = l.L
  const sZ = L.S[0] + (l.fore ? -0.05 * unit((L.home - H[2]) / 0.4) : 0)
  const S = w3.set(l.side * L.x, L.S[1], sZ).applyMatrix4(trunk.matrix)
  const slope = pastern.slope - toe
  const F = [H[1] + pastern.len * cos(slope), H[2] - pastern.len * sin(slope)]
  const Sp = [S.y, S.z]
  let C, E
  if (l.fore) {
    // Fold the knee in swing and straighten it as the hoof takes weight.
    const length = combined(L.lower, L.cannon, flex)
    E = knee(Sp, F, L.upper, length, -1)
    C = split(E, F, L.lower, L.cannon, -flex, length)
  } else {
    // Adding the thigh and cannon vectors leaves a two-bone problem.
    // Restore their order after solving it, keeping the hock behind.
    // Ease the coupling at full reach so the hock never bends backward.
    const reach = hypot(F[0] - S.y, F[1] - S.z)
    const extension = smooth(1.0, L.upper + L.lower + L.cannon, reach)
    const angle = (hindAngle + flex) * (1 - extension)
    const length = combined(L.upper, L.cannon, angle)
    const P = knee(Sp, F, length, L.lower, 1)
    E = split(Sp, P, L.upper, L.cannon, angle, length)
    C = [E[0] + F[0] - P[0], E[1] + F[1] - P[1]]
  }
  const x = S.x,
    X = H[0]
  const xa = lerp(x, X, 0.4),
    xb = lerp(x, X, 0.75),
    xc = lerp(x, X, 0.9)
  aim(l.upper, x, S.y, S.z, xa, E[0], E[1])
  aim(l.lower, xa, E[0], E[1], xb, C[0], C[1])
  aim(l.cannon, xb, C[0], C[1], xc, F[0], F[1])
  aim(l.foot, xc, F[0], F[1], X, H[1], H[2])
  l.sole = H
}
const home = (l) => [l.side * l.L.x * (l.fore ? 1 : 1.02), l.L.home]

// The bones of one horse under `root`, set at rest. `make(parent)` makes a
// node (a three.js Bone for a real horse, an Object3D for the template).
function skeleton(root, make, P) {
  const at = (parent, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const b = make()
    parent.add(b)
    b.position.set(x, y, z)
    b.rotation.set(rx, ry, rz)
    return b
  }
  const trunk = at(root, 0, trunkY, 0)
  const [N0, N1, N2] = neckLine
  const g1 = -atan2(N1[1] - N0[1], N1[2] - N0[2]),
    g2 = -atan2(N2[1] - N1[1], N2[2] - N1[2])
  const neck1 = at(trunk, 0, N0[1] - trunkY, N0[2], g1)
  const neck2 = at(neck1, 0, 0, hypot(N1[1] - N0[1], N1[2] - N0[2]), g2 - g1)
  const head = at(neck2, 0, 0, hypot(N2[1] - N1[1], N2[2] - N1[2]), faceSlope - g2)
  const s = P.head
  const ears = sides.map((e) => at(head, e * 0.052 * s, 0.0, 0.005 * s, -faceSlope + 0.25, e * 0.25, -e * 0.22))
  const maneA = at(neck1, 0, 0.2, 0.16)
  const maneB = at(neck2, 0, 0.13, 0.12)
  const dock = at(trunk, 0, 1.47 - trunkY, -0.74, 0.93)
  const tail1 = at(dock, 0, -0.2, 0, -0.62)
  const tail2 = at(tail1, 0, -0.24, 0, -0.12)
  const tail3 = at(tail2, 0, -0.24, 0, -0.06)
  const legs = order.map((o) => ({
    ...o,
    walkAt: o.at,
    L: o.fore ? fore : hind,
    upper: at(root, 0, 0, 0),
    lower: at(root, 0, 0, 0),
    cannon: at(root, 0, 0, 0),
    foot: at(root, 0, 0, 0),
    rest: 0,
  }))
  root.updateMatrixWorld(true)
  const marks = legs.map((l) => {
    const [x, z] = home(l)
    poseLeg(trunk, l, [x, 0, z], 0)
    return { S: l.upper.position.toArray(), E: l.lower.position.toArray(), C: l.cannon.position.toArray(), F: l.foot.position.toArray(), H: l.sole }
  })
  return { trunk, neck1, neck2, head, ears, maneA, maneB, dock, tail1, tail2, tail3, legs, marks }
}
// A node's matrix relative to the root.
function relative(node, root) {
  const m = new T.Matrix4()
  for (let o = node; o && o !== root; o = o.parent) {
    o.updateMatrix()
    m.premultiply(o.matrix)
  }
  return m
}

// ---- The body, built once for each build and kept.

const made = new Map()
// `coarse` above 1 meshes the body on a wider grid, for far or many horses.
function* template(kind, coarse = 1) {
  const key = coarse === 1 ? kind : kind + '@' + coarse
  if (made.has(key)) return made.get(key)
  const P = builds[kind]
  const root = new T.Object3D()
  const sk = skeleton(root, () => new T.Object3D(), P)
  const headRest = relative(sk.head, root)
  const dockRest = relative(sk.dock, root)
  const H = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(headRest).toArray()
  const w = P.wide,
    g = P.bone,
    nk = P.neck,
    s = P.head
  const shapes = []
  const ell = (c, r, bone, tag, rot) => shapes.push({ type: 'ell', c, r, bone, tag, rot })
  const cone = (a, b, ra, rb, bone, tag, sx) => shapes.push({ type: 'cone', a, b, ra, rb, bone, tag, sx })
  // A shallow dip between the withers and the croup. The flank rises
  // behind the belly and the heavy build has a longer barrel.
  const deep = P.belly
  const long = P.long || 1
  ell([0, 1.17, 0.4 * long], [0.25 * w, 0.37, 0.37], 'trunk', 'body')
  ell([0, 1.16, 0], [0.31 * w, 0.355 * deep, 0.42], 'trunk', 'body')
  ell([0, 1.22, -0.45 * long], [0.27 * w, 0.29, 0.33], 'trunk', 'body')
  ell([0, 0.96, 0.06], [0.21 * w, 0.12 * deep, 0.34], 'trunk', 'belly')
  cone([0, 1.43, 0.32], [0, 1.41, -0.1], 0.1, 0.11, 'trunk', 'back', 0.9)
  cone([0, 1.41, -0.1], [0, 1.44, -0.48 * long], 0.11, 0.1, 'trunk', 'back', 1)
  // Withers rising into the neck.
  cone([0, 1.42, 0.12], [0, 1.5, 0.42], 0.1, 0.06, 'trunk', 'withers', 0.6)
  // Croup, quarters, point of the hip and the rounded buttocks; the tail head.
  ell([0, 1.43, -0.5 * long], [0.2 * w, 0.12, 0.28], 'trunk', 'body')
  for (const e of sides) {
    ell([e * 0.15 * w, 1.2, -0.56 * long], [0.14 * w, 0.27, 0.22], 'trunk', 'quarter')
    ell([e * 0.1 * w, 1.12, -0.72 * long], [0.07 * w, 0.08, 0.05], 'trunk', 'buttock')
    ell([e * 0.16 * w, 1.39, -0.4 * long], [0.065, 0.075, 0.11], 'trunk', 'hip')
    // Sloping shoulder blade from the withers to the point of the shoulder.
    cone([e * 0.12 * w, 1.47, 0.42], [e * 0.16 * w, 1.04, 0.72 * long], 0.08, 0.11, 'trunk', 'shoulder', 0.55)
    ell([e * 0.15 * w, 1.0, 0.72 * long], [0.08, 0.09, 0.065], 'trunk', 'shoulder')
    ell([e * 0.09 * w, 0.98, 0.7 * long], [0.1 * w, 0.15, 0.09], 'trunk', 'breast')
  }
  ell([0, 1.36, -0.68 * long], [0.15 * w, 0.14, 0.1], 'trunk', 'body')
  ell([0, 1.06, 0.7 * long], [0.18 * w, 0.21, 0.09], 'trunk', 'breast')
  // The neck, deep where it joins the shoulder and flattened side to side,
  // with a crest along its top and the throat running up to the jaw.
  const [N0, N1, N2] = neckLine
  cone(N0, N1, 0.24 * nk, 0.16 * nk, 'neck1', 'neck', 0.58)
  cone(N1, [0, N2[1] - 0.07, N2[2] - 0.04], 0.16 * nk, 0.1 * nk, 'neck2', 'neck', 0.62)
  cone([0, 1.52, 0.44], [0, 1.72, 0.94], 0.075 * P.crest, 0.065 * P.crest, 'neck1', 'crest', 0.62)
  cone([0, 1.72, 0.94], [0, 1.82, 1.17], 0.065 * P.crest, 0.05, 'neck2', 'crest', 0.66)
  cone([0, 1.1, 0.78], [0, 1.42, 1.06], 0.11 * nk, 0.075 * nk, 'neck1', 'neck', 0.6)
  cone([0, 1.42, 1.06], [0, 1.66, 1.16], 0.075 * nk, 0.06, 'neck2', 'throat', 0.62)
  // The head, in its own frame: poll at the origin, +Z down the face, +Y
  // to the front. Broad forehead and jaw, a tapering face, a soft muzzle.
  ell(H(0, -0.06 * s, 0.07 * s), [0.095 * s, 0.09 * s, 0.11 * s], 'head', 'head')
  ell(H(0, -0.03 * s, 0.2 * s), [0.105 * s, 0.065 * s, 0.11 * s], 'head', 'head')
  for (const e of sides) {
    ell(H(e * 0.062 * s, -0.16 * s, 0.13 * s), [0.05 * s, 0.12 * s, 0.13 * s], 'head', 'jaw', [0.25, 0, 0])
    ell(H(e * 0.095 * s, -0.035 * s, 0.205 * s), [0.03 * s, 0.026 * s, 0.045 * s], 'head', 'brow')
    ell(H(e * 0.036 * s, -0.075 * s, 0.585 * s), [0.024 * s, 0.034 * s, 0.032 * s], 'head', 'nostril')
  }
  ell(H(0, -0.2 * s, 0.1 * s), [0.06 * s, 0.07 * s, 0.1 * s], 'head', 'jaw')
  cone(H(0, -0.06 * s, 0.24 * s), H(0, -0.08 * s, 0.5 * s), 0.075 * s, 0.056 * s, 'head', 'face', 0.72)
  ell(H(0, -0.095 * s, 0.56 * s), [0.054 * s, 0.062 * s, 0.072 * s], 'head', 'muzzle')
  ell(H(0, -0.135 * s, 0.59 * s), [0.05 * s, 0.03 * s, 0.045 * s], 'head', 'lip')
  ell(H(0, -0.165 * s, 0.54 * s), [0.036 * s, 0.026 * s, 0.05 * s], 'head', 'lip')
  // Tail head and the bony dock.
  const D = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(dockRest).toArray()
  cone(D(0, 0.02, 0.02), D(0, -0.2, 0), 0.06, 0.045, 'dock', 'dock')
  // Legs from the joints of the standing pose: muscled forearm and gaskin,
  // flat knee, angled hock, slim cannon and tendon, fetlock and pastern.
  sk.legs.forEach((l, i) => {
    const { S, E, C, F, H: sole } = sk.marks[i]
    const k = 'L' + i
    const co = [sole[0], sole[1] + 0.085, sole[2] - 0.025]
    const fl = [F[0], F[1] + 0.005, F[2] - 0.012]
    const back = (p, dz, dy = 0) => [p[0], p[1] + dy, p[2] + dz]
    const mid = (a, b, t) => a.map((v, j) => lerp(v, b[j], t))
    if (l.fore) {
      cone(S, E, 0.12, 0.09, k + 'u', 'arm')
      ell(back(mid(S, E, 0.55), -0.06), [0.09 * w, 0.14, 0.1], k + 'u', 'arm')
      ell(back(E, -0.05), [0.05, 0.05, 0.05], k + 'u', 'elbow')
      cone(E, C, 0.08 * g, 0.048 * g, k + 'l', 'forearm')
      ell(back(mid(E, C, 0.3), 0.015), [0.068 * g, 0.13, 0.072 * g], k + 'l', 'forearm')
      ell(back(C, 0.004), [0.052 * g, 0.06, 0.047 * g], k + 'l', 'knee')
    } else {
      cone(S, E, 0.17, 0.1, k + 'u', 'thigh')
      ell(back(mid(S, E, 0.45), -0.08), [0.11 * w, 0.18, 0.12], k + 'u', 'thigh')
      ell(back(E, 0.02), [0.055, 0.06, 0.05], k + 'u', 'stifle')
      cone(E, C, 0.1 * g, 0.048 * g, k + 'l', 'gaskin')
      ell(back(mid(E, C, 0.32), -0.035), [0.07 * g, 0.14, 0.08 * g], k + 'l', 'gaskin')
      ell(C, [0.048 * g, 0.068, 0.058 * g], k + 'l', 'hock')
      ell(back(C, -0.06, 0.035), [0.028, 0.045, 0.03], k + 'l', 'hock')
    }
    cone(C, F, 0.038 * g, 0.036 * g, k + 'c', 'cannon', 0.85)
    cone(back(C, -0.032, -0.03), back(F, -0.03, 0.02), 0.024 * g, 0.026 * g, k + 'c', 'cannon')
    ell(fl, [0.05 * g, 0.054, 0.058 * g], k + 'c', 'fetlock')
    cone(F, co, 0.042 * g, 0.048 * g, k + 'f', 'pastern')
  })
  const f = field(shapes, 0.024)
  yield
  const body = yield* surfaceSteps(f, 0.019 * coarse)
  const result = { kind, P, f, body, headRest, marks: sk.marks }
  made.set(key, result)
  yield
  return result
}

// ---- Coats.

// Smooth noise from a few sines, for dapples, roaning and the run of the hair.
const wave = (x, y, z, k) => (sin(x * k + sin(z * k * 0.7)) + sin(y * k * 1.3 + sin(x * k * 0.6)) + sin(z * k * 1.1 + sin(y * k * 0.8))) / 3

function paint(spec, t, toHead) {
  const c = coatTable[spec.coat] || coatTable.bay
  const { body } = t
  const out = new Float32Array(body.count * 3)
  const base = new T.Color(c.body),
    dark = new T.Color(c.dark),
    belly = new T.Color(c.belly),
    points = new T.Color(c.points),
    skin = new T.Color(c.skin),
    sheen = new T.Color(0xffffff),
    roan = new T.Color(0xcfc6bf),
    col = new T.Color()
  const hv = new T.Vector3()
  const r = rng(spec.seed * 101 + 7)
  r()
  const ragged = r() * 10
  for (let i = 0; i < body.count; i++) {
    const x = body.pos[i * 3],
      y = body.pos[i * 3 + 1],
      z = body.pos[i * 3 + 2]
    const ny = body.norm[i * 3 + 1]
    const tag = body.tags[i]
    col.copy(base)
    // Darker along the top, lighter under the belly and inside the legs.
    col.lerp(dark, 0.45 * smooth(0.1, 0.9, ny) * smooth(1.2, 1.5, y))
    col.lerp(belly, 0.5 * smooth(-0.2, -0.9, ny) * smooth(1.05, 0.8, y))
    if (c.dapple) {
      // Rings of darker hair round paler dapples, thickest on the quarters
      // and barrel; the head and legs go darker.
      const d = wave(x * 1.7, y * 1.9, z * 1.4, 11) + 0.35 * wave(z, x, y, 23)
      const ring = smooth(0.05, 0.25, d) * (1 - smooth(0.32, 0.55, d))
      const where = smooth(0.6, 0.95, y) * (tag === 'head' || tag === 'face' ? 0.3 : 1)
      col.lerp(belly, 0.55 * smooth(0.3, 0.55, d) * where)
      col.lerp(dark, 0.6 * ring * where)
    }
    if (c.roan) {
      // White hairs mixed through the body coat; head and legs stay solid.
      const solid = tag === 'head' || tag === 'face' || tag === 'muzzle' || tag === 'jaw' || y < 0.7
      if (!solid) col.lerp(roan, 0.42 + 0.06 * wave(x * 2, y * 2, z * 2, 9))
    }
    // The run of the hair: small even changes so the coat is not flat paint.
    col.multiplyScalar(1 + 0.04 * wave(x * 3, y * 3, z * 3, 17))
    // Points: the legs from the knee and hock down, darker on bays and duns.
    const legs = tag && ['cannon', 'fetlock', 'pastern', 'knee', 'hock', 'forearm', 'gaskin'].includes(tag)
    if (legs && c.pointed) col.lerp(points, smooth(0.62, 0.42, y))
    else if (legs) col.lerp(dark, 0.4 * smooth(0.5, 0.2, y))
    if (c.stripe && abs(x) < 0.035 && ny > 0.6 && z < 0.4 && z > -0.72) col.lerp(new T.Color(c.stripe), 0.85)
    if (c.stripe && legs) col.lerp(points, 0.25 * smooth(0.4, -0.4, sin(y * 60)))
    // Socks and stockings, their tops a little ragged.
    if (legs || tag === 'pastern') {
      const leg = (x > 0 ? 2 : 0) + (z > 0 ? 1 : 0)
      const sock = spec.socks[leg === 0 ? 0 : leg === 1 ? 1 : leg === 2 ? 2 : 3]
      const top = sock === 2 ? 0.46 : sock === 1 ? 0.24 : -1
      if (top > 0) col.lerp(white, smooth(top + 0.02, top - 0.03, y + 0.015 * sin(x * 70 + z * 40 + ragged)))
    }
    // The head: face markings, dark skin of the muzzle and round the eyes.
    if (tag && ['head', 'face', 'muzzle', 'lip', 'nostril', 'jaw', 'brow'].includes(tag)) {
      hv.set(x, y, z).applyMatrix4(toHead)
      const hs = t.P.head
      const fz = hv.z / hs,
        fy = hv.y / hs,
        fx = abs(hv.x) / hs
      const front = fy > -0.05
      let mark = 0
      if (spec.face === 'star') mark = smooth(0.04, 0.025, hypot(fx, (fz - 0.2) * 0.6)) * (front ? 1 : 0)
      if (spec.face === 'stripe') mark = smooth(0.03, 0.018, fx) * smooth(0.12, 0.16, fz) * smooth(0.5, 0.46, fz) * (front ? 1 : 0)
      if (spec.face === 'blaze') mark = smooth(0.06 + 0.02 * fz, 0.045 + 0.02 * fz, fx) * smooth(0.12, 0.16, fz) * (fy > -0.09 ? 1 : 0)
      if (spec.face === 'snip') mark = smooth(0.028, 0.016, hypot(fx, (fz - 0.55) * 0.7)) * (fy > -0.12 ? 1 : 0)
      col.lerp(white, mark)
      const muzzle = smooth(0.48, 0.57, fz) * (spec.face === 'blaze' ? 0.55 : 0.92)
      col.lerp(skin, muzzle)
      if (tag === 'nostril' && fy > -0.1 && fz > 0.58) col.lerp(new T.Color(0x0d0908), 0.8)
      if (tag === 'lip' && fy < -0.15 && fy > -0.165) col.lerp(new T.Color(0x0d0908), 0.6)
      col.lerp(skin, 0.6 * smooth(0.05, 0.02, hypot(fx - 0.1, fy + 0.05, (fz - 0.2) * 0.8)))
    }
    if (tag === 'dock') col.lerp(new T.Color(c.mane), 0.5)
    // Light and shade: creases and the underside darker, a sheen along the
    // top line where the hair lies flat.
    const ao = body.ao[i]
    col.multiplyScalar(0.62 + 0.38 * ao)
    col.lerp(sheen, 0.06 * smooth(0.55, 0.95, ny) * smooth(1.3, 1.55, y))
    out[i * 3] = col.r
    out[i * 3 + 1] = col.g
    out[i * 3 + 2] = col.b
  }
  return out
}

// ---- Hair: strips skinned to one or more bones.

function hairs(rig) {
  const data = { pos: [], norm: [], color: [], index: [], bones: [], weights: [] }
  // A strip through points { p, w, c, bones: [[bone, weight], ...] }, its
  // width across `side` (a unit vector), faced along `face`.
  function strip(pts, side, face) {
    const base = data.pos.length / 3
    for (const q of pts) {
      for (const k of [-0.5, 0.5]) {
        data.pos.push(q.p[0] + side[0] * q.w * k, q.p[1] + side[1] * q.w * k, q.p[2] + side[2] * q.w * k)
        data.norm.push(...(q.n || face))
        data.color.push(q.c.r, q.c.g, q.c.b)
        for (let j = 0; j < 4; j++) {
          data.bones.push(q.bones[j]?.[0] ?? null)
          data.weights.push(q.bones[j]?.[1] ?? 0)
        }
      }
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = base + i * 2
      data.index.push(a, a + 1, a + 3, a, a + 3, a + 2)
    }
  }
  // A tube through rings round a line of points.
  function tube(pts, n, shade) {
    const base = data.pos.length / 3
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i]
      const next = pts[min(pts.length - 1, i + 1)].p,
        prev = pts[max(0, i - 1)].p
      const d = new T.Vector3(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize()
      const u = new T.Vector3(1, 0, 0)
      const v = new T.Vector3().crossVectors(d, u).normalize()
      u.crossVectors(v, d).normalize()
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * tau
        const nx = u.x * cos(a) + v.x * sin(a),
          ny = u.y * cos(a) + v.y * sin(a),
          nz = u.z * cos(a) + v.z * sin(a)
        data.pos.push(q.p[0] + nx * q.w, q.p[1] + ny * q.w * (q.flat ?? 1), q.p[2] + nz * q.w)
        data.norm.push(nx, ny, nz)
        const c = shade(q, a)
        data.color.push(c.r, c.g, c.b)
        for (let j = 0; j < 4; j++) {
          data.bones.push(q.bones[j]?.[0] ?? null)
          data.weights.push(q.bones[j]?.[1] ?? 0)
        }
      }
    }
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < n; k++) {
        const a = base + i * (n + 1) + k,
          b = a + n + 1
        data.index.push(a, b, b + 1, a, b + 1, a + 1)
      }
  }
  return {
    strip,
    tube,
    done() {
      if (data.pos.length) rig.skin(data)
    },
  }
}

// ---- One horse.

// The body, neck, head, tail and four legs as bones under `parent`.
export function horse(rig, parent, spec) {
  return finishBuild(horseSteps(rig, parent, spec))
}

// The road builder can pause between the shared body, this horse's
// markings and the final binding. A cached body skips the sculpting.
export function* horseSteps(rig, parent, spec) {
  const t = yield* template(spec.kind, spec.coarse || 1)
  const P = t.P
  const c = coatTable[spec.coat] || coatTable.bay
  const heavy = spec.kind === 'heavy',
    pony = spec.kind === 'pony'
  const r = rng(spec.seed * 31 + 5)
  r()
  const root = rig.joint(parent)
  root.scale.setScalar(spec.height / 1.55)
  const sk = skeleton(root, () => new T.Bone(), P)
  const { trunk, neck1, neck2, head, ears, maneA, maneB, dock, tail1, tail2, tail3, legs } = sk
  // Bind every bone at its rest place, relative to the root.
  const named = { trunk, neck1, neck2, head, dock, tail1, tail2, tail3, maneA, maneB, earL: ears[0], earR: ears[1] }
  legs.forEach((l, i) => Object.assign(named, { ['L' + i + 'u']: l.upper, ['L' + i + 'l']: l.lower, ['L' + i + 'c']: l.cannon, ['L' + i + 'f']: l.foot }))
  for (const b of Object.values(named)) {
    b.userData.q0 = b.quaternion.clone()
    rig.bind(b, relative(b, root))
  }
  const toHead = t.headRest.clone().invert()
  // The body.
  const B = t.body
  const color = paint(spec, t, toHead)
  yield
  rig.skin({
    pos: B.pos,
    norm: B.norm,
    color,
    index: B.index,
    bones: B.bones.map((k) => (k ? named[k] : null)),
    weights: B.weights,
  })
  yield
  const s = P.head
  const toRoot = (bone, x, y, z) => new T.Vector3(x, y, z).applyMatrix4(bone.userData.rest).toArray()
  // Eyes set at the sides under the brow, with lids, on the head's surface.
  const eyeAt = sides.map((e) => {
    const o = new T.Vector3(...toRoot(head, 0, -0.05 * s, 0.2 * s))
    const d = new T.Vector3(...toRoot(head, e, -0.05 * s, 0.2 * s)).sub(o).normalize()
    const p = t.f.cast(o.x, o.y, o.z, d.x, d.y, d.z)
    return new T.Vector3(...p).applyMatrix4(toHead).toArray()
  })
  rig.on(head, (b) => {
    for (const [i, e] of sides.entries()) {
      const at = eyeAt[i]
      at[0] -= e * 0.012 * s
      b.ball(...at, 0.052 * s, 0.044 * s, 0.062 * s, 0x100a07, [0, e * 0.3, 0], 14)
      b.ball(at[0] + e * 0.018 * s, at[1] + 0.008 * s, at[2] + 0.012 * s, 0.012 * s, 0.009 * s, 0.012 * s, 0x6a5a4c, null, 6)
      b.ball(at[0] + e * 0.004 * s, at[1] + 0.019 * s, at[2], 0.064 * s, 0.026 * s, 0.07 * s, tint(c.skin, 1.15), [0, e * 0.3, 0], 10)
      b.ball(at[0] + e * 0.002 * s, at[1] - 0.02 * s, at[2], 0.06 * s, 0.02 * s, 0.066 * s, tint(c.skin, 1.15), [0, e * 0.3, 0], 10)
    }
  })
  // Small, mobile ears, cupped and open to the front, dark inside.
  for (const [i, ear] of ears.entries()) {
    const e = i ? 1 : -1
    rig.on(ear, (b) => {
      const k = s * (pony ? 0.92 : 1)
      const inner = new T.Color(c.dark).lerp(new T.Color(0x0e0a08), 0.6)
      loft(
        b,
        [
          [0.0, 0, 0.034, 0.024, 0.9],
          [-0.04, 0.004, 0.036, 0.026, 0.85],
          [-0.085, 0.006, 0.028, 0.02, 0.85],
          [-0.12, 0.004, 0.013, 0.01, 0.9],
          [-0.135, 0.002, 0.002, 0.002],
        ].map(([z, y, ww, h, q]) => [z * k, y * k, ww * k, h * k, q ?? 1]),
        (z, x, y) => (y > 0.35 ? inner : c.dark === undefined ? c.body : tint(c.body, 0.92)),
        10,
        'y',
      )
      // The rim of hair at the opening.
      b.ball(0, 0.07 * k, 0.012 * k, 0.03 * k, 0.11 * k, 0.012 * k, tint(c.mane, 1.3), null, 6)
    })
    void e
  }
  // Hooves, and soft feather round the heel of a heavy horse.
  for (const [i, l] of legs.entries()) {
    const sock = spec.socks[i]
    rig.on(l.foot, (b) => {
      const g = P.bone
      const saved = b.frame
      b.frame = saved.clone().multiply(new T.Matrix4().makeTranslation(0, -pastern.len, 0).multiply(new T.Matrix4().makeRotationX(pastern.slope)))
      loft(
        b,
        [
          [-0.09, -0.024, 0.05 * g, 0.054 * g],
          [-0.06, -0.016, 0.056 * g, 0.062 * g],
          [-0.02, -0.006, 0.064 * g, 0.072 * g],
          [-0.002, -0.002, 0.066 * g, 0.074 * g],
          [0.0, -0.002, 0.0, 0.0],
        ],
        (z) => (z < -0.083 ? tint(sock ? 0xd9d1c2 : c.points, 0.9) : sock ? paleHorn : horn),
        16,
        'y',
      )
      b.frame = saved
    })
  }
  const hair = hairs(rig)
  const mane = new T.Color(c.mane)
  const w = (bone, k = 1) => [bone, k]
  if (P.feather)
    for (const [i, l] of legs.entries()) {
      // Long soft hair from the back of the cannon over the fetlock to the
      // hoof: many fine locks lying on the leg and spreading at the heel.
      const { C, F, H: sole } = t.marks[i]
      const sock = spec.socks[i]
      const colr = sock ? new T.Color(0xe0d8ca) : tint(c.pointed ? c.points : c.mane, 1.1)
      const cb = named['L' + i + 'c'],
        fb = named['L' + i + 'f']
      const ring = 22
      for (let k = 0; k < ring; k++) {
        const a = -PI * 0.92 + (k / (ring - 1)) * PI * 1.84 + (r() - 0.5) * 0.1
        const dx = sin(a),
          dz = -cos(a)
        const heel = max(0, -dz)
        const hy = lerp(C[1], F[1], 0.45 + 0.25 * (1 - heel))
        const out = (y, z0, push) => {
          const p = t.f.cast(F[0], y, z0, dx, 0, dz)
          return [p[0] + dx * push, p[1], p[2] + dz * push]
        }
        const top = out(hy, lerp(C[2], F[2], 0.5), 0.004)
        const mid = out(F[1] + 0.01, F[2] - 0.01, 0.01 + 0.012 * heel)
        const low = [F[0] + dx * (0.07 + 0.02 * heel), sole[1] + 0.025 + 0.025 * r() * (1 - heel), sole[2] - 0.02 + dz * (0.075 + 0.035 * heel)]
        const lb = (k2) => [[cb, 1 - k2], [fb, k2]]
        const tone = tint(colr, 0.9 + 0.2 * r())
        hair.strip(
          [
            { p: top, w: 0.022, c: tint(tone, 0.92), bones: lb(0), n: [dx, 0, dz] },
            { p: mid, w: 0.034, c: tone, bones: lb(0.5), n: [dx, 0, dz] },
            { p: low, w: 0.022, c: tint(tone, 1.06), bones: lb(1), n: [dx, -0.3, dz] },
          ],
          [cos(a), 0, sin(a)],
          [dx, 0, dz],
        )
      }
    }
  // The mane along the crest, falling to one side, or clipped short.
  const fall = spec.side
  const [, , N2] = neckLine
  const crestAt = (u) => [0, lerp(N2[1] - 0.02, 1.5, u) + 0.02 * sin(u * PI), lerp(N2[2] - 0.05, 0.4, u)]
  const crest = (u) => {
    // From the poll (u = 0) to the withers (u = 1), on the top of the neck.
    const p = crestAt(u)
    return t.f.cast(0, p[1] - 0.12, p[2], 0, 1, 0)
  }
  const n = spec.mane === 'hogged' ? 0 : 34
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n
    const p = crest(u)
    const neckB = u < 0.45 ? neck2 : neck1
    const swayB = u < 0.45 ? maneB : maneA
    const len = (spec.mane === 'short' ? 0.1 : 0.2 + 0.05 * sin(u * 9 + r())) * min(1.3, P.hair) * (0.55 + 0.45 * sin(PI * min(1, u * 1.2)))
    const tone = tint(mane, 0.8 + 0.32 * r())
    const side = fall * (r() < 0.1 ? -1 : 1)
    // The hair lies over the crest and down the side of the neck, then
    // hangs free; it is found by walking round the neck's own surface.
    const ctr = [0, p[1] - 0.14, p[2]]
    const pts = []
    const steps = 4
    let run = 0,
      last = p
    for (let j = 0; j <= steps; j++) {
      const phi = (j / steps) * 1.3
      const dx = side * sin(phi),
        dy = cos(phi)
      let q = t.f.cast(ctr[0], ctr[1], ctr[2] + 0.01 * j, dx, dy, 0)
      q = [q[0] + dx * (0.012 + 0.006 * j), q[1] + dy * (0.012 + 0.006 * j), q[2] + 0.012 * j]
      run += hypot(q[0] - last[0], q[1] - last[1], q[2] - last[2])
      last = q
      if (run > len && j > 1) break
      const f = j / steps
      pts.push({ p: q, w: 0.05 - 0.015 * f, c: tint(tone, 0.85 + 0.3 * f), bones: [[neckB, 1 - 0.7 * f], [swayB, 0.7 * f]], n: [dx, dy, 0] })
    }
    // What is left hangs straight down from the last point.
    if (run < len) {
      const q = last
      pts.push({ p: [q[0] + side * 0.01, q[1] - (len - run), q[2] + 0.01], w: 0.03, c: tint(tone, 1.12), bones: [[neckB, 0.2], [swayB, 0.8]], n: [side, 0, 0] })
    }
    if (pts.length > 1) hair.strip(pts, [0, 0, 1], [side, 0.3, 0])
  }
  // A short upright crest of hair where the mane is hogged or short.
  if (spec.mane === 'hogged')
    for (let k = 0; k < 18; k++) {
      const u = (k + 0.5) / 18
      const p = crest(u)
      const b = u < 0.45 ? neck2 : neck1
      hair.strip(
        [
          { p, w: 0.04, c: tint(mane, 0.9), bones: [[b, 1]] },
          { p: [p[0], p[1] + 0.02, p[2] - 0.005], w: 0.035, c: tint(mane, 1.05), bones: [[b, 1]] },
        ],
        [0, 0, 1],
        [1, 0, 0],
      )
    }
  // Forelock over the forehead.
  for (let k = 0; k < 7; k++) {
    const x = (k - 3) * 0.012 * s
    const a = toRoot(head, x, 0.01 * s, -0.02 * s),
      e = toRoot(head, x * 1.6 + 0.01 * (r() - 0.5), 0.035 * s, (0.1 + 0.05 * r()) * s * P.hair)
    const tone = tint(mane, 0.85 + 0.25 * r())
    hair.strip(
      [
        { p: a, w: 0.03, c: tone, bones: [[head, 1]] },
        { p: e, w: 0.018, c: tint(tone, 1.1), bones: [[head, 1]] },
      ],
      [1, 0, 0],
      toRoot(head, 0, 1, 0).map((v, j) => v - toRoot(head, 0, 0, 0)[j]),
    )
  }
  // The tail: hair from the dock, full and falling, swinging on three bones.
  const chain = [dock, tail1, tail2, tail3]
  const along = (bone, y) => toRoot(bone, 0, y, 0)
  const tailPts = []
  const docked = spec.tail === 'docked'
  const segs = docked ? [[dock, 0.03], [dock, -0.12], [dock, -0.22], [tail1, -0.1]] : [[dock, 0.02], [dock, -0.12], [tail1, 0], [tail1, -0.12], [tail2, 0], [tail2, -0.14], [tail3, 0], [tail3, -0.16], [tail3, -0.24]]
  segs.forEach(([bone, y], i) => {
    const f = i / (segs.length - 1)
    const j = chain.indexOf(bone)
    const next = chain[min(chain.length - 1, j + 1)]
    const blend = y < -0.12 ? 0.35 : 0
    tailPts.push({
      p: along(bone, y),
      w: (docked ? 0.06 : 0.045 + 0.045 * sin(PI * min(1, f * 1.3))) * min(1.25, P.hair) * (i === segs.length - 1 ? 0.45 : 1),
      bones: [[bone, 1 - blend], [next, blend]],
      f,
    })
  })
  hair.tube(tailPts, 10, (q, a) => tint(mane, (0.8 + 0.25 * sin(a * 3 + q.f * 7)) * (1 + 0.1 * q.f)))
  if (!docked)
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * tau
      const top = tailPts[2],
        low = tailPts[tailPts.length - 2],
        end = tailPts[tailPts.length - 1]
      const off = (q, sc) => [q.p[0] + sin(a) * q.w * sc, q.p[1], q.p[2] + cos(a) * q.w * sc]
      hair.strip(
        [
          { p: off(top, 0.9), w: 0.025, c: tint(mane, 0.85), bones: top.bones },
          { p: off(low, 1.05), w: 0.03, c: tint(mane, 0.95 + 0.2 * r()), bones: low.bones },
          { p: [end.p[0] + sin(a) * 0.04, end.p[1] - 0.04 - 0.05 * r(), end.p[2] + cos(a) * 0.04], w: 0.025, c: tint(mane, 1.1), bones: end.bones },
        ],
        [cos(a), 0, -sin(a)],
        [sin(a), 0, cos(a)],
      )
    }
  hair.done()
  return {
    root,
    trunk,
    neck1,
    neck2,
    head,
    ears,
    maneA,
    maneB,
    dock,
    tail1,
    tail2,
    tail3,
    legs,
    spec,
    field: t.f,
    wide: P.wide,
    headSize: s,
    // Front of the muzzle at rest, used for stops and collisions.
    nose: N2[2] + (0.64 * cos(faceSlope) - 0.09 * sin(faceSlope)) * s,
    heavy,
    pony,
    // A point in the head's frame, in the root's frame at rest: for harness.
    headPoint: (x, y, z) => toRoot(head, x, y, z),
    rest: (bone) => bone.userData.rest,
  }
}

// A point on the body's surface in the trunk's frame: round the barrel at
// z, a turn `a` from the top (positive to the right, +X), pushed out by `off`.
export function surface(model, z, a, off = 0) {
  const dx = sin(a),
    dy = cos(a)
  const p = model.field.cast(0, trunkY + 0.04, z, dx, dy, 0)
  return [p[0] + dx * off, p[1] + dy * off - trunkY, p[2]]
}

// ---- Movement.

const v = new T.Vector3(),
  local = new T.Vector3(),
  inv = new T.Matrix4(),
  qd = new T.Quaternion(),
  ed = new T.Euler()
// Turn a bone from its rest by small angles.
function turn(bone, x, y, z) {
  qd.setFromEuler(ed.set(x, y, z))
  bone.quaternion.copy(bone.userData.q0).multiply(qd)
}

// Moves one horse. `body` is { x, z, a, speed, ground(x, z) } and the
// horse keeps its own state for the gait and for what it does at rest.
export function rider(model) {
  const { root, trunk, neck1, neck2, head, ears, maneA, maneB, dock, tail1, tail2, tail3, legs, spec } = model
  const size = spec.height / 1.55
  const r = rng(spec.seed * 13 + 3)
  r()
  let cycle = 0,
    moving = 0,
    trotting = 0,
    stood = 0,
    first = true,
    sway = 0
  const act = { rest: 0, restSide: r() < 0.5 ? -1 : 1, lower: 0, toss: 0, swish: 0, flick: [0, 0], shift: 0, look: 0 }
  const timers = { rest: 4 + r() * 8, lower: 6 + r() * 10, toss: 3 + r() * 9, swish: 1 + r() * 4, flick: 1 + r() * 3, squaring: 0, look: 3 + r() * 6 }
  const want = { rest: 0, lower: 0, look: 0 }
  let tossAt = -9,
    swishAt = -9,
    flickAt = [-9, -9]
  const events = []
  function place(body) {
    const fx = body.x + sin(body.a) * 0.6 * size,
      fz = body.z + cos(body.a) * 0.6 * size
    const hx = body.x - sin(body.a) * 0.6 * size,
      hz = body.z - cos(body.a) * 0.6 * size
    const gf = body.ground(fx, fz),
      gh = body.ground(hx, hz)
    const pitch = -atan2(gf - gh, 1.2 * size)
    root.position.set(body.x, (gf + gh) / 2, body.z)
    root.rotation.set(pitch, body.a, 0, 'YXZ')
    root.updateMatrix()
    root.updateMatrixWorld(true)
    inv.copy(root.matrixWorld).invert()
  }
  const toLocal = (x, y, z) => local.set(x, y, z).applyMatrix4(inv)
  const toWorld = (x, y, z) => v.set(x, y, z).applyMatrix4(root.matrixWorld)
  function update(t, dt, body, detail = 1) {
    events.length = 0
    bodyGround = body.ground
    place(body)
    const speed = body.speed / size
    moving = first ? unit(speed / 0.5) : lerp(moving, unit(speed / 0.5), 1 - exp(-dt * 6))
    const goTrot = unit((speed - trot.from) / (trot.to - trot.from))
    trotting = first ? goTrot : lerp(trotting, goTrot, 1 - exp(-dt * 3))
    const stride = walk.stride + (trot.stride - walk.stride) * trotting,
      duty = walk.duty + (trot.duty - walk.duty) * trotting
    for (const l of legs) l.at = l.walkAt + (l.trot - l.walkAt) * trotting
    if (first) {
      for (const l of legs) {
        const [hx, hz] = home(l)
        // A moving team entering view needs its stance at this stride phase.
        const phase = cycle - l.at - floor(cycle - l.at)
        const offset = l.L.shift + stride * (duty / 2 - min(duty, phase))
        const p = toWorld(hx, 0, hz + moving * offset)
        l.wx = p.x
        l.wz = p.z
        l.planted = true
        l.lastLift = undefined
        l.lift = l.toe = 0
      }
      first = false
    }
    cycle += (dt * speed) / stride
    if (speed < 0.05) stood += dt
    else stood = 0
    behave(t, dt, speed)
    // The barrel swings from side to side and rises twice a stride, as each
    // hind leg drives; it rolls towards the leg that stands.
    const gait = tau * cycle
    const lean = sin(gait) * moving
    trunk.position.set(
      0.014 * sin(gait + 0.6) * moving * (1 - trotting) + act.shift * 0.02,
      trunkY + (0.018 + 0.03 * trotting) * cos(2 * gait) * moving - 0.035 * act.rest - 0.01 * act.lower,
      0,
    )
    trunk.rotation.set(0.012 * sin(2 * gait + 1.2) * moving, 0.03 * sin(gait + 0.4) * moving, 0.028 * lean - 0.045 * act.rest * act.restSide + 0.012 * act.shift)
    trunk.updateMatrix()
    // The head nods down as each fore hoof takes the weight, twice a stride.
    const nod = sin(2 * gait - 0.9) * moving
    const toss = act.toss
    const look = act.look
    const pull = spec.pulling ? moving : 0
    turn(neck1, 0.03 * nod + 0.12 * pull + 0.55 * act.lower - 0.28 * toss, 0.06 * sin(t * 0.21) * (1 - moving) + 0.25 * look, 0)
    turn(neck2, 0.035 * nod + 0.05 * pull + 0.32 * act.lower - 0.1 * toss, 0.08 * sin(t * 0.33 + 1) * (1 - moving) + 0.2 * look, 0)
    turn(head, 0.02 * nod - 0.1 * pull - 0.12 * act.lower + 0.32 * toss + 0.03 * sin(t * 0.7), 0.06 * sin(t * 0.27) * (1 - moving) + 0.1 * look, 0.05 * toss * sin(t * 14))
    for (const [i, e] of ears.entries()) {
      const s = i ? 1 : -1
      const flick = act.flick[i]
      turn(e, 0.45 * flick - 0.25 * act.rest + 0.1 * sin(t * 0.4 + i * 2), s * (0.5 * flick + 0.35 * act.rest + 0.2 * sin(t * 0.5 + i)), -s * 0.3 * act.rest)
    }
    // Mane swings with the neck; the tail hangs, sways and swishes at flies.
    sway = lerp(sway, 0.12 * sin(gait * 2 + 0.6) * moving + 0.05 * sin(t * 1.3), 1 - exp(-dt * 8))
    turn(maneA, 0, 0, sway * spec.side)
    turn(maneB, 0, 0, sway * spec.side * 1.3)
    const sw = act.swish
    turn(dock, 0.04 * cos(gait) * moving - 0.22 * sw, 0, 0.07 * lean)
    turn(tail1, 0.02 * sin(gait) * moving + 0.1 * sw, 0, 0.07 * sin(gait + 0.5) * moving + 0.6 * sw * sin(t * 9))
    turn(tail2, 0.08 * sw, 0, 0.06 * sin(gait + 1.2) * moving + 0.55 * sw * sin(t * 9 - 0.9))
    turn(tail3, 0.05 * sw, 0, 0.05 * sin(gait + 1.8) * moving + 0.5 * sw * sin(t * 9 - 1.8))
    if (detail < 1) {
      first = true
      return events
    }
    for (const l of legs) stepLeg(l, t, dt, speed, cycle, duty, stride)
    return events
  }
  function stepLeg(l, t, dt, speed, cycle, duty, stride) {
    const [hx, h0] = home(l)
    // Where this foot's time on the ground is centred: its standing place,
    // moved forward (fore) or back (hind) as the horse walks.
    const hz = h0 + l.L.shift * moving
    const p = cycle - l.at,
      phase = p - floor(p),
      round = floor(p)
    const reach = (stride * duty) / 2
    let q
    if (l.planted) {
      q = toLocal(l.wx, bodyGround(l.wx, l.wz), l.wz)
      const behind = q.z < hz - reach - 0.055 || abs(q.x - hx) > 0.28
      const turnNow = speed > 0.05 && phase >= duty && round !== l.lastLift
      const square =
        speed <= 0.05 && stood > 0.3 && t > timers.squaring && (hypot(q.x - hx, q.z - hz - restReach(l)) > 0.13 || (l.rest > 0.5) !== (restOf(l) > 0.5))
      if (turnNow || behind || square) {
        l.planted = false
        l.u = 0
        l.lastLift = round
        l.from = [l.wx, l.wz]
        // Recover the four-beat order after a turn or a start from rest.
        l.duration = clamp(1 - phase, 0.22, 0.53)
        l.startToe = l.toe
        l.startLift = l.lift
        l.timed = speed <= 0.05
        if (square) timers.squaring = t + 0.45
      }
    }
    let H, toe,
      flex = 0
    if (!l.planted) {
      if (speed <= 0.05) l.timed = true
      l.u += dt * (l.timed ? 2 : max(1.25, speed / (stride * l.duration)))
      const u = min(1, l.u)
      const start = toLocal(l.from[0], bodyGround(l.from[0], l.from[1]), l.from[1])
      const tz = hz + reach * unit(speed / 0.4) + restReach(l)
      const e = ease(u)
      // Lead the moving body so the hoof slows to a stop in world space.
      const lead = (1 - u) * min(stride * l.duration, speed * (l.timed ? 0.5 : 0.8))
      const y = l.startLift * (1 - e) + l.L.lift * sin(PI * u) * (0.5 + 0.5 * unit(speed / 0.6))
      H = [lerp(start.x, hx, e), y, lerp(start.z, tz + lead, e)]
      toe = l.startToe * (1 - e) + sin(PI * min(1, u * 1.15)) * (l.fore ? 0.65 : 0.45)
      // The knee folds to lift the hoof clear and opens to reach forward; the
      // hock folds a little less.
      flex = (l.fore ? 1.02 * sin(PI * min(1, u * 1.1)) ** 1.2 : 0.13 * sin(PI * u)) * unit(speed / 0.3 + (l.timed ? 1 : 0))
      if (u >= 1) {
        l.planted = true
        const g = toWorld(H[0], 0, H[2])
        l.wx = g.x
        l.wz = g.z
        q = toLocal(l.wx, bodyGround(l.wx, l.wz), l.wz)
        events.push(l)
      }
    }
    if (l.planted) {
      // The fetlock sinks under load, then the heel rises for takeoff.
      const back = unit((hz - reach * 0.55 - q.z) / (reach * 0.45))
      const mid = unit((hz + reach - q.z) / (2 * reach))
      toe = (0.6 * back - 0.1 * sin(PI * mid) * (1 - back)) * unit(speed / 0.3)
      l.lift = 0.06 * back * unit(speed / 0.3)
      H = [q.x, q.y + l.lift, q.z]
    } else {
      const g = toWorld(H[0], 0, H[2])
      H[1] += toLocal(g.x, bodyGround(g.x, g.z), g.z).y
    }
    l.toe = toe
    l.rest = lerp(l.rest, restOf(l), 1 - exp(-dt * 3))
    toe += 0.9 * l.rest
    poseLeg(trunk, l, H, toe, flex + 0.5 * l.rest)
  }
  const restOf = (l) => (!l.fore && l.side === act.restSide && want.rest ? 1 : 0)
  const restReach = (l) => (restOf(l) ? 0.06 : 0)
  let bodyGround = () => 0
  function behave(t, dt, speed) {
    const still = speed < 0.05 && stood > 1.2
    if (!still) {
      want.rest = 0
      want.lower = 0
      want.look = 0
      timers.rest = t + 5 + r() * 10
      timers.lower = t + 4 + r() * 8
    } else {
      if (t > timers.rest) {
        want.rest = want.rest ? 0 : r() < 0.7 ? 1 : 0
        if (want.rest) act.restSide = r() < 0.5 ? -1 : 1
        timers.rest = t + (want.rest ? 8 + r() * 14 : 5 + r() * 9)
      }
      if (t > timers.lower) {
        want.lower = want.lower ? 0 : r() < 0.6 ? 1 : 0
        timers.lower = t + (want.lower ? 3 + r() * 5 : 5 + r() * 10)
      }
      if (t > timers.look) {
        want.look = r() < 0.5 ? 0 : (r() - 0.5) * 2
        timers.look = t + 3 + r() * 7
      }
      if (t > timers.toss) {
        tossAt = t
        timers.toss = t + 6 + r() * 14
        if (r() < 0.5) events.push('snort')
      }
    }
    if (t > timers.swish) {
      swishAt = t
      timers.swish = t + 2 + r() * (still ? 6 : 12)
    }
    if (t > timers.flick) {
      const i = r() < 0.5 ? 0 : 1
      flickAt[i] = t
      timers.flick = t + 0.8 + r() * 3.5
    }
    act.rest = lerp(act.rest, want.rest, 1 - exp(-dt * 1.6))
    act.lower = lerp(act.lower, want.lower, 1 - exp(-dt * 1.1))
    act.look = lerp(act.look, want.look, 1 - exp(-dt * 1.2))
    const a = t - tossAt
    act.toss = a > 0 && a < 0.9 ? sin(PI * (a / 0.9)) * (1 - 0.5 * (a / 0.9)) : 0
    const b = t - swishAt
    act.swish = b > 0 && b < 1.3 ? sin(PI * (b / 1.3)) : 0
    act.flick = flickAt.map((f) => {
      const c = t - f
      return c > 0 && c < 0.45 ? sin(PI * (c / 0.45)) : 0
    })
    act.shift = sin(t * 0.13 + spec.seed) * (still ? 1 : 0)
  }
  return {
    update,
    get cycle() {
      return cycle
    },
    // Snap the hooves under a horse that has been moved by more than a step.
    reset() {
      first = true
    },
    // Toss the head now, as a horse does when startled.
    toss(t) {
      tossAt = t
    },
    // Hold the head down (to drink or graze) until released with false.
    lower(on) {
      want.lower = on ? 1 : 0
      timers.lower = on ? Infinity : 0
    },
    root,
    head,
    trunk,
  }
}

// Where the bit rings are, in world space, for a leader's hand.
export function bridle(model, out = new T.Vector3(), side = 1) {
  model.head.updateWorldMatrix(true, false)
  const s = model.headSize
  return out.set(side * 0.07 * s, -0.14 * s, 0.5 * s).applyMatrix4(model.head.matrixWorld)
}
