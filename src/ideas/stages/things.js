// Goods from the stalls, held up in Will's own hand, and what is added to a
// plant, a tree or a line of washing to make its words true.
import * as T from 'three'
import { held } from './hand.js'
import { LEFT, V, ease, clamp } from './act.js'
import { steam, rise } from './props.js'
import { near } from '../../things/labels.js'
import { lerp } from '../../creatures/small/kit.js'
import { falseApple, ageing, halfOnion, rosemary, brokenLoaf, cupOfAle, cleanSheet, markedCloth, pail, pikeAndRoach, marigold, bedCorner, buckBasket, hungLinen, fallingLeaves } from './goods.js'

const { sin, cos, PI, min, max, hypot, atan2 } = Math
const on = (stage, since) => (stage === 'thought' ? 0 : stage === 'like' ? since : 99)

// Something round, in the palm.
const palm = { fingers: [-0.28, 0.5, 0.8], palm: [-0.1, 0.8, -0.55], elbow: [0.75, -0.85, -0.1], pad: [0.046, 0.074, 0.004], curl: 0.5, spread: 0.55 }

const apple = held(() => {
  const fruit = falseApple(), turn = new T.Group()
  turn.add(fruit)
  return {
    things: [turn], frame: 0.32, level: 0.34,
    pose(arm, { t, stage, since }) {
      const at = V(0.1, 0.3, 0.4), k = ease(0.25, 1.7, on(stage, since))
      // It is turned round in the fingers.
      const has = arm?.take(at, { ...palm, curl: 0.5 + 0.12 * sin(PI * k) }) || at
      turn.position.copy(has)
      turn.rotation.set(0.22 + 0.4 * k, PI + 0.35 + 0.1 * sin(t * 0.5) + k * (PI - 0.5), 0.12)
    },
  }
})

const seasons = held(({ m }) => {
  const fruit = ageing(/pear/i.test(m.thing.name) && !/apple/i.test(m.thing.name))
  return {
    things: [fruit], frame: 0.32, level: 0.3,
    pose(arm, { t, stage, since }) {
      const at = V(0.1, 0.3, 0.4), s = on(stage, since)
      // Green until the words come, ripe as they are read, and then not.
      fruit.age(ease(0.5, 1.5, s) + ease(2.5, 4.2, s))
      fruit.position.copy(arm?.take(at, palm) || at)
      fruit.rotation.set(0.2, 2.5 + 0.12 * sin(t * 0.4), 0.1)
    },
  }
})

const onion = held(() => {
  const half = halfOnion()
  return {
    things: [half], frame: 0.3, level: 0.26,
    pose(arm, { t }) {
      const at = V(0.1, 0.3, 0.4)
      const has = arm?.take(at, { fingers: [-0.2, 0.75, 0.6], palm: [-0.15, 0.55, -0.85], elbow: [0.75, -0.85, -0.1], pad: [0.026, 0.078, 0.004], curl: 0.36, spread: 0.5 }) || at
      half.position.copy(has)
      half.rotation.set(0.32, PI - 0.1 + 0.05 * sin(t * 0.6), 0.1)
    },
  }
})

const herbs = held(() => {
  const bunch = rosemary()
  return {
    things: [bunch], frame: 0.42, level: 0.2, at: [0.1, 0.36, 0.4],
    pose(arm, { t }) {
      const at = V(0.1, 0.3, 0.4)
      const has = arm?.take(at, { fingers: [-0.8, 0.22, 0.45], palm: [-0.45, 0.1, -0.85], elbow: [0.75, -0.85, -0.1], pad: [0.034, 0.078, 0.012], curl: 0.98 }) || at
      bunch.position.copy(has).add(V(0, 0.03, 0))
      bunch.rotation.set(-0.14 + 0.02 * sin(t * 0.8), PI + 0.2 * sin(t * 0.35), -0.16)
    },
  }
})

const bread = held(({ g }) => {
  const loaf = brokenLoaf(), hot = steam(9)
  const eye = V(0, 0, 0)
  return {
    things: [loaf, hot], frame: 0.36, level: 0.3,
    pose(arm, { t, eye: at0 }) {
      const at = V(0.1, 0.3, 0.4)
      const has = arm?.take(at, { ...palm, fingers: [-0.35, 0.25, 0.9], pad: [0.05, 0.07, 0.004], curl: 0.42, spread: 0.6 }) || at
      loaf.position.copy(has).add(V(0, 0.004, 0.02))
      loaf.rotation.set(-0.02, PI + 0.16 + 0.05 * sin(t * 0.5), 0.05)
      hot.position.copy(loaf.position).add(V(0, 0.02, -0.02))
      if (at0) rise(hot, t, eye.set(...at0), { strength: g.period === 2 ? 0.2 : 0.42 })
    },
  }
})

