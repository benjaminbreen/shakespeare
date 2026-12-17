// Bankside: the lane, the Crow, the quay and the river reach, the wherry
// and its ferryman, and the thirteen people who live here. The figures of
// the cast are also lent to the other walks outside the City.
//
// Bankside is a place like the others (see place.js). It is built once at
// the start and hidden, not disposed, when Will leaves.
import * as T from 'three'
import { footrest, pull } from '../rowing.js'
import { makeReach, makeWherry } from '../reach.js'
import { makeLane } from '../lane.js'
import { quay, inn, contact } from '../inn.js'
import { G, PI, sin, cos, atan2, hypot, abs, min, vec } from '../game/session.js'
import { scene } from '../game/stage.js'
import { townsperson, place } from '../game/player.js'
import { say, display, close, help, toRose } from '../game/panels.js'
import { blocked, screened, underRoof } from './place.js'

// Bankside keeps its own numbers. These turn a point of the world into
// Bankside's numbers and back. Today the two are the same; a later step
// will set Bankside down in the City's coordinates. Headings would then
// need turning as well if Bankside were turned.
export function toLocal(x, z) {
  return [x, z]
}
export function toWorld(x, z) {
  return [x, z]
}

// The solid boxes of the lane, the inn and the quay, in Bankside's numbers.
const quayBlocks = []
export const cast = []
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
  if (abs(x) > 33.55 || z > 34.4 || z < -7.69) return false
  if (z < 0.25 && min(abs(x), abs(x - 29)) > 1.17) return false
  return !blocked(quayBlocks, x, z, r)
}
// A starting point, from Bankside's numbers to the world's.
function start(x, z, a, v) {
  return [...toWorld(x, z), a, v]
}

export const bank = {
  id: 'bank',
  name: 'Bankside',
  label: 'London',
  north: 0,
  guide: {
    title: 'A walk on Bankside',
    text: 'Find Ned in the lane. Walk through the open door beneath the crow to read the book by the window. Follow the street down to the water for a wherry ride.',
    sources: () => sources(),
  },
  root: null,
  blocks: quayBlocks,
  people: [],
  footing: { body: 0.046, shade: 0.057 },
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
    return lz < 0 ? 0.063 : inCrow(lx, lz) ? 0.045 : 0.028
  },
  setDown: () => 0.052,
  roomAt(x, z) {
    const [lx, lz] = toLocal(x, z)
    return inCrow(lx, lz) ? crow : null
  },
  walled(e, p) {
    const [x, z] = toLocal(e.x, e.z)
    return (
      underRoof(bank, e, p) ||
      // The beam over the inn door.
      (e.y > 2.33 && abs(x + 4) < 0.43 && abs(z - 12) < 1.3) ||
      screened(quayBlocks, x, e.y, z)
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
    return inCrow(x, z) ? crow.name : z < 0 ? 'Water stairs' : z < 6 ? 'The wharf' : 'Bankside'
  },
  offers(s, offer) {
    if (s.ride) {
      if (s.ride.elapsed > 1.2) offer('Land now', endRide)
      return
    }
    const { p } = s
    const [x, z] = toLocal(p.x, p.z)
    const indoors = inCrow(x, z)
    let best = 2.54
    for (const m of cast) {
      const a = m.root.position,
        d = hypot(p.x - a.x, p.z - a.z)
      if (
        !s.inspecting &&
        d < best &&
        indoors === inInn(...toLocal(a.x, a.z)) &&
        bank.free((p.x + a.x) / 2, (p.z + a.z) / 2, 0.02)
      ) {
        best = d
        offer('Talk to ' + words[m.line][0], () => speak(m))
      }
    }
    if (z > 29.6) offer('Go to the Rose playhouse', toRose)
    if (indoors && hypot(x + 9.55, z - 9.73) < 2.24) offer('Read Ovid', book)
    if (z < -2.75) offer(x < 14 ? 'Take the wherry east' : 'Take the wherry west', boardBoat)
  },
  carry: (dt) => wherry(dt),
  update(t, dt, s) {
    lane(t, dt)
    reach(t, dt, s.period)
  },
  // The fires and candles of the inn, and whether its inside is worth drawing.
  light: (t, cam) => room(t, cam),
  // Leaving Bankside only hides it.
  dispose() {
    bankside.visible = false
  },
}

function block(x, z, X, Z, high = true) {
  quayBlocks.push({ x, z, X, Z, high })
}

// Bankside's group joins the scene before the sky, as it always has.
export function openBankside() {
  bankside = bank.root = new T.Group()
  scene.add(bankside)
  G.place = bank
}

