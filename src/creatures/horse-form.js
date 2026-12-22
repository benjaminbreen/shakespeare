// The body of a horse: rounded shapes laid on its bones, muscles and hollows,
// blended and meshed (sculpt.js). horse.js holds the skeleton, the coat, the
// hair and the movement. Everything here is in the frame of a horse standing
// 1.55 m at the withers: +Z forward, +Y up, the ground at 0.
//
// The trunk and neck are one patch, the head a second one with finer cells,
// and each leg below the elbow or stifle a sleeve of rings. The patches
// overlap by a few centimetres. All of them settle on the same surface and
// take their normals from it, so the joins do not show.
import * as T from 'three'
import { field, patchSteps, thin, finishSkin, mirror } from './sculpt.js'

const { sin, cos, PI, max, min, abs, exp } = Math
const tau = PI * 2
const sides = [-1, 1]
const lerp = (a, b, t) => a + (b - a) * t

// Builds, as the 1590s knew them: most working horses stood between 13 and
// 15 hands (1.32 to 1.52 m); the heavier cart horses a little over. `wide`,
// `bone`, `neck` and `head` are sizes against the common pattern; `crest` is
// how thick the top of the neck is, `croup` how full the quarters.
export const builds = {
  heavy: { wide: 1.1, bone: 1.14, neck: 1.08, crest: 1.3, head: 1.03, long: 1.02, belly: 1.05, croup: 1.08, hair: 1.25, feather: true },
  light: { wide: 0.93, bone: 0.96, neck: 0.95, crest: 0.85, head: 1.0, long: 1, belly: 0.96, croup: 0.95, hair: 1 },
  pony: { wide: 1.06, bone: 1.08, neck: 1.05, crest: 1.15, head: 1.08, long: 1, belly: 1.08, croup: 1.02, hair: 1.4 },
}

// How far behind the poll, square to the face, the head's patch meets the
// neck's, in the head's own frame.
const seam = -0.27

