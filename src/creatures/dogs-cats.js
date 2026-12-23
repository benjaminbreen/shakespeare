// Dogs and cats. The bodies are tubes of cross-sections (sections.js), the
// going is in paws.js, and body.js says how an animal is put together.
import * as T from 'three'
import { finishBuild } from '../world/build.js'
import { rng } from '../motion.js'
import { naps, part } from './coat.js'
import { card } from './rig.js'
import { sculpted, sheet, bothSides, mirrored } from './sections.js'
import { pawBones, pawGait } from './paws.js'
import { lid as eyelid } from './near.js'
import { sides, clamp, smooth, pick, wave, template, bones, attach, finish } from './body.js'

const { sin, cos, PI, abs, max, min, hypot, atan2, sqrt, floor, round, sign } = Math
const rgb = (hex) => new T.Color(hex)
const blend = (a, b, t) => a.clone().lerp(b, t)

// ---- Shared by dogs and cats.

// Stations along +z, for a trunk: [z, top, bottom, half width, egg, closeness].
const barrel = (rows, b) => rows.map(([z, top, bottom, w, e = 0, n = 1, q = 2]) => ({ p: [0, (top + bottom) / 2, z], w, a: (top - bottom) / 2, e, n, q, b: typeof b === 'function' ? b(z) : b }))
// Stations of a leg: [x, y, z, half width, front, back, bone, closeness].
const limb = (rows) => rows.map(([x, y, z, w, a, c, b, n = 1, q = 2]) => ({ p: [x, y, z], w, a, c, b, n, q }))
// A head is given along its own line: s forward from the joint with the neck,
// y up and x across. `place` puts such a point into the model frame.
function headFrame(at, tilt) {
  const c = cos(tilt),
    s = sin(tilt)
  return {
    dir: [-s, c],
    place: (x, y, f) => [x, at[1] + y * c - f * s, at[2] + f * c + y * s],
    turn: (x, y, f) => [x, y * c - f * s, f * c + y * s],
    // Back from the model frame to the head's own.
    find: (x, y, z) => [x, (y - at[1]) * c + (z - at[2]) * s, -(y - at[1]) * s + (z - at[2]) * c],
  }
}
// Stations of a head: [s, top, bottom, half width, closeness, squareness, egg].
const face = (F, rows, b) => rows.map(([s, top, bottom, w, n = 1, q = 2.2, e = 0]) => ({ p: F.place(0, (top + bottom) / 2, s), w, a: (top - bottom) / 2, n, q, e, b }))

// Lay the coat on the skin. `base` gives the colour at a point; `second` is a
// colour laid over it where `patch` is above 1 (in centimetres from the edge)
// and in stripes where `stripe` gives [how far along, how strong].
function dress(rig, t, named, { base, second = null, patch = null, stripe = null, mottle = 0, cover }) {
  const B = t.body
  const n = B.count
  const color = new Float32Array(n * 3),
    nap = new Float32Array(n * 4)
  const mark = second && new Uint8Array(n * 4),
    edge = second && new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const x = B.pos[i * 3],
      y = B.pos[i * 3 + 1],
      z = B.pos[i * 3 + 2],
      tag = B.tags[i]
    const p = { x, y, z, tag, nx: B.norm[i * 3], ny: B.norm[i * 3 + 1], nz: B.norm[i * 3 + 2], s: B.along[i] }
    nap.set(naps[tag === 'nose' ? 'wet' : cover(p)], i * 4)
    const c = base(p)
    // Darker in the creases, and a little lighter where the sky falls.
    const shade = (0.5 + 0.5 * B.ao[i]) * (0.94 + 0.09 * p.ny)
    color[i * 3] = c.r * shade
    color[i * 3 + 1] = c.g * shade
    color[i * 3 + 2] = c.b * shade
    if (second) {
      const on = tag !== 'nose'
      const [phase, much] = (on && stripe?.(p)) || [0, 0]
      mark[i * 4] = 255 * sqrt(second.r * shade)
      mark[i * 4 + 1] = 255 * sqrt(second.g * shade)
      mark[i * 4 + 2] = 255 * sqrt(second.b * shade)
      mark[i * 4 + 3] = 255 * (1 - clamp(much))
      edge[i * 3] = on && patch ? max(0, 1 + patch(p)) : 0
      edge[i * 3 + 1] = phase
      edge[i * 3 + 2] = on ? (typeof mottle === 'function' ? mottle(p) : mottle) : 0
    }
  }
  rig.skin({ pos: B.pos, norm: B.norm, coat: B.coat, color, nap, flow: B.flow, mark, edge, index: B.index, bones: B.bones.map((k) => (k ? named[k] : null)), weights: B.weights })
}

// An eye in its lids. `o.at` is the middle of the ball in the head's frame,
// `o.out` the way it looks, `o.r` its size; `wide`, `up` and `low` how far the
// lids open (radians); `tilt` raises the outer corner.
// `near` is for a close look (near.js): rounder, and with a lid that shuts,
// which is returned.
function eye(rig, bone, F, s, o, { iris, pupil = 0x0b0807, rim, fur, slit = 0, light, near = null }) {
  const c = new T.Vector3(...F.place(s * o.at[0], o.at[1], o.at[2]))
  const out = new T.Vector3(...F.turn(s * o.out[0], o.out[1], o.out[2])).normalize()
  const side = new T.Vector3(...F.turn(s, 0, 0))
  side.addScaledVector(out, -side.dot(out)).normalize()
  const up = new T.Vector3().crossVectors(out, side).multiplyScalar(s).normalize()
  if (up.y < 0) up.negate()
  const v = new T.Vector3()
  // A point on a ball round the eye, by angles across and up from its middle.
  const on = (a, b, r) => {
    const h = hypot(a, b)
    const k = h < 1e-5 ? 0 : sin(h) / h
    v.copy(c).addScaledVector(out, cos(h) * r).addScaledVector(side, a * k * r).addScaledVector(up, b * k * r)
    return [v.x, v.y, v.z]
  }
  // A far eye must keep its colour through a few pixels.
  const I = rgb(iris).multiplyScalar(slit && light ? 1.7 : near && !slit ? 1.9 : 1.15),
    P = rgb(pupil),
    D = rgb(0x120d0a)
  const nu = near ? 20 : !light ? 10 : slit ? 5 : 6,
    nv = near ? 9 : light ? 2 : 4
  sheet(
    rig,
    bone,
    nu,
    nv,
    (u, w) => on(cos(u * 2 * PI) * w * 1.2, sin(u * 2 * PI) * w * (light ? 0.8 : 1.2), o.r),
    (u, w) => (slit ? blend(I, D, light ? 0.2 * w : smooth(0.62, 0.8, w)) : w < 0.3 ? P : blend(blend(P, I, smooth(0.3, 0.42, w)), D, smooth(0.55, 0.75, w))),
    { nap: naps.eye, round: true, flip: s < 0 },
  )
  if (slit)
    sheet(rig, bone, near ? 4 : 2, near ? 12 : light ? 2 : 4, (u, w) => on((u - 0.5) * slit * (near ? 1.25 : 1) * sin(PI * clamp(w, 0.02, 0.98)), (w - 0.5) * 1.5, o.r * (near ? 1.02 : 1.012)), () => P, { nap: naps.eye, flip: s < 0 })
  // The lids: from the opening out into the skull.
  const R = rgb(rim)
  const open = (a, k) => {
    const x = cos(a),
      y = sin(a)
    const wx = (o.wide + k) * x,
      wy = ((y > 0 ? o.up : o.low) + k) * y * (k > 0.01 ? 1 : 1 - 0.25 * x * x)
    const t = o.tilt || 0
    return [wx * cos(t) - wy * sin(t), wx * sin(t) + wy * cos(t)]
  }
  const swell = o.lid ?? 0.12
  const rings = [
    [0, 1.02],
    [0.08, 1 + swell],
    [0.36, 1.01 + swell],
    [0.85, 0.82],
  ]
  const rows = light ? 2 : 3
  sheet(
    rig,
    bone,
    near ? 24 : light ? 6 : 12,
    rows,
    (u, w) => {
      const f = clamp(w) * 3,
        j = min(2, floor(f)),
        g = f - j
      const k = rings[j][0] * (1 - g) + rings[j + 1][0] * g,
        r = rings[j][1] * (1 - g) + rings[j + 1][1] * g
      return on(...open(u * 2 * PI, k), o.r * r)
    },
    (u, w) => blend(R, typeof fur === 'function' ? fur(sin(u * 2 * PI)) : fur, smooth(0.12, 0.45, w)),
    { nap: naps.hair, round: true, flip: s < 0 },
  )
  if (!near) return null
  const t = o.tilt || 0
  const inner = side.clone().multiplyScalar(-cos(t)).addScaledVector(up, -sin(t))
  return eyelid(rig, bone, near.head, [c.x, c.y, c.z], out.toArray(), inner.toArray(), o.r, { color: blend(R, typeof fur === 'function' ? fur(0.8) : fur, 0.5), wide: o.wide * 1.12, open: o.up * 1.12, reach: 1.03 })
}

// An ear as a leaf of two faces. `o.base` where it is set on the head, `o.up`
// the way it grows, `o.face` the way its open side looks, `o.long`, `o.wide`,
// `o.cup` how far the edges come forward, `o.fold` [from, over, radians] where
// it tips over, `o.shape(v)` its width from root to tip.
function ear(rig, bone, F, s, o, { back, inside, cover, light, thick = 0.0014 }) {
  const V = (a) => new T.Vector3(...F.turn(s * a[0], a[1], a[2])).normalize()
  const up = V(o.up),
    look = V(o.face)
  look.addScaledVector(up, -look.dot(up)).normalize()
  const across = new T.Vector3().crossVectors(up, look).multiplyScalar(s)
  const root = new T.Vector3(...F.place(s * o.base[0], o.base[1], o.base[2]))
  const [from, over, turn] = o.fold || [1, 1, 0]
  const steps = 16
  const line = [],
    faces = []
  const p = root.clone(),
    d = new T.Vector3(),
    f = new T.Vector3()
  for (let i = 0; i <= steps; i++) {
    const a = turn * smooth(from, from + over, i / steps)
    d.copy(up).multiplyScalar(cos(a)).addScaledVector(look, sin(a))
    f.copy(look).multiplyScalar(cos(a)).addScaledVector(up, -sin(a))
    line.push(p.clone())
    faces.push(f.clone())
    p.addScaledVector(d, o.long / steps)
  }
  const q = new T.Vector3()
  const shape = o.shape || ((v) => (0.78 + 0.5 * v) * (1 - v ** 2.4) ** 0.8)
  const at = (u, v, off) => {
    const i = min(steps - 1, floor(clamp(v) * steps)),
      g = clamp(v) * steps - i
    const e = 2 * u - 1
    const w = o.wide * max(0.03, shape(clamp(v)))
    q.copy(line[i]).lerp(line[i + 1], g)
    f.copy(faces[i]).lerp(faces[i + 1], g).normalize()
    q.addScaledVector(across, e * w).addScaledVector(f, o.cup * e * e * (1 - 0.5 * v) + off + (o.wave || 0) * sin(v * 13 + u * 4) * v)
    return [q.x, q.y, q.z]
  }
  const nu = light ? 2 : o.nu || 4,
    nv = light ? (o.fold ? 3 : 2) : o.nv || 7
  const d1 = line[steps].clone().sub(line[2]).normalize()
  const lie = [d1.x, d1.y, d1.z]
  const nap = naps[cover]
  sheet(rig, bone, nu, nv, (u, v) => at(u, v, -thick * (1 - v)), back, { nap, flow: lie, flip: s > 0 })
  sheet(rig, bone, nu, nv, (u, v) => at(u, v, thick * (1 - v)), inside, { nap: naps.hair, flow: lie, flip: s < 0 })
}

// ---- Dogs.

