import { bounds } from './atlas.js'
export { bounds } from './atlas.js'

export function limitsFor(id) {
  const [minX, maxX, minZ, maxZ] = bounds[id] || bounds.other
  return { minX, maxX, minZ, maxZ }
}

export function inside({ minX, maxX, minZ, maxZ }, x, z, r = 0) {
  return x >= minX + r && x <= maxX - r && z >= minZ + r && z <= maxZ - r
}
