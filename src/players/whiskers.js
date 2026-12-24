// Beards and moustaches. Each is some scores of short ribbons of hair (see
// strands.js) that come out of the skin over the parts of the face where
// that cut grows, thinly at its edge and thickly within. They are part of the
// mesh of the hair and move with the jaw and the lips beneath them.
import { Color } from 'three'
import { random } from './random.js'
import { evenly, strands, unit } from './strands.js'

const { sin, abs, min, max, round, floor, exp } = Math
const mix = (a, b, t) => a + (b - a) * t
const sat = (t) => min(1, max(0, t))
const ss = (t) => sat(t) ** 2 * (3 - 2 * sat(t))
const bell = (t) => exp(-t * t)

// How a man's beard is cut, from his own seed: the same at every density of
// mesh, and the same for the skin beneath as for the hair on it.
export function trimming(traits) {
  const { beard, will, id } = traits
  const roll = random(id ^ 0x277a4f03)
  const sweep = roll(), thick = roll()
  return {
    beard,
    chin: ['short', 'full', 'pointed'].includes(beard),
    lip: ['short', 'full', 'pointed', 'moustache'].includes(beard),
    sweep: will ? 0.62 : sweep,
    thick: will ? 0.5 : thick,
    // A pointed beard and a moustache worn alone are dressed with wax and
    // comb, so that each has a clear outline.
    dressed: beard === 'pointed' || beard === 'moustache',
    // A few let a pointed beard join the moustache round the mouth.
    joined: beard !== 'pointed' || (!will && roll() < 0.3),
    broad: will ? 0.049 : 0.041 + 0.012 * thick,
    length: traits.beardLength || 0,
  }
}

// The outline of a pointed beard: a shield with round shoulders that draws in
// to a point below the chin. `q` runs from -1 to 1 across it and `h` from 0 at
// the top edge to 1 at the point.
const brow = (q) => -0.006 - 0.012 * q * q
const half = (cut, h) => cut.broad * (max(0, 1 - h) ** 1.06 * (0.94 + 0.6 * h) + 0.03 * h)
const point = (cut) => -0.101 - 0.012 * cut.length - (cut.sweep - 0.4) * 0.012

// How thickly the beard grows on the skin at x, y, where `side` is 0 at the
// front of the face and 1 at the ear.
export function growth(cut, { mouth, line }) {
  const corner = mouth + 0.007
  const about = (x, y) => {
    // Along the fold that runs from the moustache down to the chin.
    const t = sat((0.026 - y) / 0.052)
    return bell((x - mix(corner, 0.8 * cut.broad, t * t)) / 0.0065) * ss((0.032 - y) / 0.012) * ss((y + 0.036) / 0.012)
  }
  return (x, y, side) => {
    if (!cut.chin) return 0
    const u = abs(x), under = y - line(x) + 0.0165 + 0.004 * (1 - sat(u / mouth))
    const clear = ss(-under / 0.006)
    const patch = 0.85 * ss((0.013 - u) / 0.006) * clear
    if (cut.beard === 'pointed') {
      const q = min(1, u / (0.94 * cut.broad)), h = sat((brow(q) - y) / (brow(q) - point(cut)))
      const chin = ss((half(cut, h) - u) / 0.009) * ss((brow(q) - y) / 0.01)
      return max(chin, 0.8 * patch * ss((0.009 - u) / 0.005), cut.joined ? 0.62 * about(u, y) : 0)
    }
    const top = 0.004 + 0.092 * side ** 3 - 0.008 * sin(side * Math.PI)
    const cheek = ss((top - y) / 0.017) * ss((u - corner + 0.012) / 0.012)
    return max(cheek, ss((-0.02 - y) / 0.012), patch, about(u, y)) * (u < corner ? max(clear, about(u, y)) : 1)
  }
}

