// What the animals do while Will looks at them, so that the words are true
// of them: a sheep chews, a cow lows after her calf, a cat tries the water.
//
// Each scene makes an understudy of the animal (understudy.js) and moves it
// on from what the one in the street was doing. An act is given the model,
// its named bones and the time, and turns the bones a little further.
import { Quaternion, Euler, BufferGeometry, BufferAttribute, Float32BufferAttribute, Mesh, MeshPhongMaterial, DoubleSide } from 'three'
import { understudy, toward } from './understudy.js'
import { stand, eyeEdge } from './pen.js'
import { willsArm } from './hand.js'
import { LEFT, RIGHT, V } from './act.js'
import { track } from '../../creatures/tether.js'
import { fishBowl, crumbs, clear } from './scraps.js'
import { brokenLoaf } from './goods.js'
import { inTheSky } from '../../river.js'
import { walled } from '../../game/camera.js'
import { coping } from '../../south/plan.js'
import { frame as thames } from '../../world/thames.js'
import { swimmable } from '../../world/riverways.js'
import { hullContact } from '../../play/swimming.js'

const { sin, cos, PI, max, min, abs, atan2, hypot } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// Up over `a` to `b`, and down again over `c` to `d`.
const spell = (x, a, b, c, d) => ease(a, b, x) * (1 - ease(c, d, x))
const wrap = (a) => atan2(sin(a), cos(a))

// A scene for one animal. `act(o, dt)` is called each frame once the
// understudy is in place, with o = { m, model, N, t, stage, since, eye, yaw },
// where N are its bones, `t` the seconds since it came and `yaw` how far its
// watcher stands round from the way it faces, and `o.k` the seconds since the
// words about it came. `view(o, stage)` gives the
// picture, or null for the usual one.
// `ready(o)` is called once at the start: what it returns is the beast's
// `cue`, which the code that moves it in the street reads.
// `hidden` if it is not to be lit round.
function beast(act, { view = null, props = null, ready = null, hidden = false } = {}) {
  return ({ m, g, root }) => {
    const double = understudy(m.body || m.beast)
    const o = { m, g, root, beast: m.beast, model: double.body, t: 0, stage: 'thought', since: 0, eye: null, yaw: 0, data: {} }
    const cue = ready?.(o)
    if (cue) m.beast.cue = cue
    const goods = props?.(o)
    return {
      hidden,
      step(dt, s) {
        Object.assign(o, s)
        o.k = s.stage === 'thought' ? 0 : s.stage === 'like' ? s.since : 99
        double.step(dt, (model) => {
          o.model = model
          o.N = model.named
          o.t += dt
          o.yaw = wrap(atan2(s.eye[0] - model.root.position.x, s.eye[2] - model.root.position.z) - model.root.rotation.y)
          act(o, dt)
        })
        goods?.step?.(dt, o)
      },
      view: view ? (stage) => view(o, stage) : undefined,
      dispose() {
        if (o.beast) o.beast.cue = null
        for (const b of o.data.stilled || []) b.cue = null
        double.dispose()
        goods?.dispose?.()
      },
    }
  }
}

// In a pen they stand close. Any that are before her or beside her in the
// picture walk to where they will not be, behind her or off to one side.
function makeWay(o) {
  const b = o.beast, pen = b.pen || b.area, pig = b.kind === 'pig'
  if (!pen) return
  const a = o.data.at.bearing, dx = sin(a), dz = cos(a)
  const off = (x, z) => {
    const along = (x - b.x) * dx + (z - b.z) * dz, side = (x - b.x) * dz - (z - b.z) * dx
    // A pig is longer, and loose in the street.
    return pig ? along < -1.05 || side < -1.75 || side > 2.2 : along < -0.75 || side < -1.25 || side > 1.8
  }
  const taken = [[b.x, b.z]]
  const free = (x, z) => taken.every(([u, v]) => hypot(u - x, v - z) > (pig ? 0.8 : 0.62))
  for (const m of o.data.stilled) if (off(m.x, m.z)) taken.push([m.x, m.z])
  for (const m of o.data.stilled) {
    if (off(m.x, m.z)) continue
    let best = null
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
      const x = lerp(pen[0], pen[1], i / 8), z = lerp(pen[2], pen[3], j / 8)
      if (!off(x, z) || !free(x, z)) continue
      const far = hypot(x - m.x, z - m.z)
      if (!best || far < best.far) best = { x, z, far }
    }
    if (!best) continue
    m.cue = { to: [best.x, best.z] }
    taken.push([best.x, best.z])
  }
}

// ---- Turning a head on a jointed neck.

// Turn the head `yaw` round and `pitch` down from where it was, shared along
// the neck. `keep` holds the value from frame to frame, so that it moves
// there and does not jump.
function turn(o, yaw, pitch, dt, rate = 3.2) {
  const d = o.data, N = o.N
  d.yaw = toward(d.yaw ?? 0, yaw, rate, dt)
  d.pitch = toward(d.pitch ?? 0, pitch, rate, dt)
  N.neck.rotation.y = d.yaw * 0.42
  if (N.nape) N.nape.rotation.y = d.yaw * 0.33
  N.head.rotation.y = d.yaw * (N.nape ? 0.25 : 0.58)
  N.head.rotation.x += d.pitch
}
// The jaw let down by `open` radians and pushed to one side.
function mouth(o, open, side = 0) {
  const { N, model } = o
  const at = (model.jawAt ??= N.jaw.position.clone())
  N.jaw.position.copy(at)
  N.jaw.position.x += side
  N.jaw.rotation.set(open, side * 6, 0)
  if (N.gape) N.gape.rotation.x = open * 0.5
}
// The ribs fill and empty.
function breathe(o, rate, deep) {
  const k = sin(o.t * rate)
  o.N.trunk.scale.set(1 + deep * (0.5 + 0.5 * k), 1 + deep * 0.35 * (0.5 + 0.5 * k), 1)
}
const ears = (N, up, out = 0) => {
  if (N.earL) N.earL.rotation.set(0, -out, up)
  if (N.earR) N.earR.rotation.set(0, out, -up)
}

// Where the light comes from over the ground, or null with it overhead.
function light() {
  const l = hypot(inTheSky.x, inTheSky.z)
  return l > 0.15 ? [inTheSky.x / l, inTheSky.z / l] : null
}
// The others leave off walking about while he looks at this one.
function hush(o) {
  o.data.stilled = (o.beast.mates || []).filter((b) => b !== o.beast && !b.off && hypot(b.x - o.beast.x, b.z - o.beast.z) < 8)
  for (const b of o.data.stilled) b.cue = { still: true }
}

// ---- Sheep.

// Round and round: down, across to one side, and up through the middle. Now
// and then she swallows, waits, and brings up some more.
function chew(o, rate = 7.4, wide = 1) {
  const spell = 19, f = o.t % spell
  const on = ease(0.2, 0.7, f) * (1 - ease(spell - 2.6, spell - 2.2, f))
  const a = o.t * rate, way = o.data.way ??= o.model.root.id % 2 ? 1 : -1
  const down = max(0, sin(a)) * (0.85 + 0.15 * sin(o.t * 0.9))
  mouth(o, 0.2 * down * on * wide, way * on * wide * (0.0052 * sin(a - 1.05) + 0.001))
  // The whole head goes with it a little, and the ears go with the cheeks.
  o.N.head.rotation.z += way * on * 0.022 * sin(a - 0.8)
  o.N.head.rotation.x += 0.018 * on * sin(a + 0.5) - 0.09 * spell2(f - spell + 2.2)
  return on
}
const spell2 = (x) => spell(x, 0, 0.35, 0.5, 1.1)

const chewing = beast((o, dt) => {
  o.beast.cue.face = o.bearing + 0.5
  turn(o, clamp(o.yaw, -1.3, 1.3), -0.1, dt)
  chew(o)
  const flick = spell(o.t % 5.3, 3.9, 3.98, 4.06, 4.25)
  ears(o.N, 0.05 + 0.4 * flick, 0.1 + 0.05 * sin(o.t * 0.7))
  breathe(o, 1.9, 0.012)
}, {
  ready: (o) => (hush(o), (o.data.at = stand(o.beast, false, light())), makeWay(o), { face: o.data.at.bearing + 0.5 }),
  view: (o) => penned(o, { ...head(o, 0.5), bearing: o.data.at.bearing }),
})

