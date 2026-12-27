// What the things in the world are. Each entry has a kind, a name, sometimes
// a second name, and a short note. Notes give only what is well attested for
// London in the 1590s. Latin plant names are modern and are there to identify
// the plant; nobody in 1593 used them in this form.
import { lend } from './ware.js'

const entry = (kind, name, also, note) => ({ kind, name, also, note })

export const plants = {
  oak: entry('Tree', 'Oak', 'Quercus robur', 'Timber for house frames and ships. Tanners use the bark, and swine fatten on the acorns in autumn.'),
  elm: entry('Tree', 'Elm', 'Ulmus', 'The common tree of the lanes and field edges round London. Elm lasts under water, so it serves for pumps, piles and pipes.'),
  ash: entry('Tree', 'Ash', 'Fraxinus excelsior', 'Tough, springy wood for tool handles, staves, hoops and cart shafts.'),
  apple: entry('Fruit tree', 'Apple', 'Malus domestica', 'October ends the apple harvest. Pippins keep best, costards cook well, and a costermonger is first a seller of costards.'),
  willow: entry('Tree', 'Willow', 'Salix', 'Grown by water and cut every few years for baskets, hurdles and fish traps.'),
  poplar: entry('Tree', 'Poplar', 'Populus', 'A quick-growing tree of wet ground and stream sides.'),
  hawthorn: entry('Tree', 'Hawthorn', 'Crataegus monogyna', 'Also called whitethorn or quickset, the usual plant for a hedge. Its red haws hang on into winter.'),
  hedge: entry('Hedge', 'Quickset hedge', 'Crataegus monogyna', 'Hawthorn planted close and laid to make a stock-proof fence round a close or garden.'),
  ivy: entry('Climber', 'Ivy', 'Hedera helix', 'A bush of ivy hung on a pole is the common sign of a tavern that sells wine.'),
  vine: entry('Climber', 'Grape vine', 'Vitis vinifera', 'Trained against a warm wall. English grapes seldom ripen sweet, so the sharp juice goes to the kitchen as verjuice.'),
  marigold: entry('Garden herb', 'Pot marigold', 'Calendula officinalis', 'Grown for the kitchen as much as for show, its dried petals colouring and flavouring broths.'),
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
  lettuce: entry('Garden', 'Lettuce', 'Lactuca sativa', 'Eaten as a sallet with oil and vinegar, or boiled in pottage.'),
  sorrel: entry('Garden', 'Sorrel', 'Rumex acetosa', 'A sharp leaf, pounded into green sauce for meat and fish.'),
  weeds: entry('Waste ground', 'Nettles and docks', 'Urtica dioica, Rumex', 'Weeds of trodden and manured ground. Young nettles go into spring pottage.'),
  stubble: entry('Field', 'Stubble', '', 'A field after harvest. The parish’s animals graze it until it is ploughed.'),
  fallow: entry('Field', 'Ploughed fallow', '', 'Land turned and rested. October is the month for sowing wheat and rye on it.'),
  pasture: entry('Field', 'Pasture', '', 'Grass kept for cattle and horses. Much of the ground near London feeds the City’s beasts and supplies its hay.'),
}

