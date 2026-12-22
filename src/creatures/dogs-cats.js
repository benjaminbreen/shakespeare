// Dogs and cats. See body.js for how an animal is built.
import * as T from 'three'
import { finishBuild } from '../world/build.js'
import { rng } from '../motion.js'
import { sides, smooth, pick, wave, template, bones, clothe, onSkin, attach, tube, ellipse, capsule, legBones, finish } from './body.js'

const { sin, cos, PI } = Math

// ---- Dogs.

// Curs and mongrels of every colour; mastiffs, broad, fawn or brindled with
// dark masks; spaniels with long ears; and lean greyhounds.
const dogBuilds = {
  cur: { wide: 1, leg: 1, muzzle: 1, chest: 1, ear: 'prick', tail: 'curl', size: [0.85, 1.1] },
  mastiff: { wide: 1.35, leg: 1.05, muzzle: 0.65, chest: 1.25, ear: 'drop', tail: 'long', size: [1.3, 1.5] },
  spaniel: { wide: 0.95, leg: 0.75, muzzle: 0.95, chest: 1, ear: 'long', tail: 'short', size: [0.75, 0.9] },
  hound: { wide: 0.8, leg: 1.25, muzzle: 1.35, chest: 1.15, ear: 'rose', tail: 'long', size: [1.15, 1.3] },
}
const dogCoats = {
  cur: [
    { body: 0xe8dcc4, patch: 0x5a3a24 },
    { body: 0x2a221e, chest: 0xe0d4bc },
    { body: 0xa8743e },
    { body: 0x6a4a2e, chest: 0xc9a77a },
    { body: 0xe8dcc4, patch: 0x1e1a18 },
    { body: 0x8a6a4a, brindle: 0x3a2a1e },
  ],
  mastiff: [
    { body: 0xb88a52, mask: 0x221a16 },
    { body: 0x8a6440, brindle: 0x2e221a, mask: 0x221a16 },
  ],
  spaniel: [
    { body: 0xece2d0, patch: 0x6a3a22 },
    { body: 0xece2d0, patch: 0x1e1a18 },
    { body: 0x6a3a22 },
  ],
  hound: [{ body: 0xd8ccb8 }, { body: 0x7a6a5a }, { body: 0x2a221e }, { body: 0xc49a6a }],
}
export function dogShape(kind) {
  const P = dogBuilds[kind]
  const shapes = []
  const ell = ellipse(shapes),
    cone = capsule(shapes)
  const w = P.wide,
    L = P.leg,
    m = P.muzzle,
    ch = P.chest
  const up = 0.42 * L - 0.42 // how much longer the legs are than a cur's
  const Y = (y) => y + up
  const b = {
    trunk: [null, 0, Y(0.4), 0],
    neck: ['trunk', 0, Y(0.45), 0.2],
    head: ['neck', 0, Y(0.58), 0.3],
    tail: ['trunk', 0, Y(0.44), -0.25],
  }
  legBones(b, [
    ['F', [0.06 * w, Y(0.4), 0.16], [0.06 * w, 0.17 * L, 0.18]],
    ['H', [0.065 * w, Y(0.41), -0.2], [0.065 * w, 0.15 * L, -0.28]],
  ])
  // A deep chest, a lean loin tucked up underneath, a rounded rump.
  ell([0, Y(0.37), 0.13], [0.095 * w, 0.125 * ch, 0.13], 'trunk', 'chest')
  ell([0, Y(0.41), -0.06], [0.075 * w, 0.075, 0.15], 'trunk', 'body')
  ell([0, Y(0.41), -0.19], [0.08 * w, 0.08, 0.085], 'trunk', 'body')
  cone([0, Y(0.47), 0.15], [0, Y(0.46), -0.2], 0.05 * w, 0.05 * w, 'trunk', 'back', 0.9)
  // Neck and head: skull, stop and muzzle, nose and lips.
  cone([0, Y(0.42), 0.17], [0, Y(0.56), 0.29], 0.065 * w, 0.05 * w, 'neck', 'neck', 0.85)
  ell([0, Y(0.6), 0.31], [0.058 * w, 0.055, 0.065], 'head', 'head')
  cone([0, Y(0.585), 0.35], [0, Y(0.565), 0.35 + 0.11 * m], 0.04 * w, 0.028 * (0.6 + 0.4 * w), 'head', 'muzzle', 0.95)
  ell([0, Y(0.57), 0.355 + 0.11 * m], [0.018, 0.015, 0.012], 'head', 'nose')
  cone([0, Y(0.555), 0.33], [0, Y(0.548), 0.33 + 0.1 * m], 0.035 * w, 0.022, 'head', 'lip')
  for (const [s, side] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const F = side + 'F',
      H = side + 'H'
    cone([s * 0.065 * w, Y(0.44), 0.14], [s * 0.06 * w, 0.17 * L, 0.18], 0.045 * w, 0.022, F + 'u', 'leg', 0.75)
    cone([s * 0.06 * w, 0.17 * L, 0.18], [s * 0.06 * w, 0.025, 0.19], 0.019, 0.016, F + 'l', 'leg')
    ell([s * 0.06 * w, 0.018, 0.205], [0.022, 0.018, 0.03], F + 'l', 'paw')
    cone([s * 0.07 * w, Y(0.43), -0.2], [s * 0.065 * w, 0.16 * L, -0.27], 0.06 * w, 0.024, H + 'u', 'leg', 0.7)
    cone([s * 0.065 * w, 0.15 * L, -0.28], [s * 0.065 * w, 0.025, -0.24], 0.019, 0.016, H + 'l', 'leg')
    ell([s * 0.065 * w, 0.018, -0.225], [0.022, 0.018, 0.03], H + 'l', 'paw')
  }
  return { bones: b, shapes, k: 0.016, h: 0.0125, P, gait: { stride: 0.5 * L, leg: 0.4 * L, flex: 1, carry: 0, reach: 0.9, tail: -0.6 } }
}
export function dog(rig, parent, seed, kind = null, coarse = 1) {
  return finishBuild(dogSteps(rig, parent, seed, kind, coarse))
}

