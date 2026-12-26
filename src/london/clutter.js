// What stands and lies about in the hand-built heart of the City, which the
// survey's own street furniture (dressing.js) does not reach: water tubs and
// benches at the walls, dung and firewood, a rail to tie a horse to and its
// trough, a midden, and stone and timber by the cathedral. The pieces are
// those of dressing.js wherever it has them.
//
// A layer of layers.js. Everything is chosen from the walls that stand
// (walls.js) when the place is finished, by the game's seed, so nothing
// here is set out by hand. What sticks out into the way is added to the
// place's own blocks. The movable things are only named here, as spots of
// kind 'strewn', and loose.js keeps them; a 'midden' brings pigs and a
// 'hitch' a horse (animals/).
import * as T from 'three'
import { Frame, heap } from '../places/craft.js'
import { rng } from '../world/random.js'
import { castAsOne } from '../world/chunks.js'
import { mark } from '../things/labels.js'
import { whole } from './heart.js'
import { walls } from './walls.js'
import { pieces, laystall, paper } from './dressing.js'
import { litter } from './loose/litter.js'
import { cask } from './loose/sites.js'

const { abs, atan2, cos, floor, hypot, max, min, sin, PI } = Math
// Squares of the ground, and how near the edge of one must be to be drawn.
const size = 40, near = 44, far = 52
const iron = 0x2f2622
const note = (kind, name, text) => ({ kind, name, also: '', note: text })
const notes = {
  rail: note('Post', 'A hitching rail', 'Two posts and a rail with rings, where a rider can tie his horse and go about his business on foot.'),
  trough: note('Water', 'A horse trough', 'Filled by the pail from the conduit, for horses come in from the country.'),
  stone: note('Work', 'Mason’s stone', 'Squared stone for mending the church. The spire of St Paul’s burnt in 1561 and has not been built again. The walls are patched a piece at a time.'),
  timber: note('Work', 'Oak baulks', 'Squared oak laid up on bearers to keep it off the wet ground.'),
  sand: note('Work', 'Sand and lime', 'Heaped for mortar.'),
  spur: note('Post', 'A corner post', 'Set at the corner of a house to take the knocks of cart wheels.'),
}

