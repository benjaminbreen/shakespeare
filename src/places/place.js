// What every walkable place offers the game. Bankside (bankside.js) and the
// generated walks, including St Helen's, all answer to the same shape, so
// the game never has to ask which one Will is in.
//
// Points given to a place and points it gives back are in world
// coordinates. A place may keep its own numbers inside.
//
// place = {
//   id                 'bank', 'city', 'edge', 'village', 'hamlet' or 'helen'
//   name, label        the title of the walk and the county line in the HUD
//   north              the compass bearing of north, in radians
//   guide              { title, text, sources() } for the guide panel
//   root               its Three.js group
//   blocks             solid boxes { x, z, X, Z, high, top }. The City
//                      replaces these with its own for each hour.
//   people             where the residents stand or walk: { kind, x, z, a, path, story }
//   footing            { body, shade }: the height of residents' feet and of their shadows
//   starts             named starting points, [x, z, yaw, pitch]
//   stream             the City's street loader, or undefined
//   free(x, z, r)      may a body of radius r stand here
//   groundAt(x, z)     height of the floor or ground under a point
//   setDown(x, z)      the height at which Will is put down here
//   roomAt(x, z)       the roofed room at a point, or null (camera, sound and light use it)
//   walled(e, p)       would a wall, lintel or ceiling hide Will, standing at p,
//                      from a camera at e
//   shown(a, p)        is a resident at a drawn while Will is at p
//   who(m)             { name, trade } for a resident this place knows by
//                      name, or null. Otherwise the figure keeps the name
//                      it has on Bankside.
//   placeName(p)       the short label in the HUD
//   offers(s, offer)   what E does here, if anything: calls offer(label, fn)
//   carry(dt)          moves whatever carries Will, before his pose is set
//   update(t, dt, s)   per frame, before the camera
//   light(t, cam)      per frame, after the camera
//   dispose()          leave the place. A generated walk frees what it
//                      made; Bankside is only hidden.
// }
//
// `s` is the game's shared state, G in src/game/session.js.
import { atHome, prepareHome, neighbour, trade } from '../helens/home.js'
import { westViews, districtName, landmarks } from '../west/walk.js'
import { readWalk } from '../cheap/save.js'
import { heightAt } from '../world/ground.js'
import { landing } from '../south/plan.js'

const { sin, cos, atan2, hypot } = Math

// Where Will may walk on each generated walk, in world coordinates, as
// [least x, most x, least z, most z]. The City's limits are also kept in
// src/cheap/clock.js as sim.limits, which hold the City's people and props
// inside the same edge; change both together.
const bounds = {
  helen: [-68.18, 44.9, -36.2, 36.7],
  city: [-31.6, 36, -165, 36.3],
  other: [-37, 37, -36, 36],
}

// Is any solid box in the way of a body of radius r at x, z. A lintel only
// stops what passes under it.
export function blocked(blocks, x, z, r) {
  for (const b of blocks)
    if (b.high !== 'lintel' && x > b.x - r && x < b.X + r && z > b.z - r && z < b.Z + r) return true
  return false
}
// Would a solid box hide Will from a camera at x, y, z.
export function screened(blocks, x, y, z) {
  return blocks.some(
    (b) =>
      b.high &&
      (!b.top || y < b.top + 0.08) &&
      (b.high !== 'lintel' || y > 2.22) &&
      x > b.x - 0.21 &&
      x < b.X + 0.21 &&
      z > b.z - 0.21 &&
      z < b.Z + 0.21,
  )
}
// Indoors, a camera above the ceiling or below the floor of Will's room
// would not see him.
export function underRoof(place, e, p) {
  if (!place.roomAt(p.x, p.z)) return false
  const floor = place.groundAt(p.x, p.z)
  return e.y > floor + 2.79 || e.y < floor + 0.12
}

const texts = {
  city: 'Follow the Cross and the conduit west into Paul’s Churchyard. A white dog marks Harrison’s bookshop. Or go east and listen to the singers in Cheapside. Press E to talk, X to whistle for Patch, K to keep a gesture after a bump and N to open the commonplace book. At the Little Conduit, climb the scaffold on the left or pick up the broom or barrels on the right. Aim by turning the view. Tap or click to swing or throw.',
  helen:
    'Look for the green door on the north side of the close. E takes you upstairs. At the table you can write your own lines and copy remarks from neighbours or Cheapside. Visit the pump, both doors of the church and the washing by the little garden. Press J to return to the close.',
  other:
    'Walk through a signed doorway and press E to examine the work inside. G opens the travel book. Look for an entry beside the local landmark.',
}