export function* dogSteps(rig, parent, seed, kind = null, coarse = 1) {
  const r = rng(seed * 71 + 13)
  r()
  kind ??= r() < 0.6 ? 'cur' : r() < 0.55 ? 'mastiff' : r() < 0.6 ? 'spaniel' : 'hound'
  const t = yield* template('dog-' + kind, () => dogShape(kind), coarse)
  const P = t.P
  const c = pick(r, dogCoats[kind])
  const size = P.size[0] + r() * (P.size[1] - P.size[0])
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const body = new T.Color(c.body),
    col = new T.Color()
  const off = r() * 20
  clothe(rig, t, named, (x, y, z, tag) => {
    col.copy(body)
    if (c.patch) col.lerp(new T.Color(c.patch), smooth(0.15, 0.3, wave(x + off, y * 1.3, z, 11)))
    if (c.brindle) col.lerp(new T.Color(c.brindle), 0.6 * smooth(0.2, 0.6, sin(z * 90 + sin(y * 30) * 2)))
    if (c.chest && (tag === 'chest' || tag === 'leg') && (z > 0.1 || y < 0.15) && y < 0.42) col.set(c.chest)
    if (c.mask && (tag === 'muzzle' || tag === 'lip' || tag === 'nose')) col.set(c.mask)
    if (tag === 'nose') col.set(0x161210)
    return col
  })
  const Y = (y) => y + 0.42 * P.leg - 0.42
  // Ears, eyes and the tail.
  attach(rig, named.head, (b) => {
    for (const s of sides) {
      const ex = s * 0.042 * P.wide,
        ey = Y(0.64),
        ez = 0.29
      const ear = c.patch && r() < 0.6 ? c.patch : c.mask || c.body
      if (P.ear === 'prick') b.ball(ex, ey + 0.03, ez, 0.04, 0.06, 0.016, ear, [0, 0, s * -0.25], 6)
      else if (P.ear === 'rose') b.ball(ex + s * 0.01, ey + 0.005, ez - 0.03, 0.03, 0.016, 0.05, ear, [0.4, 0, s * 0.5], 6)
      else {
        const long = P.ear === 'long'
        b.ball(ex + s * 0.02, ey - (long ? 0.07 : 0.035), ez + 0.005, 0.02, long ? 0.15 : 0.08, long ? 0.065 : 0.055, ear, [0, 0, s * 0.15], 7)
      }
      const eye = onSkin(t, [0, Y(0.605), 0.34], [s * 0.8, 0.25, 0.55])
      b.ball(eye[0] - s * 0.003, eye[1], eye[2] - 0.003, 0.016, 0.014, 0.016, 0x1a120c, null, 6)
    }
  })
  attach(rig, named.tail, (b) => {
    const pts = []
    const n = 7
    for (let i = 0; i <= n; i++) {
      const f = i / n
      if (P.tail === 'curl') pts.push([0, Y(0.44) + 0.12 * sin(f * 2.4), -0.25 - 0.1 * sin(f * 1.6) + 0.05 * f * f])
      else if (P.tail === 'short') pts.push([0, Y(0.45) + 0.03 * f, -0.25 - 0.08 * f])
      else pts.push([0, Y(0.44) - 0.22 * f * P.leg, -0.25 - 0.1 * sin(f * 1.4)])
    }
    tube(b, pts, 0.018 * P.wide, 0.007, c.body, 6)
    if (kind === 'spaniel') b.ball(...pts.at(-1), 0.04, 0.03, 0.05, c.body, null, 6)
  })
  // The tail carried up over the back, out behind, or low.
  const gait = { ...t.gait, tail: P.tail === 'curl' ? 0.35 : P.tail === 'short' ? 0.1 : -0.25 }
  const m = finish({ kind: 'dog', breed: kind, root, named, at, size, gait })
  return m
}

