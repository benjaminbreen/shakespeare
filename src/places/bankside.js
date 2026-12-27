import { playTune, streetSound } from '../sound.js'
import { bankViews, bankStops } from '../world/sites.js'
import { undercroft } from '../bankside/undercroft.js'
import { strand } from '../bankside/strand.js'
import { shelfHeight, wharves } from '../world/strand.js'
import { bounds, core, banksideName, roseDoor } from '../bankside/plan.js'
import { gardenAt } from '../bankside/ground.js'
import { byHand } from '../clutter/hand.js'
import * as country from '../country/index.js'
import { pier, swimmable, reachOpen, southHeight } from '../world/riverways.js'
import { prepareQuarter } from '../london/city.js'
import { bridgeDeck, bridgeScreen } from '../bridge/plan.js'
// Bankside: the lane, the Crow, the quay and the river reach, the wherry
// and its ferryman. The people who live here and their day are
// in bankside-folk.js, run by the town engine like everyone else's.
//
// Bankside is a place like the others (see place.js). It is built once at
// the start and hidden, not disposed, when Will leaves London. It stands
// across the river from Paul's Wharf, so the City sees it and it sees the
// City (src/world/thames.js, and `shores` in src/game/travel.js).
import * as T from 'three'
import { placeCargo } from './street-cargo.js'
import { footrest, pull } from '../rowing.js'
import { floatHull, berths, swing, wherryCourse, rowingAt } from '../thames-water.js'
import { prepareReach, makeWherry } from '../reach.js'
import { prepareLane } from '../lane.js'
import { quay, inn } from '../inn.js'
import { G, PI, sin, cos, hypot, abs, min, max, vec } from '../game/session.js'
import { scene } from '../game/stage.js'
import { townsperson, place, wardrobe } from '../game/player.js'
import { bankFolk, borough } from './bankside-folk.js'
import { say, display, close, help, toRose } from '../game/panels.js'
import { cross } from '../game/crossing.js'
import { blocked, screened, neighbourhood } from './place.js'
import { frontages } from './fronts.js'
import { streetEntries } from './entries.js'
import { shell } from './shell.js'
import { lay } from '../world/ground.js'
import { frame, toLocal, toWorld, yawToWorld, midstream, boxToWorld } from '../world/thames.js'

// Bankside keeps its own numbers: the lane, the inn, the quay and the reach
// are built in them, and so are the points and headings in this file. Its
// group stands in the City's numbers by the frame in src/world/thames.js,
// which also turns a point of the world into Bankside's numbers and back.
// `lift` is how far Bankside's heights lie below the City's.
export { toLocal, toWorld }
const lift = frame.y

// The solid boxes of the lane, the inn and the quay, in Bankside's numbers.
const quayBlocks = []
const limits = { ...bounds, quay: 0.25 }
let nearby = () => quayBlocks
let solids = [],
  solidsFrom = -1
const eye = vec()
// Where Will swims, in Bankside's numbers, for the birds on the river, and
// how a bird's cry reaches him.
const afloat = { x: 0, z: 0 }
const cry = (name, at) => {
  const [x, z] = toWorld(at.x, at.z), dx = x - G.p.x, dz = z - G.p.z
  const pan = max(-0.9, min(0.9, (dx * cos(G.yaw) + dz * sin(G.yaw)) * 0.22))
  streetSound(name, 0.8 / (1 + 0.19 * hypot(dx, dz)), pan)
}
export let boat, ferryman
let bankside, reach, lane, room, row, feet, passenger, extension
// What Will has taken to heart on Bankside: Ned's king, and the book in the inn.
export let heard = false,
  read = false

