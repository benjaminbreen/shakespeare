// The people of Bankside and their day, for the town engine (src/town/).
// Points and headings are in Bankside's own numbers (src/world/thames.js):
// x runs along the river, z inland up the lane; the Crow stands on the
// lane's west side, the wherry stairs at x 0 and x 29 go down into the
// water below z 0.
import { toWorld, turnToWorld } from '../world/thames.js'
import { resident, stop, inHand } from '../town/folk.js'

const { PI } = Math
const up = 0, // facing up the lane, away from the river
  down = PI, // facing the river
  east = PI / 2,
  west = -PI / 2

// Places on Bankside that people go between.
const at = {
  crowDoor: [-3.2, 12], // in the lane at the Crow's door
  threshold: [-5.2, 12], // just inside it
  crowIn: [-6.7, 10.4],
  counter: [-11, 13],
  window: [-9, 10.5],
  laneFoot: [0, 9],
  laneMid: [0.5, 16],
  besideDoor: [-2, 13.2],
  laneUp: [-0.5, 22],
  laneTop: [0, 28],
  rose: [0, 33], // the way through to the Rose
  silkStall: [2.6, 10.6],
  bookStall: [2.4, 24.7],
  northDoor: [3.3, 14],
  northDoor2: [3.3, 30],
  southDoor: [-3.3, 22],
  southDoor2: [-3.3, 30],
  casks: [-3.2, 2.4],
  quayEdge: [6, 1.2],
  westStairs: [1, 0.6],
  westLanding: [0, -2],
  wharfWest: [-19, 4.2],
  wharfWest2: [-10, 5.5],
  fishPitch: [-4.9, 3.8],
  wharfMid: [8, 5.5],
  wharfEast: [16.8, 4.7],
  meetAnne: [15.6, 4.3],
  mooring: [10, 2.4],
  bindery: [26.4, 3.7],
  meetAgnes: [25.2, 3.9],
  eastStairs: [27, 1.5],
}

// A stop at a named place, in the world's numbers.
function go(name, a, seconds, action = 'idle', load) {
  const [x, z] = toWorld(...at[name])
  return stop(x, z, turnToWorld(a), seconds, action, load)
}
// Passing through a doorway on the way somewhere.
const via = (name, a = up) => go(name, a, 0.4)

