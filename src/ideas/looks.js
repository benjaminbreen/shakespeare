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
        see: 'You touch one of his horns and he draws it in. It is a long time before he puts it out again.',
        like: [
          ['a lover, who is easily hurt'],
          ['a debtor who hears a foot on the stair', 'A debtor hides in the same way when he hears a foot on the stair.'],
          ['a schoolboy', 'A schoolboy shrinks like that when the master asks him a question.'],
        ],
        line: 'Love’s feeling is more soft and sensible than are the tender horns of cockled snails.', from: 'lll', tags: ['love', 'comedy'],
      },
      {
        show: 'snailRest', frame: 0.22,
        see: 'He has crossed half a leaf since you came, and left a shining trail behind him. Now he has stopped to rest.',
        like: [
          ['a boy walking to school'],
          ['an alderman in a procession', 'An alderman in a procession goes just as slowly, and expects everyone to wait.'],
          ['the Fleet river', 'The Fleet is so choked with filth that it hardly moves either.'],
        ],
        line: 'Then the whining schoolboy, with his satchel and shining morning face, creeping like snail unwillingly to school.', from: 'ayl', tags: ['childhood', 'comedy'],
      },
      {
        frame: 0.19,
        see: 'He carries his house on his back. Nobody can turn him out of it.',
        like: [
          ['an old man who should have kept his house'],
          ['a man who owes no rent', 'He is better off than most of the parish, who must pay their rent every quarter.'],
          ['a soldier in heavy armour, safe and slow', 'A soldier in full armour is as safe as that, and nearly as slow.'],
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
        see: 'She looks at you and goes on chewing. She has nothing to do and nothing to be afraid of.',
        like: [
          ['a quiet life, which a king might envy'],
          ['a bishop at dinner', 'A bishop eats his dinner with the same calm.'],
          ['a judge who is hearing a long case', 'A judge listens to a long case with the same blank face.'],
        ],
        line: 'Gives not the hawthorn bush a sweeter shade to shepherds looking on their silly sheep than doth a rich embroidered canopy to kings that fear their subjects’ treachery?', from: '3h6', tags: ['king', 'history'],
      },
      {
        show: 'unbought', fits: among,
        see: 'She is thin in the leg, and nobody has made an offer for her. The other sheep take no notice.',
        like: [
          ['a sick man who has given up hope'],
          ['a poet at a rich man’s table', 'A poet at a rich man’s table is left alone in the same way.'],
          ['an unmarried aunt', 'An unmarried aunt stands apart like that at a wedding.'],
        ],
        line: 'I am a tainted wether of the flock, meetest for death, the weakest kind of fruit drops earliest to the ground.', from: 'mv', tags: ['melancholy', 'death', 'tragedy'],
      },
      {
        show: 'fleece',
        see: 'Her wool has grown back since the shearing in June. This time she is going to the butcher.',
        like: [
          ['a gentle king, robbed and then killed'],
          ['a congregation', 'The parson takes a tenth of all that his people have, and comes back for it every year.'],
          ['a crowd that pays and comes back', 'The players take their pennies on Monday, and on Thursday they come back with more.'],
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
        see: 'Her calf was taken away this morning. She lifts her head and calls, looking the way it went.',
        like: [
          ['a king who could not save his friend'],
          ['a mother whose son is going to the wars', 'A mother calls like that after a son who is going to the wars.'],
          ['a preacher', 'A preacher near the end of his hour says the same word again, and louder.'],
        ],
        line: 'And as the dam runs lowing up and down, looking the way her harmless young one went, and can do naught but wail her darling’s loss.', from: '2h6', tags: ['grief', 'king', 'tragedy'],
      },
      {
        show: 'stopped', fits: (m) => m.body?.female === false,
        see: 'He has stopped with his head low. He can smell the slaughterhouse, and he will not go on.',
        like: [
          ['a good man led to his death'],
          ['a bridegroom', 'Some bridegrooms stop like that at the church door.'],
          ['a boy on his first day at school', 'A boy stops like that at the school door, when he can hear the others inside.'],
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
        see: 'It has been lying on one side in the road, and that side is covered in mud.',
        like: [
          ['a drunken man asleep in the street'],
          ['a man who has been in a fight', 'He has lost the fight, and his coat shows which side he fell on.'],
          ['a child who was told to keep clean', 'A child who has been told to keep clean comes home looking like that.'],
        ],
        line: 'O monstrous beast! how like a swine he lies!', from: 'shr', tags: ['drink', 'comedy'],
      },
      {
        show: 'crusty',
        see: 'It has rooted a crust out of the dirt, and is very pleased with it.',
        like: [
          ['a man who has lived like a beast'],
          ['a scholar who has found a good line', 'A scholar is as pleased when he finds a good line in an old book.'],
          ['a suitor', 'A suitor at Court waits for years, and is glad of any small favour.'],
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
        see: 'He can go only as far as his chain. He has worn a circle in the ground by walking round and round.',
        like: [
          ['a tyrant with nowhere left to run'],
          ['a clerk', 'A clerk goes from his bed to his desk and back again, and never any farther.'],
          ['a prisoner walking round his cell', 'A prisoner walks round his cell like that, and knows every foot of it.'],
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
        see: 'You hold out your hand. He sniffs at it and loses interest.',
        like: [
          ['a dog who will not weep at a parting'],
          ['a great lord', 'A great lord looks at you once, sees that you are nobody, and turns away.'],
          ['a gentleman who will not like the play', 'He has paid for a stool on the stage, and he will not look as if he likes the play.'],
        ],
        line: 'I think Crab my dog be the sourest-natured dog that lives.', from: 'tgv', tags: ['family', 'comedy'],
      },
      {
        show: 'warder', fits: inTheOpen,
        see: 'He comes up close and stares at you, as if you needed his leave to pass.',
        like: [
          ['a beadle, or any man in office'],
          ['a rich man’s porter', 'A rich man’s porter looks at every poor visitor like that.'],
          ['a player king with no real power', 'A player king has no real power either. He stands as if he had, and people believe it.'],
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
        see: 'She puts a paw out to the fish and takes it back. She wants it, but she does not want to wet her foot.',
        like: [
          ['a man who wants a crown and dares not take it'],
          ['a buyer at a stall', 'A buyer asks the price, goes away, and comes back to ask it again.'],
          ['a shy man who comes to propose and goes home', 'A shy man comes to the door to propose, and goes home again without knocking.'],
        ],
        line: 'Letting “I dare not” wait upon “I would,” like the poor cat i’ th’ adage?', from: 'mac', tags: ['ambition', 'marriage', 'tragedy'],
      },
      {
        show: 'sitting', fits: (m) => !!m.body?.sits,
        see: 'She is only sitting there. Some men cannot bear to be near a cat, and they cannot say why.',
        like: [
          ['a hatred without a reason'],
          ['a stranger in a village', 'A stranger does no harm, and people cross the road to keep away from him.'],
          ['a man you owe money to', 'When you owe a man money, you begin to walk on the other side of the street.'],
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
        see: 'The wheel is as high as your chest. On the flat a boy could hold it. On a hill it would drag him down with it.',
        like: [
          ['a great lord who is about to fall'],
          ['a quarrel', 'A quarrel is easy to stop at the beginning. Later it carries everyone along with it.'],
          ['a loan that grows too big to pay', 'A loan is easy to manage at first. Then the interest grows faster than you can pay it.'],
        ],
        line: 'Let go thy hold when a great wheel runs down a hill, lest it break thy neck with following it.', from: 'lr', tags: ['loyalty', 'servant', 'tragedy'],
      },
      {
        hour: [1],
        fits: (m) => !!m.head,
        see: 'It is evening, and the horse wants to be home. He would gallop there if the load would let him.',
        like: [
          ['a bride who longs for the night'],
          ['a schoolboy in his last lesson', 'In the last hour of lessons a schoolboy can think only of the door.'],
          ['a traveller', 'A traveller walks faster when he sees the smoke of his own town.'],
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
        see: 'He is an ordinary horse, worth about four pounds. In a battle a man might give everything he had for him.',
        like: [
          ['a king who has lost his horse in a battle'],
          ['an old coat', 'Nobody values an old coat until the snow comes.'],
          ['a second son whom nobody notices', 'Nobody takes much notice of a second son until the first one falls sick.'],
        ],
        line: 'A horse! A horse! My kingdom for a horse!', from: 'r3', tags: ['king', 'war', 'history'],
      },
      {
        // One that is standing, and nobody on his back.
        show: 'oneEar', fits: (m) => !!m.body?.again && (m.beast?.state === 'parked' && !m.beast.spot?.mounted || m.beast?.kind === 'tied'),
        see: 'The inn has bad beans and plenty of fleas. He stands with one ear forward and one ear back, waiting to leave.',
        like: [
          ['a carrier complaining about his inn'],
          ['a guest who is glad to leave', 'A guest at a bad inn is just as glad to leave in the morning.'],
          ['a servant', 'A servant stands like that when two people call him at once.'],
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
        see: 'They say that a swan sings when it is about to die. This one opens his bill, looks at you, and shuts it again.',
        like: [
          ['a son at his father’s deathbed'],
          ['a player who has lost his line', 'A player who has forgotten his line opens his mouth, and nothing comes.'],
          ['a witness', 'A witness opens his mouth to answer, and then thinks better of it.'],
        ],
        line: 'I am the cygnet to this pale faint swan, who chants a doleful hymn to his own death.', from: 'jn', tags: ['death', 'king', 'history'],
      },
      {
        show: 'afloat',
        see: 'There is one white swan on all that water, and nothing else near it.',
        like: [
          ['Britain, alone in the sea'],
          ['a star', 'The first star of the evening looks as small, and as much alone.'],
          ['a newcomer to a great city', 'A newcomer to a great city feels like that on his first day.'],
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
        see: 'One goose hisses, and the rest join in. Most of them have not seen what the trouble is.',
        like: [
          ['men who are brave only in a crowd'],
          ['a jury', 'In a jury one man speaks up, and the rest agree with him.'],
          ['the crowd that hisses a new play', 'One man hisses a new play, and soon the whole yard is hissing.'],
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
        see: 'He crows, and then looks about him as if he had made the sun come up.',
        like: [
          ['a trumpet that wakes the day'],
          ['an author who is proud of himself', 'Some authors believe that nothing good was written before them.'],
          ['an usher', 'A gentleman usher calls out a lord’s name as proudly as if it were his own.'],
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
        see: 'The cock bird bows and turns in front of the hen. She goes on eating.',
        like: [
          ['a man who wants to be married'],
          ['an ambassador waiting for an answer', 'An ambassador bows to everyone at Court, and waits weeks for an answer.'],
          ['a shopkeeper', 'A shopkeeper bows to a lady who has only come in out of the rain.'],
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
        see: 'It drops on the drying ground and flies off with a rag in its claws, to line its nest.',
        like: [
          ['a thief who steals linen'],
          ['a bailiff who comes for a debt', 'When a man cannot pay his debts, the bailiff carries off his sheets too.'],
          ['a new wife', 'A new wife carries home anything that will make the house warmer.'],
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
        see: 'It has croaked four times from the roof, and each time the sound was lower.',
        like: [
          ['a bad omen over a house'],
          ['a creditor under your window', 'A creditor waits under your window and calls your name again and again.'],
          ['a bass singer', 'A bass singer tries one low note after another before the service.'],
        ],
        line: 'The raven himself is hoarse that croaks the fatal entrance of Duncan under my battlements.', from: 'mac', tags: ['murder', 'omen', 'tragedy'],
      },
    ],
  },
  gull: {
    is: /\| .*gulls?/i, name: 'the gulls', tags: ['gull', 'river', 'comedy'],
    first: ['People who are easily cheated are called gulls.'],
    looks: [
      {
        see: 'It has got hold of a fish’s head that the other gulls had finished with, and flies off delighted.',
        like: [
          ['a man fooled by a false love letter'],
          ['a young man who pays too much', 'A young man new to London pays too much for everything, and is pleased with all of it.'],
          ['a poet', 'A lord promises a poet forty shillings, and the poet tells everyone before he is paid.'],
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
        see: 'The robin, or ruddock, is said to cover the unburied dead with leaves. This one is carrying a leaf.',
        like: [
          ['a mourner at a grave'],
          ['a housewife before her guests come', 'A housewife is as busy as that on the day before her guests come.'],
          ['a sexton', 'A sexton covers the dead too, and is paid for it.'],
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
        see: 'The whole web shines in the light. The fly saw the light, and did not see the threads.',
        like: [
          ['a woman’s golden hair, in a painting'],
          ['a contract that nobody has read to the end', 'A man signs a contract because the first line looks good, and does not read the rest.'],
          ['a flatterer', 'A flatterer says something pleasant first, and asks for money afterwards.'],
        ],
        line: 'A golden mesh t’entrap the hearts of men faster than gnats in cobwebs.', from: 'mv', tags: ['love', 'painting', 'comedy'],
      },
      {
        see: 'A small round-backed spider sits in the web and waits. He can feel every thread from there.',
        like: [
          ['a crook-backed duke who wants the crown'],
          ['a usurer who waits for men to come to him', 'A usurer does not need to go out. The people who owe him money come to him.'],
          ['a playhouse book-keeper', 'The book-keeper sits at the side of the stage, and no player goes on without him.'],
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
        see: 'One wing is already burnt, and still it flies back to the candle.',
        like: [
          ['a suitor who chooses badly'],
          ['a gamester who goes back to lose again', 'A gamester loses his money, and goes back to win it again.'],
          ['a maker of plays', 'A maker of plays is hissed one afternoon, and begins another play the next morning.'],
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
        see: 'Your foot comes down an inch away from it. It stops for a moment, and then walks on.',
        like: [
          ['a creature that feels death as much as we do'],
          ['a carrier', 'A carrier meets flooded roads and broken bridges, and goes on with his journey.'],
          ['a poor man whom the great do not see', 'Great men nearly crush a poor man, and never know that he was there.'],
        ],
        line: 'And the poor beetle that we tread upon in corporal sufferance finds a pang as great as when a giant dies.', from: 'mm', tags: ['death', 'mercy', 'tragedy'],
      },
      {
        hour: [1, 2],
        show: 'beetleHum',
        see: 'It opens its black wing-cases and flies, with a long low hum that makes you sleepy.',
        like: [
          ['a bell that rings for the night'],
          ['a long sermon on a hot day', 'A long sermon on a hot day has the same sound.'],
          ['an old man', 'An old man tells a story that everyone has heard before, and they fall asleep.'],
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
        see: 'His skin is ugly, and people say that it is poisonous. Then he opens his eye, and it shines like gold.',
        like: [
          ['bad luck that does you good'],
          ['a miser with gold hidden in the house', 'A miser looks poor and ragged, and has gold hidden in the house.'],
          ['an old book', 'A book in a dirty cover may have the best poem in the shop.'],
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
        see: 'It has eaten its way into the apple and cannot find the way out. Now it is furious.',
        like: [
          ['a woman with a sharp tongue'],
          ['an heir who has spent all his money', 'A young heir spends all his money, and then is angry that it is gone.'],
          ['a glutton', 'A glutton eats until he is ill, and then blames the cook.'],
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
        see: 'It has settled on your hand. You could catch it by closing your fingers, but you let it sit there.',
        like: [
          ['a small boy playing with a butterfly'],
          ['a poet in the hands of his patron', 'A patron could ruin a poet as easily as that, and the poet has to trust him.'],
          ['good luck', 'Good luck comes to you by itself, and goes if you grasp at it.'],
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
        see: 'It has stopped behind the sack with one foot lifted, and is listening to you.',
        like: [
          ['a man hiding behind a curtain'],
          ['a thief', 'A thief stands as still as that when he hears the watchman.'],
          ['a maidservant who hears her own name', 'A maidservant stops outside a door like that when she hears her own name.'],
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
        see: 'Some bees go out, some come home, and some guard the door. Each one has its own work.',
        like: [
          ['a well-ordered kingdom'],
          ['the Custom House', 'At the Custom House every cargo is stopped and looked over before it may go in.'],
          ['a playhouse before a play', 'An hour before a play begins, everyone in the playhouse is busy with something.'],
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
        see: 'He has stopped with his hammer in the air to hear his neighbour’s story. The iron is going cold.',
        like: [
          ['a man who hears news of war'],
          ['a schoolboy who hears a drum go by', 'A schoolboy forgets his lesson when somebody goes past the window with a drum.'],
          ['a statue', 'He could not stand more still if he had been carved in stone.'],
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
        see: 'He ran out to tell the news with his shears still in his hand, and his slippers on the wrong feet.',
        like: [
          ['a man frightened by a rumour of war'],
          ['a bridegroom who has overslept', 'A bridegroom who has overslept runs to church like that.'],
          ['a scholar', 'A scholar thinks so hard about his books that he forgets how to dress himself.'],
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
        see: 'He tips up the box to show you how much is left. It is empty.',
        like: [
          ['a man poor enough to sell poison'],
          ['a promise from a courtier, with nothing in it', 'A courtier’s promise looks well from the outside, and there is nothing in it.'],
          ['your own purse', 'Your own purse has been empty since the playhouses were shut.'],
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
        see: 'A drop falls from your finger into the pail. You could never find that same drop again.',
        like: [
          ['a man looking for his lost brother'],
          ['a secret that you cannot get back', 'Once you have told a secret, you cannot get it back.'],
          ['a penny lent to a friend', 'A penny lent to a friend is soon lost among his other pennies.'],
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
        see: 'Both arms are wrapped round a torn coat to keep it shut. It does not stop the shivering.',
        like: [
          ['the poor, whom a king never thinks about'],
          ['an old church', 'The wind blows through that coat as it blows through a church with broken windows.'],
          ['a rich man who has lost his money', 'A rich man could lose his money, and be standing here by the winter.'],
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
        see: 'For a penny he will show you his scar. For twopence he will tell you how he got it.',
        like: [
          ['an old man remembering a battle'],
          ['a relic', 'Before the abbeys were shut, monks took money to show a saint’s bone, and told its story too.'],
          ['a gentleman with a new coat of arms', 'A man may buy himself a coat of arms, and a story to go with it.'],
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
        see: 'If a thief will not stop, he says, the watch should let him go, and thank God that they are rid of him.',
        like: [
          ['a foolish constable in a comedy'],
          ['a doctor who cannot cure a man', 'A doctor who cannot cure a man goes home too, and is still paid.'],
          ['the Privy Council', 'The Council talks about Spain, and decides to wait until next year.'],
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
        see: 'He has dug up a skull. He goes on singing while he rubs the earth off it.',
        like: [
          ['a prince, holding the skull of a man he knew'],
          ['a gardener', 'A gardener digs as cheerfully as that, and sings at his work.'],
          ['an innkeeper with a bed ready for everyone who comes', 'An innkeeper has a bed ready for everyone who comes, and so does a sexton.'],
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
        see: 'He sold a field to pay for those sleeves, and a wood to pay for the hat. He looks to see that they still sit well.',
        like: [
          ['men who sell their land to go to war'],
          ['a snail with his house on his back', 'A snail also carries everything he owns on his back.'],
          ['a bill of sale', 'His clothes are a list of everything that he has sold.'],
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
        see: 'He is holding a fly by one wing. He does not mean to be cruel. He only wants to see what it will do.',
        like: [
          ['the gods, who play with us'],
          ['a physician', 'A physician may try a new medicine on a poor man first, to see what it does.'],
          ['a schoolmaster with a sentence', 'A schoolmaster takes a sentence apart until there is no life left in it.'],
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
        see: 'She has the last rosebud of the year. It will not open, because a worm has eaten into it.',
        like: [
          ['a girl who hides her love'],
          ['a letter', 'A letter may look closed when somebody has already opened it and read it.'],
          ['a great family deep in debt', 'A great family may be deep in debt, and the neighbours see only the fine windows.'],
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
        see: 'One prisoner is let out as far as the gate to beg for all the others. The money box is locked, and he has no key.',
        like: [
          ['a king in a prison cell'],
          ['an apprentice', 'An apprentice is bound for seven years, and counts the days until he is free.'],
          ['a bird caged at a shop door', 'A caged bird at a shop door can see the whole street, and cannot fly into it.'],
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
        see: 'He blows on his broth to cool it. That makes him think of the wind, and of his ship, and he puts down the spoon.',
        like: [
          ['a storm that could sink his ship'],
          ['a father whose daughter is late', 'A father cannot eat when his daughter is late home.'],
          ['a player', 'A player cannot eat his dinner when he has a new part that afternoon.'],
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
        see: 'The deed is written on the skin of a lamb. He points to the line that takes away somebody’s house.',
        like: [
          ['a rebel who hates lawyers'],
          ['a wolf', 'A wolf takes a lamb. This man has used a lamb’s skin to take a house.'],
          ['a surgeon before he cuts', 'A surgeon also shows you the place before he cuts.'],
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
        see: 'The picture shows a fish that came ashore and sang. Five justices have signed their names to say that it is true.',
        like: [
          ['a pedlar who lies to sell his songs'],
          ['a history book', 'Histories of England have pictures too, and some of them are no truer.'],
          ['a miracle that pilgrims paid to see', 'Before the abbeys were shut, pilgrims paid to see wonders like this one.'],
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
        see: 'He wipes one hand clean before he shakes yours. The other is still bloody.',
        like: [
          ['men who call a murder a sacrifice'],
          ['a barber', 'A barber lets blood too, and talks politely while he does it.'],
          ['two gentlemen who shake hands before a fight', 'Two gentlemen will shake hands before they try to kill each other.'],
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
        see: 'The loaf is still hot where you broke it. The wheat had to be ground, sifted, left to rise and baked, and none of that could be hurried.',
        like: [
          ['a courtship that takes time'],
          ['a play', 'A play needs time as well, though the players want it by Friday.'],
          ['a case in the Court of Chancery', 'A case in Chancery takes years, and you may get nothing at the end of it.'],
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
        see: 'The big fish on the slab has a smaller one in its mouth.',
        like: [
          ['rich men, who swallow up the poor'],
          ['gossip', 'A small piece of gossip is forgotten as soon as there is a bigger one.'],
          ['a school, where big boys bully small ones', 'In a school the big boys bully the small ones.'],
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
        see: 'The side that faces the street is red. You turn it round, and a worm has eaten into it.',
        like: [
          ['a villain with a pleasant face'],
          ['a portrait that the lady has paid for', 'A painter shows a lady’s best side, because she is paying him.'],
          ['a dedication', 'A poet praises an earl in the front of his book, and complains of him at home.'],
        ],
        line: 'A goodly apple rotten at the heart. O, what a goodly outside falsehood hath!', from: 'mv', tags: ['lies', 'villain', 'comedy'],
      },
      {
        show: 'seasons',
        see: 'This kind was hard in August and ripe last week. By Sunday it will be going soft.',
        like: [
          ['people, who ripen and then grow old'],
          ['a joke', 'A joke is good for about a week, and then everyone has heard it.'],
          ['a fashion that is soon over', 'A new fashion in hats is over by the time you can afford one.'],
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
        see: 'People carry rosemary at weddings and at burials, to show that they will remember. It is all sold from the same bunch.',
        like: [
          ['a girl mad with grief, giving out flowers'],
          ['a black doublet', 'A black doublet will also do for a wedding or a burial.'],
          ['a fiddler who plays at weddings and burials', 'A fiddler is hired for weddings and for wakes, and plays the same tunes slower.'],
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
        see: 'Cut an onion and you will weep like a widow. The tears are real, but you are not sad.',
        like: [
          ['a man who is not sorry that his wife is dead'],
          ['a player', 'A player can weep on the stage every afternoon, and eat a good supper afterwards.'],
          ['an heir who weeps and has counted the money', 'An heir weeps at the burial, and has already counted the money.'],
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
        see: 'One cup makes a man want to dance. A few more, and he cannot stand up.',
        like: [
          ['a friend who leads you on and lets you fall'],
          ['a patron who praises you and does not pay', 'A patron encourages you to write, and then does not pay you.'],
          ['the stage', 'The stage lets a man talk like a king, and pays him less than a cook.'],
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
        see: 'It is a small flame, but you can see it from the far end of the lane.',
        like: [
          ['a good deed in a wicked world'],
          ['an alehouse', 'The lantern at an alehouse brings men in from all the streets near it.'],
          ['a wife who waits for her husband', 'A wife leaves a light in the window until her husband comes home.'],
        ],
        line: 'How far that little candle throws his beams! So shines a good deed in a naughty world.', from: 'mv', tags: ['goodness', 'night', 'comedy'],
      },
      {
        show: 'light',
        see: 'You light a candle end from it. The flame is weak, and any draught could put it out.',
        like: [
          ['a player’s short hour on the stage'],
          ['an old man', 'An old man may be well in the morning and dead by night.'],
          ['a rumour passed from one man to another', 'You can pass on a flame and still have it yourself, and it is the same with a rumour.'],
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
        see: 'The moon has changed its shape since Thursday. It changes every night, so a man should not swear by it.',
        like: [
          ['a lover who may change his mind'],
          ['a fashion', 'The fashion in sleeves changes every month as well.'],
          ['a company of players in a bad winter', 'A company grows and shrinks too. In a bad winter half of the men leave.'],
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
        see: 'That cloud has one great hump. A moment ago it had two, and a neck.',
        like: [
          ['a camel'],
          ['a weasel', 'It is long and low in the back, so a weasel would do as well.'],
          ['a whale', 'It is big enough to be a whale. If a prince said so, everyone would agree with him.'],
        ],
        line: 'Do you see yonder cloud that’s almost in shape of a camel?', from: 'ham', tags: ['prince', 'madness', 'comedy'],
      },
      {
        show: 'castle',
        see: 'It looked like a castle with a gate. The wind has blown away the gate and most of the wall.',
        like: [
          ['a great man who has lost everything'],
          ['a rich man’s money, when the lawyers have it', 'A rich man’s money goes the same way once the lawyers begin on his will.'],
          ['a new play', 'The Master of the Revels sends a play back with whole scenes cut out of it.'],
        ],
        line: 'Sometime we see a cloud that’s dragonish, a vapour sometime like a bear or lion.', from: 'ant', tags: ['war', 'loss', 'tragedy'],
      },
      {
        show: 'city',
        see: 'A minute ago the clouds looked like a whole city. Now there is only sky.',
        like: [
          ['a play, when it is over'],
          ['a promise', 'A promise of money looks solid until you try to spend it.'],
          ['a dream, after breakfast', 'You wake from a dream and know all of it, and by breakfast it is gone.'],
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
        see: 'The whole western sky has turned gold. It will be dark in a few minutes.',
        like: [
          ['an ageing man, seen by someone young'],
          ['a playhouse on its last day before it is shut', 'The playhouse was never so full as on the last day before it was shut.'],
          ['a rich uncle', 'Everyone comes to see a rich uncle when he is near his end.'],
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
        see: 'The rain falls as softly on you as it does on the Queen.',
        like: [
          ['mercy, which is given freely'],
          ['gossip', 'Gossip gets into every house, however tightly the doors are shut.'],
          ['a tax that falls on everyone', 'A tax falls on rich and poor alike, and the poor feel it more.'],
        ],
        line: 'It droppeth as the gentle rain from heaven upon the place beneath.', from: 'mv', tags: ['mercy', 'law', 'comedy'],
      },
      {
        see: 'It rained on the way here, and it will rain on the way home. You find that you are walking in time to it.',
        like: [
          ['a clown’s sad song'],
          ['a long marriage', 'A long marriage has many wet days, and people learn to put up with them.'],
          ['a Lent sermon', 'A Lent sermon is long and grey, and we are told that it does us good.'],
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
        see: 'An hour ago the tide would have carried him down to Greenwich. He waited too long, and now he must row against it.',
        like: [
          ['a chance that must be taken at once'],
          ['a feast to which a guest comes late', 'A guest who comes late to a feast gets only the cheese.'],
          ['an offer of marriage', 'A man waits too long to propose, and she marries someone else.'],
        ],
        line: 'There is a tide in the affairs of men, which, taken at the flood, leads on to fortune.', from: 'jc', tags: ['war', 'fortune', 'tragedy'],
      },
      {
        hour: [1],
        see: 'The evening sun shines on the oars, and for a moment a cheap wherry looks as if it were made of gold.',
        like: [
          ['a queen in a golden barge'],
          ['a poor girl on her wedding day', 'A poor girl looks like a great lady on her wedding day.'],
          ['a player’s crown', 'A player’s crown is only gilded tin, and from the yard it looks real.'],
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
        see: 'She pulls at the grass, moves a step, and pulls again. She has done nothing else since daybreak.',
        like: [
          ['the quiet day that a king would like to have'],
          ['a clerk who copies one line after another', 'A copying clerk does one line after another until the light goes.'],
          ['a long sermon', 'A long sermon moves forward as slowly as that.'],
        ],
        line: 'So many hours must I tend my flock; so many hours must I take my rest; so many hours must I contemplate.', from: '3h6', tags: ['king', 'time', 'history'],
      },
      {
        show: 'headsUp', fits: among,
        see: 'One of them looked up at you, and then they all did. None of them knows what to do next.',
        like: [
          ['people who let a tyrant rule them'],
          ['the crowd at a play', 'When one person turns round at a play, everyone turns to see why.'],
          ['a jury that looks to its foreman', 'A jury looks to its foreman before it decides anything.'],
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
        see: 'She cleans her nose with her tongue. The law calls all cattle “neat”, and “neat” also means clean.',
        like: [
          ['a small boy who is told to wipe his nose'],
          ['an alderman who thinks that nobody is looking', 'An alderman licks his fingers like that when he thinks that nobody is looking.'],
          ['a cook', 'A cook licks the spoon clean in the same way.'],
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
        see: 'The grass is short in October. He pulls at it, gets very little, and pulls again.',
        like: [
          ['a prince still waiting for the crown'],
          ['a suitor at Court', 'A suitor at Court lives on promises, and goes hungry.'],
          ['a poet who is praised and not paid', 'A poet with a noble patron is often praised and seldom paid.'],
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
        see: 'It was put here to frighten the birds, in somebody’s old coat and hat. Now a crow is sitting on its arm.',
        like: [
          ['a law that nobody enforces'],
          ['the ghost in an old play', 'A stage ghost frightens people in the first week. By the second week they are used to him.'],
          ['a churchwarden', 'A churchwarden shouts at the boys every Sunday, and they no longer listen.'],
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
        see: 'Green scum covers the whole pond, so that it looks deep. The carter says the water only comes up to his axle.',
        like: [
          ['a solemn man who wants to be thought wise'],
          ['an old quarrel that somebody may stir up', 'In a village an old quarrel may look forgotten, until somebody stirs it up.'],
          ['a velvet gown', 'A fine velvet gown can hide the fact that its owner has no money.'],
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
        see: 'The sails turn, and the whole mill shakes and creaks. The miller has to shout to be heard.',
        like: [
          ['a man who will not stop talking'],
          ['a preacher', 'A preacher at Paul’s Cross waves his arms like that.'],
          ['an old couple who do not hear it now', 'An old married couple may live in a noise like that, and not hear it any more.'],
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
        see: 'From here you can hide the whole city behind one hand, with St Paul’s and everyone you know.',
        like: [
          ['a dream that will vanish one day'],
          ['a hungry belly that is never full', 'Every cow and sheep on these roads is walking to London to be eaten.'],
          ['a quarrel next door', 'A quarrel in the next house is like that. You know that it is going on, and you are not part of it.'],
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
        see: 'The leaves are falling one at a time. By All Hallows the boughs will be bare.',
        like: [
          ['a ruined abbey'],
          ['your own head', 'Your own hair is going the same way.'],
          ['a playhouse', 'A playhouse in plague time is as empty as a bare tree.'],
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
        see: 'There was a garden bed here once, with bricks round it. Nobody has looked after it, and the weeds have covered it.',
        like: [
          ['the world, to a man in grief'],
          ['an old man’s memory', 'An old man can find one corner of a memory, and not the rest.'],
          ['a play that a clown has spoiled', 'A clown who adds his own jokes can bury a play in the same way.'],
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
        see: 'The marigold shuts at sunset and opens again at sunrise. There is dew on it this morning.',
        like: [
          ['a girl who wakes up weeping'],
          ['a shop', 'A shop also opens with the light, and shuts when the light goes.'],
          ['a courtier when the Queen is near', 'A courtier is cheerful when the Queen is near, and gloomy when she goes.'],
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
        see: 'Sheets, shirts and a smock have been hung out to dry, and nobody is watching them.',
        like: [
          ['an easy day for a thief'],
          ['ghosts, if you saw them in the dark', 'In the dark those sheets would look like ghosts.'],
          ['a family', 'You could count the whole family by the shirts that they have hung out.'],
        ],
        line: 'The white sheet bleaching on the hedge, with, hey! the sweet birds, O, how they sing!', from: 'wt', tags: ['theft', 'song', 'comedy'],
      },
      {
        show: 'buck',
        see: 'The basket for dirty linen has a pole through it, so that two men can carry it. It is big enough to hide a man.',
        like: [
          ['a fat lover who has to escape'],
          ['a coffin', 'Men carry a coffin in the same way.'],
          ['a rich man’s trunk with two servants', 'A rich man’s trunk also needs two servants to lift it.'],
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
        see: 'It is a clean sheet of paper. Nothing has been written on it yet.',
        like: [
          ['a poet, who makes something out of nothing'],
          ['fresh snow', 'It is like fresh snow in a yard. You do not want to be the first to spoil it.'],
          ['a witness in court, who will not speak', 'A witness who will not speak tells you as little as this does.'],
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
        see: 'He turns a kid glove inside out over his thumb. The leather is so soft that it is no trouble to do.',
        like: [
          ['words, which a clever man can twist'],
          ['a courtier who changes sides', 'A courtier can change sides as easily as that.'],
          ['your father', 'Your father made gloves in Henley Street, and he did this to look at the seams.'],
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
        see: 'The dyer has left a blue thumbprint on the white cloth. His hands are stained from the work, and no washing gets them clean.',
        like: [
          ['a player, who is marked by his trade'],
          ['a spy, who can never stop pretending', 'A spy pretends for so long that he cannot stop.'],
          ['a gamester', 'A gamester plays for so long that he cannot leave off.'],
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
        see: 'The holes are worn smooth by all the people who have sat here. Each of them was let out in the end.',
        like: [
          ['a man waiting for his luck to turn'],
          ['a school bench', 'A school bench is worn smooth too, by boys who would rather be somewhere else.'],
          ['a church pew during a long sermon', 'A church pew also holds you for two hours, if the sermon is a long one.'],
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
        see: 'A red cross a foot high is painted on the door, and it is locked from the outside. There is plague in the house, and nobody may leave.',
        like: [
          ['a messenger who could not get out'],
          ['a playhouse', 'The playhouses are locked for the same reason.'],
          ['a ship with sickness aboard', 'A ship with sickness aboard has to wait outside the harbour.'],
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
        see: 'It has the boot marks of both sides on it. All of them have been kicking it.',
        like: [
          ['a servant who is beaten by everyone'],
          ['a new play that friends have read', 'When friends read a new play, each of them finds something to attack.'],
          ['Scotland', 'Scotland is kicked about between England and France.'],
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
        see: 'The bowl was rolling straight to the jack until it hit this small stone and turned aside. Bowlers call that a rub.',
        like: [
          ['a thought that stops a man'],
          ['a bill in Parliament', 'A bill in Parliament may be stopped by one small objection.'],
          ['one wrong word in a line', 'One wrong word in a line can stop you writing for a whole day.'],
        ],
        line: 'To sleep, perchance to dream—ay, there’s the rub.', from: 'ham', tags: ['death', 'dream', 'tragedy'],
      },
    ],
  },
  player: {
    is: /^(?!player and poet).*\bplayers?\b/i, name: 'the player', person: true, tags: ['theatre'],
    first: ['All the world is a stage.'],
    looks: [
      {
        show: 'player', frame: 0.8,
        see: 'The playhouses are shut, and he has no work. He bows to you as if he were the Duke of Milan, and asks for twopence.',
        like: [
          ['any man, who plays many parts in his life'],
          ['a king in exile, who has to borrow money', 'A king who has lost his throne keeps his manners, and has to borrow money.'],
          ['a scarecrow', 'He is dressed in a lord’s old clothes, and so are some scarecrows.'],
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
        see: 'She is sixty, and her gown is heavy with gold and pearls. She has to stand, and she must not look tired.',
        like: [
          ['a king who cannot sleep for worry'],
          ['a painting', 'No painter is allowed to show her as old as she is.'],
          ['a boy who plays a queen in a heavy gown', 'A boy who plays a queen must also stand still in a heavy gown.'],
        ],
        line: 'Uneasy lies the head that wears a crown.', from: '2h4', tags: ['king', 'age', 'history'],
      },
    ],
  },

  // Books on the stalls. Each of these is a book he is known or thought to
  // have used, and it was in print by October 1593.
  romeus: {
    is: /romeus and juliet/i, name: 'an old poem of two lovers', frame: 0.5, tags: ['book', 'love'],
    first: ['An old story of two lovers who die.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'romeus',
        see: 'In the poem a friar marries them in secret. They have three months together before anything goes wrong.',
        like: [
          ['Give them less than a week'],
          ['Let them live, and quarrel about money', 'If they lived it would be a comedy, and they would quarrel about money.'],
          ['Blame the friar', 'The poem blames the friar. The crowd would like that, but the lovers would matter less.'],
        ],
        line: 'A pair of star-cross’d lovers take their life.', from: 'rom', tags: ['love', 'fate', 'tragedy'],
      },
    ],
  },
  holinshed: {
    is: /holinshed/i, name: 'the Chronicles', frame: 0.6, tags: ['book', 'king', 'history'],
    first: ['A history of the kings of England and Scotland.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'holinshed',
        see: 'A Scottish lord meets three women on a road. They tell him that he will be king, and he believes them.',
        like: [
          ['Give him a wife who pushes him to do it'],
          ['Leave out the three women in the story', 'Without the three women he would have only himself to blame, but it would be a duller story.'],
          ['Let him refuse', 'If he did not believe them, there would be no play.'],
        ],
        line: 'Yet do I fear thy nature; it is too full o’ th’ milk of human kindness to catch the nearest way.', from: 'mac', tags: ['marriage', 'murder', 'tragedy'],
      },
      {
        show: 'leir',
        see: 'An old king of Britain asks his three daughters which of them loves him best. He loses his kingdom by it, and later he gets it back.',
        like: [
          ['Do not let him get it back'],
          ['Give him a sensible son to stop him', 'A sensible son would stop him, and the play would be over by the second act.'],
          ['Make him wise', 'A wise king would not ask the question at all.'],
        ],
        line: 'How sharper than a serpent’s tooth it is to have a thankless child!', from: 'lr', tags: ['family', 'king', 'tragedy'],
      },
    ],
  },
  plutarch: {
    is: /noble grecians/i, name: 'Plutarch’s Lives', frame: 0.6, tags: ['book', 'rome', 'history'],
    first: ['The lives of great Greeks and Romans, set side by side.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'plutarch',
        see: 'Caesar is stabbed twenty-three times beside a statue. Afterwards two men make speeches about it.',
        like: [
          ['Write both of the speeches'],
          ['Begin with the stabbing', 'If he dies in the first scene, there are four acts left and not enough to put in them.'],
          ['Leave the speeches out', 'Without the speeches nobody would know why the crowd turns against the murderers.'],
        ],
        line: 'Friends, Romans, countrymen, lend me your ears; I come to bury Caesar, not to praise him.', from: 'jc', tags: ['speech', 'crowd', 'tragedy'],
      },
    ],
  },
  ovid: {
    is: /ovid|metamorphos/i, name: 'Golding’s Ovid', frame: 0.5, tags: ['book', 'love'],
    first: ['Old stories of people who are turned into beasts and trees.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'ovid',
        see: 'Two lovers whisper through a crack in a wall. A lion tears her veil, he thinks that she is dead, and he kills himself.',
        like: [
          ['Give it to weavers and joiners to act'],
          ['Act it seriously, as the sad story it is', 'It is a sad story, but somebody in the yard would laugh at the wall.'],
          ['Leave out the lion', 'Without the lion there is no torn veil, and no reason for anyone to die.'],
        ],
        line: 'The most lamentable comedy and most cruel death of Pyramus and Thisbe.', from: 'mnd', tags: ['theatre', 'comedy'],
      },
    ],
  },
  rosalynde: {
    is: /rosalynde/i, name: 'Lodge’s Rosalynde', frame: 0.5, tags: ['book', 'pastoral'],
    first: ['A love story, set among shepherds.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'rosalynde',
        see: 'A young woman dresses as a page, with a rapier at her side. Her lover is in the forest, and he will not know her.',
        like: [
          ['Let her teach him how to love'],
          ['Let her tell him who she is', 'If she told him who she was, the story would end there.'],
          ['Bring on the lion', 'There is a lion in Lodge’s forest. It would be hard to bring one on to the stage.'],
        ],
        line: 'Men have died from time to time, and worms have eaten them, but not for love.', from: 'ayl', tags: ['love', 'disguise', 'comedy'],
      },
    ],
  },
  scot: {
    is: /discovery of witchcraft/i, name: 'Scot on witchcraft', frame: 0.5, tags: ['book', 'fairies'],
    first: ['A book to prove that there are no witches.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'scot',
        see: 'Robin Goodfellow was a spirit who swept the house at midnight for a bowl of milk. Scot says that nobody is afraid of him now.',
        like: [
          ['Bring him back, and let him make trouble'],
          ['Prove Scot right, and have no spirits in it', 'If there were no spirits in the play, nothing would happen in the night.'],
          ['Put a witch on trial', 'Three people were hanged for witches this year, and you do not want to make a play of that.'],
        ],
        line: 'Shall we their fond pageant see? Lord, what fools these mortals be!', from: 'mnd', tags: ['dream', 'love', 'comedy'],
      },
    ],
  },
  bright: {
    is: /treatise of melancholy/i, name: 'a book on melancholy', frame: 0.5, tags: ['book', 'melancholy'],
    first: ['A physician’s book about sadness.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'bright',
        see: 'Bright says that a melancholy man is slow to act, full of doubts, and troubled by terrible dreams.',
        like: [
          ['Make him a prince with something he must do'],
          ['Cure him with borage and cheerful company', 'The book would give him borage and cheerful company, and then there would be no play.'],
          ['Make him the clown', 'A sad clown is funny for one scene, and not for five acts.'],
        ],
        line: 'How weary, stale, flat, and unprofitable seem to me all the uses of this world!', from: 'ham', tags: ['court', 'death', 'tragedy'],
      },
    ],
  },
  arcadia: {
    is: /arcadia/i, name: 'Sidney’s Arcadia', frame: 0.6, tags: ['book', 'pastoral'],
    first: ['A long romance by Sir Philip Sidney, who died in the wars.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'arcadia',
        see: 'In the middle of it, in a storm, a blind king is led by the son he once wronged.',
        like: [
          ['Save it for another old man’s story'],
          ['Let the old king have his sight again', 'If the king could see again, people would not pity him so much.'],
          ['Leave out the storm', 'A storm is hard to make on a stage in daylight, but the scene would be weaker without it.'],
        ],
        line: 'I have no way, and therefore want no eyes; I stumbled when I saw.', from: 'lr', tags: ['family', 'king', 'tragedy'],
      },
    ],
  },
  scotland: {
    is: /news from scotland/i, name: 'the news from Scotland', frame: 0.5, tags: ['book', 'witches'],
    first: ['A pamphlet about the witch trials in Scotland.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'scotland',
        see: 'It says that two hundred witches put to sea in sieves, to drown the King of Scots.',
        like: [
          ['Give one of them a grudge'],
          ['Use all two hundred', 'No company has enough players for two hundred witches. Three would do.'],
          ['Drown the King of Scots', 'The King of Scots may be King of England one day, and he would not forgive you.'],
        ],
        line: 'But in a sieve I’ll thither sail, and, like a rat without a tail, I’ll do, I’ll do, and I’ll do.', from: 'mac', tags: ['witch', 'sea', 'tragedy'],
      },
    ],
  },
  euphues: {
    is: /euphues/i, name: 'Euphues', frame: 0.5, tags: ['book', 'wit'],
    first: ['Ten years ago everybody wrote like this.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'euphues',
        see: 'Every sentence is balanced, with a comparison in it. The finest cloth is soonest eaten by moths, it says, and so on for two hundred pages.',
        like: [
          ['Make a fat man talk like it, as a joke'],
          ['Write like it', 'It was the fashion ten years ago, and people would think you old-fashioned.'],
          ['Ask John Lyly how he would write it', 'John Lyly wrote it and was famous for it. He is still waiting for a place at Court.'],
        ],
        line: 'For though the camomile, the more it is trodden on, the faster it grows, yet youth, the more it is wasted, the sooner it wears.', from: '1h4', tags: ['drink', 'king', 'comedy'],
      },
    ],
  },
  groatsworth: {
    is: /groatsworth/i, name: 'Greene’s last pamphlet', frame: 0.5, tags: ['book', 'envy'],
    first: ['This is the book in which Robert Greene insults you.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'groatsworth',
        see: 'Greene calls you an upstart crow, “beautified with our feathers”. He has been dead a year, and people still buy it.',
        like: [
          ['Keep one word of it, to mock later'],
          ['Buy every copy', 'If you bought every copy, the printer would only print more.'],
          ['Write a book and answer him', 'He is dead, and nobody would admire you for arguing with him.'],
        ],
        line: 'That’s an ill phrase, a vile phrase; ‘beautified’ is a vile phrase.', from: 'ham', tags: ['envy', 'wit', 'comedy'],
      },
    ],
  },
  tamburlaine: {
    is: /tamburlaine/i, name: 'Tamburlaine', frame: 0.5, tags: ['book', 'marlowe'],
    first: ['The most famous play on the stall.'],
    ask: 'What do you owe him?',
    looks: [
      {
        show: 'tamburlaine',
        see: 'There is no author’s name on it, but everyone knows that Kit Marlowe wrote it. He was killed at the end of May.',
        like: [
          ['Put a line of his in a play'],
          ['Write an elegy for him, and sign it', 'He had friends of higher rank than you, and one of them will want to write it.'],
          ['Say nothing', 'He was accused of atheism before he died, and it is safer not to praise him yet.'],
        ],
        line: 'Dead shepherd, now I find thy saw of might: ‘Who ever loved that loved not at first sight?’', from: 'ayl', tags: ['grief', 'love', 'verse'],
      },
    ],
  },
  essais: {
    is: /\| essais/i, name: 'Montaigne’s Essays', frame: 0.5, tags: ['book', 'french'],
    first: ['A Frenchman writes about himself.'],
    ask: 'What would you do with it?',
    looks: [
      {
        show: 'essais',
        see: 'He tells of a country over the sea with no magistrates, no riches, no contracts and no work.',
        like: [
          ['Let an old lord on an island wish for it'],
          ['Move there', 'In a country with no money, nobody could pay to see a play.'],
          ['Show it to the Lord Mayor of London', 'The Lord Mayor would not like to hear of a country without magistrates.'],
        ],
        line: 'No kind of traffic would I admit; no name of magistrate; letters should not be known.', from: 'tmp', tags: ['island', 'power', 'comedy'],
      },
    ],
  },
  venus: {
    is: /venus and adonis/i, name: 'your own book', frame: 0.5, tags: ['book', 'love'],
    first: ['Your own poem. It costs sixpence.'],
    looks: [
      {
        show: 'venus',
        see: 'Somebody has stood here and read part of it. A straw marks the page where they stopped.',
        like: [
          ['a first child'],
          ['a daughter', 'A father watches his daughter dance, and worries about who is looking at her.'],
          ['a confession', 'Anyone who can read may now know what you think about love.'],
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
