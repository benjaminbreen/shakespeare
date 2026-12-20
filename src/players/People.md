# People in the street

Notes on who the street generator (`londoner` in `src/people.js`, with `callings.js` and `outfitter.js`) puts in London and Southwark in October 1593, and why. The weights are game choices aimed at a plausible street, not counts from a record.

## Callings by place

Each person is drawn from a list of about sixty callings, weighted by place and hour.

- *Cheapside and the City*: goldsmiths, mercers, drapers, grocers and their wives, apprentices, serving men and maids, porters, water-bearers, countrywomen come in to market.
- *Bankside and Southwark*: watermen, mariners, brewers and brewers' men, tanners, innkeepers and alewives, ostlers, players, women of the stews, more of the poor and of beggars.
- *St Helen's and Bishopsgate, and the eastern streets*: more gentry, merchants, and strangers (foreign merchants and their wives).
- *Villages*: husbandmen, their wives, labourers, yeomen, milkmaids.
- *After dark*: the watch with bills and lanterns and a constable with his staff; few children, few countrywomen.

The poor are not one type. There are labourers and their wives, poor widows, pensioners with sticks, beggars with a dish or a staff, and discharged soldiers and sailors. The 1590s saw many men discharged from service in the Low Countries, France and at sea; the Privy Council issued orders against vagrant soldiers in London in the early 1590s. *Uncertain*: the exact dates of those orders.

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

- *Porter's knot*: a pad over the shoulders under a corded load. *Uncertain*: the earliest use of the name.
- *Water-bearer's tankard*: a tall hooped wooden vessel carried on the shoulder, filled at the conduits. Cob in Jonson's *Every Man in His Humour* (1598) is a water-bearer.
- *Watchman*: a bill and a horn lantern.
- *Constable*: a staff.
- *Milkmaid*: a pail. *Countrywoman*: a basket and a broad hat.
- *Old people*: a share of those past sixty walk with a stick.
- *Beggars*: a wooden dish, a staff or a crutch.
