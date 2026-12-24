// The people of the south walk, from Paul's School round the east end down
// to Paul's Wharf, and the routes they keep to. They are the City's second
// zone. Each keeps to the streets that src/south/plan.js opens and never
// enters the market's rectangle; the market's people never leave it. The
// zone has its own routes between named junctions, its own talk and its
// own random numbers, so the market behaves as it did before they came.
//
// This cast is invented, like the market's. Their names, homes, trades and
// words are made up for play. None stands for a recorded person. The
// buildings they stand by are described in src/south/Route.md.
import { open, ways, junctions, axis } from '../south/plan.js'
import { routes, distance, point } from './course.js'
import { rng } from '../motion.js'
const { sin, cos, min, max, hypot } = Math

// A stop records the place, the way to face, the time to spend there and
// the activity, as in folk.js. Facing: 0 east, π/2 north up the hill, -π/2
// south to the river, π west.
const N = Math.PI / 2,
  S = -N,
  E = 0,
  W = Math.PI
const J = junctions
// A point given from a named junction of plan.js.
const by = (name, dx, dz) => [J[name][0] + dx, J[name][1] + dz]
const stop = ([x, z], a, seconds, action, load) => ({ x, z, a, seconds, action, load })
const pass = (p) => stop(p, 0, 0.1, 'idle')
const rest = (p, a, seconds = 6) => stop(p, a, seconds, 'idle')
const meet = (p, a, seconds = 7) => stop(p, a, seconds, 'talk')
const hawk = (p, a, seconds = 9) => stop(p, a, seconds, 'call')
const work = (p, a, seconds = 7) => stop(p, a, seconds, 'work')
const deliver = (p, a, load) => stop(p, a, 3.7, 'work', load)

