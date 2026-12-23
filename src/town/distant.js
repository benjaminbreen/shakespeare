// The people of a place who are too far off for a figure of their own: the
// same people, in the same clothes, drawn together (src/town/crowd/). This
// file reads the live record of each one, chooses the movement that goes
// with what they are doing, and hands both to the drawing.
//
// `distant(group, capacity, ground)` returns the update the town calls once
// a frame. `ground(x, z)` is the height they stand at, where the street is
// not level. A person who becomes another record, a passer-by made a guest
// of the town, keeps their place in the drawing through `update.hand`.
import { contact } from '../inn.js'
import { forWork } from './folk.js'
import { look, wardrobe } from './crowd/dress.js'
import { drawing } from './crowd/draw.js'
import { stanceOf } from './crowd/stance.js'
import { stock } from './crowd/store.js'
import { HAND, AID, WARE, BOOKS, LOAD } from './drops.js'

const { abs, exp, hypot, max, min, PI } = Math
const tau = 2 * PI
export const furthest = 150
// What a standing person's trunk and arms do for each action of the round.
const actions = new Set(['talk', 'listen', 'call', 'work', 'laugh', 'bow', 'point', 'scold', 'startle', 'browse', 'sit'])
const change = 0.34

// The rows of the movement table for one way of moving at one moment.
function rows(out, w, how, t) {
  const { clips } = stock
  const { sex, arms, goods, index } = w
  const walking = how.gait >= 0
  const beat = ((w.phase / tau) % 1 + 1) % 1
  const at = (name) => {
    const clip = clips[sex + '.' + name]
    if (!clip) return 0
    const u = clip.seconds ? ((((t + index * 1.37) / clip.seconds) % 1) + 1) % 1 : beat
    return clip.row + u * clip.frames
  }
  const idle = 'idle' + (index % 3)
  const legs = walking ? 'walk' + how.gait : how.action === 'sit' ? 'sit' : idle
  let upper = legs
  if (goods) {
    const does = walking ? 'walk' : how.action === 'work' || how.action === 'call' ? how.action : 'stand'
    upper = goods + '.' + does
    if (!clips[sex + '.' + upper]) upper = goods + '.stand'
  } else if (!walking) upper = !actions.has(how.action) ? 'rest.' + w.stance : how.action === 'talk' ? 'talk' + (index % 2) : how.action
  out[0] = at(legs)
  out[1] = out[2] = out[3] = at(upper)
  if (goods) return
  // A hand that holds something keeps hold of it, whatever the rest does.
  const does = walking ? '.walk' : '.stand'
  if (arms[0]) out[2] = at(arms[0] + does)
  if (arms[1]) out[3] = at(arms[1] + does)
  if (arms[0] === 'knot') out[1] = at('knot' + does)
}

// Who is left out of a close view because they stand before it. There may be
// more than one crowd about, and it holds for them all.
let barred = null
export const leaveOut = (fn) => (barred = fn)
export const leftOut = (p) => !!barred?.(p)

