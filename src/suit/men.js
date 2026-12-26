// The seven men sued for £40 each in Michaelmas term 1593, and the two who
// sued them. One list for the street, the stage and the save. What is recorded
// and what is guessed is in src/london/notes/company-homes.md; how they look,
// speak and spend the day is invented. Nothing here needs a page, so that
// anything can read it.
//
//   skill, rating, spirit   how he plays (src/writing/company.js)
//   start                   with Will from the beginning
//   terms                   what it takes to win him: how many of Will's plays he
//                           has heard, and how well he must think of Will
//   home, pitch             his walk, as [place, x, z] or the name of a waymark
//   circle, more            who else is in London, once the seven are found. The
//                           other players and the writers are in players.js and
//                           writers.js

import { players } from './players.js'
import { writers } from './writers.js'

export const men = [
  {
    id: 'will', name: 'Will', full: 'William Shakespeare', skill: 'Quick wit', rating: 0.74, spirit: 1, start: true,
  },
  {
    id: 'todd', name: 'Bevis Todd', title: 'Player', skill: 'Dry comedy', rating: 0.71, spirit: 0.96, start: true,
    look: { seed: 4107, age: 43, height: 171, weight: 0.32, beard: 'full', hair: '#6b5137', hat: 'flat', hatColor: '#2b2a2e', skin: '#e0a67c' },
    nature: { open: 0.5, careful: 0.7, lively: 0.45, kind: 0.72, uneasy: 0.6 },
    home: ['helen', -30, 4], pitch: ['atlas', -60, 136], leave: 575, back: 960, pace: 1.15,
    place: 'Gracious Street, by the inns', lodging: 'Great St Helen’s',
    note: 'He was in this parish by 1597. His looks and his daily walk are guesses.',
    says: {
      greet: [
        'Good morrow, Will. The sheriff’s man was at my door again. He asked for you after me.',
        'I am for Gracious Street. I would know if any of the inns will have us when the sickness is past.',
        'What, Will. Have you written anything?',
      ],
      debt: 'Twenty pounds apiece we had of Warman and Grymes, and each man is bound in forty. Let us pay the twenty before the last day and they may forgive the rest. I have not four pounds in the house.',
      late: 'The day is past and we did not pay. They will have the whole forty of every man now.',
      others: 'Crosse is among the booksellers at Paul’s. Dick Burbage stands all day at Bishopsgate and looks at the bills. Speak to them, Will. They will hear it better from you.',
      know: ['crosse', 'burbage'],
      circle: 'Lord Pembroke’s men are all at home, and some of their clothes are in pawn. John Holland is in Thames Street, by the Old Swan. John Singer, the Queen’s clown, is but a step from here, by the Bell.',
      more: ['holland', 'singer'],
      ours: 'Two players are enough for a scene. For a play we must have the others.',
    },
  },
  {
    id: 'crosse', name: 'Samuel Crosse', title: 'Player', skill: 'Courtly verse', rating: 0.78, spirit: 0.92,
    look: { seed: 5231, age: 31, height: 178, weight: -0.2, beard: 'pointed', hair: '#4a2f21', hat: 'none', collar: 'band', skin: '#edbd95' },
    nature: { open: 0.66, careful: 0.6, lively: 0.44, kind: 0.62, uneasy: 0.55 },
    terms: { heard: 0, warm: 30 },
    home: ['edge', -1.8, -50], pitch: ['atlas', 12, -89], leave: 480, back: 930, pace: 1.25,
    place: 'The bookstalls at Paul’s', lodging: 'Shoreditch',
    note: 'He is named as a player in the First Folio. Where he lived is not known.',
    says: {
      greet: [
        'Will Shakespeare. I thought you were gone into the country with the rest.',
        'I read here what I cannot buy. They let me stand if I turn the leaves with care.',
        'I am glad to see you, Will.',
      ],
      debt: 'I have copied parts at a penny a leaf since midsummer, and it doth not pay for my bed. I shall never come by twenty pounds that way. If there were a new play, and men to play it, I would sooner work than hide.',
      late: 'I keep from my lodging till it is dark. They know my face now.',
      others: 'Robert Shaa lies on the Bankside, in Horseshoe Court. He walks about the Rose, though the doors are shut. Burbage and I go home by one road.',
      know: ['shaa', 'burbage'],
      circle: 'Half the men that write are hereabouts. Samuel Daniel is at the next bookseller’s. George Chapman is in Paternoster Row. He will not thank you for speaking to him.',
      more: ['daniel', 'chapman'],
      ours: 'Give me my part as soon as it is written. I am slow to learn, but I do not forget.',
      joins: 'With all my heart. Give me my part and I will have it by Sunday.',
      keeps: 'Not yet, Will. I have been promised a play before.',
      comes: 'I will come and hear it, and tell you truly what I think.',
      stays: 'I cannot come. I have twelve leaves to copy by tomorrow.',
    },
  },
  {
    id: 'pateson', name: 'William Pateson', title: 'Player, Lord Hertford’s man', skill: 'Ballads', rating: 0.67, spirit: 1.06,
    look: { seed: 6619, age: 36, height: 169, weight: 0.12, beard: 'short', hair: '#8a4a2b', hat: 'felt', hatColor: '#3a2d24', badge: 'badge', skin: '#e8ae86' },
    nature: { open: 0.55, careful: 0.4, lively: 0.72, kind: 0.6, uneasy: 0.3 },
    terms: { heard: 1, warm: 30 },
    home: ['atlas', 406, -318], pitch: ['atlas', -52, -640], leave: 420, back: 870, pace: 1.3,
    place: 'Temple Bar', lodging: 'St John Street',
    note: 'The suit calls him servant of the Earl of Hertford. He was with the Earl of Worcester’s players in 1584. His lodging is a guess.',
    says: {
      greet: [
        'Will! I go to my lord’s house by Westminster, to ask if he will have players this winter.',
        'My lord is from home. His porter bids me come again, and I come again.',
        'No word from my lord. I have walked there and back since seven.',
      ],
      debt: 'My name is in the writ with my lord’s name after it, and he hath heard of it. He likes it not. If I bring him a debt I am out of his livery. If I bring him a play he may forget the other.',
      late: 'My lord’s steward hath told me to stay from the house till it is paid.',
      others: 'Arnold van Cullen hath a chamber here by Temple Bar. By day you shall find him in Smithfield, among the horses.',
      know: ['cullen'],
      circle: 'Master Lyly walks here in the Strand, that made plays for the boys of Paul’s. Michael Drayton is by St Dunstan’s. He is a Warwickshire man, as you are.',
      more: ['lyly', 'drayton'],
      ours: 'There should be a song in it. They will forgive much for a song.',
      joins: 'I will. My lord hath no work for me, and I have heard what you can do.',
      keeps: 'I wear my lord’s badge. I must hear a play of yours before I hazard that.',
      comes: 'At the Rose? I will come, if it be not on a day my lord sends for me.',
      stays: 'Not this time. I must wait at my lord’s gate.',
    },
  },
  {
    id: 'cullen', name: 'Arnold van Cullen', title: 'Player', skill: 'Physical comedy', rating: 0.8, spirit: 1.18,
    look: { seed: 7423, age: 33, height: 184, weight: 0.05, beard: 'moustache', hair: '#b58a55', hat: 'broad', hatColor: '#4a3b2f', skin: '#f0c4a2' },
    nature: { open: 0.62, careful: 0.35, lively: 0.7, kind: 0.55, uneasy: 0.35 },
    terms: { heard: 1, warm: 28 },
    home: ['atlas', -52, -640], pitch: ['atlas', 258, -327], leave: 450, back: 900, pace: 1.35,
    place: 'West Smithfield', lodging: 'Temple Bar',
    note: 'The suit gives his name as Arnold Shepparde, alias van Cullen. That he was a tumbler, and where he lodged, are guesses.',
    says: {
      greet: [
        'Good day to you, Will. I go to Smithfield. A man there will pay me to ride his horses up and down.',
        'I ride them before the buyers, and I do not fall till I am paid for it.',
        'I am sore from the saddle. Walk with me a little.',
      ],
      debt: 'In the writ they have given me two names. Shepparde may pay the one half and van Cullen the other, but there is only one purse. Pateson and I owe money in Southwark besides.',
      late: 'I have slept three nights in a stable. It is warm, and no man looks there.',
      others: 'Will Pateson lodges in St John Street. He is every day at Temple Bar, on his way to his lord.',
      know: ['pateson'],
      circle: 'Henry Chettle is in Duck Lane, among the old books. Thomas Nashe is upon Snow Hill. You will hear him before you see him.',
      more: ['chettle', 'nashe'],
      ours: 'Let there be a fall in it, and a table to go under.',
      joins: 'Good. I had rather fall on a stage than off a horse.',
      keeps: 'Let me hear a play first. I have been in a bad one, and we were not paid.',
      comes: 'I will come. Is there room to stand?',
      stays: 'The horse market will not wait for me. Ask me another day.',
    },
  },
  {
    id: 'shaa', name: 'Robert Shaa', title: 'Player', skill: 'Lovers', rating: 0.82, spirit: 1,
    look: { seed: 8837, age: 24, height: 175, weight: -0.1, beard: 'shadow', hair: '#2b1d18', hat: 'bonnet', hatColor: '#5a2530', skin: '#e9b78f' },
    nature: { open: 0.7, careful: 0.66, lively: 0.6, kind: 0.45, uneasy: 0.45 },
    terms: { heard: 1, warm: 42 },
    home: ['bank', 47, 22], pitch: 'bank.roseYard', leave: 540, back: 990, pace: 1.2,
    place: 'The Rose', lodging: 'Horseshoe Court, Bankside',
    note: 'He was with Pembroke’s men in 1597 and is in Henslowe’s diary after. His lodging and his age are guesses.',
    says: {
      greet: [
        'You come over the water, Will? There is nothing here to see. They have shut the doors.',
        'Henslowe hath locked the house, and he counts the boards in case we have carried any away.',
        'I go home. There is no man here but Henslowe and his dog.',
      ],
      debt: 'I have told Warman I will pay when the Rose opens. He asked me when that should be, and I could not tell him. But a play done well before a few, that is another matter. They would put money in the box.',
      late: 'Forty now. I might have bought a house with it.',
      others: 'Samuel Crosse is at Paul’s all day, reading in other men’s books. For Pateson, go to Temple Bar. He waits there upon his lord.',
      know: ['crosse', 'pateson'],
      circle: 'William Sly is on the Bridge, looking at hats. Old Henslowe is before his own door, by the water. He can tell you when Alleyn comes home.',
      more: ['sly', 'henslowe'],
      ours: 'Let me see the plot before you write the scenes. Two may mend what one cannot.',
      joins: 'I will, if I may see the play while it is in the making. I can write a scene too.',
      keeps: 'I like you well enough, Will. I do not yet know what you can do.',
      comes: 'I will come. I am here all day as it is.',
      stays: 'Not now. Ask me when you have more than one man to play it.',
    },
  },
  {
    id: 'burbage', name: 'Richard Burbage', title: 'Player', skill: 'Leading parts', rating: 0.96, spirit: 1.08,
    nature: { open: 0.6, careful: 0.5, lively: 0.68, kind: 0.42, uneasy: 0.35 },
    terms: { heard: 3, warm: 55 },
    home: ['edge', -1.8, -50], pitch: ['atlas', 60, 136], leave: 560, back: 1000, pace: 1.3,
    place: 'Bishopsgate', lodging: 'Shoreditch',
    note: 'His father’s house was in Holywell, Shoreditch, near the Theatre. His daily walk is a guess.',
    says: {
      greet: [
        'Will Shakespeare. My father says I should not be seen with you till this suit is ended.',
        'There was a bill here for every playhouse in the summer. Now it is all physic for the plague.',
        'I must home to my father. He counts the hours I am out.',
      ],
      debt: 'My father will not pay it. He says I put my hand to the bond and I may take it off again. I will not beg him. Write me a part that the whole town must see, and we shall have the money in a week.',
      late: 'Now it is forty, and my father saith he told me so.',
      others: 'Crosse you will find at Paul’s. The rest I have not seen since the summer. Ask him.',
      know: ['crosse'],
      circle: 'My father is without the gate there. He doth not love you. Richard Cowley is on the Bankside, with letters from Alleyn.',
      more: ['james', 'cowley'],
      ours: 'Write it for me, Will, and write it large.',
      joins: 'Yes. I would not have said so at Michaelmas. Give me the best part.',
      keeps: 'I am asked by every company in London. Do something that I cannot leave alone, and ask me then.',
      comes: 'I will come and hear it. I promise you nothing.',
      stays: 'I have no leisure for it.',
    },
  },
]

