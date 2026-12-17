const { abs, min, max, sin, cos, hypot } = Math
export const clamp = (n) => max(0, min(1, n))
export function floorAt(district, room, x, z, onDeck) {
  if (onDeck) return 'wood'
  if (room) {
    if (room === 'farm' || room === 'bakehouse') return 'stone'
    if (room === 'chamber' && abs(x + 24.557) < 0.58 && abs(z + 6.464) < 1.015) return 'mat'
    return 'wood'
  }
  if (district) return district.surface(x, z)
  if (z < 0) return 'wood'
  return z > 5 && abs(x + 0.066 * sin(0.87 * z) + 0.22 * cos(0.45 * z) + 0.33) < 1.6 ? 'dirt' : 'stone'
}

// Bias the early reflections near masonry. At each end of an arch the
// longer tail fades over the last steps, leaving the open street audible.
export function surroundings({ district, p, room, weather, period, ride, yaw, writing, t, deck }) {
  const id = district?.id || 'bank'
  const { x, z } = p
  const city = id === 'city',
    home = id === 'helen',
    bank = id === 'bank'
  const fields = !(city || home || bank)
  const near = (u, v, r) => clamp(1 - hypot(x - u, z - v) / r)
  const pan = (u, v) => Math.tanh(((u - x) * cos(yaw) + (v - z) * sin(yaw)) * 0.18)
  const portal = (u, v, w, d) => clamp(min(w + 1 - abs(x - u), d + 0.75 - abs(z - v)) * 0.79)
  const arch = room ? 0 : home ? portal(-53.34, 0, 3, 1.27) : city ? portal(0, -73.5, 5.35, 1.225) : 0
  const narrow = city
    ? z < -77
      ? 0.24
      : z < -52
        ? 0.78
        : 0.49
    : home
      ? x < -51
        ? 0.65
        : 0.32
      : bank && abs(x) < 4.3 && z > 8
        ? 0.62
        : 0.09
  const street = home
    ? clamp((-x - 34) / 20)
    : city
      ? clamp((z + 86) / 44)
      : bank
        ? clamp(z / 9)
        : id === 'edge'
          ? 0.27
          : 0.06
  const river = bank ? clamp(1 - z / 12) : id === 'hamlet' ? near(6.8, -5.4, 17) * 0.55 : 0
  const hearth = room === 'chamber' ? [-22.69, -9.45] : bank && room ? [-12.1, 11.8] : null
  const fire = hearth
    ? 0.32 + 0.68 * near(...hearth, 6)
    : ['inn', 'bakehouse', 'farm'].includes(room)
      ? 0.78
      : 0
  const bell = home ? [-53.34, 0] : city ? [-2, -73.5] : [-14, 26]
  return {
    id,
    x,
    z,
    t,
    room,
    writing,
    ride,
    deck,
    arch,
    narrow,
    street,
    river,
    fields,
    fire,
    firePan: hearth ? pan(...hearth) : -0.25,
    bellPan: pan(...bell),
    bellNear: near(...bell, 40),
    rain: weather === 2,
    night: period === 2,
    period,
    surface: floorAt(district, room, x, z, deck),
    tune: room || home || period === 2 ? 'home' : city ? 'city' : bank ? 'river' : 'fields',
  }
}
