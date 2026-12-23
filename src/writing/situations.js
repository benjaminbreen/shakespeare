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
    says: `
a Come out, {b}. I can hear you holding your breath. | Open the door, {b}. I saw your shadow move.
b There is no one at home. | I am out.
a Then who said so? | When do you expect yourself back?
b[double] Looks through the keyhole, and finds an eye there. | Bends to the keyhole. Somebody is looking in.
*a
b What do you want of me? | Who sent you?
a You know what. It is about {m}. | Nobody sent me. It is about {m}.
*b
~b Nobody has come to this door since Sunday. What is the news? | Then stand there, and tell me the news. I have been indoors since Sunday.
...
b If I open, you will come in. | I know you. If I open it, you will only come through it.
a Then be quick. The man I owe is two streets behind me. | Then for pity’s sake open it. There is somebody after me.`,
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
    says: `
a You promised me {m} at Michaelmas. | It was due at Michaelmas, {b}. Look at the leaves.
b I did. I promised it beautifully. | And I meant it. Nobody has ever meant a thing more.
*a
a How much of it is left? | Show me your purse.
b I have a hole, with a little purse round it. | Nothing. But I have kept the purse, for when it comes back.
*b
~a Sit down. You may at least give me some talk for my shoe leather. | Then what is the news? I should like to go home with something.
...
a It is cold in here. Have you no fire? | You are shivering. So am I.
b The wood went to pay the baker. Take my coat, if you like. | I burned the chair on Sunday. You may have my coat.
a You are very good. I will bring it back at Michaelmas. | Only until quarter day. I promise.`,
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
    says: `
b I was told to put this in your own hand, {a}. | A letter, {a}. I was to give it to nobody else.
a Who sent it? | I do not know the seal.
b They said that you would know. | They paid me not to say.
*b
a It says that I have been a fool. | It begins badly. It calls me a fool.
b Does it say in what? | Is that all of it?
a There is a whole page about {m}. | No. After that it goes on to {m}.
*a
~b There is more on the back. | It goes on, over the page. I have not read it. It goes on, though.
...
b I have made a mistake. This is for next door. | Forgive me. I have the wrong house. It is not for you.
a Then why is every word of it true? | Leave it here. Nobody has ever understood me so well.`,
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
    says: `
a I will lay you a shilling that you cannot keep from speaking of {m}. | A shilling says you will be talking of {m} before I have finished this cup.
b For how long? | I never speak of it.
a Until that candle is out. | Good. Then it will cost you nothing to try, until the candle is out.
b Done. I know a great many other things. | Done. I can be silent on any subject you like.
*b
b[silent] Presses both lips together, and looks at the candle. | Hums, and will not meet anyone’s eye.
*a
~a Good. Then talk. | Well, talk. I am listening.
...
a You have said it. Pay me. | There! You spoke of it. That is my shilling.
b You said it first, {a}. Twice. | I only answered you. You said it first.`,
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
    says: `
a Are you awake, {b}? | Is that your light, {b}?
b I am now. So is the street. | It was. You have woken the dog, too.
*b
a I had a speech. I have been losing it since ten o’clock. | I have been out here since ten, thinking what to say.
b Then say what is left of it. It is cold with the window open. | Say it quickly. My feet are cold.
*a
~a Do not go in. Only talk to me. | Stay there. Talk of anything.
...
a And yet you said yes, on Tuesday, out of this window. | You were kinder on Tuesday. You leaned out just there, and said yes.
b On Tuesday I was in Kent. | On Tuesday I was at my aunt’s, in Kent.
a Then who is it that I am to marry? | Then who said yes?`,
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
    says: `
b Read it again. Slowly. | Is that all he left me?
a It is quite clear. To you he leaves {m}. | It says, to you, {m}. It says that you will know why.
b And the rest? | And nothing else?
a The rest goes to the dog. | Everything else is for the parish.
*a
b I sat with him every night for a year. | I laughed at every one of his jokes.
a He mentions that. He says it kept him awake. | It is in here. He thought you had a cough.
*b
~b What else does it say? There is writing on the back. | And all that, down the side?
...
b Well, he was a hard old man, and I never liked him. | I may say it now. He was a mean old man, and he smelled of onions.
a Not so loud. He is behind that curtain. He wanted to hear how you took it. | I should lower my voice. He is not dead. He is in the bed.`,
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
    says: `
b May it please you, {a}, I have waited since Easter. | They told me Thursday, {a}. That was at Easter.
a What is it? There are forty behind you. | Be short. The passage is full.
b It is about {m}. | Only a word, {a}, about {m}.
a You shall have it. | I promise it. Good day.
*b
b You promised it to the last man. | So you told the man before me.
a I promise everybody. It is most of the work. | It costs nothing, and they all go home happy.
*a
~b There is talk of you in the passage, {a}. | They talk, {a}, while they are waiting.
...
a Sit here a moment, and keep it warm. I want to stretch my legs. | Take the chair a moment. I have not seen the garden since March.
b[bow] Sits down. Finds that it fits. | Sits on the edge, and then not on the edge.
b Next! | Next. And be short.`,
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
    says: `
a Stand! Who goes there? | Stand, in the Queen’s name!
b Who asks? | Nobody. I was going home.
a The watch. What is that, under your coat? | This is the watch. You rattle. What have you got there?
b This? Only {m}. | It is only {m}.
b[bow] Bows, and something under the coat chimes. | Bows very low. A spoon falls out.
*a
a At this hour? | It is a strange time to be carrying it.
b I sleep badly. | I might ask you the same.
*b
~a Walk with me to the corner. I do not like this end of the lane. | Well, talk to me a little. It is a long night.
...
a I ought to take you in. | I could arrest you for that.
b You would have to wake the justice. | It is a long way, and I should talk all the way there.
a Go home, then. Take my lantern. The lane is full of thieves. | Get home. Here, take the lantern. There are thieves about.
b So I have heard. | I will bring it back. I am nearly sure of it.`,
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
    says: `
a You there. Can you stand still and look sorry? | You. Have you ever worn a crown?
b I only came in out of the rain. | I am waiting for the rain to stop.
a Good. Keep that face, and put this on. | That will do very well. Put this on.
*a
b What am I to say? | Who am I?
a You are a king, and you have lost everything. | You are a king. It is raining, and they have all gone.
b I know how that goes. I had a shop. | That is easy. I had a shop, until Lammas.
*b
~a Say something. I want to hear the voice. | Go on talking. I want to hear if it carries.
...
a Stop there. Where did you learn to act? | That was good. Who taught you that?
b I was not acting. | Nobody. That was only me.
a I know. Do it again at three. | Then for God’s sake do not learn. We begin at three.`,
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
    says: `
a What do you lack? | Fine wares! What do you lack?
b What is that, at the back? | How much is that one, behind you?
a You have an eye, {b}. That is {m}. | That? That is {m}. I was keeping it for somebody.
b It has been used. | It has seen some weather.
a By a bishop, and only on Sundays. | One owner. He hardly touched it.
*b
b I will give you fourpence. | Fourpence, and I never saw you.
a Fourpence! I have children. | Fourpence! I would sooner bury it.
*a
~b Talk to me, while I think about it. | I am in no hurry. What is the news?
...
b Keep it. I have one just like it at home. | Then I shall go home to my own.
a You had. You left it here on Monday. | This is your own. You left it here on Monday.`,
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
    says: `
a Put out your tongue. | Let me see the tongue.
b[silent] Puts it out, and tries to see it too. | Puts out a very long tongue.
b Am I dying? | Is it bad?
a We all are. You are only doing it faster. | It is a most interesting tongue.
*a
b The last doctor gave me a month. That was in March. | The other doctor said that I should be dead by Friday.
a I know. I was at his funeral. | A careful man. I was at his funeral.
*b
~b Then talk to me. It takes my mind off you. | Say something. When you are quiet I think the worst.
...
b You have been kind to me. I have left you everything I own. | I ought to tell you. I have left you all of it.
a Let me look at that tongue again. | Then lie quite still. And stop taking what I gave you on Monday.`,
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
    says: `
a Is this the house with the blue door? | There was a house here with a blue door.
b It was blue. What do you want? | It has been brown these ten years.
a I knew your husband, in the wars. | I have news of your husband.
b Everybody knew my husband. He is dead. | There is always news of him. He is always dead.
*b
a Would you know him, if you saw him? | What was he like?
b He was taller. They are all taller, once they are gone. | Thinner than you. And he talked less.
*a
~a Talk to me a little. I have come a long way. | It is a good while since I sat in a kitchen. Talk to me.
...
a You have mended the third stair. He always forgot it, in the dark. | There was a loose brick, there. He kept sixpence behind it.
b Sit down. He is dead, whoever you are, and the meat is getting cold. | Well, sit down. He is dead. But you have his appetite.`,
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
    says: `
b I have come about your daughter, {a}. | I wish to marry your daughter, {a}.
a Which? I have three. | I have three. You will have to be more exact.
b The eldest is very handsome. | The tall one.
a She is promised. To two men. | She has a temper. She had it from her mother, and has added to it.
*a
b Then the second? | And the next one?
a She talks. I have not finished a sentence since she was four. | She sings. All day. I will give you money.
*b
~b There must be a great deal of talk at your table. | You have a lively house, {a}.
...
b And who is that on the stairs, who has not said a word? | Then which is the quiet one, at the top of the stairs?
a The one who sent for you. | She chose you a month ago. The rest of us have only just been told.`,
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
    says: `
b It is gone two. You should lie down. | You should sleep.
a I shall have time for it tomorrow. Is that for me, that hammering? | What for? And what are they building, in the yard?
b It is a gate. They are mending a gate. | Nothing. A man is mending the gate.
*a
a You lie badly. I like you for it. | You have never been any good at that.
b The cook asks what you would like. | You may have what you like, for breakfast.
a Whatever takes longest. | Something slow.
*b
~b Well, talk to me. I have nowhere to be. | Say anything you like. I am here until six.
...
a And the others, before me. Did none of them run? | Did nobody ever try that door?
b It was never locked. None of them ever tried it. | It has no lock. You are the first who has asked.`,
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
    says: `
b Is it done? | Did he wake?
a He thanked me for the wine. | He said my name.
b Give me your hands. You are cold. | Do not look at them. Look at me.
a I met his boy on the stair. He wished me good night. | The boy on the stair wished me good night.
b And the cup? | What have you done with the cup?
a I have washed it three times. | It is clean. It was clean before.
*b
b We said that we would not talk of it. | You must not think of it like that.
*a
~a Then talk of something else. | Say something. Say anything.
...
a[double] Someone knocks at the gate below. | There is a knock, and then another.
a Who would knock, at this hour? | There. Did you hear it?
b That is how he knocks. | Let it knock. There is nobody left to come.`,
  },
]
