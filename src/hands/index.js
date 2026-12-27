// What Will can do with a thing the player has clicked.
//
//   index.js     what can be done with each kind of thing, going over to it,
//                and doing it
//   crates.js    packing crates: opening them, what is in them, what comes
//                of it
//   walk.js      the way across the street
//   contents.js  what is in the crates, and where
//   goods.js     the models of it       casing.js  an opened crate
//   poses.js     what his body does
//
// A click on a thing opens its note with a line or two that can be done
// (src/things/tooltip.js). Only what can be done here and now is listed.
// He walks over and does it. E beside a crate opens the same note.
import { canRead, read } from '../reading/reader.js'
import { G, hypot, cos, sin, atan2 } from '../game/session.js'
import { nearby } from '../game/interact.js'
import { offer as prompted } from '../game/prompt.js'
import { inRoom } from '../game/player.js'
import { say } from '../game/panels.js'
import { reachOf } from '../ideas/senses.js'
import { subjects } from '../ideas/looks.js'
import { vitality } from '../world/vitality.js'
import { tableware } from '../things/tableware.js'
import { physical } from '../things/physical.js'
import { save } from '../world/save.js'
import { way, walker } from './walk.js'
import { crates } from './crates.js'

export const FAR = 14 // no farther than this to go and do something
const store = save.section('hands')

