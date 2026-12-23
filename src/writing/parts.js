import { tier } from './inspirations.js'

// What an idea can be in a scene. A person becomes one of the two parts, a
// thing becomes what they talk about, and words become a line. The cue is what
// the other says first, so that a quotation arrives as an answer.

const clean = (s) => String(s || '').trim()
export const bare = (s) => clean(s).replace(/^[“"]+|[”"]+$/g, '')
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// Shakespeare's lines, by what the thing was likened to. The part it gives
// (or -), who speaks the quotation (s: that part, o: the other, -: either),
// and the cue.
const cues = table(`
a lover | Lover | s | Must you start at every touch?
a schoolboy | Schoolboy | o | I am going to school. I am only going slowly.
a king with daughters | King | o | Why has a snail a house?
what a king envies | - | - | What could a shepherd have that a king has not?
a merchant past saving | Merchant | s | Why should they take you, and not another?
a gentle king | King | s | They have asked only for your crown.
a king who cannot save a friend | King | s | You could have spoken for him.
a good duke arrested | Duke | o | They came for me at breakfast.
a drunken tinker | Tinker | o | I was never drunk in my life. I am lying down.
a serving-man’s seven sins | Serving-man | s | What sort of servant were you?
a tyrant at bay | Tyrant | s | The house is surrounded. Why do you not run?
a dog at a sad parting | - | - | Did nobody weep when you left home?
a beadle | Beadle | o | Stand aside. I am the law here.
a man with a crown in reach | Lord | o | I would do it. I dare not. I would, though.
a hatred without a reason | - | - | What harm did he ever do you?
a falling lord’s servant | Servant | o | My master is falling. Should I hold on?
a bride waiting for dark | Bride | s | It is hardly past noon.
a king who has lost the field | King | s | What would you give to be out of this?
a carrier before daybreak | Carrier | s | And how do you find the inn?
a son at a deathbed | Son | s | Is that your father singing?
an island | - | - | How big is the world, and how big are we?
the citizens of Rome | - | - | We will stand by you. All of us.
a trumpet before a ghost | - | - | Why did it stop? It was about to speak.
a fool’s wedding | Fool | s | Why would a man like you marry?
a thief who loves his trade | Thief | s | And what is it that you do?
a wife with a plan | Wife | s | There is a guest at the gate. And that bird again.
a steward who thinks he is loved | Steward | s | It was a joke. The letter was a joke.
a mourner | - | - | Who will bring flowers in winter?
a painted lady’s hair | Lady | o | You were looking at my hair.
a crooked duke | - | - | I told the Duke how well he looked.
a suitor | Suitor | o | I chose the gold. It seemed the thing to do.
a condemned man’s sister, comforting him | Sister | s | I am afraid. It is only a small death, you say?
a bell before a murder | - | - | What was that? Did you hear something?
bad luck | - | - | We have lost everything. How can you smile?
a maid with a quick tongue | Maid | s | They told me you were waspish.
a general’s small son | - | - | Is he like his father, the boy?
an old counsellor behind a curtain | - | - | Something moved, behind the hanging.
a kingdom at war | - | - | How do you govern so many, without a quarrel?
bad news coming | - | - | How did they take the news, in the street?
a rumour of invasion | - | - | Was he frightened, the man who told you?
a man who would sell anything | Apothecary | o | I sell everything. Look round you.
a man looking for his lost brother | Stranger | s | Why do you look at everyone so?
what a king never noticed | King | s | Who is out there, in this weather?
a saint’s day, years after | - | - | And when they are old, what will they have to show for it?
a wise fool with a lantern | Constable | s | There goes the thief. What do we do?
a prince’s first sight of a skull | Prince | s | Whose was this?
a rich man going to war | - | - | What have they brought with them to the war?
the gods | - | - | What have we done, to be used like this?
a girl dressed as a boy, who cannot say whom she loves | Page | s | And what became of her, this sister of yours?
a king in a cell | King | s | What do you do here all day?
a storm at sea | Merchant | s | Are you never afraid for your ships?
a rebel’s first thought | Rebel | s | And when we have the kingdom, what then?
a pedlar’s best lie | Pedlar | s | Have you anything true?
honourable murderers | - | - | We are going to kill a man. What else would you call it?
a slow courtship | Suitor | o | I have waited a year for her. How much longer?
rich men | - | - | How do the fishes live in the sea?
a villain with a smile | - | - | But he smiled. He knew his Scripture.
all of us | - | - | What o’clock is it?
a girl who has lost her wits | Girl | s | What have you there, child?
a great man’s grief for his wife | Widower | o | My wife is dead. Look at my eyes.
a bad friend, by a porter who knows him | Porter | s | And what does drink do for love?
a good deed | - | - | It is one small light. What use is it?
a player’s hour | - | - | It is late. The light is going.
a lover’s oath | Lover | o | I swear to you, by that moon.
a camel | - | - | What are you looking at?
a general who has lost | General | s | What do you see up there?
a play when the house has gone home | - | - | And when it is over, what is left?
a man past his best, to someone young | Old Man | s | How old are you, truly?
a pardon | - | - | Can mercy be compelled?
a fool’s last song | Fool | s | Everyone has gone in. What will you do?
a chance in war | - | - | Why tonight? Why not wait?
a queen of Egypt | - | - | How did she come to him?
a king’s idea of a holiday | King | s | And if you were not king?
the Romans, waiting for a master | - | - | Why should he wish to be a tyrant?
a small boy with a dirty face | - | - | Look at the child’s nose.
a prince who was promised the crown | Prince | s | You have the King’s own word that you shall have it.
a law that nobody enforces | Magistrate | s | That law has slept for years. Let it sleep.
a man who hopes to be thought wise | - | - | He never speaks. He must be very wise.
better company than a Welsh wizard | - | - | You might be civil to him. He is your host.
a play when it is over | - | - | Will it not last, all this?
an abbey after King Harry | - | - | What is that place, with no roof?
the world, to a prince in black | Prince | s | How does the world look to you today?
a shepherdess giving flowers | Shepherdess | s | And this yellow one?
a rogue’s holiday | Rogue | s | You seem very happy, for a man with nothing.
a fat lover, escaping | - | - | He cannot go out by the door. Where can we put him?
a poet’s airy nothing | - | - | Where do they come from, the people in plays?
a sentence, to a good wit | Fool | s | I said no such thing. You have turned my words.
a player and his trade | Player | s | Why can you not leave it at the playhouse door?
Fortune’s wheel, at the bottom | - | - | Can it get any worse?
a letter that was never delivered | Messenger | s | Why was it never delivered?
a servant with two masters | Servant | s | Back to your master with you. Go!
a thought at midnight | - | - | Then sleep. What harm can come of it?
one man in seven ages | Player | s | Which part is yours?
a king who cannot sleep | King | s | You have a feather bed, and you lie awake.
Give them less than a week | - | - | And how does it end for the two of them?
Give him a wife | Wife | s | You know me. I am not a cruel man.
Do not let him get it back | King | s | Your daughter has locked the door.
Write both speeches | - | - | They will not listen to you.
Give it to weavers and joiners to act | - | - | And what will you play before the Duke?
Let her teach him how to love | Lover | o | Then I shall die of love.
Let him do the talking | - | - | Both of them are in love with the wrong one now.
Make him a prince with something to do | Prince | s | Is there nothing that would please you?
Keep it for another old man’s story | Blind Man | s | You cannot see your way.
Give one of them a grudge | Witch | s | And her husband’s ship?
Put it in a fat man’s mouth | Fat Knight | s | He is young. He will grow out of it.
Remember one word of it | - | - | He wrote “beautified.” What is wrong with “beautified”?
One line, with his own words in it | - | - | Can it happen so quickly?
Strand an old lord there | Old Lord | s | And how would you govern this island?
a first child | Poet | s | It is your first book. Are you not proud?
`)

