// The hair of the head: some hundreds of narrow ribbons, each rooted in the
// scalp, combed over the skull the way its cut asks and let fall from there.
// Later ribbons lie over earlier ones, so the hair builds up in layers.
import { Color } from 'three'
import { random } from './random.js'
import { bearingOf, boneAt, scalpAt, section } from './skull.js'
import { evenly, strands, unit } from './strands.js'

const { sin, cos, exp, tanh, hypot, abs, min, max, round, floor, PI } = Math
const tau = 2 * PI
const mix = (a, b, t) => a + (b - a) * t
const ss = (x) => {
  const t = max(0, min(1, x))
  return t * t * (3 - 2 * t)
}
const bell = (t) => exp(-t * t)

// How each cut lies. `count` ribbons of half width `wide` stand off the head
// by `lift` and more with length (`pile`). `rise` is how high the hair over
// the brow stands before it turns back. `side` and `back` are the heights at
// which it is cut, beside the face and at the nape.
const cuts = {
  // Brushed back from the brow and over the tops of the ears.
  wave: { comb: 'back', count: 300, wide: 0.0135, lift: 0.009, pile: 0.05, rise: 0.02, sway: 0.007, turns: 2.1, side: 0.078, back: 0.0, longest: 0.52 },
  curl: { comb: 'back', count: 270, wide: 0.0105, lift: 0.011, pile: 0.055, rise: 0.024, sway: 0.004, turns: 2, side: 0.085, back: 0.022, longest: 0.44, ring: 0.0115, wind: 46 },
  // Cropped round, with the hair combed forward from the crown to a fringe.
  straight: { comb: 'down', brow: 0.222, count: 300, wide: 0.0135, lift: 0.01, pile: 0.045, rise: 0, sway: 0.004, turns: 1.3, side: 0.09, back: 0.012, longest: 0.5 },
  coil: { comb: 'down', brow: 0.244, count: 520, wide: 0.0078, lift: 0.008, pile: 0.14, rise: 0, sway: 0, turns: 0, side: 0.1, back: 0.03, longest: 0.075, ring: 0.0092, wind: 135, stand: 0.55 },
  // A bald crown with a horseshoe of hair about it.
  recede: { comb: 'back', count: 420, wide: 0.0125, lift: 0.006, pile: 0.04, rise: 0, sway: 0.005, turns: 1.6, side: 0.085, back: 0.0, longest: 0.34 },
  // A woman's hair, drawn off the brow over a roll and wound at the back.
  knot: { comb: 'up', count: 250, wide: 0.0128, lift: 0.006, pile: 0.014, rise: 0.021, sway: 0.003, turns: 1.2, longest: 0.5, goal: [0, 0.232, -0.196] },
  // Parted in the middle and drawn behind the ears into two plaits.
  braid: { comb: 'part', count: 210, wide: 0.0125, lift: 0.006, pile: 0.02, rise: 0.004, sway: 0.002, turns: 1, longest: 0.46, goal: [0.128, 0.156, -0.12] },
  // What shows beneath a coif or hood.
  veiled: { comb: 'part', count: 120, wide: 0.0115, lift: 0.005, pile: 0.02, rise: 0.008, sway: 0.003, turns: 1.2, longest: 0.2, goal: [0.12, 0.23, -0.12] },
}
function cutOf({ hairStyle, woman }, { veil }) {
  if (veil) return cuts.veiled
  if (hairStyle === 'braid') return cuts.braid
  if (woman && hairStyle !== 'coil') return cuts.knot
  return cuts[hairStyle] || cuts.wave
}

