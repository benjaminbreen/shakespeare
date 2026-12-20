// The seated company of the inn rooms and shops on the walks outside the
// City. Everyone in the street is the town's (src/town/).
import { G, sin, cos, atan2, hypot, abs } from './session.js'
import { makePerson } from '../players.js'
import { indoorProfile } from '../places/commons.js'
import { contact } from '../inn.js'
import { scene } from './stage.js'

// Keep up to eight figures ready. A room can lose its mesh and regain
// the same occupants even if two nearby seats share an animation slot.
const company = new Map()
function performer(place, room, index) {
  const key = room.id + '.' + index
  if (company.has(key)) return company.get(key)
  const profile = indoorProfile(place, room, index)
  const actor = makePerson(profile.kind, profile.seed, profile)
  actor.sheltered = true
  actor.root.visible = false
  scene.add(actor.root)
  actor.shade = contact(scene, 0.8, 0.71)
  company.set(key, actor)
  return actor
}

export function indoors(dt) {
  const { p, t, place } = G
  for (const m of company.values()) {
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
      const m = performer(place.id, q, index)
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
      const alarm = G.houseFire?.room===q && G.houseFire.age!=null && !place.entries.upper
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
      if (alarm) {
        const aim = atan2(G.houseFire.x-x,G.houseFire.z-z)
        const turn = atan2(sin(aim-angle),cos(aim-angle))
        seat.startled = Math.min(1,(seat.startled || 0) + 3*dt)
        m.root.rotation.y += turn*seat.startled
        m.update(t,dt,0,'idle',undefined,{brow:1.6,jaw:.41,emotion:'wary',look:{yaw:0,pitch:.13}})
        m.spine.rotation.x -= .13*seat.startled
        for (const limb of m.limbs) {
          limb.shoulder.rotation.x -= .53*seat.startled
          limb.elbow.rotation.x -= .87*seat.startled
        }
        m.seat = seat
        continue
      }
      seat.startled = 0
      m.update(t, m.seat === seat ? dt : 0.6, 0, seat.counter ? 'idle' : 'sit', undefined, {
        look, speaking, bench: !seat.counter, table: q.trade === 'inn',
      })
      m.seat = seat
    }
  }
  for (const [key, m] of company) {
    if (company.size <= 8) break
    if (m.root.visible) continue
    company.delete(key)
    scene.remove(m.root, m.shade)
    m.root.traverse((o) => {
      o.geometry?.dispose()
      o.skeleton?.dispose()
    })
    m.shade.geometry.dispose()
    m.shade.material.dispose()
  }
}
