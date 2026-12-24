// Invented households. The same people return with their own appearance,
// business and voice. Their working places change through the day.
import { rng } from '../motion.js'
const characters = [
  [
    'rose',
    'Rose Venn',
    'Laundress',
    'maid',
    31,
    'I know a man by his cuffs a week before I know his face.',
    'a cuff worked with black silk',
    'There was a kiss in the starch. It came out with the rest.',
  ],
  [
    'saul',
    'Saul Pearse',
    'Groom of the chamber',
    'servant',
    48,
    'Mind the rushes. I found a spur in them, and the horse is yet to seek.',
    'a silver spur',
    'The fellow went home with one heel a gentleman and the other a beggar.',
  ],
  [
    'margery',
    'Margery Lark',
    'Keeper of the napery',
    'maid',
    56,
    'Two cloths go up, and one comes down. I shall lay the table next upon my apron.',
    'a napkin marked with a lark',
    'My bird is come home to me, with a gravy stain for a shadow.',
  ],
  [
    'finch',
    'Abel Finch',
    'Messenger of the chamber',
    'servant',
    25,
    'I sleep very soundly on horseback. It is the bed that shakes me.',
    'a packet still damp from the road',
    'A dry letter is a wonder. Mine have all crossed a river in my hat.',
  ],
  [
    'tobias',
    'Tobias Fenn',
    'Yeoman of the Guard',
    'guard',
    42,
    'Keep the stair clear. I must see the feet of every man that comes up it.',
    'a buckle from the stair',
    'If his shoe came up the stair alone, let the shoe be examined.',
  ],
  [
    'bess',
    'Bess Thorpe',
    'A cook’s widow',
    'maid',
    37,
    'My husband left me three knives and a debt. I have sharpened all four.',
    'a little knife in a green sheath',
    'They bought his knives at a fair price. For his wit they would give nothing.',
  ],
  [
    'silas',
    'Silas Pye',
    'Soldier lately from Flushing',
    'soldier',
    29,
    'At the siege we were ever to be paid next Friday. Here they have put off Friday.',
    'a folded reckoning of wages',
    'They have paid me in full, if you reckon promises by the pound.',
  ],
  [
    'anselm',
    'Anselm Bell',
    'Serjeant of a company',
    'soldier',
    51,
    'You may know my men. They have patches where their badges should be.',
    'a muster roll with a torn corner',
    'There were six more men upon the roll than in the boat. Those six had full pay.',
  ],
  [
    'joyce',
    'Joyce Field',
    'Gentlewoman of the chamber',
    'lady',
    43,
    'She hath asked twice for a pen. If she ask a third time, somebody must leave the Court.',
    'a pen cut for a very small hand',
    'She struck out a king with one stroke. A small pen will do it.',
  ],
  [
    'helen',
    'Helen Crosse',
    'Maid of honour',
    'lady',
    19,
    'At home I had one looking-glass. Here I have twenty, and they can all talk.',
    'a glove perfumed with amber',
    'The glove is mine. The letter in the thumb was there when I bought it.',
  ],
  [
    'isabel',
    'Isabel Poole',
    'A lady in waiting',
    'lady',
    33,
    'You may have my place by the window if you will bear the draught and the questions.',
    'a little case of pins',
    'I sat between two enemies, and was prayed to pin their sleeves together.',
  ],
  [
    'greville',
    'Edmund Vale',
    'A gentleman usher',
    'courtier',
    47,
    'I keep the door. My poor brother hath been six weeks on the wrong side of it.',
    'a petition folded into quarters',
    'The door will open to a better coat. My brother hath sent for one.',
  ],
  [
    'george',
    'George Ede',
    'A suitor for office',
    'courtier',
    26,
    'I pray you, look. Did he put my paper in his sleeve, or did he give it you again?',
    'a fair copy of a suit',
    'I wrote my own commendation, and yet I could scarce fill half the leaf.',
  ],
  [
    'kit',
    'Christopher Hales',
    'A clerk of the signet',
    'courtier',
    35,
    'No sand upon that sheet. It goes away wet. I am commanded to make haste slowly.',
    'a leaf pricked for a seal',
    'There is room beneath the name for one lie more, in a small hand.',
  ],
  [
    'ruth',
    'Ruth Saye',
    'A musician’s daughter',
    'lady',
    23,
    'My father has a new air. I shall whistle it once, and you must swear you never heard it.',
    'a part for a treble voice',
    'The song has four parts. Three are to be sung and the fourth denied.',
  ],
  [
    'jude',
    'Jude Nash',
    'Turnbroach',
    'servant',
    18,
    'You may tell the hour by my cheek. At eleven it is roasted on both sides.',
    'a kitchen tally split down the middle',
    'The goose is for the board, and the dripping for the boy. That is the law here.',
  ],
]
export const authored = Object.fromEntries(
  characters.map(([id, name, trade, role, age, line, item, reply], i) => [
    id,
    {
      id,
      name,
      trade,
      role,
      line,
      item,
      reply,
      seed: 3173 + i * 173,
      details: {
        age,
        variant: [2, 0, 4, 4, 5, 5, 4, 5, 4, 5, 2, 0, 5, 4, 3, 5][i],
        seal: id === 'kit' ? 'crescent' : undefined,
        height: [158, 174, 152, 169, 186, 163, 171, 177, 160, 166, 168, 173, 182, 165, 161, 167][i],
        outdoor: ['rose', 'silas', 'anselm', 'finch'].includes(id),
      },
    },
  ]),
)