// Where hair starts to grow: its height on the head at each angle round from
// the face. It runs back at the temples, down before the ear, over it and
// away to the nape. The skin is shaded by the same line (portrait.js).
export function hairline(traits, kit) {
  const { will, woman, hairStyle } = traits
  const shift = 0.009 * (traits.hairline || 0) + 0.02 * (traits.youth || 0) * (woman ? 0.2 : 0)
  const brow = (will ? 0.291 : woman ? 0.266 : hairStyle === 'straight' ? 0.268 : 0.262) + shift
  const back = will ? 0.017 : woman ? 0.002 : 0.004 + 0.012 * (traits.weather || 0)
  const whisker = woman ? 0.135 : 0.088
  const line = [
    [0, brow], [0.3, brow + 0.002], [0.62, brow + back], [0.86, brow - 0.022], [1.03, 0.212], [1.11, 0.152],
    [1.2, whisker], [1.3, whisker + 0.02], [1.42, 0.154], [1.72, 0.152], [1.9, 0.082], [2.3, 0.018], [PI, -0.004],
  ]
  const bald = hairStyle === 'recede' && !kit.veil
  const up = (a) => section(line, abs(Math.atan2(sin(a), cos(a))), 1)
  // Nothing grows above this on a bald head.
  const top = bald ? (a) => mix(0.2, 0.296, ss((abs(Math.atan2(sin(a), cos(a))) - 0.95) / 0.8)) : () => 1
  // How thickly it grows at a point of the skin, from 0 to 1.
  const cover = (x, y, z) => {
    const a = Math.atan2(x, z + 0.006)
    return ss((y - up(a) + 0.012) / 0.03) * ss((top(a) - y + 0.006) / 0.03)
  }
  return { up, top, cover, bald }
}

// The way the comb runs at a point of the head. It need not lie along the
// skin: the march below lays it down.
function combing(cut, part, roll) {
  const lead = roll() < 0.5 ? -1 : 1
  return {
    back([x, y, z]) {
      const front = ss((z - 0.02) / 0.1), high = ss((y - 0.235) / 0.05)
      const fall = 0.95 * ss((abs(x) - 0.06) / 0.09) * (1 - 0.92 * front * high) + 1.2 * ss((-0.03 - z) / 0.13)
      return [0.5 * tanh((x - part) / 0.055) * (0.3 + 0.7 * front), -fall, -1]
    },
    down([x, y, z]) {
      const fx = x, fz = z + 0.045
      const l = hypot(fx, fz) + 0.02
      return [fx / l + 0.4 * lead * ss((z - 0.02) / 0.1), -0.75, fz / l]
    },
    up([x, y, z]) {
      const [gx, gy, gz] = cut.goal
      return [(gx - x) * (z > 0 ? 0.35 : 1), gy - y + (z > 0 ? 0.03 : 0), gz - z]
    },
    part([x, y, z]) {
      const s = x < 0 ? -1 : 1
      const [gx, gy, gz] = cut.goal
      return [s * gx - x + 0.05 * s * ss((z - 0.02) / 0.1), gy - y, gz - z]
    },
  }[cut.comb]
}

// The ear stands in the way of hair combed over it.
function overEar([x, y, z], stand) {
  if (abs(x) < 0.09) return 0
  return (0.026 + 0.014 * stand) * ss(1.75 - hypot((y - 0.094) / 0.052, (z - 0.007) / 0.04))
}

