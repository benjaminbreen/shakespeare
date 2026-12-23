// Things in the fields for Will to stop at: the scarecrow in the winter corn,
// and what he can see from a distance, which is a mill at work and London.
import * as T from 'three'
import { made } from '../ideas/stages/props.js'
import { finish as F } from '../things/surfaces.js'
import { crow, perched } from '../creatures/small/crow.js'
import { scarecrows } from './growth.js'
import { hidden } from './solids.js'
import { beyond } from './lie.js'

const { sin, cos, PI, hypot, atan2, abs, max, min } = Math
const thing = { kind: 'Field', name: 'A scarecrow', also: '', note: 'Set up when the wheat was sown at Michaelmas. A boy with a clapper cost a penny or two a day, and this cost an old coat.' }
const coats = [[0x54402f, 0x2c2621], [0x474a3e, 0x3a2d22], [0x3f3a42, 0x2a2624]]

// A coat and a hat on two sticks, filled out with straw.
function dressed([cloth, felt]) {
  const g = new T.Group(), straw = [0xb99a58, 0xa88a4c, 0xc8ab68]
  const tuft = (b, x, y, z, dx, dy, dz, n, wide, long) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = wide * Math.sqrt((i + 0.5) / n), l = long * (0.6 + 0.4 * abs(sin(i * 5.3)))
      const u = cos(a) * r, v = sin(a) * r
      b.rod([x + (dx ? 0 : u), y + (dx ? u : 0), z + v], [x + dx * l + (dx ? 0 : u * 1.9), y + dy * l + (dx ? u * 1.9 - l * 0.25 : 0), z + dz * l + v * 1.9], 0.0026, straw[i % 3], 4, 0.0016)
    }
  }
  g.add(made((b) => {
    b.kind = F.oak
    b.rod([0.012, -0.12, 0], [0, 1.66, 0], 0.024, 0x6f6250, 9, 0.019)
    b.rod([-0.8, 1.345, 0.03], [0.8, 1.375, 0.028], 0.017, 0x786a56, 8, 0.013)
    b.kind = F.plain
    // The body of the coat, with its skirt hanging in folds.
    b.lathe(0, 0, 0, [[0.6, 0.285], [0.62, 0.29], [0.76, 0.258], [0.9, 0.226], [1.0, 0.207], [1.12, 0.214], [1.24, 0.226], [1.34, 0.222], [1.405, 0.17], [1.44, 0.095], [1.455, 0.07]], cloth, 44, 0.66, 0.085)
    b.lathe(0, 0, 0, [[0.605, 0.262], [0.9, 0.205]], 0x1c1512, 24, 0.62)
    // Where it was darned, and the edge it is buttoned along.
    b.oval(0.085, 1.1, 0.137, 0.085, 0.1, 0.012, 0x8a7a5e, [0, 0.35, 0.2])
    b.oval(-0.11, 0.82, 0.146, 0.07, 0.09, 0.012, 0x4c4a55, [0, -0.35, -0.1])
    for (let i = 0; i < 5; i++) if (i !== 3) b.oval(0.004, 1.32 - i * 0.082, 0.147 - (i < 2 ? 0 : 0.006), 0.016, 0.016, 0.01, 0x8d7440)
    // A sack for a head, tied at the neck.
    b.kind = F.linen
    b.lathe(0, 0, 0.012, [[1.44, 0.05], [1.465, 0.045], [1.49, 0.078], [1.54, 0.106], [1.6, 0.114], [1.66, 0.103], [1.7, 0.07], [1.72, 0.01]], 0xb09c72, 22, 1.02, 0.03)
    b.kind = F.twine
    b.lathe(0, 0, 0.012, [[1.455, 0.05], [1.462, 0.054], [1.472, 0.052]], 0x7c6a48, 16)
    b.kind = F.plain
    for (const s of [-1, 1]) b.oval(s * 0.04, 1.6, 0.121, 0.022, 0.026, 0.008, 0x241c16)
    b.rod([-0.034, 1.538, 0.115], [0.03, 1.533, 0.116], 0.0035, 0x2a2019, 5)
    tuft(b, 0, 0.64, 0, 0, -1, 0, 46, 0.17, 0.17)
    tuft(b, -0.015, 1.45, 0.05, 0, 0.25, 1, 12, 0.03, 0.09)
  }))
  // The sleeves hang from the cross stick.
  for (const s of [-1, 1]) {
    const arm = made((b) => {
      b.kind = F.plain
      b.lathe(0, 0, 0, [[0.09, 0.085, 0], [0.2, 0.088, -0.006], [0.34, 0.072, -0.014], [0.46, 0.066, -0.012], [0.58, 0.062, -0.018], [0.67, 0.069, -0.02], [0.675, 0.06, -0.02]], cloth, 26, 1, 0.07)
      b.kind = F.plain
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4, r = 0.045 * Math.sqrt((i + 0.5) / 18), l = 0.09 + 0.06 * abs(sin(i * 5.3))
        b.rod([cos(a) * r, 0.62, sin(a) * r - 0.02], [cos(a) * r * 1.8, 0.67 + l, sin(a) * r * 1.8 - 0.05], 0.0026, straw[i % 3], 4, 0.0016)
      }
    })
    // Its own +y along the stick, and what hangs below it (-z) down.
    arm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, s), new T.Vector3(s, 0, 0), new T.Vector3(0, 1, 0)))
    arm.position.set(0, 1.36, 0.028)
    g.add(arm)
  }
  const hat = made((b) => {
    b.kind = F.plain
    b.lathe(0, 0, 0, [[-0.012, 0.2], [-0.004, 0.203], [0.006, 0.196], [0.006, 0.125], [0.016, 0.119], [0.06, 0.112], [0.1, 0.1], [0.122, 0.08], [0.118, 0.04], [0.112, 0.002]], felt, 30, 1.06, 0.012)
    b.lathe(0, 0, 0, [[-0.012, 0.2], [-0.002, 0.118], [0.05, 0.11]], 0x171310, 24, 1.06)
    b.lathe(0, 0, 0, [[0.008, 0.1225], [0.03, 0.12]], 0x57462f, 24, 1.06)
  })
  hat.position.set(0.004, 1.642, 0.012)
  hat.rotation.set(-0.1, 0.4, 0.13)
  g.add(hat)
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true })
  return g
}

