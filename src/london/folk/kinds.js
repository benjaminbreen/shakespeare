// Who the people of the surveyed streets are: the trades kept in each
// street, the people of a shop, and the figures of the street at large.
// The reasons and sources are in src/london/notes/townsfolk.md.
//
// A kind is { title, dress, rank, kind, job, cry, talk, until, pace }:
//   title  what the pointer calls them
//   dress  the calling the wardrobe dresses them as (src/players/callings.js)
//   rank   for the wardrobe, and for who gives way to whom
//   kind   figure kind, 'woman' for women
//   job    the work pose and goods (src/town/trade.js)
//   cry    which cries they call (commons.js `street.cries`)
//   talk   which lines they say to Will (commons.js `street.talk`)
//   until  the last hour they are out: 0 morning, 1 dusk, 2 night

// Trades of the shops by street, after Stow's Survey (1598, 1603). A
// street missing here keeps the ordinary run of shops of its district.
export const streetTrades = {
  'Foster Lane': ['goldsmith', 'goldsmith', 'shop'],
  'Gutter Lane': ['goldsmith', 'shop'],
  'Lombard Street': ['goldsmith', 'mercer', 'draper'],
  'Birchin Lane': ['draper', 'broker'],
  'Paternoster Row': ['mercer', 'stationer', 'shop'],
  'Ave Maria Lane': ['stationer', 'shop'],
  'Creed Lane': ['stationer', 'shop'],
  'Little Eastcheap': ['butcher', 'cook', 'cook'],
  'Pudding Lane': ['butcher', 'shop'],
  'Billingsgate': ['fish', 'fish', 'tavern'],
  'St Mary at Hill': ['fish', 'shop'],
  'Knightrider Street': ['fish', 'shop'],
  'Ironmonger Lane': ['ironmonger', 'mercer'],
  'Lothbury': ['founder', 'founder'],
  'Grub Street': ['fletcher', 'fletcher', 'shop'],
  'Houndsditch': ['broker', 'broker', 'shop'],
  'Cloth Fair': ['draper', 'draper'],
  'Basinghall Street': ['draper', 'shop'],
  'Fleet Street': ['stationer', 'stationer', 'tavern', 'haberdasher', 'cutler', 'tailor', 'grocer', 'shop', 'shop'],
  'Holborn': ['alehouse', 'shop', 'shop', 'tailor', 'baker', 'smith', 'chandler', 'shoemaker'],
  'Chancery Lane': ['scrivener', 'shop'],
  'Long Southwark': ['shop', 'alehouse', 'butcher', 'baker', 'chandler', 'shoemaker', 'shop'],
  'Bermondsey Street': ['tanner', 'shop'],
  'Aldgate Street': ['butcher', 'shop', 'shop'],
  'Cheapside': ['mercer', 'mercer', 'mercer', 'goldsmith', 'haberdasher', 'draper', 'grocer'],
  'Poultry': ['grocer', 'haberdasher', 'upholder', 'grocer', 'haberdasher', 'tavern'],
  'Cornhill': ['draper', 'upholder', 'broker', 'haberdasher', 'tavern', 'ironmonger', 'shop'],
  'Bishopsgate Street': ['alehouse', 'draper', 'cutler', 'chandler', 'shop'],
  'Gracechurch Street': ['poulterer', 'poulterer', 'grocer', 'haberdasher', 'tavern'],
  'Paul’s Churchyard': ['stationer', 'stationer', 'stationer', 'haberdasher', 'scrivener'],
  'South Churchyard': ['stationer', 'scrivener', 'tailor', 'chandler', 'shoemaker', 'shop'],
  'Old Change': ['goldsmith', 'mercer', 'haberdasher', 'tailor'],
  'Carter Lane': ['scrivener', 'chandler', 'baker', 'smith', 'tailor', 'shop', 'shop'],
  'St Andrew’s Hill': ['shop', 'shop', 'chandler', 'tailor', 'baker', 'shoemaker'],
  'St Martin’s le Grand': ['shoemaker', 'shoemaker', 'shoemaker', 'tailor', 'shop'],
  'London Wall': ['currier', 'currier', 'shop'],
  'Hosier Lane': ['shop', 'tailor', 'chandler'],
  'Long Lane': ['broker', 'broker', 'alehouse', 'shop'],
  'Giltspur Street': ['smith', 'cutler', 'shop'],
}
// Some streets change trade along their length.
export function tradesAt(name, x, z) {
  // The Shambles of St Nicholas, at the Cheapside end of Newgate Street.
  if (name === 'Newgate Street') return z > -150 ? ['butcher', 'butcher', 'shop'] : ['shop']
  // Thames Street by the bridge foot and Billingsgate: cooks and fish.
  if (name === 'Thames Street') {
    if (z > 15 && z < 60) return ['cook', 'fish', 'shop']
    if (z >= 60 && z < 120) return ['fish', 'fish', 'tavern']
    if (z < -200) return ['ironmonger', 'tavern', 'shop']
    return ['shop', 'tavern']
  }
  return streetTrades[name] || null
}
// The ordinary shops of a district.
const ordinary = {
  city: ['grocer', 'haberdasher', 'shop', 'shop', 'tailor', 'cutler', 'chandler', 'baker', 'shoemaker'],
  edge: ['shop', 'chandler', 'shoemaker', 'alehouse', 'baker', 'smith'],
  bank: ['shop', 'chandler', 'alehouse', 'shoemaker', 'baker', 'smith'],
}
export const pickTrade = (name, x, z, district, u) => {
  const list = tradesAt(name, x, z) || ordinary[district] || ordinary.city
  return list[Math.floor(u * list.length) % list.length]
}

