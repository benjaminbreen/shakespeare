// A garden snail crossing a fallen leaf, its trail behind it.
import * as T from 'three'
import { Model, skinned, still, surf, rod, ball, eye, leaf, shade, mix, chance, lumps, ease, clamp, lerp, placed, tau, V } from './kit.js'

const { sin, cos, PI, max, min, hypot, abs } = Math

const TURNS = 3.7
const GROW = Math.log(2.05) / tau
const LAST = 0.0101 // radius of the whorl at the mouth
const END = -1.75 // where on the circle the mouth is: low and forward
// The shell's coil: the middle of the tube at f of the way from the apex.
function coil(f) {
  const th = (f - 1) * TURNS * tau
  const r = LAST * Math.exp(GROW * th)
  const a = END + th
  const R = r * 0.86
  // The spire stands out to the snail's right.
  return { a, r, c: [-0.0112 * (1 - r / LAST), 0.0196 + sin(a) * R, -0.0062 + cos(a) * R] }
}

const ground = 0xa8813e, band = 0x4a2a14, pale = 0xd9bd76
function shellColor(u, v) {
  // Round the whorl: 0 is outermost, a quarter is the side that shows.
  const g = (x, c, w) => ease(w + 0.012, w - 0.008, abs(x - c))
  const x = ((u % 1) + 1) % 1
  const dark = max(g(x, 0.015, 0.035), g(x, 0.14, 0.022), g(x, 0.262, 0.032), g(x, 0.738, 0.032), g(x, 0.86, 0.022))
  // Bands are broken by pale zigzags, and growth has left fine ridges.
  const zig = ease(0.62, 0.8, lumps(v * 75, x * 17, 3))
  const ridge = 0.9 + 0.16 * chance(Math.round(v * 96)) + 0.1 * (lumps(v * 160, x * 6, 1) - 0.5)
  const base = mix(ground, pale, 0.65 * lumps(v * 22, x * 9, 7))
  // The seam where each whorl lies on the one before, seen as a fine line.
  const seam = g(x, 0.6, 0.012)
  return base.lerp(new T.Color(band), dark * (1 - 0.75 * zig)).lerp(new T.Color(0x2e1a0c), seam).multiplyScalar(ridge)
}

function shell(k) {
  surf(
    k,
    (u, v) => {
      const { a, r, c } = coil(v)
      const p = u * tau, fine = 1 + 0.012 * sin(v * 600) * ease(0.4, 0.7, v)
      // Out along the coil's radius and across the snail.
      const R = r * cos(p) * fine
      return [c[0] + r * 1.08 * sin(p) * fine, c[1] + sin(a) * R, c[2] + cos(a) * R]
    },
    24,
    76,
    (u, v) => [shellColor(u, v), 'horn'],
  )
  // The pale lip round the mouth, and the dark inside it.
  const end = coil(1)
  const ring = (u, s) => {
    const p = u * tau
    return [end.c[0] + end.r * 1.08 * sin(p) * s, end.c[1] + sin(end.a) * end.r * cos(p) * s, end.c[2] + cos(end.a) * end.r * cos(p) * s]
  }
  const lip = []
  for (let i = 0; i <= 24; i++) lip.push(ring(i / 24, 1.02))
  rod(k, lip, 0.0007, 5, 30, 0xcdbb8e, { nap: 'horn', up: [1, 0, 0] })
  surf(k, (u, v) => ring(u, v * 0.96), 14, 2, () => 0x6e5c46, { closed: false })
  // The apex is closed with a bead.
  const tip = coil(0.02)
  ball(k, tip.c, [tip.r * 1.15, tip.r * 1.15, tip.r * 1.15], 10, 6, 0xb89a60, { nap: 'horn' })
}

const flesh = 0x9c8b70, back = 0x6e5c46
function skinColor(p) {
  const up = ease(0.001, 0.008, p[1])
  const n = lumps(p[0] * 900, p[1] * 900, p[2] * 900)
  return mix(0xc4b492, mix(flesh, back, ease(0.5, 0.8, lumps(p[0] * 300, p[1] * 300, p[2] * 300))), up).multiplyScalar(0.8 + 0.4 * n)
}

function foot(k) {
  // A flat sole under a rounded back, from the tail tip to the head.
  const spine = [
    // z, half width, height
    [-0.043, 0.0004, 0.0008], [-0.036, 0.0022, 0.0022], [-0.022, 0.0048, 0.0046], [-0.004, 0.0068, 0.0068],
    [0.011, 0.0064, 0.0086], [0.02, 0.0056, 0.0112], [0.027, 0.0054, 0.0128], [0.032, 0.0047, 0.0114], [0.0352, 0.0004, 0.006],
  ]
  const at = (v) => {
    const x = clamp(v) * (spine.length - 1), i = min(spine.length - 2, Math.floor(x)), f = x - i
    const p = spine[max(0, i - 1)], q = spine[i], r = spine[i + 1], s = spine[min(spine.length - 1, i + 2)]
    return q.map((_, j) => 0.5 * (2 * q[j] + (r[j] - p[j]) * f + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * f * f + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * f * f * f))
  }
  surf(
    k,
    (u, v) => {
      const [z, w, h] = at(v)
      const a = u * tau, c = cos(a), s = sin(a)
      const width = max(0.0002, w), y = c > 0 ? max(0.0002, h) * c ** 0.9 : 0.0009 * c
      // The skirt of the foot flares where it meets the ground.
      const flare = 1 + 0.16 * ease(0.45, 0.05, abs(c)) + 0.02 * sin(v * 90) * ease(0.3, 0, c)
      return [s * width * flare, 0.0012 + y, z]
    },
    20,
    30,
    (u, v, p) => [skinColor(p), 'wart'],
  )
}