// The Crow predates the generated houses and has its own room boundary.
const [counterX, counterZ] = toWorld(-11, 13)
const crow = { key: 'inn', name: 'The Crow', musician: { x: counterX, z: counterZ } }
const inCrow = (x, z) => x < -4 && x > -13 && z > 7.96 && z < 16.04
const taproom = shell(toWorld, { left: -12.6, right: -4.42, back: 8.16, front: 15.84, floor: lift, top: lift + 3.32 })
// Ground collision uses the same detailed shells for both sides of a house.
function open(x, z, r, height) {
  if (z < 0) {
    if (!reachOpen(...toWorld(x, z), r)) return false
  } else if ((x > core.east || z > core.south) && !extension.open(x, z, r)) return false
  if (extension.blocked(x, z, r)) return false
  return !blocked(r <= .8 ? nearby(x, z) : quayBlocks, x, z, r, height)
}
export const bank = {
  id: 'bank',
  name: 'Bankside',
  label: 'London',
  north: PI / 2,
  guide: {
    title: 'A walk on Bankside',
    text: 'Find Ned in the lane. Walk through the open door beneath the crow to read the book by the window. Follow the wharf to London Bridge. From there head south past the inns to St George’s or east along St Olave’s Street to Bermondsey. Swim to the steps at Paul’s Wharf, Queenhithe or Old Swan.',
    sources: () => sources(),
  },
  root: null,
  blocks: quayBlocks,
  cargoBounds: {
    minX: frame.x - limits.south, maxX: frame.x - limits.quay,
    minZ: frame.z + limits.west, maxZ: frame.z + limits.east,
  },
  open(x, z, r) {
    const [lx, lz] = toLocal(x, z)
    return lz <= limits.quay + r && pier(lx, lz, r)
  },
  // The same boxes in world metres, for the people and Will's footing
  // (src/town/), and a group under Bankside's own that stands in world
  // metres too, for the figures and the things Will can carry.
  get solids() {
    if (solidsFrom !== quayBlocks.length) {
      solidsFrom = quayBlocks.length
      solids = quayBlocks.map(boxToWorld)
    }
    return solids
  },
  stage: null,
  // Its people, and talking to one of them.
  folk() {
    const people = bankFolk(words, wardrobe)
    // A passer-by can go down a jetty but cannot walk across the tide.
    people.streets.open = (x,z,r) => !swimmable(x,z) && bank.free(x,z,r)
    return people
  },
  talk: (m) => speak(m),
  // The numbered views come first, followed by the extra travel stops.
  starts: { ...bankViews, ...bankStops },
  stream: undefined,
  swimmable,
  free(x, z, r = .28, height = 0) {
    if (bank.entries?.upper?.level < 0 && height < 0) return bank.entries.upper.open(x,z,r)
    if (country.beyond(x, z) > 0) return country.free(x, z, r, height)
    const [lx, lz] = toLocal(x, z)
    return open(lx, lz, r, height)
  },
  groundAt(x, z, streetOnly = false) {
    if (!streetOnly && bank.entries?.upper?.contains(x, z)) return bank.entries.upper.y
    if (country.beyond(x, z) > 0) return country.height(x, z)
    const [lx, lz] = toLocal(x, z)
    return lz < 0 ? southHeight(x, z) : lift + (inCrow(lx, lz) ? 0.045 : 0.028)
  },
  setDown(x, z, level) {
    bank.entries?.setDown(x, z, level)
    return bank.groundAt(x, z)
  },
  roomAt(x, z) {
    const floor = bank.entries?.upper
    if (floor?.level < 0 && floor.contains(x,z)) return floor
    const [lx, lz] = toLocal(x, z)
    return inCrow(lx, lz) ? crow : bank.entries?.roomAt(lx, lz)
  },
  shell(p) {
    const [lx, lz] = toLocal(p.x, p.z)
    return !bank.entries?.upper && inCrow(lx, lz) ? taproom : bank.entries?.shell(p.x, p.z) ?? null
  },
  walled(e, p) {
    if (country.beyond(e.x, e.z) > 0) return country.walled(e)
    if (bridgeScreen(e.x, e.y, e.z)) return true
    const upstairs = bank.entries?.wall(e)
    if (upstairs != null) return upstairs
    const [x, z] = toLocal(e.x, e.z),
      y = e.y - lift
    return (
      // Indoors, a camera above the ceiling or below the floor.
      (!!bank.roomAt(p.x, p.z) && (y > 2.835 || y < 0.165)) ||
      // The beam over the inn door.
      (y > 2.33 && abs(x + 4) < 0.43 && abs(z - 12) < 1.3) ||
      extension.hides(x, e.y, z) ||
      screened(nearby(x, z), x, y, z)
    )
  },
  // The people inside the Crow are drawn only while Will is up from the water.
  shown(a, p) {
    const [x, z] = toLocal(a.x, a.z)
    return !inCrow(x, z) || toLocal(p.x, p.z)[1] > 3
  },
  who: () => null,
  placeName(p) {
    const [x, z] = toLocal(p.x, p.z)
    if (G.ride || G.walker?.motion.swim) return 'On the Thames'
    if (country.beyond(p.x, p.z) > 0) return country.placeName(p.x, p.z)
    if (bridgeDeck(p.x, p.z)) return 'London Bridge'
    if (z < 0 && shelfHeight(p.x, p.z) !== null)
      return wharves.some(q => q.dir > 0 && abs(p.z - q.east) <= q.w / 2) ? 'The timber quay' : 'The foreshore'
    if (z < 0 && !pier(x, z)) return 'On the Thames'
    const room = bank.entries.roomAt(x, z)
    if (room) return room.name
    if (x > core.east || z > core.south) return extension.name(x, z) || 'Southwark'
    return banksideName(x, z) || (inCrow(x, z) ? crow.name : z < 0 ? 'Water stairs' : z < 6 ? 'The wharf' : 'Bankside')
  },
  offers(s, offer) {
    if (s.ride) {
      if (s.ride.elapsed > 1.2) offer('Land now', land)
      return
    }
    const { p } = s
    const [x, z] = toLocal(p.x, p.z)
    if (bank.entries.upper || bank.entries.roomAt(x, z)) return
    const indoors = inCrow(x, z)
    // A ladder, a cask to lift, or someone to talk to (src/town/).
    const near = !s.inspecting && s.town.near()
    if (near) offer(...near)
    if (roseDoor(x, z)) offer('Go to the Rose playhouse', toRose)
    if (indoors && hypot(x + 9.55, z - 9.73) < 2.24) offer('Read Ovid', book)
    // Two ways from the west stairs, one from the east.
    if (z < -2.75 && pier(x, z)) {
      if (x < 14) offer('Take a wherry', hail)
      else offer('Take the wherry west', () => board('along', 1))
    }
  },
  carry: (dt) => wherry(dt),
  update(t, dt, s, focus = null) {
    const at = focus || s.p
    if (s.place !== bank) bank.stream.update(at)
    bank.entries.update(t, s.ride ? boat.getWorldPosition(eye) : at)
    if (s.ride) lane(t, dt, boat.position.x, boat.position.z)
    else lane(t, dt, ...toLocal(at.x, at.z))
    // The swans mind Will only when he is in the water with them.
    let swimmer = null
    if (!s.ride && G.walker?.motion.swim) {
      ;[afloat.x, afloat.z] = toLocal(s.p.x, s.p.z)
      swimmer = afloat
    }
    reach(t, dt, s.period, s.ride, swimmer)
  },
  // The fires and candles of the inn, and whether its inside is worth
  // drawing from where the camera stands, in Bankside's own numbers.
  light: (t, cam) => room(t, bankside.worldToLocal(eye.copy(cam.position))),
  // Keep the quay and district plan, release the streamed buildings.
  dispose() {
    bankside.visible = false
    bank.stream.sleep()
    bank.entries.sleep()
  },
}