// The shops. `master` stands at the door or works; `boy` is the
// apprentice who cries the wares; `man` is a journeyman at work.
export const shops = {
  goldsmith: { title: 'Goldsmith', dress: 'Goldsmith', job: 'goldsmith', cry: 'goldsmith' },
  mercer: { title: 'Mercer', dress: 'Mercer', job: 'mercer', cry: 'mercer' },
  draper: { title: 'Draper', dress: 'Draper', job: 'local', cry: 'draper' },
  stationer: { title: 'Stationer', dress: 'Haberdasher', job: 'books', cry: 'stationer' },
  butcher: { title: 'Butcher', dress: 'Grocer', job: 'work', cry: 'butcher' },
  fish: { title: 'Fishmonger', dress: 'Grocer', job: 'work', cry: 'fish' },
  cook: { title: 'Cook', dress: 'Grocer', job: 'work', cry: 'cook' },
  tavern: { title: 'Vintner', dress: 'Innkeeper', job: 'local', cry: 'tapster', boy: 'Drawer', man: 'Drawer' },
  alehouse: { title: 'Alehouse keeper', dress: 'Innkeeper', job: 'local', cry: 'tapster', boy: 'Tapster', man: 'Tapster' },
  ironmonger: { title: 'Ironmonger', dress: 'Craftsman', job: 'work', cry: 'ironmonger' },
  founder: { title: 'Founder', dress: 'Craftsman', job: 'work', cry: 'founder' },
  fletcher: { title: 'Fletcher', dress: 'Craftsman', job: 'work', cry: 'fletcher' },
  upholder: { title: 'Upholsterer', dress: 'Haberdasher', job: 'local', cry: 'broker' },
  poulterer: { title: 'Poulterer', dress: 'Grocer', job: 'work', cry: 'butcher' },
  currier: { title: 'Currier', dress: 'Tanner', job: 'work', cry: 'shop' },
  broker: { title: 'Broker', dress: 'Haberdasher', job: 'local', cry: 'broker' },
  scrivener: { title: 'Scrivener', dress: 'Scrivener', job: 'books', cry: 'shop' },
  tanner: { title: 'Tanner', dress: 'Tanner', job: 'work', cry: 'shop' },
  grocer: { title: 'Grocer', dress: 'Grocer', job: 'local', cry: 'shop' },
  haberdasher: { title: 'Haberdasher', dress: 'Haberdasher', job: 'local', cry: 'shop' },
  tailor: { title: 'Tailor', dress: 'Craftsman', job: 'work', cry: 'shop' },
  cutler: { title: 'Cutler', dress: 'Craftsman', job: 'work', cry: 'shop' },
  chandler: { title: 'Chandler', dress: 'Craftsman', job: 'local', cry: 'shop' },
  baker: { title: 'Baker', dress: 'Craftsman', job: 'bread', cry: 'bread' },
  shoemaker: { title: 'Shoemaker', dress: 'Craftsman', job: 'work', cry: 'shop' },
  smith: { title: 'Smith', dress: 'Craftsman', job: 'work', cry: 'shop' },
  shop: { title: 'Shopkeeper', dress: 'Householder', job: 'local', cry: 'shop' },
}

