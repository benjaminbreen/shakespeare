// Moorfields and Finsbury Field, north of the wall. See notes/grounds.md.
//
// The game's plan gives the true Moorfields, between Moorgate and
// Bishopsgate, to the Bishopsgate district. What is left here is the
// corner by Moorgate, where the laundresses lay their linen and the City
// buried in the New Churchyard, and the wide fields to the north, where
// the archers shot, the tenters stood and the windmills turned on the
// mounds.
import { linen } from '../../places/line-cloth.js'
import { fronted } from '../../things/labels.js'
import { colour, note, patch, blot, mound, post, railing, hedge, laid, tub, cord, shed, sides, shade, basket } from './kit.js'

const { sin, cos, PI, floor, hypot, atan2, abs } = Math

const notes = {
  bleach: note('Field', 'Linen laid to bleach', 'Laundresses carried washing out to Moorfields and laid it on the grass to whiten in the sun and dew, pegged down against the wind. The Copperplate map of the 1550s shows the sheets set out in rows.'),
  lines: note('Household', 'Linen drying', 'Shirts, smocks and sheets hung on cords between poles. Washing was done with lye of wood ash, then beaten and rinsed.'),
  buck: note('Vessel', 'A buck tub', 'The great tub in which linen was steeped in lye, called bucking. The buck-basket carried it to and from the field.'),
  tenters: note('Trade', 'Tenters', 'Woollen cloth was stretched wet on these frames to dry straight and to its full length, held by the iron tenterhooks along the rails. To be on tenterhooks is to be stretched so.'),
  butts: note('Archery', 'Butts', 'Banks of turf with a mark pinned to the face. By statute every man under sixty was to own a bow and practise; Finsbury Field was the common ground for it, and the archers complained of the enclosures that stopped their shooting.'),
  mark: note('Archery', 'A standing mark', 'Finsbury Field was set with painted marks, each with its own name, at long distances from each other. Archers shot at them in turn across the field, at rovers.'),
  mill: note('Mill', 'A windmill', 'A post mill: the whole body turns on one great post to face the wind. Stow tells how more than a thousand cartloads of bones from the charnel of Paul’s were laid in Finsbury Field, and three windmills were set on the mound they made.'),
  dogs: note('Kennel', 'The Dog House', 'The kennel of the City’s Common Hunt, whose hounds hunted with the Lord Mayor. The maps of the 1550s mark it in the fields beyond Moorgate.'),
  ditch: note('Water', 'The town ditch', 'The ditch outside the wall took the City’s filth as well as its water, and was cleansed now and again at great cost. Planks crossed it where people went to the fields.'),
  bridge: note('Water', 'A plank bridge', 'Two or three planks laid over the ditch, with a hand rail on one side if you were lucky.'),
  gate: note('Field', 'A field gate', 'Cattle going in and out had trodden the gateway to mire.'),
  newyard: note('Burial', 'The New Churchyard', 'Ground by Bethlem given by the City in 1569 for burials when the parish churchyards were full. In the plague of 1593 it was in daily use, and graves were dug in rows.'),
  grave: note('Burial', 'A new grave', 'Fresh earth. The plague dead were to be buried deep and at night or early morning, and their clothes and bedding burnt or aired.'),
  bier: note('Burial', 'A bier', 'A frame with handles on which a coffin or a body in its shroud was carried to the grave. Many poor were buried without a coffin.'),
  lime: note('Burial', 'Lime', 'Quicklime thrown into plague graves to hasten the flesh away. The parish clerks kept count of the dead for the weekly bill.'),
  hedge: note('Hedge', 'Quickset hedge', 'Hawthorn set close and laid to make a stock-proof fence. In 1514 the Londoners had filled the ditches and thrown down the hedges that closed their old fields.'),
  sheet: note('Household', 'Linen on the hedge', 'Smaller pieces were spread to dry on the hedges, where the thorns held them.'),
}

// --- Planning -------------------------------------------------------------

