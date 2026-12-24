import { greenery } from '../london/green.js'
import { cityStops } from '../world/sites.js'
import { yardGate } from '../world/atlas.js'
import { broad } from '../game/prompt.js'
import { bridgeScreen } from '../bridge/plan.js'
// What every walkable place offers the game. Bankside (bankside.js) and the
// generated walks, including St Helen's, all answer to the same shape, so
// the game never has to ask which one Will is in.
//
// Points given to a place and points it gives back are in world
// coordinates. A place may keep its own numbers inside.
//
// place = {
//   id                 'bank', 'city', 'edge', 'village', 'hamlet', 'helen', 'magpie' or 'windsor'
//   name, label        the title of the walk and the county line in the HUD
//   north              the compass bearing of north, in radians
//   guide              { title, text, sources() } for the guide panel
//   root               its Three.js group
//   blocks             solid boxes { x, z, X, Z, high, top }. The City
//                      replaces these with its own for each hour.
//   solids             the same boxes in world numbers, if blocks are not
//   stage              a group in world numbers for people and things, if root is not
//   people             where the residents stand or walk: { kind, x, z, a, path, story }
//   folk(seed)         its people for the town engine: { cast, streets: { pairs,
//                      calls }, voice } (src/town/README.md, src/town/folk.js)
//   talk(person, s)    Will speaks to one of them
//   town               the place's people and Will among them (src/town/),
//                      set by the game when the place is raised
//   course             what Will can climb: { decks, rope, vault, roll, clear }
//   starts             named starting points, [x, z, yaw, pitch]
//   stream             the scenery loader and its resource counters
//   free(x, z, r, y)   may a body of radius r stand here, at height y
//   groundAt(x, z)     height of the floor or ground under a point
//   setDown(x, z)      the height at which Will is put down here
//   roomAt(x, z)       the roofed room at a point, or null (camera, sound and light use it)
//   shell(p)           the inner faces of the room Will is in (shell.js), for the
//                      camera. null where there is none, undefined between two
//   walled(e, p)       would a wall, lintel or ceiling hide Will, standing at p,
//                      from a camera at e
//   shown(a, p)        is a person at a drawn while Will is at p
//   placeName(p)       the short label in the HUD
//   offers(s, offer)   what E does here, if anything: calls offer(label, fn)
//   carry(dt)          moves whatever carries Will, before his pose is set
//   update(t, dt, s)   per frame, before the camera
//   light(t, cam)      per frame, after the camera
//   dispose()          release a generated walk or put Bankside to sleep
// }
//
// `s` is the game's shared state, G in src/game/session.js.
import { magpie } from '../play/heist.js'
import { yardDecks, yardRope } from '../play/route.js'
import { openHouse } from '../houses/household.js'
import { openShops } from '../west/company.js'
import { atHome, prepareHome, neighbour, trade, listen } from '../helens/home.js'
import { company } from '../town/folk.js'
import { commons, voice } from './commons.js'
import { westViews, districtName, landmarks } from '../west/walk.js'
import { readWalk } from '../cheap/save.js'
import { quarter } from '../london/plots.js'
import { quarterOf } from '../london/city.js'
import { heightAt } from '../world/ground.js'
import * as outside from '../country/index.js'
import { limitsFor, inside } from '../world/limits.js'
export { bounds } from '../world/limits.js'
import { landing } from '../south/plan.js'
import { blocked, screened } from '../world/solids.js'
import { chamberOf, fitted } from './shell.js'
export { blocked, screened }

const { sin, cos, atan2, hypot } = Math
// The walks out in the fields; the rest are on the edge of town or in it.
const country = new Set(['village', 'hamlet'])

// Indoors, a camera above the ceiling or below the floor of Will's room
// would not see him.
export function underRoof(place, e, p) {
  const room = place.roomAt(p.x, p.z)
  if (!room || room.outside) return false
  const floor = place.groundAt(p.x, p.z)
  return e.y > (room.ceiling ?? floor + 2.79) || e.y < floor + 0.12
}

