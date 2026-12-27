// All meetings and lines are invented, including the meetings with Kyd and Burbage.
// Each language line has an original, two readings with gaps and a free translation.
export const people = [
  {
    id: 'colette',
    name: 'Colette',
    label: 'French',
    lang: 'fr',
    language: 'french',
    trade: 'Silk worker, 31',
    place: 'Spitalfields',
    date: 'She takes your hand. “At dusk, then. Leave your fine speeches at home.”',
    lines: [
      [
        'The red thread',
        'Un fil rouge suffit pour perdre un homme.',
        'A red thread … a man.',
        'A red thread is enough … a man.',
        'A red thread is enough to undo a man.',
      ],
      [
        'A torn sleeve',
        'Je connais sa manche, car c’est moi qui l’ai déchirée.',
        '… his sleeve …',
        'I know his sleeve … I was the one …',
        'I know his sleeve. ’Twas I who tore it.',
      ],
      [
        'The widow’s account',
        'Sa veuve me paie pour la recoudre.',
        'His widow …',
        'His widow pays me …',
        'His widow pays me to sew it up again.',
      ],
      [
        'The question',
        'Pourquoi veut-elle la même couleur ?',
        'Why …',
        'Why does she want the same …',
        'Why would she have the very same colour?',
      ],
    ],
  },
  {
    id: 'marco',
    name: 'Marco',
    label: 'Italian',
    lang: 'it',
    language: 'italian',
    trade: 'Merchant, 34',
    place: 'The Royal Exchange',
    date: 'He slips a verse into your hand. “Two stools by the fire, and the evening ours.”',
    lines: [
      [
        'Upon the water',
        'Ho perduto due navi e una lettera.',
        '… two ships …',
        'I lost two ships and a …',
        'I lost two ships and a letter.',
      ],
      [
        'The dearer loss',
        'Delle navi non mi curo.',
        'The ships …',
        'For the ships I care …',
        'For the ships I care not a straw.',
      ],
      [
        'The missing verse',
        'Nella lettera era il solo verso che fosse mio.',
        'In the letter …',
        'In the letter was the only verse …',
        'In the letter was the only verse I ever made.',
      ],
      [
        'A second copy',
        'Chi lo canta dunque sotto la mia finestra?',
        'Who …',
        'Who sings it beneath …',
        'Then who sings it beneath my window?',
      ],
    ],
  },
  {
    id: 'ines',
    name: 'Inés',
    label: 'Spanish',
    lang: 'es',
    language: 'spanish',
    trade: 'Translator, 42',
    place: 'Paul’s Churchyard',
    lines: [
      [
        'The seal',
        'La carta lleva el sello del rey.',
        'The letter …',
        'The letter bears the seal …',
        'The letter bears the king’s seal.',
      ],
      [
        'The other hand',
        'La letra es de mi madre.',
        '… my mother …',
        'The hand is my …',
        'The hand is my mother’s.',
      ],
      [
        'Pardon',
        'Decidme, ¿cuál de los dos puede perdonarme?',
        'Tell me …',
        'Tell me, which of the two …',
        'Tell me, which of the two can pardon me?',
      ],
      [
        'The sentence',
        'El rey me ha perdonado ya.',
        'The king …',
        'The king has already …',
        'The king has pardoned me already.',
      ],
    ],
  },
  {
    id: 'kyd',
    name: 'Thomas Kyd',
    label: 'Revenge',
    trade: 'Dramatist',
    place: 'A room off the Strand',
    lines: [
      ['The empty stool', 'Leave a stool for the dead man. Let no one sit there.'],
      ['A guilty guest', 'Now bring the murderer to supper. Give him that stool.'],
      ['A second serving', 'Bid the boy serve two portions. See how our guest takes it.'],
      ['No ghost', 'You need no ghost. The empty stool will fright him enough.'],
    ],
  },
  {
    id: 'burbage',
    name: 'Richard Burbage',
    label: 'Company',
    trade: 'Player',
    place: 'Shoreditch',
    lines: [
      ['The penny', 'Give me a penny to turn between my fingers.'],
      ['The prince', 'Now tell me I am made a prince.'],
      ['A small fortune', 'If I keep the penny, they will say that I am a miser.'],
      ['The heir', 'There. I give it to the boy who brought the crown.'],
    ],
  },
  {
    id: 'joan',
    name: 'Joan',
    label: 'Hemp',
    trade: 'Rope seller, 38',
    place: 'Billingsgate',
    lines: [
      ['Measure', 'A fathom is as long as a man’s two arms stretched out.'],
      ['The knot', 'My father taught me a knot that tells who tied it.'],
      ['The bundle', 'This parcel came to me bound with his knot. He died in May.'],
      ['An apprentice', 'Ay, there was one lad that knew his trick.'],
    ],
  },
]

