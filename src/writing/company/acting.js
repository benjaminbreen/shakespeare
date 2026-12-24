// How a player on the rehearsal stage walks, stands, sits, kneels, handles
// things and makes the gestures that staging.js asks for. The street's own
// walk, idle poses and lip movements do most of the work. This adds what a
// player does on purpose, in front of a yard.
//
// Lengths inside a figure are in body heights, with x to the figure's side, y
// up from the waist and z ahead (players/posture.js). On the stage they are
// metres.
import { Group, MathUtils, Vector3 } from 'three'
import { aimShoe, bendLeg, hipJoint, plantFeet } from '../../players/footing.js'
import { drape, undrape } from '../../players/drape.js'
import { place } from '../../players/posture.js'
import { deck } from '../../rose/plan.js'
import { posts } from '../staging.js'

const { sin, cos, abs, min, max, atan2, hypot, sqrt, exp, sign, PI } = Math
const { smoothstep, lerp } = MathUtils
const clamp = MathUtils.clamp
const angle = (a) => atan2(sin(a), cos(a))
// On a step behind the rail of the gallery, to be seen from the waist.
export const gallery = deck + 3.8
// Seats of different heights lift or lower the whole figure.
const seatRise = { stool: 0, bench: 0, chest: 0.04, chair: 0.174, bed: 0.06 }

export function performer(id, style, actor) {
  // The walk takes its own ground to be at nought, so each player stands on a
  // floor of their own, which is put at the height of the boards.
  const floor = new Group()
  floor.add(actor.root)
  return {
    id, style, actor, floor, base: deck, on: false, above: false, x: 0, z: 0, yaw: 0, v: 0, walk: null, way: null,
    pose: 'stand', sit: 0, kneel: 0, seat: null, from: null, watch: 'yard', faced: null,
    hands: { [-1]: null, 1: null }, worn: null, acts: [], say: null, body: {},
    free: { ...actor.holds }, side: 1,
  }
}
export const holding = (p, thing) => (p.hands[-1] === thing ? -1 : p.hands[1] === thing ? 1 : 0)
export const freeHand = (p) => (!p.hands[-1] ? -1 : !p.hands[1] ? 1 : 0)

// --- Walking ----------------------------------------------------------------