function block(x, z, X, Z, high = true) {
  quayBlocks.push({ x, z, X, Z, high })
  return quayBlocks.at(-1)
}

// Fit the builder's local addresses to the world once. The old addresses
// still identify these deliveries in saves. A stack stays a solid obstacle.
function fitCargo(loads) {
  const cargo = loads.map(({ kind, x: u, z: w, y = 0, r, h, fixed, bounds }) => {
    const [x, z] = toWorld(u, w)
    return { id: `quay/${kind}/${u.toFixed(3)}/${w.toFixed(3)}`, kind, x, z, y: lift + y, r, h, fixed, bounds }
  })
  placeCargo(bank.stage, cargo, bank.root)
}

// Bankside's group joins the scene before the sky, as it always has. It
// stands across the river from Paul's Wharf, turned so that its quay faces
// north, and its ground joins the heights of the world.
export function openBankside() {
  bankside = bank.root = new T.Group()
  bankside.position.set(frame.x, lift, frame.z)
  bankside.rotation.y = frame.turn
  scene.add(bankside)
  bankside.updateMatrix()
  bank.stage = new T.Group()
  bank.stage.name = 'Bankside in world metres'
  bank.stage.applyMatrix4(bankside.matrix.clone().invert())
  bankside.add(bank.stage)
  // The south half of the river and Bankside's own ground. The north half
  // belongs to the City's patch (src/south/plan.js).
  lay(bank, {
    bounds: { x: -1e4, X: midstream, z: -1e4, Z: 1e4 },
    at: (x, z) => ({ y: southHeight(x, z), weight: 1 }),
  })
  G.place = bank
}

