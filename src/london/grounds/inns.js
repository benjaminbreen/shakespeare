// Inn yards: the Cross Keys in Gracechurch Street and the Bel Savage on
// Ludgate Hill, whose yards plan.js keeps open, and the carriers' yards of
// Long Southwark. See notes/grounds.md.
import { colour, note, patch, mound, shade, sides, tub, cord, site } from './kit.js'
import { pump } from './markets.js'

const { sin, cos, PI, floor, hypot, atan2, abs, max, min, ceil } = Math

const notes = {
  crosskeys: note('Inn', 'The Cross Keys', 'A great inn in Gracechurch Street. Players acted in its yard in winter; in October 1594 Lord Hunsdon asked the Lord Mayor to let his company, Shakespeare’s, play at the Cross Keys that season.'),
  belsavage: note('Inn', 'The Bel Savage', 'An inn on Ludgate Hill, outside the gate. Plays were given in its yard from the 1570s; Tarlton and the Queen’s Men played there, and Lambarde names it with the Bull and the Theatre as places of plays.'),
  gallery: note('Inn', 'The galleries', 'Open timber galleries ran round the inn yard and gave on to the chambers. When players came, people paid to stand in the yard or sit in the galleries.'),
  stage: note('Play', 'The stage, struck', 'Boards laid on trestles against the galleries made a stage. Playing was forbidden while the plague deaths were high, and in this autumn of 1593 the boards are stacked.'),
  block: note('Object', 'A mounting block', 'Stone steps for getting up on a horse, by the inn door.'),
  dung: note('Refuse', 'The stable dung', 'Straw and dung from the stables, heaped until the dung-carts took it out to the fields and laystalls.'),
  hay: note('Goods', 'Hay and straw', 'Fodder for the carriers’ horses, which stood in the inn stables overnight.'),
  stable: note('Inn', 'The stables', 'Carriers from the country lodged at set inns on set days, with their wagons and packhorses. The stables ran along the back of the yard.'),
  trough: note('Water', 'A horse trough', 'A hollowed elm trunk on blocks.'),
  sign: note('Sign', 'The inn sign', 'The sign hung over the gateway from the street.'),
  whitehart: note('Inn', 'The White Hart', 'A great inn of Long Southwark. Jack Cade made it his lodging in the rising of 1450. Carriers from Kent and Sussex put up here.'),
  george: note('Inn', 'The George', 'One of the galleried inns on the east side of Long Southwark, named in Stow’s list of the fair inns of the borough.'),
  tabard: note('Inn', 'The Tabard', 'The inn where Chaucer’s pilgrims gathered before riding to Canterbury. Stow names it among the fair inns of Long Southwark; its sign is a tabard, a herald’s short coat.'),
  carriers: note('Inn', 'A carriers’ inn', 'The great inns of Long Southwark took the carriers and travellers from Kent, Surrey and Sussex.'),
}