// Name, title, job, template, friend, humour, the last period of the day
// they are out (0 morning, 1 sundown, 2 night), their stops, home, dress
// and a few words for Will.
const people = [
  {
    name: 'Harry',
    title: 'Waterman',
    job: 'local',
    template: 'Rob',
    friend: 'Abel',
    humour: 'bold',
    until: 2,
    home: ['oars', 'Paul’s Wharf', 'Plies a wherry from the common stair', 'London', 2],
    dress: { outfit: 'doublet', age: 44, hat: 'bonnet', hatColor: '#3d4a5a', apron: 'none', beard: 'full' },
    stops: [
      hawk(by('foot', 0.2, 0.3), N, 14),
      rest(by('head', 1.3, 1.8), N, 8),
      meet(by('head', 7.5, -3.5), E, 9),
      pass(by('thames', -8.5, 1)),
      rest(by('head', 4.5, 8), S, 6),
    ],
    exchange: [
      'stair',
      'Over the water, master? The tide is kind this hour.',
      'And the fare?',
      'Less than a broken neck at the bridge.',
    ],
    calls: ['Oars! Oars! Who goes over?', 'A boat, master? Over the water?'],
  },
  {
    name: 'Abel',
    title: 'Waterman',
    job: 'local',
    template: 'Simon',
    friend: 'Harry',
    humour: 'merry',
    until: 1,
    home: ['oars', 'Paul’s Wharf', 'Rows with Harry', 'Gravesend', 1],
    dress: { outfit: 'jerkin', age: 27, hat: 'felt', hatColor: '#5b4a2e', apron: 'none', beard: 'short' },
    stops: [
      rest(by('head', 2, -6), S, 9),
      meet(by('head', 8.3, -4.2), W, 8),
      pass(by('head', -3, 0)),
      work(by('foot', 0.1, -0.6), S, 8),
      pass(by('head', 9.5, 0)),
    ],
    exchange: ['stair', 'Harry hath the oars, and I have the patience.', 'Patience for what?', 'For Harry.'],
    calls: ['Sculler, sir? Sculler!'],
  },
  {
    name: 'Kate',
    title: 'Oyster seller',
    job: 'apple',
    template: 'Joan',
    friend: 'Joyce',
    humour: 'bold',
    until: 0,
    home: ['oars', 'Paul’s Wharf', 'Harry’s wife', 'Whitstable', 1],
    dress: { outfit: 'kirtle', age: 38, hat: 'coif', apron: 'linen' },
    stops: [
      hawk(by('thames', -6, -5.5), N, 10),
      work(by('thames', -5.7, -6.4), E, 6),
      meet(by('thames', -7.5, -4), N, 6),
      hawk(by('thames', -2.6, -7), N, 8),
    ],
    exchange: [
      'neighbours',
      'Oysters off the boat this morning. Smell to them, and say I lie.',
      'I believe you.',
      'Then buy a dozen, and believe me twice.',
    ],
    calls: ['Fine oysters! New oysters!', 'Oysters by the hundred!'],
  },
  {
    name: 'Davy',
    title: 'Porter',
    job: 'porter',
    template: 'John',
    friend: 'Owen',
    humour: 'quick',
    until: 1,
    home: ['sling', 'Thames Street', 'Carries from the wharf', 'Monmouth', 1, 'Welsh and English'],
    dress: { outfit: 'shirt', age: 33, hat: 'flat', hatColor: '#45392b', apron: 'leather' },
    stops: [
      deliver(by('head', 7, 4.5), S, true),
      pass(by('thames', 0, 0.5)),
      pass(by('brow', -13.5, 0.2)),
      pass(by('knight', -20.5, 0.5)),
      deliver(by('knight', 0, -7.5), W, false),
      pass(by('knight', -10.5, -0.5)),
      pass(by('brow', -23.5, -0.2)),
    ],
    exchange: [
      'neighbours',
      'Every bale upon this wharf goes up that hill on some man’s back.',
      'Upon yours to-day?',
      'Upon mine every day, and Owen’s when I can find him.',
    ],
  },
  {
    name: 'Owen',
    title: 'Porter',
    job: 'porter',
    template: 'Hal',
    friend: 'Davy',
    humour: 'bold',
    until: 2,
    home: ['sling', 'Thames Street', 'Lodges with Davy', 'Brecon', 2, 'Welsh and English'],
    dress: { outfit: 'jerkin', age: 24, hat: 'bonnet', hatColor: '#6b2f25', apron: 'none' },
    stops: [
      deliver(by('head', 5.5, -5), S, true),
      pass(by('thames', -0.5, 4)),
      deliver(by('thames', 0, 13.5), E, false),
      rest(by('thames', 0.5, 8), N, 5),
      pass(by('thames', -8.5, 3)),
    ],
    exchange: [
      'neighbours',
      'Look to the gutter, master. It runs fast below the brow.',
      'Is it always so steep?',
      'Only going up, master.',
    ],
  },
  {
    name: 'Roger',
    title: 'Carter',
    job: 'local',
    template: 'Hugh',
    friend: 'Davy',
    humour: 'wry',
    until: 0,
    home: ['wain', 'Carter Lane', 'Keeps a cart and two horses', 'Uxbridge', 3],
    dress: { outfit: 'coat', age: 51, hat: 'felt', hatColor: '#4b3b2a', apron: 'leather', beard: 'full' },
    stops: [
      work(by('carter', 0, 9), E, 9),
      pass(by('carter', 0, 1)),
      rest(by('chain', -10.5, 1.8), S, 6),
      pass(by('carter', 0, -0.5)),
      meet(by('carter', 0, -9), W, 7),
      work(by('carter', -0.3, 8), E, 8),
    ],
    exchange: [
      'neighbours',
      'My cart will not turn in this lane. I have told the lane so.',
      'What answer made it?',
      'None. It is a London lane.',
    ],
  },
  {
    name: 'Lancelot',
    title: 'Proctor',
    job: 'books',
    template: 'James',
    friend: 'Clement',
    humour: 'proud',
    until: 1,
    home: [
      'libel',
      'Knightrider Street',
      'Practises before the doctors of the civil law',
      'Cambridge',
      4,
      'English and Latin',
    ],
    dress: {
      outfit: 'coat',
      age: 46,
      hat: 'flat',
      hatColor: '#22201e',
      collar: 'band',
      apron: 'none',
      beard: 'pointed',
      colors: ['#26252a', '#3a3438', '#2b2725', '#cfc2a4', '#2a2523'],
    },
    stops: [
      rest(by('knight', -14, -2.4), W, 8),
      meet(by('knight', -12.3, -2.2), N, 9),
      pass(by('knight', 0, 0)),
      rest(by('knight', 0.2, -9), W, 6),
      pass(by('carter', -16, 1)),
      rest(by('carter', -6, 1.8), N, 7),
      pass(by('knight', -5.5, 0)),
    ],
    exchange: [
      'commons',
      'You have the look of a man with a will to prove.',
      'I have but a play to write.',
      'Then you want another sort of lawyer.',
    ],
  },
  {
    name: 'Clement',
    title: 'Proctor’s clerk',
    job: 'carrier',
    template: 'Kit',
    friend: 'Lancelot',
    humour: 'quick',
    until: 1,
    home: ['libel', 'Knightrider Street', 'Copies for Lancelot', 'Ely', 0, 'English and Latin'],
    dress: { outfit: 'doublet', age: 22, hat: 'flat', hatColor: '#2f3a3c', apron: 'none', beard: 'clean' },
    stops: [
      meet(by('knight', -13.1, -1.4), S, 8),
      pass(by('knight', 0, 0)),
      deliver(by('knight', 0, 10), E, false),
      pass(by('knight', 0.2, 0)),
      deliver(by('knight', -15, -2.5), W, true),
      rest(by('knight', -25.5, 0.5), S, 4),
    ],
    exchange: [
      'commons',
      'I write three hands a day, and none of them my own.',
      'Whose to-day?',
      'A widow’s complaint, the answer to it, and the answer to that.',
    ],
  },
  {
    name: 'Joyce',
    title: 'Widow',
    job: 'local',
    template: 'Bess',
    friend: 'Barnaby',
    humour: 'merry',
    until: 1,
    home: ['porch', 'Paul’s Wharf Hill', 'Widow, lets a room', 'London', 2],
    dress: { outfit: 'gown', age: 61, hat: 'hood', apron: 'linen' },
    stops: [
      rest(by('brow', -10.5, -2), E, 9),
      pass(by('thames', 7.5, 0)),
      meet(by('thames', 5, -2.3), W, 8),
      pass(by('thames', -2.5, -2)),
      meet(by('thames', -6.8, -4.2), S, 6),
      pass(by('brow', -23.5, 1)),
    ],
    exchange: [
      'benet',
      'I was married at St Benet’s, and I mean to be buried there. But not this week.',
      'I am glad of it.',
      'So is my lodger. He must sweep me out.',
    ],
  },
  {
    name: 'Barnaby',
    title: 'Sweeper',
    job: 'sweep',
    template: 'Tom',
    friend: 'Joyce',
    humour: 'wry',
    until: 2,
    home: ['porch', 'Paul’s Wharf Hill', 'Lodges with Joyce', 'Wiltshire', 1],
    dress: { outfit: 'jerkin', age: 57, hat: 'felt', hatColor: '#3e3a2c', apron: 'leather', beard: 'short' },
    stops: [
      work(by('thames', 4.5, -2.2), W, 8),
      work(by('thames', 0, -11), W, 7),
      work(by('thames', 0, -5), W, 6),
      meet(by('thames', 5.3, -1.6), E, 7),
      work(by('brow', -24.5, -1.8), E, 6),
    ],
    exchange: [
      'benet',
      'The wind brings the river up into the porch.',
      'Is that why you sweep?',
      'I sweep, sir. The wind knows why.',
    ],
  },
  {
    name: 'Jack',
    title: 'Scholar',
    job: 'books',
    template: 'Tom',
    friend: 'Hob',
    humour: 'quick',
    until: 0,
    home: ['satchel', 'Carter Lane', 'Son of the house, at Paul’s School', 'London', 0, 'English and Latin'],
    dress: { outfit: 'doublet', age: 18, height: 153, hat: 'flat', hatColor: '#2c3b52', beard: 'clean', apron: 'none' },
    stops: [
      // By the west door of the school, which opens on the way round the
      // east end (masses.js). Far enough from Cheapside not to be drawn there.
      rest([-55.6, -61.4], E, 8),
      meet([-57, -63.8], W, 8),
      pass([-62, -68]),
      pass([-62, -95]),
      rest([-62, -112], N, 5),
      pass([-62, -80]),
      pass([-52, -66]),
    ],
    exchange: [
      'neighbours',
      'We are let out till the bell, sir. Tell not the usher you saw me.',
      'Where should you be?',
      'At my Latin, sir. Hob hath it.',
    ],
  },
  {
    name: 'Hob',
    title: 'Scholar',
    job: 'local',
    template: 'Hugh',
    friend: 'Jack',
    humour: 'merry',
    until: 0,
    home: ['satchel', 'Carter Lane', 'Jack’s cousin, at the same school', 'Barking', 5, 'English and Latin'],
    dress: { outfit: 'jerkin', age: 18, height: 150, hat: 'bonnet', hatColor: '#7a2a24', beard: 'clean', apron: 'none' },
    stops: [
      meet([-58, -62.8], E, 8),
      rest([-54.4, -61.4], E, 6),
      pass([-48, -66.5]),
      rest([-40, -70.4], W, 4),
      pass([-60, -66]),
    ],
    exchange: ['neighbours', 'Jack hath my grammar, and I have his dinner.', 'Is that a fair change?', 'Ask me after dinner.'],
  },
]

