// Harness, laid on the horse's own skin and moved by the same bones: a
// bridle or a halter on the head, a padded collar with hames on the neck, a
// cart saddle whose back-band carries the tugs for the shafts, a belly band
// and breeching for holding back; for a pack horse a wooden pack saddle with
// panniers, a breast strap and a crupper; for a riding horse a saddle with
// stirrups, girth, breastplate and reins. Straps, cloths and saddles are
// sheets whose every point is found on the body's surface, so they follow it
// without gaps; only hard things (rings, wood, baskets) are rigid.
import * as T from 'three'
import { rng } from '../motion.js'
import { tint } from './rig.js'
import { part } from './coat.js'
import { sheets, shade } from './horse-hair.js'

const { sin, cos, PI, floor, min, max, abs, hypot } = Math
const sides = [-1, 1]
const leather = 0x3a281c,
  dark = 0x2b211a,
  tan = 0x54392a,
  brass = 0x8d7340,
  iron = 0x3f3b38,
  wood = 0x5c4936,
  wicker = 0x8a724d,
  flock = 0x7d6a50
const pick = (r, list) => list[floor(r() * list.length)]
const trunkY = 1.12
const ident = new T.Matrix4()
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0)

// ---- Points on the skin, in the model's frame.

// How far clear of the skin a sheet lies. The lighter body of the streets
// departs a little further from the field it was cut from.
const clear = (model) => (model.light ? 0.0065 : 0.002)

// The surface found from `centre` outwards along u sin a + v cos a, pushed
// out by `off`, for a from a0 to a1.
function ring(model, centre, u, v, a0, a1, n, off = 0) {
  const out = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    const d = u.clone().multiplyScalar(sin(a)).addScaledVector(v, cos(a)).normalize()
    const p = model.field.cast(centre.x, centre.y, centre.z, d.x, d.y, d.z)
    out.push([p[0] + d.x * off, p[1] + d.y * off, p[2] + d.z * off])
  }
  return out
}
// Draw a line round a body tight, so that it crosses hollows instead of
// sinking into them.
function taut(centre, points) {
  const pts = points.map((p) => p.map((v, k) => v - centre.getComponent(k)))
  for (let q = 0; q < points.length; q++)
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]]
      const mid = a.map((v, k) => (v + c[k]) / 2)
      const near = hypot(...b),
        far = hypot(...mid)
      if (far > near) b.forEach((v, k) => (b[k] = (v * far) / near))
    }
  return pts.map((p) => p.map((v, k) => v + centre.getComponent(k)))
}
// Round the barrel at z, from angle a0 to a1 (0 is the top, positive right).
const girth = (model, z, a0, a1, off = 0, n = 16) => ring(model, new T.Vector3(0, trunkY + 0.04, z), X, Y, a0, a1, n, off)
// A point on the body at z, turned a from the top, pushed out by off.
const on = (model, z, a, off = 0) => girth(model, z, a, a, off, 1)[0]
// A line through `points` cut into `n` equal parts.
function even(points, n) {
  const at = [0]
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + hypot(...points[i].map((v, k) => v - points[i - 1][k])))
  const out = []
  let i = 1
  for (let k = 0; k <= n; k++) {
    const d = (at.at(-1) * k) / n
    while (i < points.length - 1 && at[i] < d) i++
    const t = (d - at[i - 1]) / (at[i] - at[i - 1] || 1)
    out.push(points[i - 1].map((v, m) => lerp(v, points[i][m], t)))
  }
  return out
}

// ---- Sheets.

