// Will's satchel as a weight on a strap.
//
// The bag is one rigid body in the axes of the place, hung by two points of
// a strap that goes over the far shoulder. It has its own speed and turn,
// so it is left behind when he starts, runs on when he stops, swings wide
// round a corner, lifts off the hip in a jump and comes down after he does.
// The hips, the thighs and the ground stop it. The figure's update sets the
// bag where it rests; `hang` runs after every other change to the pose, and
// leaves the bones where the weight has gone.
//
// All lengths here are the figure's own (before `root.scale`).
import { Quaternion, Vector3 } from 'three'
import { S } from '../settings.js'

const { abs, min, max, sqrt, exp, sin, cos } = Math
const clamp = (x, a, b) => min(b, max(a, x))
const V = () => new Vector3(),
  Q = () => new Quaternion()

// Half the bag's length, height and depth, and the points of its inner face
// that can touch the body.
const wide = 0.118, tall = 0.092, deep = 0.044
const face = []
for (const x of [-0.85, 0, 0.85]) for (const y of [-0.95, -0.1, 0.8]) face.push(new Vector3(x * wide, y * tall, deep))
const corners = []
for (const x of [-1, 1]) for (const y of [-1.1, 1]) for (const z of [-1, 1]) corners.push(new Vector3(x * wide, y * tall, z * deep))
// Where the strap takes the weight, at the two ends of the top edge.
const rings = [new Vector3(-0.105, 0.085, 0), new Vector3(0.105, 0.085, 0)]

// A bag of books and papers against leather and wool. Mass is 1.
const inertia = 1 / 0.013
const give = 0.0011, // stretch of the strap, metres for each newton
  rub = 0.15,
  // He starts, stops and jumps several times harder than a man can. The bag
  // feels this much of it, level and upright; the rest carries it along.
  level = 0.34,
  rise = 0.33

const scratch = { a: V(), b: V(), c: V(), d: V(), e: V(), f: V(), g: V(), n: V(), r: V(), q: Q(), k: Q() }
const up = new Vector3(0, 1, 0)

// The frame of the hips and the chest, in the place's axes and the figure's
// own unit.
function frames(actor, out) {
  const { root, hips, spine } = actor
  const k = 1 / root.scale.y
  out.k = k
  out.hipQ.copy(root.quaternion).multiply(hips.quaternion)
  out.hipP.copy(hips.position).applyQuaternion(root.quaternion).addScaledVector(root.position, k)
  out.chestQ.copy(out.hipQ).multiply(spine.quaternion)
  for (let i = 0; i < 2; i++) {
    const { thigh } = actor.limbs[i]
    out.thigh[i].copy(thigh.position).applyQuaternion(out.hipQ).add(out.hipP)
    scratch.k.copy(out.hipQ).multiply(thigh.quaternion)
    out.knee[i].set(0, -actor.L, 0).applyQuaternion(scratch.k).add(out.thigh[i])
  }
  return out
}
const frame = () => ({
  k: 1, hipQ: Q(), hipP: V(), chestQ: Q(), thigh: [V(), V()], knee: [V(), V()], hook: [V(), V()],
})

