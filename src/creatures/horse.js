// A horse. The body, neck, head and legs are one smooth skinned surface
// blended from rounded shapes laid on anatomical landmarks (see sculpt.js);
// hooves, eyes, ears, mane, forelock, tail and feather are added on the same
// bones. It is modelled once at 1.55 m at the withers and scaled to size; the
// joints and the walk are worked out in that frame. +Z is forward, +Y up, and
// the root stands on the ground under the middle of the barrel. See README.md
// for what is modelled and on what basis.
import * as T from 'three'
import { builds, form, condition } from './horse-form.js'
import { coatOf, dress, white } from './horse-coat.js'
import { sheets, face, lids, ear, hoof, feather, mane, forelock, tail, flecks, blend, shade } from './horse-hair.js'
import { hang } from './sculpt.js'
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

const horn = 0x37342f,
  paleHorn = 0x8f8470

// What a seed makes: kind is 'heavy' (cart), 'light' (pack or riding) or 'pony'.
export function horseKind(seed, use = 'cart') {
  const r = rng(seed * 7919 + 17)
  r()
  const kind =
    use === 'cart' ? (r() < 0.75 ? 'heavy' : 'light') : use === 'pack' ? (r() < 0.55 ? 'pony' : 'light') : use === 'riding' ? (r() < 0.85 ? 'light' : 'pony') : use
  const coats =
    kind === 'heavy'
      ? ['bay', 'bay', 'brightbay', 'darkbay', 'darkbay', 'brown', 'brown', 'black', 'black', 'grey', 'chestnut', 'dun', 'roan']
      : kind === 'pony'
        ? ['bay', 'bay', 'brown', 'dun', 'dun', 'chestnut', 'chestnut', 'grey', 'black', 'flaxen', 'darkbay', 'roan', 'fleabitten']
        : ['bay', 'bay', 'brightbay', 'brightbay', 'chestnut', 'chestnut', 'liver', 'grey', 'whitegrey', 'fleabitten', 'black', 'darkbay', 'brown', 'flaxen', 'dun', 'roan']
  // Bays, browns and chestnuts are the most, as they are among horses now.
  const coat = pick(r, coats)
  const face = pick(r, ['none', 'none', 'star', 'stripe', 'blaze', 'blaze', 'snip', 'star'])
  // Socks to the fetlock or stockings to the knee, more often behind.
  const socks = [0, 1, 2, 3].map((i) => (r() < (i % 2 ? 0.16 : 0.3) ? (r() < 0.6 ? 1 : 2) : 0))
  const height = kind === 'heavy' ? 1.44 + r() * 0.1 : kind === 'pony' ? 1.2 + r() * 0.1 : 1.36 + r() * 0.12
  // Fat or lean, and the white rubs that a saddle or collar leaves.
  const q = rng(seed * 613 + 29)
  q()
  const flesh = clamp((q() + q() - 1) * 1.5 - (use === 'pack' ? 0.25 : 0), -1, 1)
  const galls = use !== 'riding' && q() < 0.3 ? { z: use === 'cart' ? 0.24 : 0.1, side: q() < 0.5 ? -1 : 1, both: q() < 0.4 } : null
  return { seed, kind, pulling: use === 'cart', flesh, galls, coat, face, socks, height, side: r() < 0.5 ? -1 : 1, age: r(), mane: r() < 0.25 ? 'hogged' : r() < 0.5 ? 'short' : 'full', tail: r() < 0.2 ? 'docked' : 'full' }
}

// S is the shoulder or hip [z, y] in the trunk's frame at rest.
// Shift the fore feet forward and the hind feet back during the walk so
// that a hind hoof lands near the print of the fore hoof on the same side.
const fore = { S: [0.72, -0.12], upper: 0.266, lower: 0.385, cannon: 0.248, x: 0.16, home: 0.635, lift: 0.105, shift: 0.1 }
const hind = { S: [-0.62, 0.08], upper: 0.375, lower: 0.416, cannon: 0.343, x: 0.17, home: -0.49, lift: 0.1, shift: -0.025 }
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
  // The tail hangs close behind the buttocks.
  const dock = at(trunk, 0, 1.415 - trunkY, -0.735, 0.62)
  const tail1 = at(dock, 0, -0.2, 0, -0.5)
  const tail2 = at(tail1, 0, -0.24, 0, -0.08)
  const tail3 = at(tail2, 0, -0.24, 0, -0.03)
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

// ---- The body, built once for each build and kept (horse-form.js).

const made = new Map()
// `coarse` above 1 gives a smaller mesh, for the many horses of the streets.
function* template(kind, coarse = 1) {
  const light = coarse > 1.5
  const key = kind + (light ? ' light' : '')
  if (made.has(key)) return made.get(key)
  const P = builds[kind]
  const root = new T.Object3D()
  const sk = skeleton(root, () => new T.Object3D(), P)
  const headRest = relative(sk.head, root)
  const { f, body } = yield* form(P, sk, neckLine, headRest, relative(sk.dock, root), light)
  const result = { kind, P, f, body, headRest, light, marks: sk.marks }
  made.set(key, result)
  yield
  return result
}

// ---- One horse.

// The body, neck, head, tail and four legs as bones under `parent`.
export function horse(rig, parent, spec) {
  return finishBuild(horseSteps(rig, parent, spec))
}

