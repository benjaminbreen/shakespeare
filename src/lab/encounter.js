// One coordinate frame for both sides of a meeting. Distances are metres,
// and time advances in fixed steps even if the view runs at quarter speed.
const { sin, cos, hypot, min, max, abs, exp, atan2, PI } = Math
export const DT = 1 / 60
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
export const delta = (a, b) => atan2(sin(a - b), cos(a - b))
export const ease = (a, b, rate, h = DT) => a + (b - a) * (1 - exp(-h * rate))
export const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const bookish = (d) => ['Agnes', 'Kit', 'James'].includes(d.name)
export const gestures = {
  startle: ['A startled hop', 'Throws both hands wide and scrambles for footing.'],
  protest: ['The rebuke', 'Draws back, then lifts a hand in protest.'],
  brace: ['A planted shoulder', 'Bends at the knees and leans into the blow.'],
  turn: ['A quick sidestep', 'Turns one shoulder away and peers back.'],
  books: ['Precious cargo', 'Hugs the books close and checks the binding.'],
  cap: ['Mind the cap', 'Reaches for the brim, then glances back.'],
  recoil: ['The double take', 'Flinches away, looks back and straightens up.'],
  brush: ['A passing glance', 'Yields a shoulder and looks over it.'],
  guard: ['A raised guard', 'Tucks the chin and lifts a forearm.'],
  check: ['Caught short', 'Checks the stride and pulls back.'],
}
export function figure(d, index, x, z, angle, route) {
  const height = d.height / 177.5
  const carry = index > 0 && bookish(d)
  const firm = ['John', 'Hal', 'Simon', 'Rob'].includes(d.name)
  const mass =
    clamp(height ** 2 * (1 + 0.35 * d.weight + 0.13 * d.shoulders), 0.55, 1.55) * (firm ? 1.28 : 1) +
    (carry ? 0.09 : 0)
  const r =
    height * clamp(0.29 + 0.046 * d.shoulders + 0.031 * d.weight + 0.023 * d.hips, 0.233, 0.38) +
    (carry ? 0.045 : 0)
  return {
    d,
    index,
    x,
    z,
    angle,
    ax: x,
    az: z,
    yaw: angle,
    route,
    r,
    mass,
    carry,
    firm,
    prep: 0,
    lead: 1,
    clock: 0,
    vx: 0,
    vz: 0,
    speed: 0,
    run: 0,
    hit: 0,
    react: null,
    look: 0,
    turn: 0,
    lean: 0,
    brake: 0,
    serial: 0,
    glance: 0,
    step: null,
  }
}
const path = (x, z, rate, phase = 0) => ({ x, z, rate, phase })
export function meeting(cast, who, other, mode = 'walk', side = 0, fast = true) {
  const p = cast[who],
    q = cast[other]
  const order = [
    q,
    ...[
      'Tom',
      'John',
      'Joan',
      'Agnes',
      'Alice',
      'Simon',
      'Ned',
      'Hugh',
      'Hal',
      'Rob',
      'Kit',
      'Bess',
      'Anne',
      'James',
      'Will',
    ]
      .map((n) => cast.find((d) => d.name === n))
      .filter((d) => d !== p && d !== q),
  ]
  const busy = mode === 'walk'
  const def = [
    [-0.14, 5.25, 0.12, path(0.11, 1.5, 0.59, 0)],
    [0.3, 1.48, -0.18],
    [-0.15, -2.7, 0.28, path(0.23, 1.6, 0.53, 0.35)],
    [0.07, -7.2, 0.04, path(0.16, 2.6, 0.45, -0.3)],
    [-1.64, 3.6, 0.75, path(0.12, 3.25, 0.34, 0.2)],
    [1.78, 0.45, -1.03, path(0.3, 5.2, 0.22, 1.72)],
    [-2.14, -6, 0.91],
    [1.58, -7.9, -0.53, path(0.34, 3, 0.31, 0.45)],
  ]
  // The first four people can be encountered by walking straight down
  // the street. The other lanes keep moving after the player has passed.
  const people = [figure(p, 0, 0, busy ? 8.15 : mode === 'turn' ? 5.7 : 3.25, PI)]
  if (busy) for (let i = 0; i < def.length; i++) people.push(figure(order[i], i + 1, ...def[i]))
  else if (mode === 'bump') people.push(figure(q, 1, side * 0.315, 0, 0))
  return {
    people,
    mode,
    fast,
    side,
    clock: 0,
    elapsed: 0,
    auto: !busy,
    impactAt: -1,
    locks: new Set(),
    kick: 0,
    hits: 0,
  }
}
function walls(s, blocks, limits, beyond, movers, impacts) {
  const x = s.x, z = s.z
  const r = s.r
  if (s.motion?.climb?.storey) return
  if (s.storey) {
    const { open } = s.storey
    if (open(x, z, r)) return
    if (open(s.oldX, z, r)) s.x = s.oldX
    else if (open(x, s.oldZ, r)) s.z = s.oldZ
    else { s.x = s.oldX; s.z = s.oldZ }
    if (s.x !== x) s.vx = 0
    if (s.z !== z) s.vz = 0
    return
  }
  const width = limits?.x ?? 3.62,
    depth = limits?.z ?? 13
  const x0 = (limits?.minX ?? -width) + r,
    x1 = (limits?.maxX ?? width) - r,
    z0 = (limits?.minZ ?? -depth) + r,
    z1 = (limits?.maxZ ?? depth) - r
  const inside = (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1
  // Will alone may walk on where the place opens beyond the rectangle.
  // Stepping off that ground, he goes back along the axis that left it.
  const open = !s.index && beyond
  if (s.zone) {
    // A person of another zone keeps to that zone's streets alone. Stepping
    // off them, they step back along the axis that took them off.
    const ok = s.zone.open
    if (!ok(s.x, s.z, r) && ok(s.oldX, s.oldZ, r)) {
      if (ok(s.oldX, s.z, r)) s.x = s.oldX
      else if (ok(s.x, s.oldZ, r)) s.z = s.oldZ
      else {
        s.x = s.oldX
        s.z = s.oldZ
      }
    }
  } else if (open && !inside(s.x, s.z) && !open(s.x, s.z) && open(s.oldX, s.oldZ) && !inside(s.oldX, s.oldZ)) {
    if (open(s.oldX, s.z)) s.x = s.oldX
    else if (open(s.x, s.oldZ)) s.z = s.oldZ
    else {
      s.x = s.oldX
      s.z = s.oldZ
    }
  } else if (!(open && open(s.x, s.z))) {
    s.x = clamp(s.x, x0, x1)
    s.z = clamp(s.z, z0, z1)
  }
  // A swimmer obeys the river boundary above, clear of traffic and shops
  // on the deck. The stair and quay lips are resolved after this pass.
  if (s.motion?.swim && !s.motion.swim.exit) return
  for (const b of blocks.nearby ? blocks.nearby(s) : blocks) {
    if (!s.index && b.top && (s.motion?.climb || s.motion?.grip || (s.y || 0) + 0.008 >= b.top)) continue
    const dx = s.x - clamp(s.x, b.x, b.X),
      dz = s.z - clamp(s.z, b.z, b.Z)
    if (abs(dx) > r || abs(dz) > r) continue
    const d = hypot(dx, dz)
    if (d < r && d > 0) {
      s.x += dx * (r / d - 1)
      s.z += dz * (r / d - 1)
    }
  }
  if (impacts && (x !== s.x || z !== s.z)) impacts.stop(s.x - x, s.z - z, 'wall')
  if (movers) for (const m of movers) {
    const beforeX = s.x, beforeZ = s.z
    clear(s, m)
    if (impacts && (beforeX !== s.x || beforeZ !== s.z))
      impacts.stop(s.x - beforeX, s.z - beforeZ, 'cart')
  }
}
// Things that move but are not people: a horse, a cart, a pen of pigs. Each
// is an oriented box { x, z, a, w, l } facing (sin a, cos a), with w its half
// width and l its half length. A person other than Will keeps `room` farther
// off. A body that strays inside is put back on the nearest side, and one
// pressed square against an end slips a little to the side it already leans
// to, so two waiting parties cannot hold each other for ever.
function clear(s, m) {
  if (s.away || (!s.index && (s.y || 0) > (m.top ?? 1.4))) return
  const dx = s.x - m.x,
    dz = s.z - m.z
  const r = s.r + (s.index ? m.room || 0 : 0)
  // Nearly everything is too far off to matter whichever way it is turned.
  const most = m.w + m.l + 2 * r
  if (abs(dx) > most || abs(dz) > most) return
  const c = cos(m.a),
    n = sin(m.a)
  const u = dx * c - dz * n,
    v = dx * n + dz * c
  if (abs(u) >= m.w + r || abs(v) >= m.l + r) return
  const cu = clamp(u, -m.w, m.w),
    cv = clamp(v, -m.l, m.l)
  let eu = u - cu,
    ev = v - cv
  const d = hypot(eu, ev)
  let U = u,
    V = v
  if (d > 1e-6) {
    if (d >= r) return
    U = cu + (eu * r) / d
    V = cv + (ev * r) / d
  } else if (m.w - abs(u) < m.l - abs(v)) U = (u < 0 ? -1 : 1) * (m.w + r)
  else V = (v < 0 ? -1 : 1) * (m.l + r)
  if (s.index && abs(V) > m.l && abs(U) < m.w) U += (u < 0 ? -1 : 1) * 0.012
  s.x = m.x + U * c + V * n
  s.z = m.z - U * n + V * c
}
// A mover seen by the steering as a row of round neighbours along its length,
// so people walk round a cart instead of into it.
function discs(m) {
  const k = max(1, Math.ceil(m.l / max(0.2, m.w))),
    out = []
  const r = m.w + (m.room || 0)
  for (let i = 0; i < k; i++) {
    const f = k === 1 ? 0 : -m.l + m.w + ((2 * (m.l - m.w)) * i) / (k - 1)
    out.push({ x: m.x + f * sin(m.a), z: m.z + f * cos(m.a), r, index: -1, speed: m.speed || 0, vx: 0, vz: 0, away: false })
  }
  return out
}
function selectAction(a, force, slant, speed) {
  if (!a.index) return 'check'
  if (a.carry) return 'books'
  if (force < 0.29) return 'brush'
  const i = a.serial % 3
  if (i === 1) return a.d.hat !== 'none' && a.d.hat !== 'coif' ? 'cap' : a.firm ? 'protest' : 'turn'
  if (i === 2) return speed > 0.6 ? 'startle' : a.firm ? 'brace' : 'guard'
  if (abs(slant) > 0.55) return 'turn'
  if (a.firm && a.mass > 0.91) return 'brace'
  if (a.d.name === 'Joan' || a.d.name === 'Bess') return 'protest'
  if (a.d.name === 'Tom' || a.d.name === 'Hugh' || a.mass < 0.78) return 'startle'
  if (['felt', 'flat', 'bonnet', 'copotain', 'broad', 'square'].includes(a.d.hat)) return 'cap'
  return a.d.age >= 50 ? 'guard' : 'recoil'
}
function react(a, b, nx, nz, force, slant) {
  const ang = atan2(nx, nz)
  const side = Math.sign(sin(ang - a.angle)) || Math.sign(slant) || ((a.d.slot + a.serial) % 2 ? 1 : -1)
  const kind = selectAction(a, force, slant, a.speed)
  const speed = clamp(
    1.16 - 0.0044 * (a.d.age - 20) - 0.12 * a.d.stoop + 0.035 * cos(a.d.slot * 2 + a.serial),
    0.78,
    1.25,
  )
  const r = {
    kind,
    force,
    nx,
    nz,
    side,
    rate: speed,
    time: a.clock,
    target: b.index,
    look: atan2(-nx, -nz),
    style: sin(a.d.slot * 2.15 + a.serial * 31),
  }
  a.serial++
  a.react = r
  return r
}
function bump(sim, a, b, dt, emit, pass) {
  if (a.away || b.away || a.storey || b.storey || (!a.index && (a.motion?.climb || a.motion?.grip || a.motion?.swim || a.y > 1.18))) return
  const dx = b.x - a.x,
    dz = b.z - a.z
  const gap = hypot(dx, dz),
    minD = a.r + b.r
  const key = a.index * 65536 + b.index
  if (gap > minD + 0.19) sim.locks.delete(key)
  if (gap >= minD) return
  const nx = gap > 0.0001 ? dx / gap : 1,
    nz = gap > 0.0001 ? dz / gap : 0
  const approach = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz
  const speed = hypot(a.vx - b.vx, a.vz - b.vz)
  const glancing = ((a.vx - b.vx) * nz - (a.vz - b.vz) * nx) / max(0.01, speed)
  // A planted, facing pedestrian has time to brace. A passing leg offers
  // less resistance. An extra pass fixes squeezes near walls without a
  // second reaction to the same contact.
  const planted = b.feet?.legs.filter((l) => l.planted).length ?? (b.speed < 0.1 ? 2 : 1)
  const sees = cos(atan2(-nx, -nz) - b.angle)
  const resistance = b.mass * (1 + planted * 0.14 + (b.firm ? 0.49 : 0) + 0.1 * sees)
  const share = resistance / (resistance + a.mass)
  const overlap = minD - gap + 0.0001
  a.x -= nx * overlap * share
  a.z -= nz * overlap * share
  b.x += nx * overlap * (1 - share)
  b.z += nz * overlap * (1 - share)
  if (pass || approach < 0.08) return
  const fresh = !sim.locks.has(key) && approach > 0.32 && (!b.react || b.clock - b.react.time > 0.88)
  const impulse = approach * (fresh ? 1.23 : 1)
  a.vx -= nx * impulse * share
  a.vz -= nz * impulse * share
  b.vx += nx * impulse * (1 - share)
  b.vz += nz * impulse * (1 - share)
  if (!fresh) return
  sim.locks.add(key)
  if (a.index !== 0) return
  const force = clamp(approach * 0.228 + 0.069 * speed + 0.025, 0.14, 1.22)
  const r = react(b, a, nx, nz, clamp(force * 2 * (1 - share), 0.14, 1.19), glancing)
  const u = react(a, b, -nx, -nz, clamp(force * 1.86 * share, 0.12, 1.13), -glancing)
  // Unload the shoulders sideways to let both people through. The
  // direction follows the incoming line, or a free foot for square hits.
  const sign = abs(glancing) > 0.07 ? Math.sign(glancing) : Math.sign(cos(b.d.slot + 2 * b.serial))
  const flank = (0.84 + force * 0.55) * (1 - 0.54 * abs(glancing)) * sign
  const brace = r.kind === 'brace'
  b.vx -= nz * flank * (brace ? 0.21 : 0.78)
  b.vz += nx * flank * (brace ? 0.21 : 0.78)
  a.vx += nz * flank * (brace ? 1.12 : 0.55)
  a.vz -= nx * flank * (brace ? 1.12 : 0.55)
  if (brace) {
    a.vx -= nx * force * 0.67
    a.vz -= nz * force * 0.67
    b.vx *= 0.64
    b.vz *= 0.64
  }
  sim.hits++
  sim.impactAt = sim.clock
  sim.kick = 0.033 * u.force
  emit?.({ source: b.index, force: r.force, kind: r.kind, side: glancing, incoming: speed, at: sim.clock })
}
function traffic(s, sim) {
  const t = s.clock,
    r = s.react
  const age = r ? (t - r.time) * r.rate : 10
  const slow = 1 - smooth((age - 0.44) / 1.31)
  const old = s.angle
  let target = s.yaw,
    fx = s.ax,
    fz = s.az
  if (s.route) {
    const { x, z, rate, phase } = s.route
    const a = t * rate + phase
    fx += sin(a) * x
    fz += sin(a) * z
    target = atan2(x, z) + (cos(a) > 0 ? 0 : PI)
  }
  const p = sim.people[0],
    dx = p.x - s.x,
    dz = p.z - s.z
  const away = hypot(dx, dz),
    to = atan2(dx, dz)
  if (age < 1.45) target = to
  else if (away < 2.8 && cos(to - s.angle) > 0.03) target = to
  const dist = hypot(fx - s.x, fz - s.z)
  const pace = dist > 0.12 ? min(1.38, dist * 2.8) / dist : 0
  let vx = (fx - s.x) * pace,
    vz = (fz - s.z) * pace
  // Ease out of the pedestrian stream on a near miss. Hold a changed
  // position for a moment before picking up a route again.
  if (!s.route && dist < 0.18) vx = vz = 0
  if (away < 1.7 && away > 0.65 && s.route && abs(dx) > 0.43) vx -= 0.23 * Math.sign(dx)
  if (age < 0.44) {
    const f = r.kind === 'brace' ? 6.9 : r.kind === 'startle' ? 2.1 : 3.5
    const drag = exp(-DT * f)
    s.vx *= drag
    s.vz *= drag
  } else {
    const easeOut = 1 - slow
    if (age < 1.15) {
      vx = 0
      vz = 0
    }
    if (away < 1.2 && vx * dx + vz * dz > 0) vx = vz = 0
    s.vx = ease(s.vx, vx * easeOut, 8)
    s.vz = ease(s.vz, vz * easeOut, 8)
  }
  if (away < 3.6 && away > 0.1) s.look = ease(s.look, clamp(delta(to, s.angle), -0.88, 0.88), 5)
  else s.look = ease(s.look, 0, 4)
  if (age > 1.55 && hypot(s.vx, s.vz) > 0.35) target = atan2(s.vx, s.vz)
  s.angle += delta(target, old) * (1 - exp(-DT * (age < 0.24 ? 1.15 : 5.3)))
}
// One sweep supplies both steering and contact candidates. The overlap
// allowance covers one step of movement, even at a sprint.
function contacts(sim, p) {
  const order = sim.people.filter((s) => !s.away).sort((a, b) => a.z - b.z)
  // Props can reuse this order after the walkers move. The keys for
  // this tick are then in oldZ.
  sim.byZ = order
  const pairs = []
  for (const s of order) {
    s.neighbours = []
    s.distant = hypot(p.x - s.x, p.z - s.z) > 52
    // Walk round the load where it came to rest, even after Will moved it.
    if (s.index && sim.cargoAt) for (const b of sim.cargoAt(s.x, s.z))
      if (abs(s.x - b.x) < 1.6 && abs(s.z - b.z) < 1.6) s.neighbours.push(b)
  }
  for (const m of sim.movers || []) {
    const near = order.filter((s) => s.index && abs(s.x - m.x) < m.l + 2.5 && abs(s.z - m.z) < m.l + 2.5)
    if (!near.length) continue
    const round = discs(m)
    for (const s of near) s.neighbours.push(...round)
  }
  for (let i = 0; i < order.length; i++)
    for (let j = i + 1; j < order.length; j++) {
      let a = order[i],
        b = order[j]
      if (b.z - a.z > 1.95) break
      if (abs(b.x - a.x) > 1.95 || a.motion?.swim || b.motion?.swim) continue
      a.neighbours.push(b)
      b.neighbours.push(a)
      if (a.index > b.index) [a, b] = [b, a]
      pairs.push([a, b])
    }
  return pairs
}
export function tick(sim, input, blocks, emit) {
  const p = sim.people[0]
  const pairs = sim.steer ? contacts(sim, p) : null
  sim.clock += DT
  sim.elapsed += DT
  if (input.x || input.z) sim.auto = false
  let ix = input.x,
    iz = input.z
  if (sim.auto) {
    if (sim.mode === 'bump') {
      iz = sim.impactAt < 0 && sim.elapsed < 3 ? -(sim.fast ? 4.28 : 2.14) : 0
      if (sim.impactAt > 0 && sim.clock - sim.impactAt > 1.96) sim.auto = false
    } else {
      const t = sim.elapsed
      iz = t < 0.2 ? 0 : t < 2.1 ? -4.28 : t < 2.56 ? 0 : t < 4.22 ? 3.7 : 0
      if (t > 5) sim.auto = false
    }
  }
  for (const s of sim.people) {
    if (s.away) continue
    s.clock = sim.clock
    s.oldX = s.x
    s.oldZ = s.z
    s.oldA = s.angle
    const age = s.react ? (s.clock - s.react.time) * s.react.rate : 10
    if (!s.index && input.drive) input.drive(ix, iz, age, DT)
    else if (!s.index) {
      const response = age < 0.155 ? 3.7 : age < 0.39 ? 6.6 : 13.7
      const control = smooth((age - 0.082) / 0.345)
      s.vx = ease(s.vx, ix * control, response)
      s.vz = ease(s.vz, iz * control, response)
      if (ix || iz) s.angle += clamp(delta(atan2(ix, iz), s.angle), -DT * 9.5, DT * 9.5)
      else if (sim.mode === 'turn' && sim.auto && sim.elapsed > 2.14 && sim.elapsed < 2.56)
        s.angle += clamp(delta(2 * PI, s.angle), -DT * 9.5, DT * 9.5)
    } else if (sim.steer) sim.steer(s, age)
    else traffic(s, sim)
    // Wind up only if this person can see a collision coming. Estimate
    // time to contact from relative velocity, not distance alone.
    let alert = 0
    if (s.index && age > 1.6 && !p.motion?.swim) {
      const dx = p.x - s.x,
        dz = p.z - s.z,
        d = max(0.01, hypot(dx, dz))
      const closing = (dx * (s.vx - p.vx) + dz * (s.vz - p.vz)) / d
      const facing = (dx * sin(s.angle) + dz * cos(s.angle)) / d
      if (closing > 0.6 && facing > 0.3) {
        const eta = (d - s.r - p.r) / closing
        alert = (1 - smooth((eta - 0.025) / 0.32)) * facing
        s.lead = abs(dx) > 0.038 ? Math.sign(dx * cos(s.angle) - dz * sin(s.angle)) : s.d.slot % 2 ? 1 : -1
      }
    }
    s.prep = ease(s.prep, alert, alert > 0 ? 13 : 22)
    s.x += s.vx * DT
    s.z += s.vz * DT
    walls(s, blocks, sim.limits, sim.beyond, sim.movers, !s.index && input.impacts)
  }
  for (let pass = 0; pass < 3; pass++) {
    if (pairs) {
      for (const [a, b] of pairs) if (!pass || !a.distant || !b.distant) bump(sim, a, b, DT, emit, pass)
    } else
      for (let i = 0; i < sim.people.length; i++)
        for (let j = i + 1; j < sim.people.length; j++)
          bump(sim, sim.people[i], sim.people[j], DT, emit, pass)
    // Resolve loose goods before the final wall pass and before measuring
    // travel. A foot must not plant at a position the body never reached.
    if (pass === 2) input.impacts?.step()
    for (const s of sim.people) if (!s.away && (!pass || !s.distant)) walls(s, blocks, sim.limits, sim.beyond, sim.movers)
  }
  if (!p.away) input.footing?.(input.time)
  for (const s of sim.people) {
    if (s.away) continue
    // Keep the impulse in the integrator. Use measured travel for the
    // animation, so the feet stop when a wall stops the body.
    s.dx = (s.x - s.oldX) / DT
    s.dz = (s.z - s.oldZ) / DT
    const speed = hypot(s.dx, s.dz)
    const before = s.speed
    s.speed = speed
    s.run = ease(s.run, clamp((speed - 1.85) / 2.18), 12)
    s.brake = clamp(max(s.brake * exp(-8 * DT), (before - speed) * 1.21))
    s.turn = ease(s.turn, clamp(((s.angle - s.oldA) / DT) * 0.105, -1, 1), 11)
    s.lean = ease(s.lean, clamp((speed - before) * 1.45, -1, 1), 10)
    if (s.react && s.clock - s.react.time > 2.8) s.react = null
  }
  sim.kick *= exp(-DT * 12)
}