// The people of the street at large.
export const kinds = {
  master: { title: 'Householder', dress: 'Householder', rank: 'citizen', talk: 'master', until: 1 },
  apprentice: { title: 'Apprentice', dress: 'Apprentice', rank: 'apprentice', talk: 'shop', until: 0 },
  journeyman: { title: 'Journeyman', dress: 'Journeyman', rank: 'artisan', talk: 'work', until: 0 },
  goodwife: { title: 'Housewife', dress: 'Housewife', rank: 'citizen', kind: 'woman', job: 'sweep', talk: 'passer', until: 1 },
  maid: { title: 'Maidservant', dress: 'Maidservant', rank: 'servant', kind: 'woman', job: 'apple', talk: 'passer', until: 1 },
  housewife: { title: 'Housewife', dress: 'Housewife', rank: 'citizen', kind: 'woman', talk: 'passer', until: 1 },
  citizen: { title: 'Citizen', dress: 'Householder', rank: 'citizen', talk: 'passer', until: 1 },
  porter: { title: 'Porter', dress: 'Porter', rank: 'poor', kind: 'porter', job: 'porter', talk: 'porter', until: 1, pace: 1.05 },
  water: { title: 'Water-bearer', dress: 'Water-bearer', rank: 'poor', kind: 'porter', job: 'water', cry: 'water', talk: 'water', until: 1 },
  carman: { title: 'Carman', dress: 'Carter', rank: 'poor', kind: 'porter', talk: 'porter', until: 1 },
  hawker: { title: 'Hawker', dress: 'Huckster', rank: 'poor', kind: 'woman', job: 'apple', cry: 'hawker', talk: 'hawker', until: 0 },
  apples: { title: 'Costermonger', dress: 'Huckster', rank: 'poor', kind: 'woman', job: 'apple', cry: 'apple', talk: 'hawker', until: 0 },
  oysters: { title: 'Oyster wife', dress: 'Fishwife', rank: 'poor', kind: 'woman', job: 'apple', cry: 'oyster', talk: 'hawker', until: 1 },
  fishwife: { title: 'Fishwife', dress: 'Fishwife', rank: 'poor', kind: 'woman', job: 'apple', cry: 'fish', talk: 'hawker', until: 0 },
  milk: { title: 'Milkmaid', dress: 'Milkmaid', rank: 'poor', kind: 'woman', cry: 'milk', talk: 'hawker', until: 0 },
  countrywoman: { title: 'Countrywoman', dress: 'Countrywoman', rank: 'poor', kind: 'woman', job: 'apple', cry: 'apple', talk: 'hawker', until: 0 },
  ballad: { title: 'Ballad seller', dress: 'Labourer', rank: 'poor', job: 'ballad', cry: 'ballad', talk: 'hawker', until: 0 },
  listener: { title: 'Passer-by', dress: 'Journeyman', rank: 'artisan', talk: 'passer', until: 0 },
  gentleman: { title: 'Gentleman', dress: 'Gentleman', rank: 'gentry', talk: 'gentle', until: 2, pace: 1.0 },
  gentlewoman: { title: 'Gentlewoman', dress: 'Gentlewoman', rank: 'gentry', kind: 'woman', talk: 'gentle', until: 1, pace: 0.95 },
  servingman: { title: 'Serving man', dress: 'Retainer', rank: 'servant', talk: 'servant', until: 2 },
  lawyer: { title: 'Lawyer', dress: 'Lawyer', rank: 'merchant', talk: 'law', until: 1, pace: 1.1 },
  clerk: { title: 'Lawyer’s clerk', dress: 'Lawyer’s clerk', rank: 'citizen', job: 'books', talk: 'law', until: 1, pace: 1.4 },
  merchant: { title: 'Merchant', dress: 'Merchant stranger', rank: 'merchant', talk: 'master', until: 1, pace: 1.0 },
  waterman: { title: 'Waterman', dress: 'Waterman', rank: 'poor', kind: 'waterman', cry: 'waterman', talk: 'waterman', until: 1 },
  watchman: { title: 'Watchman', dress: 'Watchman', rank: 'poor', cry: 'watch', talk: 'watch', until: 2, pace: 0.9 },
  constable: { title: 'Constable', dress: 'Constable', rank: 'citizen', talk: 'watch', until: 2, pace: 1.0 },
  bellman: { title: 'Bellman', dress: 'Watchman', rank: 'poor', cry: 'bell', talk: 'watch', until: 2, pace: 0.85 },
  beggar: { title: 'Beggar', dress: 'Beggar', rank: 'vagrant', cry: 'beggar', talk: 'beggar', until: 1 },
  beggarwoman: { title: 'Beggar woman', dress: 'Beggar woman', rank: 'vagrant', kind: 'woman', cry: 'beggar', talk: 'beggar', until: 1 },
  soldier: { title: 'Old soldier', dress: 'Old soldier', rank: 'vagrant', cry: 'beggar', talk: 'beggar', until: 1 },
  prisoner: { title: 'Prisoner of Ludgate', dress: 'Beggar', rank: 'vagrant', cry: 'prisoner', talk: 'prisoner', until: 1 },
  searcher: { title: 'Searcher of the dead', dress: 'Poor widow', rank: 'poor', kind: 'woman', talk: 'searcher', until: 0 },
  warder: { title: 'Warder of a shut-up house', dress: 'Watchman', rank: 'poor', talk: 'searcher', until: 2 },
  boy: { title: 'Boy', dress: 'Boy', rank: 'poor', talk: 'child', until: 1, pace: 1.9 },
  girl: { title: 'Girl', dress: 'Girl', rank: 'poor', kind: 'woman', talk: 'child', until: 0, pace: 1.6 },
  errand: { title: 'Errand boy', dress: 'Errand boy', rank: 'servant', talk: 'child', until: 1, pace: 1.7 },
  cutpurse: { title: 'Passer-by', dress: 'Journeyman', rank: 'artisan', talk: 'cutpurse', until: 0, pace: 1.1 },
  tapster: { title: 'Tapster', dress: 'Ostler', rank: 'poor', cry: 'tapster', talk: 'tapster', until: 2 },
  ostler: { title: 'Ostler', dress: 'Ostler', rank: 'poor', kind: 'porter', talk: 'porter', until: 1 },
  drover: { title: 'Drover', dress: 'Drover', rank: 'poor', kind: 'porter', talk: 'porter', until: 0 },
  // At the grounds (src/london/grounds.js): the markets, fields, yards.
  seller: { title: 'Stallholder', dress: 'Craftsman', rank: 'artisan', talk: 'stall', until: 1 },
  sellerwife: { title: 'Market woman', dress: 'Countrywoman', rank: 'poor', kind: 'woman', talk: 'stall', until: 1 },
  customer: { title: 'Housewife', dress: 'Housewife', rank: 'citizen', kind: 'woman', talk: 'customer', until: 1, pace: 0.95 },
  cookmaid: { title: 'Maidservant', dress: 'Maidservant', rank: 'servant', kind: 'woman', talk: 'customer', until: 1, pace: 1.05 },
  whitster: { title: 'Whitster', dress: 'Labourer’s wife', rank: 'poor', kind: 'woman', talk: 'whitster', until: 0 },
  clothworker: { title: 'Clothworker', dress: 'Journeyman', rank: 'artisan', talk: 'cloth', until: 0 },
  archer: { title: 'Archer', dress: 'Yeoman', rank: 'citizen', talk: 'archer', until: 0 },
  gunner: { title: 'Gunner of the Tower', dress: 'Retainer', rank: 'artisan', talk: 'gunner', until: 0 },
  looker: { title: 'Looker-on', dress: 'Householder', rank: 'citizen', talk: 'looker', until: 0 },
  sexton: { title: 'Sexton', dress: 'Labourer', rank: 'poor', talk: 'sexton', until: 1 },
  mourner: { title: 'Mourner', dress: 'Widow', rank: 'citizen', kind: 'woman', talk: 'mourner', until: 0 },
  raker: { title: 'Raker', dress: 'Labourer', rank: 'poor', kind: 'porter', job: 'sweep', talk: 'raker', until: 1 },
  traveller: { title: 'Traveller', dress: 'Yeoman', rank: 'citizen', talk: 'traveller', until: 1 },
  carrier: { title: 'Carrier', dress: 'Carter', rank: 'poor', kind: 'porter', talk: 'traveller', until: 1 },
  idler: { title: 'Idler', dress: 'Labourer', rank: 'poor', talk: 'idler', until: 0 },
  labourer: { title: 'Labourer', dress: 'Labourer', rank: 'poor', kind: 'porter', talk: 'porter', until: 1 },
}

