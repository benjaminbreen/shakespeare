// Invented households. Skin, age and stature belong to the individual.
// Place of origin describes a journey, not a rule for drawing a face.
import { colors } from '../people.js'
import { visitorHomes } from '../writing/life/world-roster.js'
import { hillHomes } from './hill.js'

const homes = [
  [
    'pipes',
    'Poultry',
    [
      ['Ned', 'Rents a bed over a cookshop', 'Kent', 2],
      ['Rose', 'Ned’s sister', 'Kent', 1],
      ['Bess', 'Keeps the cookshop', 'Middlesex', 1],
      ['Nan', 'Bess’s niece', 'Hertford', 0],
    ],
  ],
  [
    'ink',
    'Paternoster Row',
    [
      ['James', 'Takes in copyists', 'London', 1],
      ['Francis', 'Copies for James', 'Lincoln', 2],
      ['Kit', 'Boards with James', 'Oxford', 0],
      ['Hugh', 'Carries James’s writs', 'Norwich', 3],
    ],
  ],
  [
    'cup',
    'Goldsmiths’ Row',
    [
      ['Miles', 'Master of the shop', 'London', 2],
      ['Dick', 'Works for Miles', 'Colchester', 1],
      ['Robin', 'Bound to Miles', 'Coventry', 0],
      ['Nick', 'Bound to Miles', 'Salisbury', 2],
    ],
  ],
  [
    'silk',
    'Cheap, north side',
    [
      ['Anne', 'Keeps the mercery', 'London', 2],
      ['Tom', 'Bound to Anne', 'Bristol', 1],
      ['Grace', 'Rents Anne’s upper room', 'Antwerp', 1, 'Dutch and English'],
    ],
  ],
  [
    'press',
    'Cheap, south side',
    [
      ['Dorcas', 'Keeps the bookshop', 'Cambridge', 1],
      ['Agnes', 'Binds books for Dorcas', 'Southwark', 5],
    ],
  ],
  [
    'gate',
    'Foster Lane',
    [
      ['Isabel', 'Mistress of the house', 'London', 0],
      ['Giles', 'In Isabel’s service', 'Essex', 2],
      ['Stephen', 'Isabel’s brother', 'London', 2],
    ],
  ],
  [
    'garden',
    'The Shambles',
    [
      ['Joan', 'Shares a garden with Margery', 'Barnet', 2],
      ['Margery', 'Joan’s cousin', 'Barnet', 1],
      ['Wat', 'Carts produce for Joan', 'Enfield', 3],
    ],
  ],
  [
    'linen',
    'Milk Street',
    [
      ['Alice', 'Sells linen with Jane', 'Rouen', 1, 'French and English'],
      ['Jane', 'Alice’s sister', 'Rouen', 0, 'French and English'],
    ],
  ],
  [
    'tun',
    'Bread Street',
    [
      ['John', 'Rents a room with Hal', 'Wapping', 3],
      ['Hal', 'Works with John', 'Southwark', 3],
      ['Hodge', 'Lodges in the loft', 'York', 1],
    ],
  ],
  [
    'pump',
    'Foster Lane, near the conduit',
    [
      ['Maud', 'Runs a washhouse', 'London', 2],
      ['Doll', 'Maud’s daughter', 'London', 0],
      ['Luke', 'Carries for Maud', 'Ipswich', 3],
      ['Ralph', 'Lodges with Maud', 'Wiltshire', 1],
    ],
  ],
  [
    'quires',
    'Paul’s Churchyard',
    [
      ['Edmund', 'Sells unbound sheets', 'Canterbury', 1],
      ['Judith', 'Edmund’s sister', 'Canterbury', 2],
      ['Bet', 'In Judith’s service', 'Lambeth', 1],
      ['Gilbert', 'Rents the garret', 'York', 0],
    ],
  ],
  [
    'school',
    'Old Change',
    [
      ['Matthew', 'Reads Latin for a living', 'Norwich', 2, 'English and Latin'],
      ['Peter', 'Boards with Matthew', 'Bath', 1],
      ['Simon', 'Delivers parcels', 'Bruges', 2, 'Dutch and English'],
      ['Ursula', 'Keeps the house', 'St Albans', 1],
    ],
  ],

  [
    'bolt',
    'Foster Lane',
    [
      ['Cicely', 'Keeps a linen stall', 'London', 1],
      ['Lionel', 'Cicely’s nephew', 'Reading', 2],
      ['Ellen', 'Rents the room above the shop', 'Hertford', 2],
    ],
  ],
  [
    'kitchen',
    'North of St Michael le Querne',
    [
      ['Philip', 'Carries messages for the household', 'Essex', 1],
      ['Meg', 'Philip’s sister', 'Essex', 0],
    ],
  ],
  [
    'binding',
    'North side of Paul’s Churchyard',
    [
      ['Ruth', 'Keeps the bookshop', 'London', 1],
      ['Martin', 'Binds books for Ruth', 'Norwich', 3],
    ],
  ],
  [
    'seal',
    'Paternoster Row',
    [
      ['Blanche', 'Mistress of the household', 'London', 2],
      ['Tobias', 'Writes letters for Blanche', 'York', 1],
      ['Elias', 'Lodges with Tobias', 'Southwark', 2],
    ],
  ],
  ...visitorHomes,
  // The south walk, down to Paul’s Wharf (hill.js).
  ...hillHomes,
]
export const households = new Map()
export const citizens = new Map()
for (const [key, address, rows] of homes) {
  const home = { id: 'house.' + key, address, members: [] }
  households.set(home.id, home)
  for (const [name, relation, origin, tone, languages = 'English'] of rows) {
    const id = 'citizen.' + name.toLowerCase()
    if (citizens.has(name)) throw Error('Duplicate citizen ' + name)
    home.members.push(id)
    citizens.set(name, { id, home, relation, origin, languages, skin: colors.skin[tone] })
  }
}
export function label(s) {
  const { relation, home, origin, languages } = s.resident
  return [relation, home.address, 'From ' + origin, languages === 'English' ? '' : languages]
    .filter(Boolean)
    .join(' · ')
}