// Overheard talk: the cue for the best line in it, and for the next best.
const heard = table(`
tanner | Which of us will keep longest in the ground? | How long before a man is earth?
lion | Can your cousin roar, at least? | Your cousin the lion will frighten the ladies.
earthquake | How did you wean the child? | How old is your girl now?
forfeit | And the man who lent it to you, what interest did he ask? | You signed his paper? Without reading it?
watch | What if the thief runs? | And if we should meet with a thief?
sorrow | Your debtor is very fat, for a man with troubles. | They say that your debtor is wasted with grief.
twins | And why did the other brother weep? | And why did the other brother weep?
slippers | And what does your uncle want now? | And what was your uncle, in his time?
sleep | What keeps you awake? | Whose voice was it, that told you not to sleep?
washing | So she washes her hands at night. What of it? | Is she awake, when she walks?
napkin | Why did you tell her husband at all? | What napkin was this?
ratsbane | You should be ashamed to ask me. Were you speaking to my conscience? | I want it for the rats.
legs | And the leg you lost for the King? | If the King’s cause is bad, whose sin is it?
daughters | He shared it all out among his daughters. What did the youngest say? | Where will the old man live, now he has given it all away?
cock | What did the ghost say? | But your father is dead.
crowns | What does a king’s crown fetch, second-hand? | What became of the players’ cart?
reckoning | They say that Marlowe died over the bill. | Over the bill, was it, at Deptford?
window | What did he say, when you put your head out of the window? | But it was raining, when he called you the sun.
hose | And who was hurt by it, a girl in her brother’s clothes? | And nobody knew that she was a girl?
dream | Whose head was it, in your dream? | What did I do, in this dream of yours?
strangers | Why do you not go back where you came from? | There are verses about you, on the church wall.
midnight | We were young once, I suppose. | And that Jane? She must be old now.
dial | What does that gentleman carry a watch for? | Did that gentleman tell you the time?
honour | They gave the soldier honour, for his leg. | What did they give the soldier, for his leg?
lawyers | They say the lawyers have all left the town. | Has anybody been robbed, since the lawyers went?
pepper | What became of the ship? | Where did you get this pepper?
worms | Do young men never die of love? | What was it, then, that they died of?
glass | What do the maids tell the Queen she looks like? | Has the Queen no looking-glass?
suit | Could the Queen have hurt you? | Did the Queen refuse you?
ralegh | What did Ralegh get, for marrying without leave? | Ralegh has married one of her own maids?
chimney | Did the priest keep quiet, while they searched? | And nobody heard the priest, in the chimney?
changeling | What would the fairies want with a child? | Do they quarrel, the king of the fairies and his queen?
roarers | Did you tell the boatman who you were? | And did you pull, my lord?
bed | The dead man left his wife the best bed, surely? | What had the wife done, to be left the second-best bed?
grub | If you were called something else, I should like you the same. | There is nothing in a name.
wager | What did the bridegroom ask about her, before he married her? | Did they tell the bridegroom about her temper?
horse | He gave a farm for that horse. Why? | And the man who bought your horse, did he get away?
letter | How often did the steward read that letter? | And the steward smiled? He never smiles.
pies | I thought I knew these pies. | They buried her husband only a month ago.
crow | Which of those players is the upstart? | That player does not look like a crow.
door | What did the boy do, when they unbarred the door? | They have unbarred the door. Only the boy came out.
bear | And when the bear came after you, what then? | Did you run, when the bear got out?
breath | The poet says that her breath is perfume. | The poet says that her hair is gold wire.
drawers | What did the rich man’s son learn, drinking with the tapsters? | What does a rich man’s son do in a cellar?
loaf | There is a law about the price of bread. | A loaf is a penny. It was always a penny.
effigy | The carver has given the poor lady wrinkles. | How long has the lady been dead?
whisper | Did the bridegroom get away? | What did the bride do with the silver?
ships | What have you lost? | Both of them?
seal | What if he asks to see the ashes of that letter? | You were paid to burn that letter.
across | Did you tell them that you lay with my lord? | He will repeat what you told him.
place | It is the same answer, surely. | Did the Queen say that he might have the place?
audience | What shall I tell my friend, who wants the place? | The man is young, for so great a place.
`)

