import * as T from 'three'
import { contact } from '../inn.js'
import { delta, clamp, smooth } from '../lab/encounter.js'
import { chests } from './scaffold.js'

// Adapted from the mouser rig in The King’s Parrot. Its local nose points
// down -Z. The body and tail are drawn as a single set of instances.
const { sin, cos, PI, hypot } = Math
function mouser(orange) {
  const root = new T.Group(),
    torso = new T.Group(),
    head = new T.Group()
  root.add(torso)
  torso.add(head)
  const fur = orange ? 0xd57727 : 0x29253a,
    tip = orange ? 0x823016 : 0x131422,
    shirt = 0xffefcf
  const mats = new Map()
  const sphere = new T.SphereGeometry(1, 9, 7)
  function shape(g, c, x, y, z, w, h, d, geo = sphere) {
    if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.68 }))
    const m = new T.Mesh(geo, mats.get(c))
    g.add(m)
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    m.castShadow = true
    m.receiveShadow = true
    return m
  }
  shape(torso, fur, 0, 0.52, 0.17, 0.477, 0.494, 0.88)
  shape(torso, shirt, 0, 0.48, -0.36, 0.426, 0.42, 0.388)
  for (let i = 0; i < 4; i++) {
    const bend = shape(torso, tip, 0, 0.74, -0.2 + i * 0.23, 0.425, 0.31, 0.08)
    bend.scale.x *= 1 - Math.abs(i - 1.5) * 0.026
  }
  shape(torso, 0xb52a18, 0, 0.75, -0.44, 0.483, 0.451, 0.16)
  shape(torso, 0xe9ac3b, 0, 0.45, -0.772, 0.119, 0.137, 0.113)
  shape(head, fur, 0, 0, 0, 0.565, 0.491, 0.5)
  shape(head, shirt, 0, -0.128, -0.343, 0.439, 0.295, 0.255)
  shape(head, shirt, 0, 0.01, -0.479, 0.139, 0.271, 0.065)
  const eyes = [],
    ears = [],
    legs = [],
    tail = []
  const eyeMat = new T.MeshStandardMaterial({
    color: 0xffcc37,
    emissive: 0xffae00,
    emissiveIntensity: 0.065,
  })
  const whisker = new T.CylinderGeometry(0.008, 0.001, 1, 4)
  for (const lr of [-1, 1]) {
    const ear = new T.Group()
    ear.position.set(0.35 * lr, 0.25, 0)
    ear.rotation.z = -lr * 0.44
    ears.push(ear)
    head.add(ear)
    const triangle = new T.ConeGeometry(1, 1, 4)
    shape(ear, fur, 0, 0.19, 0, 0.286, 0.588, 0.2, triangle).rotation.y = 0.76
    shape(ear, 0xdb8677, 0, 0.216, -0.058, 0.197, 0.429, 0.133, triangle).rotation.y = 0.76
    const eye = new T.Group()
    eye.position.set(0.239 * lr, 0.087, -0.417)
    eye.rotation.set(0, -lr * 0.39, lr * 0.14)
    head.add(eye)
    eyes.push(eye)
    shape(eye, tip, 0, 0, 0, 0.194, 0.196, 0.105)
    shape(eye, 0xffcf4c, 0, 0, -0.042, 0.168, 0.15, 0.1).material = eyeMat
    shape(eye, 0x0d0b16, 0, 0.002, -0.117, 0.072, 0.14, 0.041)
    shape(eye, 0xffffff, -0.043, 0.055, -0.155, 0.038, 0.035, 0.014)
    shape(head, shirt, 0.117 * lr, -0.133, -0.501, 0.183, 0.136, 0.128)
    for (let j = -1; j <= 1; j++) {
      const m = shape(head, 0xffedd2, 0.5 * lr, -0.196 + j * 0.083, -0.494, 1, 0.605, 1, whisker)
      m.rotation.set(0.01, 0.24 * lr, 1.57 + 0.19 * lr * j)
    }
    for (let k of [-1, 1]) {
      const leg = new T.Group()
      legs.push(leg)
      torso.add(leg)
      leg.position.set(lr * 0.311, 0.57, k * 0.46 + 0.086)
      shape(leg, fur, 0, -0.222, 0, 0.159, 0.312, k === 1 ? 0.234 : 0.167)
      shape(leg, shirt, 0, -0.462, -0.062, 0.143, 0.132, 0.213)
    }
  }
  for (let i = -1; i <= 1; i++)
    shape(head, tip, 0.126 * i, 0.379, -0.269, 0.056, 0.102, 0.18).rotation.x = -0.61
  shape(head, 0xe58b7b, 0, -0.062, -0.61, 0.092, 0.071, 0.047)
  for (let i = 0; i < 13; i++)
    tail.push(shape(torso, i === 12 ? shirt : i % 4 === 0 ? tip : fur, 0, 0, 0, 0.124, 0.124, 0.145))
  return {
    root,
    sphere,
    pose(t, c, idle) {
      const g = c.state,
        run = (g === 'creep' && !idle) || g === 'flee',
        flee = g === 'flee',
        low = g === 'stalk',
        s = c.jump
      root.position.set(c.x, 0.035 + s * 1.3, c.z)
      root.rotation.y = -c.yaw
      const phase = t * (flee ? 21 : 13) + c.idx * 3
      torso.position.y = (run ? 0.045 * Math.abs(sin(phase)) : 0) + 0.019 * sin(3.6 * t)
      torso.scale.y = low ? 0.72 : g === 'rest' ? 0.88 : 1
      torso.scale.z = 1 + 0.19 * s
      head.rotation.x = (idle ? 0.16 : -0.056) + 0.069 * sin(t * 4)
      head.rotation.z = idle ? 0.21 * sin(t * 1.9) : 0
      head.rotation.y = idle ? 0.44 * sin(t * 1.21) : 0.02 * sin(t * 3)
      head.position.set(0, 1.015 + 0.023 * sin(phase), -0.607)
      for (const eye of eyes) eye.scale.y = sin(t * 2.7) > 0.986 && !flee ? 0.1 : low ? 0.58 : 1
      for (const ear of ears) ear.rotation.x = flee ? 0.97 : sin(t * 3.6) * 0.19
      for (const [i, leg] of legs.entries())
        leg.rotation.x = (run ? sin(phase + (i % 3 ? 0 : Math.PI)) * 0.63 : 0) + (i % 2 ? -1 : 1) * s * 1.1
      for (let i = 0; i < tail.length; i++) {
        const v = i / 12
        tail[i].position.set(
          (flee ? 0.11 : 0.63) * sin(t * 3.5 + v * 1.86) * v,
          0.61 + v * v * (flee ? 1.45 : 0.89) + 0.081 * sin(v * 4 + t * 3),
          0.89 + (flee ? 0.46 : 0.82) * sin(v * 1.91),
        )
      }
    },
  }
}