export const creditors = [
  {
    id: 'warman', name: 'Anthony Warman', title: 'Gentleman', creditor: true,
    look: { seed: 9341, age: 52, height: 174, weight: 0.4, trade: 'Gentleman', beard: 'pointed', hair: '#877867', hat: 'copotain', hatColor: '#1f1e22', outer: 'gown', outerColor: '#26232a', skin: '#e3ab84' },
    nature: { open: 0.35, careful: 0.85, lively: 0.4, kind: 0.35, uneasy: 0.4 },
    home: ['atlas', 134, 65], pitch: ['atlas', 0, 70], leave: 510, back: 930, pace: 1.05,
    place: 'The Poultry', lodging: 'Basinghall Street',
    note: 'He sued the seven with Hector Grymes. Nothing else is known of him yet, and his house here is a guess.',
    says: {
      greet: ['Master Shakespeare. I had thought to find you sooner.', 'You know what I would have of you.', 'Good day to you. I am going home.'],
      debt: 'I have your hand and seal for it. Bring me the twenty pounds before the last day and I will cancel the bond. If I must have it by law, I will have the forty.',
      late: 'The day is past. It is forty now, as you agreed under your own hand.',
      part: 'I will write it down. It is not the whole.',
      clear: 'That is the last of it. Here is your bond, Master Shakespeare. I shall tell my attorney.',
      quit: 'There is nothing between us now. I wish you well.',
      comes: 'A play? I will come and see what my money went to.',
      stays: 'I lent money to players once. I need not hear them too.',
    },
  },
  {
    id: 'grymes', name: 'Hector Grymes', title: 'Gentleman', creditor: true,
    look: { seed: 9973, age: 38, height: 181, weight: 0.1, trade: 'Gentleman', beard: 'full', hair: '#5b3a26', hat: 'felt', hatColor: '#33302c', shoes: 'boots', skin: '#d99f76' },
    nature: { open: 0.5, careful: 0.55, lively: 0.6, kind: 0.5, uneasy: 0.45 },
    home: ['atlas', 240, 17], pitch: 'city.exchange', leave: 540, back: 900, pace: 1.1,
    place: 'The Royal Exchange', lodging: 'An inn outside Cripplegate',
    note: 'He sued the seven with Anthony Warman. He may have been a Cumberland man. His inn is a guess.',
    says: {
      greet: ['You are Shakespeare. Warman showed me your face at the Bell.', 'I have been in London since Whitsun for this money, and I pay for my chamber by the week.', 'I am for my inn.'],
      debt: 'I would be at home. Pay me the twenty pounds and I will ride north and trouble you no more. But Warman will hold you to the forty if you let the last day go by.',
      late: 'I told you how it would be. Warman will have the forty.',
      part: 'That is something. I will give Warman word of it.',
      clear: 'Then we are done, and I may go home. God be with you.',
      quit: 'You owe me nothing. I stay only till the roads are dry.',
      comes: 'I have never seen a play in London. I will come.',
      stays: 'Pay me first, and then I will hear your plays.',
    },
  },
]

