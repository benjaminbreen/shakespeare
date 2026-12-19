// Invented fragments for the game. Each packet leaves the ending to the player.
const dream = {
  id: 'dream',
  title: 'A dream under London Bridge',
  tags: ['dream', 'moon', 'Thames', 'waterman', 'reflection', 'wages', 'comedy'],
  source: 'Fictional dream',
  text: 'I dreamt of a second London under the Thames. Its chimneys smoked downwards. A boy stood in a wherry, his heels against mine, and asked which of us had drowned.',
  packet: {
    title: 'The Moon’s Waterman',
    genre: 'Comedy',
    setting: 'London Bridge and the city beneath it, between two tides',
    theme: 'If two men pull the oar, why should only one be paid?',
    conflict: 'A waterman’s reflection climbs out of the Thames and sues him for sixteen years’ wages.',
    act1: 'On a moonless night a waterman takes a fare from a man who knows every word he is about to say.',
    act2: 'The stranger claims half the boat and half the takings. The waterman calls his wife to swear which of them she married.',
    act3: 'She sets the two to rowing on a bench. They match stroke for stroke until she asks who will take the children on Sunday. Both stop.',
    character: 'Ned, the man under the water',
    motive: 'To feel the rain on the crown of his head for once.',
    scene:
      'Enter two watermen in perfect step. The wife offers one a kiss. For the first time the other turns his back.',
    dialogue: 'Thou hast my face six days a week. On Sunday let me wear it.',
    direction: 'They row upon a single bench, each the glass of the other.',
  },
}

const lostPlay = {
  id: 'lost-play',
  title: 'Burbage’s lost play',
  tags: ['memory', 'Burbage', 'penny', 'crown', 'players', 'succession', 'disguise', 'tragedy'],
  witness: 'Richard Burbage',
  place: 'Shoreditch',
  source: 'Fictional recollection attributed to Richard Burbage',
  text: '“Here the boy put a penny in my hand. At a certain word I was to give it him again. The hand remembers it, look you.” He turns the penny twice. “I would I had the word.”',
  packet: {
    title: 'The Penny Prince',
    genre: 'Tragedy',
    setting: 'An inn yard outside the gates of a royal palace',
    theme: 'How much of the truth may a man speak in a borrowed crown?',
    conflict:
      'A fugitive prince earns a penny playing his murdered father. His uncle, the new king, commands a second performance.',
    act1: 'The players have lost their leading man. A stranger takes his place for a penny and the promise of a bed.',
    act2: 'The stranger dies so like the late king that a kitchen boy who saw the murder drops a tray of meat.',
    act3: 'At the palace the boy offers to speak the name of the murderer if the prince will give him a sign.',
    character: 'The kitchen boy',
    motive: 'To be gone from the hall before the gates are barred.',
    scene:
      'Enter the boy with a paper crown. He shows the prince where to stand so that both may see the little door behind the throne.',
    dialogue: 'My lord, the last man stood upon that spot was taller by a head.',
    direction: 'He turns a penny twice between his fingers and holds it out to the boy.',
  },
}

const dispatch = {
  id: 'dispatch',
  title: 'A letter in the lining',
  tags: ['secret', 'text', 'French', 'letter', 'Colette', 'silk', 'marriage', 'espionage', 'brothers'],
  place: 'Spitalfields',
  source: 'Fictional French dispatch, translated by Will',
  text: 'Colette picks a folded dispatch out of the coat I heard of at the pump. “Let the whole bridal train pass. Take only him that hath the red stitch in his sleeve.”',
  packet: {
    title: 'The Red Stitch',
    genre: 'History',
    setting: 'A silk worker’s house at Dover, on the morning of a wedding',
    theme: 'What is one woman’s word worth against the king’s seal?',
    conflict:
      'The king’s men know a traitor by a stitch in his coat. His younger brother has borrowed it to be married in.',
    act1: 'A bride brings her mother a coat to mend. A letter in the lining names the church and the hour of her wedding.',
    act2: 'The mother cuts out the red stitch. The elder brother comes to the door with a purse of silver to have it put back.',
    act3: 'The bride walks to church between the brothers. Every man in the procession wears a red thread at his wrist.',
    character: 'Margery, a silk worker',
    motive: 'To see her daughter married before the tide turns and the soldiers land.',
    scene:
      'Enter the elder brother with a purse. Margery names her price for a single stitch. He empties the purse and asks how much for silence.',
    dialogue: 'For silk, a farthing. For the colour, all the blood in Dover.',
    direction: 'She draws a single red thread from the sleeve. It runs the breadth of the stage.',
  },
}

export const specialHints = [
  {
    id: 'petrarch',
    title: 'The Merchant’s Laurel',
    hint: 'Reach Italian 3/3 with Marco, then take his Petrarch packet.',
  },
  { id: 'stolen', title: 'The rival’s unfinished play', hint: 'Try a locked box at the Magpie. The lodgers change when you escape.' },
  { id: dream.id, title: dream.title, hint: 'Fall asleep with at least 50 intoxication.' },
  {
    id: lostPlay.id,
    title: lostPlay.title,
    hint: 'Befriend Richard Burbage and speak with him a third time.',
  },
  {
    id: dispatch.id,
    title: dispatch.title,
    hint: 'Overhear the whisper at St Helen’s pump and reach French 3/3 with Colette.',
  },
]

// The caller supplies Will’s intoxication before rest, including involuntary sleep.
// The two clues to the dispatch can be gathered in either order.
export function discoverSpecials(s, occasion) {
  const earned = []
  const has = (id) => s.book.some((entry) => entry.id === id)
  if (occasion === 'sleep' && s.intoxication >= 50) earned.push(dream)
  if (occasion === 'visit' && s.friends.includes('burbage') && s.visits.burbage?.talks >= 3)
    earned.push(lostPlay)
  if ((occasion === 'find' || occasion === 'visit') && s.visits.colette?.skill >= 3 && has('whisper'))
    earned.push(dispatch)
  return earned
    .filter((entry) => !has(entry.id))
    .map((entry) => ({
      ...structuredClone(entry),
      kind: 'packet',
      rarity: 'special',
    }))
}
