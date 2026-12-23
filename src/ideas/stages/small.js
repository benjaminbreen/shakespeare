// What the small creatures are asked to do for a close view. Each reads
// `cue` in its own step (src/creatures/small/), so that a snail that is
// touched draws in with all of itself.
import * as T from 'three'
import { willsArm, willsFoot } from './hand.js'
import { LEFT, V, ease, spell, clamp } from './act.js'
import { grown, made } from './props.js'
import { sheet } from '../../players/sculpt.js'
import { finish as F } from '../../things/surfaces.js'
import { ball, rod, surf, leaf, shade, blade, lumps, mix, chance } from '../../creatures/small/kit.js'

const { sin, cos, PI, atan2, max, min, hypot } = Math
const on = (stage, since) => (stage === 'thought' ? 0 : stage === 'like' ? since : 99)
const p = V(0, 0, 0), q = V(0, 0, 0)

// `run(self, k)` each frame, with k the seconds since the words came.
const ask = (begin) => ({ m, g, root }) => {
  const self = m.self
  if (!self) return null
  const yaw = atan2(g.p.x - m.x, g.p.z - m.z)
  const it = begin({ self, m, g, root, yaw })
  let t = 0
  return {
    step(dt, { stage, since, eye }) {
      t += dt
      self.cue = it.step({ t, dt, stage, k: on(stage, since), eye }) || null
    },
    view: it.view,
    dispose() {
      self.cue = null
      it.dispose?.()
    },
  }
}
const drop = (o) => {
  o.removeFromParent()
  o.traverse((n) => {
    n.geometry?.dispose()
    if (n.userData.own) n.material.dispose()
  })
}

// One finger comes to the tip of one horn.
const snailTouch = ask(({ self, g, root, yaw }) => {
  const arm = willsArm(g, LEFT)
  if (arm) root.add(arm.chest)
  // The horn nearer to him.
  const near = [-1, 1].map((d) => self.horn(d, V(0, 0, 0))).map((h) => hypot(h.x - g.p.x, h.z - g.p.z))
  const side = near[0] < near[1] ? -1 : 1, tip = V(0, 0, 0), at = V(0.13, 0.12, 0.42)
  let kept = false
  return {
    step({ t, k }) {
      const pull = ease(1.12, 1.42, k) * (1 - 0.93 * ease(3.2, 8.5, k))
      // It goes to where the horn was, not after it.
      if (!kept || k < 0.9) self.horn(side, tip), (kept = true)
      const come = ease(0.2, 1.1, k) * (1 - ease(1.6, 2.6, k)), back = 1 - come
      if (arm) {
        arm.chest.visible = k > 0.05 && k < 2.8
        p.copy(tip).add(q.set(-cos(yaw) * 0.05 * back, 0.17 * back - 0.001, sin(yaw) * 0.05 * back))
        arm.stand(p, yaw, at)
        arm.take(at, { fingers: [-0.22, -0.95, 0.1], palm: [-0.6, 0.1, -0.75], elbow: [0.9, 0.75, -0.1], pad: [0.011, 0.157, 0.031], curl: 1.25 + 0.02 * sin(t * 3), first: 0.06 })
      }
      return { pull }
    },
    dispose: () => arm?.dispose(),
  }
})
const snailRest = ask(() => ({ step: () => ({ pull: 0 }) }))

// A leaf in the bill.
const robinLeaf = ask(({ self }) => {
  // An oak leaf by its stalk, across the bill, with its face to one side.
  const blade = new T.Group(), g = new T.Group()
  blade.add(grown((k) => leaf(k, [0, 0, 0.004], [0, 0, 0.056], 0.036, 0xc9a24a, { cup: 0.3, vein: 0x7a5420, rise: 0.12, n: 44, m: 12, edge: (v) => sin(PI * v ** 0.72) ** 0.7 * (0.7 + 0.3 * cos((v - 0.1) * PI * 9)) }), 6))
  blade.rotation.z = 1.15
  g.add(blade, grown((k) => rod(k, [[0, 0.0004, -0.007], [0, 0, 0.0005], [0, 0, 0.006]], [0.0009, 0.0007, 0.0006], 6, 8, 0x6e4a20, { nap: 'horn' }), 6))
  g.position.set(0, 0.0127, 0.0345)
  g.rotation.set(-0.1, 1.35, 0)
  self.head.add(g)
  return { step: () => ({ name: 'leaf' }), dispose: () => drop(g) }
})

