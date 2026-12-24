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
  leather: 'Craftsman', iron: 'Craftsman', meat: 'Grocer', arrows: 'Craftsman',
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
// reply, and their answer. Anyone may be given any of these, so no line
// depends on being a man or a woman.
//
// How people speak here, and the books it was learnt from, is in
// src/audio/Speech.md. Three of these rest on particular reports. Three
// people of Warboys were hanged at Huntingdon in April 1593 for bewitching a
// gentleman's children. Leonard Digges's almanac gives bells heard further
// than usual as a sign of rain. Country people did turn Londoners away.
const talk = {
  country: [
    ['The plough stuck fast again this morning.', 'Upon what?', 'Upon me, sir, for the most part.'],
    ['You are a London man.', 'How know you that?', 'You look upon a cow as if she would speak.'],
    ['The squire would have his hedge mended.', 'And will you mend it?', 'Ay, sir, when he mends my roof.'],
    ['We had a player here once, at Whitsuntide.', 'Was he a good one?', 'He was gone before supper. Judge you, sir.'],
    ['We shall have rain ere night.', 'Who told you so?', 'My knee, sir. It never lied to me yet.'],
    ['The hogs are in the wood after the acorns.', 'And come they home again?', 'Fatter than they went. I would I might go with them.'],
    ['The apples are all in.', 'Is it a good year?', 'For the wasps, sir, an excellent year.'],
    ['Come you from London, sir?', 'Ay, this day.', 'Then stand you there, and I’ll stand here, and God be with us both.'],
    ['They will lodge no Londoners at the alehouse.', 'I am in good health.', 'So was the last, sir. He lies by the church wall.'],
    ['How far call you it to London?', 'Two hours, on foot.', 'So near? God keep it there.'],
    ['We are sowing the wheat.', 'Is corn dear?', 'Good cheap, sir, God be thanked. There be fewer to eat it.'],
    ['I hear the bells of London very plain to-day.', 'What doth that signify?', 'Rain, saith the almanac. Or another dead.'],
    ['This was all common when I was young.', 'And whose is it now?', 'Ask the sheep. They have it, and we have the hedge.'],
    ['My son is gone for a soldier into Brittany.', 'What hear you of him?', 'Nothing. I tell them that is good news.'],
    ['My cow is bewitched. She gives no milk.', 'How old is she?', 'Nineteen, come Lammas.'],
    ['They hanged three for witches at Huntingdon this year.', 'What had they done?', 'They were poor, sir, and a gentleman’s children fell sick.'],
    ['The parson hath preached against the football.', 'And do you heed him?', 'Ay, sir. We play it further off.'],
  ],
  town: [
    ['They have raised the rent at Michaelmas.', 'Will you remove?', 'Whither, sir? They have raised it there too.'],
    ['The bill is down this week, God be thanked.', 'That is good news.', 'To all but the sexton.'],
    ['They have shut up the playhouses for the sickness.', 'Not for ever, I hope.', 'Pray tell my brother so. He played the queen, and now he carries coals.'],
    ['I went to Moorfields for my washing.', 'And found it?', 'No, sir. Another had found it before me.'],
    ['Know you what’s o’clock?', 'Near enough.', 'Then you know more than the church clock doth.'],
    ['My master swears I shall come to good.', 'And shall you?', 'He swears as much of the dog.'],
    ['The French King is gone to Mass.', 'And what say they of it?', 'That Paris is a great city, and a Mass is soon over.'],
    ['My children are at nurse in the country, out of the sickness.', 'When saw you them?', 'In June. She held them up to me across a field.'],
    ['They have washed the red cross off my neighbour’s door.', 'Then all is well with him?', 'The house is to let, sir.'],
    ['I have laid my cloak to pawn till Christmas.', 'Are you not cold?', 'Ay. But the cloak is warm.'],
    ['My bedfellow swears I talk in my sleep.', 'What say you?', 'I know not. But all the house is grown very civil.'],
    ['I stood three hours at the sermon at Paul’s Cross.', 'What was the text?', '“Be patient, brethren.”'],
    ['My brother went to sea with my Lord of Cumberland.', 'Came he home rich?', 'He came home brown, sir.'],
    ['This is a good street for a man with money.', 'And for a man with none?', 'It is as long, and colder.'],
  ],
}

