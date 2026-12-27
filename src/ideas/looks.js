// What Will sees when he stops to look at something.
//
// Each subject has a first thought, which is what anyone would say, and one
// or more looks. A look is a detail he sees by staying (`see`) and three
// things it could be like. One of the three (`best`, always listed first
// here and shuffled on the page) is where a line of Shakespeare's comes
// from. The other two still make a better idea than the first thought.
//
// The lines in `line` are Shakespeare's own, from the Project Gutenberg text
// of the complete works, and tests/world/ideas.mjs checks each one against
// its record there. Everything else is written for the game. The first
// thoughts are mostly proverbs in use in the sixteenth century. That any
// line began in a London street in October 1593 is invented.
import { among, inTheOpen } from './stages/pen.js'
import { crates } from './looks-crates.js'

// The works quoted, and when they are generally thought to have been written.
export const works = {
  tgv: ['The Two Gentlemen of Verona', 'an early play'],
  shr: ['The Taming of the Shrew', 'an early play'],
  '2h6': ['Henry VI, Part 2', 'by 1592'],
  '3h6': ['Henry VI, Part 3', 'by 1592'],
  err: ['The Comedy of Errors', 'by 1594'],
  r3: ['Richard III', 'about 1593'],
  ven: ['Venus and Adonis', 'printed this year'],
  lll: ['Love’s Labour’s Lost', 'about 1595'],
  r2: ['Richard II', 'about 1595'],
  rom: ['Romeo and Juliet', 'about 1595'],
  mnd: ['A Midsummer Night’s Dream', 'about 1595'],
  jn: ['King John', 'about 1596'],
  mv: ['The Merchant of Venice', 'about 1597'],
  '1h4': ['Henry IV, Part 1', 'about 1597'],
  '2h4': ['Henry IV, Part 2', 'about 1598'],
  wiv: ['The Merry Wives of Windsor', 'about 1598'],
  ado: ['Much Ado About Nothing', 'about 1598'],
  h5: ['Henry V', '1599'],
  jc: ['Julius Caesar', '1599'],
  ayl: ['As You Like It', 'about 1599'],
  ham: ['Hamlet', 'about 1600'],
  tn: ['Twelfth Night', 'about 1601'],
  tro: ['Troilus and Cressida', 'about 1602'],
  mm: ['Measure for Measure', 'about 1604'],
  oth: ['Othello', 'about 1604'],
  lr: ['King Lear', 'about 1606'],
  mac: ['Macbeth', 'about 1606'],
  ant: ['Antony and Cleopatra', 'about 1607'],
  per: ['Pericles', 'about 1608'],
  cor: ['Coriolanus', 'about 1608'],
  son: ['The Sonnets', 'printed 1609'],
  cym: ['Cymbeline', 'about 1610'],
  wt: ['The Winter’s Tale', 'about 1611'],
  tmp: ['The Tempest', '1611'],
}