export function plan(g, add, context) {
  const plan = context.plan
  const list = context.bank
    ? [
        ['White Hart Yard', 'whitehart', 'The White Hart', false],
        ['George Yard', 'george', 'The George', false],
        ['Tabard Yard', 'tabard', 'The Tabard', false],
      ]
    : [
        ['Cross Keys yard', 'crosskeys', 'The Cross Keys', true],
        ['Bel Savage yard', 'belsavage', 'The Bel Savage', true],
      ]
  const out = []
  for (const [name, id, title, stage] of list) {
    const segs = plan.roads.filter((r) => r.name === name)
    const yard = segs.find((r) => r.width >= 10), gate = segs.find((r) => r.width < 10)
    if (!yard) continue
    // A lane of the same name may run on through the yard (Southwark): keep
    // every piece clear of its line.
    const lanes = segs.filter((r) => r.width < 10)
    const onLane = (x, z, r = 0.45) => lanes.some((q) => q.points.some((p, i) => {
      if (!i) return false
      const [ax, az] = q.points[i - 1], dx = p[0] - ax, dz = p[1] - az, l2 = dx * dx + dz * dz || 1
      const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l2))
      return hypot(x - ax - dx * t, z - az - dz * t) < q.width / 2 + r
    }))
    const [[x0, z0], [x1, z1]] = yard.points
    const len = hypot(x1 - x0, z1 - z0)
    // The site's +z runs from the gate into the yard; x across it.
    const a = atan2(x1 - x0, z1 - z0)
    const f = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, a, w: yard.width, d: len, id, title, stage }
    const local = (u, v) => [f.x + u * cos(a) + v * sin(a), f.z - u * sin(a) + v * cos(a)]
    // The back range closes the far end of the yard.
    const solid = [
      // The gallery posts down each side.
      ...sides.flatMap((s) => posts(f).filter((v) => !onLane(...local(s * (f.w / 2 - 1.35), v), 0.3)).map((v) => ({ x: f.x, z: f.z, a, w: 0.3, d: 0.3, off: [s * (f.w / 2 - 1.35), v] }))),
    ]
    const items = []
    const rectOnLane = (u, v, w, d) => {
      for (const du of [-w / 2, 0, w / 2]) for (const dv of [-d / 2, 0, d / 2]) if (onLane(...local(u + du, v + dv))) return true
      return false
    }
    const put = (kind, u, v, w, d) => {
      if (rectOnLane(u, v, w, d)) return
      items.push({ kind, u, v, w, d })
      solid.push({ x: f.x, z: f.z, a, w, d, off: [u, v] })
    }
    if (stage) put('stage', -f.w / 2 + 2.9, len * 0.08, 3.2, 5.4)
    put('pump', f.w / 2 - 2.2, -len / 2 + 2.5, 1.4, 1.6)
    put('trough', f.w / 2 - 2.4, -len / 2 + 5, 0.8, 2.6)
    put('block', -f.w / 2 + 2.4, -len / 2 + 2.2, 1.2, 1.4)
    put('dung', f.w / 2 - 2.4, len / 2 - 0.2, 2.4, 2.4)
    put('hay', -f.w / 2 + 2.6, len / 2 + 0.6, 2.4, 2)
    // Our own ranges close the yard where no house stands: the stables
    // across the far end, and chambers in any gap down the sides.
    const own = (x, z) => {
      const name = plan.street(x, z, 0)
      return !plan.obstruction(x, z, 0.3) && (!name || name === yard.name || name === gate?.name)
    }
    const clear = (u0, u1, v0, v1) => {
      for (let u = u0; u <= u1; u += 1) for (let v = v0; v <= v1; v += 1) if (!own(...local(u, v)) || onLane(...local(u, v))) return false
      return true
    }
    const stable = clear(-f.w / 2 - 0.5, f.w / 2 + 0.5, len / 2 + 0.4, len / 2 + 4.6) ? { v: len / 2 + 2.5 } : null
    if (stable) solid.push({ x: f.x, z: f.z, a, w: f.w + 1, d: 4, off: [0, stable.v], top: 6 })
    const ranges = []
    for (const sd of sides)
      for (let v = -len / 2; v < len / 2 - 1; v += 3) {
        if (!clear(sd > 0 ? f.w / 2 + 0.4 : -f.w / 2 - 4.6, sd > 0 ? f.w / 2 + 4.6 : -f.w / 2 - 0.4, v, v + 3)) continue
        const last = ranges[ranges.length - 1]
        if (last && last.sd === sd && abs(last.v1 - v) < 0.01) last.v1 = v + 3
        else ranges.push({ sd, v0: v, v1: v + 3 })
        solid.push({ x: f.x, z: f.z, a, w: 4.4, d: 3, off: [sd * (f.w / 2 + 2.5), v + 1.5], top: 9.5 })
      }
    out.push({
      ...f, name: title, kind: 'innyard', range: 140, items, stable, ranges, gateRoad: gate,
      build: innYard, solid,
      // The two tiers of gallery and their pentice roof down each side.
      cover: sides.map((sd) => ({ x: f.x, z: f.z, a, w: 1.8, d: len, off: [sd * (f.w / 2 - 0.8), 0], top: 8.6 })),
      spots: [
        { kind: 'innyard', inn: title, x: f.x, z: f.z, a, r: max(f.w, f.d) / 2, playing: stage,
          wagons: [[f.x + cos(a) * 2 - sin(a) * 0, f.z - sin(a) * 2]], gate: gate ? gate.points[0] : null },
      ],
    })
  }
  if (!context.bank || out.length < 2) return out.forEach(add)
  // The Southwark inns stand side by side: build them as one site, so
  // their timber, plaster and tiles share a draw each.
  const x = out.reduce((t, y) => t + y.x, 0) / out.length, z = out.reduce((t, y) => t + y.z, 0) / out.length
  let spread = 0
  for (const y of out) spread = max(spread, hypot(y.x - x, y.z - z) + hypot(y.w, y.d) / 2 + 5)
  add({
    x, z, a: 0, w: 2 * spread, d: 2 * spread, id: 'inns-southwark', name: 'The inns of Long Southwark', kind: 'innyard',
    range: 150, spread: true, yards: out, build: innYards,
    solid: out.flatMap((y) => y.solid), cover: out.flatMap((y) => y.cover), spots: out.flatMap((y) => y.spots),
  })
}

