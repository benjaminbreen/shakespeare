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
- The markets, fields, yards and other places of the grounds layer
  (`src/london/grounds.js`) have their own posts; see "At the grounds"
  below. Those within 70 m of Will are filled before any door.
- Around Will, up to 48 people are live at once. About two thirds are at
  posts (a master in his door, an apprentice calling, a housewife at her
  step), the rest walk errands from door to door along the street graph.
  Those Will can see are filled first. People come and go only where Will
  cannot see them, except when he first arrives or is moved.
- These are the people with a post or an errand. The crowd that fills the
  streets is counted apart from them; see "The crowd" below.
- The day has three parts. Morning is busiest. At dusk shops shut ("Shut up
  shop"), the watch comes out and lanterns hang at some doors. At night
  there are only the watch, the bellman and a few late walkers. In rain the
  numbers fall, hawkers go home and those at posts stand under the jetty.
- People remember Will by name across visits (the street memory of
  `src/town/memory.js`), and their greeting changes with what he has done:
  knocked into them, helped them, made a scene.

## Recorded householders

Some of the masters and housewives at the doors are real people from wills
and Court of Requests suits of the 1590s, placed in the street or parish
their record names. Their cards cite the record. Everyone else takes a
name drawn from the London wills of 1593 to 1608. See
[recorded-people.md](recorded-people.md).

## The crowd

Besides the people above, each street carries passers-by
(`src/london/folk/crowds.js` and `src/town/crowd/`). The kinds are those of
the table below, chosen by `walkersFor` for the street and the hour. They
go alone, in pairs and threes, as a gentleman or gentlewoman with a servant
behind, or as a woman with a child. About four in ten are standing: at a
shop window or a stall, talking, waiting, or round a ballad seller.

- The numbers are invented. No count of people in a London street survives
  from the 1590s that we have used. Cheapside is given most, about 6 or 7
  people to a hundred square metres, London Bridge a little more for its
  narrow way, then Bishopsgate Street, Gracechurch Street, New Fish Street
  and Poultry. Back lanes have less than one.
- That these were the busy streets is sure for Cheapside and its market,
  and likely for the others, which carried the road from the Bridge to
  Bishopsgate.
- Three in ten of the morning's people are out at dusk and one in fifty at
  night, half as many in the rain. This is invented. It follows the hours
  the kinds already keep.
- 1593 was a plague year. The crowd buys, carries and talks. There are no
  shows, no dancing and no crowd larger than eight people round a singer.
  That markets went on through the sickness is likely, and how thin they
  were is not known to us. The game shows a full market.

## Trades by street

Shown: goldsmiths in Foster Lane, Gutter Lane and Lombard Street;
stationers in Paternoster Row, Ave Maria Lane and Creed Lane; butchers
and cooks in Little Eastcheap and Pudding Lane; fishmongers by
Billingsgate, St Mary at Hill and Knightrider Street; ironmongers in
Ironmonger Lane; founders in Lothbury; fletchers in Grub Street; brokers
in Houndsditch; drapers in Cloth Fair and Basinghall Street; butchers in
the Newgate shambles and Aldgate; scriveners in Chancery Lane; tanners in
Bermondsey Street; mercers, goldsmiths and haberdashers in Cheapside;
grocers, haberdashers and upholders in the Poultry; drapers, upholders and
brokers in Cornhill; poulterers in Gracechurch Street; shoemakers at St
Martin’s le Grand; curriers by London Wall; stationers in Paul’s
Churchyard; haberdashers and mercers on the Bridge. Each street mixes its
known trades with others. `streetTrades` in `folk/kinds.js` has the full
list, and `../../places/Shopfronts.md` describes the fronts.

Rests on: John Stow, *A Survey of London* (1598), which names the trades
of these streets ward by ward.

How sure: sure for the trades Stow names. The upholders of Cornhill are
older: he puts them there in the reign of Henry VI. The mixture in each
street, and which house holds which trade, are invented. Vintners are shown as tavern keepers in streets with taverns;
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

## At the grounds

The grounds layer marks its places as spots. People work there only when
Will is within about 70 m. They may stand off the street only inside a
circle round each place and along a short way in from the nearest street,
and never on what the place has built (the quarter's `fenced`).

| Place | Who | Rests on | How sure |
|---|---|---|---|
| Market stalls | A keeper behind most trestles, dressed and crying for the goods: butchers, cooks, herb-wives, mealmen, poulterers, country wives with butter, eggs and cheese, woolmen, leather-sellers, fishwives, onion-wives, salt-men, orange-wives, farriers and hay-sellers | Stow on what each market sold; Hugh Alley's drawings (1598) | sure for the goods; who stands where is invented |
| Market buyers | Housewives and maids walk to a kept stall, stand and haggle, sometimes go on to a second stall, then leave | | sure |
| Bleaching grounds | Three whitsters laying and turning linen | the Copperplate and Agas maps | sure |
| Tenter grounds | Two clothworkers at the rails | the same maps | sure |
| Finsbury butts | Three archers taking turns, two lookers-on | archery in Finsbury Fields; the statute that men should keep and use bows | sure |
| The Artillery Yard | Two gunners of the Tower and lookers-on, with the same turns (no gun pose; they point) | Stow | sure for the gunners; the pose is a stand-in |
| Plague churchyards | A sexton at work and a mourner | the 1593 burials | sure |
| Inn yards | An ostler at the wagons, a tapster calling, two travellers or a carrier | the inns as carriers' and travellers' lodgings | sure |
| Laystalls | A raker with a broom | the City's rakers and laystalls | sure |
| Pumps | Three water-bearers in a queue; the one at the pump works, then goes round to the back | | likely |
| Tower Hill | Idlers on the street side of the scaffold and a ballad-seller | executions on Tower Hill; ballads of them | sure |

Cries and talk for all of these are in `src/places/commons.js`, in our
own words. "Fast!" was the archer's call to hold the shot.

### What happens there

- **Haggling.** A buyer at a kept stall asks the price, the keeper names
  one, the buyer agrees. Works. There is no change of goods in hand.
- **Hawkers driven off.** A hawker who stops to cry within 9 m of a kept
  stall is told to move off, answers back and walks on. Works.
- **The butts.** One archer at a time draws (a pointing pose) every four
  to six seconds. Anyone on the range stops the shooting; Will on the
  range is shouted at and the archer thinks the worse of him. Works.
- **Thief in the market.** Buyers and idlers count as a crowd for the
  cutpurse. A stallholder within 12 m of the victim cries thief too and
  points, and stays at the stall. Works, but a market crowd seldom packs
  tightly enough for the cutpurse to choose it.

## Events

Sent through `src/london/stir.js`: `chase` and `noise` (a theft),
`fight` (hawkers coming to blows), `fall` (someone knocked down),
`spill` (a load dropped, with the food kind). Heard: `noise`, `spill`,
`fall`, `fight`, `ball`, and `chase` from other layers. Listeners never
send events themselves.

## Southwark

Southwark's survey and Bankside's town both work in the City's numbers,
and the hook in `city.js` now passes points unchanged for both quarters.
This layer also passes them unchanged for the bank on its own account, so
it does not depend on the hook for that.

## Limits

- The survey has no Cheapside core or Cornhill, so the City's street graph
  falls into two main parts east and west; walkers keep to one part.
- People at posts do not go indoors; at dusk they are sent to their door
  and then removed when unseen.
- Buyers who meet a dead end in the corner of a market give up after
  twelve seconds and go; a few stand stuck for that long first.
- Smithfield's horse fair has keepers (farrier, hay) but no buyers.
- Lanterns are small glowing boxes, not lights. The plague cross is a red
  cross painted on the door, without the words "Lord have mercy upon us".
