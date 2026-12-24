// Fifteen things that can happen between two people. All the wording is new.
//
// Each line begins with who says it (a or b), a gesture in brackets if it has
// one, then two wordings with a bar between them. The two wordings must both
// make sense whichever way the lines round them are worded.
//   {a} {b}  what they call each other      {A} {B}  "the lender", "the king"
//   {m}      what it is about               *a  *b   a may say a word to the
//   ...      where the ideas go                      yard about b, or b about a
//   ~        said just before the ideas, as a reason to go on talking
// `open` means that a thing Will has noticed can take the place of {m}.
// `named` is the title when an idea supplies one of the two people.
// `suits` are the parts that belong on one side. `only` marks a side that
// makes no sense as anyone else.
//
// `set` is what stands on the stage and what each has about them, and `stage`
// says how each line of `says` is played, row for row (staging.js). `alone` is
// a speech to the yard by whoever comes in first. Some drafts begin with it.

export const situations = [
  {
    id: 'door',
    title: 'The Shut Door',
    named: '{P} at the Shut Door',
    genre: 'Comedy',
    tags: ['money', 'secret', 'law'],
    a: 'Caller',
    b: 'Householder',
    m: 'the rent',
    open: true,
    suits: {
      a: 'creditor bailiff moneylender landlord landlady beadle constable suitor guest uncle carrier witness churchwarden',
      b: 'debtor tenant miser widow poet heir housewife author husband lord aunt girl abbot page',
    },
    cast: ['constable', 'alice'],
    setting: 'A street door, bolted on the inside',
    theme: 'How long can anyone pretend not to be at home?',
    conflict: 'One has come about something. The other is behind the door.',
    action: '{A} knocks. {B} is at home, and says not.',
    want: ['To be let in.', 'To be thought to be out.'],
    set: '',
    alone: { who: 'b', stage: 'enter curtain, front, slow, tell', says: `I have paid no man since midsummer, and I owe four. If any of them should knock, I am from home. I have practised it. | There be four men in London would have money of me, and one is come into the street. I am not within. I have told myself so all this morning.` },
    says: `
a Come forth, {b}. I can hear you hold your breath. | Open the door, {b}. I saw your shadow stir.
b There is nobody within. | I am not at home.
a Why, who said so, then? | When do you look for yourself again?
b[double] Looks through the keyhole, and finds an eye there. | Stoops to the keyhole. There is somebody looking in.
*a
b What would you have of me? | Who sent you?
a You know what. ’Tis about {m}. | Nobody sent me. ’Tis about {m}.
*b
~b There hath come nobody to this door since Sunday. What’s the news? | Stand there, then, and tell me the news. I have kept within since Sunday.
...
b If I open to you, you will in. | I know you. If I open it, you will but come through it.
a Be quick, then. There’s one I owe comes but two streets behind me. | Then for pity’s sake, open. There is one comes after me.`,
    stage: `
within, knock / enter curtain, centre, start
hush
within
left door, peep
within
left door, listen
within
front left
left door, beckon / enter left, sill
...
left door, no
left, quick, search, exit curtain / exit curtain`,
  },
  {
    id: 'debt',
    title: 'The Money',
    named: '{P} and the Money',
    genre: 'Comedy',
    tags: ['money', 'law', 'time'],
    a: 'Lender',
    b: 'Borrower',
    m: 'the money',
    suits: {
      a: 'moneylender creditor merchant landlord landlady miser bailiff lawyer uncle rich patron mercer aunt abbot',
      b: 'debtor poet heir gambler tenant player younger gentleman scholar playwright soldier author suitor fool rogue general witness',
    },
    cast: ['constable', 'hal'],
    setting: 'A bare room, in October, with no fire',
    theme: 'What is a promise worth when the day comes?',
    conflict: 'The money was due at Michaelmas, and it is October.',
    action: '{A} comes for the money. {B} has kept everything but that.',
    want: ['The money, or something in place of it.', 'Another quarter.'],
    set: 'stool right; b purse',
    alone: { who: 'b', stage: 'enter right, front, slow, show purse', says: `I owe money, and this is the day. I have sold the bed, the pot and the looking-glass. I have kept this purse, to put the money in. | Michaelmas is gone, and I have had no quiet since. I have made ready a very good speech for whoever comes. I have nothing else to give them.` },
    says: `
a You promised me {m} at Michaelmas. | It was due at Michaelmas, {b}. Look upon the leaves.
b I did so, and promised it most handsomely. | And I meant it. Nobody ever meant a thing more.
*a
a How much of it is left? | Show me your purse.
b I have a hole, and a little purse about it. | Nothing. But I have kept the purse, against it come again.
*b
~a Sit down. You shall give me some talk, at the least, for my shoe leather. | What’s the news, then? I would not go home with nothing.
...
a ’Tis cold here. Have you no fire? | You shiver. And so do I.
b The wood went to pay the baker. Take my coat, if you will. | I burnt the chair on Sunday. You may have my coat.
a You are very good. I’ll bring it again at Michaelmas. | But until quarter day. I promise it.`,
    stage: `
enter left, near / enter right, stool, sit
rise, heart
front left
near
show purse
front right
point / stool, sit
...
shiver / shiver
near, give coat
wear coat, exit left / shiver, exit right`,
  },
  {
    id: 'letter',
    title: 'The Letter for Next Door',
    named: 'A Letter for {P}',
    genre: 'Comedy',
    tags: ['secret', 'love', 'folly'],
    a: 'Master',
    b: 'Messenger',
    m: 'my debts',
    open: true,
    suits: {
      a: 'husband lord bishop alderman steward king widow suitor lover poet courtier lady general aunt abbot diplomat',
      b: 'carrier servant page usher clerk apprentice schoolboy maid ambassador messenger spy serving-man page witness prompter shepherdess rogue',
    },
    cast: ['kit', 'bess'],
    setting: 'A hall in the City, before dinner',
    theme: 'Who is a letter about, once it is opened?',
    conflict: 'A letter has come that knows too much.',
    action: '{B} brings a letter. {A} opens it.',
    want: ['To know who wrote it.', 'To be paid, and gone.'],
    set: 'table centre, stool beside right; b letter',
    alone: { who: 'b', stage: 'enter left, front, show letter', says: `I was told, the house with the green door. They are all green. This one hath a light in it, and it shall serve. | I have walked from Aldgate with this letter, and been at three wrong doors. I cannot read it. The next that comes, with a troubled face, shall have it.` },
    says: `
b I was bid put this in your own hand, {a}. | A letter, {a}. I was to give it to none but you.
a Who sent it? | I know not the seal.
b They said that you would know. | They paid me not to tell.
*b
a It says here I have been a fool. | It begins ill. It calls me fool.
b Doth it say wherein? | Is that all of it?
a Here’s a whole side about {m}. | No. After that it goes on to {m}.
*a
~b There’s more on the back. | It goes on, over the leaf. I have not read it. It goes on, though.
...
b I have mistook. This is for the next house. | Pardon me. I have the wrong house. It is not for you.
a How comes it, then, that every word is true? | Leave it here. Nobody ever understood me so well.`,
    stage: `
enter left, near, give letter / enter right, right
show letter
shrug
front left
read letter, front right
near
read letter, pace
front right
near, point
...
near, plead
hide letter, exit right / double, exit left`,
  },
  {
    id: 'wager',
    title: 'The Shilling',
    named: '{P} and the Shilling',
    genre: 'Comedy',
    tags: ['folly', 'money', 'time'],
    a: 'Carter',
    b: 'Tapster',
    m: 'the plague',
    open: true,
    suits: {
      a: 'gambler soldier playgoer carrier buyer fool lord heir fiddler rogue knight prompter',
      b: 'innkeeper tinker preacher widow barber scholar landlord porter theologian fool serving-man churchwarden physician',
    },
    cast: ['hal', 'alice'],
    setting: 'A tavern, late, with one candle',
    theme: 'Can anybody keep off the thing they are thinking of?',
    conflict: 'A shilling, that one of them cannot help speaking of it.',
    action: '{A} bets that {B} cannot keep off one subject.',
    want: ['To win a shilling by talking.', 'To win a shilling by not talking.'],
    set: 'table centre, stool beside left, stool beside right; a cup; b candle',
    alone: { who: 'b', stage: 'enter right, front, show candle', says: `There is but one left, and that one will not go home. There is ninepence drunk, and sixpence paid. I shall have the rest before this candle be out. | All the honest folk are gone home, and there is one left. I will set down this candle, and yawn. It hath never failed but with this one.` },
    says: `
a I’ll lay you a shilling you cannot keep from speaking of {m}. | A shilling says you will be talking of {m} before I have drunk this off.
b For how long? | I never speak of it.
a Till that candle be out. | Good. Then it costs you nothing to try, till the candle be out.
b Done. I know a great many things besides. | Done. I can hold my peace of any matter you like.
*b
b[silent] Presses both lips together, and looks on the candle. | Hums, and will meet nobody’s eye.
*a
~a Good. Then talk. | Well, talk. I am listening.
...
a You have said it. Pay me. | There! You spoke of it. That’s my shilling.
b You said it first, {a}, and twice. | I did but answer you. You said it first.`,
    stage: `
enter left, stool, sit / enter right, table, down candle
stool, sit
point
yes
open
silent
open
drink cup
...
rise, stamp / start
rise, laugh, exit right / angry, exit left`,
  },
  {
    id: 'window',
    title: 'Tuesday Night',
    named: '{P} on Tuesday Night',
    genre: 'Comedy',
    tags: ['love', 'night', 'folly'],
    a: 'Lover',
    b: 'Lady',
    m: 'my heart',
    suits: {
      a: 'lover suitor curate bridegroom poet fiddler scholar soldier gentleman player singer page fool general',
      b: 'girl bride maid lady wife widow sister shepherdess housewife shepherdess girl aunt',
    },
    cast: ['kit', 'anne'],
    setting: 'Under a window, a little before midnight',
    theme: 'Who is it that anyone falls in love with, in the dark?',
    conflict: 'One of them believes that they are to be married.',
    action: '{A} stands under the window of {B}, with a speech ready.',
    want: ['To be told again.', 'To be let sleep.'],
    set: '; a flower',
    alone: { who: 'a', stage: 'enter left, front, show flower', says: `This is the house, and that is the window. I have a speech of forty lines, and I had it perfect as far as the bridge. | That is the window. I have brought a flower and a speech. The flower hath borne the journey better.` },
    says: `
a Are you awake, {b}? | Is that your light, {b}?
b I am now, and so is the street. | It was. You have waked the dog, too.
*b
a I had a speech for you. I have been losing it since ten of the clock. | I have stood here since ten, thinking what to say.
b Say what is left of it, then. ’Tis cold with the window open. | Say it quickly. My feet are cold.
*a
~a Go not in. Do but talk with me. | Stay there. Talk of anything.
...
a And yet you said yes, on Tuesday, out at this window. | You were kinder on Tuesday. You leaned out there, and said yes.
b On Tuesday I was in Kent. | On Tuesday I was at my aunt’s, in Kent.
a Who is it, then, that I must marry? | Who was it, then, that said yes?`,
    stage: `
enter left, centre
enter above
open
show flower
shiver
front
centre, plead
...
kneel
no
rise, front, exit left / laugh, exit above`,
  },
  {
    id: 'will',
    title: 'What He Left',
    named: 'What {P} Heard',
    genre: 'Comedy',
    tags: ['death', 'money', 'family', 'law'],
    a: 'Lawyer',
    b: 'Heir',
    m: 'the second-best chair',
    open: true,
    suits: {
      a: 'lawyer clerk judge bishop scholar steward sexton magistrate notary abbot physician doctor churchwarden',
      b: 'heir younger son widow widower aunt nephew gambler wife housewife daughter debtor husband mother-in-law serving-man girl fool page witness',
    },
    cast: ['constable', 'kit'],
    setting: 'A bedchamber, with the bed-curtains drawn',
    theme: 'What do the dead owe to people who sat with them?',
    conflict: 'The will is short, and {B} sat up a whole year for it.',
    action: '{A} reads a will beside a curtained bed.',
    want: ['To get to the end of the page.', 'To hear a larger number.'],
    set: 'bed left, stool right; a will; b napkin',
    alone: { who: 'b', stage: 'enter right, front, slow, weep', says: `A year have I sat by him. I have fed him, and turned him, and laughed at the same jest every night. Now shall I have my wages. | He is gone, and I sat by him to the end. I wept at the burying of his brother, for practice. I look to have the house.` },
    says: `
b Read it again, and softly. | Is that all he hath left me?
a ’Tis plain enough. To you he gives {m}. | It says, to you, {m}. It says that you will know why.
b And the rest? | And nothing else?
a The rest goes to the dog. | All else is for the parish.
*a
b I sat by him every night this twelvemonth. | I laughed at every jest he made.
a He speaks of that. He says you kept him waking. | ’Tis here. He thought you had a cough.
*b
~b What says it else? There’s writing on the back. | And all that, down the side?
...
b Well, he was a hard old man, and I never loved him. | I may say it now. He was a mean old man, and smelt of onions.
a Not so loud. He lies behind that curtain. He would needs hear how you took it. | I would speak lower. He is not dead. He is in the bed.`,
    stage: `
enter right, stool, sit / enter curtain, centre, read will
read will
rise, near
read will, off
front left
pace, weep
near, point
front right
near, point
...
front right, laugh
bed, hush, exit curtain / cover, quick, exit right`,
  },
  {
    id: 'throne',
    title: 'The King’s Chair',
    named: '{P} and the King’s Chair',
    genre: 'History',
    tags: ['power', 'law', 'folly', 'time'],
    a: 'King',
    b: 'Petitioner',
    m: 'the price of bread',
    open: true,
    suits: {
      a: 'king tyrant duke queen prince lord judge bishop magistrate alderman patron general abbot father',
      b: 'suitor poet soldier tenant clerk servant ambassador courtier widow apprentice carrier rebel author fool witness messenger blind shepherdess diplomat prompter',
    },
    cast: ['burbage', 'bess'],
    setting: 'A presence chamber, with one chair',
    theme: 'What does it take to sit in that chair?',
    conflict: 'Everyone has been promised everything, and nobody has had it.',
    action: '{B} has waited since Easter to speak to {A}.',
    want: ['To be done with the morning.', 'To be given an answer.'],
    set: 'chair back; a crown on; b letter',
    alone: { who: 'b', stage: 'enter left, front, show letter', says: `I have stood in that passage since Easter, and worn out two pair of shoes in it. Today I have it all in a paper. I have practised how to kneel. | Since Easter have I waited, behind a man that waited since Christmas. He is dead, and I have his place. I will be heard today.` },
    says: `
b May it please you, {a}, I have waited since Easter. | They told me Thursday, {a}. That was at Easter.
a What is it? There be forty behind thee. | Be short. The passage is full.
b ’Tis about {m}. | But a word, {a}, about {m}.
a Thou shalt have it. | I promise it. God give thee good day.
*b
b You promised it to the last man. | So you told the man before me.
a I promise every man. ’Tis the most part of the work. | It costs nothing, and they go home merry.
*a
~b They talk of you in the passage, {a}. | They talk, {a}, while they wait.
...
a Sit here awhile, and keep it warm. I would stretch my legs. | Take the chair awhile. I have not seen the garden since March.
b[bow] Sits down. Finds that it fits. | Sits on the edge, and then not on the edge.
b Who is next there? | The next. And be short.`,
    stage: `
enter left, left, kneel / enter curtain, chair, sit
beckon
show letter
yes
open
rise
open
open
near, bow
...
rise, near, give crown
chair, sit, wear crown
yes, stay / front left, laugh, exit left`,
  },
  {
    id: 'watch',
    title: 'The Watch',
    named: '{P} and the Watch',
    genre: 'Comedy',
    tags: ['law', 'night', 'secret', 'folly'],
    a: 'Constable',
    b: 'Thief',
    m: 'my supper',
    open: true,
    suits: {
      a: 'constable beadle alderman churchwarden soldier porter schoolmaster magistrate usher witness',
      b: 'thief rogue pedlar tinker apprentice player spy lover gambler servant debtor schoolboy fool page rogue serving-man fat knight',
    },
    cast: ['constable', 'hal'],
    setting: 'A lane behind Cheapside, after curfew',
    theme: 'Which of them is afraid of the other?',
    conflict: 'One has a lantern. The other has something under a coat.',
    action: '{A} stops {B} in the dark, and wishes it had been someone smaller.',
    want: ['To have a quiet night.', 'To get to the end of the lane.'],
    set: '; a lantern; b spoon',
    alone: { who: 'b', stage: 'enter right, front, quick, show spoon', says: `Twelve spoons, and every one silver. They lay in a dining chamber, doing no good to anybody. I would be home with them before the watch wakes. | I went in for bread, and came out with twelve spoons. I am still hungry. Softly, now. They ring if I run.` },
    says: `
a Stand! Who goes there? | Stand, in the Queen’s name!
b Who is it asks? | Nobody. I was going home.
a The watch. What’s that under thy coat? | This is the watch. Thou dost rattle. What hast thou there?
b This? Nothing but {m}. | It is but {m}.
b[bow] Bows, and something under the coat chimes. | Bows very low. A spoon falls out.
*a
a What, at this hour? | ’Tis a strange time to be carrying it.
b I sleep but ill. | I might ask you the same.
*b
~a Walk with me to the corner. I like not this end of the lane. | Well, talk to me a little. ’Tis a long night.
...
a I should have thee before the justice. | I could take thee up for that.
b Then you must wake him. | ’Tis a long way, and I should talk all the way there.
a Go thy ways home, then. Take my lantern. The lane is full of thieves. | Get thee home. Here, take the lantern. There be thieves about.
b So I have heard. | I’ll bring it again. I am almost sure of it.`,
    stage: `
enter left, left / enter right, right, quick, start
off, hide spoon
near, point
open
bow
front left
near
shrug
front right
beckon, near
...
stamp
off, shrug
near, give lantern
bow, exit left / quick, search, exit right`,
  },
  {
    id: 'part',
    title: 'The Man for the King',
    named: '{P} Behind the Stage',
    genre: 'Comedy',
    tags: ['theatre', 'folly', 'power'],
    a: 'Player',
    b: 'Stranger',
    m: 'a king',
    suits: {
      a: 'player prompter playwright author poet fiddler singer patron fool diplomat',
      b: 'soldier carrier playgoer beggar tinker debtor widow gardener clerk king sexton merchant stranger rich general blind witness widower abbot doctor',
    },
    cast: ['burbage', 'constable'],
    setting: 'Behind the stage, an hour before the play',
    theme: 'What is the difference between acting and remembering?',
    conflict: 'The company is one man short, and it has started to rain.',
    action: '{A} needs somebody to play a king. {B} only came in out of the rain.',
    want: ['A king, by three o’clock.', 'To be left alone, and dry.'],
    set: 'bench right; a crown',
    alone: { who: 'a', stage: 'enter curtain, front, show crown', says: `My king is in bed with a fever, and the trumpet sounds at three. I have the crown, and nobody to put beneath it. | We play at three, and I have no king. He sent his crown, and word that he is sick. A crown will not stand up by itself.` },
    says: `
a You there. Can you stand still, and look sorry? | You. Did you ever wear a crown?
b I came in but out of the rain. | I do but wait till the rain be done.
a Good. Keep that face, and on with this. | That will do very well. On with this.
*a
b What must I say? | Who am I?
a You are a king, and have lost all. | You are a king. It rains, and they are all gone from you.
b I know how that goes. I had a shop. | That is easy. I had a shop, till Lammas.
*b
~a Say something. I would hear the voice. | Go on. I would hear if it carries.
...
a Hold there. Where did you learn to play? | That was well done. Who taught you that?
b I did not play. | Nobody. That was but myself.
a I know it. Do it again at three. | Then for God’s sake, do not learn. We begin at three.`,
    stage: `
enter curtain, centre / enter left, bench, sit
shiver
near, show crown / rise
front left
open
near, give crown
wear crown
front right
off, listen
...
near
shrug
hand, exit curtain / exit curtain`,
  },
  {
    id: 'bargain',
    title: 'One Owner',
    named: '{P} and the Bargain',
    genre: 'Comedy',
    tags: ['money', 'folly', 'secret'],
    a: 'Seller',
    b: 'Buyer',
    m: 'a very good hat',
    prop: 'hat',
    open: true,
    suits: {
      a: 'pedlar apothecary mercer merchant landlady barber innkeeper surgeon widow diplomat thief fiddler rogue shepherdess witch',
      b: 'buyer housewife heir gentleman miser lady bride mother-in-law scholar rich playgoer suitor girl aunt fat page father',
    },
    cast: ['ned', 'alice'],
    setting: 'A stall in Cheapside, at the end of the day',
    theme: 'What does a thing cost, if it was yours already?',
    conflict: 'There is something at the back of the stall that is not to be shown.',
    action: '{B} sees something at the back of the stall. {A} would rather not say where it came from.',
    want: ['To sell it before anyone asks.', 'To have it for fourpence.'],
    set: 'stall left; a hat; b purse',
    alone: { who: 'a', stage: 'enter curtain, front left, show hat', says: `This was left upon my board on Monday, and nobody by it. I waited an hour, as an honest man would. Now it is for sale. | One came here on Monday, and talked, and went away without this. I called after them. I did not call very loud.` },
    says: `
a What do you lack? | Fine wares! What do you lack?
b What’s that, there at the back? | How sell you that one, behind you?
a You have an eye, {b}. That is {m}. | That? That is {m}. I was keeping it for one I know.
b It hath been used. | It hath seen some weather.
a By a bishop, and but on Sundays. | One owner. He hardly touched it.
*b
b I’ll give you fourpence for it. | Fourpence, and I never saw you.
a Fourpence! I have children to keep. | Fourpence! I would sooner bury it.
*a
~b Talk with me, while I think upon it. | I am in no haste. What’s the news?
...
b Keep it. I have such another at home. | Then I’ll go home to my own.
a You had. You left it here on Monday. | This is your own. You left it here on Monday.`,
    stage: `
enter curtain, stall, beckon / enter right, centre, search
stall, point
show hat
no
heart
front
stall, count purse
stamp
open
think
...
off, hide purse
show hat, exit curtain / double, exit right`,
  },
  {
    id: 'sickbed',
    title: 'The Tongue',
    named: '{P} Puts Out a Tongue',
    genre: 'Comedy',
    tags: ['death', 'money', 'folly', 'time'],
    a: 'Physician',
    b: 'Patient',
    m: 'everything',
    suits: {
      a: 'physician doctor surgeon apothecary barber scholar witch bishop preacher girl abbot',
      b: 'miser uncle old widow rich lord alderman theologian patron king merchant fat general knight widower aunt blind father',
    },
    cast: ['anne', 'ned'],
    setting: 'A sickroom that smells of vinegar',
    theme: 'What makes a doctor try harder?',
    conflict: '{B} would like to be told the truth, but not that one.',
    action: '{A} looks at the tongue of {B}, and says nothing for too long.',
    want: ['To be paid before Friday.', 'To be told something better.'],
    set: 'bed left, stool right; a flask',
    alone: { who: 'a', stage: 'enter right, front, show flask', says: `My next patient is rich, and old, and hath no kin. On Monday I sent a drink of my own making. I am come to see if it hath done any good. | I have three patients. One is mended, and will not pay. One is dead, and cannot. I must be very careful of this one.` },
    says: `
a Put forth your tongue. | Let me see the tongue.
b[silent] Puts it out, and tries to see it too. | Puts out a very long tongue.
b Must I die? | Is it bad?
a So must we all. You do but make more haste. | I never saw such a tongue.
*a
b The last doctor gave me a month, and that was in March. | The other doctor said I should be dead by Friday.
a I know it. I was at his burying. | A careful man. I was at his burying.
*b
~b Talk to me, then. It keeps my mind off you. | Say something. When you are quiet I fear the worst.
...
b You have used me kindly. I have left you all that I have. | I should tell you. I have left you all of it.
a Let me see that tongue again. | Then lie still. And take no more of what I gave you on Monday.`,
    stage: `
enter right, near / enter curtain, bed, sit
tongue
plead
show flask
front right
tell
near, yes
open
beckon / stool, sit
...
heart
rise, near, stay / tongue, stay`,
  },
  {
    id: 'return',
    title: 'The Blue Door',
    named: '{P} at the Blue Door',
    genre: 'Comedy',
    tags: ['family', 'time', 'war', 'love', 'death'],
    a: 'Stranger',
    b: 'Wife',
    m: 'the wars',
    suits: {
      a: 'soldier husband stranger old king player merchant carrier guest beggar general blind pedlar widower',
      b: 'wife widow housewife landlady innkeeper lady sister aunt witch shepherdess',
    },
    only: 'b',
    cast: ['hal', 'alice'],
    setting: 'A kitchen, at supper time',
    theme: 'How long may anyone be away, and still come home?',
    conflict: 'A stranger knows too much about the house.',
    action: '{A} comes to the kitchen door of {B}, and seems to know the step.',
    want: ['To be known without having to say it.', 'To hear him say it.'],
    set: 'table centre, stool beside left; a staff; b bread',
    alone: { who: 'b', stage: 'enter curtain, front, slow, show bread', says: `Ten years have I set two trenchers on this table. I could not tell you why. ’Tis a small thing, and none of the neighbours hath seen it. | There is one loaf, and I still cut it for two. Ten years. I eat the other half standing, and say nothing of it.` },
    says: `
a Is this the house with the blue door? | There was a house here with a blue door.
b It was blue. What would you have? | It hath been brown these ten years.
a I knew your husband, in the wars. | I bring you news of your husband.
b Every man knew my husband. He is dead. | There is ever news of him. He is ever dead.
*b
a Would you know him, if you saw him? | What manner of man was he?
b He was taller. They are all taller, once they be gone. | Thinner than you. And he talked less.
*a
~a Talk with me a little. I am come a long way. | ’Tis long since I sat in a kitchen. Talk to me.
...
a You have mended the third stair. He would ever forget it in the dark. | There was a loose brick there. He kept sixpence behind it.
b Sit down. He is dead, whoever you be, and the meat grows cold. | Well, sit down. He is dead. But you have his stomach.`,
    stage: `
enter left, left / enter curtain, table, down bread
near
think
off, no
front right
near, heart
no
front left
plead
...
back, point
near, hand, stay / stay`,
  },
  {
    id: 'match',
    title: 'Three Daughters',
    named: '{P} and the Three Daughters',
    genre: 'Comedy',
    tags: ['love', 'family', 'money', 'folly'],
    a: 'Father',
    b: 'Suitor',
    m: 'the portion',
    suits: {
      a: 'father merchant alderman king mother-in-law widow uncle rich innkeeper judge bishop widower general abbot aunt',
      b: 'suitor lover curate son younger heir soldier poet scholar gentleman bridegroom clerk schoolmaster apprentice page rogue fool doctor physician',
    },
    cast: ['constable', 'kit'],
    setting: 'A parlour, with a staircase',
    theme: 'Who does the choosing?',
    conflict: 'There are three daughters, and only one of them is any use to {B}.',
    action: '{B} has come to ask for a daughter, and has not said which.',
    want: ['To be rid of the noisy ones first.', 'To be asked to dinner.'],
    set: 'bench right; b flower',
    alone: { who: 'b', stage: 'enter left, front, show flower', says: `I have a clean band, a flower, and eleven pounds in the world. I hope the first question is about the flower. | I have but to say, sir, your daughter. It is three words. I said them very well to a horse, in Smithfield.` },
    says: `
b I am come about your daughter, {a}. | I would marry your daughter, {a}.
a Which? I have three. | I have three. You must be plainer.
b The eldest is very fair. | The tall one.
a She is promised already, and to two men. | She hath a temper. She had it of her mother, and hath added to it.
*a
b What say you to the second, then? | And the next?
a She talks. I have not made an end of a sentence since she was four years old. | She sings. All day. I will give you money.
*b
~b There must needs be much talk at your table. | You keep a lively house, {a}.
...
b And who is that upon the stairs, that hath not said a word? | Which is the quiet one, then, at the top of the stairs?
a She that sent for you. | She chose you a month since. The rest of us were told but today.`,
    stage: `
enter left, near, bow / enter right, bench, sit
rise, tell
show flower
no
front right
near
pace, cover
front left
off, open
...
back, point
hand, exit curtain / exit curtain`,
  },
  {
    id: 'cell',
    title: 'The Unlocked Door',
    named: '{P} and the Unlocked Door',
    genre: 'Tragedy',
    tags: ['death', 'law', 'night', 'time', 'faith'],
    a: 'Prisoner',
    b: 'Gaoler',
    m: 'the morning',
    suits: {
      a: 'prisoner king rebel spy thief lord duke debtor player poet prince tyrant preacher traitor witness rogue general',
      b: 'gaoler clerk sexton soldier constable bailiff bishop sister porter carrier gardener servant abbot father physician churchwarden',
    },
    cast: ['burbage', 'constable'],
    setting: 'A cell, two hours before daylight',
    theme: 'What keeps anyone where they are?',
    conflict: 'It is the last night, and they have run out of things to say.',
    action: '{B} sits up with {A}, who is to die in the morning.',
    want: ['Not to be left alone.', 'To be kind, and not to be asked.'],
    set: 'stool right; b candle',
    alone: { who: 'a', stage: 'enter curtain, front, slow, tell', says: `Six hours. I have told the stones in this wall, and there are four hundred and nine. I find I would know if I told them right. | They took my knife, and my belt, and left me a window. I have looked out at it all night. There is a cat goes over that wall as if it were nothing.` },
    says: `
b It is past two. You should lie down. | You should sleep.
a I shall have time for it tomorrow. Is that for me, that hammering? | What for? And what do they build there, in the yard?
b ’Tis a gate. They are mending a gate. | Nothing. There’s a man mending the gate.
*a
a You lie but ill. I like you for it. | You were never good at that.
b The cook asks what you would have. | You may have what you will to your breakfast.
a What takes longest. | Something slow.
*b
~b Well, talk to me. I have nowhere to go. | Say what you will. I am here till six.
...
a And the others, before me. Did none of them run? | Did nobody ever try that door?
b It was never locked. None of them ever tried it. | It hath no lock. You are the first that asked.`,
    stage: `
enter left, near / enter curtain, stool, sit
listen
off
open
rise, near
down candle
think
front left
near, open
...
left, point
show key, exit right / left door, double, stay`,
  },
  {
    id: 'deed',
    title: 'The Knocking',
    named: '{P} and the Knocking',
    genre: 'Tragedy',
    tags: ['death', 'night', 'secret', 'family', 'power'],
    a: 'Husband',
    b: 'Wife',
    m: 'the two of us',
    suits: {
      a: 'husband lord duke steward soldier heir tyrant servant son younger general',
      b: 'wife lady widow queen witch bride sister aunt',
    },
    only: 'ab',
    cast: ['burbage', 'anne'],
    setting: 'The foot of a stair, after midnight',
    theme: 'What is it that comes after?',
    conflict: 'It is done, and it cannot be put back.',
    action: '{A} comes down the stair to {B}. Upstairs, nobody is awake.',
    want: ['To have it undone.', 'To get through the night.'],
    set: '; a cup; b candle',
    alone: { who: 'b', stage: 'enter right, front, slow, listen', says: `The dog hath eaten the meat, and sleeps. The boy hath drunk the wine, and sleeps. I have done my part. There is but one thing stirring now in all the house. | I have put out every light but this. I told the servants I was ill. It was the last true thing I shall say to them.` },
    says: `
b Is it done? | Did he wake?
a He thanked me for the wine. | He said my name.
b Give me thy hands. How cold thou art! | Look not on them. Look on me.
a I met his boy upon the stair. He gave me good night. | The boy upon the stair gave me good night.
b And the cup? | What hast thou done with the cup?
a I have washed it thrice. | It is clean. It was clean before.
*b
b We said we would not talk of it. | Thou must not think of it so.
*a
~a Why, then talk of something else. | Say something. Say anything.
...
a[double] Someone knocks at the gate below. | There is a knock, and then another.
a Who knocks, at this hour? | There. Didst thou hear it?
b ’Tis his knock. | Let it knock. There is nobody left to come.`,
    stage: `
enter right, centre / enter left, left, slow, start
front left, wring
near, hand
off, point
near, take cup
show cup
front right
take cup
front left
pace, wring
...
knocking, start / listen
near, listen
knocking, slow, hand, exit right / slow, exit right`,
  },
]
