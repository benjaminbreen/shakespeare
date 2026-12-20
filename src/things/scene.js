// Builders and the town can load in either order. Each scene owns a
// single set of loose objects, including those in streamed rooms. Keys
// survive rebuilding. No live mesh or callback goes into a saved game.
import { physical } from './physical.js'

const scenes = new WeakMap()
export function objectsFor(root) {
  let scene = scenes.get(root)
  if (scene) return scene
  const items = new Map()
  let listener
  scene = {
    add(item) {
      const { id, kind, x, z, r, h, draw } = item
      if (!id || typeof id !== 'string' || items.has(id)) throw Error('Invalid or repeated object id ' + id)
      if (!physical[kind]?.loose || ![x, z, r, h].every(Number.isFinite) || r <= 0 || h <= 0 || typeof draw !== 'function')
        throw Error('Invalid loose object ' + id)
      items.set(id, item)
      listener?.add(item)
      return () => {
        if (items.get(id) !== item) return
        listener?.remove(id)
        items.delete(id)
      }
    },
    bind(consumer) {
      if (listener) throw Error('This scene already has a town')
      listener = consumer
      for (const item of items.values()) listener.add(item)
      return () => { if (listener === consumer) listener = null }
    },
    get size() { return items.size },
  }
  scenes.set(root, scene)
  return scene
}