const texts = {
  magpie:
    'New players come and go. Search the boards, look behind the red hanging or try the desk. Take what you like and leave by the green gate. To open a locked box, pinch Ned’s key from behind or look along the gallery lip. Hold sideways to shimmy round a corner. A running start improves a risky catch. Tap Space once if you slip. Leap as the rope swings towards the gallery. Crouch behind the hanging to hide and listen. The yard, its lodgers and their plays are invented.',
  city: 'Follow the Cross and the conduit west into Paul’s Churchyard. A white dog marks Harrison’s bookshop. Go behind the counter to fold a sheet. On the south side of Paul’s look for the tavern at the Chain. You can listen through the hatch beyond the right arch. Or go east and listen to the singers in Cheapside. Press E to talk, F to observe what glows, X to whistle for Patch and N to open your notebook. At the Little Conduit use E on the ladder or Space to catch the side of the scaffold. Pick up the broom or barrels on the right. Aim by turning the view. Tap or click to swing or throw.',
  helen:
    'Look for the green door on the north side of the close. E takes you upstairs. At the table you can write your own lines and copy remarks from neighbours or Cheapside. Visit the pump, both doors of the church and the washing by the little garden. South of the belfry, pass through the arch into Crosby Place. Z lets you creep behind the arras. Press J to return to the close.',
  windsor:
    'The lodgings stand across Kitchen Court from the stair. Find out who sleeps where before taking up the linen. Speak with E, creep with Z and open the travel book with G.',
  other:
    'Walk through a signed doorway and press E to examine the work inside. G opens the travel book. Look for an entry beside the local landmark.',
}

// The follow camera can ask about dozens of points on several possible
// lines of sight. Only visit the blocks along the ray. The shell of a
// house stays in its bin as its door and furniture move within it.
export function neighbourhood(boxes) {
  const size = 6
  const bin = n => Math.floor(n / size)
  const index = (i,j) => i * 65536 + j
  const cells = new Map(), empty = []
  for (const b of boxes) {
    for (let i=bin(b.x-.85);i<=bin(b.X+.85);i++)
      for (let j=bin(b.z-.85);j<=bin(b.Z+.85);j++) {
        const key = index(i,j)
        let row = cells.get(key)
        if (!row) cells.set(key, row = [])
        row.push(b)
      }
  }
  return (x,z) => cells.get(index(bin(x),bin(z))) || empty
}

