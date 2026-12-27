// A close look at one thing, from the first thought to what it is like.
//
// The camera goes in. The first thought comes at once, and anyone might have
// it. If he stays, a detail shows itself, and the camera moves nearer to it.
// Then he is asked what it is like, and one of the three answers brings a line
// with it, from his own work or from another book of the time. What the words
// say must be there to be seen: a look can name a scene (stages/), which puts
// it in the picture.
import { closeShot, skyShot } from './shot.js'
import { subjects, works } from './looks.js'
import { shelf } from './shelf.js'
import { nameOf } from './memory.js'
import { ranks } from './ranks.js'
import { glide } from '../game/camera.js'
import { near } from '../things/labels.js'
import { stage } from './stages/index.js'

const { max, min, hypot } = Math
export const DWELL = 3.4
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// The middle of the view, and how much of the world it takes in, for a mark
// from the register. `close` is 0 at first and 1 once he has seen the detail.
// `s` is the subject and `look` the look he is having, either of which may
// give a frame of its own.
export function framed(m, s, look, close = 0) {
  const person = !!s.person && (!!m.who || m.tall > 0.5)
  const half = max(m.tall || 0, m.r)
  if (person) {
    // All but the feet to begin with, then from the hat to below the waist.
    // The head is kept near the top of the picture, with room for a hat.
    const foot = m.y - m.tall * 1.05, height = m.tall * 2.165
    const frame = height * (close ? look?.frame || s.frame || 0.76 : 1.02)
    return { x: m.x, y: foot + height + 0.13 - frame * (look?.sit ?? 0.35), z: m.z, foot, frame, face: m.face, person }
  }
  const own = (close && look?.frame) || s.frame
  // A beast is looked at in the face.
  if (m.head) {
    m.head.updateWorldMatrix(true, false)
    const e = m.head.matrixWorld.elements, face = Math.atan2(e[12] - m.x, e[14] - m.z), out = m.r * 0.16
    return { x: e[12] + Math.sin(face) * out, y: e[13], z: e[14] + Math.cos(face) * out, foot: m.y - half, frame: own || (0.5 + m.r * 2) * (close ? 1 : 1.35), face, beast: true }
  }
  return { x: m.x, y: m.y + (look?.lift ?? s.lift ?? 0), z: m.z, foot: m.y - half, frame: own || min(3.8, max(0.46, half * 3.9)) * (close ? 1 : 1.2), face: m.face, both: m.both, flat: s.flat }
}

// Shuffle by a number that is the same for this look on this day.
function order(seed) {
  const all = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
  return all[Math.abs(Math.floor(seed)) % 6]
}

