// What grows on a horse or is set into it: mane, forelock, tail, feather at
// the heels, ears, hooves, eyelids, nostrils and the line of the mouth. All
// of it is laid on points found on the body's own surface and skinned to its
// bones. Hair is drawn as separate locks, each a narrow curved strip that
// tapers to a point, over a darker sheet that keeps the skin from showing
// between them.
import * as T from 'three'
import { naps } from './coat.js'

const { sin, cos, PI, max, min, abs, hypot, sqrt, pow, floor } = Math
const tau = PI * 2
const sides = [-1, 1]
const lerp = (a, b, t) => a + (b - a) * t
const unit = (x) => min(1, max(0, x))
const smooth = (a, b, x) => {
  const t = unit((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// Long hair: strands with a shine along them.
const hair = [0.85, 0, 0, 0.3]
export const shade = (c, k) => new T.Color(c).multiplyScalar(k)
export const blend = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t)

// Gathers grids of points into one skinned surface. grid() takes rows of
// { p, c, b, n } (place, colour, bones as [[bone, weight], …] and a normal if
// it is known) and joins each row to the next.
export function sheets(rig) {
  const data = { pos: [], norm: [], color: [], index: [], bones: [], weights: [], nap: [], flow: [] }
  const A = new T.Vector3(),
    B = new T.Vector3(),
    N = new T.Vector3()
  function grid(rows, { nap = hair, closed = false, out = null } = {}) {
    const base = data.pos.length / 3
    const n = rows[0].length
    const kind = typeof nap === 'string' ? naps[nap] : nap
    rows.forEach((row, i) =>
      row.forEach((q, k) => {
        const up = rows[max(0, i - 1)][k].p,
          down = rows[min(rows.length - 1, i + 1)][k].p
        const left = row[closed ? (k + n - 1) % n : max(0, k - 1)].p,
          right = row[closed ? (k + 1) % n : min(n - 1, k + 1)].p
        A.set(down[0] - up[0], down[1] - up[1], down[2] - up[2])
        if (q.n) N.set(...q.n)
        else {
          B.set(right[0] - left[0], right[1] - left[1], right[2] - left[2])
          N.crossVectors(A, B)
          if (out && N.dot(B.set(...(typeof out === 'function' ? out(q.p) : out))) < 0) N.negate()
        }
        N.normalize()
        data.pos.push(...q.p)
        data.norm.push(N.x, N.y, N.z)
        data.color.push(q.c.r, q.c.g, q.c.b)
        data.nap.push(...(q.nap ? naps[q.nap] : kind))
        // The hair runs down the rows, unless a point says otherwise.
        const l = A.length() || 1
        if (q.f) data.flow.push(...q.f)
        else data.flow.push(A.x / l, A.y / l, A.z / l)
        for (let j = 0; j < 4; j++) {
          data.bones.push(q.b[j]?.[0] ?? null)
          data.weights.push(q.b[j]?.[1] ?? 0)
        }
      }),
    )
    for (let i = 0; i < rows.length - 1; i++)
      for (let k = 0; k < (closed ? n : n - 1); k++) {
        const a = base + i * n + k,
          b = base + i * n + ((k + 1) % n)
        data.index.push(a, b, b + n, a, b + n, a + n)
      }
  }
  // A lock of hair through `line`, points of { p, w, c, b, n }: w its width
  // there, n the way it faces, `side` the way its width runs. The middle
  // stands a little higher than the edges.
  function lock(line, side, round = 0.16) {
    grid(
      line.map((q) => {
        const s = q.side || side
        return [-1, 0, 1].map((k) => ({
          p: q.p.map((v, i) => v + s[i] * q.w * 0.5 * k + (k ? 0 : q.n[i] * q.w * round)),
          c: k ? shade(q.c, 0.8) : q.c,
          b: q.b,
          n: q.n.map((v, i) => v + s[i] * 0.55 * k),
        }))
      }),
    )
  }
  return {
    grid,
    lock,
    done() {
      if (data.pos.length) rig.skin(data)
      return data.index.length / 3
    },
  }
}

// ---- The face.

// Eyes with their lids, nostrils, and the line of the mouth, on the head
// bone. `f` is the body's field, `toHead` and `headRest` the head's frame,
// `s` its size, `look(x, y, z)` the coat's colour at a point of the model.
// Returns what lids(), below, needs to know of each eye.
export function face(sheet, { f, head, headRest, s, skin, look, light }) {
  const eyes = []
  const v = new T.Vector3()
  const H = (x, y, z) => v.set(x * s, y * s, z * s).applyMatrix4(headRest).toArray()
  const way = (x, y, z) => v.set(x, y, z).transformDirection(headRest).toArray()
  const cast = (from, dir) => f.cast(...from, ...dir, 0.3)
  const b = [[head, 1]]
  const add = (p, d, k) => p.map((x, i) => x + d[i] * k)
  const dark = shade(skin, 0.45)
  for (const e of sides) {
    // The eye looks out, a little forward and up. `u` runs from its front
    // corner to its back one, `w` up to the brow.
    const n = way(e * 0.93, 0.27, 0.12)
    const U = new T.Vector3(...way(e * 0.02, 0.3, -0.95))
    U.addScaledVector(new T.Vector3(...n), -U.dot(new T.Vector3(...n))).normalize()
    const W = new T.Vector3().crossVectors(U, new T.Vector3(...n))
    if (W.dot(new T.Vector3(...way(0, 1, 0))) < 0) W.negate()
    const u = U.toArray(),
      w = W.toArray()
    const r = 0.034 * s
    const skinAt = cast(H(e * 0.03, -0.028, 0.203), n)
    const eye = add(skinAt, n, 0.0048 * s - r)
    const coat = look(...add(skinAt, W.toArray(), 0.03 * s))
    const place = (a, c, up) => {
      const d = sqrt(max(0, r * r - a * a - c * c)) + up
      return eye.map((x, i) => x + u[i] * a + w[i] * c + n[i] * d)
    }
    const m = light ? 6 : 10
    const cols = Array.from({ length: m + 1 }, (_, k) => (k / m) * 2 - 1)
    const long = 0.0205 * s
    // The open edge of each lid: high over the middle and back, the front
    // corner drawn down.
    const upper = (t) => (0.0118 * pow(1 - t * t, 0.62) + 0.0015 * t) * s
    const lower = (t) => (-0.0074 * pow(1 - t * t, 0.8) + 0.0015 * t) * s
    eyes.push({ c: eye, u, w, n, r, long, upper, lower, coat: blend(skin, coat, 0.55) })
    const ball = [0, 0.3, 0.62, 1].map((g) =>
      cols.map((t) => {
        const c = lerp(lower(t), upper(t), g)
        const rim = max(abs(t), abs(g * 2 - 1) * 0.8)
        // Its normals lean out more than its shape, so that it catches the sky.
        const m = n.map((x, i) => x + (u[i] * t * long + w[i] * c) * (75 / s))
        return { p: place(t * long, c, 0), c: blend(0x1d110b, 0x4a3022, smooth(0.6, 1, rim)), b, n: m }
      }),
    )
    sheet.grid(ball, { nap: 'eye', out: n })
    for (const top of [1, -1]) {
      const edge = top > 0 ? upper : lower
      const wide = top > 0 ? 0.017 : 0.0145
      const rows = [
        cols.map((t) => ({ p: place(t * long, edge(t), 0.0006), c: dark, b })),
        cols.map((t) => ({ p: place(t * long * 1.05, edge(t) + top * 0.003 * s, 0.003 * s), c: blend(skin, coat, 0.25), b })),
        cols.map((t) => ({ p: place(t * long * 1.12, edge(t) + top * 0.0085 * s, 0.0036 * s), c: blend(skin, coat, 0.7), b })),
        cols.map((t) => {
          const from = place(t * long * 1.38, edge(t) + top * wide * s, 0)
          const p = add(cast(add(from, n, -0.03), n), n, -0.0035)
          return { p, c: light ? coat : look(...p), b }
        }),
      ]
      sheet.grid(rows, { nap: 'bare', out: n })
    }
    // Upper lashes, as one dark fringe that shades the eye.
    if (!light)
      sheet.grid(
        [0, 1].map((g) => cols.slice(1, -1).map((t) => ({ p: place(t * long, upper(t) - g * 0.0035 * s, 0.001 + g * 0.0085 * s), c: shade(skin, 0.35), b, n }))),
        { nap: hair },
      )

    // The nostril: a comma, its long way down and forward, with a thin
    // raised rim and a dark inside.
    const nn = way(e * 0.76, 0.05, 0.65)
    const la = new T.Vector3(...way(e * -0.38, -0.5, 0.78))
    la.addScaledVector(new T.Vector3(...nn), -la.dot(new T.Vector3(...nn))).normalize()
    const lb = new T.Vector3().crossVectors(la, new T.Vector3(...nn)).normalize()
    if (lb.dot(new T.Vector3(...way(0, 1, 0))) < 0) lb.negate()
    const middle = H(e * 0.025, -0.055, 0.575)
    const q = light ? 8 : 14
    const ring = (size, lift, c, nap = 'bare') =>
      Array.from({ length: q }, (_, k) => {
        const a = (k / q) * tau
        const x = 0.0215 * cos(a) * size,
          y = (0.0085 * sin(a) * (1 - 0.35 * cos(a)) - 0.005 * cos(a) * cos(a) + 0.002) * size
        const from = middle.map((m, i) => m + (la.getComponent(i) * x + lb.getComponent(i) * y) * s)
        const on = cast(from, nn)
        return { p: add(on, nn, lift * s), c, b, nap }
      })
    // The rim stands up from the skin, and the dark lies on it, so that a
    // coarse mesh below cannot break through.
    const facing = (list, lean) => list.map((q, k) => ({ ...q, n: nn.map((x, i) => x + lean * (la.getComponent(i) * cos((k / list.length) * tau) + lb.getComponent(i) * sin((k / list.length) * tau))) }))
    const outer = ring(1.9, -0.003, skin).map((q) => ({ ...q, c: look(...q.p), n: f.grad(...q.p).slice() }))
    const lip = facing(ring(1.32, 0.0046, skin), 0.5).map((q, k) => ({ ...q, c: blend(outer[k].c, skin, 0.6) }))
    const black = new T.Color(0x0b0706)
    sheet.grid([outer, lip, facing(ring(1.02, 0.0042, shade(skin, 0.8)), -0.4), facing(ring(0.74, 0.0026, black), 0), facing(ring(0.05, 0.002, black), 0)], { closed: true })
  }
  // The mouth: a thin dark line round the lips from corner to corner.
  const c0 = H(0, -0.119, 0.548)
  const steps = light ? 10 : 16
  const line = Array.from({ length: steps + 1 }, (_, k) => {
    const a = lerp(-2.05, 2.05, k / steps)
    const d = way(sin(a), abs(a) > 1.6 ? 0.03 : 0, cos(a))
    return { p: cast(c0, d), d, thin: abs(k / steps - 0.5) * 2 }
  })
  const up = way(0, 1, 0)
  sheet.grid(
    [1, -1].map((g) => line.map(({ p, d, thin }) => ({ p: p.map((x, i) => x + up[i] * g * 0.0022 * s * (1.1 - 0.7 * thin) + d[i] * 0.0022), c: dark, b, n: d }))),
    { nap: 'bare' },
  )
  return eyes
}

// Upper lids that come down, for a horse seen close (src/ideas/stages/). Each
// is a piece of the ball of the eye, a little larger, that turns about the
// line from corner to corner; open, it lies under the fold of the brow.
// Returns one shut(k) for each eye: 0 open, 1 closed.
export function lids(rig, sheet, eyes, head, headRest) {
  const back = headRest.clone().invert()
  return eyes.map(({ c, u, w, n, r, long, upper, lower, coat }) => {
    const bone = new T.Bone()
    head.add(bone)
    bone.position.set(...c).applyMatrix4(back)
    rig.bind(bone, new T.Matrix4().makeTranslation(...c).multiply(new T.Matrix4().extractRotation(headRest)))
    const cols = Array.from({ length: 11 }, (_, k) => (k / 10) * 2 - 1), R = r + 0.0004
    sheet.grid(
      [0, 0.12, 0.4, 0.7, 1].map((g) => cols.map((t) => {
        const a = t * long, y = lerp(lower(t) - 0.0006, upper(t), g), d = sqrt(max(0, R * R - a * a - y * y))
        return { p: c.map((x, i) => x + u[i] * a + w[i] * y + n[i] * d), c: shade(coat, g === 0 ? 0.45 : g < 0.2 ? 0.8 : 1), b: [[bone, 1]], n: c.map((_, i) => u[i] * a + w[i] * y + n[i] * d) }
      })),
      { nap: 'bare', out: n },
    )
    const axis = new T.Vector3(...u).transformDirection(back), up = new T.Vector3(...n).cross(new T.Vector3(...w)).dot(new T.Vector3(...u)) > 0 ? 1 : -1
    const far = (upper(0) - lower(0)) / r
    const shut = (k) => {
      bone.quaternion.setFromAxisAngle(axis, up * far * (1 - k))
      // Quite open, it is not there: the brow is too thin to hide it.
      bone.scale.setScalar(k < 0.35 ? 1e-4 : 1)
    }
    shut(0)
    return shut
  })
}

// An ear: a leaf rolled into a cup, open to the front, closed at the base,
// with a dark edge and pale hair within. In the ear bone's own frame.
export function ear(sheet, bone, { side, long, coat, edge, inside, light, r }) {
  const rest = bone.userData.rest
  const v = new T.Vector3()
  const b = [[bone, 1]]
  const rows = light ? 5 : 7,
    cols = light ? 5 : 8
  // Half the turn the leaf makes round the cup, and its radius, up the ear.
  const at = (t, k, inset) => {
    const open = lerp(2.95, 1.3, smooth(0, 0.6, t))
    const wide = 0.057 * sqrt(t + 0.05) * pow(1 - t, 0.62) * (long / 0.142)
    const a = k * open
    const x = sin(a) * max(0.0006, wide - inset) - side * 0.012 * t * t,
      z = -cos(a) * max(0.0006, (wide - inset) * 0.85) + 0.012 * sin(PI * t) - 0.004 * t
    return v.set(x, t * long - 0.012, z).applyMatrix4(rest).toArray()
  }
  const list = Array.from({ length: rows }, (_, i) => i / (rows - 1))
  const ks = Array.from({ length: cols + 1 }, (_, k) => (k / cols) * 2 - 1)
  const middle = (p) => {
    const m = v.set(-side * 0.004, long * 0.45, 0.004).applyMatrix4(rest)
    return [p[0] - m.x, 0, p[2] - m.z]
  }
  const rim = (t, k) => unit(smooth(0.72, 1, abs(k)) * smooth(0.2, 0.5, t) + smooth(0.78, 1, t))
  sheet.grid(
    list.map((t) => ks.map((k) => ({ p: at(t, k, 0), c: blend(coat, edge, 0.85 * rim(t, k)), b }))),
    { nap: 'hair', out: middle },
  )
  sheet.grid(
    list.map((t) => ks.map((k) => ({ p: at(t, k * 0.97, 0.0016), c: blend(shade(inside, 0.22 + 0.25 * t), edge, 0.5 * rim(t, k)), b }))),
    { nap: 'bare', out: (p) => middle(p).map((x) => -x) },
  )
  // Hair growing from the base across the opening.
  const locks = light ? 2 : 4
  const front = v.set(0, 0, 1).transformDirection(rest).toArray(),
    across = v.set(1, 0, 0).transformDirection(rest).toArray()
  for (let i = 0; i < locks; i++) {
    const x = ((i + 0.5) / locks - 0.5) * 0.024
    const tall = long * (0.42 + 0.22 * r())
    sheet.lock(
      [0, 0.5, 1].map((t) => ({
        p: v.set(x * (1 - 0.4 * t), long * 0.08 + t * tall, 0.014 + 0.006 * sin(PI * t)).applyMatrix4(rest).toArray(),
        w: lerp(0.012, 0.002, t),
        c: shade(inside, 0.5 + 0.2 * t),
        b,
        n: front,
      })),
      across,
    )
  }
}

// ---- The hooves.

// A hoof in the foot's frame: the wall slopes with the pastern, the band
// under the hair stands out a little, the heel is a third as high as the toe.
export function hoof(sheet, bone, frame, { g, horn, hair, light, fore }) {
  const v = new T.Vector3()
  const n = light ? 10 : 16
  const b = [[bone, 1]]
  const wide = (fore ? 0.0625 : 0.058) * g,
    ahead = 0.076 * g,
    behind = 0.055 * g
  const pt = (x, y, z) => v.set(x, y, z).applyMatrix4(frame).toArray()
  const rows = [0, 0.03, 0.6, 0.86, 1].map((t) =>
    Array.from({ length: n }, (_, k) => {
      const a = (k / n) * tau
      const front = (1 + cos(a)) / 2
      const tall = lerp(0.034, 0.082, pow(front, 0.85)) * g
      const y = tall * min(t, 0.97) + (t === 1 ? 0.004 : 0)
      const narrow = 1 - 0.2 * t + (t > 0.8 && t < 1 ? 0.035 : 0) - (t === 1 ? 0.16 : 0)
      const zz = cos(a)
      const x = sin(a) * wide * narrow * (1 - 0.12 * smooth(0, -1, zz)),
        z = (zz > 0 ? zz * ahead : zz * behind) * (1 - 0.13 * t) - y * 0.78 + (t === 1 ? 0.004 : 0)
      const tone = t < 0.05 ? 0.7 : t > 0.8 ? 1 : 0.92 + 0.12 * sin(t * 40 + k)
      return { p: pt(x, y, z - 0.002), c: t > 0.95 ? new T.Color(hair) : shade(horn, tone), b, nap: t > 0.95 ? 'hair' : 'bare' }
    }),
  )
  const mid = pt(0, 0.04, -0.02)
  sheet.grid(rows, { closed: true, nap: 'horn', out: (p) => p.map((x, i) => x - mid[i]) })
  // The sole, seen when the foot is lifted.
  const under = v.set(0, -1, 0).transformDirection(frame).toArray()
  sheet.grid([rows[0].map((q) => ({ ...q, c: shade(horn, 0.5), n: under })), rows[0].map(() => ({ p: pt(0, 0.012, -0.01), c: shade(horn, 0.35), b, n: under }))], { closed: true, nap: 'bare' })
}

// Hair at the back of the fetlock: a small tuft, or on the cart horses long
// feather from below the knee over the heel.
export function feather(sheet, { f, mark, cannon, foot, colour, long, light, r, g }) {
  const { C, F, H: sole } = mark
  const many = long ? (light ? 8 : 18) : light ? 3 : 5
  for (let i = 0; i < many; i++) {
    const a = PI + (((i + 0.5) / many - 0.5) * (long ? 4.1 : 1.3) + (r() - 0.5) * 0.2)
    const dx = sin(a),
      dz = cos(a)
    const heel = max(0, -dz)
    const top = long ? lerp(F[1] + 0.02, lerp(F[1], C[1], 0.36), heel * (0.6 + 0.4 * r())) : F[1] + 0.03
    const low = long ? sole[1] + 0.02 + 0.045 * (1 - heel) + 0.02 * r() : F[1] - 0.045 - 0.012 * r()
    const rows = long && !light ? 5 : 4
    const tone = 0.82 + 0.3 * r()
    const wave = (r() - 0.5) * 0.02
    const line = []
    for (let k = 0; k < rows; k++) {
      const t = k / (rows - 1)
      const y = lerp(top, low, t)
      const c = y > F[1] ? [F[0], y, lerp(F[2], C[2], unit((y - F[1]) / (C[1] - F[1]))) - 0.01] : [lerp(F[0], sole[0], unit((F[1] - y) / F[1])), y, lerp(F[2], sole[2] - 0.03, unit((F[1] - y) / F[1]))]
      const p = f.cast(...c, dx, 0, dz, 0.3)
      // Below the fetlock it hangs free, away from the hollow of the pastern.
      const out = long ? 0.003 + 0.014 * t + 0.016 * heel * sin(PI * min(1, t * 1.1)) : -0.003 + 0.022 * t
      let q = [p[0] + dx * out + wave * t, y, p[2] + dz * out]
      if (y < F[1] && long) {
        const reach = (0.05 + 0.022 * heel) * g
        const free = [c[0] + dx * reach + wave * t, y, lerp(F[2], c[2], 0.75) + dz * reach * 1.05]
        if ((free[0] - q[0]) * dx + (free[2] - q[2]) * dz > 0) q = free
      }
      const down = smooth(F[1] + 0.02, F[1] - 0.08, y)
      line.push({ p: q, w: (long ? 0.034 : 0.022) * [0.6, 1, 0.9, 0.6, 0.12][floor((k / (rows - 1)) * 4)] * g, c: shade(colour, tone * (0.84 + 0.22 * t)), b: [[cannon, 1 - down], [foot, down]], n: [dx, 0.15, dz] })
    }
    sheet.lock(line, [dz, 0, -dx])
  }
}

// ---- The mane.

// Hair lies over the crest and down one side of the neck, then hangs. Lines
// down the neck are found once, and every lock runs along them.
export function mane(sheet, { f, hold, neckLine, maneA, maneB, kind, fall, colour, tip, thick, light, r }) {
  const [, , N2] = neckLine
  const n = light ? 12 : 22
  const from = N2[2] - 0.035,
    to = 0.42
  // The crest from the poll (u = 0) to the withers (u = 1).
  const top = []
  for (let i = 0; i <= n; i++) {
    const z = lerp(from, to, i / n)
    const y = lerp(N2[1] - 0.12, 1.38, i / n) + 0.045 * sin((PI * i) / n)
    top.push(f.cast(0, y, z, 0, 1, 0, 0.4))
  }
  // The roots move as the skin of the crest does; the ends of the hair swing
  // on bones of their own, less so by the withers.
  const roots = top.map((p) => hold(...p))
  const bonesAt = (u, sway) => {
    const loose = sway * (1 - 0.8 * smooth(0.75, 1, u)),
      k = smooth(0.38, 0.6, u)
    const list = [...roots[Math.round(unit(u) * n)].map(([b, w]) => [b, w * (1 - loose)]), [maneB, (1 - k) * loose], [maneA, k * loose]]
      .filter(([, w]) => w > 0.01)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
    const sum = list.reduce((a, [, w]) => a + w, 0)
    return list.map(([b, w]) => [b, w / sum])
  }
  const spot = (list, u) => {
    const x = unit(u) * n,
      i = min(n - 1, floor(x)),
      g = x - i
    return list[i].map((v, k) => lerp(v, list[i + 1][k], g))
  }
  if (kind === 'hogged') {
    // Clipped to a brush that stands on the crest.
    const m = n * 2
    const tall = Array.from({ length: m + 1 }, (_, i) => (0.03 + 0.012 * r()) * min(1, 0.35 + (i / m) * 5, 0.2 + (1 - i / m) * 6))
    for (const e of sides)
      sheet.grid(
        [0, 0.55, 1].map((t) =>
          Array.from({ length: m + 1 }, (_, i) => {
            const p = spot(top, i / m)
            return { p: [p[0] + e * lerp(0.0135, 0.003, t), p[1] - 0.012 + (tall[i] + 0.012) * t, p[2] - 0.006 * t], c: blend(shade(colour, 0.75), shade(tip, 1.1), t * (0.7 + 0.3 * r())), b: bonesAt(i / m, 0), n: [e, 0.35 + 0.4 * t, 0] }
          }),
        ),
      )
    return
  }
  // Lines down the side of the neck, as points at even steps of length.
  const down = (side) =>
    top.map((p) => {
      const c = [0, p[1] - 0.13, p[2]]
      const line = [p]
      for (let j = 1; j <= 7; j++) {
        const a = j * 0.2
        line.push(f.cast(c[0], c[1], c[2], side * sin(a), cos(a), 0, 0.4))
      }
      return line
    })
  // A point `d` metres down a line, and the way out from the neck there.
  const along = (line, side, d) => {
    let run = 0
    for (let j = 1; j < line.length; j++) {
      const a = line[j - 1],
        b = line[j]
      const l = hypot(b[0] - a[0], b[1] - a[1])
      if (run + l >= d) {
        const t = (d - run) / l
        const nx = (a[1] - b[1]) / l,
          ny = abs(b[0] - a[0]) / l
        return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), a[2], side * nx, ny]
      }
      run += l
    }
    const e = line.at(-1)
    return [e[0] + side * 0.02 * (d - run), e[1] - (d - run), e[2], side, 0]
  }
  const lines = { [fall]: down(fall) }
  const point = (side, u, d) => {
    const x = unit(u) * n,
      i = min(n - 1, floor(x)),
      g = x - i
    const a = along(lines[side][i], side, d),
      b = along(lines[side][i + 1], side, d)
    return a.map((v, k) => lerp(v, b[k], g))
  }
  // How long the hair is along the neck: shorter by the poll and the withers.
  const most = (kind === 'short' ? 0.13 : 0.27) * (0.8 + 0.25 * min(1.4, thick))
  const phase = r() * 6
  const reach = (u) => most * (0.5 + 0.5 * smooth(0, 0.22, u)) * (1 - 0.72 * smooth(0.76, 1, u)) * (1 + 0.16 * sin(u * 9 + phase) + 0.1 * sin(u * 21 + phase * 2))
  const locks = (side, count, short, wide, lift, low, tone, long = 1) => {
    for (let i = 0; i < count; i++) {
      const u0 = (i + 0.9 * r()) / count
      const len = long * reach(u0) * (short + (1.08 - short) * r())
      const drift = (r() - 0.3) * 0.1,
        bend = (r() - 0.5) * 0.045,
        turn = r() * 6
      const w = wide * (0.65 + 0.7 * r()) * min(1, 0.45 + len * 2.6)
      const k0 = tone * (0.72 + 0.5 * r())
      const rows = light ? 4 : 5
      const sag = (r() - 0.3) * 0.016
      const line = []
      for (let j = 0; j < rows; j++) {
        const t = j / (rows - 1)
        const u = u0 + drift * t * t + bend * t * sin(t * 5 + turn)
        const [x, y, z, nx, ny] = point(side, u, lerp(low, len, t))
        const [, y1, z1] = point(side, u + 0.02, lerp(low, len, t))
        const l = hypot(y1 - y, z1 - z) || 1
        const out = -0.004 + (lift + 0.004) * smooth(0, 0.45, t) + 0.012 * sin(PI * min(1, t * 1.15)) * thick + sag * t * t
        const fat = [0.55, 1, 0.9, 0.65, 0.34, 0.03][round5(t)]
        const sway = 0.75 * smooth(0.2, 1, t)
        line.push({ p: [x + nx * out, y + ny * out, z], w: w * fat, c: blend(shade(colour, k0), shade(tip, k0 * 1.08), t * t), b: bonesAt(u, sway), n: [nx, ny + 0.12, 0], side: [0, (y1 - y) / l, (z1 - z) / l] })
      }
      sheet.lock(line, null, 0.13)
    }
  }
  const round5 = (t) => Math.round(t * 5)
  // The sheet beneath, a little short of the locks.
  const across = n
  const depth = light ? 3 : 5
  sheet.grid(
    Array.from({ length: depth + 1 }, (_, j) =>
      Array.from({ length: across + 1 }, (_, i) => {
        const u = i / across
        const d = lerp(-0.012, reach(u) * (0.52 + 0.08 * sin(u * 41 + phase)), j / depth)
        const [x, y, z, nx, ny] = d < 0 ? [...top[i].map((v, k) => (k === 0 ? -fall * 0.014 : k === 1 ? v - 0.003 : v)), 0, 1] : point(fall, u, d)
        const out = 0.007 + 0.003 * sin((PI * j) / depth)
        return { p: [x + nx * out, y + ny * out, z], c: shade(blend(colour, tip, 0.5 * (j / depth)), 0.72 + 0.1 * (j / depth)), b: bonesAt(u, 0.6 * smooth(0.3, 1, j / depth)), n: [nx, ny + 0.1, 0] }
      }),
    ),
  )
  locks(fall, light ? 28 : 66, 0.55, light ? 0.042 : 0.026, 0.006, -0.006, 1)
  locks(fall, light ? 16 : 44, 0.3, light ? 0.029 : 0.019, 0.011, -0.01, 1.12)
  // The other side of the crest has only a short ragged fringe.
  const off = -fall
  lines[off] = down(off)
  const ragged = (u) => 0.026 + 0.012 * sin(u * 33 + phase) + 0.01 * sin(u * 71 + phase * 3)
  sheet.grid(
    [0, 0.5, 1].map((t) =>
      Array.from({ length: across + 1 }, (_, i) => {
        const u = i / across
        const [x, y, z, nx, ny] = point(off, u, ragged(u) * t * (1 - 0.8 * smooth(0.85, 1, u)))
        const out = t < 1 ? 0.0055 : 0.0005
        return { p: [x + nx * out, y + ny * out, z], c: shade(colour, 0.8 + 0.12 * t), b: bonesAt(u, 0), n: [nx, ny + 0.1, 0] }
      }),
    ),
  )
  if (!light) locks(off, 34, 0.12, 0.019, 0.004, -0.004, 0.95, 0.42)
}

