// What each house along the surveyed streets is: an inn, an alehouse, a shop
// and its trade, or a private house. The door, the room behind it, the sign,
// the goods in the window and the keeper at the door all read this one record.
import { rng } from '../world/random.js'
import { doorway } from '../places/building.js'
import { pickTrade, streetTrades } from './folk/kinds.js'
import { unit } from './folk/posts.js'

// The streets with the great inns.
const inns = ['Long Southwark', 'Aldgate Street', 'Holborn', 'Fleet Street', 'Bishopsgate Street']

// The rooms and window goods each trade uses (src/places/street-rooms.js),
// and what its shop is called.
const shops = {
  goldsmith: ['goldsmith', 'Goldsmith’s shop'],
  mercer: ['mercer', 'Mercer’s shop'],
  haberdasher: ['mercer', 'Haberdasher’s shop'],
  draper: ['cloth', 'Draper’s shop'],
  tailor: ['cloth', 'Tailor’s shop'],
  broker: ['cloth', 'Broker’s shop'],
  upholder: ['cloth', 'Upholsterer’s shop'],
  poulterer: ['meat', 'Poulterer’s shop'],
  currier: ['leather', 'Currier’s shop'],
  stationer: ['stationer', 'Stationer’s shop'],
  scrivener: ['stationer', 'Scrivener’s shop'],
  fish: ['fish', 'Fishmonger’s shop'],
  grocer: ['grocer', 'Grocer’s shop'],
  chandler: ['grocer', 'Chandler’s shop'],
  baker: ['bakehouse', 'Bakehouse'],
  butcher: ['meat', 'Butcher’s shop'],
  cook: ['meat', 'Cook’s shop'],
  shoemaker: ['leather', 'Shoemaker’s shop'],
  tanner: ['leather', 'Leather-seller’s shop'],
  smith: ['iron', 'Smith’s shop'],
  ironmonger: ['iron', 'Ironmonger’s shop'],
  cutler: ['iron', 'Cutler’s shop'],
  founder: ['iron', 'Founder’s shop'],
  fletcher: ['arrows', 'Fletcher’s shop'],
}
// A street with no trade of its own keeps the ordinary run of small shops.
const ordinary = [
  ['weaver', 'Weaver’s workshop'], ['potter', 'Potter’s shop'], ['fruit', 'Fruiterer’s shop'],
  ['leather', 'Glover’s shop'], ['grocer', 'Grocer’s shop'],
]

// The shop kept at a place in a street: its room, its keeper and its name.
// The streets laid out by hand (west/streets.js) and the settlements ask
// here as well, so a trade keeps to its street over the whole map.
export function shopAt(street, x, z, district, seed) {
  const keeper = pickTrade(street, x, z, district, unit(seed, 3))
  if (keeper === 'tavern' || keeper === 'alehouse') return { trade: 'inn', keeper, name: keeper === 'tavern' ? 'Tavern' : 'Alehouse' }
  const [trade, name] = shops[keeper] || ordinary[Math.floor(unit(seed, 9) * ordinary.length)]
  return { trade, keeper, name }
}

// How many houses in ten keep a shop. The market streets were shops nearly
// from end to end. A lane was mostly dwellings, with a shop here and there.
const quiet = /Temple|Inn|Hospital|Greyfriars|Bridewell|Blackfriars|Whitefriars|Close$|Churchyard|Alley$|yard$/
function share(lot, poor) {
  if (streetTrades[lot.street]) return poor ? 0.72 : 0.9
  if (quiet.test(lot.street)) return 0.24
  return (lot.way >= 7.5 ? 0.86 : lot.way >= 5.8 ? 0.7 : lot.way >= 4.7 ? 0.5 : 0.4) - (poor ? 0.06 : 0)
}

// `model` is the design of the house, `poor` whether it stands in a lane or
// outside the wall, and `site` whether a conduit or the stocks have its front.
export function calling({ lot, model, bank, poor, site }) {
  const r = rng(lot.seed ^ 0x5d1e5), t = r()
  const main = lot.way >= 5.8, great = inns.includes(lot.street)
  const front = site ? 'site'
    : t < (great ? 0.06 : main ? 0.022 : 0.004) ? 'inn'
    : t < (great ? 0.075 : main ? 0.034 : 0.007) ? 'tavern'
    : t < (main ? 0.085 : 0.05) + (poor ? 0.025 : 0) ? 'alehouse'
    : 'house'
  // The plague: about one house in thirty, more in lanes and suburbs.
  let p = 1 / 58
  if (lot.way >= 7.5) p *= 0.5
  else if (lot.way >= 5.8) p *= 0.8
  else if (lot.way < 4.7) p *= 1.8
  if (bank) p *= 1.8
  else if (poor) p *= 1.5
  const shut = front !== 'inn' && front !== 'site' && r() < p
  // What stands at the front goes on with the same draws (dressing.js).
  const out = { front, shut, drawn: r.read() }
  if (front !== 'house' && front !== 'site')
    return { ...out, trade: 'inn', keeper: front === 'tavern' ? 'tavern' : 'alehouse',
      name: front === 'tavern' ? 'Tavern' : front === 'inn' ? 'Inn' : 'Alehouse' }
  model.shopFront ??= unit(lot.seed, 21) < share(lot, poor)
  if (!doorway(model).shop) return { ...out, trade: 'house', keeper: null, name: 'Private house' }
  const at = lot.b + 0.75
  const shop = shopAt(lot.street, lot.x + lot.s * at, lot.z + lot.c * at, model.district, lot.seed)
  if (shop.trade === 'inn') return { ...out, front: front === 'site' ? front : shop.keeper, ...shop }
  return { ...out, ...shop }
}