export const foods = {
  apples: entry('Food', 'Apples', '', 'Fresh from the autumn harvest. Pippins keep longest; costards are large cooking apples.'),
  pears: entry('Food', 'Pears', '', 'Hard keeping wardens, best baked in pies with spice and sugar.'),
  turnips: entry('Food', 'Turnips', '', 'A cheap root for the pottage pot. John Gerard, in his Herball of 1597, thought best of the small ones grown in the sandy ground at Hackney and sold in Cheapside.'),
  coleworts: entry('Food', 'Coleworts', '', 'Cabbages and loose greens, brought in daily from the gardens outside the walls.'),
  onions: entry('Food', 'A rope of onions', '', 'Plaited by the dried tops and hung to keep through winter.'),
  garlic: entry('Food', 'A rope of garlic', '', 'The poor man’s treacle, a cheap guard against sickness, though its smell marks the eater as common.'),
  herbs: entry('Food', 'Bunches of herbs', '', 'Thyme, sage, parsley and rosemary, tied by the bunch for the pot and for strewing.'),
  bread: entry('Food', 'Loaves', '', 'Manchet is the fine white bread and cheat the common wheaten loaf. The Assize of Bread fixes what a penny loaf must weigh.'),
  cheese: entry('Food', 'Cheese', '', 'Most of London’s comes from the dairies of Suffolk and Essex, alongside the thin cheese of Banbury.'),
  butter: entry('Food', 'Butter', '', 'Salted to keep, and packed in tubs and earthen pots.'),
  beer: entry('Drink', 'A cask of beer', '', 'Hopped beer keeps longer than unhopped ale. A beer barrel holds 36 gallons and an ale barrel 32.'),
  jug: entry('Vessel', 'Stoneware jug', 'Bartmann', 'Salt-glazed stoneware shipped from the Rhineland in great numbers, stamped with a bearded face on the neck.'),
  cup: entry('Vessel', 'Cup', '', 'Turned wood, earthenware or pewter, according to the house.'),
  bowl: entry('Vessel', 'Wooden bowl', '', 'Turned from ash or sycamore, like most of what people eat from.'),
  tankard: entry('Vessel', 'Water tankard', '', 'A tall coopered vessel, narrow at the top, holding about three gallons. Water-bearers fill them at the conduits and carry them from door to door.'),
  fruit: entry('Food', 'Fruit', '', 'Apples, pears and plums from the orchards of Kent and the gardens across the river.'),
  sack: entry('Goods', 'Sacks', '', 'Meal, malt or grain, carried in from the country by cart and packhorse.'),
  hay: entry('Goods', 'A load of hay', '', 'Fodder for the City’s horses, mown in the meadows round London.'),
}

// A hanging sign, by what is painted on it.
const signNote = 'Houses carry no numbers. A shop or an inn is known by the sign hanging over its door.'
const signNotes = {
  'White Greyhound':
    'John Harrison’s bookshop in Paul’s Churchyard, where Venus and Adonis is on sale this year.',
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
  cask: entry('Object', 'Cask', '', 'Coopered oak staves bound with hoops. A kilderkin is half a barrel and a firkin a quarter.'),
  besom: entry('Object', 'Besom', '', 'A broom of birch twigs bound to a staff.'),
  cudgel: entry('Object', 'Cudgel', '', 'A short thick stick. The cry of “Clubs!” brings London apprentices out to a street fray.'),
  ballad: entry('Print', 'Broadside ballads', '', 'Verse printed on one side of a sheet, often under a woodcut, sold for a penny and sung by the seller to a known tune.'),
  cloth: entry('Goods', 'Bolts of cloth', '', 'Silks, velvets and fine linens from a mercer’s counter, most of them brought from abroad.'),
  silk: entry('Goods', 'Lengths of silk', '', 'Italian and foreign silks. The laws of apparel set by rank who may wear them.'),
  linen: entry('Goods', 'Linen', '', 'Shirts, smocks, bands and sheets. The finest comes from the Low Countries, called holland.'),
  plate: entry('Goods', 'Gilt plate', '', 'Cups, salts and spoons of silver, some gilded, stamped with the leopard’s head of the London assay.'),
  lantern: entry('Object', 'Lantern', '', 'A candle behind panes of thin horn. City orders bid householders hang one at the door on dark winter evenings.'),
  candle: entry('Object', 'Tallow candle', '', 'Dipped from mutton or beef fat. It smokes and smells; beeswax is for those who can pay.'),
  logs: entry('Fuel', 'Billets', '', 'Firewood cut to length under the City’s assize for billets and faggots.'),
  washing: entry('Household', 'Linen drying', '', 'Washed with wood-ash lye, beaten, and hung or laid out to dry and whiten.'),
  cart: entry('Vehicle', 'Cart', '', 'Two wheels and one horse. London’s carmen hold their licences from the City.'),
  quill: entry('Writing', 'Goose quill', '', 'Cut with a penknife to a split nib, and pared again as it wears.'),
  ink: entry('Writing', 'Ink', '', 'Oak galls, copperas and gum arabic steeped in wine or rainwater. It goes on pale and darkens as it dries.'),
  paper: entry('Writing', 'Paper', '', 'Made from linen rags, nearly all white writing paper brought over from France.'),
  book: entry('Book', 'A bound book', '', ''),
  loom: entry('Tool', 'Loom', '', ''),
  wherry: entry('Boat', 'Wherry', '', 'A hired Thames boat rowed by one or two watermen, the quickest way across or along the river.'),
  pump: entry('Object', 'Pump', '', 'A bored elm trunk with a leather valve inside, worked by a handle.'),
}

