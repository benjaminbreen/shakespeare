// What is going on at a door, a bench or a hive in a close view.
import * as T from 'three'
import { held } from './hand.js'
import { V, ease, clamp } from './act.js'
import { made, grown } from './props.js'
import { ball, rod, surf, lumps, mix, chance } from '../../creatures/small/kit.js'
import { finish as F } from '../../things/surfaces.js'

const { sin, cos, PI, max, min, abs, hypot, atan2 } = Math
const tau = PI * 2
const drop = (o) => {
  o.removeFromParent()
  o.traverse((n) => {
    n.geometry?.dispose()
    if (n.userData.own) n.material.dispose()
  })
}

// ---- An end of tallow, lit at the lantern, in his own hand.
function taper() {
  const g = new T.Group()
  g.add(made((b) => {
    b.kind = F.plain
    // It has burnt down on one side and run.
    b.lathe(0, 0, 0, [[-0.1, 0], [-0.1, 0.0125], [-0.02, 0.0118], [0.03, 0.0112], [0.046, 0.0108], [0.0485, 0.0092], [0.0462, 0.005], [0.0455, 0]], 0xe9dcae, 28)
    for (const [a, long, r] of [[0.4, 0.05, 0.0028], [2.1, 0.03, 0.0022], [3.6, 0.066, 0.003], [5.2, 0.022, 0.002]]) {
      const x = 0.0112 * cos(a), z = 0.0112 * sin(a)
      b.rod([x * 0.95, 0.045, z * 0.95], [x * 1.03, 0.045 - long, z * 1.03], r * 0.7, 0xf0e4ba, 8, r)
      b.oval(x * 1.05, 0.044 - long, z * 1.05, r * 2.1, r * 3, r * 2.1, 0xf0e4ba)
    }
    b.kind = F.plain
    b.rod([0, 0.044, 0], [0.0008, 0.055, 0.0003], 0.0011, 0x1a120c, 6, 0.0009)
  }))
  // The flame is one skin inside another, bent afresh each frame.
  const rows = 14, round = 12
  const skin = (color, opacity, wide, tall) => {
    const geometry = new T.LatheGeometry(Array.from({ length: rows + 1 }, () => new T.Vector2(0.001, 0)), round)
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide }))
    mesh.material.color.multiplyScalar(1.5)
    mesh.userData.own = true
    mesh.frustumCulled = false
    mesh.bend = (lean, side, height, thin) => {
      const p = geometry.attributes.position
      for (let i = 0; i <= round; i++)
        for (let j = 0; j <= rows; j++) {
          const v = j / rows, a = (i / round) * tau
          const r = wide * thin * sin(PI * v ** 0.62) ** 0.9 * (1 - 0.35 * v), y = tall * height * v
          p.setXYZ(i * (rows + 1) + j, r * cos(a) + lean * v * v, y * (1 - 0.45 * min(1, hypot(lean, side) * 16) * v), r * sin(a) + side * v * v)
        }
      p.needsUpdate = true
    }
    g.add(mesh)
    mesh.position.set(0.0006, 0.0485, 0)
    return mesh
  }
  const flame = [skin(0xff8a2a, 0.55, 0.0098, 0.056), skin(0xffc860, 0.8, 0.0064, 0.044), skin(0xfff2c4, 0.95, 0.0036, 0.03)]
  // A soft light round it.
  const size = 64, d = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const r = hypot((i % size) - 31.5, ((i / size) | 0) - 31.5) / 31.5
    d.set([255, 255, 255, 255 * max(0, 1 - r) ** 2.4], i * 4)
  }
  const map = new T.DataTexture(d, size, size)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const halo = new T.Sprite(new T.SpriteMaterial({ map, color: 0xff9a3c, transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false, fog: false }))
  halo.position.set(0, 0.07, 0)
  g.add(halo)
  g.burn = (t, wind) => {
    // `wind` from 0 to 1 lays it over; it catches, and comes up tall.
    const jump = 0.5 + 0.5 * sin(t * 19) * sin(t * 7.3)
    const lean = -0.034 * wind + 0.0022 * sin(t * 6.1) + 0.0016 * sin(t * 11.7), side = 0.006 * wind * sin(t * 17)
    const tall = 1 - 0.42 * wind + 0.07 * jump
    flame.forEach((f, i) => f.bend(lean * (1 - 0.2 * i), side, tall * (1 - 0.1 * i * wind), 1 - 0.22 * wind))
    halo.scale.setScalar(0.3 * (1 - 0.35 * wind + 0.05 * jump))
    halo.material.opacity = 0.42 - 0.2 * wind
  }
  g.free = () => (map.dispose(), halo.material.dispose())
  return g
}
const light = held(() => {
  const end = taper()
  return {
    things: [end], frame: 0.34, level: 0.08, at: [0.1, 0.35, 0.4],
    pose(arm, { t }) {
      const at = V(0.1, 0.3, 0.4)
      const has = arm?.take(at, { fingers: [-0.85, 0.2, 0.4], palm: [-0.4, 0.05, -0.9], elbow: [0.75, -0.85, -0.1], pad: [0.03, 0.08, 0.014], curl: 1.02 }) || at
      end.position.copy(has).add(V(0, 0.04, 0))
      // A draught, a catch, and another.
      const c = t % 3.4
      end.burn(t, ease(0.5, 0.75, c) * (1 - ease(1.25, 1.6, c)) + 0.75 * ease(2.0, 2.2, c) * (1 - ease(2.5, 2.9, c)))
    },
    dispose: () => end.free(),
  }
})

