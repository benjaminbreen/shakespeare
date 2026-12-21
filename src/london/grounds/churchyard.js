// Churchyards beside the parish churches. See notes/grounds.md.
import { colour, note, patch, mound, post, shade, sides, tub } from './kit.js'
import { walls } from './fields.js'

const { sin, cos, PI, floor, hypot, atan2, abs, max, min } = Math

const notes = {
  yard: note('Burial', 'A churchyard', 'Most Londoners were buried in their parish churchyard, the better sort inside the church. Graves were dug and dug again; a grave was a mound of earth, and few had any marker.'),
  rail: note('Burial', 'A grave board', 'A board between two posts over a grave, sometimes cut with initials and a year. Upright headstones were still rare.'),
  ledger: note('Burial', 'A ledger stone', 'A flat slab over a vault or grave, cut with a name and a text, for those who could pay for it.'),
  cross: note('Monument', 'The churchyard cross', 'The cross on its steps lost its head at the Reformation. The stump and steps remained, a place to sit and to post notices.'),
  yew: note('Tree', 'Yew', 'Taxus baccata', 'An evergreen of churchyards, slow-growing and long-lived. Its wood made the best longbows, though most bow staves were imported.'),
  elm: note('Tree', 'Elm', 'Ulmus', 'The common tree of London’s churchyards and field edges.'),
  fresh: note('Burial', 'Fresh graves', 'In the plague summer of 1593 the parish clerks counted over ten thousand plague burials in the City and liberties. The churchyards filled, and graves were dug shallow and close.'),
  open: note('Burial', 'An open grave', 'The sexton dug by the day. The plague orders asked for graves six feet deep; parishes often could not manage it.'),
  bones: note('Burial', 'A bone house', 'Bones turned up in digging new graves were gathered into a charnel. This one is our guess at a small parish bone house.'),
  well: note('Water', 'A well', 'A common well with a windlass. Stow names many wells in and about the City.'),
  gate: note('Burial', 'A churchyard gate', 'A gate with a little roof, where the bearers rested the coffin and the priest met the burial.'),
}

const wished = {
  'church:giles': { plague: true, bones: true, big: true },
  'church:botolph': { plague: true, big: true },
  'church:sepulchre': { plague: true, bones: true, big: true },
  'church:andrew': { plague: true, big: true },
  'church:bride': { plague: true },
  'church:olaveS': { plague: true },
  'church:george': { plague: true },
  'church:magdalen': {},
}

export function plan(g, add, context) {
  for (const p of context.plan.buildings) {
    if (!/^church:/.test(p.kind)) continue
    const k = wished[p.kind] || {}
    // Try a yard along each side, deeper first, and keep the largest.
    let best = null
    for (const side of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const long = side[0] === 0 ? p.width : p.depth
      for (const deep of [16, 13, 10, 8, 6.5, 5]) {
        for (const span of [1.3, 1.0, 0.75, 0.55]) {
          for (const shift of [0, -0.25, 0.25, -0.5, 0.5])
          for (const gap of [1.4, 3, 5]) {
            const w = long * span
            const off = (side[0] === 0 ? p.depth : p.width) / 2 + gap + deep / 2
            const u = side[0] * off + (side[0] === 0 ? shift * long : 0)
            const v = side[1] * off + (side[1] === 0 ? shift * long : 0)
            const c = cos(p.angle), s = sin(p.angle)
            const f = {
              x: p.x + u * c + v * s, z: p.z - u * s + v * c,
              a: p.angle + (side[0] === 0 ? 0 : PI / 2), w, d: deep,
            }
            const area = w * deep
            if (best && area <= best.area) continue
            if (g.fits(f, 0.2, 0.5)) best = { ...f, area, side }
          }
        }
      }
    }
    // Otherwise the nearest open plot of ground: by 1593 several parishes
    // buried in a detached yard or a strip behind the houses.
    if (!best) {
      const f = g.seek({ x: p.x, z: p.z, a: p.angle, w: 10, d: 8 }, { reach: 26, step: 2, shrink: [1, 0.8, 0.6] })
      if (f) best = { ...f, area: f.w * f.d }
    }
    if (!best) continue
    g.take(best, 0.6)
    // The gate goes on the side nearest a street, or the far side.
    const toward = gateSide(context.plan, best)
    const f = { ...best, a: best.a + toward }
    if (toward === PI / 2 || toward === -PI / 2) [f.w, f.d] = [f.d, f.w]
    add({
      ...f, id: 'yard-' + p.kind.split(':')[1], name: p.name + ' churchyard', kind: 'churchyard', church: p.kind,
      range: 140, opts: k, build: churchyard, solid: walls(f, 2.2), door: true,
      spots: [{ kind: 'churchyard', church: p.name, x: f.x, z: f.z, a: f.a, r: max(f.w, f.d) / 2, plague: !!k.plague }],
    })
  }
}