export function walk(p, path, speed, more = {}) {
  const points = [[p.x, p.z], ...path.slice(1)]
  const steps = [0]
  for (let i = 1; i < points.length; i++)
    steps.push(steps[i - 1] + hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  p.walk = { points, steps, long: steps.at(-1), s: 0, speed, ...more }
  p.faced = more.face ?? null
  // A step or two back or to the side is taken without turning round.
  const [x, z] = points.at(-1)
  p.walk.turn = p.walk.long > 0.85 || abs(angle(atan2(x - p.x, z - p.z) - p.yaw)) < 1.2
}
function along({ points, steps }, s) {
  let i = 1
  while (i < steps.length - 1 && steps[i] < s) i++
  const k = clamp((s - steps[i - 1]) / max(1e-5, steps[i] - steps[i - 1]), 0, 1)
  return [lerp(points[i - 1][0], points[i][0], k), lerp(points[i - 1][1], points[i][1], k)]
}

// Which way a player stands who isn't walking. An actor on an open stage talks
// to the other half turned out, so that the yard keeps the face.
function facing(p, other) {
  if (p.faced != null) return p.faced
  const home = atan2(-0.22 * p.x, 3)
  if (!other.on && p.watch !== 'away') return home
  const a = angle(atan2(other.x - p.x, other.z - p.z)), s = sign(a) || 1
  if (p.watch === 'yard') return home + 0.1 * a
  if (p.watch === 'away') return -s * 0.95
  if (other.above) return (p.x > other.x ? -1 : 1) * 1.45
  return abs(a) < 1.2 ? a * 0.56 : s * min(1.3, 0.67 + 0.45 * (abs(a) - 1.2))
}

export function move(p, other, now, dt) {
  const w = p.walk
  let want
  if (w) {
    const left = w.long - w.s
    const [ax, az] = along(w, min(w.long, w.s + 0.34)), [bx, bz] = along(w, max(0, w.s - 0.02))
    const heading = left > 0.03 ? atan2(ax - bx, az - bz) : p.yaw
    want = w.turn ? heading : facing(p, other)
    // Turn round before setting off, and slow down to arrive.
    const off = w.turn ? abs(angle(heading - p.yaw)) : 0
    const slow = p.v < 0.45 && off > 1 ? 0.12 : 1 - 0.45 * smoothstep(off, 0.5, 1.6)
    const top = min(w.speed * slow, w.exit ? 9 : sqrt(3.4 * max(0, left)) + 0.03)
    p.v += clamp(top - p.v, -4.2 * dt, 2.7 * dt)
    w.s = min(w.long, w.s + p.v * dt)
    // Corners are walked round.
    const r = min(0.3, w.s, w.long - w.s), a = along(w, w.s - r), b = along(w, w.s + r)
    p.x = (a[0] + b[0]) / 2
    p.z = (a[1] + b[1]) / 2
    if (w.long - w.s < 0.012) {
      p.walk = null
      p.v = 0
      if (w.exit) {
        p.on = p.above = false
        p.way = w.way
      }
      w.then?.()
    }
  } else {
    p.v = max(0, p.v - 5 * dt)
    want = p.sit > 0.02 && p.seat ? p.seat[2] : facing(p, other)
  }
  // Nobody walks through anybody.
  if (other.on && p.on && !p.above && !other.above && p.sit < 0.5) {
    const dx = p.x - other.x, dz = p.z - other.z, d = hypot(dx, dz)
    if (d < 0.5 && d > 0.01 && !p.acts.some((a) => a.act === 'embrace')) {
      p.x += (dx / d) * (0.5 - d) * min(1, 5 * dt)
      p.z += (dz / d) * (0.5 - d) * min(1, 5 * dt)
    }
  }
  if (p.on && !p.above && !p.walk)
    for (const o of posts) {
      const d = hypot(p.x - o.x, p.z - o.z)
      if (d < 0.6 && d > 0.01) {
        p.x += ((p.x - o.x) / d) * (0.6 - d)
        p.z += ((p.z - o.z) / d) * (0.6 - d)
      }
    }
  const turn = angle(want - p.yaw)
  p.yaw = angle(p.yaw + clamp(turn * (1 - exp(-(w ? 8 : 5.5) * dt)), -6 * dt, 6 * dt))
  // Letting oneself down takes longer than getting up.
  const ease = (from, to, down, up) => (to > from ? min(to, from + dt / down) : max(to, from - dt / up))
  p.sit = ease(p.sit, +(p.pose === 'sit' && !p.walk), 0.85, 0.7)
  p.kneel = ease(p.kneel, +(p.pose === 'kneel' && !p.walk), 0.95, 0.75)
  if (p.pose === 'sit' && p.seat && !p.from) p.from = [p.x, p.z]
  if (p.pose !== 'sit' && p.sit === 0) p.from = p.seat = null
}

// --- What the body does -----------------------------------------------------

// Hand targets: where the wrist is, where the elbow goes, where the fingers
// point, which way the palm looks, how far the fingers curl and spread.
const elbowOut = [0.78, -0.55, -0.3], elbowDown = [0.42, -0.86, -0.28]
const at = {
  open: [[0.3, 0.2, 0.31], elbowOut, [0.3, 0.12, 0.94], [-0.15, 1, 0.05], 0.2, 0.5],
  wide: [[0.42, 0.24, 0.2], elbowOut, [0.72, 0.16, 0.66], [-0.1, 0.96, 0.2], 0.18, 0.6],
  heart: [[0.035, 0.31, 0.205], elbowOut, [-0.94, 0.28, -0.05], [0, 0.05, -1], 0.24, 0.25],
  chin: [[0.045, 0.452, 0.222], elbowDown, [-0.45, 0.86, -0.12], [-0.5, 0, -0.86], 0.62, 0],
  prop: [[-0.05, 0.215, 0.19], elbowDown, [-0.95, 0.1, 0.05], [0, 0.85, -0.4], 0.4, 0],
  lips: [[0.052, 0.462, 0.232], elbowDown, [-0.32, 0.94, -0.06], [-0.86, -0.3, 0.3], 0.72, 0],
  ear: [[0.168, 0.55, 0.1], elbowOut, [-0.05, 0.98, -0.16], [-0.25, 0.1, 0.95], 0.28, 0],
  mouth: [[0.13, 0.475, 0.225], elbowOut, [-0.12, 0.97, 0.08], [-0.75, 0.1, -0.4], 0.16, 0],
  heaven: [[0.33, 0.66, 0.24], [0.9, -0.3, -0.2], [0.18, 0.95, 0.22], [-0.45, 0.35, 0.8], 0.16, 0.5],
  clasp: [[0.028, 0.345, 0.285], elbowDown, [-0.22, 0.85, 0.42], [-1, 0, 0.05], 0.36, 0],
  face: [[0.07, 0.505, 0.205], elbowOut, [-0.34, 0.93, -0.08], [-0.1, 0.1, -1], 0.22, 0.2],
  eyes: [[0.06, 0.52, 0.205], elbowDown, [-0.6, 0.78, -0.05], [-0.1, 0.1, -1], 0.5, 0],
  fist: [[0.2, 0.46, 0.3], elbowOut, [-0.2, 0.96, 0.12], [-0.6, 0.1, -0.8], 1.05, 0],
  high: [[0.3, 0.66, 0.08], [0.9, 0.1, -0.5], [0.1, 0.9, -0.3], [-0.3, 0.2, 0.9], 0.5, 0.1],
  across: [[-0.12, 0.33, 0.36], elbowOut, [-0.75, -0.1, 0.65], [-0.6, -0.1, -0.75], 0.4, 0.1],
  waist: [[0.05, 0.12, 0.22], elbowOut, [-0.9, -0.2, 0.3], [-0.15, 0.3, -0.95], 0.42, 0],
  belly: [[0.05, 0.1, 0.19], elbowOut, [-0.9, -0.2, 0.1], [0, 0.1, -1], 0.3, 0.2],
  hugging: [[-0.05, 0.3, 0.235], [0.6, -0.7, 0.35], [-0.95, 0.24, -0.1], [0, 0.1, -1], 0.42, 0],
  back: [[0.32, 0.12, -0.12], elbowOut, [0.45, -0.75, -0.35], [-0.2, 0.2, 0.95], 0.3, 0.2],
  palm: [[0.05, 0.22, 0.3], elbowDown, [-0.5, 0.1, 0.85], [0, 1, 0.1], 0.14, 0.35],
  knock: [[0.12, 0.44, 0.34], elbowDown, [-0.1, 0.55, 0.82], [-0.3, -0.75, 0.5], 1.05, 0],
  side: [[0.225, -0.03, 0.06], elbowOut, [-0.05, -1, 0.05], [-1, 0, 0], 0.5, 0],
  hipside: [[0.16, 0.04, 0.13], elbowOut, [-0.5, -0.8, 0.1], [-0.7, 0, -0.7], 0.7, 0],
  bosom: [[0.02, 0.27, 0.185], elbowOut, [-0.85, -0.35, -0.2], [0, 0.1, -1], 0.6, 0],
  low: [[0.17, -0.09, 0.34], elbowOut, [-0.1, -0.7, 0.7], [-0.9, 0, -0.1], 0.7, 0],
  crowning: [[0.15, 0.7, 0.13], [0.95, 0.1, 0.1], [-0.35, 0.8, 0.1], [-0.95, 0, -0.1], 0.6, 0],
}
// A thing in the hand, when nothing in particular is done with it.
const grips = {
  hand: [[0.2, 0.1, 0.23], elbowDown, [-0.22, 0.05, 0.97], [-0.97, 0, -0.22], 0.92, 0],
  upright: [[0.17, 0.19, 0.28], elbowDown, [-0.28, 0.02, 0.96], [-0.96, 0, -0.28], 0.8, 0],
  hang: [[0.235, 0, 0.12], elbowOut, [-0.05, -0.98, 0.16], [-1, 0, 0], 1, 0],
  face: [[0.15, 0.11, 0.27], elbowDown, [-0.55, 0.1, 0.82], [-0.5, 0.6, -0.55], 0.6, 0],
  lantern: [[0.25, 0.23, 0.33], elbowDown, [-0.05, -0.15, 0.98], [-0.35, -0.9, -0.1], 1, 0],
  staff: [[0.25, 0.19, 0.26], elbowDown, [-0.2, 0, 0.97], [-0.97, 0, -0.2], 1, 0],
}
const reading = [[0.095, 0.27, 0.32], elbowDown, [-0.5, 0.42, 0.75], [-0.6, 0.5, -0.6], 0.6, 0]
const raised = [[0.19, 0.53, 0.34], elbowOut, [-0.12, 0.75, 0.62], [-0.9, 0.1, -0.1], 0.85, 0]
const drinking = [[0.075, 0.475, 0.275], elbowOut, [-0.5, 0.15, 0.8], [-0.8, 0, -0.5], 0.85, 0]
export const gripFor = (thing, way) => grips[thing] || grips[way] || grips.hand

const shift = (pose, x, y, z) => [[pose[0][0] + x, pose[0][1] + y, pose[0][2] + z], ...pose.slice(1)]
// Up over `a` seconds and down again over the last `b`.
const held = (u, s, a = 0.32, b = 0.4) => smoothstep(u, 0, a) * (1 - smoothstep(u, s - b, s))
const bump = (u, a, b, c, d) => smoothstep(u, a, b) - smoothstep(u, c, d)

// One entry for each act. `u` is how long it has run, `s` how long it lasts,
// `b` gathers what the body does, and `m` is the hand to do it with. `b.arm`
// takes a hand (0 for both), an amount and a target.
const business = {
  bow(b, u, s, m) {
    // The leg: one foot is drawn back, that knee bends, and the free hand is
    // swept out from the breast.
    const k = bump(u, 0.05, 0.6, s - 0.85, s - 0.1)
    b.legs = { k, drop: 0.075, rear: -0.3, lift: 0.035, pitch: 0.5 }
    b.spine[0] += 0.52 * k
    b.head[0] += 0.12 * k - 0.2 * bump(u, s - 1, s - 0.6, s - 0.3, s)
    b.arm(m, bump(u, 0, 0.35, 0.5, 0.95), at.heart)
    b.arm(m, bump(u, 0.45, 0.9, s - 0.6, s), at.back)
    b.arm(-m, 0.6 * k, at.waist)
  },
  knock(b, u, s, m) {
    const e = held(u, s, 0.25, 0.3), hit = max(0, sin((u - 0.3) * 15)) * (u > 0.3 && u < 1.4)
    b.arm(m, e, shift(at.knock, 0, 0, 0.045 * hit))
    b.head[1] += 0.2 * m * e
  },
  listen(b, u, s, m) {
    const e = held(u, s, 0.4, 0.45)
    b.arm(m, e, at.ear)
    b.spine[2] -= 0.12 * m * e
    b.spine[0] += 0.1 * e
    b.head[2] -= 0.16 * m * e
    b.brow += 1.2 * e
    b.still = max(b.still, e)
  },
  peep(b, u, s, m) {
    const e = held(u, s, 0.5, 0.5)
    b.legs = { k: e, drop: 0.13, rear: -0.24, lift: 0.03, pitch: 0.45 }
    b.spine[0] += 0.5 * e
    b.head[0] -= 0.42 * e
    b.arm(0, 0.8 * e, shift(at.palm, 0.1, 0.05, -0.02))
    b.brow += 1.6 * e * bump(u, s * 0.5, s * 0.6, s - 0.4, s)
  },
  point(b, u, s, m) {
    const e = held(u, s, 0.28, 0.45), [x, y, z] = b.towards(0.44)
    b.arm(b.sided(x) || m, e, [[abs(x) + 0.12, 0.42 + y, max(0.12, z)], elbowOut, [abs(x) * 2, y * 2 + 0.05, z * 2 + 0.1], [0, -1, 0.1], 0.5, 0.12])
  },
  beckon(b, u, s, m) {
    const e = held(u, s, 0.3, 0.4), c = 0.5 + 0.5 * sin(u * 9)
    b.arm(m, e, [[0.2, 0.36 + 0.04 * c, 0.37 - 0.07 * c], elbowDown, [-0.1, 0.4 + 0.7 * c, 0.9 - 0.8 * c], [0, 0.9 - 0.5 * c, -0.35 - 0.6 * c], 0.25 + 0.5 * c, 0.1])
    b.head[0] -= 0.09 * c * e
  },
  shrug(b, u, s) {
    const e = bump(u, 0.05, 0.42, s - 0.75, s)
    b.lift += 0.036 * e
    b.arm(0, e, shift(at.wide, -0.06, 0, 0.02))
    b.head[2] += 0.15 * e * b.p.side
    b.brow += 1.5 * e
    b.smile -= 0.25 * e
  },
  double(b, u) {
    // Looks, looks away unmoved, and then sees it.
    b.gaze = bump(u, 0.62, 0.78, 1.08, 1.2) > 0.5 ? 'yard' : b.gaze
    const jolt = bump(u, 1.16, 1.3, 1.55, 2.1)
    b.spine[0] -= 0.17 * jolt
    b.head[0] -= 0.1 * jolt
    b.brow += 3 * jolt
    b.jaw = max(b.jaw, 0.75 * jolt)
    b.arm(0, 0.72 * jolt, shift(at.open, 0.02, 0.05, -0.06))
    b.legs = { k: jolt, drop: 0.02, rear: -0.17, lift: 0.01, pitch: 0.2 }
  },
  start(b, u, s) {
    const e = smoothstep(u, 0, 0.16) * (1 - smoothstep(u, s - 0.8, s))
    b.legs = { k: e, drop: 0.03, rear: -0.27, lift: 0.015, pitch: 0.25 }
    b.spine[0] -= 0.2 * e
    b.head[0] -= 0.07 * e
    b.arm(0, 0.9 * e, [[0.24, 0.42, 0.26], elbowOut, [0.1, 0.9, 0.35], [-0.1, 0.1, 1], 0.14, 0.7])
    b.brow += 3.2 * e
    b.jaw = max(b.jaw, 0.8 * bump(u, 0, 0.15, 0.5, 0.95))
  },
  angry(b, u, s, m) {
    const e = held(u, s, 0.22, 0.4)
    b.arm(m, e, shift(at.fist, 0, 0.025 * sin(u * 17), 0.03 * sin(u * 17)))
    b.spine[0] += 0.13 * e
    b.brow -= 2.2 * e
    b.smile -= 0.6 * e
    b.head[1] += 0.03 * sin(u * 17) * e
  },
  stamp(b, u, s) {
    const up = bump(u, 0.05, 0.28, 0.34, 0.42) + 0.8 * bump(u, 0.55, 0.72, 0.77, 0.85)
    b.legs = { k: held(u, s, 0.15, 0.3), drop: 0, rear: 0, lift: 0.12 * up, pitch: 0 }
    b.arm(0, 0.8 * held(u, s, 0.2, 0.35), shift(at.side, 0.02, 0.03, 0.03))
    b.brow -= 2 * held(u, s)
    b.spine[0] += 0.05 * up
  },
  stumble(b, u, s) {
    const e = bump(u, 0, 0.26, 0.5, 1.05), c = bump(u, 0.5, 0.8, 1, s)
    b.legs = { k: max(e, 0.6 * c), drop: 0.12, rear: -0.36, lift: 0.08, pitch: 0.7, front: 0.2 }
    b.spine[0] += 0.52 * e - 0.16 * c
    b.spine[2] += 0.22 * e - 0.14 * c
    b.arm(1, max(e, 0.7 * c), shift(at.wide, 0.05, 0.16, -0.05))
    b.arm(-1, max(e, 0.7 * c), shift(at.wide, 0.05, 0.02, 0.05))
    b.brow += 2.4 * max(e, c)
    b.jaw = max(b.jaw, 0.7 * e)
  },
  laugh(b, u, s, m) {
    const e = held(u, s, 0.25, 0.6), shake = sin(u * 21) * e
    b.spine[0] += -0.13 * e + 0.035 * shake
    b.head[0] -= 0.17 * e - 0.03 * shake
    b.lift += 0.007 * shake
    b.jaw = max(b.jaw, e * (0.55 + 0.35 * max(0, sin(u * 21))))
    b.smile += 1.1 * e
    b.brow += 0.6 * e
    b.arm(m, e, at.belly)
  },
  weep(b, u, s, m) {
    const e = held(u, s, 0.5, 0.6), sob = sin(u * 8) * e
    b.spine[0] += 0.2 * e + 0.03 * sob
    b.head[0] += 0.2 * e
    b.lift += 0.01 * max(0, sob)
    b.arm(m, e, at.eyes)
    b.smile -= 0.8 * e
    b.brow += 1.4 * e
    b.gaze = e > 0.3 ? 'down' : b.gaze
  },
  pray(b, u, s) {
    const e = held(u, s, 0.5, 0.55)
    b.arm(0, e, at.heaven)
    b.spine[0] -= 0.1 * e
    b.head[0] -= 0.1 * e
    b.gaze = e > 0.3 ? 'up' : b.gaze
    b.brow += 1.3 * e
  },
  hush(b, u, s, m) {
    const e = held(u, s, 0.28, 0.4)
    b.arm(m, e, at.lips)
    b.spine[0] += 0.09 * e
    b.brow += 1.1 * e
  },
  whisper(b, u, s, m) {
    const e = held(u, s, 0.45, 0.5)
    b.toward += 0.24 * e
    b.arm(m, e, at.mouth)
    b.spine[0] += 0.12 * e
    b.head[0] += 0.05 * e
  },
  attend(b, u, s) {
    // Bends an ear to a whisper.
    const e = held(u, s, 0.45, 0.4)
    b.spine[0] += 0.09 * e
    b.head[2] -= 0.2 * b.near() * e
    b.gaze = e > 0.4 ? 'yard' : b.gaze
    b.brow += 0.9 * e
  },
  hand(b, u, s) {
    const e = held(u, s, 0.5, 0.5)
    b.reach(e, 0.99, 0.02 * sin(u * 5) * bump(u, 0.7, 0.9, s - 0.8, s - 0.6))
    b.smile += 0.3 * e
  },
  embrace(b, u, s) {
    const e = held(u, s, 0.55, 0.6)
    b.toward += 0.36 * e
    b.arm(1, e, [[0.16, 0.44, 0.33], elbowOut, [-0.8, 0.3, 0.45], [-0.45, -0.1, -0.85], 0.2, 0.1])
    b.arm(-1, e, [[0.15, 0.24, 0.33], elbowOut, [-0.85, 0.1, 0.4], [-0.4, 0, -0.9], 0.2, 0.1])
    b.head[2] += 0.15 * e * b.p.side
    b.smile += 0.5 * e
  },
  strike(b, u, s, m) {
    b.arm(m, bump(u, 0, 0.26, 0.34, 0.44), at.high)
    b.arm(m, bump(u, 0.32, 0.44, 0.7, s), at.across)
    b.spine[1] += 0.3 * m * (bump(u, 0.3, 0.45, 0.6, 1.1) - 0.8 * bump(u, 0, 0.25, 0.3, 0.42))
    b.spine[0] += 0.14 * bump(u, 0.3, 0.45, 0.6, 1.1)
    b.brow -= 2.2 * held(u, s)
  },
  cover(b, u, s) {
    const e = held(u, s, 0.45, 0.5)
    b.arm(0, e, at.face)
    b.spine[0] += 0.14 * e
    b.head[0] += 0.2 * e
    b.gaze = e > 0.3 ? 'down' : b.gaze
  },
  wring(b, u, s) {
    const e = held(u, s, 0.4, 0.5), r = sin(u * 5.2)
    b.arm(1, e, shift(at.waist, -0.012 * r, 0.05 + 0.016 * r, 0.03))
    b.arm(-1, e, shift(at.waist, 0.012 * r, 0.05 - 0.016 * r, 0))
    b.brow += 1.1 * e
    b.smile -= 0.5 * e
  },
  shiver(b, u, s) {
    const e = held(u, s, 0.4, 0.5), r = sin(u * 47) * e
    b.arm(1, e, at.hugging)
    b.arm(-1, e, shift(at.hugging, 0.02, -0.075, -0.025))
    b.lift += 0.022 * e + 0.003 * r
    b.spine[0] += 0.09 * e
    b.spine[1] += 0.012 * r
    b.head[1] += 0.02 * r
  },
  tongue(b, u, s) {
    const e = held(u, s, 0.35, 0.4)
    b.head[0] -= 0.2 * e
    b.jaw = max(b.jaw, 1.15 * e)
    b.brow += 1.4 * e
    b.still = max(b.still, e)
  },
  search(b, u, s) {
    const e = held(u, s, 0.3, 0.4)
    b.glance = e * 1.15 * sin((u / s) * 2 * PI * 1.15)
    b.gaze = e > 0.1 ? 'about' : b.gaze
    b.spine[1] += 0.24 * b.glance
    b.spine[0] += 0.07 * e
    b.brow += 0.8 * e
  },
  turn(b, u, s) {
    const e = held(u, s, 0.3, 0.3)
    b.head[0] += 0.08 * e
  },
  silent(b, u, s) {
    b.still = max(b.still, held(u, s, 0.2, 0.3))
  },
  open(b, u, s, m) {
    const e = held(u, s, 0.3, 0.5)
    b.arm(m, 0.9 * e, at.open)
    b.brow += 0.7 * e
  },
  heart(b, u, s, m) {
    const e = held(u, s, 0.35, 0.5)
    b.arm(m, e, at.heart)
    b.head[0] -= 0.04 * e
  },
  no(b, u, s, m) {
    const e = held(u, s, 0.2, 0.3)
    b.head[1] += 0.2 * sin(u * 9) * e
    b.arm(m, 0.75 * e, shift([[0.24, 0.24, 0.32], elbowDown, [0.1, 0.35, 0.92], [0, -0.75, 0.6], 0.12, 0.3], 0.05 * sin(u * 9), 0, 0))
    b.brow -= 0.7 * e
  },
  yes(b, u, s) {
    b.head[0] += 0.13 * max(0, sin(u * 9)) * held(u, s, 0.1, 0.2)
  },
  tell(b, u, s, m) {
    // Counts the points off on the fingers of the other hand.
    const e = held(u, s, 0.35, 0.4), tap = max(0, sin(u * 8))
    b.arm(-m, e, at.palm)
    b.arm(m, e, [[0.02, 0.275 + 0.035 * tap, 0.36], elbowOut, [-0.6, -0.55, 0.45], [-0.3, -0.7, -0.6], 0.72, 0])
  },
  plead(b, u, s) {
    const e = held(u, s, 0.35, 0.5)
    b.arm(0, e, at.clasp)
    b.spine[0] += 0.1 * e
    b.brow += 1.5 * e
  },
  think(b, u, s, m) {
    const e = held(u, s, 0.4, 0.5)
    b.arm(-m, 0.95 * e, at.prop)
    b.arm(m, e, at.chin)
    b.head[0] += 0.05 * e
    b.gaze = e > 0.4 ? 'yard' : b.gaze
  },
  read(b, u, s, m) {
    const e = held(u, s, 0.4, 0.45)
    b.arm(0, e, reading)
    b.gaze = e > 0.3 && (u % 2.6 < 2.05 || u < 2) ? 'paper' : b.gaze
    b.head[0] += 0.06 * e
  },
  show(b, u, s, m) {
    const e = held(u, s, 0.36, 0.45)
    b.arm(m, e, raised)
    b.shown = max(b.shown, e)
  },
  give(b, u, s) {
    b.reach(held(u, s, 0.5, 0.45), 1.14, 0)
  },
  take(b, u, s, m, a) {
    if (a.at) return b.stoop(u, s, a)
    b.reach(held(u, s, 0.5, 0.45), 1.14, 0)
  },
  hide(b, u, s, m) {
    const e = held(u, s, 0.35, 0.4)
    b.arm(m, e, at.bosom)
    b.gaze = u < s * 0.5 ? 'yard' : b.gaze
  },
  down(b, u, s, m, a) {
    b.stoop(u, s, a)
  },
  drink(b, u, s, m) {
    const e = held(u, s, 0.45, 0.5)
    b.arm(m, e, drinking)
    b.head[0] -= 0.24 * bump(u, 0.45, 0.85, s - 0.8, s - 0.4)
    b.tip = bump(u, 0.45, 0.9, s - 0.85, s - 0.45)
  },
  count(b, u, s, m) {
    const e = held(u, s, 0.4, 0.4), pick = max(0, sin(u * 7))
    b.arm(m, e, shift(at.palm, 0.03, -0.02, 0))
    b.arm(-m, e, [[0.02, 0.28 + 0.04 * pick, 0.35], elbowOut, [-0.5, -0.7, 0.4], [-0.3, -0.6, -0.6], 0.8, 0])
    b.gaze = e > 0.3 ? 'paper' : b.gaze
    b.level = max(b.level, e)
  },
  draw(b, u, s, m) {
    b.arm(-m, 0.7 * bump(u, 0, 0.2, 0.6, 0.9), at.hipside)
    b.arm(m, bump(u, 0, 0.22, 0.34, 0.6), shift(at.hipside, -0.18, 0.02, 0.02))
    b.arm(m, smoothstep(u, 0.35, 0.65) * (1 - smoothstep(u, s - 0.35, s)), [[0.24, 0.34, 0.38], elbowOut, [-0.1, 0.1, 0.98], [-0.98, 0, -0.1], 1, 0])
    b.spine[1] += 0.14 * m * bump(u, 0.35, 0.55, 1, s)
  },
  wear(b, u, s, m, a) {
    const e = held(u, s, 0.5, 0.5)
    b.arm(0, e, a.thing === 'coat' ? shift(at.clasp, 0.06, 0.06, -0.06) : at.crowning)
    b.head[0] += 0.12 * bump(u, 0.4, 0.8, 1.1, 1.6)
    b.spine[0] -= 0.05 * bump(u, s - 0.9, s - 0.5, s - 0.1, s)
  },
  doff(b, u, s, m) {
    b.arm(0, held(u, s, 0.45, s - 1), at.crowning)
    b.arm(m, 0.5 * bump(u, s - 1, s - 0.6, s - 0.3, s), at.open)
    b.head[0] += 0.14 * bump(u, 0.5, 0.85, 1.1, 1.6)
  },
  // The last three belong to music.
  sing(b, u, s, m, a) {
    const e = held(u, s, 0.5, 0.6), beat = u / (a.pulse || 0.5)
    b.arm(m, e, shift(at.open, 0.05 * sin(0.7 * beat), 0.1 + 0.05 * cos(0.78 * beat), 0))
    b.arm(-m, 0.9 * e, at.heart)
    b.spine[2] += 0.03 * sin(PI * 0.5 * beat) * e
    b.head[0] -= 0.05 * e
    b.smile += 0.3 * e
  },
  dance(b, u, s, m, a) {
    const e = held(u, s, 0.3, 0.4), pulse = a.pulse || 0.3
    const beat = u / (pulse * (pulse < 0.18 ? 3 : 2))
    b.hop = e * sin(PI * beat)
    b.arm(1, 0.9 * e, beat % 8 < 4 ? at.high : shift(at.side, 0.02, 0.1, 0.02))
    b.arm(-1, 0.9 * e, beat % 8 < 4 ? shift(at.side, 0.02, 0.1, 0.02) : at.high)
    b.spine[1] += 0.2 * b.hop
    b.smile += 0.9 * e
  },
}
const footwork = ['bow', 'peep', 'double', 'start', 'stamp', 'stumble']

const point = new Vector3(), joint = new Vector3(), hipSet = new Vector3()

// Legs that are placed on purpose: a knee to the ground, a foot drawn back, a
// hop. Each shoe is moved from where it rests to where it is wanted.
function legs(p, { k, drop, rear, front = 0, lift = 0, pitch = 0, knee = 0, hop = 0 }) {
  const { actor } = p, { hips, limbs, L } = actor
  const back = p.side
  hips.position.y -= drop * k + 0.04 * abs(hop)
  if (knee) hips.position.y = lerp(hips.position.y, L + 0.083 - limbs[0].thigh.position.y, knee)
  hips.position.x -= 0.07 * hop
  for (const { d, thigh, knee: bend, ankle, restX, restZ, toeOut } of limbs) {
    const behind = d === back, rise = max(0, d * hop)
    const x = restX
    let y = 0.079 + (behind ? lift * k : 0) + 0.1 * rise
    let z = restZ + (behind ? rear : front) * k + 0.13 * rise
    let tip = behind ? pitch * k : 0
    if (knee) {
      y = lerp(y, behind ? 0.092 : 0.079, knee)
      z = lerp(z, behind ? -L * 0.97 : L * 0.95, knee)
      tip = lerp(tip, behind ? 1.2 : 0, knee)
    }
    hipJoint(hips, thigh, joint)
    bendLeg(hips, thigh, bend, x - joint.x, joint.y - y, z - joint.z, L)
    aimShoe(thigh, bend, ankle, tip, toeOut * (1 - 0.7 * knee), 0, hips)
  }
}

// Sets one player for this moment. `clock` runs on, `things` moves whatever is
// in their hands afterwards, and `heard` is told of each footfall.
export function perform(p, other, clock, dt, heard) {
  const { actor, style } = p, { root, spine, head, limbs } = actor
  root.visible = p.on
  if (!p.on) {
    p.body.feet = null
    return null
  }
  p.acts = p.acts.filter((a) => clock - a.t < a.s)
  const moving = p.v > 0.14
  // The far foot steps back, and the hand further from the yard gestures, so
  // that neither hides the player.
  if (!p.kneel) p.side = sin(p.yaw) >= 0 ? -1 : 1
  const free = !p.hands[-p.side] ? -p.side : !p.hands[p.side] ? p.side : -p.side
  const b = {
    p, arms: [], spine: [0, 0, 0], head: [0, 0, 0], brow: 0, smile: 0, jaw: 0, lift: 0, toward: 0, still: 0,
    shown: 0, level: 0, tip: 0, glance: 0, hop: 0, gaze: p.watch, legs: null, world: [],
    arm(d, amount, target) {
      if (amount <= 0.004) return
      if (!d) return b.arm(1, amount, target), b.arm(-1, amount, target)
      b.arms.push([d, amount, target])
    },
    sided: (x) => (abs(x) > 0.08 ? sign(x) : 0),
    near: () => sign(sin(atan2(other.x - p.x, other.z - p.z) - p.yaw)) || 1,
    // Where a pointing arm goes: at the other, at the gallery, or out over the yard.
    towards(far) {
      const a = other.on && p.watch === 'other' ? angle(atan2(other.x - p.x, other.z - p.z) - p.yaw) : p.side * -0.75
      return [far * sin(clamp(a, -1.5, 1.5)), other.above ? 0.2 : 0.02, far * max(0.25, cos(a))]
    },
    // Both players put a hand to the same place between them.
    reach(amount, high, bob) {
      if (amount <= 0.004) return
      const d = b.hand || b.near()
      b.world.push([d, amount, (p.x + other.x) / 2, high + bob, (p.z + other.z) / 2])
    },
    // Bends to a table or to the ground.
    stoop(u, s, a) {
      const e = held(u, s, 0.55, 0.5)
      const spot = a.at || [p.x + 0.4 * sin(p.yaw), 0, p.z + 0.4 * cos(p.yaw)]
      const low = 1 - smoothstep(spot[1], 0.1, 0.75)
      b.spine[0] += (0.2 + 0.45 * low) * e
      if (low > 0.1) b.legs = { k: e, drop: 0.24 * low, rear: -0.2 * low, lift: 0.05 * low, pitch: 0.6 * low }
      b.world.push([b.hand || free, e, spot[0], spot[1] + 0.12, spot[2]])
      b.gaze = e > 0.2 ? 'paper' : b.gaze
    },
  }
  for (const a of p.acts) {
    const u = clock - a.t
    if (u < 0) continue
    if (moving && footwork.includes(a.act)) continue
    b.hand = a.hand
    business[a.act]?.(b, u, a.s, a.hand || free, a)
  }

  // --- Where they are
  const seat = p.seat && p.sit > 0 ? p.seat : null
  const k = smoothstep(p.sit, 0, 1)
  let { x, z } = p
  if (seat && p.from) {
    x = lerp(p.from[0], seat[0], k)
    z = lerp(p.from[1], seat[1], k)
  }
  if (b.toward && other.on) {
    const d = hypot(other.x - x, other.z - z) || 1
    x += ((other.x - x) / d) * b.toward
    z += ((other.z - z) / d) * b.toward
  }
  const last = root.position
  const vx = dt ? (x - last.x) / dt : 0, vz = dt ? (z - last.z) / dt : 0
  p.base = p.floor.position.y = p.above ? gallery : deck
  root.position.set(x, seat ? seatRise[seat[3]] * k : 0, z)
  root.rotation.y = p.yaw

  // --- Where they look
  const eye = p.base + root.position.y + actor.eyeHeight
  let yaw = 0, pitch = 0
  const to = (tx, ty, tz) => {
    yaw = angle(atan2(tx - x, tz - z) - p.yaw)
    pitch = atan2(ty - eye, hypot(tx - x, tz - z))
  }
  const roam = clock * 0.31 + (p.id.length * 1.7)
  if (b.gaze === 'other' && other.on) to(other.x, other.base + other.actor.root.position.y + other.actor.eyeHeight * (1 - 0.3 * max(other.sit, other.kneel)), other.z)
  else if (b.gaze === 'other' && other.within) to(other.within[0], deck + 1.5, other.within[1])
  else if (b.gaze === 'yard' || b.gaze === 'other') to(2.6 * sin(roam) + 0.9 * sin(2.3 * roam), 1.9 + 1.5 * max(0, sin(roam * 0.83)), 5.5)
  else if (b.gaze === 'away') (yaw = 0.2 * p.side), (pitch = -0.1)
  else if (b.gaze === 'down') pitch = -0.55
  else if (b.gaze === 'up') pitch = 0.6
  else if (b.gaze === 'paper') pitch = -0.62
  else if (b.gaze === 'about') (yaw = b.glance), (pitch = -0.05)
  if (p.walk && p.walk.turn && moving && b.gaze === p.watch && !p.say) (yaw *= 0.35), (pitch *= 0.5)
  yaw = clamp(yaw, -1.2, 1.2)

  // --- The figure's own movement
  const speaking = p.say && clock - p.say.t < p.say.s
  actor.say = speaking ? p.say.line : null
  for (const d of [-1, 1]) {
    if (p.hands[d]) actor.holds[d] = 'prop'
    else if (p.free[d]) actor.holds[d] = p.free[d]
    else delete actor.holds[d]
  }
  const face = {}
  if (abs(b.brow) > 0.05) face.brow = clamp(b.brow, -2.6, 3.4) * style
  if (abs(b.smile) > 0.03) face.smile = 0.16 + clamp(b.smile, -0.9, 1.1)
  if (b.jaw > 0.05 && !speaking) face.jaw = b.jaw
  const planted = p.sit < 0.02 && p.kneel < 0.02 && !b.legs && !b.hop
  // The walk keeps its feet on the boards, so its clock comes from them.
  actor.update(clock, dt, moving ? hypot(vx, vz) : 0, p.sit > 0.001 ? 'sit' : 'idle', planted ? p.body.feet?.phase : undefined, {
    planted: planted && !!p.body.feet, seated: k, bench: true, look: { yaw, pitch }, speaking, ...face,
  })
  Object.assign(p.body, { vx, vz, speed: hypot(vx, vz), clock, run: 0, hit: 0, dip: 0, lap: max(k, smoothstep(p.kneel, 0, 1)) })
  if (planted) {
    if (plantFeet(actor, p.body, dt).step && moving) heard?.(p)
  } else {
    p.body.feet = null
    if (p.kneel > 0) legs(p, { k: 0, drop: 0, rear: 0, knee: smoothstep(p.kneel, 0, 1) })
    else if (p.sit < 0.02) legs(p, { ...(b.legs || { k: 0, drop: 0, rear: 0 }), hop: b.hop })
  }
  spine.rotation.x += b.spine[0]
  spine.rotation.y += b.spine[1]
  spine.rotation.z += b.spine[2]
  head.rotation.x += b.head[0] * (0.7 + 0.3 * style)
  head.rotation.y += b.head[1]
  head.rotation.z += b.head[2]
  // A skirt falls over the knees of somebody sitting. A man's long gown lies
  // open there and keeps the shape it was cut to.
  if (p.sit < 0.02 || actor.profile.female) drape(actor, p.body, dt)
  else if (p.body.cloth) {
    undrape(actor)
    p.body.cloth = null
  }
  if (b.lift) for (const { shoulder } of limbs) shoulder.position.y += b.lift

  // --- The hands
  const pose = (limb, amount, [where, out, fingers, palm, curl, spread]) => {
    place(limb, amount, where, out, fingers, palm)
    limb.grasp?.(lerp(limb.curl ?? 0.6, curl, amount), spread * amount)
  }
  for (const limb of limbs) {
    const thing = p.hands[limb.d]
    if (thing) pose(limb, 1, gripFor(thing, p.wayOf(thing)))
    for (const [d, amount, target] of b.arms) if (d === limb.d) pose(limb, amount, target)
    const mine = b.world.filter(([d]) => d === limb.d)
    if (!mine.length) continue
    spine.updateWorldMatrix(true, false)
    for (const [, amount, tx, ty, tz] of mine) {
      spine.worldToLocal(point.set(tx, p.base + ty, tz))
      const dx = point.x - limb.shoulder.position.x, dy = point.y - limb.shoulder.position.y, dz = point.z
      const d = hypot(dx, dy, dz) || 1
      // The wrist stops short of what the fingers take hold of.
      hipSet.set(dx / d, dy / d, dz / d)
      const flip = limb.d
      pose(limb, amount, [
        [(point.x - 0.08 * hipSet.x) * flip, point.y - 0.08 * hipSet.y, point.z - 0.08 * hipSet.z],
        elbowDown, [hipSet.x * flip, hipSet.y, hipSet.z], [-0.95, 0.2, -0.1], 0.6, 0,
      ])
    }
  }
  return b
}