function shapesOf(P, marks, legs, neckLine, headRest, dockRest) {
  const shapes = []
  const ell = (c, r, bone, tag, more) => shapes.push({ type: 'ell', c, r, bone, tag, ...more })
  const cone = (a, b, ra, rb, bone, tag, more) => shapes.push({ type: 'cone', a, b, ra, rb, bone, tag, ...more })
  // A hollow or a groove, `deep` for how hard it presses.
  const dent = (c, r, deep, k = 0.02, rot) => shapes.push({ type: 'ell', c, r, cut: deep, k, rot, bone: 'trunk', tag: 'dent' })
  const groove = (a, b, ra, rb, deep, k = 0.014) => shapes.push({ type: 'cone', a, b, ra, rb, cut: deep, k, bone: 'trunk', tag: 'dent' })
  const w = P.wide,
    g = P.bone,
    nk = P.neck,
    long = P.long,
    deep = P.belly,
    cr = P.croup

  // ---- The trunk. A deep narrow chest between the shoulders, the barrel
  // widest behind the girth, a belly that rises to the flank.
  ell([0, 1.175, 0.36], [0.2 * w, 0.35, 0.33], 'trunk', 'body')
  ell([0, 1.155, -0.01], [0.285 * w, 0.32 * deep, 0.4 * long], 'trunk', 'body')
  ell([0, 1.24, -0.34 * long], [0.235 * w, 0.25, 0.3], 'trunk', 'body')
  ell([0, 0.965, 0.0], [0.19 * w, 0.125 * deep, 0.36], 'trunk', 'belly')
  cone([0, 0.94, 0.52], [0, 0.945, 0.15], 0.115, 0.125, 'trunk', 'belly', { sx: 0.9 })
  // The long muscles of the back each side of the spine, and the withers.
  for (const e of sides) cone([e * 0.055 * w, 1.405, 0.16], [e * 0.065 * w, 1.435, -0.42 * long], 0.072, 0.076, 'trunk', 'back')
  cone([0, 1.42, 0.06], [0, 1.503, 0.34], 0.06, 0.047, 'trunk', 'withers', { sx: 0.7 })
  cone([0, 1.503, 0.34], [0, 1.505, 0.5], 0.047, 0.052, 'trunk', 'withers', { sx: 0.7 })
  for (const e of sides) {
    // Croup, point of the hip, quarters, and the buttock down to the gaskin.
    ell([e * 0.075 * w, 1.39, -0.47 * long], [0.125 * w * cr, 0.14, 0.235], 'trunk', 'quarter', { rot: [-0.12, 0, 0] })
    ell([e * 0.175 * w, 1.375, -0.35 * long], [0.055, 0.06, 0.075], 'trunk', 'hip')
    ell([e * 0.14 * w, 1.21, -0.56 * long], [0.128 * w * cr, 0.25, 0.19], 'trunk', 'quarter')
    cone([e * 0.085 * w, 1.3, -0.7 * long], [e * 0.11 * w, 1.0, -0.665 * long], 0.075 * cr, 0.062, 'trunk', 'buttock')
    cone([e * 0.11 * w, 1.0, -0.665 * long], [e * 0.135 * w, 0.88, -0.6], 0.062, 0.045, 'L' + (e < 0 ? 0 : 2) + 'u', 'buttock')
    ell([e * 0.075 * w, 1.265, -0.75 * long], [0.045, 0.065, 0.045], 'trunk', 'buttock')
    // The shoulder blade slopes from the withers to the point of the
    // shoulder; the triceps fills the angle between it and the elbow.
    cone([e * 0.1 * w, 1.44, 0.42], [e * 0.165 * w, 1.08, 0.7], 0.06, 0.078, 'trunk', 'shoulder', { sx: 0.6, k: 0.02 })
    ell([e * 0.16 * w, 1.03, 0.5], [0.07 * w, 0.13, 0.15], 'trunk', 'shoulder', { rot: [0.35, 0, 0], k: 0.02 })
    ell([e * 0.158 * w, 1.05, 0.7], [0.052, 0.07, 0.048], 'trunk', 'shoulder', { k: 0.02 })
    ell([e * 0.07 * w, 1.0, 0.64], [0.09 * w, 0.15, 0.07], 'trunk', 'breast')
  }
  ell([0, 1.09, 0.67], [0.16 * w, 0.2, 0.085], 'trunk', 'breast')
  ell([0, 1.375, -0.68 * long], [0.07, 0.065, 0.085], 'trunk', 'quarter')
  for (const e of sides) {
    // Hollows: the flank before the hip, the fold above the stifle, the
    // edge of the shoulder before and behind, and the line down the quarters.
    dent([e * 0.3 * w, 1.27, -0.25], [0.05, 0.1, 0.06], 0.45, 0.035)
    groove([e * 0.29 * w, 1.1, -0.26], [e * 0.22 * w, 0.94, -0.2], 0.02, 0.02, 0.7, 0.024)
    groove([e * 0.235 * w, 1.33, 0.25], [e * 0.255 * w, 1.0, 0.33], 0.012, 0.016, 0.7, 0.02)
    groove([e * 0.125 * w, 1.42, 0.62], [e * 0.2 * w, 1.14, 0.82], 0.012, 0.012, 0.8, 0.018)
    groove([e * 0.225 * w, 1.24, -0.7], [e * 0.2 * w, 1.0, -0.63], 0.008, 0.01, 0.55, 0.018)
  }
  groove([0, 1.1, 0.82], [0, 0.88, 0.75], 0.008, 0.012, 0.7, 0.012)
  groove([0, 1.26, -0.84], [0, 0.98, -0.75], 0.015, 0.03, 1.1, 0.016)

  // ---- The neck: deep where it joins the shoulder, narrow at the throat,
  // flat-sided, with a crest along the top. A muscle runs from the jaw to
  // the point of the shoulder; the jugular groove lies below it, and the
  // windpipe makes the lower edge.
  const [N0, N1, N2] = neckLine
  cone(N0, N1, 0.225 * nk, 0.155 * nk, 'neck1', 'neck', { sx: 0.52 })
  cone(N1, [0, N2[1] - 0.075, N2[2] - 0.05], 0.155 * nk, 0.115 * nk, 'neck2', 'neck', { sx: 0.56 })
  cone([0, 1.53, 0.48], [0, 1.735, 0.9], 0.05 * P.crest, 0.045 * P.crest, 'neck1', 'crest', { sx: 0.8, k: 0.02 })
  cone([0, 1.735, 0.9], [0, 1.845, 1.14], 0.045 * P.crest, 0.04, 'neck2', 'crest', { sx: 0.8, k: 0.02 })
  cone([0, 1.13, 0.79], [0, 1.4, 0.99], 0.085 * nk, 0.062 * nk, 'neck1', 'throat', { k: 0.018 })
  cone([0, 1.4, 0.99], [0, 1.6, 1.12], 0.062 * nk, 0.05, 'neck2', 'throat', { k: 0.018 })
  for (const e of sides) {
    cone([e * 0.12 * w, 1.13, 0.75], [e * 0.075 * nk, 1.4, 0.93], 0.065, 0.048, 'neck1', 'neck', { k: 0.018 })
    cone([e * 0.075 * nk, 1.4, 0.93], [e * 0.05, 1.66, 1.12], 0.048, 0.036, 'neck2', 'neck', { k: 0.018 })
    groove([e * 0.125, 1.18, 0.86], [e * 0.088, 1.54, 1.1], 0.008, 0.006, 1.1, 0.011)
  }

  // ---- The head, in its own frame: the poll at the origin, +Z down the
  // face, +Y out of the forehead. Bone lies close under the skin here, so
  // the blends are tight.
  const s = P.head
  const at = new T.Vector3(),
    turn = new T.Quaternion().setFromRotationMatrix(headRest),
    own = new T.Quaternion(),
    e3 = new T.Euler()
  const H = (x, y, z) => at.set(x * s, y * s, z * s).applyMatrix4(headRest).toArray()
  // A shape's turn within the head's frame, as the angles sculpt.js wants.
  const R = (x = 0, y = 0, z = 0) => {
    own.setFromEuler(e3.set(x, y, z, 'YXZ')).premultiply(turn)
    e3.setFromQuaternion(own, 'YXZ')
    return [e3.x, e3.y, e3.z]
  }
  const hell = (c, r, tag, k = 0.012, rot = [0, 0, 0], more) => ell(H(...c), r.map((v) => v * s), 'head', tag, { rot: R(...rot), k, ...more })
  const hcone = (a, b, ra, rb, tag, k = 0.012, more) => cone(H(...a), H(...b), ra * s, rb * s, 'head', tag, { k, ...more })
  // Skull and forehead: flat and broad between the eyes.
  hell([0, -0.055, 0.055], [0.066, 0.075, 0.085], 'head', 0.016)
  hell([0, -0.035, 0.165], [0.078, 0.06, 0.12], 'head', 0.014)
  // The nose bone, straight, narrowing; the cheek bones beside it.
  hcone([0, -0.018, 0.22], [0, -0.05, 0.515], 0.046, 0.034, 'face', 0.013)
  for (const e of sides) {
    hcone([e * 0.034, -0.08, 0.25], [e * 0.02, -0.082, 0.5], 0.048, 0.034, 'face', 0.012)
    // Brow over the eye, the arch behind it, and the crest below it.
    hell([e * 0.074, -0.004, 0.19], [0.022, 0.017, 0.044], 'brow', 0.011, [0.1, e * -0.25, 0])
    hcone([e * 0.08, -0.05, 0.235], [e * 0.07, -0.056, 0.09], 0.013, 0.014, 'brow', 0.015)
    hcone([e * 0.079, -0.07, 0.25], [e * 0.056, -0.078, 0.385], 0.0105, 0.006, 'face', 0.006)
    // The cheek: a big flat round plate, its edge standing clear behind.
    hell([e * 0.052, -0.132, 0.15], [0.032, 0.102, 0.122], 'jaw', 0.012, [0.12, e * 0.12, 0])
    // The bars of the lower jaw run forward to the chin.
    hcone([e * 0.032, -0.195, 0.24], [e * 0.018, -0.13, 0.53], 0.027, 0.019, 'jaw', 0.012)
    // The flesh of the cheek closes the space between the jaws.
    hcone([e * 0.026, -0.145, 0.2], [e * 0.014, -0.108, 0.5], 0.044, 0.024, 'face', 0.012)
    // The hollow above the eye.
    hell([e * 0.062, 0.018, 0.125], [0.016, 0.014, 0.026], 'head', 0.01, [0, 0, 0], { cut: 0.55 })
  }
  // The muzzle: square, soft, with wide nostrils, a full upper lip, and the
  // lower lip and chin behind it.
  hell([0, -0.072, 0.55], [0.045, 0.046, 0.06], 'muzzle', 0.012)
  hell([0, -0.095, 0.592], [0.042, 0.03, 0.034], 'lip', 0.011)
  hell([0, -0.138, 0.566], [0.032, 0.02, 0.038], 'lip', 0.009)
  hell([0, -0.153, 0.538], [0.026, 0.018, 0.026], 'lip', 0.01)
  for (const e of sides) {
    hell([e * 0.041, -0.052, 0.572], [0.02, 0.03, 0.036], 'nostril', 0.009, [-0.35, 0, 0])
    // The mouth, a groove from the front of the lips to its corner.
    hcone([e * 0.052, -0.121, 0.5], [e * 0.02, -0.12, 0.625], 0.003, 0.004, 'lip', 0.006, { cut: 0.6 })
  }
  // The hollow between the bars of the jaw.
  hcone([0, -0.25, 0.2], [0, -0.18, 0.46], 0.02, 0.008, 'jaw', 0.012, { cut: 0.9 })

  // ---- The dock, inside the hair of the tail.
  const D = (x, y, z) => at.set(x, y, z).applyMatrix4(dockRest).toArray()
  cone(D(0, 0.0, 0.01), D(0, -0.18, 0), 0.036, 0.028, 'dock', 'dock')

  // ---- Legs, from the joints of the standing pose. Above the knee and hock
  // they are muscle; below, bone and tendon under skin.
  legs.forEach((l, i) => {
    const { S, E, C, F, H: sole } = marks[i]
    const u = 'L' + i + 'u',
      d = 'L' + i + 'l',
      c = 'L' + i + 'c',
      f = 'L' + i + 'f'
    const e = l.side
    const off = (p, dx, dy, dz) => [p[0] + e * dx, p[1] + dy, p[2] + dz]
    const mid = (a, b, t) => a.map((v, j) => lerp(v, b[j], t))
    const tight = { k: 0.007 },
      firm = { k: 0.013 }
    if (l.fore) {
      cone(S, E, 0.09, 0.08, u, 'arm')
      ell(off(E, 0.01, 0.02, -0.075), [0.026, 0.045, 0.034], u, 'elbow', firm)
      cone(E, C, 0.062 * g, 0.034 * g, d, 'forearm', firm)
      ell(off(mid(E, C, 0.24), 0.006, 0, 0.03), [0.044 * g, 0.125, 0.043 * g], d, 'forearm', firm)
      ell(off(mid(E, C, 0.2), -0.004, 0, -0.034), [0.044 * g, 0.13, 0.046 * g], d, 'forearm', firm)
      // The knee, flat in front, with the small bone standing out behind.
      ell(off(C, 0, 0.012, 0.004), [0.043 * g, 0.048, 0.034 * g], d, 'knee', { k: 0.009 })
      ell(off(C, 0, -0.016, 0.004), [0.039 * g, 0.03, 0.032 * g], d, 'knee', { k: 0.009 })
      ell(off(C, 0.004, 0.02, -0.036 * g), [0.017 * g, 0.026, 0.017], d, 'knee', tight)
    } else {
      cone(S, E, 0.15, 0.09, u, 'thigh')
      ell(off(mid(S, E, 0.62), 0.01, 0, 0.02), [0.085 * w, 0.15, 0.1], u, 'thigh')
      ell(off(E, 0, 0.0, 0.028), [0.044, 0.056, 0.042], u, 'stifle', { k: 0.016 })
      cone(E, C, 0.068 * g, 0.03 * g, d, 'gaskin', firm)
      ell(off(mid(E, C, 0.22), 0.012, 0, -0.012), [0.05 * g, 0.13, 0.062 * g], d, 'gaskin', firm)
      ell(off(mid(E, C, 0.3), -0.022, 0, -0.01), [0.036 * g, 0.11, 0.05 * g], d, 'gaskin', firm)
      // The tendon stands clear of the shin down to the point of the hock.
      cone(off(mid(E, C, 0.42), 0, 0.02, -0.052 * g), off(C, 0, 0.062, -0.058), 0.022 * g, 0.0125 * g, d, 'gaskin', tight)
      // The back of the thigh runs down into it without a step.
      cone([e * 0.125 * w, 0.93, -0.635], off(mid(E, C, 0.3), 0, 0, -0.07 * g), 0.052, 0.038 * g, d, 'gaskin', { k: 0.02 })
      cone(off(mid(E, C, 0.3), 0, 0, -0.07 * g), off(mid(E, C, 0.72), 0, 0.02, -0.062 * g), 0.038 * g, 0.018 * g, d, 'gaskin', { k: 0.014 })
      cone(off(C, 0, 0.064, -0.058), off(C, 0, -0.03, -0.034), 0.0155 * g, 0.02 * g, d, 'hock', tight)
      ell(off(C, 0, 0.004, 0.002), [0.036 * g, 0.054, 0.036 * g], d, 'hock', { k: 0.009 })
      ell(off(C, -0.012, -0.012, 0.008), [0.028 * g, 0.034, 0.028 * g], d, 'hock', { k: 0.009 })
    }
    // Cannon bone in front, tendon behind, a flat between them.
    const bone = l.fore ? 0.0205 : 0.0215
    cone(off(C, 0, -0.02, 0.002), F, bone * g, (bone + 0.0005) * g, c, 'cannon', tight)
    cone(off(C, 0, -0.045, -0.034 * g), off(F, 0, 0.03, -0.036 * g), 0.0125 * g, 0.0135 * g, c, 'cannon', tight)
    // Fetlock with the two small bones behind it, and the ergot's tuft.
    ell(off(F, 0, 0.002, -0.004), [0.034 * g, 0.034, 0.034 * g], c, 'fetlock', { k: 0.008 })
    ell(off(F, 0, 0.004, -0.032 * g), [0.026 * g, 0.03, 0.022 * g], c, 'fetlock', { k: 0.008 })
    // The pastern, sloping to the hoof.
    const co = [sole[0], sole[1] + 0.055, sole[2] - 0.042]
    cone(F, co, 0.025 * g, 0.035 * g, f, 'pastern', { k: 0.009 })
    cone(off(co, 0.022 * g, -0.004, -0.032 * g), off(co, -0.022 * g, -0.004, -0.032 * g), 0.018 * g, 0.018 * g, f, 'pastern', { k: 0.01 })
  })
  return shapes
}

