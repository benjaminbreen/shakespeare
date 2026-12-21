// Horses, carts, droves, dogs, cats and yard stock on the surveyed streets.
// See layers.js for what a layer may do, animals/street.js for the pool and
// how it follows Will, animals/behave.js for how the animals notice each
// other, and notes/animals.md for what the choices rest on.
import * as T from 'three'
import { survey } from './animals/survey.js'
import { streetAnimals } from './animals/street.js'

// The quarter's axes as the host's root sees them, from the two nodes'
// places in the scene. This is what the context's toPlace should give; it
// is worked out here as well because Southwark's town (Bankside) keeps its
// sim in the world's axes.
function axes(ctx, root) {
  const district = ctx.district
  if (!district.parent || !root.parent) return null
  district.updateWorldMatrix(true, false)
  root.updateWorldMatrix(true, false)
  const m = root.matrixWorld.clone().invert().multiply(district.matrixWorld)
  const inv = m.clone().invert()
  const e = m.elements
  const v = new T.Vector3()
  const toPlace = (x, z) => {
    v.set(x, 0, z).applyMatrix4(m)
    return [v.x, v.z]
  }
  const fromPlace = (x, z) => {
    v.set(x, 0, z).applyMatrix4(inv)
    return [v.x, v.z]
  }
  return { toPlace, fromPlace, turn: Math.atan2(e[8], e[10]), lift: e[13] }
}

export function animals(ctx) {
  // Worked out on first use, as the quarter may never be visited.
  let map = null
  let key = ''
  let live = null,
    view = ctx,
    waiting = null
  const check = typeof location !== 'undefined' && /[?&](check|hooks)/.test(location.search)
  return {
    attach(host) {
      if (!host?.root || !host?.sim) return
      const found = axes(ctx, host.root)
      // Wait for the quarter and the town to stand in the scene.
      waiting = found ? null : host
      if (!found) return
      view = { ...ctx, ...found }
      const k = found ? [found.toPlace(0, 0), found.toPlace(100, 0), found.lift].join() : 'context'
      if (!map || k !== key) map = survey(view)
      key = k
      live?.dispose()
      live = streetAnimals(view, map, host)
      if (check) {
        window.streetAnimals ??= {}
        window.streetAnimals[ctx.id] = live
      }
    },
    detach() {
      live?.dispose()
      live = null
      waiting = null
    },
    update() {
      if (waiting) this.attach(waiting)
      live?.update()
    },
    things(out) {
      live?.things(out)
    },
    blocked(x, z, r) {
      if (!live) return false
      const [u, v] = view.toPlace(x, z)
      return live.blocked(u, v, r)
    },
    dispose() {
      live?.dispose()
      live = null
      waiting = null
    },
  }
}
