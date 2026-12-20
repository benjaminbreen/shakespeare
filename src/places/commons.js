// The book of people the walks share: names, trades, a few lines to say
// to Will and to each other, and the cries of those who sell. A place
// with its own people (Bankside, St Helen's) keeps its own lines and
// draws on this only for what it leaves out. src/town/folk.js makes the
// people from it.
//
// The names are the commonest in English parish registers of the later
// sixteenth century. October is the month for ploughing and sowing wheat,
// gathering apples and turning pigs into the woods for acorns (pannage).
// In 1593 the plague closed the London playhouses, and the weekly bills of
// mortality counted the dead.
import { personSeed, resident } from '../town/folk.js'

export const names = {
  male: [
    'John', 'William', 'Thomas', 'Richard', 'Robert', 'Henry', 'Edward', 'George', 'Nicholas',
    'Christopher', 'Francis', 'Edmund', 'Hugh', 'Walter', 'Roger', 'Ralph', 'Humphrey', 'Lawrence',
    'Peter', 'Matthew', 'Anthony', 'Gilbert', 'Stephen', 'Simon', 'Giles', 'Miles', 'Oliver', 'Bartholomew',
  ],
  female: [
    'Elizabeth', 'Joan', 'Margaret', 'Agnes', 'Alice', 'Anne', 'Mary', 'Katherine', 'Jane', 'Ellen',
    'Isabel', 'Dorothy', 'Bridget', 'Margery', 'Cicely', 'Frances', 'Grace', 'Susan', 'Ursula', 'Joyce',
    'Amy', 'Elinor', 'Avice', 'Lettice',
  ],
}

// Local keys persist when a stop moves or another neighbour arrives.
// Keep the old path phase draws in the scenery stream so the buildings
// beyond these people keep their existing seeds.
export function streetRows(place, detail) {
  const here = (key, kind, x, z, a, span) => ({
    key, kind, x, z, a, path: span ? { x: 0, z: span, phase: detail() * 6 } : null,
  })
  if (place === 'edge') return [
    here('road', 'woman', 2, 1.22, 0, 12),
    here('lane', 'porter', -3.16, -7.94, -0.6, 7),
    here('east', 'porter', 9.17, -11.57, 1),
    here('west', 'player', -4.2, -6.71, 1.34),
    here('south', 'woman', 3.35, 14.2, 2.18),
  ]
  if (place === 'village') return [
    here('stall', 'woman', -4.12, 2.66, -1.2),
    here('road', 'player', 1.11, 0, 1, 13),
    here('east', 'porter', 3.6, -15.31, 2.23),
    here('lane', 'woman', -2, -14, 0.2, 5),
  ]
  if (place === 'hamlet') return [
    here('green', 'woman', -3.97, -0.2, 0, 2),
    here('north', 'porter', 7.88, -14.04, 0.8),
    here('pond', 'porter', 5.08, 3.52, -0.63),
  ]
  return []
}

const shopTrades = {
  stationer: 'Stationer', mercer: 'Mercer', cloth: 'Draper', weaver: 'Weaver',
  goldsmith: 'Goldsmith', bakehouse: 'Baker', grocer: 'Grocer', potter: 'Potter',
  fruit: 'Fruit seller', fish: 'Fish seller',
}

// A counter or a bench has its own occupant. Leave both hands free for
// the table and keep the seller's trade tied to the shop sign.
export function indoorProfile(place, room, index) {
  const seed = personSeed(room.seed, room.id + '.' + index)
  const trade = shopTrades[room.trade]
  const rank = trade ? undefined : ['poor', 'artisan', 'citizen', 'merchant'][seed % 4]
  const profile = resident({ seed, place, trade, rank, indoors: true })
  return { ...profile, carry: 'none', aid: 'none' }
}