// ---- Cats.

// A cat sitting up, its tail round its feet. Tabby, black, ginger, black and
// white, grey or tortoiseshell.
const catCoats = [
  { body: 0x8a7458, stripe: 0x3a2e22 },
  { body: 0x1e1a18 },
  { body: 0xc07a3a, stripe: 0x8a4a22 },
  { body: 0x1e1a18, white: true },
  { body: 0x7a7672, stripe: 0x4a4644 },
  { body: 0x2a201a, tortie: 0xb0682e },
]
export function catShape() {
  const shapes = []
  const ell = ellipse(shapes),
    cone = capsule(shapes)
  const b = { trunk: [null, 0, 0.08, 0], neck: ['trunk', 0, 0.16, 0.04], head: ['neck', 0, 0.22, 0.06], tail: ['trunk', 0, 0.02, -0.09] }
  ell([0, 0.075, -0.035], [0.07, 0.07, 0.085], 'trunk', 'body')
  ell([0, 0.13, 0.02], [0.052, 0.085, 0.05], 'trunk', 'chest')
  for (const s of sides) {
    ell([s * 0.05, 0.06, -0.05], [0.035, 0.055, 0.06], 'trunk', 'haunch')
    cone([s * 0.024, 0.12, 0.05], [s * 0.024, 0.012, 0.065], 0.017, 0.012, 'trunk', 'leg')
    ell([s * 0.024, 0.01, 0.075], [0.014, 0.01, 0.02], 'trunk', 'paw')
    ell([s * 0.05, 0.012, 0.0], [0.016, 0.01, 0.035], 'trunk', 'paw')
  }
  cone([0, 0.15, 0.035], [0, 0.2, 0.055], 0.038, 0.034, 'neck', 'neck')
  ell([0, 0.225, 0.065], [0.042, 0.037, 0.038], 'head', 'head')
  ell([0, 0.212, 0.098], [0.02, 0.016, 0.014], 'head', 'muzzle')
  for (const s of sides) ell([s * 0.022, 0.212, 0.088], [0.017, 0.014, 0.012], 'head', 'cheek')
  return { bones: b, shapes, k: 0.01, h: 0.0085 }
}
export function cat(rig, parent, seed, coarse = 1) {
  return finishBuild(catSteps(rig, parent, seed, coarse))
}