export function* buildBankside() {
  // The City fills the north bank from the far end of its western river
  // front to the far end of its eastern one (src/south/walk.js).
  reach = yield* prepareReach(bankside, true, cry)
  yield
  // The sward keeps out of the lane's houses and whatever stands on them.
  bank.entries = streetEntries(bankside, quayBlocks, 'bank', G.seed)
  extension = yield* prepareQuarter(bankside, 'bank', {
    register: bank.entries.register,
    // The ground of this place, in world metres, for the furniture and the
    // litter that Southwark has too (src/clutter/).
    hand: byHand({
      blocks: () => bank.solids,
      holds: (x, z) => {
        const [lx, lz] = toLocal(x, z)
        return lx > core.west && lx < core.east && lz > 0.4 && lz < core.south
      },
      doors: () => bank.entries.lots.map((d) => {
        const [x, z] = toWorld(d.x, d.z)
        return { ...d, x, z, a: d.a - PI / 2 }
      }),
      indoors: (x, z) => {
        const [lx, lz] = toLocal(x, z)
        return inCrow(lx, lz) || !!bank.entries.roomAt(lx, lz)
      },
      // The quay, the lanes and the trodden ground by them, but not the
      // gardens and the fields behind.
      walk: (x, z) => {
        const [lx, lz] = toLocal(x, z)
        return gardenAt(lx, lz) < 0.6
      },
      // The stones give out a little way up the lanes (src/lane.js).
      footing: (x, z) => {
        const [lx, lz] = toLocal(x, z)
        return gardenAt(lx, lz) > 0.35 ? 'grass' : lz < 24 ? 'stone' : 'dirt'
      },
      add: (list) => {
        for (const b of list) quayBlocks.push({ x: b.z - frame.z, X: b.Z - frame.z, z: frame.x - b.X, Z: frame.x - b.x, high: false, set: true })
      },
      x0: frame.x - core.south, X0: frame.x, z0: frame.z + core.west, Z0: frame.z + core.east,
      seed: 47, district: 'bank', rural: 0.15, lift: 0.02,
    }),
    covered: (x, z) => {
      const [lx, lz] = toLocal(x, z)
      // A whole box counts, a house with its door open as much as a shut one.
      return inCrow(lx, lz) || !!bank.entries.roomAt(lx, lz) ||
        nearby(lx, lz).some((b) => b.bottom === undefined && lx > b.x - 0.4 && lx < b.X + 0.4 && lz > b.z - 0.4 && lz < b.Z + 0.4)
    },
  })
  yield
  const loads = []
  const fronts = frontages(bankside, 'bank', 185)
  yield
  lane = yield* prepareLane(bankside, block, bank.entries.register, loads, fronts)
  yield
  bank.stream = {
    stats: () => ({ ...fronts.stats(), ...bank.entries.stats() }),
    sleep() {
      fronts.sleep()
      extension.dispose()
    },
    *arrive(p) {
      const [x, z] = toLocal(p.x, p.z)
      yield* fronts.arrive({ x, z })
      yield* extension.arrive({ x, z })
    },
    update(p, instant) {
      const [x, z] = toLocal(p.x, p.z)
      const at = G.ride ? boat.position : { x, z }
      fronts.update(at, instant)
      extension.update(at, instant)
    },
  }
  yield
  bank.entries.below.push(undercroft(bankside, block))
  bank.entries.finish()
  bank.course = { decks: bank.entries.decks, get scale() { return G.will.height }, clear: (x, z) => bank.free(x, z, 0.29) }
  yield
  room = inn(bankside, block)
  yield
  quay(bankside, loads)
  yield
  strand(bankside, block, loads)
  yield
  fitCargo(loads)
  yield
  // The place stands: set out what is left at its walls, some of it solid.
  extension.ways()
  nearby = neighbourhood(quayBlocks)
}