// Trades by figure. `job` picks the work pose and what is carried
// (src/town/trade.js): carrier, porter, apple, bread and sweep carry goods.
// `until` is the last hour they are out: 0 morning, 1 evening, 2 night.
const trades = {
  country: {
    porter: [
      { job: 'work', title: 'Ploughman', rank: 'poor', action: 'work', until: 1 },
      { job: 'work', title: 'Hedger', rank: 'poor', action: 'work', until: 1 },
      { job: 'carrier', title: 'Carter', until: 1 },
      { job: 'local', title: 'Swineherd', rank: 'poor', until: 1 },
      { job: 'porter', title: 'Labourer', action: 'work', until: 1 },
    ],
    woman: [
      { job: 'apple', title: 'Apple seller', action: 'call', until: 0 },
      { job: 'sweep', title: 'Goodwife', action: 'work', until: 1 },
      { job: 'work', title: 'Dairymaid', action: 'work', until: 0 },
      { job: 'bread', title: 'Baker’s wife', action: 'call', until: 0 },
      { job: 'local', title: 'Neighbour', until: 2 },
    ],
    player: [
      { job: 'local', title: 'Yeoman', until: 2 },
      { job: 'local', title: 'Churchwarden', rank: 'citizen', until: 1 },
      { job: 'carrier', title: 'Miller’s man', rank: 'servant', until: 1 },
    ],
  },
  town: {
    porter: [
      { job: 'porter', title: 'Porter', until: 1 },
      { job: 'carrier', title: 'Carrier', until: 1 },
      { job: 'work', title: 'Journeyman weaver', action: 'work', until: 1 },
      { job: 'local', title: 'Labourer', until: 2 },
    ],
    woman: [
      { job: 'apple', title: 'Apple seller', action: 'call', until: 0 },
      { job: 'bread', title: 'Baker’s wife', action: 'call', until: 0 },
      { job: 'sweep', title: 'Housewife', action: 'work', until: 1 },
      { job: 'work', title: 'Laundress', action: 'work', until: 1 },
      { job: 'local', title: 'Neighbour', until: 2 },
    ],
    player: [
      { job: 'local', title: 'Clerk', until: 1 },
      { job: 'local', title: 'Tailor', until: 1 },
      { job: 'local', title: 'Gentleman', until: 2 },
    ],
  },
}
trades.country.waterman = trades.town.waterman = [{ job: 'local', title: 'Waterman', until: 2 }]

// What one of them says when Will speaks to them: their line, Will's
// reply, and their answer.
const talk = {
  country: [
    ['The plough stuck again this morning.', 'What on?', 'Me, mostly.'],
    ['You’re from London.', 'How can you tell?', 'You’re looking at the cows.'],
    ['The squire wants his hedge mended.', 'Will you mend it?', 'When he mends my roof.'],
    ['We had a player through here once.', 'Was he any good?', 'He left before supper. So, no.'],
    ['Rain by tonight.', 'How do you know?', 'My knee says so. It’s never wrong.'],
    ['The pigs are in the wood for the acorns.', 'Do they come back?', 'Fatter than they went.'],
    ['The apples are all in.', 'A good year?', 'For the wasps.'],
  ],
  town: [
    ['They put the rent up at Michaelmas.', 'Will you move?', 'Where to? They put it up there too.'],
    ['The plague bill is down this week.', 'That’s good news.', 'Not for the sexton.'],
    ['The playhouses are shut for the sickness.', 'Not for ever.', 'Tell my brother. He played a queen.'],
    ['I walked to Moorfields for my washing.', 'Did you find it?', 'Someone else found it first.'],
    ['Do you know the time?', 'Near enough.', 'Then you know more than the church clock.'],
    ['My master says I’ll make a good tailor.', 'Will you?', 'He says it about the dog as well.'],
  ],
}

// What two friends say when they stop together, line about.
const meet = {
  country: [
    ['Morning.', 'Is it? I’ve been up since four.'],
    ['Heard about the miller?', 'Everyone’s heard about the miller.', 'Not this.'],
    ['How’s your mother?', 'Louder.'],
    ['Going to market?', 'If the cart holds.'],
    ['Where’s your husband?', 'At the alehouse, saying he’s at work.'],
  ],
  town: [
    ['The sickness is down this week.', 'God keep it down.'],
    ['How’s your mother?', 'Louder.'],
    ['Where’s your husband?', 'At the alehouse, saying he’s at work.'],
    ['Did you get your money?', 'Half of it.', 'Which half?', 'The half he spent.'],
    ['Cold this morning.', 'Colder in our house.'],
  ],
}

const cries = {
  apple: ['Pippins, fine pippins!', 'Ripe apples!'],
  bread: ['Hot bread!', 'New loaves!'],
  sweep: ['Brooms! New brooms!'],
}

// Lines the town speaks for anyone here: a greeting for Will from someone
// who has met him, friends passing, and a knock in the street.
export const voice = {
  source: 'commons',
  known: (s) => (s.memory.wrong ? 'Careful this time.' : s.memory.favour ? 'Good to see you again.' : 'Back again?'),
  met: (s, friend, period) => (period ? 'Evening, ' : 'Morning, ') + friend.name + '.',
  bump: (s, moving) =>
    !moving
      ? 'Sorry, I didn’t see you.'
      : s.memory.wrong > 1
        ? 'You again!'
        : s.humour === 'merry'
          ? 'Steady!'
          : s.humour === 'proud'
            ? 'Watch where you walk.'
            : 'Mind yourself!',
}

// The book of people for a walk in town or country.
export const commons = (setting) => ({
  names,
  trades: trades[setting],
  talk: talk[setting],
  meet: meet[setting],
  cries,
})
