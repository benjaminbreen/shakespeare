// Keep attention on the rig. A glance may change how someone is drawn, never
// whom they can see for the purposes of a quest, or what goes into a save.
const { sin, cos, atan2, hypot, min, max, abs, exp } = Math
const arc = (a) => atan2(sin(a), cos(a))
const pulse = (t, mid, half) => {
  const u = (t - mid) / half
  return abs(u) < 1 ? (1 - u * u) ** 2 : 0
}

export function notice(actor, other, angle, dx, dz, rise, dt, speaking = false) {
  const a = (actor.attention ??= { age: 0, weight: 0, close: 0, yaw: 0, pitch: 0, nod: 0, brow: 0, tilt: 0 })
  const d = hypot(dx, dz)
  const yaw = arc(atan2(dx, dz) - angle)
  const see = other?.eyeHeight && d > 0.04 && abs(yaw) < 1.68
  a.engaged = !!see
  if (a.other !== other) {
    a.other = other
    a.age = 0
    a.reply = 10
  }
  a.age += dt
  a.weight += ((see ? 1 : 0) - a.weight) * (1 - exp(-dt * (see ? 18 : 6)))
  a.close += ((see ? min(1, max(0, (1.75 - d) * 1.7)) : 0) - a.close) * (1 - exp(-dt * 6))
  if (!see) {
    if (!other && a.weight + a.close < 0.002) actor.attention = null
    return a
  }
  const id = actor.profile.personalSeed ?? actor.profile.slot ?? 0
  const own = sin(id * 2.39)
  // Return a greeting once, with a smaller dip as the other person
  // starts a line. Stagger these beats between the two participants.
  if (other.say && other.say !== a.line) a.reply = 0
  a.line = other.say
  a.reply += dt
  const t = a.age - 0.12 * own
  const hello = pulse(t, 0.55, 0.23) - 0.27 * pulse(t, 0.83, 0.21)
  const reply = a.age > 0.95 ? pulse(a.reply, 0.74 + 0.17 * own, 0.24) : 0
  a.nod = (speaking ? 0.034 : 0.092) * (hello + 0.73 * reply)
  a.brow = 0.64 * pulse(t, 0.31, 0.26) + 0.31 * reply
  a.tilt = own * (0.052 * pulse(t, 0.86, 0.78) + 0.026 * sin(t * 1.72))
  a.yaw = min(1.24, max(-1.24, yaw))
  // The eyes sit forward of the root on both sides of the gap.
  a.pitch = atan2(rise + other.eyeHeight - actor.eyeHeight, max(0.4, d - 0.22))
  return a
}

// Turn the shoulders after the head, leaving a little of the final turn
// to the neck. Keep the original heading for a passer already in front.
export function faceVisitor(m, guest, heading, dt, speaking) {
  const v = m.root.position
  let to = heading
  if (guest || m.attention) {
    const p = guest?.root.position || v
    const a = notice(m, guest, m.root.rotation.y, p.x - v.x, p.z - v.z, p.y - v.y, dt, speaking)
    if (guest) {
      const target = atan2(p.x - v.x, p.z - v.z)
      const turn = arc(target - heading)
      to = target - min(0.31, max(-0.31, turn * (speaking ? 0.23 : 0.63)))
      if (a.age < 0.13) return
    }
  }
  const yaw = m.root.rotation.y
  const step = arc(to - yaw) * (1 - exp(-dt * (speaking ? 6.2 : 4.4)))
  m.root.rotation.y += min(3.7 * dt, max(-3.7 * dt, step))
}
