# Clothes in the street

Everyone in London, on Bankside, in Cheapside, in the eastern streets and at court, is dressed from one wardrobe. `outfitter.js` chooses what a person wears from their rank, trade, sex, age, the place and the weather. `layers.js`, `wardrobe.js`, `caps.js` and `players.js` draw it, and the court costumes in `src/houses` take their kerchiefs, partlets, keys and hanging sleeves from the same pieces. `londoner(seed, where)` in `src/people.js` makes a random Londoner for anyone who needs one.

The people are fictional. The rules below are a working summary of what is commonly said about English dress of the 1590s. Where a link is given, it is one the household notes in `src/houses/Dress.md` already use. Statements without a link are general knowledge from the costume literature that we have not checked against a single source here; those we are least sure of are marked uncertain.

## Layers

A person is built from the skin out: linen, body garment, legs, an outer layer, head, feet, things at the belt and an apron.

**Linen.** Men wear a shirt and women a smock, usually off-white rather than bleached white. At the neck the shirt is left open (labourers at work), or finished with a falling band, a small ruff or a full ruff. Ruffs grow with money. Women may instead wear a kerchief folded over the shoulders or a partlet covering the neck and upper chest. The household notes cite a 1590 inventory of six partlets, two ruffs and four aprons for a rural woman.

**Body.** Men wear a doublet, a jerkin over it, or a coat. Women wear a kirtle, a waistcoat with a petticoat, or a gown. Working people roll their sleeves.

**Legs.** Trunk hose for those who follow fashion; trunk hose with canions (fitted extensions to the knee) for gentlemen; venetians or plain breeches for most citizens and artisans; loose slops for labourers and watermen.

**Outer layer.** In October most people out of doors have some extra layer.

- *Short cloak*: the common outdoor garment of men of most ranks above labourer. Gentlemen's cloaks are of brighter cloth with guards (bands of contrasting cloth or lace) at the edge.
- *Long cloak*: for travelling and wet weather, worn by men and women.
- *Long gown*: older men of standing, merchants, aldermen, lawyers and ministers. Civic gowns were faced with fur; we give them a brown fur-coloured facing. Ministers' gowns are black with black facings. Men's gowns have a loose upper sleeve gathered into the armhole and open above the elbow, where the arm comes out, with a long hanging sleeve behind it.
- *Women's gown*: a loose gown worn open over the kirtle and petticoat by citizens' and merchants' wives.
- *Coarse coat*: labourers and porters.

**Head.** See below.

**Feet.** Low leather shoes tied with latchets for almost everyone; startups (loose ankle boots) for country people and some labourers; long close boots only for riders and travellers.

**At the belt.** A purse for nearly everyone with money, an eating knife for working people, keys for housewives and women servants in charge of stores, a penner and inkhorn for clerks and scriveners, tools by trade, and a rapier with a dagger behind the right hip only for gentlemen and their attendants.

**Apron.** Linen for women at work and for victuallers; leather for smiths, carpenters and other heavy trades.

## Who wears what

**Poor and labouring people** wear undyed and russet wool, greys and browns, coarse coats or jerkins, slops, startups or worn shoes, knitted caps or old felt hats, and often no outer garment beyond a coat.

**Artisans and their wives** wear browns, tawny, greens and woad blues, falling bands, linen or leather aprons by trade, and a knife at the belt.

**Apprentices** wear blue and flat woollen caps without ornament. London's civic authorities repeatedly tried to keep apprentices in plain dress; an act of Common Council of 1582 is often cited for this. *Uncertain*: we have not checked the text of the 1582 act, and how far it was obeyed is unclear.

**Householders (citizens)** add a short cloak or, when older, a gown; their wives a gown over the kirtle and keys at the girdle.

**Merchants** wear darker, finer cloth: black, murrey, sad colours, with small ruffs and long faced gowns.

**Gentry** wear the brightest colours and the only scarlet and crimson in the street, canions, cloaks with guards, and rapiers.

**Clergy** wear black gowns with flat caps or copotains.

**Liveried servants** wear a coat, often blue, with a badge on the left sleeve. The household notes cite the Folger on a single badge worn on servants' clothing. The roundel device and its place on the sleeve are our invention.

**Weather.** In rain more people wear long cloaks and women wear hoods.

## Head

- *Felt hat*: the common hat of men and of many women out of doors. Crowns vary in height and brims in width; the three shapes of crown are a tall round one, a flat-topped one and a soft one gathered into the band. The band is a twisted cord or a plain ribbon tied at the side. A gentleman's may have an ostrich feather.
- *Velvet bonnet*: a gentleman's, pleated into a jewelled band, with a narrow brim.
- *Copotain*: a tall, narrowing felt hat with a small rounded top, worn by men and women of the middling and better sort in the 1590s.
- *Flat cap*: apprentices, older citizens and ministers. The household notes cite London Museum's knitted wool cap A6341.
- *Knitted bonnet*: labourers and watermen.
- *Coif*: a close linen cap following the head, tied under the chin or at the nape. Married women cover their hair; a coif is worn under the hat out of doors. Girls and young servants may go bareheaded. The household notes cite the Metropolitan Museum's account of plain linen coifs worn by working women.
- *Forehead cloth*: a triangular band of linen worn with a coif across the brow.
- *Hood*: a cloth hood over a coif with a short cape on the shoulders, for women in cold and wet weather. *Uncertain*: the exact cut of a London woman's hood in 1593.
- *Square cap*: the cornered black cap of ministers and some learned men. Archbishop Parker's *Advertisements* of 1566 required square caps of the clergy. *Uncertain*: how widely the rule was kept in 1593.
- *Broad hat*: a low felt with a wide brim, for countrywomen and field workers against sun and rain.
- *Kerchief*: a square of linen folded to a triangle and worn over the coif, its ends tied under the chin.
- *Rail*: a linen cloth laid over the head and falling loose to the shoulders.
- *Cloak over the head*: a woman's long cloak drawn up over the head in the rain.

