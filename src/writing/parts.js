import { tier } from './inspirations.js'

// What an idea can be in a scene. A person becomes one of the two parts, a
// thing becomes what they talk about, and words become a line. The cue is what
// the other says first, so that a quotation arrives as an answer.

const clean = (s) => String(s || '').trim()
export const bare = (s) => clean(s).replace(/^[“"]+|[”"]+$/g, '')
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// The lines quoted, by what the thing was likened to (the first answer of each
// look in src/ideas/looks.js, word for word). The part it gives (or -), who
// speaks the quotation (s: that part, o: the other, -: either), and the cue.
// An answer that has been reworded keeps its old name after an =, and one that
// is no longer given keeps its row, because a kept Notebook still has them.
const cues = table(`
a lover, who is easily hurt = a lover | Lover | s | Must you start at every touch?
a schoolboy | Schoolboy | o | I am going to school. I am only going slowly.
a king with daughters | King | o | Why has a snail a house?
a quiet life, which a king might envy = what a king envies | - | - | What could a shepherd have that a king has not?
a sick man who has given up hope = a merchant past saving | Merchant | s | Why should they take you, and not another?
a gentle king, robbed and then killed = a gentle king | King | s | They have asked only for your crown.
a king who could not save his friend = a king who cannot save a friend | King | s | You could have spoken for him.
a good man led to his death = a good duke arrested | Duke | o | They came for me at breakfast.
a drunken man asleep in the street = a drunken tinker | Tinker | o | I was never drunk in my life. I am lying down.
a man who has lived like a beast = a serving-man’s seven sins | Serving-man | s | What sort of servant were you?
a tyrant with nowhere left to run = a tyrant at bay | Tyrant | s | The house is surrounded. Why do you not run?
a dog who will not weep at a parting = a dog at a sad parting | - | - | Did nobody weep when you left home?
a beadle, or any man in office = a beadle | Beadle | o | Stand aside. I am the law here.
a man with a crown in reach | Lord | o | I would do it. I dare not. I would, though.
a hatred without a reason | - | - | What harm did he ever do you?
a great lord who is about to fall = a falling lord’s servant | Servant | o | My master is falling. Should I hold on?
a bride who longs for the night = a bride waiting for dark | Bride | s | It is hardly past noon.
a king who has lost the field | King | s | What would you give to be out of this?
a carrier complaining about his inn = a carrier before daybreak | Carrier | s | And how do you find the inn?
a son at his father’s deathbed = a son at a deathbed | Son | s | Is that your father singing?
Britain, alone in the sea = an island | - | - | How big is the world, and how big are we?
men who are brave only in a crowd = the citizens of Rome | - | - | We will stand by you. All of us.
a trumpet before a ghost | - | - | Why did it stop? It was about to speak.
a man who wants to be married = a fool’s wedding | Fool | s | Why would a man like you marry?
a thief who steals linen = a thief who loves his trade | Thief | s | And what is it that you do?
a wife with a plan | Wife | s | There is a guest at the gate. And that bird again.
a man fooled by a false love letter = a steward who thinks he is loved | Steward | s | It was a joke. The letter was a joke.
a mourner at a grave = a mourner | - | - | Who will bring flowers in winter?
a woman’s golden hair, in a painting = a painted lady’s hair | Lady | o | You were looking at my hair.
a crook-backed duke who wants the crown = a crooked duke | - | - | I told the Duke how well he looked.
a suitor who chooses badly = a suitor | Suitor | o | I chose the gold. It seemed the thing to do.
a creature that feels death as much as we do = a condemned man’s sister, comforting him | Sister | s | I am afraid. It is only a small death, you say?
a bell that rings for the night = a bell before a murder | - | - | What was that? Did you hear something?
bad luck | - | - | We have lost everything. How can you smile?
a woman with a sharp tongue = a maid with a quick tongue | Maid | s | They told me you were waspish.
a small boy playing with a butterfly = a general’s small son | - | - | Is he like his father, the boy?
an old counsellor behind a curtain | - | - | Something moved, behind the hanging.
a well-ordered kingdom = a kingdom at war | - | - | How do you govern so many, without a quarrel?
a man who hears news of war = bad news coming | - | - | How did they take the news, in the street?
a man frightened by a rumour of war = a rumour of invasion | - | - | Was he frightened, the man who told you?
a man poor enough to sell poison = a man who would sell anything | Apothecary | o | I sell everything. Look round you.
a man looking for his lost brother | Stranger | s | Why do you look at everyone so?
what a king never noticed | King | s | Who is out there, in this weather?
a saint’s day, years after | - | - | And when they are old, what will they have to show for it?
a foolish constable in a comedy = a wise fool with a lantern | Constable | s | There goes the thief. What do we do?
a prince’s first sight of a skull | Prince | s | Whose was this?
a rich man going to war | - | - | What have they brought with them to the war?
the gods | - | - | What have we done, to be used like this?
a girl who hides her love = a girl dressed as a boy, who cannot say whom she loves | Page | s | And what became of her, this sister of yours?
a king in a prison cell = a king in a cell | King | s | What do you do here all day?
a storm that could sink his ship = a storm at sea | Merchant | s | Are you never afraid for your ships?
a rebel’s first thought | Rebel | s | And when we have the kingdom, what then?
a pedlar who lies to sell his songs = a pedlar’s best lie | Pedlar | s | Have you anything true?
men who call a murder a sacrifice = honourable murderers | - | - | We are going to kill a man. What else would you call it?
a courtship that takes time = a slow courtship | Suitor | o | I have waited a year for her. How much longer?
rich men, who swallow up the poor = rich men | - | - | How do the fishes live in the sea?
a villain with a pleasant face = a villain with a smile | - | - | But he smiled. He knew his Scripture.
people, who ripen and then grow old = all of us | - | - | What o’clock is it?
a girl who has lost her wits | Girl | s | What have you there, child?
a man who is not sorry that his wife is dead = a great man’s grief for his wife | Widower | o | My wife is dead. Look at my eyes.
a bad friend, by a porter who knows him | Porter | s | And what does drink do for love?
a good deed | - | - | It is one small light. What use is it?
a player’s hour | - | - | It is late. The light is going.
a lover’s oath | Lover | o | I swear to you, by that moon.
a camel | - | - | What are you looking at?
a great man who has lost everything = a general who has lost | General | s | What do you see up there?
a play when the house has gone home | - | - | And when it is over, what is left?
an ageing man, seen by someone young = a man past his best, to someone young | Old Man | s | How old are you, truly?
a pardon | - | - | Can mercy be compelled?
a fool’s last song | Fool | s | Everyone has gone in. What will you do?
a chance in war | - | - | Why tonight? Why not wait?
a queen of Egypt | - | - | How did she come to him?
the quiet day that a king would like to have = a king’s idea of a holiday | King | s | And if you were not king?
people who let a tyrant rule them = the Romans, waiting for a master | - | - | Why should he wish to be a tyrant?
a small boy who is told to wipe his nose = a small boy with a dirty face | - | - | Look at the child’s nose.
a prince still waiting for the crown = a prince who was promised the crown | Prince | s | You have the King’s own word that you shall have it.
a law that nobody enforces | Magistrate | s | That law has slept for years. Let it sleep.
a solemn man who wants to be thought wise = a man who hopes to be thought wise | - | - | He never speaks. He must be very wise.
a man who will not stop talking = better company than a Welsh wizard | - | - | You might be civil to him. He is your host.
a play when it is over | - | - | Will it not last, all this?
an abbey after King Harry | - | - | What is that place, with no roof?
the world, to a prince in black | Prince | s | How does the world look to you today?
a girl who wakes up weeping = a shepherdess giving flowers | Shepherdess | s | And this yellow one?
a rogue’s holiday | Rogue | s | You seem very happy, for a man with nothing.
a fat lover who has to escape = a fat lover, escaping | - | - | He cannot go out by the door. Where can we put him?
a poet’s airy nothing | - | - | Where do they come from, the people in plays?
words, which a clever man can twist = a sentence, to a good wit | Fool | s | I said no such thing. You have turned my words.
a player, who is marked by his trade = a player and his trade | Player | s | Why can you not leave it at the playhouse door?
a man waiting for his luck to turn = Fortune’s wheel, at the bottom | - | - | Can it get any worse?
a letter that was never delivered | Messenger | s | Why was it never delivered?
a servant who is beaten by everyone = a servant with two masters | Servant | s | Back to your master with you. Go!
a thought at midnight | - | - | Then sleep. What harm can come of it?
one man in seven ages | Player | s | Which part is yours?
a king who cannot sleep | King | s | You have a feather bed, and you lie awake.
Give them less than a week | - | - | And how does it end for the two of them?
Give him a wife who pushes him to do it = Give him a wife | Wife | s | You know me. I am not a cruel man.
Do not let him get it back | King | s | Your daughter has locked the door.
Write both of the speeches = Write both speeches | - | - | They will not listen to you.
Give it to weavers and joiners to act | - | - | And what will you play before the Duke?
Let her teach him how to love | Lover | o | Then I shall die of love.
Bring him back, and let him make trouble = Let him do the talking | - | - | Both of them are in love with the wrong one now.
Make him a prince with something he must do = Make him a prince with something to do | Prince | s | Is there nothing that would please you?
Save it for another old man’s story = Keep it for another old man’s story | Blind Man | s | You cannot see your way.
Give one of them a grudge | Witch | s | And her husband’s ship?
Make a fat man talk like it, as a joke = Put it in a fat man’s mouth | Fat Knight | s | He is young. He will grow out of it.
Keep one word of it, to mock later = Remember one word of it | - | - | He wrote “beautified.” What is wrong with “beautified”?
Put a line of his in a play = One line, with his own words in it | - | - | Can it happen so quickly?
Let an old lord on an island wish for it = Strand an old lord there | Old Lord | s | And how would you govern this island?
a first child | Poet | s | It is your first book. Are you not proud?
a jealous man who is trying to be polite | Suitor | o | You are very civil to him. Do you like him?
good talk on a hard journey | - | - | It was a long road. How did you bear it?
a king who has lost his throne | King | s | What do you see in the glass?
a politician who pretends to see | - | - | I cannot see that any wrong was done.
a lover who has shaved off his beard | Lover | o | I have been to the barber. Do you see any change in me?
an insulting present for a king | King | s | They have sent you a barrel of tennis balls.
a toy that a soldier has no time for | Soldier | s | Will you not stay, and kiss me?
a player who is afraid to frighten the ladies | Player | s | How will the ladies know that you are not a real lion?
a war for a crown | - | - | Can we win?
something better than a bad poet | - | - | You should make a ballad of it.
a poor man’s purse | - | - | How much have you left?
a monument that will last | Poet | s | They will put up a marble tomb for him. What can you do?
an easy day for a thief | Thief | s | What will you do when you leave London?
the bed of a man with the plague | - | - | Is there no way to make those sheets clean?
a bed, which is like a grave | - | - | Why are you afraid to go to bed?
a host who is getting a room ready for a guest | Sexton | s | What will he need, now that he is dead?
a love song, in which each flower has a meaning | Girl | s | Why did you give him rosemary?
a prophecy, in which a man sees what he wants to see | - | - | Who believes these prophecies?
a wonder that people swear they saw in the sky | - | - | What did they see in the sky?
a Roman city that has turned into a field | - | - | What was this place, before it was a field?
a man whose boasting is interrupted | - | - | How long would he have gone on, if you had not stopped him?
a scholar who reads all night and never goes out | Scholar | o | I read until two. I shall find the answer in a book.
a man’s life, which is soon over | - | - | It is late. The light is going.
a man who is too angry to feel that he is hurt | - | - | He seems to be a very lively horse.
a woman who keeps asking until she gets her answer | Wife | s | He has said no four times. Why do you ask again?
a storm between a man and his wife | - | - | What does the almanac say of the weather?
a princess who is taken to the Tower and begs for an hour more | - | - | Could they not have waited for her?
a queen in a golden barge | - | - | How did she come to him?
a beggar who behaves like a lord | Player | o | That man bowed to me, and I did not know him.
a player on a stage, with everyone watching | Queen | s | Why must you take such care how you look?
a cheat who looks out for countrymen | - | - | I have a cousin coming up from the country, to go to law.
a good medicine with a bad taste | - | - | A spider has bitten me. What will cure it?
an emperor with nothing to do | - | - | What does an emperor do all day?
a faithful woman whom people call fickle | Lover | s | They say that she is as fickle as the moon.
a bad omen over a house | - | - | What was that on the roof? Did you hear it?
a person whom you should not trust | - | - | She has promised to wait for me.
a shop that sells everything there is | - | - | Where shall I find what I want?
a man who feels his way in the dark | - | - | How can he find his way, if he cannot see?
a wife who is told to stay at home | Wife | o | Why may I not go out?
the trumpet on Judgement Day | - | - | That was only a cock. Why do you look so grave?
a judgement on a rich man who let the poor starve | - | - | What became of the bishop who kept his corn from the poor?
a man who wants a thing and will not work for it | - | - | I wish that I were rich.
a cheat who was never in the war | Soldier | o | Look at this. I had it in the Low Countries.
a hard winter, which everyone can see coming | - | - | What sort of a winter will it be?
an ape, and after that a lion | - | - | What sorts of drunken men are there?
a prison for six weeks | - | - | How long must they stay within?
a poet who does not know how to begin | Poet | s | You have been at that desk since dinner. What have you written?
a king’s favourite, who struts about the Court | - | - | Who is that, in all those pearls?
`)