// What two friends say when they stop together, line about.
const meet = {
  country: [
    ['God give you good day, gossip.', 'Day? I have had the best of it. I was up at four.'],
    ['Heard you of the miller?', 'All the world hath heard of the miller.', 'Not this.'],
    ['How doth your mother?', 'Well, I thank God, and louder.'],
    ['Go you to market?', 'Ay, if the cart hold.'],
    ['Where is your master?', 'At the alehouse, and swears he is at work.'],
    ['’Tis a fair day.', 'We shall pay for it.'],
    ['How goeth the world with you?', 'It goeth, neighbour. I stand still.'],
    ['There was a Londoner at the well.', 'What did you?', 'I left him the well.'],
    ['They say the sickness is come to the next parish.', 'They say so every week.', 'Ay, and every week of a nearer.'],
    ['Lend me your ladder.', 'You have my ladder.', 'Then lend me your patience, till I find it.'],
    ['Your hog hath been in my garden.', 'Did he any hurt?', 'He hath digged it very well. He might have left the cabbages.'],
    ['What said the parson?', 'That we must all die.', 'He said as much last week.', 'Ay, but now he hath a cough, and means it.'],
    ['Have you paid the tithe?', 'I gave him the tenth pig.', 'Was it a good one?', 'It was the tenth.'],
  ],
  town: [
    ['The sickness is less this week.', 'God keep it so.'],
    ['How doth your mother?', 'Well, I thank God, and louder.'],
    ['Where is your master?', 'At the alehouse, and swears he is at work.'],
    ['Have you had your money of him?', 'Half of it.', 'Which half?', 'The half that he hath spent.'],
    ['’Tis cold to-day.', 'Ay, but ’tis colder in our house.'],
    ['What, are you not gone into the country?', 'Who would have me there?'],
    ['I saw you at church on Sunday.', 'And I saw you asleep.'],
    ['Come and sup with us.', 'What have you?', 'Good company.', 'I have supped, I thank you.'],
    ['They say you are to be married.', 'They say so to me too.', 'And shall you?', 'I am like to be the last that hears of it.'],
  ],
}

const cries = {
  apple: ['Pippins, fine pippins!', 'Ripe apples!'],
  bread: ['Hot bread!', 'New loaves!'],
  sweep: ['Brooms! New brooms!', 'Brooms! Green brooms!'],
}