export function clutter(context) {
  if (!context.heart) return null
  const { district, heart, spots, height } = whole(context)
  const faces = walls(context)
  const group = new T.Group()
  group.name = 'Things standing in the street'
  district.add(group)
  // Each piece: where its middle meets the wall, which way it faces out,
  // and how to draw it there.
  const cells = new Map()
  const put = (x, z, a, draw) => {
    const k = floor(x / size) * 1024 + floor(z / size)
    if (!cells.has(k)) cells.set(k, { x: (floor(x / size) + 0.5) * size, z: (floor(z / size) + 0.5) * size, list: [], node: null })
    cells.get(k).list.push({ x, z, a, draw })
  }

  function settle() {
    faces.refresh()
    const r = rng(1593)
    const pick = (list) => list[floor(r() * list.length)]
    const taken = []
    // Ground to leave free: the way to each door, and the shop counters.
    const keep = []
    for (const q of heart.doors) {
      const c = cos(q.a), s = sin(q.a)
      const rect = (u, v, a, b) => keep.push({ x: q.x + c * u + s * v, z: q.z - s * u + c * v, a, b, c, s })
      rect(q.doorX, 1, q.doorWidth / 2 + 0.3, 1.2)
      if (q.shop) rect(q.windowX, 0.3, (q.width - q.doorWidth - 0.95) / 2 + 0.1, 0.9)
    }
    // Low blocks, trees and stalls: everything but the shells of houses.
    const low = heart.blocks.filter((b) => !b.parts && b.bottom === undefined)
    const free = (x, z, m = 0.1) =>
      !faces.hit(x, z, m) && !heart.indoors(x, z) &&
      !low.some((b) => x > b.x - m && x < b.X + m && z > b.z - m && z < b.Z + m) &&
      !keep.some((q) => {
        const u = x - q.x, v = z - q.z
        return abs(u) < 6 && abs(v) < 6 && abs(u * q.c - v * q.s) < q.a + m && abs(u * q.s + v * q.c) < q.b + m
      }) &&
      !taken.some((q) => hypot(q.x - x, q.z - z) < q.r + m)
    // Whether a piece w wide and d deep fits against a run, its middle at p,
    // and leaves room for people to pass before it.
    const fits = (run, p, w, d, way = 2) => {
      const { nx, nz, tx, tz } = run
      for (let u = -w / 2; u <= w / 2 + 0.01; u += w / 4)
        for (let v = 0.15; v <= d; v += 0.3) if (!free(p.x + tx * u + nx * v, p.z + tz * u + nz * v, 0.08)) return false
      for (let v = d + 0.3; v <= d + way; v += 0.4) if (faces.hit(p.x + nx * v, p.z + nz * v, 0.1)) return false
      return !!heart.street(p.x + nx * (d + 0.5), p.z + nz * (d + 0.5), 0.4)
    }
    // Set a piece against a run. A solid one is added to the place's blocks.
    const set = (run, p, w, d, draw, solid = true) => {
      const { nx, nz, tx, tz } = run
      const a = atan2(nx, nz)
      put(p.x, p.z, a, draw)
      taken.push({ x: p.x + (nx * d) / 2, z: p.z + (nz * d) / 2, r: hypot(w, d) / 2 + 0.25 })
      if (solid) {
        const hw = (abs(tx) * w + abs(nx) * d) / 2, hd = (abs(tz) * w + abs(nz) * d) / 2
        const x = p.x + (nx * d) / 2, z = p.z + (nz * d) / 2
        heart.blocks.push({ x: x - hw, X: x + hw, z: z - hd, Z: z + hd, high: false, set: true })
      }
    }
    let strewn = 0
    // A movable thing, for loose.js. The large ones keep clear of each other.
    const stood = []
    const strew = (x, z, piece) => {
      if (heart.obstruction(x, z, (piece.r ?? 0.05) + 0.03) || !heart.street(x, z, 0.2)) return false
      if (taken.some((q) => hypot(q.x - x, q.z - z) < min(q.r, 0.45))) return false
      if (piece.r > 0.15) {
        if (stood.some((q) => hypot(q.x - x, q.z - z) < q.r + piece.r + 0.05)) return false
        stood.push({ x, z, r: piece.r })
      }
      spots.push({ kind: 'strewn', x, z, piece: { ...piece, id: 'strewn/' + strewn++, x, z } })
      return true
    }
    const beside = (run, p, along, out, piece) =>
      strew(p.x + run.tx * along + run.nx * out, p.z + run.tz * along + run.nz * out, piece)

    const runs = []
    for (const run of faces.runs(-236, 35, -254, 151)) if (run && run.length > 0.9) runs.push(run)
    const yard = (p) => p.x > -40 && p.x < 27 && p.z < -78 && p.z > -175
    const church = (run) => !run.q.house && !run.q.lot
    const middle = (run) => run.at[floor(run.at.length / 2)]
    const shuffled = runs.map((run) => [r(), run]).sort((a, b) => a[0] - b[0]).map(([, run]) => run)

    // 1. The large pieces take the first choice of ground.
    const place = (list, count, apart, w, d, way, make) => {
      const done = []
      for (const run of list) {
        if (done.length >= count) break
        if (run.length < w) continue
        const p = middle(run)
        if (done.some((q) => hypot(q.x - p.x, q.z - p.z) < apart) || !fits(run, p, w, d, way)) continue
        make(run, p)
        done.push(p)
      }
    }
    // Paul's Cross, where the sermons are preached, keeps its steps clear.
    const byChurch = shuffled.filter((run) => church(run) && yard(middle(run)) && hypot(middle(run).x + 7.2, middle(run).z + 96.7) > 8)
    // Pigs were in every lane, whatever the City ordered. The midden lies
    // against the church, away from the shops, with open ground before it.
    const open = (run) => {
      const p = middle(run)
      for (let v = 1; v < 11; v++) if (faces.hit(p.x + run.nx * v, p.z + run.nz * v, 0.8)) return false
      return heart.footing(p.x + run.nx * 2.5, p.z + run.nz * 2.5) !== 'stone'
    }
    place(byChurch.filter(open), 1, 40, 2.6, 2.4, 3.6, (run, p) => {
      const a = atan2(run.nx, run.nz), at = (v) => [p.x + run.nx * v, p.z + run.nz * v]
      set(run, p, 2.4, 2.1, (b, y) => laystall(b, { x: 0, z: 1.15, a: 0 }, y, r))
      const [x, z] = at(3.5)
      spots.push({ kind: 'midden', x, z, a, r: 2.4, area: [x - 1.7, x + 1.7, z - 1.7, z + 1.7] })
      taken.push({ x, z, r: 1.2 })
      for (let i = 0; i < 9; i++) beside(run, p, (r() - 0.5) * 4, 2.3 + r() * 1.8, litter(r, 'midden'))
      beside(run, p, 2, 1.6, { kind: 'barrow', r: 0.42, h: 0.6, yaw: a + 0.7 })
    })
    place(byChurch, 3, 16, 3, 1.7, 2.4, (run, p) => {
      set(run, p, 2.7, 1.5, ashlar)
      beside(run, p, 1.9, 1, { kind: 'pail', r: 0.17, h: 0.3, fill: r() < 0.6 ? 'water' : undefined })
      if (r() < 0.6) beside(run, p, -2.1, 1.2, { kind: 'barrow', r: 0.42, h: 0.6, yaw: r() * 6 })
      for (let i = 0; i < 4; i++) beside(run, p, (r() - 0.5) * 4, 1.6 + r(), litter(r, 'stone'))
    })
    place(byChurch, 2, 14, 3.6, 1.1, 2.4, (run, p) => set(run, p, 3.4, 0.95, baulks))
    // A rail for a horse, and a trough by it, where a street or the yard is
    // wide enough for one to stand.
    const stand = (run, p) => {
      const a = atan2(run.nx, run.nz)
      set(run, p, 2.4, 0.8, hitch)
      const [x, z] = [p.x + run.nx * 2.25, p.z + run.nz * 2.25]
      spots.push({ kind: 'hitch', x, z, a: a + PI, r: 1.6 })
      taken.push({ x, z, r: 1.5 })
      for (const m of [1, -1]) {
        const q = { x: p.x + run.tx * 2.2 * m, z: p.z + run.tz * 2.2 * m }
        if (!fits(run, q, 1.5, 0.7, 2)) continue
        set(run, q, 1.5, 0.62, trough)
        beside(run, q, 1.05 * m, 0.4, { kind: 'pail', r: 0.17, h: 0.3, fill: 'water' })
        break
      }
      for (let i = 0; i < 3; i++) beside(run, p, (r() - 0.5) * 3, 1.5 + r() * 2, litter(r, 'stable'))
    }
    const houses = shuffled.filter((run) => !church(run))
    place(houses.filter((run) => yard(middle(run))).concat(byChurch), 1, 40, 2.5, 0.9, 5, stand)
    place(houses.filter((run) => middle(run).z > -78), 3, 45, 2.5, 0.9, 5, stand)

    // 2. At the house walls: what the household and the shop leave there.
    const kinds = [
      { w: 0.62, d: 0.6, odds: 3, draw: (b, y) => pieces.butt(b, 0, y, 0, r), solid: true, by: (run, p) => r() < 0.75 && beside(run, p, 0.62, 0.42, { kind: 'pail', r: 0.17, h: 0.3, fill: r() < 0.7 ? 'water' : undefined }) },
      { w: 1.5, d: 0.42, odds: 3, draw: (b, y) => pieces.bench(b, 0, y, 0, r), solid: true, by: (run, p) => r() < 0.6 && beside(run, p, r() - 0.5, 0.75, litter(r, 'house')) },
      { w: 1.9, d: 0.62, odds: 2, draw: (b, y) => pieces.firewood(b, 0, y, 0, r), solid: true },
      { w: 1.1, d: 0.62, odds: 2, draw: (b, y) => pieces.casks(b, 0, y, 0, r, 2), solid: true },
      { w: 0.7, d: 0.55, odds: 1, draw: (b, y) => pieces.barrow(b, 0, y, 0, r), solid: true },
      { w: 1.3, d: 0.9, odds: 2, draw: (b, y) => pieces.muck(b, 0, y, 0, r, 0.62), solid: false, by: (run, p) => { for (let i = 0; i < 3; i++) beside(run, p, (r() - 0.5) * 2.4, 0.9 + r() * 0.7, litter(r, 'midden')) } },
      { w: 1.1, d: 0.78, odds: 1, draw: (b, y) => { pieces.horseBlock(b, 0, y, 0); pieces.rings(b, 0.7, 0) }, solid: true },
      { w: 1.35, d: 0.95, odds: 1, draw: (b, y) => pieces.cellar(b, 0, y, 0), solid: false },
    ]
    const bag = kinds.flatMap((k) => Array(k.odds).fill(k))
    for (const run of houses) {
      // One to every few paces of open wall.
      for (let n = 1 + floor(run.length / 7); n > 0; n--) {
        if (r() > 0.62) continue
        for (let tries = 0; tries < 5; tries++) {
          const k = pick(bag), p = pick(run.at)
          if (run.length < k.w || !fits(run, p, k.w, k.d)) continue
          set(run, p, k.w, k.d, k.draw, k.solid)
          k.by?.(run, p)
          break
        }
      }
      // A post or a stone at the corner, against the wheels.
      if (run.to && r() < 0.3) {
        const p = run.at.at(-1), q = { x: p.x + run.nx * 0.24 + run.tx * 0.1, z: p.z + run.nz * 0.24 + run.tz * 0.1 }
        if (free(q.x, q.z, 0.12) && heart.street(q.x, q.z, 0.8)) {
          put(q.x, q.z, atan2(run.nx, run.nz), (b, y) => {
            pieces.post(b, 0, y, 0, 0, r, {})
            mark(b, 0, y + 0.5, 0, 0.2, notes.spur)
          })
          taken.push({ ...q, r: 0.2 })
        }
      }
    }

    // 3. Litter: along the walls, where it is swept or kicked, and a little
    // on the open ground.
    for (const run of runs) {
      const home = church(run) ? 'stone' : middle(run).x > 18 && yard(middle(run)) ? 'books' : 'house'
      for (let n = floor(run.length / 6.5 + r()); n > 0; n--) {
        const p = pick(run.at)
        const first = 0.2 + 1.1 * r() * r()
        beside(run, p, r() - 0.5, first + (run.q.house ? 0.55 : 0), litter(r, home))
      }
    }
    for (let i = 0; i < 120; i++) {
      const x = -16 + 42 * r(), z = -175 + 97 * r()
      if (heart.footing(x, z)) strew(x, z, litter(r, x > 14 ? 'books' : 'street'))
    }
    // What people have set down by a tree, a chest or a scaffold.
    const down = [
      () => cask('barrel', r), () => cask('kilderkin', r), () => cask('kilderkin', r),
      () => ({ kind: 'pail', r: 0.17, h: 0.3, fill: 'water' }), () => ({ kind: 'pail', r: 0.17, h: 0.3, tilt: PI / 2 }),
      () => ({ kind: 'basket', r: 0.24, h: 0.3, fill: 'apples' }), () => ({ kind: 'barrow', r: 0.42, h: 0.6, yaw: r() * 6 }),
      () => ({ kind: 'bale', r: 0.4, h: 0.58 }), () => ({ kind: 'crate', r: 0.3, h: 0.55 }), () => ({ kind: 'tub', r: 0.34, h: 0.4 }),
    ]
    // And a few loads left standing in the open yard, off the ground where
    // people gather for the sermon.
    const loads = []
    for (let i = 0; i < 200 && loads.length < 8; i++) {
      const x = -14 + 36 * r(), z = -172 + 92 * r()
      if (hypot(x + 7.2, z + 96.7) < 9 || !heart.street(x, z, 2.2) || heart.obstruction(x, z, 2)) continue
      if (loads.some((q) => hypot(q.x - x, q.z - z) < 9) || spots.some((s) => s.kind !== 'strewn' && hypot(s.x - x, s.z - z) < 4)) continue
      loads.push({ x: x - 0.1, X: x + 0.1, z: z - 0.1, Z: z + 0.1, load: true })
    }
    for (const q of [...low, ...loads]) {
      if (q.set || q.X - q.x > 5 || q.Z - q.z > 5 || (!q.load && r() > 0.85)) continue
      const x = (q.x + q.X) / 2, z = (q.z + q.Z) / 2, way = r() * 6.28
      const at = (piece, a, d) => {
        const w = (q.X - q.x) / 2 + d, l = (q.Z - q.z) / 2 + d
        return strew(x + sin(a) * w, z + cos(a) * l, piece)
      }
      // Two or three together on one side, and scraps all round.
      for (let i = q.load ? -1 : 0; i < 1 + floor(r() * 2.6); i++) {
        const piece = pick(down)()
        at(piece, way + (i - 1) * 1.1 + (r() - 0.5) * 0.4, piece.r + (q.load ? 0.3 : 0.12) + 0.35 * r())
      }
      for (let i = 0; i < 3; i++) at(litter(r, 'street'), r() * 6.28, 0.3 + r())
    }
    for (let i = 0; i < 1500; i++) {
      const x = -236 + 271 * r(), z = -254 + 405 * r()
      if (r() < 0.24 && heart.footing(x, z)) strew(x, z, litter(r, yard({ x, z }) && x > 12 ? 'books' : 'street'))
    }
    // Hollows in the bare earth, where it is trodden wet, and what gathers
    // in them.
    for (let i = 0, made = 0; i < 400 && made < 26; i++) {
      const x = made < 9 ? -14 + 38 * r() : -236 + 271 * r(), z = made < 9 ? -172 + 92 * r() : -254 + 405 * r()
      if (heart.footing(x, z) !== 'dirt' || !heart.street(x, z, 1.4) || heart.obstruction(x, z, 1)) continue
      if (spots.some((s) => s.kind === 'mire' && hypot(s.x - x, s.z - z) < 8)) continue
      spots.push({ kind: 'mire', x, z, a: 0, r: 1.2, size: 0.55 + 0.65 * r() })
      made++
      for (let k = 0; k < 3; k++) strew(x + (r() - 0.5) * 3, z + (r() - 0.5) * 3, litter(r, 'street'))
    }
    // Water-bearers set down their pails where the water runs.
    for (const [x, z] of heart.springs)
      for (let i = 0; i < 5; i++) {
        const a = r() * 2 * PI, d = 1.1 + 1.4 * r()
        strew(x + sin(a) * d, z + cos(a) * d, { kind: 'pail', r: 0.17, h: 0.3, fill: r() < 0.6 ? 'water' : undefined })
      }
  }

  function build(c) {
    const node = new T.Group()
    const b = new Frame(node)
    // Timber is the common case, as in dressing.js.
    const box = b.box.bind(b)
    b.box = (x, y, z, w, h, d, k, t, s = 'wood', uv) => box(x, y, z, w, h, d, k, t, s, uv)
    const r = rng(floor(c.x * 31 + c.z * 7) >>> 0)
    for (const q of c.list) {
      const y = height(q.x, q.z)
      b.local(q.x, y, q.z, q.a, () => q.draw(b, 0.02, r))
    }
    // A few straws or an end of rope are not worth a drawing call apiece.
    for (const skin of ['straw', 'cloth', 'stone'])
      if (b.bins.has(skin) && (skin !== 'stone' || b.bins.get(skin).pos.length < 1500)) fold(b, skin, 'base')
    // The bills pasted on some posts.
    if (b.bins.has('paper')) b.material('paper', paper())
    b.complete()
    castAsOne(node)
    c.node = node
    group.add(node)
  }

  return {
    name: 'clutter',
    settle,
    update(p, instant) {
      for (const c of cells.values()) {
        const d = hypot(max(0, abs(c.x - p.x) - size / 2), max(0, abs(c.z - p.z) - size / 2))
        if (c.node) c.node.visible = d < far
        else if (d < near) {
          build(c)
          if (!instant) return
        }
      }
    },
    dispose() {
      for (const c of cells.values()) c.node?.traverse((o) => o.geometry?.dispose())
      group.removeFromParent()
    },
  }
}

