// What the things in the world are. Each entry has a kind, a name, sometimes
// a second name, and a short note. Notes give only what is well attested for
// London in the 1590s. Latin plant names are modern and are there to identify
// the plant; nobody in 1593 used them in this form.
import { lend } from './ware.js'

const entry = (kind, name, also, note) => ({ kind, name, also, note })

export const plants = {
  oak: entry('Tree', 'Oak', 'Quercus robur', 'Timber for house frames and ships. Tanners used the bark, and pigs were fattened on the acorns in autumn.'),
  elm: entry('Tree', 'Elm', 'Ulmus', 'The common tree of the lanes and field edges round London. Elm lasts under water, so it served for pumps, piles and pipes.'),
  ash: entry('Tree', 'Ash', 'Fraxinus excelsior', 'Tough and springy wood, used for tool handles, staves, hoops and cart shafts.'),
  apple: entry('Fruit tree', 'Apple', 'Malus domestica', 'October ends the apple harvest. Pippins and costards were named kinds, and a costermonger was first a seller of costards.'),
  willow: entry('Tree', 'Willow', 'Salix', 'Grown by water and cut every few years. The rods made baskets, hurdles and fish traps.'),
  poplar: entry('Tree', 'Poplar', 'Populus', 'A quick-growing tree of wet ground and stream sides.'),
  hawthorn: entry('Tree', 'Hawthorn', 'Crataegus monogyna', 'Also called whitethorn or quickset. It was the usual plant for a hedge. The red haws hang on into winter.'),
  hedge: entry('Hedge', 'Quickset hedge', 'Crataegus monogyna', 'Hawthorn planted close and laid to make a stock-proof fence round a close or garden.'),
  ivy: entry('Climber', 'Ivy', 'Hedera helix', 'A bush of ivy hung on a pole was an old sign of a house that sold wine.'),
  vine: entry('Climber', 'Grape vine', 'Vitis vinifera', 'Trained against a warm wall. English grapes often failed to ripen, and the sour juice went to the kitchen as verjuice.'),
  marigold: entry('Garden herb', 'Pot marigold', 'Calendula officinalis', 'Grown for the kitchen as much as for show. The petals were dried to colour and flavour broths.'),
  gillyflower: entry('Garden flower', 'Clove gillyflowers', 'Dianthus caryophyllus', 'The clove-scented pink that was steeped in wine, and so was also called sops-in-wine. It was kept over winter in pots.'),
  rosemary: entry('Garden herb', 'Rosemary', 'Salvia rosmarinus', 'Worn at weddings and carried at burials, and burnt to sweeten a sickroom.'),
  sage: entry('Garden herb', 'Sage', 'Salvia officinalis', 'A kitchen herb, also steeped in ale and praised in the old verses of health.'),
  bay: entry('Garden shrub', 'Bay', 'Laurus nobilis', 'Its leaves flavoured broths and were strewn or burnt for their sweet smell.'),
  rue: entry('Garden herb', 'Rue', 'Ruta graveolens', 'Bitter and strong-smelling, called herb of grace. Many trusted it against the plague.'),
  coleworts: entry('Garden', 'Coleworts', 'Brassica oleracea', 'Cabbages and their loose-leaved kin, the everyday greens of the pottage pot.'),
  turnips: entry('Garden', 'Turnips', 'Brassica rapa', 'A garden root, boiled in pottage or roasted in the embers.'),
  carrots: entry('Garden', 'Carrots', 'Daucus carota', 'The carrots of the 1590s were yellow or dark red. The orange carrot came later.'),
  parsnips: entry('Garden', 'Parsnips', 'Pastinaca sativa', 'A sweet root, sweeter after frost, and eaten most on fish days and in Lent.'),
  onions: entry('Garden', 'Onions', 'Allium cepa', 'Pulled in late summer, dried and plaited into ropes to keep through the winter.'),
  leeks: entry('Garden', 'Leeks', 'Allium porrum', 'A pot-herb that stands in the ground through winter.'),
  spinach: entry('Garden', 'Spinach', 'Spinacia oleracea', 'Boiled and buttered, or baked in tarts.'),
  lettuce: entry('Garden', 'Lettuce', 'Lactuca sativa', 'Eaten as a sallet with oil and vinegar, and boiled in pottage.'),
  sorrel: entry('Garden', 'Sorrel', 'Rumex acetosa', 'A sharp leaf, pounded into green sauce for meat and fish.'),
  weeds: entry('Waste ground', 'Nettles and docks', 'Urtica dioica, Rumex', 'The weeds of trodden and manured ground. Young nettles went into spring pottage.'),
  stubble: entry('Field', 'Stubble', '', 'A field after harvest. The parish’s animals graze it until it is ploughed.'),
  fallow: entry('Field', 'Ploughed fallow', '', 'Land turned and rested. October is the month for sowing wheat and rye on it.'),
  pasture: entry('Field', 'Pasture', '', 'Grass kept for cattle and horses. Much of the land near London fed the City’s animals and supplied its hay.'),
}