export function sights(scene, height) {
  const group = new T.Group(), all = []
  group.name = 'Scarecrows'
  scene.add(group)
  let job = null, last = null, list = []
  function* make() {
    const bird = yield* crow()
    for (let i = 0; i < coats.length; i++) {
      const root = dressed(coats[i]), sits = perched(bird, i + 1)
      root.name = 'Scarecrow'
      sits.mesh.position.set(0.47, 1.405, 0.024)
      sits.mesh.rotation.y = 0.35 + 0.5 * i
      sits.mesh.castShadow = true
      root.add(sits.mesh)
      root.visible = false
      root.rotation.order = 'YXZ'
      group.add(root)
      all.push({ root, sits, on: null })
      yield
    }
  }
  function place(p) {
    last = { x: p.x, z: p.z }
    list = scarecrows(p.x - 170, p.z - 170, p.x + 170, p.z + 170)
    for (const q of list) q.d = hypot(q.x - p.x, q.z - p.z)
    list.sort((a, b) => a.d - b.d)
    const want = list.slice(0, all.length)
    for (const a of all) if (a.on && !want.some((q) => q.id === a.on.id)) a.on = null
    for (const q of want) {
      if (all.some((a) => a.on?.id === q.id)) continue
      const a = all.find((o) => !o.on)
      a.on = q
      a.root.position.set(q.x, height(q.x, q.z), q.z)
      a.root.rotation.set(0.05 * sin(q.x), q.turn, 0.06 * sin(q.z))
    }
    for (const a of all) a.root.visible = !!a.on
  }
  return {
    group,
    work(p, until) {
      if (beyond(p.x, p.z) < -60) return true
      if (all.length < coats.length || job) {
        job ||= make()
        while (performance.now() < until) if (job.next().done) { job = null; last = null; return true }
        return false
      }
      if (!last || hypot(p.x - last.x, p.z - last.z) > 25) place(p)
      return true
    },
    all(p) { while (!this.work(p, performance.now() + 1e5)) continue; this.work(p, 0) },
    update(p, t, dt, night) {
      for (const a of all) {
        if (!a.on) continue
        const d = hypot(a.on.x - p.x, a.on.z - p.z)
        // It has gone to roost by night.
        a.sits.mesh.visible = !night
        if (night || d > 60) continue
        const to = atan2(p.x - a.on.x, p.z - a.on.z) - a.root.rotation.y - a.sits.mesh.rotation.y, near = d < 14 ? atan2(sin(to), cos(to)) : null
        a.sits.step(t, dt, near === null ? null : max(-1.3, min(1.3, near)))
      }
    },
    things(out) {
      for (const a of all) if (a.on) out.push({ x: a.on.x, y: a.root.position.y + 1.2, z: a.on.z, r: 0.45, tall: 0.55, face: a.on.turn, thing, look: 'scarecrow', perched: a.sits.mesh.visible })
    },
  }
}

// ---- What is seen from farther off.

const paul = { x: 0, z: 0 }
const probe = { x: 0, y: 0, z: 0 }
// Whether nothing stands between his eyes and a point.
function clear(p, height, x, y, z) {
  const d = hypot(x - p.x, z - p.z), eye = p.y + 1.58
  for (let s = 1; s < min(d - 6, 160); s += s < 40 ? 0.9 : 2.5) {
    const k = s / d
    probe.x = p.x + (x - p.x) * k
    probe.z = p.z + (z - p.z) * k
    probe.y = eye + (y - eye) * k
    const g = height(probe.x, probe.z)
    if (probe.y < g || hidden(probe.x, probe.z, probe.y - g)) return false
  }
  return true
}
const turnTo = (p, x, z, face) => { const a = atan2(x - p.x, z - p.z) - face; return abs(atan2(sin(a), cos(a))) }
export function vista(p, face, villages, height) {
  const out = beyond(p.x, p.z)
  if (out < 20) return null
  for (const { v } of villages) {
    if (!v.mill || !v.turning) continue
    const { x, z } = v.mill, d = hypot(x - p.x, z - p.z), y = height(x, z) + 6.4
    if (d > 17 && d < 78 && turnTo(p, x, z, face) < 0.5 && clear(p, height, x, y, z)) return { key: 'mill', toward: new T.Vector3(x - p.x, y - p.y - 1.5, z - p.z).normalize() }
  }
  if (out < 110 || out > 1500 || turnTo(p, paul.x, paul.z, face) > 0.5) return null
  if (!clear(p, height, paul.x, 32, paul.z)) return null
  return { key: 'london', toward: new T.Vector3(paul.x - p.x, 24, paul.z - p.z).normalize() }
}
export const paulAt = (x, z) => Object.assign(paul, { x, z })