function begin(actor) {
  const { satchel } = actor
  const restP = satchel.position.clone(),
    restQ = Q().setFromEuler(satchel.rotation)
  // The strap goes up over the far shoulder. The hooks stand for the points
  // it hangs from: above the bag, and far enough into the body that the
  // weight lies against the hip.
  const out = V().set(0, 0, -1).applyQuaternion(restQ).setY(0).normalize()
  const along = V().set(1, 0, 0).applyQuaternion(restQ).setY(0).normalize()
  const hooks = rings.map((r) => {
    const top = r.clone().applyQuaternion(restQ).add(restP)
    return top.addScaledVector(out, -0.17).addScaledVector(along, -0.36 * r.x).addScaledVector(up, 0.42)
  })
  // The strap is cut a little short, for what the weight stretches it.
  const reach = hooks.map((h, i) => h.distanceTo(rings[i].clone().applyQuaternion(restQ).add(restP)) - 0.015)
  // The girth of the hips under the bag, through the point it rests on.
  const touch = V().set(0, 0, deep).applyQuaternion(restQ).add(restP)
  const girthX = max(0.18, abs(touch.x) * 1.6)
  const girthZ = abs(touch.z) / sqrt(1 - (touch.x / girthX) ** 2)
  return {
    restP, restQ, hooks, reach, girthX, girthZ,
    x: V(), v: V(), q: Q(), w: V(), xp: V(), qp: Q(),
    now: frame(), was: frame(), mid: frame(),
    hipV: V(), hipW: V(), rootAt: V(), rootV: V(), lastV: V(),
    flap: 0, flapV: 0, pen: [0, 0, 0, 0],
    knock: 0, live: false,
  }
}

// Put the bag at rest against the hip, with the hip's own speed.
function place(b, f) {
  b.q.copy(f.hipQ).multiply(b.restQ)
  b.x.copy(b.restP).applyQuaternion(f.hipQ).add(f.hipP)
  b.v.set(0, 0, 0)
  b.w.set(0, 0, 0)
  b.flap = b.flapV = b.knock = 0
  b.pen.fill(0)
}

// Move and turn the body by a push p at arm r from its middle.
function push(b, r, p) {
  b.x.add(p)
  const t = scratch.g.crossVectors(r, p).multiplyScalar(inertia)
  turnBy(b.q, t.x, t.y, t.z)
}
function turnBy(q, x, y, z) {
  const { x: qx, y: qy, z: qz, w: qw } = q
  q.set(
    qx + 0.5 * (x * qw + y * qz - z * qy),
    qy + 0.5 * (y * qw + z * qx - x * qz),
    qz + 0.5 * (z * qw + x * qy - y * qx),
    qw - 0.5 * (x * qx + y * qy + z * qz),
  ).normalize()
}
// The body's weight as felt at arm r along n.
function ease(r, n) {
  const t = scratch.f.crossVectors(r, n)
  return 1 + inertia * t.lengthSq()
}

// A point of the bag found `depth` inside something, whose surface faces n
// and moves by `carried` in this step.
function contact(b, r, n, depth, carried, h) {
  const load = depth / ease(r, n)
  push(b, r, scratch.e.copy(n).multiplyScalar(load))
  // Leather on wool: some of the slide along the surface is held.
  const slide = scratch.d.copy(b.x).add(scratch.c.copy(r)).sub(b.xp).sub(scratch.c.copy(b.arm).applyQuaternion(b.qp))
  slide.sub(carried).addScaledVector(n, -slide.dot(n))
  const length = slide.length()
  if (length > 1e-7) {
    slide.multiplyScalar(-min(1, (rub * load) / length) / ease(r, scratch.c.copy(slide).divideScalar(length)))
    push(b, r, slide)
  }
  b.hit = max(b.hit, depth / h)
}

// How far a point is inside the hips and trunk, in the frame of the hips.
// The trunk narrows at the waist and widens to the ribs. Sets n.
function trunk(b, p, n) {
  if (p.y < -0.27 || p.y > 0.58) return 0
  const waist = 1 - 0.09 * exp(-(((p.y - 0.13) / 0.075) ** 2)) + 0.05 * clamp((p.y - 0.2) / 0.15, 0, 1) -
    0.2 * clamp((-0.1 - p.y) / 0.17, 0, 1)
  const a = b.girthX * waist, c = b.girthZ * waist
  const x = p.x / a, z = p.z / c
  const f = x * x + z * z
  if (f >= 1) return 0
  n.set(x / a, 0, z / c)
  const slope = n.length()
  if (slope < 1e-4) return 0
  n.divideScalar(slope)
  return (1 - f) / (slope * (1 + sqrt(max(0.01, f))))
}

