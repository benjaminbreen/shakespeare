// What an animal has only when Will looks at it closely: a jaw of its own, so
// that the mouth opens, a tongue and teeth in it, and lids that blink. The
// animals in the street do without. An animal made with `coarse` 0 has them,
// and `again(rig)` on any animal makes the same one over again that way. See
// src/ideas/stages/understudy.js for who asks.
import * as T from 'three'
import { mesh } from './net.js'
import { clothe } from './body.js'
import { sheet, vectors } from './hoofed.js'

const { sin, cos, PI, max, min } = Math
const { unit, plus, cross } = vectors
const ease = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// A body in two skins, for net.js: the shapes on the bone 'jaw' by
// themselves, and all the rest. `jaw` gives the second one its own cells.
export function* jawed(def) {
  const rest = yield* mesh({ ...def, shapes: def.shapes.filter((s) => s.bone !== 'jaw') })
  const chin = yield* mesh({ ...def, relief: null, ragged: null, shapes: def.shapes.filter((s) => s.bone === 'jaw'), ...def.jaw })
  return { ...rest, chin }
}

// The lining of a mouth. `H` is the head's own axes (along() in hoofed.js),
// `v` how far below the top of the face the lips meet, `half` half the width
// between the cheeks and `from`, `to` how far along the head the mouth goes.
// `lined(paint)` colours the roof of the mouth and `floor(paint)` the top of
// the jaw, over the coat's own colours.
export function lining(H, { v, half, from, to, flesh = 0x633a35, deep = 0x160807 }) {
  const [o0, o1, o2] = H.at(0, 0, 0), s = sin(H.rot[0]), c = cos(H.rot[0])
  const wet = new T.Color(flesh), dark = new T.Color(deep), col = new T.Color()
  const inner = (sign) => (paint) => (x, y, z, tag, nx, ny, nz) => {
    const under = paint(x, y, z, tag, nx, ny, nz)
    const h = (y - o1) * c + (z - o2) * s, u = -(y - o1) * s + (z - o2) * c, n = (ny * c + nz * s) * sign
    const k = ease(0.35, 0.75, n) * ease(half * 1.12, half * 0.86, Math.abs(x)) * ease(from - 0.03, from, u) * ease(to + half * 0.12, to - half * 0.12, u) * (sign < 0 ? ease(v + half * 0.7, v + half * 0.35, h) : ease(v - half, v - half * 0.6, h))
    if (k < 0.01) return under
    return under.lerp(col.copy(wet).lerp(dark, ease(from + (to - from) * 0.62, from + (to - from) * 0.1, u)), k)
  }
  return { lined: inner(-1), floor: inner(1)  }
}

// The jaw's skin, its tongue and its lower front teeth. The bone 'jaw' turns
// about x to open the mouth.
export function chinned(rig, t, named, paint, cover, { H, v, from, to, tongue, teeth, floor }) {
  const own = (t.low ||= { ...t, body: t.chin.body, flow: t.chin.flow })
  clothe(rig, own, named, floor(paint), cover)
  const pink = new T.Color(tongue.color || 0x9a5b54), col = new T.Color()
  // A tongue lies along the floor of the mouth, thick in the middle.
  const N = 7, M = 6, long = tongue.to - from
  sheet(rig, named.jaw, Array.from({ length: N + 1 }, (_, i) => {
    const f = i / N, w = tongue.wide * (i === N ? 0.12 : 1 - 0.35 * f ** 4)
    return Array.from({ length: M + 1 }, (_, j) => {
      const e = (j / M) * 2 - 1
      return H.at(w * e, v + tongue.high * (1 - e * e) * (1 - 0.5 * f ** 3) - 0.35 * tongue.high * e * e - (i === N ? tongue.high * 0.5 : 0), from + long * f)
    })
  }), { kind: 'wet', flip: true, color: (i, j) => col.copy(pink).multiplyScalar((0.35 + 0.65 * (i / N)) * (j === M / 2 ? 0.84 : 1)) })
  if (!teeth) return
  const ivory = new T.Color(teeth.color || 0xb9a67e)
  for (let i = 0; i < teeth.n; i++) {
    const a = ((i + 0.5) / teeth.n) * 2 - 1, w = (teeth.half / teeth.n) * 0.92
    const x = a * teeth.half, u = to - teeth.back - teeth.round * a * a
    const row = (up, k) => [-1, 0, 1].map((e) => H.at(x + e * w * k, v + up, u + (e ? -0.15 : 0.12) * w - up * 0.05))
    sheet(rig, named.jaw, [row(-teeth.tall * 0.4, 0.8), row(teeth.tall * 0.6, 1), row(teeth.tall, 0.86)], { kind: 'horn', flip: true, color: (i) => col.copy(ivory).multiplyScalar(i ? 1 : 0.7) })
  }
}

// A bone at a place in the model, hung on `up` (a bone at `from`), and bound.
export function spare(rig, up, at, from) {
  const b = new T.Bone()
  up.add(b)
  b.position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2])
  rig.bind(b, new T.Matrix4().makeTranslation(...at))
  return b
}

// An upper lid that comes down over an eye made by eye() in hoofed.js, given
// the same place, directions and size. Returns shut(k): 0 open, 1 closed.
export function lid(rig, head, from, c, out, fore, r, { color, wide = 1.45, open = 0.6, reach = 1.03, kind = 'hair' }) {
  const o = unit(out)
  const f = unit(plus(fore, o, -(fore[0] * o[0] + fore[1] * o[1] + fore[2] * o[2])))
  let u = cross(o, f)
  if (u[1] < 0) u = [-u[0], -u[1], -u[2]]
  const left = cross(u, f)[0] * o[0] + cross(u, f)[1] * o[1] + cross(u, f)[2] * o[2] > 0
  const bone = spare(rig, head, c, from)
  const at = (lon, lat) => plus(plus(plus(c, o, r * reach * cos(lat) * cos(lon)), f, r * reach * cos(lat) * sin(lon)), u, r * reach * sin(lat))
  const rows = 5, cols = 8
  const low = -open * 1.02, high = 1.5
  sheet(rig, bone, Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols + 1 }, (_, j) => {
    const lon = ((j / cols) * 2 - 1) * wide
    // The edge runs level with the lower lid when it is down.
    const edge = low * cos((lon / wide) * PI * 0.5)
    return at(lon, edge + (high - edge) * (i / rows))
  })), { kind, flip: left, color: () => color, shade: (i) => (i === 0 ? 0.4 : i === 1 ? 0.8 : 1), lie: f })
  const axis = new T.Vector3(...f), turn = cross(f, o)[1] > 0 ? 1 : -1
  const shut = (k) => bone.quaternion.setFromAxisAngle(axis, turn * (1 - k) * (open * 1.95 + 0.12))
  shut(0)
  return shut
}

// How far the lids are down at `t`: a quick blink every few seconds, and now
// and then two together. `seed` keeps one animal out of step with another.
export function blink(t, seed = 0, every = 4.3) {
  const n = Math.floor(t / every + seed), f = (t / every + seed - n) * every
  const wait = 0.4 + 2.2 * Math.abs(sin(n * 12.9898 + seed * 7)) % 1
  const one = (x) => ease(0, 0.09, x) * (1 - ease(0.12, 0.3, x))
  return max(one(f - wait), Math.abs(sin(n * 3.7)) > 0.7 ? one(f - wait - 0.36) : 0)
}
