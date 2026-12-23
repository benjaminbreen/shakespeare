// The book of people the walks share: names, trades, a few lines to say
// to Will and to each other, and the cries of those who sell. A place
// with its own people (Bankside, St Helen's) keeps its own lines and
// draws on this only for what it leaves out. src/town/folk.js makes the
// people from it.
//
// The names are the commonest in English parish registers of the later
// sixteenth century. October is the month for ploughing and sowing wheat,
// gathering apples and turning pigs into the woods for acorns (pannage).
// In 1593 the plague closed the London playhouses, and the weekly bills of
// mortality counted the dead.
import { personSeed, resident } from '../town/folk.js'

export const names = {
  male: [
    'John', 'William', 'Thomas', 'Richard', 'Robert', 'Henry', 'Edward', 'George', 'Nicholas',
    'Christopher', 'Francis', 'Edmund', 'Hugh', 'Walter', 'Roger', 'Ralph', 'Humphrey', 'Lawrence',
    'Peter', 'Matthew', 'Anthony', 'Gilbert', 'Stephen', 'Simon', 'Giles', 'Miles', 'Oliver', 'Bartholomew',
  ],
  female: [
    'Elizabeth', 'Joan', 'Margaret', 'Agnes', 'Alice', 'Anne', 'Mary', 'Katherine', 'Jane', 'Ellen',
    'Isabel', 'Dorothy', 'Bridget', 'Margery', 'Cicely', 'Frances', 'Grace', 'Susan', 'Ursula', 'Joyce',
    'Amy', 'Elinor', 'Avice', 'Lettice',
  ],
}

// Local keys persist when a stop moves or another neighbour arrives.
// Keep the old path phase draws in the scenery stream so the buildings
// beyond these people keep their existing seeds.
export function streetRows(place, detail) {
  const here = (key, kind, x, z, a, span) => ({
    key, kind, x, z, a, path: span ? { x: 0, z: span, phase: detail() * 6 } : null,
  })
  if (place === 'edge') return [
    here('road', 'woman', 2, 1.22, 0, 12),
    here('lane', 'porter', -3.16, -7.94, -0.6, 7),
    here('east', 'porter', 9.17, -11.57, 1),
    here('west', 'player', -4.2, -6.71, 1.34),
    here('south', 'woman', 3.35, 14.2, 2.18),
  ]
  if (place === 'village') return [
    here('stall', 'woman', -4.12, 2.66, -1.2),
    here('road', 'player', 1.11, 0, 1, 13),
    here('east', 'porter', 3.6, -15.31, 2.23),
    here('lane', 'woman', -2, -14, 0.2, 5),
  ]
  if (place === 'hamlet') return [
    here('green', 'woman', -3.97, -0.2, 0, 2),
    here('north', 'porter', 7.88, -14.04, 0.8),
    here('pond', 'porter', 5.08, 3.52, -0.63),
  ]
  return []
}

const shopTrades = {
  stationer: 'Stationer', mercer: 'Mercer', cloth: 'Draper', weaver: 'Weaver',
  goldsmith: 'Goldsmith', bakehouse: 'Baker', grocer: 'Grocer', potter: 'Potter',
  fruit: 'Fruit seller', fish: 'Fish seller',
}

// A counter or a bench has its own occupant. Leave both hands free for
// the table and keep the seller's trade tied to the shop sign.
export function indoorProfile(place, room, index) {
  const seed = personSeed(room.seed, room.id + '.' + index)
  const trade = shopTrades[room.trade]
  const rank = trade ? undefined : ['poor', 'artisan', 'citizen', 'merchant'][seed % 4]
  const profile = resident({ seed, place, trade, rank, indoors: true })
  return { ...profile, carry: 'none', aid: 'none' }
}

