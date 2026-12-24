// What Will sees in an opened crate. The crates and what is in them are in
// src/hands/. These are subjects like the others in looks.js, and nothing
// in the street belongs to them by its name: the crate says which is its own.
const never = /^\b$/
const crate = (name, tags, first, looks) => ({ is: never, name, tags, first: [first], frame: 0.78, looks: looks.map((q) => ({ show: 'crate', ...q })) })

export const crates = {
  crateOranges: crate('the oranges', ['orange', 'trade'], 'Gold on the outside, and sharp within.', [
    {
      see: 'The shipper’s bill lies on top. “Orenges of Civil”, it says. That is how he spells Seville.',
      like: [
        ['a jealous count'],
        ['a magistrate', 'Round, well polished, and sour all the way through.'],
        ['lanterns', 'Four hundred small lanterns in a box, and the evenings drawing in.'],
      ],
      line: 'Civil as an orange, and something of that jealous complexion.', from: 'ado', tags: ['jealousy', 'comedy'],
    },
  ]),
  crateSugar: crate('the sugar', ['sugar', 'trade'], 'As sweet as sugar.', [
    {
      see: 'Somebody has had his tongue to one of them. The point is worn as smooth as a river stone.',
      like: [
        ['good company on a bad road'],
        ['a steeple', 'Four steeples in a box. The pigeons will be sorry.'],
        ['a preacher', 'White, upright, and boiled three times to get the dirt out.'],
      ],
      line: 'And yet your fair discourse hath been as sugar, making the hard way sweet and delectable.', from: 'r2', tags: ['talk', 'journey'],
    },
  ]),
  crateGlasses: crate('the looking-glasses', ['glass', 'face'], 'A glass flatters nobody. That is its trade.', [
    {
      see: 'One has cracked across on the voyage. The two halves do not agree about the sky.',
      like: [
        ['a king put off his throne'],
        ['a marriage', 'One frame, one crack, and each half sure that it has the whole sky.'],
        ['a map', 'A map of two countries that were one last week.'],
      ],
      line: 'A brittle glory shineth in this face. As brittle as the glory is the face!', from: 'r2', tags: ['king', 'fall'],
    },
  ]),
  crateSpectacles: crate('the spectacles', ['glass', 'age'], 'Four eyes see better than two.', [
    {
      see: 'Rows of them, looking up with great attention. There is nobody behind any of them.',
      like: [
        ['a man of state'],
        ['a congregation', 'The second hour of the sermon. Every face is lifted and nobody is at home.'],
        ['owls', 'Owls at noon, very wise, and quite unable to find the door.'],
      ],
      line: 'Get thee glass eyes, and like a scurvy politician, seem to see the things thou dost not.', from: 'lr', tags: ['blindness', 'power'],
    },
  ]),
  crateTennis: crate('the tennis balls', ['tennis', 'game'], 'Struck about by everybody, and never asked.', [
    {
      see: 'One has split along the seam. It is stuffed with hair, and by the colour somebody has shaved a red beard for it.',
      like: [
        ['a lover fresh from the barber'],
        ['a purse', 'It splits, and you find what the maker thought of you.'],
        ['a scholar', 'A smooth white head, and nobody knows what it is packed with until it cracks.'],
      ],
      line: 'The old ornament of his cheek hath already stuffed tennis balls.', from: 'ado', tags: ['beard', 'love', 'comedy'],
    },
    {
      see: 'Whoever packed them took as much care as if they were eggs, or the crown jewels.',
      like: [
        ['an insult sent to a king'],
        ['a clutch of eggs', 'You wait a while, but nothing hatches.'],
        ['courtiers', 'All in white, close together, and each hoping to be the one picked up.'],
      ],
      line: 'When we have match’d our rackets to these balls, we will in France, by God’s grace, play a set shall strike his father’s crown into the hazard.', from: 'h5', tags: ['king', 'war', 'insult'],
    },
  ]),
  crateDolls: crate('the dolls', ['doll', 'child'], 'As pretty as paint.', [
    {
      see: 'They lie head to foot with nothing on, and every one of them has the same smile.',
      like: [
        ['what a soldier says he has no time for'],
        ['ladies in waiting', 'They are waiting very well.'],
        ['the boys before a play', 'Painted, stiff and not yet dressed. In an hour they will all be queens.'],
      ],
      line: 'This is no world to play with mammets and to tilt with lips.', from: '1h4', tags: ['war', 'love'],
    },
  ]),
  crateSheets: crate('your own book', ['book', 'verse'], 'Your own. There are a great many of them.', [
    {
      see: 'Your name is not on the first page. The printer’s is, and the bookseller’s dog.',
      like: [
        ['a monument'],
        ['herrings', 'Laid flat, packed tight, and to be sold before they turn.'],
        ['bricks', 'Enough to wall up a small window. Some aldermen would like that.'],
      ],
      line: 'Not marble, nor the gilded monuments of princes shall outlive this powerful rhyme.', from: 'son', tags: ['time', 'writing'],
    },
  ]),
  crateLion: crate('the lion', ['lion', 'stage'], 'As bold as a lion.', [
    {
      see: 'There is a hole in the neck for the player to see out of. It has been hemmed, so as not to fray.',
      like: [
        ['a joiner who begs your pardon'],
        ['a lord mayor', 'A great deal of fur, and somebody small looking out of it.'],
        ['a lodging', 'One window, no fire, and the last man left his smell behind.'],
      ],
      line: 'Half his face must be seen through the lion’s neck.', from: 'mnd', tags: ['stage', 'comedy'],
    },
  ]),
  crateCards: crate('the cards', ['cards', 'game'], 'The devil’s picture book.', [
    {
      see: 'One pack has come open. The knave is on top, as he generally is.',
      like: [
        ['a crown to be won'],
        ['a parish', 'Four kings, four queens, and the rest of us known by our numbers.'],
        ['a summons', 'He looks to one side, like a man with a paper to serve on you.'],
      ],
      line: 'Have I not here the best cards for the game to win this easy match play’d for a crown?', from: 'jn', tags: ['war', 'chance', 'king'],
    },
  ]),
  crateKittens: crate('the kittens', ['cat', 'nature'], 'As weak as a kitten.', [
    {
      see: 'Three of them are asleep. The fourth has his eyes open, and is telling the street about it.',
      like: [
        ['a better sort of poet'],
        ['a petitioner', 'He has one word, and he will go on saying it until somebody comes.'],
        ['a town crier', 'The whole parish is told, and nobody gets up.'],
      ],
      line: 'I had rather be a kitten, and cry “mew” than one of these same metre ballad-mongers.', from: '1h4', tags: ['verse', 'comedy'],
    },
  ]),
  crateStraw: crate('the straw', ['straw', 'nothing'], 'All that hammering, for straw.', [
    {
      see: 'You turn it over to the bottom. Under the straw there is more straw.',
      like: [
        ['the wrong answer to a king'],
        ['a lord’s promise', 'Well nailed down, with his mark on the lid.'],
        ['a long prologue', 'You go on to the end because you have paid.'],
      ],
      line: 'Nothing will come of nothing: speak again.', from: 'lr', tags: ['king', 'daughter', 'nothing'],
    },
  ]),
}
