// Who works at the grounds layer's places (src/london/grounds.js): the
// market stalls, the bleaching and tenter grounds, the butts, the plague
// churchyards, the inn yards, the laystalls, the pumps and the scaffold.
//
// The grounds layer tells the other layers where its places are by spots
// (layers.js). Its walls, banks and stalls are solid for Will but not in
// the plan, so this file also says which ground off the streets people may
// stand on: a circle round each place and a short way in from the nearest
// street. Within those, the place's own solids still keep them out
// (townsfolk.js asks the quarter's `fenced`).
import { hash, unit } from './posts.js'

const { sin, cos, hypot, atan2, PI, min } = Math

// Ground off the streets that may be stood on, as circles.
export function groundAreas(spots, graph) {
  const out = []
  const way = (s, r) => {
    // A path in from the nearest street corner.
    const n = graph.nearest(s.x, s.z, 40)
    if (!n) return
    const d = hypot(n.x - s.x, n.z - s.z)
    for (let k = 0; k <= d; k += 1.4) out.push({ x: s.x + ((n.x - s.x) * k) / d, z: s.z + ((n.z - s.z) * k) / d, r })
  }
  for (const s of spots) {
    const k = s.kind
    if (k === 'market') {
      out.push({ x: s.x, z: s.z, r: 3.4 })
      way(s, 1.8)
    } else if (k === 'linen' || k === 'tenters' || k === 'churchyard' || k === 'innyard' || k === 'butts') {
      out.push({ x: s.x, z: s.z, r: s.r + 1 })
      way(s, 1.6)
      if (s.gate) way({ x: s.gate[0], z: s.gate[1] }, 1.6)
    } else if (k === 'laystall') {
      out.push({ x: s.x, z: s.z, r: s.r + 2.5 })
      way(s, 1.6)
    } else if (k === 'conduit') {
      out.push({ x: s.x, z: s.z, r: s.r + 4 })
      way(s, 1.6)
    } else if (k === 'scaffold') {
      out.push({ x: s.x, z: s.z, r: s.r + 12 })
      way(s, 2)
    } else if (k === 'pitch') {
      // The loose layer's football ground: players follow the ball over it.
      out.push({ x: s.x, z: s.z, r: s.r })
      way(s, 2)
    }
  }
  return out
}

// The stall a market spot stands before: its trestle is solid for 1.3 m
// behind the spot's line (grounds/markets.js), so the keeper stands behind
// that and the buyer at the spot.
export function stallOf(s) {
  const bx = sin(s.a),
    bz = cos(s.a)
  return {
    seller: { x: s.x + bx * 2.85, z: s.z + bz * 2.85, a: s.a + PI },
    buyer: { x: s.x, z: s.z, a: s.a },
    // The trestle, as a box: centre, heading and half sizes.
    box: { x: s.x + bx * 1.55, z: s.z + bz * 1.55, a: s.a, w: 1.35, d: 0.65 },
  }
}
export function inBox(b, x, z, r) {
  const u = x - b.x,
    v = z - b.z,
    c = cos(b.a),
    s = sin(b.a)
  return Math.abs(u * c - v * s) < b.w + r && Math.abs(u * s + v * c) < b.d + r
}

