// How many people each street carries. Every street of every place is in
// one list (src/world/streets.js), so this is one table for them all.
//
// `busy(x, z)` is the number of people on a hundred square metres about
// that point at the height of a dry morning, and 0 where nobody of the
// crowd goes: off the streets, in yards and gardens.
import { roads } from '../../world/streets.js'
import { fromAtlas } from '../../world/atlas.js'
import { beyond } from '../../country/lie.js'
import { walked } from '../../country/ways.js'

const { floor, hypot, max, min } = Math

// People to a hundred square metres, and how far either side of the line
// they spread where it is not the street's own half width.
const streets = {
  Cheapside: [6.6, 9.5],
  'Little Conduit': [4.6, 7],
  'St Michael le Querne': [2.6, 6],
  'Paul’s Churchyard': [3.1, 14],
  'Paul’s bookshops': [3, 9],
  'South churchyard': [1.3, 11],
  Poultry: [4.8, 7],
  'Stocks Market': [4.6, 8],
  Cornhill: [4, 7],
  'North of Cheap': [1.2], 'Behind the goldsmiths': [1.1], 'North of St Michael': [1],
  'Gracechurch Street': [5, 5], 'New Fish Street': [5.4, 5], 'Great Eastcheap': [3.6, 5], 'Little Eastcheap': [3.4, 4],
  'London Bridge': [7.5, 3], 'Thames Street': [2.6, 4], 'The quays': [1.8, 5], 'Old Fish Street': [2.4, 4],
  'Bread Street': [1.9], 'Friday Street': [1.7], 'Watling Street': [1.6], 'Bow Lane': [1.5], 'Lombard Street': [2.2],
  'Bishopsgate Street': [6.4, 6.5], 'Great St Helen’s': [0.45, 4], 'The close': [0.35, 3], 'Crosby Place': [0.3], 'The Magpie': [0],
  'Fleet Street': [2.6], 'Ludgate Hill': [2.6], 'Newgate Street': [2.8], Holborn: [2], 'Leadenhall Street': [2.6],
  'Aldgate Street': [2.4], 'Billingsgate': [3], 'Pudding Lane': [1.6], 'Paternoster Row': [1.9], 'West Smithfield': [1.4, 9],
  'Long Southwark': [3.2, 5.5], 'Tooley Street': [2.2, 4], 'St Olave’s Street': [2], 'The market': [2.4, 5], 'St Saviour’s': [1.6, 4],
  Bankside: [3, 4.5], 'Clink Street': [1.6, 3], 'Rose Alley': [1.2, 2.6], 'Bear Garden': [0.8, 3], 'Maiden Lane': [0.8, 2.5],
  'Gravel Lane': [0.5, 2.5], 'Palace yards': [0.6, 2.5], 'Winchester yard': [0.4, 2.5], 'Stable yard': [0.7, 3],
  'Spital Fields': [2.6, 4.5], Shacklewell: [1.2, 2.6], 'Stoke Newington': [1.7, 3.2],
}
// Nobody passes through these on the way to somewhere else.
const quiet = /yard$|Yard|yards|gardens?$|Gardens|Churchyard$|churchyard$|stairs$|Stairs$|Crow$|cellars$|passage$|Green$|Fields$|Rose$|St Mary’s$|The Wall$/
const ordinary = (width) => (width >= 7 ? 1.9 : width >= 5.5 ? 1.5 : width >= 4 ? 0.85 : 0.5)

export function streetsOf(id) {
  const cell = 16, bins = new Map()
  const segments = []
  for (const r of roads) {
    if (r.district !== id) continue
    const [people, reach] = streets[r.name] || (quiet.test(r.name) ? [0] : [ordinary(r.width || 3)])
    if (!people) continue
    const spread = reach ?? max(1.2, (r.width || 3) / 2 + 0.4)
    const own = id === 'city' || id === 'bank' ? r.points : r.points.map(([n, e]) => fromAtlas(id, n, e))
    for (let i = 1; i < own.length; i++) {
      const [x, z] = own[i - 1], [X, Z] = own[i]
      const s = { x, z, dx: X - x, dz: Z - z, spread, people, name: r.name }
      s.l2 = s.dx * s.dx + s.dz * s.dz || 1
      segments.push(s)
      for (let j = floor((min(x, X) - spread) / cell); j <= floor((max(x, X) + spread) / cell); j++)
        for (let k = floor((min(z, Z) - spread) / cell); k <= floor((max(z, Z) + spread) / cell); k++) {
          const key = j * 65536 + k
          if (!bins.has(key)) bins.set(key, [])
          bins.get(key).push(s)
        }
    }
  }
  // The street that has most people at this point. Outside London it is a
  // country road.
  const wide = id === 'city' || id === 'bank'
  function at(x, z) {
    if (wide && beyond(x, z) > 0) return walked(x, z)
    let best = null
    for (const s of bins.get(floor(x / cell) * 65536 + floor(z / cell)) || []) {
      if (best && s.people <= best.people) continue
      const t = min(1, max(0, ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.l2))
      if (hypot(x - s.x - t * s.dx, z - s.z - t * s.dz) < s.spread) best = s
    }
    return best
  }
  return { segments, at, busy: (x, z) => at(x, z)?.people || 0, name: (x, z) => at(x, z)?.name || '' }
}