// A strap `width` wide along points on the skin. Its middle is laid on the
// skin again under each edge, so a broad strap bends with the body.
// `closed` joins the last point to the first.
function strap(sheet, model, points, width, color, { thick = 0.006, closed = false, lift = 0 } = {}) {
  const c = new T.Color(color)
  const g = [0, 0, 0]
  const off = clear(model) + lift
  const n = points.length
  const rows = points.map((p, i) => {
    const a = points[closed ? (i + n - 2) % (n - 1) : max(0, i - 1)],
      b = points[closed ? (i + 1) % (n - 1) : min(n - 1, i + 1)]
    const along = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    model.field.grad(...p, g)
    const out = new T.Vector3(...g)
    out.addScaledVector(along, -out.dot(along)).normalize()
    const across = along.clone().cross(out).normalize()
    const hold = model.hold(...p)
    // Left edge, two along the face, right edge.
    return [
      [-0.5, 0, 0.72],
      [-0.4, 1, 1],
      [0.4, 1, 1],
      [0.5, 0, 0.72],
    ].map(([k, up, tone]) => {
      const q = new T.Vector3(...p).addScaledVector(across, k * width)
      // Down to the skin at this edge.
      const d = model.field.at(q.x, q.y, q.z)
      q.addScaledVector(out, min(0.02, max(-0.005, -d)) + (up ? off + thick : off - 0.004))
      return { p: q.toArray(), c: tone === 1 ? c : shade(c, tone), b: hold, n: out.clone().addScaledVector(across, up ? k * 0.5 : k * 2.4).toArray() }
    })
  })
  sheet.grid(rows, { nap: [0, 0, 0, 0.26] })
}
// A cloth or pad over the back from z0 to z1 and from the top down to angle
// `down` on both sides. `up(u, a)` is how thick it is at a point (u from 0 in
// front to 1 behind, a the angle), `paint(u, a)` its colour.
function over(sheet, model, z0, z1, down, { up, paint, nu, na, nap = 'bare' }) {
  const off = clear(model) * 1.6
  const rows = []
  for (let i = -1; i <= nu + 1; i++) {
    const u = min(1, max(0, i / nu)),
      edge = i < 0 || i > nu
    const z = lerp(z0, z1, u)
    const reach = typeof down === 'function' ? down(u) : down
    const row = []
    for (let k = -1; k <= na + 1; k++) {
      const t = min(1, max(0, k / na)),
        side = k < 0 || k > na
      const a = lerp(-reach, reach, t)
      const p = on(model, z, a)
      const d = [sin(a), cos(a), 0]
      const h = edge || side ? off - 0.004 : off + up(u, a)
      const c = new T.Color(paint(u, a))
      row.push({ p: p.map((v, m) => v + d[m] * h), c: edge || side ? shade(c, 0.7) : c, b: model.hold(...p) })
    }
    rows.push(row)
  }
  sheet.grid(rows, { nap, out: (p) => [p[0], p[1] - trunkY, 0] })
}
// A round bar along `points`, `size(t)` thick at t from 0 to 1.
function bar(sheet, points, size, color, bone, { sides: m = 6, squash = 1, closed = false, axis = null, nap = [0, 0, 0, 0.22] } = {}) {
  const n = points.length
  const v = (p) => new T.Vector3(...p)
  let last = null
  const rows = points.map((p, i) => {
    const a = points[closed ? (i + n - 2) % (n - 1) : max(0, i - 1)],
      b = points[closed ? (i + 1) % (n - 1) : min(n - 1, i + 1)]
    const along = v(b).sub(v(a)).normalize()
    // A ring takes its frame from its axis, so that its two ends meet.
    const side = (axis || last || (abs(along.y) > 0.9 ? v([0, 0, 1]) : v([0, 1, 0]))).clone()
    side.addScaledVector(along, -side.dot(along)).normalize()
    last = side
    const other = along.clone().cross(side)
    const s = size(i / (n - 1))
    return Array.from({ length: m }, (_, k) => {
      const t = (k / m) * PI * 2
      const d = side.clone().multiplyScalar(cos(t)).addScaledVector(other, sin(t) * squash)
      return { p: v(p).addScaledVector(d, s).toArray(), c: typeof color === 'function' ? color(i / (n - 1), t) : color, b: typeof bone === 'function' ? bone(p) : [[bone, 1]], n: d.toArray() }
    })
  })
  sheet.grid(rows, { closed: true, nap })
}
const hoop = (centre, u, v, ru, rv, n = 10) => Array.from({ length: n + 1 }, (_, k) => centre.map((c, i) => c + u[i] * ru * cos((k / n) * PI * 2) + v[i] * rv * sin((k / n) * PI * 2)))

// ---- The head.

