// What closed a street between its houses, and what lay behind them.
//
// A London street was a corridor. Where no house stood on the line there
// was a garden wall, a pale or, out in the suburbs, a quickset hedge, with
// a door or a cart gate in it. Behind the houses were yards and gardens:
// beds of pot-herbs, a privy at the bottom, the wood stack, washing, hens,
// bees, a well and fruit trees. This layer builds both, a square of 64 m at
// a time as Will comes near. See notes/yards.md.
//
// A layer of layers.js. Walls, pales, hedges and the small buildings are
// solid; an open gate is a way through.
import * as T from 'three'
import { Frame, stocks } from '../places/craft.js'
import { grove } from '../places/grove.js'
import { cole, dryLeaf } from '../places/produce.js'
import { rng } from '../world/random.js'
import { wind } from '../world/air.js'
import { margins } from './margins.js'
import { whole, inHeart } from './heart.js'
import { mark, fronted } from '../things/labels.js'
import { castAsOne } from '../world/chunks.js'

const { abs, atan2, ceil, cos, floor, hypot, max, min, round, sin, PI } = Math
const side = 64, near = 100, far = 132
const note = (kind, name, text) => ({ kind, name, also: '', note: text })
const notes = {
  wall: note('Wall', 'A garden wall', 'Brick walls with a tiled or brick coping shut the gardens and yards of the better houses from the street.'),
  pale: note('Fence', 'A pale', 'Cleft oak pales nailed to two rails. Stow often marks a suburb street as built “with gardens and pales”.'),
  privy: note('Yard', 'A house of office', 'The privy stood at the bottom of the yard over a vault. Gong farmers emptied the vaults by night and carted the soil out of the City.'),
  skeps: note('Yard', 'Bee skeps', 'Hives of coiled straw set on a bench under a pentice to keep off the rain. Honey sweetened food and drink, and wax made the best candles.'),
  wash: note('Yard', 'Washing', 'Linen was bucked in lye made from wood ash, beaten, rinsed and hung or laid out to dry and whiten.'),
  beds: note('Garden', 'A kitchen garden', 'Narrow beds that could be weeded from the paths: coleworts, leeks, onions, parsnips and pot-herbs. By October the beans are over and the pompions are ripe.'),
  wood: note('Yard', 'The wood stack', 'Billets and faggots for the winter, bought by the load at the wharves and stacked under cover in the yard.'),
  well: note('Yard', 'A well', 'Many houses had a well in the yard, shared with the neighbours. Its water served for washing; drinking water came from the conduits.'),
  coop: note('Yard', 'A hen coop', 'Hens were shut in at night against the foxes and kites, and against thieves.'),
  muck: note('Yard', 'A dunghill', 'Stable litter, ashes and kitchen waste, heaped until the raker’s cart or a gardener took it away.'),
}
// Tints over the brick swatch: weathered red, soot-darkened and limewashed.
const brick = [0xd9c3b2, 0xc9b3a2, 0xe2cebd, 0xb9a596, 0xd0b9a4]
const oak = [0xb3a892, 0xa3987f, 0xbdb098, 0x968b76]
const linen = [0xd8cfb8, 0xc9bfa6, 0xbfb59c, 0xd2c9b0, 0xcdbf9f]

// The trodden-ground stock, with the fourth part of a vertex's colour as how
// much of it shows. One for every square; never disposed, like the stocks.
let fading = null
function fadingTurf() {
  if (fading) return fading
  const base = stocks().ground
  fading = base.clone()
  fading.onBeforeCompile = base.onBeforeCompile
  fading.customProgramCacheKey = () => base.customProgramCacheKey() + '-fading'
  fading.transparent = true
  fading.depthWrite = false
  return fading
}

