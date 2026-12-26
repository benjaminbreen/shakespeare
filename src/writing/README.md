# Notebook, Muse and Almanack

The same writing system runs in the London game and [The Writing Lab](<../../release/The Writing Lab.html>). Read [Writing-plan.md](../../Writing-plan.md) for the design and evidence. The lab starts in St Helen’s with five example entries. *The Clean Sheet* is an optional example on the Muse screen. A fresh walk starts with an empty list of plays and an empty Notebook. All starts respect existing saves in their browser storage.

## Run it

Run `npm run build:web` to build the site. Run `node writing-build.mjs` to rebuild the portable London files, including the lab. The lab is a convenient starting view. Use `?writing=walk` there to start outside the green door. Use `?writing=lines`, `?writing=platt` or `?writing=rehearse` for a specific view.

## Will and the market

1. Open **The Western Walk** during market morning. Press **I** or tap **Will**. Drag his figure, try his cap, and inspect a skill. On a phone the skills sit on their own tab. The street Settings menu controls these screens. Choose **O → Interface** for Overlay, Candle or Paper. Press **I** or **Esc** to leave.
2. Approach Marco on the left of the starting view. The letter over him appears within eight metres. For the distinctive version of his opening remark, press **F** when he and Matteo are talking and keep a line. They stop if they see you coming, so walk up from the side. Talking directly is fine too. Press **E** and choose replies with the mouse, touch or number keys. **F** keeps a line. Use left and right to revisit earlier ones. A poor guess brings a clue. A successful exchange costs ten minutes.
3. Visit again or study a book. Old entries gain translations in place. Italian at 3/3 opens Marco’s gift. Check for the physical volume under **I → Books** and *The Merchant’s Laurel* under Brilliant in Muse. The volume has its own reading. Colette teaches French near Paul’s Churchyard. Inés teaches Spanish through Visits. The invented dialogue is identified in the source record.
4. Look for the signs, which appear within eight metres of a seller. Walter carries the apothecary pot on the right as the walk opens. Ellen sells fruit, Nan sells bread and Cicely sells clothes. Ruth sells books near St Paul’s. Get close and face a seller. Press **E** to trade or use the prompt on screen. The arrow keys change tab and selection. **Work** offers one job per seller per day. Try bringing a pear to Walter. Take the normal pay or tap when the star crosses the gold band for up to three extra pennies. With reduced motion the star changes colour in place.
5. Study a purchased book through the shop or the satchel. Each lesson can grant a new idea. Watch for a skill bonus on a job. Latin helps with copying, Greek with the apothecary, Wooing with calling wares, courtly etiquette with the clothier and fencing with timing. Close the game with a new garment on and reopen to check the outfit and purse.