export function distant(group, capacity, ground = null) {
  const crowd = drawing(group, capacity)
  const walkers = new Map()
  const free = Array.from({ length: capacity }, (_, i) => capacity - 1 - i)
  const now = [0, 0, 0, 0], was = [0, 0, 0, 0]
  // The soft shade under each of them, the same as the close figures have.
  // The checks run where there is no page to paint its picture on.
  const shades = typeof document === 'undefined' ? null : contact(group, 1.04, 0.7, 0, capacity)
  if (shades) {
    shades.name = 'Crowd shades'
    shades.frustumCulled = shades.matrixAutoUpdate = false
    Object.assign(shades.material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  }
  let shaded = 0
  function shade(s, y, size) {
    const m = shades.instanceMatrix.array, k = 16 * shaded++
    const c = size * Math.cos(s.angle), n = size * Math.sin(s.angle)
    // Laid along the ground, which may slope either way.
    const gx = ground ? (ground(s.x + 0.3, s.z) - y) / 0.3 : 0, gz = ground ? (ground(s.x, s.z + 0.3) - y) / 0.3 : 0
    m[k] = c
    m[k + 1] = c * gx - n * gz
    m[k + 2] = -n
    m[k + 3] = m[k + 7] = m[k + 11] = m[k + 4] = m[k + 6] = 0
    m[k + 5] = m[k + 15] = 1
    m[k + 8] = n
    m[k + 9] = n * gx + c * gz
    m[k + 10] = c
    m[k + 12] = s.x
    m[k + 13] = y + 0.012
    m[k + 14] = s.z
  }

  // Take the place of whoever has gone longest without being drawn.
  function slotFor(t) {
    if (free.length) return free.pop()
    let old = null, key = null
    for (const [s, w] of walkers) if (w.time < t && (!old || w.time < old.time)) {
      old = w
      key = s
    }
    if (!old) return -1
    walkers.delete(key)
    return old.slot
  }
  function dress(w, s) {
    w.profile = s.d
    w.job = s.job
    w.carry = s.carry
    w.loaded = s.loaded
    // What has been knocked out of their hands is not drawn in them.
    const mask = (w.mask = s.dropped?.mask || 0)
    let d = forWork(s.d, s.job, s.carry)
    if (mask & (HAND | LOAD)) d = { ...d, carry: 'none' }
    if (mask & AID) d = { ...d, aid: 'none' }
    const inHand = s.carry ? mask & BOOKS ? null : 'books' : s.job === 'water' ? 'water' : s.loaded && !(mask & WARE) && 'ware.' + s.job in stock.number ? s.job : null
    w.goods = inHand === 'water' && !s.loaded ? 'dry' : inHand && (stock.goodsAs[inHand] ?? null)
    const long = d.outer === 'longcloak'
    const left = stock.heldAs[d.carry], right = stock.heldAs[d.aid]
    w.arms = [
      left === 'hang' && long ? 'front' : left,
      right === 'stick' && (long || (d.outer === 'cloak' && d.aid === 'staff')) ? 'forward' : right ?? (left === 'knot' ? 'hang' : undefined),
    ]
    const cut = look(d)
    w.sex = cut.sex
    w.stance = stanceOf(d, (w.index * 0.618) % 1)
    w.stride = cut.stride
    w.height = cut.height
    w.worn = { carry: d.carry || 'none', aid: d.aid || 'none', inHand }
    crowd.dress(w.slot, wardrobe(d, s.job, inHand), cut)
  }
  function draw(s, t, near) {
    let w = walkers.get(s)
    if (!w) {
      const slot = slotFor(t)
      if (slot < 0) return
      w = { slot, index: s.index ?? slot, time: -Infinity, phase: 0, how: null, old: null, blend: 0 }
      walkers.set(s, w)
    }
    if (w.profile !== s.d || w.job !== s.job || w.carry !== s.carry || w.loaded !== s.loaded || w.mask !== (s.dropped?.mask || 0)) dress(w, s)
    const dt = t - w.time
    const fresh = dt > 0.4 || dt < 0
    const v = min(6, abs(s.speed || 0)) / w.height
    if (fresh) {
      w.phase = s.feet?.phase ?? s.phase ?? (w.index * 2.4) % tau
      w.how = w.old = null
      w.blend = 0
      w.yaw = w.nod = 0
    }
    // Which walk: the one nearest in pace, kept until another is clearly
    // nearer.
    const { paces, clips } = stock
    let gait = w.how?.gait ?? -1
    if (v < (gait >= 0 ? 0.08 : 0.16)) gait = -1
    else {
      const off = (i) => abs(Math.log(v / paces[i]))
      let best = max(0, gait)
      for (let i = 0; i < paces.length; i++) if (off(i) < off(best) - (gait >= 0 ? 0.08 : 0)) best = i
      gait = best
    }
    // The crowd has no stoop of its own: a bow that goes on will serve.
    const action = gait >= 0 ? 'walk' : s.action === 'gather' ? 'bow' : s.action || 'idle'
    if (!w.how) w.how = { gait, action }
    else if (w.how.gait !== gait || (gait < 0 && w.how.action !== action)) {
      w.old = w.blend < 0.5 ? w.how : w.old ?? w.how
      w.how = { gait, action }
      w.blend = 1
    }
    if (gait >= 0) w.phase += fresh ? 0 : ((v * w.height * dt) / (clips[w.sex + '.walk' + gait].stride * w.stride)) * tau
    else if (w.old?.gait >= 0 && !fresh) w.phase += 2 * dt * w.blend
    s.phase = w.phase
    rows(now, w, w.how, t)
    if (w.blend > 0) {
      rows(was, w, w.old, t)
      if (!fresh) w.blend = max(0, w.blend - dt / change)
    }
    const ease = w.blend * w.blend * (3 - 2 * w.blend)
    const turn = 1 - exp(-7 * min(0.1, max(0, dt)))
    w.yaw += ((s.gaze ?? 0.48 * (s.look || 0)) - w.yaw) * turn
    w.nod += ((s.nod || 0) - w.nod) * turn
    // Hands that rest on one another are not held off by a wide gown.
    const rests = (how) => (how && how.gait < 0 && !w.goods && !actions.has(how.action) ? 1 : 0)
    const resting = rests(w.how) * (1 - ease) + rests(w.old) * ease
    w.time = t
    const y = ground ? ground(s.x, s.z) : 0
    if (near && shades && !s.lift) shade(s, y, (0.58 * w.height + 0.02) * (s.fade ?? 1))
    crowd.place(w.slot, s.x, y + (s.lift || 0), s.z, s.angle, now, was, ease, w.yaw, w.nod, gait >= 0 ? 1 - ease : w.old?.gait >= 0 ? ease : 0, s.fade ?? 1, resting)
  }
  // `eye` is Will, or whatever the full figures are measured from. `view` is
  // where the picture is taken from and which way, so that nobody behind it
  // is worked on; those close by may still throw a shadow into it. `also`
  // is a second list of people.
  function update(people, eye, t, threshold, { view = null, also = null } = {}) {
    if (!crowd.start()) return
    shaded = 0
    show(people, eye, t, threshold, view)
    if (also) show(also, eye, t, threshold, view)
    crowd.end()
    if (!shades) return
    shades.count = shaded
    shades.visible = shaded > 0
    shades.instanceMatrix.clearUpdateRanges()
    shades.instanceMatrix.addUpdateRange(0, 16 * shaded)
    shades.instanceMatrix.needsUpdate = shaded > 0
  }
  function show(people, eye, t, threshold, view) {
    for (const p of people) {
      if (p.away) continue
      // Those with a figure of their own on show are `close`, where the place
      // keeps count of that; elsewhere they are all within the threshold.
      const d = hypot(eye.x - p.x, eye.z - p.z)
      if (d >= furthest || (p.close ?? d < threshold) || (d < 9 && leftOut(p))) continue
      if (view?.known) {
        const x = p.x - view.x, z = p.z - view.z, away = hypot(x, z)
        // Nor anyone the eye is all but touching.
        if (away < 0.75 && abs(view.y - 1.2) < 1.2) continue
        if (away > 24 && x * view.dx + z * view.dz < 0.3 * away) continue
      }
      draw(p, t, d < 70)
    }
  }
  update.crowd = crowd
  // What someone was last dressed as holding, for the checks.
  update.worn = (s) => walkers.get(s)?.worn
  update.dispose = () => {
    crowd.dispose()
    shades?.removeFromParent()
    shades?.geometry.dispose()
    shades?.material.dispose()
    shades?.dispose()
  }
  update.forget = (s) => {
    const w = walkers.get(s)
    if (!w) return
    walkers.delete(s)
    free.push(w.slot)
  }
  update.hand = (from, to) => {
    const w = walkers.get(from)
    if (!w) return
    update.forget(to)
    walkers.delete(from)
    walkers.set(to, w)
  }
  return update
}
