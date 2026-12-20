// Bankside: the lane, the Crow, the quay and the river reach, the wherry
// and its ferryman. The thirteen people who live here and their day are
// in bankside-folk.js, run by the town engine like everyone else's.
//
// Bankside is a place like the others (see place.js). It is built once at
// the start and hidden, not disposed, when Will leaves London. It stands
// across the river from Paul's Wharf, so the City sees it and it sees the
// City (src/world/thames.js, and `shores` in src/game/travel.js).
import * as T from 'three'
import { footrest, pull } from '../rowing.js'
import { floatHull, berths, swing, wherryCourse, rowingAt } from '../thames-water.js'
import { makeReach, makeWherry } from '../reach.js'
import { makeLane } from '../lane.js'
import { quay, inn, contact } from '../inn.js'
import { G, PI, sin, hypot, abs, min, vec } from '../game/session.js'
import { scene } from '../game/stage.js'
import { townsperson, place, wardrobe } from '../game/player.js'
import { bankFolk } from './bankside-folk.js'
import { say, display, close, help, toRose } from '../game/panels.js'
import { cross } from '../game/crossing.js'
import { blocked, screened } from './place.js'
import { streetEntries } from './entries.js'
import { lay } from '../world/ground.js'
import { frame, toLocal, toWorld, yawToWorld, midstream, boxToWorld } from '../world/thames.js'
import { water, riverFront } from '../south/plan.js'

// Bankside keeps its own numbers: the lane, the inn, the quay and the reach
// are built in them, and so are the points and headings in this file. Its
// group stands in the City's numbers by the frame in src/world/thames.js,
// which also turns a point of the world into Bankside's numbers and back.
// `lift` is how far Bankside's heights lie below the City's.
export { toLocal, toWorld }
const lift = frame.y

// The solid boxes of the lane, the inn and the quay, in Bankside's numbers.
const quayBlocks = []
const limits = { west: -43.1, east: 37.46, south: 47, quay: 0.25 }
let solids = [],
  solidsFrom = -1
const eye = vec()
export let boat, ferryman
let bankside, reach, lane, room, row, feet, passenger
// What Will has taken to heart on Bankside: Ned's king, and the book in the inn.
export let heard = false,
  read = false

// The Crow is the one roofed room. People inside count as in the inn by a
// looser line than the walls.
const crow = { key: 'inn', name: 'The Crow' }
const inCrow = (x, z) => x < -4 && x > -13 && z > 7.96 && z < 16.04
const inInn = (x, z) => x < -4 && z > 8
// May Will stand at a point, in Bankside's numbers.
function open(x, z, r) {
  if (x < limits.west || x > limits.east || z > limits.south || z < -7.69) return false
  if ((abs(x) > 33.55 || z > 34.4) && !bank.entries.extendsWalk(x, z) && !(z <= 8.8 && z >= limits.quay) && !(abs(x) < 4.4 && z < 40.1)) return false
  if (z < limits.quay && min(abs(x), abs(x - 29)) > 1.17) return false
  return !blocked(quayBlocks, x, z, r)
}
// A starting point, from Bankside's numbers to the world's.
function start(x, z, a, v) {
  return [...toWorld(x, z), yawToWorld(a), v]
}