const ale = held(() => {
  const cup = cupOfAle()
  return {
    things: [cup], frame: 0.29, level: 0.42, at: [0.1, 0.33, 0.4],
    pose(arm, { t }) {
      const at = V(0.1, 0.3, 0.4), sway = 0.05 * sin(t * 1.1) + 0.03 * sin(t * 1.9)
      const has = arm?.take(at, { fingers: [-0.86, 0.12, 0.42], palm: [-0.4, 0.05, -0.9], elbow: [0.8, -0.8, -0.1], pad: [0.056, 0.074, 0.008], curl: 0.7 }) || at
      cup.position.copy(has).add(V(0, -0.045, 0))
      cup.rotation.set(-0.06, 0, sway)
      // The ale keeps its level, a little late.
      cup.top.rotation.set(0.06, 0, -sway + 0.05 * sin(t * 1.1 - 0.5))
    },
  }
})

const sheet = held(() => {
  const page = cleanSheet()
  return {
    things: [page], frame: 0.44, level: 0.12, at: [0.02, 0.4, 0.4],
    pose(arm, { t }) {
      const at = V(0.1, 0.3, 0.4)
      const has = arm?.take(at, { fingers: [-0.72, 0.66, 0.12], palm: [-0.12, 0.1, -1], elbow: [0.75, -0.9, 0], pad: [0.031, 0.09, 0.046], curl: 0.02 }) || at
      page.position.copy(has)
      page.rotation.set(0.1, PI + 0.1, 0.05)
      page.stir(t)
    },
  }
})

const cloth = held(() => {
  const piece = markedCloth()
  return {
    things: [piece], frame: 0.34, level: 0.16, at: [0.07, 0.25, 0.4],
    pose(arm, { t }) {
      const at = V(0.1, 0.33, 0.4)
      const has = arm?.take(at, { fingers: [-0.95, 0.1, 0.16], palm: [-0.12, 0.05, -1], elbow: [0.85, -0.5, 0], pad: [0.05, 0.09, 0.046], curl: 0 }) || at
      piece.position.copy(has)
      piece.rotation.set(0.06 + 0.02 * sin(t * 0.9), PI + 0.06 * sin(t * 0.5), 0.02 * sin(t * 0.7))
    },
    dispose: () => piece.userData.map.dispose(),
  }
})

// A drop gathers at his finger end over a full pail, and falls.
const drop = held(({ g }) => {
  const bucket = pail(), height = 0.3, sky = new T.Color(), deep = new T.Color()
  const at = V(0.12, 0.12, 0.44), foot = V(at.x, at.y - height, at.z)
  bucket.position.copy(foot)
  let last = -9
  return {
    things: [bucket], frame: 0.4, first: 1.35, level: 0.62, low: true, height, at: at.toArray(), out: 0.7,
    pose(arm, { t }) {
      const beat = (t - 1.2) % 4.4, fall = 0.6, tip = V(at.x, foot.y + bucket.level + 0.115, at.z)
      arm?.take(tip, { fingers: [-0.62, -0.8, 0.12], palm: [-0.25, 0.3, 0.9], elbow: [0.9, 0.25, -0.4], pad: [0.014, 0.158, 0.03], curl: 1.05, first: 0.14 })
      const day = [1, 0.62, 0.2][g.period] * (g.weather === 2 ? 0.7 : 1)
      sky.setRGB(0.62, 0.7, 0.74).multiplyScalar(day)
      if (g.period === 1) sky.setRGB(0.62, 0.46, 0.3)
      deep.setRGB(0.055, 0.06, 0.05).multiplyScalar(0.4 + 0.6 * day)
      const down = beat - fall, y = 0.115 - 4.9 * max(0, down) ** 2, flight = Math.sqrt(0.115 / 4.9)
      bucket.drop.visible = beat > 0 && down < flight
      bucket.drop.position.set(0, bucket.level + y - 0.006 * ease(0, fall, beat), 0)
      bucket.drop.scale.setScalar(0.35 + 0.65 * ease(0, fall, beat))
      if (down >= flight && beat > 0) last = down - flight
      else if (t > 3) last = beat + 4.4 - fall - flight
      bucket.ripple(t, last < 0 ? -1 : last, sky, deep)
    },
  }
})