// Several yards in one site: each is built in its own axes inside the
// site's frames, and its pointer notes are carried back to the site's.
function* innYards(S, r) {
  const { s } = S
  const c = cos(s.a), n = sin(s.a)
  const back = (wx, wz) => [(wx - s.x) * c - (wz - s.z) * n, (wx - s.x) * n + (wz - s.z) * c]
  for (const y of s.yards) {
    const [u0, v0] = back(y.x, y.z), da = y.a - s.a
    const sub = site(S.b, S.flat, y, S.height)
    const yc = cos(y.a), yn = sin(y.a)
    sub.mark = (x, h, zz, rr, thing, tall) => S.mark(...flip(back(y.x + x * yc + zz * yn, y.z - x * yn + zz * yc), h), rr, thing, tall)
    S.b.local(u0, 0, v0, da, () => S.flat.local(u0, 0, v0, da, () => {
      const it = innYard(sub, r)
      while (!it.next().done);
    }))
    yield
  }
}
const flip = ([u, v], h) => [u, h, v]
const posts = (f) => {
  const n = max(2, Math.round(f.d / 3))
  return Array.from({ length: n + 1 }, (_, i) => -f.d / 2 + 0.6 + ((f.d - 1.2) * i) / n)
}

function* innYard(S, r) {
  const { s } = S
  const W = s.w / 2, L = s.d / 2
  for (const sd of sides) gallery(S, sd, W, L, r)
  S.mark(-W + 0.7, S.y(-W, 0) + 3.4, 0, 2.5, notes.gallery, 1.5)
  S.mark(0, S.y(0, 0) + 2, 0, max(W, L), notes[s.id] || notes.carriers, 2)
  yield
  if (s.stable) stableRange(S, s.stable, W, r)
  for (const g of s.ranges) range(S, g, W, r)
  yield
  for (const it of s.items) {
    const y = S.y(it.u, it.v)
    if (it.kind === 'stage') stage(S, it, r)
    if (it.kind === 'pump') pump(S, it.u, it.v, 0, r)
    if (it.kind === 'trough') {
      S.b.box(it.u, y + 0.35, it.v, 0.7, 0.5, 2.5, 0x5e4c3a, null, 'wood')
      S.b.box(it.u, y + 0.58, it.v, 0.5, 0.03, 2.3, 0x39413a, null, 'base')
      for (const t of [-1, 1]) S.b.box(it.u, y + 0.1, it.v + t, 0.6, 0.2, 0.3, 0x9d927f, null, 'stone')
      S.mark(it.u, y + 0.5, it.v, 1, notes.trough)
    }
    if (it.kind === 'block') {
      for (let k = 0; k < 3; k++) S.b.box(it.u, y + 0.15 + k * 0.25, it.v - k * 0.3, 1.0, 0.3 + k * 0.0, 1.2 - k * 0.3, shade(colour.stone, 0.9 + 0.05 * k), null, 'stone')
      S.mark(it.u, y + 0.5, it.v, 0.7, notes.block)
    }
    if (it.kind === 'dung') {
      mound(S, it.u, it.v, 2.4, 0.9, 2.2, colour.dung, r(), 'ground')
      for (let k = 0; k < 12; k++) {
        const t = r() * 2 * PI, d = r() * 1
        S.b.box(it.u + cos(t) * d, y + 0.5 + r() * 0.35, it.v + sin(t) * d, 0.5, 0.02, 0.06, colour.straw, [0.3, t, 0.2], 'straw')
      }
      S.b.rod([it.u + 0.6, y + 0.4, it.v], [it.u + 0.9, y + 1.6, it.v + 0.2], 0.022, colour.ash)
      S.mark(it.u, y + 0.5, it.v, 1.2, notes.dung)
    }
    if (it.kind === 'hay') {
      mound(S, it.u, it.v, 2.4, 1.5, 2.0, colour.hay, r(), 'straw')
      for (let k = 0; k < 10; k++) {
        const t = r() * 2 * PI
        S.b.box(it.u + cos(t) * 1.2, y + 0.05, it.v + sin(t) * 1.0, 0.6, 0.02, 0.08, colour.hay, [0, t, 0], 'straw')
      }
      S.b.rod([it.u - 0.9, y, it.v + 0.9], [it.u - 0.5, y + 1.7, it.v + 1.0], 0.02, colour.ash)
      S.mark(it.u, y + 0.8, it.v, 1.2, notes.hay)
    }
  }
  // The sign over the gate from the street.
  if (s.gateRoad) {
    const [gx, gz] = s.gateRoad.points[0], [hx, hz] = s.gateRoad.points[1]
    // Hang it a step inside the street front, on a post of its own.
    const t = 0.25, wx = gx + (hx - gx) * t, wz = gz + (hz - gz) * t
    const c = cos(s.a), n = sin(s.a)
    const u = (wx - s.x) * c - (wz - s.z) * n, v = (wx - s.x) * n + (wz - s.z) * c
    const y = S.y(u, v)
    S.b.local(u, y, v, 0, () => {
      S.b.box(1.9, 2.1, 0, 0.18, 4.2, 0.18, colour.oakGrey, null, 'wood')
      S.b.box(1.0, 3.9, 0, 1.9, 0.1, 0.1, colour.iron, null, 'base')
      S.b.box(0.6, 3.25, 0, 0.9, 1.1, 0.06, 0x2f3d2c, null, 'wood')
      if (s.id === 'crosskeys') {
        for (const q of [0.7, -0.7]) {
          S.b.box(0.6, 3.25, 0.04, 0.08, 0.8, 0.02, 0xd9b14a, [0, 0, q], 'base')
          S.b.box(0.6 + 0.28 * sin(q), 3.25 - 0.28 * cos(q), 0.05, 0.18, 0.12, 0.02, 0xd9b14a, [0, 0, q], 'base')
        }
      } else if (s.id === 'whitehart') {
        // A white hart: body, legs, neck and antlers.
        const w = 0xeeeae0
        S.b.box(0.6, 3.2, 0.05, 0.42, 0.16, 0.02, w, null, 'base')
        for (const x of [0.43, 0.77]) S.b.box(x, 2.98, 0.05, 0.04, 0.3, 0.02, w, null, 'base')
        S.b.box(0.85, 3.4, 0.05, 0.06, 0.3, 0.02, w, [0, 0, -0.4], 'base')
        for (const q of [0.5, -0.2]) S.b.box(0.95, 3.62, 0.05, 0.03, 0.22, 0.02, 0xd9b14a, [0, 0, q], 'base')
      } else if (s.id === 'tabard') {
        // A herald's tabard: a short coat with wide sleeves.
        S.b.box(0.6, 3.2, 0.05, 0.4, 0.55, 0.02, 0xa8322a, null, 'base')
        S.b.box(0.6, 3.38, 0.05, 0.74, 0.18, 0.02, 0xa8322a, null, 'base')
        S.b.box(0.6, 3.2, 0.06, 0.1, 0.55, 0.02, 0xd9b14a, null, 'base')
      } else if (s.id === 'george') {
        // St George's cross on a shield.
        S.b.box(0.6, 3.25, 0.05, 0.5, 0.62, 0.02, 0xeeeae0, null, 'base')
        S.b.box(0.6, 3.25, 0.06, 0.1, 0.62, 0.02, 0xa8322a, null, 'base')
        S.b.box(0.6, 3.3, 0.06, 0.5, 0.1, 0.02, 0xa8322a, null, 'base')
      } else {
        S.b.cyl(0.6, 3.3, 0.04, 0.15, 0.3, 0.42, 0xd9b14a, 10)
        S.b.ball(0.6, 3.05, 0.04, 0.08, 0.08, 0.08, 0xd9b14a, null, 6)
      }
    })
    S.mark(u + 0.6, y + 3.2, v, 0.7, notes.sign)
  }
}