// A bluebottle in the web, which has not given up yet.
function fly() {
  const g = new T.Group()
  g.add(grown((k) => {
    const sheen = (a, b) => (u, v) => [mix(a, b, 0.5 + 0.5 * sin(v * 30)), 'horn']
    ball(k, [0, 0, -0.0045], [0.0029, 0.0027, 0.0042], 18, 14, sheen(0x142a4a, 0x2a5a7a))
    ball(k, [0, 0.0004, 0.0016], [0.0026, 0.0027, 0.003], 16, 11, sheen(0x2a2e34, 0x50585e))
    ball(k, [0, 0.0002, 0.0055], [0.0023, 0.0019, 0.0015], 14, 9, 0x2a2622)
    for (const d of [-1, 1]) {
      ball(k, [d * 0.0014, 0.0006, 0.0058], [0.0011, 0.0014, 0.0013], 12, 9, 0x6a1c12, { nap: 'eye' })
      for (let i = 0; i < 3; i++) rod(k, [[d * 0.0014, -0.0016, 0.003 - i * 0.0018], [d * 0.0052, -0.0008, 0.0048 - i * 0.0044], [d * 0.0072, -0.0034, 0.0056 - i * 0.0056]], [0.0005, 0.00035, 0.0002], 5, 7, 0x16120e, { nap: 'horn' })
    }
  }, 30))
  const glass = new T.MeshPhongMaterial({ color: 0xb8c0c4, transparent: true, opacity: 0.42, side: T.DoubleSide, depthWrite: false, specular: 0xffffff, shininess: 90 })
  g.wings = [-1, 1].map((d) => {
    const w = new T.Mesh(blade([[0.0002, 0], [0.0032, 0.0008], [0.0078, 0.0002], [0.0094, -0.0018], [0.007, -0.0034], [0.0028, -0.0026]], [0.0002, 0], [0, -0.004, 0.01, 0.001], { camber: 0.0003 }), glass)
    if (d < 0) w.userData.own = true
    const hinge = new T.Group()
    hinge.position.set(d * 0.0012, 0.0024, 0.0016)
    w.scale.x = d
    hinge.add(w)
    g.add(hinge)
    return { hinge, d }
  })
  return g
}
const webFly = ask(({ self, m }) => {
  const one = fly(), at = [0.052, 0.034]
  one.position.set(at[0], at[1], 0.003)
  self.hub.add(one)
  // A few turns of silk already round it.
  const silk = new T.Group()
  silk.add(grown((k) => {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9, z = -0.006 + i * 0.0017
      rod(k, [[-0.0036, 0.001 * sin(a), z], [0, 0.0034, z + 0.0008 * sin(a * 2)], [0.0036, -0.001 * sin(a), z + 0.001]], 0.00011, 4, 10, 0xdfe6ea, { nap: 'eye' })
    }
  }))
  one.add(silk)
  let shake = 0
  return {
    step({ t }) {
      // It fights, and stops, and fights again.
      const fit = max(0, sin(t * 1.15)) ** 2 * (sin(t * 0.43) > -0.5 ? 1 : 0.2)
      shake = fit
      one.rotation.set(1.35 + 0.12 * fit * sin(t * 33), 0.6 + 0.1 * fit * sin(t * 41), 0.5 + 0.12 * fit * sin(t * 29))
      one.position.z = 0.0035 + 0.0012 * fit * sin(t * 37)
      for (const w of one.wings) w.hinge.rotation.set(0.1, w.d * 0.75, w.d * (0.25 + fit * 0.6 * sin(t * 67 + w.d)), 'YXZ')
      return { shake: 0.75 * fit }
    },
    view: (stage) => {
      const c = self.hub.getWorldPosition(p)
      return { x: c.x, y: c.y + 0.008, z: c.z, foot: m.y - 0.3, frame: stage === 'thought' ? 0.36 : 0.22, face: self.face }
    },
    dispose: () => drop(one),
  }
})