// Curs and mongrels of every colour; mastiffs, broad, fawn or brindled with
// dark masks; spaniels with long ears; and lean greyhounds. The numbers are
// in metres for a dog of size 1. The heights and builds are a judgement from
// living dogs of these types: no breed was then kept to a standard.
const legsOf = (o) => {
  const F = 'LF',
    H = 'LH'
  const half = (a, b) => ({ [a]: 0.5, [b]: 0.5 })
  // The skin of the upper arm is held to the ribs, more so near the top.
  return {
    fore: limb(o.fore.map((r, i) => [...r.slice(0, 6), [{ trunk: 1 }, { trunk: 0.8, [F + 'u']: 0.2 }, half('trunk', F + 'u'), { trunk: 0.25, [F + 'u']: 0.75 }, { [F + 'u']: 0.75, [F + 'l']: 0.25 }, F + 'l', F + 'l', half(F + 'l', F + 'p'), F + 'p', half(F + 'p', F + 't'), F + 't', F + 't', F + 't'][i], i > 7 ? 1.7 : 1, i > 8 ? 2.5 : 2])),
    hind: limb(o.hind.map((r, i) => [...r.slice(0, 6), [{ trunk: 1 }, half('trunk', H + 'u'), H + 'u', H + 'u', half(H + 'u', H + 'l'), H + 'l', H + 'l', half(H + 'l', H + 'p'), H + 'p', half(H + 'p', H + 't'), H + 't', H + 't', H + 't'][i], i > 7 ? 1.7 : 1, i > 8 ? 2.5 : 2])),
  }
}
const breeds = {
  cur: {
    size: [0.9, 1.1],
    // [z, top, bottom, half width, egg]
    trunk: [
      [-0.256, 0.385, 0.35, 0.022],
      [-0.238, 0.413, 0.31, 0.046],
      [-0.195, 0.435, 0.29, 0.06],
      [-0.135, 0.442, 0.286, 0.06],
      [-0.07, 0.443, 0.27, 0.068, 0.05],
      [0, 0.44, 0.24, 0.081, 0.1],
      [0.06, 0.441, 0.214, 0.087, 0.14],
      [0.105, 0.449, 0.208, 0.081, 0.16],
      [0.145, 0.436, 0.236, 0.07, 0.12],
      [0.178, 0.396, 0.276, 0.053],
      [0.199, 0.356, 0.31, 0.027],
    ],
    // [y, z, half width, behind, in front]
    neck: [
      [0.378, 0.09, 0.056, 0.06, 0.092],
      [0.425, 0.138, 0.053, 0.053, 0.07],
      [0.466, 0.174, 0.049, 0.047, 0.059],
      [0.499, 0.199, 0.046, 0.042, 0.052],
      [0.52, 0.215, 0.04, 0.035, 0.042],
    ],
    head: [0.51, 0.206],
    tilt: 0.24,
    skull: [
      [-0.03, 0.022, -0.028, 0.026],
      [-0.012, 0.039, -0.044, 0.041],
      [0.012, 0.047, -0.05, 0.0485],
      [0.04, 0.049, -0.048, 0.0495, 1.2],
      [0.062, 0.0455, -0.042, 0.046, 1.6],
      [0.079, 0.035, -0.037, 0.0385, 1.8, 2.3],
      [0.092, 0.022, -0.0345, 0.0315, 1.6, 2.4],
      [0.108, 0.0155, -0.034, 0.028, 1.2, 2.6],
      [0.13, 0.0135, -0.034, 0.0265, 1.2, 2.6],
      [0.149, 0.0125, -0.031, 0.0245, 1.5, 2.5],
      [0.162, 0.008, -0.024, 0.0195, 1.5, 2.3],
      [0.17, -0.001, -0.015, 0.01],
    ],
    jaw: [
      [0.035, -0.03, -0.053, 0.028],
      [0.065, -0.026, -0.0535, 0.0275],
      [0.095, -0.024, -0.0495, 0.0235],
      [0.122, -0.024, -0.0455, 0.02],
      [0.142, -0.025, -0.0415, 0.0165],
      [0.152, -0.029, -0.036, 0.007],
    ],
    nose: { at: 0.171, y: 0.0045, w: 0.0145, h: 0.0125, deep: 0.018 },
    lumps: [
      { c: [0.034, -0.016, 0.036], r: [0.018, 0.026, 0.028] },
      { c: [0.024, 0.0315, 0.07], r: [0.015, 0.011, 0.015], k: 0.008 },
      { c: [0.0385, 0.0185, 0.095], r: [0.013, 0.011, 0.016], cut: true, k: 0.007 },
    ],
    eye: { at: [0.0238, 0.0142, 0.0785], out: [0.46, 0.16, 0.87], r: 0.0108, wide: 0.86, up: 0.5, low: 0.44, tilt: 0.12 },
    fore: [
      [0.04, 0.42, 0.09, 0.008, 0.026, 0.026],
      [0.055, 0.384, 0.102, 0.024, 0.045, 0.045],
      [0.064, 0.328, 0.12, 0.031, 0.049, 0.058],
      [0.064, 0.276, 0.105, 0.028, 0.041, 0.05],
      [0.061, 0.234, 0.088, 0.0225, 0.029, 0.032],
      [0.058, 0.192, 0.093, 0.0192, 0.0215, 0.0225],
      [0.054, 0.135, 0.1, 0.0148, 0.0158, 0.0158],
      [0.053, 0.091, 0.104, 0.0162, 0.0155, 0.0148],
      [0.053, 0.06, 0.107, 0.0142, 0.013, 0.013],
      [0.054, 0.038, 0.116, 0.018, 0.0145, 0.0155],
      [0.054, 0.0235, 0.132, 0.0225, 0.0165, 0.021],
      [0.055, 0.017, 0.15, 0.022, 0.0135, 0.0165],
      [0.055, 0.0125, 0.163, 0.013, 0.008, 0.0115],
    ],
    foreJoints: [
      [0.058, 0.395, 0.098],
      [0.061, 0.234, 0.082],
      [0.053, 0.091, 0.104],
      [0.054, 0.018, 0.133],
    ],
    hind: [
      [0.03, 0.4, -0.165, 0.008, 0.026, 0.026],
      [0.047, 0.372, -0.176, 0.026, 0.056, 0.05],
      [0.059, 0.32, -0.17, 0.032, 0.057, 0.057],
      [0.062, 0.27, -0.161, 0.0285, 0.044, 0.047],
      [0.06, 0.223, -0.177, 0.0225, 0.032, 0.034],
      [0.057, 0.178, -0.209, 0.0175, 0.022, 0.0225],
      [0.055, 0.138, -0.238, 0.0138, 0.0178, 0.0178],
      [0.054, 0.111, -0.253, 0.0145, 0.0168, 0.0195],
      [0.054, 0.075, -0.251, 0.0127, 0.0137, 0.013],
      [0.054, 0.041, -0.244, 0.016, 0.0145, 0.015],
      [0.054, 0.0235, -0.227, 0.0212, 0.016, 0.0205],
      [0.055, 0.0165, -0.209, 0.0208, 0.013, 0.016],
      [0.055, 0.0125, -0.197, 0.013, 0.008, 0.0115],
    ],
    hindJoints: [
      [0.05, 0.38, -0.178],
      [0.062, 0.258, -0.135],
      [0.054, 0.111, -0.251],
      [0.054, 0.018, -0.227],
    ],
    // [y, z, half thickness], from the root back.
    tail: [
      [0.415, -0.215, 0.019],
      [0.4, -0.248, 0.0175],
      [0.368, -0.288, 0.0145],
      [0.32, -0.317, 0.0118],
      [0.27, -0.326, 0.0092],
      [0.23, -0.32, 0.006],
      [0.21, -0.312, 0.002],
    ],
    tailJoints: [1, 3, 4],
    ears: (r) => {
      // Pricked, half pricked, or tipped over.
      const v = r()
      return { base: [0.032, 0.034, 0.012], up: [0.42, 0.9, -0.12], face: [0.5, 0, 0.86], long: 0.072, wide: 0.0225, cup: 0.012, fold: v < 0.3 ? [1, 1, 0] : v < 0.75 ? [0.42, 0.28, 2.1] : [0.1, 0.4, 2.4] }
    },
    curl: (r) => pick(r, [[0.75, 0.75, 0.7], [0.75, 0.75, 0.7], [0.3, 0.35, 0.4], [0, 0.1, 0.2]]),
    gait: { stride: 0.56, down: 0.016, slide: 0.2, reach: 0.17, lift: [0.05, 0.045], set: [-0.03, 0.03], push: [0.55, 0.6], land: 0.14, fold: [0.8, 0.65], stand: 0.018, trot: [1.1, 1.9], run: [2.5, 3.3, 0.13, 0.04], carry: 0.1, bow: 1.72, nod: -0.95, stoop: 0.05, tip: 0.16, pant: 0.2, sit: { drop: 0.148, on: 0.022, tip: -0.82, slide: 0.075, foot: 0.225, heel: -1.265, neck: 0.55, head: 0.2, tail: 0.85 } },
  },
  mastiff: {
    size: [1.32, 1.48],
    trunk: [
      [-0.283, 0.42, 0.385, 0.03],
      [-0.266, 0.455, 0.335, 0.062],
      [-0.22, 0.483, 0.303, 0.08],
      [-0.15, 0.491, 0.285, 0.084],
      [-0.08, 0.49, 0.262, 0.093, 0.05],
      [0, 0.488, 0.232, 0.106, 0.08],
      [0.065, 0.491, 0.212, 0.112, 0.1],
      [0.12, 0.501, 0.205, 0.105, 0.1],
      [0.162, 0.483, 0.238, 0.091, 0.06],
      [0.198, 0.436, 0.286, 0.07],
      [0.222, 0.392, 0.332, 0.036],
    ],
    neck: [
      [0.418, 0.1, 0.075, 0.078, 0.115],
      [0.47, 0.155, 0.071, 0.066, 0.092],
      [0.513, 0.195, 0.065, 0.058, 0.08],
      [0.545, 0.222, 0.061, 0.05, 0.07],
      [0.565, 0.238, 0.053, 0.042, 0.056],
    ],
    head: [0.553, 0.225],
    tilt: 0.2,
    skull: [
      [-0.035, 0.03, -0.035, 0.036],
      [-0.012, 0.052, -0.058, 0.06],
      [0.018, 0.06, -0.064, 0.0695],
      [0.048, 0.061, -0.062, 0.0705, 1.2, 2.4],
      [0.072, 0.057, -0.058, 0.064, 1.6, 2.5],
      [0.088, 0.044, -0.057, 0.054, 1.8, 2.5],
      [0.099, 0.028, -0.057, 0.0475, 1.6, 2.6],
      [0.114, 0.022, -0.059, 0.0455, 1.2, 2.9, -0.06],
      [0.133, 0.0205, -0.061, 0.0455, 1.2, 2.9, -0.06],
      [0.15, 0.0195, -0.057, 0.0425, 1.5, 2.8],
      [0.162, 0.014, -0.045, 0.034, 1.5, 2.5],
      [0.17, 0, -0.028, 0.018],
    ],
    jaw: [
      [0.03, -0.042, -0.07, 0.044],
      [0.07, -0.04, -0.073, 0.042],
      [0.1, -0.04, -0.071, 0.038],
      [0.13, -0.041, -0.068, 0.034],
      [0.15, -0.042, -0.062, 0.028],
      [0.162, -0.046, -0.054, 0.012],
    ],
    nose: { at: 0.171, y: 0.0075, w: 0.0205, h: 0.0165, deep: 0.022 },
    lumps: [
      { c: [0.049, -0.02, 0.034], r: [0.027, 0.036, 0.034] },
      { c: [0.03, 0.045, 0.079], r: [0.021, 0.012, 0.014], k: 0.009 },
      { c: [0.048, 0.025, 0.105], r: [0.015, 0.013, 0.017], cut: true, k: 0.008 },
      { c: [0, 0.066, 0.068], r: [0.005, 0.01, 0.034], cut: true, k: 0.008 },
      { c: [0.012, 0.052, 0.088], r: [0.004, 0.012, 0.006], k: 0.006, fine: true },
    ],
    // The loose skin of the throat.
    throat: [{ c: [0, 0.452, 0.243], r: [0.014, 0.055, 0.03], k: 0.02 }],
    eye: { at: [0.033, 0.0215, 0.0855], out: [0.36, 0.1, 0.93], r: 0.0115, wide: 0.8, up: 0.42, low: 0.5, tilt: 0.02 },
    fore: [
      [0.055, 0.465, 0.1, 0.01, 0.03, 0.03],
      [0.078, 0.425, 0.112, 0.032, 0.055, 0.055],
      [0.089, 0.362, 0.13, 0.04, 0.06, 0.068],
      [0.089, 0.305, 0.115, 0.037, 0.052, 0.06],
      [0.085, 0.255, 0.098, 0.03, 0.038, 0.04],
      [0.081, 0.208, 0.103, 0.0262, 0.0285, 0.03],
      [0.076, 0.145, 0.11, 0.0212, 0.0225, 0.0225],
      [0.074, 0.1, 0.114, 0.0228, 0.0215, 0.021],
      [0.074, 0.066, 0.117, 0.0202, 0.019, 0.019],
      [0.075, 0.042, 0.126, 0.025, 0.02, 0.0215],
      [0.075, 0.027, 0.144, 0.03, 0.022, 0.0255],
      [0.076, 0.0195, 0.165, 0.029, 0.018, 0.019],
      [0.076, 0.0145, 0.181, 0.018, 0.011, 0.0135],
    ],
    foreJoints: [
      [0.08, 0.435, 0.108],
      [0.085, 0.255, 0.09],
      [0.074, 0.1, 0.114],
      [0.075, 0.021, 0.145],
    ],
    hind: [
      [0.04, 0.445, -0.185, 0.01, 0.03, 0.03],
      [0.062, 0.412, -0.198, 0.036, 0.066, 0.056],
      [0.077, 0.355, -0.19, 0.043, 0.068, 0.066],
      [0.08, 0.3, -0.18, 0.038, 0.053, 0.056],
      [0.078, 0.248, -0.197, 0.03, 0.04, 0.042],
      [0.074, 0.198, -0.232, 0.0235, 0.028, 0.0285],
      [0.071, 0.152, -0.264, 0.019, 0.0235, 0.023],
      [0.07, 0.122, -0.28, 0.0195, 0.022, 0.025],
      [0.07, 0.082, -0.278, 0.0175, 0.0185, 0.018],
      [0.07, 0.047, -0.27, 0.022, 0.0195, 0.021],
      [0.07, 0.027, -0.25, 0.0275, 0.021, 0.025],
      [0.071, 0.019, -0.229, 0.0265, 0.017, 0.0185],
      [0.071, 0.0145, -0.214, 0.017, 0.011, 0.0135],
    ],
    hindJoints: [
      [0.066, 0.42, -0.198],
      [0.08, 0.288, -0.152],
      [0.07, 0.122, -0.279],
      [0.07, 0.021, -0.25],
    ],
    tail: [
      [0.447, -0.228, 0.025],
      [0.434, -0.27, 0.0245],
      [0.39, -0.312, 0.02],
      [0.32, -0.333, 0.0155],
      [0.25, -0.34, 0.0115],
      [0.19, -0.336, 0.0075],
      [0.165, -0.33, 0.003],
    ],
    tailJoints: [1, 3, 4],
    ears: () => ({ base: [0.05, 0.047, 0.012], up: [0.85, 0.42, -0.05], face: [0.4, -0.85, 0.35], long: 0.082, wide: 0.029, cup: 0.004, fold: [0.02, 0.34, 1.75], shape: (v) => (0.95 + 0.25 * v) * (1 - v ** 2.6) ** 0.75 }),
    curl: () => [0.05, 0.12, 0.2],
    gait: { stride: 0.58, down: 0.014, slide: 0.2, reach: 0.17, lift: [0.045, 0.04], set: [-0.03, 0.03], push: [0.5, 0.55], land: 0.12, fold: [0.7, 0.55], stand: 0.02, trot: [1, 1.8], run: [2.6, 3.4, 0.1, 0.035], carry: 0.14, bow: 1.62, nod: -0.75, stoop: 0.06, tip: 0.2, pant: 0.18 },
  },
  spaniel: {
    size: [0.8, 0.92],
    trunk: [
      [-0.243, 0.385, 0.345, 0.022],
      [-0.226, 0.41, 0.296, 0.05],
      [-0.185, 0.43, 0.262, 0.066],
      [-0.13, 0.437, 0.25, 0.07],
      [-0.07, 0.438, 0.232, 0.077, 0.03],
      [0, 0.437, 0.208, 0.087, 0.06],
      [0.055, 0.438, 0.192, 0.091, 0.08],
      [0.1, 0.445, 0.186, 0.085, 0.08],
      [0.137, 0.43, 0.212, 0.074, 0.06],
      [0.168, 0.392, 0.25, 0.056],
      [0.189, 0.35, 0.292, 0.029],
    ],
    neck: [
      [0.373, 0.083, 0.06, 0.062, 0.094],
      [0.418, 0.128, 0.056, 0.055, 0.073],
      [0.458, 0.162, 0.051, 0.049, 0.061],
      [0.49, 0.187, 0.047, 0.043, 0.053],
      [0.511, 0.202, 0.041, 0.035, 0.043],
    ],
    head: [0.501, 0.193],
    tilt: 0.24,
    skull: [
      [-0.03, 0.024, -0.028, 0.026],
      [-0.012, 0.042, -0.043, 0.041],
      [0.012, 0.052, -0.049, 0.047],
      [0.038, 0.0545, -0.047, 0.048, 1.2],
      [0.06, 0.0505, -0.041, 0.0445, 1.6],
      [0.076, 0.039, -0.038, 0.038, 1.8, 2.3],
      [0.088, 0.0235, -0.037, 0.0315, 1.6, 2.4],
      [0.104, 0.0155, -0.038, 0.029, 1.2, 2.7],
      [0.126, 0.014, -0.039, 0.0285, 1.2, 2.7],
      [0.146, 0.013, -0.036, 0.0265, 1.5, 2.6],
      [0.158, 0.0085, -0.028, 0.0215, 1.5, 2.4],
      [0.166, 0, -0.017, 0.011],
    ],
    jaw: [
      [0.033, -0.031, -0.053, 0.028],
      [0.063, -0.029, -0.0545, 0.0275],
      [0.093, -0.028, -0.052, 0.024],
      [0.12, -0.028, -0.049, 0.021],
      [0.14, -0.029, -0.045, 0.0175],
      [0.15, -0.032, -0.039, 0.007],
    ],
    nose: { at: 0.167, y: 0.005, w: 0.015, h: 0.0128, deep: 0.018 },
    lumps: [
      { c: [0.033, -0.016, 0.034], r: [0.017, 0.026, 0.027] },
      { c: [0.024, 0.034, 0.068], r: [0.015, 0.011, 0.014], k: 0.009 },
      { c: [0.0385, 0.018, 0.093], r: [0.013, 0.012, 0.015], cut: true, k: 0.007 },
    ],
    eye: { at: [0.0238, 0.0145, 0.0752], out: [0.42, 0.13, 0.9], r: 0.0118, wide: 0.86, up: 0.56, low: 0.52, tilt: -0.02 },
    low: 0.86,
    top: 0.41,
    stout: 1.06,
    tail: [
      [0.412, -0.205, 0.018],
      [0.4, -0.236, 0.016],
      [0.376, -0.275, 0.013],
      [0.345, -0.31, 0.0105],
      [0.318, -0.34, 0.008],
      [0.3, -0.366, 0.0055],
      [0.292, -0.385, 0.002],
    ],
    tailJoints: [1, 3, 4],
    ears: () => ({ base: [0.04, 0.012, 0.01], up: [0.9, 0.12, -0.1], face: [0.1, -0.95, 0.12], long: 0.145, wide: 0.036, cup: -0.006, fold: [-0.08, 0.2, 1.72], wave: 0.0035, nu: 5, nv: 9, shape: (v) => (0.5 + 1.1 * v ** 0.7) * (1 - v ** 5) ** 0.6 * (1 - 0.12 * v) }),
    curl: () => [0.25, 0.2, 0.1],
    feathered: true,
    gait: { stride: 0.5, down: 0.014, slide: 0.2, reach: 0.15, lift: [0.042, 0.038], set: [-0.03, 0.03], push: [0.55, 0.6], land: 0.14, fold: [0.8, 0.6], stand: 0.014, trot: [1, 1.7], run: [2.3, 3, 0.13, 0.035], carry: 0.1, bow: 1.6, nod: -0.8, stoop: 0.04, tip: 0.16, pant: 0.2 },
  },
  hound: {
    size: [1.15, 1.26],
    trunk: [
      [-0.284, 0.452, 0.42, 0.018],
      [-0.267, 0.482, 0.382, 0.042],
      [-0.225, 0.519, 0.372, 0.055],
      [-0.16, 0.548, 0.396, 0.052],
      [-0.09, 0.556, 0.4, 0.052],
      [-0.02, 0.549, 0.36, 0.058, 0.06],
      [0.045, 0.541, 0.31, 0.064, 0.14],
      [0.1, 0.546, 0.282, 0.062, 0.18],
      [0.143, 0.531, 0.296, 0.056, 0.14],
      [0.178, 0.482, 0.338, 0.045],
      [0.203, 0.432, 0.38, 0.022],
    ],
    neck: [
      [0.462, 0.108, 0.046, 0.055, 0.084],
      [0.53, 0.158, 0.039, 0.042, 0.06],
      [0.59, 0.193, 0.035, 0.036, 0.044],
      [0.636, 0.219, 0.034, 0.033, 0.039],
      [0.66, 0.237, 0.031, 0.028, 0.032],
    ],
    head: [0.653, 0.225],
    tilt: 0.3,
    skull: [
      [-0.03, 0.018, -0.022, 0.022],
      [-0.01, 0.031, -0.034, 0.034],
      [0.015, 0.037, -0.038, 0.0385],
      [0.045, 0.0365, -0.036, 0.0375, 1.2],
      [0.07, 0.031, -0.032, 0.033, 1.5],
      [0.09, 0.0235, -0.03, 0.0275, 1.5, 2.3],
      [0.112, 0.018, -0.029, 0.023, 1.2, 2.4],
      [0.142, 0.0145, -0.028, 0.02, 1, 2.5],
      [0.172, 0.012, -0.026, 0.018, 1, 2.5],
      [0.193, 0.0095, -0.022, 0.0158, 1.3, 2.4],
      [0.205, 0.0045, -0.016, 0.0122, 1.3],
      [0.212, -0.002, -0.01, 0.006],
    ],
    jaw: [
      [0.035, -0.024, -0.042, 0.022],
      [0.075, -0.021, -0.043, 0.0205],
      [0.115, -0.02, -0.04, 0.0165],
      [0.155, -0.02, -0.0365, 0.014],
      [0.183, -0.02, -0.032, 0.0115],
      [0.195, -0.022, -0.027, 0.005],
    ],
    nose: { at: 0.212, y: 0.0025, w: 0.0118, h: 0.0105, deep: 0.016 },
    lumps: [
      { c: [0.027, -0.012, 0.036], r: [0.015, 0.023, 0.027] },
      { c: [0.02, 0.023, 0.072], r: [0.012, 0.009, 0.014], k: 0.007 },
      { c: [0.0335, 0.0125, 0.095], r: [0.011, 0.009, 0.015], cut: true, k: 0.007 },
    ],
    eye: { at: [0.0198, 0.0108, 0.0775], out: [0.56, 0.18, 0.8], r: 0.0099, wide: 0.86, up: 0.46, low: 0.4, tilt: 0.16 },
    fore: [
      [0.032, 0.51, 0.085, 0.008, 0.024, 0.024],
      [0.046, 0.468, 0.1, 0.019, 0.045, 0.045],
      [0.052, 0.4, 0.125, 0.025, 0.046, 0.06],
      [0.052, 0.345, 0.112, 0.0225, 0.036, 0.05],
      [0.049, 0.3, 0.092, 0.0175, 0.024, 0.028],
      [0.047, 0.25, 0.097, 0.015, 0.018, 0.0195],
      [0.045, 0.175, 0.105, 0.0115, 0.0127, 0.013],
      [0.044, 0.118, 0.109, 0.0132, 0.0135, 0.0125],
      [0.044, 0.08, 0.112, 0.0112, 0.0108, 0.0108],
      [0.045, 0.046, 0.12, 0.0145, 0.012, 0.013],
      [0.045, 0.025, 0.138, 0.0175, 0.0145, 0.019],
      [0.046, 0.0165, 0.158, 0.0165, 0.012, 0.0145],
      [0.046, 0.0115, 0.172, 0.0105, 0.007, 0.01],
    ],
    foreJoints: [
      [0.048, 0.48, 0.098],
      [0.049, 0.3, 0.085],
      [0.044, 0.118, 0.109],
      [0.045, 0.018, 0.139],
    ],
    hind: [
      [0.028, 0.49, -0.185, 0.008, 0.026, 0.026],
      [0.042, 0.455, -0.2, 0.026, 0.062, 0.054],
      [0.052, 0.395, -0.19, 0.031, 0.064, 0.062],
      [0.055, 0.335, -0.172, 0.027, 0.046, 0.052],
      [0.053, 0.28, -0.19, 0.021, 0.032, 0.035],
      [0.05, 0.22, -0.232, 0.015, 0.0205, 0.0205],
      [0.047, 0.16, -0.278, 0.0112, 0.015, 0.015],
      [0.046, 0.122, -0.302, 0.0122, 0.0145, 0.018],
      [0.046, 0.082, -0.3, 0.0104, 0.0115, 0.011],
      [0.046, 0.046, -0.293, 0.013, 0.012, 0.013],
      [0.046, 0.025, -0.274, 0.0168, 0.014, 0.018],
      [0.047, 0.0165, -0.254, 0.016, 0.0115, 0.0145],
      [0.047, 0.0115, -0.241, 0.0105, 0.007, 0.01],
    ],
    hindJoints: [
      [0.045, 0.468, -0.198],
      [0.055, 0.325, -0.145],
      [0.046, 0.122, -0.3],
      [0.046, 0.018, -0.275],
    ],
    tail: [
      [0.478, -0.243, 0.0165],
      [0.455, -0.281, 0.014],
      [0.39, -0.322, 0.0108],
      [0.3, -0.342, 0.0082],
      [0.21, -0.353, 0.006],
      [0.155, -0.372, 0.0042],
      [0.137, -0.398, 0.0018],
    ],
    tailJoints: [1, 3, 4],
    ears: () => ({ base: [0.026, 0.026, 0.004], up: [0.45, 0.3, -0.84], face: [0.78, 0.2, 0.5], long: 0.052, wide: 0.0135, cup: 0.007, fold: [0.45, 0.3, 0.9] }),
    curl: () => [0, 0.05, 0.12],
    gait: { stride: 0.68, down: 0.02, slide: 0.2, reach: 0.21, lift: [0.055, 0.05], set: [-0.03, 0.03], push: [0.5, 0.6], land: 0.14, fold: [0.8, 0.7], stand: 0.02, trot: [1.1, 1.9], run: [2.7, 3.5, 0.15, 0.05], carry: 0.12, bow: 1.72, nod: -0.9, stoop: 0.06, tip: 0.18, pant: 0.15 },
  },
}

