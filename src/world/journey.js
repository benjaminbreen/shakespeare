import { route } from './routes.js'
import { midstream } from './thames.js'
import { greenDoor, landing, bankViews, westViews } from './sites.js'

const span = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1])
const south = bankViews.stairs.slice(0,2), north = westViews.stairs.slice(0,2)
// A route stops at the last public path. Its short approach to a door
// counts towards time but is never drawn as a street through private walls.
export function journeys(id, start, end) {
  if ((id==='windsor') !== (end.id==='windsor'))
    return [{mode:'By road', minutes:240, names:['The Windsor road'], points:[]}]
  if (id==='windsor') return []
  const a = id==='magpie' ? greenDoor : start, b = landing(end)
  const walk = route(a,b)
  if (!walk) return []
  const approach = span(start,walk.points[0]) + span(end.point,walk.points.at(-1))
  const timed = (path, boat=0) => ({
    ...path, mode:boat ? 'By wherry' : 'On foot',
    distance:Math.round(path.distance + approach + boat),
    // Game minutes, at the default clock and an ordinary walking pace.
    minutes:Math.max(1,Math.round((path.distance + approach)/4.8 + (boat ? 2 + boat/10 : 0))),
  })
  const options = [timed(walk)]
  if ((a[0]<midstream) !== (b[0]<midstream)) {
    const [embark,land] = a[0]<midstream ? [south,north] : [north,south]
    const first = route(a,embark), last = route(land,b)
    if (first && last) options.push(timed({
      names:[...first.names,'Wherry across the Thames',...last.names],
      points:[...first.points,...last.points], boatAt:first.points.length,
      distance:first.distance+last.distance,
    },span(embark,land)))
  }
  return options
}