// His own foot comes down beside it. It stops, waits, and goes on.
const beetleFoot = ask(({ self, g, root, yaw }) => {
  const foot = willsFoot(g, LEFT)
  let x = 0, z = 0, y = 0, set = false
  if (foot) {
    root.add(foot.group)
    // Dark under the sole.
    const under = shade(0.075, 0.17)
    under.position.z = 0.055
    foot.group.add(under)
    foot.group.visible = false
    foot.group.rotation.y = yaw + PI - 0.42
  }
  return {
    step({ k }) {
      if (foot && k > 0) {
        if (!set) {
          // Beyond it from where he stands, and a little to one side.
          const c = self.centre
          x = c.x - sin(yaw) * 0.075 - cos(yaw) * 0.02
          z = c.z - cos(yaw) * 0.075 + sin(yaw) * 0.02
          y = g.place.groundAt?.(x, z) ?? c.y
          set = true
        }
        const down = clamp((k - 0.35) / 0.42) ** 2.2
        foot.group.visible = k > 0.3
        // The heel, and then the toe.
        foot.group.position.set(x, y + 0.42 * (1 - down), z)
        foot.leg.rotation.x = -0.16 * (1 - ease(0.75, 0.95, k)) * ease(0.4, 0.7, k)
      }
      const walk = k < 0.7 || k > 3.4
      return { walk, open: 0 }
    },
    view: (stage) => {
      const c = self.centre
      return { x: c.x, y: c.y + (stage === 'thought' ? 0 : 0.03), z: c.z, foot: c.y - 0.01, frame: stage === 'thought' ? 0.24 : 0.3, face: undefined, level: 0.4 }
    },
    dispose: () => foot?.dispose(),
  }
})
const beetleHum = ask(({ self }) => ({
  step({ k }) {
    const open = ease(0.3, 1.5, k)
    return { open, up: ease(2, 3.6, k), walk: false }
  },
  view: (stage) => {
    const c = self.centre
    return { x: c.x, y: c.y + (stage === 'thought' ? 0 : 0.014), z: c.z, foot: c.y - 0.02, frame: stage === 'thought' ? 0.22 : 0.17 }
  },
}))

// Shut, and then the gold comes.
const toadEye = ask(({ self }) => ({
  step: ({ t, k }) => ({ shut: 1 - ease(1.5, 2.1, k) * (1 - spell(t % 7, 5, 5.15, 5.25, 5.45)) }),
  view: (stage) => {
    // From before it, so that both eyes are seen.
    const c = self.centre
    return { x: c.x + 0.012 * sin(self.face), y: c.y + 0.004, z: c.z + 0.012 * cos(self.face), foot: c.y - 0.03, frame: stage === 'thought' ? 0.3 : 0.18, face: self.face, level: 0.3 }
  },
}))

