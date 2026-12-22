// Game stock, prices, copy and effects are inventions. Book names describe
// imagined copies. A memory is Will's own idea, never a quotation or remedy.
export const skills = {
  latin: { name: 'Latin' },
  greek: { name: 'Greek' },
  italian: { name: 'Italian', person: 'marco' },
  spanish: { name: 'Spanish', person: 'ines' },
  french: { name: 'French', person: 'colette' },
  fencing: { name: 'Fencing' },
  wooing: { name: 'Wooing' },
  etiquette: { name: 'Courtly etiquette' },
}
export const slots = { head: 'Head', body: 'Doublet', legs: 'Hose' }
export const basics = { body: 'doublet', legs: 'hose' }

function thought(title, text, tags, rarity = 'common') {
  return { title, text, tags: tags.split(' '), rarity }
}

function book(name, price, description, memory, skill, further = []) {
  const chapters = [memory, ...further]
  const lessons = chapters.length
  return {
    name,
    kind: 'book',
    price,
    stock: 1,
    description,
    action: skill ? 'Study' : 'Read',
    benefit: skill
      ? skills[skill].name + ' +1' + (lessons > 1 ? ' per lesson · ' + lessons + ' lessons' : '')
      : memory.rarity === 'rare'
        ? 'Rare Inspiration'
        : 'New Inspiration',
    memory,
    skill,
    lessons,
    chapters,
  }
}