// The turn (0, PI/2, PI, -PI/2) that puts the gate (+z) towards a street.
function gateSide(plan, f) {
  let best = 0, dist = Infinity
  for (const t of [0, PI, PI / 2, -PI / 2]) {
    const a = f.a + t
    const half = t === 0 || t === PI ? f.d / 2 : f.w / 2
    for (let k = 1; k < 12; k++) {
      const x = f.x + sin(a) * (half + k), z = f.z + cos(a) * (half + k)
      if (plan.street(x, z, 0)) {
        if (k < dist) { dist = k; best = t }
        break
      }
    }
  }
  return best
}

function* churchyard(S, r) {
  const { s } = S
  const w = s.w / 2, d = s.d / 2, o = s.opts
  patch(S, -w, w, -d, d, colour.turf, 0.013, 3, 'ground', 0.16)
  // A worn path from the gate.
  patch(S, -0.9, 0.9, d - 4, d, colour.trodden, 0.02, 2)
  yield
  // A low wall of ragstone with a coping, and a gate with a little roof.
  const wall = 0xa59b88
  for (const [p, q] of [[[-w, -d], [w, -d]], [[-w, -d], [-w, d]], [[w, -d], [w, d]], [[-w, d], [-1.1, d]], [[1.1, d], [w, d]]]) {
    const len = hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(len / 2.4))
    const along = p[0] === q[0]
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, u = p[0] + (q[0] - p[0]) * t, v = p[1] + (q[1] - p[1]) * t
      const y = S.y(u, v)
      S.b.box(u, y + 0.5, v, along ? 0.45 : len / n + 0.02, 1.2, along ? len / n + 0.02 : 0.45, shade(wall, 0.92 + 0.1 * r()), null, 'stone')
      S.b.box(u, y + 1.14, v, along ? 0.55 : len / n + 0.04, 0.1, along ? len / n + 0.04 : 0.55, 0xc3b8a2, null, 'stone')
    }
  }
  {
    const y = S.y(0, d)
    for (const u of [-1.1, 1.1]) S.b.box(u, y + 1.1, d, 0.2, 2.2, 0.2, colour.oakGrey, null, 'wood')
    for (const sd of sides) S.b.face([-1.6, y + 2.2, d + sd * 0.8], [1.6, y + 2.2, d + sd * 0.8], [1.6, y + 2.9, d], [-1.6, y + 2.9, d], colour.tile, 'tiles', [1.4, 0.6])
    S.b.box(0, y + 2.2, d, 2.4, 0.14, 0.14, colour.oakGrey, null, 'wood')
    // The gate stands open.
    S.b.box(-0.6, y + 0.6, d + 0.55, 0.06, 1.1, 1.0, colour.oakGrey, [0, 0, 0], 'wood')
    S.mark(0, y + 1.4, d, 1.2, notes.gate, 1)
  }
  yield
  // Graves in rough rows, oldest sunk into the grass, with a few boards
  // and ledger stones. In a plague parish, a band of fresh earth.
  const fresh = o.plague ? -d + (2 * d) * 0.62 : Infinity
  let rails = 0, ledgers = 0
  for (let v = -d + 1.4; v < d - 2.2; v += 2.0 + r() * 0.5) {
    for (let u = -w + 1.1 + r() * 0.5; u < w - 0.9; u += 1.1 + r() * 0.7) {
      if (abs(u) < 1.3 && v > d - 5) continue
      if (r() < 0.42) continue
      const a = (r() - 0.5) * 0.15
      if (v > fresh) {
        mound(S, u, v, 0.8, 0.32, 1.9, shade(colour.fresh, 0.85 + 0.25 * r()), a)
        continue
      }
      mound(S, u, v + (r() - 0.5) * 0.4, 0.7 + 0.15 * r(), 0.08 + 0.12 * r(), 1.6 + 0.4 * r(), shade(colour.turf, 0.8 + 0.25 * r()), a + (r() - 0.5) * 0.2)
      if (r() < 0.12 && rails < 6) {
        rails++
        const y = S.y(u, v)
        for (const t of [-0.8, 0.8]) S.b.box(u, y + 0.35, v + t, 0.08, 0.7, 0.08, colour.oakGrey, null, 'wood')
        S.b.box(u, y + 0.55, v, 0.04, 0.22, 1.7, shade(colour.oakGrey, 0.85), [0, a, 0], 'wood')
        if (rails === 1) S.mark(u, y + 0.5, v, 0.9, notes.rail)
      } else if (r() < 0.05 && ledgers < 3 && v < -d / 2) {
        ledgers++
        const y = S.y(u, v)
        S.b.box(u, y + 0.08, v, 0.9, 0.14, 1.9, shade(colour.stone, 0.85 + 0.15 * r()), [0, a, 0], 'stone')
        S.b.box(u, y + 0.155, v - 0.3, 0.5, 0.01, 0.6, 0x6e665a, [0, a, 0], 'base')
        if (ledgers === 1) S.mark(u, y + 0.2, v, 0.9, notes.ledger)
      }
    }
  }
  S.mark(0, S.y(0, 0) + 0.3, 0, max(w, d), notes.yard)
  yield
  if (o.plague) {
    // An open grave at the edge with its spoil, a spade and a plank.
    const u = w - 1.6, v = d - 3, y = S.y(u, v)
    S.b.box(u, y + 0.005, v, 0.75, 0.01, 1.9, 0x1d1813, null, 'base')
    for (const sd of sides) S.b.box(u + sd * 0.4, y - 0.4, v, 0.04, 0.8, 1.9, colour.clay, null, 'ground')
    mound(S, u - 1.0, v, 0.7, 0.55, 1.9, colour.clay, 0)
    S.b.rod([u - 0.9, y + 0.3, v + 0.6], [u - 1.1, y + 1.4, v + 0.75], 0.02, colour.ash)
    S.b.box(u - 0.88, y + 0.25, v + 0.58, 0.2, 0.28, 0.03, 0x4c4038, [0.2, 0.4, 0], 'base')
    S.mark(u, y + 0.2, v, 1, notes.open)
    S.mark(0, S.y(0, fresh + 2) + 0.3, fresh + 2, 2, notes.fresh)
  }
  // The stump of the cross on its steps.
  {
    const u = -w / 3, v = -d / 4, y = S.y(u, v)
    for (let k = 0; k < 3; k++) S.b.box(u, y + 0.15 + k * 0.28, v, 2.2 - k * 0.6, 0.3, 2.2 - k * 0.6, shade(colour.stone, 0.9 + 0.05 * k), null, 'stone')
    S.b.box(u, y + 1.2, v, 0.34, 0.9, 0.34, colour.stone, [0, 0.4, 0], 'stone')
    S.b.box(u, y + 1.68, v, 0.3, 0.08, 0.3, 0x9a907e, [0.2, 0.4, 0.15], 'stone')
    S.mark(u, y + 0.9, v, 1, notes.cross, 0.6)
  }
  yield
  // A yew or an elm.
  {
    const u = w - 2.2, v = -d + 2.2, y = S.y(u, v)
    if (r() < 0.6) {
      S.b.cyl(u, y + 1, v, 0.32, 0.45, 2, 0x5a3e2c, 8, null, 'wood')
      for (let k = 0; k < 9; k++) {
        const t = k * 2.4, dd = 0.4 + 0.9 * r(), h = 1.8 + 2.4 * (k / 9)
        S.b.oval(u + cos(t) * dd, y + h, v + sin(t) * dd, 2.2 - k * 0.12, 1.5, 2.1 - k * 0.12, shade(colour.yew, 0.8 + 0.4 * r()), [0, t, 0])
      }
      S.mark(u, y + 2.5, v, 2, notes.yew, 1.5)
    } else {
      S.b.cyl(u, y + 2.5, v, 0.3, 0.45, 5, 0x5a4a3a, 8, null, 'wood')
      for (let k = 0; k < 7; k++) {
        const t = k * 2.4, dd = 0.8 + 1.4 * r(), h = 5 + 2.5 * r()
        S.b.oval(u + cos(t) * dd, y + h, v + sin(t) * dd, 2.6, 2, 2.6, shade(0x7d7a3a, 0.8 + 0.4 * r()), [0, t, 0])
      }
      S.mark(u, y + 4, v, 2.5, notes.elm, 2)
    }
  }
  if (o.bones) {
    // A small bone house against the back wall.
    const u = -w + 2, v = -d + 1.6, y = S.y(u, v)
    S.b.box(u, y + 1.1, v, 2.6, 2.2, 2, 0xa59b88, null, 'stone')
    for (const sd of sides) S.b.face([u - 1.5, y + 2.2, v + sd * 1.2], [u + 1.5, y + 2.2, v + sd * 1.2], [u + 1.5, y + 3, v], [u - 1.5, y + 3, v], colour.tile, 'tiles', [1.4, 0.6])
    S.b.box(u, y + 0.75, v + 1.01, 0.8, 1.4, 0.04, 0x2a221b, null, 'base')
    for (let k = 0; k < 5; k++) S.b.box(u - 0.3 + 0.15 * k, y + 0.04, v + 1.3, 0.22, 0.04, 0.05, 0xe2d8c0, [0, k, 0], 'base')
    S.mark(u, y + 1.2, v, 1.4, notes.bones, 1)
  }
  if (o.big) {
    // A well by the path.
    const u = 2.6, v = d - 3.5, y = S.y(u, v)
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * 2 * PI
      S.b.box(u + 0.5 * sin(t), y + 0.35, v + 0.5 * cos(t), 0.32, 0.72, 0.18, i % 2 ? 0xa99c85 : 0xb3a68f, [0, t, 0], 'stone')
    }
    S.b.cyl(u, y + 0.64, v, 0.42, 0.42, 0.02, 0x22231f, 10)
    for (const sd of sides) S.b.box(u + sd * 0.65, y + 0.9, v, 0.12, 1.8, 0.12, colour.oakGrey, null, 'wood')
    S.b.rod([u - 0.72, y + 1.45, v], [u + 0.72, y + 1.45, v], 0.08, 0x7a6550, 8)
    S.b.box(u, y + 1.85, v, 1.6, 0.08, 0.3, 0x6e604f, null, 'wood')
    tub(S, u + 0.7, y, v + 0.6, 0.2, 0.3, 0x5c4732)
    S.mark(u, y + 0.6, v, 0.7, notes.well)
  }
}
