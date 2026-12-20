// Fuel is a surface in a room. Measure to the nearest edge so a wick can
// catch a corner of a hanging or a long board without touching its centre.
const { max, min, abs, hypot, sin, cos } = Math
const cloth = (f) => ['hanging', 'rug', 'bed'].includes(f.kind)
export const burnTime = (f) => (cloth(f) ? 17 : 29)
export const strength = (f) => min(1, 0.3 + f.age * 0.8, (burnTime(f) - f.age) * 0.55)

export function gap(f, p) {
  const a = f.yaw + (f.turn || 0),
    s = sin(a),
    c = cos(a)
  const x = p.x - f.x,
    z = p.z - f.z
  return hypot(max(0, abs(x * c - z * s) - f.w / 2), max(0, abs(x * s + z * c) - f.d / 2))
}

export function accessible(f, p) {
  const y = f.y - p.y
  return y > -0.15 && y < (f.kind === 'hanging' ? 2.24 : 1.45) && gap(f, p) < 1.17
}

const burning = (f) => f.age != null
export function kindle(f) {
  if (burning(f) || f.spent || f.wet > 0) return false
  f.age = 0
  f.heat = 0
  return true
}
export function soak(f) {
  const was = burning(f)
  f.age = null
  f.heat = 0
  f.wet = 9
  return was
}

function height(f) {
  return f.kind === 'hanging' || f.kind === 'timber' ? f.h * 0.5 : 0.07
}

// One small step for the visible houses. Unmoved lamps and logs in the
// grate are contained. Loose flames and a neighbour on fire give heat.
// A damp surface has time to cool before adjacent flames can relight it.
export function stepFire(fuel, sources, dt, lit) {
  lit.length = 0
  for (const f of fuel) {
    if (f.wet > 0) f.wet -= dt
    if (burning(f)) {
      f.age += dt
      if (f.age >= burnTime(f)) {
        f.spent = true
        f.age = null
      } else lit.push(f)
    }
  }
  for (const f of fuel) {
    if (burning(f) || f.spent || f.wet > 0 || lit.length >= 36) continue
    let heat = 0
    for (const p of sources) {
      if (p.room !== f.room || abs(f.x - p.x) > 4 || abs(f.z - p.z) > 4) continue
      const dy = max(0, abs(p.y - f.y) - height(f))
      if (hypot(gap(f, p), dy) > (p.kind === 'log' ? 0.34 : 0.18)) continue
      heat = max(heat, (cloth(f) ? 1.8 : 0.39) * (p.kind === 'log' ? 2 : 1))
    }
    for (const g of lit) {
      if (g.room !== f.room || g.age < 1 || abs(f.x - g.x) > 5 || abs(f.z - g.z) > 5) continue
      const dy = max(0, abs(f.y - g.y) - height(f) - height(g))
      if (dy > (f.y >= g.y ? 1.68 : 0.94)) continue
      const d = hypot(min(gap(f, g), gap(g, f)), dy * 0.69)
      if (d < 1.84) heat += (0.43 - 0.18 * d) * strength(g) * (cloth(f) ? 1.6 : 0.84)
    }
    f.heat = max(0, (f.heat || 0) + (heat ? heat : -0.29) * dt)
    if (f.heat >= 1 && kindle(f)) lit.push(f)
  }
}