export const foods = {
  apples: entry('Food', 'Apples', '', 'Fresh from the autumn harvest. Pippins kept longest. Costards were large cooking apples.'),
  pears: entry('Food', 'Pears', '', 'Wardens were the hard keeping kind, baked in pies with spice and sugar.'),
  turnips: entry('Food', 'Turnips', '', 'A cheap root for the pottage pot. John Gerard, in his Herball of 1597, thought best of the small ones grown in the sandy ground at Hackney and sold in Cheapside.'),
  coleworts: entry('Food', 'Coleworts', '', 'Cabbages and loose greens, brought in daily from the gardens outside the walls.'),
  onions: entry('Food', 'A rope of onions', '', 'Plaited by the dried tops and hung to keep through winter.'),
  garlic: entry('Food', 'A rope of garlic', '', 'Called the poor man’s treacle, a cheap guard against sickness. Its smell marked the eater as common.'),
  herbs: entry('Food', 'Bunches of herbs', '', 'Thyme, sage, parsley and rosemary, tied and sold by the bunch for the pot and for strewing.'),
  bread: entry('Food', 'Loaves', '', 'Manchet was the fine white bread and cheat the common wheaten loaf. The Assize of Bread fixed how much a penny loaf must weigh.'),
  cheese: entry('Food', 'Cheese', '', 'Much of London’s came from the dairies of Suffolk and Essex. Banbury made a thin kind that was well known.'),
  butter: entry('Food', 'Butter', '', 'Salted to keep, and packed in tubs and earthen pots.'),
  beer: entry('Drink', 'A cask of beer', '', 'Hopped beer keeps longer than the old unhopped ale. A beer barrel held 36 gallons and an ale barrel 32.'),
  jug: entry('Vessel', 'Stoneware jug', 'Bartmann', 'Salt-glazed stoneware from the Rhineland, shipped to London in great numbers, with a bearded face on the neck.'),
  cup: entry('Vessel', 'Cup', '', 'Turned wood, earthenware or pewter, according to the house.'),
  bowl: entry('Vessel', 'Wooden bowl', '', 'Turned from ash or sycamore. Most people ate from wood.'),
  tankard: entry('Vessel', 'Water tankard', '', 'A tall coopered vessel, narrow at the top, holding about three gallons. Water-bearers filled them at the conduits and carried them to houses.'),
  fruit: entry('Food', 'Fruit', '', 'Apples, pears and plums from the orchards of Kent and the gardens across the river.'),
  sack: entry('Goods', 'Sacks', '', 'Meal, malt or grain, carried in from the country by cart and packhorse.'),
  hay: entry('Goods', 'A load of hay', '', 'Fodder for the City’s horses, mown in the meadows round London.'),
}

