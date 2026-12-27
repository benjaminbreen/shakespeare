// Both walks can be played in either order. The daybook, the packing
// exercise and the tavern share a few observations, saved with this City.
import { deskNoise, streetSound } from '../sound.js'
import { broad } from '../game/prompt.js'

const printed =
  'From a trick in The Third and Last Part of Conny-Catching (1592). The speakers and the setting are invented.'
const ledger = 'Richard Stonley, 12 June 1593. The purchase is recorded, the shop and its ledger imagined.'
const lost = 'lost'

export function counter({ s, q, book, game, x, z, at, show, talk, offer, keep }) {
  function daybook() {
    show(
      'One brace, two books',
      'A line joins your poem to a survey of France. A single <i>xij d</i> serves them both. How much did the reader pay for your verse?',
      [-2.48, 1.51, -1.049],
      [-2.49, 1.013, -0.69],
      [
        ['All twelve pence', () => account(false)],
        ['There is no telling', () => account(true)],
      ],
    )
  }
  function account(right) {
    show(
      right ? 'A shilling between them' : 'Follow the brace',
      right
        ? 'The bookseller has given you a very neat way to keep a secret.'
        : 'That would leave France for nothing.',
      [-2.48, 1.51, -1.049],
      [-2.49, 1.013, -0.69],
      [
        [
          'Keep the price in my book',
          () => {
            keep(
              'price',
              'The price of France',
              'A shilling for France and Venus together. What is either worth alone?',
              'The daybook',
              ledger,
            )
            game.close()
          },
        ],
      ],
      null,
      {
        note: 'Richard Stonley recorded the pair for twelve pence on 12 June 1593. He gives neither the shop nor the separate prices. This daybook is imagined.',
      },
    )
  }
  function clerk() {
    talk(
      'clerk',
      'I have sold your book twice this morning. One man asked for Venus, and the other for the little book that hath no author. I made him turn a leaf.',
      [-1.206, 1.579, -2.964],
      [
        ['What had you for it?', daybook],
        ['Who owns the copy?', imprint],
        [
          'Who is at work behind the screen?',
          () =>
            talk(
              'clerk',
              'Judith Bell. Go about by the right end of my counter. If you mar one of her sheets, she will set you to folding till supper.',
              [-1.206, 1.579, -2.964],
            ),
        ],
        ['Read the dedication', dedication],
      ],
    )
  }
  function imprint() {
    show(
      'Whose book is it?',
      'Your name to the dedication, Master Field’s beneath the anchor, and our dog at the foot of the page. If a man would have a hundred more of them, which of you three may print them?',
      [0, 1.319, -2.808],
      [0, 1.158, -3.019],
      [
        ['Richard Field', () => register(true)],
        ['Harrison, the bookseller', () => register(false)],
        ['The poet', () => register(false)],
      ],
      'clerk',
    )
  }
  function register(right) {
    show(
      right ? 'Field holds the copy' : 'Look beneath the anchor',
      'Richard Field, a Stratford man like you, entered the poem in the Stationers’ Register this April, so the right to print it is his. Harrison only sells it here. He will buy the right himself next year.<br><br><a href="https://shakespearedocumented.folger.edu/node/109" target="_blank" rel="noopener noreferrer">See the register ↗</a>',
      [0, 1.319, -2.808],
      [0, 1.158, -3.019],
      [
        ['Speak to Edmund', clerk],
        ['Read the dedication', dedication],
      ],
    )
  }
  function dedication() {
    s.focus = q
    s.city.dedication(imprint)
  }
  const eye = [-0.87, 1.91, -6.35],
    aim = [-0.87, 1.11, -6.62]
  function sheet(missed = false) {
    show(
      'A loose sheet',
      (missed ? 'That page will be on the other side. Look along the foot of the sheet.<br><br>' : '') +
        'Judith taps the first page. “Which page lies beside it here, before I fold it?”',
      eye,
      aim,
      [
        ['The second', () => sheet(true)],
        ['The eighth', fold],
        ['The seventh', () => sheet(true)],
      ],
    )
  }
  function fold() {
    show(
      'Four leaves',
      'Now the first page and the last make one cover. I could sell you the whole argument of the book, and leave the middle of it here on the bench.',
      eye,
      aim,
      [
        ['Read the green pamphlet', pamphlet],
        ['Unfold it again', () => sheet()],
      ],
      'packer',
      { fold: true },
    )
  }
  function pamphlet() {
    deskNoise('page')
    book.read = true
    game.remember()
    show(
      'Conny-catching',
      'A stranger offers a musician work. At a tavern he finds fault with the wine and carries a cup to the bar for sugar. He leaves his cloak. The musician pays for a missing cup.',
      [0.235, 1.31, -6.363],
      [0.224, 0.997, -6.506],
      [['Ask Judith about the musician', packer]],
      null,
      { note: 'From a London pamphlet of 1592. It names no tavern.' },
    )
  }
  function packer() {
    const line =
      book.result === lost
        ? 'Ned is come home with a cloak. You may read a letter through it. He hath paid enough for it to have bought a good one.'
        : book.result
          ? 'Ned saith he oweth you a supper. Bid him play to you instead. You shall have the better bargain.'
          : 'My brother Ned hath a place at last. A gentleman heard him play, and hath him to the Paul’s Head to agree upon his wages. Why look you upon me so?'
    talk(
      'packer',
      line,
      [-0.487, 1.55, -5.595],
      [
        ...(!book.result
          ? [
              [
                'Where is the Paul’s Head?',
                () =>
                  talk(
                    'packer',
                    'On the south side of Paul’s, by the Chain. Take the arch beyond the bar. They keep the little room for gentlemen.',
                    [-0.487, 1.55, -5.595],
                  ),
              ],
            ]
          : []),
        ['Try a sheet at the bench', () => sheet()],
        ['Read the green pamphlet', pamphlet],
      ],
    )
  }
  if (z < -4.77) {
    if (x > 0.45) offer('Speak to Judith Bell', packer)
    else if (x > -0.47 && at(0.224, -6.5, 1.87)) offer('Read the green pamphlet', pamphlet)
    else offer('Fold a sheet', () => sheet())
  } else if (at(-2.49, -0.69, 1.74) || (x < -1.9 && z > -1.89)) offer('Read the daybook', daybook)
  else if ((x < -0.48 && z < -1.28) || z < -3.17) offer('Speak to Edmund Page', clerk)
  else if (x > 1.24 && z < -1.976) offer('Speak to Edmund Page', clerk)
  else offer('Read the dedication', dedication, broad)
  return true
}