// Lines the town speaks for anyone here: a greeting for Will from someone
// who has met him, friends passing, and a knock in the street.
export const voice = {
  source: 'commons',
  known: (s) => (s.memory.wrong ? 'Have a care this time.' : s.memory.favour ? 'Well met again, friend.' : 'What, here again?'),
  met: (s, friend, period) => (period ? 'Good even, ' : 'Good morrow, ') + friend.name + '.',
  bump: (s, moving) =>
    !moving
      ? 'I cry you mercy. I saw you not.'
      : s.memory.wrong > 1
        ? 'What, you again!'
        : s.humour === 'merry'
          ? 'Soft, soft!'
          : s.humour === 'proud'
            ? 'Look where you walk, fellow.'
            : 'Have a care!',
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
    hawker: ['Hot codlings, hot!', 'Buy any garters, any points?', 'Pins, points, garters!', 'Hot spice gingerbread, hot!', 'Small coal, small coal!', 'Buy a mat for your bed!', 'Ink, good ink!', 'Old shoes for some brooms!'],
    milk: ['Milk, maids, milk!', 'Buy my new milk!'],
    ballad: ['A new ballad of a monstrous fish!', 'A doleful ballad of the sickness, but a penny!', 'A new ballad, to the tune of Fortune my foe!', 'Come, buy a ballad, sung to a merry tune!'],
    water: ['Water, fresh water!', 'Who lacks water from the conduit?'],
    waterman: ['Oars! Oars! Westward ho!', 'Eastward ho! Sculls, sculls!', 'Oars, sir? Over the water?'],
    beggar: ['Good your worship, a penny for the poor!', 'Of your charity, masters, remember the poor!'],
    prisoner: ['Remember the poor prisoners of Ludgate!', 'Some bread for the poor debtors, for God’s sake!'],
    watch: ['Hang out your lights! A lantern and a whole candle!', 'Look to your fire and your locks!'],
    bell: ['Past nine of the clock, and a cold night.', 'Maids in your smocks, look well to your locks, your fire and your light, and God give you good night.', 'Look well to your fire and your candle!'],
    tapster: ['Good ale, good beer! Step in, masters!', 'Anon, anon, sir!'],
  },
  // A person who has met Will before.
  known: {
    plain: [
      'What, again, master? Well met.', 'God give you good day, sir. I know your face.', 'You again, sir? Well met.',
      'Both alive yet, sir? God be thanked.', 'God save you, sir. You are become a neighbour.', 'Well met again, sir. How do you?',
      'What cheer, master?',
    ],
    player: [
      'Here is the player again! No plays, I hear, while the sickness lasts.',
      'The player! How fares your company, with the playhouses shut?',
      'When do you play again, sir? I had as lief be out of the world as out of the playhouse.',
      'I saw you die once, sir. You did it very well.',
      'Speak us a speech, sir. Something with a king in it.',
      'I paid my penny to see you a king, sir. And here you walk in the dirt like a Christian.',
      'You are he that hath the poem out. My cousin reads it to us. She leaves things out.',
    ],
    wrong: [
      'Keep your elbows to yourself this time, sir.', 'Look where you walk. I remember you.', 'What, you again? Stand off!',
      'I know you, sir, and I would I did not.', 'I have a bruise of yours, sir. I keep it for the constable.', 'Go by, sir, go by. Not so near.',
    ],
    favour: [
      'God bless you, sir, for your kindness.', 'My friend! What may I do for you?', 'There goes an honest man. God give you good day, sir!',
      'God requite you, sir. I forget not a good turn.', 'I have told all my neighbours of you, sir. Nothing but good.',
      'I have you in my prayers, sir, between the Queen and my mother.',
    ],
  },
  // A knock in the street, by rank of the one knocked.
  bump: {
    low: ['By your leave!', 'Hold there, master!', 'Have a care of my load!', 'Soft, master, I am not a door!', 'Nay, go through me, master. ’Tis the shortest way.'],
    mid: ['Have a care, sir!', 'Soft and fair, sir!', 'What, have you no eyes?', 'Look before you, man!', 'Is the street so narrow?', 'Are you in haste to your own burying?'],
    high: ['Stand by, sirrah! Wilt thou take the wall of me?', 'Know you whom you thrust, fellow?', 'Saucy knave!', 'Back, fellow! Hast thou no manners?', 'Keep the kennel, knave. The wall is mine.'],
    again: ['What, again? Art thou drunk, man?', 'Twice, by the mass! Art thou blind?', 'Once is mischance, sir. Twice is a trade.', 'Come a third time, and we’ll be married.'],
    still: ['I cry you mercy, sir. I saw you not.', 'Cry you mercy, sir.', 'Pardon me, sir. I looked another way.', 'By your leave, sir. The street is full to-day.'],
  },
  met: { morning: ['Good morrow, ', 'God speed you, ', 'Well met, ', 'God save you, '], evening: ['Good even, ', 'God give you good even, ', 'God give you good night, '] },
  // What one of them says when Will speaks to them, by kind.
  //
  // Behind some of these: the sermon of Thomas White, printed in 1578, that
  // laid the plague to plays. The watermen's petition to have the Rose opened
  // again, which has no date but is thought to be of 1591 or 1592. The three
  // subsidies voted in April 1593. The proclamations for fish days, to keep up
  // the fishing fleet. The order that no huckster buy in a market before the
  // bell. The plague orders that shut a house up with a warder at the door,
  // and swore poor women to view the dead.
  talk: {
    shop: [
      'What do you lack, sir? Come in, come in. Looking costs you nothing.',
      'We sell little, sir. The country folk dare not come near us for the sickness.',
      'My master is within, sir, if you would come to a price.',
      'Seven years to learn to say “What do you lack?”. I had it the first morning.',
      'What lack you, sir? For I lack my dinner.',
      'Buy something, sir, I pray you. My master counts how many I let go by.',
      'You will buy nothing, I see it well. Stay and talk, then, till he looks out.',
      'There were three of us in the garret at Easter. I have the bed to myself now.',
    ],
    master: [
      'Rents up at Michaelmas, sir, and custom down. God amend it.',
      'They will have another rate of us for the infected. I have paid two already.',
      'I knew a player once, sir. He oweth me four shillings yet.',
      'Trusting engendereth the fever. I sell for ready money.',
      'My wife and children are in the country. I never knew a house so quiet, nor so dear.',
      'Three subsidies the Parliament hath granted, and I must find my part of all three.',
      'I buried two prentices in August. They were good boys.',
      'One swallow makes not the spring, nor one customer the market.',
    ],
    work: [
      'I can talk, sir, and I can work, but the one mars the other.',
      'I have served my seven years, sir. Now I serve for wages, and ’tis the same stool.',
      'There is work enough. They that had it are dead.',
      'Monday I work for the landlord, and Tuesday for the baker. I have not yet found my own day.',
      'Speak up. A man loseth his ears at this trade before his teeth.',
    ],
    passer: [
      'The new bill is up at Paul’s. They say it falleth.',
      'I must to market, sir, before the best be gone.',
      'God give you good day, sir. I cannot stay.',
      'Every morning I look first at my neighbour’s door, and then at my own.',
      'God save you, sir. Nay, no nearer, I pray you.',
      'We had hardly a Bartholomew Fair this year. The children ask me when it will be August again.',
      'I carry an onion in my sleeve against the sickness. I have neither the sickness nor a friend.',
      'I went to a play once, sir. I liked the jig.',
      'I would it were Christmas, and all of us here to see it.',
    ],
    porter: [
      'Up from the quay, sir, and down again, and so to bed.',
      'I carry all things, sir, but news.',
      'A man’s back is his freehold. I let mine out by the day.',
      'I have borne sugar all my life, sir, and never tasted it but by falling.',
      'There goes a gentleman with four men’s wages on his back, and he stoopeth not.',
    ],
    water: [
      'A penny the tankard, sir, brought to your door.',
      'The conduit runneth slow to-day. There were a score before me.',
      'Three gallons, and it groweth at every step.',
      'The water is free. ’Tis the stairs they pay for.',
      'They that are shut up must drink too. I set it down, and knock, and go.',
      'I know every kitchen in this ward, and which of them wash.',
    ],
    hawker: [
      'Will you buy, sir? No? Be gone, then, for you will buy nothing, I see well.',
      'I have gone from Aldgate to Fleet Bridge, and sold three.',
      'Half my customers are in the country, sir, and half in the churchyard. You are the third half.',
      'Cry it softly, the beadle tells me. Who ever bought of a whisper?',
      'They buy out at the window now, and let down a basket, and will not hear the price.',
      'I sell by the penny, and am cozened by the halfpenny.',
      'Buy of me, sir, and I’ll love you. Look, and I’ll live.',
    ],
    gentle: [
      'God give you good day.',
      'Stand aside, fellow. What, a player? I saw you once at the Theatre.',
      'A player? I thought they had sent you all into the country.',
      'All the world is at Windsor, sir, and I have not been sent for.',
      'I keep in London, because I owe money here. In the country they would find me.',
      'I have a Venus and Adonis under my pillow, sir. You need not tell the author.',
      'This street stinks, and I have lost my pomander.',
    ],
    servant: [
      'I must not be left behind, sir. Pardon me.',
      'I follow, sir, and carry what is bought, and like what is liked.',
      'They gave me this coat, sir. They have not yet given me any thing to put in the purse of it.',
      'I am not talking with you, if any body turn about.',
      'I walk three paces behind. I know no faces in London. I know backs.',
    ],
    law: [
      'The term is kept at St Albans, sir. I have a cause there, a bed at Barnet, and a horse at neither.',
      'Michaelmas term, sir, and Westminster Hall as empty as a drum.',
      'The law is gone to St Albans for his health. The fees are very well.',
      'I must have this copied by night. They pay by the sheet, whether any man read it or no.',
      'Go not to law for a goose. You shall win it, and pay for it with a cow.',
    ],
    watch: [
      'Who goes there? O, is it you? Get you home, sir.',
      'Have you no light, sir? ’Tis ill walking without one.',
      'I have borne this bill since eighty-eight, and never hurt any man with it but myself.',
      'We be four to the ward, and two of us can run.',
      'All’s well, sir. Or if it be not, it is in the next ward.',
    ],
    beggar: [
      'God bless you, master, if you have a penny. God bless you, if you have none.',
      'I was at the wars in the Low Countries, master. See what they left me.',
      'I had a house at midsummer, master, and five in it.',
      'They whip me out at Aldgate, master, and I come in again at Bishopsgate.',
      'Give me nothing, then, but say “God help you”. There be some that will not say so much.',
      'I have a passport to beg my way home, master. It saith not where that is.',
    ],
    prisoner: [
      'Ten pound I owe, and shall owe it till I die here.',
      'A penny for the box, sir. God reward you.',
      'My creditor goes by every day, and puts off his hat to me.',
      'I pay for my bed here, sir. So they think to cure me of debt.',
      'There is no house in London so safe against thieves.',
    ],
    waterman: [
      'Over the water, sir? The Rose is shut, and the bears keep holiday.',
      'Take a sculler, and you be not proud. Oars are dear.',
      'We put up a petition once to have the Rose open again, sir. No man loveth a play like a hungry waterman.',
      'Since they shut the playhouses, I carry none but preachers. They pay in blessings.',
      'The Bridge was made for wise men to go over, sir, and fools to go under. Which are you?',
    ],
    child: [
      'Are you a player? Say something!',
      'My mother saith I must not talk with strangers.',
      'Can you roar, sir? I can.',
      'I can hold my breath from that door to this. It is for the sickness.',
      'Will you be the Spaniard? Nobody will be the Spaniard.',
      'We play at burying. I was the sexton to-day, but I must be the dead man to-morrow.',
      'I have lost a tooth, and I did not weep.',
    ],
    preach: [
      'Repent! This sickness is the scourge of God for the sins of this City!',
      'Will you hear the word, sir, or go by it?',
      'The cause of plagues is sin, and the cause of sin are plays!',
      'You smile, sir. So did they in Jerusalem.',
      'They have shut the playhouses, and left open the alehouses!',
    ],
    searcher: [
      'Keep off, sir. This house is shut up by order.',
      'I am sworn to this work, sir. Stand away.',
      'They knock from within, at night. And I knock again, that they may know I am here.',
      'No neighbour will drink with me now, sir. I drink with the sexton.',
      'I bring them bread, and they ask me what day it is.',
    ],
    cutpurse: [
      'God give you good day, sir. A good cloak, that.',
      'I have nothing to say to you, master.',
      'You should wear your purse within your doublet. There be knaves abroad.',
      'A great press of people. I love a press.',
    ],
    tapster: [
      'Anon, anon, sir! Will you step in?',
      'Small beer, sir, or double?',
      'Come in, sir. At the door you do but let in the cold.',
      'The sickness never loved strong beer. All my dead drank small.',
    ],
  },
  // Outside London, by the same kinds, and for anyone with nothing of their own.
  country: {
    passer: [
      'God give you good day, master. You are far out of your own street.',
      'The wheat is sown, and now the rooks would have it up again.',
      'It is a mile to the City by the road and two by the footpath, and the footpath is the drier.',
      'If you be of London, sir, stand off a little. I mean no offence.',
      'We had three houses shut up in August, and none since, God be thanked.',
    ],
    work: [
      'There is ditching to do before the wet, and then hedging, and then it is Christmas.',
      'I must thresh from now till Candlemas. I hear it in my sleep.',
      'The hogs go to the acorns this week. It is the best month of their lives.',
    ],
    porter: [
      'I carry hay to the City, and dung home to the fields. The horse knoweth no difference.',
      'The way is good till the first week of rain. After that, God help the axle.',
    ],
    hawker: [
      'I was up at four with these, and I must be in Cheapside by seven.',
      'Milk, butter and eggs go in, and the same faces come home.',
    ],
    master: [
      'Half my neighbours let their upper chambers to Londoners this summer. I would not.',
      'They say wheat will be dear by the spring. I am in no haste to sell.',
    ],
    gentle: [
      'Good day, sir. You are upon my father’s land, but it is no matter.',
      'We came out of the City in June, and shall go home when the bill is under a hundred.',
    ],
    servant: ['My master is gone before. He saith the country air is good to walk in, and I carry the bags.'],
    child: ['I keep the birds from the corn. I have a penny a day.', 'Is it true that there is a lion in London?'],
    beggar: ['They whip me out of one parish and into the next, master. Have you a penny?'],
    tapster: [
      'Come in, come in. You will not see another house till Highgate.',
      'The ale is our own. So are the fleas, but we ask nothing for them.',
    ],
  },
  // Two friends who stop to talk, line about.
  countryMeet: [
    ['Have you done sowing?', 'All but the low field. That is under water.'],
    ['What had you for the heifer?', 'Less than she ate.'],
    ['Is it true they have put down the players?', 'Ay, since the sickness. My wife is glad of it, and my son is not.'],
    ['Your hogs are in my garden again.', 'Then they have good judgment.'],
    ['Will it rain?', 'It will when the hay is out.'],
    ['There is a man in the lane from London.', 'What would he have?', 'I know not. He looks upon a sheep.'],
  ],
  // The same in London. "How goeth the world" and its
  // answer are from John Eliot's phrase book of 1593. The King of France
  // went to Mass in July of that year. Dogs were killed in time of plague.
  meet: [
    ['How many are dead this week?', 'Fewer than the last, saith the bill. Yet many hundreds.', 'God keep us.'],
    ['They say the playhouses shall be shut till Christmas.', 'So much the better. There will be fewer cutpurses in the fields.'],
    ['Will you to Paul’s on Sunday?', 'Ay, if the preacher be short.', 'He is a little man. But he hath a long glass.'],
    ['Your boy is run away again.', 'He will come home when he is hungry.'],
    ['Coals are dear.', 'Every thing is dear, neighbour, but the dead.'],
    ['Have you paid the scavenger?', 'I have paid him. He hath not swept.'],
    ['The Court is at Windsor for the sickness.', 'Ay, and the Court’s money with it.'],
    ['Is your master within?', 'Within, and in a choler.'],
    ['A fair day, neighbour.', 'Too fair for October. We shall have rain.'],
    ['They have shut up the house by the church.', 'Whose house?', 'The shoemaker’s. He hath two children.'],
    ['How goeth the world with you?', 'Sick in my purse, and lusty of body.', 'Courage, neighbour. The one will cure the other.'],
    ['What news out of France?', 'The King is gone to Mass.', 'God send him a short one.'],
    ['What news?', 'None, God be thanked.'],
    ['Is your brother come home from the wars?', 'The most part of him.'],
    ['Heard you the bell all night?', 'I have left hearing it.'],
    ['Where had you that cloak?', 'Of the broker, good cheap.', 'Whose was it before?', 'I asked him not, nor do you ask me.'],
    ['I dreamt of you last night.', 'Did I pay you?', 'No.', 'Then it was a true dream.'],
    ['Lend me a shilling till Saturday.', 'Which Saturday?', 'I see you know me.'],
    ['You look not well, neighbour.', 'Softly! They will shut me up.', 'What is it, then?', 'A surfeit of herrings.'],
    ['They are killing the dogs again.', 'I have mine under the bed.', 'And doth he keep quiet?', 'Better than the children.'],
    ['What saith the almanac?', 'That it will rain, or else be fair.', 'Then it is a true one.'],
    ['These strangers work upon holidays.', 'They have children to feed.', 'So have I.', 'Then you know why.'],
    ['There is another paper on the Dutch church wall.', 'What saith it?', 'I cannot read.', 'No more could he that wrote it.'],
    ['I have sold my horse.', 'To him that asked for it?', 'To him that did not look in his mouth.'],
    ['Go you not into the country?', 'They will have no Londoners there.', 'You were born in Kent.', 'So I told them. They bade me tell it further off.'],
    ['My neighbour takes tobacco against the sickness.', 'Doth it keep it off?', 'It keeps us all off.'],
    ['Three subsidies! Who is to pay three?', 'They that paid two.'],
    ['When shall I have my money?', 'When I have mine.', 'Of whom?', 'Of you, if you remember.'],
    ['Your mistress keeps a good table.', 'I have heard her say so.'],
    ['He hath married her, then.', 'He hath married the shop.'],
    ['They hanged a man at Tyburn for a horse.', 'Was it a good horse?', 'It was lame.'],
    ['My grandam had a Saint Anne over her bed.', 'And what is there now?', 'The mark where she was.'],
    ['What is the matter yonder?', 'Nothing. But there are twenty looking on it.'],
    ['They say the Spaniard will come again.', 'He must lie with the prentices, then. We have no beds.'],
    ['Come no nearer. I hear you well enough.', 'I have washed me in vinegar.', 'So I smell.'],
    ['Shall we have a pot of ale?', 'I have business.', 'So have I.', 'Two pots, then.'],
    ['The baker’s loaf is less every week.', 'Buy two, then.', 'What, two of nothing?'],
    ['You owe me for a goose.', 'It was a tough goose.', 'It was a tough debt.'],
    ['God save you, gossip.', 'And you, if there be any left over.'],
  ],
  // Talk afterwards about what happened in the street.
  gossip: {
    noise: [
      ['What noise was that?', 'Some prentice hath let fall his master’s goods.'], ['Heard you not that?', 'Ay, marry, and half Cheap heard it.'],
      ['Is it the Spaniard?', 'It is the cooper.'], ['God save us, what was that?', 'A dear one, whatsoever it was.'],
    ],
    chase: [
      ['What, have they taken him?', 'Not they, faith. He slipped away like an eel.'], ['A cutpurse, in broad day!', 'Look to your purse, then.'],
      ['Saw you his face?', 'I saw the soles of his shoes.'], ['Why ran you not after him?', 'What, and leave my own purse here alone?'],
      ['He had a very honest face.', 'They have all honest faces. It is half the trade.'],
    ],
    fall: [
      ['Saw you how he fell?', 'Flat in the kennel, poor soul.'], ['One struck him down.', 'Some gallant in haste, I warrant you.'],
      ['Is he hurt?', 'He sweareth too well for a hurt man.'],
    ],
    fight: [
      ['What was the quarrel?', 'God knoweth. First words, and then fists.'], ['Who had the better of it?', 'He that went home.'],
      ['Should we not have parted them?', 'Ay, we should. It is well they have done.'],
    ],
  },
  // Short shouts.
  shout: {
    thief: ['My purse! Stop thief!', 'Thief! Cutpurse! Stop him!'],
    chase: ['Stop thief!', 'There he goes!', 'After him!'],
    drop: ['Take it, then, take it!', 'There! I have it not!'],
    away: ['He is gone!', 'We have lost him.', 'Let him go. He is younger than I.'],
    caught: ['Here is your purse, mistress!'],
    grab: ['Mine!', 'Quickly, ere she come!', 'Take two, take two!'],
    scold: ['Let them alone, you thieving boys!', 'Hands off! Those are mine!', 'I know your mothers, every one of you!'],
    ball: ['To me! To me!', 'Strike it hither!'],
    drive: ['Take your football to Finsbury Field!', 'Out of the street, you rogues, or I’ll fetch the constable!', 'There’s glass in these windows, you knaves!'],
    help: ['Here, take my arm.', 'Alas, are you hurt?', 'Up, up. There’s no bone broken.'],
    laugh: ['Ha! Look upon him!', 'Down he goes!', 'He hath found the kennel!'],
    quarrel: [
      ['This is my standing.', 'Since when?', 'Since before thou wert weaned.'], ['Go cry in another street.', 'The street is the Queen’s, and not thine.'],
      ['Thou hast a voice like a saw.', 'And thou a face to be cut with it.'], ['Call me that again.', 'I know not how to call thee worse.'],
    ],
    yield: ['Your worship.', 'By your leave.', 'God save your worship.'],
    rain: ['Under the pentice, quickly!'],
    shut: ['Shut up the shop, boy.'],
  },
}

