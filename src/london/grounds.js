// Open grounds and special places on the surveyed streets: fields, markets,
// churchyards, inn yards and the edges of the town. See layers.js for what
// a layer may do and notes/grounds.md for the evidence.
//
// When the layer is made it works out where every site goes, from the plan
// alone, and pushes its spots. Each site is built when Will comes within
// its range, a few pieces a frame, and dropped when he leaves.
import { ground, at } from './grounds/find.js'
import { plan as fields, sails } from './grounds/fields.js'
import { plan as marketPlan, markets } from './grounds/markets.js'
import { plan as churchyards } from './grounds/churchyard.js'
import { plan as inns } from './grounds/inns.js'
import { plan as edges } from './grounds/edges.js'
import { plan as curiosities } from './grounds/curiosities.js'
import { site } from './grounds/kit.js'
import { grove } from '../places/grove.js'
import { wind } from '../world/air.js'
import { rng } from '../world/random.js'
import { Group } from 'three'
import { Frame } from '../places/craft.js'
import { castAsOne } from '../world/chunks.js'
import { finishBuild } from '../world/build.js'

const { abs, cos, sin, hypot, max, floor } = Math

// Sites are planned once per quarter; the plan never changes.
const planned = new Map()
export function sitesFor(context) {
  return planned.get(context.id) || finishBuild(prepareSites(context))
}

// The same, one kind of ground at a time.
export function* prepareSites(context) {
  if (planned.has(context.id)) return planned.get(context.id)
  const g = ground(context), list = []
  const add = (s) => {
    s.range ??= 140
    const place = (q) => {
      const [x, z] = q.off ? at(q, q.off[0], q.off[1]) : [q.x, q.z]
      return { x, z, a: q.a, w: q.w, d: q.d, top: q.top ?? 1.9 }
    }
    s.solid = (s.solid || []).map(place)
    // Volumes under a roof or cloth that Will may walk into but the camera
    // should not pass: stalls, galleries. top is metres above the ground.
    s.cover = (s.cover || []).map(place)
    // Keep the footprint from later sites, unless already taken.
    if (!s.spread) g.take({ x: s.x, z: s.z, a: s.a, w: s.w, d: s.d }, 0.6)
    s.reach = hypot(s.w, s.d) / 2
    list.push(s)
  }
  if (context.bank) {
    yield
    inns(g, add, context)
    yield
    marketPlan(g, add, context, markets.bank)
    yield
    churchyards(g, add, context)
    yield
    edges(g, add, context)
    yield
    curiosities(g, add, context)
  } else {
    yield
    inns(g, add, context)
    yield
    churchyards(g, add, context)
    yield
    fields(g, add, context)
    yield
    marketPlan(g, add, context, markets.city)
    yield
    edges(g, add, context)
    yield
    curiosities(g, add, context)
  }
  planned.set(context.id, list)
  return list
}

// Rectangles in 16 m bins for blocked() and screens(). The query takes a
// height over the ground: a rectangle counts only below its top.
function index(rects) {
  const bins = new Map()
  const key = (i, j) => i * 4096 + j
  for (const q of rects) {
      q.c = cos(q.a); q.s = sin(q.a)
      const rx = abs(q.c) * q.w / 2 + abs(q.s) * q.d / 2, rz = abs(q.s) * q.w / 2 + abs(q.c) * q.d / 2
      for (let i = floor((q.x - rx - 1) / 16); i <= floor((q.x + rx + 1) / 16); i++)
        for (let j = floor((q.z - rz - 1) / 16); j <= floor((q.z + rz + 1) / 16); j++) {
          const k = key(i, j)
          if (!bins.has(k)) bins.set(k, [])
          bins.get(k).push(q)
        }
    }
  return (x, z, r = 0.28, y = -Infinity) => {
    const row = bins.get(key(floor(x / 16), floor(z / 16)))
    if (!row) return false
    for (const q of row) {
      if (y >= q.top) continue
      const u = x - q.x, v = z - q.z
      if (abs(u * q.c - v * q.s) < q.w / 2 + r && abs(u * q.s + v * q.c) < q.d / 2 + r) return true
    }
    return false
  }
}

