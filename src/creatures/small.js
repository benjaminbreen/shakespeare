// The small creatures Will may stop to look at: a snail, a spider, a robin, a
// moth at a lantern, a dor beetle, a toad, a wasp, a red admiral and a rat.
// At most three are about at once, chosen by the hour and the weather, and
// each is put down out of sight. The models are in small/.
import * as T from 'three'
import { rng } from '../world/random.js'
import snail from './small/snail.js'
import spider from './small/spider.js'
import robin from './small/robin.js'
import moth from './small/moth.js'
import beetle from './small/beetle.js'
import toad from './small/toad.js'
import wasp from './small/wasp.js'
import admiral from './small/admiral.js'
import rat from './small/rat.js'

export const kinds = [snail, spider, robin, moth, beetle, toad, wasp, admiral, rat]

const { sin, cos, PI, hypot, atan2 } = Math
const MOST = 3
const NEAREST = 4, FURTHEST = 13, GONE = 26, IN_SIGHT = 9
const PROPS = 16 // beyond this the post, web or bush is not drawn either
const BOOM = 6 // how far behind Will the camera may be

// Whether a place can be seen from a camera behind Will looking along yaw.
// Forward is (sin yaw, -cos yaw), as the walking camera has it.
export function inView(x, z, s) {
  if (hypot(x - s.x, z - s.z) > IN_SIGHT) return false
  const fx = sin(s.yaw), fz = -cos(s.yaw)
  const dx = x - (s.x - fx * BOOM), dz = z - (s.z - fz * BOOM)
  return (dx * fx + dz * fz) / (hypot(dx, dz) || 1) > 0.5
}

