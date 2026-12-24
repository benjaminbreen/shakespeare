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
    sweep: will ? 0.4 : sweep,
    thick: will ? 0.5 : thick,
    // A pointed beard may be joined to the moustache round the mouth.
    joined: beard !== 'pointed' || will || roll() < 0.6,
    broad: will ? 0.052 : 0.041 + 0.012 * thick,
    length: traits.beardLength || 0,
  }
}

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
      const chin = ss((cut.broad * (1 - 0.3 * ss((-0.05 - y) / 0.03)) - u) / 0.013) * ss((-0.017 - y) / 0.013)
      return max(chin, patch, cut.joined ? 0.62 * about(u, y) : 0)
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
  function lay(path, out, { half, share, start, rows, dark = 1, i, point = 0.8 }) {
    const line = evenly(path, rows)
    const w = half * (0.75 + 0.5 * roll())
    const placed = ribbon(line, line.map(() => out), {
      wide: (v) => w * (0.7 + 0.3 * ss(v / 0.3)) * (1 - point * ss((v - 0.4) / 0.6)),
      most: w, color: colour(dark), share, start, lane: floor(4000 * roll()), columns: 1,
      light: (v) => 0.66 + 0.4 * ss(v / 0.6), twist: 0.5 * (2 * roll() - 1), close: i % 5 > 2,
    })
    made.push({ ...placed, root: path[0] })
  }

  // The chin and jaw.
  const grows = growth(cut, face)
  const width = pointed ? 0.52 : 1.62
  const low = -0.079, high = pointed ? 0.03 : 0.102
  const tries = cut.chin ? round((pointed ? 640 : 1500) * dense) : 0
  // The hairs of a pointed beard are brought together to one place.
  const tip = [0.003 * (2 * roll() - 1), -0.094 - 0.012 * cut.length - (traits.will ? 0.008 : 0.004 * cut.sweep)]
  for (let i = 0; i < tries; i++) {
    const a = width * (2 * ((i * 0.754877666 + 0.5) % 1) - 1), y = mix(low, high, (i * 0.569840291 + 0.5) % 1)
    const p = skinAt(a, y), side = abs(sin(a))
    const much = grows(p[0], y, side), lot = roll()
    if (much < 0.04 || lot > much * 0.92 + 0.08) continue
    const n = facing(a, y)
    const chin = ss((0.075 - abs(p[0])) / 0.05) * ss((-0.01 - y) / 0.04)
    const reach = (long ? 0.034 + 0.012 * cut.length + 0.036 * chin : pointed ? 0.03 : 0.019 + 0.008 * chin + 0.004 * cut.length) *
      (0.8 + 0.4 * roll()) * (0.55 + 0.45 * much)
    // It grows down the cheek and a little forward, then leaves the skin.
    const down = [-0.22 * Math.sign(p[0]) * side, -1, 0.3 * side + 0.16]
    const lean = 0.86 * (down[0] * n[0] + down[1] * n[1] + down[2] * n[2])
    const d = unit(down.map((v, k) => v - lean * n[k]))
    const lift = (long ? 0.013 : pointed ? 0.008 : 0.006) * (0.5 + roll())
    // The facets of a coarse chin lie a little inside its true curve, so its
    // hairs start deeper.
    const root = p.map((v, k) => v - (fine ? 0.0012 : 0.003) * n[k])
    let path
    if (pointed && y < -0.012 && abs(p[0]) < cut.broad) {
      const end = [
        tip[0] + p[0] * (0.16 + 0.22 * roll()),
        max(tip[1] + 0.55 * abs(p[0]) * roll() + 0.01 * roll(), y - 0.075),
        facing.front + 0.004 + 0.012 * roll() - 0.18 * abs(p[0]),
      ]
      path = Array.from({ length: 7 }, (_, j) => {
        const s = j / 6, bow = lift * 4 * s * (1 - s)
        return root.map((v, k) => mix(v + d[k] * 0.02 * s, end[k], s * s * (3 - 2 * s)) + n[k] * bow)
      })
    } else
      path = Array.from({ length: 6 }, (_, j) => {
        const s = j / 5
        return root.map((v, k) => v + d[k] * reach * s + n[k] * lift * ss(1.5 * s) * (1 - 0.3 * s) + (k === 1 ? -0.3 * reach * s * s : 0))
      })
    lay(path, n, {
      half: (fine ? 0.0047 : 0.0085) * (0.6 + 0.4 * much), share: mix(0.25, 0.95, ss(much * 1.2)), start: 0,
      rows: fine && (long || pointed) ? 5 : fine ? 4 : 3, i,
    })
  }

  // The lip. The hairs part under the nose and lie outward along it.
  const count = round((fine ? 74 : 26) * (0.8 + 0.4 * cut.thick))
  const plain = cut.beard === 'moustache'
  const curl = traits.will ? 0.08 : plain ? 0.35 + 0.5 * cut.sweep + 0.2 * cut.length : pointed ? 0.1 + 0.35 * cut.sweep : -0.12
  const beyond = plain ? 0.012 + 0.012 * cut.sweep : pointed ? 0.004 + 0.012 * cut.sweep : 0.004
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
  return made
}