export function tresses({ b, traits, kit, fine, lock }) {
  const { id, will, grey, woman } = traits
  const { bare, veil } = kit
  const cut = { ...cutOf(traits, kit) }
  const line = hairline(traits, kit)
  const roll = random(id ^ 0x3b9aca07)
  const length = traits.locks || 0
  if (will) Object.assign(cut, { count: 350, side: 0.058, back: -0.03, rise: 0.02, pile: 0.036, longest: 0.56, sway: 0.0085 })
  else if (cut.side) {
    cut.side -= 0.017 * length
    cut.back -= 0.022 * length
  }
  const { ribbon, sheet } = strands(b)
  const base = new Color(traits.hair), ash = new Color(0xb7a998)
  const part = cut.comb === 'back' ? (will ? 0.045 : 0.05 * (2 * roll() - 1)) : 0
  const comb = combing(cut, part, roll)
  const loose = []
  const swing = 6 * roll()
  const density = fine ? 1 : 0.62

  // Under a hat or a coif only what comes out below the band is wanted.
  // A coif sits farther back and shows the hair drawn away from the brow.
  const hidden = ([, y, z]) => !bare && y > 0.2 + 0.29 * (z + 0.023) && !(veil && z > 0.05 && y < 0.33)

  // Comb one lock from its root: over the skull, then free.
  function march(a, t, lift, longest) {
    const path = [], root = scalpAt(a, t)
    const front = ss((root[2] - 0.03) / 0.09) * ss((root[1] - 0.2) / 0.06)
    const uneven = roll() - 0.5
    // Where the scissors went: across the brow, by the ears and at the nape.
    const end = (x, z) => {
      if (cut.side === undefined) return -1
      const round = abs(Math.atan2(x, z + 0.006))
      const low = mix(cut.side, cut.back, ss((round - 1.6) / 0.7))
      return (cut.brow ? mix(cut.brow, low, ss((round - 0.72) / 0.42)) : low) + (cut.brow && round < 1 ? 0.018 : 0.03) * uneven
    }
    const phase = swing + 2.6 * a + 0.9 * (roll() - 0.5), step = 0.017
    let p = scalpAt(a, t, -0.002), dir = null
    for (let s = 0; s < longest; s += step) {
      const [pa, pt, r] = bearingOf(p)
      const n = [sin(pt) * sin(pa), cos(pt), sin(pt) * cos(pa)]
      path.push([p[0], p[1], p[2], n, s])
      if (s > 0.05 && p[1] < end(p[0], p[2])) break
      if (cut.goal && hypot(abs(p[0]) - cut.goal[0], p[1] - cut.goal[1], p[2] - cut.goal[2]) < 0.055) break
      // Hair leaves the head below its widest part and falls.
      const free = cut.goal ? 0 : ss((pt - 1.72) / 0.42)
      const c = comb(p)
      const lean = (c[0] * n[0] + c[1] * n[1] + c[2] * n[2]) * (1 - free)
      let d = unit([c[0] - lean * n[0], c[1] - lean * n[1], c[2] - lean * n[2]])
      if (free) d = unit([mix(d[0], -0.16 * p[0] / 0.18, free), mix(d[1], -1, free), mix(d[2], -0.22 * n[2], free)])
      const turn = cut.sway * tau * cut.turns * cos(phase + tau * cut.turns * s / 0.4)
      const across = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]]
      d = unit(d.map((v, k) => v + across[k] * turn * 2.4 + (cut.stand || 0) * n[k]))
      if (dir) d = unit(d.map((v, k) => mix(dir[k], v, 0.55)))
      dir = d
      const q = p.map((v, k) => v + d[k] * step)
      const [qa, qt, qr] = bearingOf(q)
      const over = 0.0045 * ss((s + step) / 0.03) + lift * ss((s + step) / 0.06) + cut.pile * s + cut.rise * front * ss((s + step) / 0.075) * (1 - ss((s - 0.09) / 0.2)) +
        overEar(q, traits.earOut ?? 0.5)
      const bone = boneAt(qa, qt) + over
      const to = mix(cut.stand ? max(qr, bone) : bone, max(qr, bone * 0.985), free)
      p = [to * sin(qt) * sin(qa), 0.171 + to * cos(qt), to * sin(qt) * cos(qa) - 0.006]
    }
    return path
  }
  // Wind a lock into rings, tighter toward its end.
  function curl(path, rows) {
    const phase = tau * roll(), hand = roll() < 0.5 ? -1 : 1
    return path.map(([x, y, z, n, s], j) => {
      const next = path[min(rows, j + 1)], last = path[max(0, j - 1)]
      const t = unit([next[0] - last[0], next[1] - last[1], next[2] - last[2]])
      const side = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]
      const wide = cut.ring * ss(s / 0.05), turn = phase + hand * cut.wind * s
      const [u, w] = [wide * cos(turn), wide * (0.6 + 0.6 * sin(turn))]
      return [x + side[0] * u + n[0] * w, y + side[1] * u + n[1] * w, z + side[2] * u + n[2] * w, n, s]
    })
  }
  function settle(path, rows) {
    // The outward directions and the lengths travel with the places.
    const flat = evenly(path.map(([x, y, z, n, s]) => [x, y, z, ...n, s]), rows, cut.ring ? 1 : 1.25)
    return flat.map((p) => [p[0], p[1], p[2], [p[3], p[4], p[5]], p[6]])
  }
  function lay(a, t, { lift, wide, shade, longest = cut.longest, freedom = 1, share = 1, start = 0.07, close = false, twist = 0.35, columns = 2 }) {
    let path = march(a, t, lift, longest)
    let from = 0
    while (from < path.length && hidden(path[from])) from++
    from = max(0, from - 1)
    if (path.length - from < 3) return
    path = path.slice(from)
    const reach = path.at(-1)[4] - path[0][4]
    const rows = max(3, min(cut.ring ? 13 : 12, round(reach / (cut.stand ? (fine ? 0.0095 : 0.0125) : cut.ring ? 0.022 : fine ? 0.028 : 0.042))))
    path = settle(path, rows)
    if (cut.ring) path = curl(path, rows)
    const color = base.clone().multiplyScalar(shade * (0.84 + 0.32 * roll()))
    // Grey comes in a lock at a time, and at the temples first.
    if (roll() < (abs(sin(a)) > 0.75 ? 1.3 * grey : 0.5 * grey)) color.lerp(ash, 0.3 + 0.3 * grey)
    const w = wide * (0.7 + 0.6 * roll())
    const placed = ribbon(path, path.map((p) => p[3]), {
      wide: (v) => w * (0.6 + 0.4 * ss(v / 0.25)) * (1 - 0.7 * ss((v - 0.5) / 0.5)),
      most: w, color, share, close, columns, start: from ? 0.4 : start,
      light: (v) => 0.7 + 0.3 * ss((v + from) / 0.3),
      twist: twist * (2 * roll() - 1), lane: floor(4000 * roll()),
    })
    const phase = a * 1.7 + 0.6 * roll()
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      const weight = freedom * ss((v - 0.45) / 0.55) * (bare ? 1 : ss((0.23 - path[j][1]) / 0.11))
      if (weight) loose.push([placed.first + j * placed.size, weight, v, sin(phase), placed.size])
    }
  }

  // The short under-hair, close against the scalp. Its hairs come out of the
  // skin along the line where the hair begins.
  function under() {
    const columns = fine ? 56 : 30, rows = fine ? 8 : 5
    const open = line.bald ? 0.95 : 0
    const at = (a, y) => {
      let lo = 0.05, hi = 2.7
      for (let k = 0; k < 12; k++) {
        const t = (lo + hi) / 2
        if (scalpAt(a, t)[1] > y) lo = t
        else hi = t
      }
      return lo
    }
    const color = base.clone().lerp(ash, 0.4 * grey).multiplyScalar(0.62)
    const full = cut.stand ? 0.006 : cut.comb === 'down' || cut.goal || line.bald ? 0 : 0.35 * cut.rise + 0.16 * cut.pile
    const edges = Array.from({ length: columns + 1 }, (_, i) => {
      const a = open + ((tau - 2 * open) * i) / columns
      const low = at(a, line.up(a) - 0.006 - 0.004 * sin(31 * i))
      return [a, low, line.bald ? at(a, line.top(a)) : 0.02]
    })
    const corner = (i, r) => {
      const [a, low, high] = edges[i]
      // Bald above: the hair is rooted along the upper edge and lies down.
      const t = line.bald ? mix(high, low, r) : mix(low, high, r)
      // It fills out with the hair above it, so that no light shows through.
      const lift = -0.0016 + 0.0085 * ss(r / 0.22) + full * ss((r - 0.12) / 0.4) - 0.05 * bell((abs(sin(a)) - 1) / 0.12) * ss((t - 1.55) / 0.2) * (cos(a) > -0.3 ? 1 : 0)
      const n = [sin(t) * sin(a), cos(t), sin(t) * cos(a)]
      const away = line.bald ? -1 : 1
      return { p: scalpAt(a, t, lift), n, t: [-cos(t) * sin(a) * away, sin(t) * away, -cos(t) * cos(a) * away], color }
    }
    const brim = 0.24, near = fine ? 3 : 2, far = rows - near
    sheet(columns, near, (i, j) => ({
      ...corner(i, (brim * j) / near), light: mix(1, 0.62, j / near), lane: (i / columns) * 820, v: (0.45 * j) / near,
    }), { share: 0.98 })
    // Farther in only its shade shows between the locks: no single hairs,
    // which would lie across the way that the locks are combed.
    sheet(columns, far, (i, j) => ({ ...corner(i, mix(brim, 1, (j / far) ** 1.2)), light: 0.62, lane: 0.5, v: 0.45 }), { share: 0 })
  }

  under()
  // Roots spread evenly over the scalp, from the nape up and the crown last,
  // so that what grows higher lies on top.
  const roots = []
  const total = round(cut.count * density * 1.9)
  for (let i = 0; i < total; i++) {
    const t = Math.acos(1 - (1.75 * (i + 0.5)) / total), a = (i * 2.39996 + 0.35 * roll()) % tau
    const [x, y, z] = scalpAt(a, t)
    if (y < line.up(a) + 0.004 || y > line.top(a)) continue
    if (veil && (z < 0.02 || y > line.up(a) + 0.075)) continue
    if (cut.comb === 'part' && abs(x) < 0.004) continue
    roots.push([a, t, y])
  }
  // Hair stands thickest to the eye where it leaves the skin: along the
  // brow, about a bald crown and on either side of a parting.
  const root = (a, y) => {
    let t = 0.02
    while (t < 2 && scalpAt(a, t)[1] > y) t += 0.015
    roots.push([a, t, y])
  }
  if (line.bald) {
    const row = fine ? 56 : 30
    for (let i = 0; i < row; i++) {
      const a = PI + mix(-2.15, 2.15, (i + roll()) / row)
      root(a, line.top(a) - 0.002 - 0.03 * roll() ** 2)
    }
    const few = fine ? 36 : 18
    for (let i = 0; i < few; i++) root((i % 2 ? 1 : -1) * mix(0.95, 1.12, roll() ** 2), mix(0.17, 0.215, i / few))
  } else if (!cut.stand) {
    const row = round((veil ? 46 : 64) * (fine ? 1 : 0.6))
    for (let i = 0; i < row; i++) {
      const a = mix(-1.12, 1.12, (i + roll()) / row)
      root(a, line.up(a) + 0.002 + 0.016 * roll())
    }
    if (cut.comb === 'part' && !veil)
      for (let i = 0; i < 44; i++) {
        const t = mix(0.02, 0.78, (i >> 1) / 21), a = (i % 2 ? 1 : -1) * min(1.4, 0.006 / sin(t))
        roots.push([a, t, 0.4])
        if (t < 0.5) roots.push([PI - a, t, 0.4])
      }
  }
  roots.sort((p, q) => p[2] - q[2])
  const layers = 3
  for (let k = 0; k < layers; k++)
    for (let i = k; i < roots.length; i += layers) {
      const [a, t] = roots[i]
      const top = k / (layers - 1)
      // Before the ear it is short and thin.
      if (abs(sin(a)) > 0.85 && cos(a) > 0.1 && roots[i][2] < 0.165) {
        if (k !== 1 && !cut.goal)
          lay(a, t, { lift: 0.003 + 0.003 * roll(), wide: 0.006, shade: 0.85, share: 0.55, start: 0, longest: 0.06, freedom: 0, columns: 1, close: k === 2 })
        continue
      }
      lay(a, t, {
        // Hair that is drawn tight to a knot or a plait lies smoother.
        lift: cut.lift * (cut.goal ? 0.7 + 0.4 * k + 0.2 * roll() : 0.45 + 0.75 * k + 0.5 * roll()),
        wide: cut.wide * (fine ? 1.35 - 0.42 * k : 1.7 - 0.45 * k),
        shade: 0.78 + 0.13 * k,
        share: 1 - 0.12 * k,
        freedom: 0.4 + 0.5 * top,
        columns: k || !fine ? 1 : 2,
        close: k === 2 || (k === 1 && i % 2 === 0),
      })
    }
  // Fine new growth softens the line of the brow and temples.
  if (fine) {
    const fringe = veil ? 34 : line.bald ? 18 : 54
    for (let i = 0; i < fringe; i++) {
      const f = (i + roll()) / fringe
      const a = line.bald ? (f < 0.5 ? -1 : 1) * mix(0.95, 1.3, (2 * f) % 1) : mix(-1, 1, f) * (cut.goal ? 1.04 : 1.24)
      let t = 0.6
      const y = line.up(a) - 0.004 + 0.009 * roll()
      while (t < 2.2 && scalpAt(a, t)[1] > y) t += 0.012
      lay(a, t, {
        lift: 0.003 + 0.004 * roll(), wide: 0.0075, shade: 0.95, longest: 0.07 + 0.07 * roll(),
        share: 0.42, start: 0, freedom: 0.1, close: true,
      })
    }
    // And a few hairs that would not be combed.
    const strays = veil ? 6 : cut.goal ? 12 : 34
    for (let i = 0; i < strays; i++) {
      const [a, t] = roots[floor(roll() * roots.length)] || [2, 1.5]
      lay(a, t, {
        lift: cut.lift * (cut.goal ? 1.6 + roll() : 2 + 1.6 * roll()), wide: 0.0042, shade: 1.05, share: 0.3, freedom: 1.3, close: true, twist: 0.9, columns: 1,
      })
    }
  }
  if (bare && traits.hairStyle === 'braid') plaits(lock, kit)
  if (bare && cut.comb === 'up') knot(lock, roll)
  return loose
}

