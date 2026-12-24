# People in the street

Notes on who the street generator (`londoner` in `src/people.js`, with `callings.js` and `outfitter.js`) puts in London and Southwark in October 1593, and why. The weights are game choices aimed at a plausible street, not counts from a record.

## Callings by place

A street can give someone a particular trade. Otherwise the generator picks from about sixty callings, weighted by place and hour.

- *Cheapside and the City*: goldsmiths, mercers, drapers, grocers and their wives, apprentices, serving men and maids, porters, water-bearers, countrywomen come in to market.
- *Bankside and Southwark*: watermen, mariners, brewers and brewers' men, tanners, innkeepers and alewives, ostlers, players, women of the stews, more of the poor and of beggars.
- *St Helen's and Bishopsgate, and the eastern streets*: more gentry, merchants, and strangers (foreign merchants and their wives).
- *Villages*: husbandmen, their wives, labourers, yeomen, milkmaids.
- *After dark*: the watch with bills and lanterns and a constable with his staff; few children, few countrywomen.

The poor are not one type. There are labourers and their wives, poor widows, pensioners with sticks, beggars with a dish or a staff, and discharged soldiers and sailors. The 1590s saw many men discharged from service in the Low Countries, France and at sea; the Privy Council issued orders against vagrant soldiers in London in the early 1590s. *Uncertain*: the exact dates of those orders.

## Faces and identity

`src/players/features.js` blends two of twelve head shapes with a person's face settings. The lab's starting cast uses its own proportions. Each person keeps the same jaw shape, brow arch and lip proportions as they age. The nose tip and lip seam have fixed places in the mesh so a change of detail keeps the same profile.

At a distance, residents share four head meshes. `src/town/crowd/dress.js` records how each face differs from its shared mesh. The vertex shader in `draw.js` adjusts the proportions of the head, jaw, chin, nose, mouth and eyes before turning the head. It also uses the resident's iris colour. Use the portrait comparisons in the main README to inspect the close views.

Many residents share a starting figure. Its `slot` tells the lab which figure to edit. A generated resident's `personalSeed` determines their individual clothing details and movement. Keep the resident's local key when changing a street layout or moving a stall. The [town notes](../town/README.md) describe how residents keep their identities and memories across visits.

## Ages

Most people in the street were young. Apprentices were usually bound in their mid to late teens and served seven years or more; maidservants were mostly in their late teens and twenties. Masters, aldermen and ministers were older. Each calling has an age range with a likeliest age, so the street is mostly under 45, with people over sixty well under one in ten. Beggars and poor widows can be any age within their range.

## Children

Children were a large share of London's people; we put roughly one in seven in the street by day, fewer after dark: boys and girls at play or on errands, an errand boy, a girl minding a stall, a beggar child.

- *Body*: a child has a large head for its height, shorter legs, narrow shoulders and slender limbs (`youth` in `makePerson`). A four-year-old is drawn at a little under a metre.
- *Dress*: small children of both sexes wore long coats or frocks and a close linen cap (a biggin) until a boy was breeched, at about six or seven. Older boys dressed like their fathers in doublet and breeches. Girls dressed like small women, with a kirtle, an apron and a coif, or went bareheaded. Children's clothes were often cut down from adults'.
- *Height while growing*: taken as a share of adult height, on the low side of modern growth. *Uncertain*: there is little direct evidence for the heights of London children in the 1590s.
- *Not done*: placing children beside a parent in the street. The generator can make the people, but the town engine does not yet place pairs.

## Height

Men are drawn around 170 cm and women around 158 cm, from separate spreads, a little taller with means and a little shorter in old age. Skeletons from English burial grounds of the sixteenth and seventeenth centuries suggest averages roughly in this range. *Uncertain*: these figures vary by site and study.

## Complexion and origin

Most Londoners were of the lighter tones. Those who worked out of doors are drawn darker and more weathered.

A small number of Africans lived in London and Southwark in the 1590s. Parish registers and other records name them as servants in merchant and gentry households, mariners, musicians, needle-makers and other craftsmen. See Miranda Kaufmann, *Black Tudors: The Untold Story* (2017), and Imtiaz Habib, *Black Lives in the English Archives, 1500–1677* (2008). One case Kaufmann discusses is Mary Fillis, a Moroccan-born woman baptised at St Botolph's Aldgate in 1597. *Uncertain*: check the details of that record before using it in the game.

The generator gives darker tones to a small share of people, a little higher by the river and in merchant and gentry households and among players. They are spread across ranks and callings and dressed by the same rules as everyone else: never as costume or as a type. Their hair is drawn black or greying, in tight curls or braids, with dark eyes.

Merchants and mariners from southern Europe and the Levant are more common by the river and around the Exchange and St Helen's; strangers' households had their own churches in the City. They are drawn with darker hair and eyes and olive tones.

## Things carried

- *Porter's knot*: a padded roll, bound with cord, bent round the back of the neck and over both shoulders, with the load (a sack, a corded bale or a small chest) resting on it and riding high on the back. See Dress.md for how sure we are of its form.
- *Water-bearer's tankard*: a tall hooped wooden vessel carried on the shoulder, filled at the conduits. Cob in Jonson's *Every Man in His Humour* (1598) is a water-bearer.
- *Watchman*: a bill and a horn lantern.
- *Constable*: a staff.
- *Milkmaid*: a pail. *Countrywoman*: a basket and a broad hat.
- *Old people*: a share of those past sixty walk with a stick.
- *Beggars*: a wooden dish, a staff or a crutch.