// The forelock, from between the ears down over the forehead.
export function forelock(sheet, { f, head, headRest, s, colour, tip, long, light, r }) {
  const v = new T.Vector3()
  const H = (x, y, z) => v.set(x * s, y * s, z * s).applyMatrix4(headRest).toArray()
  const n = v.set(0, 1, 0).transformDirection(headRest).toArray()
  const b = [[head, 1]]
  const lean = (r() - 0.5) * 0.05
  const count = light ? 5 : 14
  for (let i = 0; i < count; i++) {
    const x0 = ((i + 0.5) / count - 0.5) * 0.05 + (r() - 0.5) * 0.008,
      end = 0.06 + (0.02 + 0.12 * r()) * long
    const k0 = 0.8 + 0.35 * r()
    const lift = 0.004 + 0.007 * r(),
      wave = r()
    const line = []
    const rows = light ? 4 : 5
    for (let j = 0; j < rows; j++) {
      const t = j / (rows - 1)
      const z = lerp(-0.03, end, t),
        x = x0 * (1 + 0.35 * t) + lean * t * t + 0.006 * wave * sin(t * 6 + wave * 9)
      const p = f.cast(...H(x, -0.06, max(0, z)), ...n, 0.3)
      const q = z < 0 ? H(x, 0.02 + z * 0.4, z) : p
      line.push({ p: q.map((a, k) => a + n[k] * (lift + 0.012 * sin(PI * t))), w: (light ? 0.022 : 0.015) * [0.8, 1, 0.8, 0.5, 0.06][Math.round(t * 4)] * s, c: blend(shade(colour, k0), shade(tip, k0), t), b, n: [n[0] + x * 4, n[1], n[2]] })
    }
    sheet.lock(line, [1, 0, 0])
  }
}

