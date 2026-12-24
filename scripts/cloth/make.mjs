// Hangs the cloth of skirts, gowns and cloaks on a figure and saves the folds
// for the game (src/players/folds.js). Run: node scripts/cloth/make.mjs [names]
import { writeFileSync, existsSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { fileURLToPath } from 'node:url'
import { hang, trunk, limb } from './solver.mjs'

const { sin, cos, min, max, abs, hypot, round, PI } = Math
const tau = 2 * PI
const mix = (a, b, t) => a + (b - a) * t
const ss = (x, a = 0, b = 1) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x))
const rowsAt = (rows, y) => {
  if (y >= rows[0][0]) return rows[0].slice(1)
  for (let i = 1; i < rows.length; i++)
    if (y >= rows[i][0]) {
      const t = (rows[i - 1][0] - y) / (rows[i - 1][0] - rows[i][0])
      return rows[i].slice(1).map((c, k) => mix(rows[i - 1][k + 1], c, t))
    }
  return rows.at(-1).slice(1)
}
// Small uneven waves to begin with, so that the folds choose their own places.
const waves = (seed, n, size) => {
  const r = (k) => ((sin(seed * 12.9 + k * 78.2) * 43758.5) % 1 + 1) % 1
  const w = Array.from({ length: 9 }, (_, i) => [n * (0.6 + 0.9 * r(i)), tau * r(i + 20), 0.5 + r(i + 40)])
  return (u) => size * w.reduce((s, [f, p, a]) => s + a * sin(tau * u * round(f) + p), 0) / 3
}

// Heights are in the hips' frame of the game (wardrobe.js), top row first.
const cuts = {
  // A petticoat pleated to a band, over another one and a small roll.
  skirt() {
    const shape = [[0.086, 0.155, 0.122], [0.05, 0.182, 0.142], [0, 0.206, 0.166], [-0.12, 0.226, 0.206], [-0.29, 0.256, 0.246], [-0.49, 0.295, 0.28], [-0.86, 0.346, 0.324]]
    const wave = waves(3, 20, 0.012)
    return [{
      wrap: true,
      point: (u, v) => {
        const y = mix(0.086, -0.86, v), [x, z] = rowsAt(shape, y), a = tau * u
        return [x * sin(a), y, z * cos(a)]
      },
      wide: (u, v) => mix(1, mix(2.1, 1.5, ss(v, 0.05, 0.7)), ss(v, 0, 0.05)),
      long: () => 1.01,
      held: (u, v) => v === 0,
      start: (u, v) => { const a = tau * u, k = wave(u) * ss(v, 0, 0.1) + 0.012 * v; return [k * sin(a), 0, k * cos(a)] },
      solids: [trunk(shape.map(([y, x, z]) => [y, x - mix(0.008, 0.05, ss(0.05 - y, 0, 0.5)), z - mix(0.008, 0.05, ss(0.05 - y, 0, 0.5))]).reverse())],
      stiff: 2.6,
    }, { columns: 192, rows: 56, seconds: 2.4, seed: 5 }]
  },
  // A gown gathered into a yoke, open in front.
  gown() {
    const shape = [[0.44, 0.222, 0.152], [0.34, 0.226, 0.17], [0.1, 0.24, 0.2], [-0.1, 0.262, 0.226], [-0.44, 0.292, 0.258], [-0.78, 0.316, 0.286]]
    const wave = waves(8, 17, 0.012)
    const open = (v) => mix(0.2, 0.42, ss(v))
    return [{
      point: (u, v) => {
        const y = mix(0.44, -0.78, v), [x, z] = rowsAt(shape, y), a = mix(open(v), tau - open(v), u)
        return [x * sin(a), y, z * cos(a) * (cos(a) < 0 ? 1.08 : 1)]
      },
      // Fullest behind. The fronts hang plain beside the facing.
      wide: (u, v) => mix(1, mix(1.12, mix(2.1, 1.75, v), ss(sin(PI * u), 0.12, 0.6)), ss(v, 0, 0.05)),
      long: () => 1.005,
      held: (u, v) => v === 0,
      start: (u, v) => { const a = tau * u, k = wave(u) * ss(v, 0, 0.1) * ss(sin(PI * u), 0, 0.3); return [k * sin(a), 0, k * cos(a)] },
      solids: [trunk([[-0.78, 0.2, 0.17], [-0.44, 0.215, 0.18], [-0.2, 0.222, 0.182], [0.02, 0.222, 0.178], [0.1, 0.19, 0.15], [0.2, 0.185, 0.145], [0.34, 0.2, 0.146], [0.44, 0.214, 0.146]])],
      stiff: 4,
    }, { columns: 192, rows: 66, seconds: 2.4, seed: 9 }]
  },
  // A long cloak: part of a circle, smooth on the shoulders.
  cloak() {
    const shape = [[0.5, 0.17, 0.115], [0.47, 0.235, 0.14], [0.43, 0.272, 0.156], [0.36, 0.292, 0.17], [0.2, 0.306, 0.186], [0, 0.314, 0.2], [-0.25, 0.322, 0.214], [-0.66, 0.338, 0.24]]
    const wave = waves(4, 11, 0.014)
    const open = (v) => mix(0.2, 0.44, ss(v, 0, 0.35))
    return [{
      point: (u, v) => {
        const y = mix(0.5, -0.66, v), [x, z] = rowsAt(shape, y), a = mix(open(v), tau - open(v), u)
        return [x * sin(a), y, z * cos(a) * (cos(a) < 0 ? 1.1 : 1)]
      },
      wide: (u, v) => mix(1, 1.42, ss(v, 0.06, 0.95)),
      long: () => 1.005,
      held: (u, v) => v < 0.03,
      start: (u, v) => { const a = tau * u, k = wave(u) * v; return [k * sin(a), 0, k * cos(a)] },
      solids: [
        trunk([[-0.66, 0.2, 0.15], [-0.2, 0.21, 0.165], [0.02, 0.2, 0.165], [0.1, 0.17, 0.135], [0.34, 0.19, 0.14], [0.45, 0.2, 0.12], [0.5, 0.155, 0.095]]),
        ...[-1, 1].flatMap((s) => [limb([s * 0.215, 0.42, 0, 0.058], [s * 0.25, 0.12, 0.0, 0.05]), limb([s * 0.25, 0.12, 0, 0.05], [s * 0.25, -0.13, 0.06, 0.042])]),
      ],
      stiff: 2.4,
    }, { columns: 192, rows: 66, seconds: 2.4, seed: 21 }]
  },
}