// The seven, then everybody else who can be cast.
export const others = players
export { writers }
export const everyone = [...men, ...creditors, ...players, ...writers]
export const byId = Object.fromEntries(everyone.map((m) => [m.id, m]))
export const troupe = [...men, ...players, ...writers.filter((m) => m.terms)]
export const company = troupe.map((m) => m.id)
// How well somebody must think of Will to tell him a tale he could use.
export const trust = 24
export const seven = new Set(men.map((m) => m.id))

// The invented company of the game before December 2026, and who takes over
// from each in a saved game.
const before = {
  constable: 'todd', alice: 'will', ned: 'pateson', bess: 'crosse', hal: 'cullen', kit: 'shaa', anne: 'crosse',
}
export const renamed = (id) => (Object.hasOwn(before, id) ? before[id] : id)

// Two different players for a scene out of those Will has: the two it was
// written for where he has them, and whoever comes next in the list where not.
export function pairFrom(cast, has) {
  const out = [0, 1].map((i) => (has(cast[i]) && (i === 0 || cast[1] !== cast[0]) ? cast[i] : null))
  // Will goes in last, so that with only Todd to help the two are always these.
  for (const i of [0, 1]) out[i] ??= company.find((id) => has(id) && !out.includes(id)) || company[i]
  return out
}