// The spaniel stands on a cur's legs, shorter and stouter.
{
  const o = breeds.spaniel,
    cur = breeds.cur
  for (const [k, at] of [
    ['fore', 4],
    ['hind', 4],
  ]) {
    const mid = cur[k][at][1],
      top = cur[k][0][1],
      peak = k === 'fore' ? o.top : o.top - 0.018
    const y = (v) => (v < mid ? v * o.low : mid * o.low + ((v - mid) * (peak - mid * o.low)) / (top - mid))
    const z = (v) => v + (k === 'fore' ? -0.008 : 0.012)
    o[k] = cur[k].map(([a, b, c, w, f, g]) => [a, b > 0.03 ? y(b) : b, z(c), w * o.stout, f * o.stout, g * (b > 0.03 ? o.stout : 1)])
    o[k + 'Joints'] = cur[k + 'Joints'].map(([a, b, c]) => [a, b > 0.03 ? y(b) : b, z(c)])
  }
}

// Where the teeth hold a thing, from the head's own place: near the front of
// the lower jaw.
const mouthAt = (F, jaw) => {
  const [s, y] = jaw[jaw.length - 3]
  return F.turn(0, y - 0.004, s)
}
// A lump given in the head's frame, put into the model's.
const onHead = (F, b) => ({ ...b, c: F.place(...b.c), rot: [-Math.asin(F.dir[0]), 0, 0] })