// The folds as three bytes a point: out from the smooth shape, round it, and
// how much of the light reaches in. `reach` is the length of the largest byte.
const N = 128, M = 26, reach = 0.08
function table(r, cut) {
  const { x, smooth, w, h, columns, rows, wrap } = r
  const at = (i, j, c, from) => {
    const a = Math.floor(i), b = Math.floor(j), f = i - a, g = j - b
    const q = (m, n) => from[3 * (min(h - 1, n) * w + (wrap ? (m + w) % w : max(0, min(w - 1, m)))) + c]
    return mix(mix(q(a, b), q(a + 1, b), f), mix(q(a, b + 1), q(a + 1, b + 1), f), g)
  }
  const out = [], round_ = []
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const I = (i / (wrap ? N : N - 1)) * columns, J = (j / (M - 1)) * rows
    const s = [0, 2].map((c) => at(I, J, c, smooth)), p = [0, 2].map((c) => at(I, J, c, x))
    const e = 0.6, before = [0, 2].map((c) => at(I - e, J, c, smooth)), after = [0, 2].map((c) => at(I + e, J, c, smooth))
    const tx = after[0] - before[0], tz = after[1] - before[1], t = hypot(tx, tz) || 1
    // Outward is to the left of the way round.
    const d = [p[0] - s[0], p[1] - s[1]]
    out.push((-d[0] * tz + d[1] * tx) / t * (((-s[0] * tz + s[1] * tx) > 0) ? 1 : -1))
    round_.push((d[0] * tx + d[1] * tz) / t)
  }
  // Only the folds are kept. How wide the garment is on the whole is the
  // game's affair, so the mean of each row is taken out, evenly along it for
  // a closed one and by a wide moving mean for an open one.
  const plain = out.slice(), span = N >> 4
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    let sum = 0, n = 0
    if (wrap) for (let k = 0; k < N; k++) (sum += plain[j * N + k]), n++
    else for (let k = max(0, i - span); k <= min(N - 1, i + span); k++) (sum += plain[j * N + k]), n++
    out[j * N + i] -= sum / n
  }
  // Light: how much of the sky a point can see between the folds beside it.
  const girth = (j) => {
    let sum = 0
    const J = round((j / (M - 1)) * rows)
    for (let i = 1; i < w; i++) sum += hypot(smooth[3 * (J * w + i)] - smooth[3 * (J * w + i - 1)], smooth[3 * (J * w + i) + 2] - smooth[3 * (J * w + i - 1) + 2])
    return sum
  }
  const bytes = Buffer.alloc(3 * N * M)
  let far = 0
  for (let j = 0; j < M; j++) {
    const mean = out.slice(j * N, j * N + N).reduce((a, b) => a + b, 0) / N
    const apart = girth(j) / N
    for (let i = 0; i < N; i++) {
      const o = (k) => out[j * N + (wrap ? (i + k + N) % N : max(0, min(N - 1, i + k)))]
      const wall = (way) => {
        let steep = 0
        for (let k = 1; k < 15; k++) steep = max(steep, (o(way * k) - o(0)) / (apart * k))
        return Math.atan(steep)
      }
      const light = 1 - (wall(1) + wall(-1)) / PI
      const k = 3 * (j * N + i), v = out[j * N + i]
      far = max(far, abs(v))
      bytes[k] = 128 + max(-127, min(127, round(v / reach * 127)))
      bytes[k + 1] = 128 + max(-127, min(127, round(round_[j * N + i] / reach * 127)))
      bytes[k + 2] = round(255 * light)
    }
    if (j % 5 === 0) console.log('  row', j, 'mean out', mean.toFixed(3), 'spread', Math.sqrt(out.slice(j * N, j * N + N).reduce((a, b) => a + (b - mean) ** 2, 0) / N).toFixed(3))
  }
  console.log('  farthest', far.toFixed(3))
  return bytes.toString('base64')
}
// Each garment is worked out in a thread of its own.
if (!isMainThread) {
  const [cut, how] = cuts[workerData]()
  parentPort.postMessage(table(hang(cut, how), cut))
} else {
  const file = new URL('../../src/players/folds-data.js', import.meta.url)
  const saved = existsSync(file) ? { ...(await import(file)).folds } : {}
  const names = process.argv.slice(2)
  await Promise.all((names.length ? names : Object.keys(cuts)).map((name) => new Promise((done, fail) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: name })
    worker.on('message', (folds) => ((saved[name] = folds), done())).on('error', fail)
  })))
  writeFileSync(file, `// Made by scripts/cloth/make.mjs. Do not edit.\nexport const columns = ${N}, rows = ${M}, reach = ${reach}\nexport const folds = {\n${Object.entries(saved).map(([k, v]) => `  ${k}: '${v}',`).join('\n')}\n}\n`)
}