// One of the others at least is in the picture, past her on the left. If the
// camera has come to rest where none can be seen, the nearest walks there.
function beyond(o) {
  const d = o.data, b = o.beast, pen = b.pen, c = o.bearing
  if (!pen || c === undefined) return
  const place = (m) => {
    const x = m.x - b.x, z = m.z - b.z, along = x * sin(c) + z * cos(c), side = x * cos(c) - z * sin(c)
    return [along, atan2(side, 2.4 - along)]
  }
  if (!d.sent) {
    const seen = d.stilled.some((m) => ((q) => q[0] < -0.4 && q[1] > -0.22 && q[1] < -0.09)(place(m)))
    d.sent = seen ? { done: true } : {}
    if (seen) return
    let best = null
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
      const p = { x: lerp(pen[0], pen[1], i / 12), z: lerp(pen[2], pen[3], j / 12) }, [along, round] = place(p)
      if (along > -0.7) continue
      const bad = abs(round + 0.16) + 0.05 * abs(along + 1.2) + (d.stilled.some((m) => hypot(m.x - p.x, m.z - p.z) < 0.5) ? 0.06 : 0)
      if (!best || bad < best.bad) best = { ...p, bad }
    }
    const m = best && best.bad < 0.2 && [...d.stilled].sort((u, v) => hypot(u.x - best.x, u.z - best.z) - hypot(v.x - best.x, v.z - best.z))[0]
    if (!m) return (d.sent.done = true)
    Object.assign(d.sent, { m, to: [best.x, best.z] })
    m.cue = { to: d.sent.to }
  }
  const { m, to, done } = d.sent
  if (done || (hypot(m.x - to[0], m.z - to[1]) > 0.24 && o.t < 7)) return
  d.sent.done = true
  m.cue = { still: true, face: c + (wrap(m.a - c) < 0 ? -1.9 : 1.9) }
}
// Alone among the rest: she stands on her thin legs with her back to the
// others, and is not looked at by them either.
const unbought = beast((o, dt) => {
  o.beast.cue.face = o.bearing + 0.62
  turn(o, clamp(o.yaw, -0.9, 0.9) * (0.75 + 0.25 * sin(o.t * 0.4)), 0.06 + 0.05 * sin(o.t * 0.31), dt, 1.6)
  if (o.stage !== 'thought') chew(o, 6.2, 0.55)
  ears(o.N, -0.12, 0.05)
  breathe(o, 1.7, 0.012)
  beyond(o)
}, {
  ready(o) {
    const at = (o.data.at = stand(o.beast, true, light()))
    hush(o)
    // They stand with their backs to her, or side on.
    for (const b of o.data.stilled) {
      const away = wrap(b.a - at.bearing)
      b.cue = { still: true, face: abs(away) < 1.4 ? at.bearing + (away < 0 ? -1.75 : 1.75) : b.a }
    }
    return { face: at.bearing + 0.62 }
  },
  view(o) {
    const { root, size } = o.model, p = root.position
    return penned(o, { x: p.x, y: p.y + 0.42 * size, z: p.z, foot: p.y, frame: 1.16 * size, level: 0.18, beast: true, bearing: o.data.at.bearing })
  },
})

// The fleece on her side, as thick as a hand is long.
const fleece = beast((o, dt) => {
  o.beast.cue.face = o.bearing + 1.12
  turn(o, clamp(o.yaw, -1.1, 1.1) * ease(0.5, 2.5, o.t), 0, dt, 1.5)
  chew(o, 6.6, 0.4)
  breathe(o, 1.8, 0.02)
}, {
  // Her side to him, and her head to the right of the picture.
  ready: (o) => (hush(o), (o.data.at = stand(o.beast, false, light())), makeWay(o), { face: o.data.at.bearing + 1.12 }),
  view(o, stage) {
    const { root, size } = o.model, p = root.position, a = root.rotation.y, b = o.data.at.bearing
    const on = 0.3 * size, out = 0.1 * size
    return penned(o, { x: p.x + sin(a) * on + sin(b) * out, y: p.y + 0.48 * size, z: p.z + cos(a) * on + cos(b) * out, foot: p.y, frame: (stage === 'thought' ? 0.95 : 0.64) * size, level: 0.2, beast: true, bearing: b })
  },
})

// The usual picture of a beast: its head, from a little to one side.
function head(o, wide = 1) {
  const h = o.model.named.head, { root, size } = o.model
  h.updateWorldMatrix(true, false)
  const e = h.matrixWorld.elements, p = root.position, a = root.rotation.y
  const r = o.m.r
  return { x: e[12] + sin(a) * r * 0.16, y: e[13], z: e[14] + cos(a) * r * 0.16, foot: p.y, frame: (0.5 + r * 2) * wide * (o.stage === 'thought' ? 1.3 : 1), face: a, beast: true, light: light() }
}
// Where a place `on` before its middle comes to, when it has turned to stand
// at `side` to a camera on any bearing.
const turned = (o, on, side) => (a) => [o.model.root.position.x + sin(a + side) * on, o.model.root.position.z + cos(a + side) * on]
// One in a pen is seen from inside it, or his picture is all rails.
function penned(o, v) {
  const pen = o.beast?.pen
  if (!pen || o.beast.kind !== 'sheep') return v
  return { ...v, level: max(v.level || 0, 0.16), within: [pen[0] - eyeEdge, pen[1] + eyeEdge, pen[2] - eyeEdge, pen[3] + eyeEdge] }
}

// Out in a field the camera can stand anywhere, and does best on Will's side.
const hisSide = (o) => { const a = homeward(o); return [3 * sin(a), 3 * cos(a)] }

// At pasture (src/country/flocks.js), where there is no pen. She tears the
// grass and does not chew it, and moves her nose along as she goes. A horse
// does the same with his lips.
const cropping = beast((o, dt) => {
  const f = o.t % 0.94, pull = spell(f, 0, 0.1, 0.16, 0.34), on = 1 - spell(o.t % 13, 9.6, 10, 11.4, 11.9)
  o.data.side = toward(o.data.side ?? 0, 0.34 * sin(o.t * 0.55) + 0.1 * sin(o.t * 1.7), 2, dt)
  o.N.head.rotateY(0.5 * o.data.side)
  o.N.head.rotateX(-0.15 * pull * on + 0.02 * sin(o.t * 6.7) * on)
  if (o.N.jaw) mouth(o, 0.17 * spell(f, 0.5, 0.62, 0.7, 0.86) * on)
  if (o.beast.kind === 'sheep') ears(o.N, -0.1 + 0.35 * spell(o.t % 4.7, 3.1, 3.18, 3.26, 3.4), 0.08)
}, {
  ready(o) {
    hush(o)
    for (const b of o.data.stilled) b.cue = { low: true }
    o.data.at = stand(o.beast, true, hisSide(o))
    return { low: true, face: o.data.at.bearing + 1.15 }
  },
  view(o, stage) {
    const h = o.model.named.head, { root, size } = o.model, p = root.position
    h.updateWorldMatrix(true, false)
    const e = h.matrixWorld.elements, long = o.m.r * 1.6, near = stage !== 'thought'
    // The whole of the beast, and then its head in the grass.
    const k = near ? 0.72 : 0.42, tall = o.beast.kind === 'sheep' ? 0.62 : 1.3
    return { x: p.x + (e[12] - p.x) * k, y: p.y + (near ? 0.42 : 0.5) * tall, z: p.z + (e[14] - p.z) * k, foot: p.y, frame: (near ? 1.5 : 2.5) * long * (size || 1), level: 0.13, beast: true, alone: true, bearing: o.data.at.bearing }
  },
})

// One of them looks up, and then they all do.
const headsUp = beast((o, dt) => {
  const d = o.data, eye = o.eye && [o.eye[0], 0, o.eye[2]]
  // Down again after a while, one by one, and up at the next thing.
  const f = o.t % 17
  const up = (after) => f > 1.6 + after && f < 13 + after * 2.4
  for (const [i, b] of d.all.entries()) {
    const after = i ? 0.5 + 0.34 * i : 0
    b.cue = { low: !up(after), look: eye, face: b.a + clamp(wrap(atan2(eye[0] - b.x, eye[2] - b.z) - b.a), -PI, PI) * (abs(wrap(atan2(eye[0] - b.x, eye[2] - b.z) - b.a)) > 1.1 && up(after) ? 0.4 : 0) }
  }
  o.beast.cue.face = o.bearing + 0.75
  ears(o.N, up(0) ? 0.22 : -0.1, up(0) ? -0.1 : 0.05)
}, {
  ready(o) {
    hush(o)
    o.data.at = stand(o.beast, true, hisSide(o))
    o.data.all = [o.beast, ...o.data.stilled.sort((a, b) => hypot(a.x - o.beast.x, a.z - o.beast.z) - hypot(b.x - o.beast.x, b.z - o.beast.z))]
    return { low: true, face: o.data.at.bearing + 0.75 }
  },
  view(o) {
    const { root, size } = o.model, p = root.position, b = o.data.at.bearing
    return { x: p.x - 0.5 * sin(b), y: p.y + 0.42 * size, z: p.z - 0.5 * cos(b), foot: p.y, frame: 1.75 * size, level: 0.2, beast: true, alone: true, bearing: b }
  },
})

// ---- Cattle.