// It comes to his hand.
const toHand = ask(({ self, m, g, root, yaw }) => {
  const arm = willsArm(g, LEFT)
  if (!arm) return { step: () => null }
  root.add(arm.chest)
  const at = V(0.1, 0.24, 0.42)
  // Beside the flower, on his side of it and to the left.
  const from = V(self.centre.x, self.centre.y, self.centre.z)
  const to = V(from.x + sin(yaw) * 0.13 - cos(yaw) * 0.06, from.y + 0.02, from.z + cos(yaw) * 0.13 + sin(yaw) * 0.06)
  return {
    step({ t, k }) {
      const come = ease(-0.6, 0.7, k === 0 ? min(0, t - 2.4) : k)
      p.copy(to)
      p.y -= 0.2 * (1 - come)
      arm.chest.visible = come > 0.01
      arm.stand(p, yaw, at)
      arm.take(at, { fingers: [-0.55, 0.25, 0.75], palm: [-0.05, -0.92, 0.25], elbow: [0.8, -0.8, -0.1], pad: [-0.0125, 0.128, 0.028], curl: 0.5, first: 0.12 })
      return { k: ease(0.8, 2.1, k), to: arm.perch(V(0, 0, 0)), turn: yaw + PI - 0.9 }
    },
    view: (stage) => {
      const c = self.centre
      return { x: c.x, y: c.y - (stage === 'thought' ? 0 : 0.006), z: c.z, foot: m.y - 0.3, frame: stage === 'thought' ? 0.3 : 0.27, level: 0.38 }
    },
    dispose: () => arm.dispose(),
  }
})

// A sack, which it has stopped behind.
const ratStill = ask(({ self, m, g, root, yaw }) => {
  const sack = made((k) => {
    k.kind = F.linen
    sheet(k, 44, 44, (u, v) => {
      const b = u * PI * 2, up = v < 0.86 ? v / 0.86 : 1 - (v - 0.86) * 1.2
      const wide = v < 0.86 ? sin(PI * clamp(0.16 + 0.8 * up)) ** 0.5 * 0.105 : 0.024 + (v - 0.86) * 0.3
      const fold = 1 + 0.1 * sin(b * 7 + 3 * up) * up ** 1.5 + 0.045 * sin(b * 3 + up * 9) + 0.16 * (lumps(cos(b) * 2 + 3, up * 4, sin(b) * 2) - 0.5) * (1 - 0.4 * up)
      return [cos(b) * wide * fold, 0.006 + (v < 0.86 ? up * 0.24 : 0.24 + (v - 0.86) * 0.34) - 0.012 * (v > 0.95 ? 1 : 0), sin(b) * wide * fold * 0.82, (0.72 + 0.28 * ease(0, 0.25, up)) * (0.88 + 0.24 * lumps(u * 9, v * 9, 3))]
    }, 0x857256)
    k.kind = F.twine
    for (let i = 0; i < 3; i++) k.lathe(0, 0.243 + i * 0.0046, 0, [[-0.0023, 0.029], [0, 0.0318], [0.0023, 0.029]], 0x7a6844, 20, 0.86)
  })
  // Before its hind parts, from where he stands.
  const back = self.face + PI, c = self.centre
  const x = c.x + sin(back) * 0.12 + sin(yaw) * 0.1, z = c.z + cos(back) * 0.12 + cos(yaw) * 0.1
  sack.position.set(x, g.place.groundAt?.(x, z) ?? m.y - 0.04, z)
  sack.rotation.set(0.05, yaw, 0.1)
  root.add(sack)
  return {
    step: ({ t }) => {
      const turn = atan2(sin(yaw - self.face), cos(yaw - self.face))
      return { turn: turn + 0.12 * sin(t * 0.7), foot: turn > 0 ? 1 : -1 }
    },
    dispose: () => drop(sack),
  }
})

// Close in on it, on the side he stands, with its back and both wings to him.
const mothBurnt = ask(({ self, yaw }) => ({
  step: () => ({ at: yaw }),
  view: (stage) => {
    const c = self.centre
    return { x: c.x, y: c.y, z: c.z, foot: c.y - 0.5, frame: stage === 'thought' ? 0.4 : 0.13, level: 0.06 }
  },
}))

export const small = { mothBurnt, snailTouch, snailRest, robinLeaf, webFly, beetleFoot, beetleHum, toadEye, toHand, ratStill }
