// Something carried in a dog's or a cat's mouth: a bone, a loaf it came by,
// a fish. It is a bone of the herd's one mesh, so it costs no draw. Let fall,
// it is told to the street (stir 'drop') and the town gives it a body.
import { bone, loaf, fish } from '../town/drop-shapes.js'
import { stir } from '../london/stir.js'

const { sin, cos } = Math
const draws = { bone, loaf, fish }

export function mouthful(rig, head, kind, at, size) {
  const part = rig.joint(head, ...at, draws[kind])
  part.scale.setScalar(size)
  let piece = null,
    since = 0
  const self = {
    kind,
    get full() {
      return part.scale.x > 0.01
    },
    // The fallen thing, while it can be got back.
    get piece() {
      return piece && !piece.gone ? piece : null
    },
    // `x, y, z` where the mouth is; `a` the way the beast faces.
    drop(t, x, y, z, a, by) {
      if (!self.full) return false
      const e = { kind: 'drop', x, y, z, a: a + Math.PI / 2, t, by, items: [kind], size: 1, vx: sin(a) * 0.5 + cos(a) * 0.3, vz: cos(a) * 0.5 - sin(a) * 0.3, r: 8 }
      stir.emit(e)
      // Nobody near enough to see: the beast hangs on to it.
      if (!e.piece) return false
      piece = e.piece
      since = t
      part.scale.setScalar(1e-5)
      return true
    },
    // Snatched up again, or after long enough another has been found.
    take(t) {
      if (self.full) return
      if (t !== undefined && t - since < 60 && self.piece) return
      if (piece) piece.gone = true
      piece = null
      part.scale.setScalar(size)
    },
    // Out of the way for a while, if there was nowhere to let it fall.
    hide() {
      part.scale.setScalar(1e-5)
    },
    get since() {
      return since
    },
  }
  return self
}
