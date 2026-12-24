// This cast is invented. Their addresses are homes, and their stops are
// places to meet them on this walk. The existing city's simulation handles
// working hours, speech, physical contact, pathfinding, memory and streaming.
// Append residents at the end of the roll so older face seeds stay stable.

const visitors = [
  {
    name: 'Marco',
    title: 'Italian merchant',
    job: 'local',
    template: 'Simon',
    friend: 'Matteo',
    humour: 'proud',
    until: 1,
    home: [
      'quay',
      'Thames Street',
      'Deals in silk with a partner in Venice',
      'Venice',
      2,
      'Italian and English',
    ],
    dress: {
      age: 34,
      height: 170,
      waist: 0.4,
      outfit: 'velvet',
      apron: 'none',
      hat: 'flat',
      hatColor: '#542128',
      collar: 'ruff',
      hairStyle: 'curl',
      hair: '#34201a',
      beard: 'pointed',
      colors: ['#663141', '#9c3f2d', '#4a2c35', '#e4ad60', '#44303d'],
    },
    // A quarrel beside the fruit cart. Keep the approach on the street side clear.
    stops: [
      [-2.8, -31.94, -1.44, 5, 'talk'],
      [-2.8, -31.94, -1.44, 3, 'scold'],
      [-2.54, -32.49, -1.2, 4, 'listen'],
      [-2.87, -32.06, -1.38, 6, 'talk'],
      [-2.87, -32.06, -1.38, 2, 'point'],
    ],
    exchange: ['neighbours', 'Avete visto una lettera?', 'A letter, sir?', 'Sì, una sola.'],
  },
  {
    name: 'Matteo',
    title: 'Stationer’s apprentice',
    job: 'books',
    template: 'Tom',
    friend: 'Marco',
    humour: 'quick',
    until: 1,
    home: ['quay', 'Thames Street', 'Lodges with Marco', 'Venice', 1, 'Italian and English'],
    dress: {
      age: 20,
      height: 163,
      outfit: 'jerkin',
      apron: 'none',
      hat: 'bonnet',
      hatColor: '#385c58',
      hairStyle: 'wave',
      hair: '#573322',
      beard: 'clean',
    },
    stops: [
      [-4.39, -31.72, 1.72, 6, 'listen'],
      [-4.22, -31.54, 1.8, 4, 'talk'],
      [-4.5, -32.24, 1.43, 5, 'work'],
      [-4.4, -31.94, 1.64, 4, 'talk'],
    ],
    exchange: [
      'book',
      'A man may lose a thousand crowns at sea, and sleep sound.',
      'And your friend?',
      'He hath lost a leaf of paper, and sleeps never.',
    ],
  },
  {
    name: 'Walter',
    title: 'Apothecary',
    job: 'apothecary',
    template: 'James',
    friend: 'Cicely',
    humour: 'wry',
    until: 1,
    home: ['mortar', 'Foster Lane', 'Keeps a shop near the conduit', 'Norwich', 1, 'English and Latin'],
    dress: {
      age: 56,
      height: 166,
      weight: 0.41,
      waist: 0.62,
      outfit: 'coat',
      collar: 'band',
      hat: 'flat',
      apron: 'leather',
      hatColor: '#2c322b',
      hairStyle: 'recede',
      hair: '#877867',
      beard: 'full',
      colors: ['#264943', '#627355', '#393632', '#d1a858', '#45342a'],
    },
    stops: [
      [5.96, -31.72, -1.57, 5, 'work'],
      [5.48, -32.24, -1.38, 5, 'call'],
      [6.15, -32.44, -1.47, 7, 'work'],
      [5.84, -31.6, -1.83, 3, 'bow'],
    ],
    exchange: [
      'market',
      'I know my neighbours by the smell of their gloves.',
      'And mine?',
      'Ink. One thumb, sir, and three fingers.',
    ],
    calls: ['Rosewater for your gloves!', 'Come smell the cloves!'],
  },
  {
    name: 'Colette',
    title: 'Silk worker',
    job: 'mercer',
    template: 'Alice',
    friend: 'Ruth',
    humour: 'bold',
    until: 1,
    home: ['twist', 'Spitalfields', 'Works silk for a mercer in Cheap', 'Rouen', 0, 'French and English'],
    dress: {
      age: 31,
      height: 157,
      outfit: 'waistcoat',
      hat: 'coif',
      apron: 'none',
      hair: '#843f27',
      colors: ['#275451', '#d4b989', '#713539', '#eaab53', '#563642'],
    },
    stops: [
      [24.6, -88.6, -1.56, 7, 'work'],
      [23.85, -88.99, -1.71, 4, 'call'],
      [24.96, -89.56, -1.5, 7, 'work'],
      [24.81, -88.74, -1.49, 4, 'bow'],
    ],
    exchange: ['velvet', 'De la soie pour Monsieur ?', 'For a new sleeve?', 'Et pour l’autre ?'],
  },
]

const homes = new Map()
export const visitorRows = []
export const visitorDress = {}
export const visitorChat = {}
export const visitorCalls = {}
for (const {
  name,
  title,
  job,
  template,
  friend,
  humour,
  until,
  home,
  stops,
  dress,
  exchange,
  calls,
} of visitors) {
  const [key, address, ...membership] = home
  if (!homes.has(key)) homes.set(key, [key, address, []])
  homes.get(key)[2].push([name, ...membership])
  visitorRows.push([
    name,
    title,
    job,
    template,
    friend,
    humour,
    until,
    stops.map(([x, z, a, seconds, action]) => ({ x, z, a, seconds, action })),
  ])
  visitorDress[name] = dress
  visitorChat[name] = exchange
  if (calls) visitorCalls[name] = calls
}
export const visitorHomes = [...homes.values()]
export const visitorPairs = [
  ['Marco', 'Matteo', 'neighbours', 'Le navi, Matteo!', 'Tutte e due?', 'Tutte e due. E la lettera?'],
]
