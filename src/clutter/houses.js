// The houses of a part of the world by where their fronts stand, and what the
// neighbourhood of a point is like. For ground.js and country/clutter.js.
//
// A house is as ground.js describes it. add() works out its wealth.
import { wealth } from './wealth.js'

const { abs, cos, floor, hypot, max, min, sin } = Math
const BIN = 20
const key = (i, j) => i * 65536 + j

export function census(rural = 0.5, usual = 0.4) {
  const bins = new Map(), calm = new Map()
  function* near(x0, X0, z0, Z0) {
    for (let i = floor(x0 / BIN); i <= floor(X0 / BIN); i++)
      for (let j = floor(z0 / BIN); j <= floor(Z0 / BIN); j++) yield* bins.get(key(i, j)) || []
  }
  return {
    near,
    add(h) {
      h.c = cos(h.a)
      h.s = sin(h.a)
      h.wealth = wealth(h)
      const k = key(floor(h.x / BIN), floor(h.z / BIN))
      if (bins.has(k)) bins.get(k).push(h)
      else bins.set(k, [h])
      return h
    },
    // The house a point lies in, or stands against.
    within(x, z, m = 0.35) {
      const far = 14 + m
      for (const h of near(x - far, x + far, z - far, z + far)) {
        const u = x - h.x, v = z - h.z, along = u * h.c - v * h.s, out = u * h.s + v * h.c
        if (abs(along) < h.width / 2 + m && out < m && out > -h.depth - m) return h
      }
      return null
    },
    // The houses within 32 m, the near ones counting most, so that a poor
    // house in a rich street is kept a little better than its fellows.
    round(x, z) {
      const i = floor(x / 10), j = floor(z / 10), k = key(i, j)
      if (calm.has(k)) return calm.get(k)
      const X = i * 10 + 5, Z = j * 10 + 5
      let sum = 0, n = 0, green = 0
      for (const h of near(X - 32, X + 32, Z - 32, Z + 32)) {
        const w = max(0, 1 - hypot(h.x - X, h.z - Z) / 32)
        sum += w * h.wealth
        green += w * (h.rural ?? 0)
        n += w
      }
      const out = n > 0.05 ? { wealth: sum / n, rural: min(1, green / n) } : { wealth: usual, rural }
      calm.set(k, out)
      return out
    },
    clear() {
      bins.clear()
      calm.clear()
    },
  }
}
