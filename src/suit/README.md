# The debt and the seven

Will is sued for debt with six other men, and they are his company. The plan is in [Company-plan.md](../../Company-plan.md). Homes and evidence are in [company-homes.md](../london/notes/company-homes.md).

## The files

- [men.js](men.js) is the one list of the seven and the two gentlemen who sued them: name, skill, look, nature, walk, words, and what it takes to win each man. It imports nothing, so the save and the checks can read it.
- [looks.js](looks.js) makes the figure of each, the same in the street and on the stage.
- [rounds.js](rounds.js) works out when each man is at his place.
- [debt.js](debt.js) keeps what is owed, the court days and the money from performances. Its section of the save is `suit`.
- [talk.js](talk.js) has the choices in a conversation with one of them.
- [index.js](index.js) joins all this to the game as `G.suit`, and gives the notices and the page about the suit.

## How it works

The men are travellers ([journeys.js](../town/journeys.js)), like the carrier and the fruit seller, so each is one person with one memory across the map. `own.key` marks them. [feelings.js](../town/feelings.js) uses it to keep one opinion of Will wherever they meet, and takes their nature, their answers and their `terms` from the list.

A man can be asked into the company as soon as he has heard enough of Will's plays and thinks well enough of him. The choice appears only when he will say yes. To be asked about the debt is worth 12 points of good opinion, once. Burbage's friendship in the Notebook's Visits is worth 20, once, and no longer brings him into the company by itself.

At the Rose only those who are with Will can be cast. A scene written for someone he does not have goes to the next man he has (`pairFrom`). In the standalone Writing Lab there are no streets, so everyone but Burbage can be cast.

A game saved before December 2026 had an invented company. Its scenes open with the new men in the old ones' places (`renamed`), or with Will and Todd where those men have not been won yet.

## Money

A full performance pays up to 10s 10d with two men, and about £1 6s with all seven. Half as much is paid each time the same scene is given again, and only one performance a day pays. The debt is £20 until 20 January 1594 (day 111) and £40 after it, less what has been paid.

## Checks

`node tests/world/suit.mjs` covers the debt, the walks, the winning of each man and old saves.