// The wherry and its ferryman.
export function buildWherry() {
  boat = makeWherry()
  ferryman = townsperson('waterman', 39)
}

// The ferryman takes his seat and the oars.
export function finishBankside() {
  boat.add(ferryman.root)
  ferryman.root.position.set(0, -0.017, 0.35)
  ferryman.root.rotation.y = PI
  boat.rotation.order = 'YXZ'
  bankside.add(boat)
  const blades = [boat.getObjectByName('portOar'), boat.getObjectByName('starboardOar')]
  row = pull(ferryman, blades)
  feet = footrest(ferryman)
  passenger = footrest(G.will)
}

// The way its bow points as it lies: out over the water at every stair, so
// it leaves without turning. After a ride the waterman brings it about.
const lying = { 0: PI, 1: PI, north: 0 }
let heading = PI,
  bringAbout = 0
// The choice at the west stairs.
function hail() {
  display('choice', 'Water stairs', 'A wherry', '<p>A waterman waits at the foot of the stairs.</p>', [
    ['East along the bank', () => (close(), board('along', 0))],
    ['Across to Paul’s Wharf', () => (close(), board('out', 0))],
  ])
}

// Will takes his seat. `kind` is along, out or in. `from` is the stairs
// the boat leaves on a ride along the bank, 0 west or 1 east. A ride out
// leaves the west stairs for Paul's Wharf, and a ride in comes back.
export function board(kind, from = 0) {
  const { will, p } = G
  if (G.ride) return
  G.dock = kind === 'in' ? 'north' : from
  G.ride = {
    ...wherryCourse(kind, from),
    from: G.dock,
    // Where the boat lands: one of the two stairs, or the north shore.
    to: kind === 'along' ? 1 - from : kind === 'out' ? 'north' : 0,
    // Will's feet on the boards, once his pose for the frame is set.
    seat: passenger,
  }
  G.town.aboard(true)
  boat.add(will.root)
  p.set(0, -0.019, -1.42)
  will.update(G.t, 0.55, 0, 'sit')
  will.root.rotation.set(0, 0, 0)
  // He looks along the river on the bank rides, and ahead to the far shore
  // on a crossing: the City going out, Bankside coming in.
  G.yaw = yawToWorld(kind === 'along' ? (from ? -0.35 : 0.35) : kind === 'out' ? -0.42 : PI - 0.42)
  G.pitch = 0.115
  G.boom = 5.17
  boat.position.copy(G.ride.path.getPointAt(0))
  say(
    kind === 'out'
      ? 'Across the Thames, to Paul’s Wharf'
      : kind === 'in'
        ? 'Across the Thames, to Bankside'
        : from
          ? 'Westward, to the Crow'
          : 'Eastward, towards the bridge',
  )
}
// Stop the ride and set Will down on Bankside: at the stairs the boat was
// making for, or at the west stairs when the ride was to or from Paul's
// Wharf. Travel by the book and the writing desk break a ride off this way.
export function endRide() {
  const { to } = G.ride
  G.dock = to === 1 ? 1 : 0
  scene.add(G.will.root)
  G.ride = null
  G.town.aboard(false)
  bringAbout = 8
  G.will.update(G.t, 0.55, 0, 'idle')
  place(...toWorld(G.dock ? 29 : 0, -4.94), yawToWorld(G.dock ? 1.24 : 0), 0.105)
}
// The ride is over: at one of Bankside's stairs, or at Paul's Wharf, where
// the City takes Will back (src/game/crossing.js).
function land() {
  const { ride } = G
  if (ride.to === 'north') {
    scene.add(G.will.root)
    G.ride = null
    G.town.aboard(false)
    bringAbout = 8
    G.will.update(G.t, 0.55, 0, 'idle')
    cross('city')
  } else {
    endRide()
    say(ride.kind === 'in' ? 'The water stairs, Bankside' : 'Back on Bankside')
  }
}

