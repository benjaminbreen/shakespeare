// Cats on the surveyed streets. Each cat has two bodies in one shared mesh:
// sitting (on a sill) and on its feet (crossing the street, running, or
// leaping up and down). Only one of the two is shown at a time.
//
// A cat sits on a window sill and watches Will. Now and then it drops down,
// crosses to a sill on the other side and jumps up. Chased, it runs to the
// nearest sill it can reach and sits there out of reach; with none near, it
// slips away under a gate.
import { herd } from '../../creatures/rig.js'
import { mouthful } from '../../creatures/mouth.js'
import { catSteps, prowlerSteps, walk } from '../../creatures/beasts.js'
import { rng } from '../../motion.js'

const { sin, cos, PI, abs, max, min, hypot, atan2, sqrt } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const angle = (a) => atan2(sin(a), cos(a))
const tiny = 1e-5

export function* prepareCats(root, { seed, n, coarse, ground, open }) {
  const r = rng(seed * 641 + 3)
  r()
  const rig = herd(root, 'Street cats')
  const cats = []
  for (let i = 0; i < n; i++) {
    const s = seed * 23 + i * 97 + 5
    const sit = yield* catSteps(rig, rig.top, s, coarse)
    const prowl = yield* prowlerSteps(rig, rig.top, s, coarse)
    sit.root.scale.setScalar(tiny)
    prowl.root.scale.setScalar(tiny)
    cats.push({
      i,
      sit,
      prowl,
      state: 'off',
      x: 0,
      y: 0,
      z: 0,
      a: 0,
      v: 0,
      ledge: null,
      goal: null,
      next: 0,
      look: 0,
      leap: null,
      fleeing: false,
      until: 0,
      // Some have helped themselves at the fishmonger's.
      mouth: i % 3 === 1 ? mouthful(rig, prowl.named.head, 'fish', prowl.mouth, 0.55) : null,
    })
    yield
  }
  const mesh = rig.bake(1000)
  mesh.frustumCulled = false
  // Which ledges cats sit on now, so two do not share one.
  const taken = new Set()

  function show(c, body) {
    c.sit.root.scale.setScalar(body === 'sit' ? c.sit.size : tiny)
    c.prowl.root.scale.setScalar(body === 'prowl' ? c.prowl.size : tiny)
    c.body = body
  }
  // The street below a ledge, where a cat lands or takes off.
  const foot = (l) => [l.x + sin(l.a) * 0.45, l.z + cos(l.a) * 0.45]

  function place(c, ledge, t) {
    if (c.ledge) taken.delete(c.ledge)
    c.ledge = ledge
    if (!ledge) {
      c.state = 'off'
      show(c, null)
      return
    }
    taken.add(ledge)
    c.state = 'sit'
    c.x = ledge.x
    c.y = ledge.y
    c.z = ledge.z
    c.a = ledge.a
    c.next = t + 20 + r() * 70
    show(c, 'sit')
    pose(c, t, 0)
  }
  // Run or walk to the foot of a ledge, then jump up to it.
  function goTo(c, ledge, run, t) {
    if (c.ledge) taken.delete(c.ledge)
    c.ledge = ledge
    taken.add(ledge)
    c.target = ledge
    c.goal = foot(ledge)
    c.run = run
    if (c.state === 'sit') jump(c, c.goal[0], ground(...c.goal), c.goal[1], 'walk', t)
    else c.state = 'walk'
  }
  function jump(c, x, y, z, then, t) {
    c.leap = { x0: c.x, y0: c.y, z0: c.z, x, y, z, t0: t, d: clamp(0.25 + abs(y - c.y) * 0.12, 0.3, 0.6), then }
    c.state = 'leap'
    c.a = atan2(x - c.x, z - c.z) || c.a
    show(c, 'prowl')
  }
  // A path a cat can run along: open ground at a few points between.
  function clear(x0, z0, x1, z1) {
    const n = max(2, Math.ceil(hypot(x1 - x0, z1 - z0) / 1.5))
    for (let k = 1; k < n; k++) if (!open(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n)) return false
    return true
  }
  // A free ledge within reach of (x, z), the nearest first, away from `from`.
  function refuge(c, list, from) {
    let best = null,
      most = Infinity
    for (const l of list) {
      if (taken.has(l) || l.high) continue
      const [fx, fz] = foot(l)
      const d = hypot(fx - c.x, fz - c.z)
      if (d > 14 || d < 0.8) continue
      // Not towards the dog.
      const toward = from ? hypot(fx - from.x, fz - from.z) < d * 0.8 : false
      const cost = d + (toward ? 20 : 0)
      if (cost < most && clear(c.x, c.z, fx, fz)) {
        most = cost
        best = l
      }
    }
    return best
  }

  function pose(c, t, dt) {
    if (c.body === 'sit') {
      const m = c.sit
      m.root.position.set(c.x, c.y, c.z)
      m.root.rotation.set(0, c.a, 0)
      m.named.neck.rotation.y = c.look * 0.4
      m.named.head.rotation.y = c.look * 0.6
      m.named.head.rotation.x = 0.08 * sin(t * 0.4 + m.seed * 3)
      m.named.tail.rotation.y = 0.12 * sin(t * 2.3 + m.seed * 7) ** 7 + (c.fleeing ? 0.2 * sin(t * 11) : 0)
    } else if (c.body === 'prowl') {
      const m = c.prowl
      m.root.position.set(c.x, c.y, c.z)
      m.root.rotation.set(c.pitch || 0, c.a, 0, 'YXZ')
      walk(m, t, dt, c.v, 0, c.look * 0.5)
      // A running cat carries its tail low and straight out.
      m.named.tail.rotation.x = c.run ? -1.25 : 0
    }
  }

  return {
    mesh,
    cats,
    taken,
    place,
    goTo,
    // A cat on the ground or a low sill runs from `from` to the nearest
    // ledge it can reach, or out of sight. Returns false if it is already safe.
    bolt(c, from, ledges, t) {
      if (c.state === 'off' || c.fleeing) return false
      if (c.state === 'sit' && c.ledge?.high) return false
      const l = refuge(c, ledges, from)
      // Away without its supper.
      if (c.body === 'prowl') c.mouth?.drop(t, c.x + sin(c.a) * 0.15, c.y + 0.22, c.z + cos(c.a) * 0.15, c.a, c)
      c.fleeing = true
      c.until = t + 12
      if (l) goTo(c, l, true, t)
      else {
        // Away from the dog and gone through a gap.
        const a = atan2(c.x - from.x, c.z - from.z)
        c.target = null
        c.goal = [c.x + sin(a) * 9, c.z + cos(a) * 9]
        c.run = true
        c.vanish = true
        if (c.state === 'sit') jump(c, c.x + sin(c.a) * 0.5, ground(c.x + sin(c.a) * 0.5, c.z + cos(c.a) * 0.5), c.z + cos(c.a) * 0.5, 'walk', t)
        else c.state = 'walk'
      }
      return true
    },
    onGround: (c) => c.state === 'walk' || (c.state === 'leap' && c.leap.then === 'walk'),
    // Will: { x, z, speed }. ledges(c): the ledges near a cat, for a crossing.
    update(t, dt, will, hour, ledges) {
      let near = 1e9
      for (const c of cats) if (c.state !== 'off') near = min(near, hypot(will.x - c.x, will.z - c.z))
      mesh.visible = near < 80
      if (!mesh.visible) return
      dt = min(dt, 0.1)
      for (const c of cats) {
        if (c.state === 'off') {
          c.mouth?.take()
          continue
        }
        if (c.fleeing && t > c.until) c.fleeing = false
        const dw = hypot(will.x - c.x, will.z - c.z)
        // Set each frame by whoever is watching it closely.
        const eye = c.heed
        c.heed = null
        if (c.state === 'sit') {
          // Watch Will while he is near; otherwise look about now and then.
          const turn = angle(atan2((eye ? eye[0] : will.x) - c.x, (eye ? eye[2] : will.z) - c.z) - c.a)
          if (eye) c.next = max(c.next, t + 4)
          const want = eye || (dw < 9 && abs(turn) < 1.8) ? clamp(turn, -1.1, 1.1) : 0.6 * sin(t * 0.13 + c.sit.seed * 9) ** 5
          c.look += (want - c.look) * clamp(dt * 2.5)
          // A cat on a low sill gets down when Will comes running at it.
          // Or is shooed: Will walking right up to it.
          if (!eye && !c.ledge.high && ((dw < 1.6 && (will.speed || 0) > 2.2) || dw < 0.9)) {
            const l = refuge(c, ledges(c), will)
            if (l) goTo(c, l, true, t)
          } else if (t > c.next && dw > 5 && !c.ledge.high) {
            // Time to cross the street, more often after dark.
            c.next = t + (hour === 2 ? 15 : 40) + r() * 80
            const list = ledges(c).filter((l) => !taken.has(l) && !l.high)
            const across = list.filter((l) => {
              const d = hypot(l.x - c.x, l.z - c.z)
              return d > 4 && d < 18 && cos(l.a - c.a) < -0.3
            })
            const l = across[Math.floor(r() * across.length)]
            if (l && clear(...foot(c.ledge), ...foot(l))) goTo(c, l, false, t)
          }
        } else if (c.state === 'leap') {
          const L = c.leap
          const k = clamp((t - L.t0) / L.d)
          c.x = L.x0 + (L.x - L.x0) * k
          c.z = L.z0 + (L.z - L.z0) * k
          c.y = L.y0 + (L.y - L.y0) * k + sin(PI * k) * (0.25 + 0.15 * abs(L.y - L.y0))
          c.pitch = -0.6 * (L.y - L.y0) * cos(PI * k) * 0.5
          c.v = 0.8
          if (k >= 1) {
            c.pitch = 0
            if (L.then === 'sit') {
              c.state = 'sit'
              c.a = c.ledge.a
              c.next = t + 30 + r() * 80
              show(c, 'sit')
            } else c.state = 'walk'
          }
        } else if (c.state === 'walk') {
          const [gx, gz] = c.goal
          const dx = gx - c.x,
            dz = gz - c.z
          const d = hypot(dx, dz)
          if (d < 0.15) {
            if (c.vanish) {
              c.vanish = false
              c.fleeing = false
              this.place(c, null, t)
              continue
            }
            const l = c.target
            jump(c, l.x, l.y, l.z, 'sit', t)
          } else {
            const turn = angle(atan2(dx, dz) - c.a)
            if (!eye) c.a += clamp(turn, -dt * 7, dt * 7)
            const pace = c.run ? 3.6 : eye ? 0 : 0.65
            if (eye) c.look += (clamp(angle(atan2(eye[0] - c.x, eye[2] - c.z) - c.a), -1.1, 1.1) - c.look) * clamp(dt * 3)
            const want = pace * clamp(1 - abs(turn) / 2) * clamp(d / 0.4, 0.3, 1)
            c.v += (want - c.v) * clamp(dt * (c.run ? 8 : 3))
            const nx = c.x + sin(c.a) * c.v * dt,
              nz = c.z + cos(c.a) * c.v * dt
            // Round a hurdle or a post rather than through it.
            if (open(nx, nz) || !open(c.x, c.z)) {
              c.x = nx
              c.z = nz
            } else c.a += dt * 3
            c.y = ground(c.x, c.z)
          }
        }
        pose(c, t, dt)
      }
      rig.near(will.x, will.z)
    },
    things(card) {
      if (!mesh.visible) return []
      const out = []
      for (const c of cats) if (c.state !== 'off') out.push({ x: c.x, y: c.y + 0.15, z: c.z, r: 0.22, head: c[c.body].named.head, body: c[c.body], beast: c, thing: card })
      return out
    },
    dispose() {
      mesh.removeFromParent()
      mesh.skeleton.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
  }
}
void sqrt