export function plan(g, add) {
  // The bleaching ground by Moorgate.
  const bleach = g.seek({ x: 197, z: 80, a: 0.35, w: 16, d: 22 }, { reach: 14, shrink: [1, 0.85, 0.72, 0.6] })
  if (bleach) add({ ...bleach, id: 'moor-bleach', name: 'Moorfields, the bleaching ground', kind: 'linen', range: 150, build: bleachGround, spots: [{ kind: 'linen', x: bleach.x, z: bleach.z, a: bleach.a, r: Math.max(bleach.w, bleach.d) / 2 }] })
  // The New Churchyard by Bethlem.
  const yard = g.seek({ x: 202, z: 104, a: 0.4, w: 12, d: 11 }, { reach: 12, shrink: [1, 0.8, 0.65] })
  if (yard) add({ ...yard, id: 'new-churchyard', name: 'The New Churchyard', kind: 'churchyard', range: 130, build: newChurchyard, solid: walls(yard, 2), door: true, spots: [{ kind: 'churchyard', x: yard.x, z: yard.z, a: yard.a, r: Math.max(yard.w, yard.d) / 2, plague: true }] })
  // A second bleaching ground and the drying hedge, in the north field.
  const north = g.seek({ x: 330, z: 90, a: 0, w: 20, d: 26 }, { reach: 26, shrink: [1, 0.8, 0.65] })
  if (north) add({ ...north, id: 'finsbury-bleach', name: 'Finsbury, the drying ground', kind: 'linen', range: 150, build: bleachGround, spots: [{ kind: 'linen', x: north.x, z: north.z, a: north.a, r: Math.max(north.w, north.d) / 2 }] })
  // Tenter grounds: rows of frames.
  for (const [id, x, z, a] of [['tenters-a', 380, 104, PI / 2], ['tenters-b', 300, 92, 0.2]]) {
    const t = g.seek({ x, z, a, w: 24, d: 11 }, { reach: 30, shrink: [1, 0.8], turns: [0, PI / 2] })
    if (t) add({ ...t, id, name: 'Tenter ground', kind: 'tenters', range: 160, build: tenterGround, solid: tenterRows(t), spots: [{ kind: 'tenters', x: t.x, z: t.z, a: t.a, r: Math.max(t.w, t.d) / 2 }] })
  }
  // Pairs of butts facing each other across the field.
  const butts = g.seek({ x: 395, z: 62, a: 0, w: 52, d: 14 }, { reach: 30, shrink: [1, 0.85, 0.7], turns: [0, 0.3, -0.3] })
  if (butts) add({ ...butts, id: 'finsbury-butts', name: 'Finsbury Field, the butts', kind: 'butts', range: 190, build: buttsGround, solid: buttBanks(butts), spots: [{ kind: 'butts', x: butts.x, z: butts.z, a: butts.a, r: butts.w / 2, ends: buttEnds(butts) }] })
  // Windmills on the bone mound.
  const mill = g.seek({ x: 418, z: -40, a: 0.2, w: 46, d: 14 }, { reach: 40, shrink: [1, 0.9] })
  if (mill) add({ ...mill, id: 'finsbury-mills', name: 'Finsbury, the windmills', kind: 'mills', range: 420, build: millMound, solid: [-1, 0, 1].map((k) => ({ x: mill.x, z: mill.z, a: mill.a, w: 5, d: 5, off: [k * (mill.w / 2 - 6), 0] })), turning: true })
  // The Common Hunt's kennel.
  const dogs = g.seek({ x: 340, z: 20, a: 0, w: 16, d: 12 }, { reach: 36, shrink: [1, 0.85] })
  if (dogs) add({ ...dogs, id: 'dog-house', name: 'The Dog House', kind: 'kennel', range: 140, build: dogHouse, solid: [{ x: dogs.x, z: dogs.z, a: dogs.a, w: dogs.w, d: dogs.d, top: 4.5 }], spots: [{ kind: 'kennel', x: dogs.x, z: dogs.z, a: dogs.a, r: Math.max(dogs.w, dogs.d) / 2, hounds: true }] })
  // Standing marks across the north field.
  const marks = []
  for (const [x, z] of [[372, 44], [408, 30], [425, 86], [358, 106], [415, 112], [400, -48], [425, -12]]) {
    const m = g.seek({ x, z, a: 0, w: 1.2, d: 1.2 }, { reach: 8, step: 2, turns: [0] })
    if (m) marks.push(m)
  }
  if (marks.length) {
    const cx = marks.reduce((s, m) => s + m.x, 0) / marks.length, cz = marks.reduce((s, m) => s + m.z, 0) / marks.length
    add({ x: cx, z: cz, a: 0, w: 1, d: 1, id: 'finsbury-marks', name: 'Finsbury Field, the marks', kind: 'marks', range: 120, at: marks, build: standingMarks, solid: marks.map((m) => ({ x: m.x, z: m.z, a: 0, w: 0.5, d: 0.5 })), spread: 80 })
  }
  // A hedge with a cattle gate between the fields.
  const gate = g.seek({ x: 352, z: 56, a: PI / 2, w: 30, d: 3 }, { reach: 20, turns: [0], shrink: [1, 0.8, 0.6] })
  if (gate) add({ ...gate, id: 'field-gate', name: 'A field gate', kind: 'gate', range: 120, build: fieldGate, solid: hedgeSolids(gate) })
}