// is: tested against the thing's kind and name, 'kind | name' (things/catalogue.js)
// name: as the prompt says it, 'Observe a snail'
// frame: how much of the world to take in round it, in metres, when its own
//   size would not do
// hour, rain: when a look can be had. 0 morning, 1 evening, 2 night.
export const subjects = {
  ...crates,
  snail: {
    is: /\| a snail/i, name: 'the snail', frame: 0.17, tags: ['snail', 'nature'],
    first: ['As slow as a snail.', 'You have used the snail’s horns already. They are in Venus and Adonis.'],
    looks: [
      {
        show: 'snailTouch', frame: 0.2,
        see: 'Touch one horn and he draws in. It is a long while before he trusts the world again.',
        like: [
          ['a lover'],
          ['a debtor', 'A debtor who hears a foot on the stair. He carries his house with him too.'],
          ['a schoolboy', 'A schoolboy asked for his Latin. In at once, and out by degrees.'],
        ],
        line: 'Love’s feeling is more soft and sensible than are the tender horns of cockled snails.', from: 'lll', tags: ['love', 'comedy'],
      },
      {
        show: 'snailRest', frame: 0.22,
        see: 'He has crossed half a leaf since you came, and it shines behind him. He has stopped to think about it.',
        like: [
          ['a schoolboy'],
          ['an alderman', 'An alderman in procession. He also leaves the road shining.'],
          ['the Fleet river', 'The Fleet in August. You know it moves by where it has been.'],
        ],
        line: 'Then the whining schoolboy, with his satchel and shining morning face, creeping like snail unwillingly to school.', from: 'ayl', tags: ['childhood', 'comedy'],
      },
      {
        frame: 0.19,
        see: 'He has a house on his back and nobody can put him out of it.',
        like: [
          ['a king with daughters'],
          ['a tenant', 'The one tenant in the parish who needs no landlord.'],
          ['a soldier', 'A soldier in full armour. Quite safe, and no use to anyone.'],
        ],
        line: 'Why, to put’s head in; not to give it away to his daughters, and leave his horns without a case.', from: 'lr', tags: ['king', 'folly', 'tragedy'],
      },
    ],
  },
  sheep: {
    is: /\| (sheep|a sheep)/i, name: 'a sheep', tags: ['sheep', 'pastoral', 'nature'],
    first: ['One scabbed sheep will mar the whole flock.', 'Great cry and little wool.'],
    looks: [
      {
        show: 'chewing',
        see: 'She looks straight at you and goes on chewing. Nothing is wanted of her until tomorrow.',
        like: [
          ['what a king envies'],
          ['a bishop at dinner', 'A bishop at dinner. The same jaw, and the same calm.'],
          ['a judge', 'A judge hearing a long case. She decided about you some time ago.'],
        ],
        line: 'Gives not the hawthorn bush a sweeter shade to shepherds looking on their silly sheep than doth a rich embroidered canopy to kings that fear their subjects’ treachery?', from: '3h6', tags: ['king', 'history'],
      },
      {
        show: 'unbought', fits: among,
        see: 'Thin in the leg, and nobody has bid for her. The others have not looked round.',
        like: [
          ['a merchant past saving'],
          ['a poet', 'A poet at a drapers’ feast. Nobody is unkind. Nobody looks round.'],
          ['an unmarried aunt', 'An aunt at a wedding, being told that her turn will come.'],
        ],
        line: 'I am a tainted wether of the flock, meetest for death, the weakest kind of fruit drops earliest to the ground.', from: 'mv', tags: ['melancholy', 'death', 'tragedy'],
      },
      {
        show: 'fleece',
        see: 'It has grown back since June, deep enough to lose a finger in. It is not her wool they mean to sell.',
        like: [
          ['a gentle king'],
          ['a congregation', 'A congregation. The parson had a tenth of it in June.'],
          ['the audience', 'The twopenny gallery. Shorn at the door on Monday, and back on Thursday with more.'],
        ],
        line: 'So first the harmless sheep doth yield his fleece, and next his throat unto the butcher’s knife.', from: '3h6', tags: ['king', 'death', 'history'],
      },
    ],
  },
  cattle: {
    is: /\| cattle/i, name: 'the cattle', tags: ['cattle', 'market'],
    first: ['God sends the curst cow short horns.'],
    looks: [
      {
        show: 'lowing', fits: (m) => m.body?.female === true,
        see: 'The calf was taken this morning. She puts up her head and calls, looking the way it went.',
        like: [
          ['a king who cannot save a friend'],
          ['a landlady', 'A landlady whose lodger has left by the window.'],
          ['a preacher', 'A preacher at the hour’s end. The same word, and louder.'],
        ],
        line: 'And as the dam runs lowing up and down, looking the way her harmless young one went, and can do naught but wail her darling’s loss.', from: '2h6', tags: ['grief', 'king', 'tragedy'],
      },
      {
        show: 'stopped', fits: (m) => m.body?.female === false,
        see: 'He has stopped with his head low and his nostrils working. He can smell where the others went, and he will not go on.',
        like: [
          ['a good duke arrested'],
          ['a bridegroom', 'A bridegroom. Washed, trimmed, and led in by someone else.'],
          ['a new clerk', 'A new clerk on his first day at the Exchequer.'],
        ],
        line: 'And as the butcher takes away the calf, and binds the wretch, and beats it when it strains, bearing it to the bloody slaughter-house.', from: '2h6', tags: ['death', 'court', 'tragedy'],
      },
    ],
  },
  pig: {
    is: /\| (a |the )?(pigs?|sow|swine|hogs?|boar)\b/i, name: 'a pig', tags: ['pig', 'comedy'],
    first: ['Never buy a pig in a poke.'],
    looks: [
      {
        show: 'muddy', fits: (m) => !!m.beast?.lain,
        see: 'It has slept on one side in the mud. From one side it is a pig, and from the other it is the road.',
        like: [
          ['a drunken tinker'],
          ['a landlord', 'A landlord on quarter day, after dinner.'],
          ['a baby', 'Any man’s first son. The nurse says he has his father’s chin.'],
        ],
        line: 'O monstrous beast! how like a swine he lies!', from: 'shr', tags: ['drink', 'comedy'],
      },
      {
        show: 'crusty',
        see: 'It has nosed one crust out of the dirt, and is as pleased as if it had baked it.',
        like: [
          ['a serving-man’s seven sins'],
          ['a scholar', 'A scholar with another man’s book.'],
          ['a suitor', 'A suitor at court. Years of it, and then half a promise.'],
        ],
        line: 'Hog in sloth, fox in stealth, wolf in greediness, dog in madness, lion in prey.', from: 'lr', tags: ['sin', 'servant', 'tragedy'],
      },
    ],
  },
  mastiff: {
    is: /mastiff/i, name: 'the mastiff', tags: ['dog', 'fight'],
    first: ['A curst dog must be tied short.'],
    looks: [
      {
        show: 'chained',
        see: 'The chain lets him go so far and no farther. He has worn the circle of it into the ground.',
        like: [
          ['a tyrant at bay'],
          ['a clerk', 'A clerk. His circle runs from the bed to the desk.'],
          ['a jealous husband', 'A jealous husband. He made the chain himself.'],
        ],
        line: 'They have tied me to a stake. I cannot fly, but, bear-like I must fight the course.', from: 'mac', tags: ['king', 'war', 'tragedy'],
      },
    ],
  },
  dog: {
    is: /^dog \|/i, name: 'the dog', tags: ['dog', 'comedy'],
    // Not the thief's dog, which will not stop.
    fits: (m) => !!m.beast,
    first: ['It is ill waking of a sleeping dog.', 'Love me, love my dog.'],
    looks: [
      {
        show: 'sniffing',
        see: 'You hold out your hand. He smells it, and thinks nothing of it.',
        like: [
          ['a dog at a sad parting'],
          ['a great lord', 'A great lord in his gallery. Everyone bows, and he looks at the wall.'],
          ['a man at a play', 'A gentleman on a stool at the side of the stage.'],
        ],
        line: 'I think Crab my dog be the sourest-natured dog that lives.', from: 'tgv', tags: ['family', 'comedy'],
      },
      {
        show: 'warder', fits: inTheOpen,
        see: 'He comes up to your knee, and he looks at you as if you had come without leave.',
        like: [
          ['a beadle'],
          ['a wife', 'A small wife with a large husband. It is her house as well.'],
          ['a player king', 'A player king. All the power is in how he stands.'],
        ],
        line: 'There thou mightst behold the great image of authority: a dog’s obeyed in office.', from: 'lr', tags: ['law', 'power', 'tragedy'],
      },
    ],
  },
  cat: {
    is: /^cat \|/i, name: 'the cat', tags: ['cat'],
    first: ['A cat may look on a king.'],
    looks: [
      {
        show: 'fishing', fits: (m) => !!m.body?.sits && m.beast?.ledge?.kind === 'board',
        see: 'She puts a paw out to the fish, and takes it back. She wants it, and will not wet her foot.',
        like: [
          ['a man with a crown in reach'],
          ['a buyer at a stall', 'A buyer at a stall. He will come back tomorrow, when it is gone.'],
          ['a curate in love', 'A curate in love. He has got as far as praising her pew.'],
        ],
        line: 'Letting “I dare not” wait upon “I would,” like the poor cat i’ th’ adage?', from: 'mac', tags: ['ambition', 'marriage', 'tragedy'],
      },
      {
        show: 'sitting', fits: (m) => !!m.body?.sits,
        see: 'All she has done is sit there. There are men who would cross the road to be farther from her.',
        like: [
          ['a hatred without a reason'],
          ['a rumour', 'A rumour. Everyone goes round it, and it has not moved.'],
          ['a debt', 'A small debt. You begin to use the other side of the street.'],
        ],
        line: 'As there is no firm reason to be render’d why he cannot abide a gaping pig, why he a harmless necessary cat.', from: 'mv', tags: ['hatred', 'law', 'comedy'],
      },
    ],
  },
  cart: {
    is: /^(vehicle \| cart|horse \| cart horse)/i, name: 'the cart', tags: ['horse', 'street'],
    first: ['He sets the cart before the horse.'],
    looks: [
      {
        fits: (m) => !m.head,
        see: 'A wheel as high as your chest. On the level a boy could hold it with one hand. On the hill it would be holding him.',
        like: [
          ['a falling lord’s servant'],
          ['a marriage', 'A marriage. Neither of them can remember who took hold first.'],
          ['a loan', 'A loan at ten in the hundred.'],
        ],
        line: 'Let go thy hold when a great wheel runs down a hill, lest it break thy neck with following it.', from: 'lr', tags: ['loyalty', 'servant', 'tragedy'],
      },
      {
        hour: [1],
        fits: (m) => !!m.head,
        see: 'He has had enough of the day. He would go into the sunset at a gallop and drag the night on after him, if the load would let him.',
        like: [
          ['a bride waiting for dark'],
          ['a schoolboy', 'The last hour of lessons.'],
          ['a debtor', 'A debtor. The office shuts at dusk.'],
        ],
        line: 'Gallop apace, you fiery-footed steeds, towards Phoebus’ lodging.', from: 'rom', tags: ['love', 'night', 'tragedy'],
      },
    ],
  },
  horse: {
    is: /^horse \|/i, name: 'the horse', tags: ['horse'],
    first: ['A man may lead a horse to the water, but he cannot make him drink.', 'Never look a given horse in the mouth.'],
    looks: [
      {
        see: 'A plain beast, worth four pounds. On the wrong day a man would give an estate for him.',
        like: [
          ['a king who has lost the field'],
          ['an old coat', 'An old coat. You notice what it was worth when it snows.'],
          ['a second son', 'A second son. Nobody asks his name until the first one coughs.'],
        ],
        line: 'A horse! A horse! My kingdom for a horse!', from: 'r3', tags: ['king', 'war', 'history'],
      },
      {
        // One that is standing, and nobody on his back.
        show: 'oneEar', fits: (m) => !!m.body?.again && (m.beast?.state === 'parked' && !m.beast.spot?.mounted || m.beast?.kind === 'tied'),
        see: 'The fleas have had him all night, and the beans were damp. One ear is forward, for company. The other is back, for the ostler.',
        like: [
          ['a carrier before daybreak'],
          ['a guest', 'A guest at an inn, reading the bill.'],
          ['a widow', 'A widow being offered a cheaper funeral.'],
        ],
        line: 'Peas and beans are as dank here as a dog, and that is the next way to give poor jades the bots.', from: '1h4', tags: ['inn', 'comedy', 'history'],
      },
    ],
  },
  swan: {
    is: /^(bird|animal|swan)s? \| .*swan/i, name: 'the swan', tags: ['swan', 'river', 'nature'],
    first: ['The swan sings before her death.'],
    looks: [
      {
        show: 'mute',
        see: 'You wait for him to sing. He opens his bill, looks at you, and shuts it again.',
        like: [
          ['a son at a deathbed'],
          ['a player who has lost his line', 'A player who has lost his line. The longer it lasts, the better it looks.'],
          ['a bishop', 'A bishop who has been asked a plain question.'],
        ],
        line: 'I am the cygnet to this pale faint swan, who chants a doleful hymn to his own death.', from: 'jn', tags: ['death', 'king', 'history'],
      },
      {
        show: 'afloat',
        see: 'One white shape on all that water, and nothing near it.',
        like: [
          ['an island'],
          ['a letter', 'A letter on a dark table. Nobody has the courage to open it.'],
          ['a bride', 'A bride left at the church door.'],
        ],
        line: 'I’ th’ world’s volume our Britain seems as of it, but not in’t; in a great pool a swan’s nest.', from: 'cym', tags: ['england', 'solitude'],
      },
    ],
  },
  goose: {
    is: /^(bird|animal|creature|fowl|poultry)s? \| .*\b(geese|goose)\b/i, name: 'the geese', tags: ['geese', 'comedy'],
    first: ['He dares not say bo to a goose.'],
    looks: [
      {
        show: 'hissing', fits: (m) => among(m, 'left'),
        see: 'One hisses, so they all hiss. Not one of them has seen what at.',
        like: [
          ['the citizens of Rome'],
          ['a jury', 'A jury. The foreman had a letter in his sleeve.'],
          ['the pit', 'The yard at a new play. Somebody’s cousin did not get in free.'],
        ],
        line: 'He that trusts to you, where he should find you lions, finds you hares; where foxes, geese you are.', from: 'cor', tags: ['crowd', 'war', 'tragedy'],
      },
    ],
  },
  hen: {
    is: /^(bird|animal|creature|fowl|poultry|yard|market)s? \| .*\b(hens?|hen.?coop|cockerel|poultry|fowls?|chickens?)\b/i, name: 'the cock', tags: ['poultry', 'comedy'],
    // The cock of the flock: not his hens, nor a coop, nor birds on a stall.
    fits: (m) => !!m.beast?.cock, hour: [0],
    first: ['Every cock is proud on his own dunghill.'],
    looks: [
      {
        show: 'crowing',
        see: 'He crows, and then looks about to see who has marked the sun come up.',
        like: [
          ['a trumpet before a ghost'],
          ['an author', 'An author. He believes the morning is by him.'],
          ['an usher', 'A gentleman usher. The door would have opened anyway.'],
        ],
        line: 'The cock, that is the trumpet to the morn, doth with his lofty and shrill-sounding throat awake the god of day.', from: 'ham', tags: ['ghost', 'morning', 'tragedy'],
      },
    ],
  },
  pigeon: {
    is: /\| pigeons?/i, name: 'the pigeons', tags: ['pigeons', 'love', 'comedy'],
    first: ['Birds of a feather flock together.'],
    looks: [
      {
        // There is another near enough to be bowed to.
        show: 'courting', fits: (m) => !!m.body && !m.aloft && !!m.beast?.mates?.some((b) => b !== m.beast && !b.flight && Math.hypot(b.x - m.beast.x, b.z - m.beast.z) < 2.5),
        see: 'He bows, turns, bows and turns. She goes on eating.',
        like: [
          ['a fool’s wedding'],
          ['an ambassador', 'The ambassador of a small country.'],
          ['a landlord', 'A mercer with a customer who has come in out of the rain.'],
        ],
        line: 'As pigeons bill, so wedlock would be nibbling.', from: 'ayl', tags: ['marriage', 'comedy'],
      },
    ],
  },
  kite: {
    is: /\| .*kites?/i, name: 'the kite', tags: ['kite', 'theft'],
    first: ['A carrion kite will never make a good hawk.'],
    looks: [
      {
        see: 'It drops on the drying ground and is up again with a rag in its claws, for the nest.',
        like: [
          ['a thief who loves his trade'],
          ['a bailiff', 'A bailiff. He also begins with the linen.'],
          ['a mother-in-law', 'A bride’s mother, furnishing the new house.'],
        ],
        line: 'My traffic is sheets; when the kite builds, look to lesser linen.', from: 'wt', tags: ['theft', 'comedy'],
      },
    ],
  },
  raven: {
    is: /^(bird|creature)s? \| .*\b(raven|crow|jackdaw|daw)s?\b/i, name: 'the raven', tags: ['raven', 'omen'],
    first: ['The crow thinks her own bird the fairest.'],
    looks: [
      {
        see: 'It has said one word four times from the gable, and lower each time.',
        like: [
          ['a wife with a plan'],
          ['a creditor', 'A creditor under the window. He has all day.'],
          ['a bass singer', 'The bass at Paul’s, looking for the note.'],
        ],
        line: 'The raven himself is hoarse that croaks the fatal entrance of Duncan under my battlements.', from: 'mac', tags: ['murder', 'omen', 'tragedy'],
      },
    ],
  },
  gull: {
    is: /\| .*gulls?/i, name: 'the gulls', tags: ['gull', 'river', 'comedy'],
    first: ['A gull is a bird, and also a man who has paid too much.'],
    looks: [
      {
        see: 'It has been let have a fish’s head by a smaller gull, and has flown off delighted.',
        like: [
          ['a steward who thinks he is loved'],
          ['a country heir', 'A country heir on his first day in Paul’s Walk.'],
          ['a poet', 'A poet with his dedication accepted and forty shillings promised.'],
        ],
        line: 'And made the most notorious geck and gull that e’er invention played on? Tell me why.', from: 'tn', tags: ['trick', 'love', 'comedy'],
      },
    ],
  },
  robin: {
    is: /\| .*robin/i, name: 'the robin', frame: 0.42, tags: ['robin', 'nature'],
    first: ['A bird in the hand is worth two in the bush.'],
    looks: [
      {
        show: 'robinLeaf', frame: 0.34,
        see: 'They say the robin covers the unburied dead with leaves. This one has found a leaf.',
        like: [
          ['a mourner'],
          ['a housewife', 'A housewife on the eve of a visit.'],
          ['a sexton', 'A sexton. He is paid by the leaf.'],
        ],
        line: 'The ruddock would, with charitable bill … bring thee all this.', from: 'cym', cut: true, tags: ['death', 'grief', 'tragedy'],
      },
    ],
  },
  spider: {
    is: /\| .*spider/i, name: 'the spider', frame: 0.3, tags: ['spider', 'nature'],
    first: ['Where the bee sucks honey, the spider sucks poison.'],
    looks: [
      {
        show: 'webFly', hour: [0, 1],
        see: 'Every thread has caught the light. The fly saw the light and not the threads.',
        like: [
          ['a painted lady’s hair'],
          ['a contract', 'A contract. All of it is in plain sight.'],
          ['a compliment', 'A compliment from a man who needs a hundred pounds.'],
        ],
        line: 'A golden mesh t’entrap the hearts of men faster than gnats in cobwebs.', from: 'mv', tags: ['love', 'painting', 'comedy'],
      },
      {
        see: 'Small, crook-backed and patient. Every thread round him has been arranged to suit him.',
        like: [
          ['a crooked duke'],
          ['a usurer', 'A usurer. He lives well, and at the edge of things.'],
          ['a prompter', 'The book-keeper at the side of the stage. Every string comes back to him.'],
        ],
        line: 'Why strew’st thou sugar on that bottled spider, whose deadly web ensnareth thee about?', from: 'r3', tags: ['king', 'murder', 'history'],
      },
    ],
  },
  moth: {
    is: /\| .*\bmoths?\b/i, name: 'the moth', frame: 0.5, tags: ['moth', 'night'],
    first: ['The fly plays with the candle until she burns her wings.'],
    looks: [
      {
        show: 'mothBurnt',
        see: 'One wing has been burnt already tonight, and it has gone back.',
        like: [
          ['a suitor'],
          ['a gamester', 'A gamester. He says the candle owes him.'],
          ['a maker of plays', 'A maker of plays, on the morning after the last one failed.'],
        ],
        line: 'Thus hath the candle sing’d the moth. O, these deliberate fools!', from: 'mv', tags: ['love', 'folly', 'comedy'],
      },
    ],
  },
  beetle: {
    is: /\| .*beetle/i, name: 'the beetle', frame: 0.2, tags: ['beetle', 'nature'],
    first: ['As blind as a beetle.'],
    looks: [
      {
        show: 'beetleFoot',
        see: 'Your own foot comes down an inch away. It stops. Then it goes on with the same journey.',
        like: [
          ['a condemned man’s sister, comforting him'],
          ['a carrier', 'A carrier in October. The road was always going to be like this.'],
          ['a bill in Parliament', 'A bill in Parliament.'],
        ],
        line: 'And the poor beetle that we tread upon in corporal sufferance finds a pang as great as when a giant dies.', from: 'mm', tags: ['death', 'mercy', 'tragedy'],
      },
      {
        hour: [1, 2],
        show: 'beetleHum',
        see: 'It lifts two black shards, and there are wings under them. It hums, long and low, and the whole lane seems to lie down.',
        like: [
          ['a bell before a murder'],
          ['a sermon', 'A sermon in August.'],
          ['an old man', 'A grandfather, telling it again.'],
        ],
        line: 'The shard-born beetle, with his drowsy hums, hath rung night’s yawning peal.', from: 'mac', tags: ['night', 'murder', 'tragedy'],
      },
    ],
  },
  toad: {
    is: /\| .*toad/i, name: 'the toad', frame: 0.34, tags: ['toad', 'nature'],
    first: ['Swollen as a toad.'],
    looks: [
      {
        show: 'toadEye',
        see: 'Warts, venom, and a mouth like a purse. Then he opens his eye, and it is gold.',
        like: [
          ['bad luck'],
          ['a miser', 'A miser. That is where he keeps it.'],
          ['an old abbot', 'An old abbot, asked about the Dissolution.'],
        ],
        line: 'Sweet are the uses of adversity, which, like the toad, ugly and venomous, wears yet a precious jewel in his head.', from: 'ayl', tags: ['exile', 'fortune', 'comedy'],
      },
    ],
  },
  wasp: {
    is: /\| .*(wasp|windfall)/i, name: 'the wasp', frame: 0.24, tags: ['wasp', 'autumn'],
    first: ['As angry as a wasp.'],
    looks: [
      {
        see: 'It has eaten its way into the apple, and is furious with whoever shut it in.',
        like: [
          ['a maid with a quick tongue'],
          ['an heir', 'An heir who has come to the end of the money.'],
          ['a theologian', 'A theologian. The apple was a great mistake.'],
        ],
        line: 'If I be waspish, best beware my sting.', from: 'shr', tags: ['wit', 'love', 'comedy'],
      },
    ],
  },
  admiral: {
    is: /\| .*(butterfly|admiral)/i, name: 'the butterfly', frame: 0.26, tags: ['butterfly', 'nature'],
    first: ['Here today and gone tomorrow.'],
    looks: [
      {
        show: 'toHand',
        see: 'It has come to your hand. You could shut your fingers on it. You let it be, and it opens and shuts, and stays.',
        like: [
          ['a general’s small son'],
          ['a patron', 'A patron. You are the butterfly.'],
          ['a girl with two suitors', 'A girl with two suitors and a wet afternoon.'],
        ],
        line: 'I saw him run after a gilded butterfly; and when he caught it he let it go again.', from: 'cor', tags: ['childhood', 'war', 'tragedy'],
      },
    ],
  },
  rat: {
    is: /\| .*\brats?\b/i, name: 'the rat', frame: 0.42, tags: ['rat', 'night'],
    first: ['Rats leave a falling house.'],
    looks: [
      {
        show: 'ratStill',
        see: 'It has stopped behind the sack with one foot lifted. It is listening to you.',
        like: [
          ['an old counsellor behind a curtain'],
          ['a maker of plays', 'You, most evenings.'],
          ['a maidservant', 'A maidservant with a bowl of soup and no wish to go in yet.'],
        ],
        line: 'How now? A rat? … Dead for a ducat, dead!', from: 'ham', cut: true, tags: ['murder', 'secret', 'tragedy'],
      },
    ],
  },
  bees: {
    is: /\| bee skeps/i, name: 'the bees', hour: [0, 1], frame: 1.3, tags: ['bees', 'order'],
    first: ['As busy as a bee.'],
    looks: [
      {
        show: 'hive',
        see: 'Some go out, some come home, and some stand at the door and ask the others their business.',
        like: [
          ['a kingdom at war'],
          ['the Custom House', 'The Custom House. It is all done for the honey.'],
          ['a playhouse', 'A playhouse at one o’clock.'],
        ],
        line: 'For so work the honey-bees, creatures that by a rule in nature teach the act of order to a peopled kingdom.', from: 'h5', tags: ['king', 'england', 'history'],
      },
    ],
  },

  // People at their work. A person's kind is their trade.
  smith: {
    is: /^(smith|farrier|founder|ironmonger|armourer)/i, name: 'the smith', person: true, tags: ['trade', 'news'],
    first: ['Strike while the iron is hot.'],
    looks: [
      {
        show: 'smith', frame: 1.06, sit: 0.4,
        see: 'The hammer has stopped half way. The iron in his tongs is going grey. The neighbour has not finished the story.',
        like: [
          ['bad news coming'],
          ['a deaf husband', 'A husband who has heard his name and hopes it was not.'],
          ['a statue', 'A carved saint, at the moment the axe came in.'],
        ],
        line: 'I saw a smith stand with his hammer, thus, the whilst his iron did on the anvil cool, with open mouth swallowing a tailor’s news.', from: 'jn', tags: ['war', 'rumour', 'history'],
      },
    ],
  },
  tailor: {
    is: /tailor|botcher/i, name: 'the tailor', person: true, tags: ['trade', 'clothes', 'comedy'],
    first: ['The tailor makes the man.'],
    looks: [
      {
        show: 'tailor', frame: 1.3, sit: 0.42,
        see: 'He ran out to tell it with the shears still in his hand. He has his slippers on the wrong feet.',
        like: [
          ['a rumour of invasion'],
          ['a bridegroom', 'A bridegroom who has overslept.'],
          ['a scholar', 'A scholar. It has been so since Tuesday.'],
        ],
        line: 'Standing on slippers, which his nimble haste had falsely thrust upon contrary feet.', from: 'jn', tags: ['war', 'comedy', 'history'],
      },
    ],
  },
  apothecary: {
    is: /apothecar|grocer/i, name: 'the apothecary', person: true, tags: ['trade', 'poison'],
    first: ['Bitter pills may have blessed effects.'],
    looks: [
      {
        show: 'apothecary', frame: 0.66,
        see: 'He tips up the box to let you see how much is left. There is nothing left. He taps the bottom of it.',
        like: [
          ['a man who would sell anything'],
          ['a courtier’s promise', 'A courtier’s promise. The lid fits beautifully.'],
          ['a purse', 'Your purse, since the playhouses shut.'],
        ],
        line: 'And about his shelves a beggarly account of empty boxes, green earthen pots, bladders, and musty seeds.', from: 'rom', tags: ['poverty', 'poison', 'tragedy'],
      },
    ],
  },
  bearer: {
    is: /water-?bearer|\| (a water butt|water tankard)|conduit/i, name: 'the water', frame: 1.5, tags: ['water', 'trade'],
    first: ['The pot goes so long to the water that it comes home broken.'],
    looks: [
      {
        show: 'drop',
        see: 'A drop falls off your finger into the pail. You could not find that drop again for a thousand pounds.',
        like: [
          ['a man looking for his lost brother'],
          ['a promise', 'A promise made in Paul’s Walk.'],
          ['a penny', 'A penny, in the hands of a son.'],
        ],
        line: 'I to the world am like a drop of water that in the ocean seeks another drop.', from: 'err', tags: ['twins', 'family', 'comedy'],
      },
    ],
  },
  beggar: {
    is: /^(beggar|poor widow|cripple)/i, name: 'the beggar', person: true, tags: ['poverty', 'mercy'],
    first: ['Beggars should be no choosers.'],
    looks: [
      {
        show: 'beggar', frame: 0.8,
        see: 'Both arms are wrapped round what there is of the coat. It does not stop the shaking.',
        like: [
          ['what a king never saw'],
          ['a church', 'A church after the reformers. The wind has the use of it.'],
          ['a rich man', 'A rich man, seen from the far end.'],
        ],
        line: 'Poor naked wretches, wheresoe’er you are, that bide the pelting of this pitiless storm.', from: 'lr', tags: ['king', 'storm', 'tragedy'],
      },
    ],
  },
  soldier: {
    is: /^old soldier/i, name: 'the soldier', person: true, tags: ['war', 'memory'],
    first: ['War is sweet to those who have not tried it.'],
    looks: [
      {
        show: 'soldier', frame: 0.66,
        see: 'For a penny he will show you the scar. For twopence he will say where he got it.',
        like: [
          ['a saint’s day, years after'],
          ['a relic', 'A saint’s finger. There were eleven, before King Harry.'],
          ['a gentleman', 'A gentleman with a pedigree. It also cost about twopence.'],
        ],
        line: 'Then will he strip his sleeve and show his scars, and say, “These wounds I had on Crispian’s day.”', from: 'h5', tags: ['war', 'england', 'history'],
      },
    ],
  },
  constable: {
    is: /^(constable|watchman|bellman|beadle|warder)/i, name: 'the watchman', person: true, tags: ['law', 'comedy'],
    first: ['Laws are like cobwebs. They catch the small flies.'],
    looks: [
      {
        show: 'constable', frame: 0.76,
        see: 'If a thief will not stand, he says, let him go, call the rest of the watch together, and thank God.',
        like: [
          ['a wise fool with a lantern'],
          ['a doctor', 'A doctor. He also bows, and leaves the room, and is paid.'],
          ['the Privy Council', 'The Council on the matter of Spain.'],
        ],
        line: 'The most peaceable way for you, if you do take a thief, is to let him show himself what he is and steal out of your company.', from: 'ado', tags: ['law', 'theft', 'comedy'],
      },
    ],
  },
  sexton: {
    is: /^(sexton|gravedigger)/i, name: 'the sexton', person: true, tags: ['death'],
    first: ['Death is common to all.'],
    looks: [
      {
        show: 'sexton', frame: 0.84,
        see: 'He has dug up somebody’s skull. He goes on with his song, and cleans off the earth with his thumb.',
        like: [
          ['a prince’s first sight of a skull'],
          ['a gardener', 'A gardener. Nothing he puts in comes up.'],
          ['an innkeeper', 'An innkeeper. He has a bed for everyone.'],
        ],
        line: 'Alas, poor Yorick. I knew him, Horatio, a fellow of infinite jest, of most excellent fancy.', from: 'ham', tags: ['death', 'grief', 'tragedy'],
      },
    ],
  },
  gallant: {
    is: /^(gentleman|gallant|courtier|usher)/i, name: 'the gentleman', person: true, tags: ['clothes', 'court'],
    first: ['Fine feathers make fine birds.'],
    looks: [
      {
        show: 'gallant', frame: 0.74,
        see: 'He sold a field for the sleeves. The hedge went on the hat. He looks to see that both are still there.',
        like: [
          ['a rich man going to war'],
          ['a snail', 'The snail again. Everything he owns is on his back.'],
          ['a map', 'A map of Kent. You could walk from his collar to Dover.'],
        ],
        line: 'Bearing their birthrights proudly on their backs, to make a hazard of new fortunes here.', from: 'jn', tags: ['war', 'folly', 'history'],
      },
    ],
  },
  boy: {
    is: /^(boy|errand boy|beggar child|schoolboy|child)$/i, name: 'the boy', person: true, tags: ['childhood'],
    first: ['Children and fools cannot lie.'],
    looks: [
      {
        show: 'boy', frame: 0.6,
        see: 'He has a fly by one wing. He means it no harm. He wants to see what it will do.',
        like: [
          ['the gods'],
          ['a physician', 'A physician. He also puts it in a jar.'],
          ['a schoolmaster', 'A schoolmaster and the verb to love.'],
        ],
        line: 'As flies to wanton boys are we to the gods, they kill us for their sport.', from: 'lr', tags: ['fate', 'death', 'tragedy'],
      },
    ],
  },
  girl: {
    is: /^(girl|milkmaid|dairymaid|maidservant)$/i, name: 'the girl', person: true, tags: ['childhood', 'love'],
    first: ['Marry in haste and repent at leisure.'],
    looks: [
      {
        show: 'girl', frame: 0.6,
        see: 'It is the last bud of the year, and it will not open now. Something has eaten its way in at the side.',
        like: [
          ['a girl dressed as a boy, who cannot say whom she loves'],
          ['a letter', 'A letter, opened by somebody and closed up again.'],
          ['a great house', 'A great house in the country. The family has not been told.'],
        ],
        line: 'She never told her love, but let concealment, like a worm i’ th’ bud, feed on her damask cheek.', from: 'tn', tags: ['love', 'secret', 'comedy'],
      },
    ],
  },
  prisoner: {
    is: /prisoner/i, name: 'the prisoner', person: true, tags: ['prison'],
    first: ['Hunger breaks stone walls.'],
    looks: [
      {
        show: 'prisoner', frame: 0.8,
        see: 'One is let out to beg for all the rest, as far as the gate and no farther. The box has a lock on it, and somebody else has the key.',
        like: [
          ['a king in a cell'],
          ['an apprentice', 'An apprentice in his first year. He can tell you how many days are left.'],
          ['a bird in a shop', 'A bird in a cage at a shop door. It can see the whole street.'],
        ],
        line: 'I have been studying how I may compare this prison where I live unto the world.', from: 'r2', tags: ['king', 'solitude', 'history'],
      },
    ],
  },
  merchant: {
    is: /^(merchant|mercer|goldsmith|vintner|citizen|woolman|draper|alderman)( stranger)?$/i, name: 'the merchant', person: true, tags: ['money', 'sea'],
    first: ['All is not gold that glisters.'],
    looks: [
      {
        show: 'merchant', frame: 0.7,
        see: 'He blows on his broth, and thinks of a ship, and puts down the spoon.',
        like: [
          ['a storm at sea'],
          ['a father', 'A father at the window. She said nine o’clock.'],
          ['a bishop', 'A bishop reading the new list of bishops.'],
        ],
        line: 'My wind, cooling my broth, would blow me to an ague when I thought what harm a wind too great might do at sea.', from: 'mv', tags: ['money', 'fear', 'comedy'],
      },
    ],
  },
  lawyer: {
    is: /^(lawyer|scrivener|clerk|attorney)/i, name: 'the lawyer', person: true, tags: ['law'],
    first: ['The law is a bottomless pit.'],
    looks: [
      {
        show: 'lawyer', frame: 0.7,
        see: 'It is the skin of one lamb, with writing on it. He runs his finger under the line that takes the house.',
        like: [
          ['a rebel’s first thought'],
          ['a wolf', 'A wolf. He has been through the whole lamb and has started on the shepherd.'],
          ['a surgeon', 'A surgeon. He shows you where before he does it.'],
        ],
        line: 'The first thing we do, let’s kill all the lawyers.', from: '2h6', tags: ['rebellion', 'comedy', 'history'],
      },
    ],
  },
  ballad: {
    is: /^(ballad|singer)/i, name: 'the ballad seller', person: true, tags: ['ballad', 'lies', 'comedy'],
    first: ['A tale never loses in the telling.'],
    looks: [
      {
        show: 'ballad', frame: 0.68,
        see: 'This is the fish, in the picture. It came ashore and sang, and five justices have put their hands to it.',
        like: [
          ['a pedlar’s best lie'],
          ['a history', 'A history of England. It also has pictures.'],
          ['a miracle', 'A miracle, reduced from sixpence.'],
        ],
        line: 'Here’s another ballad, of a fish that appeared upon the coast on Wednesday the fourscore of April, forty thousand fathom above water.', from: 'wt', tags: ['trick', 'song', 'comedy'],
      },
    ],
  },
  butcher: {
    is: /^butcher$/i, name: 'the butcher', person: true, tags: ['trade', 'blood'],
    first: ['God sends meat, and the devil sends cooks.'],
    looks: [
      {
        show: 'butcher', frame: 0.8,
        see: 'He wipes his hand before he shakes yours. It is the other hand you remember.',
        like: [
          ['honourable murderers'],
          ['a barber', 'A barber. He also asks after your family.'],
          ['an ambassador', 'An ambassador. The apron is better cut.'],
        ],
        line: 'Let us be sacrificers, but not butchers, Caius.', from: 'jc', tags: ['murder', 'honour', 'tragedy'],
      },
    ],
  },
  baker: {
    is: /baker|\| loaves|bread/i, name: 'the bread', tags: ['bread', 'patience'],
    first: ['Half a loaf is better than no bread.'],
    looks: [
      {
        show: 'bread',
        see: 'It is still hot where you broke it. First the grinding, then the sifting, then the rising, then the oven, and a boy sent for one wants it now.',
        like: [
          ['a slow courtship'],
          ['a play', 'A play. The boy is the man who is paying for it.'],
          ['the law', 'A suit in Chancery. You are not promised a loaf.'],
        ],
        line: 'He that will have a cake out of the wheat must tarry the grinding.', from: 'tro', tags: ['love', 'patience', 'comedy'],
      },
    ],
  },
  fish: {
    is: /\b(fish|fishwife|fishmonger|oysters?(?! shell)|oyster-?wife|eels?|herrings?)\b/i, name: 'the fish', tags: ['fish', 'market'],
    first: ['Fish and guests are stale in three days.'],
    looks: [
      {
        show: 'slab',
        see: 'The big one on the slab has a smaller one in its mouth.',
        like: [
          ['rich men'],
          ['a rumour', 'A small rumour, swallowed by a better one.'],
          ['a school', 'A grammar school, form by form.'],
        ],
        line: 'Why, as men do a-land; the great ones eat up the little ones.', from: 'per', tags: ['money', 'power', 'comedy'],
      },
    ],
  },
  apples: {
    is: /\| (apples|an apple(?! core)|a basket of apples|fruit|pears)|apple seller|costermonger|orange-wife/i, name: 'the apples', tags: ['fruit', 'autumn'],
    first: ['One rotten apple spoils the rest.'],
    looks: [
      {
        show: 'apple', fits: (m) => /apple|fruit/i.test(m.thing.name + m.thing.kind),
        see: 'Red on the side that faces the street. Then you turn it round.',
        like: [
          ['a villain with a smile'],
          ['a portrait', 'A portrait by a man who wants to be asked back.'],
          ['a dedication', 'A dedication to an earl.'],
        ],
        line: 'A goodly apple rotten at the heart. O, what a goodly outside falsehood hath!', from: 'mv', tags: ['lies', 'villain', 'comedy'],
      },
      {
        show: 'seasons',
        see: 'Hard in August, right last week, and soft by Sunday.',
        like: [
          ['all of us'],
          ['a joke', 'A joke. There was a week when it was funny.'],
          ['a fashion', 'A fashion in hats.'],
        ],
        line: 'And so from hour to hour we ripe and ripe, and then from hour to hour we rot and rot, and thereby hangs a tale.', from: 'ayl', tags: ['time', 'folly', 'comedy'],
      },
    ],
  },
  herbs: {
    is: /herbs|herb-wife|rue and wormwood/i, name: 'the herbs', tags: ['herbs', 'memory'],
    first: ['Rue is a bitter herb.'],
    looks: [
      {
        show: 'herbs',
        see: 'Rosemary for weddings and rosemary for burials. It is the same bunch.',
        like: [
          ['a girl who has lost her wits'],
          ['a black doublet', 'A black doublet. You need only change your face.'],
          ['a fiddler', 'A fiddler. The slow tunes are the quick ones, slowly.'],
        ],
        line: 'There’s rosemary, that’s for remembrance; pray love, remember.', from: 'ham', tags: ['grief', 'madness', 'tragedy'],
      },
    ],
  },
  onions: {
    is: /onion|garlic/i, name: 'the onions', tags: ['onions', 'grief', 'comedy'],
    first: ['Onions will make a man’s heir weep.'],
    looks: [
      {
        show: 'onion',
        see: 'Cut one in half and hold it up, and you will cry as well as any widow. It is over by dinner time.',
        like: [
          ['a great man’s grief for his wife'],
          ['a player', 'A player with a handkerchief and a long speech.'],
          ['an heir', 'An heir. He has brought his own onion.'],
        ],
        line: 'Indeed the tears live in an onion that should water this sorrow.', from: 'ant', tags: ['marriage', 'death', 'comedy'],
      },
    ],
  },
  cask: {
    is: /\| (cask|a butt|a hogshead|a beer barrel|a cask of beer|stoneware jug)|tapster|alehouse/i, name: 'the ale', tags: ['drink', 'comedy'],
    first: ['When the wine is in, the wit is out.'],
    looks: [
      {
        show: 'ale',
        see: 'This cup gives a man the wish to dance. The next takes away his feet.',
        like: [
          ['a bad friend, by a porter who knows him'],
          ['a patron', 'A patron. He gives you hope, and then a chair to wait in.'],
          ['the stage', 'The stage. It gives you the voice of a king and the wages of a cook.'],
        ],
        line: 'It provokes the desire, but it takes away the performance.', from: 'mac', tags: ['drink', 'comedy', 'tragedy'],
      },
    ],
  },
  candle: {
    is: /\| (tallow candle|a?\s?lantern|lantern)/i, name: 'the light', hour: [1, 2], frame: 1.1, tags: ['candle', 'night'],
    first: ['He that worst may must hold the candle.'],
    looks: [
      {
        show: 'horn', fits: (m) => m.face !== undefined,
        see: 'Such a small flame, and you could walk to it from the far end of the lane with your eyes half shut.',
        like: [
          ['a good deed'],
          ['an alehouse', 'An alehouse. More men have found their way by it than by the Pole Star.'],
          ['a wife’s patience', 'A wife who has not gone to bed yet.'],
        ],
        line: 'How far that little candle throws his beams! So shines a good deed in a naughty world.', from: 'mv', tags: ['goodness', 'night', 'comedy'],
      },
      {
        show: 'light',
        see: 'You light an end of tallow at it. It leans, and catches, and leans again.',
        like: [
          ['a player’s hour'],
          ['an old man', 'An old man telling you he is better.'],
          ['a secret', 'A secret. It only wants a breath.'],
        ],
        line: 'Out, out, brief candle! Life’s but a walking shadow; a poor player, that struts and frets his hour upon the stage, and then is heard no more.', from: 'mac', tags: ['death', 'theatre', 'tragedy'],
      },
    ],
  },
  moon: {
    is: /\| the moon/i, name: 'the moon', hour: [2], tags: ['moon', 'night', 'love'],
    first: ['The moon is made of a green cheese.'],
    looks: [
      {
        see: 'Not the shape she was on Thursday. She will not keep still long enough to be sworn by.',
        like: [
          ['a lover’s oath'],
          ['a fashion', 'The fashion in sleeves.'],
          ['a theatre company', 'A company of players. Whole at midsummer, and down to a thin edge by winter.'],
        ],
        line: 'O swear not by the moon, th’inconstant moon, that monthly changes in her circled orb.', from: 'rom', tags: ['love', 'night', 'tragedy'],
      },
    ],
  },
  cloud: {
    is: /\| the clouds/i, name: 'the clouds', hour: [0], tags: ['cloud', 'weather', 'fancy'],
    first: ['After black clouds, clear weather.'],
    looks: [
      {
        show: 'camel',
        see: 'That one has a great back. A moment ago it had two, and a neck.',
        like: [
          ['a camel'],
          ['a weasel', 'A weasel. It has the back for it.'],
          ['a whale', 'A whale. Anyone would say so, if a prince said it first.'],
        ],
        line: 'Do you see yonder cloud that’s almost in shape of a camel?', from: 'ham', tags: ['prince', 'madness', 'comedy'],
      },
      {
        show: 'castle',
        see: 'It was a castle with a gate. The wind has had the gate and most of the wall.',
        like: [
          ['a general who has lost'],
          ['a rich man’s will', 'A rich man’s will, when the lawyers have been through it.'],
          ['a new play', 'A new play, back from the Master of the Revels.'],
        ],
        line: 'Sometime we see a cloud that’s dragonish, a vapour sometime like a bear or lion.', from: 'ant', tags: ['war', 'loss', 'tragedy'],
      },
      {
        show: 'city',
        see: 'There was a whole city up there when you stopped. Now it is only sky.',
        like: [
          ['a play when the house has gone home'],
          ['a promise', 'A promise of money. It looked very solid from here.'],
          ['a dream', 'A dream at breakfast. You had hold of it on the stairs.'],
        ],
        line: 'And, like this insubstantial pageant faded, leave not a rack behind.', from: 'tmp', tags: ['theatre', 'time', 'dream'],
      },
    ],
  },
  sunset: {
    is: /\| the sunset/i, name: 'the evening', hour: [1], tags: ['evening', 'time'],
    first: ['A red evening and a grey morning make a fair day.'],
    looks: [
      {
        see: 'The whole of the west is gold for as long as it takes you to say so.',
        like: [
          ['a man past his best, to someone young'],
          ['a full house', 'The last full house in June, before they shut the doors.'],
          ['a rich uncle', 'A rich uncle. Everyone has come to look.'],
        ],
        line: 'In me thou seest the twilight of such day, as after sunset fadeth in the west.', from: 'son', tags: ['love', 'time', 'verse'],
      },
    ],
  },
  rain: {
    is: /\| the rain/i, name: 'the rain', rain: true, tags: ['rain', 'weather'],
    first: ['After rain comes fair weather.'],
    looks: [
      {
        see: 'It comes down on your head as softly as it would on the Queen’s.',
        like: [
          ['a pardon'],
          ['gossip', 'Gossip. It gets in at the corners.'],
          ['a tax', 'A tax, except that it falls on the rich.'],
        ],
        line: 'It droppeth as the gentle rain from heaven upon the place beneath.', from: 'mv', tags: ['mercy', 'law', 'comedy'],
      },
      {
        see: 'It rained on the way here and it will rain on the way home. There is a tune in it, if you walk in time.',
        like: [
          ['a fool’s last song'],
          ['a marriage', 'A long marriage. There were some dry days in August.'],
          ['a Lent sermon', 'A Lent sermon. It is good for the ground.'],
        ],
        line: 'With hey, ho, the wind and the rain … for the rain it raineth every day.', from: 'tn', cut: true, tags: ['song', 'melancholy', 'comedy'],
      },
    ],
  },
  river: {
    is: /^boat \|/i, name: 'the tide', frame: 6, tags: ['river', 'fortune'],
    first: ['Time and tide tarry for no man.'],
    looks: [
      {
        see: 'An hour ago it would have carried him to Greenwich for nothing. Now he must row.',
        like: [
          ['a chance in war'],
          ['a feast', 'A feast. He has come in with the cheese.'],
          ['an offer', 'An offer of marriage. She said yes on Tuesday, to someone else.'],
        ],
        line: 'There is a tide in the affairs of men, which, taken at the flood, leads on to fortune.', from: 'jc', tags: ['war', 'fortune', 'tragedy'],
      },
      {
        hour: [1],
        see: 'The sun gets under her oars, and for a moment a sixpenny wherry is gilded from end to end.',
        like: [
          ['a queen of Egypt'],
          ['a wedding', 'Another family’s wedding, heard through a wall.'],
          ['a bishop', 'A bishop visiting the poor.'],
        ],
        line: 'The barge she sat in, like a burnished throne, burned on the water.', from: 'ant', tags: ['queen', 'love', 'tragedy'],
      },
    ],
  },
  // Outside London (src/country/). Each of these is asked for by name, by
  // whatever stands in the field.
  flock: {
    is: /^animal \| sheep at pasture/i, name: 'the flock', tags: ['sheep', 'pastoral', 'nature'],
    first: ['He that makes himself a sheep, the wolf will eat him.'],
    looks: [
      {
        show: 'cropping',
        see: 'She tears at the grass, moves her nose a few inches, and tears again. She has been at it since daybreak and has got as far as here.',
        like: [
          ['a king’s idea of a holiday'],
          ['a copying clerk', 'A copying clerk. Head down, line after line, until the light goes.'],
          ['a long sermon', 'A long sermon. It goes forward, but you have to watch closely to see it.'],
        ],
        line: 'So many hours must I tend my flock; so many hours must I take my rest; so many hours must I contemplate.', from: '3h6', tags: ['king', 'time', 'history'],
      },
      {
        show: 'headsUp', fits: among,
        see: 'One of them looked up at you, and then they all did. Not one of them has decided what to do about it.',
        like: [
          ['the Romans, waiting for a master'],
          ['the pit', 'The pit, when a stranger laughs in the wrong place.'],
          ['a jury', 'A jury, once its foreman has made up his mind.'],
        ],
        line: 'I know he would not be a wolf, but that he sees the Romans are but sheep.', from: 'jc', tags: ['crowd', 'court', 'tragedy'],
      },
    ],
  },
  kine: {
    is: /^animal \| cattle at pasture/i, name: 'the cow', tags: ['cattle', 'pastoral'],
    first: ['Many a good cow has a bad calf.'],
    looks: [
      {
        show: 'licking',
        see: 'She puts out her tongue and cleans her nose with it, one side and then the other. In law she and all her kind are called neat.',
        like: [
          ['a small boy with a dirty face'],
          ['an alderman', 'An alderman after the second course, when he thinks the ladies have gone.'],
          ['a scholar', 'A scholar explaining a joke. Thorough, and in no hurry.'],
        ],
        line: 'We must be neat; not neat, but cleanly, captain: and yet the steer, the heifer, and the calf are all call’d neat.', from: 'wt', tags: ['childhood', 'comedy'],
      },
    ],
  },
  grazer: {
    is: /^horse \| a horse at grass/i, name: 'the horse at grass', tags: ['horse', 'pastoral'],
    first: ['While the grass grows, the steed starves.'],
    looks: [
      {
        show: 'cropping',
        see: 'The grass is short in October. He pulls at it, gets a little, and pulls again. Nobody has told him when he will be sent for.',
        like: [
          ['a prince who was promised the crown'],
          ['a suitor at court', 'A suitor at Court. Turned out to feed on promises, and not enough of those.'],
          ['a poet', 'A poet with a noble patron. He is well spoken of, and his ribs show.'],
        ],
        line: 'Ay, sir, but while the grass grows—the proverb is something musty.', from: 'ham', tags: ['court', 'melancholy', 'tragedy'],
      },
    ],
  },
  scarecrow: {
    is: /\| a scarecrow/i, name: 'the scarecrow', frame: 1.9, hour: [0, 1], tags: ['autumn', 'folly'],
    first: ['Fine clothes do not make a gentleman.'],
    looks: [
      {
        show: 'perch', fits: (m) => m.perched,
        see: 'He has stood here since the wheat was sown, in somebody’s old coat and hat. The crow on his arm has got used to him.',
        like: [
          ['a law that nobody enforces'],
          ['the ghost in a play', 'The ghost in a play, by the second week. The boys in front no longer move their stools.'],
          ['a churchwarden', 'A churchwarden on a Sunday. The arms go out, and the boys go on with their game.'],
        ],
        line: 'We must not make a scarecrow of the law, setting it up to fear the birds of prey, and let it keep one shape till custom make it their perch, and not their terror.', from: 'mm', tags: ['law', 'comedy'],
      },
    ],
  },
  pond: {
    is: /\| a horse pond/i, name: 'the pond', frame: 3.4, tags: ['water', 'autumn'],
    first: ['Still waters run deep.'],
    looks: [
      {
        show: 'mantle',
        see: 'It is green from one side to the other and nothing moves on it. It could be fathoms deep. The carter says it comes up to his axle.',
        like: [
          ['a man who hopes to be thought wise'],
          ['an old quarrel', 'An old quarrel in a village. It has closed over, and nobody puts a stick in it.'],
          ['a green gown', 'A green velvet gown at Court. Very smooth, and not paid for.'],
        ],
        line: 'There are a sort of men whose visages do cream and mantle like a standing pond.', from: 'mv', tags: ['folly', 'comedy'],
      },
    ],
  },
  mill: {
    is: /\| a post mill/i, name: 'the windmill', hour: [0, 1], tags: ['wind', 'work'],
    first: ['No mill, no meal.'],
    looks: [
      {
        see: 'The sails go round and the whole house shakes on its one leg. The miller lives with that all day, and talks over it.',
        like: [
          ['better company than a Welsh wizard'],
          ['a preacher', 'A preacher at Paul’s Cross. A great deal of arm, and he goes as the wind goes.'],
          ['a marriage', 'A long marriage. They have not heard each other since Lammas.'],
        ],
        line: 'I had rather live with cheese and garlic in a windmill, far, than feed on cates and have him talk to me in any summer house in Christendom.', from: '1h4', tags: ['comedy', 'history'],
      },
    ],
  },
  london: {
    is: /^prospect \| london/i, name: 'London', hour: [0, 1], tags: ['city', 'time'],
    first: ['London, thou art the flower of cities all.'],
    looks: [
      {
        see: 'From out here you can cover it with one hand, the roofs and Paul’s and everybody you know.',
        like: [
          ['a play when it is over'],
          ['a belly', 'A belly. Every beast on these roads is walking toward it.'],
          ['a quarrel next door', 'A quarrel in the next house. You can hear that it goes on, and you are out of it.'],
        ],
        line: 'The cloud-capp’d towers, the gorgeous palaces, the solemn temples, the great globe itself, yea, all which it inherit, shall dissolve.', from: 'tmp', tags: ['time', 'dream', 'ruin'],
      },
    ],
  },
  tree: {
    is: /^(fruit )?tree \|/i, name: 'the tree', frame: 5, tags: ['tree', 'autumn'],
    first: ['A tree is known by its fruit.'],
    looks: [
      {
        show: 'fall',
        see: 'They are coming down one at a time. By All Hallows the boughs will be bare, and you will see right through.',
        like: [
          ['an abbey after King Harry'],
          ['a head of hair', 'Your own head, in another ten years.'],
          ['a playhouse', 'A playhouse in plague time.'],
        ],
        line: 'Bare ruined choirs, where late the sweet birds sang.', from: 'son', tags: ['time', 'ruin', 'verse'],
      },
    ],
  },
  weeds: {
    is: /nettles and docks|weeds/i, name: 'the weeds', frame: 1.2, tags: ['weeds', 'garden'],
    first: ['Ill weeds grow apace.'],
    looks: [
      {
        show: 'corner',
        see: 'There was a bed here once, with brick round it. You can still find the corner.',
        like: [
          ['the world, to a prince in black'],
          ['a memory', 'Your grandfather, trying for a name.'],
          ['a play', 'A play after the clown has been at it.'],
        ],
        line: '’Tis an unweeded garden that grows to seed; things rank and gross in nature possess it merely.', from: 'ham', tags: ['melancholy', 'court', 'tragedy'],
      },
    ],
  },
  marigold: {
    is: /marigold/i, name: 'the marigolds', frame: 0.62, lift: 0.2, tags: ['flowers', 'garden'],
    first: ['As yellow as gold.'],
    looks: [
      {
        show: 'opening', hour: [0],
        see: 'It shut last evening with the sun. Now it opens, and there is water in it.',
        like: [
          ['a shepherdess giving flowers'],
          ['a shop', 'A shop with a good reason to be shut.'],
          ['a maid of honour', 'A maid of honour. She was told to look pleased.'],
        ],
        line: 'The marigold, that goes to bed with th’ sun and with him rises weeping.', from: 'wt', tags: ['love', 'pastoral', 'comedy'],
      },
    ],
  },
  washing: {
    is: /linen drying|\| washing|laundress|whitster/i, name: 'the washing', tags: ['linen', 'comedy'],
    first: ['As white as snow.'],
    looks: [
      {
        see: 'Sheets and shirts and somebody’s smock, and nobody watching them.',
        like: [
          ['a rogue’s holiday'],
          ['ghosts', 'Ghosts. The smock is the most dreadful.'],
          ['a family', 'A family with nobody in it.'],
        ],
        line: 'The white sheet bleaching on the hedge, with, hey! the sweet birds, O, how they sing!', from: 'wt', tags: ['theft', 'song', 'comedy'],
      },
      {
        show: 'buck',
        see: 'The buck-basket has its pole through it, ready for two men to lift. It would hold a third.',
        like: [
          ['a fat lover, escaping'],
          ['a coffin', 'A coffin, on the way to a cheaper parish.'],
          ['a Christmas box', 'A present. Nobody will say from whom.'],
        ],
        line: 'If he be of any reasonable stature, he may creep in here; and throw foul linen upon him, as if it were going to bucking.', from: 'wiv', tags: ['trick', 'love', 'comedy'],
      },
    ],
  },
  paper: {
    is: /^writing \|/i, name: 'the paper', frame: 0.6, tags: ['writing'],
    first: ['Pens may blot, but they cannot blush.'],
    looks: [
      {
        show: 'sheet',
        see: 'A clean sheet. Fourpence a quire, and anything might be on it.',
        like: [
          ['a poet’s airy nothing'],
          ['fresh snow', 'Fresh snow in the yard. You would rather someone else went first.'],
          ['a witness', 'A witness who has been told to say nothing.'],
        ],
        line: 'The poet’s pen turns them to shapes, and gives to airy nothing a local habitation and a name.', from: 'mnd', tags: ['poet', 'dream', 'comedy'],
      },
    ],
  },
  glove: {
    is: /^(glover|leather-seller|haberdasher)/i, name: 'the glove', person: true, tags: ['trade', 'wit', 'comedy'],
    first: ['There is nothing like leather.'],
    looks: [
      {
        show: 'glover', frame: 0.6,
        see: 'It is kid leather. He turns it inside out over his thumb, and the seams are as neat as the front.',
        like: [
          ['a sentence, to a good wit'],
          ['a courtier', 'A courtier. He goes on either hand.'],
          ['your father', 'Your father at his bench in Henley Street. He never could leave a seam alone.'],
        ],
        line: 'A sentence is but a chev’ril glove to a good wit. How quickly the wrong side may be turned outward!', from: 'tn', tags: ['wit', 'comedy'],
      },
    ],
  },
  dyer: {
    is: /dyer|clothworker|bolts of cloth|lengths of silk|weaver/i, name: 'the cloth', frame: 0.85, tags: ['cloth', 'trade'],
    first: ['Cut your coat after your cloth.'],
    looks: [
      {
        show: 'cloth',
        see: 'That is the dyer’s thumb, on the white, where he took hold of it. He washes before he eats, and the bread is blue.',
        like: [
          ['a player and his trade'],
          ['a spy', 'A spy who has been too long at it.'],
          ['a gamester', 'A gamester. It never comes off the fingers.'],
        ],
        line: 'My nature is subdued to what it works in, like the dyer’s hand.', from: 'son', tags: ['theatre', 'shame', 'verse'],
      },
    ],
  },
  stocks: {
    is: /\| the stocks/i, name: 'the stocks', tags: ['law', 'fortune'],
    first: ['Pride goes before, and shame comes after.'],
    looks: [
      {
        frame: 1.1,
        see: 'The holes are worn smooth where a hundred ankles have been. They all went home afterwards.',
        like: [
          ['Fortune’s wheel, at the bottom'],
          ['a school bench', 'A school bench. The learning goes in at the same end.'],
          ['a marriage bed', 'A marriage bed, according to the man in the alehouse.'],
        ],
        line: 'Fortune, good night: smile once more, turn thy wheel!', from: 'lr', tags: ['fortune', 'servant', 'tragedy'],
      },
    ],
  },
  shut: {
    is: /^house.* \| .*(shut.?up|red cross|visited)|\| a shut/i, name: 'the shut-up house', flat: true, tags: ['plague', 'death'],
    first: ['Lord have mercy upon us.'],
    looks: [
      {
        frame: 1.5,
        see: 'The cross is in red oil, a foot high, and the lock is on the outside. The paper asks the Lord for mercy, since nobody else is coming in.',
        like: [
          ['a letter that was never delivered'],
          ['a playhouse', 'A playhouse with the bill still up.'],
          ['a ship', 'A ship in sight of land that may not come in.'],
        ],
        line: 'Where the infectious pestilence did reign, seal’d up the doors, and would not let us forth.', from: 'rom', tags: ['plague', 'fate', 'tragedy'],
      },
    ],
  },
  football: {
    is: /\| a football/i, name: 'the football', frame: 1, tags: ['game', 'comedy'],
    first: ['It is all in the game.'],
    looks: [
      {
        frame: 0.5,
        see: 'There is the print of one side’s boot on it, and the print of the other’s. It has done nothing to either of them.',
        like: [
          ['a servant with two masters'],
          ['a new play', 'A new play, among friends.'],
          ['Scotland', 'Scotland, between France and us.'],
        ],
        line: 'Am I so round with you, as you with me, that like a football you do spurn me thus?', from: 'err', tags: ['servant', 'twins', 'comedy'],
      },
    ],
  },
  bowls: {
    is: /\| a bowl$/i, name: 'the bowls', frame: 1.4, tags: ['game', 'thought'],
    first: ['He that bowls must stoop.'],
    looks: [
      {
        show: 'pebble',
        see: 'It was running straight for the jack until it met this pebble, which is no bigger than a pea.',
        like: [
          ['a thought at midnight'],
          ['a bill in the Lords', 'A bill in the Lords. Nobody opposed it.'],
          ['a first line', 'The first line of a play, on the way to the second.'],
        ],
        line: 'To sleep, perchance to dream—ay, there’s the rub.', from: 'ham', tags: ['death', 'dream', 'tragedy'],
      },
    ],
  },
  player: {
    is: /^(?!player and poet).*\bplayers?\b/i, name: 'the player', person: true, tags: ['theatre'],
    first: ['All the world is a stage. Everybody says so.'],
    looks: [
      {
        show: 'player', frame: 0.8,
        see: 'The playhouses have been shut since summer. He bows to you as the Duke of Milan, and asks for twopence.',
        like: [
          ['one man in seven ages'],
          ['a king in exile', 'A king in exile. The manners are the last thing to go.'],
          ['a scarecrow', 'A scarecrow in October. The clothes have outlasted the harvest.'],
        ],
        line: 'And one man in his time plays many parts, his acts being seven ages.', from: 'ayl', tags: ['theatre', 'time', 'comedy'],
      },
    ],
  },
  queen: {
    is: /queen of england/i, name: 'the Queen', person: true, tags: ['court', 'queen'],
    first: ['God save the Queen.'],
    looks: [
      {
        frame: 0.8,
        see: 'She is sixty, and she stands under the weight of all that gold and pearl. Nobody else may look tired before she does.',
        like: [
          ['a king who cannot sleep'],
          ['a candle at noon', 'A candle at noon. Nobody will be the one to say so.'],
          ['a painting', 'A painting. There are orders about who may finish it.'],
        ],
        line: 'Uneasy lies the head that wears a crown.', from: '2h4', tags: ['king', 'age', 'history'],
      },
    ],
  },

  // Books on the stalls. Each of these is a book he is known or thought to
  // have used, and it was in print by October 1593.
  romeus: {
    is: /romeus and juliet/i, name: 'an old poem of two lovers', frame: 0.5, tags: ['book', 'love'],
    first: ['An old tale. They die.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'romeus',
        see: 'They are married by counsel of a friar, and have three months together before anything goes wrong.',
        like: [
          ['Give them less than a week'],
          ['Let them live', 'Let them live, and marry, and quarrel about money. It is a comedy after all.'],
          ['Blame the friar', 'Blame the friar, as the poem does. The yard would like that, and it would be a smaller play.'],
        ],
        line: 'A pair of star-cross’d lovers take their life.', from: 'rom', tags: ['love', 'fate', 'tragedy'],
      },
    ],
  },
  holinshed: {
    is: /holinshed/i, name: 'the Chronicles', frame: 0.6, tags: ['book', 'king', 'history'],
    first: ['A great many kings, in order.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'holinshed',
        see: 'A Scottish lord meets three women on the road. They tell him his future, and he believes them. It is half a page.',
        like: [
          ['Give him a wife'],
          ['Cut the women', 'Cut the women. Then he has only himself to blame, and nobody to look at.'],
          ['Set it in Kent', 'Set it in Kent, where people know the roads.'],
        ],
        line: 'Yet do I fear thy nature; it is too full o’ th’ milk of human kindness to catch the nearest way.', from: 'mac', tags: ['marriage', 'murder', 'tragedy'],
      },
      {
        show: 'leir',
        see: 'An old British king has three daughters, and will ask which of them loves him best. He loses his land by it, and over the leaf he gets it back.',
        like: [
          ['Do not let him get it back'],
          ['Give him a son', 'Give him a sensible son. It would be over by the second act.'],
          ['Make him wise', 'Make him wise from the start. Then he would not do it.'],
        ],
        line: 'How sharper than a serpent’s tooth it is to have a thankless child!', from: 'lr', tags: ['family', 'king', 'tragedy'],
      },
    ],
  },
  plutarch: {
    is: /noble grecians/i, name: 'Plutarch’s Lives', frame: 0.6, tags: ['book', 'rome', 'history'],
    first: ['Great men, two by two.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'plutarch',
        see: 'They have stabbed him at the foot of a statue, in three and twenty places. Over the leaf two men make speeches about it.',
        like: [
          ['Write both speeches'],
          ['Begin with the stabbing', 'Begin with the stabbing, and spend four acts being sorry.'],
          ['Keep them silent', 'Keep them silent and let the statue speak.'],
        ],
        line: 'Friends, Romans, countrymen, lend me your ears; I come to bury Caesar, not to praise him.', from: 'jc', tags: ['speech', 'crowd', 'tragedy'],
      },
    ],
  },
  ovid: {
    is: /ovid|metamorphos/i, name: 'Golding’s Ovid', frame: 0.5, tags: ['book', 'love'],
    first: ['Everyone turns into something.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'ovid',
        see: 'Two lovers whisper through a crack in a wall. Over the leaf there is a lion, and a mistake about a veil.',
        like: [
          ['Give it to weavers and joiners to act'],
          ['Play it straight', 'Play it straight. Somebody in the yard will laugh at the wall.'],
          ['Cut the lion', 'Cut the lion. The ladies would thank you.'],
        ],
        line: 'The most lamentable comedy and most cruel death of Pyramus and Thisbe.', from: 'mnd', tags: ['theatre', 'comedy'],
      },
    ],
  },
  rosalynde: {
    is: /rosalynde/i, name: 'Lodge’s Rosalynde', frame: 0.5, tags: ['book', 'pastoral'],
    first: ['Shepherds, sighing in turn.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'rosalynde',
        see: 'She will dress as a page, she says, with a rapier at her side, and nobody will know her. Her own lover is waiting in the forest.',
        like: [
          ['Let her teach him how to love'],
          ['Tell him at once', 'Tell him at once, and use the forest for something else.'],
          ['Add a lion', 'Add a lion. Lodge has one. It does not help.'],
        ],
        line: 'Men have died from time to time, and worms have eaten them, but not for love.', from: 'ayl', tags: ['love', 'disguise', 'comedy'],
      },
    ],
  },
  scot: {
    is: /discovery of witchcraft/i, name: 'Scot on witchcraft', frame: 0.5, tags: ['book', 'fairies'],
    first: ['There are no such things. He gives five hundred pages of them.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'scot',
        see: 'Robin Goodfellow, who swept the house at midnight for a bowl of milk. Scot says that nobody fears him now.',
        like: [
          ['Let him do the talking'],
          ['Prove Scot right', 'Prove Scot right. A play in which nothing happens in the night.'],
          ['Hang the milkmaid', 'Hang the milkmaid. It has been done, and lately.'],
        ],
        line: 'Shall we their fond pageant see? Lord, what fools these mortals be!', from: 'mnd', tags: ['dream', 'love', 'comedy'],
      },
    ],
  },
  bright: {
    is: /treatise of melancholy/i, name: 'a book on melancholy', frame: 0.5, tags: ['book', 'melancholy'],
    first: ['It is the black bile.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'bright',
        see: 'The melancholy man, says Bright, is doubtful before he acts, and long about it, and has terrible dreams.',
        like: [
          ['Make him a prince with something to do'],
          ['Cure him', 'Cure him in the second act with borage and cheerful company.'],
          ['Make him the clown', 'Make him the clown. All the good ones are.'],
        ],
        line: 'How weary, stale, flat, and unprofitable seem to me all the uses of this world!', from: 'ham', tags: ['court', 'death', 'tragedy'],
      },
    ],
  },
  arcadia: {
    is: /arcadia/i, name: 'Sidney’s Arcadia', frame: 0.6, tags: ['book', 'pastoral'],
    first: ['A gentleman’s book. There is a great deal of it.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'arcadia',
        see: 'In the middle of it, in a storm, a blind king is led out by the son he wronged.',
        like: [
          ['Keep it for another old man’s story'],
          ['Give him back his sight', 'Give him back his sight. Sidney’s sister would prefer it.'],
          ['Lose the rain', 'Lose the rain. You cannot do rain in the afternoon.'],
        ],
        line: 'I have no way, and therefore want no eyes; I stumbled when I saw.', from: 'lr', tags: ['family', 'king', 'tragedy'],
      },
    ],
  },
  scotland: {
    is: /news from scotland/i, name: 'the news from Scotland', frame: 0.5, tags: ['book', 'witches'],
    first: ['Witches. They confessed to all of it.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'scotland',
        see: 'Two hundred of them put to sea in sieves, it says, to drown the King of Scots.',
        like: [
          ['Give one of them a grudge'],
          ['Count them again', 'Count them again. It was nearer sixty, and they had wine.'],
          ['Save the king', 'Save the king. He would like that, if he were ever our king.'],
        ],
        line: 'But in a sieve I’ll thither sail, and, like a rat without a tail, I’ll do, I’ll do, and I’ll do.', from: 'mac', tags: ['witch', 'sea', 'tragedy'],
      },
    ],
  },
  euphues: {
    is: /euphues/i, name: 'Euphues', frame: 0.5, tags: ['book', 'wit'],
    first: ['Everybody wrote like this for ten years.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'euphues',
        see: 'Every sentence has a weight at each end. The finest cloth is soonest eaten by moths, and so on, for two hundred pages.',
        like: [
          ['Put it in a fat man’s mouth'],
          ['Write like it', 'Write like it. It is very good for the arms.'],
          ['Pity him', 'Pity Lyly. He has been waiting on the Queen for a place since he wrote it.'],
        ],
        line: 'For though the camomile, the more it is trodden on, the faster it grows, yet youth, the more it is wasted, the sooner it wears.', from: '1h4', tags: ['drink', 'king', 'comedy'],
      },
    ],
  },
  groatsworth: {
    is: /groatsworth/i, name: 'Greene’s last pamphlet', frame: 0.5, tags: ['book', 'envy'],
    first: ['An upstart crow. That is you.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'groatsworth',
        see: 'An upstart crow, he calls you, beautified with our feathers. He has been dead a year, and it still sells.',
        like: [
          ['Remember one word of it'],
          ['Buy every copy', 'Buy every copy. Then they would print more.'],
          ['Answer him', 'Answer him. The dead always have the last word, and he has had his.'],
        ],
        line: 'That’s an ill phrase, a vile phrase; ‘beautified’ is a vile phrase.', from: 'ham', tags: ['envy', 'wit', 'comedy'],
      },
    ],
  },
  tamburlaine: {
    is: /tamburlaine/i, name: 'Tamburlaine', frame: 0.5, tags: ['book', 'marlowe'],
    first: ['The loudest book on the stall.'],
    ask: 'What do you owe him?',
    looks: [
      {
        show: 'tamburlaine',
        see: 'It does not say who wrote it. Everyone knows. Kit Marlowe has been dead since the end of May.',
        like: [
          ['One line, with his own words in it'],
          ['An elegy', 'An elegy. Somebody better born will want to write that.'],
          ['Five shillings', 'Five shillings. He would not have paid it either.'],
        ],
        line: 'Dead shepherd, now I find thy saw of might: ‘Who ever loved that loved not at first sight?’', from: 'ayl', tags: ['grief', 'love', 'verse'],
      },
    ],
  },
  essais: {
    is: /\| essais/i, name: 'Montaigne’s Essays', frame: 0.5, tags: ['book', 'french'],
    first: ['A Frenchman, on himself.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'essais',
        see: 'There is a country over the sea, he says, with no magistrates, no riches, no contracts and no work.',
        like: [
          ['Strand an old lord there'],
          ['Move there', 'Move there. There would be nobody to charge for admission.'],
          ['Show it to the Mayor', 'Show it to the Lord Mayor. He could say which of the four he would miss.'],
        ],
        line: 'No kind of traffic would I admit; no name of magistrate; letters should not be known.', from: 'tmp', tags: ['island', 'power', 'comedy'],
      },
    ],
  },
  venus: {
    is: /venus and adonis/i, name: 'your own book', frame: 0.5, tags: ['book', 'love'],
    first: ['Your own. Sixpence.'],
    looks: [
      {
        show: 'venus',
        see: 'Somebody has read it standing up, as far as the straw. They have set it back with the edges straight, so that nobody will know.',
        like: [
          ['a first child'],
          ['a daughter', 'A daughter seen dancing. You would like to know with whom.'],
          ['a confession', 'A confession, set in a very clear type.'],
        ],
        line: 'But if the first heir of my invention prove deformed, I shall be sorry it had so noble a godfather.', from: 'ven', tags: ['writing', 'patron', 'verse'],
      },
    ],
  },
  book: {
    is: /^book/i, name: 'the books', frame: 0.7, tags: ['book'],
    first: ['Of making many books there is no end.'],
    looks: [],
  },
}

// The subject a thing in the world belongs to, or null. `thing` is its card.
const known = new WeakMap()
export function subjectOf(thing) {
  let found = known.get(thing)
  if (found !== undefined) return found
  // One ware has a name of its own. What it is like goes by its kind.
  const { kind, name } = thing.base || thing
  const text = kind + ' | ' + name
  // A painted Crow over a door is not a crow, and a person is known by the
  // calling and not by the name.
  found = kind === 'Sign' ? null : Object.keys(subjects).find((key) => subjects[key].is.test(subjects[key].person ? kind : text)) || null
  known.set(thing, found)
  return found
}
