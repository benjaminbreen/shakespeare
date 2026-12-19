import * as T from 'three'

// Low-detail walkers use the same live traveller, colours and measurements
// as the close figure. Share two geometries across the entire distant cast.
// `ground(x, z)` is the height they stand at, where the street is not level.
export function distant(group, capacity, ground = null) {
  const mat = new T.MeshLambertMaterial()
  const round = new T.InstancedMesh(new T.SphereGeometry(1, 8, 5), mat, capacity * 20)
  const flared = new T.InstancedMesh(new T.CylinderGeometry(0.56, 1, 1, 10), mat, capacity)
  const matrix = new T.Matrix4(), colours = new Map()
  let originX, originY, originZ, scale, right, forward
  for (const mesh of [round, flared]) {
    mesh.count = 0
    mesh.tints = []
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    group.add(mesh)
  }
  function part(x, y, z, w, h, l, tint, a = 0, mesh = round) {
    // Every part pitches around the same right axis. Compose that single
    // rotation with the walker's heading once, without a scene node per limb.
    const c = Math.cos(a), s = Math.sin(a)
    matrix.set(
      right * w, forward * s * h, forward * c * l, originX + right * x + forward * z,
      0, scale * c * h, -scale * s * l, originY + scale * y,
      -forward * w, right * s * h, right * c * l, originZ - forward * x + right * z,
      0, 0, 0, 1,
    )
    const i = mesh.count++
    mesh.setMatrixAt(i, matrix)
    if (mesh.tints[i] === tint) return
    if (!colours.has(tint)) colours.set(tint, new T.Color(tint))
    mesh.setColorAt(i, colours.get(tint))
    mesh.tints[i] = tint
    mesh.tintsChanged = true
  }
  function draw(s, t) {
    const d = s.d,
      [body, sleeve, legs, , hose] = d.colors
    const gait = Math.sin(t * (s.speed > 2.2 ? 11 : 7.5) + s.index) * Math.min(1, s.speed * 0.69)
    const bounce = 0.024 * Math.abs(gait)
    const wide = 1 + d.weight * 0.18 + d.shoulders * 0.1
    originX = s.x
    originY = ground ? ground(s.x, s.z) : 0
    originZ = s.z
    scale = d.height / 177.5
    right = Math.cos(s.angle) * scale
    forward = Math.sin(s.angle) * scale
    part(0, 1.18 + bounce, 0, 0.215 * wide, 0.37, 0.151 * wide, body)
    part(0, 0.96 + bounce, 0, 0.203 * wide, 0.054, 0.16 * wide, 0x563622)
    part(0, 1.49 + bounce, 0, 0.14, 0.037, 0.14, 0xffe7c7)
    part(0, 1.62 + bounce, 0.018, 0.108, 0.143, 0.117, d.skin)
    part(0, 1.684 + bounce, -0.027, 0.119, 0.112, 0.12, d.hair)
    if (d.hat !== 'none') {
      const c = d.hat === 'coif' ? 0xf7e9c7 : d.hatColor
      part(0, 1.76 + bounce, -0.027, 0.136, 0.079, 0.14, c)
      part(0, 1.72 + bounce, 0.004, 0.165, 0.025, 0.16, c)
    }
    if (d.female) part(0, 0.547 + bounce, -0.005, 0.347 * wide, 0.873, 0.339, legs, gait * 0.055, flared)
    for (const side of [-1, 1]) {
      const a = gait * 0.44 * side
      part(0.225 * wide * side, 1.264 + bounce, -0.15 * a, 0.078, 0.192, 0.089, sleeve, a)
      part(0.241 * wide * side, 1.005 + bounce, -0.36 * a + 0.056, 0.058, 0.177, 0.061, sleeve, a - 0.32)
      part(0.238 * wide * side, 0.848 + bounce, -0.48 * a + 0.105, 0.046, 0.078, 0.047, d.skin)
      if (!d.female) {
        part(0.109 * side, 0.77 + bounce, 0.13 * a, 0.129 * wide, 0.27, 0.151, legs, -a)
        part(0.106 * side, 0.333, 0.52 * a, 0.063, 0.32, 0.073, hose, -a)
      }
      part(0.11 * side, 0.069 + 0.06 * Math.abs(a), 0.79 * a + 0.068, 0.077, 0.066, 0.156, 0x3c2318)
    }
  }
  function update(people, will, t, threshold) {
    round.count = flared.count = 0
    for (const p of people) {
      const d = Math.hypot(will.x - p.x, will.z - p.z)
      if (d >= threshold && d < 93) draw(p, t)
    }
    for (const mesh of [round, flared]) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16)
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.tintsChanged) {
        mesh.instanceColor.needsUpdate = true
        mesh.tintsChanged = false
      }
    }
  }
  return update
}
