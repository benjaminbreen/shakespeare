# Checks

- `npm run check` runs the short set. It takes about a minute and needs no build.
- `npm run check -- home gait` runs only what is named: single checks, or a group.
- `npm run check -- all` runs everything. Run `npm run build` first. Keep it for a large change.
- `npm run check -- --list` shows the groups.

For most changes, look at the change in the game, run the short set once and push. A check that fails is run once more by itself, because a busy computer upsets the timed ones. If it still fails and the change has nothing to do with it, say so and carry on.

When a check holds a key for a set time and Will’s pace or starting point has changed, alter the time.

## What single checks do

Run `node tests/camera.mjs` to check the view at a shop door, a wall, a tree and a window, and the three camera styles. `node tests/world/camera-styles.mjs` checks their sums without a browser. `node tests/indoors.mjs` turns the view right round in twenty-six places indoors and reads the picture to see that nothing covers Will. Add `--file` after a build to check the standalone game. Run `node tests/finish.mjs` to check for dark outlines on the street and bright edges against the sky. The test also checks that a nearby surface can still receive a contact shadow.

Run `node tests/magpie.mjs` to play two routes through to the gate with the ordinary controls. Run `node tests/light-fingers.mjs` for the shops, street, overheard lines, palace and watchman’s key. Add `--file` for the offline build. Run `node tests/scaffold-grab.mjs` for the Cheapside ledges. The tests for belongings, sight, hand contact, slips, rope timing and dagger combat run with `npm run check -- world`.

For a quick playtest without a build, run `npm run play -- tests/plays/home.play`, `tests/plays/city.play` or `tests/plays/looks.play`. Each script starts the dev server, plays with the ordinary keys and mouse at fixed time steps, checks what it expects and saves stills and contact sheets in `review/play`. The first two take a few seconds. `looks.play` makes reference sheets of Will, the street faces, the walk and run, and each light and weather. To try things by hand, run `npm run play -- serve` in one terminal and send commands from another, for example `npm run play -- do "open city west; goto Cicely; use; shot talk"`. `npm run play -- help` lists the commands. Add `--built` to play the production build in `dist`, `--file "release/Will at Home.html"` for a standalone page, or `--webkit`. The commands live in [tests/play.mjs](../tests/play.mjs). [tests/kit.mjs](../tests/kit.mjs) holds the browser session for other test scripts to import.

Run `node tests/score.mjs` to render each piece, check its level and test the rests and sequence. Add `export` for all twelve recordings. After a build, `node tests/sound-scenes.mjs` records the Cheapside singers and Ruth Saye, then checks both taverns and collecting a tune while muted. Run `node tests/hearing.mjs` to render a 42-second listening test with the game’s movement and writing animations. Add `live` to test the sound controls in a running browser, or `webkit` to select WebKit. The listening test uses fixed time steps and moves Will between locations. It needs FFmpeg. Local recordings go in `review/`.

Run `node tests/home.mjs` after building to check the gate, room, neighbours, parish evidence, writing desk, download and saved draft. Add `webkit` to use WebKit. The test writes stills to `review/`.

After a build, run `node tests/west.mjs flow` and `node tests/west.mjs flow webkit` to test the passage, printed sheet, pursuit, saved walk, shop, sermon, repeated trips and phone views. Each writes the active collision map to review. Then run `node tests/continuity.mjs` for saved game state and `node tests/west-paths.mjs --bounds` to traverse the roads from Cheapside on foot. `node tests/west.mjs` captures street views. `node tests/west-film.mjs video` makes the short film with sound.

Run `node tests/agility.mjs` and `node tests/agility.mjs webkit` for jumps, skid turns, the ladder, the barrel, the broom, the phone layout and save recovery. `node tests/gait.mjs` checks the rendered soles, posture, elbow movement and recovery. `node tests/leaps.mjs` checks the transitions into and out of eight kinds of jump and fall. After generating the collision map with the western walk test, run `node tests/props.mjs` for grip, throw, collision, roll and inventory tests. `node tests/agility-film.mjs video` makes the clip from the game with a mix of player and side cameras.

Run `node tests/light.mjs` to compare lighting at several positions and check the control labels and the two graphics settings. The images are saved in review. To rebuild the visual comparison, use `node tests/light.mjs before review/prior.html stills`, `node tests/light.mjs after` and `node tests/light-table.mjs`. For a timing comparison, put an older standalone Western Walk build in review/prior.html and run `node tests/light.mjs latest "release/The Western Walk.html" bench vs review/prior.html`. The test alternates the two versions in the same browser at 1336 × 800, renders eight frames at a time and reads a pixel to wait for completion. This measures the cost of one camera view in a controlled run. It does not measure delivered frames per second across the city.

Run `node tests/cheap.mjs` after building to check market conversations, the chase, gestures, time changes, navigation and phone views. That test records the active collision bounds in review. Run `node tests/cheap-flow.mjs` next for five simulated minutes of pedestrian traffic and five additional chase variations on that plan. Use `node tests/cheap-film.mjs video` with FFmpeg to render the tour with staged cameras and the game’s audio. The market scripts live in [src/cheap](../src/cheap/). They share the Street lab’s fixed-step collisions, foot placement, costume motion and gesture format.

Use `node tests/street.mjs` and `node tests/street.mjs webkit` for Street in Chromium and WebKit. Use `node tests/encounters.mjs`, `node tests/footing.mjs` and `node tests/drape.mjs` for the movement checks. `node tests/street-preview.mjs` records the Street study using Chromium and FFmpeg.

Run `node tests/workshop.mjs` and `node tests/workshop.mjs webkit` to check all eleven trades, cameras, gesture recall, writing and page export. Run `node tests/workshop-motion.mjs` for wrist reach, elbow speed and forearm clearance across the cast. `node tests/workshop-preview.mjs` records the Workshop using Chromium and FFmpeg.

Run `node tests/rose-measure.mjs` to regenerate and verify the CSV before building if the plan changes. The CSV and Rose-records.md are embedded in the theatre. Run `node tests/rose.mjs` and `node tests/rose.mjs webkit` for navigation, dates, evidence, downloads and alternate layouts. Run `node tests/stature.mjs` for the body distribution and stance. The tour uses `node tests/rose-preview.mjs`. To rebuild the field guide, run `node tests/rose-guide.mjs` first, then `python3 tests/rose-guide.py` with ReportLab, pypdf and the macOS fonts listed in that script.
