# Townspeople on the surveyed streets

The surveyed streets of the City and of Southwark have their own people.
They are made by `src/london/townsfolk.js` and walk in the place's own town
(`src/town/`), so they use the same figures, wardrobe, talk, pushing and
cards as the market folk. They replace the thin walkers of the old
`src/london/life.js`, which is gone.

This note says what is shown, what it rests on, and how sure we are of it.
"Sure" means the thing is well attested for London in the 1590s; "likely"
means it is a fair reading of the sources; "invented" means it is a game
device with no claim behind it.

## How it works

- Every street lot gives a door. A door with a shop front is a shop, the
  rest are houses. The trade of a shop comes from its street (see below),
  else from a short list for the district.
- Fixed posts are added at the gates, church doors, water stairs, conduits,
  the Exchange, a few ballad pitches and a few shut-up plague houses.
- Around Will, up to 40 people are live at once. About two thirds are at
  posts (a master in his door, an apprentice calling, a housewife at her
  step), the rest walk errands from door to door along the street graph.
  Those Will can see are filled first. People come and go only where Will
  cannot see them, except when he first arrives or is moved.
- The five nearest walkers within 21 m are drawn in full; the rest are the
  town's cheap distant figures.
- The day has three parts. Morning is busiest. At dusk shops shut ("Shut up
  shop"), the watch comes out and lanterns hang at some doors. At night
  there are only the watch, the bellman and a few late walkers. In rain the
  numbers fall, hawkers go home and those at posts stand under the jetty.
- People remember Will by name across visits (the street memory of
  `src/town/memory.js`), and their greeting changes with what he has done:
  knocked into them, helped them, made a scene.

## Trades by street

Shown: goldsmiths in Foster Lane, Gutter Lane and Lombard Street;
stationers in Paternoster Row, Ave Maria Lane and Creed Lane; butchers
and cooks in Little Eastcheap and Pudding Lane; fishmongers by
Billingsgate, St Mary at Hill and Knightrider Street; ironmongers in
Ironmonger Lane; founders in Lothbury; fletchers in Grub Street; brokers
in Houndsditch; drapers in Cloth Fair and Basinghall Street; butchers in
the Newgate shambles and Aldgate; scriveners in Chancery Lane; tanners in
Bermondsey Street.

Rests on: John Stow, *A Survey of London* (1598), which names the trades
of these streets ward by ward.

How sure: sure for the trades Stow names. Which house holds which trade is
invented. Vintners are shown as tavern keepers in streets with taverns;
the Vintry itself is not in the survey so it has none.

## Kinds of people

| Kind | Where | Rests on | How sure |
|---|---|---|---|
| Masters, journeymen, apprentices at shop doors, apprentices calling "What do you lack?" | shops | the cry is in many plays of the 1590s and 1600s | sure |
| Housewives and maids at house doors, on errands | houses, streets | | sure |
| Porters, water-bearers with tankards, carmen | streets; water-bearers go to and from conduits | Stow on the conduits and the tankard-bearers | sure |
| Hawkers, apple-wives, oyster-wives, fishwives, milkmaids, countrywomen | walk and stop to cry | the Cries of London part-songs of Orlando Gibbons and Thomas Weelkes (c. 1600–1610) | sure; the lines are our own wording in that manner |
| Ballad seller with a ring of listeners | West Smithfield, Tower Hill, Leadenhall, Fleet Street by St Dunstan's, Long Southwark | ballads sold and sung in the street | sure; the pitches are invented |
| Gentlemen and gentlewomen with a servingman or maid behind | streets, more in the west and near the Inns | | sure |
| Lawyers and clerks | Fleet Street, Holborn, Chancery Lane | the Inns of Court | sure |
| Merchants | the Royal Exchange | Stow | sure |
| Watermen calling "Westward ho!" / "Eastward ho!" | water stairs | the two plays of those names (1604–05) take their titles from the cry | likely |
| Constable and watchmen with bills and lanterns, the bellman | gates, then streets at dusk and night | the Statute of Winchester watch; the bellman's call to hang out lights | sure |
| Prisoners begging at the grate of Ludgate | Ludgate | Stow on Ludgate as a prison for freemen | sure |
| Beggars and old soldiers | church doors, gates | the poor laws of the 1590s; discharged soldiers from the Low Countries | sure |
| Warder and searchers of the dead at a shut-up house with a red cross | a few houses, more often in Southwark | plague orders of the 1590s; the red cross on the door | sure; 1593 was a plague year |
| Cutpurse | spawned out of sight near a crowd | Greene's cony-catching pamphlets (1591–92) | sure for the type; his habits here are invented |
| Children, errand boys | everywhere | | sure |

Absent on purpose: police, uniforms other than livery, coffee, newspapers,
tobacco shops.

## What they do with each other

Each interaction is listed with what the player sees, and whether it
works well or is still rough.

- **Cutpurse.** Every few minutes, near a crowd of three or more (a ballad
  ring or the Exchange), a cutpurse comes from out of sight, closes on one
  of them, lifts the purse and walks off. Most victims notice and cry
  "Stop thief!" The bold and the watch give chase, others turn to look. If
  a chaser or Will reaches him he drops the purse; it goes back to its
  owner, who thanks Will if it was him. Otherwise he gets away and the
  street talks about it. Works; the chase is a straight run with no
  dodging.
- **Noise.** Will shouting, a fight or a theft makes people near turn and
  talk about it, and later they gossip about it in pairs. Works.
- **Falls.** If Will runs into someone hard they fall. Low folk laugh, the
  kind and the gentle help them up. If Will helps them up himself they
  remember it. Works.
- **Spills.** A loaded apple-wife, baker or water-bearer who is knocked
  down drops her load. Boys and vagrants grab, the owner scolds. Works;
  the goods themselves are not drawn on the ground (that is a job for the
  loose-things layer).
- **Football.** A ball near boys (from the loose-things layer, through
  `stir`) starts a kick-about until an elder or the watch drives them off.
  Works when a ball is there; rarely seen.
- **Hawkers' quarrels.** Two hawkers who stop near each other quarrel; the
  bolder keeps the pitch and the other moves on. Two bold ones may come to
  blows, which draws a ring of watchers and the watch. Works.
- **Giving way.** People step aside for carts and horses and for gentry;
  the low uncover and bow. Works; there is no capping animation, only a
  bow.
- **Friends.** Neighbours who keep doors side by side are friends and stop
  to talk. Works.
- **Rain.** Hawkers go home, people at doors stand under the jetty,
  walkers hurry. Works.

## Events

Sent through `src/london/stir.js`: `chase` and `noise` (a theft),
`fight` (hawkers coming to blows), `fall` (someone knocked down),
`spill` (a load dropped, with the food kind). Heard: `noise`, `spill`,
`fall`, `fight`, `ball`, and `chase` from other layers. Listeners never
send events themselves.

## Southwark

Southwark's survey and Bankside's town both work in the City's numbers.
The hook's `toPlace` for the bank turns points into Bankside's own
numbers, which would put everyone some 400 m from Will, so this layer
passes points unchanged there. If the hook is changed to match, nothing
here needs to change.

## Limits

- The survey has no Cheapside core or Cornhill, so the City's street graph
  falls into two main parts east and west; walkers keep to one part.
- People at posts do not go indoors; at dusk they are sent to their door
  and then removed when unseen.
- Lanterns are small glowing boxes, not lights. The plague cross is a red
  cross painted on the door, without the words "Lord have mercy upon us".