// A sleeve of rings round a leg, each ring level and cast from the bone out
// to the skin. `n` points round.
function sleeve(f, mark, fore, n, rows) {
  const { E, C, F, H: sole } = mark
  const end = [sole[0], 0.03, sole[2] - 0.03]
  const line = [E, C, F, end]
  const middle = (y) => {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      if (y >= b[1] || i === line.length - 1) {
        const t = (y - a[1]) / (b[1] - a[1])
        return [lerp(a[0], b[0], t), y, lerp(a[2], b[2], t)]
      }
    }
  }
  const pos = [],
    index = []
  for (const y of rows) {
    const c = middle(y)
    const reach = !fore && y > 0.7 ? 0.21 : 0.13
    if (!fore && y > C[1] - 0.02 && y < C[1] + 0.12) c[2] -= 0.012
    for (let k = 0; k < n; k++) {
      const a = (k / n) * tau
      // Inward from outside, so that the skin spans a tendon and its bone.
      pos.push(...f.cast(c[0] + sin(a) * reach, c[1], c[2] + cos(a) * reach, -sin(a), 0, -cos(a), reach - 0.005))
    }
  }
  for (let i = 1; i < rows.length; i++)
    for (let k = 0; k < n; k++) {
      const a = (i - 1) * n + k,
        b = (i - 1) * n + ((k + 1) % n),
        c = a + n,
        d = b + n
      index.push(a, c, d, a, d, b)
    }
  return { pos, index }
}
const rowsOf = {
  fore: [0.8, 0.755, 0.7, 0.645, 0.59, 0.54, 0.505, 0.48, 0.455, 0.43, 0.4, 0.35, 0.29, 0.255, 0.23, 0.21, 0.185, 0.15, 0.11, 0.075, 0.045],
  hind: [0.8, 0.745, 0.7, 0.66, 0.63, 0.605, 0.575, 0.545, 0.515, 0.48, 0.43, 0.35, 0.28, 0.25, 0.23, 0.21, 0.185, 0.15, 0.11, 0.075, 0.045],
  foreLight: [0.8, 0.72, 0.63, 0.54, 0.495, 0.455, 0.415, 0.34, 0.265, 0.232, 0.2, 0.14, 0.05],
  hindLight: [0.8, 0.74, 0.68, 0.63, 0.6, 0.55, 0.5, 0.42, 0.28, 0.236, 0.2, 0.14, 0.05],
}

