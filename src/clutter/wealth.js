// How rich or poor a house is, from 0 to 1, for anything that should differ
// between a goldsmith's street and a back lane. It is read from what the
// generator already knows of the house: its trade, how large it is, how wide
// the way before it is and which side of the wall it stands. No street is
// named here. The figures are a judgement.
const { min, max } = Math
const share = (v, a, b) => max(0, min(1, (v - a) / (b - a)))

// By the keeper of the shop where there is one, or else the kind of room.
const trades = {
  goldsmith: 0.97, mercer: 0.88, draper: 0.82, scrivener: 0.72, haberdasher: 0.7, grocer: 0.64, stationer: 0.66,
  tavern: 0.62, tailor: 0.5, ironmonger: 0.5, baker: 0.46, cutler: 0.44, butcher: 0.42, chandler: 0.4, inn: 0.52,
  broker: 0.36, cook: 0.35, shoemaker: 0.35, founder: 0.34, fletcher: 0.34, fish: 0.34, smith: 0.3, alehouse: 0.26, tanner: 0.24,
  // The rooms (places/street-rooms.js), for a shop with no keeper on record.
  cloth: 0.7, iron: 0.38, leather: 0.34, meat: 0.38, arrows: 0.34, bakehouse: 0.46, weaver: 0.3, potter: 0.28, fruit: 0.32,
  court: 0.95, farm: 0.4,
}
const where = { city: 0.05, bank: -0.12, edge: -0.14, village: -0.2, hamlet: -0.2, windsor: 0.35, helen: 0.12 }

export function wealth({ keeper, trade, width = 5, levels = 2, way = 5, district, back = false, seed = 0 }) {
  const known = trades[keeper] ?? trades[trade]
  const large = share(width * levels, 8, 24), broad = share(way, 3.6, 9)
  const base = known === undefined ? 0.1 + 0.55 * large + 0.25 * broad : 0.62 * known + 0.22 * large + 0.16 * broad
  const luck = ((seed * 0.618034) % 1) * 0.16 - 0.08
  // Spread out, so that the poorest tenth of the City's houses come near 0
  // and the richest near 1.
  return share(base + (where[district] ?? 0) - (back ? 0.2 : 0) + luck, 0.14, 0.64)
}