## Standing about

`posture.js` gives an idle person something to do with their hands. Each has two of these ways of standing, chosen from their seed, and changes between them every ten to thirty-five seconds, sometimes letting the arms hang in between:

- hands folded at the waist, or one hand holding the other wrist
- one hand on the hip, or both
- one or both thumbs in the belt
- arms crossed
- hands clasped behind the back
- a hand at the chin
- the left hand on the sword hilt

Women of any means fold their hands. Working women also stand with a hand on the hip or crossed arms. Men of rank stand with a hand on the hip or the hilt. Labourers cross their arms or hook their thumbs in their belts, and children hold their hands behind them. Under a long cloak or gown the elbows stay in.

The hand on the hip, the hand on the hilt and the folded hands are all common in English portraits of the time. How the rest are shared out among trades and ages is our guess.

A hand leaves its place to make a point in talk and goes back afterwards. A hand that carries something never takes part. Set `stance` on a profile to give someone one way of standing (`stance: 'cross'`).

## Skin, cloth and hair

The shaders are in `surface.js`, `likeness.js` and `players.js`. On skin, sunlight goes a little way past the edge of the shade and reddens there. Folds gather at the joints and hang down the cloth between them. Wool shows its nap before its weave, because most broadcloth was fulled and shorn. Hair has a low, broken shine that runs across the strands. The bright edge on the sunny side of a figure goes out in the shade of a house (see "Light between the houses" in `src/world/README.md`).

The cloth itself comes from photographs (`fabric.js`, and `scripts/surfaces/README.md` for the sources). One stack of eight pictures holds broadcloth, velvet, linen, leather, knitting, a damask and two sheets of folds, and the shader picks by the `kind` of each piece. The same shader dresses Will, the people near him and the crowd.

Half of those who wear velvet have it figured, with a pomegranate in a net of pointed ovals. That is the commonest type on the Italian and Spanish velvets and damasks of the sixteenth century. The figure was drawn for the game after the general type and does not copy one surviving piece. The share of half is a guess. Whether a person has it follows from their `wear`, so it is the same near and far.

## Hair, beards and hands

Will and the people near him have hair made of some hundreds of narrow ribbons. Each starts in the scalp, is combed over the skull and falls from there, and the shader draws the single hairs on it and cuts away the gaps. The scalp and the chin are tinted beneath, so no pale skin or dark gap shows at the edge.

- `skull.js` gives the shape of the head, and `strands.js` lays a ribbon along a line.
- `tresses.js` has the cuts of hair and the hairline, and `whiskers.js` has the beards and moustaches. A person's cut comes from their own seed, so it is the same at every distance.
- `lockMaterial` in `likeness.js` draws the hairs.
- `coiffure.js` puts these together. The crowd beyond a few metres keeps the older thick locks and carved beards, which are cheaper. The settings `figures.hair` and `figures.faceHair` bring those back for close figures too.

The cuts follow the general look of English portraits of men in the 1580s and 1590s: hair brushed up and back from the brow and covering the tops of the ears, with a pointed, short or full beard and a brushed-out moustache. They do not copy a particular sitter. *Guesses*: how far each hairline has gone back with age, how the cuts are shared out among trades, and the plain knot at the back of the head for women seen without a coif. Most women's hair was covered, so there is less to go on.

`hands.js` draws the palm, thumb and fingers over one solid hand, so that they join without a seam. The bones and grips are the same as before. The creases at the knuckles are shading, in `players.js`. Cuffs turn inward at the wrist and have a dark lining (`wardrobe.js`).

## Carried things and trade poses

Two systems can put something in a person's hands, so a caller placing people in the street has to choose one for each person.

- `src/town/trade.js` gives people a trade pose and goods (`wares`). It poses the arms after the walk each frame.
- `src/players/carried.js` gives street people their calling's things. `makePerson` reads two profile fields: `carry` (basket, pail, lantern, bowl, book, bundle, oar, knot, tankard) and `aid` (stick, staff, crutch, bill). From them it does the following, once, when the figure is built:
  - Draws the item into the figure's skinned costume mesh on its own bone. `Held` and `Oar` are on the left wrist, `Aid` is on the right wrist, and `Load` (a porter's knot and load, or a water-bearer's tankard) is on the spine.
  - Sets `actor.holds`, a map from arm side (`-1` left, `1` right) to an arm pose: `hang`, `front`, `offer`, `shoulder`, `stick`, `forward` or `crutch`. `actor.update` applies these after the walk.
  - Adds the hand-held bones to `actor.uprights`, which `actor.update` keeps plumb or at a set slope.
  - Changes the gait through `bearing()` in `footing.js`: a crutch gives a limp, and a porter's knot makes the porter lean forward.
- Figures of kind `will`, and figures built with `workshop` set, carry nothing.

Pass the profile through `forWork(profile, job, books)` in `src/town/folk.js` before building a resident. It clears `carry` and `aid` for jobs with their own goods or equipment. The costume mesh includes any items still on the profile when `makePerson` runs. Clearing `actor.holds` later frees the arms but leaves the item at the wrist.