function solve(b, h, o) {
  const f = b.mid
  const { a, c, n, r, q } = scratch
  b.xp.copy(b.x)
  b.qp.copy(b.q)
  b.v.y -= o.g * h
  // The air, or the river, slows it against the water it lies in.
  const drag = exp(-o.drag * h)
  b.v.x = o.flow.x + (b.v.x - o.flow.x) * drag
  b.v.y *= drag
  b.v.z = o.flow.z + (b.v.z - o.flow.z) * drag
  // The strap wraps around the doublet. Damp the slip against the hip
  // at the bag's centre, including the hip's motion through a turn.
  a.copy(b.restP).applyQuaternion(f.hipQ)
  c.crossVectors(b.hipW, a).add(b.hipV).sub(b.v)
  b.v.addScaledVector(c, 1 - exp(-o.friction * h))
  b.w.lerp(b.hipW, 1 - exp(-33 * h))
  b.x.addScaledVector(b.v, h)
  turnBy(b.q, b.w.x * h, b.w.y * h, b.w.z * h)

  // The strap only pulls, and leather gives a little.
  let taut = 0
  for (let i = 0; i < 2; i++) {
    r.copy(rings[i]).applyQuaternion(b.q)
    n.copy(f.hook[i]).sub(b.x).sub(r)
    const length = n.length()
    const over = length - b.reach[i]
    if (over <= 0) continue
    taut++
    n.divideScalar(length)
    push(b, r, a.copy(n).multiplyScalar(over / (ease(r, n) + give / (h * h))))
  }
  // The rest of the strap lies round his back and chest and holds the bag
  // to its side of him, harder the further it goes. Leather does not like
  // to be twisted either.
  a.copy(b.restP).applyQuaternion(f.hipQ).add(f.hipP).sub(b.x)
  const gone = a.length()
  b.x.addScaledVector(a, max(92 * h * h, 1 - 0.16 / max(0.001, gone)))
  q.copy(f.hipQ).multiply(b.restQ).multiply(scratch.k.copy(b.q).invert())
  const twist = (q.w < 0 ? -2 : 2) * 432 * h * h
  turnBy(b.q, q.x * twist, q.y * twist, q.z * twist)
  // The hips and trunk, then each thigh as it swings.
  q.copy(f.hipQ).invert()
  for (const p of face) {
    r.copy(p).applyQuaternion(b.q)
    a.copy(b.x).add(r).sub(f.hipP)
    c.copy(a).applyQuaternion(q)
    const depth = trunk(b, c, n)
    if (!(depth > 0)) continue
    n.applyQuaternion(f.hipQ)
    b.arm = p
    contact(b, r, n, depth, a.crossVectors(b.hipW, a).add(b.hipV).multiplyScalar(h), h)
  }
  for (let i = 0; i < 2; i++) {
    const from = f.thigh[i], axis = scratch.b.copy(f.knee[i]).sub(from)
    const span = axis.lengthSq()
    for (const p of face) {
      r.copy(p).applyQuaternion(b.q)
      a.copy(b.x).add(r).sub(from)
      const t = clamp(a.dot(axis) / span, 0, 1)
      n.copy(a).addScaledVector(axis, -t)
      const gap = n.length(), size = 0.1 - 0.03 * t
      if (gap >= size || gap < 1e-5) continue
      n.divideScalar(gap)
      b.arm = p
      contact(b, r, n, 0.7 * (size - gap), a.copy(b.hipV).multiplyScalar(h), h)
    }
  }
  // In a roll, or when he sits, the bag comes down on the ground.
  if (b.x.y < o.ground + 0.18)
    for (const p of corners) {
      r.copy(p).applyQuaternion(b.q)
      const depth = o.ground + 0.004 - b.x.y - r.y
      if (depth <= 0) continue
      b.arm = p
      contact(b, r, n.copy(up), depth, a.set(0, 0, 0), h)
    }

  // A collision can lift one corner in a single step. The two rings
  // limit that twist and keep the resulting spin from feeding back.
  const rest = scratch.k.copy(f.hipQ).multiply(b.restQ)
  const angle = b.q.angleTo(rest)
  if (angle > 0.36) b.q.slerp(rest, 1 - 0.36 / angle)
  b.v.copy(b.x).sub(b.xp).divideScalar(h)
  q.copy(b.qp).invert().premultiply(b.q)
  const s = (q.w < 0 ? -2 : 2) / h
  b.w.set(q.x * s, q.y * s, q.z * s).sub(b.hipW).clampLength(0, 4.2).add(b.hipW)
  // The strap creaks: it takes a little out of the bounce.
  if (taut === 2) {
    n.copy(f.hook[0]).add(f.hook[1]).multiplyScalar(0.5).sub(b.x).normalize()
    a.copy(b.v).sub(b.hipV)
    b.v.addScaledVector(n, -a.dot(n) * (1 - exp(-9 * h)))
  }
}

