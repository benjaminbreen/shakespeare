// The townspeople of the walks outside the City. Bankside's thirteen figures
// are cast again as the residents of each generated walk.
import { streetSound } from '../sound.js'
import { S } from '../settings.js'
import { G, sin, cos, atan2, hypot, abs, min, max, smoothstep, turn, vec } from './session.js'
import { cast } from '../places/bankside.js'
import { makePerson } from '../players.js'
import { contact } from '../inn.js'
import { scene } from './stage.js'

// Give each resident of the place a figure of the same kind.
export function assignCast() {
  const { place } = G
  const available = cast.slice()
  for (const m of cast) m.root.visible = m.shade.visible = false
  G.residents = place.people.map((data) => {
    const which = available.findIndex((m) => m.kind === data.kind)
    const [m] = available.splice(max(which, 0), 1)
    Object.assign(m, { x: data.x, z: data.z, a: data.a, path: data.path, story: data.story, beat: null, held: 0 })
    m.root.position.set(m.x, place.footing.body, m.z)
    m.root.rotation.y = m.a
    return m
  })
}

const afloat = vec()
export function people(dt) {
  const { residents, t, ride, focus, place, yaw } = G
  // Where Will is. On a ride his own position is his seat in the boat.
  const p = ride ? G.will.root.getWorldPosition(afloat) : G.p
  for (let m of residents) {
    const a = m.root.position
    let speed = 0,
      goal = m.a
    if (m.path) {
      const k = m.path
      // A walker stopped in talk takes up the beat again from where they
      // stand, so the time spent talking is left out of it.
      if (focus === m) m.held = (m.held || 0) + dt
      const u = (t - (m.held || 0)) * 0.092 + k.phase
      let dx = m.x + k.x * sin(u),
        dz = m.z + k.z * sin(u)
      // A passerby steps aside for a stationary neighbor or a waiting visitor.
      const avoid = (v) => {
        let d = hypot(v.x - dx, v.z - dz)
        if (d > 0.94) return
        const n = 0.61 * (1 - smoothstep(d, 0.26, 0.94))
        if (k.z) dx += Math.sign(m.x || 1) * n
        else dz += (k.phase > 2 ? -1 : 1) * n
      }
      if (!ride) avoid(p)
      for (const other of residents) if (!other.path) avoid(other.root.position)
      // The way the beat runs. A walker faces it while turning at either end.
      goal = atan2(k.x * cos(u), k.z * cos(u))
      if (m.beat !== k) {
        // New to this beat: already on it, wherever it has got to.
        m.beat = k
        a.x = dx
        a.z = dz
        m.root.rotation.y = goal
      } else if (focus !== m) {
        const ex = dx - a.x,
          ez = dz - a.z,
          d = hypot(ex, ez)
        speed = min(1.57, d / max(0.001, dt))
        const h = min(1, (dt * 1.57) / max(0.0001, d))
        a.x += ex * h
        a.z += ez * h
        // Face the way the feet go. A walker making up ground, or stepping
        // round a neighbour, is not always going the way the beat runs.
        if (speed > 0.25) goal = atan2(ex, ez)
      }
    }
    const nearby = hypot(a.x - p.x, a.z - p.z)
    const quiet = G.writing?.field.sneaking()
    if ((focus === m || (!m.path && nearby < 3.6 && !quiet)) && !ride) goal = atan2(p.x - a.x, p.z - a.z)
    m.root.rotation.y = turn(m.root.rotation.y, goal, 6.5, dt)
    m.root.visible = m.shade.visible = nearby < 44 && place.shown(a, p)
    if (m.root.visible) {
      m.shade.position.set(a.x, place.footing.shade, a.z)
      // A passer-by turns their head to Will as he comes near.
      const toWill = atan2(p.x - a.x, p.z - a.z) - m.root.rotation.y
      const sees = atan2(sin(toWill), cos(toWill))
      // Aim at Will’s eyes even when he is a head taller or shorter.
      const pitch = atan2(p.y - a.y + 1.62 * (G.will.height - m.height), max(0.65, nearby))
      const notice =
        S.motion.notice && !ride && nearby < 4.2 && abs(sees) < (quiet ? 1.1 : 1.7)
          ? { look: { yaw: sees * min(1, S.motion.notice), pitch: pitch * min(1, S.motion.notice) } }
          : undefined
      const foot = m.update(
        t,
        dt,
        speed,
        focus === m || (!m.path && sin(t * 0.85 + m.seed) > 0.85) ? 'talk' : 'idle',
        undefined,
        notice,
      )
      if (foot && !ride) {
        const dx = a.x - p.x,
          dz = a.z - p.z,
          d = hypot(dx, dz)
        if (d < 5)
          streetSound('step', 1 / (1 + 0.3 * d), Math.tanh((dx * cos(yaw) + dz * sin(yaw)) * 0.31), {
            x: a.x,
            z: a.z,
            speed,
          })
      }
    }
  }
}