// Two tiers of open galleries down one side of the yard, on posts, with a
// stair at the gate end. The house fronts or our own range stand behind.
function gallery(S, sd, W, L, r) {
  const b = S.b
  const edge = sd * W, inner = sd * (W - 1.35)
  const vs = posts({ d: 2 * L })
  const y0 = S.y(edge, 0)
  const brown = 0x6a5038, rail = 0x7a5e42
  for (const v of vs) b.box(inner, y0 + 3.25, v, 0.2, 6.5, 0.2, brown, null, 'wood')
  for (const h of [3.0, 5.6]) {
    // The floor, the rail, balusters and the beam that carries it.
    b.box((edge + inner) / 2, y0 + h, 0, 1.45, 0.1, 2 * L, shade(brown, 1.1), null, 'wood')
    b.box(inner, y0 + h - 0.16, 0, 0.18, 0.22, 2 * L, brown, null, 'wood')
    b.box(inner, y0 + h + 1.0, 0, 0.1, 0.08, 2 * L, rail, null, 'wood')
    b.box(inner, y0 + h + 0.12, 0, 0.12, 0.06, 2 * L, rail, null, 'wood')
    for (let v = -L + 0.3; v < L; v += 0.32) b.box(inner, y0 + h + 0.55, v, 0.05, 0.85, 0.05, rail, null, 'wood')
  }
  // A pentice roof over the upper gallery.
  b.face([edge, y0 + 8.4, -L], [edge, y0 + 8.4, L], [inner - sd * 0.3, y0 + 7.6, L], [inner - sd * 0.3, y0 + 7.6, -L], colour.tile, 'tiles', [2 * L / 2.33, 0.8])
  // The back wall of the gallery: chambers with doors and small windows.
  for (const [h0, h1] of [[3.05, 5.55], [5.65, 8.1]]) {
    b.box(edge - sd * 0.05, y0 + (h0 + h1) / 2, 0, 0.1, h1 - h0, 2 * L, 0xe9dcc0, null, 'plaster')
    for (let v = -L + 1.5; v < L - 1; v += 3) {
      b.box(edge - sd * 0.12, y0 + h0 + 0.95, v, 0.05, 1.9, 0.8, 0x3a2c20, null, 'wood')
      b.box(edge - sd * 0.12, y0 + h0 + 1.45, v + 1.3, 0.05, 0.75, 1.0, 0x3d4644, null, 'base')
      b.box(edge - sd * 0.14, y0 + h0 + 1.03, v + 1.3, 0.08, 0.06, 1.1, 0x5e4632, null, 'wood')
    }
    for (let v = -L; v <= L; v += 1.5) b.box(edge - sd * 0.13, y0 + (h0 + h1) / 2, v, 0.04, h1 - h0, 0.12, brown, null, 'wood')
    // The same framing on the back, where it shows over lower roofs.
    for (let v = -L; v <= L; v += 0.75) b.box(edge + sd * 0.02, y0 + (h0 + h1) / 2, v, 0.04, h1 - h0, 0.14, brown, null, 'wood')
    b.box(edge + sd * 0.03, y0 + h1, 0, 0.05, 0.2, 2 * L, brown, null, 'wood')
  }
  // The ground-floor rooms: a plastered wall with doors, under the gallery.
  b.box(edge - sd * 0.05, y0 + 1.45, 0, 0.1, 2.9, 2 * L, 0xe0d2b4, null, 'plaster')
  for (let v = -L + 2; v < L - 1; v += 4) b.box(edge - sd * 0.12, y0 + 1.0, v, 0.05, 2.0, 0.9, 0x3a2c20, null, 'wood')
  // Studs, a sill rail and windows on the yard side of the ground floor.
  for (let v = -L; v <= L; v += 1.2) b.box(edge - sd * 0.13, y0 + 1.45, v, 0.04, 2.9, 0.12, brown, null, 'wood')
  b.box(edge - sd * 0.14, y0 + 0.25, 0, 0.06, 0.18, 2 * L, brown, null, 'wood')
  for (let v = -L + 4; v < L - 1; v += 4) b.box(edge - sd * 0.12, y0 + 1.5, v, 0.05, 0.7, 1.1, 0x3d4644, null, 'base')
  for (let v = -L; v <= L; v += 0.75) b.box(edge + sd * 0.02, y0 + 1.45, v, 0.04, 2.9, 0.14, brown, null, 'wood')
  for (let v = -L + 1.8; v < L - 1; v += 3.6) b.box(edge + sd * 0.03, y0 + 1.7, v, 0.04, 0.6, 0.9, 0x2b3236, null, 'base')
  // A stair up at the gate end.
  const v0 = -L + 0.2
  for (let k = 0; k < 14; k++) b.box(inner + sd * 0.55, y0 + 0.2 + k * 0.21, v0 + 3.2 - k * 0.22, 0.95, 0.05, 0.28, 0x8a6a48, null, 'wood')
  b.beam([inner + sd * 0.08, y0, v0 + 3.4], [inner + sd * 0.08, y0 + 3.0, v0 + 0.2], 0.08, 0.2, brown)
}

