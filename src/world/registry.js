// One name for each thing that more than one part of the game refers to.
//
// An id is a kind and a short name, such as `book:venus-and-adonis-1593`,
// `person:cheap/joan` or `place:city/greyhound`. A save, a pointer note, a
// stall's stock and an Inspiration can then all mean the same book or the
// same person. Records are plain data and stay where they are written: the
// catalogue of books, the cast of a street. This file only indexes them.
//
// An edition and a copy are different things. `book:` is an edition, shared
// by every copy. `copy:` is one physical book with a place and an owner.

const records = new Map()
const kinds = new Map()

export const idOf = (kind, name) => kind + ':' + name

export function register(kind, name, record) {
  if (!/^[a-z]+$/.test(kind) || !/^[\w./-]+$/.test(name)) throw Error('Bad id: ' + kind + ':' + name)
  const id = idOf(kind, name)
  records.set(id, record)
  if (!kinds.has(kind)) kinds.set(kind, new Map())
  kinds.get(kind).set(name, record)
  return id
}
export const lookup = (id) => records.get(id) ?? null
export const known = (id) => records.has(id)
// Every record of one kind, as [id, record].
export const every = (kind) => [...(kinds.get(kind) || [])].map(([name, r]) => [idOf(kind, name), r])
// Remove what one part registered, when its place is taken down.
export function forget(kind, test = () => true) {
  const group = kinds.get(kind)
  if (!group) return
  for (const [name, record] of [...group])
    if (test(record, name)) {
      group.delete(name)
      records.delete(idOf(kind, name))
    }
}