// A cow cleans her nose: the tongue comes out at one side, goes up over the
// nostril, and in; and then the other side.
function tongue() {
  const rows = 11, round = 9, g = new BufferGeometry(), at = new Float32Array((rows + 1) * (round + 1) * 3), tint = [], ix = []
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= round; j++) {
    const k = i / rows
    tint.push(0.27 + 0.09 * k, 0.115 + 0.035 * k, 0.1 + 0.035 * k)
    if (i && j) { const n = i * (round + 1) + j; ix.push(n - round - 2, n - 1, n, n - round - 2, n, n - round - 1) }
  }
  g.setAttribute('position', new BufferAttribute(at, 3))
  g.setAttribute('color', new Float32BufferAttribute(tint, 3))
  g.setIndex(ix)
  const mesh = new Mesh(g, new MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x4a4040, side: DoubleSide }))
  mesh.frustumCulled = false
  mesh.name = 'A tongue'
  // From the mouth at p, by way of c, to q; `f` is the way the face looks.
  mesh.lay = (p, c, q, out) => {
    for (let i = 0; i <= rows; i++) {
      const k = (i / rows) * out, u = 1 - k
      const point = (n) => u * u * p[n] + 2 * u * k * c[n] + k * k * q[n], way = (n) => 2 * u * (c[n] - p[n]) + 2 * k * (q[n] - c[n])
      const wy = way(1), wz = way(2), l = hypot(wy, wz) || 1
      const tip = i / rows, wide = 0.026 * (1 - 0.3 * tip) * Math.sqrt(max(0, 1 - tip ** 7)), thick = 0.0075 * (1 - 0.45 * tip) * Math.sqrt(max(0, 1 - tip ** 7))
      for (let j = 0; j <= round; j++) {
        const a = (j / round) * 2 * PI, s = sin(a) * thick - 0.003 * cos(a) ** 2
        at.set([point(0) + cos(a) * wide, point(1) + (s * -wz) / l, point(2) + (s * wy) / l], (i * (round + 1) + j) * 3)
      }
    }
    g.attributes.position.needsUpdate = true
    g.computeVertexNormals()
  }
  return mesh
}
const licking = beast((o, dt) => {
  const { N, data: d } = o
  o.beast.cue.face = o.bearing + 0.55
  turn(o, clamp(o.yaw, -0.9, 0.9) * 0.8, -0.05, dt, 2)
  ears(N, 0.1 + 0.35 * spell(o.t % 5.9, 4.3, 4.38, 4.46, 4.7), 0.12)
  breathe(o, 1.6, 0.012)
  if (!N.noseL) return
  if (d.on !== N.head) {
    d.on = N.head
    N.head.add((d.tongue ??= tongue()))
  }
  // Two licks, one to each side, and a rest with the jaw going.
  const f = o.t % 5.2, left = spell(f, 0.5, 0.95, 1.05, 1.5), right = spell(f, 1.75, 2.2, 2.3, 2.8), out = max(left, right), s = left > right ? 1 : -1
  d.tongue.visible = out > 0.03
  const L = N.noseL.position, R = N.noseR.position, y = (L.y + R.y) / 2, z = (L.z + R.z) / 2, l = hypot(y, z), fy = y / l, fz = z / l
  // `a` along the face from the nostrils and `b` up from it.
  const spot = (x, a, b) => [x, y + fy * a + fz * b, z + fz * a - fy * b]
  if (out > 0.03) d.tongue.lay(spot(0, -0.05, -0.062), spot(s * 0.045, 0.13, -0.07), spot(s * 0.05, 0.026, 0.03), out)
  mouth(o, 0.13 * out + 0.16 * max(0, sin((f - 3) * 7)) * spell(f, 3, 3.2, 4.7, 5), 0.004 * sin((f - 3) * 7 - 1) * spell(f, 3, 3.2, 4.7, 5))
  N.head.rotation.x -= 0.09 * out
  N.head.rotation.z += 0.05 * (left - right)
}, {
  props: (o) => ({ dispose() { o.data.tongue?.removeFromParent(); o.data.tongue?.geometry.dispose(); o.data.tongue?.material.dispose() } }),
  ready: (o) => (hush(o), (o.data.at = stand(o.beast, false, hisSide(o))), { face: o.data.at.bearing + 0.55 }),
  view: (o) => ({ ...head(o, 0.62), level: 0.05, alone: true, bearing: o.data.at.bearing }),
})

// She calls, listens, and calls again. `side` is the way the calf went.
const lowing = beast((o, dt) => {
  const every = 7.2, f = o.t % every
  const up = 0.42 * ease(0, 1, o.t) + 0.58 * spell(f, 0.25, 1.05, 3.1, 4.2), call = spell(f, 0.95, 1.3, 2.75, 3.15)
  if (f > 0.95 && o.data.called !== Math.floor(o.t / every)) {
    o.data.called = Math.floor(o.t / every)
    if (o.beast) o.beast.cue = { name: 'low', sound: 'low' }
  }
  const side = (o.data.side ??= o.yaw > 0 ? -1 : 1)
  turn(o, side * (0.3 + 0.12 * sin(o.t * 0.5)), 0, dt, 2)
  const N = o.N, shake = call * 0.012 * sin(o.t * 31)
  N.neck.rotation.x += -0.16 * up + 0.02 * call
  N.nape.rotation.x += -0.1 * up
  N.head.rotation.x += -0.62 * up + shake
  mouth(o, 0.4 * call * (0.88 + 0.12 * sin(f * 5)) + 0.03 * up)
  ears(N, -0.12 * up + 0.3 * spell(f, 5.2, 5.28, 5.36, 5.6), 0.35 * up)
  const push = spell(f, 0.8, 1.2, 1.5, 3)
  N.trunk.scale.set(1 + 0.035 * (1 - push) * up, 1, 1)
}, { view: (o) => ({ ...head(o, 0.74), level: 0.03 }) })

// He has planted his feet and put his head down, and he is reading the air.
const stopped = beast((o, dt) => {
  const { N, model } = o
  const low = ease(0, 1.4, o.t)
  turn(o, clamp(o.yaw, -0.5, 0.5) * 0.55, -0.16 * low, dt, 2)
  N.neck.rotation.x += 0.42 * low + 0.015 * sin(o.t * 1.9)
  N.nape.rotation.x += 0.1 * low
  brace(model, 0.13 * low)
  // In quick, out slow, and a hard blow now and then.
  const f = o.t % 1.7, snuff = spell(f, 0, 0.18, 0.4, 0.9) + 0.55 * spell(f, 0.62, 0.72, 0.8, 1.05)
  for (const n of ['noseL', 'noseR']) N[n]?.scale.setScalar(1 + 0.42 * snuff)
  N.head.rotation.x += -0.03 * snuff
  ears(N, 0.1, -0.35 + 0.1 * sin(o.t * 0.8))
  breathe(o, (2 * PI) / 1.7, 0.02)
}, { view: (o) => ({ ...head(o, 0.7), level: 0.06 }) })
// Lean the whole of him back on feet that stay where they are.
function brace(model, k, foot = 'f') {
  const { named: N, at } = model
  const high = at.LFu[1]
  N.trunk.position.z = at.trunk[2] - high * k
  for (const n of ['LF', 'RF', 'LH', 'RH']) {
    N[n + 'u'].rotation.x -= k
    N[n + foot].rotation.x += k
  }
}

// ---- Dogs.