export function yards(context) {
  // The survey and the hand-built heart of the City as one plan (heart.js).
  const { id, bank, district, plan, height, spots, walled, solid, heart } = whole(context)
  const squares = new Map()
  // Where no wall or yard is made (margins.js).
  const reserved = margins({ bank, spots, heart })
  const inside = (x, z) => (bank ? false : !!walled?.(x, z))
  const lanes = plan.roads
    .filter((r) => r.points.length > 1)
    .map((r) => {
      let x = Infinity, X = -Infinity, z = Infinity, Z = -Infinity
      for (const [a, b] of r.points) {
        x = min(x, a)
        X = max(X, a)
        z = min(z, b)
        Z = max(Z, b)
      }
      return { r, x, X, z, Z }
    })
  const ground = (x, z) => height(x, z) + (bank ? 0.02 : 0.045)
  // The turf laid in each square, kept for the sward (sward.js): for every
  // grid square how green its four corners are, and the colour's number.
  const turfs = new Map()
  const grown = { amount: 0, tone: 0, y: 0 }
  if (context.lawns)
    context.lawns.at = (x, z) => {
      const i = floor(x / side), j = floor(z / side)
      const list = turfs.get(i * 4096 + j)
      if (!list) return null
      const n = 14, step = side / n
      const fu = (x - i * side) / step, fv = (z - j * side) / step
      const a = min(n - 1, floor(fu)), c = min(n - 1, floor(fv)), u = fu - a, v = fv - c, k = 5 * (a * n + c)
      grown.amount = (list[k] * (1 - v) + list[k + 1] * v) * (1 - u) + (list[k + 3] * (1 - v) + list[k + 2] * v) * u
      grown.tone = list[k + 4]
      grown.y = ground(x, z) - 0.02
      return grown
    }
  const hash = (x, z, k = 0) => {
    const n = Math.imul(round(x * 3) + 7919 * k, 73856093) ^ Math.imul(round(z * 3), 19349663)
    return ((Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) % 100000) / 100000
  }

  function* build(c) {
    const group = new T.Group()
    group.name = 'Yards and garden walls'
    const b = new Frame(group)
    const plants = grove(group, 1593 + c.k)
    let planted = false
    const solids = []
    const r = rng((c.k * 2654435761) >>> 0)
    const pick = (list) => list[floor(r() * list.length)]
    const inSquare = (x, z) => abs(x - c.x) <= side / 2 && abs(z - c.z) <= side / 2
    const seen = new Set()

    // A length of wall, pale or hedge from p to q, stepped with the ground.
    function run(kind, [x, z], [X, Z], gates, tall) {
      const len = hypot(X - x, Z - z)
      if (len < 0.9) return
      const dx = (X - x) / len, dz = (Z - z) / len, turn = atan2(-dz, dx)
      if (kind === 'hedge') {
        // A gap every forty paces or so, for a field gate or a stile.
        let from = 0
        for (const g of [...gates, len + 9]) {
          const to = min(len, g - 1.3)
          if (to - from > 1.6) {
            const tall = 1.5 + 0.5 * r()
            plants.hedge(x + dx * from, z + dz * from, x + dx * to, z + dz * to, tall)
            planted = true
            solids.push([x + dx * from, z + dz * from, x + dx * to, z + dz * to, 0.42, tall])
          }
          from = g + 1.3
          if (g < len) fieldGate(x + dx * g, z + dz * g, turn)
        }
        return
      }
      const colour = pick(kind === 'brick' ? brick : oak)
      if (len < 2.3) {
        // A slip between two houses: a boarded door in a timber frame.
        const mx = (x + X) / 2, mz = (z + Z) / 2, ajar = hash(mx, mz, 5) < 0.3
        b.local(mx, ground(mx, mz), mz, turn, () => {
          for (const s of [-1, 1]) b.box(s * (len / 2 - 0.06), 1.1, 0, 0.12, 2.3, 0.14, 0x64594a, null, 'wood')
          b.box(0, 2.2, 0, len, 0.14, 0.16, 0x64594a, null, 'wood')
          b.box(0, 2.33, 0.05, len + 0.1, 0.03, 0.36, 0x5a4f44, [0.25, 0, 0], 'wood')
          const w = len - 0.26, a = ajar ? 1.1 : 0
          const cx = -w / 2 + (cos(a) * w) / 2, cz = (-sin(a) * w) / 2
          b.box(cx, 1.05, cz, w, 2.08, 0.05, 0x5c4a3a, [0, a, 0], 'wood')
          for (const y of [0.35, 1.75]) b.box(cx, y, cz, w - 0.06, 0.07, 0.065, 0x2f2622, [0, a, 0], 'base')
        })
        if (!ajar) solids.push([x, z, X, Z, 0.08, 2.3])
        return
      }
      const high = kind === 'brick' ? tall : tall - 0.55
      const wide = gates.map((g) => (len > 9 && hash(x + g, z, 3) < 0.4 ? 1.35 : 0.68))
      let from = 0
      for (let i = 0; i <= gates.length; i++) {
        const g = gates[i], to = g === undefined ? len : g - wide[i]
        for (let u = from, k = 0; u < to - 0.05; k++) {
          const l = min(3.1, to - u)
          const mx = x + dx * (u + l / 2), mz = z + dz * (u + l / 2)
          b.local(mx, ground(mx, mz), mz, turn, () => (kind === 'brick' ? brickPanel(l, high, colour) : palePanel(l, high, colour)))
          if (kind === 'brick' && len > 7 && k % 3 === 2) {
            const px = x + dx * u, pz = z + dz * u
            b.local(px, ground(px, pz), pz, turn, () => pier(high, colour))
          }
          u += l
        }
        if (to - from > 0.3) solids.push([x + dx * from, z + dz * from, x + dx * to, z + dz * to, kind === 'brick' ? 0.2 : 0.08, high + 0.2])
        if (g === undefined) break
        const gx = x + dx * g, gz = z + dz * g
        const ajar = len > 9 || hash(gx, gz, 5) < 0.45
        b.local(gx, ground(gx, gz), gz, turn, () => gate(kind, wide[i], high, colour, ajar))
        if (!ajar) solids.push([gx - dx * wide[i], gz - dz * wide[i], gx + dx * wide[i], gz + dz * wide[i], 0.08, 1.9])
        from = g + wide[i]
      }
      mark(b, x + dx * len / 2, ground(x, z) + 1, z + dz * len / 2, min(1.6, len / 2), kind === 'brick' ? notes.wall : notes.pale)
    }
    // A boarded face of upright planks, w wide and h high, centred on x, z
    // and facing along local z (or x when across is set).
    function boards(x, y, z, w, h, colour, across = false) {
      const n = max(2, round(w / 0.19)), each = w / n
      for (let i = 0; i < n; i++) {
        const u = -w / 2 + (i + 0.5) * each, tone = i % 3 ? colour : oak[(i * 5 + 1) % oak.length]
        if (across) b.box(x, y + h / 2, z + u, 0.03, h, each - 0.012, tone, null, 'wood')
        else b.box(x + u, y + h / 2, z, each - 0.012, h, 0.03, tone, null, 'wood')
      }
    }
    function brickPanel(l, h, colour) {
      b.box(0, h / 2 - 0.1, 0, l, h + 0.2, 0.34, colour, null, 'brick')
      // A plinth course, and a brick-on-edge coping under a ridge.
      b.box(0, 0.12, 0, l, 0.44, 0.42, 0xb5a08f, null, 'brick')
      b.box(0, h + 0.05, 0, l + 0.01, 0.1, 0.44, 0xa58f80, null, 'brick')
      b.box(0, h + 0.14, 0, l + 0.01, 0.07, 0.24, 0x8f7b6e, null, 'brick')
    }
    // A pier where two lengths of wall meet.
    function pier(h, colour) {
      b.box(0, (h + 0.25) / 2 - 0.1, 0, 0.46, h + 0.45, 0.5, colour, null, 'brick')
      b.box(0, h + 0.39, 0, 0.52, 0.07, 0.56, 0xa58f80, null, 'brick')
      b.box(0, h + 0.46, 0, 0.36, 0.08, 0.4, 0x8f7b6e, null, 'brick')
    }
    function palePanel(l, h, colour) {
      for (const s of [-1, 1]) b.box((s * l) / 2, h / 2 - 0.1, -0.07, 0.13, h + 0.1, 0.13, 0x8f846f, null, 'wood')
      for (const y of [0.42, h - 0.32]) b.box(0, y, -0.04, l, 0.09, 0.06, 0x9a8f79, null, 'wood')
      const n = max(1, round(l / 0.17)), w = l / n
      for (let i = 0; i < n; i++) {
        const top = h - 0.12 * r() - (r() < 0.06 ? 0.3 : 0)
        b.box(-l / 2 + (i + 0.5) * w, top / 2 - 0.05, 0.01, w - 0.02, top + 0.1, 0.03, i % 3 ? colour : oak[(i * 7) % oak.length], [0, 0, (r() - 0.5) * 0.03], 'wood')
      }
    }
    function gate(kind, half, h, colour, ajar) {
      const w = half * 2
      if (kind === 'brick') {
        if (half < 1) {
          // A door in the wall: the brickwork runs on over a flat arch.
          const over = max(0.12, h - 2.02)
          b.box(0, 2.02 + over / 2, 0, w, over, 0.34, colour, null, 'brick')
          b.box(0, 2.07, 0, w + 0.3, 0.12, 0.36, 0xb5a08f, null, 'brick')
          b.box(0, h + 0.05, 0, w + 0.01, 0.1, 0.44, 0xa58f80, null, 'brick')
          b.box(0, h + 0.14, 0, w + 0.01, 0.07, 0.24, 0x8f7b6e, null, 'brick')
        } else for (const s of [-1, 1]) b.local(s * (half + 0.2), 0, 0, 0, () => pier(h, colour))
      } else for (const s of [-1, 1]) b.box(s * (half + 0.08), 1.05, -0.05, 0.17, 2.3, 0.17, 0x64594a, null, 'wood')
      const tall = min(1.98, h - 0.05)
      const leaves = half < 1 ? [[-half, w]] : [[-half, half], [half, -half]]
      for (const [hinge, span] of leaves) {
        // The leaf swings into the yard on its hinge post.
        const a = ajar ? (span > 0 ? 1.25 : -1.25) * (0.8 + 0.3 * r()) : 0
        const mx = hinge + (cos(a) * span) / 2, mz = (-sin(a) * span) / 2
        b.box(mx, tall / 2, mz, abs(span) - 0.04, tall, 0.06, 0x5c4a3a, [0, a, 0], 'wood')
        for (const y of [0.3, tall - 0.3]) b.box(mx, y, mz, abs(span) - 0.1, 0.07, 0.075, 0x2f2622, [0, a, 0], 'base')
      }
    }
    function fieldGate(x, z, turn) {
      b.local(x, ground(x, z), z, turn, () => {
        for (const s of [-1, 1]) b.box(s * 1.25, 0.65, 0, 0.16, 1.5, 0.16, 0x6d6251, null, 'wood')
        for (let i = 0; i < 4; i++) b.box(0, 0.3 + i * 0.3, 0, 2.4, 0.08, 0.04, oak[i], null, 'wood')
        b.beam([-1.15, 0.3, 0.03], [1.15, 1.2, 0.03], 0.07, 0.04, 0x7d735f)
      })
      solids.push([x - 1.2 * cos(turn), z + 1.2 * sin(turn), x + 1.2 * cos(turn), z - 1.2 * sin(turn), 0.06])
    }

    // 1. Close the street line between houses.
    const pad = 3
    for (const lane of lanes) {
      if (lane.X < c.x - side / 2 - pad || lane.x > c.x + side / 2 + pad || lane.Z < c.z - side / 2 - pad || lane.z > c.z + side / 2 + pad) continue
      const { r: road } = lane
      if (road.width < 2.2) continue
      for (let i = 1; i < road.points.length; i++) {
        const [x, z] = road.points[i - 1], [X, Z] = road.points[i]
        const len = hypot(X - x, Z - z)
        if (len < 1) continue
        const dx = (X - x) / len, dz = (Z - z) / len
        for (const s of [-1, 1]) {
          const nx = -dz * s, nz = dx * s, off = road.width / 2 + 0.55
          const at = (d, back = 0) => [x + dx * d + nx * (off + back), z + dz * d + nz * (off + back)]
          const gap = (d) => {
            const [fx, fz] = at(d), [qx, qz] = at(d, 1.7)
            if (!inSquare(fx, fz) || reserved(fx, fz)) return false
            // The heart's streets were closed by hand, and its alleys are
            // not all in the survey: no wall is run across them.
            if (heart && inHeart(fx, fz)) return false
            if (plan.obstruction(fx, fz, 0.4) || plan.obstruction(qx, qz, 0.95)) return false
            // Keep well back from the mouth of any other street, where the
            // paving splays out, and from this street's own ends.
            if ((i === 1 && d < 2.5) || (i === road.points.length - 1 && d > len - 2.5)) return false
            if (plan.street(fx, fz, 0.25) || plan.street(qx, qz, 0.7)) return false
            const beside = plan.street(qx, qz, 2.1)
            return !beside || beside === road.name
          }
          const meets = (d) => {
            const [fx, fz] = at(d, 0.3)
            return !!plan.obstruction(fx, fz, 0.9)
          }
          const housed = (d) => {
            const [qx, qz] = at(d, 1.7)
            return !!plan.obstruction(qx, qz, 1.6)
          }
          let start = -1
          for (let d = 0; d <= len + 1; d++) {
            const free = d <= len && gap(d)
            if (free && start < 0) start = d
            if (free || start < 0) continue
            const end = d - 1, length = end - start
            const [sx, sz] = at(start), key = round(sx) * 4096 + round(sz)
            const from = start
            start = -1
            if (length < 1 || seen.has(key)) continue
            seen.add(key)
            const within = inside(sx, sz)
            const [mx, mz] = at((from + end) / 2, 6)
            const town = within || housed(from - 2.2) || housed(end + 2.2) || !!plan.obstruction(mx, mz, 9)
            let kind
            if (within || (length <= 30 && town)) {
              const h = hash(sx, sz, 1)
              kind = within ? (h < 0.8 ? 'brick' : 'pale') : h < 0.5 ? 'pale' : h < 0.8 ? 'brick' : 'hedge'
            } else if (!bank && length > 6) kind = 'hedge'
            if (!kind) continue
            // A short wall or pale closes the gap between two houses. Where
            // streets meet and the fronts stand back, a gap on the street
            // line has a house at one end or at neither, and a wall there
            // was a slab standing alone in the open paving.
            if (kind !== 'hedge' && length < 9 && !(meets(from - 1) && meets(end + 1))) continue
            const gates = []
            if (kind === 'hedge') for (let g = 14 + 20 * hash(sx, sz, 2); g < length - 4; g += 34) gates.push(g)
            else if (length > 3.4) for (let g = length > 24 ? 8 + 6 * hash(sx, sz, 2) : length * (0.3 + 0.4 * hash(sx, sz, 2)); g < length - 1.5; g += 22) gates.push(g)
            // Stand a hand's breadth clear of the house at either end.
            run(kind, at(from - 0.45), at(end + 0.45), gates.map((g) => g + 0.45), 2.1 + 0.45 * hash(lane.x, lane.Z, s))
          }
        }
        yield
      }
    }

    // 2. Behind the houses. Work on a grid one step wider than the square,
    // so the turf can fade out at its edge wherever that falls.
    const n = 14, step = side / n
    const yard = new Uint8Array((n + 2) * (n + 2)), lean = new Float32Array(2 * (n + 2) * (n + 2))
    for (let i = 0; i < n + 2; i++) {
      for (let j = 0; j < n + 2; j++) {
        const gx = c.x - side / 2 + (i - 0.5) * step, gz = c.z - side / 2 + (j - 0.5) * step
        if (reserved(gx, gz) || plan.obstruction(gx, gz, 1.5) || plan.street(gx, gz, 2.6)) continue
        // Count the walls within a dozen paces: a yard, not open country.
        let walls = 0, wx = 0, wz = 0
        for (let k = 0; k < 8; k++) {
          const a = (k * PI) / 4
          for (const d of [5.5, 11])
            if (plan.obstruction(gx + cos(a) * d, gz + sin(a) * d, 0.3)) {
              walls++
              wx += cos(a) / d
              wz += sin(a) / d
              break
            }
        }
        const k = i * (n + 2) + j
        yard[k] = walls ? 2 : 1
        lean[2 * k] = wx
        lean[2 * k + 1] = wz
      }
      yield
    }
    // Rough October turf. It thins out towards the houses and the street,
    // and whatever ground lies under it shows there: trodden earth in the
    // City, the fields' own grass on the Bankside. (It used to end in a
    // margin of bare earth of its own, which stood out over the Bankside's
    // green as a row of pale teeth along every field road.)
    const pos = [], tint = [], index = []
    const sward = [0x7f8a3c, 0x8c8a48, 0x858a40, 0x968c4f].map((h) => new T.Color(h))
    // How green a corner is: wholly where all four squares round it are
    // yard or open ground (the gardens and void plots inside a block as
    // well), half where three are, bare otherwise.
    const green = (i, j) => {
      if (i <= 0 || j <= 0 || i >= n + 2 || j >= n + 2) return 0
      const count = (yard[(i - 1) * (n + 2) + j - 1] ? 1 : 0) + (yard[i * (n + 2) + j - 1] ? 1 : 0) + (yard[(i - 1) * (n + 2) + j] ? 1 : 0) + (yard[i * (n + 2) + j] ? 1 : 0)
      return count === 4 ? 1 : count === 3 ? 0.5 : 0
    }
    const corner = (i, j, g) => {
      const x = c.x - side / 2 + (i - 1) * step, z = c.z - side / 2 + (j - 1) * step
      const shade = sward[floor(hash(x, z, 4) * sward.length)]
      pos.push(x, ground(x, z) - 0.02, z)
      tint.push(shade.r, shade.g, shade.b, g)
    }
    for (let i = 1; i <= n; i++)
      for (let j = 1; j <= n; j++) {
        if (!yard[i * (n + 2) + j]) continue
        const k = pos.length / 3
        const g = [green(i, j), green(i, j + 1), green(i + 1, j + 1), green(i + 1, j)]
        corner(i, j, g[0])
        corner(i, j + 1, g[1])
        corner(i + 1, j + 1, g[2])
        corner(i + 1, j, g[3])
        // Split the square between the two corners most alike. Split one
        // way throughout, the edge of the turf along a street that runs
        // askew to the grid came out as a saw's teeth.
        if (abs(g[0] - g[2]) <= abs(g[1] - g[3])) index.push(k, k + 1, k + 2, k, k + 2, k + 3)
        else index.push(k, k + 1, k + 3, k + 1, k + 2, k + 3)
      }
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= n; j++) {
        const k = i * (n + 2) + j
        const gx = c.x - side / 2 + (i - 0.5) * step, gz = c.z - side / 2 + (j - 0.5) * step
        const wx = lean[2 * k], wz = lean[2 * k + 1]
        if (!yard[k]) continue
        if (yard[k] === 1) {
          // Open closes and pasture: a tree here and there.
          const garden = inside(gx, gz)
          if (!bank && hash(gx, gz, 9) < (garden ? 0.05 : 0.035) && !solid(gx, gz, 1.5)) {
            plants.tree(gx, 0, gz, (garden ? 4 : 5) + 6 * hash(gx, gz, 10), pick(garden ? ['apple', 'elm', 'ash', 'apple'] : ['elm', 'oak', 'ash', 'hawthorn']), true)
            planted = true
          }
          continue
        }
        // Keep clear of the houses and of what other layers have built to
        // stay, such as the back premises of outbuildings.js.
        if (plan.obstruction(gx, gz, 2.1) || solid(gx, gz, 1.9)) continue
        const x = gx + (hash(gx, gz, 6) - 0.5) * 1.2, z = gz + (hash(gx, gz, 7) - 0.5) * 1.2
        // Face away from the nearest wall, into the yard.
        const turn = atan2(-wx, -wz) + (hash(gx, gz, 8) - 0.5) * 0.3
        const y = ground(x, z)
        const suburb = !inside(x, z)
        const h = hash(gx, gz, 11)
        const table = suburb
          ? [[0.24, beds], [0.36, fruit], [0.44, woodpile], [0.5, privy], [0.57, washing], [0.62, coop], [0.66, skeps], [0.7, well], [0.75, muck]]
          : [[0.14, beds], [0.24, fruit], [0.36, woodpile], [0.46, privy], [0.58, washing], [0.62, coop], [0.65, skeps], [0.71, well], [0.76, muck]]
        const made = table.find(([limit]) => h < limit)?.[1]
        if (made) made(x, y, z, turn)
      }
      yield
    }
    if (index.length) {
      const list = new Float32Array(n * n * 5)
      for (let v = 0; v < pos.length / 3; v += 4) {
        const a = floor((pos[3 * v] - (c.x - side / 2)) / step + 0.5), b = floor((pos[3 * v + 2] - (c.z - side / 2)) / step + 0.5)
        const k = 5 * (a * n + b)
        for (let q = 0; q < 4; q++) {
          list[k + q] = tint[4 * (v + q) + 3]
          list[k + 4] += tint[4 * (v + q) + 2] / tint[4 * (v + q) + 1] / 4
        }
      }
      c.turf = list
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(tint, 4))
      geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
      geo.setIndex(index)
      geo.computeVertexNormals()
      const turf = new T.Mesh(geo, fadingTurf())
      turf.receiveShadow = true
      // Before the shadows under people and beasts, which lie over it.
      turf.renderOrder = -1
      turf.name = 'Yard turf'
      group.add(turf)
    }
    function fruit(x, y, z) {
      plants.tree(x, 0, z, 3.4 + 2.2 * r(), r() < 0.8 ? 'apple' : 'hawthorn', true)
      planted = true
      solids.push([x, z, x, z, 0.16])
    }
    function beds(x, y, z, turn) {
      b.local(x, y, z, turn, () => {
        mark(b, 0, 0.3, 0, 1.6, notes.beds)
        for (let i = -1; i <= 1; i++) {
          // A low ridge of dug soil, rounded at the edges.
          b.ball(i * 1.12, 0.0, 0, 0.92, 0.2, 2.6, 0x6a5540, null, 12)
          for (const d of [-1, 1]) b.ball(i * 1.12, 0.0, d * 1.12, 0.92, 0.19, 1.14, 0x66523e, null, 12)
          const crop = floor(r() * 5)
          for (let k = 0; k < 9; k++) {
            const zz = -1.45 + k * 0.36, xx = i * 1.12 + (r() - 0.5) * 0.34
            if (crop === 0) {
              // Coleworts: a loose head of blue-green leaves.
              const turned = r() * 3, big = 0.42 + 0.06 * (r() * 3 - 1.5)
              cole(b, xx, 0.12, zz, big, k % 3 ? 0x86a878 : 0x9db37c, turned * 2.1)
            } else if (crop === 1) {
              // Leeks.
              for (const d of [-0.1, 0, 0.1]) b.box(xx + d, 0.3, zz, 0.03, 0.44, 0.012, 0x6e8b45, [0.25 * (r() - 0.5), r() * 3, 0.5 * d], 'base')
            } else if (crop === 2) b.ball(xx, 0.15, zz, 0.26 + 0.1 * r(), 0.16, 0.26, r() < 0.5 ? 0x5d7a35 : 0x7a8a5a, [0, r() * 3, 0], 5)
            else if (crop === 3 && k % 4 === 1) {
              // Bean poles, the dry bine still clinging to them.
              const top = [xx, 1.85, zz]
              for (const [dx, dz] of [[-0.26, -0.15], [0.26, -0.15], [0, 0.3]]) {
                b.rod([xx + dx, 0.05, zz + dz], top, 0.013, 0x8c7854, 4)
                // Withered leaves up the winding stem, and a few pods left for seed.
                const turn = r() * 3 + r() * 3 + r() * 3
                for (let q = 0; q < 8; q++) {
                  const f = 0.1 + 0.108 * q, way = turn + q * 2.4, out = 0.05 + 0.025 * sin(q * 5.1 + turn)
                  const px = xx + dx * (1 - f), py = 0.05 + 1.8 * f, pz = zz + dz * (1 - f)
                  dryLeaf(b, px + sin(way) * 0.02, py, pz + cos(way) * 0.02, 0.1 + 0.7 * out, [0x7f7a3c, 0x9c8148, 0x6f5c36, 0x8c8a4a][(q + floor(turn * 7)) % 4], [0.75 + 0.45 * sin(q * 3.3), way, 0.5 * sin(q + turn)])
                  if (q % 4 === 2) b.box(px - sin(way) * 0.045, py - 0.08, pz - cos(way) * 0.045, 0.016, 0.15, 0.01, 0xa8935c, [0.12, way, 0.1], 'base')
                }
              }
            } else if (crop === 4 && k % 3 === 1) {
              // Pompions, ripe on the trailing vine.
              b.ball(xx, 0.2, zz, 0.3, 0.24, 0.3, r() < 0.6 ? 0xc98a3a : 0xb9a24a, [0, r() * 3, 0], 8)
              for (const d of [-0.3, 0.3]) b.ball(xx + d, 0.12, zz + d * 0.4, 0.34, 0.07, 0.3, 0x5f7a3a, [0, r() * 3, 0], 5)
            }
          }
        }
      })
    }
    function privy(x, y, z, turn) {
      b.local(x, y, z, turn, () => {
        mark(b, 0, 1.1, 0, 0.9, notes.privy, 1.1)
        const c = pick(oak)
        b.box(0, 1.0, 0, 1.0, 2.0, 1.0, 0x2a241d, null, 'base')
        boards(0, -0.05, -0.55, 1.14, 2.0, c)
        boards(-0.55, -0.05, 0, 1.14, 2.12, c, true)
        boards(0.55, -0.05, 0, 1.14, 2.12, c, true)
        // The door, with a lozenge cut in it for light, hung between posts.
        for (const u of [-0.47, 0.47]) b.box(u, 1.1, 0.55, 0.1, 2.3, 0.1, 0x64594a, null, 'wood')
        boards(0, 0.02, 0.56, 0.82, 1.86, 0x6a5c4b)
        b.box(0, 1.5, 0.58, 0.12, 0.12, 0.012, 0x16130f, [0, 0, PI / 4], 'base')
        for (const y of [0.35, 1.6]) b.box(0, y, 0.585, 0.8, 0.07, 0.02, 0x4d4338, null, 'wood')
        // A pent roof of lapped boards, falling to the back.
        for (let i = 0; i < 5; i++) b.box(0, 2.27 - i * 0.065, 0.62 - i * 0.31, 1.44, 0.03, 0.37, i % 2 ? 0x5a4f44 : 0x665a4c, [0.21, 0, 0], 'wood')
      })
      solids.push([x, z, x, z, 0.7])
    }
    function woodpile(x, y, z, turn) {
      b.local(x, y, z, turn, () => {
        mark(b, 0, 0.5, 0, 0.9, notes.wood)
        const l = 1.6 + r() * 0.8, hgt = 0.7 + r() * 0.5
        b.box(0, hgt / 2 - 0.03, 0, l, hgt, 0.5, 0x6e5640, null, 'wood')
        for (let row = 0; row < 5; row++)
          for (let i = 0; i < 8; i++) {
            const xx = -l / 2 + 0.1 + (i * (l - 0.2)) / 7 + (row % 2) * 0.05
            b.cyl(xx, 0.07 + (row * hgt) / 5.2, 0.25, 0.06 + r() * 0.02, 0.06, 0.04, 0xb0875a, 6, [PI / 2, 0, 0])
          }
        // A pentice of boards over it on two posts.
        for (const s of [-1, 1]) b.box((s * l) / 2, 0.75, -0.3, 0.09, 1.6, 0.09, 0x6d6251, null, 'wood')
        b.box(0, 1.5, -0.05, l + 0.3, 0.04, 0.9, 0x75695a, [0.3, 0, 0], 'wood')
      })
      solids.push([x, z, x, z, 0.6])
    }
    // One fall of a washed piece: pinned near its corners and sagging
    // between, with folds that open towards the loose hem.
    function hung(u, w, d, tone, line, side, sag, phase, skew, cols, flare = 0) {
      const rows = [0, 0.34, 0.68, 1]
      const at = (i, t) => {
        const k = i / cols
        const dip = sag * 4 * k * (1 - k)
        const fold = sin(k * 9 + phase) * 0.042 * t + sin(k * 4 + phase * 2) * 0.02 * t
        return [u + w * (k + (0.5 - k) * 0.09 * t * (1 - t * 0.5) + (k - 0.5) * flare * t) + skew * t,
          line(u + w * k) - dip - d * t + 0.035 * sin(k * 5 + phase) * t + 0.02 * (k - 0.5) * t,
          side * (0.006 + 0.045 * t) + fold]
      }
      const shade = (i, t) => 0.89 + 0.11 * cos(i / cols * 9 + phase) * min(1, 0.35 + t)
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows.length - 1; j++) {
          const a = rows[j], c = rows[j + 1]
          b.face(at(i, c), at(i + 1, c), at(i + 1, a), at(i, a), tone, 'base', null,
            [shade(i, c), shade(i + 1, c), shade(i + 1, a), shade(i, a)])
        }
    }
    // A shirt or a smock, pegged at the shoulders, with its sleeves hanging.
    function worn(u, tone, line, long, phase) {
      const body = long ? 0.44 : 0.46, arm = 0.125, d = long ? 1.14 : 0.74, dark = 0x8d8470
      for (const s of [0, 1]) {
        const x = u + s * (arm + body + 0.02)
        hung(x, arm, long ? 0.5 : 0.56, tone, line, 1, 0.004, phase + s, s ? 0.03 : -0.03, 3)
        b.box(x + arm / 2 + (s ? 0.03 : -0.03), line(x) - (long ? 0.5 : 0.56), 0.05, arm * 0.86, 0.035, 0.03, tone, null, 'base')
      }
      hung(u + arm + 0.01, body, d, tone, line, 1, 0.012, phase, 0, 6, long ? 0.34 : 0.1)
      hung(u + arm + 0.01, body, d * 0.96, tone, line, -1, 0.012, phase + 2, 0, 4, long ? 0.34 : 0.1)
      // The neck, open to the breast, and its band.
      const c = u + arm + 0.01 + body / 2, y = line(c) - 0.012
      b.face([c - 0.004, y - 0.21, 0.036], [c + 0.004, y - 0.21, 0.036], [c + 0.075, y, 0.022], [c - 0.075, y, 0.022], dark, 'base')
      for (const s of [-1, 1]) b.rod([c + s * 0.078, y, 0.026], [c + s * 0.006, y - 0.21, 0.04], 0.007, tone, 4)
      for (const k of [0.1, 0.9]) b.box(u + arm + body * k, line(u + arm + body * k) - 0.005, 0, 0.03, 0.11, 0.05, 0x9a7a52, [0, 0, (k - 0.5) * 0.3], 'wood')
      return arm * 2 + body + 0.03
    }
    function washing(x, y, z, turn) {
      b.local(x, y, z, turn, () => {
        fronted(b, mark(b, 0, 1.3, 0, 1.5, notes.wash), true)
        const l = 3.2 + r() * 1.2
        for (const s of [-1, 1]) b.box((s * l) / 2, 0.98, 0, 0.08, 2.05, 0.08, 0x7d735f, [0, 0, s * 0.04], 'wood')
        b.rod([-l / 2, 1.96, 0], [0, 1.86, 0], 0.008, 0x8a7f66, 4)
        b.rod([0, 1.86, 0], [l / 2, 1.96, 0], 0.008, 0x8a7f66, 4)
        const line = (u) => 1.86 + 0.1 * abs(u) / (l / 2)
        // A shirt and a smock on every line, then sheets, bands and clouts.
        let u = -l / 2 + 0.3
        for (const long of r() < 0.5 ? [false, true] : [true, false]) u += worn(u, pick(linen), line, long, r() * 6) + 0.07
        for (let first = true; u < l / 2 - 0.5; first = false) {
          const w = min(l / 2 - 0.15 - u, first ? 0.7 + r() * 0.2 : 0.34 + r() * 0.5), d = first ? 1 + r() * 0.2 : 0.45 + r() * 0.65
          // Each piece hangs doubled over the line, the back fall shorter.
          const tone = pick(linen), back = d * (0.35 + 0.5 * r())
          const phase = r() * 6, sag = 0.035 + r() * 0.04, skew = (r() - 0.5) * 0.1
          hung(u, w, d, tone, line, 1, sag, phase, skew, 6)
          hung(u, w, back, tone, line, -1, sag, phase + 2, -skew * 0.5, 4)
          // A peg near each corner.
          for (const k of [0.07, 0.93]) b.box(u + w * k, line(u + w * k) - 0.005, 0, 0.03, 0.11, 0.05, 0x9a7a52, [0, 0, (k - 0.5) * 0.3], 'wood')
          u += w + 0.08 + r() * 0.25
        }
      })
      for (const s of [-1, 1]) {
        const l = 1.9
        solids.push([x + s * l * cos(turn), z - s * l * sin(turn), x + s * l * cos(turn), z - s * l * sin(turn), 0.1])
      }
    }
    function coop(x, y, z, turn) {
      b.local(x, y, z, turn, () => {
        mark(b, 0, 0.4, 0, 0.8, notes.coop)
        const tone = pick(oak)
        b.box(0, 0.42, 0, 1.1, 0.58, 0.62, 0x2a241d, null, 'base')
        boards(0, 0.12, -0.34, 1.2, 0.6, tone)
        boards(-0.59, 0.12, 0, 0.7, 0.6, tone, true)
        boards(0.59, 0.12, 0, 0.7, 0.6, tone, true)
        b.box(0, 0.78, 0.02, 1.36, 0.04, 0.9, 0x5a4f44, [0.25, 0, 0], 'wood')
        for (const s of [-1, 1]) for (const d of [-1, 1]) b.box(s * 0.55, 0.06, d * 0.3, 0.06, 0.14, 0.06, 0x64594a, null, 'wood')
        for (let i = 0; i < 6; i++) b.box(-0.5 + i * 0.2, 0.42, 0.36, 0.03, 0.5, 0.02, 0x8a8071, null, 'wood')
        b.box(0.75, 0.13, 0.2, 0.22, 0.03, 0.6, 0x7d735f, [-0.42, 0, 0], 'wood')
      })
      solids.push([x, z, x, z, 0.6])
    }
    function skeps(x, y, z, turn) {
      b.local(x, y, z, turn, () => {
        fronted(b, mark(b, 0, 0.7, 0, 0.9, notes.skeps))
        b.box(0, 0.45, 0, 1.7, 0.06, 0.42, 0x7d735f, null, 'wood')
        for (const s of [-1, 1]) b.box(s * 0.7, 0.21, 0, 0.07, 0.44, 0.36, 0x6d6251, null, 'wood')
        for (let i = -1; i <= 1; i++) {
          // Coils of straw, one on another, bound with split bramble.
          const rows = 9, form = []
          for (let k = 0; k < rows; k++) {
            const v = (k + 0.5) / rows, w = 0.205 * Math.sqrt(Math.max(0.02, 1 - v ** 2.6))
            for (const [t, out] of [[0.03, -0.012], [0.22, 0.001], [0.5, 0.006], [0.78, 0.001], [0.97, -0.012]]) form.push([(k + t) * 0.042, w + out])
          }
          b.lathe(i * 0.52, 0.48, 0, [...form, [rows * 0.042 + 0.006, 0]], i ? 0xb8975a : 0xa98a4e, 22)
          for (let k = 0; k < 14; k++) {
            const a = k * 0.449 + i, q = 0.202
            b.rod([i * 0.52 + q * sin(a), 0.5, q * cos(a)], [i * 0.52 + q * 0.93 * sin(a + 0.05), 0.68, q * 0.93 * cos(a + 0.05)], 0.004, 0x7d6236, 4)
          }
          // The door is a gap in the lowest coil, over a sill.
          b.box(i * 0.52, 0.505, 0.2, 0.085, 0.035, 0.035, 0x1c140d, null, 'base')
          b.box(i * 0.52, 0.483, 0.25, 0.2, 0.012, 0.1, 0x8a7a62, null, 'wood')
        }
        for (const s of [-1, 1]) b.box(s * 0.85, 0.7, -0.28, 0.07, 1.45, 0.07, 0x6d6251, null, 'wood')
        b.box(0, 1.38, -0.02, 2.0, 0.04, 0.85, 0x75695a, [0.3, 0, 0], 'wood')
      })
      solids.push([x, z, x, z, 0.75])
    }
    function well(x, y, z, turn) {
      b.local(x, y, z, turn, () => {
        mark(b, 0, 0.8, 0, 0.9, notes.well)
        b.cyl(0, 0.4, 0, 0.66, 0.7, 0.86, 0xa59a86, 12, null, 'brick')
        b.cyl(0, 0.82, 0, 0.5, 0.5, 0.03, 0x1e2320, 12)
        for (const s of [-1, 1]) b.box(s * 0.74, 0.95, 0, 0.11, 1.9, 0.11, 0x6d6251, null, 'wood')
        b.cyl(0, 1.7, 0, 0.07, 0.07, 1.4, 0x75695a, 7, [0, 0, PI / 2], 'wood')
        b.rod([0.72, 1.7, 0], [0.95, 1.7, 0], 0.018, 0x2f2622, 4)
        b.rod([0.95, 1.7, 0], [0.95, 1.45, 0], 0.018, 0x2f2622, 4)
        b.rod([0.1, 1.66, 0], [0.1, 1.05, 0], 0.012, 0x8a7f66, 4)
        b.cyl(0.1, 0.95, 0, 0.15, 0.12, 0.26, 0x6e5640, 8, null, 'wood')
      })
      solids.push([x, z, x, z, 0.85])
    }
    function muck(x, y, z) {
      mark(b, x, y + 0.3, z, 0.9, notes.muck)
      for (let i = 0; i < 6; i++) {
        const a = i * 2.3, d = r() * 0.5
        b.ball(x + d * cos(a), y - 0.03, z + d * sin(a), 0.9 + r() * 0.6, 0.4 + r() * 0.3, 0.8 + r() * 0.5, i % 2 ? 0x4d3f2e : 0x66573f, [0, r() * 3, 0], 5)
      }
      for (let i = 0; i < 7; i++) b.box(x + (r() - 0.5) * 1.1, y + 0.2 + r() * 0.15, z + (r() - 0.5) * 1.1, 0.35, 0.02, 0.05, 0xb39a5c, [r(), r() * 3, 0], 'base')
    }

    yield
    b.complete({}, true)
    // One caster for the square's walls, pales and sheds in place of one
    // for each material. The trees that follow cast for themselves.
    castAsOne(group)
    // The builder's own meshes come first; the grove's follow.
    const own = group.children.length
    if (planted) {
      plants.finish()
      seat(group, own)
    }
    c.solids = solids
    c.sway = planted ? plants.update : null
    c.node = group
    district.add(group)
    if (c.turf) {
      turfs.set(c.k, c.turf)
      if (context.lawns) context.lawns.stamp++
    }
  }

  // The grove plants at height nought. Raise its meshes onto the ground.
  function seat(group, first) {
    for (const mesh of group.children.slice(first)) {
      const pos = mesh.geometry?.attributes.position
      if (!pos) continue
      for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + height(pos.getX(i), pos.getZ(i)) + (bank ? 0.02 : 0.04))
      pos.needsUpdate = true
      mesh.geometry.computeBoundingSphere()
      mesh.geometry.computeBoundingBox()
    }
  }
  function retire(c) {
    c.job = null
    if (!c.node) return
    if (turfs.delete(c.k) && context.lawns) context.lawns.stamp++
    c.turf = null
    c.node.removeFromParent()
    for (const mesh of c.node.children) {
      mesh.geometry?.dispose()
      if (mesh.geometry?.attributes.flex) {
        mesh.customDepthMaterial?.dispose()
        mesh.material.dispose()
      }
    }
    c.node = c.sway = c.solids = null
  }
  function square(i, j) {
    const k = i * 4096 + j
    if (!squares.has(k)) squares.set(k, { k, x: (i + 0.5) * side, z: (j + 0.5) * side, node: null, job: null, solids: null })
    return squares.get(k)
  }
  let working = null
  function start(c) {
    const job = build(c)
    c.job = {
      next() {
        const { done } = job.next()
        if (done) c.job = null
        return done
      },
    }
  }

  return {
    update(p, instant) {
      const i = floor(p.x / side), j = floor(p.z / side)
      for (let u = -2; u <= 2; u++)
        for (let v = -2; v <= 2; v++) {
          const c = square(i + u, j + v)
          if (c.node || c.job || hypot(c.x - p.x, c.z - p.z) > near) continue
          start(c)
          if (instant) while (c.job && !c.job.next()) continue
        }
      // One square is in hand at a time; give it a millisecond or two.
      if (!working || !working.job) {
        working = null
        let best = Infinity
        for (const c of squares.values())
          if (c.job) {
            const d = hypot(c.x - p.x, c.z - p.z)
            if (d < best) {
              best = d
              working = c
            }
          }
      }
      if (working?.job) {
        const until = performance.now() + 1.5
        while (working.job && performance.now() < until) if (working.job.next()) break
      }
      for (const c of squares.values()) {
        if ((c.node || c.job) && hypot(c.x - p.x, c.z - p.z) > far) retire(c)
        else if (c.node && c.sway) c.sway(wind.value)
      }
    },
    name: 'yards',
    fixed: true,
    blocked(x, z, r = 0.28) {
      const i = floor(x / side), j = floor(z / side), reach = r + 1
      const u0 = x - i * side < reach ? -1 : 0, u1 = (i + 1) * side - x < reach ? 1 : 0
      const v0 = z - j * side < reach ? -1 : 0, v1 = (j + 1) * side - z < reach ? 1 : 0
      for (let u = u0; u <= u1; u++)
        for (let v = v0; v <= v1; v++) {
          const c = squares.get((i + u) * 4096 + j + v)
          if (!c?.solids) continue
          for (const [a, b, A, B, t] of c.solids) {
            const m = t + r
            if (x < min(a, A) - m || x > max(a, A) + m || z < min(b, B) - m || z > max(b, B) + m) continue
            const dx = A - a, dz = B - b, l = dx * dx + dz * dz
            const k = l ? max(0, min(1, ((x - a) * dx + (z - b) * dz) / l)) : 0
            if (hypot(x - a - dx * k, z - b - dz * k) < t + r) return true
          }
        }
      return false
    },
    // Whether a wall, pale or shut gate would hide Will from an eye here.
    screens(x, y, z) {
      const c = squares.get(floor(x / side) * 4096 + floor(z / side))
      if (!c?.solids) return false
      for (const [a, b, A, B, t, top] of c.solids) {
        if (!top) continue
        const dx = A - a, dz = B - b, l = dx * dx + dz * dz
        const k = l ? max(0, min(1, ((x - a) * dx + (z - b) * dz) / l)) : 0
        if (hypot(x - a - dx * k, z - b - dz * k) < t + 0.16 && y < height(x, z) + top + 0.1) return true
      }
      return false
    },
    dispose() {
      for (const c of squares.values()) retire(c)
      working = null
    },
  }
}