// A hanging sign, by what is painted on it.
const signNote = 'Houses had no numbers. A shop or an inn was known by the sign that hung over its door.'
const signNotes = {
  'White Greyhound':
    'John Harrison’s bookshop in Paul’s Churchyard traded at this sign. Venus and Adonis was sold there in 1593.',
  'Paul’s Head':
    'A tavern by the South Chain of the churchyard. Stow says the house was of old called Paul’s Brewhouse. The painting on the board is invented.',
}
const signCards = new Map()
export function signFor(name) {
  if (!signCards.has(name))
    signCards.set(name, entry('Sign', /^The /.test(name) ? name : 'The ' + name, '', signNotes[name] || signNote))
  return signCards.get(name)
}
export const wares = {
  crate: entry('Object', 'Packing crate', '', 'A wooden box with battens across the boards.'),
  stool: entry('Furniture', 'Stool', '', 'A low wooden seat. The rails keep the legs from spreading.'),
  pike: entry('Object', 'Pike', '', 'A long wooden shaft tipped with an iron point.'),
  cask: entry('Object', 'Cask', '', 'Coopered oak staves bound with hoops. A kilderkin was half a barrel and a firkin a quarter.'),
  besom: entry('Object', 'Besom', '', 'A broom of birch twigs bound to a staff.'),
  cudgel: entry('Object', 'Cudgel', '', 'A short thick stick. The cry of “Clubs!” called London apprentices out to a street fight.'),
  ballad: entry('Print', 'Broadside ballads', '', 'Verse printed on one side of a sheet, often under a woodcut, sold for about a penny and sung by the seller to a known tune.'),
  cloth: entry('Goods', 'Bolts of cloth', '', 'A mercer dealt in silks, velvets and fine linens, most of them brought from abroad.'),
  silk: entry('Goods', 'Lengths of silk', '', 'Italian and other foreign silks. The laws of apparel limited by rank who might wear them.'),
  linen: entry('Goods', 'Linen', '', 'Shirts, smocks, bands and sheets. Much fine linen came from the Low Countries, called holland.'),
  plate: entry('Goods', 'Gilt plate', '', 'Cups, salts and spoons of silver, some gilded. Each piece carried the leopard’s head mark of the London assay.'),
  lantern: entry('Object', 'Lantern', '', 'A candle behind panes of thin horn. City orders told householders to hang one at the door on dark winter evenings.'),
  candle: entry('Object', 'Tallow candle', '', 'Made from mutton or beef fat. It smoked and smelt. Wax was for those who could pay for it.'),
  logs: entry('Fuel', 'Billets', '', 'Firewood cut to length. A statute fixed the size of billets and faggots sold in London.'),
  washing: entry('Household', 'Linen drying', '', 'Washed with lye made from wood ash, beaten, and laid or hung out to dry and bleach.'),
  cart: entry('Vehicle', 'Cart', '', 'Two wheels and one horse. The carmen who worked London’s streets were licensed by the City.'),
  quill: entry('Writing', 'Goose quill', '', 'Cut with a penknife to a split nib, and cut again as it wore.'),
  ink: entry('Writing', 'Ink', '', 'Oak galls, copperas and gum arabic steeped in wine or rainwater. It goes on pale and darkens as it dries.'),
  paper: entry('Writing', 'Paper', '', 'Made from linen rags. Nearly all white paper was imported, most of it from France.'),
  book: entry('Book', 'A bound book', '', ''),
  loom: entry('Tool', 'Loom', '', ''),
  wherry: entry('Boat', 'Wherry', '', 'The hired boat of the Thames, rowed by one or two watermen. It was the quickest way across and along the river.'),
  pump: entry('Object', 'Pump', '', 'A bored elm trunk with a leather valve inside, worked by a handle.'),
}

// What lies in the shops of the wider city (src/places/trade-goods.js).
export const goods = {
  shoes: entry('Goods', 'A pair of shoes', '', 'Neat’s leather, sewn with waxed thread and tied over the instep with a latchet. A plain pair cost about a shilling.'),
  gloves: entry('Goods', 'Gloves', '', 'Kid, sheepskin or dogskin, dressed soft with alum. John Shakespeare of Stratford was a glover.'),
  knives: entry('Goods', 'Knives', '', 'People carried their own knife to table. London cutlers stamped each blade with a maker’s mark.'),
  ironware: entry('Goods', 'Ironware', '', 'Pots, nails, hinges and horseshoes. Much of the iron came from the furnaces of the Weald.'),
  mutton: entry('Food', 'Mutton', '', 'The commonest meat of the City after beef. Butchers were forbidden to sell it in Lent.'),
  pie: entry('Food', 'A raised pie', '', 'Meat baked in a thick standing crust. A cook’s shop sold them hot, and would bake what a customer brought.'),
  arrows: entry('Goods', 'Arrows', '', 'Ash or birch shafts, goose feathers and iron heads. In Grub Street Stow remembered bowyers, fletchers and bowstring-makers.'),
}