// The same small company can play customers at a dozen different inns.
// A seat keeps its casting when its room is rebuilt. Only the nearest
// rooms in sight need a performer, even in a street of open shops.
const company = []
function performer(slot) {
  const kind = ['porter', 'player', 'woman', 'porter', 'woman', 'player', 'porter', 'woman'][slot]
  const actor = makePerson(kind, 480 + slot * 37)
  actor.root.visible = false
  scene.add(actor.root)
  actor.shade = contact(scene, 0.8, 0.71)
  return actor
}

export function indoors(dt) {
  const { p, t, place } = G
  for (const m of company) {
    if (!m) continue
    m.root.visible = m.shade.visible = false
    // A standing keeper occupies a small part of the floor behind the
    // counter. Once the keeper leaves, Will can stand in that spot.
    if (m.parts && m.parts.at(-1) === m.seat.counter) m.parts.pop()
    m.parts = null
  }
  const active = place.entries?.active
  if (!active?.size || G.ride) return
  const rooms = []
  for (const q of active) {
    if (!q.room?.visible || !q.occupied || !q.people.length) continue
    const [x, z] = q.at(q.doorX, 0)
    const d = hypot(x - p.x, z - p.z)
    if (d < 10.5) rooms.push({ q, d })
  }
  rooms.sort((a, b) => a.d - b.d)
  const quiet = G.writing?.field.sneaking()
  for (const { q } of rooms.slice(0, 3)) {
    // A common clock gives the pair at the long table a turn each,
    // leaving time for the other guest to answer or look at the board.
    const phrase = (t + (q.seed >>> 5) % 17) % 10.6
    for (const [index, seat] of q.people.entries()) {
      const { slot, position: [x, y, z], angle } = seat
      const m = company[slot] ??= performer(slot)
      if (m.root.visible) continue
      if (seat.counter) {
        q.parts.push(seat.counter)
        m.parts = q.parts
      }
      m.root.visible = m.shade.visible = true
      m.root.position.set(x, y, z)
      m.root.rotation.y = angle
      m.shade.position.set(x, y + 0.012, z)
      const a = atan2(p.x - x, p.z - z) - angle
      const yaw = atan2(sin(a), cos(a))
      const lookUp = !quiet && abs(yaw) < 1.47 && hypot(x - p.x, z - p.z) < 4.3
      const pair = q.trade === 'inn' && q.people.length === 2
      const turn = index ? phrase > 4.36 && phrase < 7.64 : phrase < 3.77 || (phrase > 8.1 && phrase < 8.95)
      if (m.seat !== seat) seat.seen = false
      if (lookUp && !seat.seen) seat.arrival = t
      seat.seen = lookUp
      const since = t - (seat.arrival ?? -10)
      const attending = lookUp && (seat.counter || since < 1.3 + slot * 0.12)
      const nod = attending && since < 0.82 ? sin(since * 7.66) * sin(since * 3.83) : 0
      const look = attending ? { yaw: yaw * (seat.counter ? 0.72 : 0.55), pitch: (seat.counter ? -0.02 : 0.16) - 0.14 * nod }
        : pair && phrase < 8.95
          ? { yaw: 0.07 * sin(t * 0.9 + slot), pitch: -0.022 + 0.055 * sin(t * (turn ? 3.7 : 2.1)) }
          : { yaw: 0.16 * sin(t * 0.88 + slot), pitch: -0.23 + 0.12 * sin(t * 0.61 + slot) }
      const speaking = seat.counter ? attending && since > 0.21 && since < 2.28 : pair && !attending && turn
      m.update(t, m.seat === seat ? dt : 0.6, 0, seat.counter ? 'idle' : 'sit', undefined, {
        look, speaking, bench: !seat.counter, table: q.trade === 'inn',
      })
      m.seat = seat
    }
  }
}
