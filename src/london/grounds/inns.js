// Inn yards: the Cross Keys in Gracechurch Street and the Bel Savage on
// Ludgate Hill, whose yards plan.js keeps open, and the carriers' yards of
// Long Southwark. See notes/grounds.md.
import { colour, note, patch, mound, shade, sides, tub, cord } from './kit.js'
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
  carriers: note('Inn', 'A carriers’ inn', 'The great inns of Long Southwark took the carriers and travellers from Kent, Surrey and Sussex.'),
}

export function plan(g, add, context) {
  const plan = context.plan
  if (context.bank) return borough(g, add, context)
  for (const [name, id, title, stage] of [
    ['Cross Keys yard', 'crosskeys', 'The Cross Keys', true],
    ['Bel Savage yard', 'belsavage', 'The Bel Savage', true],
  ]) {
    const segs = plan.roads.filter((r) => r.name === name)
    const yard = segs.find((r) => r.width >= 10), gate = segs.find((r) => r.width < 10)
    if (!yard) continue
    const [[x0, z0], [x1, z1]] = yard.points
    const len = hypot(x1 - x0, z1 - z0)
    // The site's +z runs from the gate into the yard; x across it.
    const a = atan2(x1 - x0, z1 - z0)
    const f = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, a, w: yard.width, d: len, id, title, stage }
    // The back range closes the far end of the yard.
    const solid = [
      // The gallery posts down each side.
      ...sides.flatMap((s) => posts(f).map((v) => ({ x: f.x, z: f.z, a, w: 0.3, d: 0.3, off: [s * (f.w / 2 - 1.35), v] }))),
    ]
    const items = []
    const put = (kind, u, v, w, d) => {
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
    const local = (u, v) => [f.x + u * cos(a) + v * sin(a), f.z - u * sin(a) + v * cos(a)]
    const clear = (u0, u1, v0, v1) => {
      for (let u = u0; u <= u1; u += 1) for (let v = v0; v <= v1; v += 1) if (!own(...local(u, v))) return false
      return true
    }
    const stable = clear(-f.w / 2 - 0.5, f.w / 2 + 0.5, len / 2 + 0.4, len / 2 + 4.6) ? { v: len / 2 + 2.5 } : null
    if (stable) solid.push({ x: f.x, z: f.z, a, w: f.w + 1, d: 4, off: [0, stable.v] })
    const ranges = []
    for (const sd of sides)
      for (let v = -len / 2; v < len / 2 - 1; v += 3) {
        if (!clear(sd > 0 ? f.w / 2 + 0.4 : -f.w / 2 - 4.6, sd > 0 ? f.w / 2 + 4.6 : -f.w / 2 - 0.4, v, v + 3)) continue
        ranges.push({ sd, v0: v, v1: v + 3 })
        solid.push({ x: f.x, z: f.z, a, w: 4.4, d: 3, off: [sd * (f.w / 2 + 2.5), v + 1.5] })
      }
    add({
      ...f, name: title, kind: 'innyard', range: 140, items, stable, ranges, gateRoad: gate,
      build: innYard, solid,
      spots: [
        { kind: 'innyard', inn: title, x: f.x, z: f.z, a, r: max(f.w, f.d) / 2, playing: stage,
          wagons: [[f.x + cos(a) * 2 - sin(a) * 0, f.z - sin(a) * 2]], gate: gate ? gate.points[0] : null },
      ],
    })
  }
}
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
      b.box(edge - sd * 0.12, y0 + h0 + 1.4, v + 1.2, 0.05, 0.6, 0.7, 0x2b3236, null, 'base')
    }
    for (let v = -L; v <= L; v += 1.5) b.box(edge - sd * 0.13, y0 + (h0 + h1) / 2, v, 0.04, h1 - h0, 0.12, brown, null, 'wood')
    // The same framing on the back, where it shows over lower roofs.
    for (let v = -L; v <= L; v += 0.75) b.box(edge + sd * 0.02, y0 + (h0 + h1) / 2, v, 0.04, h1 - h0, 0.14, brown, null, 'wood')
    b.box(edge + sd * 0.03, y0 + h1, 0, 0.05, 0.2, 2 * L, brown, null, 'wood')
  }
  // The ground-floor rooms: a plastered wall with doors, under the gallery.
  b.box(edge - sd * 0.05, y0 + 1.45, 0, 0.1, 2.9, 2 * L, 0xe0d2b4, null, 'plaster')
  for (let v = -L + 2; v < L - 1; v += 4) b.box(edge - sd * 0.12, y0 + 1.0, v, 0.05, 2.0, 0.9, 0x3a2c20, null, 'wood')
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