// Optional second argument for tests: { make(site) } replaces the
// geometry, and { now } the clock.
export function grounds(context, { make = null, now = () => performance.now() } = {}) {
  const list = sitesFor(context)
  for (const s of list) for (const p of s.spots || []) context.spots.push({ ...p, site: s.id })
  const solids = index(list.flatMap((s) => s.solid))
  const blocked = (x, z, r = 0.28) => solids(x, z, r)
  const covered = index(list.flatMap((s) => [...s.solid, ...s.cover]))
  const live = new Map()
  let job = null

  function begin(s) {
    if (make) return { s, node: make(s), done: true }
    const group = new Group()
    group.name = 'Grounds · ' + s.name
    group.position.set(s.x, 0, s.z)
    group.rotation.y = s.a
    const b = new Frame(group), flat = new Frame(group)
    const S = site(b, flat, s, context.height)
    // Trees and hedges, for a site that asks for them. They have leaves and
    // shadows of their own, so they stay out of the site's one caster.
    let plants = null
    const green = new Group()
    S.plants = () => (plants ??= grove(green, hash(s.id)))
    // Heights inside the group are given relative to the quarter's ground;
    // the group itself sits at y = 0 like the rest of the district.
    const r = rng(1593 + hash(s.id))
    return { s, node: group, S, b, flat, it: s.build(S, r), r, done: false, grown: () => plants && { plants, green } }
  }
  function finish(j) {
    if (make) return
    j.b.complete()
    j.flat.complete({}, false)
    // One caster for the site in place of one for each material.
    castAsOne(j.node)
    const grown = j.grown()
    if (grown) {
      grown.plants.finish()
      j.node.add(grown.green)
      j.sway = grown.plants.update
    }
    j.accents = [...Object.values(j.b.accents), ...Object.values(j.flat.accents)]
    // Turning sails, one small mesh each.
    j.spin = []
    for (const m of j.S.sails || []) {
      const hub = new Group()
      hub.position.set(m.u + sin(m.a) * 2.95, m.y, m.v + cos(m.a) * 2.95)
      hub.rotation.y = m.a
      const wheel = new Group()
      hub.add(wheel)
      const f = new Frame(wheel)
      sails(f, j.r)
      f.complete()
      j.node.add(hub)
      j.spin.push(wheel)
    }
    context.district.add(j.node)
  }
  function drop(j) {
    if (make) return make.drop?.(j.s)
    j.node.removeFromParent()
    j.node.traverse((o) => {
      o.geometry?.dispose()
      // The leaves have materials of their own; the painted sheets are shared.
      if (o.geometry?.attributes.flex) {
        o.customDepthMaterial?.dispose()
        o.material.dispose()
      }
    })
    for (const m of j.accents || []) m.dispose?.()
  }

  let clock = 0
  return {
    update(p, instant) {
      clock += 1 / 60
      // Drop what is behind, start what is near.
      for (const [id, j] of live) {
        if (hypot(j.s.x - p.x, j.s.z - p.z) - j.s.reach > j.s.range + 30) {
          if (job === j) job = null
          drop(j)
          live.delete(id)
        }
      }
      if (!job || instant) {
        let near = null, best = Infinity
        for (const s of list) {
          if (live.has(s.id)) continue
          const d = hypot(s.x - p.x, s.z - p.z) - s.reach
          if (d > s.range) continue
          if (instant) {
            const j = begin(s)
            if (!j.done) {
              while (!j.it.next().done);
              finish(j)
              j.done = true
            }
            live.set(s.id, j)
            continue
          }
          if (d < best) { best = d; near = s }
        }
        if (near && !instant) {
          job = begin(near)
          live.set(near.id, job)
          if (job.done) job = null
        }
      }
      // A little of the current job each frame.
      if (job && !instant) {
        const t0 = now()
        while (now() - t0 < 1.5) {
          if (job.it.next().done) {
            finish(job)
            job.done = true
            job = null
            break
          }
        }
      }
      for (const j of live.values()) {
        if (j.spin) for (const w of j.spin) w.rotation.z -= 0.006
        j.sway?.(wind.value)
      }
    },
    name: 'grounds',
    blocked,
    fixed: true,
    // A camera inside a wall, a range, or under a stall's cloth or an inn
    // gallery would lose sight of Will. Pieces without a top count to 1.9 m.
    screens: (x, y, z) => covered(x, z, 0.15, y - context.height(x, z)),
    // For tests: which sites stand now.
    standing: () => [...live.values()].filter((j) => j.done).map((j) => j.s.id),
    sites: list,
    dispose() {
      for (const j of live.values()) drop(j)
      live.clear()
      job = null
    },
  }
}

function hash(s) {
  let h = 7
  for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0)
  return h >>> 0
}