// Talk between two of the zone, as tales.js `pairs`.
export const hillPairs = [
  ['Harry', 'Abel', 'stair', 'Is the tide with us?', 'It turns within the hour.', 'Then we must row against it.', 'When did we other?'],
  ['Davy', 'Owen', 'neighbours', 'Up the hill, or along?', 'Up. Ever up.', 'Who laid out this street?', 'One that had nothing to carry.'],
  ['Lancelot', 'Clement', 'commons', 'Is the libel copied?', 'Twice, sir. Once fair.', 'And the other?', 'Fair enough for a proctor.'],
  ['Jack', 'Hob', 'neighbours', 'Construe it for me.', 'Construe it thyself.', 'Thou shalt have my cake.', 'Then it means what thou wilt.'],
  ['Joyce', 'Barnaby', 'benet', 'You have swept round me twice, Barnaby.', 'You have stood in the dust twice, mistress.'],
  ['Kate', 'Joyce', 'neighbours', 'A dozen for your supper, Joyce?', 'Half a dozen. I eat alone.', 'Then eat slowly.'],
  ['Roger', 'Davy', 'neighbours', 'Will your back take the hill with a full load?', 'It takes it. I follow.'],
  ['Harry', 'Abel', 'stair', 'They have shot the Bridge at the ebb again.', 'Who hath?', 'I cannot tell yet. They have found but the boat.'],
  ['Lancelot', 'Clement', 'commons', 'What is the cause to-day?', 'A lady who was married to two men, sir.', 'And what would she have?', 'Neither.'],
  ['Kate', 'Joyce', 'neighbours', 'You had a dozen yesterday.', 'I had company yesterday.', 'And to-day?', 'To-day I had oysters.'],
]

