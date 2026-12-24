// Depth that tells near things from far ones equally well.
//
// An ordinary depth buffer spends nearly all its precision on the first metre.
// Across the river it could not tell a timber from the wall 5 cm behind it, and
// the two flickered. Here the player's own view keeps depth the other way
// round, 1 at the lens and 0 far off, in floating point, which is fine enough
// at every distance.
//
// Only that view is turned, and only while its picture is being drawn: three has
// by then sorted what is in it and drawn the shadows. Reflections and pictures
// of far things stay as they were, even when drawn in the middle of it. Three's
// own setting for this turns every view, and in 0.182 it leaves polygon offsets
// the wrong way round.
//
// It needs EXT_clip_control. Without it nothing changes.
const kept = new WeakMap()

export function trueDepth(renderer) {
  let it = kept.get(renderer)
  if (!it) kept.set(renderer, (it = make(renderer)))
  return it
}

// How a depth d gives a distance: near / (x + y * d).
export function depthTerms(camera, turned, out) {
  const k = camera.near / camera.far
  return turned ? out.set(k, 1 - k) : out.set(1, k - 1)
}

function make(renderer) {
  const gl = renderer.getContext(), depth = renderer.state?.buffers?.depth
  const ok = !!depth?.setReversed && !!renderer.extensions.has('EXT_clip_control')
  if (!ok) return { ok, draw: (camera, paint) => paint() }

  let lens = null, on = false
  // Offsets lift a mark off the surface it lies on. One unit is the least step
  // of the buffer, now so small that rounding in the shader is larger.
  const offset = gl.polygonOffset.bind(gl), last = [0, 0]
  const lift = () => (on ? offset(-last[0], -last[1] * 600) : offset(last[0], last[1]))
  gl.polygonOffset = (factor, units) => {
    last[0] = factor
    last[1] = units
    lift()
  }
  const turn = (next) => {
    if (next === on) return
    on = next
    lens._reversedDepth = on
    lens.updateProjectionMatrix()
    depth.setReversed(on)
    // Three flips the value it clears to on the way there and not on the way back.
    depth.setClear(2)
    depth.setClear(1)
    lift()
  }
  // Shaders are the same either way, so none is built twice.
  depth.getReversed = () => false
  const render = renderer.render, shadows = renderer.shadowMap.render
  renderer.render = function (scene, camera) {
    const was = on
    if (was) turn(false)
    try {
      return render.call(renderer, scene, camera)
    } finally {
      if (on !== was) turn(was)
    }
  }
  renderer.shadowMap.render = function (lights, scene, camera) {
    shadows.call(this, lights, scene, camera)
    if (camera === lens) turn(true)
  }
  return {
    ok,
    draw(camera, paint) {
      lens = camera
      try {
        return paint()
      } finally {
        lens = null
      }
    },
  }
}

// For a vertex shader that sets its own depth: how far back the far plane is,
// and a depth right at the lens.
export const farPlane = '(projectionMatrix[3][2]>0.?0.:gl_Position.w*.999999)'
export const atLens = '(projectionMatrix[3][2]>0.?.95:-.9)'