// Each resident: figure, seed for their looks, the key of their lines in
// bankside.js `words`, their trade and their day. `until` is the last hour
// they are out (0 morning, 1 evening, 2 night).
const rows = [
  {
    kind: 'player', seed: 4, line: 'player', job: 'local', friend: 'Kit', until: 2, humour: 'bold',
    stops: [go('crowDoor', east, 40, 'talk'), go('laneTop', up, 8), go('rose', up, 16), go('laneMid', down, 6, 'talk')],
  },
  {
    kind: 'woman', seed: 11, line: 'host', job: 'local', friend: 'Hal', until: 2, humour: 'merry',
    stops: [go('crowIn', east, 40, 'work'), go('counter', east, 30, 'work'), go('window', west, 14)],
  },
  {
    kind: 'porter', seed: 120, line: 'pot', job: 'porter', friend: 'Bess', until: 2, humour: 'quick',
    stops: [
      go('counter', west, 24, 'work', false),
      via('threshold', east), via('crowDoor', east), via('laneFoot', down),
      go('casks', down, 9, 'work', true),
      via('laneFoot', up), via('crowDoor', west), via('threshold', west),
    ],
  },
  {
    kind: 'woman', seed: 27, line: 'silk', job: 'work', friend: 'Anne', until: 1, humour: 'wry',
    stops: [go('silkStall', west, 70, 'work'), go('meetAnne', east, 24, 'talk')],
  },
  {
    kind: 'porter', seed: 78, line: 'barge', job: 'porter', friend: 'Simon', until: 1, humour: 'proud',
    stops: [go('casks', down, 24, 'work', true), go('quayEdge', down, 8, 'work', false), go('mooring', down, 10, 'talk')],
  },
  {
    kind: 'waterman', seed: 13, line: 'stair', job: 'local', friend: 'John', until: 2, humour: 'merry',
    stops: [go('westStairs', up, 40, 'call'), go('mooring', west, 18, 'talk'), go('eastStairs', up, 30, 'call')],
  },
  {
    kind: 'player', seed: 105, line: 'clerk', job: 'local', friend: 'Agnes', until: 1, humour: 'proud',
    stops: [go('wharfWest', east, 30), go('crowDoor', west, 18), go('laneUp', up, 6), go('meetAgnes', east, 24, 'talk')],
  },
  {
    kind: 'woman', seed: 42, line: 'mercer', job: 'mercer', friend: 'Alice', until: 1, humour: 'proud',
    stops: [go('wharfEast', down, 55, 'work'), go('silkStall', west, 22, 'talk')],
  },
  {
    kind: 'woman', seed: 94, line: 'bookbinder', job: 'local', carry: true, friend: 'James', until: 1, humour: 'wry',
    stops: [go('bindery', up, 60, 'work'), go('bookStall', east, 20, 'talk')],
  },
  {
    kind: 'woman', seed: 49, line: 'seller', job: 'fish', until: 1, humour: 'quick',
    stops: [go('fishPitch', up, 45, 'call'), go('wharfWest2', up, 25, 'call'), go('wharfMid', up, 25, 'call')],
  },
  {
    kind: 'porter', seed: 64, line: 'apprentice', job: 'carrier', friend: 'Hal', until: 1, humour: 'quick',
    stops: [
      go('westLanding', down, 8, 'idle', true),
      via('laneFoot'), via('laneMid'),
      go('northDoor2', east, 6, 'bow', false),
      go('laneFoot', down, 5),
    ],
  },
  {
    kind: 'player', seed: 66, line: 'reader', job: 'local', carry: true, friend: 'Ned', until: 2, humour: 'wry',
    stops: [go('laneMid', up, 22), go('bookStall', east, 16), go('besideDoor', west, 18, 'talk'), go('laneTop', up, 10)],
  },
  {
    // The messenger goes from door to door asking after a fellow called Will.
    kind: 'porter', seed: 157, line: 'bailiff', job: 'local', until: 2, humour: 'bold',
    stops: [
      go('southDoor', west, 5, 'bow'), go('northDoor', east, 5, 'bow'), go('crowDoor', west, 6, 'bow'),
      go('westStairs', down, 8), go('southDoor2', west, 5, 'bow'), go('northDoor2', east, 5, 'bow'),
    ],
  },
]

// What two of them say when they stop together, line about.
const pairs = [
  ['Alice', 'Anne', 'bankside', 'Has the king’s robe come back?', 'Only the sleeves.'],
  ['Kit', 'Ned', 'bankside', 'Read me a line.', 'Not for nothing.', 'For ale, then.', 'Done.'],
  ['John', 'Simon', 'bankside', 'Any fares?', 'One. He wanted to swim.'],
  ['James', 'Agnes', 'bankside', 'Is my book bound?', 'Your book is. Your bill isn’t.'],
  ['Bess', 'Hal', 'bankside', 'The cask by the stairs.', 'Which one?', 'The full one.'],
]

// Watermen called for fares with the way they would row.
const calls = {
  Joan: ['Fresh herring!', 'Plaice! Fresh plaice!', 'Eels, live eels!'],
  Simon: ['Oars! Oars!', 'Westward ho!', 'Eastward ho!', 'Sculler!'],
}

const voice = {
  source: 'bankside',
  known: (s) => (s.memory.wrong ? 'Mind your elbows today, Will.' : s.memory.favour ? 'Will! I owe you one.' : 'Morning, Will.'),
  met: (s, friend, period) => (period ? 'Evening, ' : 'Morning, ') + friend.name + '.',
  bump: (s, moving) =>
    !moving
      ? 'Sorry, Will. Didn’t see you.'
      : s.memory.wrong > 1
        ? 'Again, Will?'
        : s.humour === 'merry'
          ? 'Steady, Will!'
          : 'Watch where you’re going!',
  stir: { porter: 'Mind your backs!' },
}

// Bankside's people for the town. `words` gives each their name and trade;
// `wardrobe` is a company made in the Character Lab, if any.
export function bankFolk(words, wardrobe) {
  const cast = rows.map(({ kind, seed, line, ...row }) => {
    const [name, title] = words[line]
    return {
      loaded: inHand.has(row.job),
      ...row,
      name,
      title,
      line,
      id: 'bank.' + line,
      profile: wardrobe?.find((d) => d.slot === seed) || resident({ kind, seed, setting: 'town', place: 'bank', job: row.job }),
    }
  })
  return { cast, streets: { pairs, calls }, voice }
}