// Who keeps a market stall, by the goods on it (grounds/markets.js).
export const stalls = {
  flesh: { title: 'Butcher', dress: 'Craftsman', cry: 'butcher', talk: 'flesh' },
  cook: { title: 'Cook', dress: 'Craftsman', cry: 'cook', talk: 'cook' },
  herbs: { title: 'Herb-wife', dress: 'Huckster', woman: true, cry: 'herbs', talk: 'herbs' },
  meal: { title: 'Mealman', dress: 'Husbandman', cry: 'meal', talk: 'meal' },
  poultry: { title: 'Poulterer', dress: 'Yeoman', cry: 'poultry', talk: 'poultry' },
  dairy: { title: 'Country wife', dress: 'Countrywoman', woman: true, cry: 'dairy', talk: 'dairy' },
  wool: { title: 'Woolman', dress: 'Yeoman', cry: 'wool', talk: 'wool' },
  leather: { title: 'Leather-seller', dress: 'Craftsman', cry: 'leather', talk: 'leather' },
  fish: { title: 'Fishwife', dress: 'Fishwife', woman: true, cry: 'fish', talk: 'fish' },
  onions: { title: 'Onion-wife', dress: 'Huckster', woman: true, cry: 'onions', talk: 'onions' },
  salt: { title: 'Salt-man', dress: 'Labourer', cry: 'salt', talk: 'salt' },
  oranges: { title: 'Orange-wife', dress: 'Huckster', woman: true, cry: 'oranges', talk: 'oranges' },
  farrier: { title: 'Farrier', dress: 'Craftsman', talk: 'farrier', action: 'work' },
  hay: { title: 'Hay-seller', dress: 'Husbandman', cry: 'hay', talk: 'hay' },
}