export function observer({ g, memory, view, keepIdea, speak, follow, calm, walled, still }) {
  let now = null
  const rankOf = (i) => ranks[i]

  // On a wide screen the words stand beside the thing and not over it.
  const beside = (q) => !q.sky && g.aspect() > 1.25
  function start(q) {
    const s = subjects[q.key]
    const i = memory.look(q.key, g, q.m)
    const fresh = !memory.seen(q.key)
    const look = i === null ? null : s.looks[i]
    glide(0.95)
    calm(q, true)
    const scene = look && stage(look.show, q, g)
    const at = () => {
      const v = scene?.view?.(now?.stage || 'thought') || framed(follow(q) || q.m, s, look, now && now.stage !== 'thought' ? 1 : 0)
      if (scene?.face !== undefined) v.face = scene.face
      if (scene?.side) v.side = scene.side
      // Nothing nearer the eye than this is in the picture (shot.js), and
      // nobody who stands about.
      if (scene?.cut) v.cut = scene.cut
      if (scene?.near) v.near = scene.near
      if (scene?.deep) v.deep = scene.deep
      return v
    }
    now = {
      q, s, i, look, at, scene, stage: 'thought', t: 0, held: 0, rank: fresh ? 0 : -1,
      id: 'look-' + nameOf(q.key, i ?? 0), text: s.first[0], title: capital(s.name), source: 'What anyone would say',
      // Small goods on a stall do not hide a man.
      shot: (q.sky ? skyShot : closeShot)({ at, toward: q.toward, from: g.p, walled, aspect: g.aspect(), still, beside: beside(q), others: q.sky ? [] : near(q.m.x, q.m.z, 3).filter((m) => !m.who && !(m.box && Math.max(...m.box) < 0.6) && m.thing.name !== 'William Shakespeare' && hypot(m.x - q.m.x, m.z - q.m.z) > 0.2) }),
      choice: 1, tried: i === null ? [] : memory.tried(q.key, i), lost: 0,
    }
    if (look) now.order = order(q.key.length * 7 + i * 3 + memory.state.used)
    g.sense = 'look'
    step(0)
    const thought = fresh || !s.first[1] ? s.first[0] : s.first[1]
    view.look({ title: capital(s.name), thought, rank: fresh ? ranks[0] : null, beside: beside(q) })
    now.voice = speak(thought)
  }
  function detail() {
    now.stage = 'like'
    now.t = 0
    now.rank = 1
    now.text = now.look.see
    now.source = 'Seen for himself'
    view.detail(now.look.see, ranks[1])
    now.voice = speak(now.look.see)
    now.asked = false
  }
  function ask() {
    now.asked = true
    view.ask(now.s.ask || 'What is it like?', now.order.map((k) => ({ label: now.look.like[k][0], spent: now.tried.includes(k) })), choose)
    now.choice = now.order.findIndex((k) => !now.tried.includes(k))
    view.point(now.choice)
  }
  function choose(n) {
    if (now?.stage !== 'like') return
    if (!now.asked) return
    const k = now.order[n]
    if (k === undefined || now.tried.includes(k)) return
    const [label, text] = now.look.like[k]
    now.stage = 'line'
    now.t = 0
    now.title = capital(now.s.name) + ': ' + label
    memory.looked(now.q.key, now.i, k)
    if (k === 0) {
      const [play, date] = works[now.look.from] || shelf[now.look.from]
      now.rank = 2
      now.text = '“' + now.look.line + '”'
      now.source = play + ', ' + date
      now.tags = now.look.tags
      view.line(n, now.look.line, now.source, ranks[2])
      now.voice = speak(now.look.line)
    } else {
      now.text = text
      now.source = 'Seen for himself'
      view.line(n, text, '', ranks[1])
      now.voice = speak(text)
    }
    now.done = true
  }
  // Keep the best he got, and let the street go on.
  function finish({ quick = false } = {}) {
    if (!now) return
    const { q, s, rank } = now
    const was = now
    now = null
    was.scene?.dispose?.()
    calm(q, false)
    memory.think(q.key)
    if (was.stage === 'like' && was.look) memory.looked(q.key, was.i, null)
    memory.rest(q.key, was.done ? 90 : was.stage === 'like' ? 25 : 5)
    g.sense = ''
    if (!quick) glide(0.8)
    g.composition = null
    const kept = rank >= 0 && keepIdea({
      id: was.id, kind: s.person ? 'gesture' : 'observation', title: was.title, text: was.text, source: was.source,
      tags: [...new Set([...(s.tags || []), ...(was.tags || [])])], rarity: ranks[rank].rarity,
    })
    view.leave(kept ? { title: was.title, rank: ranks[rank], raised: kept === 'raised' } : null)
  }
  // Only what matters each frame: where the camera is, and how long he has
  // looked.
  function step(dt) {
    const pose = now.shot.step(dt)
    // A beast that is watched stands still and looks back (see `heed` where
    // the beasts are moved).
    const beast = (follow(now.q) || now.q.m)?.beast
    if (beast) beast.heed = pose.eye
    g.composition = pose
    now.scene?.step?.(dt, { stage: now.stage, since: now.t, eye: pose.eye, bearing: pose.bearing })
  }
  function update(dt) {
    if (!now) return
    now.t += dt
    if (!follow(now.q)) {
      now.lost += dt
      if (now.lost > 0.5) return finish()
    } else now.lost = 0
    step(dt)
    if (now.stage === 'thought') {
      now.held = min(1, now.held + dt / max(DWELL, (now.voice || 0) + 0.9))
      view.hold(now.look ? now.held : 0)
      if (now.held >= 1) {
        if (now.look) detail()
        else if (now.t > max(DWELL, (now.voice || 0) + 1.4)) finish()
      }
    } else if (now.stage === 'like' && !now.asked && now.t > max(1.5, (now.voice || 0) * 0.8)) ask()
    else if (now.stage === 'line' && now.t > max(9, (now.voice || 0) + 4)) finish()
  }
  // Go on to the next thing, or out at the end.
  function next() {
    if (now.stage === 'thought') {
      if (now.t < 0.7) return
      if (now.look) detail()
      else finish()
    } else if (now.stage === 'like') {
      if (!now.asked) ask()
      else choose(now.choice)
    } else if (now.t > 0.5) finish()
  }
  function key(code) {
    if (!now) return
    const digit = /^(?:Digit|Numpad)([123])$/.exec(code)
    if (digit) return choose(+digit[1] - 1)
    if (code === 'Escape' || code === 'KeyX' || /^Key[WASD]$|^Arrow(Up|Down)$/.test(code)) {
      if (code === 'Escape' || now.t > 0.6 || now.stage !== 'thought') finish()
      return
    }
    if (code === 'ArrowLeft' || code === 'ArrowRight') {
      if (now.stage !== 'like' || !now.asked) return
      const way = code === 'ArrowRight' ? 1 : 2
      do now.choice = (now.choice + way) % 3
      while (now.tried.includes(now.order[now.choice]))
      view.point(now.choice)
      return
    }
    if (['KeyF', 'KeyE', 'Enter', 'Space'].includes(code)) next()
  }
  return {
    keep: () => (now?.q.who ? [now.q.who] : []),
    // What he is looking at, as it is now: for the faint light round it.
    get at() {
      return now && !now.q.sky && !now.scene?.hidden ? { m: follow(now.q) || now.q.m, line: now.stage === 'thought' ? 0.42 * min(1, max(0, 1.9 - now.t) / 1.2) : 0 } : null
    },
    start, update, key, next, finish, choose,
    get on() {
      return !!now
    },
    state: () => now && { key: now.q.key, stage: now.stage, asked: !!now.asked, rank: now.rank, held: now.held, look: now.i, order: now.order },
  }
}
