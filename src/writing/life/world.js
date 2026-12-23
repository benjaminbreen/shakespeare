import * as T from 'three'
import { shops } from './goods.js'
import { marker, reach } from './world-sign.js'

// Link a service to a resident. Never put a second model or a second
// collision body on the street. For a new district, supply its own cast.
export const services = [
  { id: 'bookseller', name: 'Ruth', place: 'Paul’s Churchyard', device: 'book' },
  { id: 'apothecary', name: 'Walter', place: 'Cheapside', device: 'mortar' },
  { id: 'grocer', name: 'Ellen', place: 'Cheapside', device: 'pear' },
  { id: 'vendor', name: 'Nan', place: 'Cheapside', device: 'loaf' },
  { id: 'clothier', name: 'Cicely', place: 'Little Conduit', device: 'scissors' },
  { id: 'marco', name: 'Marco', place: 'Cheapside', device: 'letter', with: 'Matteo' },
  { id: 'colette', name: 'Colette', place: 'Paul’s Churchyard', device: 'needle' },
]

function contact(def) {
  const shop = shops[def.id]
  return {
    ...def,
    kind: shop ? 'shop' : 'talk',
    label: shop ? 'Trade with ' + def.name + ' · ' + shop.name : 'Talk to ' + def.name,
    partner: def.with ? { name: def.with } : null,
  }
}

export function createLifeWorld({ scene, cast = services }) {
  const group = new T.Group()
  group.name = 'Trades and conversations'
  scene.add(group)
  const reduce = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')
  const contacts = cast.map(contact)
  const targets = new Map()
  let nearest = null,
    lastCity

  function showResident(person, city) {
    const citizen = city.world.sim.byName[person.name]
    if (!citizen || citizen.away) return false
    // In a full street only the nearest few have a figure of their own, and
    // the rest are drawn with the crowd. They are there to be met all the
    // same, and `figure` makes one for the talk (sessions.js).
    person.person = city.actorFor(citizen)
    person.citizen = citizen
    person.figure = () => (person.person ||= city.figure(citizen).actor)
    person.x = citizen.x
    person.z = citizen.z
    return true
  }

  function hide() {
    group.visible = false
    nearest = null
    targets.clear()
  }

  function update({ city, p, yaw, t, dt, cam, mode, hidden, visits }) {
    hide()
    if (city !== lastCity) {
      // A full district can be reclaimed once its rigs leave the scene.
      for (const q of contacts) q.citizen = q.person = q.partner = null
      lastCity = city
    }
    if (!city || mode) return
    const world = city.world,
      will = world.will
    const onFoot = !will.motion?.climb && !will.motion?.air && (will.y ?? 0) < 0.2
    group.visible = !hidden
    let best = 2.5
    for (const q of contacts) {
      if (q.sign) q.sign.hide()
      if (!showResident(q, city)) {
        q.person = q.citizen = q.partner = null
        continue
      }
      if (q.with) {
        q.partner ??= { name: q.with }
        if (!showResident(q.partner, city)) q.partner = null
      }
      const dx = q.x - p.x,
        dz = q.z - p.z
      q.distance = Math.hypot(dx, dz)
      targets.set(q.id, q)
      if (q.distance < 2.5 && onFoot && world.road.line(p, q, 0.025)) {
        // Prefer the face under the camera when two people cross the path.
        const facing = Math.cos(Math.atan2(dx, -dz) - yaw)
        const rank = q.distance + 0.62 * (1 - facing)
        if (rank < best) {
          best = rank
          nearest = q
        }
      }
    }
    if (hidden) return
    for (const q of targets.values()) {
      if (q.distance > reach || (q.person ? !q.person.root.visible : q.citizen.unseen)) continue
      q.sign ??= marker(group, q.device, q.kind === 'talk', q.citizen.index)
      const known = visits?.[q.id]?.talks > 0
      q.sign.update(q, cam, t, dt, nearest === q, known, reduce?.matches)
    }
  }

  return {
    update,
    near: () => nearest,
    at: (id) => targets.get(id) || null,
    hide,
    dispose() {
      hide()
      for (const q of contacts) q.sign?.dispose()
      group.removeFromParent()
    },
  }
}
