// Town pigeons, built like the other birds (plumage.js). Each has two pairs
// of wings on their own bones: folded ones for the ground and open ones for
// the air, and only one pair is shown. The flock's movements are in
// src/cheap/market.js, which calls the pose returned here; pose.body is the
// model itself.
import { Skin, sweep, hug, patch, feather, bead, mix, chance, smooth, lerp } from './plumage.js'
import { bone, mount, leg } from './poultry.js'
import { pigeonNear } from './fowl.js'

const { sin, cos, PI, max, abs, floor, round } = Math
const tau = PI * 2
const sides = [-1, 1]
const unit = (x) => max(0, Math.min(1, x))
const ease = (x) => unit(x) ** 2 * (3 - 2 * unit(x))

// Rock-dove grey with two dark bars, and the mixed colours of birds that
// have long lived about people.
const coats = [
  { body: 0x7f8b95, wing: 0x9aa3a8, dark: 0x23262c, head: 0x4a5661 },
  { body: 0x7a858e, wing: 0x8c959b, dark: 0x23262c, head: 0x454f5a },
  { body: 0x565c66, wing: 0x656b74, dark: 0x1e2026, head: 0x363b44, chequer: true },
  { body: 0x85695c, wing: 0xa08a7c, dark: 0x4e352b, head: 0x6b4c42 },
  { body: 0xc4bdb0, wing: 0xcfc8bb, dark: 0x8a8274, head: 0xb7afa2 },
]
const line = [
  [0.098, -0.108, 0.005, 0.005, 0.006],
  [0.1, -0.092, 0.024, 0.017, 0.02],
  [0.104, -0.056, 0.043, 0.031, 0.04],
  [0.112, -0.012, 0.053, 0.041, 0.052],
  [0.123, 0.028, 0.053, 0.043, 0.055],
  [0.142, 0.058, 0.044, 0.04, 0.047],
  [0.166, 0.074, 0.032, 0.032, 0.034],
  [0.188, 0.079, 0.0235, 0.024, 0.024],
  [0.205, 0.083, 0.0195, 0.02, 0.0195],
  [0.218, 0.092, 0.0185, 0.018, 0.0185],
  [0.2205, 0.104, 0.016, 0.0155, 0.016],
  [0.2175, 0.115, 0.0095, 0.0085, 0.0095],
  [0.2145, 0.122, 0.0046, 0.0042, 0.0046],
  [0.2105, 0.132, 0.0028, 0.0026, 0.0028],
  [0.2065, 0.1365, 0.0006, 0.0006, 0.0006],
]
// part 1 and 2 are the folded wings, 3 and 4 the open arms, 5 and 6 the
// hands beyond the wrist, 7 the tail.
function body(c, seed) {
  const k = new Skin()
  sweep(k, line, {
    around: 11,
    fine: (i) => (i > 1 && i < 11 && i % 2 ? 2 : 1),
    feathers: 18,
    paint: (u, up, side) => {
      const cell = floor(u * 4) * 13 + floor(side * 4) * 3 + floor(up * 4)
      if (u > 11.6) return { color: 0x35302f, nap: 'horn' }
      // The neck shines green above and purple below, by where it faces.
      const shine = smooth(4.6, 5.6, u) * smooth(8.6, 7.6, u)
      const gleam = mix(0x3d6a5a, 0x6a4a68, smooth(0.3, -0.5, up + 0.35 * sin(u * 5)))
      const base = u > 7.8 ? c.head : mix(c.body, c.head, smooth(4, 6, u) * 0.8)
      const rump = smooth(2.3, 1.6, u) * smooth(-0.2, 0.4, up)
      return { color: mix(mix(mix(base, c.dark, 0.12 * chance(cell + seed)), gleam, shine * 0.55), 0xd6d4cc, rump * 0.8), nap: 'down' }
    },
  })
  bead(k, [0, 0.2208, 0.1175], [0.0052, 0.0032, 0.0045], 0xd8cfc2, 'bare', { n: 5, s: 11 })
  for (const s of sides) {
    bead(k, [s * 0.0148, 0.2225, 0.1055], [0.0028, 0.0042, 0.0042], 0xc4662a, 'eye', { n: 6, s: 11 })
    bead(k, [s * 0.0166, 0.2225, 0.1058], [0.0014, 0.0021, 0.0021], 0x0d0907, 'eye', { n: 5, s: 11 })
  }
  for (const side of sides) {
    // Folded.
    const shut = side > 0 ? 1 : 2
    const where = (p, q) => hug(line, lerp(5.1, 1.3, p), lerp(0.28 - 0.16 * p, lerp(1.62, 1.2, p), q), -0.006 + smooth(0, 0.2, p) * (0.008 + 0.009 * sin(PI * q)))
    const bars = (p, q) => {
      const slant = p - 0.12 * (1 - q)
      const bar = max(smooth(0.05, 0.02, abs(slant - 0.56)), smooth(0.06, 0.025, abs(slant - 0.79))) * smooth(0.12, 0.3, q)
      const check = c.chequer && chance(floor(p * 14) * 7 + floor(q * 8)) > 0.5 ? 0.75 * smooth(0.15, 0.3, p) : 0
      return { color: mix(c.wing, c.dark, max(bar, check)), nap: 'down' }
    }
    patch(k, where, { rows: 12, cols: 4, feather: 0.014, side, part: shut, s: 3, paint: bars })
    // The dark wing tips crossed over the rump.
    for (let i = 0; i < 3; i++) feather(k, { root: [0.03 - 0.004 * i, 0.116 + 0.005 * i, -0.062], tip: [0.012 + 0.004 * i, 0.112 + 0.005 * i, -0.172 + 0.016 * i], up: [0.6, 0.8, 0], width: 0.017, sag: 0.02, color: c.wing, end: c.dark, side, part: shut, s: 3, long: 2 })
    // Open: the arm, with its long inner feathers.
    const arm = side > 0 ? 3 : 4, hand = side > 0 ? 5 : 6
    patch(k, (p, q) => [lerp(0.032, 0.148, q), 0.148 + 0.006 * sin(PI * p), lerp(0.045 + 0.012 * q, -0.022, p)], { rows: 3, cols: 4, feather: 0.014, side, part: arm, s: 3, paint: (p, q) => ({ color: mix(c.wing, c.dark, c.chequer ? 0.35 * chance(floor(p * 5) + floor(q * 7) * 3) : 0), nap: 'down' }) })
    for (let i = 0; i < 6; i++) {
      const x = lerp(0.044, 0.146, i / 5)
      feather(k, { root: [x, 0.147, 0.002], tip: [x + 0.012, 0.142, -0.078 + 0.004 * i], width: 0.038, blunt: 0.36, camber: 0.12, color: i % 2 ? c.wing : mix(c.wing, c.dark, 0.1), end: c.dark, side, part: arm, s: 3, long: 3 })
    }
    // The hand, a fan of dark-ended flight feathers.
    for (let i = 0; i < 8; i++) {
      const f = i / 7, a = lerp(-0.32, 1.45, f), L = lerp(0.168, 0.1, smooth(0.1, 1, f))
      const r = [0.148 + 0.018 * (1 - f), 0.149, 0.044 - 0.036 * f]
      feather(k, { root: r, tip: [r[0] + cos(a) * L, 0.143, r[2] - sin(a) * L], width: 0.041, blunt: 0.36, camber: 0.12, color: mix(c.wing, c.dark, 0.15), end: c.dark, side, part: hand, s: 3, long: 3 })
    }
  }
  for (let i = 0; i < 7; i++) {
    const f = (i / 6) * 2 - 1
    feather(k, { root: [f * 0.012, 0.106 - 0.002 * abs(f), -0.09], tip: [f * 0.03, 0.098, -0.2 + 0.01 * f * f], width: 0.025, sag: 0.02, color: c.body, end: c.dark, part: 7, s: 1, long: 3 })
  }
  return k
}