// The bridle, or a halter of rope or webbing, with the rings of the bit.
function bridle(rig, sheet, model, halter, r, reins = false) {
  const s = model.headSize,
    light = model.light
  const col = new T.Color(halter ? pick(r, [0x85745a, 0x75664d]) : pick(r, [leather, dark, tan]))
  const H = (x, y, z) => new T.Vector3(...model.headPoint(x * s, y * s, z * s))
  const o = H(0, 0, 0)
  const hx = H(1, 0, 0).sub(o).normalize(),
    hy = H(0, 1, 0).sub(o).normalize(),
    hz = H(0, 0, 1).sub(o).normalize()
  // A point of the head's skin: `z` down the face, `a` round it from the
  // forehead, looked for from the middle of the head at height `y`.
  const at = (z, a, y = -0.09) => {
    const c = H(0, y, z)
    const d = hx.clone().multiplyScalar(sin(a)).addScaledVector(hy, cos(a))
    return model.field.cast(c.x, c.y, c.z, d.x, d.y, d.z)
  }
  const path = (list, n) => {
    const pts = []
    for (let i = 1; i < list.length; i++) for (let k = i > 1 ? 1 : 0; k <= 4; k++) pts.push(at(...[0, 1, 2].map((m) => lerp(list[i - 1][m] ?? -0.09, list[i][m] ?? -0.09, k / 4))))
    return even(pts, n)
  }
  const wide = halter ? 0.02 : 0.021,
    thick = halter ? 0.007 : 0.005
  // Noseband.
  const n = light ? 12 : 22
  strap(sheet, model, path([[0.37, -PI], [0.355, -PI / 2], [0.35, 0], [0.355, PI / 2], [0.37, PI]], n), wide * 1.1, col, { thick, closed: true })
  // Over the poll behind the ears and down each cheek, behind the eye, to the
  // bit; on a halter, to the noseband.
  const end = halter ? 0.36 : 0.505
  const cheek = (e) => [[-0.062, 0, -0.06], [-0.045, e * 0.75, -0.06], [0.05, e * 1.35], [0.16, e * 1.72], [end, e * (halter ? 1.75 : 1.86), halter ? -0.09 : -0.1]]
  strap(sheet, model, path([...cheek(-1).reverse(), ...cheek(1).slice(1)], light ? 20 : 36), wide, col, { thick })
  // The throat lash, loose under the jaw.
  const lash = path([[0.05, 1.35], [0.15, 2.05], [0.235, PI], [0.15, 2 * PI - 2.05], [0.05, 2 * PI - 1.35]], light ? 8 : 16)
  strap(sheet, model, lash, wide * 0.8, shade(col, 0.9), { thick, lift: 0.003 })
  // The browband, across below the ears.
  if (!halter) strap(sheet, model, path([[0.05, -1.35], [0.085, -0.7], [0.095, 0], [0.085, 0.7], [0.05, 1.35]], light ? 8 : 14), wide * 0.9, col, { thick, lift: 0.002 })
  const bone = model.head
  for (const e of sides) {
    const p = new T.Vector3(...at(halter ? 0.36 : 0.52, e * 1.87, halter ? -0.09 : -0.1)).addScaledVector(hx, e * 0.008)
    if (halter) {
      if (e > 0) bar(sheet, hoop(p.toArray(), hy.toArray(), hz.toArray(), 0.017, 0.017, light ? 6 : 10), () => 0.004, new T.Color(iron), bone, { sides: 4, nap: 'horn' })
      continue
    }
    // The ring of the bit at the corner of the mouth, and the bar into it.
    bar(sheet, hoop(p.toArray(), hy.toArray(), hz.toArray(), 0.027 * s, 0.027 * s, light ? 7 : 12), () => 0.0042, new T.Color(iron), bone, { sides: 4, nap: 'horn' })
    bar(sheet, [p.toArray(), p.clone().addScaledVector(hx, -e * 0.03).toArray()], () => 0.006, new T.Color(iron), bone, { sides: 5, nap: 'horn' })
    // A plain buckle where the straps meet.
    const q = new T.Vector3(...at(0.052, e * 1.35))
    const out = new T.Vector3(...model.field.grad(q.x, q.y, q.z, [0, 0, 0]))
    q.addScaledVector(out, clear(model) + 0.006)
    if (!light) bar(sheet, [q.toArray(), q.clone().addScaledVector(out, 0.004).toArray(), q.clone().addScaledVector(out, 0.006).toArray()], (t) => (t < 0.6 ? 0.011 : 0.001), new T.Color(brass), bone, { sides: 8, nap: 'horn' })
  }
  if (!reins) return
  // The reins run from the bit to the side of the neck and up over it in
  // front of the withers, moving with the head at one end and the back at the
  // other.
  const line = []
  for (const e of sides) {
    const bit = H(e * 0.082, -0.14, 0.535)
    const neck = [on(model, 0.72, e * 1.15, light ? 0.026 : 0.022), on(model, 0.65, e * 0.95, 0.026), on(model, 0.58, e * 0.72, 0.026), on(model, 0.46, e * 0.36, 0.022), on(model, 0.42, e * 0.1, 0.022)]
    const free = []
    const m = 7
    for (let k = 0; k < m; k++) {
      const t = k / m
      const p = bit.toArray().map((v, i) => lerp(v, neck[0][i], t))
      p[1] -= 0.035 * sin(PI * t)
      p[0] += e * 0.02 * sin(PI * t)
      // Outside the neck and jaw.
      const near = (light ? 0.02 : 0.012) - model.field.at(...p)
      if (near > 0) p[0] += e * near
      free.push(p)
    }
    const half = even([...free, ...neck], light ? 9 : 16)
    line.push(...(e < 0 ? half : half.reverse()))
  }
  const from = H(0, -0.14, 0.535).z
  const hold = (p) => {
    const t = min(1, max(0, (from - p[2]) / (from - 0.42)))
    const list = [
      [model.head, 1 - smooth(0, 0.45, t)],
      [model.neck2, smooth(0, 0.45, t) * (1 - smooth(0.45, 0.7, t))],
      [model.neck1, smooth(0.45, 0.7, t) * (1 - smooth(0.7, 0.92, t))],
      [slack, smooth(0.7, 0.92, t)],
    ]
    return list.filter(([, w]) => w > 0.01)
  }
  // The bight of the reins has its own bone, to lie on the withers or be
  // taken up into a rider's hands.
  const slack = rig.joint(model.trunk)
  const at0 = new T.Vector3(...on(model, 0.42, 0, 0.022))
  slack.position.set(at0.x, at0.y - trunkY, at0.z)
  rig.bind(slack, new T.Matrix4().makeTranslation(at0))
  bar(sheet, line, () => 0.0065, col, hold, { sides: 5, squash: 0.6 })
  return (held) => slack.position.set(0, held ? 1.7 - trunkY : at0.y - trunkY, held ? 0.44 : at0.z)
}