export function buildBankside() {
  reach = makeReach(bankside)
  lane = makeLane(bankside, block)
  room = inn(bankside, block)
  quay(bankside, block)
}

// The wherry and its ferryman.
export function buildWherry() {
  boat = makeWherry()
  ferryman = townsperson('waterman', 39)
}

// The ferryman takes his seat and the oars, and the cast take their places.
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
  member('player', -2.35, 10.31, 1.02, 4, 'player')
  member('woman', -6.66, 10.38, -0.58, 11, 'host')
  member('porter', -5.87, 15.25, PI, 120, 'pot')
  member('woman', 2, 9.02, -0.45, 27, 'silk')
  member('porter', -3.16, 2.42, 0.31, 78, 'barge')
  member('waterman', 10, 2.39, -0.84, 13, 'stair')
  member('player', -18.96, 4.18, 1.59, 105, 'clerk')
  member('woman', 16.8, 4.72, -2.46, 42, 'mercer')
  member('woman', 26.42, 3.74, 1.83, 94, 'bookbinder')
  member('woman', -4.91, 3.81, 0, 49, 'seller', { x: 12, z: 0, phase: 0.26 })
  member('porter', 10, 2.64, 0, 64, 'apprentice', { x: 17, z: 0, phase: 2.87 })
  member('player', 1.26, 20.7, 0, 66, 'reader', { x: 0, z: 10.5, phase: 2.3 })
  member('porter', -1.51, 19.4, 0, 157, 'bailiff', { x: 0, z: 12.8, phase: 2.92 })
  bank.people = cast.map((m) => ({ kind: m.kind, x: m.x, z: m.z, a: m.a, path: m.path }))
  G.residents = cast
}

function member(kind, x, z, a, seed, line, path) {
  ;[x, z] = toWorld(x, z)
  const npc = townsperson(kind, seed)
  npc.root.position.set(x, 0.046, z)
  npc.root.rotation.y = a
  scene.add(npc.root)
  npc.path = path
  npc.a = a
  npc.x = x
  npc.z = z
  npc.line = line
  npc.kind = kind
  npc.seed = seed
  npc.shade = contact(scene, 0.94, 0.64)
  cast.push(npc)
  return npc
}

function boardBoat() {
  const { will, p } = G
  const from = toLocal(p.x, p.z)[0] > 14 ? 1 : 0
  G.dock = from
  const s = from ? -1 : 1
  G.ride = {
    from,
    elapsed: 0,
    // Will's feet on the boards, once his pose for the frame is set.
    seat: passenger,
    path: new T.CatmullRomCurve3([
      vec(from ? 26.5 : 2.5, 0, -4.9),
      vec(from ? 25.8 : 3.2, 0, -10.6),
      vec(14.5 - s * 6.6, 0, -16.9),
      vec(14.5, 0, -18.4),
      vec(14.5 + s * 6.6, 0, -16.9),
      vec(from ? 3.2 : 25.8, 0, -10.6),
      vec(from ? 2.5 : 26.5, 0, -4.9),
    ]),
  }
  boat.add(will.root)
  p.set(0, -0.019, -1.42)
  will.update(G.t, 0.55, 0, 'sit')
  will.root.rotation.set(0, 0, 0)
  G.yaw = s * 0.35
  G.pitch = 0.115
  G.boom = 5.17
  say(from ? 'Westward, to the Crow' : 'Eastward, towards the bridge')
}
export function endRide() {
  G.dock = 1 - G.ride.from
  scene.add(G.will.root)
  G.ride = null
  G.will.update(G.t, 0.55, 0, 'idle')
  place(...toWorld(G.dock ? 29 : 0, -4.94), G.dock ? 1.24 : 0, 0.105)
}

// The wherry rocks at its stairs or carries Will across, and the ferryman rows.
function wherry(dt) {
  const { ride, t } = G
  let angle = G.dock === 1 ? 0 : PI,
    pace = 0
  if (ride) {
    ride.elapsed += dt
    let u = min(1, ride.elapsed / 15)
    pace = min(1, u * 11, (1 - u) * 11)
    const v = ride.path.getPointAt(u),
      d = ride.path.getTangentAt(u)
    angle = atan2(d.x, d.z)
    boat.position.copy(v)
    if (u === 1) {
      endRide()
      say('Back on Bankside')
    }
  } else boat.position.set(G.dock ? 26.5 : 2.5, 0, -4.9)
  boat.position.y = -0.745 + 0.031 * sin(t * 1.9) + 0.02 * cos(t * 1.08)
  boat.rotation.set(0.018 * sin(t * 1.49), angle, 0.028 * sin(t * 1.23))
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
  G.focus = m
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
