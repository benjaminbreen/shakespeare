// Each plan starts with a rectangle in metres [min X, max X, min Z, max Z].
// A site can add lanes, rooms or piers beyond it through open(x, z, r).
export const bounds = {
  magpie: [-8, 8, -16, 16],
  windsor: [-43, 36, -12, 24],
  helen: [-68.18, 44.9, -36.2, 36.7],
  city: [-31.6, 36, -165, 36.3],
  other: [-37, 37, -36, 36],
}

export function limitsFor(id) {
  const [minX, maxX, minZ, maxZ] = bounds[id] || bounds.other
  return { minX, maxX, minZ, maxZ }
}

export function inside({ minX, maxX, minZ, maxZ }, x, z, r = 0) {
  return x >= minX + r && x <= maxX - r && z >= minZ + r && z <= maxZ - r
}