// ---- The tail.

// Locks of different lengths laid round the dock and falling from it, over
// a darker core. They hang on the dock and the three bones below it.
export function tail(sheet, { spots, colour, tip, thick, docked, light, r }) {
  const v = new T.Vector3()
  // The line of the tail as [place, bones], evenly along its length.
  const line = spots.map(([bone, y, next, k]) => ({ p: v.set(0, y, 0).applyMatrix4(bone.userData.rest).toArray(), b: k ? [[bone, 1 - k], [next, k]] : [[bone, 1]] }))
  const n = line.length - 1
  const at = (t) => {
    const x = unit(t) * n,
      i = min(n - 1, floor(x)),
      g = x - i
    const a = line[i],
      b = line[i + 1]
    const by = new Map()
    for (const [bone, w] of a.b) by.set(bone, (by.get(bone) || 0) + w * (1 - g))
    for (const [bone, w] of b.b) by.set(bone, (by.get(bone) || 0) + w * g)
    return { p: a.p.map((q, k) => lerp(q, b.p[k], g)), b: [...by].filter(([, w]) => w > 0.01).slice(0, 4) }
  }
  // Half its width across and its depth, down its length.
  const wide = docked ? (t) => (0.035 + 0.02 * sin(PI * t)) * thick : (t) => (0.016 + 0.03 * smooth(0, 0.16, t) + 0.024 * smooth(0.2, 0.6, t) - 0.036 * smooth(0.65, 1, t)) * thick
  const ring = (t, a, k) => {
    const q = at(t)
    return [q.p[0] + sin(a) * wide(t) * k, q.p[1], q.p[2] - cos(a) * wide(t) * 0.72 * k]
  }
  const sidesOf = light ? 6 : 9,
    rings = docked ? 4 : light ? 6 : 9
  sheet.grid(
    Array.from({ length: rings }, (_, i) => {
      const t = (i / (rings - 1)) * (docked ? 0.85 : 0.8)
      return Array.from({ length: sidesOf }, (_, k) => {
        const a = (k / sidesOf) * tau
        return { p: ring(t, a, 0.8 * (1 - 0.75 * smooth(docked ? 0.5 : 0.45, 0.8, t))), c: shade(colour, 0.6), b: at(t).b, n: [sin(a), 0, -cos(a)] }
      })
    }),
    { closed: true },
  )
  const count = docked ? (light ? 9 : 18) : light ? 15 : 34
  for (let i = 0; i < count; i++) {
    const a0 = (i / count) * tau * 2 + r() * 0.4
    const outer = i < count / 2 ? 0 : 1
    const t0 = docked ? 0 : outer ? 0.03 * r() : 0.3 * r(),
      t1 = docked ? 0.8 + 0.2 * r() : 0.68 + 0.32 * r()
    const twist = (r() - 0.5) * 0.7,
      wave = 0.12 * r(),
      phase = r() * 6
    const k0 = 0.78 + 0.4 * r()
    const rows = docked ? 4 : light ? 5 : 8
    const pts = []
    for (let j = 0; j < rows; j++) {
      const t = j / (rows - 1)
      const down = lerp(t0, t1, t)
      const a = a0 + twist * t * t + wave * sin(t * 7 + phase)
      const k = (outer ? 1.05 : 0.92) * (1 + 0.12 * sin(t * 5 + phase) * t)
      const fat = unit(0.45 + t * 2.2) * (1 - 0.35 * smooth(0.5, 0.85, t) - 0.6 * smooth(0.85, 1, t))
      pts.push({ p: ring(down, a, k), w: (docked ? 0.036 : 0.042) * fat * thick, c: blend(shade(colour, k0), shade(tip, k0 * 1.05), t * t), b: at(down).b, n: [sin(a), 0.1, -cos(a)], side: [cos(a), 0, sin(a) * 0.72] })
    }
    sheet.lock(pts, null)
  }
}

