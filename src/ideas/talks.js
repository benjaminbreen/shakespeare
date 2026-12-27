// What two people may be saying when Will stops to listen.
//
// All of it is written for the game, in the manner set out in src/audio/Speech.md.
// The matter is that of October 1593 where it can be: the playhouses shut for
// the plague since the winter, the law term moved to St Albans, Marlowe dead
// in May over what was called a reckoning, Kyd questioned for his papers, the
// French king gone to Mass, three witches hanged at Huntingdon, Pembroke's Men
// with their clothes in pawn, a libel on the wall of the Dutch church, spices
// from the great carrack still for sale. Where that is stretched to a fair
// guess the talk says so. The rest is the common talk of any year.
//
// Each has one line that Will could use. `then` is what stands beside it: a
// passage on the same matter from a book of the time (shelf.js), or
// Shakespeare's own words. tests/world/ideas.mjs checks both, except the two in
// `elsewhere` below. That he had any of them from a street is invented.
//
// A talk may be two lines or eight. One that is changed needs a new id, so that
// a kept game offers it again, and a row in src/writing/parts.js.
//
// who    the two voices, by their names in scripts/audio/cast.json. They say
//        what sort of person can have the talk (src/audio/suits.js)
// lines  [who speaks, what, rank]: rank 2 is the line to keep, 1 a good one
// gist   what he takes away if he keeps no line
// secret they would stop if they saw him listening
// hour   0 morning, 1 evening, 2 night
// as     a name to show in place of the person's own
import { audience } from '../houses/day.js'