export function* catSteps(rig, parent, seed, coarse = 1) {
  const t = yield* template('cat', catShape, coarse)
  const r = rng(seed * 83 + 29)
  r()
  const c = pick(r, catCoats)
  const size = 0.9 + r() * 0.2
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const body = new T.Color(c.body),
    col = new T.Color()
  const off = r() * 9
  clothe(rig, t, named, (x, y, z, tag) => {
    col.copy(body)
    if (c.stripe) col.lerp(new T.Color(c.stripe), 0.7 * smooth(0.3, 0.7, sin(y * 160 + sin(z * 40 + x * 30) * 1.5)))
    if (c.tortie) col.lerp(new T.Color(c.tortie), smooth(0.1, 0.3, wave(x + off, y, z, 40)))
    if (c.white && (tag === 'chest' || tag === 'paw' || tag === 'muzzle' || (tag === 'leg' && y < 0.06))) col.set(0xe8e2d6)
    if (tag === 'muzzle' && !c.white) col.lerp(new T.Color(0xd8ccb8), 0.3)
    return col
  })
  const eyes = new T.Color(pick(r, [0x9aa83a, 0xc89a2a, 0x7aa05a]))
  attach(rig, named.head, (b) => {
    for (const s of sides) {
      // Ears as little pointed cones, and the eyes.
      b.rod([s * 0.024, 0.25, 0.06], [s * 0.032, 0.29, 0.058], 0.017, c.body, 4, 0.001)
      b.ball(s * 0.018, 0.232, 0.096, 0.02, 0.016, 0.01, eyes, null, 6)
      b.ball(s * 0.018, 0.232, 0.1, 0.005, 0.014, 0.004, 0x0e0a08, null, 4)
    }
    b.ball(0, 0.214, 0.112, 0.01, 0.007, 0.006, 0xb07a6a, null, 4)
  })
  attach(rig, named.tail, (b) => {
    // Round the right side to lie over the front feet.
    const pts = []
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * PI * 0.95
      pts.push([-0.075 * sin(a), 0.014, -0.08 * cos(a) + 0.02])
    }
    tube(b, pts, 0.014, 0.01, c.stripe && r() < 0.5 ? c.stripe : c.body, 5)
  })
  return { kind: 'cat', root, named, at, size, seed: r(), look: 0 }
}