// Draw what was made of one material with another.
function fold(b, from, to) {
  const s = b.bins.get(from), t = b.bins.get(to)
  if (!t) return
  const n = t.pos.length / 3
  for (const k of Object.keys(s)) for (const v of s[k]) t[k].push(k === 'index' ? v + n : v)
  b.bins.delete(from)
}

// --- The pieces dressing.js does not have ------------------------------------
// Each is drawn against a wall at z 0, standing out along +z from the ground
// at y.

// Squared blocks in two courses, one slid off, a length of moulding and a
// heap of sand.
function ashlar(b, y, r) {
  mark(b, 0, y + 0.4, 0.7, 0.8, notes.stone)
  const block = (x, h, z, w, a, c) => b.box(x, y + h, z, w, 0.34, 0.42, c, [0, a, 0], 'stone')
  const tone = () => [0xe6dcc2, 0xd8cdb2, 0xcabfa6][floor(r() * 3)]
  for (const [row, z] of [0.42, 0.9].entries())
    for (let x = -1.2, i = 0; x < 0.45; i++) {
      const w = 0.55 + r() * 0.25
      block(x + w / 2, 0.15, z, w - 0.03, (r() - 0.5) * 0.08, tone())
      if (!row && i < 2) block(x + w / 2 + 0.1, 0.49, z + 0.1, w - 0.05, (r() - 0.5) * 0.2, tone())
      x += w
    }
  b.box(-0.5, y + 0.13, 1.42, 0.6, 0.34, 0.4, tone(), [0.16, 0.5, 0.12], 'stone')
  // The drum of a shaft, on its side.
  b.cyl(0.62, y + 0.17, 1.2, 0.19, 0.19, 0.62, 0xd8cdb2, 12, [0, 0.5, PI / 2], 'stone')
  heap(b, 0.95, y, 0.6, 0.55, 0.36, 0xb7a27c, r)
  mark(b, 0.95, y + 0.2, 0.6, 0.4, notes.sand)
  for (let i = 0; i < 9; i++) {
    const s = 0.05 + 0.09 * r()
    b.box((r() - 0.5) * 2.6, y + s * 0.2, 1 + 0.5 * r(), s * 1.5, s, s, tone(), [r(), r() * 3, r()], 'stone')
  }
}
function baulks(b, y, r) {
  mark(b, 0, y + 0.35, 0.5, 0.9, notes.timber)
  for (const x of [-1, 1]) b.box(x, y + 0.05, 0.48, 0.12, 0.1, 0.9, 0x6d5d49)
  for (const [h, n] of [[0.22, 4], [0.45, 3], [0.68, 1]])
    for (let i = 0; i < n; i++) {
      const l = 2.7 + r() * 0.6
      b.box((r() - 0.5) * 0.3, y + h, 0.15 + 0.23 * (i + (4 - n) * 0.5) + (r() - 0.5) * 0.02, l, 0.21, 0.21, [0xb08d62, 0x9d8763, 0xc09a68][floor(r() * 3)], [(r() - 0.5) * 0.06, (r() - 0.5) * 0.03, 0])
    }
}
function hitch(b, y, r) {
  mark(b, 0, y + 0.9, 0.5, 0.8, notes.rail)
  const z = 0.55
  for (const x of [-1, 1]) {
    b.pole(x, y - 0.3, z, 0.085, 1.42, 0x857a6c, [0.02 * (r() - 0.5), r(), 0])
    b.cyl(x, y + 1.02, z, 0.09, 0.09, 0.04, iron, 8)
  }
  // The rail, rubbed pale by reins, and a ring by each post.
  b.rod([-1.16, y + 0.93, z], [1.16, y + 0.9, z], 0.05, 0xa08e74, 8)
  for (const x of [-0.6, 0.6]) {
    b.cyl(x, y + 0.91, z, 0.056, 0.056, 0.05, iron, 8, [0, 0, PI / 2])
    for (let i = 0; i < 7; i++) {
      const p = (k) => [x, y + 0.79 + 0.065 * cos((k / 7) * 2 * PI), z + 0.06 + 0.065 * sin((k / 7) * 2 * PI)]
      b.rod(p(i), p(i + 1), 0.009, iron, 4)
    }
  }
  // An end of rope left tied.
  for (let i = 0; i < 4; i++) b.cyl(0.12 + i * 0.022, y + 0.915, z, 0.06, 0.06, 0.02, 0xb59a68, 8, [0, 0, PI / 2], 'cloth')
  b.rod([0.16, y + 0.88, z + 0.05], [0.2, y + 0.5, z + 0.07], 0.011, 0xb59a68, 4)
}
function trough(b, y, r) {
  mark(b, 0, y + 0.35, 0.34, 0.6, notes.trough)
  const oak = 0x86745c, wet = 0x5b5040, z = 0.34
  for (const x of [-0.5, 0.5]) b.box(x, y + 0.06, z, 0.16, 0.14, 0.5, 0x9a8f7d, null, 'stone')
  b.box(0, y + 0.15, z, 1.4, 0.06, 0.46, wet)
  for (const s of [-1, 1]) {
    b.box(0, y + 0.33, z + s * 0.23, 1.44, 0.36, 0.05, s > 0 ? oak : wet, [s * 0.08, 0, 0])
    b.box(s * 0.68, y + 0.33, z, 0.05, 0.36, 0.44, oak)
    b.cyl(s * 0.52, y + 0.32, z, 0.265, 0.265, 0.03, iron, 4, [0, PI / 4, 0])
  }
  // Water a hand below the rim, with a little straw on it.
  b.box(0, y + 0.43, z, 1.3, 0.012, 0.42, 0x39433f, null, 'glass')
  for (let i = 0; i < 4; i++) b.box((r() - 0.5) * 1.1, y + 0.44, z + (r() - 0.5) * 0.3, 0.12, 0.004, 0.01, 0xc9aa60, [0, r() * 3, 0], 'base')
}
