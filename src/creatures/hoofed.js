// What cattle, sheep and pigs share beyond body.js: a head modelled along its
// own length, eyes with lids, ears, horns, strips of hair, and a gait that
// places each hoof on the ground and bends the leg to reach it.
import * as T from 'three'
import { naps } from './coat.js'

const { sin, cos, PI, max, min, abs, sqrt, hypot, atan2, acos, floor } = Math
const tau = PI * 2
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const ease = (x) => x * x * (3 - 2 * x)

// Random numbers for one animal. Seeds that differ by a little give animals
// that do not resemble each other.
export function chance(seed, salt = 0) {
  let k = (Math.imul(seed ^ (salt * 7919), 2654435761) ^ 0x5bd1e995) >>> 0
  return () => {
    k = (k + 0x6d2b79f5) >>> 0
    let v = Math.imul(k ^ (k >>> 15), 1 | k)
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
}
// One from a list, by its `odds`.
export function weighted(r, list) {
  let k = r() * list.reduce((a, c) => a + c.odds, 0)
  return list.find((c) => (k -= c.odds) < 0) || list[0]
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => {
  const l = hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
export const vectors = { sub, plus, cross, unit }

// A head's own axes: x to the left, v out from the top of the face, u along
// it from the poll at `o` towards the nose, which points `pitch` radians
// below level. `at(x, v, u)` gives the point in the model frame; `rot` turns
// an ellipsoid the same way.
export function along(o, pitch) {
  const s = sin(pitch),
    c = cos(pitch)
  return {
    at: (x, v, u) => [o[0] + x, o[1] + v * c - u * s, o[2] + v * s + u * c],
    way: (x, v, u) => [x, v * c - u * s, v * s + u * c],
    rot: [pitch, 0, 0],
  }
}

// Shorthand for a list of shapes (see sculpt.js and net.js).
export function clay() {
  const shapes = []
  return {
    shapes,
    ell: (c, r, bone, tag, o) => shapes.push({ type: 'ell', c, r, bone, tag, ...o }),
    cone: (a, b, ra, rb, bone, tag, o) => shapes.push({ type: 'cone', a, b, ra, rb, bone, tag, ...o }),
  }
}
// The bones of four legs: each leg is [name, top joint, knee or hock,
// fetlock], given for the left side and mirrored.
export function limbs(out, list) {
  for (const [name, ...joints] of list)
    for (const [s, side] of [
      [1, 'L'],
      [-1, 'R'],
    ])
      joints.forEach((j, i) => (out[side + name + 'ulf'[i]] = [i ? side + name + 'ulf'[i - 1] : 'trunk', s * j[0], j[1], j[2]]))
}

// ---- Surfaces built by hand, for the parts too thin to sculpt.

// A surface over rows of points. `closed` joins the end of each row to its
// start. color(i, j) gives a THREE.Color; on(i) gives the bones of row i as
// [[bone, weight], ...], or `bone` holds them all. The side seen is the one
// where, looking at it, the rows run away and the points run left to right;
// `flip` turns it over. `kind` is what covers it (coat.js).
export function sheet(rig, bone, rows, { color, kind = 'hair', lie = null, closed = false, flip = false, on = null, shade = null }) {
  const m = rows.length,
    n = rows[0].length,
    w = closed ? n + 1 : n
  const pos = [],
    norm = [],
    col = [],
    nap = [],
    flow = [],
    index = [],
    bones = [],
    weights = []
  const p = (i, j) => rows[clamp(i, 0, m - 1)][closed ? (j + n) % n : clamp(j, 0, n - 1)]
  for (let i = 0; i < m; i++)
    for (let j = 0; j < w; j++) {
      const q = p(i, j)
      const du = sub(p(i, j + 1), p(i, j - 1)),
        dv = sub(p(i + 1, j), p(i - 1, j))
      let k = cross(du, dv)
      if (hypot(...k) < 1e-10) k = cross(sub(p(i, j + 2), p(i, j - 2)), sub(p(i + 2, j), p(i - 2, j)))
      k = unit(k)
      if (flip) k = [-k[0], -k[1], -k[2]]
      pos.push(...q)
      norm.push(...k)
      const c = color(i, j % n)
      const f = shade ? shade(i, j % n) : 1
      col.push(c.r * f, c.g * f, c.b * f)
      nap.push(...naps[typeof kind === 'function' ? kind(i, j % n) : kind])
      const d = lie || unit(dv)
      flow.push(...d)
      const list = on ? on(i) : [[bone, 1]]
      for (let b = 0; b < 4; b++) {
        bones.push(list[b]?.[0] || null)
        weights.push(list[b]?.[1] || 0)
      }
      if (i && j) {
        const a = (i - 1) * w + j - 1,
          b2 = a + 1,
          c2 = i * w + j,
          d2 = c2 - 1
        if (flip) index.push(a, c2, b2, a, d2, c2)
        else index.push(a, b2, c2, a, c2, d2)
      }
    }
  rig.skin({ pos, norm, color: col, nap, flow, index, bones, weights })
}

// A tapering rod along points: horns, tails. radius(f) with f from 0 to 1.
export function stem(rig, bone, pts, radius, color, { n = 6, kind = 'horn', on = null, squash = 1, lie = null } = {}) {
  const rows = []
  let side = null
  for (let i = 0; i < pts.length; i++) {
    const d = unit(sub(pts[min(i + 1, pts.length - 1)], pts[max(i - 1, 0)]))
    if (!side) side = unit(cross(d, abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0]))
    side = unit(plus(side, d, -(side[0] * d[0] + side[1] * d[1] + side[2] * d[2])))
    const up = cross(d, side)
    const r = radius(i / (pts.length - 1), i)
    rows.push(
      Array.from({ length: n }, (_, j) => {
        const a = (tau * j) / n
        return plus(plus(pts[i], side, r * cos(a)), up, r * squash * sin(a))
      }),
    )
  }
  sheet(rig, bone, rows, { color: (i, j) => color(i / (pts.length - 1), j), kind, closed: true, on, flip: true, lie })
}

// An eye at `c` looking `out`, with the front corner towards `fore`. The
// lids are bands of skin over the ball, leaving an almond between them.
export function eye(rig, bone, c, out, fore, r, { iris, pupil, slit = false, lid, open = 0.55, wide = 1.45, fine = true }) {
  const o = unit(out)
  let f = unit(plus(fore, o, -(fore[0] * o[0] + fore[1] * o[1] + fore[2] * o[2])))
  let u = cross(o, f)
  if (u[1] < 0) u = [-u[0], -u[1], -u[2]]
  const left = cross(u, f)[0] * o[0] + cross(u, f)[1] * o[1] + cross(u, f)[2] * o[2] > 0
  const ball = (lon, lat, k) => plus(plus(plus(c, o, r * k * cos(lat) * cos(lon)), f, r * k * cos(lat) * sin(lon)), u, r * k * sin(lat))
  const nl = fine ? 6 : 4
  // The ball itself, darker towards its rim.
  const dark = new T.Color(0x0b0807)
  const rows = []
  const cols = fine ? 7 : 5,
    tall = fine ? 5 : 3
  for (let i = 0; i <= tall; i++) rows.push(Array.from({ length: cols + 1 }, (_, j) => ball(((j / cols) * 2 - 1) * (wide - 0.1), ((i / tall) * 2 - 1) * 1.1, 1)))
  sheet(rig, bone, rows, {
    kind: 'eye',
    flip: left,
    color: (i, j) => {
      const a = abs((j / cols) * 2 - 1)
      return a > 0.8 ? dark : iris
    },
  })
  if (pupil) {
    // The pupil lies just proud of the ball: a bar for sheep, else round.
    const w = slit ? 0.72 : 0.42,
      h = slit ? 0.27 : 0.42
    const ring = Array.from({ length: 8 }, (_, j) => ball(w * cos((tau * j) / 8), h * sin((tau * j) / 8), 1.05))
    sheet(rig, bone, [Array.from({ length: 8 }, () => ball(0, 0, 1.07)), ring], { kind: 'eye', closed: true, flip: !left, color: () => pupil })
  }
  const band = (sign, gap, k) => {
    const edge = [],
      mid = [],
      rim = []
    for (let j = 0; j <= nl; j++) {
      const lon = ((j / nl) * 2 - 1) * wide
      const e = gap * cos((lon / wide) * PI * 0.5)
      edge.push(ball(lon, sign * e, 1.04))
      mid.push(ball(lon, sign * (e + 0.14), k))
      rim.push(ball(lon * 0.95, sign * 1.25, k * 0.98))
    }
    sheet(rig, bone, [edge, mid, rim], { kind: 'hair', flip: sign > 0 ? left : !left, color: () => lid, shade: (i) => (i === 0 ? 0.45 : i === 1 ? 0.8 : 1), lie: f })
  }
  band(1, open * 0.75, 1.2)
  band(-1, open, 1.13)
}

// An ear from `base` along `way`, its hollow facing `open`. shape: length,
// half width, how deep it is cupped, and how far it hangs at the tip.
export function ear(rig, bone, base, way, open, { long, wide, cup = 0.5, hang = 0, curl = 0, back, inside, tip = null, fine = true, kind = 'hair', pointed = 1, on = null }) {
  const d = unit(way)
  let o = unit(plus(open, d, -(open[0] * d[0] + open[1] * d[1] + open[2] * d[2])))
  const s = cross(d, o)
  const M = fine ? 5 : 3,
    N = fine ? 4 : 2
  const width = (f) => wide * (0.42 + 0.58 * sin(PI * min(1, f * 1.15 + 0.12)) ** 0.8) * (f > 0.55 ? (1 - ((f - 0.55) / 0.45) ** (1.6 * pointed)) * 0.96 + 0.04 : 1)
  const layer = (lift) => {
    const rows = []
    for (let i = 0; i <= M; i++) {
      const f = i / M
      const w = width(f)
      const mid = plus(plus(base, d, long * f), [0, -1, 0], hang * long * f * f)
      rows.push(
        Array.from({ length: N + 1 }, (_, j) => {
          const e = (j / N) * 2 - 1
          return plus(plus(mid, s, w * e * (1 - 0.25 * cup * e * e)), o, cup * w * e * e * (1 - 0.35 * f) + curl * long * f * f + lift * (1.3 - e * e))
        }),
      )
    }
    return rows
  }
  const shadeIn = (i, j) => 0.62 + 0.38 * abs((j / N) * 2 - 1) + 0.1 * (i / M)
  const tipped = (c) => (i) => (tip && i / M > 0.7 ? tip : c)
  if (fine) sheet(rig, bone, layer(-0.004), { kind, color: tipped(back), lie: d, flip: true, on })
  sheet(rig, bone, layer(0), { kind, color: tipped(inside), shade: shadeIn, lie: d, on })
}

// A strip of hair or wool: a narrow leaf from `a` to `b` bending towards
// `sag`, facing `face`.
export function lock(rig, bone, a, b, w, color, { face = [0, 0, 1], sag = [0, 0, 0], kind = 'fur', tip = 0.25, steps = 2, on = null, dark = 0.7 }) {
  const d = unit(sub(b, a))
  const s = unit(cross(d, face))
  const rows = []
  for (let i = 0; i <= steps; i++) {
    const f = i / steps
    const p = plus(plus(a, sub(b, a), f), sag, f * f)
    const h = (w / 2) * (1 - (1 - tip) * f)
    rows.push([plus(p, s, -h), plus(p, s, h)])
  }
  sheet(rig, bone, rows, { kind, color: () => color, shade: (i) => dark + (1 - dark) * (i / steps), lie: d, on })
}

// Marks lying on the skin. `rows` are points a little way off the body and
// `towards` the way in; each is dropped onto the skin of template `t` and
// lifted clear of it by `rise`, one figure or one for each row. Nothing is drawn if any of them miss.
export function mark(rig, bone, t, rows, towards, color, { kind = 'wet', rise = 0.0012, flip = false, closed = false } = {}) {
  const d = unit(towards)
  let missed = false
  const on = rows.map((row, i) =>
    row.map((p) => {
      const q = t.f.cast(...p, ...d, 0.08)
      if (abs(t.f.at(...q)) > 0.004) missed = true
      return plus(q, d, -(rise[i] ?? rise))
    }),
  )
  if (!missed) sheet(rig, bone, on, { closed, kind, color: () => color, flip })
}

// A nostril: a comma at `c` in skin that faces `out`, its long axis `lean`,
// `a` by `b` in half sizes. The far bodies lie a little inside their shapes,
// so there the rim is let in.
export function nostril(rig, bone, t, c, out, lean, a, b, color, fine = true) {
  const n = unit(out)
  const u = unit(plus(lean, n, -(lean[0] * n[0] + lean[1] * n[1] + lean[2] * n[2])))
  const v = cross(n, u)
  const ring = (k) =>
    Array.from({ length: 8 }, (_, i) => {
      const q = (i / 8) * tau
      return plus(plus(plus(c, n, 0.03), u, k * a * cos(q)), v, k * b * (1 + 0.45 * cos(q)) * sin(q))
    })
  mark(rig, bone, t, [ring(0), ring(1)], [-n[0], -n[1], -n[2]], color, { closed: true, flip: true, kind: 'bare', rise: fine ? [0.0012 + 0.2 * a, 0.0012] : [0.2 * a, -0.15 * a] })
}

// ---- Walking.

// The angle of a line in the side view, growing as a leg swings back.
const angle = (y, z) => atan2(z, y)
const wrap = (a) => a - tau * floor(a / tau + 0.5)

// Where each hoof is in its stride: left hind, left fore, right hind, right
// fore for a walk; diagonal pairs for a trot.
const beatWalk = { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 }
const beatTrot = { LH: 0, LF: 0.5, RH: 0.5, RF: 0.01 }

// Bend one leg so that its fetlock goes to dy, dz from where it stands at
// rest, with the hoof tipped by `pitch`. `up` is how far the trunk has risen.
function reach(m, leg, dy, dz, pitch, up) {
  const P = m.at[leg + 'u'],
    K = m.at[leg + 'l'],
    F = m.at[leg + 'f']
  const a = hypot(K[1] - P[1], K[2] - P[2]),
    b = hypot(F[1] - K[1], F[2] - K[2])
  let ty = F[1] + dy - P[1] - up,
    tz = F[2] + dz - P[2]
  let d = hypot(ty, tz)
  const most = (a + b) * 0.9992
  if (d > most) {
    ty *= most / d
    tz *= most / d
    d = most
  }
  // The middle joint stays on the side it is on at rest.
  const line = angle(F[1] - P[1], F[2] - P[2])
  const side = wrap(angle(K[1] - P[1], K[2] - P[2]) - line) >= 0 ? 1 : -1
  const open = acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1))
  const toKnee = angle(ty, tz) + side * open
  const ky = a * cos(toKnee),
    kz = a * sin(toKnee)
  const upper = wrap(toKnee - angle(K[1] - P[1], K[2] - P[2]))
  const lower = wrap(angle(ty - ky, tz - kz) - angle(F[1] - K[1], F[2] - K[2])) - upper
  m.named[leg + 'u'].rotation.x = upper
  m.named[leg + 'l'].rotation.x = lower
  m.named[leg + 'f'].rotation.x = pitch - upper - lower
}