// A cat on its feet: walking, trotting or running, with its tail carried
// up behind. The same coats as the sitting cat. Drawn as a separate model
// so a cat can sit on a sill and also cross a street.
export function prowlerShape() {
  const shapes = []
  const ell = ellipse(shapes),
    cone = capsule(shapes)
  const b = {
    trunk: [null, 0, 0.2, 0],
    neck: ['trunk', 0, 0.22, 0.12],
    head: ['neck', 0, 0.27, 0.17],
    tail: ['trunk', 0, 0.22, -0.14],
  }
  legBones(b, [
    ['F', [0.035, 0.19, 0.1], [0.035, 0.09, 0.11]],
    ['H', [0.04, 0.2, -0.11], [0.04, 0.08, -0.16]],
  ])
  // A long supple body, the loin a little higher than the shoulder.
  ell([0, 0.19, 0.07], [0.05, 0.062, 0.075], 'trunk', 'chest')
  ell([0, 0.2, -0.04], [0.048, 0.055, 0.1], 'trunk', 'body')
  ell([0, 0.205, -0.11], [0.05, 0.055, 0.055], 'trunk', 'body')
  cone([0, 0.2, 0.09], [0, 0.25, 0.16], 0.034, 0.028, 'neck', 'neck', 0.9)
  ell([0, 0.27, 0.18], [0.038, 0.034, 0.036], 'head', 'head')
  ell([0, 0.258, 0.214], [0.019, 0.015, 0.014], 'head', 'muzzle')
  for (const s of sides) ell([s * 0.02, 0.258, 0.205], [0.016, 0.013, 0.012], 'head', 'cheek')
  for (const [s, side] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const F = side + 'F',
      H = side + 'H'
    cone([s * 0.037, 0.2, 0.1], [s * 0.035, 0.09, 0.11], 0.024, 0.013, F + 'u', 'leg', 0.8)
    cone([s * 0.035, 0.09, 0.11], [s * 0.035, 0.012, 0.115], 0.011, 0.01, F + 'l', 'leg')
    ell([s * 0.035, 0.01, 0.125], [0.013, 0.01, 0.018], F + 'l', 'paw')
    cone([s * 0.042, 0.21, -0.11], [s * 0.04, 0.085, -0.16], 0.03, 0.014, H + 'u', 'haunch', 0.75)
    cone([s * 0.04, 0.085, -0.16], [s * 0.04, 0.012, -0.135], 0.011, 0.01, H + 'l', 'leg')
    ell([s * 0.04, 0.01, -0.125], [0.013, 0.01, 0.02], H + 'l', 'paw')
  }
  return { bones: b, shapes, k: 0.01, h: 0.009, gait: { stride: 0.32, leg: 0.19, flex: 1.1, carry: -0.1, reach: 0.9, tail: 0 } }
}
export function* prowlerSteps(rig, parent, seed, coarse = 1) {
  const t = yield* template('prowler', prowlerShape, coarse)
  // The same draws as catSteps, so a sitting cat and its prowler match.
  const r = rng(seed * 83 + 29)
  r()
  const c = pick(r, catCoats)
  const size = 0.9 + r() * 0.2
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const body = new T.Color(c.body),
    col = new T.Color()
  const off = r() * 9
  clothe(rig, t, named, (x, y, z, tag) => {
    col.copy(body)
    if (c.stripe) col.lerp(new T.Color(c.stripe), 0.7 * smooth(0.3, 0.7, sin(z * 140 + sin(y * 40 + x * 30) * 1.5)))
    if (c.tortie) col.lerp(new T.Color(c.tortie), smooth(0.1, 0.3, wave(x + off, y, z, 40)))
    if (c.white && (tag === 'chest' || tag === 'paw' || tag === 'muzzle' || (tag === 'leg' && y < 0.06) || (tag === 'body' && y < 0.16))) col.set(0xe8e2d6)
    if (tag === 'muzzle' && !c.white) col.lerp(new T.Color(0xd8ccb8), 0.3)
    return col
  })
  const eyes = new T.Color(pick(r, [0x9aa83a, 0xc89a2a, 0x7aa05a]))
  attach(rig, named.head, (b) => {
    for (const s of sides) {
      b.rod([s * 0.022, 0.295, 0.175], [s * 0.03, 0.33, 0.172], 0.016, c.body, 4, 0.001)
      b.ball(s * 0.017, 0.278, 0.208, 0.018, 0.014, 0.009, eyes, null, 6)
      b.ball(s * 0.017, 0.278, 0.212, 0.005, 0.012, 0.004, 0x0e0a08, null, 4)
    }
    b.ball(0, 0.262, 0.227, 0.009, 0.006, 0.005, 0xb07a6a, null, 4)
  })
  attach(rig, named.tail, (b) => {
    // Carried up and curving forward at the tip.
    const pts = []
    for (let i = 0; i <= 8; i++) {
      const f = i / 8
      pts.push([0, 0.22 + 0.2 * f, -0.15 - 0.06 * sin(f * 2.2) + 0.03 * f * f])
    }
    tube(b, pts, 0.013, 0.009, c.stripe && r() < 0.5 ? c.stripe : c.body, 5)
  })
  return finish({ kind: 'cat', root, named, at, size, gait: t.gait })
}
