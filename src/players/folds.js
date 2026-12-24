// The folds of hanging cloth, worked out beforehand by scripts/cloth. Each
// table covers a garment from edge to edge (u) and from its gathers down to its
// hem (v), and says how far the cloth stands out from the garment's plain
// shape, how far it is pushed round it, and how much light reaches in.
import { columns as N, rows as M, reach, folds } from './folds-data.js'

const { floor, max, min } = Math
const tables = {}
function read(name) {
  if (tables[name]) return tables[name]
  const text = atob(folds[name]), t = new Float32Array(text.length)
  for (let i = 0; i < t.length; i++) {
    const n = text.charCodeAt(i)
    t[i] = i % 3 === 2 ? n / 255 : ((n - 128) / 127) * reach
  }
  return (tables[name] = t)
}

// `turn` starts a closed garment at another place and `flip` mirrors it, so
// that no two people need have the same folds.
export function hanging(name, { turn = 0, flip = false, closed = false } = {}) {
  const t = read(name), out = [0, 0, 1]
  return (u, v) => {
    if (flip) u = 1 - u
    if (closed) u = (((u + turn) % 1) + 1) % 1
    const x = closed ? u * N : max(0, min(1, u)) * (N - 1), y = max(0, min(1, v)) * (M - 1)
    const i = floor(x), j = min(M - 2, floor(y)), f = x - i, g = y - j
    const a = i % N, b = closed ? (i + 1) % N : min(N - 1, i + 1)
    const p = 3 * j * N, q = p + 3 * N
    for (let c = 0; c < 3; c++)
      out[c] = (t[p + 3 * a + c] * (1 - f) + t[p + 3 * b + c] * f) * (1 - g) + (t[q + 3 * a + c] * (1 - f) + t[q + 3 * b + c] * f) * g
    if (flip) out[1] = -out[1]
    return out
  }
}
