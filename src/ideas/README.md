# Ideas

Will gathers ideas by looking at things and by listening to people, all on one button (**F**). `index.js` runs it and `installIdeas()` is called once by the game.

| File | What it does |
| --- | --- |
| `senses.js` | Finds what near Will has a thought in it, four times a second |
| `glow.js` | Draws the light round it, following its outline |
| `looks.js` | What he sees in each thing |
| `stages/` | What a close look puts in the picture: poses, props, small animations |
| `observe.js` | The close look |
| `sky.js` | The moon, clouds, the evening, the rain and boats on the river, offered when he stands still out of doors |
| `talks.js` | What people say |
| `listen.js` | Finds two people for a talk, brings them together and runs the listening |
| `shot.js` | Where the camera stands |
| `view.js`, `ideas.css` | The words on the screen |
| `shelf.js` | The books other than Shakespeare’s that a look can quote |
| `memory.js` | What he has looked at and heard, saved in the browser |
| `ranks.js` | The three ranks |

## Looking

A thing is known by its card in `src/things/`: its kind and name are tested against `is` in `looks.js`. Each subject has a first thought, which is what anyone would say, and one or more looks. A look has a detail and three things it could be like. The first of the three brings a line with it, either Shakespeare’s or one from another book of the time. They are shuffled on the page. The other two make a Distinctive idea.

Signs over doors are left out, so that a painted crow is not a crow.

### The picture must show what the words say

If the detail says a boy has a fly by one wing, the boy on the screen has a fly by one wing. A look can ask for four things to make this so:

- `show` names a scene in `stages/`. The scene poses the person, puts the thing in a hand, or builds what is not otherwise there. `stages/index.js` lists the files and what a scene may return.
- `fits(m)` turns down a thing the words would be untrue of, such as a cart with no horse for the look about the horse.
- `hour` lists the times of day it is true at: 0 for the morning, 1 for the evening, 2 for the night.
- `frame` is the height of the picture in metres for things, and a share of the person’s height for people.

A look with none of these must be true of the thing as it always stands. `is` can match several builders of the same thing, so look at each of them.

The glow is for finding a thing. Once he is looking at it, only a thin outline is left, and that goes within two seconds.

## Listening

Every so often `listen.js` picks two people near Will who are free and whose sex and age suit the voices of a talk he has not had. They walk together and talk whether or not he listens. If nobody suits, nothing is offered. A talk has from two to eight lines, and short ones are welcome. One is the line to keep, and most have another that is good.

A talk marked `secret` stops if Will comes at them from the front or runs. In the listening view they look round twice, and pressing the key then gives him away.

Some talks belong to a place, and are marked `by`. The pump at St Helen’s, the two Italian merchants, Crosby Place and Windsor each give `talks()` for their own people.

## Changing one

A look that is given a new line needs an `id`. A kept game remembers a look by its number, or by its `id` if it has one, so a new `id` offers it again to a player who had the old line. When an answer is reworded, change its row in `src/writing/parts.js` too, and keep the old name after an `=`.

A talk that is rewritten needs a new `id` for the same reason. Add a row for it under `heard` in `src/writing/parts.js` and leave the old row, which serves notebooks that hold the old talk. Look for the old `id` in `src/houses/`, where Windsor and Crosby Place name the talks they use.

## Adding one

1. Add the subject to `looks.js` or the talk to `talks.js`.
2. Choose the line. Look first in what was printed, sung or ordered by October 1593: pamphlets, sermons, ballads, almanacs, plague orders, plays, poems. Leave out the lines of Shakespeare’s that everybody knows. A less familiar line of his is welcome.
   - A line of Shakespeare’s needs its passage in `tests/world/ideas-sources.json`, under the short name of the play.
   - A line from another book needs the book in `shelf.js`, and the words as they were printed in `tests/world/shelf-sources.json`, with the book’s number in Early English Books. The look gives them in modern spelling.
3. Write the question that leads to the line in a scene, in `cues` in `src/writing/parts.js`. It is looked up by the first answer, word for word.
4. Say plainly what is seen and why. The detail and each answer must make sense on one reading, without knowing the play the line comes from. The answer stands alone once it is picked, so make it a full sentence.
5. Take a picture of the close view by day and at night, and read the words against it.
6. Run `node tests/world/ideas.mjs` and `node tests/writing/scenes.mjs`.
7. To have it spoken, see `scripts/audio/README.md`. Until then it is only shown.

## What is invented

The talks and the details are written for this game. The quotations from Shakespeare are checked against the Project Gutenberg text, and those from other books against the text of the first editions in Early English Books. Two in `elsewhere` in `talks.js` are not checked: *Sir Thomas More* and Shakespeare’s will. Most first thoughts are proverbs of the time. That any line of his began in a London street in October 1593 is invented. The dates given for the plays are the usual estimates.
