// The animal Will is looking at, made over again with more care.
//
// The animals of the street are built light, because there are many and they
// are small in the picture. For a close look the same one is built again as
// the camera goes in: the same colours and horns, more in the face, a mouth
// that opens, lids that blink, and hair that stands off the skin
// (src/creatures/near.js, pelt.js). When it is ready it takes the other's
// place, copies whatever the other is doing, and the scene moves it from
// there. When he looks away the first one comes back.
//
// A mark from the register gives the model to copy as `body`. A model that
// can be made again has `again(rig)`, the steps that do it.
import * as T from 'three'
import { herd } from '../../creatures/rig.js'
import { pelt } from '../../creatures/pelt.js'
import { blink } from '../../creatures/near.js'
import { scene, cam, renderer, lite } from '../../game/stage.js'

const { exp, max, min } = Math
export const toward = (now, want, rate, dt) => now + (want - now) * (1 - exp(-rate * dt))

// How the coat of each kind grows, for pelt.js: how long and how thick a
// hair, and the share of that length left on the face.
const coats = {
  cow: { hair: 0.011, fine: 0.0036, soft: 0.45, face: 0.6, clear: 0.045 },
  sheep: { hair: 0.009, wool: 0.02, fine: 0.0019, lock: 0.0036, face: 0.6, clear: 0.02 },
  dog: { hair: 0.011, fine: 0.0016, soft: 0.75, face: 0.45, clear: 0.024 },
  horse: { hair: 0.0045, fine: 0.0017, soft: 0.45, face: 0.55, clear: 0.05 },
  pig: { hair: 0.017, fine: 0.0027, soft: 0.6, face: 0.3, clear: 0.03 },
  cat: { hair: 0.011, fine: 0.0012, face: 0.45, clear: 0.016 },
}
const heads = ['head', 'jaw', 'gape']

// The steps, with leave to stop between any two of them.
function* build(original, home, made) {
  const rig = herd(home, 'Close view')
  const model = yield* original.again(rig)
  yield
  made.model = model
  made.mesh = rig.bake()
  made.mesh.visible = false
  made.mesh.frustumCulled = false
  yield
  const N = model.named || {}
  const kind = coats[model.kind]
  if (kind && !lite) {
    const { face, ...rest } = kind
    made.pelt = pelt(made.mesh, { ...rest, mud: model.mud, short: [...heads.map((n) => [N[n], face]), [N.earL, face * 0.5], [N.earR, face * 0.5]].filter(([b]) => b) })
    made.pelt.visible = false
    yield
    // The program for the hair is made ready beside the game, not in a frame.
    let ready = false
    made.pelt.visible = true
    renderer.compileAsync(made.pelt, cam, scene).then(() => (ready = true), () => (ready = true))
    made.pelt.visible = false
    while (!ready) yield 'wait'
  }
}

// `body` is the model in the street. Returns:
//   step(dt, act)   each frame, after the town has moved. act(model, dt) is
//                   called once the understudy stands in, to move it on from
//                   the pose it has copied
//   body            the one that is seen
export function understudy(body) {
  let up = body.root
  while (up && !up.isSkinnedMesh) up = up.parent
  // An animal too far off to be drawn is out of the scene, and has no mesh.
  const home = up?.parent || scene
  const made = { model: null, mesh: null, pelt: null }
  let job = body.again ? build(body, home, made) : null
  let on = false, gone = false, wait = 0
  const seed = Math.random()
  function copy() {
    const a = body, b = made.model
    b.root.position.copy(a.root.position)
    b.root.rotation.copy(a.root.rotation)
    b.root.scale.copy(a.root.scale)
    for (const [name, bone] of Object.entries(a.named)) {
      const own = b.named[name]
      if (!own) continue
      own.position.copy(bone.position)
      own.quaternion.copy(bone.quaternion)
    }
  }
  function away() {
    for (const o of [made.pelt, made.mesh]) {
      if (!o) continue
      o.removeFromParent()
      o.geometry.dispose()
      o.material.dispose()
    }
    made.mesh?.skeleton.dispose()
  }
  return {
    get body() {
      return on ? made.model : body
    },
    get on() {
      return on
    },
    step(dt, act) {
      wait += dt
      if (job) {
        const stop = performance.now() + 5
        let next
        do next = job.next()
        while (!next.done && next.value !== 'wait' && performance.now() < stop)
        if (next.done) {
          job = null
          on = true
          made.mesh.visible = true
          if (made.pelt) made.pelt.visible = true
          body.root.userData.out = true
        }
      }
      if (!on) return
      copy()
      made.model.keep?.()
      act?.(made.model, dt)
      const k = blink(wait, seed)
      for (const shut of made.model.lids || []) shut(max(k, made.model.drowse || 0))
      made.model.root.updateMatrixWorld(true)
    },
    dispose() {
      if (gone) return
      gone = true
      job = null
      body.root.userData.out = false
      // The other is drawn again from the next frame on.
      if (on) requestAnimationFrame(away)
      else away()
    },
  }
}

// Build what is common to every animal of a kind before it is wanted: the
// first close view of a cow has a body to sculpt. A few milliseconds a frame,
// while one stands near enough to be looked at.
let warming = null
const warmed = new Set()
export function expect(body, ms = 3) {
  if (!warming) {
    // Birds are made afresh each time, and quickly.
    if (!body?.again || !coats[body.kind] || warmed.has(body.kind)) return
    warmed.add(body.kind)
    warming = body.again(herd(new T.Group(), 'Practice'))
  }
  const stop = performance.now() + ms
  while (performance.now() < stop) if (warming.next().done) return (warming = null)
}