// ---- Bees at the door of the middle hive: some at the sill, some going out
// and some coming home.
const door = V(0, 0.5, 0.235) // in the frame of the bench, whose mark is at 0.7
const hive = ({ m, root }) => {
  const one = grown((k) => {
    ball(k, [0, 0, -0.0042], [0.0032, 0.003, 0.0056], 16, 12, (u, v, p) => [mix(0x3a2410, 0xc98a2c, 0.5 + 0.5 * sin(p[2] * 2600)), 'fur'])
    ball(k, [0, 0.0005, 0.0026], [0.0031, 0.0031, 0.0034], 14, 10, 0x8a6430, { nap: 'fur' })
    ball(k, [0, 0, 0.0066], [0.0022, 0.0021, 0.0017], 12, 8, 0x2a1c10)
    for (const d of [-1, 1]) {
      ball(k, [d * 0.0017, 0.0004, 0.0068], [0.0008, 0.0014, 0.0011], 8, 6, 0x0c0806, { nap: 'eye' })
      rod(k, [[d * 0.0007, 0.0014, 0.0078], [d * 0.0016, 0.0026, 0.0094], [d * 0.0021, 0.0018, 0.0112]], 0.00022, 4, 5, 0x1c120a)
      for (let i = 0; i < 3; i++) rod(k, [[d * 0.002, -0.0018, 0.0044 - i * 0.0019], [d * 0.0046, -0.0014, 0.0056 - i * 0.004], [d * 0.0052, -0.0042, 0.006 - i * 0.0048]], [0.0005, 0.0004, 0.00022], 4, 6, 0x24170c)
    }
  }, 40)
  // Wings: laid back in one that stands, a blur in one that flies.
  const petal = (spread) => {
    const s = new T.Shape()
    s.moveTo(0, 0)
    s.bezierCurveTo(0.0022, 0.0006, 0.0034, 0.006, 0.0014, 0.0096)
    s.bezierCurveTo(-0.0008, 0.0098, -0.0016, 0.004, 0, 0)
    const parts = [-1, 1].map((d) => new T.ShapeGeometry(s, 6).rotateX(-PI / 2).rotateY(-d * spread).translate(d * 0.0012, 0.0032, 0.0022))
    const p = parts.flatMap((q) => [...q.attributes.position.array]), at = parts[0].attributes.position.count
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex([...parts[0].index.array, ...[...parts[1].index.array].map((i) => i + at)])
    g.computeVertexNormals()
    parts.forEach((q) => q.dispose())
    return g
  }
  const glass = new T.MeshBasicMaterial({ color: 0xe8e2d2, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false })
  const count = 30, stand = 9, group = new T.Group()
  const bodies = new T.InstancedMesh(one.geometry, one.material, count)
  const shut = new T.InstancedMesh(petal(0.35), glass, stand), open = new T.InstancedMesh(petal(1.35), glass, count - stand)
  shut.userData.own = true
  for (const i of [bodies, shut, open]) {
    i.frustumCulled = false
    group.add(i)
  }
  group.position.set(m.x, m.y - 0.7, m.z)
  group.rotation.y = m.face ?? 0
  root.add(group)
  const o = new T.Object3D(), flat = new T.Matrix4(), way = V(0, 0, 0), size = 1.7
  let t = 0
  const at = (i, k, to) => {
    // Out from the door in a bend of its own, and up over the pentice.
    const side = (chance(i * 3.1) - 0.5) * 1.5, high = 0.14 + 0.5 * chance(i * 5.7), far = 0.55 + 0.7 * chance(i * 7.9)
    return to.set(door.x + side * k ** 1.4 + 0.035 * sin(k * 14 + i), door.y + 0.012 + high * k ** 1.3 + 0.03 * sin(k * 11 + i * 2), door.z + far * k ** 0.8 + 0.02 * sin(k * 17 + i))
  }
  const face = group.rotation.y, mid = V(door.x, door.y + 0.07, door.z - 0.06).applyAxisAngle(V(0, 1, 0), face).add(group.position)
  return {
    step(dt) {
      t += dt
      for (let i = 0; i < count; i++) {
        if (i < stand) {
          // Shoulder to shoulder at the sill, turning to each one that comes.
          const c = i - (stand - 1) / 2, walk = sin(t * 0.8 + i * 2.3)
          o.position.set(door.x + c * 0.017 + 0.006 * walk, door.y - 0.012, door.z + 0.018 + 0.014 * chance(i * 9) + 0.004 * sin(t * 1.3 + i))
          o.rotation.set(-0.08, (chance(i * 4) - 0.5) * 1.6 + 0.7 * sin(t * 0.9 + i * 1.7) + (i % 3 ? 0 : PI), 0, 'YXZ')
          o.scale.setScalar(size)
        } else {
          const home = i % 2, k0 = (t * (0.2 + 0.1 * chance(i)) + chance(i * 11)) % 1, k = home ? 1 - k0 : k0
          at(i, k, o.position)
          at(i, clamp(k + (home ? -0.03 : 0.03)), way)
          o.rotation.set(0.12, atan2(way.x - o.position.x, way.z - o.position.z), 0.2 * sin(t * 9 + i), 'YXZ')
          // They are lost to sight at the far end and in the dark of the door.
          o.scale.setScalar(size * ease(0, 0.05, k) * (1 - ease(0.93, 1, k)) + 1e-4)
        }
        o.updateMatrix()
        bodies.setMatrixAt(i, o.matrix)
        if (i < stand) shut.setMatrixAt(i, o.matrix)
        else {
          flat.makeRotationZ(0.5 * sin(t * 90 + i * 2))
          open.setMatrixAt(i - stand, flat.premultiply(o.matrix))
        }
      }
      for (const i of [bodies, shut, open]) i.instanceMatrix.needsUpdate = true
    },
    view: (stage) => ({ x: mid.x, y: mid.y + (stage === 'thought' ? 0.06 : 0), z: mid.z, foot: m.y - 0.7, frame: stage === 'thought' ? 1.15 : 0.5, face, level: 0.12 }),
    dispose() {
      drop(group)
      for (const i of [bodies, shut, open]) i.dispose()
      one.geometry.dispose()
    },
  }
}