const o = { g: 9.81, drag: 0.5, ground: -1e9, flow: V(), friction: 10, air: false }
const deltaP = V(), deltaQ = Q()

// Move the bag on by dt, and set the bones of the bag, its flap, its quill
// and the two ends of the strap.
//
//   ground  the height of the ground under Will
//   fall    the pull on him in the air, which is stronger than nature's
//   water   the height of the water he swims in
//   hand    0 to 1, how firmly his own hand has hold of the bag
export function hang(actor, dt, { ground = -1e9, fall = 0, water = null, hand = 0 } = {}) {
  if (!actor.satchel) return null
  const { satchel } = actor
  let b = actor.bag
  if (!b) b = actor.bag = begin(actor)
  const loose = S.motion.satchel
  // The pose the update and the grips have asked for.
  const asked = deltaP.copy(satchel.position),
    askedQ = deltaQ.copy(satchel.quaternion)
  frames(actor, b.now)
  const f = b.now
  const support = scratch.q.slerpQuaternions(f.hipQ, f.chestQ, 0.74)
  for (let i = 0; i < 2; i++) f.hook[i].copy(b.hooks[i]).applyQuaternion(support).add(f.hipP)
  const jump = b.live ? f.hipP.distanceTo(b.was.hipP) : Infinity
  const moved = !(dt > 0 && dt < 0.2) || jump > 0.9
  const reversed = !moved && abs(f.hipQ.dot(b.was.hipQ)) < 0.92
  const reset = moved || reversed
  if (reset) {
    // Set down somewhere else: he arrives with the bag hanging still.
    place(b, f)
    copyFrame(b.was, f)
    b.live = true
    b.hipV.set(0, 0, 0)
    if (moved) dt = 1 / 60
  }
  const was = b.was, mid = b.mid
  b.hipV.copy(f.hipP).sub(was.hipP).divideScalar(dt)
  scratch.q.copy(was.hipQ).invert().premultiply(f.hipQ)
  const s = (scratch.q.w < 0 ? -2 : 2) / dt
  b.hipW.set(scratch.q.x * s, scratch.q.y * s, scratch.q.z * s)
  const wet = water != null && b.x.y < water * f.k + 0.04
  o.g = (wet ? -1.6 : 9.81) * f.k
  o.drag = wet ? 5.5 : 0.55
  // Never above his feet, whatever the caller took for the ground.
  o.ground = min(ground, actor.root.position.y) * f.k
  // Carry it along with the change in his pace.
  const root = scratch.a.copy(actor.root.position).multiplyScalar(f.k)
  const pace = scratch.b.copy(root).sub(b.rootAt).divideScalar(dt)
  b.rootAt.copy(root)
  o.air = !!fall && !wet
  // As he brakes the bag slips forward around his hip. In flight it
  // lifts clear of the coat and loses less of its momentum to friction.
  const brake = reset ? 0 : clamp((Math.hypot(b.rootV.x, b.rootV.z) - Math.hypot(pace.x, pace.z)) / (24 * dt), 0, 1)
  // The back of the bag rides with the turning pelvis between strides.
  // Let it slip when he brakes or leaves the ground.
  o.friction = o.air ? 6 : 11 - 7 * brake
  if (!reset) {
    const along = 1 - min(1, (level + 0.37 * brake) * max(1, loose)), lift = 1 - min(1, rise * max(1, loose))
    b.v.x += along * clamp(pace.x - b.rootV.x, -4, 4)
    b.v.z += along * clamp(pace.z - b.rootV.z, -4, 4)
    // In the air both of them fall, he the faster.
    b.v.y += o.air ? lift * (pace.y - b.rootV.y) : clamp(lift * (pace.y - b.rootV.y), -5, 5)
    if (o.air) o.g *= 1 - lift
    b.rootV.copy(pace)
  } else if (reversed) b.rootV.copy(pace).clampLength(0, 8)
  else b.rootV.set(0, 0, 0)
  b.lastV.copy(b.v)
  b.hit = 0
  const substeps = max(3, Math.ceil(dt * 300))
  const h = dt / substeps
  for (let i = 1; i <= substeps; i++) {
    const t = i / substeps
    mid.hipP.lerpVectors(was.hipP, f.hipP, t)
    mid.hipQ.slerpQuaternions(was.hipQ, f.hipQ, t)
    for (let j = 0; j < 2; j++) {
      mid.hook[j].lerpVectors(was.hook[j], f.hook[j], t)
      mid.thigh[j].lerpVectors(was.thigh[j], f.thigh[j], t)
      mid.knee[j].lerpVectors(was.knee[j], f.knee[j], t)
    }
    solve(b, h, o)
  }
  // However hard he is thrown about, the strap still holds it.
  const far = scratch.a.copy(b.x).sub(f.hipP).length()
  if (!(far < 1.1)) place(b, f)
  copyFrame(was, f)
  b.knock = b.hit

  // Into the frame of the hips, where the bone is.
  const back = scratch.q.copy(f.hipQ).invert()
  satchel.position.copy(b.x).sub(f.hipP).applyQuaternion(back)
  satchel.quaternion.copy(back).multiply(b.q)
  const hold = max(clamp(hand, 0, 1), 1 - min(1, loose))
  if (hold > 0) {
    satchel.position.lerp(asked, hold)
    satchel.quaternion.slerp(askedQ, hold)
  }
  // What his hand holds stops swinging.
  if (hand > 0) {
    const slow = exp(-9 * hand * dt)
    b.v.sub(b.hipV).multiplyScalar(slow).add(b.hipV)
    b.w.multiplyScalar(slow)
  }
  flutter(actor, b, dt, loose)
  // A sudden reversal changes his heading but can leave him running.
  // Resume from the new velocity so the next frame sees no false start.
  if (reversed) b.v.add(b.rootV)
  fitStrap(actor)
  return b
}
function copyFrame(to, from) {
  to.k = from.k
  to.hipP.copy(from.hipP)
  to.hipQ.copy(from.hipQ)
  to.chestQ.copy(from.chestQ)
  for (let i = 0; i < 2; i++) {
    to.hook[i].copy(from.hook[i])
    to.thigh[i].copy(from.thigh[i])
    to.knee[i].copy(from.knee[i])
  }
}

