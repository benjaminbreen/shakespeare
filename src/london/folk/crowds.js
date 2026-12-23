// The crowd of the City and of Southwark, for src/town/crowd/throng.js: who
// comes into which street, and what there is to stop at. The people are
// those of kinds.js, made as townsfolk.js makes its own, and near Will they
// are its guests like the rest.
import { company } from '../../town/crowd/company.js'
import { streetsOf } from '../../town/crowd/streets.js'
import * as country from '../../country/index.js'

const { cos, floor, hypot, sin } = Math

export { streetsOf }
export function crowds({ id, host, streets, plan, heart, posts, row, admit, dismiss, raining, engaged }) {
  const bank = id === 'bank'
  // Shop windows, in 16 m bins, each with its goods in front of whoever
  // stands there: `a` is the way they face.
  const bins = new Map(), key = (x, z) => floor(x / 16) * 65536 + floor(z / 16)
  const put = (x, z, a) => {
    const k = key(x, z)
    if (!bins.has(k)) bins.set(k, [])
    bins.get(k).push({ x, z, a })
  }
  for (const p of posts) if (p.type === 'shop' && p.window) put(p.window.x + 0.12 * sin(p.a), p.window.z + 0.12 * cos(p.a), p.a + Math.PI)
  // The hand-built houses have a shop on the ground floor in the busier
  // streets, with the door to one side.
  for (const l of heart?.lots || []) {
    const x = l.x + l.s * (l.b + 0.72), z = l.z + l.c * (l.b + 0.72)
    if (streets.busy(x + l.s, z + l.c) < 1.6) continue
    const u = (l.seed & 1 ? 0.2 : -0.2) * l.width
    put(x + l.c * u, z - l.s * u, l.angle + Math.PI)
  }
  // Those who are selling now, from a stall or a basket, and stand still.
  const wares = new Set(['apple', 'bread', 'mercer', 'goldsmith', 'apothecary', 'books', 'local', 'work'])
  function spots(x, z, r) {
    const out = []
    for (let i = floor((x - r) / 16); i <= floor((x + r) / 16); i++)
      for (let j = floor((z - r) / 16); j <= floor((z + r) / 16); j++)
        for (const s of bins.get(i * 65536 + j) || []) if (hypot(s.x - x, s.z - z) < r) out.push(s)
    for (const s of host.sim.people) {
      if (!s.index || s.away || s.mind || s.speed > 0.1 || !wares.has(s.job) || (s.action !== 'call' && s.action !== 'work')) continue
      if (hypot(s.x - x, s.z - z) > r) continue
      s.front ??= {}
      const a = s.stops[s.stop]?.a ?? s.angle
      Object.assign(s.front, { x: s.x + 1.15 * sin(a), z: s.z + 1.15 * cos(a), a: a + Math.PI })
      // Twice, so that a stall draws more people than a window.
      out.push(s.front, s.front)
    }
    return out
  }
  const outside = (x, z) => country.beyond(x, z) > 0
  const district = ({ x, z }) => (outside(x, z) ? 'country' : bank ? 'bank' : x < -150 || x > 160 || z > 300 || z < -400 ? 'edge' : 'city')
  const conduits = posts.conduits || []
  const near = ({ x, z }) => ({
    // The conduits of Cheap stand at either end of the market.
    conduit: (!bank && x > -40 && x < 40 && z > -100 && z < 90) || conduits.some((c) => hypot(c.x - x, c.z - z) < 90),
    exchange: !bank && hypot(x - 30, z - 110) < 70,
    smithfield: !bank && hypot(x - 235, z + 320) < 110,
    quay: !bank && x < -200,
  })
  const make = (kind, seed, { x, z, serial, name, district }) =>
    row({ key: 'crowd/' + serial, seed, kind, x, z, a: 0, stops: [{ x, z, a: 0, seconds: 1, action: 'idle' }], extra: { crowd: true, district, street: name } })
  const inside = (p, x, z) => Math.abs((x - p.x) * p.c - (z - p.z) * p.s) < p.a && Math.abs((x - p.x) * p.s + (z - p.z) * p.c) < p.b
  const house = (x, z) => (heart?.plan || plan).obstruction(x, z, 0)?.b !== undefined
  const ditch = (x, z) => (plan.ditches || []).some((p) => inside(p, x, z))
  return {
    streets, spots, admit, dismiss, engaged,
    sim: host.sim,
    open: (x, z) => host.town.stands(x, z, 0.46),
    fits: (x, z) => host.town.stands(x, z, 0.24),
    // The hand-built heart gives its own blocks back here as well as its
    // lots. The town knows which of those are tall.
    hides: (x, z) => outside(x, z) ? country.hides(x, z) : (house(x, z) && !ditch(x, z)) || host.town.built(x, z),
    party: company(make, { district, near }),
    hour: host.hour,
    rain: raining,
  }
}
