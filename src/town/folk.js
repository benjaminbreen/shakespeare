// The people of a place as cast rows for the town (README.md): who each
// one is, and the round of stops they keep. A place that only says where
// its people stand or walk gets them made here, with names, trades, days,
// friends and lines from the data it passes in. Nothing here names a
// person or a place; the names and lines are the place's own data.
import { forGame } from '../people.js'
import { rng } from '../motion.js'

const { atan2, hypot, PI, floor } = Math

// Every person the game makes up for a place is made here, so the
// generator behind it can change in one spot. `context` says where they
// live and what they do, for a generator that dresses to suit:
//   kind      'porter', 'woman', 'player' or 'waterman' (the figure)
//   seed      whole number; the same seed gives the same person
//   setting   'town' or 'country'
//   place     the place's id
//   job       their trade, as the cast row has it
export function resident(context) {
  return forGame(context.kind, context.seed)
}

export const stop = (x, z, a, seconds, action = 'idle', load) =>
  load === undefined ? { x, z, a, seconds, action } : { x, z, a, seconds, action, load }

// A round for someone the place gives only as a standing spot or a beat:
// { x, z, a, path: { x, z } }. A beat runs from (x - path.x, z - path.z)
// to (x + path.x, z + path.z); its walker stops at either end. Someone who
// stands keeps their spot at `action`, and now and then steps aside to
// `aside`, if the place gives one.
export function round(row, random) {
  const { x, z, a = 0, path, action = 'idle', aside } = row
  if (!path || (!path.x && !path.z)) {
    const here = stop(x, z, a, 50 + random() * 70, action)
    if (!aside) return [here]
    return [here, stop(aside.x, aside.z, aside.a ?? a, 12 + random() * 14, aside.action || 'idle')]
  }
  const along = atan2(path.x, path.z)
  const look = () => (random() - 0.5) * 2.2
  return [
    stop(x + path.x, z + path.z, along + look(), 5 + random() * 9, 'idle'),
    stop(x - path.x, z - path.z, along + PI + look(), 5 + random() * 9, 'idle'),
  ]
}

const humours = ['proud', 'quick', 'merry', 'bold', 'wry']
// Trades whose goods are in hand all day: a bolt of silk, a basket, a broom.
export const inHand = new Set(['mercer', 'apple', 'bread', 'sweep', 'ballad', 'goldsmith', 'apothecary'])
const take = (list, random) => list[floor(random() * list.length) % list.length]

// Cast rows for the people of a place. `rows` are the place's own:
//   { kind, x, z, a, path, action, aside, name, title, job, stops, until,
//     friend, humour, words, carry, ... } — every field but kind, x and z
//   is optional, and any other field is kept on the person.
// `data` is the place's book of people (src/places/commons.js has the one
// the walks share):
//   names     { female: [...], male: [...] } forenames, and surnames
//   trades    { kind: [{ job, title, action, until, carry }] } by figure
//   talk      [[their line, Will's reply, their answer], ...]
//   meet      [[line, line, ...], ...] for two friends who stop to talk
//   cries     { job: [cry, ...] }
// Returns { cast, pairs, calls } for the town.
export function company({ place, setting, seed, rows, data, wardrobe }) {
  const random = rng(seed * 7 + 2711)
  const taken = new Set()
  const cast = rows.map((row, i) => {
    const kind = row.kind || 'porter'
    const female = kind === 'woman'
    const trade = row.job ? row : take(data.trades?.[kind] || [{ job: 'local' }], random)
    let name = row.name
    for (let k = 0; !name || (taken.has(name) && k < 40); k++)
      name = take(female ? data.names.female : data.names.male, random)
    taken.add(name)
    const personSeed = row.seed ?? (seed * 31 + i * 977) % 100000
    const job = trade.job || 'local'
    const profile =
      wardrobe?.(personSeed) || resident({ kind, seed: personSeed, setting, place, job })
    const { kind: _kind, x, z, a, path, aside, seed: _seed, ...own } = row
    return {
      until: trade.until ?? 2,
      humour: take(humours, random),
      title: trade.title,
      carry: trade.carry,
      loaded: inHand.has(trade.job),
      words: data.talk?.length ? take(data.talk, random) : null,
      ...own,
      profile,
      name,
      job,
      id: place + '.' + name.toLowerCase().replace(/\W+/g, '-') + '.' + i,
      stops: row.stops || round({ ...row, action: row.action || trade.action }, random),
    }
  })
  // Neighbours who stand or walk close by are friends, if the place has
  // not said who is whose.
  for (const s of cast) {
    if (s.friend) continue
    let best = null,
      near = 9
    for (const o of cast) {
      if (o === s || (o.friend && o.friend !== s.name)) continue
      const d = hypot(o.stops[0].x - s.stops[0].x, o.stops[0].z - s.stops[0].z)
      if (d < near) {
        best = o
        near = d
      }
    }
    if (best) {
      s.friend = best.name
      best.friend ??= s.name
    }
  }
  // Friends who stop near each other talk through one of the shared
  // exchanges; those whose trade has a cry cry it.
  const pairs = [],
    met = new Set()
  for (const s of cast) {
    if (!s.friend || met.has(s.friend) || !data.meet?.length) continue
    met.add(s.name)
    pairs.push([s.name, s.friend, s.topic || place, ...take(data.meet, random)])
  }
  const calls = {}
  for (const s of cast) if (data.cries?.[s.job]) calls[s.name] = data.cries[s.job]
  return { cast, pairs, calls }
}
