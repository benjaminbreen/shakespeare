# How trouble works

People know what they saw or were told, and what they saw is a man in particular clothes. The same rule covers thefts, blows and kindnesses, in every street of the game.

Will has no suspicion meter. The game keeps a short list of deeds and who knows of each. The old number, `heat`, is worked out from that list for the spot where Will stands.

## The files

- [deeds.js](deeds.js) keeps the list: what was done, where, when, what Will had on and who saw it. It answers what one person knows and whether the man in front of them fits it.
- [word.js](word.js) says how strongly a piece of news is known at a point and time.
- [search.js](search.js) runs the constable from the first cry until he gives up or takes Will.
- [trouble.js](../game/trouble.js) joins these to the game. It writes deeds down, makes people act on what they know, gives the player one line at a time and offers the choices when Will is held.

The first three draw nothing and run in Node. The list is saved in the `deeds` section, at most 24 deeds with 24 names on each.

## Deeds

| Deed | When it is written down | Weight |
|---|---|---|
| theft | a hand is seen and Will gets away with the goods | 0.2 for an apple, about 0.5 for a purse, 0.8 for a good ring |
| attempt | a hand is seen and the goods are taken back | four fifths of the same theft |
| fight | a blow with a tool or fist, or the same person knocked down twice in half a minute | 0.5 |
| blow | somebody is knocked down | 0.2 |
| break, spill | Will forces a door or upsets a load | 0.3, 0.2 |
| chase, returned, helped | he catches a cutpurse, gives back a purse, helps somebody up | 0.7, 0.6, 0.3 |

A deed that nobody saw is not written down. A witness must be within 11 m by day, 8 m at dusk or 5.5 m at night, with a clear line and not facing away.

Helping up the person he has just knocked down settles that blow and earns no credit.

## What a witness knows

Someone who has met Will knows it was him, whatever he wears next. A stranger keeps his hat and coat. If both match, the stranger takes him for the man. If one matches, an eyewitness looks twice and does nothing more. Anyone who watches Will change adds the new clothes to the account.

## How word spreads

Two people who stop to talk near Will pass on what one of them knows. Out of sight, word goes along the street graph at 12 m a minute of the game's clock. It is worked out only when somebody asks, so distant streets cost nothing.

| Deed | Reaches | Lasts |
|---|---|---|
| an apple | 90 m | 18 hours |
| a purse | 400 m | a day and a half |
| a good ring | 950 m | a little over two days |

At a little over half its first strength the news loses Will's name. Below a third it keeps only one garment. The traders of [journeys.js](journeys.js) carry news they pass through, and it starts again at half strength where they take it.

Other news could use word.js: an item needs a weight, a place and a time. Only deeds do so now.

## What people do

- Against him: they look, draw aside, warn each other to mind their purses, keep a hand on their own, refuse to talk or trade, or point him out to the constable. Bold and quick people point most often.
- For him: they greet him, tell him the constable is asking, or let him in at their door for twenty minutes. A friend within call can speak for him when he is held.

People hear Will running and jump clear (`sidestep` in [road.js](road.js)). Those over 62, those busy with their work or a song, and about one in eight of the rest notice late and may be knocked down.

Small things such as a blow or a spill make people step aside. They do not end trade or bring the constable.

## The search

A theft from a person or a fight sends somebody for the constable, or for the watch at night. He starts out of sight about 40 m off by street, walks to the spot, asks, and follows the points where somebody saw a man in those clothes go by. He never reads Will's position. He has to see Will, and what he sees has to fit the account.

A man who runs is noticed from as far as anyone can see him. One who walks is noticed at about half that. Where 22 m go by with nobody to point the way, the trail is broken and the constable can only look round the nearest corners.

Will gets away by any of these:

- changing his hat or coat where nobody sees it
- walking with other people at their pace, which makes the constable slow to pick him out
- turning a corner unseen, going indoors, climbing out of view or taking a boat
- going more than 170 m from the place
- a friend's door

The constable gives up after a few corners or about two minutes. If he sees Will he runs at him, and up to three others may join. They tire. Will is faster at a run.

When Will is held he can give the goods back, pay, ask a friend to speak, run, or go along. Going along costs three hours and the goods.

The Magpie, the great houses and Windsor keep their own guards. A deed seen there is written down and nobody is sent for.

## Hooks

The town gives four places to join in, all optional and set on `town.world`:

- `world.deed({ what, who })` is called when Will knocks somebody down, helps them and so on.
- `world.news(a, b)` may return lines for two people about to talk.
- `world.snub(s)` returns true if this person will not stop for Will.
- `world.streets` holds the street layer's calls to find a way, test a view, and bring or send a person.

## What is attested

- **Constables and beadles by ward.** Stow gives Cheap ward eleven constables and a beadle, Cornhill four and a beadle, and Bridge Ward Without sixteen constables. They served the ward or parish they lived in, for a short term. The office was unpopular and some men paid another to take it.
- **Hue and cry.** The Statute of Winchester (1285) obliged able-bodied men who heard the cry to join the pursuit. An act of 1584–5 dealt with following it.
- **Watching for a man by his looks.** On 10 August 1586 Burghley wrote to Walsingham about watchmen posted to look for three young men, who had only one man's hooked nose to go by.
- **The Compter in the Poultry.** Stow describes a sheriff's prison on the north side, about four houses west of St Mildred's church. Will is let out there in the City. A theft in St Helen's names it too.
- **The Clink.** Stow calls it a gaol for those who broke the peace on the Bank, brought there by the inhabitants. Will is taken there on Bankside.
- **The cage in Cornhill.** Stow describes a timber cage with stocks and a pillory on the conduit.

Likely: that a man taken in the act could be held for some hours, and that a neighbour's good word counted. I have read no case that shows either in 1593.

## Game rules

These have no source behind them:

- three hours' detention, and release without a magistrate. The law was far harsher: a statute of Elizabeth's eighth year took benefit of clergy away from those who stole privately from the person.
- paying the constable for the harm, and the prices
- a friend's word being enough to free him
- one constable to each 260 m square, always the same man, and all their names
- "the cage" as the place of detention outside the City and Bankside
- the speed, reach and life of news, and the distances at which people see
- strangers going by hat and coat alone

## Sources

All opened for this note.

- John Stow, *A Survey of London* (1598), in the Map of Early Modern London transcription: [Cheap ward](https://mapoflondon.uvic.ca/stow_1598_CHEA1.htm), [Cornhill ward](https://mapoflondon.uvic.ca/stow_1598_CORN1.htm), [Bridge Ward Without](https://mapoflondon.uvic.ca/stow_1598_BRID4.htm).
- The Map of Early Modern London, [Constables](https://mapoflondon.uvic.ca/CONS1.htm), for their duties and the letter of 1586.
- *Hansard*, [29 March 1811](https://api.parliament.uk/historic-hansard/commons/1811/mar/29/answers), where the statute 8 Eliz. c. 4 is described after its repeal. The act itself was not read.
- Wikipedia, [Hue and cry](https://en.wikipedia.org/wiki/Hue_and_cry), for the two statutes. The acts themselves were not read.

## Tests

- `node tests/world/deeds.mjs` checks seeing, telling, carrying, saving and forgetting.
- `node tests/world/search.mjs` runs the constable at Ludgate without drawing.
- `node tests/trouble.mjs` plays a theft nobody saw, a change of cap, and an arrest in Cheapside.