export function smallLife({ root, ground, free, lamps, seed = 1593 }) {
  const random = rng(seed)
  const made = new Map() // what each kind keeps between visits
  const live = []
  let job = null, wait = 0, hour = null

  const suits = (kind, state) => kind.chance(state.hour, state.rain) > 0

  // One of the kinds that suit the hour and are not already about.
  function choose(state, lamp) {
    const open = kinds.filter((k) => suits(k, state) && (!k.lamp || lamp) && !live.some((c) => c.kind === k))
    let left = random() * open.reduce((a, k) => a + k.chance(state.hour, state.rain), 0)
    return open.find((k) => (left -= k.chance(state.hour, state.rain)) <= 0) || open.at(-1)
  }

  // A lantern at a fair distance that nobody is looking at.
  function lampNear(state) {
    const fit = (lamps?.() || []).filter((l) => {
      const d = hypot(l.x - state.x, l.z - state.z)
      return d > NEAREST && d < FURTHEST && !inView(l.x, l.z, state)
    })
    return fit.length ? fit[Math.floor(random() * fit.length)] : null
  }

  // Which way is open ground from here, if an edge is close by.
  function edgeAt(x, z) {
    let nx = 0, nz = 0, shut = 0
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2, dx = sin(a), dz = cos(a)
      if (free(x + dx * 0.7, z + dz * 0.7, 0.05)) continue
      nx -= dx
      nz -= dz
      shut++
    }
    return { shut, out: shut && hypot(nx, nz) > 0.3 ? atan2(nx, nz) : null }
  }

  // Look over a few places a frame for one that is free, by an edge for
  // choice, and apart from the others.
  function* search(kind, where) {
    let best = null
    for (let i = 0; i < 36; i++) {
      if (i && i % 3 === 0) yield
      const state = where()
      const a = random() * PI * 2, d = NEAREST + random() * (FURTHEST - NEAREST)
      const x = state.x + sin(a) * d, z = state.z + cos(a) * d
      const luck = random(), turn = random() * PI * 2
      if (inView(x, z, state) || live.some((c) => hypot(c.self.centre.x - x, c.self.centre.z - z) < 4) || !free(x, z, kind.clear)) continue
      const edge = edgeAt(x, z)
      const score = (edge.shut && edge.shut < 6 ? 2 : 0) + luck
      if (!best || score > best.score) best = { x, z, score, edge: edge.out !== null, face: edge.out ?? turn }
      if (best.score > 2 && i > 8) break
    }
    return best
  }

  // Move from a spot towards the edge behind it as far as the way is free.
  function close({ x, z, face }, r) {
    const ux = -sin(face), uz = -cos(face)
    let d = 0
    while (d < 0.65 && free(x + ux * (d + 0.05), z + uz * (d + 0.05), r)) d += 0.05
    return { x: x + ux * d, z: z + uz * d }
  }

  function* place(where) {
    const state = where()
    const lamp = lampNear(state)
    const kind = choose(state, lamp)
    if (!kind) return
    const spot = kind.lamp ? { x: lamp.x, z: lamp.z, face: 0, lamp } : yield* search(kind, where)
    if (!spot) return
    if (!made.has(kind)) made.set(kind, yield* kind.build())
    yield
    // Will may have turned round or the weather changed while we worked.
    const now = where()
    if (inView(spot.x, spot.z, now) || !suits(kind, now)) return
    // Some keep right against the foot of a wall.
    if (kind.hug && spot.edge) Object.assign(spot, close(spot, kind.clear))
    const self = kind.make(made.get(kind), { ...spot, y: ground(spot.x, spot.z), rng: rng(Math.floor(random() * 4294967296)), ground, free })
    self.group.name = 'small-' + kind.look
    root.add(self.group)
    const creature = { kind, self, calm: false, time: 0 }
    self.step(0, 0, { will: now, calm: false, rain: now.rain, hour: now.hour, dist: hypot(spot.x - now.x, spot.z - now.z) })
    live.push(creature)
  }

  function remove(c) {
    root.remove(c.self.group)
    // What each visit makes for itself; the shared models are kept.
    c.self.group.traverse((o) => {
      o.skeleton?.dispose()
      if (o.isInstancedMesh) o.dispose()
    })
    c.self.dispose?.()
    live.splice(live.indexOf(c), 1)
  }

  let latest = null
  const where = () => latest

  return {
    update(t, dt, state) {
      latest = state
      const turned = hour !== null && hour !== state.hour
      hour = state.hour
      for (const c of [...live]) {
        const at = c.self.centre
        const d = hypot(at.x - state.x, at.z - state.z)
        const seen = inView(at.x, at.z, state)
        // The hour changes all at once, so what no longer belongs goes with it.
        // Rain comes on slowly, so there it waits until nobody is looking.
        if ((d > GONE && !c.stay) || (!c.stay && !suits(c.kind, state) && (turned || !seen)) || (c.self.gone && !seen)) {
          remove(c)
          wait = 2
          continue
        }
        c.self.group.visible = d < PROPS
        const near = d < (c.shown ? c.kind.near + 0.5 : c.kind.near)
        c.shown = near && !c.self.vanished
        for (const o of c.self.bodies) o.visible = c.shown
        if (!c.shown) continue
        c.self.step(t, dt, { will: state, calm: c.calm, rain: state.rain, hour: state.hour, dist: d })
      }
      wait -= dt
      if (!job && wait <= 0 && live.length < MOST) job = place(where)
      if (job && job.next().done) {
        job = null
        wait = 1.5
      }
    },
    things(out) {
      for (const c of live) {
        if (!c.shown) continue
        const s = c.self
        out.push({
          x: s.centre.x, y: s.centre.y, z: s.centre.z,
          r: c.kind.r, tall: c.kind.tall,
          face: s.face, doing: s.doing, look: c.kind.look, thing: c.kind.thing,
          // The creature itself, for a close view that asks something of it
          // (`self.cue`, read in its step; src/ideas/stages/beasts.js).
          self: s,
        })
      }
      return out
    },
    // `item` is an entry from things(), or its thing.
    calm(item, on) {
      const thing = item?.thing?.name ? item.thing : item
      for (const c of live) if (c.kind.thing === thing) c.calm = !!on
    },
    dispose() {
      for (const c of [...live]) remove(c)
      for (const kept of made.values()) release(kept)
      made.clear()
      job = null
    },
    // For the checks and the stage: what is about, and putting one there.
    about: () => live.map((c) => ({ look: c.kind.look, ...c.self.centre, shown: c.shown })),
    // One put here with `stay` keeps its place whatever the hour.
    put(look, x, z, face = 0, lamp = null, stay = false) {
      const kind = kinds.find((k) => k.look === look)
      if (!made.has(kind)) {
        const job = kind.build()
        let step
        while (!(step = job.next()).done);
        made.set(kind, step.value)
      }
      const self = kind.make(made.get(kind), { x, z, y: ground(x, z), face, lamp: lamp && { ...lamp }, rng: rng(seed), ground, free })
      root.add(self.group)
      self.step(0, 0, { will: latest || { x, z, y: 0, speed: 0, yaw: 0 }, calm: false, rain: latest?.rain || 0, hour: latest?.hour || 0, dist: 3 })
      const c = { kind, self, calm: false, shown: true, stay }
      live.push(c)
      return c
    },
  }
}

// Free every geometry and picture kept for a kind.
function release(kept) {
  if (!kept || typeof kept !== 'object') return
  if (kept.isBufferGeometry || kept.isTexture) return kept.dispose()
  if (kept instanceof T.Material) return kept.dispose()
  for (const v of Object.values(kept)) release(v)
}