// What lies in the shops of the wider city (src/places/trade-goods.js).
export const goods = {
  shoes: entry('Goods', 'A pair of shoes', '', 'Neat’s leather sewn with waxed thread and tied over the instep with a latchet, about a shilling for a plain pair.'),
  gloves: entry('Goods', 'Gloves', '', 'Kid, sheepskin or dogskin, dressed soft with alum. Will’s own father in Stratford is a glover.'),
  knives: entry('Goods', 'Knives', '', 'People carry their own knife to table. London cutlers stamp each blade with a maker’s mark.'),
  ironware: entry('Goods', 'Ironware', '', 'Pots, nails, hinges and horseshoes. Much of the iron comes from the furnaces of the Weald.'),
  mutton: entry('Food', 'Mutton', '', 'The commonest meat of the City after beef. Butchers are forbidden to sell it in Lent.'),
  pie: entry('Food', 'A raised pie', '', 'Meat baked in a thick standing crust. A cook’s shop sells them hot, or bakes what a customer brings.'),
  arrows: entry('Goods', 'Arrows', '', 'Ash or birch shafts, goose feathers and iron heads. In Grub Street Stow remembered bowyers, fletchers and bowstring-makers.'),
}

// Loose things of the surveyed streets (src/london/loose.js). See
// src/london/notes/loose-things.md for what each rests on.
export const loose = {
  butt: entry('Cask', 'A butt', 'or pipe', 'The great wine cask of 126 gallons, half a tun. Too heavy to lift; coopers and porters roll it.'),
  hogshead: entry('Cask', 'A hogshead', '', 'Sixty-three gallons of wine, or fifty-four of beer, rolled on its bilge.'),
  barrel: entry('Cask', 'A beer barrel', '', 'Thirty-six gallons of beer, or thirty-two of ale, rolled down into tavern cellars by the brewers’ draymen.'),
  kilderkin: entry('Cask', 'A kilderkin', '', 'Half a barrel, eighteen gallons of beer. A strong man can shoulder one.'),
  firkin: entry('Cask', 'A firkin', '', 'A quarter barrel of beer or ale, also used for butter and soap.'),
  bale: entry('Goods', 'A bale of cloth', '', 'Woollen cloth, London’s great export, pressed and sewn into canvas with a merchant’s mark in ink.'),
  basket: entry('Goods', 'A basket of apples', '', 'A costermonger’s basket of pippins or costards, cried up and down the streets.'),
  apple: entry('Food', 'An apple', 'pippin', 'Fresh from the October harvest in the orchards of Kent and the gardens across the river.'),
  pail: entry('Vessel', 'A pail', '', 'Coopered staves in two wooden hoops, with a rope or wooden handle.'),
  tub: entry('Vessel', 'A tub', '', 'A low coopered tub for washing, brewing or salting.'),
  faggot: entry('Fuel', 'A faggot', '', 'A bundle of brushwood bound with a withy to the size the statute requires.'),
  billets: entry('Fuel', 'Billets', '', 'Split oak and beech cut to statute length, stacked at the woodmonger’s door.'),
  barrow: entry('Object', 'A wheelbarrow', '', 'One wheel of wood and two handles, for dung, earth, stone and coal.'),
  ladder: entry('Object', 'A ladder', '', 'Two poles and rungs of split ash, left against the wall by a workman.'),
  ball: entry('Game', 'A football', '', 'A blown bladder in a leather case. Forbidden in the streets by the City again and again, and played again and again.'),
  bowl: entry('Game', 'A bowl', '', 'Turned from hard wood and weighted a little to one side so it runs in a curve as it slows. The skill is reckoning that bias.'),
  jack: entry('Game', 'The jack', '', 'The small ball the players bowl at. The bowl lying nearest it wins.'),
  pin: entry('Game', 'Ninepins', 'kayles', 'Nine turned pins set in a square and knocked down with a bowl, unlawful by statute for servants and apprentices.'),
  alley: entry('Ground', 'A bowling alley', '', 'A strip of rolled turf or beaten earth behind a fence. Stow lamented that the open fields where Londoners once practised archery had been closed in, and the archers had crept into bowling alleys and dicing houses.'),
  shed: entry('Building', 'A bowling house', '', 'A shed for the bowls and a bench under cover. Common alleys need a licence, and seldom have one.'),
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
  bell: entry('Object', 'A hand bell', '', 'A brass bell with a turned handle, rung by a crier, a bellman or a stall-keeper to draw a crowd.'),
  target: entry('Target', 'A straw target', '', 'A boss of straw on a stand for practice. Every man under sixty is bound by statute to keep a bow and shoot.'),
  sign: entry('Sign', 'A hanging sign', '', 'A painted board hung from an iron bracket over the door, swinging and creaking in the wind.'),
  lantern: entry('Object', 'A lantern', '', 'Horn panes round a candle, hung from a bracket at the door on dark evenings.'),
}

