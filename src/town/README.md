# The town engine

The town engine runs the street cast and Will on foot. It handles the daily rounds, conversations, crowd movement and the change from distant walkers to detailed figures. Each place supplies its own routes, names and dialogue.

Every walk is built on it. The City (Cheapside, the western walk and the hill down to Paul's Wharf) calls `town` itself: [clock.js](../cheap/clock.js) holds the City's data, [story.js](../cheap/story.js) its scenario and [street.js](../cheap/street.js) its panel. Bankside, St Helen's, the generated walks and the houses in them go through [settle.js](settle.js), which reads a place as [place.js](../places/place.js) describes it. Bankside's people and their day are in [bankside-folk.js](../places/bankside-folk.js); the generated walks make theirs from the shared book in [commons.js](../places/commons.js).

Will is always on the town of the place he is in (`G.town`, and his own record `G.walker`, in [session.js](../game/session.js)). The inn rooms' seated company ([crowd.js](../game/crowd.js)), the east market, the household staff and retinue, and the company still have their own people.

## The files

- [population.js](population.js) runs the people with no drawing. Every step is 1/60 s through the shared solver in [encounter.js](../lab/encounter.js), which owns momentum, contact and recovery after a bump. Tests can run it in Node.
- [index.js](index.js) has `town`, the entry point. It adds the figures, Will's movement and climbing, the things he can carry, and the sounds.
  The steps come sixty to the second whatever the screen's rate. On a frame that falls part-way through a step, `between` in index.js draws Will's figure and shadow a little back along his last step, and `settle` puts him back before the next step runs. He and the camera then move evenly on a 120 Hz screen and when frames run late. At a steady sixty frames nothing is moved. Only the drawn figure is set back: the simulation's own numbers (`will.x`, `will.z`) are never changed.
- [The object guide](../things/README.md) covers loose deliveries, furniture, portable tools and saved positions. A room and a street use the same object registry.
- [road.js](road.js) builds a road from solid boxes: clear tests, sight lines, route posts and the steering towards a goal.
- [workday.js](workday.js) moves a person through the day's stops.
- [journeys.js](journeys.js) follows traders between districts. Each has one profile and one record of encounters with Will, shared by all towns.
- [distant.js](distant.js) draws everyone who has no figure of their own at the moment, from the files in [crowd/](crowd/). See "The crowd" below.
- [settle.js](settle.js) builds a town for a place outside the City from its ground, its climbing and its people.
- [folk.js](folk.js) draws a resident’s appearance from their trade and district. It also assigns names, friends, stops and dialogue to the generated streets.
- [drops.js](drops.js) holds what people and animals let fall. See [the notes on things](../things/README.md).
- Will's satchel is moved by [satchel.js](../players/satchel.js). How wet he is, is kept in [wet.js](../players/wet.js), and the drops and damp ground are drawn by [drips.js](../play/drips.js). The drying times are the game's own.
- [memory.js](memory.js) stores what the people of Bankside and the generated streets remember about Will.
- [nature.js](nature.js) works out what somebody is like from who they are: five traits from 0 to 1 (`open`, `careful`, `lively`, `kind`, `uneasy`). They are the same at every meeting and are not saved.
- [feelings.js](feelings.js) keeps how each person feels about Will, from -100 to 100. It adds up favours, wrongs, the deeds of his they know of, and what has passed between them in talk. From that and their nature it decides who comes to hear a play and who joins the company.
- [deeds.js](deeds.js), [word.js](word.js) and [search.js](search.js) keep what Will has been seen to do, how word of it spreads and the constable's search. See [how trouble works](trouble.md).
- [trade.js](trade.js) and [wares.js](wares.js) give a figure its work pose and the goods it carries, by job.

## The day

There are three hours: 0 morning, 1 evening and 2 night. A person whose `until` is earlier than the hour stays at home. At each change of hour the place may change its solid boxes (`layout`) and the roads are rebuilt. From evening on nobody cries their wares unless the scenario allows it, and at night no cries are heard.

Each person keeps a round of stops. At each stop they work, talk, call, idle or bow for about the stop's `seconds`, then walk to the next. Several things can override this:

- an order, such as joining a conversation or a scene from the story
- a request from the scenario's `plan` hook
- staying to listen when Will speaks to them (`s.stay`)
- a reply to someone speaking to them
- a start, followed by pointing, scolding, laughing or listening, when there is a commotion nearby (`fuss`)

Pairs who are near each other and in sight take turns through their lines. Hawkers cry their wares. People who know Will greet him. Friends who pass greet each other. Every so often, someone near Will either calls out about their trade or brings a friend over. Will hears the clearest line within earshot, and it is passed to `hear`.

People of the first zone stay within `bounds`. Will may walk beyond them where `beyond(x, z)` allows. People of a later zone have `s.zone` set and stay on `zone.open`. Every zone has its own road, people, talk timers and random numbers. The first zone uses the town's random numbers, which the scenario also uses. Outside the City everyone is in a second zone whose `open` is the place's own `free`, and Will keeps to `ground.free` the same way.

People turn towards their destination before stepping off. The farther they have to turn, the slower they set out. `walkTo` in [road.js](road.js) keeps a passing side when two walkers meet.

[detour.js](detour.js) checks the next stretch of road for cargo and watches for a loss of progress. It searches up to 160 cells near a blockage, checks door and street limits, and keeps only the turning points. If the way stays shut, the walker pauses between attempts. After five seconds of failed attempts, a walker on a regular round can skip a stop without picking up or delivering goods. Story orders stay in force.

## Journeys between districts

Each entry in `rounds` gives a trader a permanent key, a home and pitch in atlas metres, departure and return times in minutes past midnight, a pace and three greetings. The route uses the same public streets as the map. Away from Will the clock determines position. Within 56 metres, the town draws the traveller and handles detours, contact and conversation. On crossing a boundary, the next town inherits the actual position and any unfinished reply. The `neighbours/road-1593` record holds the shared memories. District saves omit the travellers. The men of the debt suit and their creditors are on the same roads, from the list in [src/suit](../suit/README.md).

Run `node tests/world/journeys.mjs` for the daily rounds and `node tests/road-life.mjs` to meet Hew Stroud on London Bridge and again at Cheap.

## Movement

[footing.js](../players/footing.js) keeps nearby shoes on the ground. The six people nearest to Will, of those in the picture and within 6.5 metres, have figures of their own. Those beyond 5 metres move every tick while their bones update every second tick. Everyone else is drawn with the crowd. Someone walking changes from one drawing to the other as a foot comes down (`inStep` in [index.js](index.js)), so the stride goes on.

Run `node tests/world/stride.mjs` to check the walk, sprint, reversal, jump landing and distant feet. `node tests/world/detour.mjs` checks blocked streets, moving cargo and shared stops.

## The crowd

The people who fill a street live in [crowd/throng.js](crowd/throng.js), up to 170 of them within 126 metres of Will, or 90 where the picture is set to light. They are moved there by simple rules, and are not in the population. Within 16 metres of Will one of them is made a guest of the town (`admit`), with the same looks, place, pace and errand, and can then be bumped, spoken to and robbed. Beyond 20 metres the guest is put away and goes on as before in the crowd. There are at most 10 such guests, the nearest first.

A place asks for a crowd with `town.fill(host)`. The top of throng.js says what the host gives. [src/london/folk/crowds.js](../london/folk/crowds.js) makes one for the City and Southwark and [src/places/passers.js](../places/passers.js) for everywhere else.

- [crowd/streets.js](crowd/streets.js) says how many people each street carries. It is one table for every place. `busyness` and `inRain` in throng.js give the share of them who are out at dusk, at night and in the rain.
- [crowd/ground.js](crowd/ground.js) works out where they can walk, from the place's own rule for where a body may stand.
- [crowd/company.js](crowd/company.js) says who goes about with whom.
- People come and go behind Will, behind houses or more than 108 metres off. When the hour changes, those in sight walk home first.

The drawing shares one set of clothes and movements between all places. Both are made from the close figures' own code when the first place opens, in a worker where there is one, and take a few seconds.

- [crowd/cut.js](crowd/cut.js) sews each garment, head, hat, hand and load once, on a plain man and a plain woman, with the builders in `src/players/`, and thins each to three weights.
- [crowd/moves.js](crowd/moves.js) sets the same man and woman walking, talking and working, and keeps the places of their bones in a table. [crowd/stance.js](crowd/stance.js) names the ways of standing at rest.
- [crowd/dress.js](crowd/dress.js) reads a person's profile and gives the pieces they wear, their colours and their measures.
- [crowd/draw.js](crowd/draw.js) draws all of them, one piece at a time, with the close figures' own cloth material (`dressMaterial` in `src/players.js`). A change to that material or to the lighting reaches the crowd by itself. A new garment or hat has to be added to `patterns` in cut.js.

Run `node tests/world/distant.mjs` to check the figures and `node tests/world/crowd.mjs` to watch the crowd in five streets for walls, stalls, collisions and anyone who comes or goes in sight.

## What a place passes in

```js
town({
  // The people (population.js uses these alone)
  seed,                 // whole number; the same seed gives the same day
  player,               // Will's profile (actor.profile)
  cast: [{              // one row per person, Will excluded
    profile,            // dress and body, as src/people.js makes them
    name, id,           // name is unique in the place; id is permanent, for saves
    title, job,         // 'Ballad singer', 'ballad'; job picks trade poses and voice.stir
    humour,             // proud, quick, merry, bold or wry: sets the walking pace
    friend,             // name of the person they greet and turn to at a 'talk' stop
    from, until,        // first and last hour they are out (0, 1 or 2); default 0 and 2
    stops,              // [{ x, z, a, seconds, action, load }], see workday.js
    topic,              // record id behind their lines, for the Notebook
    memory,             // optional; otherwise kept in memories[name]
    loaded, carry,      // carrying goods; carrying books
    // any other field is kept on the person (the City adds resident, house)
  }],
  memories,             // object holding each person's memory of Will between visits
  solids,               // solid boxes { x, X, z, Z, top?, high?, parts? }
  layout(period),       // optional: the boxes standing at this hour
  bounds,               // { minX, maxX, minZ, maxZ } for the first zone
  beyond(x, z),         // optional: where Will may walk outside bounds
  zones: [{             // the first zone is the ground; default one plain zone
    id,
    road,               // a road, or (layout, period) => road; default road(layout)
    members,            // Set of names, or s => boolean (not for the first zone)
    open(x, z, r),      // later zones: where their people may stand
    random,             // later zones: their own rng (src/motion.js)
    pairs,              // [[name, friend, topic, line, line, ...]]
    calls,              // { name: [cry, ...] }
    cries,              // 'any': a hawker out of Will's hearing may cry too; 'near': only within hearing
    giveWay,            // a stop where Will stands is reached from beside him
    talk,               // { chatAt, cryAt }: first times for talk and cries
  }],
  voice: {              // lines the engine speaks for the place; leave one out and it stays silent
    source,             // record id for these lines
    known(s),           // greeting to Will from someone who knows him
    met(s, friend, period), // greeting between friends
    bump(s, moving),    // reply to a knock; moving is whether Will was walking
    stir: { job: line },// a call that stirs those about
  },
  scenario(town),       // optional: returns hooks (below)
  hear(s, q), hit(sim, e), record(people), effect(name, s), // optional listeners

  // The drawing and Will (index.js)
  root,                 // scene node for the people and things
  actor, shadow,        // Will's figure and shadow
  ui,                   // { heading(), say(text) }
  ground: {
    height(x, z),       // ground height
    room(x, z),         // the room at a point, if any ({ street, baseY, floor })
    covered(x, z),      // optional: open-air ground counted as indoors for climbing
    floor(x, z),        // optional: the floor under a point, in place of height and room
    free(x, z, r, y),   // optional: where Will may stand at height y; else bounds and beyond
    indoors(x, z),      // optional: under a roof, for climbing and sound
  },
  entries,              // the place's door register (src/places/entries.js), for props and climbing
  site,                 // plan with id, root and optional stock, open and cargoBounds
  goods,                // override this site's portable goods with [[kind, x, z]]
  inventoryInSnapshot,  // true if the town already saves Will's full inventory
  climb: {              // what Will can climb (src/play/agility.js)
    ladders,            // boxes with a ladder up the +z face
    hurdles,            // low boxes he hurdles at a run
    course,             // decks, rope and rules for src/play/traverse.js
  },
  trade(figure, s),     // optional: trade poses and carried goods for a figure
  card(s),              // optional: what the pointer says of a person
  talk(s),              // opens a conversation; without it, no one offers talk
  scene: { ... },       // optional drawing hooks (below)
  saved,                // optional: a snapshot to restore
  detail,               // metres within which people are modelled; default 6.5
})
```

## What comes back

- `run(dt, input, mode)` advances one frame with Will on foot. In `mode` 'speech', the person Will is talking to turns to him, and the street goes on behind them at `input.pace` of its usual speed. With no pace it stands still.
- `apart(dt, eye)` advances one frame while Will is elsewhere, drawn as seen from `eye`.
- `leave(on)` marks that Will has gone elsewhere or returned. While he is away no one gives way to him.
- `aboard(on)` takes Will out of the place for a ride and puts him back; the place goes on through `apart`.
- `stride(body, move, spin, turn)` carries Will's feet in from another walk's numbers, so a gate crossing keeps his step.
- `meet(s)` stops a person to talk with Will, turned to him, and returns their figure for the camera.
- `near()` returns what Will can act on now as `[prompt, action]`, or a ladder or prop.
- `talkTo(s)` and `actorFor(s)` give conversation and trade access to a person who is within reach and drawn.
- `day(period)` changes the hour and returns the solid boxes for that hour.
- `warp(x, z, angle)` moves Will.
- `update(cam, mode, hidden)` sets the figures to show for this view. It returns the person whose line Will hears best, so the place can show it.
- `portraits()`, `things()` and `debug()` support the playtest camera, the pointer and `debugGame()`.
- `figure(s)`, `drawn(s)` and `attend(s)` return a person's figure, return the figure if it already exists, and set the person Will is talking to.
- `world` is the population. It provides `sim`, `will`, `folk`, `byName`, `zones` (all after the first), `ground`, `road`, `layout`, `period`, `alarm`, `step`, `caption`, `speak`, `order`, `pair`, `hush`, `fuss`, `audible`, `random`, `pick`, `effect`, `snapshot`, `restore`, and whatever the scenario adds through `api`.
- `fill(host)` gives the place a crowd, or with null takes it away. `throng()` returns it. `stands(x, z, r)` says whether a body may stand out of doors at a point and `built(x, z)` whether something too tall to see over is there.
- `moves`, `props`, `groups`, `effect`, `restored`, `failed`, `dispose`.

## Scenario hooks

`scenario(town)` is called once with the population before the first hour begins. It returns any of these hooks. Each step runs them in this order:

1. `before()`
2. the first zone's talk and the queued lines
3. the first zone's cries
4. `afterCries()`
5. greetings
6. `afterGreetings()`
7. calls and visits
8. talk and cries for the other zones
9. the solver, which calls `plan(s, p)` for each person (p is `{ goal, facing, pace, action, crying }`; set `crying` to keep calling after dark) and `bumped(s, e)` when Will knocks into someone
10. `after()`

Other hooks are called when something happens:

- `fussed(place)`: a commotion begins
- `day(period)`: the hour changes, after people have moved clear of the new layout
- `save()`: returns extra state to store in the snapshot. Fields named `timers` are merged with the engine's timers.
- `load(data)`: reads that state back
- `accepts(data)`: return false to reject a save
- `api`: an object whose properties, including getters, are added to `world`

Place scenario state in closures and person fields. In a snapshot, a person anywhere in the saved state becomes `{ person: id }`, then turns back into the person on restore.

The drawing hooks in `scene`:

- `step()` runs once per fixed step after Will is posed.
- `frame(steps, eye, away)` runs after each frame's steps.
- `cutaway(dt)` returns true when the place shows something else this frame, such as a replayed gesture.
- `shown(s, eye)` returns false for a person who should not be drawn from where Will is, such as someone inside the Crow seen from the water.
- `released(s, figure)` runs before a figure is released.
- `warped()` runs after Will is moved.
- `reach()` returns anything other than a person that Will can act on.
- `pull(s)` returns metres by which to favour a person when choosing whom Will faces.
- `offer(s)` returns the prompt text for that person.
- `things(out)` adds the place's own creatures for the pointer.

## A small place

A yard with a well and three people: two neighbours who talk and an egg seller who goes home at dusk. [tests/town.mjs](../../tests/town.mjs) runs a yard like this in Node.

```js
import { town } from '../town/index.js'

const stop = (x, z, a, seconds, action) => ({ x, z, a, seconds, action })
export function yard(place, actor, shadow, ui) {
  return town({
    seed: place.seed,
    player: actor.profile,
    memories: {},
    solids: place.blocks,
    bounds: { minX: -5, maxX: 5, minZ: -5, maxZ: 5 },
    cast: [
      { profile: neighbour, name: 'Cass', id: 'yard.cass', friend: 'Dunn', humour: 'merry', topic: 'yard', stops: [stop(-2, 2, 0, 9, 'talk')] },
      { profile: other, name: 'Dunn', id: 'yard.dunn', friend: 'Cass', humour: 'wry', topic: 'yard', stops: [stop(-1, 2, Math.PI, 9, 'talk')] },
      { profile: seller, name: 'Eve', id: 'yard.eve', until: 0, humour: 'quick', topic: 'yard', stops: [stop(3, -2, 0, 20, 'call')] },
    ],
    zones: [{ id: 'yard', pairs: [['Cass', 'Dunn', 'yard', 'Is the well sweet?', 'Sweet as ever.']], calls: { Eve: ['Fresh eggs!'] }, cries: 'any' }],
    voice: { source: 'yard', bump: () => 'Mind out!' },
    root: place.root,
    actor,
    shadow,
    ui,
    ground: { height: () => 0, room: () => null },
    entries: place.entries,
    talk: (s) => ui.say(s.name + ' nods.'),
  })
}
```

The game calls `run` each frame while Will is in the yard and `update` before drawing. It calls `near` when Will looks for something to do. It calls `snapshot` and `restore` on `world` when saving.

## A place outside the City

Each place supplies `folk(seed)` and `talk(person, s)` to `settle`. Give each new row in [commons.js](../places/commons.js) a permanent local key. The key and district form the resident’s id. St Helen’s uses the key of the character’s story. The layout seed and id determine the person’s face and trade, so moving a stop or rearranging the list leaves their appearance intact. The trade title tells the wardrobe how to dress them. The short job code selects their work pose.

The game saves visits, favours and offences by resident id in the `neighbours` section. Each layout keeps its own records. Bankside has one fixed cast across layouts. The City continues to use its full story save and its original citizen ids. A person’s walking route outside the City starts over when the street is rebuilt.

The costume mesh can include a basket, bundle or stick. For jobs that supply their own wares, water or books, `forWork` clears these optional items before building the mesh. A Character Lab recipe keeps the original choices.

Overheard lines show in one caption for every place, under the picture (`overheard` in [hud.js](../game/hud.js)). The caption gives way to a message and to the name of a key, unless the words are for Will.

## Checks

`node tests/town.mjs` runs a small yard and checks the street rosters, props and saved memories without a browser. `npm run check -- city` runs the City's people, save and story. `node tests/play.mjs "open city west; people"` lists the people near Will in the game.