New games start with three shillings, Latin at one, an apple, Will’s usual clothes and a spare cap. These are design choices. The shops, stock, prices, effects and jobs are fictional. Current counters support buying, selling their own goods, work and item use. A visit to a seller can also lead back to their street conversation. See [People and trade](../../Writing-plan.md#people-and-trade) for the data model and current limits.

## Find an idea

Open the Notebook with **N** or **L**. It pauses the walk and keeps the current view behind it. Click an entry or press an arrow to read it. On desktop the index moves left and the detail opens on the right. A phone shows one at a time. All four arrows, the small chevrons and horizontal swipes move through the filtered list. **Esc** returns to the list and then the walk. **N** closes both. The book or moon symbol switches the detail between a paper leaf and a dark overlay. The sliders open text size and motion settings. Reduced motion takes priority.

The Notebook is one list. The best ideas come first, under **Brilliant**, **Distinctive** and **Common**, and the newest come first within each. A search box, a filter and an order menu appear once there are twenty entries. The filter covers what was overheard, tunes, gestures, people and places, papers and notes, favourites, subjects and themes. It also has **Sources**, a separate reference list, when reading notes are enabled. Gestures come from older saves. Choose **Gestures** in Cheapside to save the whole set. Each filter remembers its query, order and scroll position during this session.

Only what Will does puts an entry here. **F** observes a thing, keeps a line of talk, opens the coffer or learns a tune. Buying or stealing a paper, studying, finishing an errand and writing a note also add one. Walking past a place or a conversation adds nothing.

**Write a scene**, on an open entry, puts that idea first in the picker described below. A packet says **Use packet** and goes to the next play you open. When you came to the Notebook from a play, the button says **Use this** and takes the idea back there. **Plays**, at the foot of the list, takes you to your plays.

## Write a scene from ideas

1. Press **U** in the street. The Notebook opens with three ideas already chosen: the best unused ones that belong together. Click an idea in the list to add it. Click one at the top to take it out. One or two will do.
2. Press **Enter** or **Write a scene**. This costs twenty minutes of the day.
3. The scene opens on the stage with the script under it. Press **Play it**.
4. Type in any line to change it. The arrow beside a line gives another wording. A small mark shows which idea a line came from, and Shakespeare’s own words are labelled.
5. **Another scene** makes a different one from the same ideas, and **Undo** brings the last one back. Both are free. **Edit** shows who says each line and how, where each of the two goes, what they do and what with. **The whole play** opens the full editor.

A scene is saved as a play with one scene in it.

### The score

| Part | Most | How it is counted |
| --- | --- | --- |
| Ideas | 45 | Common 2, Distinctive 8, Brilliant 15, for up to three. Half if the idea is already in another scene. |
| Together | 15 | All three on one subject 15. One that links the other two 12. A pair 8. |
| Players | 30 | Their skill, and how well they suit the kind of play. |
| Practice | 10 | Two for each full rehearsal. |

An idea counts while a line that came from it is still in the scene, however much the line is reworded. As each line ends the yard laughs, listens or coughs. A Common idea gets a cough.

### How a draft is made

`situations.js` holds fifteen short exchanges for two players, with places left open and two wordings for most lines. `parts.js` reads each idea as a person, a matter, a remark or a quotation. `draft.js` picks the situation that suits the ideas and fills the places. `score.js` finds the subjects ideas share and works out the score. All of this runs in the browser.

`tests/writing/scenes.mjs` puts every idea into every situation (10,812 scenes) and looks for empty lines, repeated names, wrong articles and altered quotations.

### How a scene is staged

Each line carries its staging as a few plain words in `stage`, such as `enter left, front, slow, read letter / sit`. Before the stroke is the speaker, and after it is the other player. `staging.js` holds the whole vocabulary: four ways in and out, twenty or so places to go, about fifty things to do and twenty-one things to hold. `direct` turns a scene into timed walks and actions. The printed directions come from the same words, so the script says what the players do. A line with no staging is given some, by the kind of line it is: forward for a long speech, near to press somebody, off to refuse, still for quick talk. The same scene is always staged the same way.

`situations.js` gives each situation its furniture and properties (`set`), staging for its fixed lines (`stage`) and a speech for one player alone at the start (`alone`), which about six drafts in ten use. Half of all drafts change left and right.

`costumes.js` dresses each player for the part, so a king comes on crowned and in a velvet gown whoever plays him. It goes by the words of the part's name, and a few situations change the clothes: a nightcap for the sick, boots for somebody come home. A part it does not know is played in the player's own clothes. The first entrance prints what marks them out, such as “booted” or “in a gown”. `company/dress.js` puts the clothes on, using the same garments as the people in the street and the court finery of `src/houses/costumes.js`. Anybody may play any part, and keeps their own face, hair and beard.

`company.js` plays the result. `company/rose.js` has the playhouse, the doors and hangings that open, the tiring house behind them, the light and the view. `company/acting.js` has the walking and the business, and `company/props.js` and `company/furniture.js` the things.

What it rests on:

- Entrances by two doors, from behind the hangings, and above “at a window” are common in printed plays, and so are people who enter “alone” to tell the audience how things stand. See Dessen and Thomson, *A Dictionary of Stage Directions in English Drama, 1580–1642*.
- Clothes, furniture and small properties did the work of scenery. A carried light meant night, since plays were given by day.
- The costumes follow the lists of clothes at the Rose that Philip Henslowe made in March 1598, printed in W. W. Greg, *Henslowe Papers* (1907), pp. 113–121. They have Harry the Fifth's velvet gown and satin doublet, three imperial crowns and a plain one, a senator's gown, friars' gowns, a fool's coat and cap, soldiers' coats, shepherds' coats, farthingales and a gown of cloth of gold.
- Guesses about the clothes: most of the colours, which garment goes to which part, that the clothes of 1598 were like those of 1593, the false white beards for old men, and the shape of the fool's cap.
- The company is the seven men sued for debt in 1593 ([src/suit](../suit/README.md)). Men play the women's parts here, as men and boys did on the public stage. Somebody of the town who joins can be a woman, which is the game's own liberty. What each is good at is invented.
- Other guesses: that the doors open towards the yard, the furniture of each scene, the clothes seen hanging in the tiring house, and the exact gestures.

### Letting a model write the middle

With `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` in `.env.local`, `npm run dev` offers a model to write the lines between the situation’s beginning and its ending. `scripts/muse.mjs` adds a `/muse` address to the development server and keeps the keys there. The browser never receives them. `connect.js` asks, and `revise.js` holds the instructions and checks the reply. Shakespeare’s words must come back exact, every idea must be used, and the length has a limit. If nothing has come after twenty-eight seconds the same thing is asked again with less thought, and the first answer is used. If a reply fails, takes over seventy-five seconds, or the player presses **Don’t wait**, the built-in draft is used.

A built copy of the game has no `/muse` and never asks. A public version would need a server function with its own limits, because each scene costs money.

The scenes are written in the manner of plays of the 1590s. The instructions carry short exchanges and stage directions from printed plays (`period.js`), and the fixed first and last lines in `situations.js` are worded to match. In a blind test on 23 December 2026 a person read eight scenes in three versions. They preferred the earlier instructions twice, these instructions twice, and these with more thinking four times, so scenes are asked for at medium effort. A scene then takes 20 to 50 seconds and costs about 0.4 cents.

The model also writes the staging of its own lines and may rewrite the opening speech. It chooses from the words in `staging.js`: where the speaker goes, what they do and with what, and what the other does meanwhile. It is told what stands on the stage, where the two are and what each has in hand. `accept` leaves out what cannot be done, such as sitting where there is no seat or giving away a thing that the ending needs.

Choose the model under **Settings → Scenes and answers are written with**. The scene’s credit line names it.

### Saying something of your own

When a model can be asked, every conversation has a blank line after the replies written for it. The player types, and the model answers as that person. `src/game/speaking.js` makes the line, tells the model who and where they are, and keeps what the two have said until the page is closed. `talk.js` holds the instructions, which ask for short plain talk and not stage speech. An answer takes about a second and costs about 0.03 cents. No goods, money or time pass this way, and nobody is let go. The model is also told the person’s nature, how they feel about Will and what they have seen or heard of him, and answers accordingly. It reports whether his words pleased or offended them, and whether he asked them to hear a play or join the company. The game decides beforehand whether they would (`src/town/feelings.js`), so typing gives the same result as the choices written for it. Without a model, or with **No model** chosen, the blank line is not there.

One choice above the blank line needs no model: a kind word, then an invitation to the Rose, then a place in the company. `src/game/goodwill.js` offers it. At the Rose, **In the yard** names those who are coming, and after a full take gives what each of them thought. They are named and not drawn. Somebody who has joined appears in the cast menus with a skill and a rating worked out from their nature, in the clothes they wore when asked.

I compared Haiku 5.5 and Luna 6 on 23 December 2026 with the names hidden. This was before the instructions changed, with both at low effort. The reader was Claude, and Haiku is also a Claude model, so a person should read some of each before relying on it.

| | Haiku 5.5 | Luna 6 |
| --- | --- | --- |
| Preferred, last two rounds (20 scenes) | 15 | 5 |
| Usual wait | about 12 s | about 7.5 s at low effort, 24 s at medium |
| Cost of a scene | about $0.0013 | about $0.0006 |

In two earlier rounds, with weaker instructions, Luna was preferred 8 times and Haiku 5. Those rounds showed that a model given a rough draft mostly copies it, so it now writes only the middle. In the third round each model failed the checks once in twelve scenes. Haiku with its thinking switched off failed five times in eight. Haiku is the default.

## Tunes

Go up to the singers in Cheapside and press **F** to learn their tune, or buy *A ballad of two wives* for 2d from Ruth near St Paul’s. Buying the sheet adds *Greensleeves* to the Notebook. Reading the sheet gives Will a separate idea for a scene. The pairing of words and music is invented.

Select a tune and choose **Listen**. **Write a scene** has one of the players sing it. **Use this** carries the tune back to the play you came from. In **Lines**, choose **＋ Music** to add a song, or drag the tune onto a speech to keep its words. Use the role and tune menus to change who sings and what they sing. **Entrance** brings that player on to a short passage. **Dance** plays the air faster. Change the cue back to **Speech** to remove the music and keep the words.

For a song, try one line of verse per phrase. **Listen** marks each group of notes in turn. With a single tune selected, the offline Muse offers two new verses for that air through **Suggest** and **Another**. Edit the words or write your own.

**Rehearse** plays the instruments and shows the words as captions. With the same number of lines and phrases, the caption changes on the first note of each phrase. Otherwise the whole verse stays visible. A scene earns three points if Ned has a song with words. Previewing is free. A complete take still costs fifteen minutes.

## Start or continue a play

Press **U**, then **Plays**, and select **New play** or a saved draft. To change plays, use **Muse** in the top bar or **Plays** in the editor. Each play remembers its step, act, scene and view. Work in progress survives a reload. Opening a blank page and leaving it empty does not add another untitled draft.

1. Enter a working title. Press Enter or **Continue**.
2. Choose a genre. **Discover more genres** leads to study and meetings.
3. Enter the setting.
4. Write a central question and a predicament. Confirm both with **Plan the acts**.

**Acts** now shows a summary, five editable acts, remembered plots and a link to the **Plot map**. **Edit idea** takes you back to the four choices. You can work on any act first. Open **Scenes**, add a scene, describe what changes and name a role. That opens **Lines**. Enter a speech or stage direction to unlock **Rehearse**. A saved scene with existing lines can always return to them.

Typing and previewing cost no time. Each confirmed change in the four steps costs ten game minutes. Going back without changing anything is free. A packet can supply several answers in one action. Confirm its unchanged answers without paying again. Packet previews leave existing text unchecked. Protected fields from old saves have an **Unlock** button.

## The Ideas panel

Will’s portrait folds into a strip when you click it. The list shows all three rarities together. Tap **Common**, **Distinctive** or **Brilliant** to isolate one. In the code and in saved games these are still `ordinary`, `rare` and `special`. Tap it again to restore all three. Counts follow the current search, subject and favourite filter.

Use the subject menu for people, places, secrets, dialogue, gestures, tunes, objects, texts, memories or dreams. Themes from the book’s tags appear below the subjects. A note tagged “dream” will appear under Dreams and Memories. The sort icon offers automatic order, recent, most valuable, most relevant, alphabetical, least used and favourites first. The star above the list shows only favourites. The browser remembers the sort and the portrait position.

Automatic order puts Brilliant entries first, then recent finds. Once the premise is confirmed, it follows the field, subject, words and themes in the draft. Choose another sort to keep a steady order across fields. Ranking runs on the device and costs no time. Least used counts past source credits in this play.

| Action | Control |
| --- | --- |
| Search | **/** from outside a text field |
| Browse | Up and down to move, Enter to select, left and right to change rarity |
| Inspect | Hover for a preview. Use Space, the eye or double-click for the full entry. Escape returns to the desk. |
| Combine | Shift-click or use **+** on up to three rows. A number removes that item. The selection can span different filters. |
| Suggest | Select and tap **Suggest** or drag a chosen row onto the field. The dialogue lists the sources. |
| On a phone | Open **Ideas**. Tap or pull the top handle to expand or shrink the drawer. Use **+** and **Done** to combine. |

### Distinctive and Brilliant entries

These raise the score of a scene, as set out under [The score](#the-score). The preview on the shelf and the suggestion box say what an idea is worth and what it is about.

Some brilliant entries are packets, which supply several ideas. A packet earns nothing by itself. Use the packet preview to accept individual fields and, where supplied, optionally append a new scene in the current act. You can also select a packet for a single suggestion. The invented plots have modern illustrations drawn for the game. They are not historical discoveries.

| Find | How to unlock it |
| --- | --- |
| Petrarch · The Merchant’s Laurel | Learn Italian to 3/3 with Marco and accept his gift. |
| The rival’s unfinished play | Search the locked boxes at the Magpie. A new company moves in after an escape. In the standalone Writing Lab the shortcut is in **Day**. |
| A dream under London Bridge | Sleep at 50 or more intoxication. |
| Burbage’s lost play | Befriend him and speak to him a third time. |
| A letter in the lining | Listen to the two by the pump, keep a line and learn French to 3/3 with Colette, in either order. |

Use **?** on the shelf for clues. The desk sounds use the existing **Footsteps & actions** control and mute. System reduced motion suppresses the panel animations.

## Close the day

Press **Y** or use the clock below the index. Choose **Sleep until morning**. Will can also use his bed or desk in St Helen’s. Exhaustion closes the day automatically. A night lasts at least eight hours and the next day starts no earlier than seven. The existing **T** light selector is for viewing the city. It does not advance the ledger.

The Almanack opens at bedtime. Its left page gives a short third-person account. **Events** shows the underlying actions. The right page pairs a dated sky with a historical notice. Use the date menu, arrows or a swipe to turn days. Use the moon to change the paper. On a phone, scroll down for the sky and news. Open **Almanack** from the Notebook to reread past days or see the unfinished day. A preview leaves the clock alone.

The game records selected visits, boat journeys, conversations, discoveries, the purse incident, writing decisions, rehearsal and rest. It keeps up to 155 entries per day and 1,500 nights within the browser’s storage limit. Earlier walks cannot supply missing event times. Their saved material can still appear in the index.

### Historical notes

- Day zero is Monday 1 October 1593 in the Julian calendar. The equivalent date in the Gregorian calendar is 11 October. January through 24 March use both year numbers. The starting date is a design choice.
- The wheel plots approximate tropical longitudes of the Sun and Moon at 00 UT. The code uses abridged solar and lunar series from Jean Meeus, *Astronomical Algorithms*, chapters 25 and 47. Illumination and angular separation refer to that instant. A quarter, full or new moon label marks the day containing that phase. The October dates were checked against [Fred Espenak’s lunar phase table](https://www.astropixels.com/ephemeris/phasescat/phases1501.html). The skyline and surrounding stars are decorative.
- The 21 news entries paraphrase dated records in [Elizabethan Court Day by Day, 1593, pp. 32–41](https://folgerpedia.folger.edu/images/1/1a/ECDbD_1593.pdf#page=32). Each entry links to a PDF page. Some records describe events in other places or in retrospect. Their dates do not establish when Will could have heard the news. Where there is no entry, the most recent notice keeps its date and a label. The last entry is 30 November 1593.

### A short playtest

1. Close the book with **×**. Walk to the green door and press **F** by the snail. Then find the two women by the pump and press **F** to listen. Try jumping into the parrot’s flight or opening the coffer by the wall. A bright chime marks a better find. The game respects saved mute and effects volume.
2. Press **N** to read the entry. Use **Muse** and choose **New play**. The full book is available throughout the editor. Filter ideas by type or search for a word.
3. Drag the knight to the working title. Try the flower seller instead. On a phone, tap **Ideas**, choose an entry and tap **Suggest**. Edit the suggestion, ask for another or discard it. Accept a title, then confirm it to move to genre.
4. Open **Plot map** to move a scene between acts and trace a role. Select the source link to see which features of the map have a historical precedent. The five acts, role tracing and editable map are our interpretation. Platt edits are provisional until you set the act.
5. **Rehearse** runs the current scene on a 3D stage of the Rose with two roles and eight potential actors, who come in, walk, use properties and go out. Watch the cues or try one at a time. Keep the variation after a take or add it to the next script. The score shows how the ideas, casting and practice count. No public opening is implied. The player sees text and gestures, without spoken audio.
6. In **Visits**, talk twice to Kyd to unlock revenge tragedy, or to Burbage for his friendship. Study or talk with Marco three times and accept the Petrarch packet. Try it on a draft with an existing title. Check that the preview leaves it alone. Older saved lines acquire bracketed glosses. Three languages and six authored meetings are available. Visits shares its progress with street conversations. The Writing Lab retains the **Day** shortcuts to test intoxication. **Day** also offers the rival manuscript, rest and a way back to the green door.
7. The sliders at top right open the writing settings. Try **Open Form**, change how much the Muse contributes, toggle reading notes or export a script. Click the illustration beside the selected memory to read about its status and see a real period page. The book uses twelve original vector drawings. The illustrations are modern stand-ins. The plan describes how to replace each motif with a documented image.

## Time and saves

The clock advances for accepted changes and actions. Typing is free. **Commit** batches the pending manual revisions on the current play into one ten-minute choice. Choosing a proposal, adding a scene or changing the map costs ten minutes. Packets take twenty minutes and a completed rehearsal takes fifteen. Undo can restore the previous draft without reversing time. At zero energy Will sleeps until the next morning. Free invention becomes available at 50 intoxication. Existing text survives a change in state. The numerical effects of every choice are game rules.

The book, projects, rehearsal state, time and preferences autosave in the browser under `sit-writing-projects-1`. The walk still uses its existing storage. File storage depends on the browser and path. Export a JSON archive under Settings before moving the file. Restore replaces all writing projects after confirmation. A plain text export is for reading and includes a record of accepted sources. The undo stack is local to one session.

## Muse and privacy

The default is offline. It uses tags, stored patterns and deterministic code. A proposal is always a preview. The network option is for experiments with an endpoint you control or trust. Luna 6 is the first connected preset. Other labels are Astra 6.3, Gemini 4, Local and Custom. These are requested choices. There are no bundled accounts, verified model IDs or claims about provider availability.

Use a full OpenAI-compatible chat completions URL and the actual served model ID. Remote URLs need HTTPS. Local is for loopback. A server must permit requests from the browser’s origin. A file URL often has a null origin. Keep production credentials in a server. The optional session token is for temporary use. The archive and local save omit the endpoint, token and model and reset to offline on load. A connected request can transmit an outline, scene excerpt, one to three deliberately selected ideas and creative instructions. The separate **Write the Almanack at bedtime** option allows a request at sleep using up to 35 recent event descriptions. The script, note text, historical reports and sky are excluded. The game saves a local account first. It keeps that version if the provider fails. Reading the event list lets the player check a generated account. Cancellation, timeouts and invalid responses preserve the draft. Offline fallbacks identify themselves. The tests use simulated provider responses.

## Code and checks

`src/main.js` loads `app.js` directly. `projects.js` manages setup, the play list and access to later views. `studio.css` styles Muse. The UI has its own shadow root. `shelf.js` controls the drawer. `inspirations.js` classifies and ranks entries. `specials.js` adds unlocks. `desk-sound.js` creates the desk sounds. `street.js` imports old material and records events from the walk. `field/` handles discoveries. `reader.js` owns the index and detail. `binding.js` draws the single leaf and the Almanack binding. `almanack.js` draws the spread and the night sky. `skyday.js`, `dispatches.js` and `chronicle.js` separate the sky, historical evidence and the player’s record. `ledger.js` validates the archive and clock. `muse.js` handles offline suggestions and optional model requests.

Run from the root after building. Browser tests use the project's Playwright installation and local browsers. Add `--inspect` to a browser test for review images.

```sh
node tests/writing/ledger.mjs
node tests/writing/tunes.mjs
node tests/writing/trade.mjs
node tests/writing/conversation.mjs
node tests/writing/life.mjs --inspect
node tests/writing/life.mjs --webkit
node tests/writing/chronicle.mjs
node tests/writing/night.mjs
node tests/writing/projects.mjs
node tests/writing/projects.mjs --webkit
node tests/writing/scenes.mjs
node tests/writing/revise.mjs
node tests/writing/scene-flow.mjs --inspect
node tests/writing/specials.mjs
node tests/writing/shelf.mjs --inspect
node tests/writing/shelf.mjs --webkit
node tests/writing/unlocks.mjs
node tests/writing/desk-sound.mjs
node tests/writing/muse.mjs
node tests/writing/field.mjs
node tests/writing/walk.mjs
node tests/writing/lab.mjs
node tests/writing/lab.mjs --webkit
node tests/writing/reader.mjs
node tests/writing/reader.mjs --webkit
```

## Next work

Review the layout, architecture, lighting and movement on the Western Walk, then the river approach. Follow the same residents and saved possessions across districts. Extend collaboration and rehearsal beyond a single pair. Preserve the exact timing of each take. Test authoring with real models after choosing a service and consent flow. Build the public performance, finances and video download after the rehearsal loop works. Continue checking the archive, accessibility and source notes. Keep the illustration survey for a later pass.
