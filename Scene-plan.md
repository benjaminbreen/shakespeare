# From three ideas to a scene

A plan, 22 December 2026. Stages 1 and 2 were built on 23 December. Stages 3 to 5 are still a plan, except that the stage and script already share a page. The full play editor described in [Writing-plan.md](Writing-plan.md) stays. For how it works now, see [the writing guide](src/writing/README.md#write-a-scene-from-ideas).

What was built differs from the plan in four ways.

- There are fifteen situations.
- Three ideas that share a subject earn 15. One idea that links the other two earns 12, and a pair earns 8.
- An opening draft costs twenty minutes of Will's day. **Another scene** is free.
- A connected model can write the middle of the scene. The plan left this out. It works only when the game runs from the project folder on a computer that has a key. The public site uses the built-in drafts.

## What happened before

From the street with one idea in hand, it takes twelve presses and six typed boxes to reach the first line of dialogue. The boxes are the title, the setting, the question, the predicament, what changes in the scene, and a role. It also costs fifty minutes of Will's day. Rehearsing takes two more presses.

Three other things came out of reading the code and trying it.

- **The offline Muse ignores what you saw.** I ran all 355 ideas from the street through it. For 137 of them it returns one of twelve stock plots, whatever the idea said. For the other 218 it returns the idea's own words inside one general plot about a witness and a purse. Sending players straight to a draft would show this up at once, so the draft has to be made another way.
- **Ideas hardly affect the score.** With the usual two players a scene scores 61 out of 100 before a word is written. Rehearsing it six times adds 18. Three Brilliant ideas can add 12 at most.
- **Changing a word loses the credit.** An idea counts only while its words stand exactly as they were accepted, so improving a line lowers the score.

## What the player would do

1. Press **U** in the street. The Notebook opens with three ideas already picked: the best unused ones that go together. Click any idea to swap it in or out.
2. Press **Enter**, or **Write a scene**.
3. The scene opens on the stage, with two players in their places and eight to ten lines under them.
4. Press **Play it** to hear it.
5. Change what you like. Each line has another wording on the arrow beside it, and typing in a line replaces it. **Another scene** makes a different one from the same three ideas.

That is two presses and no typing to the first draft, and three to see it played. One or two ideas also work. The scene fills the gap with a stock role.

## How three ideas make a scene

Most street ideas are comparisons, and a comparison already contains what a scene needs. Of 303, about 136 are people (a debtor, a landlady, a jealous husband), about 125 are matters that could come between people (a loan, a letter, a promise), and 42 are changes to a borrowed plot (give him a wife, cut the women). Another 52 ideas are overheard, and each holds a spoken line.

The game would have twelve **situations**, such as a shut door, a wager, a wrong letter, or a debt called in. Each is a short exchange for two players with places left open:

- the first person, and the second
- the matter between them
- the best line
- a twist, if one of the ideas is a book

The ideas fill the places. A Brilliant idea supplies its Shakespeare quotation as the best line. A Distinctive one supplies Will's remark, spoken aside to the yard. I tried two situations on real ideas. This is the start of one, unedited. The names came from the ideas *the spider: a moneylender* and *the onions: a player*, and the words in quotation marks from the first of them.

> PLAYER. Come out, moneylender. I can hear you holding your breath.
> MONEYLENDER. There is no one at home.
> PLAYER. Then who said so?
> PLAYER (to the yard). "A moneylender. He lives well, and at the edge of things."
> MONEYLENDER. What do you want of me?

The weak places in the trial were lines about the matter, which arrived without a lead-in, and quotations given to the wrong speaker. Both are faults in how the situation was written, and can be fixed there.

## What makes a scene good

| Part of the score | Now | Proposed |
| --- | --- | --- |
| Ideas used | up to 12 | up to 45: Common 2, Distinctive 8, Brilliant 15 each |
| Ideas that belong together, such as two about love | none | up to 15 |
| The two players and how the parts suit them | 41 to 90 | up to 30 |
| Practice | up to 18 | up to 10 |

The picker shows when two ideas belong together, using the subjects they already carry (love, death, king, secret, money). That gives a reason to go back out and look for a third. An idea used in an earlier scene counts for half. Credit stays with the line however much it is rewritten.

After a performance each line shows how the yard took it: laughed, listened or coughed. A Common idea gets the cough.

## What stays

- Every saved play, and the whole editor: title, genre, setting, acts, plot map, packets, tunes and the optional connected model. It moves behind **The whole play**.
- A scene is saved as a play with one scene in it, so nothing needs converting. A title and genre are filled in from the situation and can be changed.
- The Notebook, its three ranks, and **F** as the only way to collect.

## Stages

**1. Three ideas, one scene.** The picker in the Notebook, twelve situations with two wordings for each line, and the scene opening on the stage. New files: `src/writing/draft.js` and `src/writing/situations.js`. Changes: `reader.js`, `app.js`, `run.js`, and the rule in `projects.js` that blocks the stage until four steps are confirmed. A new check puts every idea into every situation and looks for empty lines, repeated names and wrong articles. Then I read a hundred by eye.

**2. The score.** The table above, credit that survives editing, ideas that belong together, and how the yard took each line. This adds one optional field to a saved line, which older saves do without.

**3. One page.** The stage, script and ideas on one screen. The rows of menus become one. This matters most on a phone, where they fill about a quarter of the screen.

**4. More to find.** Thirty situations, better use of tunes, gestures and places, and lines for the ideas that fit badly.

**5. A use for the scene.** The company pays for a scene it likes, and the money goes into Will's purse. This needs the history of payment checked first, and it should agree with opening night when that is built.

Stages 1 and 2 belong together. Without the second, the new route is quicker but finding a better idea still changes little.

## Risks

- **Repetition.** Twelve situations will start to repeat after about a dozen scenes. The second wording of each line and the different ideas help. Stage 4 is the real answer.
- **Too little left to write.** If the draft is good enough to leave alone, the player may never type. The arrows, the marks from the yard and the best line are meant to draw them in. This needs watching in play after stage 1.
- **Real and invented words side by side.** The Notebook already says which lines are Shakespeare's. The script would need the same mark.
- **Two players only.** The stage and the saved scenes hold two roles. I would leave that alone.

## Not in this plan

Acts and longer plots made from ideas, more than two players, and opening night.
