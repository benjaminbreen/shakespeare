import { citizens } from './households.js'
import { visitorRows, visitorDress } from '../writing/life/world-roster.js'
import { hillRows, hillDress } from './hill.js'
import { roll, redraw, clone } from '../people.js'
import { figure } from '../lab/encounter.js'
import { point, distance as distanceTo } from './course.js'

// A stop records the activity, facing and time to spend there. Positive Z
// points east. The two shop thresholds are kept at the same addresses in
// every layout, so a parcel can cross the street and reach the same buyer.
const work = (x, z, a, seconds, action = 'work', load) => ({ x, z, a, seconds, action, load })
const pass = (x, z) => work(x, z, 0, 0.1, 'idle')
const meet = (x, z, a, seconds = 6) => work(x, z, a, seconds, 'talk')
const hawk = (x, z, a, seconds = 7) => work(x, z, a, seconds, 'call')
const rest = (x, z, a, seconds = 4) => work(x, z, a, seconds, 'idle')
const deliver = (x, z, a, load) => work(x, z, a, 3.7, 'work', load)
const step = (x, z, a) => work(x, z, a, 1.82, 'bow')
const L = -1.57,
  R = 1.57
// Each row names the template, a familiar face, temperament, last active time and stops.
const neighbours = [
  [
    'Ned',
    'Ballad singer',
    'ballad',
    'Ned',
    'Rose',
    'merry',
    1,
    [hawk(-1.66, 7.13, R, 17), meet(-2.55, 6.68, R), hawk(-1.56, 4, 0.5), rest(-1.89, 7.44, R)],
  ],
  [
    'Rose',
    'Second voice',
    'local',
    'Alice',
    'Ned',
    'bold',
    1,
    [hawk(-1.91, 8.57, R, 14), rest(-2.51, 7.79, R), step(-1.33, 7.14, R)],
  ],
  [
    'James',
    'Law clerk',
    'local',
    'James',
    'Kit',
    'proud',
    2,
    [rest(0.17, 8.45, L, 12), meet(1.09, 4.3, 0), rest(3.21, 1.38, L), pass(1, 7)],
  ],
  [
    'Robin',
    'Apprentice',
    'local',
    'Tom',
    'Nick',
    'quick',
    1,
    [rest(0.85, 7.29, L, 9), meet(-0.41, 0.8, R), pass(2.12, -5), rest(3.66, -8, L), pass(1.45, 4.2)],
  ],
  [
    'Dick',
    'Journeyman',
    'local',
    'Hugh',
    'John',
    'bold',
    1,
    [rest(-1.68, 10.16, 2.92, 10), rest(-3.92, 12.64, L), meet(-3.31, 2.9, 0), pass(-1.56, 5.01)],
  ],
  [
    'Giles',
    'Serving man',
    'local',
    'Rob',
    'Anne',
    'proud',
    1,
    [rest(-0.89, 6.42, 0.08, 8), pass(3.38, 3.02), rest(4.18, -5, R), step(2.64, 1.27, R)],
  ],
  [
    'Tom',
    'Mercer’s boy',
    'carrier',
    'Tom',
    'Anne',
    'quick',
    1,
    [
      pass(2.83, 9.23),
      pass(2.42, 2.8),
      deliver(10.05, -1.7, R, false),
      step(8.87, -1.7, L),
      pass(4.86, -1.7),
      pass(2.59, 8),
      deliver(4.04, 10.37, R, true),
    ],
  ],
  [
    'Joan',
    'Herb wife',
    'apple',
    'Joan',
    'Bess',
    'bold',
    1,
    [
      work(-4.28, -3.87, L, 4.54),
      hawk(-4.06, -3.11, R, 8.15),
      meet(-4.18, -2.42, R),
      work(-4.27, -3.44, L, 9),
    ],
  ],
  [
    'Anne',
    'Mercer',
    'mercer',
    'Anne',
    'Tom',
    'proud',
    1,
    [hawk(6.71, -0.61, L, 8), work(10.25, -0.49, R, 8), step(9.39, -1.7, L), meet(6.77, -0.57, L)],
  ],
  [
    'Agnes',
    'Bookbinder',
    'books',
    'Agnes',
    'Kit',
    'wry',
    1,
    [
      rest(-6.69, 4.19, R, 3),
      work(-10.39, 5.83, L, 7),
      pass(-8.12, 5.05),
      rest(-4.84, 2.08, 0.4),
      rest(-3.66, -0.62, L, 7),
    ],
  ],
  [
    'Kit',
    'Student',
    'local',
    'Kit',
    'Agnes',
    'merry',
    2,
    [
      rest(-3.92, 1.79, -0.42),
      meet(-5.82, 3.64, L, 9),
      rest(-10.09, 4.46, L),
      pass(-6.3, 5.05),
      rest(-1.87, 1, 0.25),
    ],
  ],
  [
    'John',
    'Porter',
    'porter',
    'John',
    'Hal',
    'bold',
    1,
    [
      pass(-2.24, -5.41),
      deliver(-6.77, 10.28, L, false),
      pass(-2.53, 3.28),
      pass(-3.97, -8.34),
      pass(-3.87, -13.86),
      deliver(-3.92, -21.8, L, true),
      pass(-3.83, -13.75),
      pass(-3.81, -8.24),
    ],
  ],
  [
    'Bess',
    'Cook',
    'local',
    'Bess',
    'Joan',
    'wry',
    0,
    [
      meet(-2.97, -3.24, L, 12),
      pass(0.91, 0.88),
      meet(3.22, 0.11, R),
      rest(0.14, -5.02, L),
      rest(-3.02, -3.85, L),
    ],
  ],
  [
    'Miles',
    'Goldsmith',
    'goldsmith',
    'Simon',
    'Giles',
    'proud',
    1,
    [work(-7.02, 10.99, L, 8), hawk(-6.71, 11.32, R), work(-7.02, 12.04, L, 8.37)],
  ],
  [
    'Hal',
    'Porter',
    'porter',
    'Hal',
    'John',
    'merry',
    1,
    [
      pass(2, -5.99),
      deliver(4.12, 8.49, R, true),
      pass(3.07, 4.81),
      pass(2.49, -9.47),
      deliver(4.23, -13.31, R, false),
      pass(1.83, -8.92),
    ],
  ],
  [
    'Nan',
    'Bread seller',
    'bread',
    'Alice',
    'Bess',
    'merry',
    0,
    [
      hawk(3.26, 3.71, L),
      rest(3.28, -2.77, L),
      hawk(1.89, -6.82, 0.44),
      pass(-1.36, -2.14),
      meet(0.77, 4, 0.54),
    ],
  ],
  [
    'Hodge',
    'Scavenger’s man',
    'sweep',
    'Hal',
    'Jane',
    'wry',
    2,
    [work(-3.72, 14.27, L, 7), work(-3.44, 11, L, 5), work(-3.51, 8.49, 0.38, 7), work(-3.12, 13.04, R, 7)],
  ],
  [
    'Jane',
    'Seamstress',
    'local',
    'Alice',
    'Alice',
    'quick',
    1,
    [
      meet(-3.86, 16.09, L, 5),
      pass(-2.66, 11.44),
      step(-5.33, 11.48, L),
      meet(5.26, 0.59, R),
      pass(1.42, 10),
    ],
  ],
  [
    'Alice',
    'Linen seller',
    'mercer',
    'Alice',
    'Jane',
    'bold',
    0,
    [work(-4.11, 17.28, L, 5), hawk(-3.87, 16.38, R), work(-4.19, 15.84, L, 6)],
  ],
  [
    'Hugh',
    'Messenger',
    'carrier',
    'Hugh',
    'James',
    'quick',
    2,
    [
      pass(2.19, 22),
      pass(1.68, 10),
      pass(2.74, -9),
      pass(2.34, -19),
      rest(5.08, -29, R),
      pass(2.13, -7),
      pass(2.12, 15),
      rest(4.49, 27, R),
    ],
  ],
  [
    'Nick',
    'Apprentice',
    'carrier',
    'Tom',
    'Robin',
    'quick',
    1,
    [
      rest(-3.69, -8.44, 0),
      pass(-2.2, 1.56),
      deliver(-7, 12.62, L, false),
      pass(-1.49, -4.28),
      pass(-3.79, -11.85),
      deliver(-4.1, -21.5, L, true),
    ],
  ],
  [
    'Grace',
    'Draper',
    'mercer',
    'Anne',
    'Jane',
    'proud',
    0,
    [work(4.38, -11.46, R, 8), hawk(4.21, -12.81, L), meet(4.3, -11.56, L)],
  ],
  [
    'Stephen',
    'Market officer',
    'local',
    'James',
    'Miles',
    'proud',
    1,
    [
      pass(3.2, -16.8),
      rest(3.08, -11.72, R),
      pass(1.87, -7.2),
      meet(-2.73, -2.01, L),
      rest(-2.21, 0.32, R),
      pass(2.41, -5.61),
      rest(2.44, -17.8, L),
    ],
  ],
  [
    'Margery',
    'Apple seller',
    'apple',
    'Bess',
    'Joan',
    'bold',
    0,
    [hawk(4.39, 21.34, L), work(4.56, 20.56, R, 7), meet(4.52, 22.04, L)],
  ],
  [
    'Francis',
    'Writer',
    'books',
    'Kit',
    'James',
    'wry',
    2,
    [
      rest(-1.83, -18.47, L),
      pass(1.92, -14.77),
      pass(1.79, -6.55),
      rest(-1.61, -7.51, 3),
      pass(2.5, -8),
      rest(2.74, -19.72, R),
      pass(2, -35),
      pass(-5, -49),
      pass(-9.25, -63),
      pass(-10, -79),
      rest(-4, -86, L, 7),
      pass(7, -82),
      pass(8.2, -61),
      pass(5, -46),
      pass(0, -34),
    ],
  ],
  [
    'Isabel',
    'Mistress of a household',
    'local',
    'Anne',
    'Anne',
    'proud',
    1,
    [pass(1.6, 20.15), rest(3.34, 22, R), pass(1.77, 9.75), step(5.63, -0.51, R), rest(2.06, 3, L)],
  ],
  [
    'Wat',
    'Carter',
    'local',
    'John',
    'Hugh',
    'bold',
    2,
    [work(-4.01, -22.68, L, 9), pass(-1.5, -14.19), meet(2.63, -12.94, R), rest(-3.91, -19.66, 3)],
  ],
  [
    'Dorcas',
    'Bookseller',
    'local',
    'Agnes',
    'Agnes',
    'wry',
    1,
    [work(-10.6, 3.53, -3.07, 8), rest(-9.83, 3.94, R), meet(-6.87, 6.11, 0.76), step(-6.98, 5.67, R)],
  ],

  [
    'Maud',
    'Laundress',
    'local',
    'Joan',
    'Doll',
    'bold',
    1,
    [meet(-3.9, -45, R, 9), rest(-6.6, -51, L), work(-4.4, -48, R, 9), pass(-5, -41)],
  ],
  [
    'Doll',
    'Laundress',
    'local',
    'Alice',
    'Maud',
    'quick',
    1,
    [meet(-5.2, -44.5, R, 8), rest(-4.3, -36, 0), pass(-2.9, -32), work(-4.4, -44, R, 7)],
  ],
  [
    'Luke',
    'Water bearer',
    'water',
    'Hal',
    'Ralph',
    'merry',
    1,
    [
      work(3.63, -48.19, L, 7, 'work', true),
      pass(5.8, -43),
      pass(4.27, -38.13),
      pass(4.22, -33.07),
      work(6.25, -28, R, 4.5, 'work', false),
      rest(0, -25, L),
      pass(4, -42),
    ],
  ],
  [
    'Ralph',
    'Servant',
    'local',
    'Tom',
    'Luke',
    'quick',
    1,
    [
      rest(0, -33, 0),
      pass(5.3, -47),
      meet(7.8, -56, L),
      pass(8.5, -70),
      pass(0, -73.5),
      pass(-9.6, -73.5),
      rest(-9, -59, R),
      pass(-6, -48),
    ],
  ],
  [
    'Edmund',
    'Stationer’s man',
    'local',
    'Hugh',
    'Judith',
    'bold',
    1,
    [meet(24.9, -92, L, 11), work(25, -96, R, 6), rest(23.8, -91, L)],
  ],
  [
    'Judith',
    'Bookseller',
    'local',
    'Bess',
    'Edmund',
    'wry',
    1,
    [meet(23.3, -93, R, 11), pass(18, -100), hawk(16, -102, 0), pass(22, -100)],
  ],
  [
    'Bet',
    'Maidservant',
    'local',
    'Alice',
    'Doll',
    'quick',
    1,
    [rest(-9.25, -67, R), work(-9.1, -59, R, 8), pass(-8, -51), rest(-5, -47, R), pass(-9.45, -55)],
  ],
  [
    'Gilbert',
    'Poet',
    'books',
    'Kit',
    'Matthew',
    'proud',
    2,
    [meet(0, -101, L, 9), rest(-9, -108, L), pass(-3, -115), rest(5, -108, 0, 8)],
  ],
  [
    'Matthew',
    'Schoolmaster',
    'local',
    'James',
    'Gilbert',
    'wry',
    1,
    [meet(-1.45, -101, R, 8), pass(4, -88), rest(9, -81, 0), rest(4, -101, L)],
  ],
  [
    'Peter',
    'Scholar',
    'books',
    'Kit',
    'Gilbert',
    'merry',
    1,
    [
      rest(9, -81, L, 7),
      pass(-3, -86),
      rest(-12.2, -90, L),
      pass(-1, -90),
      pass(13.2, -98),
      rest(22, -92, R, 8),
    ],
  ],
  [
    'Simon',
    'Porter',
    'carrier',
    'John',
    'Luke',
    'quick',
    1,
    [
      pass(10, -58),
      pass(8.7, -71),
      pass(12, -85),
      deliver(24.2, -93, R, false),
      pass(8, -84),
      pass(8, -57),
      deliver(6, -45, L, true),
    ],
  ],
  [
    'Ursula',
    'Housekeeper',
    'apple',
    'Joan',
    'Peter',
    'merry',
    1,
    [rest(-5, -84, 0), pass(-9, -72), work(-9.5, -62, R, 8), pass(-10, -77), rest(-3, -87, 0, 7)],
  ],

  // Cart, cloth stall and the road to the conduit.
  [
    'Cicely',
    'Linen seller',
    'mercer',
    'Bess',
    'Lionel',
    'bold',
    0,
    [hawk(4.14, -35.79, L, 7), work(4.14, -34.44, R, 6), meet(3.94, -35.11, L, 9), step(4.22, -36.49, R)],
  ],
  [
    'Lionel',
    'Draper’s apprentice',
    'carrier',
    'Tom',
    'Cicely',
    'quick',
    0,
    [
      meet(3.48, -34.71, R, 8),
      deliver(5.07, -33.31, R, false),
      pass(3.25, -23.14),
      deliver(4.15, -14.63, R, true),
      rest(3.66, -15.93, L),
      pass(2.78, -29.66),
    ],
  ],
  [
    'Ellen',
    'Fruit seller',
    'apple',
    'Joan',
    'Doll',
    'merry',
    0,
    [
      hawk(-3.63, -28.17, R, 8),
      work(-3.31, -28.24, L, 7),
      pass(-4.47, -32.35),
      meet(-4.32, -35.64, L, 7),
      rest(-3.71, -31.68, 0),
      work(-3.61, -27.06, L, 6),
    ],
  ],
  // Cross the public passage in both directions.
  [
    'Philip',
    'Serving man',
    'carrier',
    'Hugh',
    'Meg',
    'quick',
    1,
    [
      meet(9.89, -60.94, L, 9),
      pass(9.77, -69.4),
      pass(6.88, -73.5),
      pass(-8.15, -73.5),
      deliver(-12.98, -69.59, L, false),
      pass(-8.84, -73.5),
      pass(6.69, -73.5),
      pass(10.65, -68.8),
      deliver(11.28, -57.14, R, true),
    ],
  ],
  [
    'Meg',
    'Kitchen maid',
    'local',
    'Alice',
    'Philip',
    'wry',
    1,
    [
      meet(8.68, -60.54, R, 7),
      pass(7.62, -53.17),
      pass(6.24, -50.2),
      rest(4.65, -49.47, L, 6),
      pass(6.24, -50.2),
      pass(8.79, -54.79),
      pass(8.02, -69),
      meet(7.52, -72.46, L, 8),
      pass(10.38, -66.83),
    ],
  ],
  // Two book trades share the north side of the yard.
  [
    'Ruth',
    'Bookseller',
    'books',
    'Agnes',
    'Martin',
    'bold',
    1,
    [
      meet(24.39, -103.34, L, 11),
      hawk(24.83, -104.77, L, 8),
      rest(25.79, -100.79, R, 5),
      hawk(24.88, -101.55, L, 6),
    ],
  ],
  [
    'Martin',
    'Bookbinder',
    'carrier',
    'John',
    'Ruth',
    'merry',
    1,
    [
      meet(23.14, -103.78, R, 10),
      pass(22.64, -112.41),
      deliver(25.89, -116.77, R, false),
      pass(23.19, -105.46),
      deliver(24.55, -94.74, R, true),
      step(22.28, -94.67, R),
    ],
  ],
  // The transept and the walk back to the pulpit.
  [
    'Blanche',
    'Widow of a mercer',
    'local',
    'Anne',
    'Tobias',
    'proud',
    1,
    [
      meet(14.31, -151.56, R, 10),
      rest(13.38, -157.56, L, 9),
      pass(14.14, -144.09),
      rest(7.54, -136.03, L, 6),
      pass(14.86, -143.23),
    ],
  ],
  [
    'Tobias',
    'Scrivener',
    'books',
    'James',
    'Blanche',
    'wry',
    1,
    [
      meet(15.67, -151.72, L, 12),
      pass(16.85, -145.88),
      rest(18.24, -139.75, 0, 5),
      pass(17.26, -151.12),
      rest(14.27, -159.65, L, 8),
    ],
  ],
  [
    'Elias',
    'Yard sweeper',
    'sweep',
    'Hal',
    'Tobias',
    'bold',
    1,
    [
      work(-4.56, -112.55, L, 8),
      pass(-4.31, -125),
      work(-2.39, -134.51, 0, 7),
      pass(10.79, -136.58),
      meet(16.07, -141.26, R, 8),
      pass(9.64, -128.93),
      work(2.23, -114.91, 0, 6),
    ],
  ],
  ...visitorRows,
  // The south walk keeps to its own streets (hill.js). Appended last so
  // the faces of everyone above keep their seeds.
  ...hillRows,
]
// Fixed occupational dress and age. Faces and builds vary by seed.
const westDress = {
  ...visitorDress,
  ...hillDress,
  Peter: { hat: 'flat', hatColor: '#214b51', hairStyle: 'curl', hair: '#573322' },
  Ralph: { hat: 'bonnet', hatColor: '#754831', hairStyle: 'wave', hair: '#aa7141' },
  Simon: { age: 39, hat: 'flat', hair: '#573322' },
  Cicely: { outfit: 'waistcoat', age: 35, hat: 'coif', apron: 'linen' },
  Lionel: { outfit: 'jerkin', age: 19, beard: 'clean', hat: 'flat', apron: 'none' },
  Ellen: { outfit: 'kirtle', age: 53, hat: 'hood', apron: 'linen' },
  Philip: { outfit: 'coat', age: 27, hat: 'felt', apron: 'none' },
  Meg: { outfit: 'kirtle', age: 22, hat: 'coif', apron: 'linen' },
  Ruth: { outfit: 'waistcoat', age: 39, hat: 'coif', apron: 'none' },
  Martin: { outfit: 'shirt', age: 31, hat: 'bonnet', apron: 'leather' },
  Blanche: { outfit: 'gown', age: 58, hat: 'hood', apron: 'none' },
  Tobias: { outfit: 'doublet', age: 42, hat: 'flat', apron: 'none' },
  Elias: { outfit: 'jerkin', age: 49, hat: 'felt', apron: 'leather' },
}
const pace = { proud: 1.01, quick: 1.57, merry: 1.24, bold: 1.09, wry: 1.17 }
export function roster(seed, player, wardrobe, memories) {
  const people = [figure(player, 0, 0, 0, 0)]
  people[0].id = 'will'
  for (const [name, title, job, template, friend, humour, until, stops] of neighbours) {
    const i = people.length,
      base = roll.find((x) => x.name === template)
    let d = clone(wardrobe?.find((x) => x.slot === base.slot) || base)
    if (name !== template) {
      const key = seed * 117 + i * 9829
      const cut =
        westDress[name]?.outfit ??
        {
          Robin: 'jerkin',
          Dick: 'doublet',
          Giles: 'coat',
          Stephen: 'coat',
          Nan: 'kirtle',
          Hodge: 'shirt',
          Wat: 'jerkin',
          Rose: 'waistcoat',
          Jane: 'kirtle',
          Dorcas: 'waistcoat',
          Maud: 'waistcoat',
          Doll: 'kirtle',
          Luke: 'shirt',
          Ralph: 'jerkin',
          Edmund: 'doublet',
          Judith: 'waistcoat',
          Bet: 'kirtle',
          Gilbert: 'doublet',
          Matthew: 'coat',
          Peter: 'jerkin',
          Ursula: 'kirtle',
          Miles: 'doublet',
          Nick: 'jerkin',
        }[name]
      d = redraw(d, 'all', key, cut)
      if (['Robin', 'Nick', 'Giles', 'Rose', 'Jane', 'Doll', 'Bet', 'Peter', 'Ralph'].includes(name)) {
        d.age = 18 + (i % 6)
        d.beard = 'clean'
      }
      if (['Miles', 'Stephen', 'Wat', 'Dorcas', 'Hodge', 'Matthew', 'Maud', 'Ursula'].includes(name))
        d.age = 41 + (i % 14)
      if (['Rose', 'Jane', 'Nan', 'Dorcas', 'Maud', 'Ursula', 'Bet', 'Doll', 'Judith'].includes(name))
        d.hat = 'coif'
      if (name === 'Hodge' || name === 'Miles') d.apron = 'leather'
      if (name === 'Stephen') {
        d.hat = 'flat'
        d.hatColor = '#342920'
      }
      if (name === 'Robin') {
        d.hat = 'bonnet'
        d.hatColor = '#b53727'
      }
      if (name === 'Dick') {
        d.hat = 'flat'
        d.hatColor = '#38472c'
      }
      if (name === 'Giles') {
        d.hat = 'felt'
        d.hatColor = '#bc8d33'
      }
      if (westDress[name]) Object.assign(d, westDress[name])
      if (d.age < 40 && ['#877867', '#d2c7ae'].includes(d.hair))
        d.hair = ['#573322', '#aa7141', '#34201a', '#843f27'][i % 4]
      if (d.age < 30 && d.hairStyle === 'recede') d.hairStyle = 'wave'
      d.name = name
    }
    const resident = citizens.get(name)
    if (name !== template || !wardrobe?.some((x) => x.slot === base.slot)) d.skin = resident.skin
    // Only these pedestrians use the camera-dependent street meshes.
    // Household costumes add their own fittings after the rig is made.
    d.streetDetail = true
    const start = stops[0]
    const s = figure(d, i, start.x, start.z, start.a)
    const memory = (memories[name] ??= { visits: 0, favour: 0, wrong: 0, shared: false, news: false })
    Object.assign(s, {
      name,
      id: resident.id,
      resident,
      title,
      job,
      humour,
      friend,
      until,
      stops,
      stop: 0,
      pace: pace[humour],
      memory,
      since: 0,
      action: 'idle',
      loaded: name !== 'Hal' && job !== 'water',
      carry: job === 'books',
      cool: 0,
      spoken: -1,
      greet: 0,
      dx: 0,
      dz: 0,
    })
    people.push(s)
  }
  return people
}
export function workday(sim, s, rng) {
  const { clock: t } = sim
  const place = s.stops[s.stop]
  // On the hill a stop where Will stands is reached from beside him, so no
  // one walks into him to get there. The market keeps its own rule.
  const will = sim.people[0]
  const near = (q) => (s.zone && distanceTo(will, q) < s.r + will.r + 0.1 ? s.r + will.r + 0.45 : 0)
  const there = distanceTo(s, place) < (near(place) || 0.31)
  if (s.arrived === undefined && there) {
    s.arrived = t
    s.untilStop = t + place.seconds * (0.81 + rng() * 0.45)
  }
  if (s.arrived !== undefined && t >= s.untilStop) {
    if (place.load !== undefined) s.loaded = place.load
    s.stop = (s.stop + 1) % s.stops.length
    s.arrived = undefined
  }
  const goal = s.stops[s.stop]
  const beside = near(goal),
    still = distanceTo(s, goal) < (beside || 0.32)
  const talking = still && goal.action === 'talk'
  const friend = sim.byName[s.friend]
  const facing =
    talking && !friend.away && distanceTo(s, friend) < 3
      ? friend
      : point(s.x + Math.sin(goal.a) * 2, s.z + Math.cos(goal.a) * 2)
  return {
    goal: beside && still ? point(s.x, s.z) : goal,
    facing,
    pace: s.pace,
    action: still ? (talking && facing !== friend ? 'idle' : goal.action) : 'walk',
  }
}