// ---- The candle in a lantern, seen as a blur through the horn. It is laid on
// the panes, bright where they stand between the eye and the flame.
const horn = ({ m, root }) => {
  if (m.face === undefined) return {}
  const r = m.r > 0.26 ? 0.1492 : 0.0868, high = m.r > 0.26 ? 0.352 : 0.236, across = 7, up = 13
  const points = [], index = []
  for (let pane = 0; pane < 6; pane++) {
    const a = (pane * tau) / 6, b = a + tau / 6, at = points.length / 3
    for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) {
      const k = i / across
      points.push(r * (sin(a) * (1 - k) + sin(b) * k), high * (j / up - 0.5), r * (cos(a) * (1 - k) + cos(b) * k))
      if (i && j) {
        const q = at + j * (across + 1) + i
        index.push(q - across - 2, q - across - 1, q, q - across - 2, q, q - 1)
      }
    }
  }
  const g = new T.BufferGeometry(), n = points.length / 3, shade = new Float32Array(n * 3)
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.BufferAttribute(shade, 3))
  g.setIndex(index)
  const panes = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true }))
  panes.userData.own = true
  panes.position.set(m.x, m.y, m.z)
  panes.rotation.y = m.face
  root.add(panes)
  let t = 0
  const eye = V()
  const step = (dt, { eye: from } = {}) => {
    t += dt
    if (from) panes.worldToLocal(eye.set(...from))
    else eye.set(0, 0, 3)
    // The flame stands a third of the way up, and is never quite still.
    const fx = 0.004 * sin(t * 5.3), fy = -high * 0.13, tall = 1 + 0.12 * sin(t * 13) * sin(t * 4.1), force = 1 + 0.1 * sin(t * 17) * sin(t * 6.3)
    for (let i = 0; i < n; i++) {
      const px = points[i * 3], py = points[i * 3 + 1], pz = points[i * 3 + 2]
      // How far the line from the eye through this point passes from it.
      const dx = px - eye.x, dy = py - eye.y, dz = pz - eye.z, k = ((fx - eye.x) * dx + (fy - eye.y) * dy - eye.z * dz) / (dx * dx + dy * dy + dz * dz)
      const x = hypot(eye.x + dx * k - fx, eye.z + dz * k), y = (eye.y + dy * k - fy) / tall
      const flame = Math.exp(-((x / 0.017) ** 2) - ((y - 0.012) / (y > 0.012 ? 0.05 : 0.026)) ** 2)
      const glow = Math.exp(-hypot(x, y * 0.8) / (r * 0.62)) * force, grain = 0.92 + 0.16 * lumps(px * 60, py * 24, pz * 60)
      shade[i * 3] = (0.34 + 0.9 * glow) * grain + 2.4 * flame
      shade[i * 3 + 1] = (0.12 + 0.52 * glow) * grain + 2.05 * flame
      shade[i * 3 + 2] = (0.018 + 0.13 * glow) * grain + 1.15 * flame
    }
    g.attributes.color.needsUpdate = true
  }
  step(0)
  return { step, view: () => ({ x: m.x, y: m.y, z: m.z, foot: m.y - 0.3, frame: m.r > 0.26 ? 0.95 : 0.75, face: m.face }), dispose: () => drop(panes) }
}

