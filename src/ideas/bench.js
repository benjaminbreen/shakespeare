// For the checks: a shop window of any trade set up before Will, so that its
// goods can be looked at without walking to find one.
//
//   gameIdeas.bench('Potter', seed, wealth)   takes away the last one, and
//   answers with what is on this one
import { Group } from 'three'
import { Frame } from '../places/craft.js'
import { sampleWindow } from '../places/sample-window.js'
import { near, prune } from '../things/labels.js'
import { isItem } from './item.js'

let last = null
export function bench(scene, p, name, seed, wealth) {
  if (last) {
    last.removeFromParent()
    prune()
  }
  const g = (last = new Group()), b = new Frame(g)
  g.position.set(p.x, p.y, p.z - 2.2)
  sampleWindow(b, name, seed, wealth)
  b.complete()
  scene.add(g)
  g.updateMatrixWorld(true)
  return near(p.x, p.z - 2, 2.2).filter((m) => isItem(m.thing) && m.root === g).map((m) => ({ kind: m.thing.ware || 'book', name: m.thing.name, face: m.face, at: [m.x, m.y, m.z] }))
}