export const talks = [
  {
    // The law asked for nine months in the pit (Greene, A Quip for an Upstart Courtier).
    id: 'soles', title: 'A pair of shoes', who: ['old', 'lad'],
    lines: [
      [1, 'These shoes are but a month old, and the soles are gone.', 1],
      [0, 'The hide was not half tanned. It should lie nine months in the pit, and they take it out at three.', 2],
    ],
    gist: 'Nothing is made to last now.',
    then: ['It is so badly tanned, that when it comes to the wearing, then it fleets away like a piece of brown paper.', 'quip'], tags: ['trade', 'poverty', 'clothes'],
  },
  {
    // Nashe’s tale. Richard Tarlton had died in 1588.
    id: 'tarlton', title: 'A country justice', who: ['smith', 'goodwife'],
    lines: [
      [1, 'When the Queen’s Men played in our town, Tarlton put out his head, and we all laughed.', 1],
      [0, 'So did every man that ever saw him.'],
      [1, 'The justice beat us on the head for it with his staff. He said that they were the Queen’s servants.', 2],
    ],
    gist: 'Country justices are fools.',
    then: ['In that they being but farmers and poor country hinds would presume to laugh at the Queen’s men, and make no more account of her cloth in his presence.', 'pierce'], tags: ['theatre', 'law', 'fool', 'comedy'],
  },
  {
    // 6 April 1580. The gentlemen of the Middle Temple, and the boy killed in Christ Church, are
    // in Churchyard’s pamphlet.
    id: 'knives', title: 'The year of the earthquake', who: ['matron', 'wife'],
    lines: [
      [1, 'Where was your husband in the year of the earthquake?'],
      [0, 'He waited at supper in the Temple. The gentlemen ran out with their knives in their hands.', 2],
      [1, 'I was at the sermon in Christ Church. A stone fell from the roof, and killed the shoemaker’s boy.', 1],
    ],
    gist: 'Every body remembers the earthquake.',
    then: ['It caused a number of gentlemen (being set to supper) to run forth with their knives in their hands, fearing that it would fall.', 'earthquake'], tags: ['memory', 'fear', 'death'],
  },
  {
    // How usurers got round the law: part of the loan was in goods that nobody wanted.
    id: 'brownpaper', title: 'A hundred pounds', who: ['citizen', 'clerk'],
    lines: [
      [0, 'I borrowed a hundred pounds of him, and he gave me forty.', 1],
      [1, 'And the other sixty?'],
      [0, 'I had it in lute strings and brown paper. And I must pay him the whole hundred at Easter.', 2],
    ],
    gist: 'Never borrow of a usurer.',
    then: ['And threescore in wares, dead stuff God wot: as lute strings, hobby horses, or (if he be greatly favoured) brown paper or cloth.', 'cony'], tags: ['money', 'law', 'danger'],
  },
  {
    id: 'watch', title: 'The watch', who: ['old', 'porter'], hour: [1, 2],
    lines: [
      [1, 'How if we meet a thief, neighbour?'],
      [0, 'Then we let him go by, and keep ourselves from harm.', 1],
      [1, 'Are we not the watch? Should we not take him?'],
      [0, 'A thief is ill company. If he will go away, let him, and thank God that we are rid of him.', 2],
      [1, 'And what shall we do all the night?'],
      [0, 'Sit upon the bench by the church, and sleep.'],
    ],
    gist: 'The watch is never there when it is wanted.',
    then: ['The most peaceable way for you, if you do take a thief, is to let him show himself what he is and steal out of your company.', 'ado'], tags: ['law', 'night', 'comedy'],
  },
  {
    id: 'sorrow', title: 'A bad debt', who: ['goodwife', 'carter'],
    lines: [
      [0, 'He oweth me for nine suppers.'],
      [1, 'Who, the fat knight?'],
      [0, 'Ay. He saith he is not fat with eating. He saith that grief hath blown him up.', 2],
      [1, 'It must be a great grief.'],
      [0, 'It is great enough to eat a whole goose, and ask for more.', 1],
    ],
    gist: 'Fat men make bad debts.',
    then: ['A plague of sighing and grief! It blows a man up like a bladder.', '1h4'], tags: ['drink', 'comedy', 'knight'],
  },
  {
    id: 'twins', title: 'Which of them owes it', who: ['wife', 'maid'],
    lines: [
      [0, 'I paid a man on Monday, and on Tuesday he came and asked me for his money again.'],
      [1, 'Then he is a thief.'],
      [0, 'No. It was his twin brother that I had paid. They are as like as two drops of water.', 1],
      [1, 'Did he not know that his brother was here?'],
      [0, 'He had not seen him since they were children. He wept, and asked me which way he went.', 2],
    ],
    gist: 'There is no telling some brothers apart.',
    then: ['I to the world am like a drop of water that in the ocean seeks another drop.', 'err'], tags: ['twins', 'family', 'comedy'],
  },
  {
    // Peele wrote the verses for Sir Henry Lee, who gave up tilting in 1590 at fifty-seven.
    id: 'helmet', title: 'An old helmet', who: ['citizen', 'old'],
    lines: [
      [0, 'What is become of the helmet that you had in the wars?'],
      [1, 'I set it in the garden, and the bees are in it.', 2],
      [0, 'Will you not put them out?'],
      [1, 'Not I. I shall never wear it again, and they give me honey.', 1],
    ],
    gist: 'Every man has his day.',
    then: ['His helmet now shall make a hive for bees, and lovers’ sonnets turn’d to holy psalms.', 'polyhymnia'], tags: ['age', 'war', 'time'],
  },
  {
    // Lupton has this of asses in general, from Mattioli.
    id: 'hemlock', title: 'An ass asleep', who: ['smith', 'carter'],
    lines: [
      [0, 'The ass lay so still that we took him for dead, and began to flay him.', 1],
      [1, 'And was he not dead?'],
      [0, 'He had eaten hemlock, and it made him sleep. He rose up with half his skin off.', 2],
    ],
    gist: 'Look well to what your beasts eat.',
    then: ['As they have been flaying of their skins (thinking that they were dead), the silly asses have stirred and wakened out of their sleep.', 'lupton'], tags: ['sleep', 'poison', 'death'],
  },
  {
    // John Brewen, goldsmith. Anne Brewen was burned in Smithfield for it in June 1592, two years
    // after. The pamphlet has him thank her for the dish.
    id: 'sops', title: 'Three days married', who: ['maid', 'wench'],
    lines: [
      [0, 'Anne Brewen poisoned her husband three days after they were married.', 1],
      [1, 'How did she give it him?'],
      [0, 'In his sugar sops. He thanked her for making them.', 2],
    ],
    gist: 'No man knows whom he hath married.',
    then: ['Ay marry, with a good will, wife (quoth he), and I take it very kindly that you will do so much for me.', 'brewen'], tags: ['murder', 'marriage', 'poison', 'tragedy'],
  },
  {
    // The plot of Greene’s Philomela.
    id: 'trial', title: 'A jealous husband', who: ['gentle', 'citizen'], secret: true,
    lines: [
      [0, 'He hath asked me to court his wife, to try if she be honest.', 2],
      [1, 'And will you do it?'],
      [0, 'I told him no. Now he thinks that I have done it already.', 1],
    ],
    gist: 'Jealous men are fools.',
    then: ['That he should be the man to make experience of her honesty, although the gentleman were very unwilling … doubting lest in dallying with the flame, he might burn his finger.', 'philomela'], tags: ['jealousy', 'marriage', 'secret'],
  },
  {
    id: 'ratsbane', title: 'Something for the rats', who: ['clerk', 'gentle'], secret: true,
    lines: [
      [1, 'I would buy poison.'],
      [0, 'A man may hang for selling it.'],
      [1, 'You look as if you had not eaten today. Here is gold.', 1],
      [0, 'My conscience saith no.'],
      [1, 'And what saith your belly?'],
      [0, 'It saith yes. I take your money because I am poor, and not because I am willing.', 2],
    ],
    gist: 'Every man has his price.',
    then: ['My poverty, but not my will consents.', 'rom'], tags: ['poison', 'poverty', 'secret', 'tragedy'],
  },
  {
    id: 'legs', title: 'A leg lost in Brittany', who: ['porter', 'smith'],
    lines: [
      [1, 'My brother lost his leg in Brittany, in the Queen’s wars.'],
      [0, 'God help him. Was it a just war?'],
      [1, 'He knows not. He saith, if it was not, the sin is upon the prince that sent him.', 1],
      [0, 'That is some comfort.'],
      [1, 'He saith that all the legs and arms cut off in the wars will come before God, and ask the prince why.', 2],
    ],
    gist: 'It is the poor who fight the wars.',
    then: ['All those legs and arms and heads, chopp’d off in a battle, shall join together at the latter day.', 'h5'], tags: ['war', 'king', 'soldier'],
  },
  {
    // The youngest daughter’s answer is the one in Holinshed’s story of King Leir.
    id: 'twelvepence', title: 'A father’s will', who: ['wife', 'matron'],
    lines: [
      [0, 'He asked his three daughters how much they loved him, before he made his will.'],
      [1, 'And what said they?'],
      [0, 'The two eldest said, better than their lives. The youngest asked him how much he had.', 2],
      [1, 'What did he leave her?'],
      [0, 'Twelve pence. The other two have the house.', 1],
    ],
    gist: 'Children are ungrateful.',
    then: ['So much as you have, so much you are worth, and so much I love you, and no more.', 'holinshed'], tags: ['family', 'money', 'age'],
  },
  {
    // Lavater has this from Erasmus, of a priest abroad. That it was done in England in King
    // Henry’s time is invented.
    id: 'crabs', title: 'Lights in the churchyard', who: ['lad', 'old'], hour: [1, 2],
    lines: [
      [1, 'When I was a boy, there were lights that crept about the churchyard at night.', 1],
      [0, 'Were they ghosts?'],
      [1, 'They were crabs. The priest had set candles on their backs, and told us that they were souls.', 2],
      [0, 'Why would he do so?'],
      [1, 'To make us pay for Masses.'],
    ],
    gist: 'There are ghosts about at this time of year.',
    then: ['This priest upon Easter eve put live crabs privily into the churchyard, having wax candles alight cleaving to their sides.', 'lavater'], tags: ['ghost', 'night', 'religion', 'comedy'],
  },
  {
    // Henslowe wrote on 28 September 1593 that Pembroke’s Men had been home five or six weeks,
    // and had pawned their apparel.
    id: 'robes', title: 'A company of players', who: ['clerk', 'carter'],
    lines: [
      [1, 'Pembroke’s Men are come home. They could not live by playing in the country.', 1],
      [0, 'What is become of their apparel?'],
      [1, 'It is all in pawn. I saw the king’s robe at the broker’s, among the old cloaks.', 2],
    ],
    gist: 'It’s a bad year for players.',
    then: ['My very share in playing apparel will not be sold for two hundred pounds.', 'groatsworth'], tags: ['theatre', 'king', 'poverty', 'clothes'],
  },
  {
    id: 'reckoning', title: 'A name spoken low', who: ['gentle', 'clerk'], secret: true,
    lines: [
      [1, 'They say that Kit Marlowe was killed about a supper.'],
      [0, 'About the reckoning for it. They could not agree who should pay.', 1],
      [1, 'There were four men in a little room at Deptford, and three came out.'],
      [0, 'It is a great price for a supper.', 2],
      [1, 'Do you believe it?'],
      [0, 'Speak softly. Those three have friends at Court.'],
    ],
    gist: 'Marlowe is dead, and there’s an end.',
    then: ['It strikes a man more dead than a great reckoning in a little room.', 'ayl'], tags: ['marlowe', 'death', 'secret', 'poet'],
  },
  {
    // From Rich’s tale of two brothers and their wives.
    id: 'trunk', title: 'Two suitors', who: ['maid', 'wench'],
    lines: [
      [0, 'A lawyer and a doctor would both have my mistress. She shut the lawyer up in a trunk.', 1],
      [1, 'And the doctor?'],
      [0, 'He carried the trunk home upon his back. She had told him that she was in it.', 2],
    ],
    gist: 'Some women have too many suitors.',
    then: ['I would I had carried thee to the gallows (quoth the doctor) so I had escaped this scouring.', 'farewell'], tags: ['love', 'disguise', 'comedy'],
  },
  {
    id: 'hose', title: 'Her brother’s clothes', who: ['matron', 'wife'],
    lines: [
      [1, 'My niece went a month in her brother’s clothes, and served a gentleman as his page.'],
      [0, 'And did no body know that she was a maid?'],
      [1, 'No body. They all liked the boy very well.', 1],
      [0, 'Where was the harm, then?'],
      [1, 'The draper’s daughter is in love with the boy, and cannot eat for it.', 2],
      [0, 'Alas, poor heart! You must tell her.'],
    ],
    gist: 'Clothes make the man.',
    then: ['Disguise, I see thou art a wickedness wherein the pregnant enemy does much.', 'tn'], tags: ['disguise', 'love', 'comedy'],
  },
  {
    id: 'assears', title: 'Somebody’s dream', who: ['carter', 'goodwife'],
    lines: [
      [0, 'I dreamed that I had the ears of an ass.', 1],
      [1, 'It is good luck, if you be a philosopher. To any other man it is a sign of hard labour.', 2],
      [0, 'I am a carter.'],
    ],
    gist: 'Never eat cheese at night.',
    then: ['If any dreameth that he thinketh to have ears like an ass, signifieth good to philosophers alone … But to other persons, this dream signifieth bondage, and painful labours.', 'dreams'], tags: ['dream', 'book', 'comedy'],
  },
  {
    id: 'strangers', title: 'A stranger’s answer', who: ['carter', 'french'], as: [null, 'A Frenchwoman'],
    lines: [
      [0, 'They set a paper upon the Dutch church. It said that all you strangers must go home.'],
      [1, 'I read it. It said that they would cut our throats if we stayed.', 1],
      [0, 'And why do you not go?'],
      [1, 'They burned my house there. If they burned yours, to what country would you go?', 2],
      [0, 'I never thought of that.'],
      [1, 'I would you had. We are neighbours.'],
    ],
    gist: 'There’s ill feeling against the strangers.',
    then: ['Whither would you go? What country, by the nature of your error, should give you harbour?', 'more'], tags: ['strangers', 'mercy', 'law'],
  },
  {
    // What old men of his village told William Harrison, in his Description of England.
    id: 'pillow', title: 'Two old men', who: ['old', 'old2'],
    lines: [
      [0, 'My father lay all his life upon straw, with a log under his head.', 1],
      [1, 'Had he no pillow?'],
      [0, 'He said that a pillow was for a woman in childbed.', 2],
      [1, 'My son hath three.'],
    ],
    gist: 'Men lie too soft now.',
    then: ['Pillows (said they) were thought meet only for women in childbed.', 'holinshed'], tags: ['age', 'memory', 'sleep'],
  },
  {
    id: 'dial', title: 'A gentleman’s watch', who: ['lad', 'clerk'],
    lines: [
      [0, 'My master carries a watch in his pocket.'],
      [1, 'To know the hour?'],
      [0, 'He takes it out, and looks upon it, and saith very sadly that it is ten of the clock.', 2],
      [1, 'Why should that make him sad?'],
      [0, 'He saith that we grow older every hour, and then we die.', 1],
      [1, 'He might have known that without a watch.'],
    ],
    gist: 'Time flies.',
    then: ['And then he drew a dial from his poke, and, looking on it with lack-lustre eye, says very wisely, “It is ten o’clock.”', 'ayl'], tags: ['time', 'comedy', 'fool'],
  },
  {
    // Hurt soldiers were given papers that let them beg.
    id: 'begging', title: 'What they gave him', who: ['wench', 'porter'],
    lines: [
      [0, 'What did they give him for the leg that he lost?'],
      [1, 'A paper with a seal upon it. It saith that he may beg.', 2],
      [0, 'And do men give to him?'],
      [1, 'The constable set him in the stocks, and never read the paper.', 1],
    ],
    gist: 'Old soldiers are soon forgotten.',
    then: ['And suffer poor soldiers to beg, and will sooner afford him a pair of stocks, than a single penny for his alms.', 'pathway'], tags: ['war', 'soldier', 'poverty'],
  },
  {
    // The tale is told in The Defence of Cony-catching. The law term was kept at St Albans
    // that autumn, because of the plague.
    id: 'walnut', title: 'Two lawyers and a fool', who: ['smith', 'citizen'],
    lines: [
      [1, 'I ride to St Albans tomorrow. The courts are there, because of the plague.'],
      [0, 'Is it still your father’s field?'],
      [1, 'It is. I have sold two other fields to pay the lawyers.', 1],
      [0, 'Two lawyers once begged a piece of land of King Harry, and he let his fool judge between them.'],
      [1, 'What did the fool?'],
      [0, 'He cracked a walnut, and gave them half the shell apiece.', 2],
      [1, 'And who had the nut?'],
      [0, 'A man out of the King’s pantry. He had the land too.'],
    ],
    gist: 'Lawyers are all thieves.',
    then: ['This lawyer shall have good books, and this fair promises, but my fellow of the Pantry shall have the land.', 'cony'], tags: ['law', 'fool', 'king', 'comedy'],
  },
  {
    id: 'pepper', title: 'Pepper from the carrack', who: ['citizen', 'wife'],
    lines: [
      [1, 'Is this pepper out of the great carrack?'],
      [0, 'It is. I had it of a sailor that was aboard when she was taken.', 1],
      [1, 'Then he stole it.'],
      [0, 'They all stole. The Queen’s officers could not stop them.'],
      [1, 'And what news of your own ship?'],
      [0, 'She struck upon a rock. All her spice and her silk went into the sea.', 2],
    ],
    gist: 'What the sea gives, it takes away.',
    then: ['Would scatter all her spices on the stream, enrobe the roaring waters with my silks.', 'mv'], tags: ['sea', 'money', 'fortune'],
  },
  {
    // The quotation begins a mock medicine for love.
    id: 'lovesick', title: 'Sick for love', who: ['maid', 'crone'],
    lines: [
      [0, 'He saith that he is sick for love of me.', 1],
      [1, 'Doth he eat?'],
      [0, 'He ate a whole pie at our house on Sunday.', 2],
    ],
    gist: 'Young men will say anything.',
    then: ['Take two ounces of the sound of a bell when it is rung for a man’s soul that died for love.', 'brusanus'], tags: ['love', 'food', 'comedy'],
  },
  {
    id: 'crystal', title: 'The Queen’s looking-glass', who: ['lady', 'gentle'], secret: true,
    lines: [
      [0, 'The Queen will have no looking-glass in her chamber.'],
      [1, 'How doth she know if she be well painted?'],
      [0, 'Her maids tell her that she is fair.', 1],
      [1, 'And is she?'],
      [0, 'She is sixty. They swear that she hath the same face that is upon the old coins.', 2],
    ],
    gist: 'The Queen is not so young as she was.',
    then: ['The crystal glass, which glimseth brave and bright, and shows the thing much better than it is.', 'steel'], tags: ['queen', 'court', 'age', 'secret'],
  },
  {
    id: 'suit', title: 'A suit at Court', who: ['essex', 'gentle'], secret: true,
    lines: [
      [0, 'I ask the Queen for one place, for one man, and she talks of the weather.'],
      [1, 'Did she deny you?'],
      [0, 'No. She smiled, and put me off to another day.', 1],
      [1, 'She might have been angry, my lord.'],
      [0, 'I know it. She hath the power to hurt me, and she lets me see that she will not use it.', 2],
      [1, 'My lord, the door is open.'],
    ],
    gist: 'It’s hard to get on at Court.',
    then: ['They that have power to hurt, and will do none, that do not do the thing they most do show.', 'son'], tags: ['court', 'queen', 'power', 'secret'],
  },
  {
    // Married in the autumn of 1591, found out and sent to the Tower in the summer of 1592.
    // The poem is thought to be Ralegh’s own. The Phoenix Nest printed it without his name.
    id: 'dorset', title: 'A secret marriage', who: ['lady', 'wife'], secret: true,
    lines: [
      [0, 'Sir Walter Ralegh married one of the Queen’s own maids in secret.', 1],
      [1, 'What did the Queen?'],
      [0, 'She sent them both to the Tower, and would not let them lie together.', 2],
      [1, 'And where are they now?'],
      [0, 'In Dorsetshire. He may not come to the Court.'],
    ],
    gist: 'Marry in haste, repent at leisure.',
    then: ['Like truthless dreams, so are my joys expired … Of all which past, the sorrow only stays.', 'phoenix'], tags: ['love', 'court', 'marriage', 'secret'],
  },
  {
    // The dress is that in the proclamation of 18 October 1591. The dinner is invented.
    id: 'feather', title: 'A guest at dinner', who: ['matron', 'clerk'], secret: true,
    lines: [
      [1, 'They searched the house two days for a priest, and he sat at dinner with them.', 2],
      [0, 'And did they not know him?'],
      [1, 'He wore a red doublet, and a feather in his hat.', 1],
    ],
    gist: 'There are priests hidden in half the houses of England.',
    then: ['And generally all, or the most part, as soon as they are crept in, are clothed like gentlemen in apparel, and many as gallants, yea in all colours, and with feathers.', 'priests'], tags: ['religion', 'secret', 'disguise', 'danger'],
  },
  {
    id: 'changeling', title: 'A child in the wood', who: ['matron', 'maid'],
    lines: [
      [0, 'Never leave the child alone under a hedge. The fairies steal the fair ones.'],
      [1, 'What would they do with him?'],
      [0, 'The fairy queen hath one stolen boy already, and her husband would have him for his page.', 2],
      [1, 'And will she not give him up?'],
      [0, 'No. They have fallen out about it, and that is why we have so much rain.', 1],
    ],
    gist: 'It’s bad luck to leave a baby out of doors.',
    then: ['And jealous Oberon would have the child knight of his train, to trace the forests wild.', 'mnd'], tags: ['fairies', 'childhood', 'weather'],
  },
  {
    id: 'roarers', title: 'A bad crossing', who: ['carter', 'gentle'],
    lines: [
      [1, 'There was a great storm, and I told the master of the ship who I was.'],
      [0, 'Why did you so, sir?'],
      [1, 'I would have him take care of me.'],
      [0, 'And what said he?'],
      [1, 'He said that the waves care not for any man’s name, and he bade me pull upon a rope.', 2],
      [0, 'And did you?'],
      [1, 'I did. I pulled as hard as any sailor.', 1],
    ],
    gist: 'Worse things happen at sea.',
    then: ['What cares these roarers for the name of king?', 'tmp'], tags: ['sea', 'king', 'storm'],
  },
  {
    id: 'bed', title: 'A dead man’s will', who: ['wife', 'clerk'],
    lines: [
      [1, 'He hath left his wife a bed in his will.'],
      [0, 'The best bed?'],
      [1, 'No. The second best.', 2],
      [0, 'And who hath the best?'],
      [1, 'It saith not. She hath the one bed, with the furniture to it, and there is no more of her.', 1],
      [0, 'For shame! And they were married so many years.'],
    ],
    gist: 'Where there’s a will there’s a quarrel.',
    then: ['Item, I give unto my wife my second best bed, with the furniture.', 'will'], tags: ['marriage', 'law', 'comedy', 'death'],
  },
  {
    // This happened to a couple named Hodgkinson at Northampton, and Bancroft printed it in 1593.
    // It is moved to London, and the girl is added.
    id: 'christening', title: 'A child’s name', who: ['wife', 'matron'],
    lines: [
      [1, 'Is your sister’s child christened?'],
      [0, 'Not yet. The parson would not do it.'],
      [1, 'Why, what ailed him?'],
      [0, 'They would have the boy called Richard, after her father. He said that there is no Richard in the Bible.', 2],
      [1, 'What would he have him called?'],
      [0, 'He christened a girl last week, and named her More-fruit.', 1],
      [1, 'God help the child. What will you do?'],
      [0, 'We shall carry him to another church on Sunday.'],
    ],
    gist: 'Children have strange names now.',
    then: ['For whence else do these new names and fancies proceed? The Lord is near. More-trial. Reformation. Discipline. Joy-again. Sufficient. From-above. Free-gifts. More-fruit. Dust.', 'positions'], tags: ['names', 'childhood', 'religion', 'comedy'],
  },
  {
    id: 'wager', title: 'A quick wedding', who: ['smith', 'matron'],
    lines: [
      [1, 'He never saw her before Friday, and he will marry her on Sunday.'],
      [0, 'Did he ask what manner of woman she is?'],
      [1, 'He asked how much money she had.', 2],
      [0, 'And did they tell him that she is a scold?'],
      [1, 'They did. He said that he had been at sea in worse storms.', 1],
    ],
    gist: 'He married her for her money.',
    then: ['I come to wive it wealthily in Padua; if wealthily, then happily in Padua.', 'shr'], tags: ['marriage', 'money', 'comedy'],
  },
  {
    // From a tale of a stolen horse in Greene’s second book of cony-catching.
    id: 'blackhorse', title: 'The price of a horse', who: ['porter', 'citizen'],
    lines: [
      [1, 'Did your master ever find his black horse?'],
      [0, 'He bought him again at the market, for twenty marks.', 1],
      [1, 'He bought his own horse?'],
      [0, 'He did not know him. The thief had burned a white star on his forehead.', 2],
      [1, 'How came he to know of it?'],
      [0, 'The thief wrote him a letter the next day, and told him.'],
    ],
    gist: 'Never buy a horse in haste.',
    then: ['I promise thee I like the horse the better, in that once I lost one as like him as might be, but that mine wanted these saddle spots, and this star in the forehead.', 'second'], tags: ['horse', 'thief', 'money', 'comedy'],
  },
  {
    // Angel Day found the fault in a real letter: benevolence was the word for a gift of money.
    id: 'benevolence', title: 'A love letter', who: ['maid', 'wench'], secret: true,
    lines: [
      [1, 'What doth he say in his letter?'],
      [0, 'He craves my benevolence. What is that?', 2],
      [1, 'It is money. He would have you give to the poor.', 1],
      [0, 'I thought that he loved me.'],
    ],
    gist: 'Love letters are all alike.',
    then: ['Thus craving your lawful benevolence, in not me rejecting, your answer comfortable and not intolerable.', 'secretary'], tags: ['letter', 'love', 'comedy', 'secret'],
  },
  {
    id: 'oldcloak', title: 'A widow’s choice', who: ['crone', 'goodwife'],
    lines: [
      [1, 'Is it true that she is married again?'],
      [0, 'On Sunday, to the man that served her husband. He went to the church in her husband’s cloak.', 2],
      [1, 'And her husband not two months dead!', 1],
    ],
    gist: 'Widows soon marry again.',
    then: ['Not unlike unto the widow of Lesbos, which changed all her old gold for new glass.', 'euphues'], tags: ['death', 'marriage', 'clothes'],
  },
  {
    id: 'crow', title: 'Your own name', who: ['clerk', 'lad'],
    lines: [
      [1, 'That is he. That is Shakespeare, the player.'],
      [0, 'The man that Greene wrote against?'],
      [1, 'Ay. Greene called him an upstart crow.', 2],
      [0, 'Why a crow?'],
      [1, 'He said that the man was decked in other men’s feathers, and stole their verses.', 1],
      [0, 'Well, Greene is dead, and the crow is yet alive.'],
    ],
    gist: 'People will talk.',
    then: ['There is an upstart crow, beautified with our feathers.', 'groatsworth'], tags: ['envy', 'theatre', 'poet'],
  },
  {
    id: 'door', title: 'A house opened again', who: ['goodwife', 'porter'],
    lines: [
      [1, 'They took the bar from the plague house this morning.'],
      [0, 'How many came out alive?'],
      [1, 'One. The little boy.'],
      [0, 'God help him. What did he?'],
      [1, 'He ran up and down the street with his arms out. He had been six weeks shut up within.', 2],
      [0, 'Hath any body given him to eat?', 1],
    ],
    gist: 'The sickness is not so bad as it was.',
    then: ['Seal’d up the doors, and would not let us forth.', 'rom'], tags: ['plague', 'childhood', 'mercy'],
  },
  {
    // Last year, because the plague had stopped the baiting. The letter is about the bears at
    // Kenilworth in 1575, and spells face as fiznamy.
    id: 'bearblood', title: 'Near the bear', who: ['lad', 'maid'],
    lines: [
      [0, 'Last year I stood so near to the bear that he shook his blood upon my sleeve.', 2],
      [1, 'Is it there yet?'],
      [0, 'My mother washed it out. I would have kept it to show.', 1],
    ],
    gist: 'It’s dangerous over on Bankside.',
    then: ['And when he was loose, to shake his ears twice or thrice with the blood and the slaver about his physiognomy.', 'laneham'], tags: ['bear', 'comedy', 'danger'],
  },
  {
    // Sidney’s verses in praise of Mopsa make the same mistake on purpose.
    id: 'sapphire', title: 'A lover’s praises', who: ['clerk', 'essex'],
    lines: [
      [1, 'He hath written that her lips are sapphires.', 1],
      [0, 'A sapphire is blue. Would he have her lips blue?', 2],
      [1, 'I told him so. He saith that he cannot change it, for the rhyme.'],
    ],
    gist: 'Poets are liars.',
    then: ['Her forehead jacinth like, her cheeks of opal hue, her twinkling eyes bedecked with pearl, her lips as sapphire blue.', 'arcadia'], tags: ['love', 'verse', 'comedy'],
  },
  {
    id: 'drawers', title: 'A rich man’s son', who: ['carter', 'citizen'],
    lines: [
      [0, 'The rich man’s son is in the tavern again, drinking with the tapsters.'],
      [1, 'His father might buy this whole street. What doth he there?'],
      [0, 'He learns to talk as they do. He can drink with any tinker, and never be known for a gentleman.', 2],
      [1, 'To what end?'],
      [0, 'He saith that he shall be master of many men one day, and he would know what they are.', 1],
    ],
    gist: 'Rich men’s sons go to the bad.',
    then: ['I can drink with any tinker in his own language during my life.', '1h4'], tags: ['prince', 'drink', 'disguise'],
  },
  {
    id: 'loaf', title: 'The price of a loaf', who: ['wench', 'smith'],
    lines: [
      [0, 'A loaf is a penny, as it ever was.'],
      [1, 'Ay, but the loaf is smaller.', 1],
      [0, 'The baker saith that it is the lawful weight.'],
      [1, 'Let him say so to hungry men. Hunger will break a stone wall.', 2],
      [0, 'There be forty of us at his door now.'],
      [1, 'Then I will come with you.'],
    ],
    gist: 'The baker gives short weight.',
    then: ['They said they were an-hungry, sighed forth proverbs that hunger broke stone walls.', 'cor'], tags: ['bread', 'poverty', 'rebellion'],
  },
  {
    id: 'effigy', title: 'A lady in stone', who: ['wife', 'citizen'],
    lines: [
      [1, 'He hath had his wife carved in stone, for her tomb.'],
      [0, 'Is it like her?'],
      [1, 'It is older. The carver gave her wrinkles that she never had.'],
      [0, 'Then he is a poor carver.'],
      [1, 'No. She hath been dead sixteen years. He made her as she would be now, if she had lived.', 2],
      [0, 'And what said her husband?'],
      [1, 'He stood before it a whole hour, and wept.', 1],
    ],
    gist: 'He never married again.',
    then: ['Hermione was not so much wrinkled, nothing so aged as this seems.', 'wt'], tags: ['marriage', 'death', 'time', 'art'],
  },
  {
    // The names are those given in the pamphlet of 1593. Gifford’s are from Essex.
    id: 'smack', title: 'The book of Warboys', who: ['matron', 'clerk'],
    lines: [
      [1, 'This is the book of the three witches of Warboys. All their devils have names.'],
      [0, 'What are they called?'],
      [1, 'One is Pluck, and one is Catch, and three are called Smack.', 1],
      [0, 'What, three of one name?'],
      [1, 'They were cousins. It is here in print.', 2],
    ],
    gist: 'There are witches in Huntingdonshire.',
    then: ['She had three spirits: one like a cat, which she called Lightfoot, another like a toad, which she called Lunch, the third like a weasel, which she called Makeshift.', 'gifford'], tags: ['witch', 'book', 'comedy'],
  },
  {
    // Agnes Samuel of Warboys. The answer is remembered from the pamphlet and not checked.
    id: 'belly', title: 'The youngest of the three', who: ['wife', 'matron'],
    lines: [
      [0, 'They hanged the daughter too, at Huntingdon, for a witch.'],
      [1, 'Could no body save her?'],
      [0, 'One bade her say that she was with child. They will not hang a woman that is with child.'],
      [1, 'And would she not say it?'],
      [0, 'No. She said they might hang her for a witch, but they should never call her a whore.', 2],
      [1, 'God rest her. How old was she?', 1],
    ],
    gist: 'Three of them were hanged at Huntingdon.',
    then: ['For honour, ’tis a derivative from me to mine, and only that I stand for.', 'wt'], tags: ['witch', 'death', 'honour', 'tragedy'],
  },
  {
    // The trick with the soap is in Harman’s Caveat (1567).
    id: 'foam', title: 'The falling sickness', who: ['porter', 'goodwife'],
    lines: [
      [0, 'I gave twopence to a man that foamed at the mouth, and then he spat out a piece of soap.', 2],
      [1, 'Then he was not sick?'],
      [0, 'He was well enough to run away from me.', 1],
    ],
    gist: 'Never give money to a man who foams.',
    then: ['Never go without a piece of white soap about them, which … they will privily convey … into their mouth, and so work the same there, that they will foam as it were a boar.', 'harman'], tags: ['beggar', 'disguise', 'comedy'],
  },
  {
    // Thomas Kyd’s own account, in a letter of 1593: papers “shufled with some of myne… by
    // some occasion of our wrytinge in one chamber”. What it did to his hands is a guess.
    id: 'kyd', title: 'Three leaves of paper', who: ['clerk', 'gentle'], secret: true,
    lines: [
      [0, 'They searched Thomas Kyd’s chamber, and found a paper that denies the Godhead of Christ.'],
      [1, 'Was it his?'],
      [0, 'He said that it was Marlowe’s. They two wrote in one chamber once.'],
      [1, 'Did they believe him?'],
      [0, 'They put him upon the rack first. A man will say any thing there.', 2],
      [1, 'And doth he write still?'],
      [0, 'They hurt his hands. He can hold a pen, but not for long.', 1],
    ],
    gist: 'They have had poor Kyd in Bridewell.',
    then: ['I fear you speak upon the rack, where men enforced do speak anything.', 'mv'], tags: ['marlowe', 'poet', 'law', 'secret', 'tragedy'],
  },
  {
    id: 'scraps', title: 'The schoolmaster', who: ['lad', 'clerk'],
    lines: [
      [0, 'Our schoolmaster will not ask for bread and cheese in plain English.'],
      [1, 'How doth he ask for it?'],
      [0, 'In Latin. He hath a few scraps of it, and he puts them in every thing that he saith.', 2],
      [1, 'Is he so great a scholar?'],
      [0, 'No. He thinks that long words will make us believe it.', 1],
    ],
    gist: 'Schoolmasters are poor company.',
    then: ['They have been at a great feast of languages and stolen the scraps.', 'lll'], tags: ['school', 'comedy', 'fool'],
  },
  {
    // Women were sworn in every parish to view the dead. That they could be paid was a
    // common complaint.
    id: 'searcher', title: 'What he died of', who: ['crone', 'goodwife'], secret: true,
    lines: [
      [0, 'I am sworn to look upon the dead, and tell the clerk what they died of.'],
      [1, 'What did this man die of?'],
      [0, 'The plague. But his wife hath paid me to say that it was a fever.', 2],
      [1, 'Why would she have you say so?'],
      [0, 'If I say plague, they will shut up her house for six weeks, and she will lose her trade.', 1],
      [1, 'God forgive us all.'],
    ],
    gist: 'The bills do not tell all of it.',
    then: ['The dead man’s knell is there scarce ask’d for who; and good men’s lives expire before the flowers in their caps.', 'mac'], tags: ['plague', 'death', 'money', 'secret'],
  },
  {
    id: 'stars', title: 'Born under Venus', who: ['wife', 'citizen'],
    lines: [
      [0, 'My brother runs after every maid in the parish. He saith that he cannot help it.'],
      [1, 'Why not?'],
      [0, 'He was born under Venus, he saith, and it is the fault of the stars.', 1],
      [1, 'He hath a twin brother that never looks upon a maid.'],
      [0, 'Ay, and they were born in the same hour. So it is not the stars.', 2],
    ],
    gist: 'It is all in the stars.',
    then: ['An admirable evasion of whoremaster man, to lay his goatish disposition to the charge of a star.', 'lr'], tags: ['stars', 'twins', 'comedy'],
  },
  {
    // Ferreira da Gama was taken late in 1593; that it was by now, and in Lopez’s house, is
    // a fair guess. Lopez was hanged in June 1594. In the play a judge says this of a Jew who
    // forgives a debt and a Christian who would not pay it.
    id: 'physician', title: 'The Queen’s physician', who: ['gentle', 'lady'], secret: true,
    lines: [
      [0, 'My lord of Essex hath taken a Portingale, in Dr Lopez’s own house.', 1],
      [1, 'The Queen’s physician? What hath he against Dr Lopez?'],
      [0, 'He saith that he is a Jew.'],
      [1, 'He hath been her physician these seven years, and she is well.', 2],
    ],
    gist: 'My lord of Essex means some harm to Dr Lopez.',
    then: ['One may judge and speak truth, as appears by this, Jews seek to excel in Christianity, and Christians in Jewishness.', 'ladies'], tags: ['court', 'queen', 'strangers', 'danger', 'secret'],
  },
  {
    id: 'daybreak', title: 'Too early to go', who: ['maid', 'wench'], hour: [0],
    lines: [
      [0, 'He would not go, though it was light. He swore at the sun for rising.', 2],
      [1, 'And what then?'],
      [0, 'Then my father coughed, and he went out at the window.', 1],
    ],
    gist: 'Nobody likes to rise early.',
    then: ['What profferest thou thy light here for to sell? Go sell it them that small seals grave. We will thee not, us needeth no day have.', 'chaucer'], tags: ['love', 'night', 'comedy'],
  },
  {
    id: 'beadle', title: 'Twelve stripes', who: ['wife', 'porter'],
    lines: [
      [0, 'They whipped Kate in Bridewell for a whore. She had twelve stripes.'],
      [1, 'Who whipped her?'],
      [0, 'The beadle of this ward.'],
      [1, 'What, he? I saw him go in at her door on Saturday.', 2],
      [0, 'Then he should have been whipped with her.', 1],
    ],
    gist: 'The beadle is no better than he should be.',
    then: ['Thou rascal beadle, hold thy bloody hand! Why dost thou lash that whore? Strip thine own back.', 'lr'], tags: ['law', 'hypocrisy', 'tragedy'],
  },
  {
    id: 'market', title: 'A good offer', who: ['matron', 'maid'],
    lines: [
      [0, 'He will marry you, and he hath a shop of his own.', 1],
      [1, 'I love him not.'],
      [0, 'You are not so fair that you may choose. Take him while he will have you.', 2],
      [1, 'I will stay for a better.'],
      [0, 'You may stay a long time.'],
    ],
    gist: 'Take what you are offered.',
    then: ['Sell when you can; you are not for all markets.', 'ayl'], tags: ['love', 'marriage', 'money', 'comedy'],
  },
  {
    // Londoners were pressed for the wars in France throughout these years.
    id: 'press', title: 'Men for France', who: ['smith', 'porter'],
    lines: [
      [0, 'They pressed four men out of our alehouse on Sunday, for the war in France.'],
      [1, 'Were they good men?'],
      [0, 'Two were strong men, and they paid the captain to let them go.', 1],
      [1, 'And the other two?'],
      [0, 'The one is half blind, and the other is lame. They had no money.'],
      [1, 'What will the captain do with such men?'],
      [0, 'He saith that they will fill a grave as well as better men.', 2],
    ],
    gist: 'It is a poor army that goes to France.',
    then: ['Good enough to toss; food for powder, food for powder, they’ll fill a pit as well as better.', '1h4'], tags: ['war', 'soldier', 'comedy'],
  },
  {
    id: 'crowner', title: 'The crowner’s quest', who: ['old', 'crone'],
    lines: [
      [0, 'The crowner saith that she fell into the river, so she shall have Christian burial.'],
      [1, 'I heard that she leapt in.'],
      [0, 'So did every body. But her father is a gentleman.', 1],
      [1, 'And if she had been a poor man’s daughter?'],
      [0, 'Then they would have said that she drowned herself, and buried her by the highway.', 2],
    ],
    gist: 'There is one law for the rich.',
    then: ['If this had not been a gentlewoman, she should have been buried out o’ Christian burial.', 'ham'], tags: ['death', 'law', 'tragedy'],
  },
  {
    // Henri IV heard Mass at Saint-Denis on 25 July 1593.
    id: 'mass', title: 'The French king’s religion', who: ['gentle', 'french'], as: [null, 'A Frenchwoman'],
    lines: [
      [0, 'So your king is turned Papist.'],
      [1, 'He could not have Paris without the Mass, sir. So he went to Mass.', 2],
      [0, 'Our men died for him, because he was a Protestant.'],
      [1, 'So did my brother.', 1],
      [0, 'The Queen hath written him an angry letter.'],
      [1, 'It will not change him. He will have his city.'],
    ],
    gist: 'The King of France has turned Papist.',
    then: ['Mad world! mad kings! mad composition!', 'jn'], tags: ['king', 'religion', 'strangers', 'war'],
  },
  {
    // The companies went to the country towns while the plague had the playhouses shut.
    id: 'beard', title: 'A queen with a beard', who: ['clerk', 'carter'],
    lines: [
      [0, 'The boy that plays our queen hath a beard coming.', 1],
      [1, 'Can he not shave?'],
      [0, 'He can. But his voice is cracked too. He begins like a lady, and ends like a bull.', 2],
      [1, 'What will you do?'],
      [0, 'He must play the king now, and we must find another boy.'],
    ],
    gist: 'Boys do not stay boys.',
    then: ['Pray God your voice, like a piece of uncurrent gold, be not cracked within the ring.', 'ham'], tags: ['theatre', 'queen', 'youth', 'comedy'],
  },
  {
    id: 'counter', title: 'A king in the Counter', who: ['old2', 'lad'],
    lines: [
      [0, 'He hath been three years in prison, in the Counter, for a debt of eleven pounds.'],
      [1, 'What doth he there all day?'],
      [0, 'He plays that he is a king. Then he thinks upon his debt, and he is a beggar again.', 2],
      [1, 'Will no body pay it for him?'],
      [0, 'His friends are as poor as he is.', 1],
    ],
    gist: 'It is a hard thing to owe eleven pounds.',
    then: ['Thus play I in one person many people, and none contented.', 'r2'], tags: ['king', 'prison', 'poverty', 'money'],
  },
  {
    // The Greenaways carried between Stratford and London. The talk is invented.
    id: 'home', title: 'The Stratford carrier', who: ['carter', 'goodwife'],
    lines: [
      [0, 'I bring cheeses up from Stratford, and I bring questions too.'],
      [1, 'What questions?'],
      [0, 'The wives there ask me when their husbands will come home.', 1],
      [1, 'And what do you tell them?'],
      [0, 'I tell them soon. But I know not. The men come home when they will.', 2],
      [1, 'It is hard upon the wives.'],
    ],
    gist: 'The Stratford carrier is in town.',
    then: ['A man is master of his liberty; time is their master, and when they see time, they’ll go or come.', 'err'], tags: ['marriage', 'home', 'time'],
  },
  // --- Talks that belong to one place and its people. `by` says which. ---
  {
    id: 'whisper', by: 'pump', entry: 'whisper', title: 'A bridegroom sewn into a coat', who: ['wife', 'maid'], secret: true,
    lines: [
      [1, 'What did she do with the silver?'],
      [0, 'She sewed it in the lining of her bridegroom’s coat.', 1],
      [1, 'And did he marry her?'],
      [0, 'No. And now he hath lent the coat to his brother.', 2],
      [1, 'Doth his brother know what is in it?'],
      [0, 'No. He saith that it is very heavy.'],
    ],
    gist: 'Nan has a secret from Isabel no longer.',
    then: ['So may the outward shows be least themselves: the world is still deceiv’d with ornament.', 'mv'], tags: ['secret', 'disguise', 'marriage', 'comedy', 'silver'],
  },
  {
    id: 'ships', by: 'exchange', title: 'Two ships and a letter', who: ['italian', 'italian'], secret: true, lang: 'it',
    lines: [
      [0, 'Le navi, Matteo!', 0, 'The ships, Matteo!'],
      [1, 'Tutte e due?', 0, 'Both of them?'],
      [0, 'Tutte e due. E la lettera?', 1, 'Both of them. And the letter?'],
      [1, 'Quale lettera?', 0, 'What letter?'],
      [0, 'Ho perduto due navi e una lettera.', 2, 'I have lost two ships and a letter.'],
    ],
    gist: 'Two merchants of Venice have had bad news.',
    then: ['Hath all his ventures fail’d? What, not one hit?', 'mv'], tags: ['Italian', 'money', 'sea', 'letter', 'secret'],
  },
  {
    id: 'seal', by: 'crosby', title: 'Behind the arras', who: ['gentle', 'clerk'], secret: true,
    lines: [
      [0, 'He paid you to burn the letter.'],
      [1, 'I burnt another in the place of it. I have his letter yet.', 1],
      [0, 'He will ask you for the ashes.'],
      [1, 'He shall have them. He cannot tell the ashes of one letter from another.'],
      [0, 'And what of the seal?'],
      [1, 'I had the seal in my purse one night, and I have had another cut like it.', 2],
    ],
    gist: 'Never put it in a letter.',
    then: ['I had my father’s signet in my purse, which was the model of that Danish seal.', 'ham'], tags: ['letter', 'secret', 'danger'],
  },
  {
    id: 'across', by: 'windsor', title: 'A true answer', who: ['gentle', 'clerk'], secret: true,
    lines: [
      [0, 'You told him that you lay with my lord.'],
      [1, 'So I did. I lay across his door.', 2],
      [0, 'He thinks that you lay in my lord’s bed.'],
      [1, 'I hope he may. I told him no lie.', 1],
      [0, 'You told him no truth neither.'],
    ],
    gist: 'There’s a deal of lying at Court.',
    then: ['Lie with her? Lie on her?—We say lie on her when they belie her.', 'oth'], tags: ['court', 'secret', 'comedy'],
  },
  {
    id: 'place', by: 'windsor', title: 'Two accounts of an answer', who: ['gentle', 'clerk'], secret: true,
    lines: [
      [0, 'The Queen said that Mr Bacon might have the place.'],
      [1, 'No. She said that my lord might ask for it again.', 1],
      [0, 'Is not that the same?'],
      [1, 'No. It means that he must wait another year.', 2],
      [0, 'Poor Mr Bacon. He hath waited long already.'],
    ],
    gist: 'It’s who you know, at Court.',
    then: ['To have thy asking, yet wait many years; to fret thy soul with crosses and with cares.', 'hubberd'], tags: ['court', 'Bacon', 'law', 'secret'],
  },
  {
    // Essex wrote that he had pressed the Queen for Francis Bacon, and gave her
    // objection. The speeches are the game's (src/houses/day.js).
    id: 'audience', by: 'windsor', title: 'Essex and the Queen', who: ['essex', 'queen'], secret: true,
    lines: audience.map(([who, line], i) => [who === 'queen' ? 1 : 0, line, i === 7 ? 2 : i === 5 ? 1 : 0]),
    gist: 'The Queen won’t be hurried.',
    then: ['Excuse my doubtfulness, and take in good part my answer answerless.', 'princes'], tags: ['court', 'Bacon', 'queen', 'secret'],
  },
]
export const talkOf = Object.fromEntries(talks.map((t) => [t.id, t]))

// Where a line went that is not in the collected works.
export const elsewhere = {
  more: ['Sir Thomas More', 'a scene thought to be in Shakespeare’s hand'],
  will: ['Shakespeare’s will', '1616'],
}
