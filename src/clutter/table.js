// The pieces that stand at a wall, and where each belongs.
//
// `odds(c)` weighs a piece against the others for one stretch of wall, and
// nought keeps it away. c is what the planner knows of that stretch:
//
//   use      'house', 'stone' (a church or hall), 'barn', 'wall'
//   face     'front', the side with the door, or 'side'
//   trade    the keeper of the house, or the kind of room, or its front
//   wealth   0 to 1, of the house and its neighbours together (wealth.js)
//   rural    0 in the City, near one half outside the wall, 1 in a village
//   stone    whether the way before it is paved
//   wide     the open ground before it, in metres
//
// A piece is [width along the wall, depth out from it]. `solid` false marks
// what a foot may step on. `with(r, c)` gives loose things that go with it,
// as [how far along, how far out, piece] (london/loose.js).
//
// The odds are a judgement from what the period says was kept where. Sea-coal
// was the fuel of the poor and of smiths, bark lay at tanners' doors, bees and
// hurdles belonged to the country, and the householders of the great streets
// were fined for leaving dung there.
import { pieces } from '../london/dressing.js'
import { litter } from '../london/loose/litter.js'
import { ashlar, baulks } from './works.js'
import * as goods from './household.js'
import { barrow, pail } from './wares.js'

const { floor } = Math
const is = (c, ...list) => list.includes(c.trade)
const house = (c) => c.use === 'house'
const front = (c) => house(c) && c.face === 'front'
const poor = (c) => Math.max(0, 1 - 1.45 * c.wealth)
const town = (c) => 1 - c.rural
const at = (draw, ...more) => (b, y, r) => draw(b, 0, y, 0, r, ...more)
const some = (r, n, make) => Array.from({ length: floor(n + r()) }, make)
const scraps = (r, where, n, wide, out) => some(r, n, () => [(r() - 0.5) * wide, out + 0.6 * r(), litter(r, where)])

