// What stands and lies about, everywhere in the world: at the walls, at the
// doors of shops, in yards and on open ground. One set of rules for the City,
// Southwark, the streets built by hand and the villages.
//
// The planner is given a ground (ground.js) and works out one square of 40 m
// at a time, when somebody first comes near. A square comes out the same
// every time and does not depend on which was worked out before it. What
// goes there follows from the kind of ground and from who lives by it
// (wealth.js, table.js). No street, quarter or point on the map is named.
//
// A square is { x, z, put, solids, strewn, wet }:
//   put      fixed pieces: { name, x, z, a, draw(b, y, r) }, drawn by draw.js or by
//            the survey's own street furniture (london/dressing.js)
//   solids   what of them stops a body: { x, z, a, b, c, s }
//   strewn   movable things for london/loose.js, each with its place and id
//   wet      ground trodden to mud: { x, z, wide }, for footings.js
// Middens and tied horses go on the ground's list of spots, where
// the animals and the people look for them.
import { rng } from '../world/random.js'
import { mark } from '../things/labels.js'
import { pieces } from '../london/dressing.js'
import { litter } from '../london/loose/litter.js'
import { table, sweepings } from './table.js'
import { wares, load, pail, barrow } from './wares.js'
import { hitch, trough, notes } from './works.js'

const { abs, atan2, ceil, cos, floor, hypot, imul, max, min, sin, PI } = Math
export const size = 40
// How much of it there is, 1 for a street with something at every few paces:
// what stands at the walls, the loads at shop doors, things set down in the
// open, and litter.
export const plenty = { walls: 0.6, doors: 0.5, open: 0.4, litter: 0.5 }

const mix = (i, j, salt) => {
  let h = imul(i ^ 0x5bd1, 0x27d4eb2d) ^ imul(j ^ 0x3c6e, 0x165667b1) ^ imul(salt, 0x9e3779b1)
  h = imul(h ^ (h >>> 15), 0x85ebca6b)
  h = imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}
const chance = (i, j, salt) => mix(i, j, salt) / 4294967296
// Whether this square has the best claim to something rare: the lowest draw
// of all the squares within `reach` of it, and lower than `odds`.
function first(i, j, salt, reach, odds) {
  const own = chance(i, j, salt)
  if (own >= odds) return false
  for (let u = -reach; u <= reach; u++)
    for (let v = -reach; v <= reach; v++) if ((u || v) && chance(i + u, j + v, salt) < own) return false
  return true
}

