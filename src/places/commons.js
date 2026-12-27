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
    ['The plough stuck fast again this morning.', 'Upon a root?', 'Ay, sir, and it broke the share. I must go to the smith.'],
    ['You are a London man.', 'How know you that?', 'You look upon a cow as if she would speak.'],
    ['The squire would have his hedge mended.', 'And will you mend it?', 'Ay, sir, when he mends my roof.'],
    ['We had a player here once, at Whitsuntide.', 'Was he a good one?', 'We liked him well, sir. He danced, and played the fool.'],
    ['We shall have rain ere night.', 'Who told you so?', 'My knee, sir. It never lied to me yet.'],
    ['The hogs are in the wood after the acorns.', 'And come they home again?', 'At Martinmas, sir, and then we kill them.'],
    ['The apples are all in.', 'Is it a good year?', 'A very good year, sir. We shall make cider of the half.'],
    ['Come you from London, sir?', 'Ay, this day.', 'Then come no nearer, sir, I pray you. We have no sickness here yet.'],
    ['They will lodge no Londoners at the alehouse.', 'I am in good health.', 'So said the last man, sir, and he died here. We buried him by the church wall.'],
    ['How far call you it to London?', 'Two hours, on foot.', 'I was never there, sir. They say that it is very great.'],
    ['We are sowing the wheat.', 'Is corn dear?', 'No, sir, it is good cheap. We had a good harvest.'],
    ['I hear the bells of London very plain to-day.', 'What doth that signify?', 'That it will rain, sir. So saith the almanac.'],
    ['This was all common when I was young.', 'And whose is it now?', 'The lord’s, sir. He hath hedged it about, and put in his sheep.'],
    ['My son is gone for a soldier into Brittany.', 'What hear you of him?', 'Nothing, sir, since Easter. We ask of every carrier.'],
    ['My cow is bewitched. She gives no milk.', 'How old is she?', 'Nineteen, come Lammas.'],
    ['They hanged three for witches at Huntingdon this year.', 'What had they done?', 'They were poor, sir, and a gentleman’s children fell sick.'],
    ['The parson hath preached against the football.', 'And do you heed him?', 'Ay, sir. We play it further off.'],
  ],
  town: [
    ['They have raised the rent at Michaelmas.', 'Will you remove?', 'Whither, sir? They have raised it there too.'],
    ['There are fewer dead this week, God be thanked.', 'That is good news.', 'It is, sir. It may be gone by Christmas.'],
    ['They have shut up the playhouses for the sickness.', 'Not for ever, I hope.', 'Pray tell my brother so. He played the queen, and now he carries coals.'],
    ['I went to Moorfields for my washing.', 'And found it?', 'No, sir. Some thief had taken it off the hedge.'],
    ['Know you what’s o’clock?', 'Near enough.', 'I ask because the church clock is stopped.'],
    ['My master swears I shall come to good.', 'And shall you?', 'I hope so, sir. I have served him five years of the seven.'],
    ['The French King is gone to Mass.', 'And what say they of it?', 'That he did it to have Paris, sir, and believes no more than he did before.'],
    ['My children are at nurse in the country, out of the sickness.', 'When saw you them?', 'In June, sir. The nurse would not let me come near them.'],
    ['They have washed the red cross off my neighbour’s door.', 'Then all is well with him?', 'No, sir. They are all dead, and the house is to let.'],
    ['I have laid my cloak to pawn till Christmas.', 'Are you not cold?', 'I am, sir. But I must eat.'],
    ['My bedfellow swears I talk in my sleep.', 'What say you?', 'I know not what I say, sir. No body will tell me.'],
    ['I stood three hours at the sermon at Paul’s Cross.', 'What was the text?', '“Be patient, brethren.”'],
    ['My brother went to sea with my Lord of Cumberland.', 'Came he home rich?', 'No, sir. They took no Spanish ship, and he hath had no pay.'],
    ['This is a good street for a man with money.', 'And for a man with none?', 'He may look, sir. They ask nothing for looking.'],
  ],
}