export const bank = {
  id: 'bank',
  name: 'Bankside',
  label: 'London',
  north: PI / 2,
  guide: {
    title: 'A walk on Bankside',
    text: 'Find Ned in the lane. Walk through the open door beneath the crow to read the book by the window. Follow the street down to the water for a wherry ride.',
    sources: () => sources(),
  },
  root: null,
  blocks: quayBlocks,
  cargo: [],
  cargoBounds: {
    minX: frame.x - limits.south, maxX: frame.x - limits.quay,
    minZ: frame.z + limits.west, maxZ: frame.z + limits.east,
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
  folk: () => bankFolk(words, wardrobe),
  talk: (m) => speak(m),
  // The six views of Bankside, in the order of the number keys. The last
  // stands close on Will, for a figure made in the Character Lab.
  starts: {
    lane: start(-0.29, 14.6, 0.033, 0.091),
    inn: start(-6.71, 12.03, -1.16, 0.12),
    stairs: start(0.02, -4.44, 0.04, 0.089),
    bridge: start(28.87, -4, 1.03, 0.138),
    back: start(-0.15, 4.21, 3.25, 0.11),
    will: start(-0.72, 8.51, 0.11, 0.047),
  },
  stream: undefined,
  free(x, z, r) {
    const [lx, lz] = toLocal(x, z)
    return open(lx, lz, r)
  },
  groundAt(x, z) {
    const [lx, lz] = toLocal(x, z)
    return lift + (lz < 0 ? 0.063 : inCrow(lx, lz) ? 0.045 : 0.028)
  },
  setDown: () => lift + 0.052,
  roomAt(x, z) {
    const [lx, lz] = toLocal(x, z)
    return inCrow(lx, lz) ? crow : bank.entries?.roomAt(lx, lz)
  },
  walled(e, p) {
    const [x, z] = toLocal(e.x, e.z),
      y = e.y - lift
    return (
      // Indoors, a camera above the ceiling or below the floor.
      (!!bank.roomAt(p.x, p.z) && (y > 2.835 || y < 0.165)) ||
      // The beam over the inn door.
      (y > 2.33 && abs(x + 4) < 0.43 && abs(z - 12) < 1.3) ||
      screened(quayBlocks, x, y, z)
    )
  },
  // The people inside the Crow are drawn only while Will is up from the water.
  shown(a, p) {
    const [x, z] = toLocal(a.x, a.z)
    return !inInn(x, z) || toLocal(p.x, p.z)[1] > 3
  },
  who: () => null,
  placeName(p) {
    const [x, z] = toLocal(p.x, p.z)
    if (G.ride) return 'On the Thames'
    return bank.entries.roomAt(x, z)?.name || (inCrow(x, z) ? crow.name : z < 0 ? 'Water stairs' : z < 6 ? 'The wharf' : 'Bankside')
  },
  offers(s, offer) {
    if (s.ride) {
      if (s.ride.elapsed > 1.2) offer('Land now', land)
      return
    }
    const { p } = s
    const [x, z] = toLocal(p.x, p.z)
    if (bank.entries.roomAt(x, z)) return
    const indoors = inCrow(x, z)
    // A ladder, a cask to lift, or someone to talk to (src/town/).
    const near = !s.inspecting && s.town.near()
    if (near) offer(...near)
    if (z > 29.6 && abs(x) < 1.5) offer('Go to the Rose playhouse', toRose)
    if (indoors && hypot(x + 9.55, z - 9.73) < 2.24) offer('Read Ovid', book)
    // Two ways from the west stairs, one from the east.
    if (z < -2.75) {
      if (x < 14) offer('Take a wherry', hail)
      else offer('Take the wherry west', () => board('along', 1))
    }
  },
  carry: (dt) => wherry(dt),
  update(t, dt, s) {
    bank.entries.update(t, s.p)
    lane(t, dt)
    reach(t, dt, s.period, s.ride)
  },
  // The fires and candles of the inn, and whether its inside is worth
  // drawing from where the camera stands, in Bankside's own numbers.
  light: (t, cam) => room(t, bankside.worldToLocal(eye.copy(cam.position))),
  // Leaving Bankside only hides it.
  dispose() {
    bankside.visible = false
  },
}

function block(x, z, X, Z, high = true) {
  quayBlocks.push({ x, z, X, Z, high })
}

// Keep a copy of each loose object's vertices relative to its foot. The
// lane and quay still draw in batches, even when a cask is moving.
function fitCargo(loads) {
  const shadows = contact(bankside, 1, 1, 0.002, loads.length)
  shadows.name = 'Shadows under the cargo'
  shadows.frustumCulled = false
  const up = vec(0, 1, 0), v = vec(), pivot = vec(), shift = vec()
  const spin = new T.Quaternion(), rotation = new T.Quaternion(), mat = new T.Matrix4()
  return loads.map(({ kind, x: u, z: w, r, h, tag, parts }, index) => {
    const [x, z] = toWorld(u, w)
    for (const part of parts) {
      const { position, normal } = part.geo.attributes
      const first = part.start * 3, end = part.end * 3
      part.p = position.array.slice(first, end)
      part.n = normal.array.slice(first, end)
      for (let i = 0; i < part.p.length; i += 3) {
        part.p[i] -= u
        part.p[i + 2] -= w
      }
    }
    const size = r * (kind === 'barrel' ? 3.1 : 3.8)
    function shade(a, b) {
      shadows.setMatrixAt(index, mat.makeScale(size, 1, size).setPosition(a, 0, b))
      shadows.instanceMatrix.needsUpdate = true
    }
    shade(u, w)
    let px = x, pz = z, lx = 0, lz = 0, angle = 0
    function draw(X, Z, leanX = 0, leanZ = 0, yaw = 0) {
      if (px === X && pz === Z && lx === leanX && lz === leanZ && angle === yaw) return
      px = X
      pz = Z
      lx = leanX
      lz = leanZ
      angle = yaw
      const [a, b] = toLocal(X, Z)
      spin.setFromAxisAngle(up, yaw)
      rotation.copy(spin)
      shift.set(a, 0, b)
      const lean = hypot(leanX, leanZ)
      if (lean) {
        // World lean (x,z) is (z,-x) on the quay. Rock around the lowest
        // point of the turned rim or crate corner, keeping that edge down.
        rotation.setFromAxisAngle(v.set(-leanX / lean, 0, -leanZ / lean), lean).multiply(spin)
        const e = mat.makeRotationFromQuaternion(rotation).elements
        let low = Infinity
        for (const { p } of parts) for (let i = 0; i < p.length; i += 3) {
          const y = e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2]
          if (y < low) {
            low = y
            pivot.fromArray(p, i)
          }
        }
        shift.add(v.copy(pivot).applyQuaternion(spin)).sub(pivot.applyQuaternion(rotation))
      }
      for (const { geo, start, p, n } of parts) {
        const { position, normal } = geo.attributes
        const first = start * 3
        for (let i = 0; i < p.length; i += 3) {
          v.fromArray(p, i).applyQuaternion(rotation).add(shift).toArray(position.array, first + i)
          v.fromArray(n, i).applyQuaternion(rotation).toArray(normal.array, first + i)
        }
        for (const attr of [position, normal]) {
          attr.addUpdateRange(first, p.length)
          attr.needsUpdate = true
        }
      }
      if (tag) {
        v.set(0, h / 2, 0).applyQuaternion(rotation).add(shift)
        tag.x = v.x
        tag.y = v.y
        tag.z = v.z
      }
      shade(shift.x, shift.z)
    }
    // Will's soles are just above the base of the goods. The palms
    // reach the lid at its height relative to the soles.
    return { kind, x, z, r, h: h + lift - bank.groundAt(x, z), draw }
  })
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
    at: (x) => ({ y: x > frame.x + 0.3 ? water : lift, weight: 1 }),
  })
  G.place = bank
}