// ---- A pebble, and the bowl that has met it.
const pebble = ({ m, g, root }) => {
  const stone = grown((k) => surf(k, (u, v) => {
    const a = u * tau, b = v * PI, r = 1 + 0.16 * (lumps(cos(a) * sin(b) * 2 + 4, cos(b) * 2, sin(a) * sin(b) * 2) - 0.5)
    return [0.011 * r * sin(b) * cos(a), 0.0085 + 0.0085 * r * -cos(b), 0.0095 * r * sin(b) * sin(a)]
  }, 26, 18, (u, v, p) => [mix(0x8f8878, 0xd8d0bc, lumps(p[0] * 260, p[1] * 260, p[2] * 260)), 'bare']), 3)
  // On the side the bowl was going to, across the picture from him.
  const yaw = atan2(g.p.x - m.x, g.p.z - m.z) + PI / 2 - 0.6, bowl = m.r - 0.045, r = Math.sqrt(bowl * 0.018) + 0.007
  const x = m.x + sin(yaw) * r, z = m.z + cos(yaw) * r
  const foot = m.y - 0.06
  stone.position.set(x, foot, z)
  stone.scale.setScalar(0.62)
  root.add(stone)
  return {
    view: (stage) => ({ x: m.x + sin(yaw) * bowl * 0.6, y: m.y, z: m.z + cos(yaw) * bowl * 0.6, foot, frame: stage === 'thought' ? 0.34 : 0.26, level: 0.3 }),
    dispose: () => drop(stone),
  }
}

// ---- A pond in a village, looked down on from the bank, so that the green of
// it is seen from side to side.
const mantle = ({ m }) => ({
  view: (stage) => ({ x: m.x, y: m.y + 0.02, z: m.z, foot: m.y, frame: stage === 'thought' ? 3.2 : 2.3, level: 0.52 }),
})

// The scarecrow from the front, with the crow on the arm nearer the middle of
// the picture, wherever Will came up from.
const perch = ({ m }) => ({
  view: (stage) => ({ x: m.x + 0.1 * cos(m.face), y: m.y + 0.14, z: m.z - 0.1 * sin(m.face), foot: m.y - 1.2, frame: stage === 'thought' ? 1.9 : 1.55, level: 0.03, beast: true, alone: true, bearing: m.face - 0.3 }),
})

export const places = { light, horn, hive, pebble, mantle, perch }