const lerp = (a, b, k) => a + (b - a) * k
// The way from it to Will.
const homeward = (o) => atan2(o.g.p.x - o.beast.x, o.g.p.z - o.beast.z)
const nose = (o, to) => {
  o.model.root.updateMatrixWorld(true)
  return o.N.head.localToWorld(to.set(...o.model.nose))
}
// How far off the camera can stand from here, at this bearing.
const spot = V(0, 0, 0)
function roomAt(x, y, z, a, want) {
  for (let r = 0.3; r < want; r += 0.1) if (walled(spot.set(x + sin(a) * r, y + 0.1 * r, z + cos(a) * r))) return r
  return want
}
// Where it can be seen from two paces off, side on with its nose to the
// words: here, or a step or two towards Will or beside him, if a post or a
// stall is close.
function comeOut(o, side = 1.05, want = 1.9) {
  const b = o.beast, p = o.model.root.position, home = homeward(o), far = hypot(o.g.p.x - b.x, o.g.p.z - b.z)
  const sun = light()
  const places = [[p.x, p.z]]
  // It walks straight there or not at all.
  const reached = (x, z) => {
    const far = hypot(x - p.x, z - p.z)
    let out = !b.free || b.free(p.x, p.z)
    for (let r = 0.05; r <= far; r += 0.05) {
      const open = !b.free || b.free(p.x + ((x - p.x) * r) / far, p.z + ((z - p.z) * r) / far)
      if (out && !open) return false
      out ||= open
    }
    return out
  }
  for (let step = 0.4; step < min(far - 0.5, 2.6); step += 0.4) places.push([p.x + sin(home) * step, p.z + cos(home) * step])
  for (let i = 0; i < 10; i++) places.push([o.g.p.x + 0.9 * sin(i * 0.628), o.g.p.z + 0.9 * cos(i * 0.628)])
  let best = null
  for (const [x, z] of places) {
    const step = hypot(x - p.x, z - p.z), on = atan2(x - p.x, z - p.z)
    // He could not get to it.
    if (step > 3.2 || (step && (walled(spot.set(x, p.y + 0.35, z)) || !reached(x, z)))) continue
    for (let i = 0; i < 16; i++) {
      const c = home - side + (i / 16) * 2 * PI, a = c + side
      // Room for the camera, for his arm, and none of it through a post.
      const room = min(roomAt(x, p.y + 0.4, z, c, want), roomAt(x, p.y + 0.4, z, c + 0.2, want), roomAt(x, p.y + 0.4, z, c - 0.2, want))
      const score = 2 * room / want + 0.5 * roomAt(x, p.y + 0.4, z, a, 0.8) + 0.5 * cos(c - home + side) - 0.22 * step + (sun ? 0.2 * (sin(c) * sun[0] + cos(c) * sun[1]) : 0)
      if (!best || score > best.score) best = { score, room, bearing: c, goal: step ? [x + sin(on) * 0.19, z + cos(on) * 0.19] : null, at: [x, z] }
    }
  }
  return best || { bearing: home - side, goal: null, at: [p.x, p.z] }
}
// Its nose put forward, on feet that stay where they are.
function lean(o, k) {
  const { N, model } = o
  brace(model, -0.075 * k, 'p')
  N.neck.rotation.x += 0.42 * k
  N.head.rotation.x -= 0.3 * k
}
// Will holds out a hand, low, with the backs of the fingers up. He smells it
// twice and turns away.
const sniffing = beast((o, dt) => {
  const { N, data: d, beast: b } = o
  // He comes out to where he can be seen, and then turns to the hand.
  if (b.cue.goal && (hypot(d.at[0] - b.x, d.at[1] - b.z) < 0.1 || o.t > 4.5)) b.cue.goal = null
  if (!b.cue.goal) d.at = [b.x, b.z]
  b.cue.face = b.cue.goal ? null : o.bearing + d.side * 1.05
  if (o.k > 0 && !b.cue.goal && (d.f || abs(wrap(b.cue.face - b.a)) < 0.12)) d.f = (d.f || 0) + dt
  const k = d.f || 0
  if (k > 0 && !d.hand) {
    lean(o, 1)
    // Before him and off the ground, so that it goes round with him.
    const p = o.model.root.position, at = nose(o, V(0, 0, 0))
    d.out = hypot(at.x - p.x, at.z - p.z) + 0.01
    d.high = at.y + 0.002
    d.hand = V(0, 0, 0)
    lean(o, -1)
  }
  if (d.hand) {
    const p = o.model.root.position, a = o.model.root.rotation.y
    d.hand.set(p.x + sin(a) * d.out, d.high, p.z + cos(a) * d.out)
  }
  const away = ease(3.5, 4.5, k), near = ease(1, 1.75, k) * (1 - 0.85 * away)
  const puff = (at) => spell(k, at, at + 0.1, at + 0.14, at + 0.42)
  const sniff = puff(1.8) + puff(2.32) + 0.5 * puff(2.86)
  lean(o, near + 0.05 * sniff)
  // The way he turns shows his face. Now and then he looks a little further.
  turn(o, lerp(0, -d.side * (0.62 + 0.14 * sin(o.t * 0.5)), away), lerp(-0.04 * (1 - near), -0.16, away), dt, 4.2)
  N.head.rotation.x += -0.055 * sniff
  N.head.rotation.z += 0.1 * near * d.side * (1 - away)
  const up = 0.12 * near - 0.05 * sniff
  for (const [e, s] of [[N.earL, 1], [N.earR, -1]]) e?.rotation.set(up - 0.62 * away, s * 0.35 * away, s * 0.22 * away)
  if (!o.beast.mouth?.full && N.jaw) N.jaw.rotation.x = 0.05 * sniff
  breathe(o, 2.6, 0.014)
}, {
  hidden: true,
  ready(o) {
    // His nose to the right of the picture, where the hand comes from.
    const d = o.data, out = comeOut(o)
    d.side = 1
    d.bearing = out.bearing
    d.at = out.at
    return { free: true, goal: out.goal, pace: 1.05 }
  },
  // His hand comes here from beside the camera: hand.js.
  props(o) {
    const arm = willsArm(o.g, LEFT), to = V(0, 0, 0), at = V(0.03, 0.42, 0.4)
    if (!arm) return null
    o.root.add(arm.chest)
    return {
      step() {
        const d = o.data, k = d.f || 0, here = ease(0.25, 1.15, k)
        arm.chest.visible = !!d.hand && k > 0
        if (!arm.chest.visible) return
        const a = o.model.root.rotation.y, back = 0.42 * (1 - here), drop = 0.05 * ease(4.2, 6, k)
        to.copy(d.hand)
        to.x += sin(a) * (back + drop * 0.4)
        to.z += cos(a) * (back + drop * 0.4)
        to.y += 0.1 * back - drop * 0.6 + 0.002 * sin(o.t * 1.7)
        arm.stand(to, a, at)
        arm.take(at, { fingers: [-0.06, 0.1, 1], palm: [0.12, -1, 0.1], elbow: [0.35, -1, -0.2], pad: [0.004, 0.158, 0], curl: 0.42 + 0.03 * sin(o.t * 1.1) - 0.1 * here, spread: 0.12 })
      },
      dispose: () => arm.dispose(),
    }
  },
  view(o, stage) {
    // All of his head and his breast to the left of the words, and the hand
    // before his nose. It waits for him there while he comes.
    const h = head(o, 1), d = o.data, { size, root } = o.model, p = root.position, close = stage !== 'thought'
    d.reach ??= hypot(h.x - p.x, h.z - p.z)
    const a = (o.bearing ?? d.bearing) + d.side * 1.05, out = close ? lerp((d.out || d.reach + 0.24 * size) - 0.03, d.reach + 0.03, 0.75 * ease(3.5, 4.6, d.f || 0)) : d.reach + 0.08 * size
    return { x: d.at[0] + sin(a) * out, y: d.high ? d.high + 0.07 * size : p.y + 0.5 * size, z: d.at[1] + cos(a) * out, foot: p.y, frame: (close ? 0.7 : 1) * size, level: 0.1, beast: true, light: light(), bearing: d.bearing }
  },
})

// A small dog with a door to mind. He draws himself up, and speaks once.
const warder = beast((o, dt) => {
  const { N, k } = o
  o.beast.cue.face = o.bearing - 0.3
  const up = ease(0.1, 0.9, o.t), f = o.k > 90 ? 9 : k
  const wuff = spell(f, 1.5, 1.6, 1.68, 1.95) + 0.65 * spell(f, 2.15, 2.23, 2.3, 2.6)
  if (f > 1.5 && f < 9 && !o.data.said) (o.data.said = true), (o.beast.cue.sound = 'bark')
  turn(o, clamp(o.yaw, -0.9, 0.9), 0.36 * up, dt, 5)
  N.neck.rotation.x += -0.2 * up - 0.13 * wuff
  N.head.rotation.x += -0.02 * up - 0.16 * wuff
  // His head goes over to one side while he waits for an answer.
  N.head.rotation.z += 0.2 * spell(f % 9, 4.2, 4.7, 6.6, 7.2)
  for (const [e, s] of [[N.earL, 1], [N.earR, -1]]) e?.rotation.set(0.16 * up + 0.12 * wuff, 0, -s * (0.1 * up + 0.05 * wuff))
  if (N.jaw) N.jaw.rotation.x = max(N.jaw.rotation.x, 0.5 * wuff)
  N.tail.rotation.x += 0.25 * up
  N.tail.rotation.y = 0.05 * sin(o.t * 5)
  brace(o.model, 0.03 * up - 0.05 * wuff, 'p')
  breathe(o, 3.1, 0.016)
}, {
  ready: () => ({ free: true }),
  view(o, stage) {
    const h = head(o, 1), { size, root } = o.model
    return { ...h, y: h.y - 0.07 * size, frame: (stage === 'thought' ? 0.86 : 0.66) * size, level: 0.12, bearing: homeward(o), foot: root.position.y }
  },
})