// A walled yard leaves a gate on its +z side.
function walls(f, gap) {
  const t = 0.5
  return [
    { x: f.x, z: f.z, a: f.a, w: f.w, d: t, off: [0, -f.d / 2] },
    { x: f.x, z: f.z, a: f.a, w: t, d: f.d, off: [-f.w / 2, 0] },
    { x: f.x, z: f.z, a: f.a, w: t, d: f.d, off: [f.w / 2, 0] },
    { x: f.x, z: f.z, a: f.a, w: f.w / 2 - gap / 2, d: t, off: [-(f.w / 4 + gap / 4), f.d / 2] },
    { x: f.x, z: f.z, a: f.a, w: f.w / 2 - gap / 2, d: t, off: [f.w / 4 + gap / 4, f.d / 2] },
  ]
}
export { walls }
function tenterRows(f) {
  const out = []
  for (const v of rows(f)) out.push({ x: f.x, z: f.z, a: f.a, w: f.w - 2, d: 0.4, off: [0, v] })
  return out
}
const rows = (f) => {
  const n = Math.max(1, floor((f.d - 1) / 3.4))
  return Array.from({ length: n }, (_, i) => -f.d / 2 + 1.2 + i * 3.4)
}
function buttEnds(f) {
  return sides.map((s) => [f.x + cos(f.a) * s * (f.w / 2 - 2), f.z - sin(f.a) * s * (f.w / 2 - 2)])
}
function buttBanks(f) {
  const out = []
  for (const s of sides) for (const v of [-3.4, 3.4]) out.push({ x: f.x, z: f.z, a: f.a, w: 2.6, d: 3.8, off: [s * (f.w / 2 - 1.2), v] })
  return out
}
function hedgeSolids(f) {
  return [
    { x: f.x, z: f.z, a: f.a, w: f.w / 2 - 2, d: 1.4, off: [-(f.w / 4 + 1), 0] },
    { x: f.x, z: f.z, a: f.a, w: f.w / 2 - 2, d: 1.4, off: [f.w / 4 + 1, 0] },
  ]
}

// --- Building -------------------------------------------------------------