function join(parts) {
  const pos = [],
    index = []
  for (const p of parts) {
    const o = pos.length / 3
    for (const v of p.pos) pos.push(v)
    for (const i of p.index) index.push(i + o)
  }
  return { pos, index }
}

// The surface of a build, as finishSkin() returns it, and its field.
// `light` gives the smaller mesh the streets use.
export function* form(P, sk, neckLine, headRest, dockRest, light) {
  const f = field(shapesOf(P, sk.marks, sk.legs, neckLine, headRest, dockRest), 0.026)
  yield
  const toHead = headRest.clone().invert().elements
  const s = P.head
  const behind = (x, y, z) => (toHead[1] * x + toHead[5] * y + toHead[9] * z + toHead[13]) / s
  const lowest = 0.745
  // Both sides are the same, so half is made and mirrored.
  const half = true
  const trunk = yield* patchSteps(f, light ? 0.05 : 0.028, {
    lo: [0, lowest - 0.04, -0.98],
    hi: [0.4, 2, 1.36],
    keep: (x, y, z) => y > lowest && behind(x, y, z) < seam + (light ? 0.085 : 0.05),
    half,
    pauses: light ? 3 : 6,
  })
  const body = yield* thin(trunk, light ? 1150 : 3800, { longest: light ? 0.16 : 0.085, pauses: 3, half })
  const skull = yield* patchSteps(f, light ? 0.018 : 0.0105, {
    lo: [0, (seam - 0.035) * s, -0.17 * s],
    hi: [0.15 * s, 0.075 * s, 0.69 * s],
    frame: headRest,
    keep: (x, y, z) => behind(x, y, z) > seam,
    half,
    pauses: light ? 3 : 6,
  })
  const head = yield* thin(skull, light ? 850 : 2300, { longest: light ? 0.05 : 0.03, pauses: 3, half })
  const legs = []
  for (const [i, l] of sk.legs.entries()) if (l.side > 0) legs.push(sleeve(f, sk.marks[i], l.fore, light ? 10 : 14, rowsOf[(l.fore ? 'fore' : 'hind') + (light ? 'Light' : '')]))
  yield
  const all = join([body, head, ...legs])
  // Legs 0 and 1 answer to 2 and 3.
  const skin = mirror(yield* finishSkin(f, all.pos, all.index, 5, true), (bone) => (bone[0] === 'L' ? 'L' + ((+bone[1] + 2) % 4) + bone[2] : bone))
  return { f, body: skin }
}