// Chambers behind the gallery where no house stands: a plastered range
// with a tiled roof sloping back from the yard.
function range(S, g, W, r) {
  const b = S.b, sd = g.sd, len = g.v1 - g.v0, v = (g.v0 + g.v1) / 2
  const y = S.y(sd * (W + 2.5), v)
  b.local(sd * (W + 2.5), y, v, 0, () => {
    // The outer wall: studs, a rail at each floor and small windows.
    const o = sd * 2.25
    b.box(o, 4.1, 0, 0.12, 8.2, len + 0.02, 0xdcd0b4, null, 'plaster')
    for (let t = -len / 2; t <= len / 2 + 0.01; t += 0.75) b.box(o + sd * 0.07, 4.1, t, 0.05, 8.2, 0.16, 0x5e4632, null, 'wood')
    for (const h of [0.3, 3.0, 5.6, 8.1]) b.box(o + sd * 0.08, h, 0, 0.06, 0.2, len + 0.04, 0x5e4632, null, 'wood')
    for (const h of [1.6, 4.3, 6.9]) for (let t = -len / 2 + 1.5; t < len / 2 - 1; t += 2.6) b.box(o + sd * 0.1, h, t + (h > 4 ? 0.6 : 0), 0.04, 0.6, 0.9, 0x2b3236, null, 'base')
    // Gable ends, framed like the long wall.
    for (const e of sides) {
      const t = e * (len / 2 + 0.005)
      b.box(0, 4.1, t, 4.5, 8.2, 0.1, 0xdcd0b4, null, 'plaster')
      b.face([-2.25, 8.15, t], [2.25, 8.15, t], [0, 10.15, t], [0, 10.15, t], 0xdcd0b4, 'plaster')
      b.face([2.25, 8.15, t], [-2.25, 8.15, t], [0, 10.15, t], [0, 10.15, t], 0xdcd0b4, 'plaster')
      for (const x of [-2.2, -0.75, 0.75, 2.2]) b.box(x, 4.1, t + e * 0.05, 0.16, 8.2, 0.05, 0x5e4632, null, 'wood')
      for (const h of [3.0, 5.6, 8.1]) b.box(0, h, t + e * 0.06, 4.5, 0.2, 0.05, 0x5e4632, null, 'wood')
    }
    // A pitched roof, the ridge along the range.
    for (const k of sides) b.face([k * 2.6, 8.15, -len / 2 - 0.01], [k * 2.6, 8.15, len / 2 + 0.01], [0, 10.2, len / 2 + 0.01], [0, 10.2, -len / 2 - 0.01], colour.tile, 'tiles', [len / 2.33, 1.4])
  })
}

