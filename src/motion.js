import * as T from 'three'
import { rng } from './world/random.js'
export { rng }
export function ripples() {
  const n = 256,
    R = rng(6743)
  const data = new Uint8Array(n * n * 4),
    h = new Float32Array(n * n)
  const ease = (x) => x * x * (3 - 2 * x)
  const mix = (x, y, a) => x + (y - x) * a
  for (let k = 4; k <= 64; k *= 2) {
    const grid = Float32Array.from({ length: k * k }, () => R() - 0.5)
    const at = (x, y) => grid[(x % k) + k * (y % k)]
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * k) / n,
          v = (y * k) / n,
          a = Math.floor(u),
          b = Math.floor(v)
        h[x + y * n] +=
          Math.pow(4 / k, 0.77) *
          mix(
            mix(at(a, b), at(a + 1, b), ease(u - a)),
            mix(at(a, b + 1), at(a + 1, b + 1), ease(u - a)),
            ease(v - b),
          )
      }
  }
  const cells = Array.from({ length: 256 }, () => [R() * 0.82 + 0.09, R() * 0.82 + 0.09])
  const at = (x, y) => h[(x & 255) + n * (y & 255)]
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = (x + y * n) * 4
      data[k] = T.MathUtils.clamp(128 + 1800 * (at(x + 1, y) - at(x - 1, y)), 0, 255)
      data[k + 1] = T.MathUtils.clamp(128 + 1800 * (at(x, y + 1) - at(x, y - 1)), 0, 255)
      data[k + 2] = T.MathUtils.clamp(128 + 175 * at(x, y), 0, 255)
      let near = 10,
        second = 10
      const u = x / 16 + 0.26 * at(x, y),
        v = y / 16 + 0.28 * at(y, x)
      for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++)
        for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
          const point = cells[(i & 15) + 16 * (j & 15)]
          const d = (u - i - point[0]) ** 2 + (v - j - point[1]) ** 2
          if (d < near) {
            second = near
            near = d
          } else if (d < second) second = d
        }
      data[k + 3] = 255 * Math.exp(-12 * (second - near))
    }
  const tex = new T.DataTexture(data, n, n)
  tex.anisotropy = 4
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}
