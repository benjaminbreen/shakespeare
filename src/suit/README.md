# The debt, the seven, and the players and writers of 1593

Will is sued for debt with six other men, and they are his company. Another 38 real people are in the town beside them: 22 players, 14 writers and the two men who owned the playhouses. The plan is in [Company-plan.md](../../Company-plan.md). Evidence for the seven is in [company-homes.md](../london/notes/company-homes.md), and for the rest in [circle.md](../london/notes/circle.md).

## The files

- [men.js](men.js) is the one list of the seven and the two gentlemen who sued them: name, skill, look, nature, walk, words, and what it takes to win each man. It also joins the other two lists to these. It needs no page, so the save and the checks can read it.
- [players.js](players.js) and [writers.js](writers.js) are the other players, and the writers and owners, in the same form.
- [looks.js](looks.js) makes the figure of each, the same in the street and on the stage.
- [rounds.js](rounds.js) works out when each man is at his place.
- [debt.js](debt.js) keeps what is owed, the court days and the money from performances. Its section of the save is `suit`.
- [talk.js](talk.js) has the choices in a conversation with any of them.
- [index.js](index.js) joins all this to the game as `G.suit`, and gives the notices and the page about the suit.

## How it works

The men are travellers ([journeys.js](../town/journeys.js)), like the carrier and the fruit seller, so each is one person with one memory across the map. `own.key` marks them. [feelings.js](../town/feelings.js) uses it to keep one opinion of Will wherever they meet, and takes their nature, their answers and their `terms` from the list.

A man can be asked into the company as soon as he has heard enough of Will's plays and thinks well enough of him. That choice appears when he will say yes. Until then he can still be asked, and beneath his answer the game says what he is waiting for (`need` in feelings.js). To be asked about the debt is worth 12 points of good opinion, once. Burbage's friendship in the Notebook's Visits is worth 20, once, and no longer brings him into the company by itself.

**Hearing a play** means this: Will asks somebody to come, they say yes, and Will then plays a scene to the end at the Rose. Everyone who said they would come has now heard one play. A person can be asked once a day.

The other players and the writers work the same way. Whoever has `terms` can be won and cast. All of them give their news and send Will on to two others, so everybody can be found by asking, starting from Todd. Someone Will has met or been told of is marked on the map and listed on the Day page.

Lord Strange's men are on tour. `from` is the day of the game each one is home, and until then he is not in the streets.

Twenty of them have a tale for Will (`gives` and `idea`). He gets it once, after asking their news, when they think well enough of him (`trust` in men.js). It goes in the Notebook as a brilliant idea, with the line of Shakespeare it might have become. [tests/world/ideas.mjs](../../tests/world/ideas.mjs) checks those lines against the text.

At the Rose only those who are with Will can be cast. The menu lists them and the rest of the seven. A scene written for someone he does not have goes to the next man he has (`pairFrom`). In the standalone Writing Lab there are no streets, so he has the seven, except Burbage until he is a friend.

A game saved before December 2026 had an invented company. Its scenes open with the new men in the old ones' places (`renamed`), or with Will and Todd where those men have not been won yet.

## Money

A full performance pays up to 10s 10d with two men, and about £1 6s with all seven. Half as much is paid each time the same scene is given again, and only one performance a day pays. The debt is £20 until 20 January 1594 (day 111) and £40 after it, less what has been paid.

## Checks

`node tests/world/suit.mjs` covers the debt, the walks, the winning of each man, who can be found by asking, and old saves.
