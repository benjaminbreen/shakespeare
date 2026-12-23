// The ginger cat of Cheapside. It watches from a chest, springs down at the
// pigeons and makes for its high perch when somebody runs close. It has two
// bodies in one mesh, sitting and on its feet, like the cats of the other
// streets; only one is shown at a time.
import { contact } from '../inn.js'
import { delta, clamp, smooth } from '../lab/encounter.js'
import { herd } from '../creatures/rig.js'
import { walk } from '../creatures/beasts.js'
import { catSteps, prowlerSteps, ginger } from '../creatures/dogs-cats.js'
import { chests } from './scaffold.js'

const { sin, PI, hypot, atan2 } = Math
const tiny = 1e-5
const seed = 61

// Built a part at a time, with the rest of the market's creatures.
export function* catAtCheap(parent) {
  const rig = herd(parent, 'The ginger cat')
  const sit = yield* catSteps(rig, rig.top, seed, 1, ginger)
  yield
  const prowl = yield* prowlerSteps(rig, rig.top, seed, 1, ginger)
  yield
  const mesh = rig.bake(1000)
  mesh.frustumCulled = false
  const shade = contact(parent, 0.2, 0.3)
  const [X, Z, , , height] = chests[0]
  const c = { x: X + 0.28, y: height, z: Z + 0.04, yaw: 1.54, state: 'rest', jump: 0, look: 0, heed: null, body: sit }
  const perch = [c.x, c.z, height],
    off = [-2.04, Z - 0.17, 0]
  const route = [perch, off, [0.26, -30.34, 0], [1.54, -31.25, 0], [-0.83, -32.01, 0], off, perch]
  const durations = [0, 0.56, 2.55, 0.37, 1.78, 1.08, 0.56]
  const wait = [1.14, 0.75, 1.34, 0.87, 0.22, 0.18, 7.7]
  let from = perch,
    i = 0,
    progress = 1,
    rest = wait[0]
  const gap = (v) => hypot(c.x - v.x, c.z - v.z)
  function start(index) {
    from = [c.x, c.z, c.y]
    i = index
    progress = 0
  }
  function update(t, dt, will, dog, props) {
    const present = gap(will) < 28
    mesh.visible = shade.visible = present
    // Set each frame by whoever is watching it closely.
    const heed = c.heed
    c.heed = null
    if (!present) return
    const alert = gap(will) < (heed ? 0.5 : 1.41) || gap(dog) < 1.97 || props.some((p) => p.active && gap(p) < 1.69)
    if (progress >= 1 && (!heed || alert)) {
      rest -= dt
      if (rest < 0 || alert) {
        if ((i === 6 || i === 0) && (!alert || gap(will) < 1.4)) start(1)
        else if (i > 0 && i < 6) start(alert && i < 5 ? 5 : i + 1)
      }
    }
    const [x, z, y] = route[i]
    const flight = i === 1 || i === 6
    const active = progress < 1
    const speed = alert && !flight ? 1.61 : 1
    const x0 = c.x,
      z0 = c.z
    if (active) {
      progress = Math.min(1, progress + (dt * speed) / durations[i])
      const k = flight ? progress : smooth(progress)
      c.x = from[0] + (x - from[0]) * k
      c.z = from[1] + (z - from[1]) * k
      if (progress === 1) rest = wait[i]
    }
    // Sitting, it faces the street and turns its head to what it watches.
    const mark = heed || (gap(will) < 3.6 ? will : { x: 1, z: -31 })
    const way = active ? atan2(x - c.x, c.z - z) : atan2(mark.x - c.x, c.z - mark.z)
    const turn = delta(way, c.yaw)
    if (active || Math.abs(turn) > 0.9) c.yaw += clamp(turn, -dt * (active ? 8 : 2.5), dt * (active ? 8 : 2.5))
    c.look += ((active ? 0 : clamp(-delta(way, c.yaw), -1.1, 1.1)) - c.look) * Math.min(1, dt * 4)
    c.jump = active && flight ? sin(PI * progress) : 0
    c.state = !active ? (i === 2 ? 'stalk' : 'rest') : i === 3 || alert ? 'flee' : 'creep'
    const floor = active ? from[2] * (1 - progress) + y * progress : y
    c.y = floor + (flight ? progress * (1 - progress) * 1.3 : 0)
    c.body = active ? prowl : sit
    sit.root.scale.setScalar(active ? tiny : sit.size)
    prowl.root.scale.setScalar(active ? prowl.size : tiny)
    if (active) {
      const pace = flight ? 0.8 : hypot(c.x - x0, c.z - z0) / Math.max(dt, 1e-4)
      prowl.root.position.set(c.x, c.y, c.z)
      prowl.root.rotation.set(c.jump * (i === 1 ? 0.32 : -0.38), PI - c.yaw, 0, 'YXZ')
      walk(prowl, t, dt, pace)
      prowl.named.tail.rotation.x = c.state === 'flee' ? -1.25 : 0
    } else {
      sit.root.position.set(c.x, c.y, c.z)
      sit.root.rotation.set(0, PI - c.yaw, 0)
      sit.named.neck.rotation.y = c.look * 0.4
      sit.named.head.rotation.y = c.look * 0.6
      sit.named.head.rotation.x = 0.08 * sin(t * 0.4 + 2)
      sit.named.tail.rotation.y = 0.12 * sin(t * 2.3) ** 7 + (c.state === 'stalk' ? 0.22 * sin(t * 6) : 0)
    }
    const onChest = Math.abs(c.x - X) < 0.77 && Math.abs(c.z - Z) < 0.42
    shade.position.set(c.x, onChest ? height + 0.011 : 0.005, c.z)
    shade.rotation.y = -c.yaw
    shade.material.opacity = 0.77 / (1 + 3 * c.jump)
  }
  return { update, c, mesh }
}