// The flap hinges at the top edge and hangs over the outer face. It opens
// when the bag is snatched away from under it, and claps shut. The quill
// bends the other way from every jerk of the bag.
function flutter(actor, b, dt, loose) {
  const pull = scratch.a.copy(b.v).sub(b.lastV).divideScalar(-dt)
  pull.y -= o.g
  pull.clampLength(0, 70).applyQuaternion(scratch.q.copy(b.q).invert())
  const { flap } = actor
  const n = max(2, Math.ceil(dt * 180))
  for (let i = 0; i < n; i++) {
    const h = dt / n
    // Outward is -z, and down is -y along the leather.
    const swing = (o.air ? 12.5 : 3) * (-pull.z * cos(b.flap) + pull.y * sin(b.flap)) - 82 * b.flap
    b.flapV = (b.flapV + swing * h) * exp(-14 * h)
    b.flap += b.flapV * h
    if (b.flap < 0) {
      b.flap = 0
      b.flapV *= -0.24
    } else if (b.flap > 0.74) {
      b.flap = 0.74
      b.flapV *= -0.1
    }
    for (let j = 0; j < 2; j++) {
      const want = clamp((j ? 0.005 * pull.x : -0.005 * pull.z), -0.12, 0.12)
      b.pen[2 + j] += (640 * (want - b.pen[j]) - 35 * b.pen[2 + j]) * h
      b.pen[j] = clamp(b.pen[j] + b.pen[2 + j] * h, -0.4, 0.4)
    }
  }
  if (flap) flap.rotation.x = min(1, loose) * b.flap
  if (actor.pen) {
    actor.pen.rotation.x += min(1, loose) * b.pen[0]
    actor.pen.rotation.z += min(1, loose) * b.pen[1]
  }
}