// Posts for the grounds' places. `add` is posts.js's.
export function groundPosts(spots, graph, add, district) {
  const out = { stalls: [], markets: new Map(), butts: [], pumps: [] }
  const seedOf = (s, k) => hash(Math.floor(s.x * 977 + s.z * 31), k)
  const ring = (s, k, n, r, a0 = 0) => {
    const t = a0 + (k / n) * PI * 2
    return { x: s.x + sin(t) * r, z: s.z + cos(t) * r }
  }
  const facing = (p, q) => atan2(q.x - p.x, q.z - p.z)
  let stallNo = 0
  for (const s of spots) {
    const name = s.market || s.inn || s.church || s.site || s.kind
    const base = { street: name, district, site: s.site, spot: s }
    if (s.kind === 'market') {
      const st = stallOf(s)
      const p = add({ ...base, key: 'stall/' + s.site + '/' + stallNo++, type: 'stall', goods: s.goods, seed: seedOf(s, 1),
        x: st.seller.x, z: st.seller.z, a: st.seller.a, buyer: st.buyer, box: st.box, market: s.market })
      out.stalls.push(p)
      if (!out.markets.has(s.market)) out.markets.set(s.market, [])
      out.markets.get(s.market).push(p)
    } else if (s.kind === 'linen') {
      for (let k = 0; k < 3; k++) {
        const p = ring(s, k, 3, s.r * (0.35 + 0.2 * k), s.a + 0.6)
        const q = ring(s, k + 0.5, 3, s.r * 0.5, s.a + 0.6)
        add({ ...base, key: 'linen/' + s.site + '/' + k, type: 'linen', seed: seedOf(s, 10 + k), x: p.x, z: p.z, a: facing(p, s) + 1.2, other: q })
      }
    } else if (s.kind === 'tenters') {
      for (let k = 0; k < 2; k++) {
        const p = ring(s, k, 2, s.r * 0.45, s.a)
        add({ ...base, key: 'tenters/' + s.site + '/' + k, type: 'tenters', seed: seedOf(s, 20 + k), x: p.x, z: p.z, a: s.a + PI / 2 })
      }
    } else if (s.kind === 'butts' && s.ends) {
      // They shoot from near one end at the butt at the other.
      const [[ax, az], [bx, bz]] = s.ends
      const L = hypot(bx - ax, bz - az),
        dx = (bx - ax) / L,
        dz = (bz - az) / L
      const line = { x: ax + dx * 4, z: az + dz * 4 }
      const butt = { x: bx, z: bz, ax, az, dx, dz, L, line, guns: !!s.guns, site: s.site }
      out.butts.push(butt)
      const n = s.guns ? 2 : 3
      for (let k = 0; k < n; k++) {
        const side = (k - (n - 1) / 2) * 1.3
        add({ ...base, key: 'butts/' + s.site + '/' + k, type: 'butts', role: s.guns ? 'gunner' : 'archer', turn: k, butt, seed: seedOf(s, 30 + k),
          x: line.x - dz * side - dx * 0.6 * (k % 2), z: line.z + dx * side - dz * 0.6 * (k % 2), a: atan2(dx, dz) })
      }
      for (let k = 0; k < 2; k++) {
        const side = (k ? 1 : -1) * 4.2
        const at = { x: line.x - dx * 1.5 - dz * side, z: line.z - dz * 1.5 + dx * side }
        add({ ...base, key: 'butts/' + s.site + '/look/' + k, type: 'butts', role: 'looker', butt, seed: seedOf(s, 40 + k), x: at.x, z: at.z, a: facing(at, { x: line.x + dx * 8, z: line.z + dz * 8 }) })
      }
    } else if (s.kind === 'churchyard' && s.plague) {
      const at = { x: s.x + sin(s.a) * min(1.2, s.r * 0.3), z: s.z + cos(s.a) * min(1.2, s.r * 0.3) }
      add({ ...base, key: 'yard/' + s.site + '/sexton', type: 'churchyard', role: 'sexton', seed: seedOf(s, 50), x: at.x, z: at.z, a: s.a + PI / 2 })
      const m = { x: at.x + cos(s.a) * 1.8, z: at.z - sin(s.a) * 1.8 }
      add({ ...base, key: 'yard/' + s.site + '/mourner', type: 'churchyard', role: 'mourner', seed: seedOf(s, 51), x: m.x, z: m.z, a: facing(m, at) })
    } else if (s.kind === 'innyard') {
      const w = s.wagons?.[0] ? { x: s.wagons[0][0], z: s.wagons[0][1] } : s
      const r = min(3, s.r * 0.4)
      const roles = [
        ['ostler', { x: w.x + 1.2, z: w.z + 0.8 }],
        ['tapster', ring(s, 0.25, 1, r)],
        ['traveller', ring(s, 0.6, 1, r * 0.8)],
        [unit(seedOf(s, 60), 1) < 0.5 ? 'carrier' : 'traveller', ring(s, 0.68, 1, r * 0.8 + 1.1)],
      ]
      roles.forEach(([role, at], k) =>
        add({ ...base, key: 'inn/' + s.site + '/' + k, type: 'innyard', role, seed: seedOf(s, 61 + k), x: at.x, z: at.z, a: facing(at, k > 1 ? roles[5 - k][1] : s) }))
    } else if (s.kind === 'laystall') {
      const at = ring(s, 0.1, 1, s.r + 0.9, s.a)
      add({ ...base, key: 'laystall/' + s.site, type: 'laystall', role: 'raker', seed: seedOf(s, 70), x: at.x, z: at.z, a: facing(at, s) })
    } else if (s.kind === 'conduit' && s.pump) {
      // A queue out from the pump towards the street.
      const n = graph.nearest(s.x, s.z, 30)
      const a = n && hypot(n.x - s.x, n.z - s.z) > 0.5 ? atan2(n.x - s.x, n.z - s.z) : 0
      const at = { name: 'A pump', x: s.x, z: s.z, node: n, queue: [] }
      out.pumps.push(at)
      for (let k = 0; k < 3; k++) {
        const d = 1.15 + 0.95 * k
        at.queue.push(add({ ...base, street: 'the pump', key: 'pump/' + s.site + '/' + Math.round(s.x) + '/' + k, type: 'pump', slot: k, pump: at, seed: seedOf(s, 80 + k),
          x: s.x + sin(a) * d, z: s.z + cos(a) * d, a: a + PI }))
      }
    } else if (s.kind === 'scaffold') {
      // Gathered on the side towards the street, as if waiting for something.
      const ringNo = { x: s.x, z: s.z, singer: null }
      const n = graph.nearest(s.x, s.z, 60)
      const toward = n ? atan2(n.x - s.x, n.z - s.z) : s.a
      for (let k = 0; k < 5; k++) {
        const t = toward + (k - 2) * 0.32
        const d = s.r + 2.6 + (k % 2) * 0.9
        const p = { x: s.x + sin(t) * d, z: s.z + cos(t) * d }
        add({ ...base, street: 'Tower Hill', key: 'scaffold/' + k, type: 'scaffold', role: 'idler', ring: ringNo, seed: seedOf(s, 90 + k), x: p.x, z: p.z, a: facing(p, s) })
      }
      const p = { x: s.x + sin(toward + 1.1) * (s.r + 4.5), z: s.z + cos(toward + 1.1) * (s.r + 4.5) }
      add({ ...base, street: 'Tower Hill', key: 'scaffold/ballad', type: 'scaffold', role: 'ballad', ring: ringNo, seed: seedOf(s, 99), x: p.x, z: p.z, a: facing(p, s) + 0.6 })
    }
  }
  return out
}

// How far a point lies from the shooting line of a butt, and how far along.
export function onRange(b, x, z) {
  const u = (x - b.line.x) * b.dx + (z - b.line.z) * b.dz
  const v = Math.abs(-(x - b.line.x) * b.dz + (z - b.line.z) * b.dx)
  return u > 1.5 && u < b.L - 5 ? v : Infinity
}
