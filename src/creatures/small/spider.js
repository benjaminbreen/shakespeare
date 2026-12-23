// A garden cross spider, head down at the hub of her orb web, which is strung
// between dead stalks. In the morning, and after rain, the web holds dew.
import * as T from 'three'
import { Model, skinned, still, surf, rod, ball, eye, limb, leaf, shade, mix, chance, lumps, ease, clamp, lerp, placed, tau, V, coat } from './kit.js'
import { rng } from '../../world/random.js'

const { sin, cos, PI, max, min, hypot, abs, atan2 } = Math

const HUB = [0, 0.3, 0]
const BIG = 1.3 // she is drawn this much larger than life, to be made out

const skinColor = (p) => mix(0x8a5220, 0xb8822e, lumps(p[0] * 500, p[1] * 500, p[2] * 500))

// The back of the abdomen: a cross of pale spots on a darker leaf-shaped
// patch with a scalloped edge.
function back(p) {
  const x = p[0] / BIG, y = (p[1] - 0.0052 * BIG) / BIG, z = p[2] / BIG
  const base = mix(0x9a5c22, 0xc08a34, lumps(x * 900, y * 900, z * 900))
  if (z < 0.0005) return base.lerp(new T.Color(0x4a3420), 0.55 + 0.3 * lumps(x * 500, y * 600, 2))
  const leafy = ease(1.12, 0.92, abs(x) / (0.0031 * (1 - abs(y) / 0.0062) + 0.0005) + 0.16 * sin(y * 3300))
  base.lerp(new T.Color(0x3c2412), leafy * 0.8)
  const spot = (cx, cy, rx, ry) => ease(1.15, 0.8, hypot((x - cx) / rx, (y - cy) / ry))
  // The long arm of the cross, its two side spots, and a tail of dots.
  const white = max(
    spot(0, 0.0034, 0.00052, 0.0011),
    spot(0, 0.0009, 0.0006, 0.0008),
    spot(0, -0.0009, 0.00045, 0.00045),
    spot(0.0017, 0.0019, 0.0007, 0.0005),
    spot(-0.0017, 0.0019, 0.0007, 0.0005),
    spot(0.001, -0.0022, 0.0003, 0.0004),
    spot(-0.001, -0.0022, 0.0003, 0.0004),
  )
  return base.lerp(new T.Color(0xf6ecd2), white)
}

const s = (p) => p.map((v) => v * BIG)