// Measure along the fitted leather. The rows are closer together at the
// shoulder and waist, so weighting by row number leaves a kink at each bend.
export function bindStrap({ part, at, weigh }, spine, leather, { rows, columns, front, back }) {
  const weights = []
  const ends = rings.map((ring, side) => {
    const start = side ? back : front, step = side ? 1 : -1
    const tip = side ? rows - 1 : 0
    const point = i => at(leather, i * columns + 6)
    const base = point(start), home = point(tip)
    const name = side ? 'back' : 'front'
    const end = part(spine, home.x, home.y, home.z, 'Strap end ' + name)
    const bow = part(spine, 0, 0, 0, 'Strap bow ' + name)
    let last = base, length = 0
    for (let i = start + step; i !== tip + step; i += step) {
      const p = point(i)
      length += last.distanceTo(p)
      weights[i] = length
      last = p
    }
    for (let i = start + step; i !== tip + step; i += step) {
      const t = weights[i] / length
      weights[i] = [[end, t], [bow, t * (1 - t)]]
    }
    const span = home.clone().sub(base)
    return { ring, end, bow, base, home, span, axis: span.clone().normalize() }
  })
  weigh(leather, i => weights[Math.floor(i / columns)])
  return ends
}

// A pull on either ring travels to the shoulder or round the ribs. Work
// in the doublet's frame, including when the hips turn under the chest.
// Use the same fit in the lab and after the bag has swung in the street.
export function fitStrap({ satchel, strapEnds, spine }) {
  const chest = scratch.q.copy(spine.quaternion).invert()
  for (const { ring, end, bow, base, home, span, axis } of strapEnds) {
    end.position.copy(ring).applyQuaternion(satchel.quaternion).add(satchel.position).applyQuaternion(chest)
    const direction = scratch.a.copy(end.position).sub(base).normalize()
    end.quaternion.setFromUnitVectors(axis, direction)
    // Turn the width of the strip with the pull. Undo the sweep of the
    // long axis about the end so the centre line stays taut.
    bow.position.copy(span).applyQuaternion(end.quaternion).sub(span)
    const move = scratch.b.copy(end.position).sub(home)
    if (ring.x > 0) {
      // The shoulder blade supports the leather as the bag comes in.
      // A lifted bag gives it a little slack over the hollow of the back.
      bow.position.z -= 0.9 * max(0, move.z) + 0.48 * clamp(move.y, 0, 0.075)
    } else {
      // The front length slides round the waist, close to the belt.
      bow.position.x -= 1.25 * move.x
      bow.position.y -= 0.83 * move.y
      bow.position.z -= 0.8 * move.z
    }
  }
}
