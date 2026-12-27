// Draws what the planner has set out (planner.js), a square at a time as Will
// comes near. On the survey's streets the same frame draws the kennel, the
// posts and the signs (london/dressing.js), so a square costs one draw for
// each material there too. This layer draws the squares that have none of
// those: the streets built by hand and the villages.
//
// A layer of london/layers.js. It also has the squares worked out before
// they are wanted, one to a frame, for the loose things, the footings and
// the animals, and says where something solid stands.
import * as T from 'three'
import { Frame } from '../places/craft.js'
import { rng } from '../world/random.js'
import { castAsOne } from '../world/chunks.js'
import { paper } from '../london/dressing.js'

const { abs, cos, floor, hypot, max, sin } = Math
// How near the edge of a square is when it is worked out, drawn and hidden.
const soon = 58, near = 46, far = 54, gone = 120

// Draw one square's fixed pieces into a frame, whose own numbers are the
// ground's. Timber is the common case.
export function stand(b, ground, square) {
  const had = Object.hasOwn(b, 'box'), box = b.box
  b.box = (x, y, z, w, h, d, k, t, s = 'wood', uv) => box.call(b, x, y, z, w, h, d, k, t, s, uv)
  for (const q of square.put) {
    const y = q.level ?? ground.lie(q.x + sin(q.a) * 0.4, q.z + cos(q.a) * 0.4)[0]
    b.local(q.x, y, q.z, q.a, () => q.draw(b, 0, rng(floor(q.x * 131 + q.z * 977) >>> 0)))
  }
  // Leave no box of the frame’s own behind, or nothing drawn in it can be
  // looked at closely (things/fine/draw.js).
  if (had) b.box = box
  else delete b.box
}
// A few straws or an end of rope are not worth a drawing call apiece: draw
// what little was made of one material with the plain one.
export function thrift(b) {
  for (const skin of ['straw', 'cloth', 'stone']) {
    const from = b.bins.get(skin), to = b.bins.get('base')
    if (!from || !to || from.pos.length > (skin === 'stone' ? 1500 : skin === 'cloth' ? 1200 : 5400)) continue
    const n = to.pos.length / 3
    // A stem's batch has no `kind` or `shade` (places/stem.js), and needs none.
    for (const k of Object.keys(from)) for (const v of from[k]) to[k]?.push(k === 'index' ? v + n : v)
    b.bins.delete(skin)
  }
}

export function clutter({ furniture: plan, district, drawn = () => false }) {
  const { ground, size } = plan
  const group = new T.Group()
  group.name = 'Things standing in the street'
  district.add(group)
  const nodes = new Map()
  let ready = !ground.hand
  const edge = (i, j, p) => hypot(max(0, abs((i + 0.5) * size - p.x) - size / 2), max(0, abs((j + 0.5) * size - p.z) - size / 2))

  function build(square) {
    const node = new T.Group(), b = new Frame(node)
    stand(b, ground, square)
    thrift(b)
    // The bills pasted on some posts.
    if (b.bins.has('paper')) b.material('paper', paper())
    b.complete()
    castAsOne(node)
    group.add(node)
    return node
  }
  const clear = (node) => {
    node.removeFromParent()
    node.traverse((o) => o.geometry?.dispose())
  }
  return {
    name: 'clutter',
    // What it says is solid stays where it is.
    fixed: true,
    plan,
    // The place is finished: the ground built by hand can be read. All of it
    // is worked out now, and what is solid joins the place's own blocks, so
    // that the townspeople walk round it as they do round everything else.
    settle() {
      const { hand } = ground
      ready = true
      if (!hand) return
      ground.refresh()
      const add = []
      for (let i = floor(hand.x0 / size); i <= floor(hand.X0 / size); i++)
        for (let j = floor(hand.z0 / size); j <= floor(hand.Z0 / size); j++) {
          const q = plan.square(i, j)
          for (const s of q.solids) {
            if (!hand.holds(s.x, s.z)) continue
            const w = abs(s.c) * s.a + abs(s.s) * s.b, d = abs(s.c) * s.b + abs(s.s) * s.a
            add.push({ x: s.x - w, X: s.x + w, z: s.z - d, Z: s.z + d, high: false, set: true })
          }
          q.solids = q.solids.filter((s) => !hand.holds(s.x, s.z))
        }
      hand.add?.(add)
    },
    update(p, instant) {
      if (!ready) return
      const I = floor(p.x / size), J = floor(p.z / size)
      let next = null, least = Infinity, made = false
      for (let i = I - 2; i <= I + 2; i++)
        for (let j = J - 2; j <= J + 2; j++) {
          const d = edge(i, j, p)
          if (d > soon) continue
          if (!plan.has(i, j)) {
            if (instant) plan.square(i, j)
            else if (d < least) (least = d), (next = [i, j])
          }
          const k = i * 65536 + j, q = plan.peek(i, j)
          if (d > near || !q || nodes.has(k) || drawn(i, j)) continue
          if (made && !instant) continue
          nodes.set(k, { i, j, node: q.put.length ? build(q) : null })
          made = true
        }
      if (next && !made) plan.square(...next)
      for (const [k, { i, j, node }] of nodes) {
        const d = edge(i, j, p)
        if (node) node.visible = d < far
        if (d < gone) continue
        if (node) clear(node)
        nodes.delete(k)
      }
    },
    blocked: (x, z, r) => plan.blocked(x, z, r),
    dispose() {
      for (const { node } of nodes.values()) if (node) clear(node)
      nodes.clear()
      group.removeFromParent()
    },
  }
}