// What two friends say when they stop together, line about.
const meet = {
  country: [
    ['God give you good day, gossip.', 'And you. I have been up since four.'],
    ['Heard you of the miller?', 'No. What of him?', 'He takes too much toll, and the lord hath fined him for it.'],
    ['How doth your mother?', 'Well, I thank God. She goes to church again.'],
    ['Go you to market?', 'Ay, if the cart hold.'],
    ['Where is your master?', 'At the alehouse. He will not come home yet.'],
    ['’Tis a fair day.', 'It is. But it will not last.'],
    ['How goeth the world with you?', 'Well enough, neighbour, I thank God.'],
    ['There was a Londoner at the well.', 'What did you?', 'I went home again without the water.'],
    ['They say the sickness is come to the next parish.', 'They say so every week.', 'It is true this time. They have buried two.'],
    ['Lend me your ladder.', 'You have my ladder.', 'So I have. I will look for it.'],
    ['Your hog hath been in my garden.', 'Did he any hurt?', 'He hath eaten all the cabbages.'],
    ['What said the parson?', 'That we must all die.', 'He said as much last week.', 'Ay, but now he hath a cough himself.'],
    ['Have you paid the tithe?', 'I gave him the tenth pig.', 'Was it a good one?', 'It was a small one. He will not thank me.'],
  ],
  town: [
    ['The sickness is less this week.', 'God keep it so.'],
    ['How doth your mother?', 'Well, I thank God. She goes to church again.'],
    ['Where is your master?', 'At the alehouse. He will not come home yet.'],
    ['Have you had your money of him?', 'Half of it.', 'And the rest?', 'At Christmas, he saith.'],
    ['’Tis cold to-day.', 'Ay, but ’tis colder in our house.'],
    ['What, are you not gone into the country?', 'Who would have me there?'],
    ['I saw you at church on Sunday.', 'And I saw you asleep.'],
    ['Come and sup with us.', 'What have you?', 'Good company.', 'I have supped, I thank you.'],
    ['They say you are to be married.', 'Who told you so?', 'Your sister.', 'Then it is true.'],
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
      'I paid my penny to see you play a king, sir.',
      'You are he that made the poem. My cousin reads it to us, and leaves out the wanton parts.',
    ],
    wrong: [
      'Keep your elbows to yourself this time, sir.', 'Look where you walk. I remember you.', 'What, you again? Stand off!',
      'I know you, sir, and I would I did not.', 'I have a bruise of yours, sir. I will show it to the constable.', 'Go by, sir, go by. Not so near.',
    ],
    favour: [
      'God bless you, sir, for your kindness.', 'My friend! What may I do for you?', 'There goes an honest man. God give you good day, sir!',
      'God requite you, sir. I forget not a good turn.', 'I have told all my neighbours of you, sir. Nothing but good.',
      'I have you in my prayers, sir, between the Queen and my mother.',
    ],
  },
  // A knock in the street, by rank of the one knocked.
  bump: {
    low: ['By your leave!', 'Hold there, master!', 'Have a care of my load!', 'Soft, master, I am not a door!', 'You have hurt my arm, master.'],
    mid: ['Have a care, sir!', 'Soft and fair, sir!', 'What, have you no eyes?', 'Look before you, man!', 'Is the street so narrow?', 'Are you in haste to your own burying?'],
    high: ['Stand by, sirrah! Wilt thou take the wall of me?', 'Know you whom you thrust, fellow?', 'Saucy knave!', 'Back, fellow! Hast thou no manners?', 'Keep the kennel, knave. The wall is mine.'],
    again: ['What, again? Art thou drunk, man?', 'Twice, by the mass! Art thou blind?', 'That is twice, sir. Take heed how you go.', 'Do it again, and I will call the constable.'],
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
      'I am bound for seven years, sir, and I have served two of them.',
      'What lack you, sir? My master is at dinner, but I can serve you.',
      'Buy something, sir, I pray you. My master counts how many I let go by.',
      'You will buy nothing, I see it well. Stay and talk, then, till he looks out.',
      'There were three prentices of us at Easter, sir. The other two are dead of the sickness.',
    ],
    master: [
      'Rents up at Michaelmas, sir, and custom down. God amend it.',
      'They will have another rate of us for the infected. I have paid two already.',
      'I knew a player once, sir. He oweth me four shillings yet.',
      'I trust no man for his money now, sir. I sell for ready money.',
      'My wife and children are in the country for the sickness. The house is very quiet.',
      'Three subsidies the Parliament hath granted, and I must find my part of all three.',
      'I buried two prentices in August. They were good boys.',
      'I have had but two customers this day, sir.',
    ],
    work: [
      'I cannot talk now, sir. I must have this done by night.',
      'I have served my seven years, sir. Now I work for wages.',
      'There is work enough. They that had it are dead.',
      'I work two days of the week for the rent, sir, and two for bread.',
      'Speak louder, sir. This trade hath made me half deaf.',
    ],
    passer: [
      'The new bill of the dead is up at Paul’s. They say that there are fewer.',
      'I must to market, sir, before the best be gone.',
      'God give you good day, sir. I cannot stay.',
      'Every morning I look for a red cross upon my neighbour’s door.',
      'God save you, sir. Nay, no nearer, I pray you.',
      'They kept but a small Bartholomew Fair this year, for the sickness. The children wept.',
      'I carry an onion in my sleeve against the sickness. They say that it draws the bad air.',
      'I went to a play once, sir. I liked the jig.',
      'I would it were Christmas, sir, and the sickness gone.',
    ],
    porter: [
      'Up from the quay, sir, and down again, twenty times in the day.',
      'I know no news, sir. I have been carrying since five.',
      'I must have two pence for this, sir. It is a great way up the hill.',
      'I have carried sugar all my life, sir, and never had money to buy it.',
      'That gentleman’s cloak cost more than I have in a year, sir.',
    ],
    water: [
      'A penny the tankard, sir, brought to your door.',
      'The conduit runneth slow to-day. There were a score before me.',
      'It holds three gallons, sir, and it is heavy upon the stairs.',
      'The water is free, sir. They pay me to carry it up the stairs.',
      'I bring water to the houses that are shut up, sir. I set it down, and knock, and go.',
      'I know every kitchen in this ward, sir.',
    ],
    hawker: [
      'Will you buy, sir? No? Be gone, then, for you will buy nothing, I see well.',
      'I have gone from Aldgate to Fleet Bridge, sir, and sold but three.',
      'Half my customers are gone into the country, sir, and some are dead.',
      'The beadle bids me cry my wares more softly, sir. Then no body will hear me.',
      'They dare not come down to me now, sir. They let down a basket from the window.',
      'They give me bad halfpence, sir, and I find it when I come home.',
      'Buy something of me, sir. I have sold nothing this day.',
    ],
    gentle: [
      'God give you good day.',
      'Stand aside, fellow. What, a player? I saw you once at the Theatre.',
      'A player? I thought they had sent you all into the country.',
      'The Court is at Windsor, sir, and I have not been sent for.',
      'I would go into the country, but I owe money here, and they would say that I had fled.',
      'I have read Venus and Adonis twice, sir. Do you know who made it?',
      'This street stinks, and I have lost my pomander.',
    ],
    servant: [
      'I must not be left behind, sir. Pardon me.',
      'I follow my mistress, sir, and carry what she buys.',
      'They gave me this coat, sir, but they have not paid me my wages.',
      'I must not be seen to talk with you, sir. They will be angry.',
      'I walk three paces behind all the day, sir, and my feet ache.',
    ],
    law: [
      'The term is kept at St Albans, sir. I have a cause there, and no bed is to be had.',
      'Michaelmas term, sir, and Westminster Hall as empty as a drum.',
      'The courts are gone to St Albans, sir. The fees are as great as ever.',
      'I must have this copied by night. They pay by the sheet, whether any man read it or no.',
      'Go not to law if you can help it, sir. It will cost you more than you win.',
    ],
    watch: [
      'Who goes there? O, is it you? Get you home, sir.',
      'Have you no light, sir? ’Tis ill walking without one.',
      'I have carried this bill since eighty-eight, sir, and never struck any man with it.',
      'There are but four of us to watch the whole ward, sir, and two are old.',
      'All’s well in this ward, sir.',
    ],
    beggar: [
      'God bless you, master, if you have a penny. God bless you, if you have none.',
      'I was at the wars in the Low Countries, master, and they never paid me.',
      'I had a house at midsummer, master, and there were five of us in it. The rest are dead.',
      'They whip me out at Aldgate, master, and I come in again at Bishopsgate.',
      'Good master, I have not eaten since yesterday.',
      'I have a passport to beg my way home to Lincoln, master.',
    ],
    prisoner: [
      'Ten pound I owe, and shall owe it till I die here.',
      'A penny for the box, sir. God reward you.',
      'My creditor goes by every day, sir, and will not look at me.',
      'I must pay the keeper for my bed here, sir. How shall I ever pay my debt?',
      'I had a shop, sir. They that owed me money did not pay, and so I could not.',
    ],
    waterman: [
      'Over the water, sir? The Rose is shut, and the bear garden too.',
      'Take a sculler, sir. It is half the price of a pair of oars.',
      'We put up a petition once to have the Rose open again, sir. We live by them that go to plays.',
      'Since they shut the playhouses, sir, I have not half the work that I had.',
      'I’ll not go under the Bridge at the ebb, sir. Men have been drowned there.',
    ],
    child: [
      'Are you a player? Say something!',
      'My mother saith I must not talk with strangers.',
      'Can you roar, sir? I can.',
      'I hold my breath when I go by a red cross.',
      'Will you play with us? You must be the Spaniard.',
      'We played at burying to-day. I was the sexton.',
      'I have lost a tooth, and I did not weep.',
    ],
    preach: [
      'Repent! This sickness is the scourge of God for the sins of this City!',
      'Will you hear the word, sir, or go by it?',
      'The cause of plagues is sin, and the cause of sin are plays!',
      'Do not smile, sir. They smiled in Jerusalem, before it was destroyed.',
      'They have shut the playhouses, and left open the alehouses!',
    ],
    searcher: [
      'Keep off, sir. This house is shut up by order.',
      'I am sworn to this work, sir. Stand away.',
      'They knock upon the door at night, sir, and I may not let them out.',
      'No neighbour will drink with me now, sir. They fear that I carry the sickness.',
      'I bring them bread, and they ask me what day it is.',
    ],
    cutpurse: [
      'God give you good day, sir. A good cloak, that.',
      'I have nothing to say to you, master.',
      'You should wear your purse within your doublet. There be knaves abroad.',
      'There is a great press of people here to-day, sir.',
    ],
    tapster: [
      'Anon, anon, sir! Will you step in?',
      'Small beer, sir, or double?',
      'Come in, sir. At the door you do but let in the cold.',
      'Strong beer is good against the sickness, sir. So my customers say.',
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
      'I carry hay to the City, and dung home to the fields.',
      'The way is good till the first week of rain, and then the cart sticks fast.',
    ],
    hawker: [
      'I was up at four with these, and I must be in Cheapside by seven.',
      'I go in every day with milk and eggs, and I come home with the money.',
    ],
    master: [
      'Half my neighbours let their upper chambers to Londoners this summer. I would not.',
      'They say wheat will be dear by the spring. I am in no haste to sell.',
    ],
    gentle: [
      'Good day, sir. You are upon my father’s land, but it is no matter.',
      'We came out of the City in June, and shall go home when there are fewer dead.',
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
    ['What had you for the heifer?', 'Thirty shillings. I hoped for more.'],
    ['Is it true they have put down the players?', 'Ay, since the sickness. My wife is glad of it, and my son is not.'],
    ['Your hogs are in my garden again.', 'I will send the boy to fetch them.'],
    ['Will it rain?', 'I think so. The wind is in the west.'],
    ['There is a man in the lane from London.', 'What would he have?', 'A bed for the night. I would not give him one.'],
  ],
  // The same in London. "How goeth the world" and its
  // answer are from John Eliot's phrase book of 1593. The King of France
  // went to Mass in July of that year. Dogs were killed in time of plague.
  meet: [
    ['How many are dead this week?', 'Fewer than the last, saith the bill. Yet many hundreds.', 'God keep us.'],
    ['They say the playhouses shall be shut till Christmas.', 'So much the better. There will be fewer cutpurses in the fields.'],
    ['Will you to Paul’s on Sunday?', 'Ay, if the preacher be short.', 'He is never short.'],
    ['Your boy is run away again.', 'He will come home when he is hungry.'],
    ['Coals are dear.', 'They are. And it will be a cold winter.'],
    ['Have you paid the scavenger?', 'I have paid him. He hath not swept.'],
    ['The Court is at Windsor for the sickness.', 'Ay, and the Court’s money with it.'],
    ['Is your master within?', 'He is, and very angry.'],
    ['A fair day, neighbour.', 'Too fair for October. We shall have rain.'],
    ['They have shut up the house by the church.', 'Whose house?', 'The shoemaker’s. He hath two children.'],
    ['How goeth the world with you?', 'Sick in my purse, and lusty of body.', 'Courage, neighbour. The one will cure the other.'],
    ['What news out of France?', 'The King is gone to Mass.', 'Then our men died there for nothing.'],
    ['What news?', 'None, God be thanked.'],
    ['Is your brother come home from the wars?', 'He is. But he hath lost an arm.'],
    ['Heard you the bell all night?', 'Ay. They buried nine at our church.'],
    ['Where had you that cloak?', 'Of the broker, good cheap.', 'Whose was it before?', 'I asked him not. It may have been a dead man’s.'],
    ['I dreamt of you last night.', 'Did I pay you?', 'No.', 'Then it was a true dream.'],
    ['Lend me a shilling till Saturday.', 'You owe me two already.', 'You shall have all three together.'],
    ['You look not well, neighbour.', 'Softly! They will shut me up.', 'What is it, then?', 'A surfeit of herrings.'],
    ['They are killing the dogs again.', 'I have mine under the bed.', 'And doth he keep quiet?', 'Better than the children.'],
    ['What saith the almanac?', 'That it will rain, or else be fair.', 'Then it is a true one.'],
    ['These strangers work upon holidays.', 'They have children to feed.', 'So have I.', 'Then you know why.'],
    ['There is another paper on the Dutch church wall.', 'What saith it?', 'That all the strangers must be gone.', 'God help them. They work hard enough.'],
    ['I have sold my horse.', 'For how much?', 'Three pounds. He is old.'],
    ['Go you not into the country?', 'They will have no Londoners there.', 'You were born in Kent.', 'I told them so. They would not let me come near.'],
    ['My neighbour takes tobacco against the sickness.', 'Doth it do him good?', 'He saith so. The whole house stinks of it.'],
    ['Three subsidies! Who is to pay three?', 'Every one of us, neighbour.'],
    ['When shall I have my money?', 'On Saturday.', 'You said so last week.', 'I know it. I had no work last week.'],
    ['Your mistress keeps a good table.', 'She doth. But we eat in the kitchen.'],
    ['He hath married the widow, then.', 'He hath, and he hath her shop by it.'],
    ['They hanged a man at Tyburn for a horse.', 'Was it a good horse?', 'It was lame.'],
    ['My grandam had a Saint Anne over her bed.', 'And what is there now?', 'Nothing. We were bidden to take it down.'],
    ['What is the matter yonder?', 'I know not. They are all looking at some thing.'],
    ['They say the Spaniard will come again.', 'They say so every year.'],
    ['Come no nearer. I hear you well enough.', 'I have washed me in vinegar.', 'So I smell.'],
    ['Shall we have a pot of ale?', 'I have business.', 'It will not take long.', 'One pot, then.'],
    ['The baker’s loaf is less every week.', 'Buy two, then.', 'I cannot pay for two.'],
    ['You owe me for a goose.', 'It was a tough goose.', 'You ate it, and you must pay for it.'],
    ['God save you, gossip.', 'And you, neighbour. How do the children?'],
  ],
  // Talk afterwards about what happened in the street.
  gossip: {
    noise: [
      ['What noise was that?', 'Some prentice hath let fall his master’s goods.'], ['Heard you not that?', 'Ay, marry, and half Cheap heard it.'],
      ['Is it the Spaniard?', 'It is the cooper.'], ['God save us, what was that?', 'Some body hath let a thing fall.'],
    ],
    chase: [
      ['What, have they taken him?', 'Not they, faith. He slipped away like an eel.'], ['A cutpurse, in broad day!', 'Look to your purse, then.'],
      ['Saw you his face?', 'No. He ran too fast.'], ['Why ran you not after him?', 'What, and leave my own purse here alone?'],
      ['He had a very honest face.', 'They have all honest faces. How else should they come near you?'],
    ],
    fall: [
      ['Saw you how he fell?', 'Flat in the kennel, poor soul.'], ['One struck him down.', 'Some gallant in haste, I warrant you.'],
      ['Is he hurt?', 'He sweareth too well for a hurt man.'],
    ],
    fight: [
      ['What was the quarrel?', 'God knoweth. First words, and then fists.'], ['Who had the better of it?', 'Neither. They both bled.'],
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
    'Buy of me, sir. My neighbour’s are three days old.', 'It is a fair price, sir. I pay more for it than I did.',
  ],
  flesh: [
    'A shoulder of mutton, sir? Killed but yesterday.', 'No flesh of a Friday, sir. It is the law.',
    'This beast was driven up out of Wales, sir. It is very good beef.', 'Tripe is good cheap, sir, and it fills the belly.',
    'The clerk of the market weighed it himself, sir. It is good weight.',
  ],
  cook: [
    'Hot pies and roast meat, sir! A penny the piece.', 'It is mutton, sir, with a little onion.',
    'The best goose in London, and the dearest.', 'Stand here and smell to it, sir, and welcome. Many do that cannot buy.',
  ],
  herbs: [
    'Rosemary, sir? They wear it to weddings and to buryings. I sell it most for buryings now.', 'Rue and wormwood against the sickness, sir. You must strew it upon the floor.',
    'Smell to it, and you shall not smell the street.', 'What ails you? I have a leaf for most things.',
  ],
  meal: [
    'Corn is good cheap this year, sir. We had a good harvest.', 'Ground at Stratford mill, sir, good and dry. I mean Stratford at Bow.',
    'They say that all millers are thieves, sir. I give good measure.',
  ],
  poultry: [
    'Up out of Essex before day, sir, these hens.', 'Feel the breast of her, sir. Fat as an alderman.', 'This is a capon, sir, very fat and tender.',
  ],
  dairy: [
    'I came in from Islington with these eggs, and not one broken.', 'Butter, sir, of my own cow. I can tell you her name.',
    'Essex cheese, sir. It is hard, but it will keep all the winter.',
  ],
  wool: ['Cotswold wool, sir. There is none better in England.', 'I sold all this to a merchant for Middelburg. Now he is dead, and I have it to sell again.'],
  leather: ['Tanned at Bermondsey, sir. It lay a year in the pit.', 'Smell to it, sir. So you may know that it is well tanned.'],
  fish: [
    'Fresh off the boat this tide, sir.', 'Herrings for Friday, sir? Eat fish, and maintain the navy.', 'Smell to it, sir. It is very fresh.',
    'He was in the sea yesterday, sir.',
  ],
  onions: ['Onions of Flanders, sir, the sweetest that ever made you weep.', 'Peel one and hang it up in your chamber, sir. They say that it draweth the infection.'],
  salt: ['Bay salt out of France, sir, for your fish and your flesh.', 'The wars in France make it dear, sir.'],
  oranges: ['Oranges, sir, come up the river this week, as sweet as honey.', 'They grew in Spain, sir. The merchants bring them, war or no war.'],
  farrier: ['Hold his head, sir, I pray you. He kicks.', 'Shoe him? Two pence the shoe, sir.', 'He hath lost a nail, sir. He will lose the shoe next.'],
  hay: ['Good meadow hay, sir, for your nag or your bed.', 'This is for a gentleman’s horse. He lieth softer than I.'],
  customer: [
    'It is a penny more than last week, and there is less of it.', 'I came for a capon, sir. I cannot stay to talk.', 'I am sent for eggs, sir, and I must make haste.',
    'I try them all before I buy, sir. They do not love me for it.', 'There were seven at our table, sir, and now there are four. I buy too much.',
  ],
  whitster: [
    'Mind the cloth, sir! Tread not on it.', 'Three days in the sun, sir, and it comes up white.', 'Fetch the water, Nan, it drieth in streaks.',
    'There’s many a lord’s shirt here, sir. Have a care of them.',
  ],
  cloth: ['Keep off the tenters, sir. That cloth is wet.', 'If we stretch it too much, sir, the searchers will not pass it.'],
  archer: [
    'Every man under threescore must keep a bow, sir, by the statute.', 'That was two bows short.',
    'They will have us shoot with calivers now, sir. I like the bow better.', 'A new bow is dear, sir. This was my father’s.',
  ],
  gunner: ['The gunners of the Tower shoot here, sir. Stand well back.', 'Powder is dear, sir. We shoot but once in the week.', 'What say you, sir? The guns have made me deaf.'],
  looker: ['He will not hit the mark to-day.', 'My money is on the tall one.', 'I shot better when I was of his age.', 'The wind carried that one wide.'],
  sexton: [
    'Three more to-day. The ground will not take many more.', 'Lime, and then earth, and then lime. That is the order.', 'Stand off, sir. They died of the sickness.',
    'The rich lie within the church, and the poor lie here, and the digging is all one.', 'I digged for my own brother on Tuesday. I made it a good one.',
  ],
  mourner: ['He was well on Monday.', 'They will let me come no nearer. Which grave is it, can you see?', 'I have his hat here. I know not what to do with it.', 'God hath him now.'],
  raker: ['The cart comes on Saturday, sir. It must lie here till then.', 'Look to your shoes, sir.', 'They throw every thing into the street, sir, and I must carry it away.'],
  traveller: [
    'We came up from Norwich in four days.', 'Is the carrier for Oxford in this yard, sir?', 'Have they a bed, think you, or must I lie in the hay?',
    'At every town they asked me if I came from London, and stood off.', 'I am come up to law, sir, and they tell me that the courts are at St Albans. I came through it.',
  ],
  idler: [
    'There was a hanging here last month. Saw you it?', 'They say a lord shall lose his head here before Christmas.', 'I stand here to be hired, sir.',
    'I have stood here since morning, sir, and seen nothing.',
  ],
})
Object.assign(street.shout, {
  haggle: [
    'What’s the price? What, for that?', 'By my fay, I’ll give thee three pence. Not a farthing more.', 'Is it fresh, say you? Come, let me smell to it.',
    'I had it better cheap last week.', 'You ask too much by a great deal.', 'You mock me, surely.', 'Let us have but one word. What is it?',
  ],
  ask: [
    'At a word, four pence. ’Tis good cheap.', 'Five pence to you, mistress.', 'I love not many words. Take it for three pence, and be gone.', 'As fresh as May, by my troth.',
    'Not a farthing less. I have children.', 'What offer you, then?', 'Take it or leave it, mistress.',
  ],
  sold: ['Done, then.', 'Well, there’s the money.', 'God be with you.', 'I was ever a fool at market.'],
  stall: ['Off with you! This is my standing!', 'Away! Go cry your wares in another street!', 'Get you gone, or I’ll call the clerk of the market!', 'I pay for this ground, huswife!'],
  pitch: ['I’ll stand where I list.', 'Hard words for a poor woman.', 'Keep your stall, then, and much good may it do you.'],
  fast: ['Fast! Fast there!', 'Hold! There’s one before the mark!'],
  range: ['What, man, art thou mad? Stand from the mark!', 'Fast, I say! Stand wide, man!', 'Would you have an arrow in you?'],
  shoot: ['Loose!', 'Now for it.', 'Well shot, by my troth!', 'Short. Again.', 'Wide, wide, as wide as Kent!'],
  stallThief: ['Thief! He hath her purse!', 'Stop him! A cutpurse in the market!'],
})
