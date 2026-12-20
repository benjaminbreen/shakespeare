// Outside the City a walk can be rebuilt from its seed. Keep only what
// its people remember of Will. The City has its own full story snapshot.
export function streetMemories(save) {
  const part = save.section('neighbours')
  const streets = new Map()
  const count = (n) => Number.isSafeInteger(n) && n > 0 ? n : 0

  return function bind(place, seed, cast) {
    // The same company lives on Bankside for every street layout.
    const key = place === 'bank' ? place : place + '-' + seed
    if (!streets.has(key)) {
      const data = part.read(key)
      const records = Object.create(null)
      for (const [id, row] of Object.entries(data || {})) {
        records[id] = { visits: count(row?.visits), wrong: count(row?.wrong), favour: count(row?.favour) }
      }
      streets.set(key, records)
    }
    const records = streets.get(key)
    for (const person of cast) {
      records[person.id] ??= person.memory ?? { visits: 0, wrong: 0, favour: 0 }
      person.memory = records[person.id]
    }

    return function keep() {
      const known = Object.entries(records).filter(([, m]) => m.visits || m.wrong || m.favour)
      if (!known.length || part.newer(key)) return true
      return part.write(Object.fromEntries(known), key)
    }
  }
}
