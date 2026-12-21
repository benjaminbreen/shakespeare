# Grounds: fields, markets, churchyards, inn yards and edges

These notes cover the `grounds` layer: `src/london/grounds.js` and the
files in `src/london/grounds/`. The layer puts special places on open ground
in the surveyed City and in the Borough. The places are fields, markets,
churchyards, inn yards and the rough edges of the town. Each section says
what is shown, where, on what evidence, and how sure we are.

Coordinates are City quarter metres: +x is north and +z is east. Borough
sites use the Borough quarter's own axes.

## How the layer works

- Sites are planned once, from the street plan alone, when the layer is
  made. Every site sits on ground that has no house, monument, tree,
  cartway or hand-built district on it (`grounds/find.js`).
- Each site pushes its spots at once, with an honest radius, so the people,
  animals and yards layers can find it and keep clear of it.
- A site is built when Will comes within its range, a few pieces a frame.
  It is dropped when he leaves.
- Each site is two merged meshes per material: one casts shadows and one
  does not. Its pieces that block walking go to `blocked()`.
- The heaviest site, Billingsgate, comes to about 36,000 triangles. Most
  sites are under 10,000.

## Sources

- John Stow, *A Survey of London* (1598). Stow is the main written source.
  He describes the markets, the wards, the churches and the fields outside
  the walls.
- The "Copperplate" map (about 1553 to 1559) and the woodcut "Agas" map
  that was copied from it. Both show the fields north of the wall: linen laid
  out to dry, tenters, archers and windmills.
- John Norden's map of London (1593).
- Hugh Alley, *A Caveat for the City of London* (1598). It has drawings of
  the City markets, several of them with a cage, stocks or pillory.
- The Map of Early Modern London (MoEML) gazetteer, for place names and
  locations.
- Records of playing at the City inns, as gathered in the Malone Society
  and REED volumes.

## Moorfields and Finsbury

**What is shown:**
- A bleaching and drying ground on Moorfields. Linen is pegged flat on the
  grass and hung on lines, with a bucking tub and paths worn between the
  pieces.
- A second, larger drying ground in Finsbury.
- Two tenter grounds. Each has long rails with dyed cloth stretched on
  hooks.
- The archery butts in Finsbury Field: turf banks with targets.
- Standing marks scattered over the field.
- Three post mills on a long mound.
- The Dog House: the City's kennel for hounds, a low range in a paled yard.
- A field gate, swung back, in the trodden mire of a cattle gateway.

**Evidence:**
- The Copperplate and Agas maps show women laying linen on the grass of
  Moorfields, tenters, archers and windmills in Finsbury.
- Stow says that the bones from the charnel of St Paul's were carted to
  Finsbury Field in 1549, and that the mound they made later carried three
  windmills.
- Archery in Finsbury Fields was a fixed custom, with named marks. A printed
  list of the Finsbury marks first appeared in the 1590s.
- The Agas map labels the Dog House in this area.

**How sure we are:**
- Sure: the kinds of use (drying, bleaching, tenters, archery, mills, the
  kennel).
- Less sure: the exact positions, the number of tenter rows and the look of
  the Dog House.

**Compromise:** Most of the real Moorfields lies inside a rectangle
(x 127 to 440, z 121 to 194) that `plots.js` keeps for a hand-built
district. The bleaching ground therefore sits at about (199, 80), at the
southern edge of the open land, and the Finsbury sites spread north and
west of it. Moorfields was not laid out with walks until 1605 to 1607, so
here it is rough, damp ground.

## The New Churchyard

**What is shown:** A walled burial ground at about (199, 101), by
Bishopsgate. It has a low brick wall and gate, rows of old and fresh graves,
an open grave with a spade, a lime tub and a parish bier.

**Evidence:**
- Stow says the City opened the New Churchyard by Bethlem in 1569 and walled
  it in brick.
- In 1593 London had a severe plague. The burial grounds were under great
  pressure, and lime was used on fresh graves.
- The site was excavated for Crossrail in 2011 to 2015.

**How sure we are:** Sure of its existence, its use in 1593 and its brick
wall. Its size and layout are simplified.

## Markets

Each market is a row of stalls set back from its street on open ground.
Each stall has a trestle, a pentice of canvas, and goods suited to that
market. Every stall pushes a `market` spot with its `goods`.

| Market | Place | Goods shown | Source |
|---|---|---|---|
| Eastcheap | (-151, 52) | butchers' flesh, cooks' pots, herbs | Stow: cooks and butchers of Eastcheap |
| Gracechurch Street | (-130, 101) | corn and meal, herbs, poultry | Stow: corn and herb market |
| Leadenhall | (-33, 180) | poultry, butter and cheese, leather, wool; stocks, pillory and cage | Stow; Alley 1598 |
| Newgate | (75, -228) | meal, flesh, herbs | Stow: meal market |
| St Nicholas Shambles | (53, -142) | butchers' flesh | Stow |
| Billingsgate | (-233, 94) | fish, salt, oranges, onions | Stow, who names these goods at Billingsgate |
| Smithfield | (280, -351) | hay carts, a farrier, meal | Stow: the horse and cattle market |
| Southwark (Long Southwark) | Borough | herbs, meal, poultry, flesh, dairy | the Borough market, chartered 1550 |

