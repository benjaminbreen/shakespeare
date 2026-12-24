// Makes the photographed swatches in public/art (photo-*.webp).
//
//   node scripts/surfaces/make.mjs <folder of photographs> [name ...]
//
// See README.md here for where the photographs come from. Every swatch is
// brought to the average colour in `aims`, which is that of the painted
// swatch it replaced, so the tints given to houses all over the game still
// mean what they did.
import { mkdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { blur, clamp, luma, mean, percentile, plane, read, saveColour, saveMeasures, saveRelief, smooth, tap } from './image.mjs'

const [from, ...only] = process.argv.slice(2)
if (!from) throw Error('Give the folder of photographs')
const out = path.resolve('public/art')
mkdirSync(out, { recursive: true })
const aims = {
  // Pale timber would clip at white, so it is stored at half strength and
  // lifted again by its material (`lift` in src/world/photographs.js).
  wood: [0.382, 0.36, 0.3144],
  stone: [0.5285, 0.4371, 0.3036],
  plaster: [0.9296, 0.8854, 0.7549],
  brick: [0.3928, 0.1669, 0.0983],
  tiles: [0.2757, 0.0751, 0.0377],
  cobble: [0.3255, 0.2633, 0.187],
  earth: [0.6869, 0.6304, 0.5217],
}
const photo = (name, map, w, h, raw) => read(path.join(from, name, map + '.jpg'), w, h, raw)

// Slopes from a photographed normal map, as rise over run.
function slopes(name, w, h, strength = 1) {
  const { planes: [r, g, b] } = photo(name, 'nor', w, h, true)
  const nx = plane(w, h), ny = plane(w, h)
  for (let i = 0; i < w * h; i++) {
    const z = Math.max(0.25, 2 * b[i] - 1)
    nx[i] = (strength * (2 * r[i] - 1)) / z
    ny[i] = (strength * (2 * g[i] - 1)) / z
  }
  // A wall photographed a little askew would be lit from one side only.
  const [ax, ay] = [mean(nx), mean(ny)]
  if (Math.hypot(ax, ay) > 0.01) console.log('  ', name, 'leaned', ax.toFixed(3), ay.toFixed(3))
  return { nx: nx.map((v) => v - ax), ny: ny.map((v) => v - ay) }
}
// How far down each point lies: 0 in the joints, 1 on the face.
function depths(name, w, h, low, high, shade = 0.5) {
  const d = photo(name, 'disp', w, h, true).planes[0], ao = photo(name, 'ao', w, h, true).planes[0]
  const a = percentile(d, low), b = percentile(d, high)
  return d.map((v, i) => clamp(smooth(v, a, b) * (1 - shade + shade * ao[i])))
}
// Even out broad light and dark, which would show the repeat from a
// distance, then bring the whole to its average colour. `vivid` is how much
// of the photograph's own variety of colour is kept.
function match(colour, aim, { even = 0.7, radius = 90, vivid = 1, contrast = 1 } = {}) {
  const { w, h, planes } = colour
  const y = planes[0].map((_, i) => luma(planes[0][i], planes[1][i], planes[2][i]))
  const broad = blur(y, w, h, radius), all = mean(y)
  const own = planes.map(mean), grey = luma(...own)
  for (let i = 0; i < w * h; i++) {
    const level = (y[i] / all) * (all / broad[i]) ** even
    const toned = Math.max(0.02, 1 + (level - 1) * contrast)
    for (let c = 0; c < 3; c++) {
      // The pixel's hue against the photograph's average hue.
      const hue = (planes[c][i] / Math.max(1e-4, y[i])) / (own[c] / grey)
      planes[c][i] = toned * (1 + (hue - 1) * vivid)
    }
  }
  // Clipping at white lowers the average, so settle it in a few goes.
  for (let n = 0; n < 6; n++)
    for (let c = 0; c < 3; c++) {
      const k = aim[c] / mean(planes[c])
      for (let i = 0; i < w * h; i++) planes[c][i] = Math.min(1, planes[c][i] * k)
    }
  return colour
}

// Oak with no joint in it, from photographs of planks. Strips are cut from
// between the joints and laid side by side with their edges run together.
// The grain runs along the picture. A timber 20 cm across covers a quarter
// of it from top to bottom.
function wood() {
  const W = 2048, H = 1024
  const cuts = [
    // photograph, whether its boards stand upright, first and last pixel
    // across the grain, in a picture 2048 pixels wide
    ['brown_planks_03', 1, 292, 474], ['rough_wood', 1, 1260, 1500], ['weathered_brown_planks', 0, 548, 672],
    ['brown_planks_03', 1, 736, 922], ['brown_planks_09', 0, 1020, 1270], ['rough_wood', 1, 230, 520],
    ['brown_planks_03', 1, 1366, 1556], ['weathered_brown_planks', 0, 1190, 1325], ['rough_wood', 1, 1560, 1960],
    ['brown_planks_03', 1, 520, 700],
  ]
  const share = [92, 126, 88, 96, 118, 128, 96, 84, 146, 90]
  const total = share.reduce((a, b) => a + b, 0)
  const sources = {}
  for (const [name] of cuts)
    sources[name] ||= {
      w: 2048, h: 2048, colour: photo(name, 'diff', 2048, 2048).planes, n: slopes(name, 2048, 2048),
      d: photo(name, 'disp', 2048, 2048, true).planes[0], ao: photo(name, 'ao', 2048, 2048, true).planes[0],
    }
  const planes = [0, 1, 2].map(() => plane(W, H)), nx = plane(W, H), ny = plane(W, H), depth = plane(W, H), weight = plane(W, H)
  let top = 0
  cuts.forEach(([name, upright, a, b], k) => {
    const s = sources[name], tall = (share[k] * H) / total, soft = 13
    // Every strip starts somewhere else along its board.
    const start = (k * 0.618034 * 2048) % 2048, flip = k % 3 === 1
    const spot = (x, t) => {
      const across = a + t * (b - a), along = start + (flip ? W - x : x)
      return upright ? [across, along] : [along, across]
    }
    let sum = [0, 0, 0], low = 0, count = 0
    for (let x = 0; x < W; x += 5)
      for (let t = 0.03; t < 1; t += 0.05) {
        const [u, v] = spot(x, t)
        for (let c = 0; c < 3; c++) sum[c] += tap(s, s.colour[c], u, v)
        low += tap(s, s.d, u, v)
        count++
      }
    sum = sum.map((v) => v / count)
    low /= count
    const grey = luma(...sum)
    for (let y = Math.floor(top - soft); y < top + tall + soft; y++) {
      const t = (y - top + soft) / (tall + 2 * soft)
      if (t < 0 || t > 1) continue
      const w = smooth(Math.min(y - top + soft, top + tall + soft - y), 0, 2 * soft) + 1e-4
      const row = (((y % H) + H) % H) * W
      for (let x = 0; x < W; x++) {
        const [u, v] = spot(x, t), i = row + x
        // The two boards round the photograph's own edge run together too.
        for (let c = 0; c < 3; c++) {
          const own = tap(s, s.colour[c], u, v) / grey
          // Keep a third of what sets one board's colour off from another's.
          planes[c][i] += w * (own * (0.67 * (grey / sum[c]) + 0.33))
        }
        const right = tap(s, s.n.nx, u, v), up = tap(s, s.n.ny, u, v)
        const along = upright ? -up : right, over = upright ? -right : up
        nx[i] += w * 0.6 * along * (flip ? -1 : 1)
        ny[i] += w * over
        depth[i] += w * (0.62 + 2.6 * (tap(s, s.d, u, v) - low)) * (0.35 + 0.65 * tap(s, s.ao, u, v))
        weight[i] += w
      }
    }
    top += tall
  })
  for (let i = 0; i < W * H; i++) for (const p of [...planes, nx, ny, depth]) p[i] /= weight[i]
  // Only the pores and shakes count as deep, not one board against the next.
  const broad = blur(depth, W, H, 14)
  for (let i = 0; i < W * H; i++) depth[i] = clamp(0.86 + 1.5 * (depth[i] - broad[i]))
  return { colour: match({ w: W, h: H, planes }, aims.wood, { even: 0.4, radius: 150, vivid: 0.42, contrast: 0.95 }), relief: { w: W, h: H, nx, ny, depth } }
}
// Limewash over daub: the blotches of one wall and the hand-smoothed
// surface of another.
function plaster() {
  const n = 1024
  const colour = photo('painted_plaster_wall', 'diff', n, n)
  const hand = slopes('clay_plaster', n, n, 1.25), grit = slopes('painted_plaster_wall', n, n, 0.7)
  const low = depths('clay_plaster', n, n, 0.02, 0.9, 0.6)
  const { planes } = colour
  for (let i = 0; i < n * n; i++) for (const p of planes) p[i] *= 0.9 + 0.1 * low[i]
  return {
    colour: match(colour, aims.plaster, { even: 0.45, vivid: 0.8, contrast: 1.25 }),
    relief: { w: n, h: n, nx: hand.nx.map((v, i) => v + grit.nx[i]), ny: hand.ny.map((v, i) => v + grit.ny[i]), depth: low },
  }
}
// Oak indoors (src/places/oak.js): tone, height and shine about one half.
// Sawn boards from a sheet of oak, with some of the knots and splits of the
// outdoor timber. The picture is 1.92 m along the grain and 0.82 m across.
function oak() {
  const W = 2048, H = 1024
  const s = { w: 2048, h: 2048, planes: photo('oak_veneer_01', 'diff', 2048, 2048).planes }
  const lit = s.planes[0].map((_, i) => luma(...s.planes.map((p) => p[i])))
  const old = wood().colour, worn = old.planes[0].map((_, i) => luma(...old.planes.map((p) => p[i])))
  // Across the grain only part of the sheet is wanted, so its two edges
  // are run together.
  const from = 330, wide = 1060, soft = 150
  const sawn = plane(W, H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = from + (y / H) * wide, k = smooth(v - from, 0, soft)
    sawn[y * W + x] = k * tap(s, lit, v, x) + (1 - k) * tap(s, lit, v + wide, x)
  }
  const even = (p, r) => {
    const b = blur(p, W, H, r), v = p.map((a, i) => a / b[i] - 1)
    const sd = Math.sqrt(mean(v.map((a) => a * a)))
    return v.map((a) => a / sd)
  }
  const a = even(sawn, 120), b = even(worn, 60), fine = even(sawn, 5)
  const tone = a.map((v, i) => 0.51 + 0.066 * v + 0.034 * clamp(b[i], -4, 2))
  const height = fine.map((v, i) => 0.5 + 0.11 * v + 0.05 * clamp(b[i], -4, 2))
  const shine = a.map((v, i) => 0.5 + 0.07 * v + 0.05 * clamp(b[i], -4, 2))
  return { w: W, h: H, planes: [tone, height, shine] }
}
// The cloth of every costume (src/players/fabric.js): eight squares of 512
// in one tall picture, in the order of `kinds` in src/players/surface.js,
// with a figured damask and two sheets of folds in the places of metal,
// skin and an eighth. Red and green are slopes about one half and blue is
// the tone, or for the folds the height.
function cloth() {
  const n = 512, sheets = []
  const spread = (p) => Math.sqrt(mean(p.map((v) => v * v)))
  const level = (p, r) => {
    const b = blur(p, n, n, r), v = p.map((a, i) => a / Math.max(1e-3, b[i]) - 1), s = spread(v)
    return v.map((a) => clamp(a / s, -3.5, 3.5))
  }
  const lit = (name) => {
    const { planes } = photo(name, 'diff', n, n)
    return planes[0].map((_, i) => luma(...planes.map((p) => p[i])))
  }
  const woven = (name) => {
    const s = slopes(name, n, n), k = spread(Float32Array.from([...s.nx, ...s.ny]))
    return { nx: s.nx.map((v) => v / k), ny: s.ny.map((v) => v / k) }
  }
  // Slopes at 0.17 and tone at 0.13 of the range for one standard deviation.
  const put = (s, tone) => sheets.push([s.nx.map((v) => 0.5 + 0.17 * v), s.ny.map((v) => 0.5 + 0.17 * v), tone.map((v) => 0.5 + 0.13 * v)])
  // Broadcloth: the short nap of fulled wool, brushed into cloudy patches.
  const nap = level(lit('Fabric034'), 60), wool = level(lit('caban'), 40)
  put(woven('caban'), wool.map((v, i) => 0.75 * v + 0.65 * nap[i]))
  put(woven('velour_velvet'), level(lit('velour_velvet'), 90))
  put(woven('rough_linen'), level(lit('rough_linen'), 60))
  // Hide: the pores of one and the creases of another.
  const hide = woven('brown_leather'), crease = woven('fabric_leather_02')
  put({ nx: hide.nx.map((v, i) => 0.8 * v + 0.45 * crease.nx[i]), ny: hide.ny.map((v, i) => 0.8 * v + 0.45 * crease.ny[i]) }, level(lit('brown_leather'), 70))
  // Damask: the figure is 1 and the ground 0, and its pile stands above the
  // ground at the edges.
  const flower = plane(n, n), fine = 4
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let sum = 0
    for (let k = 0; k < fine * fine; k++)
      sum += pomegranate((x + ((k % fine) + 0.5) / fine) / n, 1 - (y + (Math.floor(k / fine) + 0.5) / fine) / n)
    flower[y * n + x] = sum / fine / fine
  }
  const soft = blur(flower, n, n, 1)
  const step = (i, j) => soft[((j + n) % n) * n + ((i + n) % n)]
  const edge = [plane(n, n), plane(n, n)]
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    edge[0][y * n + x] = 0.5 - 0.6 * (step(x + 1, y) - step(x - 1, y))
    edge[1][y * n + x] = 0.5 - 0.6 * (step(x, y - 1) - step(x, y + 1))
  }
  sheets.push([...edge, flower])
  // Folds are rounded on top and narrow at the bottom, run together and part
  // again. `wide` and `tall` are how many cross the square each way.
  const folds = (list, bend, seed) => {
    const h = plane(n, n)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n
      const wu = u + bend[0] * waves(u, v, 2, 2, seed + 9), wv = v + bend[1] * waves(u, v, 2, 2, seed + 17)
      let sum = 0
      list.forEach(([wide, tall, k, soft], i) => (sum += k * Math.sqrt(waves(wu, wv, wide, tall, seed + i) ** 2 + soft * soft)))
      h[y * n + x] = sum
    }
    const lo = percentile(h, 0.01), hi = percentile(h, 0.995)
    const t = h.map((v) => clamp((v - lo) / (hi - lo), -0.1, 1.1))
    // One whole range of height across a 24th of the sheet is a full slope.
    const at = (x, y) => t[((y + n) % n) * n + ((x + n) % n)]
    const nx = plane(n, n), ny = plane(n, n)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      nx[y * n + x] = 0.5 - (0.5 * (at(x + 1, y) - at(x - 1, y)) * n) / 2 / 24
      // Rows run down the picture and height is counted up it.
      ny[y * n + x] = 0.5 - (0.5 * (at(x, y - 1) - at(x, y + 1)) * n) / 2 / 24
    }
    sheets.push([nx, ny, t])
  }
  folds([[6, 1, 1, 0.05], [11, 2, 0.42, 0.04], [19, 3, 0.13, 0.03]], [0.05, 0.02], 3)
  put(woven('knitted_fleece'), level(lit('knitted_fleece'), 40))
  folds([[2, 7, 1, 0.05], [4, 12, 0.5, 0.04], [7, 21, 0.16, 0.03]], [0.03, 0.05], 31)
  const planes = [0, 1, 2].map((c) => {
    const p = plane(n, n * sheets.length)
    sheets.forEach((s, i) => p.set(s[c], i * n * n))
    return p
  })
  return { w: n, h: n * sheets.length, planes }
}
// The commonest figure on the velvets and damasks that came from Italy and
// Spain: a pomegranate in a crown of petals, set in a net of pointed ovals,
// each row dropped by half. Drawn here from the general type, not from one
// surviving piece. The picture is one repeat, 2 wide by 3 tall.
function pomegranate(u, v) {
  const oval = (x, y, cx, cy, rx, ry, turn) => {
    const c = Math.cos(turn), s = Math.sin(turn), a = x - cx, b = y - cy
    return ((a * c + b * s) / rx) ** 2 + ((b * c - a * s) / ry) ** 2 < 1
  }
  for (const drop of [0, 0.5]) {
    // Metres are the same both ways here, with the repeat 1 wide and 1.5 tall.
    const x = Math.abs(((((u + drop) % 1) + 1) % 1) - 0.5), t = ((((v + drop) % 1) + 1) % 1) - 0.5, y = 1.5 * t
    // The net, a double stem with a leaf at each crossing.
    const side = 0.25 + 0.215 * Math.cos(2 * Math.PI * t), lean = Math.hypot(1, (0.215 * 2 * Math.PI * Math.sin(2 * Math.PI * t)) / 1.5)
    const off = Math.abs(x - side) / lean
    if (off < 0.026 && !(off < 0.008)) return 1
    // Petals round the fruit, longer toward the top.
    const px = x, py = y + 0.02, r = Math.hypot(px, py), turn = Math.atan2(px, py)
    const lobe = Math.abs(((turn / (Math.PI / 7) + 0.5) % 1) - 0.5) * 2
    const reach = (0.235 + 0.075 * Math.cos(turn)) * (1 - 0.32 * lobe ** 2.2)
    if (turn < 2.35 && r > 0.142 && r < reach && lobe < 0.86 - 0.12 * (r / reach)) return !(lobe < 0.13 && r > 0.165 && r < reach * 0.84) ? 1 : 0
    // The fruit, with its seeds showing.
    if (oval(px, py, 0, 0, 0.112, 0.124, 0)) {
      const a = px * 21, b = py * 21, seed = Math.hypot(((a + b + 100) % 1) - 0.5, ((a - b + 100) % 1) - 0.5)
      return oval(px, py, 0, 0, 0.09, 0.1, 0) && seed < 0.3 ? 0 : 1
    }
    // Its stalk, two curling leaves, and a sprig in the point above.
    if (x < 0.013 && y < -0.13 && y > -0.52) return 1
    if (oval(x, y, 0.092, -0.31, 0.03, 0.105, -0.85) && !oval(x, y, 0.092, -0.31, 0.007, 0.075, -0.85)) return 1
    if (oval(x, y, 0.048, -0.44, 0.02, 0.066, -0.6)) return 1
    if (oval(x, y, 0, 0.42, 0.024, 0.07, 0) || oval(x, y, 0.045, 0.375, 0.016, 0.052, -0.75)) return 1
  }
  return 0
}
// Smooth noise from slopes at the corners of a grid that wraps round.
function waves(u, v, wide, tall, seed) {
  const x = (((u % 1) + 1) % 1) * wide, y = (((v % 1) + 1) % 1) * tall
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j
  const s = a * a * a * (a * (a * 6 - 15) + 10), t = b * b * b * (b * (b * 6 - 15) + 10)
  const pull = (di, dj) => {
    const k = Math.sin(((i + di) % wide) * 127.1 + ((j + dj) % tall) * 311.7 + seed * 74.7) * 43758.5453
    const turn = 2 * Math.PI * (k - Math.floor(k))
    return Math.cos(turn) * (a - di) + Math.sin(turn) * (b - dj)
  }
  return (pull(0, 0) * (1 - s) + pull(1, 0) * s) * (1 - t) + (pull(0, 1) * (1 - s) + pull(1, 1) * s) * t
}
// Plain clay peg tiles. Sixteen whole courses are cut from below the ridge
// of an old roof, starting and ending in the shadow under a course.
function tiles() {
  const n = 1024, W = 2048, name = 'red_slate_roof_tiles_01', s = { w: W, h: W }
  const ao = photo(name, 'ao', W, W, true).planes[0], lean = slopes(name, W, W)
  const row = (y) => mean(ao.subarray(y * W, (y + 1) * W))
  const shadow = (near) => {
    let best = near
    for (let y = near - 24; y <= near + 24; y++) if (row(y) < row(best)) best = y
    return best
  }
  const top = shadow(437), tall = shadow(1800) - top, soft = 14
  const cut = (p) => {
    const out = plane(n, n)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = top + (y / n) * tall, k = smooth(v - top, 0, soft)
      // Four taps, for the picture is made smaller.
      const at = (dy) => 0.25 * (tap(s, p, 2 * x, v + dy) + tap(s, p, 2 * x + 1, v + dy) + tap(s, p, 2 * x, v + dy + 0.7) + tap(s, p, 2 * x + 1, v + dy + 0.7))
      out[y * n + x] = k * at(0) + (1 - k) * at(tall)
    }
    return out
  }
  const colour = { w: n, h: n, planes: photo(name, 'diff', W, W).planes.map(cut) }
  const low = percentile(ao, 0.01), high = percentile(ao, 0.5)
  return {
    // The green of the moss is mostly taken out: the game grows its own.
    colour: match(colour, aims.tiles, { even: 0.75, radius: 70, vivid: 0.4, contrast: 1.15 }),
    relief: { w: n, h: n, nx: cut(lean.nx), ny: cut(lean.ny), depth: cut(ao).map((v) => smooth(v, low, high)) },
  }
}
const plain = (name, key, levels, options, strength = 1) => () => {
  const n = 1024
  return {
    colour: match(photo(name, 'diff', n, n), aims[key], options),
    relief: { w: n, h: n, ...slopes(name, n, n, strength), depth: depths(name, n, n, ...levels) },
  }
}
const makers = {
  wood,
  oak,
  cloth,
  plaster,
  stone: plain('large_sandstone_blocks_01', 'stone', [0.02, 0.6, 0.7], { even: 0.75, vivid: 0.75, contrast: 0.85 }),
  brick: plain('medieval_red_brick', 'brick', [0.12, 0.55, 0.6], { even: 0.6, vivid: 1.15 }),
  tiles,
  cobble: plain('cobblestone_floor_04', 'cobble', [0.1, 0.48, 0.35], { even: 0.8, vivid: 0.62 }),
  earth: plain('dirt_floor', 'earth', [0.02, 0.85, 0.7], { even: 0.8, vivid: 0.7, contrast: 1.1 }),
}
for (const [name, make] of Object.entries(makers)) {
  if (only.length && !only.includes(name)) continue
  if (name === 'oak' || name === 'cloth') {
    const file = path.join(out, `photo-${name}.webp`), it = make()
    saveMeasures(file, it)
    console.log(name, Math.round(statSync(file).size / 1024) + ' KB', it.planes.map((p) => mean(p).toFixed(3)).join(' '))
    continue
  }
  const { colour, relief } = make()
  const files = [`photo-${name}.webp`, `photo-${name}-relief.webp`].map((f) => path.join(out, f))
  saveColour(files[0], colour)
  saveRelief(files[1], relief)
  console.log(name, files.map((f) => Math.round(statSync(f).size / 1024) + ' KB').join(' + '), '· mean depth', mean(relief.depth).toFixed(3))
}