function* bleachGround(S, r) {
  const { s } = S
  const W = s.w, D = s.d
  // Grass worn by feet, and a path across.
  // A path trodden across, and bare patches where the tubs stand.
  for (let v = -D / 2; v < D / 2; v += 2.2) blot(S, (r() - 0.5) * 0.4, v, 0.9, 1.5, shade(colour.trodden, 0.9 + 0.15 * r()), 0.02, r, 9)
  yield
  // Rows of sheets pegged on the grass.
  const cols = floor((W - 2) / 3.6)
  for (let i = 0; i < cols; i++) {
    const u = -W / 2 + 1.6 + i * 3.6 + 1.2
    if (abs(u) < 1.6) continue
    for (let v = -D / 2 + 2; v < D / 2 - 5; v += 2.6) {
      if (r() < 0.18) continue
      const w = 1.6 + r() * 0.8, d = 1.4 + r() * 0.6
      laid(S, u + (r() - 0.5) * 0.8, v + 1 + (r() - 0.5) * 0.5, w, d, (r() - 0.5) * 0.5, r() < 0.7 ? colour.linen : r() < 0.5 ? colour.holland : colour.lockram, r)
    }
  }
  S.mark(0, S.y(0, 0) + 0.1, -D / 4, 3, notes.bleach)
  yield
  // Two drying lines on forked poles at the far side.
  for (const k of [0, 1]) {
    const v = D / 2 - 1.5 - k * 2.4, u0 = -W / 2 + 1.5, u1 = W / 2 - 1.5
    const n = 3
    let last = null
    for (let i = 0; i <= n; i++) {
      const u = u0 + ((u1 - u0) * i) / n
      if (abs(u) < 1.2) continue
      post(S, u, v, 2.05, 0.08, colour.ash, (r() - 0.5) * 0.05)
      const top = [u, S.y(u, v) + 1.92, v]
      if (last && hypot(top[0] - last[0], top[2] - last[2]) < 9) {
        cord(S, last, top, 0.12)
        const curve = (t) => {
          const f = t / hypot(top[0] - last[0], top[2] - last[2])
          return [last[0] + (top[0] - last[0]) * f, last[1] + (top[1] - last[1]) * f - sin(PI * f) * 0.12, last[2] + (top[2] - last[2]) * f]
        }
        const span = hypot(top[0] - last[0], top[2] - last[2])
        // By turns a sheet, a shirt and a smock.
        let turn = i
        for (let t = 0.3; t < span - 0.9; t += 0.25 + r() * 0.3) {
          const kind = turn++ % 3, shirt = kind > 0
          const w = shirt ? 0.8 : 0.7 + r() * 0.5
          if (t + w > span - 0.2) break
          linen(S.b, curve, t, w, kind === 2 ? 1.12 : shirt ? 0.78 : 1 + r() * 0.3, r() < 0.8 ? colour.linen : colour.holland, colour.lockram, shirt)
          t += w
        }
      }
      last = top
    }
  }
  for (const s of [-1, 1]) fronted(S.b, S.mark((s * W) / 3.4, S.y((s * W) / 3.4, D / 2 - 1.5) + 1.35, D / 2 - 1.5, 1.5, notes.lines), true)
  yield
  // The laundresses' gear: a buck tub, a basket and a beetle.
  const u = W / 2 - 1.5, v = -D / 2 + 1.5, y = S.y(u, v)
  tub(S, u, y, v, 0.5, 0.6, 0x6e5136, 0x8a8f86)
  S.b.box(u + 0.8, y + 0.2, v + 0.3, 0.9, 0.4, 0.55, 0xa57a45, [0, 0.4, 0], 'wood')
  S.b.box(u + 0.8, y + 0.45, v + 0.3, 0.8, 0.12, 0.45, colour.linen, [0, 0.4, 0], 'cloth')
  S.b.rod([u - 0.7, y + 0.04, v + 0.5], [u - 0.2, y + 0.1, v + 0.9], 0.035, colour.ash)
  S.b.box(u - 0.75, y + 0.06, v + 0.45, 0.12, 0.12, 0.3, colour.ash, [0, 0.8, 0], 'wood')
  S.mark(u, y + 0.4, v, 0.6, notes.buck)
  // A hedge on one side with smaller pieces spread on it.
  hedge(S, [-W / 2 - 0.5, -D / 2 + 1], [-W / 2 - 0.5, D / 2 - 6], r, { h: 1.3 })
  for (let v2 = -D / 2 + 2; v2 < D / 2 - 7; v2 += 2.2) {
    if (r() < 0.35) continue
    const y2 = S.y(-W / 2, v2)
    const x0 = -W / 2 - 0.5
    S.b.face([x0 - 0.45, y2 + 1.25, v2 - 0.45], [x0 - 0.45, y2 + 1.25, v2 + 0.45], [x0 + 0.1, y2 + 1.5, v2 + 0.5], [x0 + 0.1, y2 + 1.5, v2 - 0.5], colour.linen, 'cloth', [2, 1.4])
    S.b.face([x0 + 0.1, y2 + 1.5, v2 - 0.5], [x0 + 0.1, y2 + 1.5, v2 + 0.5], [x0 + 0.6, y2 + 1.05, v2 + 0.45], [x0 + 0.6, y2 + 1.05, v2 - 0.45], shade(colour.linen, 0.95), 'cloth', [2, 1.4])
  }
  S.mark(-W / 2, S.y(-W / 2, 0) + 1, 0, 1.2, notes.sheet)
}