// ---- The cart horse.

// The collar round the root of the neck: a stuffed tube, fuller below than at
// the top, that fits the true shape of the neck, with wooden hames strapped
// round the front of it.
function collar(sheet, model, col) {
  const light = model.light
  const centre = new T.Vector3(0, 1.3, 0.585)
  const d = new T.Vector3(0, 0.2, 0.27).normalize()
  const v = new T.Vector3(0, d.z, -d.y)
  const n = light ? 20 : 36
  // How far the skin lies from the middle, evened out so that the collar is
  // one curve and does not dip into the hollows of the neck.
  const raw = ring(model, centre, X, v, -PI, PI, n).map((p) => hypot(p[0], p[1] - centre.y, p[2] - centre.z))
  const wrap = (i) => (i + n) % n
  let reach = raw.slice(0, n)
  for (let k = 0; k < (light ? 3 : 9); k++) reach = reach.map((q, i) => max(raw[i] - 0.006, (reach[wrap(i - 1)] + q * 2 + reach[wrap(i + 1)]) / 4))
  const place = (i, out, on) => {
    const a = -PI + (i / n) * PI * 2
    const q = reach[wrap(i)] + out
    const w = X.clone().multiplyScalar(sin(a) * q).addScaledVector(v, cos(a) * q)
    return centre.clone().add(w).addScaledVector(d, on).toArray()
  }
  const loop = (out, on) => Array.from({ length: n + 1 }, (_, i) => place(i, typeof out === 'function' ? out(i / n) : out, on))
  const c = new T.Color(col)
  // Fullness: 1 at the bottom of the neck, 0 at the top.
  const full = (t) => 0.5 + 0.5 * cos(t * PI * 2)
  const m = light ? 6 : 9
  bar(sheet, loop((t) => 0.018 + 0.012 * full(t), -0.012), (t) => 0.036 + 0.016 * full(t), (t, a) => shade(c, 0.86 + 0.2 * abs(sin(t * PI * 26)) * abs(cos(a))), model.neck1, { sides: m, closed: true, axis: d })
  // The lining behind, against the shoulder.
  bar(sheet, loop((t) => 0.008 + 0.006 * full(t), -0.05), (t) => 0.026 + 0.01 * full(t), new T.Color(flock), model.neck1, { sides: m - 1, closed: true, axis: d, nap: 'bare' })
  const hooks = []
  for (const s of sides) {
    // One hame, from near the bottom to a tip that stands above the neck.
    const pts = []
    for (let k = 0; k <= 12; k++) {
      const a = lerp(0.1, 0.86, k / 12)
      const i = ((s * a + 1) / 2) * n
      const j = floor(i),
        t = i - j
      const flip = (x) => ((x % n) + n) % n
      // `a` runs from the bottom of the ring to its top.
      const at = (x) => place(flip(x + n / 2), 0.04 + 0.012 * full(flip(x + n / 2) / n), 0.026)
      const p = at(j),
        q = at(j + 1)
      pts.push(p.map((v, m) => lerp(v, q[m], t)))
    }
    const top = pts.at(-1)
    pts.push([top[0] * 0.86 + s * 0.012, top[1] + 0.05, top[2] - 0.022], [top[0] * 0.86 + s * 0.03, top[1] + 0.105, top[2] - 0.04])
    bar(sheet, even(pts, light ? 9 : 18), (t) => (t < 0.02 ? 0.01 : t > 0.98 ? 0.008 : 0.016 + 0.005 * sin(PI * t)), new T.Color(wood), model.neck1, { sides: light ? 5 : 7, squash: 0.75, nap: 'bare' })
    // The iron the draught pulls from.
    const hook = pts[5]
    hooks.push([hook[0] + s * 0.03, hook[1], hook[2] - 0.015])
    bar(sheet, hoop([hook[0] + s * 0.028, hook[1], hook[2] - 0.012], [0, 0.55, 0.83], [s * 0.6, 0.6, -0.5], 0.015, 0.015, light ? 6 : 9), () => 0.0055, new T.Color(iron), model.neck1, { sides: 4, nap: 'horn' })
  }
  return hooks
}