function* spiderModel() {
  const m = new Model(30)
  const belly = m.bone('abdomen', s([0, 0.001, 0.003]))
  m.on(belly, (k) => ball(k, s([0, 0.0056, 0.0036]), s([0.0043, 0.0056, 0.0036]), 30, 24, (u, v, p) => [back(p), 'bare'], {
    // Broader at the front, with a shoulder to each side.
    shape: (d) => 1 + 0.1 * ease(0.2, -0.5, d[1]) * abs(d[0]) - 0.06 * ease(0.5, 1, d[1]),
  }))
  yield
  m.on(0, (k) => {
    ball(k, s([0, -0.0022, 0.0028]), s([0.0026, 0.0033, 0.0019]), 18, 12, (u, v, p) => [mix(0x6e4418, 0xa87430, ease(0.0012, 0, abs(p[0] / BIG)) + 0.3 * lumps(p[0] * 700, p[1] * 700, 1)), 'horn'])
    // Eight eyes: four in a square and two pairs at the sides.
    for (const [x, y, z, r] of [[0.00055, -0.0047, 0.0043, 0.00036], [0.0006, -0.0055, 0.0037, 0.0003], [0.0018, -0.0048, 0.0031, 0.00025], [0.0021, -0.0044, 0.003, 0.00022]])
      for (const d of [-1, 1]) eye(k, s([x * d, y, z]), r * BIG, 0x0c0806, { n: 7, out: [d, -1, 1] })
    for (const d of [-1, 1]) {
      // Fangs folded under, and the two feelers before them.
      limb(k, [s([d * 0.0009, -0.0046, 0.0022]), s([d * 0.001, -0.0063, 0.002]), s([d * 0.0004, -0.0067, 0.0012])], [0.0008 * BIG, 0.00055 * BIG, 0.00015], 7, 0x5a3612)
      limb(k, [s([d * 0.0018, -0.0038, 0.002]), s([d * 0.0033, -0.0056, 0.0036]), s([d * 0.0028, -0.0078, 0.0022]), s([d * 0.0019, -0.0086, 0.0008])], [0.0005, 0.00045, 0.0004, 0.00026], 6, (f) => (f > 0.6 ? 0x6a4418 : 0xb08438))
    }
  })
  // Legs: hip, knee raised off the web, ankle, and a claw on a thread.
  const legs = [
    [[0.0041, -0.0105, 0.0052], [0.006, -0.0185, 0.0026], [0.0056, -0.0238, 0]],
    [[0.0088, -0.0062, 0.0055], [0.0135, -0.011, 0.0028], [0.0162, -0.0158, 0]],
    [[0.008, -0.0004, 0.0048], [0.0106, 0.0022, 0.0026], [0.0122, 0.0048, 0]],
    [[0.0068, 0.0048, 0.0058], [0.0084, 0.0126, 0.0032], [0.009, 0.0186, 0]],
  ]
  const names = []
  for (const d of [-1, 1]) {
    yield
    legs.forEach((path, i) => {
      const hip = [d * 0.0018, -0.0038 + i * 0.0011, 0.0022]
      const [knee, ankle, foot] = path.map((p) => [p[0] * d, p[1], p[2]])
      const name = `leg${d}${i}`
      m.bone(name, s(hip))
      names.push({ name, d, i })
      const thigh = [lerp(hip[0], knee[0], 0.45), lerp(hip[1], knee[1], 0.45), knee[2] * 0.95]
      m.on(name, (k) => limb(k, [s(hip), s(thigh), s(knee), s(ankle), s(foot)], [0.00082, 0.0007, 0.00056, 0.00034, 0.00014].map((r) => r * BIG), 6, (f) => mix(0xc4953f, 0x3e2610, ease(0.35, 0.65, sin(f * 25))), { knob: 1.12 }))
    })
  }
  yield
  return { ...m.done(), legs: names }
}

// The stalks: dead umbels, such as hogweed leaves behind.
function* stalks() {
  const m = new Model(10)
  const r = rng(77)
  const tips = []
  const stem = (k, from, bend, to, thick) => {
    // The ribs and grass are thin enough to be made with few faces.
    const fine = thick > 0.002
    rod(k, [from, bend, to], [thick, thick * 0.72, thick * 0.4], fine ? 7 : 4, fine ? 10 : 4, (u, v) => [mix(0x8a7448, 0xb09a68, lumps(u * 8, v * 30, thick * 900)), 'horn'])
  }
  for (const [x, z, h, lean] of [[-0.175, -0.008, 0.47, -0.02], [0.165, 0.004, 0.44, 0.025], [0.028, -0.02, 0.135, 0.01]]) {
    yield
    m.on(0, (k) => {
      const top = [x + lean, h, z * 0.3]
      stem(k, [x * 0.82, 0, z + 0.01], [x * 1.02, h * 0.55, z], top, 0.0036)
      // The bare ribs of the old flower head, each with a dry seed.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * tau + r()
        const end = [top[0] + cos(a) * (0.018 + 0.014 * r()), top[1] + 0.02 + 0.022 * r(), top[2] + sin(a) * 0.022]
        stem(k, top, [lerp(top[0], end[0], 0.6), lerp(top[1], end[1], 0.4), lerp(top[2], end[2], 0.6)], end, 0.0009)
        ball(k, end, [0.0022, 0.0034, 0.0014], 6, 4, 0x6e5026, { nap: 'horn', rot: [r(), r(), r()] })
      }
      tips.push(top)
    })
  }
  yield
  m.on(0, (k) => {
    for (const [x, y] of [[-0.14, 0.14], [0.13, 0.2]]) {
      stem(k, [x, y, -0.004], [x * 0.9, y + 0.03, 0], [x * 0.8, y + 0.04, 0.002], 0.0016)
    }
    for (let i = 0; i < 9; i++) {
      const x = -0.17 + 0.34 * r(), z = -0.02 + 0.04 * r()
      stem(k, [x, 0, z], [x + 0.02 * (r() - 0.5), 0.04, z], [x + 0.06 * (r() - 0.5), 0.05 + 0.08 * r(), z], 0.0012)
    }
  })
  return m.done()
}