const lower = 0.04,
  upper = 4.2
// Rest, walk to the other end, turn and return. Clear of door swings.
export const posts = {
  yard: ['the west side of Kitchen Court', 10.98, lower, 11.12, 10.98, 16.82, 1.57],
  stable: ['the east side of Kitchen Court', 21.25, lower, 10.42, 21.25, 17.05, -1.57],
  north: ['the kitchen door', 13.57, lower, 9.85, 15.1, 9.85, 0],
  gate: ['the south gate', 18.58, lower, 19.32, 18.58, 17.79, 3.14],
  kitchen: ['the kitchen hearth', 14.74, lower, 5.62, 17.37, 5.62, 3.14],
  escort: ['the Presence Chamber by the stair', 6.42, upper, -1.28, 6.42, -4.32, -1.57],
  chair: ['the Presence Chamber by the chair', -3.64, upper, -2.11, -3.64, -4.56, 1.57],
  banquet: ['the Presence Chamber', 4.42, upper, -3.43, 1.97, -3.43, -1.57],
  silent: ['the Presence Chamber by the windows', -6.72, upper, -4.75, -5.64, -4.75, 0],
  window: ['the first gallery window', -13.33, upper, -5.29, -13.33, -3.94, 0],
  bower: ['the window beyond the arras', -22.38, upper, -5.21, -22.38, -3.68, 0],
  far: ['the last gallery window', -30.32, upper, -5.08, -30.32, -3.91, 0],
  press: ['the chamberers’ linen press', -1.24, upper, 2.44, -1.24, 3.58, -1.57],
}
const rotas = {
  night: {
    gate: 'anselm',
    yard: 'finch',
    escort: 'tobias',
    chair: 'greville',
    kitchen: 'jude',
    press: 'margery',
  },
  linen: {
    north: 'rose',
    yard: 'saul',
    press: 'margery',
    kitchen: 'jude',
    stable: 'anselm',
    window: 'helen',
  },
  dress: {
    north: 'bess',
    yard: 'rose',
    press: 'joyce',
    kitchen: 'jude',
    escort: 'greville',
    chair: 'isabel',
  },
  chapel: {
    yard: 'saul',
    north: 'margery',
    stable: 'silas',
    escort: 'greville',
    chair: 'helen',
    silent: 'isabel',
    kitchen: 'bess',
  },
  petitions: {
    yard: 'finch',
    north: 'rose',
    kitchen: 'bess',
    stable: 'silas',
    chair: 'george',
    silent: 'greville',
    escort: 'tobias',
    window: 'joyce',
  },
  cloth: {
    yard: 'silas',
    kitchen: 'jude',
    north: 'bess',
    chair: 'saul',
    banquet: 'margery',
    silent: 'greville',
    escort: 'tobias',
  },
  dinner: {
    yard: 'anselm',
    kitchen: 'bess',
    north: 'jude',
    escort: 'greville',
    chair: 'isabel',
    banquet: 'tobias',
    silent: 'helen',
  },
  translation: {
    yard: 'finch',
    stable: 'silas',
    press: 'saul',
    escort: 'tobias',
    chair: 'kit',
    window: 'joyce',
    bower: 'helen',
  },
  ride: { yard: 'finch', stable: 'saul', gate: 'silas', escort: 'tobias', silent: 'george', window: 'joyce' },
  letters: {
    yard: 'finch',
    north: 'rose',
    stable: 'anselm',
    chair: 'kit',
    silent: 'george',
    escort: 'greville',
    window: 'joyce',
  },
  air: {
    yard: 'silas',
    stable: 'finch',
    north: 'rose',
    escort: 'greville',
    chair: 'kit',
    window: 'george',
    bower: 'isabel',
    far: 'helen',
  },
  business: {
    yard: 'finch',
    north: 'bess',
    stable: 'anselm',
    escort: 'tobias',
    chair: 'kit',
    silent: 'greville',
    window: 'isabel',
  },
  supper: {
    yard: 'finch',
    kitchen: 'jude',
    north: 'bess',
    stable: 'silas',
    escort: 'greville',
    chair: 'joyce',
    banquet: 'tobias',
  },
  essex: {
    yard: 'finch',
    stable: 'anselm',
    north: 'rose',
    escort: 'tobias',
    chair: 'kit',
    silent: 'george',
    window: 'joyce',
  },
  gallery: {
    yard: 'anselm',
    gate: 'saul',
    kitchen: 'jude',
    escort: 'tobias',
    chair: 'greville',
    window: 'isabel',
    far: 'ruth',
  },
  music: {
    yard: 'finch',
    gate: 'anselm',
    north: 'rose',
    escort: 'greville',
    chair: 'ruth',
    silent: 'helen',
    banquet: 'isabel',
    window: 'george',
  },
  withdraw: {
    yard: 'anselm',
    gate: 'saul',
    escort: 'tobias',
    chair: 'greville',
    window: 'joyce',
    press: 'margery',
  },
}