export const creatures = {
  swan: entry('Bird', 'Mute swan', 'Cygnus olor', 'Swans on the Thames are the Queen’s, save those kept by royal leave. The Vintners and the Dyers nick the bills of theirs.'),
  pigeon: entry('Bird', 'Pigeons', 'Columba livia', 'Dovecote birds gone wild, nesting on every church tower and cornice in London.'),
  dog: entry('Dog', 'Patch', '', 'A piebald cur, quick of nose and at home in the market.'),
  cat: entry('Cat', 'A tabby cat', '', 'Kept against rats and mice, and left to find its own supper.'),
  gull: entry('Bird', 'Gulls', '', ''),
  carthorse: entry('Horse', 'Cart horse', '', 'A stout workhorse of fourteen hands or so, pulling from a padded collar with the cart shafts riding in its saddle tugs.'),
  packhorse: entry('Horse', 'Pack horse', '', 'A sturdy pony or cob carrying goods in a wooden pack saddle from the country into the London markets.'),
  carter: entry('Carter', 'A carman', '', 'Walks at his horse’s head, driving a cart licensed by the City.'),
  packman: entry('Countryman', 'A countryman', '', 'In from the villages round London on foot beside his pack horse.'),
  watercart: entry('Vehicle', 'A water butt', '', 'Most London water comes from the conduits in tankards, though carters also haul Thames water up the hill in casks.'),
  timber: entry('Goods', 'Deals and balks', '', 'Sawn boards and squared timber, landed by water at the wharves along Thames Street.'),
  pig: entry('Animal', 'Pigs', '', 'Kept in yards and back lanes even inside the walls, despite the City’s orders against loose swine.'),
  hen: entry('Bird', 'Hens', '', 'Kept in yards for eggs. The Poultry takes its name from the poulterers who sell fowls there.'),
  ridinghorse: entry('Horse', 'A saddle horse', '', 'For any long journey a man rides his own beast or hires a hackney at an inn.'),
  gentleman: entry('Rider', 'A gentleman', '', 'Riding into the City on his own horse, with a saddle cloth and curbed bridle.'),
  messenger: entry('Rider', 'A servant on an errand', '', 'Carrying letters or a message for his master along the road.'),
  countryman: entry('Rider', 'A countryman', '', 'In from the villages round London on a small horse or pony.'),
  drover: entry('Drover', 'A drover', '', 'Bringing cattle and sheep to London on foot for the live market at Smithfield.'),
  cattle: entry('Animal', 'Cattle', '', 'Small, horned beasts of varied coat, driven down from Wales and the north to be fattened near London.'),
  sheep: entry('Animal', 'Sheep', '', 'Small, often horned, white, grey, brown or black, driven in flocks to Smithfield and the shambles.'),
  cur: entry('Dog', 'A dog', '', 'A mongrel or working cur. Mastiffs guard the yards, and are kept for the baiting on Bankside.'),
  goose: entry('Bird', 'Geese', '', 'Driven into London on foot from the country, fattest around Michaelmas at the end of September.'),
}

// The same choice every time for the same place, so a thing stays what it is.
export function chosen(list, seed) {
  const v = Math.sin(seed * 12.9898 + 4.1) * 43758.5453
  return list[Math.floor((v - Math.floor(v)) * list.length)]
}

// Which kind of ware each is, and which entry each ware goes back to.
for (const list of [foods, wares, goods]) for (const [key, e] of Object.entries(list)) Object.defineProperty(e, 'key', { value: key })
lend({ ...loose, ...foods, ...goods, ...wares, fish: entry('Food', 'Fish', '', ''), scales: entry('Tool', 'Scales', '', '') })