// The small dark specks of a flea-bitten grey, each one triangle laid flat
// on a face of the body.
export function flecks(sheet, B, named, count, colour, r) {
  const at = (i, k) => B.pos[i * 3 + k]
  for (let q = 0, tries = 0; q < count && tries < count * 12; tries++) {
    const t = floor((r() * B.index.length) / 3) * 3
    const [a, b, c] = [B.index[t], B.index[t + 1], B.index[t + 2]]
    const u = [0, 1, 2].map((k) => at(b, k) - at(a, k)),
      v = [0, 1, 2].map((k) => at(c, k) - at(a, k))
    const area = hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    if (at(a, 1) < 0.75 || r() > area * 700) continue
    q++
    let i = r(),
      j = r()
    if (i + j > 1) (i = 1 - i), (j = 1 - j)
    const n = [0, 1, 2].map((k) => B.norm[a * 3 + k])
    const p = [0, 1, 2].map((k) => at(a, k) + u[k] * i + v[k] * j + n[k] * 0.0014)
    // Two ways across the skin at right angles, turned at random.
    const l = hypot(...u)
    const e = u.map((x) => x / l)
    const h = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]]
    const turn = r() * PI * 2,
      long = 0.002 + 0.0026 * r(),
      wide = long * (0.6 + 0.4 * r())
    const bones = [0, 1, 2, 3].filter((k) => B.bones[a * 4 + k]).map((k) => [named[B.bones[a * 4 + k]], B.weights[a * 4 + k]])
    const one = (a) => ({ p: p.map((x, m) => x + e[m] * long * cos(turn + a) + h[m] * wide * sin(turn + a)), c: colour, b: bones, n })
    sheet.grid([[one(0), one(PI / 2)], [one(-PI / 2), one(PI)]], { nap: 'hair' })
  }
}