// A pike on the slab. There is no hand in this one.
const slab = ({ m, g, root }) => {
  const group = new T.Group(), board = pikeAndRoach()
  group.add(board)
  const yaw = atan2(g.p.x - m.x, g.p.z - m.z), far = max(0.3, hypot(g.p.x - m.x, g.p.z - m.z)), off = min(0.7, far * 0.6) / far
  const x = g.p.x + (m.x - g.p.x) * off, z = g.p.z + (m.z - g.p.z) * off, y = max(g.p.y + 0.95, min(m.y + (m.tall || 0) + 0.06, g.p.y + 1.2))
  group.position.set(x, y, z)
  group.rotation.set(0, yaw, 0)
  board.rotation.x = 0.4
  // Turned about, so that its head is where the eye falls first and the rest
  // of it goes away to the left, clear of the words.
  board.scale.x = -1
  board.position.set(-0.225, 0, 0)
  root.add(group)
  let t = 0
  return {
    hidden: true, face: yaw,
    step(dt) {
      t += dt
      // The tail still beats, now and then.
      const flap = max(0, sin(t * 1.3)) ** 6
      board.roach.rotation.y = 0.06 + 0.16 * flap * sin(t * 21)
    },
    view: (stage) => ({ x, y: y + 0.035, z, foot: y - 0.1, frame: stage === 'thought' ? 0.46 : 0.32, face: yaw, level: 0.42, flat: true }),
    dispose: () => clear(group),
  }
}

function clear(group) {
  group.removeFromParent()
  group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose()
    if (o.geometry && !o.userData.shared) o.geometry.dispose()
    if (o.userData.own) o.material.dispose()
  })
}

// Something set down on the ground beside the thing itself, on Will's side
// of it. `aside` is how far to his left of the line between them.
const beside = (build) => (q) => {
  const { m, g, root } = q
  const made = build(q), group = made.group
  const yaw = atan2(g.p.x - m.x, g.p.z - m.z), near = made.near ?? 0.35, aside = made.aside ?? 0
  const x = m.x + sin(yaw) * near - cos(yaw) * aside, z = m.z + cos(yaw) * near + sin(yaw) * aside
  const y = g.place.groundAt?.(x, z) ?? m.y
  group.position.set(x, y, z)
  group.rotation.y = yaw + (made.turn || 0)
  root.add(group)
  let t = 0
  made.step?.(0, { t: 0, stage: 'thought', since: 0 })
  return {
    hidden: made.hidden, face: made.flat ? yaw : undefined, cut: made.cut, deep: made.deep,
    step(dt, now) {
      t += dt
      made.step?.(dt, { t, ...now })
    },
    view: made.view && ((stage) => made.view(stage, { x, y, z, yaw })),
    dispose: () => clear(group),
  }
}

const opening = beside(() => {
  const plant = marigold(), group = new T.Group()
  group.add(plant)
  return {
    group, near: 0.3, hidden: true, flat: true, cut: 0.07, deep: 0.3,
    step(dt, { t, stage, since }) {
      plant.open(ease(0.2, 3.4, on(stage, since)))
      plant.rotation.z = 0.02 * sin(t * 1.1)
      plant.rotation.x = 0.015 * sin(t * 0.8)
    },
    view: (stage, { x, y, z, yaw }) => ({ x, y: y + 0.262, z, foot: y, frame: stage === 'thought' ? 0.32 : 0.17, face: yaw, level: 0.5, flat: true }),
  }
})

const corner = beside(() => {
  const group = new T.Group(), bricks = bedCorner()
  bricks.position.set(-0.24, 0, -0.2)
  bricks.rotation.y = -0.5
  group.add(bricks)
  return { group, near: 0.5, view: (stage, { x, y, z, yaw }) => ({ x, y: y + 0.24, z, foot: y, frame: stage === 'thought' ? 1.9 : 1.4, face: yaw, level: 0.42 }) }
})

const buck = beside(() => {
  const group = new T.Group()
  group.add(buckBasket())
  return { group, near: 0.7, turn: 0.35, hidden: true, view: (stage, { x, y, z, yaw }) => ({ x, y: y + 0.42, z, foot: y, frame: stage === 'thought' ? 2.1 : 1.15, face: yaw, level: 0.3 }) }
})