// Collar, hames, cart saddle, back-band, tugs, belly band and breeching.
export function cartHarness(rig, model, seed) {
  const r = rng(seed * 17 + 9)
  r()
  const sheet = sheets(rig),
    light = model.light
  bridle(rig, sheet, model, false, r)
  const col = pick(r, [leather, dark, tan])
  const hooks = collar(sheet, model, col)
  const c = new T.Color(col)
  // The cart saddle behind the withers: two stuffed panels joined by a wooden
  // bridge, grooved for the band that bears the shafts.
  over(sheet, model, 0.37, 0.16, 0.98, {
    nu: light ? 3 : 6,
    na: light ? 8 : 16,
    up: (u, a) => 0.012 + 0.03 * (1 - (2 * u - 1) ** 4) * smooth(0.98, 0.6, abs(a)) + 0.012 * smooth(0.3, 0.1, abs(a)),
    paint: (u) => shade(c, 0.9 + 0.2 * sin(PI * u)),
  })
  over(sheet, model, 0.315, 0.225, (u) => 0.46 - 0.05 * (2 * u - 1) ** 2, {
    nu: light ? 3 : 6,
    na: light ? 6 : 10,
    up: (u, a) => 0.062 + 0.02 * smooth(0.4, 0, abs(a)) - 0.012 * smooth(0.35, 0.1, abs(u - 0.5)),
    paint: (u) => (abs(u - 0.5) < 0.3 ? shade(c, 0.8) : new T.Color(wood)),
  })
  strap(sheet, model, girth(model, 0.27, 0.9, 2 * PI - 0.9, 0, light ? 18 : 32), 0.055, c)
  const n = light ? 8 : 16
  for (const s of sides) {
    // The tug: a loop of leather at the side, where the shaft rides.
    const p = on(model, 0.3, s * PI * 0.56, 0.024)
    bar(sheet, hoop(p, [0, 1, 0], [0, 0, 1], 0.05, 0.05, light ? 8 : 12), () => 0.011, c, model.trunk, { sides: 5, squash: 1.5 })
    // A chain from the hame to the shaft, over the shoulder.
    const from = hooks[s < 0 ? 0 : 1]
    const links = light ? 7 : 15
    const angle = (q) => Math.atan2(abs(q[0]), q[1] - trunkY - 0.04)
    const chain = Array.from({ length: links }, (_, k) => {
      const t = (k + 1) / links
      return on(model, lerp(from[2] - 0.02, p[2] + 0.05, t), s * lerp(angle(from), angle(p), t ** 0.8), 0.012 + clear(model))
    })
    const hold = (q) => {
      const w = smooth(p[2], from[2], q[2])
      return [[model.neck1, w], [model.trunk, 1 - w]].filter(([, k]) => k > 0.01)
    }
    bar(sheet, [from, ...chain], (t) => 0.005 + 0.003 * abs(sin(t * PI * links * 0.5)), new T.Color(iron), hold, { sides: 4, nap: 'horn' })
    // The strap along the flank from the tug to the breeching.
    strap(sheet, model, Array.from({ length: n + 1 }, (_, k) => on(model, lerp(0.26, -0.5, k / n), s * PI * lerp(0.57, 0.585, k / n))), 0.036, c)
    // Hip strap over the croup, carrying the breeching.
    strap(sheet, model, girth(model, -0.5, 0, s * PI * 0.585, 0, light ? 7 : 12), 0.03, c)
  }
  // The breeching round the quarters below the point of the buttock: along
  // one side, round behind and up the other side.
  const behind = new T.Vector3(0, trunkY - 0.02, -0.5)
  strap(sheet, model, taut(behind, ring(model, behind, X, new T.Vector3(0, -0.06, -1).normalize(), -PI * 0.5, PI * 0.5, light ? 12 : 22)), 0.055, c, { thick: 0.007, lift: 0.002 })
  sheet.done()
}

