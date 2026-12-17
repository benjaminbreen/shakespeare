import * as T from 'three'
export function rng(seed) {
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  next.read = () => seed
  next.restore = (value) => {
    seed = value >>> 0
  }
  return next
}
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
export function seabirds(scene) {
  const n = 48,
    geometry = new T.BufferGeometry(),
    positions = new T.BufferAttribute(new Float32Array(n * 13 * 3), 3).setUsage(T.DynamicDrawUsage),
    indices = [],
    colors = []
  const pattern = [
    0xe6bc81, 0xffedd6, 0x383944, 0xd1c8b8, 0x484958, 0x92857a, 0xe5d9bf, 0x565359, 0x222129, 0x92857a,
    0xe5d9bf, 0x565359, 0x222129,
  ].map((hex) => new T.Color(hex))
  const faces = [
    0, 1, 5, 0, 1, 9, 1, 2, 5, 1, 2, 9, 2, 3, 5, 2, 4, 9, 5, 6, 7, 5, 7, 2, 6, 7, 8, 9, 10, 11, 9, 11, 2, 10,
    11, 12,
  ]
  for (let i = 0; i < n; i++) {
    for (const color of pattern) colors.push(color.r, color.g, color.b)
    for (const k of faces) indices.push(i * 13 + k)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const gulls = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  gulls.frustumCulled = false
  scene.add(gulls)
  const water = [-24, -64, -43, -52, -60, -26]
  return (t, night) => {
    gulls.material.color.setScalar(1 - 0.84 * night)
    for (let i = 0; i < n; i++) {
      const flock = i % 6,
        radius = 12 + (i % 7) * 2.7,
        a = t * (0.19 + (i % 4) * 0.033) + i * 12.19,
        c = Math.cos(a),
        s = Math.sin(a),
        x = (flock - 2.5) * 23 + c * radius,
        y = 6 + (i % 11) * 1.82 + 3.3 * Math.sin(2 * a),
        z = water[flock] + s * radius,
        phase = t * 10 + i * 1.7,
        power = T.MathUtils.smoothstep(Math.sin(3 * a), -0.19, 0.7),
        elbow = 0.12 + power * Math.sin(phase) * 0.17,
        tip = power * 0.48 * Math.sin(phase - 0.73) - 0.02,
        k = i * 13
      positions.setXYZ(k, x - s * 0.52, y + 0.04, z + c * 0.52)
      positions.setXYZ(k + 1, x - s * 0.33, y + 0.1, z + c * 0.33)
      positions.setXYZ(k + 2, x + s * 0.17, y - 0.056, z - c * 0.17)
      for (let j = 0; j < 2; j++) {
        const u = c * (2 * j - 1),
          v = s * (2 * j - 1),
          b = k + j * 4
        positions.setXYZ(k + 3 + j, x + u * 0.1 + s * 0.43, y, z + v * 0.1 - c * 0.43)
        positions.setXYZ(b + 5, x + u * 0.08 - s * 0.11, y, z + v * 0.08 + c * 0.11)
        positions.setXYZ(b + 6, x + u * 0.48 - s * 0.22, y + elbow, z + v * 0.48 + c * 0.22)
        positions.setXYZ(b + 7, x + u * 0.58 + s * 0.075, y + elbow, z + v * 0.58 - c * 0.075)
        positions.setXYZ(b + 8, x + u + s * 0.23, y + tip + (j - 0.5) * 0.28, z + v - c * 0.23)
      }
    }
    positions.needsUpdate = true
  }
}