function provision(kind, name, price, stock, description, energy, intoxication = 0, memory) {
  const signed = (n) => (n > 0 ? '+' + n : '−' + Math.abs(n))
  const benefit = [
    energy ? 'Energy ' + signed(energy) : '',
    intoxication ? 'Intoxication ' + signed(intoxication) : '',
    memory && !energy && !intoxication ? 'New Inspiration' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  return {
    name,
    kind,
    price,
    stock,
    description,
    energy,
    intoxication,
    memory,
    action: { food: 'Eat', drink: 'Drink', medicine: memory && !intoxication && !energy ? 'Examine' : 'Use' }[
      kind
    ],
    benefit,
  }
}
const food = (...args) => provision('food', ...args)
const medicine = (...args) => provision('medicine', ...args)
const garment = (name, slot, price, wear, description) => ({
  name,
  kind: 'clothing',
  price,
  stock: 1,
  slot,
  wear,
  description,
  action: 'Wear',
  benefit: slots[slot],
})

export const goods = {
  italian: book(
    'Italian dialogues',
    6,
    'Parallel columns of bargains struck in English and Italian.',
    thought(
      'The wrong bargain',
      'The interpreter takes a pound from each man to keep the other honest.',
      'italian merchant money comedy',
    ),
    'italian',
  ),
  spanish: book(
    'Spanish letters',
    6,
    'Model letters to creditors, lovers and the King of Spain.',
    thought(
      'A letter to the King',
      'A suitor sends the king a declaration of love and petitions his mistress for a pardon.',
      'spanish letter court comedy',
    ),
    'spanish',
  ),
  french: book(
    'French at table',
    6,
    'Polite questions for a traveller at supper.',
    thought(
      'A place at supper',
      'Two diners quarrel over the salt. Neither knows that the hostess has sold it.',
      'french court secret comedy',
    ),
    'french',
  ),
  latin: book(
    'Latin grammar',
    5,
    'All the verbs of love are blotted out.',
    thought(
      'The missing verbs',
      'The schoolmaster forbids the verb to love. His pupils decline obedience.',
      'school love wit comedy',
    ),
    'latin',
    [
      thought(
        'A question of number',
        'A miser uses the royal plural when he owes and the singular when he lends.',
        'money court wit comedy',
      ),
      thought(
        'The future tense',
        'The lovers can say I was and I am. The bell rings before they reach I shall be.',
        'lover school marriage tragedy',
      ),
    ],
  ),
  greek: book(
    'Greek primer',
    8,
    'A schoolboy has drawn a tiny ship beneath every omega.',
    thought(
      'The last letter',
      'A captain has room for one more soul. He takes the poet who knows the way home.',
      'ship poet voyage',
    ),
    'greek',
    [
      thought(
        'The tutor’s revenge',
        'A boy writes his tutor’s name in the margin beside every monster.',
        'school monster revenge comedy',
      ),
      thought(
        'The oracle at supper',
        'A cook slips a prophecy into a pie and follows it round the table.',
        'court prophecy disguise comedy',
      ),
    ],
  ),
  fencing: book(
    'The scholar’s rapier',
    7,
    'Three fencing lessons illustrated with very small gentlemen.',
    thought(
      'A challenge declined',
      'A fencer punctures his adversary’s hat and courteously salutes the hole.',
      'sword duel gesture comedy',
    ),
    'fencing',
    [
      thought(
        'The fencing master',
        'The master sells both pupils the same secret. They stand all afternoon waiting for the other to begin.',
        'sword duel secret comedy',
      ),
      thought(
        'An inch of honour',
        'The seconds quarrel over the length of the blades. By dawn the principals have gone fishing together.',
        'duel honour friendship comedy',
      ),
    ],
  ),
  wooing: book(
    'Letters for lovers',
    6,
    'The closing line of every letter is left blank.',
    thought(
      'A borrowed hand',
      'A widow recognises the hand of the clerk who writes for all three suitors.',
      'lover letter marriage comedy',
    ),
    'wooing',
    [
      thought(
        'A ring returned',
        'He sends the ring back sewn inside a glove. The glove comes back holding his hand.',
        'lover ring gesture marriage',
      ),
      thought(
        'The borrowed garden',
        'The gardener hires out the same bower to both lovers for their secret meeting.',
        'lover money secret pastoral',
      ),
    ],
  ),
  etiquette: book(
    'The page at court',
    7,
    'A silver clasp. Inside, three lessons in making a good bow.',
    thought(
      'The fourth bow',
      'The prince bows to his own reflection. The court scrambles to follow.',
      'court prince disguise gesture',
    ),
    'etiquette',
    [
      thought(
        'After you',
        'Two men of equal rank spend the entire banquet inviting each other through the door.',
        'court banquet gesture comedy',
      ),
      thought(
        'The royal train',
        'A page kneels on the royal train. The king sits down again and dismisses the council.',
        'court king gesture comedy',
      ),
    ],
  ),
  ballad: book(
    'A ballad of two wives',
    2,
    'The last verse has been torn off. The heading reads “To the tune of Greensleeves”.',
    thought(
      'Two wives at the grave',
      'One brings a wreath, the other a bill. Both have the same receipt.',
      'debt marriage disguise comedy',
    ),
  ),
  storms: book(
    'A terrible shipwreck',
    3,
    'A woodcut shows a broken mast with a hen still perched on it.',
    thought(
      'In the crow’s nest',
      'A sailor mistakes a hen for a dove and swears that the flood has ended.',
      'ship animal comedy storm',
    ),
  ),
  ghosts: book(
    'The midnight watch',
    9,
    'A ghost story with the names of the living scratched out.',
    thought(
      'The third watch',
      'Each watchman sees the ghost of the man who is to relieve him.',
      'secret ghost revenge tragedy',
      'rare',
    ),
  ),
  petrarch: book(
    'Petrarch’s poems',
    0,
    'A volume from Marco, creased at the first poem.',
    thought(
      'The scattered song',
      'A lover gathers the scattered leaves of a song. Someone has altered the last line.',
      'italian lover poem letter',
    ),
  ),
  rosewater: medicine('Rose water', 3, 3, 'A little bottle sealed in pink wax.', 5, -12),
  rosemary: medicine(
    'Rosemary',
    2,
    1,
    'A sprig tucked into a folded marriage licence.',
    0,
    0,
    thought(
      'A sprig of rosemary',
      'The bride wears her rosemary to the church. The groom has sent his to the funeral.',
      'flowers marriage secret',
    ),
  ),
  lavender: medicine('Lavender', 2, 4, 'A linen bag tied with a blue thread.', 0, -16),
  lozenge: medicine('Honey lozenges', 2, 5, 'A sweet the players buy before a long speech.', 14),
  clove: medicine('Candied cloves', 3, 3, 'A paper twist of sticky black stars.', 18),
  poppy: medicine('Poppy cordial', 4, 3, 'A crimson glass with a sleeping hare on the label.', 0, 16),
  tobacco: medicine('Tobacco', 5, 3, 'A sailor has tied the leaf into a little rope.', 0, 20),
  opium: medicine('Opium', 9, 1, 'A dark packet kept behind the scales.', -8, 35),
  henbane: medicine('Henbane', 7, 1, 'A painted skull on a leaden box.', -14, 45),
  apple: food('Russet apple', 1, 8, 'A little rough at the stalk.', 8),
  pear: food('Warden pear', 2, 6, 'Heavy enough to tip the scales.', 13),
  quince: food(
    'Quince',
    3,
    4,
    'Golden fruit wrapped in a scrap of verse.',
    18,
    0,
    thought(
      'An orchard for a dowry',
      'The heir proposes to every maid with a tree in her garden.',
      'garden marriage inheritance pastoral',
    ),
  ),
  figs: food('Dried figs', 3, 5, 'Three fat figs strung on a thread.', 20),
  orange: food('Sour orange', 4, 3, 'A bitter mouthful after a long voyage.', 12, -12),
  loaf: food('Brown loaf', 1, 8, 'The crust still crackles.', 10),
  cake: food('Currant cake', 2, 5, 'One penny for the cake and another for the currants.', 16),
  pie: food('Hot pie', 3, 4, 'The baker will not vouch for the bird.', 24),
  ale: provision('drink', 'Small ale', 1, 6, 'A cup beside the bread basket.', 4, 8),
  doublet: garment('Will’s doublet', 'body', 0, '', 'The elbow forever inked.'),
  green: garment('Kendal green', 'body', 10, '#286453', 'A green doublet fit for a forester.'),
  velvet: garment('Claret velvet', 'body', 16, '#8e3045', 'A doublet the colour of spilled wine.'),
  cap: garment('Flat cap', 'head', 4, '#482e36', 'Soft wool, a little worn.'),
  bonnet: garment('Blue bonnet', 'head', 6, '#265577', 'A blue cap in the latest cut.'),
  hose: garment('Will’s hose', 'legs', 0, '', 'The mending just shows.'),
  tawny: garment('Tawny hose', 'legs', 6, '#995632', 'Dyed a warm chestnut.'),
}

// A commission can ask for an item from another stall. All can be repeated
// the next day. Free work is available even with an empty purse.
// The printed edition a study book stands for, where the catalogue in
// src/things/booklist.js has one that fits. The other books are inventions.
const editions = {
  italian: 'florio-second-fruits-1591',
  latin: 'lily-grammar-1585',
  etiquette: 'hoby-courtier-1588',
}
goods.ballad.tune = 'greensleeves'
goods.ballad.benefit = 'Learn Greensleeves · New Inspiration'
for (const [key, id] of Object.entries(editions)) goods[key].edition = 'book:' + id

export const shops = {
  bookseller: {
    name: 'Bookseller',
    stock: [
      'italian',
      'spanish',
      'french',
      'latin',
      'greek',
      'fencing',
      'wooing',
      'etiquette',
      'ballad',
      'storms',
      'ghosts',
    ],
    job: 'Copy a letter',
    skill: 'latin',
    pay: 6,
    minutes: 30,
  },
  apothecary: {
    name: 'Apothecary',
    stock: ['rosewater', 'rosemary', 'lavender', 'lozenge', 'clove', 'poppy', 'tobacco', 'opium', 'henbane'],
    job: 'Bring a pear',
    skill: 'greek',
    needs: 'pear',
    from: 'grocer',
    pay: 7,
    minutes: 5,
  },
  grocer: {
    name: 'Grocer',
    stock: ['apple', 'pear', 'quince', 'figs', 'orange'],
    job: 'Bring a loaf',
    needs: 'loaf',
    from: 'vendor',
    pay: 5,
    minutes: 5,
  },
  vendor: {
    name: 'Bread seller',
    stock: ['loaf', 'cake', 'pie', 'ale'],
    job: 'Call the wares',
    skill: 'wooing',
    pay: 3,
    minutes: 15,
  },
  clothier: {
    name: 'Clothier',
    stock: ['green', 'velvet', 'cap', 'bonnet', 'tawny'],
    job: 'Attend a fitting',
    skill: 'etiquette',
    pay: 4,
    minutes: 20,
  },
}