export function tavern({ s, q, book, people, game, x, z, at, show, talk, offer, keep }) {
  const through = x > 2.39 && z < -6.73
  const table = [-1.208, 1.041, -9.127],
    wine = [-1.471, 1.487, -8.052]
  const ned = [-1.055, 1.292, -8.949],
    bar = [-1.702, 1.634, -3.174]
  const result = book.result
  function reckon() {
    deskNoise('quill')
    book.bill = true
    game.remember()
    show(
      'The reckoning',
      'A pint of white, a pint of claret. The drawer has put sugar and rosewater to the account already. On his board a brass counter will do for a penny. In his hand he wants silver.',
      null,
      null,
      [
        ['Whose account?', drawer],
        ['Look behind the bar', tap],
        ['Read the source', () => game.record(q, true)],
      ],
    )
  }
  function tap() {
    show(
      'A cock of brass',
      'A little bird to turn between finger and thumb. Look up from the tap to the mark cut into the head of the cask.',
      [-3.505, 1.069, -4.947],
      [-3.827, 0.752, -5.491],
      [['Ask the drawer for the bill', reckon]],
    )
  }
  function drawer() {
    const speech =
      result === lost
        ? 'I want a glass. I set it upon the young fellow’s score. If he will have his money again, let him find me his gentleman.'
        : result
          ? 'Two glasses safe, a cloak over, and my gentleman out at the door like a hare. He never stayed for his money.'
          : 'Two in the little room. A gentleman and his man, I took them for, till the gentleman asked his man for money. Go by the arch on the right hand, and you may see them through the hatch.'
    talk('drawer', speech, bar, [
      ['Read the reckoning', reckon],
      ['Look at the tap', tap],
    ])
  }
  function tables() {
    show(
      'Three and five',
      'Do me a kindness, sir. Keep your eye upon that throw. The last time I turned to call for wine, I came back to a pair of sixes.',
      [1.935, 1.708, -3.305],
      [2.798, 0.968, -3.31],
      [
        [
          'Ask who is playing',
          () =>
            talk(
              'player',
              'The fellow beyond the screen, when he can be spared. He came in with a cloak that you would sooner give to a dog than to a Christian.',
              [2.658, 1.281, -3.216],
            ),
        ],
      ],
      'player',
    )
  }
  function fox() {
    show(
      'The fox and the grapes',
      'He can see every grape, yet his jaws come together on air. If the fruit is sour, why does he jump again?',
      [-2.054, 1.58, -9.505],
      [-4.248, 1.56, -9.551],
      [['Look at the wine', cups]],
    )
  }
  function cups() {
    const text =
      result === lost
        ? 'A single glass of claret. A wet ring on the cloth where its fellow stood.'
        : result
          ? 'The two glasses stand where the drawer set them. Ned has scarcely touched his wine.'
          : 'One plain glass and one worked with white threads. There are two cups here and only one man with money.'
    show('At the sign of Paul’s Head', text, wine, table, [
      ['Study the claret glass', glass],
      ['Examine the cloak', cloak],
      result ? ['Speak to Ned', after] : ['Listen to the bargain', listen],
    ])
  }
  function glass() {
    show(
      'Venetian glass in London',
      'A little face looks out from the stem, and pale threads run between the gilt bands. The glass is made in London in the Venetian manner. A surviving goblet of 1586 from Jacopo Verzelini’s workshop is the pattern for it.<br><br><a href="https://artsandculture.google.com/asset/engraved-glass-goblet/WgFEubJL9AJVdA" target="_blank" rel="noopener noreferrer">Compare the surviving glass ↗</a>',
      [-1.472, 1.017, -8.662],
      [-1.443, 0.925, -8.872],
      [['Look at the table', cups]],
    )
  }
  function cloak() {
    show(
      'Blue wool',
      'The folds hide it well. Lift the edge and you can count the threads against the candle.',
      [-1.996, 1.32, -8.488],
      [-2.027, 0.904, -9.033],
      [result ? ['Speak to Ned', after] : ['Hear the gentleman out', bargain]],
    )
  }
  function listen() {
    show(
      'A place in service',
      'Play that same air to my mistress, Ned, and you shall have ten pounds a year. Why, man, you have not tasted your wine.',
      through ? [2.558, 1.505, -9.754] : [0.135, 1.55, -7.649],
      through ? [-0.644, 1.254, -9.827] : [-0.254, 1.375, -9.627],
      [
        [
          'Wait for Ned’s answer',
          () =>
            show(
              'The first quarter’s wages',
              'With my meat and lodging, sir? My sister bade me be sure of that.',
              ned,
              [-1.201, 1.153, -10.02],
              [['Listen', bargain]],
              'musician',
            ),
        ],
        ['Look at the two glasses', cups],
      ],
      'stranger',
      { hatch: through },
    )
  }
  function bargain() {
    show(
      'The wine is hard',
      'Here, give me the cup. I shall fetch a little sugar and rosewater from the bar. There lies my cloak till I come again.',
      [-0.645, 1.467, -8.66],
      [0.658, 1.462, -9.23],
      [
        ...(book.read ? [['Recite the trick from the pamphlet', () => settle('printed')]] : []),
        ...(book.bill ? [['Call out that the sugar is paid for', () => settle('bill')]] : []),
        ['Ask the drawer to bring it here', () => settle('called')],
        ['Let him take the cup', () => settle(lost)],
        ['Look at his pledge', cloak],
      ],
      'stranger',
    )
  }
  function settle(how) {
    if (how !== lost) streetSound('cup', 0.98, -0.26)
    else streetSound('hush', 7, 0)
    book.result = how
    people.stranger.leftAt = s.t
    const text = {
      printed:
        'At the word “musician” he laughs. At “cloak” he sets the glass down. By the time you come to the end of the story, he is gone.',
      bill: '“Paid for?” The drawer comes running, wiping his hands. The gentleman slips out. Both cups stand on the cloth.',
      called:
        'The drawer answers from the passage. Your gentleman bows to the company, leaves his cup and makes for the street.',
      lost: 'You wait for the sound of glass on the counter. There is none. Only the knock of a door and the scrape of Ned’s stool.',
    }[how]
    const line =
      how === lost
        ? 'He left me his cloak, and I paid for his glass.'
        : 'I had ten pounds a year for the time it takes to sweeten a cup of wine.'
    keep('bargain', 'A place in service', line, 'Ned Bell', printed)
    show(how === lost ? 'One cup short' : 'Two cups safe', text, wine, table, [
      ['Speak to Ned', after],
      ['Read the source', source],
    ])
  }
  function source() {
    show(
      'The printed trick',
      'In <i>The Third and Last Part of Conny-Catching</i> (1592), a musician and his friend pay for the stolen cup. Neither the inn nor the tavern is named. Ned, his sister and his chance to answer are our additions.',
      wine,
      table,
      [['Speak to Ned', after]],
    )
  }
  function after() {
    talk(
      'musician',
      result === lost
        ? 'He left me his cloak, and I paid for his glass. Pray you, sir, if you see my sister, say only that the place was taken.'
        : 'I had ten pounds a year for the time it takes to sweeten a cup of wine. What shall I tell my sister?',
      ned,
      [
        ['Look at the table', cups],
        ['Read the source', source],
      ],
    )
  }
  if (through)
    offer(
      result ? 'Look through the hatch' : 'Listen at the hatch',
      result
        ? () =>
            show(
              'Through the hatch',
              'Ned is still there. The other man has gone.',
              [2.558, 1.505, -9.754],
              [-1.235, 1.181, -10.346],
              [['Look at the table', cups]],
              null,
              { hatch: true },
            )
        : listen,
    )
  else if (z < -6.73) {
    if (at(-4.222, -9.56, 2.58)) offer('Study the painted cloth', fox)
    else if (at(-2.02, -9.03, 1.37)) offer('Examine the cloak', cloak)
    else if (at(-1.1, -9.02, 1.52)) offer('Look at the wine', cups)
    else if (result) offer('Speak to Ned Bell', after)
    else offer('Listen to the bargain', listen)
  } else if (x > 1.006 && z > -5.57) offer('Watch the throw at tables', tables)
  else if (z < -4.99 && x < -1) offer('Look at the brass tap', tap)
  else if (z < -1.8 && x < -0.42) offer('Speak to the drawer', drawer)
  else offer('Examine · The reckoning', reckon, broad)
  return true
}