// The line of a breast strap, from under the saddle on one side round the
// front of the chest, and of a crupper, from the saddle back to the tail.
function breast(model, light) {
  const centre = new T.Vector3(0, 1.27, 0.36)
  return taut(centre, ring(model, centre, X, new T.Vector3(0, -0.24, 1).normalize(), -PI * 0.575, PI * 0.575, light ? 22 : 40))
}
function crupper(model, light) {
  const back = new T.Vector3(0, 1.2, -0.5)
  const flat = Array.from({ length: 7 }, (_, k) => on(model, lerp(-0.14, -0.48, k / 6), 0))
  return even([...flat, ...ring(model, back, new T.Vector3(0, 0, -1), Y, 0.05, 0.84, 7)], light ? 8 : 14)
}

// ---- The pack horse.

// A pack saddle with panniers or sacks, breast strap and crupper.
export function packHarness(rig, model, seed, load = 'panniers') {
  const r = rng(seed * 23 + 1)
  r()
  const sheet = sheets(rig),
    light = model.light
  bridle(rig, sheet, model, true, r)
  const c = new T.Color(pick(r, [leather, tan])),
    pad = new T.Color(flock)
  const top = on(model, 0.12, 0, 0)
  // The stuffed pad under the wooden trees.
  over(sheet, model, 0.4, -0.16, 1.22, {
    nu: light ? 5 : 10,
    na: light ? 8 : 16,
    up: (u, a) => 0.014 + 0.028 * (1 - (2 * u - 1) ** 6) * smooth(1.22, 0.9, abs(a)),
    // Lines of quilting along it.
    paint: (u, a) => shade(pad, 0.86 + 0.16 * abs(sin(a * 9))),
  })
  strap(sheet, model, girth(model, 0.2, 1.1, 2 * PI - 1.1, 0, light ? 16 : 28), 0.055, c)
  // The breast strap round the chest, and the crupper back to the tail.
  strap(sheet, model, breast(model, light), 0.036, c)
  strap(sheet, model, crupper(model, light), 0.03, c)
  rig.on(
    model.trunk,
    (b) => {
      b.kind = part('bare')
      for (const z of [0.3, -0.06])
        for (const s of sides) b.rod(on(model, z, s * 0.95, 0.045), [-s * 0.055, top[1] + 0.2, z], 0.021, tint(wood, s > 0 ? 1 : 0.9), 6, 0.017)
      for (const y of [0.155]) b.rod([0, top[1] + y, 0.35], [0, top[1] + y, -0.11], 0.017, tint(wood, 0.85), 6)
      for (const s of sides) {
        const p = on(model, 0.12, s * PI * 0.45, 0.06)
        if (load === 'panniers') {
          const x = p[0] + s * 0.17,
            y = p[1] - 0.08
          pannier(sheet, model, [x, y, 0.12], s, light, r)
          // What is in them: cabbages, turnips or apples.
          const goods = pick(r, [0x6d8a3c, 0xd9cfae, 0xc33b27])
          ;(rig.goods ??= {})[s] = { 0x6d8a3c: 'cabbage', 0xd9cfae: 'turnip', 0xc33b27: 'apple' }[goods]
          const seen = { 0x6d8a3c: 0x5d7340, 0xd9cfae: 0xbdb396, 0xc33b27: 0x7d4130 }[goods]
          const small = goods === 0xc33b27
          for (let k = 0; k < (small ? 14 : 8); k++) {
            const z = 0.12 + (((k + 0.5) / (small ? 14 : 8)) * 2 - 1) * 0.21,
              d = small ? 0.075 : 0.13
            b.ball(x + (k % 2 ? 0.055 : -0.05) + (r() - 0.5) * 0.04, y + 0.2 + r() * 0.03, z, d, d * 0.86, d, tint(seen, 0.82 + r() * 0.3), [r(), r() * 6, 0], light ? 6 : 8)
          }
          for (const z of [0.3, -0.06]) b.rod([s * 0.05, top[1] + 0.17, z], [x - s * 0.1, y + 0.2, z], 0.009, 0x8a7350, 5)
        } else {
          // Sacks of meal or malt slung across.
          const cloth = new T.Color(0x8b7d66).multiplyScalar(0.85 + r() * 0.25)
          sack(sheet, model, p, s, cloth, light, r)
          b.rod([p[0] + s * 0.05, p[1] + 0.13, 0.12], [0, top[1] + 0.17, 0.12], 0.012, 0x8a7350, 5)
        }
      }
    },
    ident,
  )
  sheet.done()
}
// An open basket of woven rods, narrower at the foot, its corners rounded.
function pannier(sheet, model, [x, y, z], side, light, r) {
  const n = light ? 12 : 24,
    m = light ? 7 : 13
  const base = new T.Color(wicker).multiplyScalar(0.9 + 0.2 * r())
  const bone = [[model.trunk, 1]]
  const at = (t, a, inn = 0) => {
    const w = lerp(0.115, 0.15, t) - inn,
      l = lerp(0.235, 0.29, t) - inn
    const c = cos(a),
      s = sin(a)
    const f = (v) => Math.sign(v) * abs(v) ** 0.5
    return [x + f(c) * w + side * 0.03 * (t - 0.5), y + lerp(-0.22, 0.22, t), z + f(s) * l]
  }
  const rows = []
  for (let j = 0; j <= m; j++) {
    const t = j / m
    rows.push(
      Array.from({ length: n }, (_, k) => {
        const a = (k / n) * PI * 2
        // Each row passes in front of one upright and behind the next.
        const weave = (j + k) % 2 ? 1 : -1,
          row = j % 2 ? 1 : -1
        const rim = j === m
        const p = at(t, a, rim ? -0.012 : -0.003 * row)
        return { p, c: shade(base, rim ? 0.85 : 0.86 + 0.16 * row + 0.05 * weave), b: bone, n: [cos(a), 0.2, sin(a)], f: [-sin(a), 0, cos(a)] }
      }),
    )
  }
  // Over the rim and down inside.
  for (const [t, inn] of [[1.03, 0.004], [0.86, 0.022]]) rows.push(Array.from({ length: n }, (_, k) => ({ p: at(t, (k / n) * PI * 2, inn), c: shade(base, t > 1 ? 0.92 : 0.42), b: bone, n: t > 1 ? [0, 1, 0] : [-cos((k / n) * PI * 2), 0.3, -sin((k / n) * PI * 2)] })))
  rows.push(Array.from({ length: n }, () => ({ p: [x, y + 0.13, z], c: shade(base, 0.3), b: bone, n: [0, 1, 0] })))
  sheet.grid(rows, { closed: true, nap: [0.8, 0, 0, 0.1] })
}
// A full sack hung against the side: slack at the neck, heavy below.
function sack(sheet, model, p, side, cloth, light, r) {
  const n = light ? 10 : 18,
    m = light ? 9 : 16
  const bone = [[model.trunk, 1]]
  const turn = r() * 6
  const rows = Array.from({ length: m + 1 }, (_, j) => {
    const t = j / m
    // A short open mouth, the tie, then the slack and the full part.
    const swell = t < 0.12 ? lerp(0.3, 0.16, t / 0.12) : t < 0.94 ? lerp(0.16, 1, smooth(0.08, 0.62, t)) * (1 - 0.18 * smooth(0.78, 0.94, t)) : 0.4 * (1 - (t - 0.94) / 0.06)
    return Array.from({ length: n }, (_, k) => {
      const a = (k / n) * PI * 2
      const crease = sin(a * 5 + turn + t * 2) * (1 - 0.8 * smooth(0.2, 0.8, t))
      const fold = 1 + 0.13 * crease + 0.04 * sin(a * 3 + t * 7 + turn)
      const y = p[1] + 0.2 - 0.56 * Math.min(t, 0.96)
      const q = [p[0] + side * 0.1 + cos(a) * 0.13 * swell * fold, y, 0.12 + sin(a) * 0.27 * swell * fold]
      return { p: q, c: shade(cloth, 0.92 + 0.13 * crease - 0.14 * t - (t > 0.09 && t < 0.15 ? 0.3 : 0)), b: bone }
    })
  })
  sheet.grid(rows, { closed: true, nap: 'bare', out: (q) => [q[0] - p[0] - side * 0.1, (q[1] - p[1] + 0.1) * 0.4, q[2] - 0.12] })
}