// Trades by figure. `job` picks the work pose and what is carried
// (src/town/trade.js): carrier, porter, apple, bread and sweep carry goods.
// `until` is the last hour they are out: 0 morning, 1 evening, 2 night.
const trades = {
  country: {
    porter: [
      { job: 'work', title: 'Ploughman', rank: 'poor', action: 'work', until: 1 },
      { job: 'work', title: 'Hedger', rank: 'poor', action: 'work', until: 1 },
      { job: 'carrier', title: 'Carter', until: 1 },
      { job: 'local', title: 'Swineherd', rank: 'poor', until: 1 },
      { job: 'porter', title: 'Labourer', action: 'work', until: 1 },
    ],
    woman: [
      { job: 'apple', title: 'Apple seller', action: 'call', until: 0 },
      { job: 'sweep', title: 'Goodwife', action: 'work', until: 1 },
      { job: 'work', title: 'Dairymaid', action: 'work', until: 0 },
      { job: 'bread', title: 'Baker’s wife', action: 'call', until: 0 },
      { job: 'local', title: 'Neighbour', until: 2 },
    ],
    player: [
      { job: 'local', title: 'Yeoman', until: 2 },
      { job: 'local', title: 'Churchwarden', rank: 'citizen', until: 1 },
      { job: 'carrier', title: 'Miller’s man', rank: 'servant', until: 1 },
    ],
  },
  town: {
    porter: [
      { job: 'porter', title: 'Porter', until: 1 },
      { job: 'carrier', title: 'Carrier', until: 1 },
      { job: 'work', title: 'Journeyman weaver', action: 'work', until: 1 },
      { job: 'local', title: 'Labourer', until: 2 },
    ],
    woman: [
      { job: 'apple', title: 'Apple seller', action: 'call', until: 0 },
      { job: 'bread', title: 'Baker’s wife', action: 'call', until: 0 },
      { job: 'sweep', title: 'Housewife', action: 'work', until: 1 },
      { job: 'work', title: 'Laundress', action: 'work', until: 1 },
      { job: 'local', title: 'Neighbour', until: 2 },
    ],
    player: [
      { job: 'local', title: 'Clerk', until: 1 },
      { job: 'local', title: 'Tailor', until: 1 },
      { job: 'local', title: 'Gentleman', until: 2 },
    ],
  },
}
trades.country.waterman = trades.town.waterman = [{ job: 'local', title: 'Waterman', until: 2 }]

// What one of them says when Will speaks to them: their line, Will's
// reply, and their answer.
const talk = {
  country: [
    ['The plough stuck again this morning.', 'What on?', 'Me, mostly.'],
    ['You’re from London.', 'How can you tell?', 'You’re looking at the cows.'],
    ['The squire wants his hedge mended.', 'Will you mend it?', 'When he mends my roof.'],
    ['We had a player through here once.', 'Was he any good?', 'He left before supper. So, no.'],
    ['Rain by tonight.', 'How do you know?', 'My knee says so. It’s never wrong.'],
    ['The pigs are in the wood for the acorns.', 'Do they come back?', 'Fatter than they went.'],
    ['The apples are all in.', 'A good year?', 'For the wasps.'],
  ],
  town: [
    ['They put the rent up at Michaelmas.', 'Will you move?', 'Where to? They put it up there too.'],
    ['The plague bill is down this week.', 'That’s good news.', 'Not for the sexton.'],
    ['The playhouses are shut for the sickness.', 'Not for ever.', 'Tell my brother. He played a queen.'],
    ['I walked to Moorfields for my washing.', 'Did you find it?', 'Someone else found it first.'],
    ['Do you know the time?', 'Near enough.', 'Then you know more than the church clock.'],
    ['My master says I’ll make a good tailor.', 'Will you?', 'He says it about the dog as well.'],
  ],
}

// What two friends say when they stop together, line about.
const meet = {
  country: [
    ['Morning.', 'Is it? I’ve been up since four.'],
    ['Heard about the miller?', 'Everyone’s heard about the miller.', 'Not this.'],
    ['How’s your mother?', 'Louder.'],
    ['Going to market?', 'If the cart holds.'],
    ['Where’s your husband?', 'At the alehouse, saying he’s at work.'],
  ],
  town: [
    ['The sickness is down this week.', 'God keep it down.'],
    ['How’s your mother?', 'Louder.'],
    ['Where’s your husband?', 'At the alehouse, saying he’s at work.'],
    ['Did you get your money?', 'Half of it.', 'Which half?', 'The half he spent.'],
    ['Cold this morning.', 'Colder in our house.'],
  ],
}