// Two plaits of three locks. Each passes over and under the other two, and
// the ends are drawn together above the collar.
export function plaits(lock, kit, pale = 1.05) {
  for (const d of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const points = []
      for (let k = 0; k <= 30; k++) {
        const v = k / 30,
          a = tau * (v * 2.7 + j / 3),
          taper = 1 - ss((v - 0.84) / 0.16),
          r = 0.019 * (1 - 0.49 * v) * taper
        points.push([
          d * (0.127 + 0.056 * ss(v * 2.4) + 0.011 * sin(PI * v) + r * cos(a)),
          0.157 - (kit.collar === 'ruff' ? 0.246 : 0.318) * v,
          -0.122 + 0.069 * ss(v) + 0.6 * r * sin(2 * a),
          0.0004 + (0.015 - 0.005 * v) * taper,
        ])
      }
      lock(points, 0.94, j, pale)
    }
}
// The hair wound on itself at the back of the head and pinned there.
function knot(lock, roll) {
  const turn = 6 * roll()
  for (let i = 0; i < 3; i++) {
    const points = []
    for (let k = 0; k <= 18; k++) {
      const v = k / 18, a = turn + (i * tau) / 3 + 5.6 * v
      const r = 0.05 - 0.034 * v
      const out = 0.012 + 0.03 * v
      points.push([
        r * cos(a), 0.226 + 0.92 * r * sin(a) + 0.35 * out, -0.196 - out + 0.25 * r * sin(a),
        0.004 + 0.017 * sin(PI * min(1, 0.12 + 0.9 * v)) ** 0.6,
      ])
    }
    lock(points, 0.8, 200 + i, 1, 0)
  }
}
