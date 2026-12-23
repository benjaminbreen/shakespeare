// What grows and stands in the fields: every tree, length of hedge, fence and
// gate, worked out for a square of the ground. The near plants, the pictures
// of them far off, and what Will bumps into all come from the same lists, so
// that they always agree. No three.js here.
import { lie, beyond, bankside, toss, swell, smooth } from './lie.js'
import { around, fieldAt } from './fields.js'
import { stretches, roadOff, placesNear } from './places.js'
import { village, within as standsIn, spread } from './villages.js'

const { floor, hypot, atan2, max, min, abs, sin, cos, PI, round, ceil } = Math

// A length of hedge or fence, in metres.
export const span = 3.2
// How the country's trees fall out along a hedge and in a wood.
const hedgerow = ['elm', 'oak', 'elm', 'ash', 'oak', 'hawthorn'], woodland = ['oak', 'ash', 'oak', 'elm', 'oak', 'ash', 'hawthorn']
const choose = (list, k) => list[min(list.length - 1, floor(k * list.length))]
const tall = { oak: [9, 15], elm: [11, 18], ash: [9, 15], willow: [5.5, 8], hawthorn: [2.4, 4.4], apple: [3.6, 5.2], poplar: [12, 18] }

const within = (b, x, z) => x >= b[0] && x < b[2] && z >= b[1] && z < b[3]
// Every list is for the square alone: a thing belongs to the square its foot
// is in. `sparse` leaves out what cannot be told apart far off, and puts one
// larger tree in a wood for each four.
export function growth(x0, z0, x1, z1, sparse = false) {
  const box = [x0, z0, x1, z1], trees = [], hedges = [], fences = [], gates = [], stacks = [], reeds = []
  const { list, lines } = around(x0, z0, x1, z1, 6)
  const roads = stretches(x0, z0, x1, z1, 16)
  const villages = placesNear((x0 + x1) / 2, (z0 + z1) / 2, hypot(x1 - x0, z1 - z0) / 2 + spread).filter((p) => !p.gate)
  const walls = villages.flatMap((p) => village(p).solids)
  const free = (x, z, r) => !walls.length || !walls.some((q) => standsIn(q, x, z, r))
  const built = (x, z, r = 0) => villages.some((p) => hypot(p.x - x, p.z - z) < 46 + 22 * p.size + r)
  const clear = (x, z, r) => !roads.length || roadOff(roads, x, z) > r
  function tree(species, x, z, k, scale = 1, room = 1.6) {
    if (!within(box, x, z) || beyond(x, z) < 2.5) return
    const shore = bankside(x, z)
    if (shore.off < 2.4 || !clear(x, z, room) || !free(x, z, 1.7)) return
    const [low, high] = tall[species], i = floor(x * 7), j = floor(z * 7)
    trees.push({ species, x, z, h: (low + (high - low) * k ** 1.3) * scale, turn: toss(i, j, 81) * 2 * PI, tone: toss(i, j, 82), form: toss(i, j, 83) })
  }

  for (const e of lines) {
    if (e.kind === 'none' || e.kind === 'balk') continue
    const [a, m, b] = [e.a, e.m, e.b], l1 = hypot(m[0] - a[0], m[1] - a[1]), l2 = hypot(b[0] - m[0], b[1] - m[1])
    const n = max(2, round((l1 + l2) / span)), gate = 2 + floor(e.own * (n - 4)), wet = lie(m[0], m[1]) < -10.4
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) / n) * (l1 + l2), first = s < l1, [p, q, t] = first ? [a, m, s / l1] : [m, b, (s - l1) / l2]
      const dx = (q[0] - p[0]) / (first ? l1 : l2), dz = (q[1] - p[1]) / (first ? l1 : l2)
      const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t
      if (!within(box, x, z) || beyond(x, z) < 3 || bankside(x, z).off < 3) continue
      if (!clear(x, z, 3.1) || built(x, z, -14) || !free(x, z, 2)) continue
      const h = toss(e.id, i, 84), g = toss(e.id, i, 85), turn = atan2(dx, dz)
      if (i === gate && (e.kind === 'hedge' || e.kind === 'pale')) {
        gates.push({ x, z, turn, open: e.h * 97 % 1 < 0.45, id: e.id })
        continue
      }
      if (e.kind === 'hedge') hedges.push({ x, z, turn, h: e.tall * (0.86 + 0.3 * h), tone: g, form: h })
      else if (e.kind === 'pale') fences.push({ x, z, turn, form: h })
      const kept = abs(i - gate) > 1
      if (e.kind === 'ditch') {
        if (!sparse && h < 0.7) reeds.push({ x: x + (g - 0.5) * 1.4, z: z + (h - 0.35) * 1.4, turn: h * 40, form: g })
        if (g < 0.16 && kept) tree('willow', x + dz, z - dx, h)
      } else if (e.kind === 'bank') {
        if (g < 0.36) tree('hawthorn', x + dz * (h - 0.5) * 2, z - dx * (h - 0.5) * 2, h)
        else if (g > 0.93) tree(choose(hedgerow, h), x, z, toss(e.id, i, 86))
      } else if (g < (e.kind === 'pale' ? 0.03 : 0.062) + 0.05 * swell(x, z, 420, 28) && kept)
        tree(wet && h < 0.7 ? 'willow' : choose(hedgerow, h), x + dz * 0.4, z - dx * 0.4, toss(e.id, i, 86))
    }
  }

  // Quickset on either side of the lanes, in runs, with gaps between.
  for (const r of new Set(roads.map((s) => s.road))) {
    if (r.path) continue
    const p = r.points, others = roads.filter((s) => s.road !== r)
    const salt = floor(toss(floor(r.a.x + r.b.x), floor(r.a.z + r.b.z), 87) * 1e6)
    for (const side of [-1, 1]) {
      let along = 0
      for (let i = 1; i < p.length; i++) {
        const [ax, az] = p[i - 1], [bx, bz] = p[i], L = hypot(bx - ax, bz - az), n = round(L / span)
        const near = max(ax, bx) > x0 - 9 && min(ax, bx) < x1 + 9 && max(az, bz) > z0 - 9 && min(az, bz) < z1 + 9
        if (near)
          for (let k = 0; k < n; k++) {
            const t = (k + 0.5) / n, d = along + t * L, run = floor(d / 46 + side * 0.23), hole = (d / 46 + side * 0.23 - run) * 46
            const on = toss(run, salt + side, 88)
            if (on > 0.74 || hole < 4.5) continue
            const dx = (bx - ax) / L, dz = (bz - az) / L, off = side * (r.width / 2 + 1.75 + 0.35 * sin(d * 0.11))
            const x = ax + (bx - ax) * t - dz * off, z = az + (bz - az) * t + dx * off
            if (!within(box, x, z) || beyond(x, z) < 5 || built(x, z, 4) || bankside(x, z).off < 5) continue
            if ((others.length && roadOff(others, x, z) < 2.2) || !free(x, z, 2)) continue
            const h = toss(run * 64 + k, salt + side, 89), g = toss(run * 64 + k, salt + side, 90), turn = atan2(dx, dz)
            if (on < 0.62) hedges.push({ x, z, turn, h: (1.5 + 0.9 * toss(run, salt + side, 91)) * (0.86 + 0.3 * h), tone: g, form: h })
            else fences.push({ x, z, turn, form: h })
            if (g < 0.075) tree(choose(hedgerow, h), x - dz * side * 0.5, z + dx * side * 0.5, toss(run, k, 92), 1, 1)
          }
        along += L
      }
    }
  }

  // The gardens and greens of the villages.
  for (const p of villages) {
    const v = village(p)
    for (const q of v.trees) tree(q.species, q.x, q.z, q.k, 1, 1.2)
    for (const q of v.hedges) if (within(box, q.x, q.z)) hedges.push({ ...q })
  }

  // What stands in the fields themselves, on one fixed lattice.
  const scatter = (gap, salt, fn) => {
    for (let i = floor(x0 / gap); i <= floor(x1 / gap); i++)
      for (let j = floor(z0 / gap); j <= floor(z1 / gap); j++) {
        const x = (i + 0.5 + 0.8 * (toss(i, j, salt) - 0.5)) * gap, z = (j + 0.5 + 0.8 * (toss(i, j, salt + 1) - 0.5)) * gap
        if (within(box, x, z) && beyond(x, z) > 3) fn(x, z, toss(i, j, salt + 2), toss(i, j, salt + 3), i, j)
      }
  }
  if (list.some((o) => o.f.use === 'wood'))
    scatter(sparse ? 13.5 : 7.4, 101, (x, z, h, g) => {
      const q = fieldAt(list, x, z)
      if (q.f?.use !== 'wood' || q.off < 1.5) return
      // Hazel and thorn below, and the timber trees over them.
      const under = !sparse && g > 0.72
      tree(under ? 'hawthorn' : choose(woodland, h), x, z, g, under ? 1.15 : sparse ? 1.12 : 0.95, 2.2)
    })
  if (list.some((o) => o.f.use === 'orchard'))
    for (const o of list) {
      const f = o.f
      if (f.use !== 'orchard' || f.ri !== o.f.i || f.rj !== o.f.j) continue
      // Rows, square to the longer side.
      const gap = 8.4, [cx, cz] = o.ring[0]
      for (let i = -14; i < 28; i++)
        for (let j = -14; j < 28; j++) {
          const u = i * gap, w = j * gap, x = cx + f.dx * u - f.dz * w, z = cz + f.dz * u + f.dx * w
          if (!within(box, x, z) || built(x, z)) continue
          const q = fieldAt(list, x, z), h = toss(floor(x), floor(z), 95)
          if (q.f?.use === 'orchard' && q.off > 4 && h > 0.12) tree('apple', x + h * 0.6, z - h * 0.5, h, 1, 2.4)
        }
    }
  if (list.some((o) => o.f.use === 'common'))
    scatter(sparse ? 17 : 11, 111, (x, z, h, g) => {
      const q = fieldAt(list, x, z)
      if (q.f?.use !== 'common' || q.off < 3) return
      const thick = 0.34 + 0.4 * swell(x, z, 70, 29)
      if (h < thick) tree(g < 0.86 ? 'hawthorn' : g < 0.94 ? 'oak' : 'ash', x, z, g < 0.86 ? g * 0.7 : g * 0.6, g < 0.86 ? 0.82 : 0.8, 2)
    })
  scatter(58, 121, (x, z, h, g) => {
    const q = fieldAt(list, x, z), f = q.f
    if (!f || q.off < 7 || built(x, z, 8)) return
    if ((f.use === 'pasture' || f.use === 'meadow' || f.use === 'green') && h < 0.16) tree(choose(['oak', 'elm', 'ash', 'oak'], g), x, z, 0.4 + 0.6 * g, 1, 4)
    else if (f.use === 'marsh' && h < 0.2) tree('willow', x, z, g, 1, 3)
    else if ((f.use === 'meadow' || f.use === 'stubble') && h > 0.9 && clear(x, z, 6) && free(x, z, 3)) stacks.push({ x, z, turn: g * 6.28, size: 0.8 + 0.5 * g, corn: f.use === 'stubble' })
  })
  if (list.some((o) => o.f.use === 'hops'))
    scatter(9, 131, (x, z, h, g) => {
      const q = fieldAt(list, x, z)
      if (q.f?.use === 'hops' && q.off > 4 && clear(x, z, 3)) stacks.push({ x, z, turn: g * 6.28, size: 1, poles: true })
    })
  return { trees, hedges, fences, gates, stacks, reeds }
}

// Who keeps the birds off the winter corn, in three fields of every five: one
// to a field, somewhere about its middle.
export function scarecrows(x0, z0, x1, z1) {
  const out = []
  for (const o of around(x0, z0, x1, z1, 6).list) {
    const f = o.f
    if (f.use !== 'winter' || f.ri !== f.i || f.rj !== f.j || toss(f.i, f.j, 601) > 0.6) continue
    const x = o.ring.reduce((s, p) => s + p[0], 0) / 8 + (toss(f.i, f.j, 602) - 0.5) * 24, z = o.ring.reduce((s, p) => s + p[1], 0) / 8 + (toss(f.i, f.j, 603) - 0.5) * 24
    if (x < x0 || x >= x1 || z < z0 || z >= z1 || beyond(x, z) < 12 || bankside(x, z).off < 8 || roadOff(stretches(x - 9, z - 9, x + 9, z + 9, 8), x, z) < 5) continue
    out.push({ id: f.i + ',' + f.j, x, z, turn: toss(f.i, f.j, 604) * 2 * PI })
  }
  return out
}