// Who the person is, when the comparison does not simply name them.
const parts = Object.fromEntries(
  table(`
a bishop at dinner | Bishop
an unmarried aunt | Aunt
a new clerk | Clerk
a jealous husband | Husband
a deaf husband | Husband
a great lord | Lord
a player king | Player
a buyer at a stall | Buyer
a curate in love | Curate
a second son | Younger Son
a player who has lost his line | Player
a bass singer | Singer
a country heir | Heir
an old man | Old Man
an old abbot | Abbot
a girl with two suitors | Girl
a maidservant | Maid
a rich man | Rich Man
a rich uncle | Uncle
a copying clerk | Clerk
a suitor at court | Suitor
a maid of honour | Lady
a king in exile | King
a widow | Widow
`),
)
const people = new Set(
  'debtor schoolboy alderman tenant soldier judge poet landlady preacher bridegroom landlord scholar suitor clerk playgoer wife guest bishop bride author usher ambassador bailiff mother-in-law creditor housewife sexton moneylender prompter gambler playwright carrier miser heir theologian patron gentleman doctor gardener innkeeper physician schoolmaster apprentice father surgeon barber diplomat fiddler player churchwarden courtier witness spy'.split(
    ' ',
  ),
)
// Things that are looked at, so the cue asks what somebody sees.
const seen = new Set(
  'a weasel|a whale|a map|fresh snow|a snail|a candle at noon|a painting|a statue|a bird in a shop|an old coat|a wolf|a scarecrow|a black doublet|a relic|a green gown|a coffin|a head of hair|the Fleet river|a great house|a church|a daughter|a baby|a tree|an alehouse|your father'.split('|'),
)