// The great inns of Long Southwark keep their yards as lanes in the plan
// (borough.js). Dress the open ground beside each yard lane.
function borough(g, add, context) {
  for (const [name, title] of [['White Hart Yard', 'The White Hart'], ['George Yard', 'The George'], ['Tabard Yard', 'The Tabard']]) {
    const spots = g.beside(name, { w: 2.6, d: 2.4, gap: 0.5, step: 2, r: 0.2, street: 0.3 })
    const items = []
    for (const kind of ['block', 'trough', 'dung', 'hay', 'pump']) {
      const f = spots.find((p) => g.fits(p, 0.2, 0.3))
      if (!f) break
      g.take(f, 0.6)
      items.push({ ...f, kind })
    }
    if (!items.length) continue
    const cx = items.reduce((s, p) => s + p.x, 0) / items.length, cz = items.reduce((s, p) => s + p.z, 0) / items.length
    let spread = 0
    for (const p of items) spread = max(spread, hypot(p.x - cx, p.z - cz) + 2)
    const road = context.plan.roads.find((r) => r.name === name)
    add({
      x: cx, z: cz, a: 0, w: 2 * spread, d: 2 * spread, id: 'inn-' + name.split(' ')[0].toLowerCase(), name: title, kind: 'innyard',
      range: 120, spread: true, loose: items, build: yardThings,
      solid: items.map((p) => ({ x: p.x, z: p.z, a: p.a, w: 1.6, d: 1.6 })),
      spots: [{ kind: 'innyard', inn: title, x: road.points[1][0], z: road.points[1][1], a: 0, r: 8, playing: false,
        wagons: [road.points[road.points.length - 1]], gate: road.points[0] }],
    })
  }
}

function* yardThings(S, r) {
  const { s } = S
  for (const it of s.loose) {
    const u = it.x - s.x, v = it.z - s.z, y = S.y(u, v)
    if (it.kind === 'pump') pump(S, u, v, it.a, r)
    if (it.kind === 'block') {
      S.b.local(u, y, v, it.a, () => { for (let k = 0; k < 3; k++) S.b.box(0, 0.15 + k * 0.25, -k * 0.3, 1.0, 0.3, 1.2 - k * 0.3, shade(colour.stone, 0.9 + 0.05 * k), null, 'stone') })
      S.mark(u, y + 0.5, v, 0.7, notes.block)
    }
    if (it.kind === 'trough') {
      S.b.local(u, y, v, it.a + PI / 2, () => {
        S.b.box(0, 0.35, 0, 0.7, 0.5, 2.2, 0x5e4c3a, null, 'wood')
        S.b.box(0, 0.58, 0, 0.5, 0.03, 2.0, 0x39413a, null, 'base')
      })
      S.mark(u, y + 0.5, v, 1, notes.trough)
    }
    if (it.kind === 'dung') {
      mound(S, u, v, 2.2, 0.8, 2.0, colour.dung, r(), 'ground')
      S.mark(u, y + 0.5, v, 1.1, notes.dung)
    }
    if (it.kind === 'hay') {
      mound(S, u, v, 2.2, 1.3, 1.8, colour.hay, r(), 'straw')
      S.mark(u, y + 0.8, v, 1.1, notes.hay)
    }
  }
  yield
}