const cries = {
  apple: ['Pippins, fine pippins!', 'Ripe apples!'],
  bread: ['Hot bread!', 'New loaves!'],
  sweep: ['Brooms! New brooms!'],
}

// Lines the town speaks for anyone here: a greeting for Will from someone
// who has met him, friends passing, and a knock in the street.
export const voice = {
  source: 'commons',
  known: (s) => (s.memory.wrong ? 'Careful this time.' : s.memory.favour ? 'Good to see you again.' : 'Back again?'),
  met: (s, friend, period) => (period ? 'Evening, ' : 'Morning, ') + friend.name + '.',
  bump: (s, moving) =>
    !moving
      ? 'Sorry, I didn’t see you.'
      : s.memory.wrong > 1
        ? 'You again!'
        : s.humour === 'merry'
          ? 'Steady!'
          : s.humour === 'proud'
            ? 'Watch where you walk.'
            : 'Mind yourself!',
}

// The book of people for a walk in town or country.
export const commons = (setting) => ({
  names,
  trades: trades[setting],
  talk: talk[setting],
  meet: meet[setting],
  cries,
})

// The surveyed streets of the City and Southwark (src/london/townsfolk.js).
//
// The cries follow the kinds of goods and wording of the London cries
// collected in songs and prints around 1600: Orlando Gibbons's and Thomas
// Weelkes's 'Cries of London' and the woodcut sets of street sellers. The
// wording here is our own in that manner, not quoted from them. 'What do
// you lack?' is the shop apprentice's call that the plays of the 1590s and
// 1600s give again and again. 'Westward ho!' and 'Eastward ho!' were the
// watermen's calls for a fare up or down the river, as the titles of two
// plays of 1604-05 show. The bellman's call to hang out lights is our
// wording of the City's order that householders hang a lantern at the door
// on dark nights in winter. See src/london/notes/townsfolk.md.
export const street = {
  surnames: [
    'Smith', 'Taylor', 'Clarke', 'Wright', 'Baker', 'Cooke', 'Turner', 'Fletcher', 'Mason', 'Ward',
    'Bennett', 'Harrison', 'Johnson', 'Robinson', 'Hall', 'Green', 'Wood', 'Hill', 'Lee', 'Field',
    'Bird', 'Pratt', 'Gosling', 'Lambe', 'Pickering', 'Allen', 'Becke', 'Hewett', 'Cole', 'Nash',
    'Draper', 'Saunders', 'Barker', 'Freeman', 'Royden', 'Webbe', 'Crane', 'Tyler', 'Dawes', 'Marsh',
  ],
  // By job code (src/london/folk/kinds.js).
  cries: {
    shop: ['What do you lack?', 'What do you lack, sir? What is it you lack?', 'Come near, come near, and see.', 'What will you buy, mistress?'],
    mercer: ['Fine silks, fine taffetas! What do you lack?', 'Good satin, sir, the best in London.'],
    draper: ['Good kersey, good broadcloth! What do you lack?', 'Fine holland for your shirts!'],
    goldsmith: ['A ring, sir, for your sweetheart?', 'Plate new wrought! What do you lack?'],
    stationer: ['New books, new ballads, new almanacs!', 'What lack you, sir? A sermon or a merry tale?'],
    butcher: ['What do you lack? Good beef, good mutton!', 'Buy, buy! A fat loin of veal!', 'Here’s a joint for your dinner, mistress!'],
    fish: ['New fish, new fresh fish!', 'Fresh herrings, fresh!', 'Good whiting, good plaice!'],
    oyster: ['New Wallfleet oysters!', 'Oysters, oysters, fresh this morning!'],
    cook: ['Hot pies, hot!', 'Hot mutton pies, hot!', 'Ribs of beef, hot and roasted!'],
    vintner: ['Good Gascon wine, sir, step within.', 'A pint of claret to warm you?'],
    ironmonger: ['Nails, locks and hinges! What do you lack?', 'Good iron, sir, good Spanish iron!'],
    founder: ['Candlesticks and chafing dishes!', 'Good brass, sir, new cast.'],
    fletcher: ['Bows and shafts! Bowstrings!', 'A good yew bow, sir, for Finsbury Field?'],
    broker: ['Old doublets, good as new!', 'A cloak, sir? Worn but twice.'],
    apple: ['Pippins, fine pippins!', 'Ripe costards! Who buys my costards?'],
    bread: ['Hot bread!', 'New loaves!'],
    hawker: ['Hot codlings, hot!', 'Buy any garters, any points?', 'Small coal, small coal!', 'Buy a mat for your bed!', 'Ink, good ink!', 'Old shoes for some brooms!'],
    milk: ['Milk, maids, milk!', 'Buy my new milk!'],
    ballad: ['A new ballad of a monstrous fish!', 'A doleful ballad of the sickness, but a penny!', 'Come, buy a ballad, sung to a merry tune!'],
    water: ['Water, fresh water!', 'Who lacks water from the conduit?'],
    waterman: ['Oars! Oars! Westward ho!', 'Eastward ho! Sculls, sculls!', 'Oars, sir? Over the water?'],
    beggar: ['Good your worship, a penny for the poor!', 'Of your charity, masters, remember the poor!'],
    prisoner: ['Remember the poor prisoners of Ludgate!', 'Some bread for the poor debtors, for God’s sake!'],
    watch: ['Hang out your lights! A lantern and a whole candle!', 'Look to your fire and your locks!'],
    bell: ['Past nine of the clock, and a cold night.', 'Look well to your fire and your candle!'],
    tapster: ['Good ale, good beer! Step in, masters!', 'Anon, anon, sir!'],
  },
  // A person who has met Will before.
  known: {
    plain: ['Good morrow again, master.', 'You again, sir? Well met.', 'God give you good day, sir.'],
    player: ['Here’s the player again! No plays, I hear, while the sickness lasts.', 'The player! How do your company fare, with the playhouses shut?'],
    wrong: ['Keep your elbows to yourself this time, sir.', 'Mind where you walk. I remember you.', 'Not you again! Stand off.'],
    favour: ['God bless you, sir, for your kindness.', 'My friend! What may I do for you?', 'There goes an honest man. Good day, sir!'],
  },
  // A knock in the street, by rank of the one knocked.
  bump: {
    low: ['By your leave!', 'Hold hard, master!', 'Mind my load!'],
    mid: ['Have a care, sir!', 'Softly, softly!', 'What, are you blind?'],
    high: ['Out of my way, fellow!', 'Do you know whom you jostle?', 'Insolent knave!'],
    again: ['Again? Are you drunk this early?', 'Twice! Have you no eyes?'],
    still: ['Your pardon. I did not see you there.', 'Cry you mercy, sir.'],
  },
  met: { morning: ['Good morrow, ', 'God speed, ', 'Well met, '], evening: ['Good even, ', 'God give you good night, '] },
  // What one of them says when Will speaks to them, by kind.
  talk: {
    shop: ['What do you lack, sir? Walk in, walk in.', 'Trade is slow. The sickness keeps the country folk away.', 'Master’s within, if you want a bargain made.'],
    master: ['Rents up at Michaelmas and custom down. God mend it.', 'The parish wants another rate for the infected. As if I had it.', 'I knew a player once. He owed me four shillings.'],
    work: ['I can talk and work, but not well together.', 'Four years more of my indenture. Then a shop of my own, God willing.'],
    passer: ['The bill was up again at Paul’s this week. Some say it’s falling.', 'I must be at the market before the best is gone.', 'Good day to you. I cannot stay.'],
    porter: ['Make way! This is heavier than it looks.', 'Up from the quay, and down again. All day.'],
    water: ['A penny the tankard, sir, carried to your door.', 'The conduit runs slow today. There’s a long line of us.'],
    hawker: ['Will you buy? No? Then let me pass, master.', 'I’ve walked from Aldgate to Fleet Bridge and sold three.'],
    gentle: ['Good day.', 'Stand aside, fellow. Ah, a player, is it? I saw you once at the Theatre.'],
    servant: ['My master walks fast. Forgive me, sir.', 'I follow where he goes and carry what he buys.'],
    law: ['The term’s begun and every fool in England has a suit.', 'Michaelmas term. They say it may be moved out of London for the sickness.'],
    watch: ['Who goes there? Oh, it’s you. Get you home, sir.', 'Have you a light, sir? It’s an ill time to walk without one.'],
    beggar: ['God bless you, master, if you have a penny.', 'I was a soldier in the Low Countries. Look what it left me.'],
    prisoner: ['Ten pound I owe, and I’ll owe it till I die in here.', 'A penny for the box, sir. God reward you.'],
    waterman: ['Over the water, sir? The Rose is shut, but the bear garden is not.', 'A sculler is cheaper than oars, if you’re not proud.'],
    child: ['Are you a player? Say something!', 'My mother says I’m not to talk to strangers.'],
    preach: ['Repent! The sickness is God’s scourge for the sins of this City!', 'Will you hear the word, sir?'],
    searcher: ['Keep off, sir. This house is shut up by order.', 'We’re sworn to view the dead. Stand away.'],
    cutpurse: ['Good day, good day.', 'I’ve nothing to say to you, master.'],
    tapster: ['Anon, sir! Will you step in?', 'Small beer or double, sir?'],
  },
  // Outside London, by the same kinds, and for anyone with nothing of their own.
  country: {
    passer: ['Good day to you, master. You’re a good way out of your street.', 'The wheat’s in, and now the rooks want it out again.', 'It’s a mile to the City by the road and two by the footpath, and the footpath’s drier.', 'If you’re from London, stand off a little. No offence meant.', 'We had three houses shut up in August. None since, God be thanked.'],
    work: ['There’s ditching to do before the wet, and then hedging, and then it’s Christmas.', 'I’m threshing from now till Candlemas. You hear it in your sleep.', 'The hogs go to the acorns this week. It’s the best month of their lives.'],
    porter: ['Hay for the City, and dung for the fields on the way home. The horse knows no difference.', 'The road’s good till the first week of rain. After that God help the axle.'],
    hawker: ['I was up at four with these, and I’m to be in Cheapside by seven.', 'Milk, butter and eggs go in, and the same faces come home.'],
    master: ['Half my neighbours let their upper rooms to Londoners this summer. I’d not have it.', 'They say wheat will be dear by spring. I’m in no hurry to sell.'],
    gentle: ['Good day. You are on my father’s land, but never mind it.', 'We came out of the City in June, and shall go back when the bill is under a hundred.'],
    servant: ['My master’s gone ahead. He says country air is good for walking in, and I carry the bags.'],
    child: ['I’m scaring the birds. I get a penny a day.', 'Is it true that London has a lion?'],
    beggar: ['They whip you out of one parish and into the next, master. Have you a penny?'],
    tapster: ['Come in, come in. You’ll not see another house till Highgate.', 'The ale’s our own. So are the fleas, but we don’t charge for those.'],
  },
  // Two friends who stop to talk, line about.
  countryMeet: [
    ['Have you done sowing?', 'All but the low field. It’s under water.'],
    ['What did you get for the heifer?', 'Less than she ate.'],
    ['Is it true they’ve stopped the players?', 'Since the sickness. My wife’s glad, and my son’s not.'],
    ['Your hogs are in my garden again.', 'Then they have good sense.'],
    ['Will it rain?', 'It will when the hay’s out.'],
    ['There’s a man in the lane from London.', 'What does he want?', 'He’s looking at a sheep.'],
  ],
  meet: [
    ['How many this week?', 'Fewer than last week, the bill says. Hundreds still.', 'God keep us.'],
    ['Have you heard the playhouses stay shut till Christmas?', 'Good. Fewer cutpurses in the fields.'],
    ['Will you to Paul’s on Sunday?', 'If the preacher’s short.'],
    ['Your boy has run off again.', 'He’ll come back when he’s hungry.'],
    ['Coals are dear this winter.', 'Everything is dear but the dead.'],
    ['Did you pay the scavenger?', 'He was paid. The street was not swept.'],
    ['The court is at Windsor for the sickness.', 'And the court’s money with it.'],
    ['Is your master within?', 'Within and in a temper.'],
    ['A fine day.', 'Too fine for October. Mark me, it will rain.'],
    ['They have shut up the house by the church.', 'Whose house?', 'The cordwainer’s. Two children.'],
  ],
  // Talk afterwards about what happened in the street.
  gossip: {
    noise: [['What was that crash?', 'Some prentice dropped his master’s goods.'], ['Did you hear that?', 'I heard it. Half of Cheap heard it.']],
    chase: [['Did they take him?', 'Not they. Down an alley like an eel.'], ['A cutpurse, in broad day!', 'Look to your purse, then.']],
    fall: [['Did you see him go down?', 'Flat in the kennel, the poor soul.'], ['Somebody knocked him down.', 'Some gallant in a hurry.']],
    fight: [['What was the quarrel?', 'Who knows? Words, then fists.']],
  },
  // Short shouts.
  shout: {
    thief: ['My purse! Stop thief!', 'Thief! Cutpurse! Stop him!'],
    chase: ['Stop thief!', 'There he goes!', 'After him!'],
    drop: ['Take it, then, take it!'],
    away: ['He’s gone!', 'Lost him.'],
    caught: ['Here’s your purse, mistress!'],
    grab: ['Mine!', 'Quick, before she comes!'],
    scold: ['Leave those, you thieving brats!', 'Off! Those are mine!'],
    ball: ['To me! To me!', 'Kick it here!'],
    drive: ['Take your football to Finsbury Field!', 'Out of the street, you rogues, before I fetch the constable!'],
    help: ['Here, take my arm.', 'Are you hurt, friend?'],
    laugh: ['Ha! Look at him!', 'Down he goes!'],
    quarrel: [['This is my pitch.', 'Since when?', 'Since before you were breeched.'], ['Go cry somewhere else.', 'The street is the Queen’s, not yours.']],
    yield: ['Your worship.', 'By your leave, sir.'],
    rain: ['Under the pentice, quick!'],
    shut: ['Put up the shutters, boy.'],
  },
}