// Sheets on the cord, before whatever else is hanging there. The same line may
// have several labels along it, and this goes to the middle of them.
const linen = ({ m, g, root }) => {
  const group = hungLinen(), toward = atan2(g.p.x - m.x, g.p.z - m.z)
  const along = m.who ? [m] : near(m.x, m.z, 2.6).filter((o) => o.thing.name === m.thing.name && Math.abs(o.y - m.y) < 0.4), mean = (k) => along.reduce((s, o) => s + o[k], 0) / along.length
  const face = m.who || m.face === undefined ? toward : cos(toward - m.face) < 0 ? m.face + PI : m.face
  const off = m.who ? 0.8 : 0.3, x = mean('x') + sin(face) * off, z = mean('z') + cos(face) * off
  const ground = g.place.groundAt?.(x, z) ?? 0, y = max(ground + 1.8, m.who ? 0 : m.y + 0.42)
  group.position.set(x, y, z)
  group.rotation.y = face
  root.add(group)
  let t = 0
  return {
    hidden: true, face,
    step(dt) {
      t += dt
      group.stir(t)
    },
    view: (stage) => ({ x: x + cos(face) * 0.06, y: y - 0.56, z: z - sin(face) * 0.06, foot: y - 1.2, frame: stage === 'thought' ? 2.1 : 1.6, face }),
    dispose: () => clear(group),
  }
}

// Leaves let go of the tree, one after another.
const fall = ({ m, g, root }) => {
  const n = 30, group = fallingLeaves(n, [0xe0b52e, 0xd98a22, 0xb9601c, 0xe8c84c, 0xa8a03a])
  root.add(group)
  group.visible = false
  // Each has its own way down, some close to the eye and some by the tree.
  const lay = group.leaves.map((_, i) => ({ from: (i * 0.618) % 1, side: (i * 0.755) % 1, deep: ((i * 0.381) % 1) ** 1.4, pace: 0.075 + 0.04 * ((i * 0.47) % 1) }))
  const foot = g.place.groundAt?.(m.x, m.z) ?? 0
  let t = 7
  return {
    // From under the boughs, at the trunk. The nearest twigs are let go by.
    near: 1.35,
    view: (stage) => ({ x: m.x, y: foot + (stage === 'thought' ? 2.1 : 1.8), z: m.z, foot, frame: stage === 'thought' ? 4 : 3.4, level: 0.02 }),
    step(dt, { eye }) {
      if (!eye) return
      t += dt
      group.visible = true
      const dx = m.x - eye[0], dz = m.z - eye[2], d = hypot(dx, dz) || 1
      for (const [i, leaf] of group.leaves.entries()) {
        // Down through the picture from above the top of it.
        const a = lay[i], s = t * a.pace + a.from, k = s % 1, turn = Math.floor(s), away = lerp(1.5, d * 0.8, a.deep), half = away * 0.42
        const across = (((a.side + turn * 0.618) % 1) * 2 - 1.25) * half * 1.15 + 0.12 * sin(s * 46 + i) , y = eye[1] + ((foot + 1.9 - eye[1]) * away) / d + half * (1.25 - 2.5 * k) + 0.05 * sin(s * 80 + i)
        const x = eye[0] + (dx / d) * away - (dz / d) * across, z = eye[2] + (dz / d) * away + (dx / d) * across
        const low = (g.place.groundAt?.(x, z) ?? 0) + 0.012, down = y < low
        leaf.position.set(x, max(low, y), z)
        leaf.scale.setScalar(1.25 + 0.7 * a.deep)
        if (down) leaf.rotation.set(0, i, 0)
        else leaf.rotation.set(0.9 * sin(s * 46 + i), i + s * 9, 0.9 * cos(s * 38 + i))
      }
    },
    dispose: () => clear(group),
  }
}

// Down into an opened crate, from the side it was opened on (src/hands).
const crate = ({ m }) => {
  const c = m.body?.casing
  if (!c) return null
  let t = 0
  const p = m.body
  return {
    hidden: true, near: 0.3,
    step(dt) {
      t += dt
      c.goods.step?.(t, c.call)
    },
    view: (stage) => {
      const at = c.point(0, 0.66, stage === 'thought' ? 0.05 : 0.14)
      return { x: at.x, y: at.y, z: at.z, foot: p.y, frame: stage === 'thought' ? 0.74 : 0.5, face: c.face(), level: 0.92, flat: true }
    },
  }
}

export const things = { crate, apple, seasons, onion, herbs, bread, ale, sheet, cloth, drop, slab, opening, corner, buck, linen, fall }
