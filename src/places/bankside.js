// Bankside: the lane, the Crow, the quay and the river reach, the wherry
// and its ferryman, and the thirteen people who live here. The figures of
// the cast are also lent to the other walks outside the City.
import * as T from 'three'
import { footrest, pull } from '../rowing.js'
import { makeReach, makeWherry } from '../reach.js'
import { makeLane } from '../lane.js'
import { quay, inn, contact } from '../inn.js'
import { G, PI, sin, cos, atan2, min, vec } from '../game/session.js'
import { scene } from '../game/stage.js'
import { townsperson, place } from '../game/player.js'
import { say, display, close, help } from '../game/panels.js'

export const quayBlocks = [],
  cast = []
export let bankside, reach, lane, room, boat, ferryman, passenger, locals
let row, feet
// What Will has taken to heart on Bankside: Ned's king, and the book in the inn.
export let heard = false,
  read = false

function block(x, z, X, Z, high = true) {
  G.blocks.push({ x, z, X, Z, high })
}

// Bankside's group joins the scene before the sky, as it always has.
export function openBankside() {
  bankside = new T.Group()
  scene.add(bankside)
  G.blocks = quayBlocks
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
  locals = cast.map((m) => ({ x: m.x, z: m.z, a: m.a, path: m.path }))
  G.residents = cast
}

function member(kind, x, z, a, seed, line, path) {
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

export function boardBoat() {
  const { will, p } = G
  const from = p.x > 14 ? 1 : 0
  G.dock = from
  const s = from ? -1 : 1
  G.ride = {
    from,
    elapsed: 0,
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
  place(G.dock ? 29 : 0, -4.94, G.dock ? 1.24 : 0, 0.105)
}

// The wherry rocks at its stairs or carries Will across, and the ferryman rows.
export function wherry(dt) {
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
export function speak(m, reply = false) {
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
export function book() {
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
export function sources() {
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
