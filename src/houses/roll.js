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
    'I wash for all this side of the house. I know every man by his cuffs.',
    'a cuff worked with black silk',
    'It came to me in the wash, sir. No man here wears such a cuff, and yet a lady hath asked me for it twice.',
  ],
  [
    'saul',
    'Saul Pearse',
    'Groom of the chamber',
    'servant',
    48,
    'Mind the rushes, sir. Somebody hath lost a spur in them, and I must find it.',
    'a silver spur',
    'I found it in the Presence Chamber, sir. No man should come there in his spurs.',
  ],
  [
    'margery',
    'Margery Lark',
    'Keeper of the napery',
    'maid',
    56,
    'Two cloths went up this morning, and one is come down. They will say that I lost it.',
    'a napkin marked with a lark',
    'It is my mark, sir, the lark. I took it out of a gentleman’s sleeve, and he could not tell me how it came there.',
  ],
  [
    'finch',
    'Abel Finch',
    'Messenger of the chamber',
    'servant',
    25,
    'I have ridden from London twice this week, and I have hardly slept.',
    'a packet still damp from the road',
    'It is wet because my horse fell in the river, sir. One of the letters is spoiled, and I have told no man.',
  ],
  [
    'tobias',
    'Tobias Fenn',
    'Yeoman of the Guard',
    'guard',
    42,
    'Keep the stair clear. I must see every man that comes up it.',
    'a buckle from the stair',
    'It came off a man’s shoe in the night, sir, and no man should have been upon that stair.',
  ],
  [
    'bess',
    'Bess Thorpe',
    'A cook’s widow',
    'maid',
    37,
    'My husband was a cook here. He left me three knives and a debt.',
    'a little knife in a green sheath',
    'It was my husband’s. They bought the rest of his knives of me for half of what they were worth.',
  ],
  [
    'silas',
    'Silas Pye',
    'Soldier lately from Flushing',
    'soldier',
    29,
    'At Flushing they told us that we should be paid on Friday. They tell me the same here.',
    'a folded reckoning of wages',
    'It says that they owe me eleven pounds, sir. I have had two.',
  ],
  [
    'anselm',
    'Anselm Bell',
    'Serjeant of a company',
    'soldier',
    51,
    'You may know my men by their coats, sir. They are all patches.',
    'a muster roll with a torn corner',
    'There are six more names upon the roll than there are men in the company. The captain hath had their pay.',
  ],
  [
    'joyce',
    'Joyce Field',
    'Gentlewoman of the chamber',
    'lady',
    43,
    'The Queen hath asked for a pen. She is writing, and no man may go in to her.',
    'a pen cut for a very small hand',
    'It is the Queen’s own pen, sir. She hath struck out a whole leaf with it, and will not say why.',
  ],
  [
    'helen',
    'Helen Crosse',
    'Maid of honour',
    'lady',
    19,
    'At home I had one looking-glass. Here there are twenty, and every body looks at me.',
    'a glove perfumed with amber',
    'The glove is mine, sir, but not the letter in the thumb. It was there when I bought it.',
  ],
  [
    'isabel',
    'Isabel Poole',
    'A lady in waiting',
    'lady',
    33,
    'You may stand by the window, sir, if you do not mind the cold.',
    'a little case of pins',
    'Two ladies quarrelled, sir, and the one tore the other’s sleeve. I pinned it up before the Queen came in.',
  ],
  [
    'greville',
    'Edmund Vale',
    'A gentleman usher',
    'courtier',
    47,
    'I keep the door here. My own brother hath waited six weeks without, and I may not let him in.',
    'a petition folded into quarters',
    'It is my brother’s petition. I have had it these six weeks, and I dare not give it in.',
  ],
  [
    'george',
    'George Ede',
    'A suitor for office',
    'courtier',
    26,
    'I pray you, sir, did he read my paper, or did he put it in his sleeve?',
    'a fair copy of a suit',
    'I wrote it myself, sir. I have set down that I speak Italian, and I do not.',
  ],
  [
    'kit',
    'Christopher Hales',
    'A clerk of the signet',
    'courtier',
    35,
    'Have a care, sir. The ink is not dry, and it must go to the seal this hour.',
    'a leaf pricked for a seal',
    'They have left a space beneath the name. Any man might have written there what he would.',
  ],
  [
    'ruth',
    'Ruth Saye',
    'A musician’s daughter',
    'lady',
    23,
    'My father has a new air. I shall whistle it once, and you must swear you never heard it.',
    'a part for a treble voice',
    'It is the treble of my father’s new song, sir. Another man hath put his own name to it.',
  ],
  [
    'jude',
    'Jude Nash',
    'Turnbroach',
    'servant',
    18,
    'I turn the spit, sir. The one side of my face is burnt already.',
    'a kitchen tally split down the middle',
    'The cook hath the other half of it, sir. His half saith nine geese, and mine saith seven.',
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
    lady: ['A lady of the Presence', 'I have stood here since dinner, and the Queen is not come.'],
    courtier: ['Gentleman in waiting', 'Your hat, sir. There is a cloth of estate in this room.'],
    soldier: ['A soldier with a petition', 'My captain speaks well of me, sir, but I have had no pay.'],
    guard: ['Yeoman on duty', 'The chamber beyond is kept for better company.'],
    servant: ['A groom on duty', 'I have worn the heel off one shoe to-day.'],
    maid: ['A woman of the wardrobe', 'I made two of these gowns, sir. I can tell my own stitches.'],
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
    reply: 'It is a bill for candles, sir, and they have paid it twice.',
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