In the wet, women are spread across a hat over the coif, a hood, a kerchief, a rail and a cloak over the head, so that a rainy street is not a row of identical hoods.

## How hats fit

Every hat is made on one block in `caps.js`, which is the size of the head with the hair pressed flat. The band sits a finger or two above the brows and lower at the nape. The hat takes the wearer's own width and depth of head from the portrait, and `clear` pushes out any part of a crown that would cut into the head, the hair or a coif. `coiffure.js` presses the hair flat above the band. A helmet is larger, because it is worn over a cap.

## How cloth falls

The folds of skirts, gowns, cloaks and coat skirts are worked out beforehand. `scripts/cloth/make.mjs` hangs a pleated petticoat, a gown gathered into a yoke and a cloak cut from part of a circle on a figure, as a simulation of real cloth, and saves the folds in `folds-data.js`. `folds.js` reads them. The garments in `layers.js` and `wardrobe.js` decide how wide a thing is, and the saved folds decide how it falls. Each person's are turned or mirrored, so that neighbours differ. Run `node scripts/cloth/make.mjs` again after changing a cut there; it takes under a minute.

The hands and arms of someone in a gown come out through its sleeves and lie outside it.

## Sleeves and shoulders

Doublets, jerkins and women's waistcoats have a wing, a stiffened welt sewn into the armhole that stands over the head of the sleeve. It is deepest on a gentleman's velvet and narrowest on a plain doublet. Coats have none. *Uncertain*: how far down the social scale wings were usual in 1593.

## Cloaks and gowns

- *Short cloak*: hangs from the shoulders to about the hip, worn back on the shoulders behind the arms, and swings as the wearer walks.
- *Long cloak*: wide enough to close over the arms, which swing little inside it, and cut clear of the petticoats or breeches beneath. Someone carrying a basket, pail or bundle under a long cloak brings the forearm forward, and the cloak parts on that side so the load hangs in front of it; a stick or staff comes out through the front in the same way.
- *Gown*: for men of standing, ministers, lawyers and older citizens, open down the front and flaring to the hem. Women's gowns open over the kirtle.
Long cloaks and gowns move on the same cloth solver as skirts (`drape.js`): they lag and sway in walking, part over the leading leg and settle when the wearer stops.

## Corrections to earlier figures

- **Hat buckle.** The felt hat had a buckled band. The buckled hat is mostly a later picture of the Pilgrims and Puritans; a cord or ribbon band is the usual 1590s finish. We replaced the buckle.
- **Coif.** The coif was drawn like a loose mob cap. It is now a close linen cap that follows the shape of the head, can be worn under a hat, and can be paired with a forehead cloth.
- **Boots.** Porters and watermen wore wide bucket-topped boots. Bucket tops belong to the 1620s–40s. Working men now wear low shoes or startups; only riders and travellers (such as Hugh, the messenger) keep long boots, and those fit close to the leg with a narrow turned-down top.
- **Frogged coat.** Simon's coat had horizontal frog fastenings and wide turned-back cuffs. Frogging and broad cuffs read as later military or eighteenth-century dress. The coat now closes with small buttons on a plain front edge, with a narrow cuff showing the shirt.
- **Bess's hood.** Bess wore a tall stiff hood with straight lappets, closer to an older or continental form. It is now a soft hood over a coif with a short shoulder cape. *Uncertain*: as above.

## Things the game invents

The colours of any one person, the exact proportions of hats, cloaks and gowns, the badge device, and the chances in `outfitter.js` are our choices. They aim for a plausible mix, not for counts from any record.

## Porter's knot

London porters carried loads on the back on a padded pad or roll called a porter's knot; the load rested on the pad, which spread the weight across the shoulders. The name and the object are well recorded in the eighteenth and nineteenth centuries, when the knot was a stuffed double cushion with a loop that could pass over the forehead. *Uncertain*: whether porters in 1593 used the same thing, and under that name. Porters certainly carried heavy loads on their backs and shoulders in Elizabethan London. We draw a padded roll bound with cord, lying round the back of the neck and over both shoulders, with a sack, a corded bale or a small iron-bound chest on the back. We leave out the forehead loop.

## Gown facings

A man's gown has its fronts turned back to show a facing, broad where it folds back below the collar and narrow down the front, and the same facing lies as a collar on the shoulders. The facing is a darker shade of the gown's cloth, or fur on a rich man's black gown. *Uncertain*: how often fur rather than cloth faced a London citizen's gown in 1593.