const petrarch = {
  title: 'The Merchant’s Laurel',
  genre: 'Comedy',
  theme: 'Who owns a love poem once it has been sent?',
  setting: 'A riverside customs house, on the first day of spring',
  conflict:
    'A merchant offers gold for a lost love letter. The woman who finds it will sell him the paper but means to keep the poem.',
  character: 'The customs widow',
  motive: 'To hear a man say plainly what he has so prettily written.',
  dialogue: 'I bought thy ships for timber. What price wilt thou put upon a sigh?',
  direction: 'She weighs the letter against a laurel leaf.',
  scene:
    'Enter a merchant to ransom his letter. The widow holds it to the light and auctions the lines one by one.',
  act1: 'A merchant ships his sonnet to an unnamed lady. A gale scatters his cargo.',
  act2: 'A widow dries the letter above her hearth. Three suitors swear the verse is theirs.',
  act3: 'She sells each suitor a stanza and keeps the last two lines.',
  act4: 'The merchant gives her his last coin for the blank side of the paper. He writes her name upon it.',
  act5: 'The widow reads the last two lines in public. She takes the merchant by the arm, and the three rivals demand their money back.',
}

// All routes enter the same visit record. Nothing here depends on a menu or a camera.
export const gifts = {
  marco: {
    id: 'petrarch',
    title: 'Petrarch · ' + petrarch.title,
    packet: petrarch,
    required: 3,
    choice: 'Accept the Petrarch volume',
    offer: 'He opens a small book of Italian verse. A laurel leaf marks the place.',
    received: 'The Merchant’s Laurel is in your book.',
    source: 'An invented plot inspired by Petrarch’s love poetry, told by Marco.',
    tags: ['Petrarch', 'Italian', 'Comedy'],
  },
}
export const secretLines = { joan: 2, burbage: 3 }
export const introductions = {
  kyd: 'A man can put a ghost on stage with an empty stool.',
  burbage: 'A penny in a prince’s hand. A player tests a part with the smallest of props.',
}
export const exchanges = {
  marco: [
    {
      scene: 'He folds a scrap into a boat, then opens it to show the writing.',
      secret: 'You caught the word lettera. He asked Matteo for the letter.',
      replies: [
        ['You seek a ship for hire?', 'He flattens the boat. His ships are lost.'],
        ['Two ships gone, and you mourn the letter?'],
        ['A bill of lading, then.', 'He touches his heart. No merchant’s bill would fetch that sigh.'],
      ],
    },
    {
      scene: 'He flicks both ships away with a turn of the wrist.',
      replies: [
        ['Then tell me what the letter held.'],
        ['I know a man will warrant ships.', 'He pushes your purse away. He cares nothing for the ships.'],
      ],
    },
    {
      scene: 'He taps out five beats on the counter.',
      replies: [
        ['Five crowns? And you call that a loss?', 'The beats fall like the feet of a verse.'],
        ['Was it a line of your own making?'],
      ],
    },
  ],
  colette: [
    {
      scene: 'She plucks a red thread from a fine black sleeve.',
      secret: 'You saw her tuck the thread away as carefully as a witness keeps a letter.',
      replies: [
        ['A man hanged by a single thread?'],
        [
          'The gentleman would have a new coat?',
          'She shakes her head. That thread could undo the man who wore it.',
        ],
      ],
    },
    {
      scene: 'She fits the torn edge to a shred of black silk.',
      replies: [
        ['Is it your husband’s?', 'She points at the tear, then at herself.'],
        ['Did you tear it yourself?'],
      ],
    },
    {
      scene: 'She holds out a penny wrapped in mourning black.',
      replies: [
        ['His widow pays you to mend the sleeve?'],
        ['Have you found a buyer?', 'No sale. The dead man’s wife pays for the work.'],
      ],
    },
  ],
  ines: [
    {
      scene: 'She traces a crown on a great seal of wax.',
      secret: 'You have seen that seal on a royal proclamation.',
      replies: [['The bishop’s seal?', 'She points to the crown.'], ['The king has written to you?']],
    },
    {
      scene: 'She lifts a little portrait of a grey-haired woman.',
      replies: [
        ['And yet the hand is your mother’s?'],
        ['Her Majesty?', 'She turns the portrait over. A lock of her own hair lies there.'],
      ],
    },
    {
      scene: 'She weighs the letter in one hand and the portrait in the other.',
      replies: [
        ['The dearer of them goes to the broker.', 'She crosses herself. She asks about pardon.'],
        ['A king may pardon. A mother may not.'],
      ],
    },
  ],
}