// A horn: two lengths, each on its own bone, with an eye on the long pair.
function horns(m) {
  const made = []
  for (const side of [-1, 1])
    for (const [name, long, root, mid, tip, r] of [
      ['up', true, [0.0026, 0.0128, 0.0285], [0.0052, 0.019, 0.0345], [0.0076, 0.0245, 0.0405], 0.00125],
      ['low', false, [0.0028, 0.0058, 0.033], [0.0042, 0.0058, 0.0365], [0.0056, 0.005, 0.0395], 0.0008],
    ]) {
      const s = (p) => [p[0] * side, p[1], p[2]]
      const a = m.bone(`${name}${side}a`, s(root))
      const b = m.bone(`${name}${side}b`, s(mid), `${name}${side}a`)
      m.on(a, (k) => rod(k, [s(root), s(mid)], [r * 1.5, r * 1.05], 8, 3, (u, v, p) => skinColor(p), { nap: 'slime' }))
      m.on(b, (k) => {
        rod(k, [s(mid), s(tip)], [r, r * 0.8], 8, 2, () => mix(back, flesh, 0.5), { nap: 'slime' })
        ball(k, s(tip), [r * 1.45, r * 1.45, r * 1.45], 10, 6, long ? 0x6e5c46 : 0x8a7a62, { nap: 'slime' })
        if (long) eye(k, [side * (tip[0] + r), tip[1] + r * 0.5, tip[2] + r * 0.7], r * 0.62)
      })
      made.push({ a, b, name: `${name}${side}`, side, long })
    }
  return made
}

const LEAF = { from: [0.004, 0.0012, -0.082], to: [-0.006, 0.0022, 0.088], width: 0.082 }
// The height of the leaf under a point of its midline, where the snail walks.
const onLeaf = (z) => 0.0022