function* tenterGround(S, r) {
  const { s } = S
  for (const v of rows(s)) for (let u = -s.w / 2 + 2; u < s.w / 2 - 1; u += 3) blot(S, u, v + 0.8, 1.8, 0.9, shade(colour.trodden, 0.9 + 0.2 * r()), 0.02, r, 8)
  yield
  const dyes = [0x2f4466, 0x6b2a26, 0x3e4f2e, 0x8a6f4f, 0xd8cdb6, 0x5b3d5e, 0x2c3b52]
  for (const v of rows(s)) {
    const len = s.w - 2, n = Math.round(len / 2.6)
    for (let i = 0; i <= n; i++) post(S, -len / 2 + (len * i) / n, v, 1.75, 0.1, colour.oakGrey)
    const yl = (u) => S.y(u, v)
    // Top and bottom rails with the cloth stretched between them.
    for (const h of [0.45, 1.6]) S.b.beam([-len / 2, yl(-len / 2) + h, v], [len / 2, yl(len / 2) + h, v], 0.08, 0.07, colour.oakGrey)
    let u = -len / 2 + 0.3
    while (u < len / 2 - 3) {
      const piece = Math.min(len / 2 - 0.3 - u, 6 + r() * 8)
      if (r() < 0.8) {
        const dye = dyes[floor(r() * dyes.length)]
        const steps = Math.ceil(piece / 2)
        for (let k = 0; k < steps; k++) {
          const a = u + (piece * k) / steps, b = u + (piece * (k + 1)) / steps
          S.b.face([a, yl(a) + 0.5, v], [b, yl(b) + 0.5, v], [b, yl(b) + 1.55, v], [a, yl(a) + 1.55, v], shade(dye, 0.95 + 0.1 * (k % 2)), 'cloth', [(b - a) / 0.54, 2])
        }
        // The hooks along the top rail.
        for (let t = u; t < u + piece; t += 0.35) S.b.box(t, yl(t) + 1.57, v + 0.05, 0.015, 0.05, 0.03, colour.iron, null, 'base')
      }
      u += piece + 0.6
    }
    yield
  }
  S.mark(0, S.y(0, 0) + 1, 0, 3, notes.tenters, 1)
}

function* buttsGround(S, r) {
  const { s } = S
  // Trodden ground at each end where the archers stand and gather.
  for (const sd of sides) blot(S, sd * (s.w / 2 - 6), 0, 3.5, 5, colour.trodden, 0.02, r, 12)
  yield
  for (const side of sides) {
    const u = side * (s.w / 2 - 1.2)
    for (const v of [-3.4, 3.4]) {
      // A bank of turves, battered back, the face towards the other end.
      const y = S.y(u, v)
      S.b.local(u, y, v, side > 0 ? -PI / 2 : PI / 2, () => {
        const w = 3.6, d = 2.4, h = 2.5
        for (let k = 0; k < 7; k++) {
          const t = k / 7, hh = h * (k + 1) / 7
          S.b.box(0, hh - h / 14, -t * 0.35, w - t * 0.4, h / 7 + 0.01, d - t * 0.7, shade(k % 2 ? colour.turf : colour.turfDark, 0.9 + 0.1 * r()), null, 'ground')
        }
        // The white mark pinned at the centre of the face.
        S.b.cyl(0, h * 0.55, d / 2 - 0.05, 0.22, 0.22, 0.03, 0xf0ead8, 12, [PI / 2, 0, 0])
        S.b.cyl(0, h * 0.55, d / 2 - 0.035, 0.04, 0.04, 0.03, 0x2b2520, 8, [PI / 2, 0, 0])
        // Spent arrows in and before the butt.
        for (let i = 0; i < 5; i++) {
          const x = (r() - 0.5) * 1.6, yy = 0.4 + r() * 1.2
          S.b.rod([x, yy, d / 2 - 0.1], [x + (r() - 0.5) * 0.1, yy + 0.15, d / 2 + 0.5], 0.006, 0xb89a6a, 3)
        }
      })
      S.mark(u, y + 1, v, 1.6, notes.butts, 1)
    }
    // A bench and a peg for coats at each end.
    const u2 = side * (s.w / 2 - 5), y2 = S.y(u2, 0)
    S.b.box(u2, y2 + 0.42, 0, 0.35, 0.06, 2, colour.oakGrey, null, 'wood')
    for (const v of [-0.8, 0.8]) S.b.box(u2, y2 + 0.2, v, 0.3, 0.4, 0.08, colour.oakGrey, null, 'wood')
    yield
  }
}