// How template() in body.js asks a kind for its body.
const whole = (steps) =>
  function* (def, coarse) {
    return { body: yield* steps(coarse) }
  }

// The tubes of an animal on its feet. `K` gives the blends where the trunk,
// neck, tail and legs meet the rest, and how far a part may be sunk in another.
function standing(o, F, head, K) {
  const legs = legsOf(o)
  const bone = (list) => (i) => list[min(i, list.length - 1)]
  const onNeck = bone([{ trunk: 0.75, neck: 0.25 }, { neck: 0.85, trunk: 0.15 }, 'neck', { neck: 0.75, head: 0.25 }, { neck: 0.3, head: 0.7 }]),
    onTail = bone([{ trunk: 0.6, tail: 0.4 }, 'tail', { tail: 0.7, tail1: 0.3 }, 'tail1', { tail1: 0.4, tail2: 0.6 }, 'tail2'])
  // The front of the chest gives a little when the neck goes down.
  const breast = o.trunk.at(-3)[0],
    prow = (z) => (z > breast ? { trunk: 0.6, neck: 0.4 } : z === breast ? { trunk: 0.85, neck: 0.15 } : 'trunk')
  const tubes = [
    { name: 'trunk', tag: 'body', dir: [0, 1], lie: -1, k: K.k[0], whole: K.whole, rings: 24, sides: 20, stations: barrel(o.trunk, prow) },
    { name: 'neck', tag: 'neck', lie: -1, k: K.k[1], rings: 11, sides: 16, stations: o.neck.map(([y, z, w, a, c], i) => ({ p: [0, y, z], w, a, c, b: onNeck(i) })) },
    ...head,
    { name: 'tail', tag: 'tail', k: K.k[2], rings: 14, sides: 7, least: [6, 5], stations: o.tail.map(([y, z, r], i) => ({ p: [0, y, z], w: r, a: r, b: onTail(i) })) },
  ]
  for (const [name, tag] of [
    ['LF', 'fore'],
    ['LH', 'hind'],
  ]) {
    const t = { name, tag, limb: true, whole: K.whole && tag === 'fore', k: K.k[3], sink: K.sink, floor: K.floor, rings: K.legs?.[0] || 26, sides: K.legs?.[1] || 11, least: K.least || [12, 6], thrift: 0.62, stations: legs[tag] }
    tubes.push(t, mirrored(t))
  }
  return tubes
}
const dogMesh = (o, F) => ({
  tubes: standing(
    o,
    F,
    [
      { name: 'head', tag: 'head', dir: F.dir, lie: -1, k: 0.016, rings: 24, sides: 18, least: [11, 10], thrift: 0.6, stations: face(F, o.skull, 'head') },
      // The lower jaw lies inside the lips, so its top edge makes the mouth.
      { name: 'jaw', tag: 'jaw', group: 'jaw', dir: F.dir, lie: -1, rings: 9, sides: 10, least: [5, 6], stations: face(F, o.jaw, 'jaw') },
      noseTube(F, o.nose),
    ],
    { k: [0.022, 0.03, 0.012, 0.02], sink: 0.012, floor: 0.0012, whole: !!o.gait.sit },
  ),
  lumps: [...bothSides(o.lumps.map((b) => onHead(F, b))), ...(o.throat || [])],
})
// The pad of the nose, a part by itself.
const noseTube = (F, { at, y, w, h, deep }) => ({
  name: 'nose',
  tag: 'nose',
  group: 'nose',
  dir: F.dir,
  rings: 6,
  sides: 9,
  least: [4, 7],
  stations: face(
    F,
    [
      [at - deep, y + h * 0.7, y - h * 0.4, w * 0.6],
      [at - deep * 0.55, y + h, y - h * 0.8, w * 0.98, 1, 2.4, 0.15],
      [at - deep * 0.12, y + h * 0.92, y - h, w, 1.5, 2.5, 0.2],
      [at + deep * 0.08, y + h * 0.5, y - h * 0.75, w * 0.68, 1.5, 2.3, 0.15],
      [at + deep * 0.12, y + h * 0.1, y - h * 0.2, w * 0.2],
    ],
    'head',
  ),
})

export function dogShape(kind) {
  const o = breeds[kind]
  const F = headFrame([0, ...o.head], o.tilt)
  const b = {
    trunk: [null, 0, 0.4, 0],
    neck: ['trunk', 0, o.neck[0][0], o.neck[0][1] + 0.01],
    head: ['neck', 0, ...o.head],
    jaw: ['head', ...F.place(0, -0.03, 0.045)],
    earL: ['head', ...F.place(0.03, 0.036, 0.01)],
    earR: ['head', ...F.place(-0.03, 0.036, 0.01)],
  }
  const T0 = o.tailJoints.map((i) => o.tail[i])
  b.tail = ['trunk', 0, T0[0][0], T0[0][1]]
  b.tail1 = ['tail', 0, T0[1][0], T0[1][1]]
  b.tail2 = ['tail1', 0, T0[2][0], T0[2][1]]
  pawBones(b, o.foreJoints, o.hindJoints)
  return { bones: b, o, F, mesh: whole((coarse) => sculpted(dogMesh(o, F), coarse)), gait: { leg: o.foreJoints[0][1], ...o.gait } }
}

// Coats. `base` the ground colour, `under` the belly and the inside of the
// legs, `back` along the spine; `second` with where it goes: `patch` how much
// of the dog it covers, `ticks` flecks of it, `points` a black dog's tan,
// `brindle` streaks. `mask` darkens the face, `ears` sets their colour,
// `white` marks the chest and toes.
const dogCoats = {
  cur: [
    { base: 0xc9bfac, under: 0xd2cabb, back: 0xb9ac95, second: 0x4b3425, patch: 0.1, ears: 0x43301f },
    { base: 0x1d1917, under: 0x241e1a, back: 0x171412, second: 0x6e5239, points: true, ears: 0x1a1614 },
    { base: 0x8b7254, under: 0xab9678, back: 0x6d573e, ears: 0x57422f },
    { base: 0xc6bfb0, under: 0xcfc8ba, back: 0xbab09f, second: 0x211d1b, patch: 0.14, ticks: 0.5, ears: 0x1e1a18 },
    { base: 0x7b6347, under: 0x92795a, back: 0x645039, second: 0x2a2019, brindle: 0.6, white: true, ears: 0x3a2c20 },
    { base: 0x6b6052, under: 0x8a7f70, back: 0x453d35, ears: 0x3d352d, rough: true },
  ],
  mastiff: [
    { base: 0x94795c, under: 0xa99377, back: 0x7a6147, mask: 0x1c1613, ears: 0x231b16 },
    { base: 0x79614a, under: 0x8c745a, back: 0x5f4b38, second: 0x241b15, brindle: 0.68, mask: 0x1a1411, ears: 0x1f1814 },
    { base: 0x87694b, under: 0xa28868, back: 0x6b523a, mask: 0x1c1613, ears: 0x231b16, white: true },
  ],
  spaniel: [
    { base: 0xcfc6b5, under: 0xd6cfc1, back: 0xc2b7a3, second: 0x4c3225, patch: 0.12, ticks: 0.42, ears: 0x452d21, face: true },
    { base: 0xccc5b7, under: 0xd4cec2, back: 0xbfb6a7, second: 0x1f1b1a, patch: 0.12, ticks: 0.5, ears: 0x1d1918, face: true },
    { base: 0x4f392c, under: 0x634c3b, back: 0x402d23, ears: 0x3d2b22 },
  ],
  hound: [
    { base: 0xbcae98, under: 0xcdc3b1, back: 0xa89881, ears: 0x8d7c66 },
    { base: 0x5d5852, under: 0x79736b, back: 0x47433f, ears: 0x3e3a36 },
    { base: 0x1f1b19, under: 0x2b2521, back: 0x181513, ears: 0x181513, white: true },
    { base: 0x93795b, under: 0xb39c7e, back: 0x7a6247, ears: 0x64503b, mask: 0x3a2d23 },
  ],
}

