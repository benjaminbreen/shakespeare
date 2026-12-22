import { frontage } from '../places/building.js'
import { plots } from './plots.js'
import { precincts } from './precincts.js'
import { yards } from './yards.js'

export function* southwark(scene, block, register, cargo, fronts) {
  let n = 0
  for (const o of plots()) {
    if (++n % 24 === 0) yield
    o.entry = { ...frontage(o), rear: o.rear }
    register({ ...o, ...o.entry })
    fronts.plot({ x: o.x, z: o.z, a: o.a, design: o })
  }
  yield
  const gardens = yield* yards(scene, block, cargo)
  yield
  precincts(scene, block)
  return gardens
}