export const table = [
  { name: 'bench', size: [1.5, 0.42], draw: at(pieces.bench), solid: true,
    odds: (c) => (front(c) ? 1.6 + 1.2 * c.rural + 2 * is(c, 'alehouse', 'inn') : c.use === 'stone' ? 0.5 : 0),
    with: (r, c) => scraps(r, c.wealth > 0.6 ? 'rich' : 'house', 0.6, 1.2, 0.6) },
  { name: 'butt', size: [0.62, 0.6], draw: at(pieces.butt), solid: true,
    odds: (c) => (house(c) || c.use === 'barn' ? 1 : 0),
    with: (r) => (r() < 0.6 ? [[0.62, 0.42, pail(r)]] : []) },
  { name: 'firewood', size: [1.9, 0.62], draw: at(pieces.firewood), solid: true,
    odds: (c) => (house(c) ? 0.5 + 0.8 * poor(c) + 1.4 * c.rural + 4 * is(c, 'baker', 'bakehouse') : c.use === 'barn' ? 1 : 0) },
  { name: 'casks', size: [1.1, 0.62], draw: at(pieces.casks, 2), solid: true,
    odds: (c) => (house(c) ? 0.4 + 4 * is(c, 'inn', 'alehouse', 'tavern') : 0) },
  { name: 'hand-barrow', size: [0.7, 0.55], draw: at(pieces.barrow), solid: true,
    odds: (c) => (c.use === 'stone' ? 0.12 : 0.25 + 0.3 * poor(c)) },
  { name: 'muck', size: [1.3, 0.9], draw: at(pieces.muck, 0.62), solid: false,
    odds: (c) => (c.use === 'stone' || (house(c) && c.wealth > 0.55) ? 0 : c.stone && c.wide > 9 ? 0.15 : 0.3 + 1.6 * poor(c) + 0.7 * c.rural + 2 * is(c, 'inn')),
    with: (r) => scraps(r, 'midden', 2.4, 2.2, 0.9) },
  { name: 'horse block', size: [1.1, 0.78], solid: true,
    draw: (b, y) => { pieces.horseBlock(b, 0, y, 0); pieces.rings(b, 0.7, 0) },
    odds: (c) => (front(c) && c.wide > 4.5 ? 2.2 * Math.max(0, c.wealth - 0.5) * 2 + 3 * is(c, 'inn') : 0) },
  { name: 'cellar', size: [1.35, 0.95], draw: at(pieces.cellar), solid: false,
    odds: (c) => (front(c) && c.stone ? (0.6 + 1.6 * c.wealth + is(c, 'tavern', 'alehouse')) * town(c) : 0) },
  { name: 'grindstone', size: [1.0, 0.75], draw: at(pieces.grindstone), solid: true,
    odds: (c) => (house(c) ? 0.12 + 0.35 * c.rural + 4 * is(c, 'cutler', 'smith', 'iron') : c.use === 'barn' ? 0.7 : 0) },
  { name: 'tipped cart', size: [2.7, 1.15], draw: at(pieces.tippedCart), solid: true,
    odds: (c) => (c.wide < 5.5 || (c.wealth > 0.6 && !is(c, 'inn')) ? 0 : 0.35 + 0.6 * c.rural + is(c, 'inn') + (c.use === 'barn' ? 1.5 : 0)) },
  { name: 'coal', size: goods.size.coal, draw: goods.coal, solid: true,
    odds: (c) => (house(c) ? 1.1 * poor(c) * town(c) + 4 * is(c, 'smith', 'founder', 'iron') : 0) },
  { name: 'sacks', size: goods.size.sacks, draw: goods.sacks, solid: true,
    odds: (c) => (front(c) ? 0.15 + 4 * is(c, 'baker', 'bakehouse') + 1.5 * is(c, 'grocer', 'chandler') + 0.5 * c.rural : c.use === 'barn' ? 1.5 : 0) },
  { name: 'pots', size: goods.size.pots, draw: goods.pots, solid: true,
    odds: (c) => (front(c) ? 0.3 + 3.2 * Math.max(0, c.wealth - 0.35) + 0.5 * c.rural : 0) },
  { name: 'coop', size: goods.size.coop, draw: goods.coop, solid: true,
    odds: (c) => (house(c) || c.use === 'barn' ? 0.7 * poor(c) + 1.7 * c.rural : 0) },
  { name: 'skeps', size: goods.size.skeps, draw: goods.skeps, solid: true,
    odds: (c) => (house(c) && c.rural > 0.4 ? 1.6 * c.rural : 0) },
  { name: 'hurdles', size: goods.size.hurdles, draw: goods.hurdles, solid: true,
    odds: (c) => (c.wealth > 0.65 ? 0 : 1.6 * c.rural + (c.use === 'barn' ? 2 : 0)) },
  { name: 'chopping', size: goods.size.chopping, draw: goods.chopping, solid: true,
    odds: (c) => (house(c) ? 2 * c.rural + 0.5 * poor(c) : c.use === 'barn' ? 1 : 0) },
  { name: 'shells', size: goods.size.shells, draw: goods.shells, solid: false,
    odds: (c) => (house(c) ? 0.8 * poor(c) * town(c) + 3 * is(c, 'fish') + 1.3 * is(c, 'alehouse', 'tavern', 'cook') : 0),
    with: (r) => scraps(r, 'fish', 1.6, 1.8, 0.6) },
  { name: 'bark', size: goods.size.bark, draw: goods.bark, solid: true,
    odds: (c) => (house(c) ? 6 * is(c, 'tanner') + 1.2 * is(c, 'leather') : 0) },
  { name: 'wash tub', size: goods.size.wash, draw: goods.wash, solid: true,
    odds: (c) => (house(c) && c.wealth < 0.6 ? 1.3 * poor(c) + 0.7 * c.rural : 0),
    with: (r) => (r() < 0.6 ? [[0.85, 0.5, pail(r, 0.8)]] : []) },
  { name: 'ashlar', size: [2.7, 1.5], draw: ashlar, solid: true,
    odds: (c) => (c.use === 'stone' && c.wide > 5 ? 2.2 : 0),
    with: (r) => [[1.9, 1, pail(r)], ...(r() < 0.5 ? [[-2.1, 1.2, barrow(r)]] : []), ...scraps(r, 'stone', 3, 4, 1.6)] },
  { name: 'baulks', size: [3.4, 0.95], draw: baulks, solid: true,
    odds: (c) => (c.wide < 4.5 ? 0 : c.use === 'stone' ? 1.4 : c.use === 'wall' ? 1 : c.use === 'barn' ? 1 : 0.25 * (1 - c.wealth)) },
]

// The kind of litter that gathers before a wall.
export const sweepings = (c) =>
  is(c, 'stationer', 'scrivener') ? 'books' : is(c, 'fish') ? 'fish' : is(c, 'butcher', 'cook', 'meat') ? 'flesh'
    : is(c, 'fruit', 'grocer') ? 'market' : is(c, 'inn') ? 'stable' : c.use === 'stone' ? 'stone' : c.use === 'barn' ? 'farm'
      : c.rural > 0.6 ? 'village' : c.wealth > 0.62 ? 'rich' : c.wealth < 0.36 ? 'poor' : 'house'
