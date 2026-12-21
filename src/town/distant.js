// The people of a place who are too far off for a figure of their own: the
// same people, in the same clothes, drawn together (src/town/crowd/). This
// file reads the live record of each one, chooses the movement that goes
// with what they are doing, and hands both to the drawing.
//
// `distant(group, capacity, ground)` returns the update the town calls once
// a frame. `ground(x, z)` is the height they stand at, where the street is
// not level.
import { forWork } from './folk.js'
import { look, wardrobe } from './crowd/dress.js'
import { drawing } from './crowd/draw.js'
import { stock } from './crowd/store.js'

const { abs, atan2, cos, exp, floor, hypot, max, min, PI, sin } = Math
const tau = 2 * PI
export const furthest = 150
// What a standing person's trunk and arms do for each action of the round.
const actions = new Set(['talk', 'listen', 'call', 'work', 'laugh', 'bow', 'point', 'scold', 'startle', 'browse', 'sit'])
const change = 0.28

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
  } else if (!walking && actions.has(how.action)) upper = how.action === 'talk' ? 'talk' + (index % 2) : how.action
  out[0] = at(legs)
  out[1] = out[2] = out[3] = at(upper)
  if (goods) return
  // A hand that holds something keeps hold of it, whatever the rest does.
  const does = walking ? '.walk' : '.stand'
  if (arms[0]) out[2] = at(arms[0] + does)
  if (arms[1]) out[3] = at(arms[1] + does)
  if (arms[0] === 'knot') out[1] = at('knot' + does)
}

export function distant(group, capacity, ground = null) {
  const crowd = drawing(group, capacity)
  const walkers = new Map()
  const free = Array.from({ length: capacity }, (_, i) => capacity - 1 - i)
  const now = [0, 0, 0, 0], was = [0, 0, 0, 0]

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
    const d = forWork(s.d, s.job, s.carry)
    const inHand = s.carry ? 'books' : s.job === 'water' ? 'water' : s.loaded && 'ware.' + s.job in stock.number ? s.job : null
    w.goods = inHand === 'water' && !s.loaded ? 'dry' : inHand && (stock.goodsAs[inHand] ?? null)
    const long = d.outer === 'longcloak'
    const left = stock.heldAs[d.carry], right = stock.heldAs[d.aid]
    w.arms = [
      left === 'hang' && long ? 'front' : left,
      right === 'stick' && (long || (d.outer === 'cloak' && d.aid === 'staff')) ? 'forward' : right ?? (left === 'knot' ? 'hang' : undefined),
    ]
    const cut = look(d)
    w.sex = cut.sex
    w.stride = cut.stride
    w.height = cut.height
    crowd.dress(w.slot, wardrobe(d, s.job, inHand), cut)
  }
  function draw(s, t) {
    let w = walkers.get(s)
    if (!w) {
      const slot = slotFor(t)
      if (slot < 0) return
      w = { slot, index: s.index ?? slot, time: -Infinity, phase: 0, how: null, old: null, blend: 0 }
      walkers.set(s, w)
    }
    if (w.profile !== s.d || w.job !== s.job || w.carry !== s.carry || w.loaded !== s.loaded) dress(w, s)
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
    const action = gait >= 0 ? 'walk' : s.action || 'idle'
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
    w.time = t
    crowd.place(w.slot, s.x, (ground ? ground(s.x, s.z) : 0) + (s.lift || 0), s.z, s.angle, now, was, ease, w.yaw, w.nod, gait >= 0 ? 1 - ease : w.old?.gait >= 0 ? ease : 0)
  }
  // `eye` is Will, or whatever the full figures are measured from.
  function update(people, eye, t, threshold) {
    if (!crowd.start()) return
    for (const p of people) {
      if (p.away) continue
      const d = hypot(eye.x - p.x, eye.z - p.z)
      // `waiting`: in range of a full figure that is not built yet.
      if ((d < furthest || globalThis.crowdTest) && (p.waiting || d >= (p.detail ?? threshold))) draw(p, t)
    }
    crowd.end()
  }
  update.crowd = crowd
  update.forget = (s) => {
    const w = walkers.get(s)
    if (!w) return
    walkers.delete(s)
    free.push(w.slot)
  }
  return update
}
void atan2
void cos
void sin
void floor
