// From Southwark and from the river the houses along the wharves hide nearly
// all of the City behind them: the stalls of Cheapside, the paving, the lower
// parts of a hundred streets. This finds what they hide and leaves it out of
// the picture. St Paul's, the steeples and the upper rows stand higher and are
// kept.
//
// It is worked out from each still piece of the City, a few at a time, and from
// the carts and horses in its streets. What is hidden is on no layer, so
// nothing else has to know.
import * as T from 'three'
import { wharfEdge } from '../south/plan.js'
import { city } from '../country/lie.js'
import { graze } from '../country/screen.js'

const { min } = Math
// How far behind the wharves a piece must begin.
const deep = wharfEdge + 100

export function curtain() {
  const hidden = new Set(), box = new T.Box3(), from = new T.Vector3(1e9, 0, 0)
  let list = [], at = 0, frames = 0
  const known = (o) => o.isMesh && !o.isInstancedMesh && o.frustumCulled && o.geometry && o.name !== 'Crowd' && (!o.isSkinnedMesh || o.boundingSphere?.radius > 0)
  function covers(eye, o) {
    if (o.isSkinnedMesh) {
      // Whoever moves it says where it is. It may be some way on by the next look.
      o.boundingSphere.getBoundingBox(box).applyMatrix4(o.matrixWorld).expandByScalar(3)
    } else {
      const g = o.geometry
      if (!g.boundingBox) g.computeBoundingBox()
      if (g.boundingBox.isEmpty()) return false
      box.copy(g.boundingBox).applyMatrix4(o.matrixWorld)
    }
    const { min: a, max: b } = box
    if (a.x < deep || a.z < city.z + 40 || b.z > city.Z - 40) return false
    return b.y < min(graze(eye, a.x), graze(eye, b.x))
  }
  function lift() {
    if (!hidden.size) return
    for (const o of hidden) o.layers.enable(0)
    hidden.clear()
    list = []
    from.x = 1e9
  }
  return {
    lift,
    // `root` is the City and `eye` the lens.
    update(root, eye, budget = 0.5) {
      if (eye.x > wharfEdge || eye.z < city.z + 40 || eye.z > city.Z - 40) return lift()
      if (at >= list.length && (from.distanceToSquared(eye) > 36 || ++frames > 90)) {
        from.copy(eye)
        list = []
        at = frames = 0
        root.traverse((o) => { if (known(o)) list.push(o) })
      }
      for (const until = performance.now() + budget; at < list.length && performance.now() < until; at++) {
        const o = list[at]
        if (covers(from, o)) {
          if (o.layers.isEnabled(0)) { o.layers.disable(0); hidden.add(o) }
        } else if (hidden.delete(o)) o.layers.enable(0)
      }
    },
    size: () => hidden.size,
  }
}
