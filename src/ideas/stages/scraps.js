// What is put down beside the animals for a close view: a cat's fish in a
// bowl, a pig's crust. Metres, life size, each standing on y = 0.
import * as T from 'three'
import { finish as F } from '../../things/surfaces.js'
import { surf, ball, rod, lumps, ease, clamp, lerp, mix, chance } from '../../creatures/small/kit.js'
import { made, grown } from './props.js'

const { sin, cos, PI, hypot, max, min, exp, abs } = Math
const tau = PI * 2
const own = (mesh) => ((mesh.userData.own = true), mesh)

// ---- A shallow brown bowl, glazed inside, with water in it and a gudgeon.
export const BOWL = 0.078
export function fishBowl() {
  const g = new T.Group(), level = 0.035, inside = 0.0665
  g.add(made((b) => {
    b.kind = F.plain
    b.lathe(0, 0, 0, [[0.002, 0], [0.002, 0.036], [0, 0.04], [0.004, 0.044], [0.018, 0.058], [0.034, 0.07], [0.042, 0.0745], [0.047, BOWL], [0.0505, 0.0775], [0.0512, 0.0735], [0.049, 0.0705]], 0x94573a, 48)
    b.lathe(0, 0, 0, [[0.049, 0.0705], [0.04, 0.068], [0.026, 0.0595], [0.012, 0.045], [0.0075, 0.026], [0.0068, 0]], 0xd8bd86, 48)
    b.kind = F.glaze
    // Where the glaze ran down outside.
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + 0.3, l = 0.012 + 0.016 * chance(i * 5)
      const at = (y) => { const r = lerp(0.0775, 0.056, clamp((0.048 - y) / 0.032)) + 0.0004; return [sin(a) * r, y, cos(a) * r] }
      b.rod(at(0.048), at(0.048 - l), 0.0022, 0xa87434, 6)
    }
  }))
  // It stands on a square trencher, which is thicker than any cloth that may
  // be spread on the board.
  const foot = 0.024
  g.add(made((b) => {
    b.kind = F.plain
    b.box(0, -foot / 2, 0, 0.112, foot, 0.112, 0x7a5c3c)
  }))
  // The fish: dark along the back, pale below, and a row of blots between.
  const L = 0.058
  const fish = new T.Group(), body = grown((k) => {
    const table = [[0, 0.0008, 0.0012], [0.05, 0.0034, 0.0034], [0.16, 0.0058, 0.0055], [0.3, 0.0068, 0.0058], [0.5, 0.0056, 0.0045], [0.72, 0.0034, 0.0025], [0.9, 0.0021, 0.0012], [1, 0.0019, 0.0007]]
    const row = (v) => {
      let i = 0
      while (i < table.length - 2 && v > table[i + 1][0]) i++
      const a = table[i], b = table[i + 1], f = clamp((v - a[0]) / (b[0] - a[0]))
      return [lerp(a[1], b[1], f), lerp(a[2], b[2], f)]
    }
    surf(k, (u, v) => {
      const [h, w] = row(v), a = u * tau
      return [cos(a) * w, sin(a) * h, L * (0.42 - v)]
    }, 26, 44, (u, v) => {
      const y = sin(u * tau), blot = ease(0.25, 0.75, sin(v * 46)) * ease(0.5, 0.05, abs(y - 0.2))
      const scale = 0.5 + 0.5 * sin(v * 150 + (Math.floor(u * 26) % 2) * PI)
      return [mix(0xb9b08e, 0x4a4a2c, ease(-0.05, 0.7, y)).lerp(new T.Color(0xeae2ca), ease(-0.1, -0.6, y)).lerp(new T.Color(0x22261c), 0.7 * blot).multiplyScalar(0.86 + 0.2 * scale), 'eye']
    }, { nap: 'eye' })
    for (const d of [-1, 1]) {
      ball(k, [d * 0.0036, 0.0021, L * 0.33], [0.0011, 0.0015, 0.0015], 12, 9, (u, v, p) => [hypot(p[1] - 0.0021, p[2] - L * 0.33) < 0.0008 ? 0x0a0a08 : 0xc9a640, 'eye'])
      // A barbel at each corner of the mouth, and the fins he rests on.
      rod(k, [[d * 0.0016, -0.0018, L * 0.405], [d * 0.003, -0.0036, L * 0.4]], [0.0003, 0.0001], 5, 4, 0xb09a6a)
      surf(k, (u, v) => [d * (0.004 + 0.012 * u), -0.0032 - 0.0025 * u, L * 0.2 - 0.004 * u - 0.008 * v * (0.35 + u)], 5, 8, (u, v) => [mix(0xb79a62, 0x6e5a34, 0.5 + 0.5 * sin(v * 40)), 'horn'], { closed: false })
      surf(k, (u, v) => [0.0004 * sin(v * 9), d * v * (0.0015 + 0.0068 * u), -L * 0.57 - 0.0115 * u * (0.7 + 0.3 * v)], 6, 9, (u, v) => [mix(0xa98c58, 0x5b4a2c, 0.5 + 0.5 * sin(u * 22 + v * 9)), 'horn'], { closed: false })
    }
    surf(k, (u, v) => [0, 0.005 + 0.0085 * u * sin(PI * (0.25 + 0.65 * v)), L * (0.13 - 0.16 * v) - 0.004 * u], 5, 9, (u, v) => [mix(0xa98c58, 0x4e4128, 0.5 + 0.5 * sin(v * 44)), 'horn'], { closed: false })
  }, 8)
  body.castShadow = false
  fish.add(body)
  fish.scale.setScalar(1.2)
  g.add(fish)
  const P = body.geometry.attributes.position, rest = Float32Array.from(P.array)
  // The water over him.
  const rings = 18, turns = 48, place = [], normal = [], index = []
  for (let i = 0; i <= rings; i++) for (let j = 0; j < turns; j++) {
    const a = (j / turns) * tau, q = (i / rings) * inside
    place.push(sin(a) * q, 0, cos(a) * q)
    normal.push(0, 1, 0)
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < turns; j++) {
    const a = i * turns + j, b = i * turns + ((j + 1) % turns)
    index.push(a, a + turns, b, b, a + turns, b + turns)
  }
  const sheet = new T.BufferGeometry()
  sheet.setAttribute('position', new T.Float32BufferAttribute(place, 3))
  sheet.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  sheet.setIndex(index)
  const water = own(new T.Mesh(sheet, new T.MeshPhongMaterial({ color: 0x6d8580, transparent: true, opacity: 0.2, depthWrite: false, specular: 0x6c6c66, shininess: 120 })))
  water.position.y = level
  g.add(water)
  const N = sheet.attributes.normal, W = sheet.attributes.position
  let way = 0.6, along = 0, speed = 0.05, fright = 0
  return Object.assign(g, {
    level, foot, fish,
    // Where he is, in the bowl's own frame.
    at: (to) => to.copy(fish.position),
    // `stir` is how lately the paw has been at the water, from 1 down to 0,
    // and `from` where, [x, z].
    step(dt, t, stir = 0, from = null) {
      // Round and round, nose to the side, faster when he is frightened.
      fright = max(stir, fright - dt * 0.6)
      speed += (0.018 + 0.016 * max(0, sin(t * 0.8)) + 0.13 * fright - speed) * min(1, dt * 4)
      const R = 0.034 + 0.003 * sin(t * 0.7)
      way += (speed * dt) / R
      along += dt * (5 + speed * 190)
      fish.position.set(sin(way) * R, 0.0205 + 0.002 * sin(t * 0.9), cos(way) * R)
      fish.rotation.y = way + PI / 2 + 0.12
      for (let i = 0; i < P.count; i++) {
        const z = rest[i * 3 + 2], f = clamp((L * 0.42 - z) / L)
        // Bent to the curve he swims in, with a wave going back along him.
        P.setX(i, rest[i * 3] + (0.5 * (z * z)) / R / 1.2 + 0.0052 * f * f * (0.6 + 6 * speed) * sin(along - f * 4.2))
      }
      P.needsUpdate = true
      for (let i = 0; i < W.count; i++) {
        const x = W.getX(i), z = W.getZ(i)
        let sx = 0.05 * sin(x * 90 + t * 2.3) + 0.04 * sin(z * 60 - t * 1.9), sz = 0.05 * sin(z * 84 - t * 2) + 0.04 * sin(x * 70 + t * 1.6)
        if (stir > 0 && from) {
          const dx = x - from[0], dz = z - from[1], d = hypot(dx, dz) || 1e-4, s = 0.75 * stir * exp(-d * 9) * sin(d * 420 - t * 34)
          sx += (dx / d) * s
          sz += (dz / d) * s
        }
        const l = hypot(sx, 1, sz)
        N.setXYZ(i, -sx / l, 1 / l, -sz / l)
      }
      N.needsUpdate = true
    },
  })
}

// Crumbs of bread, a few of them bigger, over a hand's breadth of ground.
export function crumbs(n) {
  const at = new T.Object3D(), shade = new T.Color()
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial(), n)
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = 0.055 * Math.sqrt((i + 0.5) / n), k = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, s = 0.0012 + 0.0022 * k ** 3
    at.position.set(r * Math.sin(a) * 1.3, s * 0.7, r * Math.cos(a))
    at.rotation.set(k * 9, k * 23, k * 5)
    at.scale.set(s * 1.3, s * 0.8, s)
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
    mesh.setColorAt(i, shade.set(k > 0.5 ? 0xd9c79c : 0xb98f58))
  }
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  return mesh
}

// Take a thing away with all it was made of.
export function clear(o) {
  o.removeFromParent()
  o.traverse((n) => {
    n.geometry?.dispose()
    if (n.userData.own) n.material.dispose()
  })
}