function stableRange(S, f, W, r) {
  const b = S.b
  const u = 0, v = f.v - 0.45
  const y = S.y(u, v)
  b.local(u, y, v, 0, () => {
    const w = 2 * W + 1, d = 4
    b.box(0, 1.5, 0.45 + d / 2 - 0.1, w, 3, 0.1, 0xe0d2b4, null, 'plaster')
    for (let x = -w / 2 + 1.6; x < w / 2 - 1; x += 3.2) {
      // Stable doors in two halves, the top leaf open.
      b.box(x, 0.65, 0.45 + d / 2 - 0.05, 1.2, 1.3, 0.08, 0x5a4330, null, 'wood')
      b.box(x, 1.75, 0.45 + d / 2 - 0.12, 1.2, 0.9, 0.04, 0x1d1813, null, 'base')
      b.box(x - 0.6, 1.75, 0.45 + d / 2 + 0.5, 0.06, 0.9, 1.1, 0x5a4330, [0, 0, 0], 'wood')
    }
    for (let x = -w / 2; x <= w / 2; x += 1.6) b.box(x, 1.5, 0.45 + d / 2 - 0.02, 0.14, 3, 0.14, 0x6a5038, null, 'wood')
    b.box(0, 1.5, 0.45 - d / 2 + 0.6, w, 3, 3.4, 0xd6c8aa, null, 'plaster')
    // A hay loft door above, with hay showing.
    b.box(0, 3.6, 0.45 + d / 2 - 0.05, 1.4, 1.2, 0.06, 0x5a4330, null, 'wood')
    b.box(0, 3.4, 0.45 + d / 2 + 0.02, 1.2, 0.5, 0.06, colour.hay, null, 'straw')
    for (const sd of sides) b.face([-w / 2 - 0.3, 3, 0.45 + sd * (d / 2 + 0.4)], [w / 2 + 0.3, 3, 0.45 + sd * (d / 2 + 0.4)], [w / 2 + 0.3, 5.2, 0.45], [-w / 2 - 0.3, 5.2, 0.45], colour.tile, 'tiles', [w / 2.33, 1.4])
    for (const sd of sides) b.face([sd * w / 2, 3, 0.45 - d / 2], [sd * w / 2, 3, 0.45 + d / 2], [sd * w / 2, 5.1, 0.45], [sd * w / 2, 5.1, 0.45], 0xd6c8aa, 'plaster', [1, 1])
  })
  S.mark(u, y + 2, v - 2, 2, notes.stable, 1)
}

