// Give ground once, then stay put until the visitor leaves. All positions
// are bounded by the assigned post so the player cannot herd a guard away.
const { hypot, abs, min, max, sin, cos } = Math
function clear(m, house, g, x, z) {
  const v = m.root.position
  if (abs(house.level - v.y) > 0.36 || !house.permits(x, z, 0.25)) return false
  for (const other of g.place.household.people) {
    if (other === m || !other.root.visible) continue
    const p = other.root.position
    if (abs(v.y - p.y) < 1.5 && hypot(x - p.x, z - p.z) < 0.56) return false
  }
  for (const b of g.town.props.impacts.nearby(x, z))
    if (abs(b.y - v.y) < 1.5 && hypot(x - b.x, z - b.z) < b.r + 0.27) return false
  return true
}

// Hold the front of the post while the guard yields. Someone already
// inside the extra space can always retreat or walk around the side.
export function reserved(m, x, z, r) {
  const guest = m.visitor
  if (!guest) return false
  const dx = x - m.at[0], dz = z - m.at[2]
  const d = hypot(dx, dz)
  if (d >= r + 0.42 || d >= hypot(guest.x - m.at[0], guest.z - m.at[2])) return false
  const angle = m.root.rotation.y
  const facing = (dx * sin(angle) + dz * cos(angle)) / max(0.01, d)
  return d < r + 0.42 * min(1, max(0, (facing - 0.3) * 1.64))
}

export function makeRoom(m, house, g, notices, dt) {
  const v = m.root.position, p = g.p
  const dx = v.x - p.x, dz = v.z - p.z, d = hypot(dx, dz)
  m.visitor = notices && d < 1.5 ? p : null
  let step = m.adjustment
  if (!step) {
    if (g.mode && g.focus !== m) return
    const x = m.at[0] - v.x, z = m.at[2] - v.z
    const back = hypot(x, z) > 0.015
    if (back) {
      if (d < 1.87) return
    } else if (!notices || d >= 0.725 || d < 0.01 || (m.attention?.age ?? 0) < 0.12) return
    if (m.blockedUntil > g.t) return
    const k = back ? 0 : min(0.46, 1.075 - d) / d
    const sx = back ? x : dx * k, sz = back ? z : dz * k
    if (!clear(m, house, g, v.x + sx, v.z + sz) || !clear(m, house, g, v.x + sx / 2, v.z + sz / 2)) {
      m.blockedUntil = g.t + 0.5
      return
    }
    const side = sx * cos(m.root.rotation.y) - sz * sin(m.root.rotation.y)
    step = m.adjustment = { fromX: v.x, fromZ: v.z, x: sx, z: sz, first: side > 0 ? 1 : -1, time: 0, travel: 0 }
  }
  const u = min(1, step.time + dt / 0.61)
  const t = u * u * (3 - 2 * u)
  const x = step.fromX + step.x * t, z = step.fromZ + step.z * t
  if (hypot(x - p.x, z - p.z) < min(d, 0.54) || !clear(m, house, g, x, z)) {
    m.adjustment = null
    m.blockedUntil = g.t + 0.6
    return
  }
  v.x = x
  v.z = z
  step.travel = t
  step.time = u
  if (u === 1) m.adjustment = null
}