const made = new Map()
export function pigeon(rig, r) {
  const tone = r(), which = tone > 0.93 ? 4 : tone > 0.78 ? 3 : tone > 0.5 ? 2 : tone > 0.25 ? 1 : 0
  if (!made.has(which)) made.set(which, body(coats[which], which * 9))
  const k = made.get(which)
  const base = rig.joint(rig.top)
  const at = [0, 0.119, 0], nape = [0, 0.148, 0.062], poll = [0, 0.204, 0.083]
  const trunk = bone(rig, base, ...at)
  const neck = bone(rig, trunk, ...nape, at)
  const head = bone(rig, neck, ...poll, nape)
  const shoulder = (s) => [s * 0.034, 0.148, 0.03], wrist = (s) => [s * 0.15, 0.149, 0.04]
  const parts = [null]
  const folded = [1, -1].map((s) => (parts[s > 0 ? 1 : 2] = bone(rig, trunk, ...shoulder(s), at)))
  const arms = [1, -1].map((s) => (parts[s > 0 ? 3 : 4] = bone(rig, trunk, ...shoulder(s), at)))
  const hands = [1, -1].map((s, i) => (parts[s > 0 ? 5 : 6] = bone(rig, arms[i], ...wrist(s), shoulder(s))))
  const tail = (parts[7] = bone(rig, trunk, 0, 0.104, -0.09, at))
  mount(rig, k, { body: trunk }, [[neck, 5.3, 1], [head, 8, 0.7]], parts.slice(1))
  const legs = sides.map((s) => {
    const hip = bone(rig, base, s * 0.018, 0.07, -0.002)
    leg(rig, hip, s, { x: 0.018, y: 0.07, z: -0.002, r: 0.0037, color: 0xa3504a, toe: 0.026 })
    return hip
  })
  const freq = 5.25 + r() * 0.93, phase = r() * tau
  const size = 0.97 + r() * 0.16
  base.scale.setScalar(size)
  // o: { x, y, z, a, speed, step, flight }; u: how far through its flight.
  function pose(o, t, u) {
    const air = o.flight !== null
    const lift = air ? ease(u * 13) * ease((1 - u) * 9) : 0
    const open = air ? ease(u * 27) * ease((1 - u) * 22) : 0
    const amble = air ? 0 : unit(max(o.speed, o.spin || 0) * 7)
    const peck = air ? 0 : o.cue?.peck ? max(0, sin(t * 5 + phase)) ** 3 * ease(3 * sin(0.9 * t + phase) + 1.6) * (1 - amble) : max(0, sin(t * 3.6 + phase)) ** 5 * ease(2.18 * sin(1.31 * t + phase)) * (1 - amble)
    const walk = tau * o.step
    base.position.set(o.x, o.y, o.z)
    base.rotation.set(0, o.a, air ? lift * sin(t * 3.9 + phase) * 0.22 : 0, 'YXZ')
    const beat = sin(tau * freq * t + phase)
    trunk.position.y = 0.119 + 0.004 * (1 - abs(cos(walk))) * amble - peck * 0.01 + lift * 0.012 * beat
    // Head up to climb, level, then thrown back to land.
    trunk.rotation.x = 0.42 * peck + lift * (0.12 - 0.44 * cos(PI * u) - 0.6 * ease(12 * (u - 0.85)))
    // The head is held still while the body walks up to it, twice a stride.
    const nod = sin(walk * 2) * amble
    neck.rotation.x = 1.05 * peck + 0.3 * nod + 0.75 * lift
    head.rotation.x = 0.5 * peck - 0.3 * nod - 0.35 * lift
    const turn = round(sin(t * 1.36 + phase) * 1.7) * 0.42
    o.look = (o.look || 0) + ((1 - lift) * (1 - peck) * (1 - amble) * turn - (o.look || 0)) * 0.2
    head.rotation.y = o.look
    const glide = ease(4.3 * (u - 0.25)) * ease(6 * (0.68 - u))
    const flap = beat * (1 - 0.7 * glide), late = sin(tau * freq * t + phase - 0.9) * (1 - 0.7 * glide)
    for (let j = 0; j < 2; j++) {
      const s = j ? -1 : 1
      folded[j].scale.setScalar(open > 0.4 ? 1e-4 : 1)
      arms[j].scale.setScalar(open > 0.4 ? 1 : 1e-4)
      arms[j].rotation.set(0, s * 0.9 * (1 - open), s * (0.18 + 0.75 * flap) * open, 'ZYX')
      hands[j].rotation.set(0, s * 1.2 * (1 - open), s * (0.12 + 0.5 * late) * open, 'ZYX')
    }
    tail.scale.x = 1 + lift * (0.5 + 1.3 * ease(6 * (u - 0.7)) + 0.8 * ease(1 - 5 * u))
    tail.rotation.x = lift * (0.1 + 0.5 * ease(6 * (u - 0.78)))
    for (const [j, l] of legs.entries()) {
      const s = sides[j]
      l.rotation.x = lift * 1.3 - 0.55 * amble * s * sin(walk)
      l.position.y = 0.07 + 0.012 * amble * max(0, s * cos(walk))
    }
  }
  // The model, for a close look, and the steps that make it with more care.
  pose.body = {
    kind: 'pigeon', root: base, size,
    named: { body: trunk, neck, head, tail, wingL: folded[0], wingR: folded[1], legR: legs[0], legL: legs[1] },
    again: (rig) => pigeonNear(rig, { line, coat: coats[which], size, seed: which * 9 }),
  }
  return pose
}