// Move the legs. gait: stride (metres at size 1), duty (the part of a stride
// a hoof is down), lift (how high a hoof is carried). `k` 0 to 1 with the
// pace, `trot` 0 to 1, `stand` moves the hooves of a standing animal about,
// as { LF: dz, ... }.
export function legs(m, phase, k, { gait, trot = 0, stand = null, up = 0 }) {
  const duty = gait.duty - 0.17 * trot
  const S = gait.stride * duty * k
  for (const name of ['LH', 'LF', 'RH', 'RF']) {
    const beat = trot > 0.5 ? beatTrot[name] : beatWalk[name]
    const u = (((phase - beat) % 1) + 1) % 1
    const fore = name[1] === 'F'
    const still = stand ? stand[name] * (1 - k) : 0
    let dy = 0,
      dz,
      pitch = 0
    if (u < duty) {
      const f = u / duty
      dz = S * (0.5 - f)
      // The heel leaves the ground before the toe.
      const e = clamp((f - 0.78) / 0.22) ** 2 * k
      pitch = 0.55 * e
      dy = 0.028 * gait.foot * e
    } else {
      const f = (u - duty) / (1 - duty)
      dz = S * (-0.5 + ease(f))
      dy = max(0, sin(PI * min(1, f * 1.12))) * gait.lift * (fore ? 1.15 : 0.9) * k + 0.028 * gait.foot * (1 - f) ** 2 * k
      pitch = k * (0.55 * (1 - f) + (fore ? 0.85 : 0.75) * sin(PI * min(1, f * 1.25)) * (f < 0.8 ? 1 : 0) - 0.22 * sin(PI * f) * f)
    }
    reach(m, name, dy, dz + still, pitch, up)
  }
}

