// What Will sees in an opened crate. The crates and what is in them are in
// src/hands/. These are subjects like the others in looks.js, and nothing
// in the street belongs to them by its name: the crate says which is its own.
const never = /^\b$/
const crate = (name, tags, first, looks) => ({ is: never, name, tags, first: [first], frame: 0.78, looks: looks.map((q) => ({ show: 'crate', ...q })) })

export const crates = {
  crateOranges: crate('the oranges', ['orange', 'trade'], 'They look like gold, and they taste sharp.', [
    {
      see: 'They come from Seville. The shipper has written “Orenges of Civil” on the bill, which is how he spells it.',
      like: [
        ['a jealous man who is trying to be polite'],
        ['a cheerful magistrate who is sour when you meet him', 'A magistrate may look round and cheerful, and be sour when you meet him.'],
        ['lanterns', 'A box of oranges looks like a box of small lanterns, all lit.'],
      ],
      line: 'Civil as an orange, and something of that jealous complexion.', from: 'ado', tags: ['jealousy', 'comedy'],
    },
  ]),
  crateSugar: crate('the sugar', ['sugar', 'trade'], 'As sweet as sugar.', [
    {
      see: 'Somebody has licked one of the sugar loaves. The point of it is worn smooth.',
      like: [
        ['good talk on a hard journey'],
        ['a steeple', 'A sugar loaf has the shape of a church steeple.'],
        ['an icicle for a child to lick', 'Children lick icicles in January in the same way.'],
      ],
      line: 'And yet your fair discourse hath been as sugar, making the hard way sweet and delectable.', from: 'r2', tags: ['talk', 'journey'],
    },
  ]),
  crateGlasses: crate('the looking-glasses', ['glass', 'face'], 'A looking-glass does not flatter anyone.', [
    {
      see: 'One of them cracked on the voyage. The two halves no longer show the same piece of sky.',
      like: [
        ['a king who has lost his throne'],
        ['a man and wife who have quarrelled', 'A man and wife who have quarrelled do not see things alike either.'],
        ['a map', 'A map shows two countries with a line like that between them.'],
      ],
      line: 'A brittle glory shineth in this face. As brittle as the glory is the face!', from: 'r2', tags: ['king', 'fall'],
    },
  ]),
  crateSpectacles: crate('the spectacles', ['glass', 'age'], 'Four eyes see better than two.', [
    {
      see: 'Rows of spectacles look up at you, and there are no eyes behind them.',
      like: [
        ['a politician who pretends to see'],
        ['a congregation after two hours', 'After two hours of a sermon people stare like that, and hear nothing.'],
        ['owls', 'An owl has eyes as round as these, and sees badly by day.'],
      ],
      line: 'Get thee glass eyes, and like a scurvy politician, seem to see the things thou dost not.', from: 'lr', tags: ['blindness', 'power'],
    },
  ]),
  crateTennis: crate('the tennis balls', ['tennis', 'game'], 'Everyone hits a tennis ball.', [
    {
      see: 'One has split along the seam. It is stuffed with red hair, from somebody’s beard.',
      like: [
        ['a lover who has shaved off his beard'],
        ['a poor man’s cushion', 'Open a poor man’s cushion, and you will find that it is stuffed with rags.'],
        ['a scholar with a smooth bald head', 'A scholar may have a fine smooth head, and you cannot tell what is inside it.'],
      ],
      line: 'The old ornament of his cheek hath already stuffed tennis balls.', from: 'ado', tags: ['beard', 'love', 'comedy'],
    },
    {
      see: 'Somebody has packed them with great care, as if they were jewels.',
      like: [
        ['an insulting present for a king'],
        ['eggs', 'They are white and round, and packed as carefully as eggs.'],
        ['courtiers who hope to be chosen', 'Courtiers stand close together like that, and each one hopes to be chosen.'],
      ],
      line: 'When we have match’d our rackets to these balls, we will in France, by God’s grace, play a set shall strike his father’s crown into the hazard.', from: 'h5', tags: ['king', 'war', 'insult'],
    },
  ]),
  crateDolls: crate('the dolls', ['doll', 'child'], 'As pretty as paint.', [
    {
      see: 'Some people call dolls “mammets”. These lie in rows with no clothes on, and they all have the same smile.',
      like: [
        ['a toy that a soldier has no time for'],
        ['ladies in waiting', 'Ladies in waiting must also stay in a row and smile.'],
        ['boys waiting to put on their gowns', 'The boys who play women look like this before they put on their gowns.'],
      ],
      line: 'This is no world to play with mammets and to tilt with lips.', from: '1h4', tags: ['war', 'love'],
    },
  ]),
  crateSheets: crate('your own book', ['book', 'verse'], 'Your own poem, and a great many copies of it.', [
    {
      id: 'muses',
      see: 'Your name is not on the first page. The printer’s name is there, and the sign of the bookseller’s shop, which is a white greyhound.',
      like: [
        ['a monument that will last'],
        ['herrings packed in a barrel', 'They are laid flat and packed tight, as herrings are in a barrel.'],
        ['bricks', 'There are enough of them to build a small wall.'],
      ],
      line: 'Wise words taught in numbers for to run, recorded by the Muses, live for ay.', from: 'ruins', tags: ['time', 'writing', 'verse'],
    },
  ]),
  crateLion: crate('the lion', ['lion', 'stage'], 'As bold as a lion.', [
    {
      see: 'There is a hole in the neck, so that the player inside can see out.',
      like: [
        ['a player who is afraid to frighten the ladies'],
        ['the Lord Mayor, who is wrapped in fur', 'The Lord Mayor wears so much fur that you can hardly see the man.'],
        ['a cheap lodging', 'It is dark inside, and it smells of the last man who was in it.'],
      ],
      line: 'Half his face must be seen through the lion’s neck.', from: 'mnd', tags: ['stage', 'comedy'],
    },
  ]),
  crateCards: crate('the cards', ['cards', 'game'], 'Preachers call cards the devil’s picture book.', [
    {
      see: 'One pack has come open. The knave is on top.',
      like: [
        ['a war for a crown'],
        ['a kingdom', 'A kingdom also has a few kings and queens, and a great many people who are only numbers.'],
        ['a servant with bad news', 'The knave looks to one side, like a servant who has bad news to tell.'],
      ],
      line: 'Have I not here the best cards for the game to win this easy match play’d for a crown?', from: 'jn', tags: ['war', 'chance', 'king'],
    },
  ]),
  crateKittens: crate('the kittens', ['cat', 'nature'], 'As weak as a kitten.', [
    {
      see: 'Three of them are asleep. The fourth is awake, and will not stop mewing.',
      like: [
        ['something better than a bad poet'],
        ['a petitioner', 'A petitioner asks for the same thing again and again until somebody comes.'],
        ['a town crier whom no one heeds', 'A town crier shouts to the whole parish, and most of them stay in bed.'],
      ],
      line: 'I had rather be a kitten, and cry “mew” than one of these same metre ballad-mongers.', from: '1h4', tags: ['verse', 'comedy'],
    },
  ]),
  crateStraw: crate('the straw', ['straw', 'nothing'], 'There is nothing in it but straw.', [
    {
      id: 'purse',
      see: 'You search right down to the bottom. Under the straw there is only more straw.',
      like: [
        ['a poor man’s purse'],
        ['a pedlar’s bargain', 'A pedlar nails up the box, and you find out later what you have bought.'],
        ['a long speech that says nothing', 'You listen to the very end of a long speech, and nothing has been said.'],
      ],
      line: 'The affinity which hath been ever between nothing, and the poverty of men, maketh the one hardly to be discerned from the other.', from: 'nothing', tags: ['money', 'nothing', 'comedy'],
    },
  ]),
}