export function buildBankside() {
  // The City fills the north bank from the far end of its western river
  // front to the far end of its eastern one (src/south/walk.js).
  reach = makeReach(bankside, [toLocal(0, riverFront.west)[0], toLocal(0, riverFront.east)[0]])
  bank.entries = streetEntries(bankside, quayBlocks, 'bank', G.seed)
  const loads = []
  lane = makeLane(bankside, block, bank.entries.register, loads)
  bank.entries.finish()
  bank.course = { decks: bank.entries.decks, get scale() { return G.will.height }, clear: (x, z) => bank.free(x, z, 0.29) }
  room = inn(bankside, block)
  quay(bankside, loads)
  bank.cargo = fitCargo(loads)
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
  seller: [
    'Joan',
    'Fish seller',
    'Two watermen want me to marry them.',
    'Which will you take?',
    'The one who’ll go to sea.',
  ],
  reader: [
    'Kit',
    'Student',
    'A friend lent me a book with half the leaves gone.',
    'What of the rest?',
    'I liked them so well I took them out myself.',
  ],
  bailiff: [
    'Hugh',
    'Messenger',
    'Do you know a fellow called Will?',
    'Five of them.',
    'Then I’m five times worse off than I was this morning.',
  ],
  apprentice: [
    'Tom',
    'Apprentice',
    'My master has sent me for a parcel.',
    'And where is it?',
    'On the other side of the river, where he says I was born to be.',
  ],
  clerk: [
    'James',
    'Clerk',
    'Will you witness a signature?',
    'Whose?',
    'Mine. I owe the sum to my own father.',
  ],
  mercer: [
    'Anne',
    'Mercer',
    'Your players sent me a king’s robe for a pattern.',
    'Will you make them another?',
    'When they pay me for the first.',
  ],
  bookbinder: [
    'Agnes',
    'Bookbinder',
    'I stitched up a book of plays once.',
    'Which plays?',
    'Ask me what colour the leather was.',
  ],
  player: [
    'Ned',
    'Player',
    'They say Pembroke’s men have pawned their very clothes. What would you do, Will, with a king in his shirt?',
    'Give him a kingdom to win back.',
    'Better yet. Let him knock at his own gate, and see if they know him.',
  ],
  host: [
    'Bess',
    'Keeper of the Crow',
    'You left your book wide open, Will. The one with the two lovers whispering through a wall.',
    'Where did you put it?',
    'By the window, where the light’s good. Mind you keep it out of the ale.',
  ],
  pot: [
    'Hal',
    'Porter',
    'There’s a seat by the fire. You’ll have to tell a better tale than the last fellow.',
    'What did he tell you?',
    'That he’d pay me on Saturday.',
  ],
  silk: [
    'Alice',
    'Seamstress',
    'A man came in this morning wanting a coat fit for a prince. Would I take two tickets for the play?',
    'Did you take them?',
    'I took his old coat.',
  ],
  barge: [
    'John',
    'Wharf porter',
    'Thirty bales this morning, and the merchant swears he sent us thirty-one.',
    'What will you tell him?',
    'To come and count them.',
  ],
  stair: [
    'Simon',
    'Waterman',
    'If it’s the bridge you’re after, the waterman can bring you nearer.',
    'Where does he land?',
    'Right at the end of the wooden pier.',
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
 <p>In his <a target="_blank" rel="noopener" href="https://henslowe-alleyn.org.uk/catalogue/mss-1/article-014/">letter of 28 September</a>, Philip Henslowe told Edward Alleyn he’d heard that Pembroke’s Men had pawned their apparel. The king in his shirt is our invention.</p>
 <p>John Danter printed <a target="_blank" rel="noopener" href="https://catalog.folger.edu/record/400620">Golding’s Ovid in 1593</a>. The line in the inn uses <a target="_blank" rel="noopener" href="https://cdn.shakespearesglobe.com/uploads/2020/06/AMSND-Programme-for-digital-release-2.pdf#page=5">modernized spelling</a>. The book on the table is a reconstruction.</p></div>`,
    [['Back to the guide', help]],
  )
}