// `coat` overrides parts of the coat the seed gives: see dogCoats.
export function dog(rig, parent, seed, kind = null, coarse = 1) {
  return finishBuild(dogSteps(rig, parent, seed, kind, coarse))
}

export function* dogSteps(rig, parent, seed, kind = null, coarse = 1, coat = null) {
  const r = rng(seed * 71 + 13)
  const asked = kind
  r()
  kind ??= r() < 0.6 ? 'cur' : r() < 0.55 ? 'mastiff' : r() < 0.6 ? 'spaniel' : 'hound'
  const near = coarse === 0
  const t = yield* template('dog-' + kind, () => dogShape(kind), near ? 0.65 : coarse)
  const { o, F } = t
  const light = coarse > 1.5
  const c = { ...pick(r, dogCoats[kind]), ...coat }
  const size = o.size[0] + r() * (o.size[1] - o.size[0])
  yield
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(size)
  const off = r() * 20
  const fur = c.rough || o.feathered ? 'fur' : 'hair'
  const base = rgb(c.base),
    under = rgb(c.under),
    back = rgb(c.back),
    dust = rgb(0x6b5d4a),
    lip = rgb(0x17110f),
    chalk = rgb(0xc9c1b1)
  const second = c.second === undefined ? null : rgb(c.second)
  const elbow = o.foreJoints[1][1],
    wrist = o.foreJoints[2][1]
  const col = new T.Color(),
    mask = c.mask && rgb(c.mask),
    earC = rgb(c.ears)
  const ground = (p) => {
    col.copy(base)
    const leg = p.tag === 'fore' || p.tag === 'hind',
      head = p.tag === 'head' || p.tag === 'jaw'
    col.lerp(back, smooth(0.2, 0.95, p.ny) * (head ? 0.5 : smooth(elbow, elbow * 1.5, p.y)))
    col.lerp(under, 0.85 * smooth(0.1, 0.75, -p.ny))
    if (leg) col.lerp(under, 0.6 * smooth(0.3, 0.9, -p.nx * sign(p.x)) * smooth(elbow * 1.3, elbow, p.y))
    if (head) {
      const [x, y, s] = F.find(p.x, p.y, p.z)
      // Paler cheeks and throat, a darker bridge; or the mask, which fades
      // out below and behind the eyes.
      if (mask) col.lerp(mask, 0.95 * smooth(0.048, 0.106, s + 0.35 * (0.01 - y)))
      else if (!c.points && !c.patch) {
        col.lerp(under, 0.5 * smooth(0, -0.03, y))
        col.lerp(back, 0.45 * smooth(0.06, 0.12, s) * smooth(0.012, 0, abs(x)))
      }
    }
    if (c.white) {
      const chest = (p.tag === 'body' || p.tag === 'neck') && p.nz > 0 ? smooth(0.035, 0.015, abs(p.x)) * smooth(0.3, 0.7, p.nz) * smooth(o.trunk[8][1] * 0.93, o.trunk[8][1] * 0.85, p.y) : 0
      col.lerp(chalk, max(chest, leg ? smooth(0.036, 0.022, p.y) : 0))
    }
    // Street dirt on the feet.
    return col.lerp(dust, 0.3 * (1 - smooth(0.015, elbow * 0.7, p.y)))
  }
  const patch = !second
    ? null
    : c.points
      ? points
      : c.patch !== undefined
        ? (p) => {
            // Large patches, few on the legs; a spaniel's face is parted by a blaze.
            const legs = 5 * (1 - smooth(elbow * 0.6, elbow * 1.15, p.y))
            const spot = 9 * (wave(p.x * 0.8 + off, p.y * 0.9, p.z * 0.75 + off * 0.3, 11) - 0.45 + c.patch) - legs
            if (!c.face || p.tag === 'fore' || p.tag === 'hind' || p.tag === 'tail') return spot
            const [x, y, s] = F.find(p.x, p.y, p.z)
            const half = min(100 * (abs(x) - 0.006 - 0.12 * max(0, s - 0.05)), 100 * (0.1 - s))
            return spot + (half - spot) * smooth(-0.035, 0, s) * smooth(-0.075, -0.055, y)
          }
        : null
  function points(p) {
    // Tan on the feet and lower legs, chest, sides of the muzzle and brows.
    if (p.tag === 'fore' || p.tag === 'hind') return 60 * (wrist * 1.25 - p.y) - 1.5 * p.nx * sign(p.x)
    if (p.tag === 'jaw') return 2
    if (p.tag === 'head') {
      const [x, y, s] = F.find(p.x, p.y, p.z)
      const muzzle = 90 * min(s - 0.078, 0.003 - y, 0.03)
      const brow = 100 * (0.0065 - hypot(abs(x) - 0.019, (s - 0.078) * 0.9, (y - 0.038) * 0.5))
      return max(muzzle, brow, 90 * min(-0.024 - y, s - 0.01, 0.03))
    }
    if (p.tag === 'body' && p.z > 0.12) return 100 * (0.018 - abs(abs(p.x) - 0.026) - abs(p.y - o.trunk[9][2] * 1.18) * 0.7)
    return -3
  }
  // Brindling follows the ribs and goes round the legs.
  function brindle(p) {
    const q = atan2(p.z, p.y - o.trunk[5][2] * 0.6)
    const head = p.tag === 'head' || p.tag === 'jaw'
    const white = c.white && p.nz > 0 && !head ? smooth(0.055, 0.03, abs(p.x)) * smooth(0.2, 0.5, p.nz) : 0
    const much = (1 - white) * c.brindle * (0.75 + 0.5 * wave(p.x + off, p.y, p.z, 9)) * (head ? 0.7 : 1) * smooth(0.95, 0.4, -p.ny) * smooth(0.02, 0.06, p.y)
    return [(head ? p.z * 70 + abs(p.x) * 40 : q * 34) + 1.1 * wave(p.x, p.y, p.z + off, 26), much]
  }
  dress(rig, t, named, {
    base: (p) => {
      if (p.tag === 'nose') return col.set(0x1a1513)
      ground(p)
      if (p.tag === 'jaw' || p.tag === 'head') {
        const [, y, s] = F.find(p.x, p.y, p.z)
        // Dark lips where the two meet.
        const row = p.tag === 'jaw' ? smooth(0.2, 0.7, p.ny) : smooth(-0.35, -0.75, p.ny) * smooth(0.06, 0.09, s) * smooth(-0.022, -0.028, y)
        col.lerp(lip, 0.9 * row)
      }
      return col
    },
    second,
    patch,
    stripe: c.brindle ? brindle : null,
    mottle: c.ticks ? (p) => c.ticks * smooth(-0.9, 0.2, p.ny) : c.brindle ? 0.95 : 0,
    cover: () => fur,
  })
  yield
  // What colour the coat is at a place, for the parts laid on by themselves.
  const tone = (x, y, z, tag = 'head', nx = 0) => {
    const p = { x, y, z, tag, nx, ny: 0.1, nz: 0 }
    const k = ground(p).clone()
    if (patch && patch(p) > 0) k.copy(second)
    return k
  }
  const set = o.ears(r)
  const lids = []
  for (const s of sides) {
    const E = o.eye
    const lid = tone(...F.place(s * E.at[0] * 1.05, E.at[1] + 0.008, E.at[2]))
    lids.push(eye(rig, named.head, F, s, E, { iris: 0x6a4526, rim: 0x15100e, fur: lid, light, near: near && at }))
    const pink = blend(rgb(0x7d5f52), earC, 0.45)
    ear(rig, named[s > 0 ? 'earL' : 'earR'], F, s, { ...set, fold: [set.fold[0], set.fold[1], set.fold[2] * (0.92 + 0.16 * r())] }, { back: (u, v) => earC.clone().multiplyScalar(1.12 - 0.2 * v), inside: (u, v) => blend(pink, earC, clamp(smooth(0.1, 0.7, abs(2 * u - 1)) * 0.8 + 0.3 * v)), cover: fur, light })
    yield
  }
  noseHoles(rig, named.head, F, o.nose)
  if (!light) mouth(rig, named, F, o)
  if (!light) toes(rig, named, o, tone)
  yield
  if (o.feathered) feathers(rig, named, o, tone, light)
  if (c.rough) whiskers(rig, named, o, tone, light, F)
  const m = finish({ kind: 'dog', breed: kind, root, named, at, size, gait: { ...t.gait } })
  m.curl = o.curl(r)
  // The ring on his collar, in the neck's own frame.
  if (kind === 'mastiff') m.ring = collar(rig, named, o, light, near).map((v, i) => v - at.neck[i])
  m.mouth = mouthAt(F, o.jaw)
  // The tip of the nose, in the head's own frame.
  m.nose = F.turn(0, o.nose.y, o.nose.at)
  if (near) m.lids = lids
  m.again = (rig) => dogSteps(rig, rig.top, seed, asked, 0, coat)
  return pawGait(m)
}

