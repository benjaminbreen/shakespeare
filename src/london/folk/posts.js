// Where the people of the surveyed streets stand: at shop doors and house
// doors, at the gates, church doors, conduits, river stairs and the
// Exchange, round a ballad seller, and at a house shut up for the plague.
// Every post has a fixed seed, so the same person keeps the same door.
// Posts are in the axes of the place's town (the context's toPlace).
import { doorway } from '../../places/building.js'

const { sin, cos, atan2, hypot, floor, PI } = Math
// A whole number from a seed and a salt, the same on every visit.
export function hash(seed, salt = 0) {
  let h = (seed ^ Math.imul(salt + 0x9e37, 0x85ebca6b)) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0
  return (h ^ (h >>> 16)) >>> 0
}
export const unit = (seed, salt) => hash(seed, salt) / 4294967296

const gates = ['ludgate', 'newgate', 'aldersgate', 'cripplegate', 'moorgate', 'aldgate', 'johnsgate']
// Conduits where none has been marked by the grounds layer: near the
// named street, in quarter axes. Stow lists these among the City's
// conduits and standards; places are approximate.
const conduits = {
  city: [
    ['Fleet Street conduit', -24, -470],
    ['Holborn conduit', 150, -395],
    ['Aldermanbury conduit', 95, 40],
    ['Conduit in Gracechurch Street', -125, 95],
    ['Standard at Leadenhall', -11, 170],
    ['Conduit by Aldgate', 20, 365],
    ['Conduit at London Wall', 150, 100],
  ],
  bank: [],
}
// Open places where a ballad seller gathers a ring of listeners.
// Each ring forms at the street corner nearest its point. Keep that corner
// off the places the map sets Will down (world/sites.js).
const rings = {
  city: [
    ['West Smithfield', 235, -330],
    ['Tower Hill', -166, 310],
    ['Leadenhall', -25, 168],
    ['Fleet Street by St Dunstan’s', -24, -590],
  ],
  bank: [['Long Southwark by the inns', -520, -22]],
}
const exchange = { city: [30, 110], bank: null }