// How far to bend neck, nape and head so that the nose (a point in the model
// frame) comes down to `low` metres. `share` splits the bend among them: the
// neck goes down and the head opens forward from it.
export function graze(b, nose, share, low = 0.015) {
  const chain = ['neck', 'nape', 'head'].filter((n) => b[n])
  const height = (s) => {
    let a = 0
    let y = b.neck[2],
      z = b.neck[3]
    chain.forEach((n, i) => {
      a += s * share[i]
      const p = b[n],
        q = i + 1 < chain.length ? b[chain[i + 1]].slice(1) : nose
      const dy = q[1] - p[2],
        dz = q[2] - p[3]
      y += dy * cos(a) - dz * sin(a)
      z += dy * sin(a) + dz * cos(a)
    })
    return y
  }
  let lo = 0,
    hi = 1.6
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2
    if (height(mid) > low) lo = mid
    else hi = mid
  }
  return share.map((s) => s * lo)
}

// walk() of body.js for an animal with fetlocks and a jointed neck.
export function step(m, t, dt, speed, grazing = 0, look = 0) {
  const g = m.gait
  m.phase = (m.phase + (speed * dt) / (g.stride * m.size)) % 1
  const k = clamp(speed / (0.25 * m.size))
  m.pace = (m.pace ?? k) + (k - (m.pace ?? k)) * clamp(dt * 5)
  const pace = m.pace
  const two = sin(m.phase * tau * 2 + 0.6)
  // It sinks a little on its legs to reach the grass.
  const up = 0.008 * pace * two - 0.012 * pace - (g.sink || 0) * ease(clamp(m.graze))
  const N = m.named
  m.graze += (grazing - m.graze) * clamp(dt * 1.5)
  const d = ease(clamp(m.graze))
  N.trunk.position.y = m.at.trunk[1] + up
  N.trunk.rotation.z = 0.03 * pace * sin(m.phase * tau)
  legs(m, m.phase, pace, { gait: g, stand: m.stand, up })
  const s = m.seed * 40
  // At the grass the head swings slowly from side to side and tugs.
  const tug = d > 0.8 ? 0.035 * max(0, sin(t * 2.1 + s)) ** 3 : 0
  const idle = (1 - pace) * (1 - d)
  N.neck.rotation.x = (g.carry || 0) + g.graze[0] * d + 0.05 * pace * (1 - d) * sin(m.phase * tau * 2 + 1) - tug + 0.03 * idle * sin(t * 0.31 + s)
  N.neck.rotation.y = look * 0.6 * (1 - d) + 0.16 * d * sin(t * 0.23 + s)
  N.nape.rotation.x = g.graze[1] * d - 0.02 * pace * sin(m.phase * tau * 2 + 1)
  N.nape.rotation.y = look * 0.4 * (1 - d) + 0.1 * d * sin(t * 0.23 + s + 0.4)
  N.head.rotation.x = g.graze[2] * d + 0.05 * idle * sin(t * 0.7 + s)
  N.head.rotation.z = 0.03 * idle * sin(t * 0.43 + s)
  // Ears turn and flick by themselves.
  for (const [i, n] of ['earL', 'earR'].entries())
    if (N[n]) {
      const f = max(0, sin(t * (0.61 + 0.13 * i) + s * (i + 1.7))) ** 24
      N[n].rotation.z = (i ? 1 : -1) * 0.35 * f * sin(t * 23)
      N[n].rotation.y = (i ? -1 : 1) * 0.16 * sin(t * 0.37 + s * (i + 1))
    }
  if (N.tail) {
    const swish = sin(t * 1.3 + m.seed * 7) ** 9
    N.tail.rotation.z = 0.08 * pace * sin(m.phase * tau) + (g.swish || 0) * swish
    N.tail.rotation.x = g.tail || 0
    if (N.dock) {
      N.dock.rotation.z = 0.12 * pace * sin(m.phase * tau - 0.9) + (g.swish || 0) * 1.6 * sin(t * 1.3 + m.seed * 7 - 0.35) ** 9
      N.dock.rotation.x = 0.03 * pace * sin(m.phase * tau * 2)
    }
  }
}