// The players' stage, struck for the plague: trestles standing, a few
// boards on them and the rest stacked, the curtain rolled on its pole.
function stage(S, it, r) {
  const b = S.b, y = S.y(it.u, it.v)
  b.local(it.u, y, it.v, 0, () => {
    const W = 3.2, D = 5.4, H = 1.35
    for (const z of [-D / 2 + 0.4, 0, D / 2 - 0.4])
      for (const x of [-W / 2 + 0.3, W / 2 - 0.3]) {
        for (const k of sides) b.beam([x + k * 0.25, 0, z - 0.3], [x, H - 0.05, z], 0.07, 0.07, 0x7a6550)
        b.box(x, H - 0.06, z, 0.12, 0.08, 0.9, 0x7a6550, null, 'wood')
      }
    for (let k = 0; k < 4; k++) b.box(-W / 2 + 0.4 + k * 0.42, H, -D / 2 + 1.2, 0.4, 0.05, 2.6, shade(0xa07c56, 0.9 + 0.08 * k), null, 'wood')
    // The stack of boards beside.
    for (let k = 0; k < 7; k++) b.box(0.4, 0.06 + k * 0.06, D / 2 - 1.1, 0.42, 0.05, 2.4, shade(0xa07c56, 0.85 + 0.03 * k), [0, (k % 2) * 0.04, 0], 'wood')
    // The curtain pole against the gallery posts, the curtain rolled.
    b.rod([-W / 2 + 0.05, 2.9, -D / 2 + 0.2], [-W / 2 + 0.05, 2.9, D / 2 - 0.2], 0.04, 0x6a5038)
    b.rod([-W / 2 + 0.1, 2.75, -D / 2 + 0.3], [-W / 2 + 0.1, 2.75, D / 2 - 0.3], 0.16, 0x6b3a3a, 8)
  })
  S.mark(it.u, y + 1.4, it.v, 2, notes.stage)
}
