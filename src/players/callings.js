// The people of the streets by calling: who they are, where and when they
// are about, how old they are likely to be, and what they wear or carry
// for the work. The generator (`londoner` in people.js) draws a calling for
// the place and hour, then dresses the person from outfitter.js with the
// calling's hints. The weights are game weights, not counts from a record;
// the reasons are in People.md and Dress.md.
//
// Each entry: title, sex ('m' or 'f'), rank, weights by place, ages as
// [youngest, likeliest, oldest], and hints:
//   hour     multipliers by hour: morning, noon, evening, night
//   gear     what hangs at the belt
//   apron    'linen' or 'leather'
//   carry    held in the left hand or on the body: basket, pail, tankard,
//            lantern, bowl, book, bundle, oar, knot (a porter's pad and load)
//   aid      held in the right hand: stick, staff, crutch, bill
//   work     dressed for labour (rolled sleeves, open neck, startups)
//   gown     wears a long gown
//   hats     weights for the hat, replacing the rank's own
//   cut      weights for the body garment
//   ragged   patched, torn and faded layers
//   bright   brighter, showier cloth than the rank alone would give
//   kind     the figure kind for a man ('porter', 'waterman', 'player')
// Places: city (Cheapside and the City), bank (Bankside and Southwark),
// east (the eastern streets), helens (St Helen's and Bishopsgate, where
// merchants and strangers lived), village (Stoke Newington and the
// fields), court.
export const callings = [
  // Cheapside's own trades and their households.
  ['Goldsmith', 'm', 'merchant', { city: 7, helens: 2, east: 1 }, [28, 42, 68], { gear: 'purse' }],
  ['Mercer', 'm', 'merchant', { city: 6, helens: 3, east: 1 }, [28, 44, 66], { gear: 'purse' }],
  ['Draper', 'm', 'merchant', { city: 4, helens: 2, east: 2 }, [28, 44, 66], { gear: 'purse' }],
  ['Grocer', 'm', 'citizen', { city: 4, east: 3, bank: 1, helens: 1 }, [26, 40, 64], { gear: 'purse', apron: 'linen' }],
  ['Haberdasher', 'm', 'citizen', { city: 3, east: 2, bank: 1 }, [24, 38, 62], { gear: 'purse' }],
  ['Merchant’s wife', 'f', 'merchant', { city: 6, helens: 5, east: 2 }, [22, 36, 64], { gear: 'keys' }],
  ['Goldsmith’s wife', 'f', 'merchant', { city: 3, helens: 1 }, [22, 34, 60], { gear: 'keys' }],
  ['Householder', 'm', 'citizen', { city: 6, east: 6, bank: 4, helens: 4 }, [26, 40, 70], {}],
  ['Housewife', 'f', 'citizen', { city: 8, east: 8, bank: 6, helens: 4, village: 2 }, [20, 34, 66], { gear: 'keys', carry: { basket: 3, none: 7 } }],
  ['Apprentice', 'm', 'apprentice', { city: 16, east: 8, bank: 5, helens: 4 }, [14, 18, 24], { carry: { bundle: 1, basket: 1, none: 6 } }],
  ['Serving man', 'm', 'servant', { city: 7, east: 5, bank: 4, helens: 7, court: 30 }, [17, 26, 55], {}],
  ['Maidservant', 'f', 'servant', { city: 10, east: 8, bank: 6, helens: 8, village: 2, court: 12 }, [14, 20, 35], { apron: 'linen', carry: { basket: 3, pail: 1, none: 5 } }],
  ['Journeyman', 'm', 'artisan', { city: 7, east: 7, bank: 6, helens: 2 }, [19, 26, 45], { gear: 'tools' }],
  ['Craftsman', 'm', 'artisan', { city: 4, east: 6, bank: 5, helens: 2, village: 1 }, [24, 38, 66], { gear: 'tools' }],
  ['Craftsman’s wife', 'f', 'artisan', { city: 4, east: 6, bank: 5, helens: 1 }, [19, 32, 62], { carry: { basket: 2, none: 5 } }],
  // Carrying and fetching.
  ['Porter', 'm', 'poor', { city: 6, east: 4, bank: 5, helens: 2 }, [18, 30, 52], { kind: 'porter', work: true, gear: 'knife', carry: { knot: 3, none: 1 } }],
  ['Water-bearer', 'm', 'poor', { city: 3, east: 2, helens: 2, bank: 1 }, [20, 34, 58], { kind: 'porter', work: true, gear: 'knife', carry: { tankard: 1 }, apron: 'leather' }],
  ['Carter', 'm', 'poor', { city: 2, east: 2, bank: 2, village: 4 }, [18, 32, 60], { kind: 'porter', work: true, gear: 'knife', aid: { staff: 1, none: 1 } }],
  ['Drover', 'm', 'poor', { east: 1, village: 4, city: 1, bank: 1 }, [16, 28, 60], { kind: 'porter', work: true, gear: 'knife', aid: { staff: 1 }, hats: { felt: 4, bonnet: 3 } }],
  ['Labourer', 'm', 'poor', { city: 6, east: 8, bank: 8, helens: 2, village: 6 }, [17, 28, 58], { kind: 'porter', work: true, gear: 'knife' }],
  ['Labourer’s wife', 'f', 'poor', { east: 5, bank: 5, village: 4, city: 2 }, [18, 30, 58], { gear: 'knife', carry: { basket: 2, bundle: 1, none: 3 } }],
  // Selling in the street.
  ['Huckster', 'f', 'poor', { city: 5, east: 4, bank: 5 }, [18, 34, 64], { gear: 'purse', carry: { basket: 4 }, apron: 'linen' }],
  ['Fishwife', 'f', 'poor', { bank: 5, city: 3, east: 3 }, [20, 36, 62], { gear: 'knife', carry: { basket: 3 }, apron: 'linen', work: true, hour: { morning: 2, night: 0.2 } }],
  ['Countrywoman', 'f', 'poor', { city: 5, east: 3, bank: 2, village: 6 }, [18, 34, 62], { gear: 'purse', carry: { basket: 4 }, hats: { broad: 3, felt: 2, kerchief: 4, coif: 2 }, hour: { morning: 2.5, evening: 0.6, night: 0.05 } }],
  ['Milkmaid', 'f', 'poor', { village: 6, city: 2, east: 2, bank: 1 }, [15, 20, 32], { carry: { pail: 1 }, apron: 'linen', hats: { kerchief: 3, coif: 3, broad: 2 }, hour: { morning: 3, noon: 0.5, night: 0 } }],
  // The river side.
  ['Waterman', 'm', 'poor', { bank: 14, city: 2, east: 1 }, [17, 30, 60], { kind: 'waterman', work: true, gear: 'knife', carry: { oar: 1, none: 3 }, hats: { bonnet: 5, felt: 3, flat: 1 } }],
  ['Mariner', 'm', 'poor', { bank: 7, east: 4, city: 1 }, [16, 27, 55], { kind: 'waterman', work: true, gear: 'knife', carry: { bundle: 1, none: 3 }, hats: { bonnet: 6, felt: 2 }, cut: { coat: 4, jerkin: 3 } }],
  ['Brewer', 'm', 'citizen', { bank: 5, east: 2 }, [26, 42, 64], { gear: 'purse', apron: 'leather' }],
  ['Brewer’s man', 'm', 'poor', { bank: 5, east: 1 }, [18, 28, 50], { kind: 'porter', work: true, gear: 'knife', apron: 'leather' }],
  ['Tanner', 'm', 'artisan', { bank: 4, east: 1, village: 1 }, [20, 36, 62], { work: true, gear: 'knife', apron: 'leather' }],
  ['Innkeeper', 'm', 'citizen', { bank: 4, city: 2, east: 2, village: 1 }, [28, 44, 66], { gear: 'keys', apron: 'linen' }],
  ['Alewife', 'f', 'citizen', { bank: 5, east: 2, village: 1, city: 1 }, [24, 40, 66], { gear: 'keys', apron: 'linen' }],
  ['Player', 'm', 'artisan', { bank: 6, city: 1 }, [16, 28, 50], { kind: 'player', bright: true, gear: 'purse' }],
  ['Woman of the stews', 'f', 'poor', { bank: 3 }, [18, 24, 38], { bright: true, gear: 'purse', hour: { morning: 0.3, evening: 2, night: 2 } }],
  ['Ostler', 'm', 'poor', { bank: 3, east: 2, village: 1, city: 1 }, [16, 28, 55], { kind: 'porter', work: true, gear: 'knife', apron: 'leather' }],
  // Church, law, physic and learning.
  ['Minister', 'm', 'clergy', { city: 2, east: 1, bank: 1, helens: 2, village: 1, court: 2 }, [28, 46, 72], { gown: true, gear: 'purse', carry: { book: 1, none: 3 }, hats: { square: 6, flat: 2 } }],
  ['Lawyer', 'm', 'merchant', { city: 2, helens: 2, court: 1 }, [28, 46, 70], { gown: true, gear: 'purse', carry: { book: 1, none: 2 }, hats: { flat: 5, copotain: 1, felt: 1 } }],
  ['Lawyer’s clerk', 'm', 'citizen', { city: 3, helens: 2, east: 1 }, [17, 24, 45], { gear: 'penner', carry: { book: 1, bundle: 1, none: 3 } }],
  ['Physician', 'm', 'merchant', { city: 1, helens: 2, court: 1 }, [32, 50, 72], { gown: true, gear: 'purse', hats: { flat: 4, copotain: 1 } }],
  ['Schoolmaster', 'm', 'citizen', { city: 1, east: 1, village: 1, helens: 1 }, [26, 42, 66], { gown: true, gear: 'penner', carry: { book: 2, none: 1 }, hats: { flat: 4, felt: 1 } }],
  ['Scrivener', 'm', 'citizen', { city: 2, helens: 1, east: 1 }, [24, 40, 64], { gear: 'penner' }],
  // Gentry and their followers.
  ['Gentleman', 'm', 'gentry', { city: 3, bank: 3, east: 1, helens: 5, court: 20 }, [18, 32, 66], { gear: 'sword' }],
  ['Gentlewoman', 'f', 'gentry', { city: 2, bank: 1, helens: 4, court: 12 }, [18, 32, 64], {}],
  ['Gallant', 'm', 'gentry', { bank: 3, city: 1, helens: 1 }, [18, 23, 32], { gear: 'sword', bright: true }],
  ['Merchant stranger', 'm', 'merchant', { helens: 5, east: 2, city: 2, bank: 1 }, [24, 40, 66], { gear: 'purse' }],
  ['Stranger’s wife', 'f', 'merchant', { helens: 3, east: 1 }, [20, 34, 60], { gear: 'keys' }],
  ['Retainer', 'm', 'servant', { helens: 4, city: 2, bank: 1, court: 10 }, [18, 28, 50], { livery: true }],
  // The watch and the poor of the parish.
  ['Watchman', 'm', 'poor', { city: 1, east: 1, bank: 1, helens: 1 }, [36, 54, 72], { aid: { bill: 1 }, carry: { lantern: 1 }, hour: { morning: 0, noon: 0, evening: 1, night: 12 } }],
  ['Constable', 'm', 'citizen', { city: 1, east: 1, bank: 1, helens: 1 }, [30, 44, 62], { aid: { staff: 1 }, carry: { lantern: 1, none: 1 }, hour: { morning: 0.5, noon: 0.5, evening: 1, night: 5 } }],
  ['Widow', 'f', 'citizen', { city: 3, east: 3, bank: 3, helens: 2, village: 2 }, [40, 60, 80], { widow: true, gear: 'keys' }],
  ['Poor widow', 'f', 'vagrant', { city: 1, east: 2, bank: 2, village: 1 }, [45, 64, 82], { widow: true, ragged: true, carry: { basket: 1, bundle: 1, none: 1 } }],
  ['Pensioner', 'm', 'poor', { city: 1, east: 2, bank: 2, village: 2 }, [58, 68, 84], { aid: { stick: 1 } }],
  ['Beggar', 'm', 'vagrant', { city: 2, east: 2, bank: 3, village: 1 }, [18, 40, 80], { ragged: true, carry: { bowl: 2, bundle: 1 }, aid: { staff: 2, crutch: 1, none: 2 } }],
  ['Beggar woman', 'f', 'vagrant', { city: 1, east: 2, bank: 2, village: 1 }, [18, 38, 78], { ragged: true, carry: { bowl: 2, bundle: 2 } }],
  ['Old soldier', 'm', 'vagrant', { city: 1, east: 1, bank: 2 }, [24, 34, 60], { ragged: true, soldier: true, carry: { bowl: 1, none: 1 }, aid: { crutch: 1, staff: 1 } }],
  ['Discharged sailor', 'm', 'vagrant', { bank: 2, east: 1 }, [20, 30, 55], { kind: 'waterman', ragged: true, carry: { bowl: 1, bundle: 1 }, aid: { staff: 1, none: 1 }, hats: { bonnet: 5, none: 1 } }],
  // The village.
  ['Husbandman', 'm', 'poor', { village: 12 }, [18, 36, 70], { kind: 'porter', work: true, gear: 'knife', aid: { staff: 1, none: 3 }, hats: { felt: 5, bonnet: 3, broad: 2 } }],
  ['Husbandman’s wife', 'f', 'poor', { village: 10 }, [18, 34, 68], { apron: 'linen', carry: { basket: 2, pail: 1, none: 2 }, hats: { kerchief: 3, coif: 4, broad: 3 } }],
  ['Yeoman', 'm', 'citizen', { village: 4 }, [26, 44, 70], { gear: 'purse', hats: { felt: 6, copotain: 1 } }],
  // Children, about one in seven of those in the street by day: at play,
  // on errands, minding a stall or begging. Fewer after dark.
  ['Boy', 'm', 'poor', { city: 6, east: 7, bank: 8, village: 5, helens: 2 }, [4, 8, 13], { child: true, carry: { none: 6, basket: 1, bundle: 1 }, hour: { evening: 0.7, night: 0.1 } }],
  ['Girl', 'f', 'poor', { city: 5, east: 6, bank: 7, village: 5, helens: 2 }, [4, 8, 13], { child: true, apron: 'linen', carry: { none: 5, basket: 2, pail: 1 }, hour: { evening: 0.7, night: 0.1 } }],
  ['Citizen’s son', 'm', 'citizen', { city: 5, east: 3, bank: 2, helens: 3, village: 1 }, [4, 8, 13], { child: true, hour: { evening: 0.6, night: 0.05 } }],
  ['Citizen’s daughter', 'f', 'citizen', { city: 5, east: 3, bank: 2, helens: 3, village: 1 }, [4, 8, 13], { child: true, carry: { basket: 1, none: 4 }, hour: { evening: 0.6, night: 0.05 } }],
  ['Errand boy', 'm', 'servant', { city: 4, east: 2, bank: 3, helens: 2 }, [10, 12, 15], { child: true, carry: { basket: 2, bundle: 2, none: 1 }, hour: { night: 0.2 } }],
  ['Stall girl', 'f', 'poor', { city: 3, east: 2, bank: 2 }, [9, 12, 15], { child: true, apron: 'linen', carry: { basket: 2, none: 1 }, hour: { evening: 0.5, night: 0 } }],
  ['Beggar child', 'm', 'vagrant', { bank: 2, east: 2, city: 1 }, [5, 10, 15], { child: true, ragged: true, carry: { bowl: 1, none: 1 }, hour: { night: 0.2 } }],
]