// The evidence behind the zone's lines, as tales.js `records`. Each says
// what is recorded and what the game invents.
const stow = 'https://mapoflondon.uvic.ca/stow_1598_CAST2.htm'
export const hillRecords = {
  stair: [
    'A common stair',
    'John Stow · Castle Baynard Ward · 1598',
    'Stow describes Paul’s Wharf as a large landing place with a common stair upon the Thames, at the end of Paul’s Wharf Hill. Common means open to all. No record of watermen waiting at this stair in the 1590s was found. The watermen, their fares and their talk are invented.',
    stow,
  ],
  commons: [
    'The doctors of the civil law',
    'John Stow · Castle Baynard Ward · 1598',
    'Stow places the doctors of the civil law and the Arches in a great stone house on the west side of Paul’s Wharf Hill, where they kept a commons. The proctor, his clerk and their cases are invented.',
    stow,
  ],
  benet: [
    'St Benet over against the wharf',
    'John Stow · Castle Baynard Ward · 1598',
    'Stow calls St Benet a proper parish church over against Paul’s Wharf, on the north side of Thames Street. Its form before the Fire of 1666 is not established here. The widow, her lodger and his broom are invented.',
    stow,
  ],
}

export const hillHomes = []
export const hillRows = []
export const hillDress = {}
export const hillChat = {}
export const hillCalls = {}
const homes = new Map()
for (const p of people) {
  const [key, address, ...membership] = p.home
  if (!homes.has(key)) homes.set(key, [key, address, []])
  homes.get(key)[2].push([p.name, ...membership])
  hillRows.push([p.name, p.title, p.job, p.template, p.friend, p.humour, p.until, p.stops])
  hillDress[p.name] = p.dress
  hillChat[p.name] = p.exchange
  if (p.calls) hillCalls[p.name] = p.calls
}
hillHomes.push(...homes.values())
export const hillNames = new Set(people.map((p) => p.name))