// Overheard talk: the cue for the best line in it, and for the next best.
const heard = table(`
tanner | Which of us will keep longest in the ground? | How long before a man is earth?
lion | Can your cousin roar, at least? | Your cousin the lion will frighten the ladies.
earthquake | How did you wean the child? | How old is your girl now?
forfeit | And the man who lent it to you, what interest did he ask? | And what interest must you pay him?
watch | What if the thief runs? | And if we should meet with a thief?
sorrow | Your debtor is very fat, for a man with troubles. | Is your debtor’s grief so great?
twins | And why did the other brother weep? | Did you pay the right brother?
slippers | And what does your uncle want now? | And what was your uncle, in his time?
sleep | What keeps you awake? | How long is it since you slept?
washing | So she washes her hands at night. What of it? | Are her eyes open, when she walks?
napkin | What did you see? | You have made me doubt her.
ratsbane | And what does your conscience say to it? | It is against the law to sell you poison.
legs | What does the old soldier say of the wars? | Does the old soldier think that it was a just war?
daughters | He shared it all out among his daughters. What did the youngest say? | Where will the old man live, now he has given it all away?
cock | What did the ghost say? | Why did the ghost go away?
crowns | Did they pawn the kings’ robes too? | What became of the players’ cart?
reckoning | They say that Marlowe died over the bill. | Over the bill, was it, at Deptford?
window | What did he say, when you put your head out of the window? | But it was raining, when he called you the sun.
hose | And who was hurt by it, a girl in her brother’s clothes? | And nobody knew that she was a girl?
dream | What does your dream mean? | What did I do, in this dream of yours?
strangers | Why do you not go back where you came from? | There are verses about you, on the church wall.
midnight | We were young once, I suppose. | And that Jane? She must be old now.
dial | What does that gentleman carry a watch for? | Did that gentleman tell you the time?
honour | They gave the soldier honour, for his leg. | What did they give the soldier, for his leg?
lawyers | They say the lawyers have all left the town. | Has anybody been robbed, since the lawyers went?
pepper | What became of the ship? | Is this pepper stolen?
worms | Do young men never die of love? | What was it, then, that they died of?
glass | What do the maids tell the Queen she looks like? | Has the Queen no looking-glass?
suit | Could the Queen have hurt you? | Did the Queen refuse you?
ralegh | What did Ralegh get, for marrying without leave? | Ralegh has married one of her own maids?
chimney | Did the priest keep quiet, while they searched? | And nobody heard the priest, in the chimney?
changeling | What would the fairies want with a child? | Are they friends again, the king of the fairies and his queen?
roarers | Did you tell the boatman who you were? | And did you pull, my lord?
bed | The dead man left his wife the best bed, surely? | What had the wife done, to be left the second-best bed?
grub | If you were called something else, I should like you the same. | There is nothing in a name.
wager | What did the bridegroom ask about her, before he married her? | Did they tell the bridegroom about her temper?
horse | He gave a farm for that horse. Why? | And the man who bought your horse, did he get away?
letter | What does the steward think of that letter? | And the steward smiled? He never smiles.
pies | I thought I knew these pies. | They buried her husband only a month ago.
crow | Is that the player whom Greene wrote against? | That player does not look like a crow.
door | What did the boy do, when they unbarred the door? | They have unbarred the door. Only the boy came out.
bear | Did the bear follow you? | Did you run, when the bear got out?
breath | The poet says that her breath is perfume. | The poet says that her hair is gold wire.
drawers | What did the rich man’s son learn, drinking with the tapsters? | What does a rich man’s son do in a cellar?
loaf | The baker says that it is the lawful weight. | A loaf is a penny. It was always a penny.
effigy | Is he a bad carver, to give the lady wrinkles? | Did her husband come to see it?
whisper | Did he marry her? | What did the bride do with the silver?
ships | What have you lost? | Both of them?
seal | And what of the seal? | You were paid to burn that letter.
across | Did you tell them that you lay with my lord? | He will repeat what you told him.
place | It is the same answer, surely. | Did the Queen say that he might have the place?
audience | What shall I tell my friend, who wants the place? | The man is young, for so great a place.
cousins | Three of the spirits had the same name? | Did the witches confess?
belly | Would she not say that she was with child? | They hanged the girl with her father and mother.
soap | What had the beggar in his mouth? | How much did you give him?
kyd | Why did Kyd say such things of Marlowe? | Is poor Kyd much hurt?
scraps | In what language does the schoolmaster talk? | Do you understand the schoolmaster?
searcher | What did the man die of? | And what if you say that it was the plague?
stars | He has a twin brother, who never looks at a maid. | Why can he not be true to his wife?
doctor | What sort of man is this Doctor Lopez? | Would the doctor poison the Queen?
lark | Did he hear the lark? | It was day already, surely.
beadle | The beadle of this ward whipped her. | The beadle was at her house himself, on Saturday.
market | I do not love him. May I not wait for another? | Why should I take him?
press | What will the captain do with the lame ones? | Were they good men, the ones who were taken?
crowner | And if she had been a poor man’s daughter? | I thought that she had drowned herself.
mass | Why has the King of France turned Papist? | Our men died for him.
beard | Can he not play a lady still? | What is wrong with your play?
counter | How does he pass the time in prison? | Will his friends not pay his debt?
home | And what do you tell the wives? | What do they ask you, in Stratford?
christening | Why would the parson not christen the boy? | What names does the parson like?
blackhorse | How could he not know his own horse? | Did your master ever find his horse?
walnut | How did the fool judge between the two lawyers? | Is your father’s field still at law?
soles | Why are the soles gone from my shoes? | What is wrong with your shoes?
brownpaper | He gave you forty. What became of the other sixty pounds? | Did he lend you your hundred pounds?
hemlock | The ass was dead, surely? | Why did you begin to flay the ass?
sops | How did she give her husband the poison? | What did Anne Brewen do?
trial | What would this jealous husband have you do? | And will you court his wife, as he asked?
twelvepence | What did his daughters say, when he asked if they loved him? | What did he leave to his youngest daughter?
crabs | Were they ghosts, those lights in the churchyard? | Did you ever see a ghost?
robes | What is become of the players’ robes? | Are Pembroke’s Men still in the country?
trunk | What became of the doctor, who loved your mistress? | Which of her suitors does your mistress like?
begging | What did they give the soldier, for his leg? | Do people give to the old soldier?
dorset | What did Ralegh get, for marrying without leave? | Is Ralegh married?
feather | Did they find the priest? | How was the priest dressed?
benevolence | What does he say in his love letter? | What is benevolence?
oldcloak | Whom has the widow married? | The widow is married again.
bearblood | How near did you stand to the bear? | Is the blood still upon your sleeve?
sapphire | The poet says that her lips are sapphires. | What does the poet say of her lips?
physician | Would this Doctor Lopez harm the Queen? | What has my lord of Essex done now?
daybreak | It was day. Why did he not go? | And did he go at last?
smack | Three of the spirits had the same name? | What are the devils called?
lovesick | Is he so sick for love that he cannot eat? | What ails the young man?
crystal | What do the maids tell the Queen she looks like? | Has the Queen no looking-glass?
assears | I dreamed that I had the ears of an ass. | What did you dream?
tarlton | What did the justice do, when you laughed at the play? | Did you ever see Tarlton play?
knives | Where was your husband, in the earthquake? | Was any body killed in the earthquake?
helmet | What is become of your helmet? | Would you not have your helmet again?
pillow | Would your father never use a pillow? | How did your father sleep?
foam | What was wrong with the sick beggar? | Was the beggar very sick?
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
a king | King
a gamester | Gambler
a usurer | Moneylender
a shopkeeper | Mercer
`),
)
const people = new Set(
  'debtor schoolboy alderman tenant soldier judge poet landlady preacher bridegroom landlord scholar suitor clerk playgoer wife guest bishop bride author usher ambassador bailiff mother-in-law creditor housewife sexton moneylender prompter gambler playwright carrier miser heir theologian patron petitioner prisoner traveller thief cook servant gentleman doctor gardener innkeeper physician schoolmaster apprentice father surgeon barber diplomat fiddler player churchwarden courtier witness spy'.split(
    ' ',
  ),
)
// Things that are looked at, so the cue asks what somebody sees.
const seen = new Set(
  'a weasel|a whale|a map|fresh snow|a snail|a candle at noon|a painting|a statue|a bird in a shop|an old coat|a wolf|a scarecrow|a black doublet|a relic|a green gown|a coffin|a head of hair|the Fleet river|a great house|a church|a daughter|a baby|a tree|an alehouse|your father|your own head'.split('|'),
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
Your own purse has been empty since the playhouses were shut. | My own purse. It has been empty since the playhouses were shut.
Your father made gloves in Henley Street, and he did this to look at the seams. | My father, at his bench. He made gloves, and he always looked at the seams.
A rich man could lose his money, and be standing here by the winter. | A rich man who has lost all his money.
`),
)
const matterOf = { 'your father': 'my father', 'your own head': 'my own head', 'a head of hair': 'my hair', 'a quarrel next door': 'the quarrel next door' }

function table(text) {
  return new Map(
    text
      .trim()
      .split('\n')
      .map((row) => row.split(' | ').map((x) => x.trim()))
      .flatMap(([key, ...rest]) => key.split(' = ').map((name) => [name, rest.length > 1 ? rest : rest[0]])),
  )
}

// Who an answer is about: the debtor in 'a debtor who hears a foot on the stair'.
const noun = (label) => label.split(/,|\s(?:who|whom|whose|that|which|with|in|at|on|of|before|to|under|outside|after|when|from|and|behind|waiting|walking|near)\s/)[0]
// Words that need the thing itself in sight ('A sexton does so too'). The yard
// can't see it, so the answer is given by its name and nothing more.
const leans = (s) => /\b(also|too|either|like (that|this)|(the|that) same|just as|as \w+ as (that|this|it|these)|these|does so)\b/i.test(s)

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
    const who = noun(label), name = who.replace(/^(an?|the)\s+/, '')
    const part = parts[label] || parts[who] || (people.has(name) ? capital(name) : '')
    const starts = letters(text).startsWith(letters(who)), named = capital(matterOf[label] || label) + '.'
    if (part) {
      // 'A buyer asks the price' is no answer to 'Who is that?', so he is named
      // first: 'A buyer at a stall. He asks the price.'
      const does = text.toLowerCase().startsWith(who.toLowerCase() + ' ') ? text.slice(who.length) : ''
      const acts = does && !/^ (who|whose|that|at|in|on|of|with|near|before|behind|and)\b/.test(does)
      const he = /(wife|maid|maidservant|aunt|lady|girl|widow|mother|bride)$/.test(who) ? ' She' : ' He'
      const words = said[text] || (leans(text) ? named : acts ? named + he + does : starts ? text : named + ' ' + text)
      return { ...base, kind: 'person', part: /^A mercer/.test(words) ? 'Mercer' : part, text: words }
    }
    if (/^\p{Lu}/u.test(label) && label !== 'Scotland')
      return {
        ...base,
        kind: 'line',
        by: '-',
        cue: /pamphlet|Euphues|Essays|Tamburlaine/.test(e.title)
          ? 'What is to be done with a book like this?'
          : 'If this were a play, what would you do with us?',
        text,
      }
    // 'A man' alone is nobody in particular, so he keeps his whole description.
    const thing = label.split(/,|\s(?:who|whom|whose|that|which|when|where)\s/)[0], opens = letters(text).startsWith(letters(thing))
    const matter = matterOf[label] || (/^an? (man|boy|child|friend)$/.test(thing) ? label : thing)
    const asked = !seen.has(label) && /^(an?|the)\s|^Scotland/.test(thing) && (!!said[text] || (opens && !leans(text)))
    return {
      ...base,
      kind: 'thing',
      matter,
      cue: asked
        ? [`And what is ${matter}, when all is said?`, `What do you know about ${matter}?`]
        : [seen.has(label) ? 'What do you see?' : 'What does it put you in mind of?', 'What does it look like, to you?'],
      text: said[text] || (leans(text) ? named : opens ? text : named + ' ' + text),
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
