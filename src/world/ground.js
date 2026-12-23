// The height of the ground, in metres above the paving of Cheapside.
//
// The City between Cheapside and St Paul's stands on level ground and is
// built at height 0. South of the cathedral the streets fall to the Thames.
// Each stretch of sloping or raised ground is a patch. A place adds its
// patches when it is built and removes them when it is taken down. Where
// no patch lies the ground is level at `base`.
//
// heightAt() is the walking surface out of doors. Floors inside rooms,
// scaffold decks and chests are raised above it by the code that owns them.

const patches = []
// The ground outside London (src/country/), or null where it does not reach.
let outer = null
export const surround = (f) => (outer = f)
let base = 0

const smooth = (x) => {
  const u = Math.max(0, Math.min(1, x))
  return u * u * (3 - 2 * u)
}

// Ground that follows a line of points [x, z, y]. Across the line it is
// level for `width`, then eases back to the surrounding ground over
// `shoulder`. Along the line the height runs smoothly between the points.
export function ramp(path, width, shoulder = 3) {
  const half = width / 2,
    reach = half + shoulder
  const xs = path.map((p) => p[0]),
    zs = path.map((p) => p[1])
  const bounds = {
    x: Math.min(...xs) - reach,
    X: Math.max(...xs) + reach,
    z: Math.min(...zs) - reach,
    Z: Math.max(...zs) + reach,
  }
  // The nearest point of the line, with its height and distance.
  function nearest(x, z) {
    let best = Infinity,
      y = 0
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, az, ay] = path[i],
        [bx, bz, by] = path[i + 1]
      const dx = bx - ax,
        dz = bz - az
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
      const d = Math.hypot(x - ax - dx * u, z - az - dz * u)
      if (d < best) {
        best = d
        y = ay + (by - ay) * smooth(u)
      }
    }
    return { d: best, y }
  }
  return {
    bounds,
    // The height here and how strongly this patch claims the spot, 0 to 1.
    at(x, z) {
      const { d, y } = nearest(x, z)
      return { y, weight: d <= half ? 1 : 1 - smooth((d - half) / shoulder) }
    },
  }
}

// Level ground at one height over a rectangle, easing out over `shoulder`.
export function terrace(x, z, X, Z, y, shoulder = 2) {
  return {
    bounds: { x: x - shoulder, X: X + shoulder, z: z - shoulder, Z: Z + shoulder },
    at(px, pz) {
      const out = Math.max(x - px, px - X, z - pz, pz - Z, 0)
      return { y, weight: 1 - smooth(out / shoulder) }
    },
  }
}

// Add a patch for an owner, so the owner's patches can be removed together.
export function lay(owner, patch) {
  patches.push({ owner, ...patch })
  return patch
}
export function lift(owner) {
  for (let i = patches.length - 1; i >= 0; i--) if (patches[i].owner === owner) patches.splice(i, 1)
}
export function setBase(y) {
  base = y
}

export function heightAt(x, z) {
  const far = outer?.(x, z)
  if (far != null) return far
  let sum = 0,
    weight = 0,
    strongest = 0
  for (const p of patches) {
    const b = p.bounds
    if (x < b.x || x > b.X || z < b.z || z > b.Z) continue
    const a = p.at(x, z)
    if (a.weight <= 0) continue
    sum += a.y * a.weight
    weight += a.weight
    if (a.weight > strongest) strongest = a.weight
  }
  if (!weight) return base
  // Overlapping patches share the spot. The rest eases to level ground.
  const y = sum / weight
  return base + (y - base) * strongest
}

// Rise over run along a direction, for the lean of a walker and the camera.
export function slopeAt(x, z, dx, dz, step = 0.4) {
  const n = Math.hypot(dx, dz) || 1
  const ux = (dx / n) * step,
    uz = (dz / n) * step
  return (heightAt(x + ux, z + uz) - heightAt(x - ux, z - uz)) / (2 * step)
}

// True where every patch is level, so callers can keep their fast path.
export const level = () => patches.length === 0 && !outer