// On his chain: he comes to the end of it, and then goes round, as he has
// gone round before.
const chained = beast((o, dt) => {
  const { N, k, data: d, beast: b } = o, [cx, cz] = b.spot.at
  const round = atan2(b.x - cx, b.z - cz)
  const to = (a, r) => [cx + sin(a) * r, cz + cos(a) * r]
  if (k <= 0.6) {
    // As near to him as it lets him.
    b.cue.goal = abs(wrap(o.bearing - round)) < 0.12 ? null : to(round + clamp(wrap(o.bearing - round), -0.6, 0.6), track + 0.1)
    b.cue.face = b.cue.goal ? undefined : o.bearing - 0.35
    b.cue.pace = 1.5
  } else {
    d.way ??= -1
    d.turned = (d.turned || 0) + dt
    const shut = (a) => !b.tether.open[(Math.round((a / (2 * PI)) * 36) + 72) % 36] || hypot(...to(a, track).map((v, i) => v - (i ? o.g.p.z : o.g.p.x))) < 0.75
    // Nor does he come so near that he hides the rest, or go behind the words
    // on the right.
    const off = (a) => { const at = wrap(a - o.bearing); return at > -0.75 && at < 2.45 }
    const blocked = shut(round + d.way * 0.75) || (off(round + d.way * 0.35) && !off(round))
    if (d.turned > 1.5 && blocked) (d.way = -d.way), (d.turned = 0)
    b.cue.goal = to(round + d.way * 0.5, track)
    b.cue.face = undefined
    b.cue.pace = 0.8
  }
  const still = (d.still = toward(d.still ?? 1, b.cue.goal ? 0 : 1, 3, dt))
  turn(o, clamp(o.yaw, -0.9, 0.9) * lerp(0.5, 1, still), -0.1 * still, dt, 3)
  // He pulls at the end of it.
  const pull = still * (0.6 + 0.4 * sin(o.t * 1.3))
  brace(o.model, -0.05 * pull, 'p')
  N.neck.rotation.x += 0.16 * (1 - still) + 0.05 * pull
  for (const [e, s] of [[N.earL, 1], [N.earR, -1]]) e?.rotation.set(0.1 * still, 0, -s * 0.12 * still)
  if (N.jaw) N.jaw.rotation.x = 0.07 + 0.05 * sin(o.t * 7.5) ** 2
  breathe(o, 5.2, 0.022)
}, {
  ready: () => ({ free: true }),
  props(o) {
    o.beast.shown = true
    return { step: (dt) => o.beast.tether.step(dt, o.model), dispose: () => (o.beast.shown = false) }
  },
  view(o, stage) {
    // The camera looks over him at the stake, and stands well back from the
    // ring, so that he is in the picture all the way round it.
    const { root } = o.model, y = root.position.y, [cx, cz] = o.beast.spot.at, near = stage === 'thought'
    const a = (o.data.from ??= atan2(o.g.p.x - cx, o.g.p.z - cz)), left = near ? 0 : 0.24
    return { x: cx - cos(a) * left, y: y + (near ? 0.2 : 0.24), z: cz + sin(a) * left, foot: y, frame: near ? 2 : 2.9, level: 0.33, beast: true, whole: true, bearing: a, light: light(), deep: track + 0.5, far: 3.9, sharp: head(o) }
  },
})

// ---- Cats.

const q = new Quaternion(), was = new Quaternion()
const [S0, E0, W0, D0, goal, away, u, v, w, pole] = Array.from({ length: 10 }, () => V(0, 0, 0))
// The fore paw of a sitting cat put to a point, given in the frame its trunk
// hangs in. `k` is how much of the way it goes there, `side` 1 for the left,
// `tip` the way the toes point.
function paw(o, side, to, tip, k) {
  const { N, model } = o, L = side > 0 ? 'L' : 'R', at = model.at
  const [a, b, c] = ['Fu', 'Fl', 'Fp'].map((n) => N[L + n])
  const S = S0.set(...at[L + 'Fu']), E = E0.set(...at[L + 'Fl']), W = W0.set(...at[L + 'Fp']), D = D0.set(side * 0.02, 0.008, W.z + 0.02)
  const l1 = E.distanceTo(S), l2 = W.distanceTo(E), l3 = D.distanceTo(W)
  // Where the toes go: over from the ground in an arc.
  goal.lerpVectors(D, to, k)
  goal.y += 0.045 * sin(PI * k)
  u.subVectors(D, W).normalize().lerp(tip, k).normalize()
  goal.addScaledVector(u, -l3)
  w.copy(u)
  u.subVectors(goal, S)
  const far = min(u.length(), (l1 + l2) * 0.998)
  u.normalize()
  // The elbow stays back and a little out.
  pole.set(side * 0.25, -0.15, -1)
  pole.addScaledVector(u, -pole.dot(u)).normalize()
  const c1 = clamp((l1 * l1 + far * far - l2 * l2) / (2 * l1 * far), -1, 1)
  v.copy(u).multiplyScalar(l1 * c1).addScaledVector(pole, l1 * Math.sqrt(1 - c1 * c1))
  goal.copy(S).addScaledVector(u, far)
  E.sub(S).normalize()
  a.quaternion.setFromUnitVectors(E, away.copy(v).normalize())
  E.set(...at[L + 'Fl'])
  W.set(...at[L + 'Fp']).sub(E).normalize()
  q.setFromUnitVectors(W, away.subVectors(goal, S).sub(v).normalize())
  b.quaternion.copy(a.quaternion).invert().multiply(q)
  was.copy(q)
  D.sub(W0.set(...at[L + 'Fp'])).normalize()
  q.setFromUnitVectors(D, w)
  c.quaternion.copy(was).invert().multiply(q)
}

// She sits by a bowl with a fish in it, puts out a paw, and thinks better.
const fishing = beast((o, dt) => {
  const { N, data: d } = o, { bowl, side, x, z } = d
  const f = o.k > 90 ? (d.f = (d.f ?? 5) + dt) % 8.5 : max(0, o.k - 0.5) % 8.5
  const s = 1 / o.model.size
  const reach = ease(0.9, 1.75, f) * (1 - ease(3.05, 3.75, f)), dip = spell(f, 2.25, 2.5, 2.62, 2.95)
  const lean = ease(0.5, 1.6, f) * (1 - ease(3.1, 4, f))
  // She follows him round with her nose, and looks up when it is no good.
  bowl.at(u)
  const fx = x + u.x * s, fz = z + u.z * s, up = spell(f, 4.4, 4.9, 6.2, 6.9)
  N.trunk.rotation.z += -side * 0.1 * lean
  N.trunk.rotation.x += 0.06 * lean
  const yaw = lerp(atan2(fx, fz + 0.05), clamp(o.yaw, -1, 1), up)
  turn(o, clamp(yaw, -1.15, 1.15), lerp(0.78 + 0.1 * lean, 0.02, up), dt, 5)
  N.neck.rotation.x += 0.16 * lean
  for (const [e, r] of [[N.earL, 1], [N.earR, -1]]) e.rotation.set(0.14 * (1 - up), r * 0.1 * dip, r * -0.12 * dip + r * 0.2 * spell(o.t % 6.1, 5, 5.06, 5.12, 5.3))
  // Over the water, down until it touches, and back with a shake.
  const shake = spell(f, 3.05, 3.15, 3.5, 3.8) * sin(f * 48)
  goal.set(x - side * 0.036 * s, (bowl.foot + bowl.level + 0.03 - 0.027 * dip + 0.004 * sin(f * 9)) * s, z + 0.012 * s)
  const at = V(goal.x + 0.007 * shake, goal.y + 0.05 * spell(f, 3, 3.2, 3.4, 3.8), goal.z)
  d.touch = [at.x / s - x / s, at.z / s - z / s]
  paw(o, side, at, V(side * 0.42, -0.86 + 0.5 * spell(f, 3, 3.2, 3.5, 3.8), 0.3).normalize(), reach)
  d.stir = max(dip, (d.stir || 0) - dt * 0.9)
  N.tail.rotation.y += 0.16 * sin(o.t * 2.6) * (0.4 + lean)
  breathe(o, 2.4, 0.012)
}, {
  props(o) {
    const { beast: b, root, model } = o, a = b.a, bowl = fishBowl()
    const free = b.ledge.free, side = free[0] * cos(a) - free[1] * sin(a) > 0 ? 1 : -1
    // Beside her: across, and a little before her feet.
    const across = 0.158, before = 0.075
    bowl.position.set(b.x + cos(a) * side * across + sin(a) * before, b.y + bowl.foot, b.z - sin(a) * side * across + cos(a) * before)
    bowl.rotation.y = a
    root.add(bowl)
    Object.assign(o.data, { bowl, side, x: (side * across) / model.size, z: before / model.size })
    let t = 0
    bowl.step(0, 0)
    return { step: (dt) => bowl.step(dt, (t += dt), o.data.stir || 0, o.data.touch), dispose: () => clear(bowl) }
  },
  view(o, stage) {
    // With the bowl on her left she is nearer the words, so the picture is
    // wider and more to her side.
    const { bowl, side } = o.data, b = o.beast, right = side < 0, k = stage === 'thought' ? 0.35 : right ? 0.36 : 0.5
    return { x: lerp(b.x, bowl.position.x, k), y: b.y + 0.135, z: lerp(b.z, bowl.position.z, k), foot: b.y, frame: stage === 'thought' ? 0.52 : right ? 0.45 : 0.4, level: 0.52, beast: true, whole: true, bearing: b.a + side * 0.35, light: light() }
  },
})