// Loose things of the surveyed streets (src/london/loose.js). See
// src/london/notes/loose-things.md for what each rests on.
export const loose = {
  butt: entry('Cask', 'A butt', 'or pipe', 'The great wine cask of 126 gallons, half a tun. Too heavy to lift; coopers and porters rolled it.'),
  hogshead: entry('Cask', 'A hogshead', '', 'Sixty-three gallons of wine, or fifty-four of beer. Rolled on its bilge, not carried.'),
  barrel: entry('Cask', 'A beer barrel', '', 'Thirty-six gallons of beer, or thirty-two of ale. The brewers’ draymen rolled them down into the cellars.'),
  kilderkin: entry('Cask', 'A kilderkin', '', 'Half a barrel: eighteen gallons of beer. A strong man could shoulder one.'),
  firkin: entry('Cask', 'A firkin', '', 'A quarter barrel of beer or ale. Also used for butter and soap.'),
  bale: entry('Goods', 'A bale of cloth', '', 'Woollen cloth, London’s great export, pressed and sewn into canvas with a merchant’s mark in ink.'),
  basket: entry('Goods', 'A basket of apples', '', 'A costermonger’s basket of pippins or costards. The fruit-sellers cried their wares up and down the streets.'),
  apple: entry('Food', 'An apple', 'pippin', 'Fresh from the October harvest in the orchards of Kent and the gardens across the river.'),
  pail: entry('Vessel', 'A pail', '', 'Coopered staves in two wooden hoops, with a rope or wooden handle.'),
  tub: entry('Vessel', 'A tub', '', 'A low coopered tub for washing, brewing or salting.'),
  faggot: entry('Fuel', 'A faggot', '', 'A bundle of brushwood bound with a withy. A statute fixed the size of the faggots sold in London.'),
  billets: entry('Fuel', 'Billets', '', 'Split oak and beech cut to the lengths the statute set, stacked at the woodmonger’s door.'),
  barrow: entry('Object', 'A wheelbarrow', '', 'One wheel of wood and two handles, for dung, earth, stone and coal.'),
  ladder: entry('Object', 'A ladder', '', 'Two poles and rungs of split ash, left against the wall by a workman.'),
  ball: entry('Game', 'A football', '', 'A blown bladder in a leather case. Football in the streets was forbidden by the City again and again, and played again and again.'),
  bowl: entry('Game', 'A bowl', '', 'Turned from hard wood and made a little lopsided, so that it runs in a curve as it slows. The skill of the game is in reckoning that bias.'),
  jack: entry('Game', 'The jack', '', 'The small ball the players bowl at. The bowl that comes to rest nearest it wins.'),
  pin: entry('Game', 'Ninepins', 'kayles', 'Nine turned pins set in a square and knocked down with a bowl. Kayles was one of the games the statute of 1541 named as unlawful for servants and apprentices.'),
  alley: entry('Ground', 'A bowling alley', '', 'A strip of rolled turf or beaten earth behind a fence. Stow lamented that the open fields where Londoners once practised archery had been closed in, and the archers had crept into bowling alleys and dicing houses.'),
  shed: entry('Building', 'A bowling house', '', 'A shed for the bowls and a bench under cover. The keeper of a common alley needed a licence, and seldom had one.'),
  core: entry('Refuse', 'An apple core', '', 'Pippins are cried about the streets all October, and eaten as people walk.'),
  shell: entry('Refuse', 'An oyster shell', '', 'Oysters come up the Thames by the boatload and are cheap enough for anyone. The shells lie everywhere.'),
  bone: entry('Refuse', 'A bone', '', 'A knuckle of mutton, thrown out for the dogs.'),
  crock: entry('Refuse', 'A piece of a broken pot', '', 'Red earthenware with a little green glaze. A cracked pot goes into the street.'),
  leaf: entry('Refuse', 'A cabbage leaf', '', 'Pulled off and dropped by a herb-wife trimming her cabbages.'),
  cabbage: entry('Food', 'A cabbage', '', 'Fallen from a market basket. The gardens round London send them in by the cartload.'),
  turnip: entry('Food', 'A turnip', '', 'Eaten boiled, by poor people and by pigs.'),
  scrap: entry('Print', 'Waste paper', '', 'A spoiled sheet from a printer. Waste sheets are sold to line pie dishes and wrap groceries.'),
  shoe: entry('Object', 'An old shoe', '', 'Worn through at the sole. Cobblers buy old shoes to cut up for patches.'),
  stone: entry('Object', 'A loose stone', '', 'Worked loose from the paving by cart wheels and rain.'),
  bell: entry('Object', 'A hand bell', '', 'A brass bell with a turned handle. A crier, a bellman or a stall-keeper rang one to draw a crowd.'),
  target: entry('Target', 'A straw target', '', 'A boss of straw on a stand, for practice. Every man under sixty was bound by statute to keep a bow and shoot.'),
  sign: entry('Sign', 'A hanging sign', '', 'A painted board hung from an iron bracket over the door. It swung and creaked in the wind.'),
  lantern: entry('Object', 'A lantern', '', 'Horn panes round a candle, hung from a bracket at the door on dark evenings.'),
}