// The threads, as pairs of points in the web's plane, and where dew gathers.
function weave() {
  const r = rng(1593)
  const RAYS = 26
  const threads = [], beads = []
  const line = (a, b, alpha, dew = 0) => {
    threads.push([a, b, alpha])
    for (let i = 0; i < dew; i++) {
      const f = (i + 0.2 + 0.6 * r()) / dew
      beads.push({ p: [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - 0.0004, 0], size: 0.45 + r() ** 3 * 1.1 })
    }
  }
  // The frame, tied off to the stalks.
  const frame = [[-0.135, 0.135], [-0.02, 0.16], [0.11, 0.13], [0.145, -0.01], [0.105, -0.12], [-0.02, -0.158], [-0.125, -0.105], [-0.15, 0.02]]
  frame.forEach((a, i) => line(a, frame[(i + 1) % frame.length], 0.8, 2))
  for (const [i, to] of [[0, [-0.19, 0.165]], [2, [0.18, 0.14]], [3, [0.18, -0.03]], [4, [0.15, -0.2]], [5, [-0.01, -0.175]], [6, [-0.17, -0.16]], [7, [-0.19, 0.04]], [1, [-0.18, 0.168]]])
    line(frame[i], to, 0.75, 2)
  // Where a ray from the hub at angle a meets the frame.
  const reach = (a) => {
    const d = [cos(a), sin(a)]
    for (let i = 0; i < frame.length; i++) {
      const p = frame[i], q = frame[(i + 1) % frame.length]
      const e = [q[0] - p[0], q[1] - p[1]], den = d[0] * e[1] - d[1] * e[0]
      if (abs(den) < 1e-9) continue
      const t = (p[0] * e[1] - p[1] * e[0]) / den, u = (p[0] * d[1] - p[1] * d[0]) / den
      if (t > 0 && u >= 0 && u <= 1) return t
    }
    return 0.12
  }
  const rays = Array.from({ length: RAYS }, (_, i) => {
    const a = ((i + 0.5 * (r() - 0.5)) / RAYS) * tau
    return { a, end: reach(a) }
  })
  const at = (ray, d) => [cos(ray.a) * d, sin(ray.a) * d]
  for (const ray of rays) line(at(ray, 0), at(ray, ray.end), 0.6)
  // The hub, a small mat of close turns, then a clear ring.
  for (let i = 0; i < RAYS * 3; i++) {
    const a = rays[i % RAYS], b = rays[(i + 1) % RAYS]
    line(at(a, 0.004 + i * 0.00016), at(b, 0.004 + (i + 1) * 0.00016), 0.5)
  }
  // The sticky spiral, running chord by chord from ray to ray.
  let d = 0.034
  for (let i = 0; i < RAYS * 22 && d < 0.15; i++) {
    const a = rays[i % RAYS], b = rays[(i + 1) % RAYS]
    const next = d + 0.0062 / RAYS * (1 + 0.3 * (r() - 0.5))
    if (d < a.end * 0.96 && next < b.end * 0.96) line(at(a, d), at(b, next), 0.42, r() < 0.3 ? 1 : 0)
    d = next
  }
  return { threads, beads }
}

// How far the web bellies out or in at a point, for a swing of 1.
const give = (x, y) => clamp(1 - hypot(x, y) / 0.165)

// A bead of dew: twenty faces, lit as if round.
function drop(r) {
  const g = new T.IcosahedronGeometry(r, 0)
  g.setAttribute('normal', g.attributes.position.clone())
  g.normalizeNormals()
  return g
}