// All she does is sit there.
const sitting = beast((o, dt) => {
  const { N, model } = o
  turn(o, clamp(o.yaw, -1.15, 1.15), 0.02, dt, 2)
  N.head.rotation.z += 0.05 * sin(o.t * 0.23)
  // A slow blink, as they do; one ear goes round and comes back.
  model.drowse = 0.86 * spell(o.t % 7.3, 4.6, 5.1, 5.5, 6.1)
  const e = spell(o.t % 5.7, 2.2, 2.4, 3.2, 3.6)
  N.earL?.rotation.set(0, -0.7 * e, 0.08 * e)
  N.earR?.rotation.set(0, 0, -0.1 * spell(o.t % 8.9, 7, 7.06, 7.12, 7.3))
  N.tail.rotation.y += 0.1 * sin(o.t * 1.4) * spell(o.t % 4.4, 1, 1.4, 2.6, 3.2)
  breathe(o, 1.6, 0.012)
}, {
  view(o, stage) {
    const { root, size } = o.model, p = root.position
    return { x: p.x, y: p.y + 0.165 * size, z: p.z, foot: p.y, frame: (stage === 'thought' ? 0.52 : 0.4) * size, level: 0.1, face: root.rotation.y, beast: true, whole: true, light: light() }
  },
})

// ---- Pigs.

// It has slept on one side. It turns to show the one and then the other.
const muddy = beast((o, dt) => {
  const { N, k } = o, side = o.beast.lain || 1
  // Its clean side first. Head on, there is half of each.
  const f = (k > 90 ? (o.data.f = (o.data.f ?? 4) + dt) : k) % 15
  const round = o.stage === 'thought' ? -0.85 : -0.85 + 1.9 * ease(1.2, 4.6, f) - 1.9 * ease(9.5, 13, f)
  o.beast.cue.face = o.bearing - side * round
  turn(o, clamp(o.yaw, -0.7, 0.7) * 0.7, -0.12, dt, 3)
  const flick = spell(o.t % 4.7, 3, 3.07, 3.13, 3.35)
  N.earL.rotation.x += 0.5 * flick
  N.earR.rotation.x += 0.35 * flick
  N.head.rotation.x += 0.03 * sin(o.t * 2.2)
  if (N.jaw) N.jaw.rotation.x = 0.03 + 0.05 * max(0, sin(o.t * 5)) * spell(o.t % 6, 1, 1.4, 3, 3.4)
  breathe(o, 2.6, 0.018)
}, {
  ready: (o) => (hush(o), (o.data.at = stand(o.beast, false, light())), makeWay(o), {}),
  view(o, stage) {
    const { root, size } = o.model, p = root.position
    // Its nose is kept out of the words.
    const on = 0.17 * size, a = root.rotation.y
    return { x: p.x + sin(a) * on, y: p.y + 0.42 * size, z: p.z + cos(a) * on, foot: p.y, frame: (stage === 'thought' ? 1.3 : 1.08) * size, level: 0.16, beast: true, whole: true, bearing: o.data.at.bearing, light: light() }
  },
})

// It noses a crust about, has it up, and stands and eats it.
const crusty = beast((o, dt) => {
  const { N, k, data: d, model, beast: b } = o
  b.cue.face = o.bearing + 0.95
  const got = ease(2.25, 2.65, k), up = ease(2.9, 3.9, k)
  b.cue.dip = k < 2.9 ? 1 : 0
  // Where its snout comes to, so that the crust can lie there.
  if (b.dip > 0.9 && k < 2 && (!d.spot || abs(b.dip - d.dip) > 1e-4 || abs(wrap(b.cue.face - b.a)) > 0.04)) {
    model.root.updateMatrixWorld(true)
    d.spot = N.head.localToWorld(V(...model.nose))
    d.lie = b.a
  }
  d.dip = b.dip
  turn(o, lerp(0, clamp(o.yaw, -0.6, 0.6) * 0.75, up), -0.16 * up, dt, 3)
  const nudge = (1 - got) * max(0, sin(o.t * 3.1)) ** 2
  // To take it up he puts his snout forward, over it.
  N.head.rotation.x -= 0.1 * nudge + 0.42 * spell(k, 1.9, 2.3, 2.7, 3.2)
  N.neck.rotation.x += 0.03 * nudge
  d.push = lerp(d.push || 0, nudge, min(1, dt * 9))
  // Round and round, with its mouth open and its ears going.
  const eat = up * (0.75 + 0.25 * sin(o.t * 0.7)), a = o.t * 9.2
  if (N.jaw) mouth(o, 0.05 + 0.2 * spell(k, 2.1, 2.3, 2.5, 2.8) + eat * 0.24 * max(0, sin(a)), eat * 0.0045 * sin(a - 1))
  N.head.rotation.x += eat * 0.03 * sin(a + 0.4)
  N.earL.rotation.x += eat * 0.08 * sin(a)
  N.earR.rotation.x += eat * 0.08 * sin(a + 0.6)
  N.tail.rotation.z += up * 0.5 * sin(o.t * 8)
  if (k > 3.4 && k < 90 && !d.said) (d.said = true), (b.cue.sound = 'grunt')
  breathe(o, 3, 0.016)
  d.got = got
}, {
  ready: (o) => (hush(o), (o.data.at = stand(o.beast, false, light())), makeWay(o), { dip: 1 }),
  props(o) {
    const crust = brokenLoaf(), at = V(0, 0, 0), turned = new Quaternion(), flat = new Quaternion(), half = V(0, 0, 0)
    crust.traverse((n) => {
      n.castShadow = true
      n.material?.color.setRGB(0.78, 0.8, 0.84)
    })
    crust.scale.setScalar(0.62)
    crust.visible = false
    o.root.add(crust)
    return {
      step() {
        const { d = o.data, model, N } = o
        if (!d.spot) return
        crust.visible = true
        const y = model.root.position.y + 0.01, a = d.lie, on = 0.034 + 0.03 * (d.push || 0)
        flat.setFromAxisAngle(half.set(0, 1, 0), a + 0.5 + 0.25 * (d.push || 0))
        crust.position.set(d.spot.x + sin(a) * on, y + 0.026, d.spot.z + cos(a) * on)
        crust.quaternion.copy(flat)
        if (!(d.got > 0)) return
        N.head.updateWorldMatrix(true, false)
        N.head.localToWorld(at.set(...model.lips))
        N.head.getWorldQuaternion(turned)
        turned.multiply(q.setFromAxisAngle(half.set(0, 1, 0), 0.35)).multiply(was.setFromAxisAngle(half.set(1, 0, 0), 0.15))
        crust.position.lerp(at, d.got)
        crust.quaternion.slerp(turned, d.got)
        // It gets less as it goes.
        crust.scale.setScalar(0.62 - 0.22 * ease(6, 26, o.k))
      },
      dispose: () => clear(crust),
    }
  },
  view(o, stage) {
    const h = head(o, 1), { size, root } = o.model, p = root.position
    return { ...h, y: max(h.y, p.y + 0.13), frame: (stage === 'thought' ? 0.95 : 0.62) * size, level: 0.17, whole: true, comes: turned(o, hypot(h.x - p.x, h.z - p.z), 0.95), bearing: o.data.at.bearing }
  },
})

// ---- Horses.

const more = new Quaternion(), bend = new Euler()
// A bone of a horse turned from its rest (horse.js).
const horseTurn = (bone, x, y, z) => bone.quaternion.copy(bone.userData.q0).multiply(more.setFromEuler(bend.set(x, y, z)))
// He stands with his head up and round to Will, one ear on whoever comes and
// the other laid back. The fleas are at him: he shakes his ears.
const oneEar = beast((o, dt) => {
  const { N, t, data: d } = o
  d.yaw = toward(d.yaw ?? 0, clamp(o.yaw, -0.9, 0.9) * 0.3, 2, dt)
  const nod = 0.02 * sin(t * 0.9), f = t % 11
  const shake = spell(f, 7.2, 7.4, 7.9, 8.4) * sin(f * 27)
  horseTurn(N.neck1, 0.04 + nod, d.yaw * 0.3, 0)
  horseTurn(N.neck2, 0.02 + nod, d.yaw * 0.35, 0.04 * shake)
  horseTurn(N.head, 0.05 + 0.02 * sin(t * 0.7), d.yaw * 0.35, 0.13 * shake + 0.1 * (o.yaw > 0 ? -1 : 1))
  // The ear on Will's side is the one that goes back.
  const far = (d.far ??= o.yaw > 0 ? 0 : 1)
  for (const [i, e] of [N.earL, N.earR].entries()) {
    const s = i ? 1 : -1, loose = 0.5 * shake
    if (i !== far) horseTurn(e, -1.1 + 0.3 * spell(t % 6.3, 4, 4.1, 4.2, 4.5), s * (2.1 + 0.12 * sin(t * 0.8)), -s * 0.25 + loose)
    else horseTurn(e, 0.22 + 0.05 * sin(t * 0.6 + 1), s * (-0.12 + 0.1 * sin(t * 0.6 + 1)), loose)
  }
}, {
  view(o) {
    const h = head(o, 0.46), { headSize: s } = o.model
    const p = o.model.named.head.localToWorld(V(0, 0, 0.17 * s))
    return { ...h, x: p.x, y: p.y, z: p.z }
  },
})