// A post mill without its sails, standing on y = 0 with its breast to +z. The
// shaft leaves it 6.4 m up.
export function postMill(b) {
  // Trestle: cross-trees and quarter bars round the main post.
  for (const q of [0, PI / 2]) b.box(0, 0.15, 0, 4.2, 0.3, 0.3, colour.elm, [0, q, 0], 'wood')
  for (const q of [0, PI / 2, PI, 1.5 * PI]) b.beam([cos(q) * 1.9, 0.3, sin(q) * 1.9], [0, 2.4, 0], 0.22, 0.22, colour.elm)
  b.box(0, 1.8, 0, 0.55, 3.6, 0.55, colour.elm, null, 'wood')
  // The buck: weatherboarded in courses, the oak gone grey, under a
  // boarded roof with a gable at the breast and at the tail.
  for (let k = 0; k < 12; k++)
    b.box(0, 3.55 + k * 0.3, 0, 3.2 + (k % 2) * 0.04, 0.3, 4.4 + (k % 2) * 0.04, shade(0x7b6d5c, 0.9 + 0.16 * ((k * 0.618) % 1)), null, 'wood')
  for (const sd of sides) {
    b.box(sd * 0.84, 7.78, 0, 2.34, 0.08, 4.9, 0x574b3f, [0, 0, -sd * 0.713], 'wood')
    b.box(sd * 1.63, 5.2, 0, 0.1, 3.6, 0.16, 0x5e5246, null, 'wood')
  }
  for (const z of [-2.21, 2.21]) {
    b.face([-1.62, 7.0, z], [1.62, 7.0, z], [0, 8.4, z], [0, 8.4, z], 0x6f6253, 'wood', [2, 1])
    b.face([1.62, 7.0, z], [-1.62, 7.0, z], [0, 8.4, z], [0, 8.4, z], 0x6f6253, 'wood', [2, 1])
  }
  b.box(0, 8.42, 0, 0.14, 0.12, 4.95, 0x4d4338, null, 'wood')
  // The door at the head of the ladder, and a shuttered light above it.
  b.box(0, 4.45, -2.22, 0.85, 1.7, 0.06, 0x3d3229, null, 'wood')
  b.box(0, 6.3, -2.22, 0.5, 0.5, 0.06, 0x3d3229, null, 'wood')
  // The ladder and tail pole at the back.
  b.beam([0, 3.6, -2.2], [0, 0.1, -5.6], 0.3, 0.08, colour.oakGrey)
  for (let k = 1; k < 9; k++) b.box(0, 3.6 - k * 0.4, -2.2 - k * 0.38, 0.9, 0.05, 0.12, colour.oakGrey, null, 'wood')
  for (const sd of sides) b.beam([sd * 0.48, 3.6, -2.2], [sd * 0.48, 0.1, -5.6], 0.08, 0.1, colour.oakGrey)
  b.beam([0, 3.4, -2.2], [0, 0.5, -7.0], 0.18, 0.18, colour.elm)
  // The windshaft stub on the breast.
  b.cyl(0, 6.4, 2.6, 0.28, 0.28, 0.6, colour.elm, 8, [PI / 2, 0, 0])
}

// The sails of each mill turn in the wind; the rest is fixed.
function* millMound(S, r) {
  const { s } = S
  const mills = [-s.w / 2 + 6, 0, s.w / 2 - 6].map((u, i) => [u, (i - 1) * 1.2])
  // A long low mound of earth and bones, grassed over; each mill on a
  // knoll of its own. The ground rises gently enough to walk up.
  const y0 = S.y(0, 0)
  mound(S, 0, 0, s.w * 1.05, 0.9, s.d * 1.1, colour.turfDark, 0)
  for (const [u, v] of mills) mound(S, u, v, 11, 2.0, 10, shade(colour.turf, 0.9), 0)
  S.mill = []
  for (const [u, v] of mills) {
    const y = y0 + 1.85
    const a = 0.6 + r() * 0.5
    S.b.local(u, y, v, a, () => {
      postMill(S.b)
    })
    S.mill.push({ u, v, y: y + 6.4, a, x: 0 })
    S.mark(u, y + 5, v, 3, notes.mill, 3)
    yield
  }
  // The sails, one small mesh each, so they can turn.
  S.sails = S.mill.map((m) => ({ ...m, build: sails }))
}

// Four common sails: a stock, whips and bars, the cloths spread on some.
export function sails(b, r) {
  for (let k = 0; k < 4; k++) {
    const q = (k * PI) / 2
    const c = cos(q), s = sin(q)
    const P = (along, across) => [along * c - across * s, along * s + across * c, 0]
    b.beam(P(0, 0), P(8.6, 0), 0.22, 0.2, 0x5c4a38, 'base')
    for (const across of [-0.1, 1.5]) b.beam(P(1.4, across), P(8.6, across), 0.08, 0.08, 0x6b5843, 'base')
    for (let t = 1.6; t < 8.6; t += 0.7) b.beam(P(t, -0.1), P(t, 1.5), 0.05, 0.05, 0x6b5843, 'base')
    const spread = k % 2 === 0 || r() < 0.5
    if (spread) {
      const z = 0.08
      const a = P(1.5, 0), A = P(8.5, 0), B = P(8.5, 1.45), C = P(1.5, 1.45)
      for (const p of [a, A, B, C]) p[2] = z
      b.face(a, A, B, C, 0xd8ccb0, 'base')
    } else {
      // A furled cloth lies along the whip.
      b.beam(P(1.5, 1.4), P(8.4, 1.4), 0.16, 0.14, 0xcdbf9f, 'base')
    }
  }
  b.cyl(0, 0, 0.1, 0.35, 0.35, 0.4, 0x4b3c2e, 8, [PI / 2, 0, 0], 'base')
}