// The markets, fields and yards of the grounds layer (src/london/grounds.js),
// added to the street book above. The goods follow Stow's account of what
// each market sold; the cries and talk are our own wording in the manner of
// the Cries of London. "Fast!" was the archer's call to hold the shot.
Object.assign(street.cries, {
  herbs: ['Rosemary and bays! Thyme, sweet thyme!', 'Parsley, sage, good herbs for your pot!', 'Fresh sallets, fresh!'],
  meal: ['Good meal, good wheaten meal!', 'Fine flour, mistress, ground this week.'],
  poultry: ['Fat capons! Good hens!', 'A goose, mistress, a fat goose for Sunday!', 'Pigeons, young pigeons!'],
  dairy: ['New butter! New laid eggs!', 'Good Essex cheese! Butter, sweet butter!', 'Eggs, mistress, twelve a penny?'],
  wool: ['Good fleece, good Cotswold wool!'],
  leather: ['Good neat’s leather! Calf, fine calf!'],
  onions: ['Onions, good onions!', 'Ropes of onions! Good garlic!'],
  salt: ['White salt! Bay salt!'],
  oranges: ['Fine oranges, sweet oranges!', 'Oranges and lemons, fine oranges!'],
  hay: ['Good hay, sweet hay!'],
  water: ['Water! Fresh Thames water!', 'Who’ll have water?'],
})
Object.assign(street.talk, {
  stall: ['Look you, all fresh this morning.', 'Feel the weight of it, sir.', 'The market bell has not rung yet; I sell at my own price.'],
  flesh: ['A shoulder of mutton, sir? Killed yesterday at the shambles.', 'No flesh on Friday, sir, but Thursday’s a good day for beef.', 'The clerk of the market weighed it himself.'],
  cook: ['Hot pies and roast meat, sir! A penny the piece.', 'The best goose in Eastcheap, and the dearest.'],
  herbs: ['Rosemary keeps the plague off, so they say. Buy a sprig.', 'Rue and wormwood for the sickness, sir.'],
  meal: ['Corn is dear this year. Blame the rain, not me.', 'Ground at Stratford mill, sir, good and dry.'],
  poultry: ['Up from Essex before dawn, these hens.', 'Feel that breast, mistress. Fat as an alderman.'],
  dairy: ['I walked in from Islington with these eggs, and not one broke.', 'Butter, sir, from my own cow.'],
  wool: ['Spun or raw, sir? I have both.'],
  leather: ['Tanned in Bermondsey, sir. It will outlast your shoes.'],
  fish: ['Fresh off the boat this tide, sir.', 'Herrings for Friday, sir? A fish day, mind.'],
  onions: ['Onions from Flanders, sir, the sweetest.'],
  salt: ['Bay salt from France, for your fish and your flesh.'],
  oranges: ['Oranges, come up the river this week, sweet as honey.'],
  farrier: ['Hold his head, will you? He kicks.', 'Shoe him? Twopence, and he’ll go to York.'],
  hay: ['Good meadow hay, for your nag or your bed.'],
  customer: ['Too dear, too dear.', 'I came for a capon, not a lecture.', 'My mistress sent me for eggs.'],
  whitster: ['Mind the cloth, sir! Don’t tread on it.', 'Three days in the sun and it comes up white.', 'Fetch the water, Nan, it’s drying in streaks.'],
  cloth: ['Keep off the tenters, sir. That cloth is wet.', 'Stretch it straight and the searchers pass it.'],
  archer: ['Every man under sixty should shoot, the statute says.', 'A fair shot, that one. Two bows’ length short.', 'The bowyers would have us all buy new.'],
  gunner: ['The Tower gunners practise here, sir. Keep well back.', 'Powder is dear, so we fire seldom.'],
  looker: ['He’ll not hit the clout today.', 'My money’s on the tall one.'],
  sexton: ['Another three today. The ground won’t take many more.', 'Lime, then earth, then lime. That is the order.', 'Stand off, sir. They died of the sickness.'],
  mourner: ['He was well on Monday.', 'Pray for him, sir.'],
  raker: ['The raker’s cart comes Saturday. Till then it lies.', 'Mind your feet, sir.'],
  traveller: ['We came up from Norwich in four days.', 'Is the carrier for Oxford in this yard?', 'Have they a bed, think you, or must I lie in the hay?'],
  idler: ['There was a hanging here last month. Did you see it?', 'They say a lord will lose his head here before Christmas.'],
})
Object.assign(street.shout, {
  haggle: ['How much? For that?', 'I’ll give you threepence and no more.', 'Is it fresh? Let me smell it.', 'You had it cheaper last week.'],
  ask: ['Fourpence, and cheap at that.', 'Fivepence to you, mistress.', 'Take it for threepence, then, and go.', 'Fresh as the morning, I swear it.'],
  sold: ['Done, then.', 'God be with you, mistress.'],
  stall: ['Off with you! This is my pitch!', 'Away! Go cry your wares in Thames Street!', 'Move off or I call the clerk of the market!'],
  pitch: ['I’ll stand where I please.', 'Hard words for a poor woman.', 'Keep your stall, then.'],
  fast: ['Fast! Fast there!', 'Hold! Someone in the range!'],
  range: ['Are you mad, sir? Out of the shot!', 'Fast, I say! Get off the range, man!', 'Do you want an arrow in you?'],
  shoot: ['Loose!', 'Now then.', 'Well shot!', 'Short. Again.'],
  stallThief: ['Thief! He has her purse!', 'Stop him! Cutpurse in the market!'],
})