// The road builder can pause between the shared body, this horse's
// markings and the final binding. A cached body skips the sculpting.
export function* horseSteps(rig, parent, spec) {
  const t = condition(yield* template(spec.kind, spec.coarse || 1), spec.flesh || 0)
  const P = t.P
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
  const s = P.head,
    light = t.light
  const toHead = t.headRest.clone().invert()
  // The body in its coat.
  const B = t.body
  const coat = coatOf(spec, toHead, s)
  rig.skin({
    pos: B.pos,
    norm: B.norm,
    index: B.index,
    bones: B.bones.map((k) => (k ? named[k] : null)),
    weights: B.weights,
    ...dress(B, coat, spec.flesh || 0),
  })
  yield
  const { mane: hair, tip, skin, points, body, dark, pale } = coat.colours
  const pointed = coat.c.pointed
  const f = t.f
  const hold = (x, y, z) => hang(f, x, y, z).hold.map(([b, w]) => [named[b], w])
  const sheet = sheets(rig)
  const g = [0, 0, 0]
  const look = (x, y, z) => coat.colour(x, y, z, ...f.grad(x, y, z, g), 'head').clone()
  const eyes = face(sheet, { f, head, headRest: t.headRest, s, skin, look, light })
  const shut = spec.near ? lids(rig, sheet, eyes, head, t.headRest) : []
  ears.forEach((bone, i) =>
    ear(sheet, bone, {
      side: i ? 1 : -1,
      long: 0.142 * s * (pony ? 0.88 : 1),
      coat: blend(body, dark, 0.4),
      edge: pointed ? points : blend(dark, skin, 0.4),
      inside: blend(pale, 0xcabfae, 0.35),
      light,
      r,
    }),
  )
  // Hooves, and the hair over them.
  for (const [i, l] of legs.entries()) {
    const sock = spec.socks[i]
    const under = sock ? new T.Color(white) : pointed ? points : blend(body, points, 0.7)
    const frame = l.foot.userData.rest.clone().multiply(new T.Matrix4().makeTranslation(0, -pastern.len, 0).multiply(new T.Matrix4().makeRotationX(pastern.slope)))
    hoof(sheet, l.foot, frame, { g: P.bone, horn: sock ? paleHorn : horn, hair: shade(blend(under, 0x81745f, 0.3), 0.75), light, fore: l.fore })
    feather(sheet, { f, mark: t.marks[i], cannon: l.cannon, foot: l.foot, colour: blend(under, 0x75684f, 0.3), long: !!P.feather, light, r, g: P.bone })
  }
  const thick = P.hair
  mane(sheet, { f, hold, neckLine, maneA, maneB, kind: spec.mane, fall: spec.side, colour: hair, tip, thick, light, r })
  forelock(sheet, { f, head, headRest: t.headRest, s, colour: hair, tip, long: spec.mane === 'hogged' ? 0.3 : spec.mane === 'short' ? 0.7 : 1.1, light, r })
  // The tail hangs on the dock and three bones below it. A curtal, or docked,
  // horse has only the dock and its brush.
  const docked = spec.tail === 'docked'
  const spots = docked
    ? [[dock, 0.02], [dock, -0.08], [dock, -0.16], [dock, -0.26]]
    : [[dock, 0.045], [dock, -0.07], [dock, -0.18, tail1, 0.4], [tail1, -0.08], [tail1, -0.2, tail2, 0.4], [tail2, -0.09], [tail2, -0.2, tail3, 0.4], [tail3, -0.1], [tail3, -0.22], [tail3, -0.32]]
  tail(sheet, { spots, colour: hair, tip, thick: 0.85 + 0.2 * thick, docked, light, r })
  if (coat.c.flecks) flecks(sheet, B, named, light ? 130 : 320, new T.Color(0x5e4335), r)
  sheet.done()
  return {
    kind: 'horse',
    named,
    size: spec.height / 1.55,
    lids: shut,
    // The same horse made with more care, for a close look. Whoever puts
    // harness on it puts the same on the other (traffic.js, smithfield.js).
    again: (rig) => horseSteps(rig, rig.top, { ...spec, coarse: 1, near: true }),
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
    // The skin as a field, and what a point of it hangs on, for harness.
    field: t.f,
    hold,
    light,
    wide: P.wide,
    headSize: s,
    // Front of the muzzle at rest, used for stops and collisions.
    nose: neckLine[2][2] + (0.64 * cos(faceSlope) - 0.09 * sin(faceSlope)) * s,
    heavy,
    pony,
    // A point in the head's frame, in the root's frame at rest: for harness.
    headPoint: (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(t.headRest).toArray(),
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

// Moves one horse. `body` is { x, z, a, speed, ground(x, z), watched } and the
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
  let cropping = false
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
    behave(t, dt, speed, body.watched)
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
  function behave(t, dt, speed, watched = false) {
    const still = speed < 0.05 && stood > 1.2
    if (!still) {
      want.rest = 0
      if (!cropping) want.lower = 0
      want.look = 0
      timers.rest = t + 5 + r() * 10
      if (!cropping) timers.lower = t + 4 + r() * 8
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
    // Watched closely, it leaves off feeding and stands (src/ideas/observe.js).
    if (watched) {
      if (timers.lower < Infinity) want.lower = 0
      want.look = 0
      timers.toss = max(timers.toss, t + 2)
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
      cropping = false
      want.lower = on ? 1 : 0
      timers.lower = on ? Infinity : 0
    },
    // Nose to the grass, and kept there from one step to the next.
    graze(on) {
      if (on === cropping) return
      cropping = on
      want.lower = on ? 1.75 : 0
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