// A generated walk from settlement(id, seed), as a place. `game` holds what
// the walk may ask of the game: say, display, close, record, inspect,
// visit, place, roam and cross.
export function generated(district, game, preparedHouse) {
  const { id, recipe, close, house } = district
  const household = preparedHouse || (house && openHouse(district, game))
  const heist = district.yard && magpie(district, game)
  const city = id === 'city'
  const expansion = city && quarter('city')
  const shops = city ? openShops(district, game) : null
  const limits = limitsFor(id)
  // Where Will may start on this walk, by name. A stop of St Helen's comes
  // before a shop door, and a door before one of the City's views.
  const doors = {}
  for (const room of district.rooms) if (!Object.hasOwn(doors, room.key)) doors[room.key] = room.approach
  const starts = {
    start: recipe.start,
    ...(city ? { ...westViews, ...cityStops } : {}),
    ...doors,
    ...close?.stops,
    ...household?.starts,
  }
  // St Helen's sets out the draft on the desk and the washing on the line.
  if (close) prepareHome(close)
  // What the lodging at St Helen's asks of the game (src/helens/home.js).
  const home = (s, conversation = null, offer = null) => ({
    district,
    p: s.p,
    conversation,
    offer,
    record: game.record,
    display: game.display,
    close: game.close,
    say: game.say,
    visit: game.visit,
    place: game.place,
    inspect: game.inspect,
    talk: (person, trade, name, line, buttons) => {
      s.focus = s.town.meet(person)
      game.display('speech', trade, name, line, buttons)
    },
    profile: s.will.profile,
    sleep: () => s.writing.bedtime(),
    rememberLine: (name, line) => s.writing.keep(name, line, 'voice', true),
    get lines() {
      return [...(s.bookOfCheap?.lines || readWalk(s.seed)?.lines || []), ...s.writing.houseLines()]
    },
  })
  let indexed, near
  function nearby(x,z) {
    if (indexed !== place.blocks) {
      indexed = place.blocks
      near = neighbourhood(indexed)
    }
    return near(x,z)
  }
  const place = {
    id,
    district,
    household,
    entries: district.entries,
    heist,
    course: !heist ? (district.entries.decks.length ? {
      decks: district.entries.decks, scale: game.will.height, clear: (x, z) => place.free(x, z, 0.29),
    } : null) : {
      decks: [...yardDecks, ...district.entries.decks], rope: yardRope, scale: game.will.height, vault: true, roll: true,
      clear: (x, z) => !blocked(district.blocks, x, z, 0.29, Infinity),
    },
    name: recipe.name,
    label: recipe.label,
    north: recipe.north || 0,
    guide: {
      title: recipe.name,
      text: texts[id] || texts.other,
      sources: () => game.record(recipe),
    },
    root: district.root,
    blocks: district.blocks,
    people: district.people,
    // The walk's people for the town: St Helen's neighbours by name, and
    // everyone else made up from the shared book (commons.js).
    folk(seed) {
      const setting = country.has(id) ? 'country' : 'town'
      const rows = district.people.map((row) =>
        close && neighbour(row.story) ? { ...row, name: neighbour(row.story), title: trade(row.story), job: 'local' } : row,
      )
      const { cast, pairs, calls } = company({ place: id, setting, seed: district.seed ?? seed, rows, data: commons(setting) })
      return { cast, streets: { pairs, calls }, voice }
    },
    // Will speaks to one of them.
    talk(person, s) {
      if (close && person.story) return listen(home(s), person)
      const [line, ask, answer] = person.words || ['God give you good day.', 'And you.', 'God be with you.']
      const say = (text, buttons) => {
        s.focus = s.town.meet(person)
        game.display('speech', person.title || 'A neighbour', person.name, '<p>“' + text + '”</p>', buttons)
      }
      say(line, [
        [ask, () => say(answer, [['Fare you well.', game.close]])],
        ['Leave', game.close],
      ])
    },
    starts,
    stream: district.stream,
    // The rectangle, and any ground the walk opens beyond it: the City's
    // way south to the river (src/south/plan.js).
    swimmable: district.swimmable,
    free(x, z, r, height = 0) {
      if (city && outside.beyond(x, z) > 0) return outside.free(x, z, r, height)
      if (!inside(limits, x, z) && !district.open?.(x, z, r)) return false
      if (city && (expansion.stands(x,z,r) || greenery().blocked(x,z,r) || quarterOf('city')?.fenced(x,z,r))) return false
      if (heist && height < 1.25 && !heist.free(x, z, r)) return false
      return !blocked(r <= .8 ? nearby(x,z) : place.blocks, x, z, r, height) && (!house || household.free(x, z, r))
    },
    // A floor or the paving, on the ground as it rises and falls
    // (src/world/ground.js).
    groundAt(x, z, streetOnly = false) {
      if (!streetOnly && district.entries.upper?.contains(x, z)) return district.entries.upper.y
      if (city && outside.beyond(x, z) > 0) return outside.height(x, z)
      const room = district.roomAt(x, z)
      if (room?.street) return room.baseY + room.floor
      const step = city && district.entries.step(x, z)
      if (step != null && step !== false) return step
      return (room ? (room.floor ?? 0.036) : 0.001) + heightAt(x, z)
    },
    setDown(x, z, level = 0) {
      district.entries.setDown(x, z, level)
      if (house) house.level = level
      const floor = place.groundAt(x, z)
      if (house) house.level = floor
      return floor
    },
    roomAt: district.roomAt,
    shell(p) {
      const q = house?.roomAt(p.x, p.z)
      if (q) return chamberOf(house, q)
      const room = district.rooms.find((r) => r.has(p.x, p.z))
      if (room) return (room.shell ??= room.inner || fitted((i, k) => {
        const [x, , z] = room.transform([i, 0, k])
        return [x, z]
      }, ...room.plot, room.baseY + 0.036, room.lighting.solids))
      return district.entries.shell(p.x, p.z)
    },
    // A camera under the ground of a slope is hidden as well.
    walled: (e, p) => (city && outside.beyond(e.x, e.z) > 0 ? outside.walled(e) : null) ?? district.entries.wall(e) ?? (
      (city && (bridgeScreen(e.x, e.y, e.z) || !!expansion.hides(e.x,e.y,e.z,.15) || quarterOf('city')?.screens(e.x, e.y, e.z))) || e.y < place.groundAt(e.x, e.z) + 0.14 ||
      underRoof(place, e, heist ? e : p) ||
      house?.screens(e) || household?.veiled?.(e, p) ||
      screened(nearby(e.x,e.z), e.x, e.y, e.z)),
    shown: () => true,
    placeName: (p) =>
      district.roomAt(p.x, p.z)?.name || close?.name(p) || (city ? (outside.beyond(p.x, p.z) > 0 ? outside.placeName(p.x, p.z) : districtName(p)) : recipe.name),
    offers(s, offer) {
      if (district.entries.roomAt(s.p.x, s.p.z)) return
      if (heist) {
        heist.offers(s, offer)
        const pick = s.town?.props.near()
        if (pick) offer(...pick)
        return
      }
      if (household?.offers(s, offer)) return
      const { p, yaw } = s
      const q = district.roomAt(p.x, p.z)
      if (q && shops?.offers(s, q, offer)) return
      const door = district.rooms.find((k) => hypot(p.x - k.x, p.z - k.z) < 3.44)
      const facingDoor = door && cos(atan2(door.x - p.x, p.z - door.z) - yaw) > 0.9
      const conversation = s.town?.near()
      const trader = s.city && s.writing?.near()
      const site = s.city && !s.city.world.will.motion.climb && s.city.world.will.y < 0.12 && landmarks(p)
      if (id === yardGate.a && hypot(p.x-yardGate.from[0], p.z-yardGate.from[1]) < 2.65)
        offer('Enter the Magpie', () => game.visit(yardGate.b, 'start'))
      else if (close) atHome(home(s, conversation, offer))
      else if (q) offer('Examine · ' + q.title, () => game.record(q, true), broad)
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
        offer(trader.label, () => s.trouble?.refuses(trader.citizen) || s.writing.meet(trader), trader)
      else if (conversation && !facingDoor) offer(...conversation)
      else if (site && !door)
        offer(site[0], site[1] === 'hill' ? s.city.sermon : () => s.city.evidence(site[1]), { x: p.x + 2 * sin(yaw), z: p.z - 2 * cos(yaw) })
      else if (hypot(p.x - recipe.marker[0], p.z - recipe.marker[1]) < 5.9)
        offer(recipe.subject, () => game.record(recipe), { x: recipe.marker[0], z: recipe.marker[1] })
      else if (door)
        offer('Enter · ' + door.name, () => {
          const x = door.x - sin(door.a) * 1.21,
            z = door.z - cos(door.a) * 1.21
          if (place.free(x, z, 0.282)) {
            game.place(x, z, -door.a, 0.057)
            game.roam()
          }
        }, door)
      // At the foot of Paul's Wharf stairs a wherry waits.
      if (city && landing(p.x, p.z)) offer('Take a wherry to Bankside', () => game.cross('bank'))
    },
    carry() {},
    update(t, dt, s) {
      district.update(t, s.p)
      heist?.update(t, dt, s)
      household?.update(t, dt, s)
      shops?.update(t, dt, s)
      close?.writer?.update(t, s.mode === 'object' && !!s.focus?.writing && !s.focus.paper)
    },
    // river.js lights the generated walks itself, inside draw(), through
    // district.light(t, cam, lamps), because it holds the lamps.
    light() {},
    dispose() {
      heist?.dispose()
      household?.dispose()
      shops?.dispose()
      district.dispose()
    },
  }
  return place
}