**How sure we are:**
- Sure: which goods belong at which market.
- Not sure: the layout. Most real markets stood in the street itself, with
  stalls and sheds in the carriageway. Here they stand at the side so that
  carts and people can still pass.
- Not sure: where the stocks, pillory and cage stood. Alley draws them at
  several markets; putting them at Leadenhall is our choice.

**Not built:** Stocks Market, Queenhithe, Old Fish Street and Bread Street.
They lie in hand-built districts or had no open ground beside them.

## Churchyards

**What is shown:** A yard beside each parish church that has room for one.
Each has:
- a ragstone wall with coping and a lychgate turned to the nearest street
- turf, a path and grave mounds
- wooden grave rails, ledger stones and a cross stump
- a yew or an elm
- an open grave with a spade
- a well

Churches in the outer parishes have a band of fresh graves for the 1593
plague. St Giles and St Sepulchre also have a bone house.

**Where:** St Dunstan in the West, St Andrew Holborn, St Sepulchre,
St Bartholomew the Great, St Giles Cripplegate, St Katharine Cree,
St Olave Hart Street, All Hallows by the Tower, St Botolph Aldgate,
St Botolph Aldersgate, St Bride and Christ Church Greyfriars. In the
Borough: St Mary Magdalen Bermondsey, St George and St Olave.

**Evidence:**
- Stow names the parish churches and many of their yards.
- The Agas map shows walled yards beside the suburban churches.
- The large plague burials of 1593 are recorded in the bills of mortality.

**How sure we are:**
- Sure: that the yards existed and were full in 1593.
- Conjectural: the shapes and sizes, which are fitted to the room the plan
  leaves. Some (St Bride, Greyfriars, St Olave Southwark) are small plots
  near the church, not the real yard.
- Conjectural: the bone houses, the grave rails and the ledger stones,
  which are typical rather than recorded for these parishes.
- Wooden rails over graves are a common later form. Their use in 1593 is
  plausible but not well attested.

## Inn yards

**What is shown:**
- The Cross Keys in Gracechurch Street, at about (-125, 51).
- The Bel Savage on Ludgate Hill, at about (-11, -340).

Each inn has:
- a gated passage from the street with the inn's sign on a post
- a cobbled yard
- two tiers of galleries on posts, with chambers behind
- a stable range at the far end
- a mounting block, trough, pump, dung heap and hay

Both yards have a players' stage. It is shown struck, with trestles, a few
boards, a stack of planks and a rolled curtain. Playing was stopped for most
of 1593 because of the plague.

In the Borough, the yards of the White Hart and the Tabard (lanes already in
`borough.js`) get a mounting block, trough, dung and hay.

**Evidence:**
- Players are recorded at the Bel Savage in the 1570s and 1580s.
- Players are recorded at the Cross Keys up to 1594, when the Lord
  Chamberlain asked leave for his company to play there that winter.
- The inns' galleried yards are known from later plans and descriptions.

**How sure we are:**
- Sure: the inns, their places and their use by players.
- Conjectural: the yard sizes, the gallery details and the stage. No plan
  of either yard in 1593 survives.

**Compromise:** To make room, `plan.js` reserves each yard as a short
lane: a narrow passage, then a wide yard (four `way(...)` lines after Hog
Lane). The house plots line these lanes as they would a street.

**Not built:** The Bell (Gracechurch Street) and the Bull (Bishopsgate).

## Edges

**Laystalls:** Dung and refuse heaps outside Aldersgate, Cripplegate and
Aldgate, by Holborn, in East Smithfield and near the Tower. Two more stand
in the Borough. The City kept laystalls beyond the gates, and Stow mentions
several. The positions are conjectural.

**Houndsditch:** Pieces of the town ditch along the wall at Houndsditch,
with plank bridges about every 27 m. Stow says the ditch there was filled
with refuse and dead dogs. Bridges and lengths are conjectural.

**Tower Hill:** The scaffold and gallows on Tower Hill, at about
(-150, 318). Executions there are well recorded. The design is simplified.

**The Artillery Yard:** The ground outside Bishopsgate where the gunners of
the Tower practised, at about (249, 300). It has an earth butt. Stow
describes their practice there.

**Pumps and wells:** Seven pumps at street corners, each with a `conduit`
spot. The places are conjectural. Wells and pumps were common, and the
street furniture layer has more.

## Not done

- The Bell and the Bull inn yards.
- The curiosities: a bonfire site, a horse mill, a tennis court, a cockpit,
  a cherry garden, and a tavern bush with benches.
- Back-yard gardens. These belong to the separate `yards` layer.
- Bankside gardens and ponds.
