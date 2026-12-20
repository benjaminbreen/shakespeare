import { frontage } from '../places/building.js'
import { plots } from './plots.js'
import { precincts } from './precincts.js'
import { yards } from './yards.js'

export function southwark(scene, block, register, cargo, fronts) {
  for (const o of plots()) {
    o.entry = { ...frontage(o), rear: o.rear }
    register({ ...o, ...o.entry })
    fronts.plot({ x: o.x, z: o.z, a: o.a, design: o })
  }
  const gardens = yards(scene, block, cargo)
  precincts(scene, block)
  return gardens
}
