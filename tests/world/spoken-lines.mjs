// The list of spoken lines (scripts/audio/lines.mjs): every entry is well
// formed, each place in the game that speaks is in it, nothing that already
// has a recording is missed, and no new way of speaking goes unread.
import assert from 'node:assert/strict'
import { gather } from '../../scripts/audio/lines.mjs'
import { calls } from '../../src/audio/calls.js'

const { lines, templates, unread } = gather()

const values = {
  sex: ['m', 'f', 'any'],
  age: ['child', 'young', 'grown', 'old'],
  rank: ['poor', 'artisan', 'citizen', 'gentle', 'court'],
  lang: ['en', 'it', 'fr', 'es', 'la', 'nl'],
  how: ['cry', 'street', 'panel', 'whisper', 'reply'],
  place: ['city', 'bank', 'helen', 'crosby', 'windsor', 'country', 'any'],
}
const keys = new Set()
for (const q of lines) {
  const at = q.source + ': ' + q.text
  assert(typeof q.text === 'string' && q.text === q.text.trim() && q.text, at)
  assert(!/[<>{}]|&[a-z]+;|undefined|\[object/.test(q.text), 'markup or a gap in ' + at)
  assert(q.who === null || (typeof q.who === 'string' && q.who), at)
  for (const [key, allowed] of Object.entries(values)) assert(allowed.includes(q[key]), key + ' of ' + at)
  assert(typeof q.pool === 'boolean' && q.source, at)
  const key = q.text + '\n' + q.who
  assert(!keys.has(key), 'twice: ' + at)
  keys.add(key)
}

// One line from each source.
const known = {
  'cheap/clock.js voice': 'Good morrow, Davy!',
  'cheap/hill.js hillCalls': 'Oars! Oars! Who goes over?',
  'cheap/hill.js hillChat': 'A penny, master, and you need not walk round by the Bridge.',
  'cheap/hill.js hillPairs': 'Ay, if I may rest at the top.',
  'cheap/story.js pair': 'God save his stockings!',
  'cheap/story.js seek': 'An ochre hat. Look for the red purse. Whistle for Patch if you lose the trail.',
  'cheap/story.js speak': 'His cloak bought bread, his crown bought ale…',
  'cheap/street.js buttons': 'Give it back. Why did you change the colour?',
  'cheap/street.js speak': 'A king in his shirt! I must go tell Joyce.',
  'cheap/tales.js answer': 'Soft, sir! I have ribs beneath this coat.',
  'cheap/tales.js calls': 'Buy the song and carry home the tune!',
  'cheap/tales.js chat': 'He means me.',
  'cheap/tales.js pairs': 'The new poem is come from Field’s.',
  'cheap/tales.js relay': 'Fetch a cloak! The king hath pawned his kingdom!',
  'game/trouble.js converse': 'The watchman asks for you. Step in here a while.',
  'game/trouble.js held': 'That will mend it. Do it again, and you go to the cage.',
  'game/trouble.js speak': 'Keep your hands to yourself.',
  'helens/home.js voices': 'My sister hath a chamber to let too, sir. It is dark, but it is cheap.',
  'houses/commissions.js buttons': 'Where shall I go?',
  'houses/commissions.js passwords': 'I heard it strike at six.',
  'houses/commissions.js speak': 'That is the right answer. Give my name at the stair.',
  'houses/court.js clue': 'Give us leave.',
  'houses/court.js say': 'Stand back.',
  'houses/day.js audience': 'Carry him my sorrow for his brother. For the place, you must come again.',
  'houses/errands.js buttons': 'Where does the perfumer hide?',
  'houses/errands.js finish': 'Go in, then. Tell Mr Hales to seal his own letters.',
  'houses/errands.js speak': 'Go about with it by the Close. And if you burn my stair, I shall know who did it.',
  'houses/household.js clue': 'Are you writing a book in there?',
  'houses/household.js say': 'Only the chamberers may come in.',
  'houses/household.js words': 'So I did. I lay across his door.',
  'houses/observe.js display': 'You saw my moon? Then you saw no name. Let us keep it so. If you have business in the gallery, watch the man at the chimney. He turns his back to warm his hands.',
  'houses/roll.js authored': 'I found it in the Presence Chamber, sir. No man should come there in his spurs.',
  'houses/roll.js visitors': 'I made two of these gowns, sir. I can tell my own stitches.',
  'london/folk/rules.js say': 'Thank you, sir. You are kind.',
  'places/bankside-folk.js borough': 'They are all sold, sir. Every man buys onions now against the sickness.',
  'places/bankside-folk.js calls': 'Westward ho!',
  'places/bankside-folk.js pairs': 'Not for nothing.',
  'places/bankside-folk.js voice': 'God give you good day, Will.',
  'places/bankside.js words': 'Know you a fellow called Will?',
  'places/commons.js cries': 'Ripe apples!',
  'places/commons.js meet': 'Ay, if the cart hold.',
  'places/commons.js street.bump': 'Cry you mercy, sir.',
  'places/commons.js street.cries': 'Come near, come near, and see.',
  'places/commons.js street.gossip': 'Look to your purse, then.',
  'places/commons.js street.known': 'Go by, sir, go by. Not so near.',
  'places/commons.js street.meet': 'Ay, and the Court’s money with it.',
  'places/commons.js street.shout': 'Thief! He hath her purse!',
  'places/commons.js street.talk': 'There is a great press of people here to-day, sir.',
  'places/commons.js talk': 'The lord’s, sir. He hath hedged it about, and put in his sheep.',
  'places/commons.js voice': 'Good morrow, George.',
  'places/place.js talk': 'God be with you.',
  'play/aside.js exchanges': 'Then do not spend it all in one night.',
  'play/heist.js': '…and a shilling for holding my tongue.',
  'play/props.js speak': 'A runaway cask!',
  'suit/men.js says': 'Give me my part as soon as it is written. I am slow to learn, but I do not forget.',
  'suit/players.js says': 'Will! How do you like the hat?',
  'suit/writers.js says': 'Have a care where you stand. There is mortar there.',
  'town/drops.js say': 'My ballads! Catch them!',
  'town/journeys.js rounds': 'What, here again, Will? The silk is for Cheap. Pray God it keep dry over the Bridge.',
  'town/population.js dripping': 'Is the Bridge down, that you must swim?',
  'town/search.js speak': 'There he is! Stop him!',
  'west/sheet.js speak': 'Plum is better, sir. I can taste a plum. I never tasted purple.',
  'west/two-cups.js buttons': 'What had you for it?',
  'west/two-cups.js show': 'Here, give me the cup. I shall fetch a little sugar and rosewater from the bar. There lies my cloak till I come again.',
  'west/two-cups.js talk': 'On the south side of Paul’s, by the Chain. Take the arch beyond the bar. They keep the little room for gentlemen.',
  'writing/life/characters.js date': 'At dusk, then. Leave your fine speeches at home.',
  'writing/life/characters.js exchanges': 'The gentleman would have a new coat?',
  'writing/life/characters.js people': 'Ay, there was one lad that knew his trick.',
  'writing/life/world-roster.js visitorChat': 'Avete visto una lettera?',
  'writing/life/world-roster.js visitorPairs': 'Le navi, Matteo!',
}
for (const [from, text] of Object.entries(known))
  assert(lines.some((q) => q.text === text), 'missing from ' + from + ': ' + text)

const texts = new Set(lines.map((q) => q.text))
for (const text of Object.keys(calls)) assert(text.startsWith('@') || texts.has(text), 'recorded but not found: ' + text)
for (const t of templates) assert(t.text.includes('{') && (t.count === null || t.count <= 60), t.text)

// Speech calls handed a line from somewhere else. Each of these is gathered
// from its table. A new one here means lines.mjs may be missing some words:
// add the table there, then add the call here.
const handed = {
  'cheap/clock.js voice': [
    '{answer[s.humour]}',
  ],
  'cheap/story.js pair': [
    '{relay[min(3, s.memory.news - 1)]}',
    '{text}',
  ],
  'cheap/street.js speak': [
    '{comeback}',
    '{line}',
    '{world.mediate(choice)}',
    '{world.seek()}',
  ],
  'game/trouble.js converse': [
    '{line}',
  ],
  'game/trouble.js held': [
    '{line}',
  ],
  'game/trouble.js speak': [
    '{book.known.favour[2]}',
    '{book.shout.thief[0]}',
  ],
  'houses/commissions.js speak': [
    '{line}',
    '{target.reply}',
    '{who.line}',
  ],
  'london/folk/rules.js say': [
    '{a.line}',
    '{book.known.wrong}',
    '{book.shout.away}',
    '{book.shout.ball}',
    '{book.shout.caught}',
    '{book.shout.chase}',
    '{book.shout.drive}',
    '{book.shout.drop}',
    '{book.shout.grab}',
    '{book.shout.help}',
    '{book.shout.laugh}',
    '{book.shout.stallThief}',
    '{book.shout.thief}',
    '{book.shout.yield}',
  ],
  'london/townsfolk.js speak': [
    '{book.country.passer}',
    '{book.country[m.talk]}',
    '{book.known.favour}',
    '{book.known.player}',
    '{book.known.wrong}',
    '{book.shout.ask}',
    '{book.shout.fast}',
    '{book.shout.haggle}',
    '{book.shout.pitch}',
    '{book.shout.range}',
    '{book.shout.shoot}',
    '{book.shout.shut}',
    '{book.shout.sold}',
    '{book.shout.stall}',
    '{book.talk.passer}',
    '{book.talk[m.talk]}',
    '{line}',
  ],
  'town/journeys.js rounds': [
    '{line}',
    '{s.journey.lines[s.stage]}',
  ],
  'town/population.js dripping': [
    '{(a.own?.voice?.stir ?? voice.stir)?.[a.job]}',
    '{(s.own?.voice?.bump ?? voice.bump)?.(s, moving)}',
    '{(s.own?.voice?.known ?? voice.known)?.(s)}',
    '{(s.own?.voice?.met ?? voice.met)?.(s, friend, period)}',
    '{c.line}',
    '{calls[a.name]}',
  ],
  'town/search.js speak': [
    '{line}',
  ],
}
const expected = Object.entries(handed).flatMap(([at, list]) => list.map((c) => at.trim() + ' ' + c))
assert.deepEqual(unread, expected.sort())

console.log('spoken lines:', lines.length, 'entries,', templates.length, 'templates')