export function installHands(scene) {
  const known = { clicks: 0, ...store.read() }
  let going = null, job = null, chosen = null
  const here = () => G.town.props?.impacts
  const bodies = () => here()?.field.byId

  // Whether he is free to go and do anything at all.
  const free = () =>
    !G.mode && !G.ride && !G.mount && !G.sense && !G.thief?.busy && !vitality.down && !G.place.heist &&
    !G.walker.motion.swim && !G.walker.motion.climb && !G.walker.motion.air && !(G.walker.y > 0.6) && !G.writing?.active()

  // ---- Going over --------------------------------------------------------
  // He may stand close up to the thing itself.
  const inTheWay = (x, z, aim) => {
    for (const p of here()?.nearby(x, z) || [])
      if (!p.held && !p.gone && p.h > 0.24 && hypot(p.x - x, p.z - z) < p.r + (p === aim ? 0.18 : 0.3)) return true
    return false
  }
  function go(m, near, then, { face = null } = {}) {
    const goal = at(m), from = { x: G.p.x, z: G.p.z }
    // Where he is already may be tighter than this, and he can step out of it.
    const open = (x, z) => hypot(x - from.x, z - from.z) < 0.4 || (G.place.free(x, z, 0.3) && !inTheWay(x, z, m.body))
    const clear = (a, b) => {
      const d = hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.16)
      for (let i = 1; i <= n; i++) if (!open(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false
      return true
    }
    const path = way(G.p, goal, open, clear, near)
    if (!path) return say('He can’t get to it from here.', { now: true }), false
    going = { m, near, then, face: face || (() => at(m)), walk: walker(path, goal), t: 0, turn: 0 }
    return true
  }
  // Where a thing is now, for one that moves.
  const at = (m) => m.body || m.who || m
  const within = (m, d) => (x, z) => {
    const g = at(m)
    return hypot(x - g.x, z - g.z) < d
  }

  // The town is told which way he goes. `keys` is true when the player is
  // steering, which ends whatever he was sent to do. Null leaves it to them.
  function steer(keys, dt) {
    if (keys) {
      if (going) stop()
      if (job && job.hold !== true) end(true)
      return job ? { x: 0, z: 0 } : null
    }
    if (job) return { x: 0, z: 0 }
    if (!going) return null
    const { p } = G
    going.t += dt
    // Someone who has walked on is followed a little way.
    const g = at(going.m), moved = hypot(g.x - going.walk.goal.x, g.z - going.walk.goal.z)
    if (moved > 0.8 && going.t < 12) {
      const { m, near, then, face, t } = going
      if (!go(m, near, then, { face })) return going = null
      going.t = t
    }
    const there = going.near(p.x, p.z) && going.walk.left < 2
    const v = !there && going.walk.step(p, dt, inRoom() ? 1.66 : going.walk.left > 1 || hypot(g.x - p.x, g.z - p.z) > 5 ? 3.3 : 2.6)
    // The view comes round after him, unless the player is looking about.
    if (!G.drag && !G.first) {
      const to = atan2(g.x - p.x, p.z - g.z), off = atan2(sin(to - G.yaw), cos(to - G.yaw))
      if (Math.abs(off) > 0.5) G.yaw += (off - Math.sign(off) * 0.5) * (1 - Math.exp(-1.5 * dt))
    }
    if (v) return v
    if (!there && !near(going, 0.35)) {
      stop()
      say('He can’t get to it from here.', { now: true })
      return null
    }
    // He turns to it before he does anything.
    const to = going.face(), s = G.walker, want = atan2(to.x - p.x, to.z - p.z), off = atan2(sin(want - s.angle), cos(want - s.angle))
    s.angle += off * (1 - Math.exp(-14 * dt))
    going.turn += dt
    if (Math.abs(off) < 0.16 || going.turn > 0.5) {
      const { then } = going
      going = null
      then()
    }
    return { x: 0, z: 0 }
  }
  const near = (q, more) => {
    const g = at(q.m)
    for (let k = 0; k < 8; k++) if (q.near(G.p.x + more * sin(k * 0.785), G.p.z + more * cos(k * 0.785))) return true
    return hypot(g.x - G.p.x, g.z - G.p.z) < 0.9
  }
  function stop() {
    going = null
    chosen = null
  }

  // ---- Doing it ------------------------------------------------------------
  // A job has `time` in seconds, `step(q, dt)`, `pose(q)`, `done()` and
  // `quit()`. One with `hold: true` cannot be left half done.
  function start(next) {
    job = { q: 0, ...next }
    G.walker.vx = G.walker.vz = 0
  }
  function end(left = false) {
    const was = job
    job = null
    if (left) was.quit?.()
    else was.done?.()
    if (!job && !going) chosen = null
  }

  // ---- What can be done ------------------------------------------------------
  const boxes = crates({ go, start, leave: () => job && end(true), bodies, scene, free, say })
  // Do what E would do there, once he is near enough for E to offer it.
  function asOffered(m, test, again = 0) {
    // What E offers goes by the way the player looks, and he has been sent.
    const g = at(m), yaw = G.yaw
    const ask = () => {
      G.yaw = atan2(g.x - G.p.x, G.p.z - g.z)
      nearby()
      G.yaw = yaw
    }
    ask()
    if (!G.target || !test.test(prompted.label)) return say('Not from here.', { now: true })
    G.target()
    // A door is opened, and then he goes in.
    if (again) start({ time: 0.75, done: () => {
      ask()
      if (G.target && /^Enter/.test(prompted.label)) G.target()
    } })
  }
  function look(m, key) {
    const reach = reachOf(m) - 0.35
    go(m, within(m, reach), () => {
      if (G.ideas.gives(m) !== key) return
      const g = at(m), d = hypot(g.x - G.p.x, g.z - G.p.z)
      G.ideas.offer({ key, kind: 'look', d, m, thing: m.thing, name: subjects[key].name, who: m.who })
    })
  }
  // The note for a thing: a line about it, and what he could do. Null when
  // there is nothing he could.
  function verbs(m) {
    if (!m || !free()) return null
    const g = at(m), d = hypot(g.x - G.p.x, g.z - G.p.z)
    if (d > FAR || (m.y ?? 0) - G.p.y > 4.5) return null
    if (G.rest && !G.rest.f.outside) return null
    const list = []
    let line = ''
    const { body, who, door } = m
    if (body?.kind === 'crate') {
      const c = boxes.verbs(m)
      line = c.line
      list.push(...c.list)
    } else if (who && !who.away) {
      if (!who.speech || who.speech.source !== 'secret') list.push({ label: 'Talk to ' + (who.d?.female ? 'her' : 'him'), run: () => go(m, within(m, 1.9), () => G.town.talkTo(who)) })
    } else if (door) {
      const locked = G.place.entries?.locked(door)
      list.push(locked
        ? { label: 'Try the door', run: () => go(m, doorway(door), () => asOffered(m, /^Try the door/)) }
        : { label: 'Go in', run: () => go(m, doorway(door), () => asOffered(m, /^(Open|Enter)/, 1)) })
    } else if ((body && (physical[body.kind]?.hand || physical[body.kind]?.carry)) || m.tool) {
      if (!tableware.held && !G.props?.held) list.push({ label: 'Pick it up', run: () => go(m, within(m, 0.75 + (m.r > 0.3 ? 0.2 : 0)), () => asOffered(m, /^(Pick|Take|Lift)/)) })
    }
    // A book on a stall or a shelf is a real one, and can be read.
    if (canRead(m.thing.book)) list.push({ label: 'Read it', run: () => go(m, within(m, reachOf(m) - 0.35), () => read(m.thing.book)) })
    // What is for sale can always be looked at. Other things only while there
    // is something to be had from them.
    if (G.ideas?.isItem(m.thing)) list.push({ label: 'Look closely', look: true, run: () => go(m, within(m, reachOf(m) - 0.35), () => G.ideas.item(m)) })
    const key = body?.kind === 'crate' && !body.casing ? null : G.ideas?.gives(m)
    if (key && !list.some((v) => v.look)) list.push({ label: 'Look closely', look: true, run: () => look(m, key) })
    return list.length ? { line, list } : null
  }
  const doorway = (q) => (x, z) => {
    const r = G.place.entries.before(q, x, z)
    return r.z > 0.45 && r.z < 1.35 && Math.abs(r.x - q.doorX) < 0.6
  }

  function run(m, verb) {
    if (!free() || job) return
    if (G.rest) G.rest.rise = true
    chosen = m
    known.clicks++
    store.write(known)
    verb.run()
  }

  function update(dt) {
    if (chosen && !going && !job && !G.thief?.busy) chosen = null
    if ((going || job) && !free() && !job?.hold) {
      if (job) end(true)
      stop()
    }
    if (job) {
      job.q = job.time ? Math.min(1, job.q + dt / job.time) : 1
      const now = job
      now.step?.(now.q, dt)
      if (job === now && now.q >= 1) end()
    }
    boxes.update(dt)
  }

  // For E: the nearest crate he is facing.
  // It comes before what belongs to the whole yard, and before picking up
  // what has fallen out of it, but not before a person or a door.
  function offers(offer, taken) {
    if ((taken && !/^(Pick up|Go to|Examine)/.test(taken)) || job || going || !free() || G.rest || tableware.held || G.props?.held) return
    boxes.offers(offer)
  }
  // Escape calls him off whatever he was sent to do.
  function key(code) {
    if (code !== 'Escape' || !(going || (job && !job.hold))) return false
    if (job) end(true)
    stop()
    return true
  }
  return {
    verbs, run, steer, update, offers, key,
    // After the town has posed him.
    pose() {
      job?.pose?.(job.q)
      boxes.pose(!job)
    },
    // The line under the picture while he is at something.
    hint: () => job?.hint?.() || boxes.hint() || null,
    // What he is on his way to, or at work on.
    mark() {
      const m = chosen || G.picked?.()
      // Once he is at it there is no need to point it out.
      if (!m || job) return null
      const g = at(m)
      return { x: g.x, y: m.body ? m.body.y + m.body.h / 2 : m.y, z: g.z, r: m.r, tall: m.tall }
    },
    get busy() {
      return !!job
    },
    // What the camera should see past his shoulder.
    get subject() {
      return job?.at || null
    },
    get going() {
      return !!going
    },
    // Out of sight in a crate.
    get hidden() {
      return boxes.hidden
    },
    // The player has clicked on something and chosen a thing or two already.
    get learned() {
      return known.clicks > 2
    },
    crates: boxes,
  }
}