// ---- Condition: how fat or lean one horse is, laid over its build's shape.

const bump = (x) => exp(-x * x)
const ramp = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// How far the skin moves out at a point, in metres. `flesh` runs from -1, a
// poor horse, to 1, a fat one. The fat goes on the belly, the crest and the
// quarters; the lean lose it beside the spine and in the flank.
export function flesh(k, x, y, z) {
  const side = abs(x)
  const belly = bump((z + 0.04) / 0.34) * ramp(1.3, 0.95, y) * ramp(0.76, 0.84, y)
  const quarter = ramp(-0.35, -0.5, z) * ramp(0.95, 1.1, y)
  const crest = ramp(0.45, 0.65, z) * ramp(1.5, 1.7, y + 0.35 * (0.9 - z)) * ramp(1.2, 1.1, z)
  const loin = bump((side - 0.11) / 0.055) * ramp(1.36, 1.44, y) * ramp(0.25, 0.1, z) * ramp(-0.62, -0.45, z)
  const flank = bump(Math.hypot(y - 1.24, z + 0.24) / 0.11) * ramp(0.12, 0.2, side)
  return k > 0 ? k * (0.03 * belly + 0.012 * quarter + 0.014 * crest + 0.01 * loin) : k * (0.024 * belly + 0.013 * quarter + 0.008 * crest + 0.016 * loin + 0.022 * flank)
}
// The skin of one horse in its condition, and a field that finds it.
export function condition(t, k) {
  if (abs(k) < 0.05) return t
  const { body: B, f } = t
  const pos = B.pos.slice(),
    norm = B.norm.slice()
  const e = 0.012
  for (let i = 0; i < B.count; i++) {
    const o = i * 3
    const x = B.pos[o],
      y = B.pos[o + 1],
      z = B.pos[o + 2]
    if (y < 0.76 || z > 1.25) continue
    const d = flesh(k, x, y, z)
    const n = [norm[o], norm[o + 1], norm[o + 2]]
    const s = [flesh(k, x + e, y, z) - d, flesh(k, x, y + e, z) - d, flesh(k, x, y, z + e) - d].map((v) => v / e)
    const on = s[0] * n[0] + s[1] * n[1] + s[2] * n[2]
    const m = n.map((v, a) => v - s[a] + on * v)
    const l = Math.hypot(...m)
    for (let a = 0; a < 3; a++) {
      pos[o + a] += n[a] * d
      norm[o + a] = m[a] / l
    }
  }
  const g = [0, 0, 0]
  const cast = (...a) => {
    const p = f.cast(...a)
    if (p[1] < 0.76 || p[2] > 1.25) return p
    f.grad(...p, g)
    const d = flesh(k, ...p)
    return [p[0] + g[0] * d, p[1] + g[1] * d, p[2] + g[2] * d]
  }
  const at = (x, y, z) => f.at(x, y, z) - (y < 0.76 || z > 1.25 ? 0 : flesh(k, x, y, z))
  return { ...t, body: { ...B, pos, norm }, f: { ...f, cast, at } }
}
