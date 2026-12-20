// The people of a place as cast rows for the town (README.md): who each
// one is, and the round of stops they keep. A place that only says where
// its people stand or walk gets them made here, with names, trades, days,
// friends and lines from the data it passes in.
import { londoner } from '../people.js'
import { rng } from '../motion.js'
import { lot } from '../play/fortunes.js'

const { atan2, hypot, PI, floor } = Math

// A person's seed belongs to their address and local key. Generating a
// nearby street or inserting a row must leave that person's face alone.
export const personSeed = (world, id) => lot('person', world, id) & 0x7fffffff

// The wardrobe uses a few broad districts. Keep the exact place in the
// person's id so the two villages have different residents.
const districts = { helen: 'helens', edge: 'east', hamlet: 'village', windsor: 'court' }
export function resident({ seed, place, setting, ...where }) {
  return londoner(seed, {
    ...where,
    place: districts[place] || (setting === 'country' ? 'village' : place),
  })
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
const deliveries = new Set(['porter', 'carrier'])
// Wares, books and the water bearer's gear have their own poses. A porter
// may set the load down mid-round. Reserve both hands before building the
// costume, since its props become part of the skinned mesh.
export function forWork(profile, job, books = false) {
  if (!books && !inHand.has(job) && !deliveries.has(job) && job !== 'water' && job !== 'books') return profile
  if ((!profile.carry || profile.carry === 'none') && (!profile.aid || profile.aid === 'none')) return profile
  return { ...profile, carry: 'none', aid: 'none' }
}

// Detail is a property of the street drawing. Keep a design imported
// from the Character Lab intact on the person's record.
export function streetProfile(profile, job, books) {
  const dressed = forWork(profile, job, books)
  return dressed.streetDetail ? dressed : { ...dressed, streetDetail: true }
}
const take = (list, random) => list[floor(random() * list.length) % list.length]

function keyOf(row) {
  const at = row.stops?.[0] || row
  return row.key ?? row.story ?? row.name ?? row.seed ?? (at.x + ',' + at.z)
}

// Reserve written names first and resolve ties by key, independent of
// the order in which a street's rows are drawn.
function namesFor(rows, data, seed) {
  const taken = new Set(rows.map(({ row }) => row.name).filter(Boolean))
  for (const person of [...rows].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
    if (person.row.name) {
      person.name = person.row.name
      continue
    }
    const pool = person.row.kind === 'woman' ? data.names.female : data.names.male
    if (!pool.length) throw Error('No names for ' + person.id)
    const start = lot('name', seed, person.id) % pool.length
    for (let i = 0; ; i++) {
      const suffix = i < pool.length ? '' : ' ' + (floor(i / pool.length) + 1)
      const name = pool[(start + i) % pool.length] + suffix
      if (taken.has(name)) continue
      taken.add(name)
      person.name = name
      break
    }
  }
}

// Cast rows for the people of a place. `rows` are the place's own:
//   { key, kind, x, z, a, path, action, aside, name, title, job, stops, until,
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
  const people = rows.map((row) => ({ row, id: row.id ?? place + '.' + keyOf(row) }))
  if (new Set(people.map((s) => s.id)).size !== people.length) throw Error('Duplicate resident id in ' + place)
  namesFor(people, data, seed)
  const cast = people.map(({ row, id, name }) => {
    const random = rng(lot('round', seed, id))
    const kind = row.kind || 'porter'
    const trade = row.job ? row : take(data.trades?.[kind] || [{ job: 'local' }], random)
    const appearance = row.seed ?? personSeed(seed, id)
    const job = trade.job || 'local'
    const title = row.title ?? trade.title ?? job
    const carry = row.carry ?? trade.carry ?? false
    const profile = wardrobe?.(appearance) || resident({
      kind, seed: appearance, setting, place, trade: title,
      rank: row.rank ?? trade.rank, age: row.age ?? trade.age,
    })
    const { kind: _kind, x, z, a, path, aside, seed: _seed, ...own } = row
    return {
      until: trade.until ?? 2,
      humour: take(humours, random),
      title,
      carry,
      // A generated round has no stop at which to pick up the load.
      loaded: inHand.has(job) || (deliveries.has(job) && !row.stops),
      words: data.talk?.length ? take(data.talk, random) : null,
      ...own,
      profile: forWork({ ...profile, name, job: title, streetDetail: true }, job, carry),
      name,
      job,
      id,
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
    const random = rng(lot('talk', seed, s.id))
    pairs.push([s.name, s.friend, s.topic || place, ...take(data.meet, random)])
  }
  const calls = {}
  for (const s of cast) if (data.cries?.[s.job]) calls[s.name] = data.cries[s.job]
  return { cast, pairs, calls }
}