// A fringe of longer hair along a line. `at(u)` gives a point of the skin,
// `hang(u)` how the hair falls from it and how far; the ends are ragged.
// Two leaves a little apart, so that it can be seen from any side.
function fringe(rig, bone, n, at, hang, color, spread = [0.005, 0, 0]) {
  for (const s of sides)
    sheet(
      rig,
      bone,
      n,
      1,
      (u, v) => {
        const p = at(u),
          h = hang(u)
        const k = v * (0.72 + 0.28 * (round(u * n) % 2 ? 1 : 0.35 + 0.4 * abs(sin(u * 23 + s))))
        return [p[0] + h[0] * k + s * spread[0] * (0.4 + v), p[1] + h[1] * k + s * spread[1] * v, p[2] + h[2] * k + s * spread[2] * v]
      },
      (u, v) => color(u).multiplyScalar(0.86 + 0.2 * v),
      { nap: naps.fur, flow: [0, -0.9, -0.4], flip: s > 0 },
    )
}
const along = (rows) => (u) => {
  const f = clamp(u) * (rows.length - 1),
    i = min(rows.length - 2, floor(f)),
    g = f - i
  return rows[i].map((v, k) => v * (1 - g) + rows[i + 1][k] * g)
}
// The spaniel's feathering: chest, belly, the backs of the legs and the tail.
function feathers(rig, named, o, tone, light) {
  const n = light ? 4 : 9
  const T = o.trunk
  const keel = along([3, 4, 5, 6, 7, 8, 9].map((i) => [0, T[i][2] + 0.006, T[i][0] + (i > 7 ? 0.008 : 0)]))
  fringe(rig, named.trunk, light ? 6 : 14, keel, (u) => [0, -0.022 - 0.022 * smooth(0.5, 0.95, u), -0.014], (u) => tone(...keel(u), 'body'), [0.016, 0, 0])
  for (const [s, side] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    // From the elbow down the back of the forearm, and down the thigh.
    const f = o.fore,
      h = o.hind
    const arm = along([4, 5, 6, 7].map((i) => [s * f[i][0], f[i][1], f[i][2] - f[i][5] * 0.8]))
    fringe(rig, named[side + 'Fl'], n, arm, (u) => [0, -0.022, -0.03 * (1 - 0.6 * u)], (u) => tone(...arm(u), 'fore'), [0.007, 0, 0])
    const thigh = along([2, 3, 4, 5].map((i) => [s * h[i][0], h[i][1], h[i][2] - h[i][5] * 0.85]))
    fringe(rig, named[side + 'Hu'], n, thigh, (u) => [0, -0.03, -0.024], (u) => tone(...thigh(u), 'hind'), [0.01, 0, 0])
    const hock = along([7, 8, 9].map((i) => [s * h[i][0], h[i][1], h[i][2] - h[i][5] * 0.8]))
    fringe(rig, named[side + 'Hp'], light ? 2 : 4, hock, () => [0, -0.014, -0.012], (u) => tone(...hock(u), 'hind'), [0.005, 0, 0])
  }
  const tail = o.tail
  for (const [bone, rows] of [
    ['tail', [1, 2, 3]],
    ['tail1', [3, 4, 5, 6]],
  ]) {
    const line = along(rows.map((i) => [0, tail[i][0], tail[i][1]]))
    fringe(rig, named[bone], light ? 3 : 6, line, (u) => [0, -0.05 + (bone === 'tail1' ? 0.022 * u : -0.012 * (u - 1)), -0.012], (u) => tone(...line(u), 'body'), [0.004, 0, 0])
  }
}
// A rough dog's beard, brows and the longer hair of its legs and belly.
function whiskers(rig, named, o, tone, light, F) {
  const n = light ? 3 : 9
  const hair = tone(0, o.trunk[5][1], 0, 'body').multiplyScalar(0.85)
  for (const s of sides) {
    const lip = along([[s * 0.022, -0.026, 0.085], [s * 0.0255, -0.03, 0.115], [s * 0.022, -0.028, 0.145], [s * 0.008, -0.02, 0.166]])
    fringe(rig, named.head, n, (u) => F.place(...lip(u)), () => [s * 0.002, -0.013, -0.004], () => hair.clone(), [0.002, 0, 0.002])
    const brow = along([[s * 0.012, 0.031, 0.082], [s * 0.022, 0.0305, 0.082], [s * 0.032, 0.026, 0.078]])
    fringe(rig, named.head, light ? 2 : 4, (u) => F.place(...brow(u)), () => [s * 0.002, -0.003, 0.009], () => hair.clone(), [0, 0.0015, 0])
    const f = o.fore,
      h = o.hind,
      side = s > 0 ? 'L' : 'R'
    const arm = along([4, 5, 6].map((i) => [s * f[i][0], f[i][1], f[i][2] - f[i][5] * 0.8]))
    fringe(rig, named[side + 'Fl'], n, arm, () => [0, -0.016, -0.013], (u) => tone(...arm(u), 'fore'), [0.006, 0, 0])
    const thigh = along([2, 3, 4, 5].map((i) => [s * h[i][0], h[i][1], h[i][2] - h[i][5] * 0.85]))
    fringe(rig, named[side + 'Hu'], n, thigh, () => [0, -0.022, -0.012], (u) => tone(...thigh(u), 'hind'), [0.009, 0, 0])
  }
  const keel = along([4, 5, 6, 7, 8].map((i) => [0, o.trunk[i][2] + 0.005, o.trunk[i][0]]))
  fringe(rig, named.trunk, light ? 4 : 10, keel, () => [0, -0.018, -0.012], (u) => tone(...keel(u), 'body'), [0.014, 0, 0])
}
// A leather collar with an iron ring.
function collar(rig, named, o, light, near) {
  const row = along(o.neck.map(([y, z, w, a, c]) => [y, z, w, a, c]))
  const mid = 0.52
  const [y, z, w, a, c] = row(mid)
  const [y1, z1] = row(mid + 0.1)
  const l = hypot(y1 - y, z1 - z),
    ty = (y1 - y) / l,
    tz = (z1 - z) / l
  const hide = rgb(0x3b2618),
    edge = rgb(0x22150d)
  const at = (u, v, out) => {
    const S = sin(u * 2 * PI),
      C = cos(u * 2 * PI)
    const h = C > 0 ? a : c
    // It sits lower at the throat.
    const s = (v - 0.5) * 0.034 - 0.012 * (1 - C)
    const k = 1.06 + out - 0.35 * s
    return [w * k * S, y + ty * s + h * k * C * tz, z + tz * s - h * k * C * ty]
  }
  sheet(rig, named.neck, light ? 10 : 20, 3, (u, v) => at(u, v, 0.05 * sin(PI * v)), (u, v) => blend(hide, edge, smooth(0.25, 0.5, abs(v - 0.5))), { nap: [0, 0, 0, 0.35], round: true, flip: true })
  attach(rig, named.neck, (b) => {
    const p = at(0.5, 0.4, 0.07)
    b.kind = part('horn')
    const m = near ? 18 : light ? 5 : 9
    for (let i = 0; i < m; i++) {
      const g = (i / m) * 2 * PI,
        h = ((i + 1) / m) * 2 * PI
      const q = (e) => [p[0] + 0.014 * sin(e), p[1] - 0.013 + 0.014 * cos(e), p[2] + 0.004]
      b.rod(q(g), q(h), 0.0024, 0x4a4744, near ? 8 : light ? 3 : 4)
    }
    b.kind = 0
  })
  const p = at(0.5, 0.4, 0.07)
  return [p[0], p[1] - 0.027, p[2] + 0.004]
}
// The tongue lies in the lower jaw and the long teeth in both. All of it is
// inside the lips until the mouth opens.
function mouth(rig, named, F, o) {
  const jaw = along(o.jaw), n = o.jaw.length
  const back = jaw(0.3), front = jaw((n - 2) / (n - 1)), mid = jaw(0.62)
  attach(rig, named.jaw, (b) => {
    b.kind = part('wet')
    b.oval(...F.place(0, mid[1] + 0.0035, (back[0] + front[0]) / 2), mid[3] * 0.62, 0.0042, (front[0] - back[0]) / 2, 0x9c4a48, [-Math.asin(F.dir[0]), 0, 0])
    for (const s of sides) b.oval(...F.place(s * front[3] * 0.62, front[1] + 0.005, front[0] - 0.002), 0.0021, 0.0085, 0.0025, 0xd8cfb4)
  })
  // The upper ones are no longer than the lower jaw is deep, which hides them.
  const lip = o.skull[o.skull.length - 3], deep = front[1] - front[2]
  attach(rig, named.head, (b) => {
    b.kind = part('wet')
    for (const s of sides) b.oval(...F.place(s * front[3] * 0.6, front[1] - deep * 0.3, min(lip[0] - 0.006, front[0])), deep * 0.1, deep * 0.42, deep * 0.12, 0xd8cfb4)
  })
}
function noseHoles(rig, bone, F, o) {
  attach(rig, bone, (b) => {
    for (const s of sides) b.oval(...F.place(s * o.w * 0.5, o.y - o.h * 0.05, o.at - o.deep * 0.02), o.w * 0.5, o.h * 0.55, o.deep * 0.4, 0x020202, [0, s * 0.5, 0])
  })
}
// Four toes to a foot, each with its claw.
function toes(rig, named, o, tone, claws = 1) {
  for (const [name, row, tag] of [
    ['F', o.fore, 'fore'],
    ['H', o.hind, 'hind'],
  ])
    for (const [s, side] of [
      [1, 'L'],
      [-1, 'R'],
    ])
      attach(rig, named[side + name + 't'], (b) => {
        const [x, y, z, w] = row[11]
        const c = tone(s * x, y, z, tag)
        b.kind = part('hair')
        for (let i = 0; i < 4; i++) {
          const e = i - 1.5
          const tx = s * x + e * w * 0.56,
            tz = z + w * (abs(e) > 1 ? 0.02 : 0.42)
          b.ball(tx, y * 0.92, tz, w * 0.62, w * 0.95, w * 1.15, c, [0.25, e * 0.12, 0], 6)
        }
        b.kind = part('horn')
        // A cat's claws are drawn in.
        for (let i = 0; i < 4 * claws; i++) {
          const e = i - 1.5
          const tx = s * x + e * w * 0.58,
            tz = z + w * (abs(e) > 1 ? 0.5 : 0.9)
          b.rod([tx, y * 0.62, tz], [tx + e * 0.001, y * 0.2, tz + w * 0.28], w * 0.085, 0x1a1512, 3, w * 0.02)
        }
        b.kind = 0
      })
}
// ---- Cats.