function* dogHouse(S, r) {
  const { s } = S
  blot(S, 0, 1, s.w / 2, s.d / 2, colour.mud, 0.016, r, 16)
  // The kennel range along the back, boarded and tiled.
  shed(S, 0, -s.d / 2 + 2.2, 0, s.w - 1, 4, 2.6, { roof: 'tiles' })
  yield
  // A paled court before it.
  const w = s.w / 2 - 0.3, d0 = -s.d / 2 + 4.6, d1 = s.d / 2 - 0.3
  for (const [p, q] of [[[-w, d0], [-w, d1]], [[w, d0], [w, d1]], [[-w, d1], [-1, d1]], [[1, d1], [w, d1]]]) {
    const len = hypot(q[0] - p[0], q[1] - p[1])
    for (let t = 0; t <= len; t += 0.16) {
      const u = p[0] + ((q[0] - p[0]) * t) / len, v = p[1] + ((q[1] - p[1]) * t) / len
      S.b.box(u, S.y(u, v) + 0.8, v, 0.09, 1.6 + 0.12 * ((t * 7) % 1), 0.03, shade(colour.oakGrey, 0.9 + 0.15 * r()), null, 'wood')
    }
    S.b.beam([p[0], S.y(...p) + 1.2, p[1]], [q[0], S.y(...q) + 1.2, q[1]], 0.06, 0.06, colour.oakGrey)
  }
  // A gate hung half open, a trough and a heap of bones and offal.
  S.b.box(1.6, S.y(1.6, d1) + 0.8, d1 + 0.6, 0.06, 1.5, 1.3, colour.oakGrey, [0, 0.9, 0], 'wood')
  tub(S, -w + 1.2, S.y(-w + 1.2, d0 + 1), d0 + 1.2, 0.55, 0.35, 0x5d4c3a, 0x39413a)
  S.b.box(2, S.y(2, d0 + 1) + 0.2, d0 + 1.2, 2.4, 0.4, 0.5, 0x5d4c3a, null, 'wood')
  for (let i = 0; i < 8; i++) S.b.box(w - 1.5 + r(), S.y(w - 1.5, d1 - 1.5) + 0.05, d1 - 1.5 + r(), 0.3, 0.05, 0.05, 0xe2d8c0, [0, r() * 3, 0], 'base')
  S.mark(0, S.y(0, 0) + 1.5, -s.d / 2 + 2, 3, notes.dogs, 1)
}

function* standingMarks(S, r) {
  for (const m of S.s.at) {
    // Positions are absolute; the site frame has no turn.
    const u = m.x - S.s.x, v = m.z - S.s.z
    const y = S.y(u, v)
    S.b.box(u, y + 1.1, v, 0.2, 2.4, 0.2, colour.oakGrey, null, 'wood')
    S.b.box(u, y + 2.2, v, 0.7, 0.45, 0.05, [0x8e3424, 0x2f4466, 0xd8c58a, 0x3e4f2e][floor(r() * 4)], [0, r() * PI, 0], 'wood')
    S.b.cyl(u, y + 2.48, v, 0.02, 0.14, 0.14, colour.oakGrey, 4, [0, PI / 4, 0], 'wood')
    S.mark(u, y + 1.6, v, 0.6, notes.mark, 1)
  }
  yield
}

function* fieldGate(S, r) {
  const { s } = S
  const half = s.w / 2
  hedge(S, [-half, 0], [-2, 0], r, { h: 1.6 })
  hedge(S, [2, 0], [half, 0], r, { h: 1.6 })
  // The trodden mire of the gateway, and a field gate swung back.
  blot(S, 0, 0, 3.2, 4.2, colour.mud, 0.018, r, 14)
  blot(S, 0.5, -0.5, 2, 2.6, 0x4f4030, 0.024, r, 10)
  for (const u of [-2, 2]) post(S, u, 0, 1.5, 0.2, colour.elm)
  S.b.local(-2, S.y(-2, 0), 0, -1.2, () => {
    for (const h of [0.35, 0.65, 0.95, 1.2]) S.b.box(1.6, h, 0, 3.2, 0.08, 0.05, colour.oakGrey, null, 'wood')
    S.b.beam([0.1, 0.3, 0], [3.1, 1.2, 0], 0.08, 0.05, colour.oakGrey)
    S.b.box(3.15, 0.75, 0, 0.1, 1.1, 0.06, colour.oakGrey, null, 'wood')
  })
  for (let i = 0; i < 14; i++) S.b.ball((r() - 0.5) * 4, S.y(0, 0) + 0.02, (r() - 0.5) * 6, 0.18, 0.04, 0.12, colour.dung, null, 5)
  S.mark(0, S.y(0, 0) + 0.6, 0, 1.5, notes.gate)
  S.mark(half / 2, S.y(half / 2, 0) + 0.8, 0, 1.5, notes.hedge)
}

