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
  Cheapside: [2.2, 9.5],
  'Little Conduit': [1.78, 7],
  'St Michael le Querne': [1.2, 6],
  'Paul’s Churchyard': [1.37, 14],
  'Paul’s bookshops': [1.34, 9],
  'South churchyard': [0.69, 11],
  Poultry: [1.83, 7],
  'Stocks Market': [1.78, 8],
  Cornhill: [1.63, 7],
  'North of Cheap': [0.64], 'Behind the goldsmiths': [0.6], 'North of St Michael': [0.55],
  'Gracechurch Street': [1.88, 5], 'New Fish Street': [1.97, 5], 'Great Eastcheap': [1.52, 5], 'Little Eastcheap': [1.46, 4],
  'London Bridge': [2.35, 3], 'Thames Street': [1.2, 4], 'The quays': [0.9, 5], 'Old Fish Street': [1.13, 4],
  'Bread Street': [0.94], 'Friday Street': [0.86], 'Watling Street': [0.82], 'Bow Lane': [0.78], 'Lombard Street': [1.06],
  'Bishopsgate Street': [2.17, 6.5], 'Great St Helen’s': [0.26, 4], 'The close': [0.25, 3], 'Crosby Place': [0.25], 'The Magpie': [0],
  'Fleet Street': [1.2], 'Ludgate Hill': [1.2], 'Newgate Street': [1.27], Holborn: [0.98], 'Leadenhall Street': [1.2],
  'Aldgate Street': [1.13], 'Billingsgate': [1.34], 'Pudding Lane': [0.82], 'Paternoster Row': [0.94], 'West Smithfield': [0.73, 9],
  'Long Southwark': [1.4, 5.5], 'Tooley Street': [1.06, 4], 'St Olave’s Street': [0.98], 'The market': [1.13, 5], 'St Saviour’s': [0.82, 4],
  Bankside: [1.34, 4.5], 'Clink Street': [0.82, 3], 'Rose Alley': [0.64, 2.6], 'Bear Garden': [0.45, 3], 'Maiden Lane': [0.45, 2.5],
  'Gravel Lane': [0.29, 2.5], 'Palace yards': [0.35, 2.5], 'Winchester yard': [0.25, 2.5], 'Stable yard': [0.4, 3],
  'Spital Fields': [1.2, 4.5], Shacklewell: [0.64, 2.6], 'Stoke Newington': [0.86, 3.2],
}
// Nobody passes through these on the way to somewhere else.
const quiet = /yard$|Yard|yards|gardens?$|Gardens|Churchyard$|churchyard$|stairs$|Stairs$|Crow$|cellars$|passage$|Green$|Fields$|Rose$|St Mary’s$|The Wall$/
const ordinary = (width) => (width >= 7 ? 0.94 : width >= 5.5 ? 0.78 : width >= 4 ? 0.47 : 0.29)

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