// Small short-coated working cats, about 25 cm at the shoulder. A cat has two
// bodies, one sitting up with its tail round its feet and one on its feet;
// both draw their looks from catLook, so the two of one cat match.
const catHead = {
  skull: [
    [-0.02, 0.013, -0.014, 0.016],
    [-0.008, 0.026, -0.024, 0.028],
    [0.01, 0.0335, -0.028, 0.036],
    [0.025, 0.0345, -0.028, 0.0385, 1.2],
    [0.038, 0.0295, -0.0265, 0.0355, 1.6],
    [0.048, 0.02, -0.024, 0.0285, 1.8],
    [0.0555, 0.0105, -0.0205, 0.0205, 1.8],
    [0.062, 0.0045, -0.0175, 0.0145, 1.8],
    [0.067, 0.0005, -0.0135, 0.0095, 1.8],
    [0.0695, -0.003, -0.01, 0.004],
  ],
  jaw: [
    [0.018, -0.02, -0.0305, 0.018],
    [0.036, -0.0165, -0.0295, 0.015],
    [0.048, -0.0155, -0.0272, 0.0112],
    [0.0565, -0.0155, -0.0245, 0.0078],
    [0.061, -0.0175, -0.0215, 0.0035],
  ],
  nose: { at: 0.0702, y: -0.0014, w: 0.005, h: 0.0034, deep: 0.007 },
  lumps: [
    { c: [0.0265, -0.011, 0.024], r: [0.014, 0.016, 0.017], k: 0.007 },
    // Whisker pads, the ridge over the eyes, and the hollows they sit in.
    { c: [0.0092, -0.0108, 0.0625], r: [0.0092, 0.0078, 0.009], k: 0.004 },
    { c: [0.0145, 0.0185, 0.0425], r: [0.0095, 0.006, 0.008], k: 0.006 },
    { c: [0.0215, 0.0065, 0.056], r: [0.0085, 0.0078, 0.0085], cut: true, k: 0.005 },
  ],
  eye: { at: [0.0168, 0.0066, 0.0458], out: [0.4, 0.08, 0.91], r: 0.0092, wide: 0.88, up: 0.48, low: 0.56, tilt: 0.34, lid: 0.06 },
  ear: { base: [0.0228, 0.0195, 0.013], up: [0.46, 0.88, 0.08], face: [0.46, 0, 0.88], long: 0.035, wide: 0.0212, cup: 0.0095, shape: (v) => (1 - v) ** 0.8 * (1 + 0.3 * v) },
}
const stood = {
  tilt: 0.16,
  head: [0.25, 0.132],
  trunk: [
    [-0.161, 0.21, 0.186, 0.012],
    [-0.15, 0.227, 0.165, 0.026],
    [-0.12, 0.243, 0.149, 0.036],
    [-0.08, 0.2465, 0.143, 0.0375],
    [-0.035, 0.243, 0.136, 0.04],
    [0.01, 0.238, 0.131, 0.0415],
    [0.05, 0.236, 0.129, 0.041],
    [0.08, 0.2385, 0.132, 0.037],
    [0.105, 0.226, 0.143, 0.031],
    [0.123, 0.206, 0.16, 0.022],
    [0.133, 0.19, 0.175, 0.01],
  ],
  neck: [
    [0.193, 0.066, 0.032, 0.034, 0.046],
    [0.214, 0.096, 0.03, 0.029, 0.038],
    [0.232, 0.117, 0.028, 0.026, 0.032],
    [0.246, 0.133, 0.027, 0.024, 0.028],
    [0.255, 0.144, 0.024, 0.02, 0.022],
  ],
  fore: [
    [0.019, 0.229, 0.058, 0.006, 0.014, 0.014],
    [0.028, 0.208, 0.064, 0.013, 0.023, 0.022],
    [0.034, 0.174, 0.074, 0.016, 0.022, 0.027],
    [0.033, 0.151, 0.066, 0.0138, 0.018, 0.022],
    [0.031, 0.128, 0.056, 0.0108, 0.0135, 0.0152],
    [0.029, 0.104, 0.058, 0.009, 0.0104, 0.011],
    [0.027, 0.072, 0.062, 0.0074, 0.008, 0.008],
    [0.026, 0.046, 0.064, 0.0077, 0.0076, 0.0073],
    [0.026, 0.03, 0.066, 0.0073, 0.0069, 0.0069],
    [0.026, 0.02, 0.07, 0.009, 0.0073, 0.0079],
    [0.026, 0.0125, 0.078, 0.0116, 0.008, 0.0106],
    [0.026, 0.0095, 0.088, 0.0112, 0.0068, 0.0082],
    [0.026, 0.0068, 0.0945, 0.0068, 0.004, 0.0056],
  ],
  foreJoints: [
    [0.03, 0.208, 0.064],
    [0.031, 0.128, 0.052],
    [0.026, 0.046, 0.064],
    [0.026, 0.0105, 0.079],
  ],
  hind: [
    [0.018, 0.214, -0.106, 0.006, 0.016, 0.016],
    [0.03, 0.196, -0.111, 0.0165, 0.031, 0.028],
    [0.036, 0.165, -0.106, 0.0188, 0.032, 0.0315],
    [0.0375, 0.135, -0.098, 0.0158, 0.0235, 0.0265],
    [0.036, 0.112, -0.108, 0.0122, 0.0165, 0.019],
    [0.034, 0.09, -0.126, 0.0092, 0.0115, 0.0118],
    [0.032, 0.07, -0.143, 0.0074, 0.009, 0.009],
    [0.031, 0.056, -0.152, 0.0077, 0.0086, 0.0106],
    [0.031, 0.038, -0.15, 0.0068, 0.0069, 0.0069],
    [0.031, 0.022, -0.146, 0.0085, 0.0071, 0.0076],
    [0.031, 0.0125, -0.137, 0.0112, 0.0079, 0.0102],
    [0.031, 0.0095, -0.127, 0.0108, 0.0068, 0.0082],
    [0.031, 0.0068, -0.12, 0.0068, 0.004, 0.0056],
  ],
  hindJoints: [
    [0.031, 0.196, -0.111],
    [0.0375, 0.131, -0.084],
    [0.031, 0.056, -0.151],
    [0.031, 0.0105, -0.137],
  ],
  // Carried up behind, bent at the tip.
  tail: [
    [0.219, -0.135, 0.0112],
    [0.224, -0.157, 0.01],
    [0.244, -0.179, 0.0092],
    [0.28, -0.193, 0.0087],
    [0.32, -0.199, 0.0083],
    [0.358, -0.208, 0.0078],
    [0.386, -0.224, 0.0066],
    [0.395, -0.236, 0.0026],
  ],
  tailJoints: [1, 3, 4],
  gait: { stride: 0.33, down: 0.012, slide: 0.32, reach: 0.092, lift: [0.026, 0.024], set: [-0.012, 0.016], push: [0.55, 0.62], land: 0.12, fold: [0.75, 0.6], stand: 0.008, trot: [1.1, 2.2], run: [2.1, 2.9, 0.17, 0.03], carry: 0.16, bow: 1.6, nod: -0.75, stoop: 0.03, tip: 0.16, pant: 0 },
}
// Sitting: the trunk rises from the rump, the fore legs are straight, and the
// thigh is folded with the long hind foot flat under it.
const sat = {
  tilt: 0.1,
  head: [0.253, 0.05],
  // [y, z, half width, back, belly], from the rump up.
  trunk: [
    [0.018, -0.088, 0.03, 0.016, 0.016],
    [0.044, -0.082, 0.047, 0.034, 0.038],
    [0.078, -0.064, 0.0535, 0.046, 0.05],
    [0.113, -0.044, 0.052, 0.049, 0.057],
    [0.147, -0.024, 0.0465, 0.045, 0.057],
    [0.178, -0.004, 0.04, 0.038, 0.052],
    [0.203, 0.013, 0.033, 0.029, 0.042],
    [0.22, 0.026, 0.022, 0.018, 0.024],
  ],
  neck: [
    [0.188, 0.008, 0.034, 0.03, 0.046],
    [0.212, 0.024, 0.031, 0.027, 0.038],
    [0.234, 0.038, 0.0285, 0.025, 0.031],
    [0.249, 0.048, 0.027, 0.023, 0.027],
    [0.258, 0.055, 0.024, 0.02, 0.022],
  ],
  fore: [
    [0.024, 0.19, 0.012, 0.009, 0.022, 0.022],
    [0.033, 0.158, 0.02, 0.016, 0.026, 0.028],
    [0.0315, 0.124, 0.03, 0.0128, 0.0185, 0.021],
    [0.027, 0.095, 0.038, 0.0098, 0.012, 0.0128],
    [0.023, 0.062, 0.046, 0.0079, 0.0084, 0.0086],
    [0.0205, 0.042, 0.049, 0.0081, 0.0079, 0.0079],
    [0.0195, 0.024, 0.053, 0.0084, 0.0076, 0.0079],
    [0.0195, 0.0125, 0.062, 0.0115, 0.0079, 0.0106],
    [0.0195, 0.0095, 0.0715, 0.0111, 0.0068, 0.0082],
    [0.0195, 0.0068, 0.078, 0.0068, 0.004, 0.0056],
  ],
  thigh: [
    [0.03, 0.05, -0.084, 0.012, 0.018, 0.02],
    [0.043, 0.057, -0.068, 0.0245, 0.036, 0.042],
    [0.051, 0.061, -0.044, 0.028, 0.0455, 0.051],
    [0.0535, 0.061, -0.018, 0.0255, 0.044, 0.05],
    [0.0525, 0.057, 0.003, 0.0195, 0.034, 0.042],
    [0.0505, 0.05, 0.017, 0.012, 0.0205, 0.029],
    [0.0495, 0.045, 0.023, 0.004, 0.007, 0.012],
  ],
  foot: [
    [0.047, 0.013, -0.03, 0.006, 0.008, 0.009],
    [0.048, 0.0122, -0.012, 0.009, 0.0092, 0.0104],
    [0.0482, 0.0112, 0.01, 0.0092, 0.0086, 0.0098],
    [0.0482, 0.0108, 0.028, 0.0108, 0.0087, 0.0092],
    [0.0478, 0.0096, 0.043, 0.0117, 0.0076, 0.0085],
    [0.0472, 0.0068, 0.053, 0.0068, 0.0045, 0.0058],
  ],
}
const catFace = (F) => [
  { name: 'head', tag: 'head', dir: F.dir, lie: -1, k: 0.008, rings: 24, sides: 20, least: [9, 9], thrift: 0.9, stations: face(F, catHead.skull, 'head') },
  { name: 'jaw', tag: 'jaw', group: 'jaw', dir: F.dir, lie: -1, rings: 7, sides: 9, least: [3, 5], stations: face(F, catHead.jaw, 'head') },
  { ...noseTube(F, catHead.nose), rings: 5, sides: 7, least: [3, 5] },
]
const catLumps = (F) => bothSides(catHead.lumps.map((b) => onHead(F, b)))

// `near`: with joints in the fore legs and the ears, for a close look.
export function catShape(near = false) {
  const F = headFrame([0, ...sat.head], sat.tilt)
  const b = { trunk: [null, 0, 0.08, 0], neck: ['trunk', 0, 0.18, 0.012], head: ['neck', 0, ...sat.head], tail: ['trunk', 0, 0.02, -0.095] }
  if (near) {
    earBones(b, F)
    for (const [s, side] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      b[side + 'Fu'] = ['trunk', s * 0.0325, 0.158, 0.02]
      b[side + 'Fl'] = [side + 'Fu', s * 0.028, 0.1, 0.034]
      b[side + 'Fp'] = [side + 'Fl', s * 0.0205, 0.04, 0.049]
    }
  }
  const sway = near ? [{ trunk: 0.9, LFu: 0.1 }, { trunk: 0.5, LFu: 0.5 }, 'LFu', { LFu: 0.5, LFl: 0.5 }, 'LFl', { LFl: 0.5, LFp: 0.5 }, 'LFp', 'LFp', 'LFp', 'LFp'] : null
  const mesh = (coarse) => {
    const tubes = [
      { name: 'trunk', tag: 'body', lie: -1, k: 0.014, rings: 20, sides: 20, least: [8, 7], thrift: 0.95, stations: sat.trunk.map(([y, z, w, a, c]) => ({ p: [0, y, z], w, a, c, b: 'trunk' })) },
      { name: 'neck', tag: 'neck', lie: -1, k: 0.016, rings: 8, sides: 16, least: [3, 7], stations: sat.neck.map(([y, z, w, a, c], i) => ({ p: [0, y, z], w, a, c, b: [{ trunk: 0.9, neck: 0.1 }, { trunk: 0.35, neck: 0.65 }, 'neck', { neck: 0.7, head: 0.3 }, { neck: 0.3, head: 0.7 }][i] })) },
      ...catFace(F),
    ]
    for (const [name, tag, rows, k, rings, sides, least] of [
      ['Lf', 'fore', sat.fore, 0.01, 19, 9, [6, 5]],
      ['Lh', 'haunch', sat.thigh, 0.008, 13, 13, [5, 5]],
      ['Lp', 'foot', sat.foot, 0.005, 10, 9, [4, 5]],
    ]) {
      const t = { name, tag, limb: true, k, sink: 0.007, floor: 0.0008, rings, sides, least, thrift: 0.72, lie: 1, stations: limb(rows.map((r, i) => [...r, (sway && tag === 'fore' && sway[i]) || 'trunk'])) }
      tubes.push(t, mirrored(t))
    }
    return sculpted({ tubes, lumps: catLumps(F), scale: 0.55 }, coarse)
  }
  return { bones: b, F, mesh: whole(mesh) }
}
const earBones = (b, F) => {
  b.earL = ['head', ...F.place(...catHead.ear.base)]
  b.earR = ['head', ...F.place(-catHead.ear.base[0], catHead.ear.base[1], catHead.ear.base[2])]
}
// On its feet: walking, trotting or running, with the tail carried up behind.
// A separate body, so that a cat can sit on a sill and also cross a street.
export function prowlerShape(near = false) {
  const o = stood
  const F = headFrame([0, ...o.head], o.tilt)
  const b = { trunk: [null, 0, 0.2, 0], neck: ['trunk', 0, 0.2, 0.078], head: ['neck', 0, ...o.head] }
  const at = o.tailJoints.map((i) => o.tail[i])
  b.tail = ['trunk', 0, at[0][0], at[0][1]]
  b.tail1 = ['tail', 0, at[1][0], at[1][1]]
  b.tail2 = ['tail1', 0, at[2][0], at[2][1]]
  pawBones(b, o.foreJoints, o.hindJoints)
  if (near) earBones(b, F)
  const mesh = (coarse) => sculpted({ tubes: standing(o, F, catFace(F), { k: [0.013, 0.016, 0.006, 0.011], sink: 0.007, floor: 0.0008, legs: [24, 10], least: [10, 5] }), lumps: catLumps(F), scale: 0.55 }, coarse)
  return { bones: b, o, F, mesh: whole(mesh), gait: { leg: o.foreJoints[0][1], ...o.gait } }
}