export default {
  look: 'spider',
  thing: {
    kind: 'Creature',
    name: 'Cross spider',
    also: 'Araneus diadematus',
    note: 'A garden spider waiting head down in its web. The white cross on its back gives it the name. Females are at their largest in autumn, shortly before they lay their eggs and die.',
  },
  r: 0.03,
  tall: 0.45,
  clear: 0.3,
  near: 8.5,
  chance: (hour, rain) => (rain > 0.3 ? 0 : [3, 1.6, 0.5][hour]),
  *build() {
    const spider = yield* spiderModel()
    yield
    const stems = yield* stalks()
    yield
    return { spider, stems, web: weave(), bead: drop(0.00125), dew: new T.MeshPhongMaterial({ color: 0xaebfc9, emissive: 0x222a30, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.8 }) }
  },
  make(made, ctx) {
    const group = new T.Group()
    group.position.set(ctx.x, ctx.y, ctx.z)
    group.rotation.y = ctx.face
    const props = still(made.stems)
    const hub = new T.Group()
    hub.position.set(...HUB)
    group.add(props, shade(0.22, 0.05), hub)
    const { threads, beads } = made.web
    const pos = new Float32Array(threads.length * 6), color = new Float32Array(threads.length * 8)
    threads.forEach(([a, b, alpha], i) => {
      pos.set([a[0], a[1], 0, b[0], b[1], 0], i * 6)
      color.set([0.8, 0.83, 0.86, alpha, 0.8, 0.83, 0.86, alpha], i * 8)
    })
    const lines = new T.BufferGeometry()
    lines.setAttribute('position', new T.BufferAttribute(pos, 3))
    lines.setAttribute('color', new T.BufferAttribute(color, 4))
    const silk = new T.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
    const web = new T.LineSegments(lines, silk)
    web.frustumCulled = false
    const dew = new T.InstancedMesh(made.bead, made.dew, beads.length)
    dew.frustumCulled = false
    const spider = skinned(made.spider)
    const body = new T.Group()
    body.add(spider.mesh)
    hub.add(web, dew, body)
    const bone = spider.bone
    const M = new T.Matrix4()
    let shake = 0.2, next = 3 + ctx.rng() * 5, shown = null
    const self = {
      group, hub,
      bodies: [body, web, dew],
      centre: { x: 0, y: 0, z: 0 },
      face: ctx.face,
      doing: 'waiting at the hub',
      step(t, dt, env) {
        dew.visible = env.hour === 0 || env.rain > 0.05
        // Silk is not lit by the scene, so it is dimmed with the day.
        silk.color.setScalar([0.75, 0.5, 0.25][env.hour])
        // The air stirs the web a little all the time; now and then more.
        if (t > next) {
          shake = 1
          next = t + 5 + ctx.rng() * 9
        }
        shake = max(shake * Math.exp(-dt * 1.3), this.cue?.shake || 0)
        const amp = 0.0009 * sin(t * 2.1) + 0.0004 * sin(t * 3.7 + 1) + 0.0022 * shake * sin(t * 17) * (env.calm ? 0.25 : 1)
        const drift = env.calm ? 0.4 : 1
        threads.forEach(([a, b], i) => {
          pos[i * 6 + 2] = amp * drift * give(a[0], a[1])
          pos[i * 6 + 5] = amp * drift * give(b[0], b[1])
        })
        lines.attributes.position.needsUpdate = true
        if (dew.visible) {
          beads.forEach(({ p, size }, i) => dew.setMatrixAt(i, M.makeScale(size, size, size).setPosition(p[0], p[1], amp * drift * give(p[0], p[1]))))
          dew.instanceMatrix.needsUpdate = true
        }
        body.position.z = amp * drift + 0.0006
        // Breathing, and a leg lifted to feel the threads.
        bone.abdomen.rotation.x = 0.05 * sin(t * 1.8) + (env.calm ? 0.16 + 0.05 * sin(t * 5) : 0)
        for (const leg of made.spider.legs) {
          const p = t * (env.calm ? 2.2 : 1.2) + leg.i * 2.3 + leg.d
          const lift = max(0, sin(p * 0.8)) ** 8 * (leg.i === 0 || (env.calm && leg.i < 2) ? 1 : 0.35)
          bone[leg.name].rotation.x = -lift * 0.28
          bone[leg.name].rotation.z = 0.025 * sin(p * 2) * lift
        }
        this.doing = env.calm ? 'plucking a thread' : shake > 0.25 ? 'feeling the web shake' : 'waiting at the hub'
        placed(group, HUB, this.centre)
      },
      dispose() {
        lines.dispose()
        silk.dispose()
        dew.dispose()
      },
    }
    return self
  },
}