// A generated walk from settlement(id, seed), as a place. `game` holds what
// the walk may ask of the game: say, display, close, record, inspect,
// visit, place, roam and cross.
export function generated(district, game) {
  const { id, recipe, close } = district
  const city = id === 'city'
  const [x0, x1, z0, z1] = bounds[id] || bounds.other
  // Where Will may start on this walk, by name. A stop of St Helen's comes
  // before a shop door, and a door before one of the City's views.
  const doors = {}
  for (const room of district.rooms) if (!Object.hasOwn(doors, room.key)) doors[room.key] = room.approach
  const starts = { start: recipe.start, ...(city ? westViews : {}), ...doors, ...close?.stops }
  // St Helen's sets out the draft on the desk and the washing on the line.
  if (close) prepareHome(close)
  const place = {
    id,
    name: recipe.name,
    label: recipe.label,
    north: recipe.north || 0,
    guide: {
      title: recipe.name,
      text: texts[city ? 'city' : close ? 'helen' : 'other'],
      sources: () => game.record(recipe),
    },
    root: district.root,
    blocks: district.blocks,
    people: district.people,
    footing: { body: 0.003, shade: 0.006 },
    starts,
    stream: district.stream,
    // The rectangle, and any ground the walk opens beyond it: the City's
    // way south to the river (src/south/plan.js).
    free(x, z, r) {
      if ((x < x0 || x > x1 || z < z0 || z > z1) && !district.open?.(x, z, r)) return false
      return !blocked(place.blocks, x, z, r)
    },
    // A floor or the paving, on the ground as it rises and falls
    // (src/world/ground.js).
    groundAt(x, z) {
      const room = district.roomAt(x, z)
      return (room ? (room.floor ?? 0.036) : 0.001) + heightAt(x, z)
    },
    setDown: (x, z) => place.groundAt(x, z),
    roomAt: district.roomAt,
    // A camera under the ground of a slope is hidden as well.
    walled: (e, p) =>
      e.y < heightAt(e.x, e.z) + 0.15 || underRoof(place, e, p) || screened(place.blocks, e.x, e.y, e.z),
    shown: () => true,
    who(m) {
      const name = close && neighbour(m.story)
      return name ? { name, trade: trade(m.story) } : null
    },
    placeName: (p) =>
      district.roomAt(p.x, p.z)?.name || close?.name(p) || (city ? districtName(p) : recipe.name),
    offers(s, offer) {
      const { p, yaw } = s
      const q = district.roomAt(p.x, p.z)
      const door = district.rooms.find((k) => hypot(p.x - k.x, p.z - k.z) < 3.44)
      const facingDoor = door && cos(atan2(door.x - p.x, p.z - door.z) - yaw) > 0.9
      const conversation = s.city?.near()
      const trader = s.city && s.writing?.near()
      const site = s.city && !s.city.world.will.motion.climb && s.city.world.will.y < 0.12 && landmarks(p)
      if (close)
        atHome({
          district,
          p,
          residents: s.residents,
          offer,
          record: game.record,
          display: game.display,
          close: game.close,
          say: game.say,
          visit: game.visit,
          place: game.place,
          inspect: game.inspect,
          talk: (actor, trade, name, line, buttons) => {
            s.focus = actor
            game.display('speech', trade, name, line, buttons)
          },
          profile: s.will.profile,
          sleep: () => s.writing.bedtime(),
          rememberLine: (name, line) => s.writing.keep(name, line, 'voice', true),
          get lines() {
            return s.bookOfCheap?.lines || readWalk(s.seed)?.lines || []
          },
        })
      else if (q?.key === 'greyhound')
        offer('Read the dedication', () => {
          s.focus = q
          s.city.dedication()
        })
      else if (q) offer('Examine · ' + q.title, () => game.record(q, true))
      else if (
        trader &&
        !facingDoor &&
        (!conversation ||
          conversation[0] === 'Talk to ' + trader.name ||
          // Deliberately facing the stall at arm's length takes precedence
          // over a loose prop. Keep the purse and Peter's sheet reachable.
          (trader.distance < 1.58 &&
            cos(atan2(trader.x - p.x, p.z - trader.z) - yaw) > 0.88 &&
            !/^(Call out|Return the purse|Give Peter)/.test(conversation[0])))
      )
        offer(trader.label, () => s.writing.meet(trader))
      else if (conversation && !facingDoor) offer(...conversation)
      else if (site && !door)
        offer(site[0], site[1] === 'hill' ? s.city.sermon : () => s.city.evidence(site[1]))
      else if (hypot(p.x - recipe.marker[0], p.z - recipe.marker[1]) < 5.9)
        offer(recipe.subject, () => game.record(recipe))
      else if (door)
        offer('Enter · ' + door.name, () => {
          const x = door.x - sin(door.a) * 1.21,
            z = door.z - cos(door.a) * 1.21
          if (place.free(x, z, 0.282)) {
            game.place(x, z, -door.a, 0.057)
            game.roam()
          }
        })
      // At the foot of Paul's Wharf stairs a wherry waits.
      if (city && landing(p.x, p.z)) offer('Take a wherry to Bankside', () => game.cross('bank'))
    },
    carry() {},
    update(t, dt, s) {
      district.update(t, s.p)
      close?.writer?.update(t, s.mode === 'object' && !!s.focus?.writing && !s.focus.paper)
    },
    // river.js lights the generated walks itself, inside draw(), through
    // district.light(t, cam, lamps), because it holds the lamps.
    light() {},
    dispose: district.dispose,
  }
  return place
}
