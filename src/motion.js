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
// One flight mesh. Tail, head and bill follow the tangent of the path.
// The outboard feathers lag the wrist on each downstroke.
export function seabirds(scene, lowFlight = false) {
  const n = 36, count = 47
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(n * count * 3), 3).setUsage(T.DynamicDrawUsage)
  const indices = [], colors = []
  const pale = 0xfff7e4, silver = 0xc5c8cb, dark = 0x3e404d
  const pattern = [
    pale, pale, silver, silver, pale, pale,
    0x999da4, silver, pale, pale, silver, 0x999da4,
    0xe5a249, silver, silver,
  ]
  const faces = [6, 9, 13, 9, 13, 14]
  for (let j = 0; j < 6; j++) {
    const k = (j + 1) % 6
    faces.push(j, k, 12, j, k, 6 + k, j, 6 + k, 6 + j, 6 + j, 6 + k, j < 3 ? 13 : 14)
  }
  for (const base of [15, 31]) {
    pattern.push(silver, pale, silver, pale, 0xb0b1b5, silver, silver, 0x939397, dark, dark)
    for (let j = base; j < base + 8; j += 2) faces.push(j, j + 1, j + 2, j + 1, j + 2, j + 3)
    for (let j = base + 10; j < base + 16; j += 2) {
      pattern.push(dark, silver)
      faces.push(base + 8, j, j + 1, base + 8, base + 9, j + 1)
    }
  }
  const palette = pattern.map((k) => new T.Color(k))
  for (let i = 0; i < n; i++) {
    for (const c of palette) colors.push(c.r, c.g, c.b)
    for (const k of faces) indices.push(i * count + k)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const gulls = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  gulls.frustumCulled = false
  gulls.name = 'Gulls'
  scene.add(gulls)
  const { sin, cos, min, max } = Math
  const random = rng(62131)
  const flights = Array.from({ length: n }, (_, i) => {
    const low = lowFlight && i < 4
    const radius = 15 + 13 * random()
    return {
      low, radius, across: low ? 4.3 : 11 + 6 * random(),
      height: low ? 1.1 : 8 + 14 * random(),
      origin: low ? i * 15 - 30 : (i % 5 - 2.4) * 19,
      channel: low ? -18 : [-29,-47,-58,-40,-49][i % 5],
      speed: (5.3 + random() * 2.9) / radius * (random() > 0.5 ? 1 : -1),
      rate: 9.7 + random() * 4.5, start: random() * 6.28, span: .68 + random() * .24,
    }
  })
  const lead = [.09, .17, .18, .064, -.036], trail = [-.21, -.127, -.051, -.124, -.18]
  const reach = [.04, .27, .49, .69, .8]
  let base, fx, fz, x, y, z, size, pitch, bank
  function point(i, width, rise, length) {
    const w = size * (width - rise * bank)
    positions.setXYZ(base + i,
      x + fz * w + fx * size * length,
      y + size * (rise + width * bank + length * pitch),
      z - fx * w + fz * size * length)
  }
  return (t, night = 0, rain = 0) => {
    gulls.material.color.setScalar(1 - 0.84 * night - 0.09 * rain)
    for (let i = 0; i < n; i++) {
      const b = flights[i]
      base = i * count
      size = b.span
      const a = b.speed * t + b.start
      const c = cos(a), s = sin(a)
      // The low birds coast just over the water between pier and boats.
      // They climb on the turn. The rest circle in the rising air.
      x = b.origin + c * b.radius + 2 * sin(2 * a)
      z = b.channel + s * b.across
      const vx = (-s * b.radius + 4 * cos(2 * a)) * b.speed
      const vz = c * b.across * b.speed
      const speed = Math.hypot(vx, vz)
      fx = vx / speed
      fz = vz / speed
      const drift = sin(a * 2.37 + b.start)
      y = b.height + (b.low ? 4.6 * c * c + 0.28 * drift : 2.74 * drift) + night * 8
      const climb = (b.low ? -9.2 * c * s : 6.5 * cos(a * 2.37 + b.start)) * b.speed
      pitch = .68 * Math.atan2(climb, speed)
      bank = Math.sign(b.speed) * min(.49, .064 + .46 * c * c) + .07 * drift
      const flap = T.MathUtils.smoothstep(pitch + .14 * sin(3*a + b.start) + rain*.1, -.048, .196)
      const phase = t * b.rate + b.start + .71 * sin(a)
      const beat = flap * sin(phase)
      const tips = .51 * flap * sin(phase - .66) - .065
      y -= .041 * beat
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3
        point(j, cos(a)*.066, .057 + sin(a)*.067, .27)
        point(j+6, cos(a)*.104, -.026 + sin(a)*.093, -.06)
      }
      point(12,0,.037,.413)
      point(13,.14,.025,-.431)
      point(14,-.14,.025,-.431)
      for (let wing = 0; wing < 2; wing++) {
        const sign = wing ? 1 : -1
        const origin = 15 + 16 * wing
        const wrist = .115 + beat*.215
        const fold = 1 - .16 * Math.abs(tips) - .09 * max(0, -beat)
        for (let j = 0; j < 5; j++) {
          const h = j < 3 ? wrist*j*.5 : wrist + (tips-wrist)*(j-2)*.34
          const w = sign * reach[j] * fold
          point(origin+2*j, w, h, lead[j])
          point(origin+2*j+1, w, h-.042, trail[j])
        }
        for (let k = 0; k < 3; k++) {
          const w = sign*(1-.056*k)*fold
          point(origin+10+2*k, w, tips, -.236-.037*k)
          point(origin+11+2*k, w, tips-.006, -.26-.037*k)
        }
      }
    }
    positions.needsUpdate = true
  }
}