function visitor(role, post, seed) {
  const r = rng(seed),
    pick = (a) => a[Math.floor(r() * a.length)]
  const woman = ['lady', 'maid'].includes(role)
  const first = pick(
    woman
      ? ['Mary', 'Nan', 'Katherine', 'Dorothy', 'Jane', 'Grace']
      : ['Martin', 'Walter', 'Ned', 'Miles', 'Ralph', 'William'],
  )
  const last = pick([
    'Bourne',
    'Frost',
    'Wiseman',
    'Appleby',
    'Wren',
    'Cope',
    'Fleet',
    'Rook',
    'Browne',
    'Clay',
  ])
  const [trade, line] = {
    lady: ['A lady of the Presence', 'A woman may learn much here, by being bid to wait.'],
    courtier: ['Gentleman in waiting', 'Your hat, sir. There is a cloth of estate in this room.'],
    soldier: ['A soldier with a petition', 'My captain knows my worth. I would he might tell it to the paymaster.'],
    guard: ['Yeoman on duty', 'The chamber beyond is kept for better company.'],
    servant: ['A groom on duty', 'I have worn the heel off one shoe to-day.'],
    maid: ['A woman of the wardrobe', 'I can pick out my stitches in a room full of gowns.'],
  }[role]
  return {
    id: 'visitor-' + post + '-' + seed,
    post,
    name: first + ' ' + last,
    trade,
    role,
    line,
    seed,
    details: { outdoor: post === 'gate' || post === 'stable', age: 20 + Math.floor(r() * 30) },
    item: 'a folded bill',
    reply: 'It bears no name. By that I know it for mine.',
  }
}
export function roster(service, seed, commission) {
  const people = Object.entries(rotas[service.key]).map(([post, id]) => ({ ...authored[id], post }))
  const base = (seed + service.n * 71) * 17
  const choose = (choices, n) => choices[(base + n + service.index) % choices.length]
  for (const [options, types, index] of [
    [['gate', 'stable', 'north'], ['soldier', 'servant', 'guard', 'maid'], 1],
    [['silent', 'banquet', 'window', 'press'], ['courtier', 'lady', 'servant', 'guard'], 2],
  ]) {
    const post = options.find((k) => !people.some((q) => q.post === k))
    if (post) people.push(visitor(choose(types, index), post, base + index * 13))
  }
  // A promised errand keeps its three participants at the agreed places
  // until the delivery or a change of day.
  if (commission && commission.day === service.n && !commission.end) {
    const awaiting = [commission.source, commission.target, commission.other]
    const kept = people.filter((q) => !awaiting.some((a) => a.post === q.post || a.id === q.id))
    return kept.concat(awaiting)
  }
  return people
}

export function routeAt(post, seconds, phase) {
  const [, x, y, z, X, Z, face] = posts[post]
  const length = Math.hypot(X - x, Z - z)
  const leg = length / 0.88,
    beat = leg + 4.8
  const t = (seconds + phase) % (2 * beat)
  const home = t >= beat,
    walking = t % beat < leg
  let u = Math.min(1, (t % beat) / leg)
  if (home) u = 1 - u
  return {
    x: x + (X - x) * u,
    y,
    z: z + (Z - z) * u,
    speed: walking ? 0.88 : 0,
    face: walking ? Math.atan2(X - x, Z - z) + (home ? Math.PI : 0) : face,
  }
}