function* newChurchyard(S, r) {
  const { s } = S
  const w = s.w / 2, d = s.d / 2
  patch(S, -w, w, -d, d, colour.turf, 0.013, 3, 'ground', 0.15)
  yield
  // A brick wall with a gate on +z.
  for (const [p, q] of [[[-w, -d], [w, -d]], [[-w, -d], [-w, d]], [[w, -d], [w, d]], [[-w, d], [-1, d]], [[1, d], [w, d]]]) {
    const len = hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(len / 2)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, u = p[0] + (q[0] - p[0]) * t, v = p[1] + (q[1] - p[1]) * t
      S.b.box(u, S.y(u, v) + 0.55, v, p[0] === q[0] ? 0.35 : len / n + 0.02, 1.3, p[0] === q[0] ? len / n + 0.02 : 0.35, colour.brick, null, 'brick')
    }
  }
  for (const u of [-1.1, 1.1]) S.b.box(u, S.y(u, d) + 0.8, d, 0.45, 1.6, 0.45, colour.brick, null, 'brick')
  yield
  // Rows of graves: old ones grassed over, then fresh ones, then a row
  // being dug, with the earth thrown up, lime, a bier and the tools.
  let k = 0
  for (let v = -d + 1.3; v < d - 1.5; v += 1.6) {
    for (let u = -w + 1.2; u < w - 1; u += 1.1) {
      const age = (v + d) / (2 * d)
      k++
      if (age < 0.55) mound(S, u, v, 0.75, 0.22, 1.8, shade(colour.turf, 0.85 + 0.2 * r()), 0)
      else if (age < 0.8) mound(S, u, v, 0.8, 0.3, 1.9, shade(colour.fresh, 0.9 + 0.2 * r()), 0, 'ground')
      else if (u < 0) {
        // An open grave and its spoil.
        const y = S.y(u, v)
        S.b.box(u, y + 0.005, v, 0.7, 0.01, 1.8, 0x1d1813, null, 'base')
        mound(S, u + 0.75, v, 0.6, 0.55, 1.9, colour.clay, 0, 'ground')
      }
    }
  }
  S.mark(0, S.y(0, 0) + 0.3, 0, 2.5, notes.newyard)
  S.mark(-w / 2, S.y(-w / 2, d - 1.5) + 0.2, d - 1.5, 1, notes.grave)
  yield
  // Lime in a tub, a spade in the spoil, a bier against the wall.
  const u = w - 1.6, v = d - 1.6, y = S.y(u, v)
  tub(S, u, y, v, 0.4, 0.5, 0x6e5136, colour.lime)
  mound(S, u - 0.9, v, 0.7, 0.25, 0.6, colour.lime, 0, 'ground')
  S.mark(u, y + 0.4, v, 0.6, notes.lime)
  S.b.local(w - 0.6, S.y(w - 0.6, 0), 0, 0, () => {
    for (const x of [-0.25, 0.25]) S.b.beam([x, 0.05, -1.3], [x, 1.6, -0.9], 0.06, 0.05, colour.oakGrey)
    for (let t = -1.1; t < 0.9; t += 0.35) S.b.box(0, 0.12 + (t + 1.3) * 0.4, t * 0.31 - 0.9, 0.55, 0.04, 0.04, colour.oakGrey, null, 'wood')
  })
  S.mark(w - 0.6, S.y(w - 0.6, 0) + 0.8, -1, 0.8, notes.bier)
  S.b.rod([-w / 2 + 0.6, S.y(0, d - 1) + 0.3, d - 1.6], [-w / 2 + 0.8, S.y(0, d - 1) + 1.4, d - 1.4], 0.02, colour.ash)
}

export const fieldNotes = notes