export function furniture(ground) {
  const squares = new Map()
  // Ground that other layers have taken for themselves: { x, z, r }.
  const leave = []
  const key = (i, j) => i * 65536 + j

  function plan(i, j) {
    const x0 = i * size, z0 = j * size
    const r = rng(mix(i, j, ground.seed))
    const pick = (list) => list[floor(r() * list.length)]
    const inside = (x, z, m = 0) => x >= x0 + m && x < x0 + size - m && z >= z0 + m && z < z0 + size - m
    const out = { x: x0 + size / 2, z: z0 + size / 2, put: [], solids: [], strewn: [], wet: [] }
    const houses = [...ground.houses(x0 - 8, x0 + size + 8, z0 - 8, z0 + size + 8)]
    // Open country: nothing is left about in the fields.
    if (ground.wild && !houses.length) return out

    // Ground to leave free: the way to each door, the counter of a shop, the
    // foot of an inn's sign post, and a front that a conduit or the stocks has.
    const keep = [], taken = leave.filter((q) => hypot(max(0, abs(q.x - out.x) - size / 2), max(0, abs(q.z - out.z) - size / 2)) < q.r)
    for (const h of houses) {
      const rect = (u, v, a, b) => keep.push({ x: h.x + h.c * u + h.s * v, z: h.z - h.s * u + h.c * v, a, b, c: h.c, s: h.s })
      if (h.front === 'site') rect(0, 0.8, h.width / 2, 1)
      if (h.door) rect(h.door.x, 1, h.door.w / 2 + 0.3, 1.2)
      for (const [u, v] of h.stall ? [h.stall, ...(h.second ? [h.second] : [])] : []) rect((u + v) / 2, 0.3, (v - u) / 2 + 0.1, 0.9)
      if (h.front === 'inn' && h.door) rect((h.door.x < 0 ? -1 : 1) * h.width * 0.2, 0.8, 0.25, 0.35)
    }
    const kept = (x, z, m) => keep.some((q) => {
      const u = x - q.x, v = z - q.z
      return abs(u) < 9 && abs(v) < 9 && abs(u * q.c - v * q.s) < q.a + m && abs(u * q.s + v * q.c) < q.b + m
    })
    const free = (x, z, m = 0.1) =>
      !ground.wall(x, z, m) && !ground.bars(x, z, m) && !kept(x, z, m) && !ground.posts(x, z, m) &&
      !taken.some((q) => hypot(q.x - x, q.z - z) < q.r + m)

    const beyond = (run, p, v, u = 0) => [p.x + run.nx * v + run.tx * u, p.z + run.nz * v + run.tz * u]
    // Whether a piece w wide and d deep fits against a run, its middle at p,
    // and leaves room for people to pass before it.
    function fits(run, p, w, d, way = 1.9) {
      if (p.s - w / 2 < run.at[0].s - 0.12 || p.s + w / 2 > run.at.at(-1).s + 0.12) return false
      for (const s of [-1, 1]) if (!inside(...beyond(run, p, d / 2, (s * w) / 2), 0.15)) return false
      const n = max(2, ceil(w / 0.45))
      for (let k = 0; k <= n; k++)
        for (let v = 0.15; v <= d; v += 0.3) if (!free(...beyond(run, p, v, (k / n - 0.5) * w), 0.06)) return false
      for (let v = d + 0.3; v <= d + way; v += 0.4) if (ground.solid(...beyond(run, p, v), 0.1) && ground.wall(...beyond(run, p, v), 0.1)) return false
      return ground.way(...beyond(run, p, d + 0.6))
    }
    function stand(name, x, z, a, w, d, draw, solid, mid = d / 2) {
      out.put.push({ name, x, z, a, draw })
      const c = cos(a), s = sin(a), X = x + s * mid, Z = z + c * mid
      taken.push({ x: X, z: Z, r: hypot(w, d) / 2 + 0.2 })
      if (solid) out.solids.push({ x: X, z: Z, a: w / 2, b: d / 2, c, s })
    }
    const set = (name, run, p, w, d, draw, solid = true) => stand(name, p.x, p.z, atan2(run.nx, run.nz), w, d, draw, solid)

    // A movable thing. The large ones keep clear of each other, of doors and
    // of the cartway.
    const stood = []
    function strew(x, z, piece) {
      const big = piece.r > 0.15, reach = piece.deep ?? piece.r
      if (!inside(x, z, big ? 0.3 : 0) || !ground.way(x, z) || ground.solid(x, z, reach + 0.03)) return false
      if (taken.some((q) => hypot(q.x - x, q.z - z) < (big ? q.r + reach * 0.6 : min(q.r, 0.45)))) return false
      if (big) {
        if (kept(x, z, reach * 0.7) || ground.posts(x, z, reach) || !ground.lane(x, z, reach)) return false
        if (stood.some((q) => hypot(q.x - x, q.z - z) < q.r + reach + 0.06)) return false
        stood.push({ x, z, r: reach })
      }
      const { deep, across, along, turn, out: far, ...rest } = piece
      out.strewn.push({ ...rest, x, z, id: `${ground.id}/strewn/${i},${j}/${out.strewn.length}` })
      return true
    }
    const beside = (run, p, along, v, piece) => strew(...beyond(run, p, v, along), piece)

    // The stretches of wall, with what is known of each.
    const runs = []
    for (const run of ground.runs(x0, x0 + size, z0, z0 + size)) {
      if (!run || run.length < 0.9) continue
      const p = run.at[floor(run.at.length / 2)]
      if (!inside(p.x, p.z)) continue
      const near = beyond(run, p, 1), foot = ground.footing(...beyond(run, p, 1.4)) ?? ground.footing(...beyond(run, p, 0.7))
      if (!foot) continue
      let wide = 1
      while (wide < 22 && !ground.wall(...beyond(run, p, wide), 0.05)) wide += 0.75
      const h = ground.house(run.q), use = ground.use(run.q), round = ground.round(...near)
      const faces = h && run.nx * h.s + run.nz * h.c > 0.9 && abs((p.x - h.x) * h.s + (p.z - h.z) * h.c) < 0.6
      run.middle = p
      run.c = {
        use, face: faces ? 'front' : 'side', wide, stone: foot === 'stone', foot, rural: round.rural,
        trade: h ? (['inn', 'alehouse', 'tavern'].includes(h.front) ? h.front : h.keeper ?? h.trade) : null,
        wealth: h ? 0.45 * h.wealth + 0.55 * round.wealth : round.wealth, house: h,
      }
      runs.push(run)
    }
    const shuffled = runs.map((run) => [r(), run]).sort((a, b) => a[0] - b[0]).map(([, run]) => run)
    // One of something large, at the first stretch of wall that will take it.
    function one(fit, w, d, way, make) {
      for (const run of shuffled) {
        if (run.length < w || !fit(run.c, run)) continue
        for (const p of [run.middle, pick(run.at), pick(run.at)])
          if (fits(run, p, w, d, way)) {
            make(run, p)
            return true
          }
      }
      return false
    }

    // 1. A house under repair, one in twenty-five.
    for (const h of houses) {
      if (!h.door || h.shut || h.front === 'site' || h.front === 'inn' || h.width < 3.7 || !inside(h.x, h.z, 2.5)) continue
      if (((h.seed >>> 5) % 25) !== 0) continue
      const at = (u, v) => [h.x + h.c * u + h.s * v, h.z - h.s * u + h.c * v]
      if (!ground.way(...at(0, 1.6)) || ground.wall(...at(0, 2.9), 0.1)) continue
      const base = ground.lie(...at(0, 0.5))[0]
      out.put.push({ name: 'scaffold', x: h.x, z: h.z, a: h.a, level: base, draw: (b, y, q) => pieces.scaffold(b, { lot: h, front: 0, door: h.door }, (u, v) => ground.lie(...at(u, v))[0] - base, q) })
      for (const u of [-0.36, -0.12, 0.12, 0.36]) taken.push({ x: at(u * h.width, 0.5)[0], z: at(u * h.width, 0.5)[1], r: h.width / 8 + 0.35 })
    }

    // 2. A midden, with pigs in it, and the stench away from good houses. Pigs
    // were in every lane, whatever the City ordered.
    if (chance(i, j, 11) < 0.4)
      one((c) => (c.foot !== 'stone' || c.wealth < 0.35) && c.wide > 6 && !(c.use === 'house' && (c.face === 'front' ? c.wealth > 0.42 : c.wealth > 0.6)), 2.6, 2.3, 3.4, (run, p) => {
        const a = atan2(run.nx, run.nz)
        set('midden', run, p, 2.4, 2.1, (b, y, q) => pieces.laystall(b, { x: 0, z: 1.15, a: 0 }, y, q))
        const [x, z] = beyond(run, p, 3.5)
        if (inside(x, z, 1.8)) {
          ground.spots.push({ kind: 'midden', x, z, a, r: 2.4, area: [x - 1.7, x + 1.7, z - 1.7, z + 1.7] })
          out.wet.push({ x, z, wide: 2.9 })
          taken.push({ x, z, r: 1.2 })
        }
        for (let n = 0; n < 9; n++) beside(run, p, (r() - 0.5) * 4, 2.3 + r() * 1.8, litter(r, 'midden'))
        beside(run, p, 2, 1.6, barrow(r))
      })

    // 3. A rail for a horse and a trough by it: at an inn, by a church or a
    // good house, or where the way is broad.
    if (houses.some((h) => h.front === 'inn' && inside(h.x, h.z)) || chance(i, j, 13) < 0.16)
      one((c) => c.wide > 7 && (c.trade === 'inn' || c.wealth > 0.4 || c.rural > 0.5 || c.use !== 'house'), 2.5, 0.9, 3.8, (run, p) => {
        const a = atan2(run.nx, run.nz)
        set('hitching rail', run, p, 2.4, 0.8, hitch)
        const [x, z] = beyond(run, p, 2.25)
        ground.spots.push({ kind: 'hitch', x, z, a: a + PI, r: 1.6 })
        if (run.c.foot !== 'stone') out.wet.push({ x, z, wide: 1.9 })
        taken.push({ x, z, r: 1.5 })
        for (const m of [1, -1]) {
          const [X, Z] = beyond(run, p, 0, 2.2 * m), q = { x: X, z: Z, s: p.s + 2.2 * m }
          if (!fits(run, q, 1.5, 0.7)) continue
          set('trough', run, q, 1.5, 0.62, trough)
          beside(run, q, 1.05 * m, 0.4, pail(r, 1))
          break
        }
        for (let n = 0; n < 3; n++) beside(run, p, (r() - 0.5) * 3, 1.5 + r() * 2, litter(r, 'stable'))
      })

    // 4. At the edge of open ground: a laystall by the river or the ditch, a
    // well or a pump, a dray let down on its shafts.
    const edge = (rad) => {
      for (let n = 0; n < 34; n++) {
        const x = x0 + 1 + r() * (size - 2), z = z0 + 1 + r() * (size - 2)
        if (!inside(x, z, rad) || !ground.verge(x, z, rad) || !free(x, z, rad)) continue
        // It faces the open side.
        let a = 0, most = -1
        for (let k = 0; k < 8; k++) {
          let v = rad
          while (v < 9 && ground.way(x + sin((k * PI) / 4) * (v + 0.5), z + cos((k * PI) / 4) * (v + 0.5))) v += 1
          if (v > most) (most = v), (a = (k * PI) / 4)
        }
        return { x, z, a }
      }
      return null
    }
    const place = (name, rad, w, d, draw) => {
      const p = edge(rad)
      if (!p) return null
      stand(name, p.x, p.z, p.a, w, d, (b, y, q) => draw(b, { x: 0, z: 0, a: 0 }, y, q), true, 0)
      return p
    }
    const here = ground.round(out.x, out.z), low = ground.tip(out.x, out.z)
    if (houses.length) {
      if (low && chance(i, j, 17) < 0.55) {
        place('laystall', 1.6, 2.8, 2.6, pieces.laystall)
      } else if (here.rural < 0.7 && first(i, j, 19, 1, 0.6)) place('well', 0.9, 1.4, 1.2, pieces.wellhead)
      if (chance(i, j, 23) < 0.3 && (here.rural < 0.7 || houses.some((h) => h.front === 'inn'))) place('dray', 2, 4.4, 1.4, (b, p, y, q) => pieces.dray(b, { x: 0.75, z: 0, a: PI / 2 }, y, q))
    }

    // 5. At the walls, what the household and the shop leave there: a thing to
    // every few paces, more of it in a poor lane than a rich street.
    for (const run of shuffled) {
      const { c } = run
      const odds = table.map((q) => q.odds(c)), total = odds.reduce((a, b) => a + b, 0)
      if (total > 0) {
        const often = c.use === 'house' ? 0.5 + 0.3 * (1 - c.wealth) : c.use === 'barn' ? 0.7 : 0.38
        for (let n = 1 + floor(run.length / 6.5); n > 0; n--) {
          if (r() > often * plenty.walls) continue
          for (let tries = 0; tries < 5; tries++) {
            let left = r() * total
            const k = table[max(0, odds.findIndex((v) => (left -= v) < 0))], [w, d] = k.size
            const p = pick(run.at)
            if (run.length < w || !fits(run, p, w, d, c.wide < 4 ? 1.3 : 1.9)) continue
            set(k.name, run, p, w, d, k.draw, k.solid)
            for (const [u, v, piece] of k.with?.(r, c) ?? []) beside(run, p, u, v, piece)
            break
          }
        }
      }
      // A post at the corner, against the wheels, and a row of them along a
      // broad paved street. The survey's streets have their own.
      const post = (x, z) => {
        if (!inside(x, z, 0.1) || !free(x, z, 0.14) || !ground.way(x, z)) return
        out.put.push({ name: 'corner post', x, z, a: atan2(run.nx, run.nz), draw: (b, y, q) => {
          pieces.post(b, 0, y, 0, 0, q, {})
          mark(b, 0, y + 0.5, 0, 0.2, notes.spur)
        } })
        taken.push({ x, z, r: 0.2 })
      }
      if (c.use === 'house' && run.to && r() < 0.28) {
        const p = run.at.at(-1)
        post(p.x + run.nx * 0.24 + run.tx * 0.1, p.z + run.nz * 0.24 + run.tz * 0.1)
      }
    }

    // 6. Loads at the shop doors, clear of what stands at the wall.
    for (const h of houses) {
      if (!inside(h.x, h.z) || h.shut || h.front === 'site' || r() > plenty.doors) continue
      const round = ground.round(h.x, h.z)
      for (const piece of wares(r, h, round)) {
        const reach = piece.deep ?? piece.r
        // Against the wall, a little out from it, or beyond a side kennel.
        for (let tries = 0; tries < 9; tries++) {
          const u = (r() - 0.5) * (h.width - 0.6), v = piece.out ?? [0.1, 0.62, 1.25][tries % 3] + reach + 0.3 * r()
          const q = { ...piece }
          if (q.across) q.axis = h.a
          else if (q.along) q.axis = h.a + PI / 2
          if (q.turn !== undefined) q.yaw = h.a + q.turn
          if (strew(h.x + h.c * u + h.s * v, h.z - h.s * u + h.c * v, q)) break
        }
      }
    }

    // 7. Litter: along the walls, where it is swept or kicked.
    const untidy = (n) => 1.15 - 0.75 * n.wealth - 0.3 * n.rural
    for (const run of runs) {
      const home = sweepings(run.c)
      for (let n = floor((run.length / 5.5) * untidy(run.c) * plenty.litter + r()); n > 0; n--)
        beside(run, pick(run.at), r() - 0.5, 0.2 + 1.1 * r() * r() + (run.q.house ? 0.55 : 0), litter(r, home))
    }
    // And on the open ground, thicker where people stand about.
    const markets = ground.spots.filter((s) => s.kind === 'market' && hypot(s.x - out.x, s.z - out.z) < 50)
    function kind(x, z, n) {
      const m = markets.find((s) => hypot(s.x - x, s.z - z) < 11)
      if (m) return m.goods === 'fish' ? 'fish' : m.goods === 'flesh' ? 'flesh' : 'market'
      const h = ground.within(x, z, 6)
      if (h && ['stationer', 'scrivener'].includes(h.keeper ?? h.trade)) return 'books'
      return n.rural > 0.6 ? 'village' : n.wealth < 0.34 ? 'poor' : 'street'
    }
    for (let n = 0; n < 52; n++) {
      const x = x0 + r() * size, z = z0 + r() * size, foot = ground.footing(x, z)
      if (!foot) continue
      const round = ground.round(x, z), what = kind(x, z, round)
      const thick = (foot === 'stone' ? 0.42 : foot === 'dirt' ? 0.8 : 0.3) * untidy(round) * (what === 'market' || what === 'fish' || what === 'flesh' ? 2 : 1)
      if (r() < thick * plenty.litter) strew(x, z, litter(r, what))
    }

    // 8. What people have set down: two or three things together in open
    // ground, or by a tree, a chest or a stall, and scraps round them.
    function together(x, z, reach, n, c) {
      const way = r() * 6.28
      for (let k = 0; k < n; k++) {
        const piece = load(r, c), a = way + (k - 1) * 1.1 + (r() - 0.5) * 0.4, d = reach + piece.r + 0.12 + 0.35 * r()
        strew(x + sin(a) * d, z + cos(a) * d, piece)
      }
      for (let k = 0; k < 3; k++) {
        const a = r() * 6.28, d = reach + 0.3 + r()
        strew(x + sin(a) * d, z + cos(a) * d, litter(r, kind(x, z, c)))
      }
    }
    const fittings = [...ground.fittings(x0, x0 + size, z0, z0 + size)]
    for (const q of fittings)
      if (r() < min(0.8, 4 / fittings.length) * plenty.open) together(q.x, q.z, q.r, 1 + floor(r() * 2.4), { ...ground.round(q.x, q.z), stone: false })
    for (let n = 0, made = 0; n < 14 && made < 2; n++) {
      const x = x0 + r() * size, z = z0 + r() * size
      if (!ground.way(x, z) || ground.solid(x, z, 1.9) || taken.some((q) => hypot(q.x - x, q.z - z) < q.r + 2.5)) continue
      const round = ground.round(x, z), stone = runs.some((run) => run.c.use === 'stone' && hypot(run.middle.x - x, run.middle.z - z) < 18)
      made++
      if (r() < 0.55 * plenty.open) together(x, z, 0.2, 2 + floor(r() * 2), { ...round, stone })
    }

    // 9. Hollows in bare earth, trodden wet, and what gathers in them.
    for (let n = 0, made = 0; n < 12 && made < 3; n++) {
      const x = x0 + 2 + r() * (size - 4), z = z0 + 2 + r() * (size - 4)
      if (ground.footing(x, z) !== 'dirt' || ground.solid(x, z, 1)) continue
      if (out.wet.some((q) => hypot(q.x - x, q.z - z) < 7) || r() > 0.85 - 0.5 * ground.round(x, z).wealth) continue
      out.wet.push({ x, z, wide: 1.7 * (0.5 + 0.7 * r()) })
      made++
      for (let k = 0; k < 2; k++) strew(x + (r() - 0.5) * 3, z + (r() - 0.5) * 3, litter(r, kind(x, z, here)))
    }
    // 10. Water-bearers set down their pails where the water runs.
    for (const [x, z] of ground.springs)
      if (inside(x, z))
        for (let k = 0; k < 5; k++) {
          const a = r() * 2 * PI, d = 1.1 + 1.4 * r()
          strew(x + sin(a) * d, z + cos(a) * d, pail(r))
        }
    return out
  }

  // The squares worked out so far within reach of a point, for what must not
  // cause any more to be: collision, and things drawn or picked up.
  const known = (x, z) => squares.get(key(floor(x / size), floor(z / size)))
  return {
    ground, size, leave,
    // A square by its number, worked out now if need be.
    square(i, j) {
      const k = key(i, j)
      let q = squares.get(k)
      if (!q) squares.set(k, (q = plan(i, j)))
      return q
    },
    has: (i, j) => squares.has(key(i, j)),
    peek: (i, j) => squares.get(key(i, j)),
    // Where something solid of a planned square stands. What stands on ground
    // built by hand is among that place's own blocks (settle, draw.js).
    blocked(x, z, r = 0.28) {
      for (const [u, v] of [[0, 0], [r + 1.6, 0], [-r - 1.6, 0], [0, r + 1.6], [0, -r - 1.6]]) {
        const q = known(x + u, z + v)
        if (!q || (q === known(x, z) && (u || v))) continue
        for (const s of q.solids) {
          const a = x - s.x, b = z - s.z
          if (abs(a) < 4 && abs(b) < 4 && abs(a * s.c - b * s.s) < s.a + r && abs(a * s.s + b * s.c) < s.b + r) return true
        }
      }
      return false
    },
    forget: () => squares.clear(),
    get count() { return squares.size },
  }
}