// A few comparisons lean on the thing Will was looking at ("he also begins
// with the linen"). On a stage nobody can see the kite, so they are said in
// another way.
const said = Object.fromEntries(
  table(`
A bishop at dinner. The same jaw, and the same calm. | A bishop at dinner. The jaw of a sheep, and the calm of one.
An alderman in procession. He also leaves the road shining. | An alderman in procession. Like a snail, he leaves the road shining.
A debtor who hears a foot on the stair. He carries his house with him too. | A debtor who hears a foot on the stair. He carries his house with him.
A bailiff. He also begins with the linen. | A bailiff. He begins with the linen.
A miser. That is where he keeps it. | A miser. There is a jewel in him somewhere, and nobody will ever see it.
A sexton. He is paid by the leaf. | A sexton. He covers everybody up in the end.
You, most evenings. | A playwright. Most evenings, a rat in a garret.
A bill in Parliament. | A bill in Parliament. It makes a great noise, and then it hits the wall.
A sermon in August. | A sermon in August. It drones, and it cannot find the window.
The last hour of lessons. | A schoolboy, in the last hour of lessons.
A mercer with a customer who has come in out of the rain. | A mercer, with a customer who has only come in out of the rain.
A courtier’s promise. The lid fits beautifully. | A courtier’s promise. An empty box, and the lid fits beautifully.
A promise made in Paul’s Walk. | A promise made in Paul’s Walk. It leaks all the way home.
A doctor. He also bows, and leaves the room, and is paid. | A doctor. He bows, and leaves the room, and is paid.
The snail again. Everything he owns is on his back. | A snail. Everything he owns is on his back.
A physician. He also puts it in a jar. | A physician. Whatever he catches, he puts in a jar.
A schoolmaster and the verb to love. | A schoolmaster, with the verb to love. He pulls the wings off it.
A barber. He also asks after your family. | A barber. He asks after your family, with the knife in his hand.
A diplomat. The apron is better cut. | A diplomat. A butcher, in a better apron.
A history of England. It also has woodcuts. | A history of England. It has woodcuts, so it must be true.
A feast. He has come in with the cheese. | A feast. He will come in with the cheese, as the tide does.
Your father at his bench in Henley Street. He never could leave a seam alone. | My father, at his bench. He never could leave a seam alone.
Your own head, in another ten years. | My own head, in another ten years.
Your grandfather, trying for a name. | My grandfather, trying for a name.
A present. Nobody will say from whom. | A present. Nobody will say who sent it.
`),
)
const matterOf = { 'your father': 'my father', 'a head of hair': 'my hair', 'a quarrel next door': 'the quarrel next door' }

function table(text) {
  return new Map(
    text
      .trim()
      .split('\n')
      .map((row) => row.split(' | ').map((x) => x.trim()))
      .map(([key, ...rest]) => [key, rest.length > 1 ? rest : rest[0]]),
  )
}

const short = (s) => {
  const all = clean(s)
  if (all.length <= 190) return all
  const parts = all.match(/[^.!?]+[.!?]+[”’]?\s*/g) || [all]
  let out = ''
  for (const p of parts) {
    if (out && (out + p).length > 190) break
    out += p
  }
  return out.trim()
}

