import { faces, onDeck } from './route.js'
import { clamp, delta, smooth } from '../lab/encounter.js'

const { abs, atan2, cos, exp, hypot, max, min, sin } = Math
const mix = (a, b, q) => a + (b - a) * q
const ramp = (v, a, b) => smooth((v - a) / (b - a))
const point = (f, along, depth = 0) => ({
  x: f.x + along * f.nz + depth * f.nx,
  z: f.z - along * f.nx + depth * f.nz,
})
const offset = (s, f) => (s.x - f.x) * f.nz - (s.z - f.z) * f.nx
const gap = (s, f) => (f.x - s.x) * f.nx + (f.z - s.z) * f.nz
const rail = (f, along) => f.name === 'scaffold' && f.nz === -1 && abs(along) < 0.63
const quarter = Math.PI / 2

// Walk the waist along the old face, in a quarter circle around the post
// and down the new face. The shoulders begin to turn before the waist.
function around({ edge, vertex, dir, inset }, q) {
  const u = q + q * (1 - q) * (0.97 * q - 0.28)
  const a = u * (2 * inset + 0.32 * quarter) - inset
  const bend = clamp(a / 0.32, 0, quarter)
  const across = dir * (0.32 * sin(bend) + min(a, 0))
  const depth = -0.32 * cos(bend) + max(a - 0.32 * quarter, 0)
  return {
    x: vertex.x + across * edge.nz + depth * edge.nx,
    z: vertex.z - across * edge.nx + depth * edge.nz,
    turn: quarter * ramp(u, 0.12, 0.88),
  }
}