const hourOf = (h) =>
  typeof h === 'number' ? (h < 11 ? 'morning' : h < 16 ? 'noon' : h < 20 ? 'evening' : 'night')
  : ['morning', 'evening', 'night'][h] ?? h ?? 'noon'

// The callings found in a place at an hour, with their weights.
export function callingsFor(place = 'city', hour) {
  const when = hourOf(hour)
  const at = place === 'helens' || place === 'east' || place === 'village' || place === 'bank' || place === 'court' ? place : 'city'
  return callings
    .map((c) => [c, (c[3][at] || 0) * (c[5].hour?.[when] ?? 1)])
    .filter(([, w]) => w > 0)
}

// Draw a calling; sex may be fixed.
export function callingFor(rnd, place, hour, female) {
  const list = callingsFor(place, hour).filter(([c]) => female === undefined || (c[1] === 'f') === female)
  let u = rnd() * list.reduce((s, [, w]) => s + w, 0)
  for (const [c, w] of list) if ((u -= w) < 0) return c
  return list.at(-1)?.[0] ?? callings[7]
}

export function calling(title) {
  return callings.find((c) => c[0] === title)
}

// An age from a calling's range: most near the likeliest age, a few out
// towards either end.
export function ageFor(rnd, [lo, mode, hi]) {
  const u = rnd()
  const split = (mode - lo) / (hi - lo)
  const t = u < split ? Math.sqrt(u * split) : 1 - Math.sqrt((1 - u) * (1 - split))
  return Math.round(lo + t * (hi - lo))
}

// A normal deviate, for heights.
export function normal(rnd) {
  return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
}