// The words of Shakespeare's that belong to an idea, if it has any.
export const quotation = (e) =>
  !e || tier(e) !== 'special' ? '' : e.quote ? bare(e.quote) : /^“/.test(clean(e.text)) ? bare(e.text) : ''
const letters = (s) => clean(s).toLowerCase().replace(/[^\p{L}]+/gu, '')
// Whether a line is still exactly Shakespeare's. Worked out, never saved, so
// it can't be left behind on a line that has been rewritten.
export const isShakespeare = (line, e) => {
  const q = letters(quotation(e))
  return q.length > 0 && letters(line?.text) === q
}

export const likeness = (e) => {
  const title = clean(e?.title)
  const at = title.indexOf(': ')
  return at < 0 ? '' : title.slice(at + 2).trim()
}

// kind: person (says who one of the two is), thing (says what they talk of),
// line (words, with a cue), saying (what everyone says), song or move.
export function partOf(e) {
  const rank = tier(e)
  const label = likeness(e)
  const text = short(bare(e.text))
  const base = { id: e.id, rank, title: clean(e.title) }
  if (e.kind === 'voice') {
    const talk = [...heard].find(([key]) => e.id === 'talk-' + key || e.id === key)
    if (rank === 'ordinary') return { ...base, kind: 'saying', text }
    const cue = talk ? talk[1][rank === 'special' ? 0 : 1] : 'What did they say to you?'
    return { ...base, kind: 'line', by: '-', cue, text, also: rank === 'special' && e.quote ? bare(e.quote) : '' }
  }
  if (e.kind === 'tune') return { ...base, kind: 'song', tune: e.id.replace(/^tune-/, '') }
  const quoted = quotation(e)
  if (quoted) {
    const [part, by, cue] = cues.get(label) || ['-', '-', 'What was it he said?']
    return { ...base, kind: 'line', part: part === '-' ? '' : part, by, cue, text: quoted, own: true }
  }
  if (e.kind === 'packet' || e.packet)
    return { ...base, kind: 'line', by: '-', cue: 'And what is your news?', text: short(bare(e.packet?.dialogue || e.text)) }
  if (label) {
    const name = label.replace(/^(an?|the)\s+/, '')
    const part = parts[label] || (people.has(name) ? capital(name) : '')
    const words = said[text] || text
    if (part) return { ...base, kind: 'person', part: /^A mercer/.test(words) ? 'Mercer' : part, text: words }
    if (/^\p{Lu}/u.test(label) && label !== 'Scotland')
      return {
        ...base,
        kind: 'line',
        by: '-',
        cue: /pamphlet|Euphues|Essays|Tamburlaine/.test(e.title)
          ? 'What is to be done with a book like this?'
          : 'If this were a play, what would you do with us?',
        text: words,
      }
    const matter = matterOf[label] || label
    return {
      ...base,
      kind: 'thing',
      matter,
      cue: seen.has(label)
        ? ['What do you see?', 'What does it look like, to you?']
        : [`And what ${/^ghosts$/.test(matter) ? 'are' : 'is'} ${matter}, when all is said?`, `What do you know about ${matter}?`],
      text: words,
    }
  }
  if ((e.tags || []).includes('book')) return { ...base, kind: 'line', by: '-', cue: 'What is that you are reading?', text }
  if (rank === 'ordinary' && /^(first-|look-)/.test(e.id)) return { ...base, kind: 'saying', text }
  if (e.kind === 'gesture') {
    const move = /double/i.test(e.title) ? 'double' : /shrug/i.test(e.title) ? 'shrug' : /bow/i.test(e.title) ? 'bow' : /stumbl|trip|fall/i.test(e.title) ? 'stumble' : 'silent'
    return { ...base, kind: 'move', gesture: move, text }
  }
  const cue = {
    person: 'And who is that, at the corner?',
    text: 'What does it say?',
    place: 'What sort of a place is it?',
    note: 'What are you thinking of?',
  }[e.kind]
  return { ...base, kind: 'line', by: '-', cue: cue || 'What did you see?', text }
}

export const cueLabels = () => [...cues.keys()]
export const talkIds = () => [...heard.keys()]
