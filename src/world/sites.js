import { addresses } from '../london/plan.js'
import { boroughStops } from '../london/borough.js'
import { toWorld, yawToWorld } from './thames.js'
import { toAtlas, regions, yardGate } from './atlas.js'
const { PI } = Math, n = PI / 2
export const cathedralPlan = { eastEnd:84, westEnd:94, transept:44, aisle:15.6, high:7.62 }
export const crossing = [-35, -74 - cathedralPlan.eastEnd]
// A starting point, from Bankside's numbers to the world's.
function start(x, z, a, v) {
  return [...toWorld(x, z), yawToWorld(a), v]
}

export const bankViews = {
  lane: start(-0.29, 14.6, 0.033, 0.091),
  inn: start(-6.71, 12.03, -1.16, 0.12),
  stairs: start(0.02, -4.44, 0.04, 0.089),
  bridge: start(28.87, -4, 1.03, 0.138),
  back: start(-0.15, 4.21, 3.25, 0.11),
  will: start(-0.72, 8.51, 0.11, 0.047),
  roseYard: start(-2, 71, 0, .03),
  bridgeFoot: start(151.5, 7, 0, .02),
  palace: start(77.3, 35, PI/2, .04),
  stable: start(169, 78, 0, .06),
}
export const westViews = {
  west: [3.65, -25.4, -0.26, -0.078],
  yard: [8.55, -83, -0.58, -0.18],
  sermon: [11.8, -127, -1.42, -0.17],
  chain: [-108.6, -195.6, -1.5708, 0.02],
  wharf: [-252, -194, 1.5708, -0.06],
  queenhithe: [-254, -117, -n, .125],
  // The foot of Paul's Wharf stairs, where a wherry sets Will down.
  stairs: [-264.9, -194.3, 1.02, -0.1],
}

// Survey marks have stable names independent of the houses along a road.
// An arrival is a playable position, rather than the centre of a building.
export const stops = []
function add(id, key, name, at, kind = 'street', radius = 13) {
  const position = at || regions[id].start
  stops.push({ id, key, uid: id+'.'+key, name, at: position, point: toAtlas(id,...position), kind, radius })
}
add('bank','lane','Bankside',bankViews.lane)
add('bank','inn','The Crow',bankViews.inn,'inn',6)
add('bank','stairs','Water stairs',bankViews.stairs,'water',7)
add('bank','roseYard','The Rose',bankViews.roseYard,'theatre')
add('bank','palace','Winchester House',bankViews.palace,'palace')
add('bank','stable','Stable yard',bankViews.stable,'stable')
add('bank','bridgeFoot','London Bridge',bankViews.bridgeFoot,'bridge')
add('bank','garden','Bear Garden',start(-48,47,1.57,.02),'theatre')
add('bank','saviour','St Saviour’s',start(109,55,0,.03),'church')
for(const stop of boroughStops)add('bank',...stop)
add('city','wharf','Paul’s Wharf',westViews.wharf,'water')
add('city','queenhithe','Queenhithe',westViews.queenhithe,'water')
add('city','swan','Old Swan stairs',[-253,-31,-n,.04],'water')
add('city','chain','South Chain',westViews.chain)
add('city','sermon','St Paul’s',westViews.sermon,'church')
add('city','yard','Paul’s Cross',westViews.yard,'cross')
add('city','west','West Cheap',westViews.west)
add('city','start','Cheapside',null,'market')
add('city','cornhill','Cornhill',[0,119,n,.04],'market')
add('city','fish','New Fish Street',[-218,-5,n,.035])
for(const stop of addresses)add('city',...stop)
add('helen','gate','Bishopsgate',[-62,-27,0,-.12],'gate')
add('magpie','start','The Magpie',null,'inn',7)
add('helen','start','St Helen’s',null,'church')
add('edge','start','Spital Fields',null,'cross')
add('hamlet','start','Shacklewell')
add('village','start','Stoke Newington',null,'church')
add('windsor','start','Windsor Castle',null,'castle',32)
export const waymarks = new Map(stops.map(q => [q.uid,q]))
export const greenDoor = toAtlas(yardGate.a, ...yardGate.from)
export const landing = q => q.id === yardGate.b ? greenDoor : q.point
export const bankStops = Object.fromEntries(stops.filter(q=>q.id==='bank').map(q=>[q.key,q.at]))
export const cityStops = Object.fromEntries(stops.filter(q=>q.id==='city').map(q=>[q.key,q.at]))