// Tabby, black, ginger, black and white, grey, or tortoiseshell. The ginger
// is a sandy red.
const catCoats = [
  { base: 0x7f6e58, under: 0xb0a189, back: 0x5a4c3b, second: 0x2c241c, stripe: 0.86, nose: 0x5c463f },
  { base: 0x1c1918, under: 0x26211e, back: 0x161413, nose: 0x1a1615 },
  { base: 0x91755a, under: 0xbcac96, back: 0x7a604b, second: 0x664a37, stripe: 0.8, nose: 0x86675e },
  { base: 0x1c1918, under: 0x211d1b, back: 0x161413, second: 0xc9c2b5, white: true, nose: 0x83635b },
  { base: 0x73706a, under: 0xa09b92, back: 0x54514c, second: 0x302e2b, stripe: 0.84, nose: 0x5f4c46 },
  { base: 0x211b18, under: 0x2b231e, back: 0x1a1614, second: 0x74543b, tortie: true, nose: 0x4a342d },
]
// The ginger cat of Cheapside, who is always the same cat.
export const ginger = { base: 0xa9693a, under: 0xd3b48d, back: 0x8d5229, second: 0x74401f, stripe: 0.8, nose: 0xa9705f }
// What a cat looks like, from its seed, or in a given coat.
function catLook(seed, coat) {
  const r = rng(seed * 83 + 29)
  r()
  const c = coat || pick(r, catCoats)
  return { c, size: 0.9 + r() * 0.2, off: r() * 9, eyes: pick(r, [0xb3a24e, 0xb88f46, 0xa09a58]), tail: r(), seed: r() }
}
// The coat on either body. `hub` is the point under the belly that the
// stripes fan out from: down the flanks, round the legs. `front` is how far
// forward the chest is.
function dressCat(rig, t, named, look, { hub, front, belly }) {
  const { c, off } = look
  const { F } = t
  const base = rgb(c.base),
    under = rgb(c.under),
    back = rgb(c.back),
    nose = rgb(c.nose),
    lip = rgb(0x1f1613),
    col = new T.Color()
  const second = c.second === undefined ? null : rgb(c.second)
  const onHead = (p) => p.tag === 'head' || p.tag === 'jaw'
  const onLeg = (p) => p.tag === 'fore' || p.tag === 'hind' || p.tag === 'foot'
  const ground = (p) => {
    col.copy(base)
    const head = onHead(p)
    col.lerp(back, 0.8 * smooth(0.45, 1, p.ny) * (head ? 0.5 : smooth(0.04, 0.12, p.y)))
    const [x, y, s] = head ? F.find(p.x, p.y, p.z) : [0, 0, 0]
    if (head) {
      // Paler about the mouth, the chin and the rims of the eyes.
      const pale = max(smooth(0.05, 0.062, s) * smooth(0.002, -0.004, y), p.tag === 'jaw' ? 0.9 : 0, 0.7 * smooth(0.0155, 0.0115, hypot(abs(x) - 0.0166, y - 0.0068, (s - 0.048) * 0.8)), 0.6 * smooth(-0.012, -0.022, y))
      col.lerp(under, pale)
    } else col.lerp(under, 0.9 * smooth(0.25, 0.85, max(-p.ny, onLeg(p) ? -p.nx * sign(p.x) : 0)) + (p.tag === 'foot' || p.y < 0.02 ? 0.3 : 0))
    return col
  }
  const patch = c.white
    ? (p) => {
        // Bib, belly, feet, and up the face between the eyes.
        if (onHead(p)) {
          const [x, y, s] = F.find(p.x, p.y, p.z)
          return p.tag === 'jaw' ? 2 : 100 * max(min(-0.004 - y, s - 0.02, 0.02), min(s - 0.036, 0.0065 - abs(x) - 0.25 * max(0, y)))
        }
        const low = p.tag === 'fore' ? 0.062 : p.tag === 'hind' || p.tag === 'foot' ? 0.03 : p.tag === 'haunch' ? 0.012 : t.sits ? belly : belly - 0.03 * max(smooth(0.03, 0.065, p.z) - smooth(0.09, 0.11, p.z), smooth(-0.07, -0.1, p.z))
        const bib = p.tag === 'hind' || p.tag === 'haunch' || p.tag === 'tail' ? -1 : min(p.z - front + 0.045, 0.03 - abs(p.x), 0.03, 0.05 * (p.nz + 0.15))
        return 100 * max(low - p.y, bib) + 1.8 * wave(p.x + off, p.y, p.z, 36)
      }
    : c.tortie
      ? (p) => -0.55 + 0.9 * wave(p.x + off, p.y * 1.2, p.z, 52) + (onHead(p) ? 0.3 * smooth(-0.004, 0.004, p.x) : 0)
      : null
  const stripe =
    c.stripe &&
    ((p) => {
      if (onHead(p)) {
        const [x, y, s] = F.find(p.x, p.y, p.z)
        // The M between the ears and eyes, then lines back from the eyes.
        const brow = smooth(0.012, 0.018, y) * smooth(0.055, 0.045, s) * smooth(0.024, 0.018, abs(x))
        const cheek = smooth(0.02, 0.027, abs(x)) * smooth(0.012, 0.004, y) * smooth(0.045, 0.034, s) * smooth(-0.022, -0.014, y)
        return brow > cheek ? [0.5 + abs(x) / 0.0088, 0.95 * brow * c.stripe] : [(y - 0.3 * s) / 0.0125, 0.8 * cheek * c.stripe]
      }
      if (p.tag === 'tail') return [p.s / 0.027, c.stripe]
      // Bars on the straight fore legs of a sitting cat.
      if (p.tag === 'fore' && t.sits && p.y < 0.112) return [p.y / 0.0165, c.stripe * 0.8 * smooth(0.112, 0.09, p.y) * smooth(0.014, 0.03, p.y)]
      const sit = t.sits && p.z > 0 ? smooth(0.112, 0.135, p.y) : 1
      const a = atan2(p.z - hub[1], p.y - hub[0])
      const inside = onLeg(p) ? smooth(0.75, 0.2, -p.nx * sign(p.x)) : 1
      return [a * hub[2] + 0.35 * wave(p.x, p.y, p.z + off, 45), sit * c.stripe * smooth(0.65, 0.15, -p.ny) * smooth(0.012, 0.028, p.y) * inside * (p.tag === 'neck' ? 0.6 : 1) * (onLeg(p) && !t.sits ? 1 : smooth(0.85, 0.35, p.nz * smooth(0.09, 0.12, p.y)))]
    })
  dress(rig, t, named, {
    base: (p) => {
      if (p.tag === 'nose') return col.copy(nose)
      ground(p)
      if (onHead(p)) {
        const [, y, s] = F.find(p.x, p.y, p.z)
        const row = p.tag === 'jaw' ? smooth(0.3, 0.8, p.ny) : smooth(-0.5, -0.85, p.ny) * smooth(0.045, 0.055, s) * smooth(-0.012, -0.015, y)
        col.lerp(lip, 0.8 * row)
      }
      return col
    },
    second,
    patch,
    stripe: stripe || null,
    mottle: c.tortie ? 1.3 : 0,
    cover: () => 'fur',
  })
  return { ground, second, patch }
}
function catFeatures(rig, t, named, look, light, near = null) {
  const lids = []
  const { c } = look
  const { F } = t
  const base = rgb(c.base),
    dark = rgb(c.stripe ? c.second : c.back),
    under = rgb(c.under)
  const ears = c.tortie ? [rgb(c.second), rgb(c.base)] : [0, 1].map(() => blend(base, dark, c.stripe ? 0.35 : 0.6))
  for (const s of sides) {
    lids.push(eye(rig, named.head, F, s, catHead.eye, { iris: look.eyes, rim: light ? 0x3a2f28 : 0x17110e, fur: (up) => (up > 0 ? blend(base, dark, 0.45 * up) : blend(base, under, -0.6 * up)), slit: light ? 0.26 : 0.34, light, near }))
    const set = ears[s > 0 ? 0 : 1]
    const pink = blend(rgb(0x8d7066), base, 0.3)
    ear(rig, named[s > 0 ? 'earL' : 'earR'] || named.head, F, s, catHead.ear, { back: (u, v) => blend(set, dark, 0.6 * v), inside: (u, v) => blend(pink, blend(base, under, 0.5), clamp(smooth(0.35, 0.95, abs(2 * u - 1)) + 0.35 * v * v)), cover: 'fur', light, thick: 0.0009 })
  }
  if (light) return lids
  attach(rig, named.head, (b) => {
    b.kind = part('horn')
    for (const s of sides)
      for (let i = 0; i < 5; i++) {
        const y = -0.0075 - 0.0024 * (i % 3),
          f = 0.0655 - 0.003 * i
        card(b, F.place(s * 0.0135, y, f), F.place(s * (0.052 + 0.004 * (i % 2)), y + 0.006 - 0.0045 * i, f - 0.006 - 0.004 * i), 0.0007, 0.0002, 0xd8d2c6, [0, 0, 1])
      }
    b.kind = 0
  })
  return lids
}
export function cat(rig, parent, seed, coarse = 1) {
  return finishBuild(catSteps(rig, parent, seed, coarse))
}

export function* catSteps(rig, parent, seed, coarse = 1, coat = null) {
  const near = coarse === 0
  const t = near ? yield* template('cat, near', () => catShape(true), 0.65) : yield* template('cat', () => catShape(), coarse)
  t.sits = true
  const look = catLook(seed, coat)
  const { c } = look
  const light = coarse > 1.5
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(look.size)
  dressCat(rig, t, named, look, { hub: [0.06, 0.035, 6.6], front: 0.05, belly: 0.02 })
  yield
  const lids = catFeatures(rig, t, named, look, light, near && at)
  yield
  // The tail comes round the right side to lie over the fore feet.
  const line = []
  const n = 16
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * PI * 0.98
    line.push([-0.004 - 0.082 * sin(a) ** 0.85, 0.0125 + 0.006 * (1 - i / n) ** 2, -0.008 - 0.092 * cos(a) + 0.006 * (i / n) ** 2])
  }
  const thick = (v) => (0.0108 - 0.0028 * v) * sqrt(max(0.02, 1 - v ** 9)) * smooth(-0.12, 0.03, v)
  const path = along(line)
  const base = rgb(c.base),
    back = rgb(c.back)
  const second = c.second === undefined || (c.white && look.tail < 0.5) ? null : rgb(c.second)
  sheet(
    rig,
    named.tail,
    light ? 4 : 8,
    light ? 6 : 18,
    (u, v) => {
      const p = path(v),
        q = path(min(1, v + 0.03)),
        o = path(max(0, v - 0.03))
      const l = hypot(q[0] - o[0], q[2] - o[2])
      const a = u * 2 * PI,
        k = thick(v)
      const out = k * sin(a)
      return [p[0] + (out * (q[2] - o[2])) / l, max(0.0008, p[1] + k * cos(a)), p[2] - (out * (q[0] - o[0])) / l]
    },
    (u, v) => blend(base, back, 0.6 * (0.5 + 0.5 * cos(u * 2 * PI))).lerp(back, v > 0.9 ? 0.5 : 0),
    {
      nap: naps.fur,
      round: true,
      flow: (u, v) => {
        const q = path(min(1, v + 0.05)),
          o = path(max(0, v - 0.05))
        const l = hypot(q[0] - o[0], q[2] - o[2])
        return [(q[0] - o[0]) / l, 0, (q[2] - o[2]) / l]
      },
      marks: second && ((u, v) => ({ mark: [255 * sqrt(second.r * 0.9), 255 * sqrt(second.g * 0.9), 255 * sqrt(second.b * 0.9), c.stripe ? 255 * (1 - c.stripe) : 255], edge: [c.white ? (v > 0.86 ? 3 : 0) : c.tortie ? 0.9 + 0.8 * sin(v * 17 + look.off) : c.stripe && v > 0.94 ? 3 : 0, (v * 0.26) / 0.027, c.tortie ? 1.2 : 0] })),
    },
  )
  return { kind: 'cat', sits: true, root, named, at, size: look.size, seed: look.seed, look: 0, mouth: mouthAt(t.F, catHead.jaw), ...(near ? { lids } : {}), again: (rig) => catSteps(rig, rig.top, seed, 0, coat) }
}

export function* prowlerSteps(rig, parent, seed, coarse = 1, coat = null) {
  const near = coarse === 0
  const t = near ? yield* template('prowler, near', () => prowlerShape(true), 0.65) : yield* template('prowler', () => prowlerShape(), coarse)
  const look = catLook(seed, coat)
  const light = coarse > 1.5
  const { root, named, at } = bones(rig, parent, t)
  root.scale.setScalar(look.size)
  const { ground, second, patch } = dressCat(rig, t, named, look, { hub: [0.1, -0.02, 7], front: 0.135, belly: 0.156 })
  yield
  const lids = catFeatures(rig, t, named, look, light, near && at)
  yield
  if (!light)
    toes(rig, named, t.o, (x, y, z, tag) => {
      const p = { x, y, z, tag, nx: 0, ny: 0.1, nz: 0.5 }
      const k = ground(p).clone()
      return look.c.white && patch(p) > 0 ? k.copy(second) : k
    }, 0)
  const m = finish({ kind: 'cat', root, named, at, size: look.size, gait: { ...t.gait } })
  m.mouth = mouthAt(t.F, catHead.jaw)
  if (near) m.lids = lids
  m.again = (rig) => prowlerSteps(rig, rig.top, seed, 0, coat)
  return pawGait(m)
}