export function whiskers({ b, traits, kit, fine, face }) {
  const cut = trimming(traits)
  if (!cut.lip) return []
  const { mouth, line, skinAt, facing, spread } = face
  const { ribbon } = strands(b)
  const roll = random(traits.id ^ 0x51f15e5)
  const base = new Color(traits.whiskers ?? traits.hair).multiplyScalar(0.8)
  const ash = new Color(0xd8c7b7), grey = traits.grey || 0
  const made = []
  const long = cut.beard === 'full', pointed = cut.beard === 'pointed'
  const dense = fine ? 1 : 0.5
  const colour = (dark) => {
    const c = base.clone().multiplyScalar(dark * (0.8 + 0.42 * roll()))
    return roll() < grey ? c.lerp(ash, 0.16 + 0.24 * grey) : c
  }
  function lay(path, out, { half, share, start, rows, dark = 1, i, point = 0.8, light }) {
    const line = evenly(path, rows)
    const w = half * (0.75 + 0.5 * roll())
    const placed = ribbon(line, line.map(() => out), {
      wide: (v) => w * (0.7 + 0.3 * ss(v / 0.3)) * (1 - point * ss((v - 0.4) / 0.6)),
      most: w, color: colour(dark), share, start, lane: floor(4000 * roll()), columns: 1,
      light: light ?? ((v) => 0.66 + 0.4 * ss(v / 0.6)), twist: 0.5 * (2 * roll() - 1), close: i % 5 > 2,
    })
    made.push({ ...placed, root: path[0] })
  }

  // The chin and jaw.
  const grows = growth(cut, face)
  const width = pointed ? 0.52 : 1.62
  const low = -0.079, high = pointed ? 0.03 : 0.102
  const tries = cut.chin && cut.joined ? round((pointed ? 420 : 1500) * dense) : 0
  for (let i = 0; i < tries; i++) {
    const a = width * (2 * ((i * 0.754877666 + 0.5) % 1) - 1), y = mix(low, high, (i * 0.569840291 + 0.5) % 1)
    const p = skinAt(a, y), side = abs(sin(a))
    const much = grows(p[0], y, side), lot = roll()
    if (much < 0.04 || lot > much * 0.92 + 0.08) continue
    // The comb has the rest of a pointed beard, below.
    if (pointed && (abs(p[0]) < mouth - 0.004 || y < -0.022)) continue
    const n = facing(a, y)
    const chin = ss((0.075 - abs(p[0])) / 0.05) * ss((-0.01 - y) / 0.04)
    const reach = (long ? 0.034 + 0.012 * cut.length + 0.036 * chin : pointed ? 0.017 : 0.019 + 0.008 * chin + 0.004 * cut.length) *
      (0.8 + 0.4 * roll()) * (0.55 + 0.45 * much)
    // It grows down the cheek and a little forward, then leaves the skin.
    const down = [-0.22 * Math.sign(p[0]) * side, -1, 0.3 * side + 0.16]
    const lean = 0.86 * (down[0] * n[0] + down[1] * n[1] + down[2] * n[2])
    const d = unit(down.map((v, k) => v - lean * n[k]))
    const lift = (long ? 0.013 : 0.006) * (0.5 + roll())
    // The facets of a coarse chin lie a little inside its true curve, so its
    // hairs start deeper.
    const root = p.map((v, k) => v - (fine ? 0.0012 : 0.003) * n[k])
    const path = Array.from({ length: 6 }, (_, j) => {
      const s = j / 5
      return root.map((v, k) => v + d[k] * reach * s + n[k] * lift * ss(1.5 * s) * (1 - 0.3 * s) + (k === 1 ? -0.3 * reach * s * s : 0))
    })
    lay(path, n, {
      half: (fine ? 0.0047 : 0.0085) * (0.6 + 0.4 * much), share: mix(0.25, 0.95, ss(much * 1.2)), start: 0,
      rows: fine && long ? 5 : fine ? 4 : 3, i,
    })
  }

  if (pointed) goatee()
  if (cut.dressed) waxed()
  else lip()
  return made

  // A pointed beard, combed down and together. Every hair keeps its place
  // across the outline as that draws in, so all of them meet at the point.
  function goatee() {
    const end = point(cut), chin = -0.064, count = round((fine ? 330 : 120) * (0.85 + 0.3 * cut.thick))
    const over = (x, y) => {
      const on = max(y, chin), w = skinAt(Math.PI / 2, on)[0]
      const a = Math.asin(max(-0.95, min(0.95, x / w)))
      return [a, on, skinAt(a, on)]
    }
    for (let i = 0; i < count; i++) {
      // The last of them make the small tuft under the lower lip.
      const tuft = i > count * 0.93
      const q = tuft ? 0.16 * (2 * roll() - 1) : 2 * ((i * 0.754877666 + 0.5) % 1) - 1
      const top = tuft ? line(0) - 0.021 : brow(q), layer = roll()
      // They grow from the chin and none from the air below it.
      const from = tuft ? 0 : ((top - chin - 0.003) / (top - end)) * ((i * 0.569840291 + 0.5) % 1) ** 1.15
      const to = min(1, from + (tuft ? 0.3 : 0.4 + 0.3 * roll()))
      const stray = roll() < 0.05 ? 0.004 * (2 * roll() - 1) : 0
      let n0
      const path = Array.from({ length: 8 }, (_, j) => {
        const s = j / 7, h = mix(from, to, s), y = mix(top, end, h)
        const x = q * half(cut, h) * (tuft ? 0.75 : 1) + stray * s * s + 0.0012 * sin(9 * h + 5 * q) * s
        const [a, on, skin] = over(x, y), n = facing(a, on)
        n0 ??= n
        // Full in the middle of the chin and thin at the edges. Below the chin
        // the point stands a little forward.
        const deep = (0.004 + 0.0125 * ss(h / 0.45) * (1 - 0.75 * ss((h - 0.6) / 0.4))) * (1 - 0.8 * q * q)
        const lift = mix(fine ? -0.0016 : -0.003, deep * (0.35 + 0.65 * layer), ss(s / 0.3))
        const fall = max(0, chin - y)
        return [x + n[0] * lift, y + min(0, lift) * n[1], skin[2] + n[2] * lift + 0.2 * fall + 3 * fall * fall]
      })
      lay(path, unit([n0[0] + 0.45 * q, 0.1, n0[2] + 0.5]), {
        half: (fine ? 0.0034 : 0.0068) * (tuft ? 0.8 : 1), share: mix(0.72, 0.98, layer), start: 0, rows: fine ? 7 : 4, i,
        dark: 1.36 * (0.78 + 0.34 * layer) * (1 - 0.16 * q * q), point: 0.72, light: (v) => 0.8 + 0.3 * sin(Math.PI * min(1, 0.1 + 0.8 * v)),
      })
    }
  }

  // A moustache dressed with wax. It parts under the nose, lies full along the
  // lip, dips toward the corner of the mouth and turns up to a fine point.
  function waxed() {
    const alone = cut.beard === 'moustache', { sweep } = cut
    const long = mouth + (traits.will ? 0.027 : alone ? 0.012 + 0.022 * sweep : 0.006 + 0.018 * sweep)
    const curl = traits.will ? 0.037 : alone ? 0.026 + 0.018 * sweep + 0.01 * cut.length : 0.014 + 0.022 * sweep
    const full = (0.0078 + 0.0032 * cut.thick) * (alone ? 1.08 : 1)
    const thick = (u) => full * (0.5 + 0.5 * ss(u / 0.16)) * max(0, 1 - u) ** 1.05 * (1 + 0.5 * u)
    const middle = (u) => 0.0385 - 0.45 * spread.noseDrop + 0.0022 * sin(Math.PI * min(1, u / 0.5)) - 0.027 * u + curl * u ** 3.1
    const count = round((fine ? 104 : 36) * (0.85 + 0.3 * cut.thick))
    for (const d of [-1, 1])
      for (let i = 0; i < count; i++) {
        const t = 2 * ((i * 0.754877666 + 0.5) % 1) - 1, layer = roll()
        const from = 0.7 * ((i * 0.569840291 + 0.5) % 1) ** 1.1
        const to = min(1, from + 0.36 + 0.34 * roll()), stray = roll() < 0.05 ? 0.003 * (2 * roll() - 1) : 0
        const place = (u, s) => {
          const x = 0.0018 + long * u
          let y = middle(u) + t * thick(u) + stray * s * s
          // Clear of the red of the lip as far as the corner of the mouth.
          y = max(y, line(min(x, mouth)) + 0.0046 + 0.0012 * t - 0.03 * ss((x - mouth + 0.008) / 0.014))
          return [d * x, y]
        }
        const path = Array.from({ length: 9 }, (_, j) => {
          const s = j / 8, u = mix(from, to, s), [x, y] = place(u, s)
          const deep = (0.0022 + 0.0062 * Math.sqrt(max(0, 1 - t * t)) * (0.45 + 0.55 * layer)) * (1 - 0.6 * ss((u - 0.5) / 0.5))
          return [x, y, face.surface(x, y) + mix(-0.0016, deep, ss(s / 0.24)) + 0.4 * curl * u ** 5]
        })
        const [x, y] = place(from, 0)
        const at = Math.asin(max(-0.99, min(0.99, x / spread.wide))), n = facing(at, y)
        lay(path, unit([n[0], n[1] + 0.55 * t, n[2]]), {
          half: fine ? 0.0027 : 0.0056, share: mix(0.75, 0.98, layer), start: 0, rows: fine ? 7 : 4, i,
          dark: 1.34 * (0.76 + 0.24 * layer + 0.14 * t), point: 0.74, light: (v) => 0.82 + 0.28 * sin(Math.PI * min(1, 0.1 + 0.8 * v)),
        })
      }
  }

  // The lip. The hairs part under the nose and lie outward along it.
  function lip() {
    const count = round((fine ? 74 : 26) * (0.8 + 0.4 * cut.thick))
    const curl = -0.12, beyond = 0.004
    for (const d of [-1, 1])
      for (let i = 0; i < count; i++) {
        const u = (i + roll()) / count
        const x0 = 0.0025 + (mouth - 0.001) * u ** 0.92
        const bottom = line(x0) + 0.0125 * (1 - 0.35 * u), top = 0.0435 - 0.45 * spread.noseDrop - 0.011 * u ** 1.4
        const t = roll()
        const y0 = mix(bottom, max(top, bottom + 0.006), t)
        const reach = (0.017 + 0.014 * u + beyond * ss((u - 0.35) / 0.5)) * (0.8 + 0.4 * roll())
        let x = x0, y = y0, turn = mix(-1.02, -0.36, ss(u * 1.15)) - 0.12 * t + 0.16 * (roll() - 0.5)
        const path = []
        for (let j = 0; j <= 6; j++) {
          const s = j / 6
          // Keep to the upper lip until past the corner of the mouth.
          const floorY = line(min(x, mouth)) + 0.0042 - 0.02 * ss((x - mouth + 0.006) / 0.012)
          const [px, py, pz] = [d * x, max(y, floorY), 0]
          const lift = 0.0008 + (0.0042 + 0.0022 * cut.thick) * sin(Math.PI * min(1, 0.12 + 0.75 * s)) - (j ? 0 : 0.0018)
          path.push([px, py, face.surface(px, py) + lift + pz + 0.35 * max(0, curl) * reach * s ** 3])
          turn += (curl * 1.9 * ss((u - 0.3) / 0.5) + 0.32) / 6
          x += (reach / 6) * Math.cos(turn)
          y += (reach / 6) * sin(turn)
        }
        const at = Math.asin(max(-0.99, min(0.99, (d * x0) / spread.wide)))
        lay(path, facing(at, y0), {
          half: fine ? 0.0033 : 0.0068, share: mix(0.5, 0.95, sin(Math.PI * t)), start: 0, rows: fine ? 5 : 3, i, dark: 0.96, point: 0.88,
        })
      }
  }
}
