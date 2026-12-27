# How people speak

The people of the game speak in the manner of English print of about 1580 to 1605. The lines are written for the game. They are not quotations, but the words, and nearly all the pairs of words, can be found in books of those years.

## Models

The best sources for ordinary talk are phrase books and comedies set among tradespeople.

| Book | What it is good for |
| --- | --- |
| John Eliot, *Ortho-epia Gallica* (1593) | Buying, selling, boats, meals, greetings |
| John Florio, *First Fruites* (1578) | Greetings, courtesy, small talk |
| Henry Porter, *The Two Angry Women of Abingdon* (1599) | Country people, servants, proverbs |
| Thomas Dekker, *The Shoemaker’s Holiday* (1600) | Workshops, streets, jokes |
| Thomas Nashe, *Christs Teares* (1593) | The plague and London’s complaints |
| John Stow, *Survay of London* (1598) | Places, customs, old stories |

## Rules

- *Thou* is for inferiors, children, close friends and anger. *You* is for betters, strangers and most neighbours.
- *Hath*, *doth*, *saith* and *oweth* are usual but need not be in every line. Printed plays of the 1590s mix them with *has* and *does*.
- Questions and denials often do without *do*: “Heard you not that?”, “I know not.”
- *’Tis*, *I’ll*, *that’s*, *there’s*, *what’s* and *who’s* are good. *It’s*, *don’t*, *can’t*, *won’t*, *I’ve* and *you’re* are not.
- Keep *sir* for where it is needed. Few lines should end in a joke, and a joke must be plain at once.
- The meaning must be plain on one reading to someone who has never read a play. Say the thing itself, with the reason if it needs one. No riddles, no hints at something the player cannot know, and no dry last line that has to be worked out. Leave out a period word that needs a note.
- A line in a general list must suit any speaker and hearer, and any hour, unless its list says otherwise.

Some words that sound old are later than 1593, among them *pawnbroker*, *playwright*, *gambler*, *moneylender*, *noticed*, *hunched* and *sundown*. *Broker*, *maker of plays*, *gamester*, *usurer*, *marked*, *crooked* and *sunset* will do instead.

## Matter

Talk should rest on what was happening in October 1593 where it can. An educated guess is welcome. Where a line rests on one, a comment beside it says so. Words given as Shakespeare’s own must match his text, and `tests/world/ideas.mjs` checks them.

## Checking

`tests/world/speech.mjs` fails when a street line or an overheard talk uses a word that is not in `tests/world/speech-words.txt`, or a modern contraction. Look the word up, then change the line or add the word to the list:

```
node scripts/speech/words.mjs /tmp/lines.json cheap/ talks
python scripts/speech/corpus.py check /tmp/lines.json
python scripts/speech/corpus.py near 1590 1600 'cloak pawn' 'pawn.{0,40}cloak'
```

The checker needs the Early English Books text, which is not kept with the game. It prints words found in fewer than six books, and pairs of words never found together. A pair that is never found is a reason to look again and not always a fault. The search does not know that *almanac* is *almanacke*, or that *playhouse* was often two words.

In December 2026 all of the words and 96 in 100 of the pairs were found, in 3,246 books.

## Voices

A recording belongs to the exact words of its line. When a line changes it is silent until it is recorded again (`scripts/audio/README.md`). An overheard talk is heard only if every line of it has a recording. The accents of the recordings are modern.