// The ginger cat watches from the chest, springs down at the pigeons and
// makes for its high perch when somebody runs close.
export function catAtCheap(parent) {
  const rig = mouser(true)
  const { root, sphere } = rig,
    scale = 0.22
  root.scale.setScalar(scale)
  const parts = []
  root.traverse((o) => {
    if (o.geometry === sphere) parts.push(o)
  })
  const batch = new T.InstancedMesh(sphere, new T.MeshStandardMaterial({ roughness: 0.79 }), parts.length)
  parent.add(root, batch)
  batch.frustumCulled = false
  batch.castShadow = batch.receiveShadow = true
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parts.forEach((part, i) => {
    batch.setColorAt(i, part.material.color)
    part.visible = false
  })
  const shade = contact(parent, 0.34, 0.49)
  const [X, Z, , , height] = chests[0]
  const c = { idx: 0, x: X + 0.28, z: Z + 0.04, yaw: 1.54, state: 'rest', jump: 0 }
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
    from = [c.x, c.z, root.position.y - 0.007]
    i = index
    progress = 0
  }
  function update(t, dt, will, dog, props) {
    const present = gap(will) < 28
    root.visible = batch.visible = shade.visible = present
    if (!present) return
    const alert = gap(will) < 1.41 || gap(dog) < 1.97 || props.some((p) => p.active && gap(p) < 1.69)
    if (progress >= 1) {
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
    if (active) {
      progress = Math.min(1, progress + (dt * speed) / durations[i])
      const k = flight ? progress : smooth(progress)
      c.x = from[0] + (x - from[0]) * k
      c.z = from[1] + (z - from[1]) * k
      if (progress === 1) rest = wait[i]
    }
    const dest = active ? [x, z] : gap(will) < 3.6 ? [will.x, will.z] : [1, -31]
    c.yaw += clamp(delta(Math.atan2(dest[0] - c.x, c.z - dest[1]), c.yaw), -dt * 8, dt * 8)
    c.jump = active && flight ? sin(PI * progress) : 0
    c.state = !active ? (i === 2 ? 'stalk' : 'rest') : i === 3 || alert ? 'flee' : 'creep'
    rig.pose(t, c, !active)
    const floor = active ? from[2] * (1 - progress) + y * progress : y
    root.position.y = 0.007 + floor + (flight ? progress * (1 - progress) * 1.82 : 0)
    root.rotation.x = c.jump * (i === 1 ? -0.32 : 0.38)
    root.updateMatrixWorld(true)
    parts.forEach((part, i) => batch.setMatrixAt(i, part.matrixWorld))
    batch.instanceMatrix.needsUpdate = true
    shade.position.set(
      c.x,
      Math.abs(c.x - X) < 0.77 && Math.abs(c.z - Z) < 0.42 ? height + 0.011 : 0.005,
      c.z,
    )
    shade.rotation.y = -c.yaw
    shade.material.opacity = 0.77 / (1 + 3 * c.jump)
  }
  return { update, c }
}