// The zone's routes. Posts run along the middle of each open way, and the
// named junctions are posts too. Two more lie in the gaps either side of
// the chain, so people pass the posts as Will does. A body keeps to `open`
// and clear of every solid box.
export function hillZone(seed, solids) {
  const near = (b) =>
    Object.values(ways).some(([x, X, z, Z]) => b.X > x - 1 && b.x < X + 1 && b.Z > z - 1 && b.z < Z + 1)
  const blocks = solids.filter((b) => b.high !== 'lintel' && near(b))
  function free(p, r) {
    if (!open(p.x, p.z, r)) return false
    for (const b of blocks) if (p.x > b.x - r && p.x < b.X + r && p.z > b.z - r && p.z < b.Z + r) return false
    return true
  }
  // A straight walk from a to b: every point on it open, no box in the way.
  function line(a, b, r = 0.36) {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      length = hypot(dx, dz)
    const n = max(1, Math.ceil(length / 0.3))
    for (let i = 0; i <= n; i++) if (!open(a.x + (dx * i) / n, a.z + (dz * i) / n, r)) return false
    const ix = 1 / (dx || 1e-8),
      iz = 1 / (dz || 1e-8)
    for (const k of blocks) {
      if (
        (a.x < k.x - r && b.x < k.x - r) ||
        (a.x > k.X + r && b.x > k.X + r) ||
        (a.z < k.z - r && b.z < k.z - r) ||
        (a.z > k.Z + r && b.z > k.Z + r)
      )
        continue
      const l = (k.x - r - a.x) * ix,
        h = (k.X + r - a.x) * ix,
        d = (k.z - r - a.z) * iz,
        u = (k.Z + r - a.z) * iz
      if (max(0, min(l, h), min(d, u)) < min(1, max(l, h), max(d, u))) return false
    }
    return true
  }
  const posts = []
  const add = (x, z) => {
    const p = point(x, z)
    if (free(p, 0.39) && !posts.some((q) => distance(q, p) < 1.5)) posts.push(p)
  }
  for (const [x, z] of Object.values(junctions)) add(x, z)
  add(junctions.chain[0], axis - 2.45)
  add(junctions.chain[0], axis + 2.45)
  for (const [x, X, z, Z] of Object.values(ways)) {
    const long = X - x > Z - z,
      span = long ? X - x : Z - z,
      across = long ? Z - z : X - x
    const lanes = across > 9 ? [0.25, 0.5, 0.75] : across > 5 ? [0.33, 0.67] : [0.5]
    const count = max(1, Math.round(span / 6))
    for (const k of lanes)
      for (let i = 0; i <= count; i++) {
        const u = 0.6 + ((span - 1.2) * i) / count
        if (long) add(x + u, z + across * k)
        else add(x + across * k, z + u)
      }
  }
  const { path, next } = routes(posts, (a, b, r) => distance(a, b) < 30 && line(a, b, r))
  function outside(p, r = 0.4) {
    if (free(p, r)) return p
    for (let j = 1; j <= 24; j++)
      for (let i = 0; i < 16; i++) {
        const q = point(p.x + 0.155 * j * sin(i * 0.393), p.z + 0.155 * j * cos(i * 0.393))
        if (free(q, r)) return q
      }
    return p
  }
  const random = rng(seed + 52361)
  return {
    id: 'hill',
    open,
    random,
    pairs: hillPairs,
    calls: hillCalls,
    road: { blocks, posts, line, clear: free, next, outside, path },
  }
}