// ---- The riding horse.

// A riding saddle with a high pommel and cantle, girth, breastplate,
// stirrups on their leathers and a saddle cloth; reins on the bridle. Returns
// where the rider sits and where his feet go, in the model's frame, and
// `reins(held)`, which lifts the reins to his hands or lays them down.
export function ridingHarness(rig, model, seed) {
  const r = rng(seed * 29 + 5)
  r()
  const sheet = sheets(rig),
    light = model.light
  const reins = bridle(rig, sheet, model, false, r, true)
  const col = pick(r, [leather, dark, tan])
  const cloth = new T.Color(pick(r, [0x54302b, 0x343d4a, 0x434833, 0x5f543d])),
    c = new T.Color(col)
  const seat = on(model, 0.1, 0, 0.02)
  const stirrups = [],
    knees = []
  // The cloth, with a darker border.
  over(sheet, model, 0.4, -0.22, (u) => 1.3 - 0.12 * (2 * u - 1) ** 4, {
    nu: light ? 6 : 12,
    na: light ? 10 : 20,
    up: () => (light ? 0.008 : 0.004),
    paint: (u, a) => (u < 0.06 || u > 0.94 || abs(a) > 1.18 ? shade(cloth, 0.68) : cloth),
  })
  // The saddle: flaps down each side, a hollow seat, and the pommel and
  // cantle standing up before and behind it.
  const arch = (a, w) => max(0, 1 - (a / w) ** 2)
  over(sheet, model, 0.34, -0.13, (u) => 0.98 - 0.42 * smooth(0.55, 1, u) - 0.1 * smooth(0.12, 0, u), {
    nu: light ? 9 : 18,
    na: light ? 10 : 18,
    up: (u, a) => {
      const front = Math.exp(-(((u - 0.12) / 0.1) ** 2)) * arch(a, 0.6) * 0.075
      const rear = smooth(0.62, 0.95, u) * arch(a, 0.62) * 0.1
      const stuffed = 0.018 * smooth(0.98, 0.7, abs(a)) + 0.012 * arch(a, 0.6)
      return 0.012 + stuffed + front + rear
    },
    paint: (u, a) => shade(c, 0.92 + 0.2 * smooth(0.5, 0, abs(a)) * sin(PI * min(1, u * 1.2)) - 0.14 * smooth(0.02, 0, abs(abs(a) - 0.62))),
    nap: [0, 0, 0, 0.32],
  })
  strap(sheet, model, girth(model, 0.2, 0.95, 2 * PI - 0.95, 0, light ? 18 : 30), 0.055, c)
  // The breastplate, from the saddle round the front of the chest.
  strap(sheet, model, breast(model, light), 0.028, c)
  // The crupper.
  strap(sheet, model, crupper(model, light), 0.022, c)
  const trunk = model.trunk
  for (const s of sides) {
    // The rider's knee lies against the flap; his foot is in the iron a
    // little behind and below it, the leg long, as men rode then.
    const knee = on(model, 0.2, s * PI * 0.44, 0.1)
    const foot = [knee[0] + s * 0.03, knee[1] - 0.44, knee[2] - 0.06]
    const from = on(model, 0.12, s * 0.8, 0.04)
    // The leather hangs over the flap and then straight down.
    const over = on(model, 0.13, s * 1.25, 0.034)
    const down = even([from, on(model, 0.125, s * 1.02, 0.042), over, [foot[0], foot[1] + 0.075, foot[2]]], light ? 5 : 9)
    bar(sheet, down, () => 0.011, c, trunk, { sides: 4, squash: 0.35 })
    // The iron: an arch over a flat tread.
    const arched = Array.from({ length: 9 }, (_, k) => {
      const a = lerp(-2.35, 2.35, k / 8)
      return [foot[0], foot[1] + 0.012 + 0.062 * cos(a), foot[2] + 0.056 * sin(a)]
    })
    bar(sheet, [...arched, arched[0]], () => 0.0055, new T.Color(iron), trunk, { sides: 5, nap: 'horn' })
    stirrups.push([foot[0], foot[1] - 0.04, foot[2]])
    knees.push(knee)
  }
  sheet.done()
  return { seat: [seat[0], seat[1] + 0.05, seat[2]], stirrups, knees, reins }
}

// A plain halter and lead, for a horse tied up or led out for sale.
export function halter(rig, model, seed) {
  const r = rng(seed * 29 + 7)
  r()
  const sheet = sheets(rig)
  bridle(rig, sheet, model, true, r)
  sheet.done()
}
