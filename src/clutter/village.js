// What stands and lies about in a place built by hand outside the survey:
// St Helen's, Spital Fields, Shacklewell, Stoke Newington and Windsor. It has
// the same planner as London (planner.js) and three of London's layers: the
// furniture, the feet of the walls and the things that can be moved.
import * as T from 'three'
import { heightAt } from '../world/ground.js'
import { loose } from '../london/loose.js'
import { byHand } from './hand.js'
import { groundOf } from './ground.js'
import { furniture as furnitureOf } from './planner.js'
import { clutter } from './draw.js'
import { footings } from './footings.js'

// How far each is country, where it has few houses to tell it by.
const rural = { hamlet: 1, village: 1, edge: 0.45, helen: 0, windsor: 0.1 }
// And how rich, where it has none at all.
const wealth = { windsor: 0.7 }
const nowhere = { plots: [], buildings: [], roads: [], obstruction: () => null, street: () => null }

export function village({ root, id, seed, blocks, limits, doors, open, indoors, surface, house }) {
  const district = new T.Group()
  district.name = 'What lies about'
  root.add(district)
  const box = { x0: limits.minX - 8, X0: limits.maxX + 8, z0: limits.minZ - 8, Z0: limits.maxZ + 8 }
  // The walls of a great house are kept with its rooms (houses/plan.js).
  const rooms = (house?.walls ?? []).filter((w) => w.kind === 'wall' && w.y < 0.3 && w.Y > 1.8)
    .map(({ x, X, z, Z }) => ({ x, X, z, Z, high: true, room: true }))
  let all = blocks
  const hand = byHand({
    blocks: () => (rooms.length && all.length !== blocks.length + rooms.length ? (all = blocks.concat(rooms)) : all), doors, indoors, footing: surface,
    holds: (x, z) => x > box.x0 && x < box.X0 && z > box.z0 && z < box.Z0,
    walk: open,
    add: (list) => blocks.push(...list),
    ...box, seed: seed % 9973, district: id, rural: rural[id] ?? 0.5, wealth: wealth[id], lift: 0.012,
  })
  const furniture = furnitureOf(groundOf({ id, hand, height: heightAt }))
  const context = {
    id, district, furniture, hand, plan: nowhere, cells: new Map(), size: furniture.size, spots: furniture.ground.spots,
    height: heightAt, paved: () => false, solid: () => false, dry: true,
    bounds: { minX: box.x0, maxX: box.X0, minZ: box.z0, maxZ: box.Z0 },
  }
  const layers = [clutter(context), footings(context), loose(context)]
  // The place stands. What is solid joins its blocks before its people come.
  for (const l of layers) l.settle?.()
  return {
    furniture,
    update(p, instant) {
      for (const l of layers) l.update(p, instant)
    },
    *arrive(p) {
      for (const l of layers) {
        l.update(p, true)
        yield
      }
    },
    attach(host) {
      for (const l of layers) l.attach?.(host)
    },
    detach() {
      for (const l of layers) l.detach?.()
    },
    dispose() {
      for (const l of layers) l.dispose()
      district.removeFromParent()
    },
  }
}