export function posts(context, graph) {
  const { id, plan, cells, toPlace, turn = 0 } = context
  const bank = id === 'bank'
  const out = []
  const place = (x, z) => toPlace(x, z)
  const add = (p) => {
    p.id = id + '/' + p.key
    out.push(p)
    return p
  }
  // A street point near (x, z) in quarter axes, as a corner of the graph.
  function onStreet(x, z, r = 40) {
    const [u, v] = place(x, z)
    return graph.nearest(u, v, r)
  }
  // The way along the street at a corner, as a heading.
  const heading = (n) => {
    const l = n.links[0]
    return l ? atan2(l.to.x - n.x, l.to.z - n.z) : 0
  }

  // Doors. A shop door has a keeper and perhaps an apprentice and a
  // journeyman; a house door now and then a housewife or children.
  for (const cell of cells.values())
    for (const lot of cell.lots) {
      const m = lot.model
      if (!m || lot.back) continue
      const s = sin(lot.angle),
        c = cos(lot.angle)
      const door = doorway(m)
      const fx = lot.x + s * lot.b,
        fz = lot.z + c * lot.b
      // Beside the door, so the way in is clear, and the middle of the
      // shop window.
      const mid = (door.start + door.end) / 2
      const by = door.x + Math.sign(mid - door.x) * (door.w / 2 + 0.3)
      const qx = fx + c * by + s * 0.75,
        qz = fz - s * by + c * 0.75
      const name = plan.street(qx + s * 1.5, qz + c * 1.5, 2) || plan.street(qx, qz, 3) || ''
      const [x, z] = place(qx, qz)
      const a = lot.angle + turn
      const [wx, wz] = place(fx + c * mid + s * 0.62, fz - s * mid + c * 0.62)
      const district = m.district
      // The keeper sells what the shop does (callings.js). The door of a
      // house shut up for the plague has nobody at it.
      const trade = lot.calling.shut ? null : lot.calling.keeper
      add({
        key: 'door/' + lot.seed,
        type: trade ? 'shop' : 'house',
        seed: lot.seed,
        x,
        z,
        a,
        window: { x: wx, z: wz },
        // The front, for sheltering under the jetty in rain.
        front: { x: x - sin(a) * 0.45, z: z - cos(a) * 0.45 },
        street: name,
        district,
        trade,
        shut: lot.calling.shut,
        wide: !!name && plan.roads.some((r) => r.name === name && r.width >= 6),
      })
    }

  // The gates: a beggar by day, the watch at dusk and night. Prisoners of
  // Ludgate beg at the grate.
  for (const b of plan.buildings) {
    if (!gates.includes(b.kind)) continue
    const n = onStreet(b.x, b.z, 30)
    if (!n) continue
    const a = heading(n)
    const side = (k) => ({ x: n.x + cos(a) * 2.2 * k, z: n.z - sin(a) * 2.2 * k })
    add({ key: 'gate/' + b.kind + '/beggar', type: 'gate-beggar', seed: hash(b.x * 997 + b.z, 1), ...side(1), a: a + PI / 2, street: b.name, district: 'edge' })
    add({ key: 'gate/' + b.kind + '/constable', type: 'gate-watch', role: 'constable', seed: hash(b.x * 997 + b.z, 2), ...side(-1), a: a - PI / 2, street: b.name, district: 'city' })
    add({ key: 'gate/' + b.kind + '/watch', type: 'gate-watch', role: 'watchman', seed: hash(b.x * 997 + b.z, 3), x: side(-1).x + sin(a) * 1.4, z: side(-1).z + cos(a) * 1.4, a: a - PI / 2, street: b.name, district: 'city' })
    if (b.kind === 'ludgate')
      for (let k = 0; k < 2; k++)
        add({ key: 'gate/ludgate/prisoner/' + k, type: 'prisoner', seed: hash(4441, k), x: side(1).x + sin(a) * (1.2 + k), z: side(1).z + cos(a) * (1.2 + k), a: a + PI / 2, street: 'Ludgate', district: 'city' })
  }
  // Church doors: a beggar.
  for (const b of plan.buildings) {
    if (b.kind !== 'church') continue
    const n = onStreet(b.x, b.z, 30)
    if (!n) continue
    const [u, v] = place(b.x, b.z)
    const a = atan2(u - n.x, v - n.z)
    const d = hypot(u - n.x, v - n.z)
    add({ key: 'church/' + b.name, type: 'church-beggar', seed: hash(b.x * 991 + b.z, 7), x: n.x + sin(a) * Math.min(2, d * 0.3), z: n.z + cos(a) * Math.min(2, d * 0.3), a: a + PI, street: b.name, district: 'edge' })
  }
  // Watermen at the head of the river stairs.
  for (const r of plan.roads) {
    if (!/stairs/i.test(r.name)) continue
    const end = r.points.reduce((a, b) => (b[0] < a[0] === !bank ? b : a))
    for (let k = 0; k < 2; k++) {
      const n = onStreet(end[0] + (bank ? 0 : 4 + 2 * k), end[1], 12)
      if (!n) continue
      add({ key: 'stairs/' + r.name + '/' + k, type: 'stairs', seed: hash(end[0] * 977 + end[1], k), x: n.x + k * 0.9, z: n.z + 0.6 - k, a: heading(n), street: r.name, district: 'edge' })
    }
  }
  // Conduits: the place, and one or two water-bearers waiting their turn.
  // The pumps the grounds layer marks have their own queue (folk/grounds.js).
  const wells = [...(conduits[id] || [])]
  for (const s of context.spots || []) if (s.kind === 'conduit' && !s.pump) wells.push([s.name || 'Conduit', s.x, s.z])
  for (const [name, cx, cz] of wells) {
    const n = onStreet(cx, cz, 30)
    if (!n) continue
    const a = heading(n)
    const at = { name, x: n.x, z: n.z, node: n }
    out.conduits = [...(out.conduits || []), at]
    for (let k = 0; k < 2; k++)
      add({ key: 'conduit/' + name + '/' + k, type: 'conduit', seed: hash(cx * 991 + cz, k + 11), x: n.x + cos(a) * (1.4 + 0.8 * k), z: n.z - sin(a) * (1.4 + 0.8 * k), a: a + PI / 2, street: name, district: 'city' })
  }
  // Merchants on change at the Exchange.
  if (exchange[id]) {
    const [ex, ez] = exchange[id]
    const n = onStreet(ex, ez, 40)
    if (n) {
      out.exchange = { x: n.x, z: n.z }
      for (let k = 0; k < 6; k++) {
        const pair = floor(k / 2),
          one = k % 2
        const cx = n.x + cos(pair * 2.1) * 2.6,
          cz = n.z + sin(pair * 2.1) * 2.6
        add({ key: 'exchange/' + k, type: 'exchange', pair, seed: hash(ex * 31 + ez, k + 21), x: cx + (one ? 0.55 : -0.55), z: cz, a: one ? -PI / 2 : PI / 2, street: 'Royal Exchange', district: 'city' })
      }
    }
  }
  // A ballad seller and a ring of listeners.
  for (const [name, rx, rz] of rings[id]) {
    const n = onStreet(rx, rz, 40)
    if (!n) continue
    const ring = { name, x: n.x, z: n.z }
    out.rings = [...(out.rings || []), ring]
    add({ key: 'ring/' + name + '/singer', type: 'ring', role: 'singer', ring, seed: hash(rx * 13 + rz, 31), x: n.x, z: n.z, a: 0, street: name, district: 'city' })
    for (let k = 0; k < 7; k++) {
      const t = -1.35 + (k / 6) * 2.7,
        r = 2.4 + 0.7 * (k % 2)
      add({ key: 'ring/' + name + '/' + k, type: 'ring', role: 'listener', ring, seed: hash(rx * 13 + rz, 32 + k), x: n.x + sin(t) * r, z: n.z + cos(t) * r, a: t + PI, street: name, district: 'city' })
    }
  }
  // Some of the houses with a red cross on the door have a warder at it,
  // and two searchers in the morning.
  for (const p of out.filter((p) => p.shut)) {
    if (unit(p.seed, 41) >= 0.35) continue
    p.plague = true
    const a = p.a
    add({ key: 'plague/' + p.seed + '/warder', type: 'plague', role: 'warder', house: p, seed: hash(p.seed, 42), x: p.x + cos(a) * 1.3, z: p.z - sin(a) * 1.3, a, street: p.street, district: p.district })
    for (let k = 0; k < 2; k++)
      add({ key: 'plague/' + p.seed + '/searcher/' + k, type: 'plague', role: 'searcher', house: p, seed: hash(p.seed, 43 + k), x: p.x + sin(a) * (1.6 + 0.5 * k) - cos(a) * (0.6 - 1.2 * k), z: p.z + cos(a) * (1.6 + 0.5 * k) + sin(a) * (0.6 - 1.2 * k), a: a + PI, street: p.street, district: p.district })
  }
  return out
}
