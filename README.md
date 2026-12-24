# Shakespeare in Trouble

[London design and sequence of work](London-plan.md) · [Development log and restart point](Continuity.md)

Explore London and Middlesex in October 1593. Walk from the Little Conduit to St Paul’s, eavesdrop on the crowd, collect gestures and follow a loose printed sheet to the White Greyhound. The game runs in a WebGL 2 browser. It saves your walk in that browser.

![The Little Conduit and St Paul’s from Cheapside](<release/Street life.jpg>)

## Development

Use [`codex/londoners`](https://github.com/benjaminbreen/shakespeare/tree/codex/londoners) for the current game. `main` remains the production branch. Start parallel work from the latest development commit in a separate worktree. Merge reviewed changes back into `codex/londoners` before sharing a playable build.

From a clean checkout, run `npm ci` and `npx playwright install chromium` once. Commit the changes you want to test, then run `npm run checkpoint`. It runs the world and face tests, builds the web and standalone games and checks the camera controls in both. GitHub runs the same checks on pushes and pull requests to the development branch.

Open `release/Shakespeare in Trouble.html` and press **P** to see the version, short commit ID and build time. **+ edits** means the build included local changes. Run `npm run build:verify` to compare the generated pages with the current revision and source files. After changing source or switching branches, rebuild with `npm run build` and reload any open tab.

## Run the game

Use Node.js 22.12 or later in the 22.x series, or Node.js 24. From the repository root run `npm ci` and `npm run dev`. Open the URL Vite prints. To check the production build, run `npm run build:web` followed by `npm run preview`. With the Playwright Chromium browser installed, `npm run test:web` checks that build on a local server.

| Web address | Destination |
| --- | --- |
| `/` | The title screen, then the place last saved, or Bankside on a first visit |
| `/?place=city&room=west` | Little Conduit |
| `/?place=city&room=yard` | Paul’s Churchyard |
| `/?place=city&room=chain` | The South Chain of St Paul’s |
| `/?place=city&room=wharf` | Paul’s Wharf |
| `/?place=helen` | Great St Helen’s, Bishopsgate |
| `/?place=helen&room=chamber` | Will’s room |
| `/?place=helen&room=crosby` | Crosby Place, Bishopsgate Street |
| `/?place=windsor` | Kitchen Court, Windsor Castle |
| `/?place=magpie` | The Magpie, the players’ lodgings |
| `/?place=bank` | Bankside |
| `/rose.html` | The Rose |
| `/lab.html` | Character Lab |
| `/lab.html?street` | Street |
| `/lab.html?workshop` | Workshop |

An address that names a place goes straight there without the title screen.

## Camera

Press **O** and choose **Camera → Camera style**. **Behind Will** follows at street level. **From above** lets you zoom out over the rooftops. **Walks with you**, the one the game starts with, turns as Will changes direction. Press **,** or **.** to cycle through these views. Press **V** or click the eye to toggle first person.

## Gathering ideas

Things with a thought in them glow: a snail, a sheep, a man’s torn glove, the clouds or the moon when Will stands still under them. Blue light is on people who are talking, and red on people who would stop if they saw him. Stand near and press **F**.

- **A thing.** The camera goes in close. Will has the thought that anyone would have. Stay, and he sees a detail. Then choose what it is like, with **1**, **2** or **3**.
- **Two people talking.** The street goes quiet and soft behind them. Press **F** on the line you want to keep. Press it on a later one to change your mind. When people with a secret look round, keep still.

An idea is Common, Distinctive or Brilliant. **F** is the only key that collects one. The screen names one key at a time, for whatever is nearest. A brilliant one comes with the line of Shakespeare’s it might have become. A thing or a talk that gave less than its best can be tried again another time. Better ideas do more for a scene in rehearsal.

Will’s ideas, the street cries and some of the talk are spoken aloud when sound is on. Most talk was reworded in December 2026 and is silent until it is recorded again. Turn the voices off with **Spoken voices** under **Settings → Interface**, or in the guide (**H**). The voices are synthetic. They are heard on the web version, and the offline pages show the words only. See [how ideas work](src/ideas/README.md) and [how the voices were made](scripts/audio/README.md).

## Title, saved games and the clock

The game opens on a title screen over the street: Continue, New game, Saved games and Settings. Press **P** in the game, or click the game’s name, to open it again as a pause screen. The street and the clock stand still while it is open.

The game saves itself as you play. Under Saved games, **Keep this game** stores a named copy, and the list holds twelve. **Load** puts a kept game in play and first keeps a copy of the game it replaces. **New game** does the same. **Save to a file** downloads the whole game as one file and **Open a file** reads one back. A save holds the City walk, the room at St Helen’s, the two households, the writing ledger and the clock. Games saved by earlier builds are taken up on first use.

One clock runs the whole game. It starts at half past nine on 1 October 1593, Old Style. Time passes as Will walks, and work at the desk and the other actions of the writing game spend it. A day lasts an hour of play unless you change **Length of a day** under Settings → Light & weather. The evening light comes on at four and the night at eight. Walking never carries the day past midnight: the next day begins when Will sleeps. **T** holds the morning, sundown or moonlight for a look, and a fourth press gives the hour back to the clock.

## Map and fast travel

Click the compass or press **G** and choose **Map of London**. The street and clock pause while you read. Drag to pan, scroll or pinch to zoom, and press **W** to find Will. Zoom in and select a house with a registered door to see its details. Use **Note** to write on the map. Notes, visits and directions stay with the current layout.

Search for a street or alley by name to highlight its course. Choose one of 60 places on the map or in the list. **Follow on foot** points to the next turn as you walk. **Fast travel** spends the time shown for the journey. Compare London Bridge with a wherry when crossing the Thames. **Full map** includes the country road and the separate Windsor inset. The older local shortcuts in Travel still take you straight to a stop.

Try walking west through Ludgate over the Fleet to the Temple, then return by Fetter Lane, Holborn and Newgate. East of the bridge, walk from Billingsgate through Tower Street to Tower Hill. From Aldgate, Houndsditch leads around the outside of the wall into Spital Fields. Across the river you can go south past the Tabard to St George’s and return by Long Lane, Bermondsey Street and St Olave’s Street.

See the [London plan](src/world/README.md), [street sources](src/london/Sources.md) and [building sources](src/london/Buildings.md). The city is compressed, and many plots and the precise paths through them are imagined. Most of the new houses have closed doors. The game map also has a **Map sources** entry.

## On foot from Cheapside to Stoke Newington

Walk east along Cheapside, away from St Paul’s. The lanes behind the shops rejoin the market at Poultry and Cornhill. Turn north at the covered market and follow the signs through St Helen’s and Spital Fields. Follow the country road through Shacklewell, keeping left of the pond, to reach Stoke Newington. Walk through the arches and over the timber crossings in either direction. **G** still opens Travel.

The connecting streets, market hall and country crossings are imagined, with the distances shortened for play. The game builds the next district as you approach and releases distant streets. It keeps your direction, camera view and time of day as you cross.

## From St Paul’s to the Rose

The City now runs on south of the cathedral. From Paul’s Cross go round the east end of the choir, along the south churchyard and out at the South Chain. Paul’s Chain and Paul’s Wharf Hill run down across Carter Lane, Knightrider Street and Thames Street to the wharf, which lies about ten and a half metres below the churchyard. The stair goes down to a landing at the water. Travel (**G**) has stops at the South Chain and at Paul’s Wharf.

At the foot of the stair press **E** to take a wherry to Bankside. From Bankside’s west stairs the waterman rows either along the bank or back across. On Bankside, walk up the lane to the Rose, which opens inside the game.

Both shores stand in one set of coordinates with one river between them. Bankside can be seen from the wharf and the City from Bankside, and the wherry is rowed the whole way in plain sight, about half a minute from stair to stair. Press **E** aboard the wherry to land at once.

## Out into the country

Every street that leaves London now goes on into the fields, and there is no edge. Walk, ride or swim out on any side. Newington lies at the end of Blackman Street in Southwark, Islington up St John Street, Stepney beyond Whitechapel and Lambeth across St George’s Fields. Past the real villages the country carries on with invented ones. It is made as you go and is the same each time you come back.

Fences and gates can be jumped with **Space**. A hedge has to be walked round, or passed by its gate. Look for sheep and cattle at grass, a scarecrow in the winter corn, a green pond, a mill at work, and London itself seen from the fields. **F** observes them like anything else. See [how the country is made](src/country/README.md) and [what it is based on](src/country/Sources.md).

## Crossing London

From the Crow, follow the wharf east, turn inland at the palace and take Clink Street to London Bridge. For a longer walk, take Rose Alley, go round either side of the playhouse and turn east on Maiden Lane. The cask above a door in the palace yards marks a way through the undercroft to the courtyard. Press **E** at each end. Two inns have working doors into their back lanes.

Walk across the bridge to New Fish Street. Turn west on Thames Street for Paul’s Wharf or continue uphill through the market yards for Poultry and Cornhill. Bishopsgate leads into St Helen’s. The compass opens a map of both banks. **G** opens Travel, with stops at Maiden Lane, Palace yards, the stable yard, London Bridge and Queenhithe.

Step off the quay or jump with **Space**. Steer in the water with the movement keys, hold **Shift** for a faster stroke and release to tread water. Swim between the bridge piers. On the high City bank look for the stone steps at Paul’s Wharf, Queenhithe or Old Swan. Keep moving into a low landing to climb out. The river runs on past London in both directions, and you can swim or walk out along it.

See the [Bankside plan](src/bankside/README.md) and [river streets](src/bridge/README.md) for sources, invented passages and the parts of the town that remain scenery.

The streets, their falls and the named buildings stand where [the route notes](src/south/Route.md) put them. The notes say what each building follows and what is invented. Twelve invented people live on the way down, among them the watermen at the stair, two porters and a proctor with his clerk. [src/world/thames.js](src/world/thames.js) holds where Bankside stands across the river.

## Vercel

[Play Shakespeare in Trouble](https://shakespeare-eta.vercel.app/). The public game follows `main`.

[Import the GitHub repository](https://vercel.com/new) and select `benjaminbreen/shakespeare`. Use the repository root and the `main` branch. [vercel.json](vercel.json) selects Vite, runs `npm ci` and `npm run build:web`, and serves `dist`. The game needs no environment variables or server functions. Each HTML page has its own entry point. Only the hashed files in `/assets/` receive year-long caching. For account setup see [Vercel’s GitHub guide](https://vercel.com/docs/git/vercel-for-github).

## Offline copies

`npm run build` also generates self-contained HTML files in `release/`. Open `The Western Walk.html` there for the current route or `Shakespeare in Trouble.html` for Bankside. Keep the HTML files together for links between scenes. Generated pages, large recordings and local test captures stay out of Git. The game imports the [Rose measurement register](<release/Rose measurements.csv>) at build time.

## Will at home

Open `release/Will at Home.html`, press **J** twice on a London walk, or use **Travel → St Helen’s**. At the start press **E** to examine the evidence for the lodging. Choose **Find the green door** and press **E** again to go upstairs. The door stands in for the stairs. The church is seen from outside. Walk south down Bishopsgate Street to enter Crosby Place.

![Great St Helen’s with the lodging on the left](<release/Great St Helens.jpg>)

Before going up, talk to Alice near the linen. Keep her line, or look at the washing itself to read the parish order. Try the pump opposite. Walk up to the writing table upstairs and press **E**. Write your own lines or copy a remark from the street into the draft. **Look at the page** shows the last few lines on the table. **Download the leaf** saves the full text. Press **Esc** to get up. The draft, local lines and washing choice stay in this browser when it allows local storage. Separate offline files can have separate saves.

![Will with his quill at the casement](<release/Will writing.jpg>)

The tax records associate Shakespeare with St Helen’s in 1597–98. His whereabouts in October 1593 are unknown. We follow Geoffrey Marsh’s proposed site and invent the household, room and conversations. See the evidence for the [lodgings](src/helens/Lodgings.md), [church](src/helens/Church.md) and [gate and Crosby Place](src/helens/Gate.md).

## Crosby Place and Windsor Castle

Open `release/Crosby Place.html` or use **G → St Helen’s → Crosby Place**. Take the arch into the court. Look for the smoking pan beside the coat. **E** handles an object, a door or a conversation. **V** changes the view. Walk through the screen to the high end of the hall.

Use **Z** to creep. Where two people can be heard from behind the cloth, **F** listens to them. **E** at a loose end lets you peep when you are behind the cloth. Press it again to let the hanging fall. Try listening from the other side of the parlour door. For a second way home, go through the parlour and look for the passage to the Close.

Open `release/Windsor Castle.html` or use **G → Windsor Castle**. Travel from London costs four game hours in either direction. At the table by the gate press **E** for the order of the day. This names a person offering an errand and gives the next change of duty. Use **G → The day at court** to consult it anywhere at Windsor. Choose **Wait for Essex** to reach the evening of 13 October.

At half past nine on the first morning, look for Abel Finch in the red cap on the west side of Kitchen Court. Press **Z** to creep near him and **E** to watch his hands. Choose **Keep the mark** when he takes out his letter. Try using what you saw at the door to the Presence Chamber. You can also read the list in the east lodging, earn a recommendation or carry the linen up the servants’ stair.

Between eleven and noon Helen Crosse drinks wine by the Presence Chamber windows. At noon look for Christopher Hales in gold near the chair. Watch his hands and compare his ring with the seal. See the notes on [the jewels](src/houses/Jewels.md) and [the letters and cup](src/houses/Tokens.md).

For a short visit open `release/Essex at Windsor.html`. You start in the gallery beside Elizabeth and Essex at six on 13 October. This page starts afresh on every load and keeps its own temporary book. The two figures are posed. The people around them move and change duties. See [the routine and sources](Windsor-court.md), [the portraits](src/houses/Likenesses.md) and [the six kinds of dress](src/houses/Dress.md).

**N** opens the Notebook. At the desk in Will’s room you can copy lines you heard into your draft. Travel within the same game to keep a single book across locations. See the [measurements, sources and invented encounters](Crosby-and-Windsor.md).

After building, run `node tests/houses.mjs` for both walks, `node tests/court.mjs` for the household and audience and `node tests/hands.mjs` for the seal and ring. Add `--pictures` for views in `review/`. Run `node tests/portrait-preview.mjs` to compare faces. With FFmpeg installed, `node tests/hands-film.mjs --film` records the three encounters in `review/Windsor.mp4`. The floor, sight and sound tests run with `npm run check -- world`.

## The manuscript thief

Try **Z** in a busy part of [Cheapside](<release/The Western Walk.html>), in a shop or at Windsor. Look for a glint on a belt, a table or a scaffold. The place, the day and the owner’s trade help decide what turns up. Empty pockets stay empty for the day. A clerk might carry a sealed letter and a player might have a whole play on him.

Pause a few paces to the side of two neighbours. They may turn to one another and talk about what they’re carrying. Stay out of their sight to hear the answer. Will keeps the exchange in his Notebook. You can also take advantage of the moment when they look away.

The eye names the person who can see Will most clearly. Turn the camera and tap **Q** to cast a pebble into open space. Watch who turns towards the sound. Get close and tap **E** once to reach. Stand up with **Z** to talk or trade as usual.

Once the goods are in hand, get out of sight and put five paces between you and the spot, or crouch still and unseen for three seconds. You can take more on the way. If you are caught within reach, you lose the lot. From a few steps off you keep it and have to get clear. Travel and reload also leave unsecured items behind.

People know only what they saw or were told. A stranger remembers Will’s hat and coat, so change one of them out of sight. Anyone who has met him knows his face. A theft from a person brings the constable, who goes to the spot, asks, and follows the way people point. Walk with a crowd, turn a corner unseen, take a boat or leave the ward. If he takes you, give the goods back, pay, ask a friend to speak for you, run, or lose three hours. Kindnesses are remembered in the same way. See [how trouble works](src/town/trouble.md).

Goods sell for the price shown. Check the purse with **I**. Letters and manuscripts go into the Notebook with the overheard lines. Press **N** to read them or **J** twice to return to St Helen’s and copy them into a draft. A second copy sells for 2d.

### The Magpie

Choose **G → The Magpie** or open [The Magpie](<release/The Magpie.html>). Different companies lodge here. Check the boards, the red hanging and the desk in any order. If the box is locked, slip behind Ned and take the key from his belt or shimmy along the gallery to the spare. Hold sideways to follow the lip around a corner. Bring whatever you want to keep back to the green gate and press **E**. Here everything stays at risk until you leave.

Try the chest for a way up, or take the alley on the right. The diamond marks where Will can land or grab. A percentage appears for uncertain catches. Move closer, square up to the edge or take a run at it. A gold diamond means a sure catch. The open sides of the City scaffolds work the same way.

| Control | Action |
| --- | --- |
| Space | Leap, vault or catch the marked edge. Press once more if Will slips. |
| Movement keys | Hold toward the wall to climb, release to dangle, or move along the edge to shimmy. |
| Space while hanging | Pull up. Hold away from the wall to jump back instead. |
| C | Lower yourself over a lip, catch it just after stepping off, or let go while hanging. |
| Space on the rope | Leap on the forward swing. Wait for the next pass if you miss the moment. |
| Z | Toggle a crouch. Keep still behind the red hanging to overhear the watchman. |
| Q | Throw a pebble while sneaking. In reach of Ned, cut, disarm him from behind or strike from above. |
| X | Lunge. The longer reach costs time to recover. |
| C in a fight | Parry as the blade flashes. Will counters on his own. |
| E | Lift a find, unlock the box or leave through the green gate. |

Ned’s beat changes with the lodgers. The first sound can draw him away. Try the same trick twice in quick succession and he only looks up briefly. The yard, its lodgers, their letters and their plays are fictional.

## Will and the market

On [The Western Walk](<release/The Western Walk.html>), press **I** or tap **Will**. Drag to turn the figure. Select an item to wear, study or use it. The left column shows energy, intoxication and skills. On phones choose **Skills** below the portrait. Use **O → Interface** in the street to choose Overlay, Candle or Paper.

Find the letter sign by the fruit cart in Cheapside. When two merchants there are talking, **F** listens to them. Press **E** to talk to Marco. Learn Italian, keep a line and see it change as you understand more. Look for the mortar for the apothecary, scissors for the clothier, a pear for the grocer, a loaf for the bread seller and a book near St Paul’s. Select **Work** for earnings. Try for a tip by catching three stars with a tap or Space. See [Will and the market](src/writing/README.md#will-and-the-market) for the full route.

## Notebook and Almanack

**N** opens the Notebook over your current view. It is one list with the best ideas first. Search and filters appear once there are twenty. Choose an idea, then use any arrow key or swipe to leaf through the rest. The book symbol switches the detail to paper. **U** picks three ideas that go together. Press **Enter** and they become a scene for two players on the stage. For a longer play, press **U**, then **Plays**. Choose **New play** or resume a draft. Confirm title, genre, setting, then the question and predicament. The five acts and **Scenes** follow. Give a scene an action and name a role to open **Lines**.

Inside Muse, click Will’s portrait for more room. Hover or use Space to inspect an idea. Filter by rarity and subject. Shift-click or tap **+** to combine up to three entries. **?** shows clues to Brilliant finds. Better ideas, and ideas that belong together, raise the score of a scene.

**Y → Sleep until morning** closes the day. You can also sleep by the bed in [Will at Home](<release/Will at Home.html>). The Almanack opens with Will’s account, a wheel of the Sun and Moon, and a dated, linked news item. Choose **Events** to check the account. Open **N → Almanack** to revisit it. The game works offline. See [the writing guide](src/writing/README.md) for sources, optional model settings and save behaviour.

## Sound on the London walks

Walk, turn or tap the game to start the audio. **M** or the note icon mutes and resumes it. **H** opens the Guide. Set **Footsteps & actions**, **Surroundings**, **Voices** and **Music** separately. Use **Next song** to skip ahead. The browser remembers the sliders and mute setting where storage is available. Browser storage can differ between offline files.

The game plays twelve original pieces in a different order on each walk. The first choice depends on the place, the hour and what Will is doing. A piece can continue across a threshold. Between pieces the street has 38–80 seconds to itself. A local performance quiets the walking music.

| Place or occasion | Music |
| --- | --- |
| St Helen’s and quiet rooms | The Green Casement |
| The City and the cathedral precinct | The Draper’s Galliard, Paul’s Chain |
| Bankside and the Thames | Two Oars to Bankside, A Penny for the Crossing |
| The fields and villages | The Last Swallow |
| The playhouse in October | The Empty Rose |
| A tavern | The Ordinary |
| Windsor | The Fourth Part Denied |
| The Magpie | The Magpie |
| The streets after dark | The Night Watch |
| Writing | A Fair Copy |

Listen for a smith through an open door, ropes and birds at the wharf and the nearest church bell. Turn as a seller passes. On Cheapside, listen to Ned and Rose, then follow the jingle of the stolen purse. At Paul’s Head pay attention to the glasses. In the Rose, switch between October and February to hear the difference an audience makes.

### Tunes for a play

Will can collect seven tunes, even with sound muted. The singers teach him *A King in Pawn*. Ride a wherry for *A Penny for the Crossing*, linger in the Crow for *The Ordinary* or at Paul’s Head for *The Carman’s Whistle*. Try the writing desk at St Helen’s for *The Green Casement*. Ask Ruth Saye at Windsor for the fourth part of her father’s air. Buy *A ballad of two wives* for 2d from Ruth in Paul’s Churchyard for *Greensleeves*.

Open **N → Tunes** and choose **Listen** or **Write a scene**. In **Lines**, choose **＋ Music**. Write a verse or try a suggestion. A song in rehearsal has instrumental accompaniment and timed words on screen. The same air can bring a player on or accompany a dance. See the [writing guide](src/writing/README.md#tunes).

The game includes [two adapted historical tunes and synthesized street voices](public/art/calls.txt). The [original instruments](public/art/instruments.txt) and [additional recordings](public/art/consort.txt) include a harpsichord lute stop for the lute and a plucked psaltery for the cittern. The [footsteps](public/art/footwork.txt) and [sounds of London](public/art/london.txt) include field recordings shared with Young Darwin. The bell pitches, performances and street scenes are imagined.

## Street life and movement

[Morning](<release/Street life.jpg>) · [Sundown](<release/Goldsmiths at sundown.jpg>) · [Rain](<release/Rain on Cheapside.jpg>)

Will and the people in the street stand with their weight over their shoes. Watch from the side as a heel takes weight, the sole flattens, then the heel rolls up. Space uses the current step, speed, load and nearby obstacles. Try it at rest, on a walk, in a sprint, carrying a barrel, approaching the chest and leaving the scaffold. A slip off the edge and a deliberate leap look different.

In the street the camera keeps your heading as you pass a doorway or tree. It moves closer to Will when something blocks the view and eases back when the way clears. In a very tight space Will disappears until there is room to see him again. Press **V** to switch views yourself. Under **O → Camera**, choose **Swing round** to allow a small turn around obstacles, or **See through Will’s eyes** for an automatic first-person view in tight spaces.

Indoors the camera keeps one distance and leans towards the middle of the room. It may stand outside the walls. A wall or ceiling it has passed is not drawn, and what lies beyond the room is dark. It moves in front of a press or a bed’s hangings where there is space, and otherwise a soft gap opens in them, wide near the camera and closing in around Will. `src/places/shell.js` says where the inner faces of a room are, `src/game/room-view.js` frames it and `src/world/cutaway.js` leaves out the walls. A new kind of room needs a `shell` from its place (see `src/places/place.js`). The playwright’s chamber at the Magpie has none, because the watchman’s camera looks after it.

The camera follows Will in one of three styles. Press **.** or **,** to step through them, or choose one under **O → Camera**. **Behind Will** is the plain follow camera described above. **From above** stands higher and farther back. Scroll out past the farthest distance and it climbs over the rooftops and looks down on the streets, with a gold ring to mark Will. Up there, drag to turn the view or to lean it between straight down and a slanting view across the roofs. Scroll in to come back down. Under a roof the camera returns to Will by itself and looks down into the open room. **Walks with you** is the default. It turns the view towards the way Will is walking, so A and D take him round a corner without a drag. It stands low and close in a lane and higher and farther back in a wide street. A drag takes over at once, and backing away does not turn the view. In both of these styles the camera drops lower when an awning or a sign comes between it and Will, and rises again once he has walked on. This needs the full graphics setting. **−** and **=** zoom as the wheel does, and two fingers pinch to zoom on a touch screen.

Turn around at the Little Conduit to see sunlight across the paving. **T** changes the hour and **B** changes the weather. The street lights reflect in wet paving. Under **H**, “Use lighter graphics” skips the atmospheric effects, reflections on paving and screen-space contact shadows, and reduces the resolution limit.

**Start at G → Little Conduit** if a saved walk opens elsewhere. Look right for two small barrels and a broom. To the left a cat watches the pigeons from a low chest. Beyond the chest is a ladder up to a working platform. Turn the view with the mouse or a drag on the screen.

| Control | Action |
| --- | --- |
| WASD or arrows | Walk and turn |
| Shift | Sprint. Reverse direction sharply to skid. |
| Space | Jump, catch a ledge, pull up or push away from a ladder |
| E | Use a ladder, pick up a loose object or interact with someone nearby |
| Q or a short click or tap | Throw a barrel, thrust a pike or swing a broom or cudgel |
| C | Put down an object, lower yourself from a ledge or let go |
| V | Switch between first and third person |
| . and , | Change how the camera follows Will |

A dotted arc shows the approximate first landing of a barrel. People and other barrels can change its path. A hand on an object keeps it out of the way of idle gestures. Put the object down before climbing. Walk off a board to drop, jump from its edge, or use E again beside the top rung. On touch screens use the jump button and the action buttons that appear when carrying something.

Look for loose deliveries beside shops and stalls. Walk into a cask or packing crate and keep pressing forward. Will braces his hands against it. Catch the rim at a run and the cask can spin aside or knock another load along. Small barrels can tip and roll. In a shop, brush past a loose stool to turn it on the floor. Benches, occupied seats and stacked crates stay put.

You can carry a tool or small barrel through a gate on foot. If you leave it on another street, look for it there when you return. Large deliveries stay on their own stretch of ground. The [object guide](src/things/README.md) explains how the game chooses what can move.

Will’s head and eyes follow the view, as far as the shoulder. People within a few steps look at him as he passes. Eyelids rest lower and drop further on a downward look. Eyes hold on a point and jump to the next. In a conversation the speaker’s mouth follows the line on screen: it opens once for each syllable, rests at commas and full stops, and closes when the line is done. The background goes out of focus behind the speaker. Left standing, a figure settles onto one leg and changes after a while, and Will looks about, feels for his satchel or strokes his beard. Hands hang with the fingers curled. On St Helen’s, Bankside and the country walks Will now leans into a start, banks into a turn and lets the satchel swing, as he already did in the City. Each of these has a line on the Movement page of the settings.

Will’s satchel hangs by its strap and moves by its own weight. It swings as he walks, lifts when he drops off a wall and floats beside him when he swims. After a run of seven seconds or so he bends to get his breath. If he goes into the river he comes out soaked. His clothes darken and shine, water drips from his cuffs and hems, and he leaves wet footprints. He shakes his head and wrings out his doublet when he stops, and people remark on it. He is dry in about four minutes, sooner indoors. Rain wets him more slowly.

Run into someone with a basket, a pail or an armful of books and they will drop it. The things roll, scatter or float away, and their owner stoops to gather them. Pick one up and take it back to its owner with **E**. A startled dog drops its bone, a cat its fish and a pack horse some of its load. A walk past someone does not knock anything down.

At night the lantern flames waver, and the lit windows of the lower floors throw a warm patch on the paving. Hanging signs swing in the wind, and swing further in rain. A run or a landing raises a puff of dust on dry ground and a splash in rain. A walker still puts the pigeons up one at a time, and a runner puts up the whole group. The settings for these are on the Movement and Light pages. “As before” in the presets turns off the head and eye movement, the standing pose, the speaking mouth, the focus, the flicker, the window light, the dust and the swing of the signs. It leaves the lean, the satchel, the idle habits and the pigeons as they are.

Jumps and sprint reversals work on the ordinary walks, including Bankside. Look for the three scaffold ladders and five low chests in the City. The laboratory and the Rose retain their own controls.

## Doors and windows

Look for The Sun on the Bankside wharf. When the door stands open, walk straight in. At a closed door press **E** to try the latch. The rooms behind ordinary street fronts keep the same layout and furnishings each time you return to that address. Inside, look around and press **E** to examine the work on the table.

Most homes are locked. Shops open at seven in the morning, bakers at six. Both close at six in the evening. Alehouses open at six and stay open until midnight. These hours are game rules. The White Greyhound and other story locations keep their own arrangements.

Pick up a pike or barrel with **E**, face the door and press **Q**. A broken latch stays broken in a saved game. For a quieter way in, leave both hands free and face the ledge above the front window. Catch it with **Space**, shimmy into position and press **E**. If you have climbed onto the ledge, press **C** to lower yourself first. Turn towards the door from inside and press **E** to unbolt it.

## Inside a house

Approach a stair or ladder and press **E**. A house may have several chambers, a garret and a roof hatch. Look for the climb prompt by a first-floor window. Some open onto the ledge or a small balcony. **E** takes you back in.

Face a loose object and use the displayed key to take it. **Q** throws it and **C** puts it down. With empty hands, press **Q** beside a light table to overturn it. A sprint can also knock it over. A writing desk or shop counter stays in place.

**Q** swings a burning log. Holding one too long burns Will's hand. A flame touching a hanging can set it alight. Wood catches more slowly. Smother a small fire up close or throw a full jug at it. A fire can reach the next floor along the timbers. Fires pause when the house leaves the active area.

Look for **Sit down**, **Open chest** or **Lie down**. Move to get up. Choosing **Sleep until morning** closes the day, opens the Almanack and restores six hearts. Below three hearts the meter stays on screen. At zero, Will comes round at a starting point with three hearts.

## What the pointer names

Point at a person, an animal, a plant or an object and a short note says what it is. Click to keep the note open, so that its link can be followed. Click again or press Escape to let it go. On a touch screen, tap the thing. With a broom or cudgel in hand a click still swings it. The General page of the settings can cut the notes down to names, or turn them off.

Every book is one edition of one title that was in print by October 1593. The game picks it by where the book sits and how tall it is drawn, so a tall spine is a folio and a small one an octavo, and the same place on a shelf always holds the same book. The note gives the author, the imprint, the format, the Short Title Catalogue number where there is one, and a link to page images of a copy of that edition. Most of the scans are on the Internet Archive, many of them from microfilm. The 70 titles are in [src/things/booklist.js](src/things/booklist.js). The list was made in December 2026. Every link was opened, and the title and imprint were read from the title page of the scan or from the holding library’s record. The catalogue numbers and formats come from the Universal Short Title Catalogue or the library record and have not been checked against the English Short Title Catalogue. Six entries have no number and two have no format, because these could not be settled. The notes on each book are short statements of common knowledge about it and have not been checked against a source one by one.

Trees, hedges, climbers, garden beds and pot herbs are named by species, with the Latin name. Food on the stalls, casks, cloth, plate, lanterns, firewood and the things on Will’s desk have notes too. These are in [src/things/catalogue.js](src/things/catalogue.js). People show their name, their trade and what the walk already knows about them. The open-field strips beyond the villages are part of the ground and are not named.

To give a piece of scenery a note, call `mark(b, x, y, z, radius, thing)` from [src/things/labels.js](src/things/labels.js) where it is built. Things that move are listed through `watch()`. In the page, `gameThings.at(x, y)` returns what the game takes a point of the window to be.

## The Western Walk

[Historical notes](London-sources.md#the-western-walk) · [Restart notes for development](Continuity.md)

[Goldsmiths’ Row](<release/Goldsmiths Row.jpg>) · [The approach to the Little Conduit](<release/Little Conduit.jpg>) · [The cathedral and pulpit](release/Pauls.jpg)

Head west towards St Michael’s. A loose sheet blows towards the conduit. Get close and press **E** to catch it or pick it up. You can return it to Peter in the churchyard. Watch Luke fill his tankard and follow him back to the shop. Take either fork at the conduit. The arch underneath the church tower is a public passage.

Look for Paul’s Cross in front of the cathedral and listen for a memory of last month’s sermon. Across the yard a white greyhound on a red sign marks the shop. Walk inside, press **E** and try the phrase in the dedication as a plot, character or line. **N → Ideas** keeps your selection. Choose an entry to use it in Muse.

**G** opens travel, including the conduit, yard, cathedral and shop shortcuts. The City saves automatically in the current browser where local storage is available. The game resumes that layout on your next visit. File URLs may have separate storage for each standalone page. **G → New morning** lets you restart that layout. Gestures have their own notebook.

### Two cups at Paul’s Chain

Open [The White Greyhound](<release/White Greyhound.html>) or choose **G → Cheapside → The White Greyhound**. Press **E** at the door. At the counter, look for the printer’s anchor. Turn back to the daybook by the window or go round the right end of the counter to Judith Bell’s bench. One sheet there makes an eight-page book. Look at the green pamphlet before you leave.

Follow the churchyard round to the south side of St Paul’s or use **G → Cheapside → Paul’s Head**. To carry discoveries across the two addresses in the offline game, stay in the same tab and use **G**. You can also start at [Paul’s Head](<release/Pauls Head.html>) without visiting the shop.

Read the bill, look at the throw on the tables board or follow the serving passage through the right arch. Press **E** at the hatch. The bargain can end several ways. The glasses, the drawer and Judith tell you what happened. **N** opens your Notebook. **G → New morning** restores the two cups when you restart this walk.

[The shop and the books](src/west/Greyhound.md) · [The tavern and its glassware](src/south/Vintner.md) · [The sites and the invented encounter](London-sources.md#at-the-white-greyhound)

## A day in Cheapside

[Read the historical notes](London-sources.md#people-in-cheapside)

Linger near the two singers. Watch the clerk’s red purse. The story plays out in the street whether you intervene or walk away. If you lose the trail, ask the singers or whistle. The little purse in the corner opens a hint. You can ask Ned for an encore after returning the purse.

A few things to try away from the crowd

- Talk to Joan by the apples or Miles by the silver. Take a side in their quarrel and come back to see what changed.
- Tell Ned what his king should wear. Stay near people he knows and listen for your words to change as the story travels.
- Follow Tom and Agnes to the two shops. Aim at a door to enter, then use E to examine an object.
- Run into someone and see what they have to say to you later.

| Key | Action in Cheapside |
| --- | --- |
| WASD, Shift, drag | Walk, run, look |
| E | Speak, intervene, enter, inspect, climb or pick up |
| X | Whistle for Patch |
| F | Observe what glows, or stop and listen |
| N | Open the Notebook |
| M | Mute or resume sound. H opens the mixer. Speech is subtitled. |
| T | Switch between market morning, sundown and moonlight |

The morning cast now includes the 28 original townspeople and 26 more on the western route. There are 19 households. Twelve more invented people in six households keep to the way down to Paul’s Wharf. Friends stop and talk, remember visits and spread rumours. The city save keeps up to 64 distinct lines. The Notebook also preserves the lines it has collected across walks. The incident pauses when you leave the City or open a panel. It continues while you walk between the market and the cathedral. The older film shows the original market.

Gestures use browser storage where available. To carry them to the lab, open N → Gestures and save a copy. Open The Street and use Load notebook. File URLs can have separate storage. Replays use the recorded movement of the pair on a clear section of the street. Occupational props and the rest of the crowd are left out.

## London and environs

[Read the location and object notes](London-sources.md)

Both the original game and the Cheapside start include all the walks. Press **G** or tap **Travel**. Choose the name of a place to visit its street, or a trade to start facing its door. Walk through or use **E**. Inside, **E** examines an object and opens its source note. At a landmark the same key opens the historical entry. The link in each entry uses the web. The walk and downloadable location notes work offline.

| Key | Destination or action |
| --- | --- |
| 1 | Bankside, the Crow and the river |
| 7 | Cheapside, stationer, mercer, the White Greyhound and Paul’s Head |
| 8 | Spital Fields, weaver and bakehouse |
| 9 | Stoke Newington, alehouse and dairy |
| 0 | Shacklewell, dairy and bakehouse |
| J, twice | St Helen’s, Will’s room, churchyard and Bishopsgate |
| T | Daylight, sundown, moonlight |
| B | Clear weather, mist, rain |

**Vary the streets** varies the scenery in the five locations outside the original Bankside walk. To revisit a layout, type its number and choose **Use layout**. **Original** restores 1593. A layout number controls the parcel widths, building designs, stock and planting where the plan allows them to vary. It leaves the historical landmarks, routes to the doors and the original Bankside walk in place. Follow the streets between districts. Many shops and houses have working doors, and some have a second entrance from a yard. Opening hours and locks vary.

## The Rose

Open `/rose.html` or press R twice while exploring Bankside. The southern end of the lane also offers the trip. From the game the Rose opens over the street in the same page, and Controls (**H**) → Return goes back to where Will stood. From Character Lab use Files → Visit the Rose as this figure. `/rose.html` is the same theatre as a page of its own. Links between pages need the HTML files to stay together. If a browser has an older copy of the game open, reload that tab to get the new route.

[Check the sources](Rose-records.md) · [Download the measurement register](<release/Rose measurements.csv>)

The model follows the second Rose on Bankside. Choose **October** to visit the empty playhouse. Choose **1 February** to see an imagined distribution of spectators and two players on the date of a receipt for *The Jew of Malta*. Both use the same building. Individual gestures, lighting and costumes are interpretive. The audience murmurs, laughs and falls quiet. The players do not perform a complete play. Use **M** for sound. The historic break in the receipts and the limits of the evidence for the visit are discussed in the source notes.

| Control | Action |
| --- | --- |
| WASD, Shift, drag, scroll | Walk, run, turn and zoom. In Above and Footings use A and D to orbit, W and S to zoom. |
| 1–8 | Yard, stage, tiring house, west entry, gallery, lane, aerial view and a relief of the footings |
| E | Take the action offered. Changes between some platforms, rows and floors use a jump between viewpoints. |
| C | Inspect features. The notes distinguish physical finds, documents and proposals. |
| P | Compare selected excavation traces with the completed plan, switch the width of the stage or select a destination. |
| I | Browse and download the sources and model measurements. |
| H | Open Controls, change the number of tiers, try the wider stage or return to Bankside. |
| V, T, F | Change perspective, compare lighting and hide the controls |

The original printed plan has about 10.7 pixels per metre. The excavation stopped short of the full footprint. Numerals in the model represent calculated dimensions, with a precision limited by their sources. The elevation, roof and decoration are much less certain than the surviving ground features. Footings is a diagram in relief. The model allows testing sightlines at two and three levels and two readings of the stage width. This comparison does not settle those questions. The neighbouring buildings outside the plot provide scenery.

## Character Lab

Open `/lab.html` or choose Character Lab from the game’s guide.

- In Lineup, click a figure to work on it. Use the group arrows for the next five. Drag to turn them all. Change the pose or the light in the bar below their feet. Select Silhouette to study proportions.
- Choose Body, Face or Clothing, then Variations. This keeps the two other sets of controls fixed. Click a version to keep it. New four gives you another set.
- In Compare, the left figure comes from the original generator. Pin current replaces it with your own reference. Select Original to go back.
- Try in Bankside lets the selected character stand in for Will. The dialogue and the other characters still use the original roles. Use Files → Walk with edited cast to see every edited character in their usual role.
- The lab saves to browser storage when available. Under Files you can save the view or a portrait sheet as PNG, save and reload character or cast settings as JSON, and restore all fifteen starting figures. Reset affects only the selected person. You can undo a reset.
- Keys 1–6 change views. Left and right select people. F switches between portraits and full length. Space pauses and 0 turns everyone to the front.

Choose Files → Save cast by height to export a full-length comparison at a single scale. The revised starting cast spans 143–185 cm. The variations generator favours shorter and middle builds and keeps some long, lean outliers. The Height slider covers 134–193 cm. A previously saved cast keeps its old settings. Save your custom cast under Files before using Restore starting cast if you want to compare both.

Age and height are nominal design values. The other body and face sliders measure differences from the base figure. Clothes have fitted geometry and joint weights. Extreme proportions can still make arms and cloth overlap, particularly in a run or on the boat. The clothing cuts use two underlying patterns, divided between hose and long skirts.

### Comparing portraits

Run `node tests/portraits.mjs` to see the same 48 Londoners in profile without hair or hats, then dressed from the front and at a three-quarter turn. The sheets and settings go in `review/portraits/`. Each picture gives the person's seed. The original settings are in `tests/fixtures/portraits.json` so changes to the street population leave the comparison intact.

- `node tests/portraits.mjs --seeds 3087,16974,29318 --fine --expressions --views dressed-front --out review/acting` shows each person at rest, smiling, wary, speaking and blinking.
- `node tests/portraits.mjs --live 200 --batch 40 --out review/street-portraits` draws 200 people with the current generator. Use `--input review/street-portraits/profiles.json` in place of `--live 200` to revisit that group.
- `node tests/faces.mjs` checks eye spacing and other proportions on 10,000 people and compares the geometry of a smaller group at both detail settings.

## The Workshop

Open `/lab.html?workshop` or choose Workshop (6) in Character Lab.

Will has a king at his own gate and a porter who wants to see the crown. In **Your lines**, write the king’s first reply and the one that replaces it. Both can be up to 32 characters long. The quill follows the strokes of the letters. Switch to Page to see the changes, Hands to follow the quill into the inkwell and Face to catch Will trying out the line. The reading is silent. The desk sequence stops after 24 seconds. **Save page** downloads a PNG of the sheet at the current instant, including any crossings-out.

**Trades** also offers embroidering linen, throwing a pot, sewing a bookbinding, kneading bread, pulling a woodcut, grinding herbs, painting a miniature, pouring ale, weighing coins and rolling pastry. The other trades repeat. The pin beside the actor keeps one person at the bench as you change trades. Edit opens Solo for costume, face and body changes.

Choose a cue to play from that point. The small quill beside a cue saves it. In **Saved**, choose a movement to repeat it or change the actor and select **Rehearse as**. This collection keeps the role, action and lines in the current browser, separately from the Street notebook. It uses the current appearance of each cast member. Browsers may give each local HTML file its own storage.

| Control | Action |
| --- | --- |
| Drag, scroll, 0 | Orbit, zoom and return to the room view |
| Q, E | Previous or next trade |
| Left, right | Previous or next cue |
| Space, period, R | Pause or resume, step forward, restart the sequence |
| G | Save or remove the current gesture |
| T, M | Change the light, toggle tool sounds |

The room and movements are invented studies. Tools and work surfaces move with the figure’s height. Some sleeves may still pass through a prop, and the cup can miss the mouth on unusual faces. Will’s little exchange continues Ned’s idea in Bankside. The handwriting is original. For period examples see the [Beauchesne and Baildon copybook](https://www.multipal.fr/fr/palaeography/documents/371/).

## The Street

Open `/lab.html?street` or choose Street (5) in Character Lab.

Walk straight ahead with W to meet the crowd. Speed, approach, stance, build and carried books change how the characters recover. A light brush can turn a shoulder. Running into John can send Will sideways. Street is a controlled movement study on a short stretch of lane. It shares its movement and contact calculations with the townspeople in the game.

| Control | Action |
| --- | --- |
| WASD or arrows, Shift | Walk and run. Moving takes over from an automatic test. |
| Drag, scroll, 0 | Orbit, adjust camera distance and reset the view |
| B or Bump | Repeat the selected pairing, pace and contact angle |
| Run & turn | Sprint, stop, turn around and return |
| P or Plant marks | Show the supporting shoes, including under long skirts |
| Space, period | Pause or resume, advance one simulation tick |
| G or quill | Keep the latest reaction. The list also lets you choose earlier encounters. |
| R or Replay | Review both figures. Drag the timeline to inspect a moment. |
| Back or Escape | Return from the replay |
| T, M | Cycle daylight, dusk and night. Toggle footstep and contact sounds. |
| X | Start the free walk again |

Use the stick and Run toggle on a touch screen. The three playback rates apply to both live motion and replays. Try quarter speed on a left or right shoulder bump. Select a figure in Walk as and open the notebook. Replay shows the original pair. Cast puts the selected figure in the other person's part with that character’s movement and timing.

The notebook stores movement samples, the two designs and the signals that drive a reaction. It recalculates the feet and fabric during replay, so small details can differ. A saved gesture can be performed by another figure, including someone of a different height. This version collects bump reactions. It has no script editor yet. The cast and notebook use local browser storage where available. Some browsers keep separate storage for each local file. Use Save notebook and Load notebook to transfer the gestures, and Files to transfer the cast.

The gesture names describe the game's interpretations. The movement system uses stylized responses with fixed steps, leg and arm positioning, and flexible garment panels. In extreme poses cloth can still overlap or bend sharply. Plant marks report the foot solver’s contact state.

### Sources for the figures

The casting choices are fictional. Surviving clothes inform the cuts and colors. The [London Museum caps](https://www.londonmuseum.org.uk/collections/v/object-92084/cap/) and [second cap entry](https://www.londonmuseum.org.uk/collections/v/object-440380/cap/) describe the range of knitted headwear. The [leather jerkin](https://www.londonmuseum.org.uk/collections/v/object-118831/jerkin/) is an earlier example from about 1555–65. The Met’s [coif entry](https://www.metmuseum.org/art/collection/search/228951) discusses plain linen versions and more elaborate embroidery. An [extract from Greene’s 1592 satire](https://www.gutenberg.org/cache/epub/31151/pg31151-images.html#:~:text=I%20espied%20far%20off) suggests how much wear a seemingly fine outfit could show.

## A short walk

Follow the street to the river. On your left is Ned in a blue doublet. Talk to him and try his second line. The door beneath the painted crow leads to a room with a hearth and an open book. Read the book, then check the guide to see what Will remembers.

At the end of the pier, ask for a wherry. The boat carries you to a second landing on the same bank. You can look around on the way, ride back, or follow the wharf home.

| Control | Action |
| --- | --- |
| WASD, Shift | Walk, run |
| Drag, scroll | Turn the camera, adjust third-person distance |
| Left and right arrows | Turn |
| V | Switch between first and third person |
| . and , | Change how the camera follows Will |
| E | Talk, read, board or skip to the landing |
| T | Cycle afternoon, sunset and moonlight |
| M | Mute or resume sound |
| Esc or P | Pause and saved games |
| H | Guide, historical sources and graphics setting |
| F | Observe what glows, or stop and listen |
| \\ | Hide or restore the interface |
| 1–6 | Lane, inn, pier, bridge view, reverse view, Will’s portrait |

On a touch screen use the left stick and drag elsewhere to look. Tap the prompt to interact. Landscape gives the best view.

## Evidence and invention

The London skyline is an interpretation. Both shores are playable. The river bends and changes width, the bridge is shortened and the furthest rooftops are scenery. The Crow, its neighborhood, the people and the dialogue are fictional. Will’s appearance and his presence in London this autumn are conjectural.

- [Norden’s London, 1593](https://collections.soane.org/ARC15852) gives the period setting.
- [Henslowe to Alleyn, 28 September 1593](https://henslowe-alleyn.org.uk/catalogue/mss-1/article-014/) is the source for the report about Pembroke’s Men pawning their clothes. Ned’s proposed scene is invented.
- [Golding’s Ovid, printed in London in 1593](https://catalog.folger.edu/record/400620) is represented by a newly drawn book. The brief quotation from Book IV follows the [modernized extract printed by Shakespeare’s Globe](https://cdn.shakespearesglobe.com/uploads/2020/06/AMSND-Programme-for-digital-release-2.pdf#page=5).

Bankside tests movement, art direction, lighting and encounters. The two memories last for the current session. The Workshop plays a short writing scene. At St Helen’s you can write and export a draft. There is no live language model or staging of a player’s text. There is no unpublished archival material in the game.

## Development

Run `node tests/camera.mjs` to check the view at a shop door, a wall, a tree and a window, and the three camera styles. `node tests/world/camera-styles.mjs` checks their sums without a browser. `node tests/indoors.mjs` turns the view right round in twenty-six places indoors and reads the picture to see that nothing covers Will. Add `--file` after a build to check the standalone game. Run `node tests/finish.mjs` to check for dark outlines on the street and bright edges against the sky. The test also checks that a nearby surface can still receive a contact shadow.

Run `node tests/magpie.mjs` to play two routes through to the gate with the ordinary controls. Run `node tests/light-fingers.mjs` for the shops, street, overheard lines, palace and watchman’s key. Add `--file` for the offline build. Run `node tests/scaffold-grab.mjs` for the Cheapside ledges. The tests for belongings, sight, hand contact, slips, rope timing and dagger combat run with `npm run check -- world`.

`npm run build` and then `npm run check` runs every check, one line for each, in seven groups: world, writing, walk, city, plays, rose and figures. `npm run check -- world plays` runs the named groups and `npm run check -- --list` shows what is in each. The output of each check is kept in `review/checks/`. The paragraphs below describe the checks one by one.

For a quick playtest without a build, run `npm run play -- tests/plays/home.play`, `tests/plays/city.play` or `tests/plays/looks.play`. Each script starts the dev server, plays with the ordinary keys and mouse at fixed time steps, checks what it expects and saves stills and contact sheets in `review/play`. The first two take a few seconds. `looks.play` makes reference sheets of Will, the street faces, the walk and run, and each light and weather. To try things by hand, run `npm run play -- serve` in one terminal and send commands from another, for example `npm run play -- do "open city west; goto Cicely; use; shot talk"`. `npm run play -- help` lists the commands. Add `--built` to play the production build in `dist`, `--file "release/Will at Home.html"` for a standalone page, or `--webkit`. The commands live in [tests/play.mjs](tests/play.mjs). [tests/kit.mjs](tests/kit.mjs) holds the browser session for other test scripts to import.

Press O in the game, or the cog, for the settings: camera, figures, movement, skin and cloth, light and weather, picture, and the look of the menus. Changes show at once and are kept in the browser. A change to how figures are modelled waits for “Rebuild now”, which reloads the walk and puts Will back where he stood. The menu has three themes, chosen on its General page, which also dress the Travel, Guide and conversation panels. Overlay sets the lines over the street in the manner of the game’s own signs. Candle darkens the screen to one flame, and thins the dark while a value changes. Paper is a printed sheet with the values written in. In each, the arrow keys move between lines and change a choice, and Page Up and Page Down change the page. The settings are listed in [src/settings.js](src/settings.js) and the menu is [src/menu.js](src/menu.js). Scripts can use `gameSettings.describe()`, `gameSettings.set('camera.fov', 60)`, `gameSettings.preset('classic')` and `gameSettings.apply()` in the page, or put `?set=camera.fov=60;light.lamps=2` in the address. In a playtest, the commands are `setting`, `settings`, `preset` and `menu`; `hover`, `focus`, `press` and `pause` work the menu as a player would, and `see` checks an expression in the page. `npm run play -- tests/plays/settings.play` photographs the menu in each theme. `things`, `over`, `point`, `tip` and `keep` work the pointer notes: `over marigold` puts the pointer on the nearest one in view and prints its note. `npm run play -- tests/plays/things.play` checks the notes, a book and its link, the turn of Will’s head and a conversation.

Run `node tests/score.mjs` to render each piece, check its level and test the rests and sequence. Add `export` for all twelve recordings. After a build, `node tests/sound-scenes.mjs` records the Cheapside singers and Ruth Saye, then checks both taverns and collecting a tune while muted. Run `node tests/hearing.mjs` to render a 42-second listening test with the game’s movement and writing animations. Add `live` to test the sound controls in a running browser, or `webkit` to select WebKit. The listening test uses fixed time steps and moves Will between locations. It needs FFmpeg. Local recordings go in `review/`.

Run `node tests/home.mjs` after building to check the gate, room, neighbours, parish evidence, writing desk, download and saved draft. Add `webkit` to use WebKit. The test writes stills to `review/`.

Read the [plan](London-plan.md) and [current log](Continuity.md) before making changes. After a build, run `node tests/west.mjs flow` and `node tests/west.mjs flow webkit` to test the passage, printed sheet, pursuit, saved walk, shop, sermon, repeated trips and phone views. Each writes the active collision map to review. Then run `node tests/continuity.mjs` for saved game state and `node tests/west-paths.mjs --bounds` to traverse the roads from Cheapside on foot. `node tests/west.mjs` captures street views. `node tests/west-film.mjs video` makes the short film with sound.

Run `node tests/agility.mjs` and `node tests/agility.mjs webkit` for jumps, skid turns, the ladder, the barrel, the broom, the phone layout and save recovery. `node tests/gait.mjs` checks the rendered soles, posture, elbow movement and recovery. `node tests/leaps.mjs` checks the transitions into and out of eight kinds of jump and fall. After generating the collision map with the western walk test, run `node tests/props.mjs` for grip, throw, collision, roll and inventory tests. `node tests/agility-film.mjs video` makes the clip from the game with a mix of player and side cameras.

Run `node tests/light.mjs` to compare lighting at several positions and check the control labels and the two graphics settings. The images are saved in review. To rebuild the visual comparison, use `node tests/light.mjs before review/prior.html stills`, `node tests/light.mjs after` and `node tests/light-table.mjs`. For a timing comparison, put an older standalone Western Walk build in review/prior.html and run `node tests/light.mjs latest "release/The Western Walk.html" bench vs review/prior.html`. The test alternates the two versions in the same browser at 1336 × 800, renders eight frames at a time and reads a pixel to wait for completion. This measures the cost of one camera view in a controlled run. It does not measure delivered frames per second across the city.

Run `node tests/cheap.mjs` after building to check market conversations, the chase, gestures, time changes, navigation and phone views. That test records the active collision bounds in review. Run `node tests/cheap-flow.mjs` next for five simulated minutes of pedestrian traffic and five additional chase variations on that plan. Use `node tests/cheap-film.mjs video` with FFmpeg to render the tour with staged cameras and the game’s audio. The market scripts live in [src/cheap](src/cheap/). They share the Street lab’s fixed-step collisions, foot placement, costume motion and gesture format.

Run `npm ci` and `npm run dev`. Run `npm run build` for the web build and the standalone HTML files. The browser checks use Playwright with its installed browsers. Run `npm test`, `node tests/walk.mjs route` or `node tests/walk.mjs webkit`. Run `node tests/lab.mjs` or `node tests/lab.mjs webkit` to check the lab and the transfer to Bankside. These write images into `review`. Run `node tests/preview.mjs` with FFmpeg installed to record the preview using fixed frame steps and staged camera positions. Run `node tests/lab-preview.mjs` for a recording of the lab.

Use `node tests/street.mjs` and `node tests/street.mjs webkit` for Street in Chromium and WebKit. Use `node tests/encounters.mjs`, `node tests/footing.mjs` and `node tests/drape.mjs` for the movement checks. `node tests/street-preview.mjs` records the Street study using Chromium and FFmpeg.

Run `node tests/workshop.mjs` and `node tests/workshop.mjs webkit` to check all eleven trades, cameras, gesture recall, writing and page export. Run `node tests/workshop-motion.mjs` for wrist reach, elbow speed and forearm clearance across the cast. `node tests/workshop-preview.mjs` records the Workshop using Chromium and FFmpeg.

Run `node tests/rose-measure.mjs` to regenerate and verify the CSV before building if the plan changes. The CSV and Rose-records.md are embedded in the theatre. Run `node tests/rose.mjs` and `node tests/rose.mjs webkit` for navigation, dates, evidence, downloads and alternate layouts. Run `node tests/stature.mjs` for the body distribution and stance. The tour uses `node tests/rose-preview.mjs`. To rebuild the field guide, run `node tests/rose-guide.mjs` first, then `python3 tests/rose-guide.py` with ReportLab, pypdf and the macOS fonts listed in that script.

The new characters use a shared procedural rig with face and hair routines adapted from Plague Simulator V2. The sky, surface noise, finished color pass and several surface textures come from Monsoon. The Thames uses a new water shader and reflected scene. The gulls adapt the flock from The King’s Parrot. The town, wherry and interior use geometry created in code.

The standalone pages include the Three.js license and the SIL Open Font Licenses for IM FELL English, Archivo and Cormorant. The files in `public/art` are included locally.