export const creatures = {
  swan: entry('Bird', 'Mute swan', 'Cygnus olor', 'Swans are the Queen’s, except those of a few owners who have her leave. The Vintners and the Dyers nick the bills of theirs.'),
  pigeon: entry('Bird', 'Pigeons', 'Columba livia', 'Dovecote birds gone wild. They had lived about London’s churches since the Middle Ages.'),
  dog: entry('Dog', 'Patch', '', 'A piebald cur. “Cur” was the plain word for a mongrel or working dog.'),
  cat: entry('Cat', 'A tabby cat', '', 'Kept against rats and mice, and left to feed itself.'),
  gull: entry('Bird', 'Gulls', '', ''),
  carthorse: entry('Horse', 'Cart horse', '', 'A strong horse of about thirteen to fifteen hands, much smaller than a modern Shire. It pulls from a padded collar, and the cart’s shafts ride in the tugs of its saddle.'),
  packhorse: entry('Horse', 'Pack horse', '', 'Small horses and ponies carried goods on wooden pack saddles where carts were not used, often from the country into the markets.'),
  carter: entry('Carter', 'A carman', '', 'A carter walked at his horse’s head. The City regulated London’s carmen and licensed the carts that worked its streets.'),
  packman: entry('Countryman', 'A countryman', '', 'Bringing goods in from the villages round London on a pack horse, led on foot.'),
  watercart: entry('Vehicle', 'A water butt', '', 'Most of London’s water was carried from the conduits by water-bearers. Water was also brought from the Thames in casks.'),
  timber: entry('Goods', 'Deals and balks', '', 'Sawn boards and squared timber. Much of London’s came by water, landed at the wharves along Thames Street.'),
  pig: entry('Animal', 'Pigs', '', 'Kept in yards and back lanes even inside the walls. City orders against swine in the streets were made again and again.'),
  hen: entry('Bird', 'Hens', '', 'Kept in yards for eggs. The Poultry took its name from the poulterers who sold fowls there.'),
  ridinghorse: entry('Horse', 'A saddle horse', '', 'Anyone who travelled far went on horseback, on a horse of his own or a hired hackney. Most were small by modern standards.'),
  gentleman: entry('Rider', 'A gentleman', '', 'Riding in to the City on his own horse, with a saddle cloth and a bridle with a bit.'),
  messenger: entry('Rider', 'A servant on an errand', '', 'Carrying letters or a message for his master. Letters went by hand, by carriers, or by the posts that kept horses on the main roads.'),
  countryman: entry('Rider', 'A countryman', '', 'In from the villages round London on a small horse or a pony.'),
  drover: entry('Drover', 'A drover', '', 'Cattle and sheep came to London on foot, driven by drovers to Smithfield, the live market outside the walls.'),
  cattle: entry('Animal', 'Cattle', '', 'Smaller and more various in colour than most modern cattle, and usually horned. Many were driven from Wales and the north to be fattened near London.'),
  sheep: entry('Animal', 'Sheep', '', 'Small, often horned, and white, grey, brown or black. Flocks were driven in to Smithfield and on to the butchers.'),
  cur: entry('Dog', 'A dog', '', 'Mongrels and working curs were everywhere. Mastiffs guarded yards and were kept for baiting on Bankside.'),
  goose: entry('Bird', 'Geese', '', 'Driven in to London on foot, sometimes from far off. Michaelmas, at the end of September, was the season for a fat goose.'),
}

// The same choice every time for the same place, so a thing stays what it is.
export function chosen(list, seed) {
  const v = Math.sin(seed * 12.9898 + 4.1) * 43758.5453
  return list[Math.floor((v - Math.floor(v)) * list.length)]
}

// Which kind of ware each is, and which entry each ware goes back to.
for (const list of [foods, wares, goods]) for (const [key, e] of Object.entries(list)) Object.defineProperty(e, 'key', { value: key })
lend({ ...loose, ...foods, ...goods, ...wares, fish: entry('Food', 'Fish', '', ''), scales: entry('Tool', 'Scales', '', '') })