// The wherry rocks where it lies or carries Will, and the ferryman rows.
// The game calls this every frame that Bankside is drawn, from either shore.
export function wherry(dt) {
  const { ride, t } = G
  let pace = 0
  if (ride) {
    ride.elapsed += dt
    const at = rowingAt(ride, t, heading, dt)
    heading = at.heading
    pace = at.pace
    boat.position.copy(at.position)
    if (at.landed) land()
  } else {
    boat.position.set(berths[G.dock][0], 0, berths[G.dock][1])
    // For a few seconds after a ride the boat is brought about where it
    // lies. Moved to another stair with no one watching, it just lies there.
    bringAbout -= dt
    heading = bringAbout > 0 ? swing(heading, lying[G.dock], 0.85, dt) : lying[G.dock]
  }
  boat.rotation.y = heading
  floatHull(boat, t, 1.82, 0.68)
  boat.rotation.x -= 0.012 * pace * sin(t * 2.36)
  ferryman.update(t, dt, 0, G.ride ? 'row' : 'sit')
  G.stroke = pace
  feet()
  row(t, pace)
}

export const words = {
  ...borough,
  seller: [
    'Joan',
    'Fish seller',
    'Two watermen would marry me.',
    'Which will you have?',
    'Neither, sir. They both drink.',
  ],
  reader: [
    'Kit',
    'Student',
    'I lent a friend my book, and it is come home with half the leaves.',
    'Where are the rest?',
    'His wife kindled the fire with them.',
  ],
  bailiff: [
    'Hugh',
    'Messenger',
    'Know you a fellow called Will?',
    'Five of them.',
    'I have a writ for one of them, and they did not tell me his other name.',
  ],
  apprentice: [
    'Tom',
    'Apprentice',
    'My master hath sent me for a parcel.',
    'And where is it?',
    'On the other side of the river. I must find the penny for the boat myself.',
  ],
  clerk: [
    'James',
    'Clerk',
    'Will you be a witness to my hand?',
    'To what?',
    'A bond, sir. I owe the money to my own father.',
  ],
  mercer: [
    'Anne',
    'Mercer',
    'Your players sent me a king’s robe for a pattern.',
    'Shall they have another?',
    'When they have paid me for the first.',
  ],
  bookbinder: [
    'Agnes',
    'Bookbinder',
    'I stitched up a book of plays once.',
    'What plays?',
    'I know not, sir. I never look within them.',
  ],
  player: [
    'Ned',
    'Tireman',
    'They say Pembroke’s men have pawned their very clothes. What would you do, Will, with a king in his shirt?',
    'Give him a kingdom to win again.',
    'Nay, better. Let him knock at his own gate, and see if they know him.',
  ],
  host: [
    'Bess',
    'Keeper of the Crow',
    'You left your book lying open, Will. That with the two lovers whispering through a wall.',
    'Where have you laid it?',
    'By the window, where the light is good. Keep it out of the ale.',
  ],
  pot: [
    'Hal',
    'Porter',
    'There’s a seat by the fire. But you must tell a better tale than the last fellow.',
    'What told he you?',
    'That he would pay me on Saturday.',
  ],
  silk: [
    'Alice',
    'Seamstress',
    'A player came this morning for a coat fit for a prince. He would pay me, he said, when the playhouse opens.',
    'And did you trust him?',
    'I kept his old coat.',
  ],
  barge: [
    'John',
    'Wharf porter',
    'Thirty bales this morning, and the merchant swears he sent us one and thirty.',
    'What will you say to him?',
    'That he shall come and count them.',
  ],
  stair: [
    'Simon',
    'Waterman',
    'If you seek the Bridge, I can bring you nearer by water.',
    'Where do you land?',
    'At the end of the wooden pier.',
  ],
}
function speak(m, reply = false) {
  G.focus = G.town.meet(m)
  const [name, job, a, b, c] = words[m.line]
  const responses = reply
    ? [['Fare you well.', close]]
    : [
        [b, () => speak(m, true)],
        ['Leave', close],
      ]
  const song = { stair: 'penny', host: 'ordinary', player: 'pawn' }[m.line]
  if (song && !reply)
    responses.splice(1, 0, ['Ask for a tune', () => {
      close()
      G.writing.learnTune(song, 'Bankside · ' + name)
      playTune(song, m.line === 'stair' ? 'whistle' : 'air', 0, m)
    }])
  if (m.line === 'player' && reply) {
    heard = true
    responses[0] = [
      'Remember the king in his shirt',
      () => {
        close()
        say('A king at his own gate')
      },
    ]
  }
  display('speech', job, name, '<p>“' + (reply ? c : a) + '”</p>', responses)
}
function book() {
  display(
    'book',
    'Ovid   ·   Metamorphoses IV',
    'Pyramus and Thisbe',
    '<p>Two young lovers live next door to each other. Their fathers forbid them to marry.</p><blockquote>“The wall that parted house from house had riven therein a cranny”</blockquote><p>Through that opening, the lovers speak in whispers.</p><small style="color:#893f29">Arthur Golding’s translation · London, 1593 edition</small>',
    [
      [
        read ? 'Close the book' : 'Remember the crack in the wall',
        () => {
          read = true
          close()
          say('A private word through a wall')
        },
      ],
      ['See the sources', sources],
    ],
  )
}
function sources() {
  display(
    'sources',
    'The historical record',
    'Bankside in 1593',
    `<div class="notes"><p>The Crow, its people and their conversations are invented. Shakespeare’s whereabouts this autumn are uncertain. The streets and Thames are compressed, with the City to the north and the bridge to the east.</p>
 <p><a target="_blank" rel="noopener" href="https://collections.soane.org/ARC15852">John Norden’s map of London</a> appeared in 1593. The skyline shows old St Paul’s after it lost its spire.</p>
 <p>The <a target="_blank" rel="noopener" href="https://ereed.org/records/bghop-ridp268258808/">sewer commissioners’ records</a> describe the ditches beside the playhouses. The yard paths, horse stalls and the two doors through the <a target="_blank" rel="noopener" href="https://bost.org.uk/winchester-palace-garden">palace undercroft</a> are imagined. The game shortens <a target="_blank" rel="noopener" href="https://mapoflondon.uvic.ca/stow_1598_BRID3.htm">London Bridge</a> and bends the route to Cornhill.</p>
 <p>In his <a target="_blank" rel="noopener" href="https://henslowe-alleyn.org.uk/catalogue/mss-1/article-014/">letter of 28 September</a>, Philip Henslowe told Edward Alleyn he’d heard that Pembroke’s Men had pawned their apparel. The king in his shirt is our invention.</p>
 <p>John Danter printed <a target="_blank" rel="noopener" href="https://catalog.folger.edu/record/400620">Golding’s Ovid in 1593</a>. The line in the inn uses <a target="_blank" rel="noopener" href="https://cdn.shakespearesglobe.com/uploads/2020/06/AMSND-Programme-for-digital-release-2.pdf#page=5">modernized spelling</a>. The book on the table is a reconstruction.</p></div>`,
    [['Back to the guide', help]],
  )
}