export default {
  look: 'snail',
  hug: true,
  thing: {
    kind: 'Creature',
    name: 'Snail',
    also: 'Cornu aspersum',
    note: 'A garden snail on a fallen leaf. In Venus and Adonis, printed this spring, the snail draws back its tender horns into its shell when they are touched.',
  },
  r: 0.035,
  tall: 0.035,
  clear: 0.12,
  near: 8.5,
  chance: (hour, rain) => (rain > 0.25 ? 5 : hour === 0 ? 2.4 : 1),
  *build() {
    const m = new Model(14)
    const body = m.bone('body', [0, 0, 0])
    const house = m.bone('shell', [0, 0.012, -0.004])
    m.on(house, shell)
    yield
    m.on(body, foot)
    // The neck of flesh that joins the foot to the mouth of the shell.
    const mouth = coil(1).c
    m.on(body, (k) => rod(k, [[mouth[0], mouth[1], mouth[2] - 0.003], [mouth[0] * 0.5, 0.0085, 0.004], [0, 0.0065, 0.015]], [0.0078, 0.0064, 0.0045], 14, 7, (u, v, p) => [skinColor(p), 'wart']))
    yield
    const list = horns(m)
    const under = new Model(8)
    under.on(0, (k) => leaf(k, LEAF.from, LEAF.to, LEAF.width, 0x8f6c22, { cup: 0.09, vein: 0xc3a250, n: 22, m: 12, edge: (v) => sin(PI * v ** 0.75) ** 0.7 * (1 - 0.05 * abs(sin(v * 23))) }))
    under.on(0, (k) => rod(k, [LEAF.from, [0.006, 0.001, -0.095], [0.012, 0.0012, -0.106]], 0.0011, 6, 6, 0x8a6a2c, { nap: 'horn' }))
    return { ...m.done(), horns: list.map((h) => ({ name: h.name, side: h.side, long: h.long })), leaf: under.done() }
  },
  make(made, ctx) {
    const group = new T.Group()
    group.position.set(ctx.x, ctx.y, ctx.z)
    // It crosses the line of the wall.
    group.rotation.y = ctx.face + PI / 2
    const { mesh, bone } = skinned(made)
    const creature = new T.Group()
    creature.add(mesh, shade(0.012, 0.045, 0.0004))
    group.add(still(made.leaf), creature)
    const trail = makeTrail()
    group.add(trail.mesh)
    let z = -0.035, way = 1, heading = 0, drawn = 0, next = 2 + ctx.rng() * 4, out = 1
    trail.start(z - 0.036)
    const self = {
      group,
      bodies: [creature, trail.mesh],
      centre: { x: 0, y: 0, z: 0 },
      face: group.rotation.y,
      doing: 'crawling',
      step(t, dt, env) {
        // About a millimetre a second, turning round at the end of the leaf.
        const turning = abs(heading - (way > 0 ? 0 : PI)) > 0.01, cue = this.cue
        if (cue && !turning) z += 0
        else if (turning) heading = clamp(heading + way * -dt * 0.16, 0, PI)
        else {
          z += way * dt * (env.calm ? 0.0006 : 0.0012)
          if (z * way > 0.038) way = -way
        }
        creature.position.set(0, onLeaf(z), z)
        creature.rotation.y = heading
        trail.follow(z - cos(heading) * 0.036, creature.position.y)
        // The foot works in a slow ripple and the shell sways over it.
        bone.shell.rotation.z = 0.05 * sin(t * 0.7)
        bone.shell.rotation.y = 0.04 * sin(t * 0.43)
        bone.body.scale.z = 1 + 0.015 * sin(t * 1.6)
        // Now and then one horn is drawn right in and put out again.
        if (t > next) {
          drawn = 2.4
          next = t + (env.calm ? 5 : 9) + ctx.rng() * 6
          out = ctx.rng() < 0.5 ? -1 : 1
        }
        drawn = cue ? 0 : max(0, drawn - dt)
        // Touched, all four go in at once and he shrinks into his shell.
        const touched = cue?.pull || 0
        const pull = drawn > 0 ? ease(2.4, 1.7, drawn) * ease(0, 1.1, drawn) : 0
        bone.body.scale.z *= 1 - 0.13 * touched
        bone.body.scale.x = 1 + 0.05 * touched
        bone.shell.position.y = bone.shell.rest.y - 0.0022 * touched
        bone.shell.position.z = bone.shell.rest.z + 0.004 * touched
        const feel = env.calm ? 1.8 : 1
        for (const h of made.horns) {
          const a = bone[h.name + 'a'], b = bone[h.name + 'b']
          const p = t * (h.long ? 0.9 : 1.7) + h.side * 1.9
          a.rotation.y = feel * 0.2 * h.side * sin(p * 0.8)
          a.rotation.x = feel * 0.14 * sin(p * 1.3 + h.side)
          b.rotation.y = feel * 0.16 * sin(p * 1.9)
          b.rotation.x = feel * 0.2 * sin(p * 1.1 + 2)
          const k = max(touched, h.side === out ? pull * (h.long ? 1 : 0.6) : env.calm ? pull * 0.5 : 0)
          a.scale.setScalar(1 - 0.82 * k)
          b.scale.setScalar(1 - 0.5 * k)
        }
        this.doing = turning ? 'turning round' : pull > 0.3 ? 'drawing in a horn' : env.calm ? 'feeling about' : 'crawling'
        placed(group, [0, 0.016, z], this.centre)
        this.face = group.rotation.y + heading
      },
      // Where the tip of one of the long horns is.
      horn(side, to) {
        const b = bone['up' + side + 'b']
        b.updateWorldMatrix(true, false)
        return to.set(side * 0.0024, 0.0055, 0.006).applyMatrix4(b.matrixWorld)
      },
      dispose: () => trail.dispose(),
    }
    return self
  },
}

// The silver left behind: a flat ribbon that lengthens as the snail goes and
// breaks into dry flecks where it is old.
function makeTrail() {
  const n = 70
  const pos = new Float32Array(n * 2 * 3), color = new Float32Array(n * 2 * 4), norm = new Float32Array(n * 2 * 3)
  const index = []
  for (let i = 0; i < n * 2; i++) norm[i * 3 + 1] = 1
  for (let i = 0; i < n - 1; i++) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.BufferAttribute(norm, 3))
  g.setAttribute('color', new T.BufferAttribute(color, 4))
  g.setIndex(index)
  const material = new T.MeshPhongMaterial({ vertexColors: true, transparent: true, depthWrite: false, specular: 0x777777, shininess: 60, emissive: 0x0c0e10, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  const points = []
  const write = () => {
    for (let i = 0; i < n; i++) {
      const p = points[min(points.length - 1, i)]
      const w = 0.0028 * (0.75 + 0.45 * chance(Math.round(p[0] * 900)))
      const age = i / max(1, points.length - 1)
      const a = i < points.length ? (0.1 + 0.2 * chance(Math.round(p[0] * 700) + 3)) * (0.5 + 0.5 * age) : 0
      for (const s of [0, 1]) {
        pos.set([(s ? w : -w) + 0.0004 * sin(p[0] * 700), p[1] + 0.00025, p[0]], (i * 2 + s) * 3)
        color.set([0.82, 0.86, 0.9, a], (i * 2 + s) * 4)
      }
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true
  }
  return {
    mesh,
    start(z) {
      // What it has already laid on the way here.
      for (let i = 24; i >= 0; i--) points.push([z - i * 0.0022, onLeaf(z)])
      write()
    },
    follow(z, y) {
      if (abs(z - points.at(-1)[0]) < 0.0018) return
      points.push([z, y])
      if (points.length > n) points.shift()
      write()
    },
    dispose() {
      g.dispose()
      material.dispose()
    },
  }
}