// ---- Fowl (src/creatures/fowl.js).

// Every bone at rest: the bird in the street is hung on fewer.
function still({ named: N, rest }) {
  for (const n in rest) {
    N[n].position.copy(rest[n])
    if (n !== 'legL' && n !== 'legR') N[n].rotation.set(0, 0, 0)
  }
}
// The body tilted, with the legs still straight under it. `street` are the
// bones of the bird in the street, which may be stepping round.
function tilt(street, N, a) {
  N.body.rotation.x = a
  for (const n of ['legL', 'legR']) N[n].rotation.x = (street?.[n]?.rotation.x || 0) - a
}
const wing = (N, out, lift = 0, sway = 0) => {
  N.wingL.rotation.set(0, -out, lift + sway, 'ZYX')
  N.wingR.rotation.set(0, out, -lift - sway, 'ZYX')
}
// He claps his wings, stretches up, crows, and looks about him; and again
// after a while. A bird turns its head in jerks.
const crowing = beast((o, dt) => {
  const { data: d, t, model, beast: b } = o, N = model.named
  still(model)
  b.cue.face = o.bearing + 0.9
  if (o.k > 0) d.f = (d.f ?? -dt) + dt
  const f = d.f === undefined ? 9 : d.f % 14
  if (f < (d.was ?? 99)) d.cried = false
  d.was = f
  const clap = spell(f, 0.05, 0.2, 0.75, 0.95), up = ease(0.7, 1.35, f) * (1 - ease(3.5, 4.2, f)), cry = spell(f, 1.32, 1.42, 3.1, 3.45)
  if (cry > 0.1 && !d.cried) (d.cried = true), (b.cue.sound = 'crow')
  // Four notes, and the bill nearly shut between them.
  const note = cry * (1 - 0.6 * spell(f, 1.52, 1.58, 1.6, 1.66) - 0.6 * spell(f, 1.72, 1.77, 1.8, 1.86) - 0.5 * spell(f, 2.08, 2.14, 2.16, 2.22))
  const held = spell(f, 2.2, 2.4, 2.9, 3.3)
  // Where he looks: a new way every second or so.
  const n = Math.floor((f < 4 ? 0 : f) / 0.95 + 0.3 * sin(f)), way = up > 0.02 || clap > 0.1 ? 0 : 1.15 * sin(n * 2.4 + 0.6)
  d.look = toward(d.look ?? 0, way, 17, dt)
  d.cock = toward(d.cock ?? 0, up > 0.02 ? 0 : 0.22 * sin(n * 5.1), 15, dt)
  const settle = 0.05 * spell(f, 4.2, 4.4, 4.5, 4.9) * sin(f * 38)
  tilt(b.named, N, -0.32 * up - 0.05 * held - 0.12 * clap + 0.02 * sin(t * 1.9))
  N.neck.rotation.x = -0.06 * up + 0.16 * held + 0.03 * sin(t * 1.9)
  N.upper.rotation.x = 0.04 * up + 0.05 * held
  N.head.rotation.x = -0.26 * up - 0.16 * held + 0.05 * d.cock + 0.012 * cry * sin(t * 70)
  N.upper.position.y += 0.011 * up
  N.head.position.y += 0.013 * up
  N.neck.rotation.y = d.look * 0.25
  N.upper.rotation.y = d.look * 0.25
  N.head.rotation.y = d.look * 0.5 + settle * 6
  N.head.rotation.z = d.cock + settle * 3
  N.jaw.rotation.x = 0.56 * note
  N.wattle.rotation.x = -0.8 * (N.body.rotation.x + N.neck.rotation.x + N.head.rotation.x) - 0.25 * note + 0.12 * sin(t * 11) * (cry + 20 * abs(settle))
  N.wattle.rotation.z = -settle * 5
  wing(N, 0.2 * up + 0.95 * clap, 0.1 * up + 0.35 * clap, 0.75 * clap * sin(f * 26))
}, {
  ready: (o) => (hush(o), (o.data.at = stand(o.beast, false, light())), { face: o.data.at.bearing + 0.9 }),
  view(o, stage) {
    const { root, size } = o.model, p = root.position
    return { x: p.x, y: p.y + 0.265 * size, z: p.z, foot: p.y, frame: (stage === 'thought' ? 0.74 : 0.66) * size, level: 0.1, beast: true, whole: true, bearing: o.data.at.bearing, light: light() }
  },
})

// She puts her neck out low and hisses at him, and then the next does it, and
// the next. `h` is how far one of them is into it.
function hiss(N, h, t, seed, open = 1) {
  const idle = 1 - h, weave = sin(t * 1.9 + seed * 5)
  N.neck.rotation.set(1.06 * h + idle * 0.03 * sin(t + seed), h * 0.2 * weave + idle * 0.3 * sin(t * 0.7 + seed * 9) ** 3, 0)
  N.upper.rotation.set(0.3 * h, h * 0.12 * sin(t * 1.9 + seed * 5 - 0.6), 0)
  N.head.rotation.set(-1.42 * h, -h * 0.24 * weave + idle * 0.5 * sin(t * 0.9 + seed * 4) ** 3, 0.06 * h * weave)
  if (N.jaw) N.jaw.rotation.x = h * open * (0.4 + 0.03 * sin(t * 47 + seed))
}
const hissing = beast((o, dt) => {
  const { data: d, t, model, beast: b } = o
  b.cue.face = o.bearing + 0.62
  if (o.k > 0) d.f = (d.f ?? -dt) + dt
  const one = (m, N, late, seed) => {
    const f = d.f === undefined ? 0 : (d.f - late) % 8.5
    const h = (d.f ?? 0) < late ? 0 : ease(0.15, 0.75, f) * (1 - ease(5.6, 6.5, f))
    const open = 0.25 + 0.75 * spell(f, 0.4, 0.6, 2.6, 3) + 0.75 * spell(f, 3.4, 3.6, 5.2, 5.6)
    hiss(N, h, t, seed, min(1, open))
    if (h > 0.6 && !m.said) (m.said = true), (m.cue.sound = 'hiss')
    if (h < 0.1) m.said = false
    return h
  }
  still(model)
  const h = one(b, model.named, 0.1, 0)
  tilt(b.named, model.named, 0.1 * h)
  wing(model.named, 0.1 * h, 0.05 * h)
  for (const [i, m] of d.near.entries()) {
    m.cue.face = o.bearing + 0.35 + 0.5 * (i % 2 ? -1 : 1) * 0.4
    m.double.step(dt, (own) => {
      still(own)
      const k = one(m, own.named, 1 + 0.55 * i, i + 1)
      tilt(m.named, own.named, 0.1 * k)
      wing(own.named, 0.1 * k, 0.05 * k)
    })
  }
}, {
  ready(o) {
    hush(o)
    const { data: d, beast: b } = o
    d.at = stand(b, 'left', light())
    d.near = d.stilled.filter((m) => m.again).sort((m, n) => hypot(m.x - b.x, m.z - b.z) - hypot(n.x - b.x, n.z - b.z)).slice(0, 3)
    for (const m of d.near) Object.assign(m, { cue: { still: true, dip: 0 }, double: understudy(m), said: false })
    return { face: d.at.bearing + 0.62 }
  },
  props: (o) => ({
    dispose() {
      for (const m of o.data.near) {
        m.double.dispose()
        delete m.double
      }
    },
  }),
  view(o, stage) {
    const { root, size } = o.model, p = root.position, a = root.rotation.y, on = 0.2 * size
    return { x: p.x + sin(a) * on, y: p.y + 0.33 * size, z: p.z + cos(a) * on, foot: p.y, frame: (stage === 'thought' ? 1.05 : 0.86) * size, level: 0.1, beast: true, whole: true, bearing: o.data.at.bearing, light: light() }
  },
})