// A press commits to the lip the player can see marked. Choose a face,
// not a platform centre, so that a diagonal approach can catch a corner.
// Only marginal reaches roll for a slip. A run-up buys horizontal range.
export function traverse(s, sound) {
  let edges = [],
    decks = [],
    rope,
    clear,
    random,
    reach,
    course
  let inputX = 0,
    inputZ = 0
  function setCourse(options = {}) {
    course = options
    decks = options.decks || []
    edges = decks.flatMap((b, board) =>
      b.top >= 1 || options.vault ? faces([b])
        .filter((f) => !b.overhead || (f.nx === b.nx && f.nz === b.nz))
        .map((f) => ({ ...f, board, address: b.address })) : [],
    )
    rope = options.rope
    clear = options.clear || (() => true)
    random = options.random || Math.random
    reach = 1.94 * (options.scale || 1)
    inputX = inputZ = 0
  }
  setCourse()

  function open(a, b) {
    const n = Math.ceil(hypot(a.x - b.x, a.z - b.z) / 0.19)
    for (let i = 1; i <= n; i++) {
      const x = mix(a.x, b.x, i / n),
        z = mix(a.z, b.z, i / n)
      if (!clear(x, z) || decks.some((d) => !d.overhead && d.top > s.y + 0.05 && onDeck(d, x, z, 0.14))) return false
    }
    return true
  }
  function target() {
    const m = s.motion
    if (!edges.length || m.grip || m.climb || m.squat || (m.air && !m.grace) || s.handsBusy || s.diving)
      return
    const speed = hypot(inputX, inputZ)
    const a = speed > 0.1 ? atan2(inputX, inputZ) : s.angle
    const dx = sin(a),
      dz = cos(a)
    const run = ramp(min(s.speed, s.vx * dx + s.vz * dz), 1.8, 4.65)
    const base = decks.find((d) => onDeck(d, s.x, s.z, 0.15) && abs(s.y - d.top) < 0.15)
    let best
    // A suspended bar lies between two decks. Approach from either one.
    if (rope && base && s.y >= 2.5) {
      const x = rope.x - s.x,
        z = rope.z - s.z,
        d = hypot(x, z)
      const dot = (x * dx + z * dz) / d
      if (d < 5.18 && dot > 0.78 && abs(x) < 2.25 && open(s, rope)) {
        const odds = clamp(1 - max(0, d - 4.2 - run * 0.85) * 0.42 - max(0, 0.9 - dot))
        best = {
          rope: true,
          nx: 0,
          nz: Math.sign(z),
          x: rope.x,
          z: rope.z,
          top: rope.y - rope.length,
          name: 'rope',
          odds,
          score: d + (1 - dot) * 4,
        }
      }
    }
    for (const f of edges) {
      const rise = f.top - s.y,
        distance = gap(s, f)
      if (distance < 0.12 || distance > 4.32 || rise > 2.76 || rise < -1.62 || base?.name === f.name) continue
      const toward = f.nx * dx + f.nz * dz
      if (toward < 0.39) continue
      const aim = offset(s, f) + (distance * (dx * f.nz - dz * f.nx)) / toward
      const along = clamp(aim, -f.half, f.half)
      const lip = point(f, along)
      const x = lip.x - s.x,
        z = lip.z - s.z,
        d = hypot(x, z)
      const dot = (dx * x + dz * z) / d
      const limit = rise > 1.1 ? 3.95 - (rise - 1.1) * 0.54 : rise < 0 ? 4.36 : 3.7
      if (dot < 0.8 || d > limit || abs(aim - along) > 0.96) continue
      // A ladder has rails standing above the middle of its front lip.
      if (!rail(f, along)) {
        const score = d + (1 - dot) * 5
        if (best && best.score <= score) continue
        const out = point(f, along, -0.32)
        if (!clear(out.x, out.z) || !open(s, out)) continue
        const strain =
          max(0, rise - 2.27) * 0.82 +
          max(0, 0.92 - dot) * 1.6 +
          max(0, d - (rise > 1.1 ? 2.92 : 3.84) - run * 0.94) * 0.54
        const straight = f.address != null && dot > 0.94 && d < 1.9
        const odds = rise <= 1.1 || straight ? 1 : clamp(1 - strain + run * 0.22, 0.25, 1)
        best = { ...f, along, odds, score, vault: rise <= 1.1, long: d > 0.77 || rise < 0 }
      }
    }
    return best
  }

  // Stand at a lip and press Drop to turn around and lower by the hands.
  function below(outside = 0.05) {
    if (s.y < 1.46 || s.motion.air || s.motion.climb || s.handsBusy || s.motion.squat) return
    let edge,
      closest = 0.89
    for (const f of edges) {
      if (abs(f.top - s.y) > 0.06) continue
      const d = -gap(s, f),
        along = offset(s, f)
      if (d < -outside || d > closest || abs(along) > f.half + 0.3) continue
      const where = clamp(along, -f.half, f.half)
      if (rail(f, where)) continue
      const p = point(f, where, -0.32)
      if (!clear(p.x, p.z) || decks.some((b) => onDeck(b, p.x, p.z, 0.19))) continue
      closest = d
      edge = { ...f, along: where }
    }
    return edge
  }

  function roomForGrip(p, board) {
    return (
      clear(p.x, p.z) && !decks.some((b, i) => i !== board && b.top > s.y + 0.05 && onDeck(b, p.x, p.z, 0.29))
    )
  }

  function corner(edge, dir) {
    const next = edges.find(
      (b) => b.board === edge.board && b.nx === -dir * edge.nz && b.nz === dir * edge.nx,
    )
    if (!next || next.half < 0 || rail(next, next.half)) return
    const vertex = { x: edge.nx ? edge.x : next.x, z: edge.nz ? edge.z : next.z }
    const inset = abs(offset(vertex, edge)) - edge.half
    const path = { edge, vertex, dir, inset, next: { ...next, along: -dir * next.half } }
    // Commit only if he can clear the post all the way to the next hold.
    for (let i = 0; i <= 16; i++) if (!roomForGrip(around(path, i / 16), edge.board)) return
    return path
  }

  // There is a short chance to turn and grab after walking off a lip.
  // Only the deck we just stepped off qualifies, never a wall below it.
  function fallingEdge() {
    const m = s.motion
    if (!m.air || m.grip || m.leap !== 'drop' || m.hang > 0.36 || s.diving || s.handsBusy) return
    const f = m.lastLip
    if (!f || s.y < f.top - 1.25) return
    const along = clamp(offset(s, f), -f.half, f.half)
    const p = point(f, along, -0.32)
    if (rail(f, along) || gap(s, f) < 0 || hypot(s.x - p.x, s.z - p.z) > 0.8) return
    if (roomForGrip(p, f.board) && open(s, p)) return { ...f, along }
  }

  function begin(kind, edge, duration, fields = {}) {
    const m = s.motion
    const g = {
      kind,
      edge,
      duration,
      t: 0,
      q: 0,
      side: m.grip?.side || m.side,
      stride: 0,
      speed: 0,
      start: { x: s.x, y: s.y, z: s.z, angle: s.angle },
      ...fields,
    }
    m.grip = g
    m.lastLip = null
    m.air = s.freeFeet = true
    m.queue = m.grace = m.skid = m.vy = m.land = m.compress = 0
    s.vx = s.vz = 0
    s.react = null
    return g
  }
  function launch(edge, fromSwing = false) {
    const end = point(edge, edge.along || 0, edge.rope ? 0 : edge.vault ? 0.56 : -0.32)
    const distance = hypot(end.x - s.x, end.z - s.z)
    const duration = edge.vault && !edge.long ? 0.56 : clamp(0.35 + distance * 0.116, 0.38, 0.845)
    end.y = edge.vault ? edge.top : max(0, edge.top - reach)
    const releaseAngle = s.motion.grip?.angle || 0
    const releaseOmega = s.motion.grip?.omega || 0
    const g = begin(edge.vault ? 'vault' : 'reach', edge, duration, {
      end,
      rope: !!edge.rope,
      long: edge.long,
      fromSwing,
      releaseAngle,
      releaseOmega,
      miss: edge.odds < 1 && random() >= edge.odds,
    })
    if (!fromSwing) g.side = s.motion.side *= -1
    sound('launch', s)
  }
  function land(level, impact = 0.57) {
    s.y = level
    const m = s.motion
    m.grip = null
    m.air = s.freeFeet = false
    m.leap = 'land'
    m.land = 0.21
    m.impact = impact
    m.grace = 0.106
    m.vy = 0
    sound('land', s)
  }
  function letGo(push = false) {
    const m = s.motion,
      g = m.grip
    m.grip = null
    m.leap = push ? 'dismount' : 'drop'
    m.hang = m.grace = 0
    m.vy = push ? 3.28 : 0
    if (g.kind === 'swing') {
      m.vy = rope.length * sin(g.angle) * g.omega
      s.vz = g.edge.nz * rope.length * cos(g.angle) * g.omega
    } else if (g.kind === 'corner') {
      s.vx = -sin(s.angle) * 0.86 + g.dir * cos(s.angle)
      s.vz = -cos(s.angle) * 0.86 - g.dir * sin(s.angle)
    } else {
      const speed = push ? -3.4 : -0.65
      s.vx = g.edge.nx * speed
      s.vz = g.edge.nz * speed
    }
    if (push) {
      m.turnBack = { angle: s.angle, dir: g.side }
      sound('launch', s)
    }
  }
  function swingOdds(g) {
    // Timing is generous through the forward sweep. A very early or late
    // release drops Will to the yard. The next pass is free.
    if (g.omega < -0.46 || g.angle < 0.03) return 0
    return min(ramp(g.angle, -0.12, 0.31), ramp(g.omega, -0.5, -0.14))
  }
  function catchHold(g) {
    if (g.rope) begin('swing', g.edge, 0, { angle: 0, omega: 1.33, rope: true })
    else begin('hang', g.edge, 0, { pull: g.pull, crossed: g.fromSwing })
    sound('rung', s)
  }
  function jump() {
    const g = s.motion.grip
    if (!g) return false
    if (g.kind === 'slip') g.rescue = true
    else if (g.kind === 'swing') {
      const odds = swingOdds(g)
      if (!odds) letGo()
      else {
        const f = edges.find((f) => f.nz === g.edge.nz && f.top > 2.5 && gap(s, f) > 0)
        launch({ ...f, along: 0, odds }, true)
      }
    } else if (g.kind === 'corner' || g.pluck) g.pull = true
    else if (g.kind === 'hang') {
      if (!g.rounded && inputX * g.edge.nx + inputZ * g.edge.nz < -0.62) letGo(true)
      else begin('mantle', g.edge, 0.67, { stride: g.stride, hangTime: g.t })
    } else if (g.kind === 'reach' && g.q > 0.6 && !g.rope) g.pull = true
    else if (['vault', 'roll', 'mantle'].includes(g.kind) && g.q > 0.77) s.motion.queue = 0.19
    return true
  }
  function drop() {
    const g = s.motion.grip
    if (g) {
      if (g.kind === 'hang' || g.kind === 'swing' || g.kind === 'corner') letGo()
      return true
    }
    const f = fallingEdge()
    if (f) {
      const end = point(f, f.along, -0.32)
      end.y = max(0, f.top - reach)
      begin('reach', f, 0.46, { snatch: true, end, fallVelocity: s.motion.vy })
      sound('scuff', s)
      return true
    }
    const edge = below()
    if (!edge) return false
    begin('lower', edge, 0.76)
    return true
  }
  function roll() {
    if (!course.roll || s.diving || s.motion.vy > -7.1 || hypot(s.vx, s.vz) < 3.15) return false
    const end = { x: s.x + sin(s.angle) * 1.55, z: s.z + cos(s.angle) * 1.55 }
    if (!open(s, end) || s.y > 0.05) return false
    begin('roll', null, 0.56, { end })
    sound('land', s)
    return true
  }

  function drive(ix, iz, dt) {
    inputX = ix
    inputZ = iz
    const m = s.motion
    if (!m.grip && m.queue && m.grace && !m.squat) {
      const edge = target()
      if (edge) launch(edge)
    }
    const g = m.grip
    if (!g) return false
    s.freeFeet = true
    // One fresh press during a slip draws the free hand back to the lip.
    // A queued climb or holding Jump never spends the recovery for you.
    g.t = g.rescue ? max(0, g.t - 1.8 * dt) : g.t + dt
    g.q = g.duration ? clamp(g.t / g.duration) : 0
    const { kind, edge: f, start, end, q } = g
    if (kind === 'roll') {
      const u = q * (1.42 - 0.42 * q)
      s.x = mix(start.x, end.x, u)
      s.z = mix(start.z, end.z, u)
      if (q === 1) {
        m.grip = null
        m.air = s.freeFeet = false
        m.grace = 0.106
        s.vx = sin(s.angle) * 1.6
        s.vz = cos(s.angle) * 1.6
      }
      return true
    }
    const face = atan2(f.nx, f.nz)
    s.angle = start.angle + delta(face, start.angle) * ramp(g.t, 0, g.snatch ? 0.32 : 0.24)
    if (kind === 'corner') {
      const p = around(g, q)
      s.x = p.x
      s.z = p.z
      s.angle = start.angle - g.dir * p.turn
      g.turn = p.turn
      if (q >= 0.43 && q - dt / g.duration < 0.43) sound('rung', s)
      if (q >= 0.76 && q - dt / g.duration < 0.76) sound('rung', s)
      if (q === 1) begin('hang', g.next, 0, { rounded: true, pull: g.pull, t: 0.4 })
    } else if (g.snatch) {
      const reachBack = ramp(q, 0.08, 1)
      s.x = mix(start.x, end.x, reachBack)
      s.z = mix(start.z, end.z, reachBack)
      s.y = mix(start.y, end.y, q * (0.72 + 0.28 * q))
      if (q === 1) catchHold(g)
    } else if (kind === 'vault' || kind === 'reach') {
      const plant = kind === 'vault' && !g.long
      const u = plant ? ramp(q, 0.23, 0.9) : q
      s.x = mix(start.x, end.x, u)
      s.z = mix(start.z, end.z, u)
      if (plant) {
        const h = ramp(q, 0.15, 0.82)
        s.y = mix(start.y, end.y, h) + 0.88 * h * (1 - h)
      } else {
        // Ballistic flight. On a downward reach, leave the deck before
        // falling below its surface.
        const arc = clamp(8.9 * g.duration ** 2, 1.32, 4.15)
        s.y = mix(start.y, end.y, q) + arc * q * (1 - q)
        if (s.y < start.y && decks.some((b) => b.top === start.y && onDeck(b, s.x, s.z, 0.14))) s.y = start.y
      }
      if (q === 1) {
        if (kind === 'vault') land(f.top, start.y > f.top ? 0.93 : 0.54)
        else if (g.miss) {
          begin('slip', f, 0.53, { rope: g.rope, fromSwing: g.fromSwing })
          sound('scuff', s)
        } else catchHold(g)
      }
    } else if (kind === 'window') {
      // Shift away from the wall before swinging in feet first. Use the
      // same hand positions on the lip as the preceding hang.
      const load = ramp(q, 0, 0.32)
      const pull = ramp(q, 0.29, 1)
      const travel = 0.65 * pull - 0.105 * load
      s.x = start.x + f.nx * travel
      s.z = start.z + f.nz * travel
      s.y = start.y + 0.27 * pull - 0.035 * load
    } else if (kind === 'swing') {
      // A pendulum with a small restoring impulse at the bottom. It
      // keeps a steady beat without demanding repeated button presses.
      g.omega -= (9.81 / rope.length) * sin(g.angle) * dt
      const before = g.angle
      g.angle += g.omega * dt
      if (before * g.angle < 0) g.omega = Math.sign(g.omega) * 1.33
      s.z = rope.z + f.nz * rope.length * sin(g.angle)
      s.y = rope.y - rope.length * cos(g.angle) - reach
    } else if (kind === 'slip') {
      s.y = max(0, start.y - 0.29 * q * q)
      if (q === 1) letGo()
      else if (q === 0 && g.rescue) catchHold(g)
    } else if (kind === 'hang') {
      // Brace against the wall for one beat while the free hand takes
      // something from the lip. A climb pressed on this beat waits for it.
      if (g.pluck) {
        const key = g.pluck
        key.q = clamp((g.t - key.t) / 0.36)
        key.across = offset(key, f) - f.along
        key.depth = -gap(key, f)
        g.speed *= exp(-32 * dt)
        if (key.q < 1) return true
        g.pluck = null
      }
      const lateral = ix * f.nz - iz * f.nx
      const forward = ix * f.nx + iz * f.nz
      // The key held through the turn now points away from the wall.
      // It cannot launch a backwards jump until it has been released.
      if (forward > -0.62) g.rounded = false
      g.speed = mix(g.speed, 0.98 * clamp(lateral, -1, 1), 1 - exp(-12 * dt))
      const next = clamp(f.along + g.speed * dt, -f.half, f.half)
      const p = point(f, next, -0.32)
      if (!rail(f, next) && roomForGrip(p, f.board)) {
        const beat = Math.floor(abs(g.stride) / 0.2)
        g.stride += next - f.along
        if (Math.floor(abs(g.stride) / 0.2) !== beat) sound('rung', s)
        f.along = next
        s.x = p.x
        s.z = p.z
      } else g.speed = 0
      if (g.t > 0.18 && (g.pull || (g.t > 0.38 && forward > 0.6 && forward > abs(lateral))))
        begin('mantle', f, 0.67, { stride: g.stride, hangTime: g.t })
      else if (abs(f.along) === f.half && Math.sign(lateral) === Math.sign(f.along) && abs(lateral) > 0.5) {
        const path = corner(f, Math.sign(lateral))
        if (path)
          begin('corner', f, 0.95, { ...path, stride: g.stride, speed: g.speed, hangTime: g.t, turn: 0 })
        else g.speed = 0
      }
    } else {
      const low = kind === 'lower'
      const v = (g.q = low ? 1 - q : q)
      const a = point(f, f.along, -0.32)
      const b = low ? start : point(f, f.along, 0.56)
      const u = ramp(v, 0.49, 1)
      s.x = mix(a.x, b.x, u)
      s.z = mix(a.z, b.z, u)
      s.y = mix(max(0, f.top - reach), f.top, ramp(v, 0, 0.86))
      if (q === 1) {
        if (low) begin('hang', f, 0)
        else land(f.top)
      }
    }
    const now = m.grip
    if (now) {
      const at = now.vertex || point(now.edge, now.edge.along || 0)
      const dx = at.x - s.x,
        dz = at.z - s.z
      now.hand =
        now.kind === 'swing'
          ? { x: 0, y: reach, z: 0 }
          : {
              x: dx * cos(s.angle) - dz * sin(s.angle),
              y: f.top - s.y,
              z: dx * sin(s.angle) + dz * cos(s.angle),
            }
    }
    return true
  }
  function guide() {
    const g = s.motion.grip
    if (g?.kind === 'hang' || g?.kind === 'corner') {
      const yaw = course.heading?.() || 0
      const f = g.next || g.edge
      const axis = abs(f.nz * cos(yaw) - f.nx * sin(yaw)) > 0.707 ? 'A D' : 'W S'
      if (g.next)
        return { text: 'After the turn  ·  ' + axis + '  Shimmy    ·    Space  Climb', drop: true, axis }
      if (!g.pluck && !g.rounded && f.half - abs(f.along) < 0.46 && corner(f, Math.sign(f.along)))
        return { text: axis + '  Hold to turn the corner    ·    Space  Climb', drop: true, axis }
      return { text: axis + '  Shimmy    ·    Space  Climb    ·    C  Drop', drop: true, axis }
    }
    if (g?.kind === 'swing') {
      const odds = swingOdds(g)
      return {
        text:
          odds === 1
            ? 'Space  Leap now'
            : odds
              ? 'Space  Leap  ·  ' + Math.round(100 * odds) + '%'
              : 'Wait for the forward swing',
        drop: true,
        odds,
        meter: (g.angle + 0.78) / 1.56,
      }
    }
    if (g?.kind === 'slip')
      return g.rescue ? { text: 'Caught!' } : { text: 'Space  Catch yourself!', danger: true, meter: 1 - g.q }
    if (g) return { text: '' }
    const f = target()
    if (!f && fallingEdge()) return { text: 'C  Catch the edge!', drop: true }
    const drop = !!below()
    if (!f) return drop ? { text: 'C  Hang from the edge', drop } : null
    const aim = point(f, f.along || 0)
    const verb = f.rope
      ? 'Catch the rope'
      : f.vault
        ? (f.long ? 'Leap to the ' : 'Vault the ') + f.name
        : 'Catch the ' + f.name
    const advice = f.rope ? 'Move closer' : 'Run up'
    return {
      text:
        'Space  ' +
        verb +
        (f.odds < 1 ? '  ·  ' + Math.min(99, Math.round(100 * f.odds)) + '% grip  ·  ' + advice : ''),
      aim: { ...aim, y: f.top },
      odds: f.odds,
      drop,
    }
  }
  return { setCourse, drive, jump, drop, roll, guide, below, decks: () => decks }
}
