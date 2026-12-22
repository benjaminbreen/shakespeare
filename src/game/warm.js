// Shader programs built without stopping the picture.
//
// The graphics driver builds a program the first time it is drawn with, and
// the page waits. A program it has not met before takes it a third of a
// second and the City needs a hundred, so the first opening after a change
// to the shaders stood still for a quarter of a minute. Asked for ahead of
// time, the driver builds them on threads of its own.
//
//   warmUp      before the first frame: wait for the crowd's clothes, rehearse
//               the frame, build what it asks for, then hand the textures to
//               the card a few at a time
//   afterFrame  later on: something with a new program is left out of the
//               picture for the few frames until its program is ready
import * as T from 'three'
import { scene, cam, renderer, lite, draw } from './stage.js'
import { lens } from '../finish.js'
import { loading } from './slices.js'
import { begin, stock, work } from '../town/crowd/store.js'

// What besides the material decides its program, as a small number.
const kindOf = (geometry, material, object) =>
  (object.isInstancedMesh ? 1 : 0) + (object.instanceColor ? 2 : 0) + (object.isSkinnedMesh ? 4 : 0) +
  (geometry.attributes.color?.itemSize === 4 ? 8 : 0) + 16 * material.side
const built = Symbol('programs built')
// A pass over the whole picture is drawn with no scene, so with no lamps.
const bare = new T.Scene()

// For the checks: programs built in all, and the longest wait for one.
const shaders = (loading.shaders = { built: 0, waiting: 0, longest: 0 })

// Start on the programs of these draws. The picture they were drawn to and
// the lamps of their scene are part of what decides a program, so each lot is
// asked for as it was drawn. Depth materials stand in for an object's own.
function start(draws) {
  const lots = new Map()
  for (const d of draws) {
    const key = lots.get(d.to) || lots.set(d.to, new Map()).get(d.to)
    ;(key.get(d.from) || key.set(d.from, []).get(d.from)).push(d)
  }
  const before = renderer.getRenderTarget()
  for (const [to, scenes] of lots) {
    renderer.setRenderTarget(to)
    for (const [from, lot] of scenes) {
      // One depth material serves many objects and is turned from one side
      // to the other as it goes, so each draw is asked for as it was.
      const traverse = (each) => {
        for (const d of lot) {
          const { material } = d, { side } = material
          material.side = d.side
          each(Object.create(d.object, { material: { value: material } }))
          material.side = side
          d.program = renderer.properties.get(material).currentProgram
        }
      }
      // A shadow is drawn with the town's lamps and none of its haze.
      const { fog } = scene
      if (!from) scene.fog = null
      renderer.compile({ traverse, traverseVisible() {} }, lot[0].camera, from || scene)
      scene.fog = fog
    }
  }
  renderer.setRenderTarget(before)
}

// Reading a program's uniforms back waits on the driver for a millisecond or
// two, so it is done here and not in the frame.
function settle({ material, kind, program }) {
  program.getUniforms()
  program.getAttributes()
  ;(material[built] ||= new Uint8Array(48))[kind] = 1
  shaders.built++
}

// Everything `frame` would draw, with nothing drawn: one draw for each
// material and kind, noted in `asked`.
function rehearse(frame, asked) {
  const real = renderer.renderBufferDirect
  renderer.renderBufferDirect = (camera, from, geometry, material, object) => {
    renderer.leftOut = object
    const kind = kindOf(geometry, material, object)
    const to = renderer.getRenderTarget()
    const kinds = asked.get(material) || asked.set(material, new Map()).get(material)
    const key = kind + (to ? 0 : 100)
    if (!kinds.has(key)) kinds.set(key, { camera, from: from && !from.traverseVisible ? bare : from, material, object, kind, to, side: material.side })
  }
  try {
    frame()
  } finally {
    renderer.renderBufferDirect = real
    renderer.leftOut = null
  }
}

const nap = () => new Promise((done) => setTimeout(done, 8))

// The crowd's clothes are cut in a worker while the town is built, or here
// where there can be none. Until they are done the street would be empty.
export const cutClothes = begin

export function* warmUp(frame) {
  while (!stock.ready) {
    work(16)
    yield nap()
  }
  frame.set()
  yield
  const { distance, amount } = lens, asked = new Map()
  rehearse(frame.draw, asked)
  yield
  // The softer picture of a conversation is finished in other passes.
  Object.assign(lens, { distance: 3, amount: 1 })
  rehearse(frame.draw, asked)
  Object.assign(lens, { distance, amount })
  const draws = [...asked.values()].flatMap((kinds) => [...kinds.values()])
  // Nothing was drawn, so nothing may be taken as drawn.
  draw.afresh()
  yield
  for (let i = 0; i < draws.length; i += 6) {
    start(draws.slice(i, i + 6))
    yield
  }
  for (const d of draws) {
    while (!d.program.isReady()) yield nap()
    settle(d)
    yield
  }
  const textures = new Set()
  scene.traverseVisible((o) => {
    for (const m of o.material ? [].concat(o.material) : [])
      for (const v of Object.values(m)) if (v?.isTexture && !v.isRenderTargetTexture && v.image) textures.add(v)
  })
  for (const t of textures) {
    renderer.initTexture(t)
    yield
  }
  leaveOut()
}

// Things in the town whose programs are not yet built, and those being built.
let wanted = [], pending = []

function leaveOut() {
  if (lite && !renderer.extensions.has('KHR_parallel_shader_compile')) return
  const real = renderer.renderBufferDirect
  renderer.renderBufferDirect = function (camera, from, geometry, material, object, group) {
    // The town and its shadows. The passes that finish the picture, and the
    // views the stored light is worked out from, are never left out.
    if (from === null || from === scene) {
      const kind = kindOf(geometry, material, object)
      const have = (material[built] ||= new Uint8Array(48))
      if (have[kind] !== 1) {
        if (!have[kind]) {
          have[kind] = 2
          wanted.push({ camera, from, material, object, kind, side: material.side, to: renderer.getRenderTarget(), at: performance.now() })
        }
        // For what adds to a draw of its own just after it (town/crowd/draw.js).
        renderer.leftOut = object
        return
      }
    }
    renderer.leftOut = null
    real.call(renderer, camera, from, geometry, material, object, group)
  }
}

// Called after each frame. A program or two is asked for at a time, since
// writing out its text is work for this thread.
export function afterFrame() {
  if (pending.length)
    pending = pending.filter((d) => {
      if (!d.program.isReady()) return true
      settle(d)
      shaders.longest = Math.max(shaders.longest, performance.now() - d.at)
    })
  if (wanted.length) {
    const some = wanted.splice(0, 2)
    start(some)
    pending.push(...some)
  }
  shaders.waiting = pending.length + wanted.length
}