// He swells his neck, bows to her with his tail spread, turns right about, and
// bows again. She picks up crumbs, and is not looking.
const courting = beast((o, dt) => {
  const { data: d, t, model, beast: b } = o, N = model.named
  // Once they are in their places he begins.
  d.f = (d.f ?? 0) + dt
  const turn = 1.75, n = Math.floor(d.f / turn), f = d.f - n * turn
  const bow = spell(f, 0.08, 0.36, 0.62, 0.92), puff = 0.55 + 0.45 * bow + 0.06 * sin(t * 9)
  // To her, half away, and to her again.
  const toHer = atan2(d.her.x - b.x, d.her.z - b.z)
  b.cue.face = toHer + ((n % 2 === 1) !== (f > 0.95) ? 1.75 : 0)
  still(model)
  tilt(b.pose.body.named, N, 0)
  N.body.rotation.x = -0.16 + 0.42 * bow
  N.body.position.y -= 0.006 * bow
  N.neck.rotation.x = -0.12 + 0.62 * bow
  N.head.rotation.x = 0.1 + 0.34 * bow + 0.05 * sin(t * 13) * bow
  N.head.rotation.y = 0.14 * sin(t * 6.5)
  N.crop.scale.set(1 + 0.5 * puff, 1 + 0.14 * puff, 1 + 0.42 * puff)
  N.tail.scale.set(1.15 + 1.1 * bow, 1, 1)
  N.tail.rotation.x = 0.1 + 0.34 * bow
  wing(N, 0.05 * bow, 0.03)
  // Five or six pecks with her head down among the crumbs, and up to swallow.
  d.double.step(dt, (own) => {
    const H = own.named, g = t % 3.4, down = spell(g, 0.1, 0.4, 2.3, 2.7), jab = down * max(0, sin(g * 15)) ** 2, gulp = spell(g, 2.75, 2.85, 2.95, 3.1)
    still(own)
    H.body.rotation.x = 0.8 * down + 0.08 * jab - 0.05 * (1 - down)
    H.body.position.y -= 0.012 * down
    H.neck.rotation.x = 0.68 * down + 0.07 * jab - 0.12 * gulp
    H.neck.rotation.y = 0.16 * down * sin(Math.floor(g * 15 / PI) * 2.1)
    H.head.rotation.x = 0.04 * down - 0.2 * gulp
    H.head.rotation.y = (1 - down) * 0.5 * (sin(Math.floor(t / 3.4) * 3) > 0 ? 1 : -1)
    H.jaw.rotation.x = 0.22 * down * (1 - jab) + 0.2 * gulp
    H.tail.rotation.x = -0.12 * down
  })
}, {
  ready(o) {
    const { data: d, beast: b } = o
    d.at = stand(b, false, light())
    const c = d.at.bearing
    // The nearest of the others is called over, to feed on his left in the
    // picture and a little nearer.
    d.her = b.mates.filter((m) => m !== b && !m.flight).sort((m, n) => hypot(m.x - b.x, m.z - b.z) - hypot(n.x - b.x, n.z - b.z))[0]
    const a = c - 1.12
    d.her.cue = { to: [b.x + 0.28 * sin(a), b.z + 0.28 * cos(a)], face: c + 0.35, quick: 6, peck: true }
    // Any other in the way walks off behind.
    d.stilled = [d.her]
    for (const m of b.mates) {
      const x = m.x - b.x, z = m.z - b.z, along = x * sin(c) + z * cos(c)
      if (m === b || m === d.her || m.flight || hypot(x, z) > 1.6 || along < -0.3) continue
      m.cue = { to: [b.x - (0.7 + 0.3 * abs(x)) * sin(c) + 1.2 * x, b.z - (0.7 + 0.3 * abs(z)) * cos(c) + 1.2 * z], quick: 6, peck: true }
      d.stilled.push(m)
    }
    d.double = understudy(d.her.pose.body)
    return { quick: 7 }
  },
  props(o) {
    const { data: d, beast: b } = o, bits = crumbs(26)
    // Where her bill comes down.
    const { to, face } = d.her.cue, s = d.her.pose.body.size
    bits.position.set(to[0] + 0.108 * s * sin(face), b.y + 0.002, to[1] + 0.108 * s * cos(face))
    o.root.add(bits)
    return { dispose: () => (o.data.double.dispose(), clear(bits)) }
  },
  view(o, stage) {
    const { beast: b, data: d } = o, a = d.at.bearing - 1.12, s = o.model.size
    return { x: b.x + 0.14 * sin(a), y: b.y + 0.12 * s, z: b.z + 0.14 * cos(a), foot: b.y, frame: (stage === 'thought' ? 0.52 : 0.45) * s, level: 0.2, beast: true, whole: true, bearing: d.at.bearing, light: light() }
  },
})

// ---- Swans.

// The way to the bank, or to Will in the water.
const ashore = (o) => atan2(o.g.p.x - o.model.root.position.x, o.g.p.z - o.model.root.position.z)
// The neck of the one in the river, whose four bends are numbers and not
// bones (src/london/river-life.js).
function necked(N, b) {
  N.neck.rotation.set(b.neck[0], b.turn, 0, 'YXZ')
  N.mid.rotation.x = b.neck[1]
  N.upper.rotation.x = b.neck[2]
  N.head.rotation.set(b.neck[3], b.look, 0)
}
// The camera keeps over the water, out of the wharf wall, the stairs and the
// boats.
const reach = [thames.x + 0.6, coping - 0.6, -1e5, 1e5]
const ashoreAt = (e) => !swimmable(e.x, e.z) || !!hullContact(e.x, e.y, e.z)
// The others swim off, out of the picture, to `far` metres from him.
function alone(o, far) {
  const b = o.beast
  o.data.stilled = b.mates.filter((m) => m !== b && hypot(m.x - b.x, m.z - b.z) < far)
  for (const m of o.data.stilled) m.cue = { away: [b.x, b.z, far] }
}
// He draws himself up, opens his bill, looks at Will, and shuts it again.
const mute = beast((o, dt) => {
  const { N, beast: b, data: d } = o, k = o.k > 90 ? 9 + (d.after = (d.after || 0) + dt) : o.k
  b.cue.face = o.bearing + 1.0 - b.local.bearing()
  necked(N, b)
  const f = k < 9 ? k : 9 + ((k - 9) % 8)
  // It is all done slowly, as if it mattered. Later he only thinks of it.
  const open = spell(f, 1.1, 1.75, 3.1, 3.5) + 0.35 * spell(f, 13, 13.4, 13.7, 14.1), rise = ease(0.2, 1.4, o.t) * 0.5 + 0.5 * spell(f, 0.5, 1.5, 3.3, 4.6)
  d.look = toward(d.look ?? 0, clamp(o.yaw, -1, 1) * (0.2 + 0.5 * spell(f, 2, 2.6, 5.5, 6.8)), 3, dt)
  N.neck.rotation.x += -0.05 * rise + 0.012 * sin(o.t * 0.9)
  N.mid.rotation.x += 0.07 - 0.12 * rise
  N.upper.rotation.x += 0.05 - 0.1 * rise
  N.head.rotation.x += 0.05 + 0.02 * sin(o.t * 0.7) - 0.17 * open + 0.1 * spell(f, 3.4, 3.7, 4.4, 5.2)
  N.head.rotation.y = d.look
  N.head.rotation.z = 0.1 * d.look
  N.jaw.rotation.x = 0.3 * open
  const w = 0.03 * rise + 0.008 * sin(o.t * 1.7)
  N.wingL.rotation.z = w
  N.wingR.rotation.z = -w
  N.tail.rotation.y = 0.16 * sin(o.t * 16) * spell(o.t % 7, 4.8, 4.9, 5.2, 5.5)
}, {
  ready: (o) => (alone(o, 4), {}),
  view(o, stage) {
    const { root, size } = o.model, p = root.position, close = stage !== 'thought', a = root.rotation.y, on = (close ? 0.36 : 0.1) * size
    return { x: p.x + sin(a) * on, y: p.y + (close ? 0.53 : 0.36) * size, z: p.z + cos(a) * on, foot: p.y, frame: (close ? 0.78 : 1.3) * size, level: 0.1, beast: true, whole: true, within: reach, shut: ashoreAt, comes: turned(o, 0.36 * size, 1), light: light(), bearing: ashore(o) }
  },
})
// From above, with nothing round him but the river.
const afloat = beast((o) => {
  const { N, beast: b } = o
  b.cue.face = o.bearing + 0.9 + 0.25 * sin(o.t * 0.13) - b.local.bearing()
  necked(N, b)
  N.neck.rotation.x += 0.1
  N.mid.rotation.x += 0.12
  N.head.rotation.y = 0.5 * sin(o.t * 0.31) ** 3
}, {
  ready: (o) => (alone(o, 7), {}),
  view(o, stage) {
    const { root, size } = o.model, p = root.position
    return { x: p.x, y: p.y + 0.2 * size, z: p.z, foot: p.y, frame: stage === 'thought' ? 2.2 : 3.4, level: 0.5, beast: true, whole: true, light: light(), bearing: ashore(o) }
  },
})

export const beasts = { cropping, headsUp, licking, chewing, unbought, fleece, lowing, stopped, sniffing, warder, chained, fishing, sitting, muddy, crusty, oneEar, crowing, hissing, courting, mute, afloat }
