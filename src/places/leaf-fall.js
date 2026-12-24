// Leaves on the ground in October, and the few still in the air. Every street
// uses these. A leaf is 5 to 10 cm long, curled as it dries, and mostly brown.
// It lies where the wind leaves it: against walls and posts, round the roots
// of trees, in the lee of things, and thinly in the open.
import * as T from 'three'

const { sin, cos, PI, max, min, floor } = Math

// Brown, drab and dun, with a few yellows and one red in twenty or so.
const tones = [
  0x8f6b45, 0x7f5d3a, 0x9c7a4e, 0x6b5138, 0x987e4b, 0x88704a, 0x7f6846, 0x967044, 0x614b35, 0xa98b50,
  0xa28850, 0x8c7d4b, 0x9f8850, 0xb0954d, 0x7f6f48, 0x8a5b3c, 0x75603f, 0x966b41, 0xbd9f47, 0x85483a,
]
// Half outlines, the stalk at -1 and the tip at 1: elm or lime, ash, oak.
const kinds = [
  [[-0.7, 0.34], [-0.1, 0.56], [0.55, 0.34]],
  [[-0.6, 0.18], [0, 0.29], [0.6, 0.17]],
  [[-0.5, 0.22], [0.12, 0.46], [0.62, 0.3]],
]
// One leaf at x, z on ground of height y. Its corners all carry its own place
// (the 'scatter' skin), so that a gust lifts it whole.
export function fallenLeaf(b, x, y, z, r) {
  const half = 0.025 + 0.026 * r() ** 1.3, turn = r() * 2 * PI, C = cos(turn), S = sin(turn)
  const kind = kinds[floor(r() * 3)], c = tones[floor(r() * tones.length)]
  // The edges lift as it dries, one more than the other, and the tip turns up or under.
  const curl = [0.1 + 0.5 * r(), 0.1 + 0.6 * r()], tip = (r() - 0.35) * 0.6
  const at = (u, v, h) => [x + (u * C - v * S) * half, y + 0.004 + max(0, h) * half, z + (u * S + v * C) * half]
  const back = at(-1, 0, 0.05), mid = at(0, 0, 0.06), end = at(1, 0, 0.06 + max(0, tip))
  for (const [i, side] of [[0, -1], [1, 1]]) {
    const [p, q, w] = kind.map(([u, v]) => at(u, v * side, 0.05 + v * curl[i] * 1.6 + (u > 0 ? max(0, tip) * u * u : 0)))
    const k = i ? 1.12 : 0.82
    b.face(back, p, q, mid, c, 'scatter', [x, z], [0.7 * k, k, 1.05 * k, 0.8 * k])
    b.face(mid, q, w, end, c, 'scatter', [x, z], [0.8 * k, 1.05 * k, 1.1 * k, 0.9 * k])
  }
}
// A drift of n leaves lying against something: thick along a line of length
// `long` through x, z at `turn`, and thinning on its open side over `out`.
export function against(b, x, z, turn, n, r, { long = 1.6, out = 0.5, ground = () => 0 } = {}) {
  const C = cos(turn), S = sin(turn)
  // It gathers in two or three heaps, not evenly along the wall.
  const heaps = [r(), r(), r()]
  for (let i = 0; i < n; i++) {
    const u = (min(1, max(0, heaps[i % 3] + (r() + r() - 1) * (i % 4 ? 0.2 : 0.6))) - 0.5) * long, v = out * r() ** 2.4
    const X = x + u * C + v * S, Z = z - u * S + v * C
    fallenLeaf(b, X, ground(X, Z) + 0.03 * r() * (1 - v / out), Z, r)
  }
}
// Leaves under a tree: more than half in heaps caught about the roots and in
// hollows near by, the rest scattered out to `far`.
export function round(b, x, z, n, r, { near = 0.35, far = 3.4, ground = () => 0 } = {}) {
  const wind = r() * 6, heaps = []
  for (let i = 0; i < 7; i++) {
    const a = wind + (r() - 0.5) * 3.6, d = near + (i < 4 ? 0.2 : 0.7 * r()) * (far - near) * 0.6
    heaps.push([x + sin(a) * d, z + cos(a) * d, 0.18 + 0.22 * r()])
  }
  for (let i = 0; i < n; i++) {
    const a = r() * 2 * PI
    if (i % 5 < 3) {
      const [X, Z, wide] = heaps[i % 7], d = wide * r() ** 0.8 * 1.6
      fallenLeaf(b, X + sin(a) * d, ground(X, Z) + 0.012 * r() * (1 - d), Z + cos(a) * d * 0.7, r)
    } else {
      const d = near + (far - near) * r() ** 1.5 * (0.75 + 0.35 * cos(a - wind))
      fallenLeaf(b, x + sin(a) * d, ground(x, z), z + cos(a) * d, r)
    }
  }
}

// A leaf in the air, for an instanced mesh: unit length, folded along its rib.
export function flyingLeaf() {
  const g = new T.BufferGeometry(), pos = [0, 0, -0.5, 0, 0.03, 0, 0, 0, 0.5], index = []
  for (const s of [-1, 1]) {
    const first = pos.length / 3
    pos.push(0.2 * s, 0.06, -0.32, 0.28 * s, 0.11, -0.02, 0.17 * s, 0.07, 0.28)
    for (const [a, c, d] of [[0, first, 1], [first, first + 1, 1], [first + 1, first + 2, 1], [first + 2, 2, 1]]) index.push(a, ...(s > 0 ? [c, d] : [d, c]))
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
export const leafTone = (i) => tones[(i * 7) % tones.length]
