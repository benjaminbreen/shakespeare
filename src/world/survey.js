import { countryLots } from './country-plots.js'
import { previewLots } from './parcels.js'
import { crossing, cathedralPlan } from './sites.js'
// The street plan outlives a rendered street. Keep only numbers and names
// from a builder, never a mesh, a materials table or one of its closures.
import { bounds, crossings, rectangle, toAtlas, regions } from './atlas.js'
import { frame, toWorld } from './thames.js'
import { bounds as borough, playhousePlan } from '../bankside/plan.js'
import { lanes } from './east.js'
import { ways, wharfEdge } from '../south/plan.js'
import { bridgeHalf, bridgeZ, northRoads, landings, landingHalf } from '../bridge/plan.js'

export const precincts = Object.keys(regions).map(id => ({
  id, name: regions[id].name,
  bounds: id === 'bank'
    ? [frame.x - borough.south, frame.x, frame.z + borough.west, frame.z + borough.east]
    : rectangle(id, ...(bounds[id] || bounds.other)),
}))
const approaches = crossings.map(g => {
  const [n,e] = toAtlas(g.a, ...g.from)
  if(g.lane)return [n-1.5,n+1.5,e-16,e+16]
  return [n-16,n+16,e-5.45,e+5.45]
})
export const surfaces = [
  ...precincts.map(q => q.bounds), ...approaches, ...lanes, ...Object.values(ways), ...northRoads,
  [frame.x,wharfEdge,bridgeZ-bridgeHalf,bridgeZ+bridgeHalf],
  ...landings.map(q => [wharfEdge-6.5,wharfEdge,q.z-landingHalf,q.z+landingHalf]),
  ...[0,29].map(x => [frame.x,frame.x+8,frame.z+x-1.53,frame.z+x+1.53]),
]
export const cellar = [toWorld(77.3,35), toWorld(87.34,35.5)]
export const arenas = [true,false].map(rose=>{
  const {outer,inner} = playhousePlan(rose)
  const point = p => toWorld(...p)
  return {outer:outer.map(point), inner:inner.map(point)}
})
// Hand-built ranges and gardens that do not have a procedural address.
const site = (id, ...rows) => rows.map(r => rectangle(id,...r))
const [north,east] = crossing
const { eastEnd, westEnd, aisle, transept, high } = cathedralPlan
const cathedral = [
  [north-aisle,north+aisle,east-westEnd,east+eastEnd],
  [north-transept,north+transept,east-aisle,east+aisle],
  [north-high,north+high,east-high,east+high],
]
export const ranges = [
  ...site('helen',[-52,-36,5,15],[-45,-36,15,32],[-36,-28,26,33],[-56,-52,27,33]),
  ...site('windsor',[-37,-9,-4,.5],[-9,8,-6,5],[1,8,5,17],[8,24,2,8],[24,31,8,21],[8,24,21,26]),
  ...site('village',[11.7,22.3,-21,-3],[15.5,20.5,-24.6,-19.8]),
  ...site('magpie',[-8,-6.9,-3,15],[6.9,8,-3,15],[-5,5,-16,-10]),
  [frame.x-16,frame.x-8,frame.z-13,frame.z-4],
]
export const gardens = [
  ...site('edge',[-35,-8,-34,-24],[6,33,-37,-25],[27,35,-23,2]),
  ...site('hamlet',[-18,-8,7,14],[17,27,-24,-14]),
  ...site('village',[-28,-19,-3,6],[6,20,15,24]),
  ...site('helen',[-16,-9,-18,-11]),
  [frame.x-120,frame.x-101,frame.z-72,frame.z+65],
  [frame.x-49,frame.x-26,frame.z+52,frame.z+68],
]
export const pond = toAtlas('hamlet',6.8,-5.4)

export let edition = 0
const pieces = new Map()
export function surveyPlace(place, rooms, seed) {
  const {id} = place
  const position = (x,z) => toAtlas(id,x,z)
  const houses = [], walls = []
  for (const q of place.entries?.lots || []) {
    const [x,z] = q.at(-q.width/2,0), [X,Z] = q.at(q.width/2,-q.depth)
    houses.push({ id:q.id, name:q.name, box:rectangle(id,x,X,z,Z),
      door:position(...q.at(q.doorX,0)), rear:q.yardX == null ? null : position(...q.at(q.yardX,-q.depth)),
      levels:1+(q.architecture?.floors?.length || 0), balcony:q.balcony,
      opens:q.opens, closes:q.closes })
  }
  for (const q of rooms || []) {
    if (!q.plot) continue
    const [w,d] = q.plot, c = Math.cos(q.a), s = Math.sin(q.a)
    houses.push({id:q.id,name:q.name,door:position(q.x,q.z),
      box:rectangle(id,q.x-c*w/2,q.x+c*w/2-s*d,q.z+s*w/2,q.z-s*w/2-c*d)})
  }
  for (const b of place.solids || place.blocks) {
    if (b.high === 'lintel' || b.high === false || b.booth || b.parts) continue
    const a = b.X-b.x, d = b.Z-b.z
    if (Math.max(a,d) < 2.6 || Math.max(a,d)>65) continue
    const box = rectangle(id,b.x,b.X,b.z,b.Z)
    // Large solid rectangles may close a view or bound a district.
    // Named ranges and waterside landmarks have their own plans.
    if (Math.min(a,d)>19 || (id==='city' && box[0]<wharfEdge-1)) continue
    if (Math.min(a,d)<2.2) walls.push(box)
    else houses.push({box})
  }
  edition++
  pieces.set(id,{id,seed,houses,walls})
}
export function sheetFor(seed) {
  const houses = ranges.map(box => ({box})), walls = []
  for (const id of ['city','helen','edge','hamlet','village']) {
    if (pieces.get(id)?.seed===seed) continue
    const plots=id==='city'?previewLots(seed):countryLots(id,seed)
    for (const box of plots) houses.push({box,plot:true})
  }
  for (const piece of pieces.values()) {
    if (piece.seed !== seed && piece.id!=='bank') continue
    houses.push(...piece.houses)
    walls.push(...piece.walls)
  }
  for (const box of cathedral) houses.push({box,lead:true})
  return {houses,walls}
}