// The markets, fields and yards of the grounds layer (src/london/grounds.js),
// added to the street book above. The goods follow Stow's account of what
// each market sold; the cries and talk are our own wording in the manner of
// the Cries of London. "Fast!" was the archer's call to hold the shot.
Object.assign(street.cries, {
  herbs: ['Rosemary and bays! Thyme, sweet thyme!', 'Parsley, sage, good herbs for your pot!', 'Fresh sallets, fresh!', 'Buy any rue? Buy any wormwood?'],
  meal: ['Good meal, good wheaten meal!', 'Fine flour, mistress, ground this week.'],
  poultry: ['Fat capons! Good hens!', 'A goose, mistress, a fat goose for Sunday!', 'Pigeons, young pigeons!'],
  dairy: ['New butter! New laid eggs!', 'Good Essex cheese! Butter, sweet butter!', 'Eggs, mistress, twelve a penny?'],
  wool: ['Good fleece, good Cotswold wool!'],
  leather: ['Good neat’s leather! Calf, fine calf!'],
  onions: ['Onions, good onions!', 'Ropes of onions! Good garlic!', 'Hard onions, hard!'],
  salt: ['White salt! Bay salt!', 'Salt, salt, white Worcestershire salt!'],
  oranges: ['Fine oranges, sweet oranges!', 'Oranges and lemons, fine oranges!'],
  hay: ['Good hay, sweet hay!'],
  water: ['Water! Fresh Thames water!', 'Who’ll have water?'],
})
// The Act of 1542 bade every man under sixty keep a bow. The Tower gunners
// practised in the Artillery Yard. Salt came from the Bay of Bourgneuf, in
// the country of the French wars, and oranges from Spain, war or no war.
Object.assign(street.talk, {
  stall: [
    'Look you, sir, all fresh this morning.', 'Take it up, sir, turn it about. It hath nothing to hide.',
    'When the bell rings the hucksters may buy. Till then ’tis all for honest housekeepers.',
    'Buy of me, sir. My neighbour is an honest man, God help his customers.', 'You ask the price, as if it were my fault.',
  ],
  flesh: [
    'A shoulder of mutton, sir? Killed but yesterday.', 'No flesh of a Friday, sir. But Thursday is a very hungry day.',
    'This was a Welshman. He walked all the way on purpose.', 'Tripe is good cheap, sir, and no man need know of it.',
    'The clerk of the market weighed it himself. He was the heavier for it.',
  ],
  cook: [
    'Hot pies and roast meat, sir! A penny the piece.', 'What is in it? Crust, for certain.',
    'The best goose in London, and the dearest.', 'Stand in the smoke, sir, and welcome. Half the town dines so.',
  ],
  herbs: [
    'Rosemary, sir? They wear it to weddings and to buryings, and I ask not which.', 'Rue and wormwood against the sickness. It is bitter, so it must do good.',
    'Smell to it, and you shall not smell the street.', 'What ails you? I have a leaf for most things.',
  ],
  meal: [
    'Corn is good cheap this year, sir. There be fewer to eat it.', 'Ground at Stratford mill, sir, good and dry. Stratford at Bow. Is there another?',
    'An honest miller hath a golden thumb, they say. Mine is but flesh.',
  ],
  poultry: [
    'Up out of Essex before day, sir, these hens.', 'Feel the breast of her, sir. Fat as an alderman.', 'A capon? He never had a care in his life but to be fat.',
  ],
  dairy: [
    'I came in from Islington with these eggs, and not one broken.', 'Butter, sir, of my own cow. I can tell you her name.',
    'Essex cheese. You may eat it, or mend your shoes with it.',
  ],
  wool: ['Cotswold, sir. The sheep went better clothed than I.', 'I sold all this to a merchant for Middelburg. Now he is dead, and I have it to sell again.'],
  leather: ['Tanned at Bermondsey, sir. It will outlast the shoemaker.', 'Smell to it. So you know it is leather, and so my wife knows it is I.'],
  fish: [
    'Fresh off the boat this tide, sir.', 'Herrings for Friday, sir? Eat fish, and maintain the navy.', 'Smell to it, sir! Nay, not so near.',
    'He was in the sea yesterday, and thought no harm.',
  ],
  onions: ['Onions of Flanders, sir, the sweetest that ever made you weep.', 'Peel one and hang it up in your chamber. It draweth the infection. Then buy another.'],
  salt: ['Bay salt out of France, sir, for your fish and your flesh.', 'The wars make it dear. A man cannot fight and rake salt too.'],
  oranges: ['Oranges, sir, come up the river this week, as sweet as honey.', 'They grew in Spain, and came over without leave.'],
  farrier: ['Hold his head, sir, I pray you. The other end is mine.', 'Shoe him? Two pence, sir, and he’ll go to York.', 'For want of a nail the shoe is lost. And I sell the nails.'],
  hay: ['Good meadow hay, sir, for your nag or your bed.', 'This is for a gentleman’s horse. He lieth softer than I.'],
  customer: [
    'A penny more than last week, and a pennyworth less of it.', 'I came for a capon, sir, and not for a sermon.', 'I am sent for eggs. If I talk, they will be chickens.',
    'I smell to all, and buy but one, and they love me not for it.', 'There were seven at our table, and I buy for seven yet. I cannot learn it.',
  ],
  whitster: [
    'Mind the cloth, sir! Tread not on it.', 'Three days in the sun, sir, and it comes up white. I come up brown.', 'Fetch the water, Nan, it drieth in streaks.',
    'There’s many a lord’s shirt here. They lie down with the rest.',
  ],
  cloth: ['Keep off the tenters, sir. That cloth is wet.', 'Stretch it true, and the searchers will pass it. Stretch it more, and they must be spoken with.'],
  archer: [
    'Every man under threescore must shoot, sir, by the statute. It saith not that he must hit.', 'A fair shot, that. Two bows short.',
    'They are all for the caliver now. ’Tis nothing but noise.', 'The bowyers would have every man buy new.',
  ],
  gunner: ['The gunners of the Tower shoot here, sir. Stand well back.', 'Powder is dear. We shoot seldom, and pray much.', 'What say you, sir? You must speak louder.'],
  looker: ['He will not hit the mark to-day.', 'My money is on the tall one.', 'I shot better at his age. All men did.', 'The wind, ever the wind. I never knew an archer miss of himself.'],
  sexton: [
    'Three more to-day. The ground will not take many more.', 'Lime, and then earth, and then lime. That is the order.', 'Stand off, sir. They died of the sickness.',
    'The rich lie within the church, and the poor lie here, and the digging is all one.', 'I digged for my own brother on Tuesday. I made it a good one.',
  ],
  mourner: ['He was well on Monday.', 'They will let me come no nearer. Which is it, can you see?', 'I have his hat. I know not what to do with a hat.', 'God hath him. I would he had asked me.'],
  raker: ['The cart cometh on Saturday. Till then it lieth.', 'Look to your shoes, sir.', 'Rich man’s dirt and poor man’s dirt. I never could tell them asunder.'],
  traveller: [
    'We came up from Norwich in four days.', 'Is the carrier for Oxford in this yard, sir?', 'Have they a bed, think you, or must I lie in the hay?',
    'At every town they asked me if I came from London. Now I am here, nobody asks me.', 'I am come up to law, sir, and they tell me the law is gone to St Albans. I came through St Albans.',
  ],
  idler: [
    'There was a hanging here last month. Saw you it?', 'They say a lord shall lose his head here before Christmas.', 'I am not idle. I wait.',
    'I have stood here since morning, and seen nothing, and had a very good place for it.',
  ],
})
Object.assign(street.shout, {
  haggle: [
    'What’s the price? What, for that?', 'By my fay, I’ll give thee three pence. Not a farthing more.', 'Is it fresh, say you? Come, let me smell to it.',
    'I had it better cheap last week.', 'You ask too much by a great deal.', 'You mock me, surely.', 'Let us have but one word. What is it?',
  ],
  ask: [
    'At a word, four pence. ’Tis good cheap.', 'Five pence to you, mistress.', 'I love not many words. Take it for three pence, and be gone.', 'As fresh as May, by my troth.',
    'Not a farthing less. I have children.', 'What offer you, then?', 'Take it or leave it, mistress. It will not weep.',
  ],
  sold: ['Done, then.', 'Well, there’s the money.', 'God be with you.', 'I was ever a fool at market.'],
  stall: ['Off with you! This is my standing!', 'Away! Go cry your wares in another street!', 'Get you gone, or I’ll call the clerk of the market!', 'I pay for this ground, huswife!'],
  pitch: ['I’ll stand where I list.', 'Hard words for a poor woman.', 'Keep your stall, then, and much good may it do you.'],
  fast: ['Fast! Fast there!', 'Hold! There’s one before the mark!'],
  range: ['What, man, art thou mad? Stand from the mark!', 'Fast, I say! Stand wide, man!', 'Would you have an arrow in you?'],
  shoot: ['Loose!', 'Now for it.', 'Well shot, by my troth!', 'Short. Again.', 'Wide, wide, as wide as Kent!'],
  stallThief: ['Thief! He hath her purse!', 'Stop him! A cutpurse in the market!'],
})