// Who gives way to whom: the higher stands, the lower steps aside and
// uncovers to the gentry.
export const standing = { vagrant: 0, poor: 1, apprentice: 1, servant: 1, artisan: 2, citizen: 3, clergy: 4, merchant: 4, gentry: 6 }

// Walkers by the streets they are met in. Each entry is [kind, weight].
export function walkersFor({ name = '', district, hour, rain, near }) {
  const law = /Fleet Street|Chancery|Holborn|Fetter|Temple|Shoe Lane|Gray|Strand|Whitefriars/.test(name)
  const river = /Thames|Billingsgate|St Mary at Hill|Stairs|Pudding|Tower Street|Water Lane/.test(name) || near.quay
  const list = []
  if (hour === 0) {
    list.push(['housewife', 3], ['maid', 4], ['citizen', 3], ['porter', river ? 6 : 2], ['errand', 2], ['carman', 1])
    list.push(['hawker', 2], ['apples', 1.5], ['milk', district === 'edge' || district === 'bank' ? 1.5 : 0.6])
    list.push(['countrywoman', district === 'edge' ? 2 : 0.8], ['oysters', river ? 1.5 : 0.5], ['fishwife', river ? 3 : 0.4])
    list.push(['gentleman', law ? 2 : 1], ['lawyer', law ? 4 : 0.2], ['clerk', law ? 4 : 0.4], ['boy', 1.5], ['girl', 1])
    list.push(['water', near.conduit ? 4 : 0], ['merchant', near.exchange ? 4 : 0.4], ['journeyman', 1.5])
    if (district === 'bank') list.push(['waterman', 2], ['ostler', 1], ['soldier', 0.6])
    if (near.smithfield) list.push(['drover', 3])
  } else if (hour === 1) {
    list.push(['citizen', 4], ['housewife', 2], ['maid', 2], ['porter', river ? 3 : 1], ['journeyman', 3], ['gentleman', 1.5])
    list.push(['lawyer', law ? 2 : 0], ['clerk', law ? 2 : 0], ['watchman', 2], ['errand', 1], ['water', near.conduit ? 1 : 0])
    list.push(['oysters', 1])
  } else {
    list.push(['watchman', 5], ['bellman', 2], ['gentleman', 1], ['servingman', 1], ['constable', 1])
  }
  // Rain keeps the idle indoors; those with work to do go on.
  if (rain) for (const row of list) if (!['porter', 'water', 'carman', 'watchman', 'bellman', 'errand'].includes(row[0])) row[1] *= 0.4
  return list
}
