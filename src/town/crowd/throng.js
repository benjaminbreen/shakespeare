// The people who fill a street: walkers in ones, twos and threes, talkers at
// the side of the way, women at a shop window, a ring round a ballad seller,
// children at a chase. Some hundreds at a time live round Will, moved here
// by simple rules and drawn by distant.js.
//
// They are the same people whether near or far. When one of them comes close
// to Will he becomes a guest of the town (population.js), with the same
// looks, place, pace and errand, and can be bumped, spoken to and robbed;
// the mind that sends him about is still here. When Will has gone on, the
// guest is put away and the rest of him goes on as before.
//
// Nobody comes or goes in Will's sight. They are added and taken away behind
// him, behind houses, or too far off to make out.
//
// `host` is what a place gives (src/london/folk/crowds.js, src/places/passers.js):
//   streets             how many people go where (streets.js)
//   open(x, z)          may a body pass here, with room to spare
//   fits(x, z)          may a body stand at this very point
//   hides(x, z)         does something stand here too tall to see over
//   spots(x, z, r)      shop windows and stalls: { x, z, a }, facing the goods
//   party(where, make)  who comes: { kind, rows }, rows as the town's cast
//   admit(row), dismiss(p)   the town's guests
//   hour(), rain()      the time and the weather
//   sim                 the town's people and what else moves
import { rng } from '../../motion.js'
import { S } from '../../settings.js'
import { ground, square } from './ground.js'

const { abs, atan2, cos, exp, floor, hypot, max, min, PI, sin, sqrt } = Math
// How far off the street is peopled, how many people that may be (fewer
// where the picture is set to light), and how near one of them must come to
// be made a guest, and go to be made one no longer.
export const span = { fill: 126, far: 108, most: 170, mostLight: 90, near: 16, leave: 20, guests: 10 }
// The share of a dry morning's people who are out at dusk and at night.
export const busyness = [1, 0.3, 0.022]
export const inRain = 0.5
const turnOf = (a) => atan2(sin(a), cos(a))

export function throng(host, seed = 1593) {
  const random = rng((seed ^ 0x51f3) >>> 0)
  const between = (a, b) => a + (b - a) * random()
  const { streets, sim } = host
  const ways = ground({ open: (x, z) => streets.busy(x, z) > 0 && host.open(x, z), busy: streets.busy })
  const parties = new Set()
  // Everyone here, and those of them who are not guests.
  const all = []
  let light = []
  let serial = 0, t = 0, hour = -1, settled = -1, lastX = Infinity, lastZ = Infinity
  const eye = { x: 0, z: 0, dx: 0, dz: 1 }

  // ---- What Will can see.
  // Where a house stands, by the metre. Houses stay where they are.
  const houses = new Map()
  function hides(x, z) {
    const i = floor(x), j = floor(z), key = i * 65536 + j
    let is = houses.get(key)
    if (is === undefined) houses.set(key, (is = host.hides(i + 0.5, j + 0.5)))
    return is
  }
  function sight(x, z) {
    const dx = x - eye.x, dz = z - eye.z, n = floor(hypot(dx, dz))
    let behind = 0
    for (let i = 1; i < n; i++) {
      behind = hides(eye.x + (dx * i) / n, eye.z + (dz * i) / n) ? behind + 1 : 0
      if (behind > 2) return false
    }
    return true
  }
  function unseen(x, z) {
    const dx = x - eye.x, dz = z - eye.z, d = hypot(dx, dz)
    if (d > span.far) return true
    if (d < 13) return false
    if (d > 24 && (dx * eye.dx + dz * eye.dz) / d < -0.1) return true
    return !sight(x, z)
  }

  // ---- The ground about Will: every point of the net within reach.
  const offsets = []
  const reach = Math.ceil(span.fill / square)
  for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) if (hypot(i, j) * square < span.fill) offsets.push([i, j, hypot(i, j)])
  offsets.sort((a, b) => a[2] - b[2])
  let region = [], scan = null, centre = ''
  function survey(ms) {
    const ci = floor(eye.x / square), cj = floor(eye.z / square), key = ci + ',' + cj
    if (key !== centre) {
      centre = key
      scan = { k: 0, ci, cj, list: [] }
    }
    if (!scan) return
    const until = performance.now() + ms
    while (scan.k < offsets.length) {
      const [a, b] = offsets[scan.k]
      const fresh = !ways.known(scan.ci + a, scan.cj + b)
      if (fresh && performance.now() > until) return
      scan.k++
      const p = ways.at(scan.ci + a, scan.cj + b)
      if (p) scan.list.push(p)
    }
    region = scan.list
    scan = null
    count()
  }
  // How many people each point wants, and has.
  let wanted = 0, present = 0
  function count() {
    const share = busyness[max(0, hour)] * (host.rain() ? inRain : 1)
    const list = scan ? scan.list : region
    wanted = present = 0
    for (const p of list) {
      p.have = 0
      wanted += p.want = p.people * share
      p.seen = true
    }
    const most = S.picture.quality === 'light' ? span.mostLight : span.most
    if (wanted > most) {
      for (const p of list) p.want *= most / wanted
      wanted = most
    }
    const tally = (x, z) => {
      const p = ways.known(floor(x / square), floor(z / square)) && ways.at(floor(x / square), floor(z / square))
      if (!p) return
      p.have++
      if (hypot(x - eye.x, z - eye.z) < span.fill) present++
    }
    for (const a of all) if (!a.guest) tally(a.x, a.z)
    for (const s of sim.people) if (s.index && !s.away) tally(s.x, s.z)
  }

  // ---- Who is beside whom: everyone on the street in two-metre bins.
  const bins = 4096
  const heads = new Int32Array(bins)
  let links = new Int32Array(1024), street = []
  const bin = (i, j) => ((i * 73) ^ (j * 1021)) & (bins - 1)
  function gather() {
    street = light.slice()
    for (const s of sim.people) if (!s.away && !s.motion?.swim && !(s.y > 1)) street.push(s)
    if (links.length < street.length) links = new Int32Array(2 * street.length)
    heads.fill(-1)
    for (let k = 0; k < street.length; k++) enter(k)
  }
  function enter(k) {
    const q = street[k], b = bin(floor(q.x / 2), floor(q.z / 2))
    links[k] = heads[b]
    heads[b] = k
  }
  function beside(x, z, r, visit) {
    for (let i = floor((x - r) / 2); i <= floor((x + r) / 2); i++)
      for (let j = floor((z - r) / 2); j <= floor((z + r) / 2); j++)
        for (let k = heads[bin(i, j)]; k >= 0; k = links[k]) {
          const q = street[k]
          if (floor(q.x / 2) === i && floor(q.z / 2) === j) visit(q)
        }
  }
  function vacant(x, z, r = 0.62, but = null) {
    let ok = ways.clear(x, z)
    if (ok) beside(x, z, r, (q) => (ok &&= (but && (q.party || q.mind?.party) === but) || hypot(q.x - x, q.z - z) > r))
    if (ok) for (const m of sim.movers || []) if (abs(x - m.x) < m.l + 1 && abs(z - m.z) < m.l + 1) ok = false
    return ok
  }

  // ---- Finding the way.
  // The next point after `p.to`, onward along the way the party is going,
  // and the likelier the busier.
  function onward(p, node) {
    let best = null, total = 0
    for (const l of ways.links(node)) {
      if (l.to === p.from) continue
      const c = l.x * p.hx + l.z * p.hz
      let w = (0.2 + l.to.busy) * (0.25 + min(l.to.room, 2.5)) * exp(3.4 * (c - 1)) * (l.to.links?.length === 1 ? 0.1 : 1)
      if (p.home) w *= exp((3 * (l.x * (node.x - eye.x) + l.z * (node.z - eye.z))) / (hypot(node.x - eye.x, node.z - eye.z) + 1))
      total += w
      if (random() * total < w) best = l
    }
    return best
  }
  // Where on a point's width this party walks: `side` is -1 to 1.
  function across(node, dx, dz, side, out) {
    const wide = max(0, min(4.4, node.room) - 0.55)
    for (const k of [1, 0.5, 0]) {
      out.x = node.x - dz * side * wide * k
      out.z = node.z + dx * side * wide * k
      if (k === 0 || ways.clear(out.x, out.z)) return out
    }
  }
  function advance(p) {
    const l = onward(p, p.to) || turnBack(p)
    if (!l) return false
    p.from = p.to
    p.to = l.to
    const x = 0.5 * p.hx + 0.5 * l.x, z = 0.5 * p.hz + 0.5 * l.z, d = hypot(x, z) || 1
    p.hx = x / d
    p.hz = z / d
    across(p.to, l.x, l.z, p.side, p.goal)
    p.passed++
    return true
  }
  function turnBack(p) {
    p.hx = -p.hx
    p.hz = -p.hz
    p.from = null
    return onward(p, p.to)
  }
  function setOff(p, node, hx = null, hz = null) {
    const lead = p.list[0]
    if (hx === null) {
      const a = 2 * PI * random()
      hx = sin(a)
      hz = cos(a)
      // Along the street rather than across it.
      const l = ways.links(node)
      if (l.length) {
        let total = 0, to = l[0]
        for (const q of l) {
          const w = (0.2 + q.to.busy) * min(q.to.room, 2.5)
          total += w
          if (random() * total < w) to = q
        }
        hx = to.x
        hz = to.z
      }
    }
    Object.assign(p, { mode: 'walk', hx, hz, from: null, to: node, passed: 0, stuck: t, sx: lead.x, sz: lead.z, look: 0 })
    p.until = t + (p.kind === 'one' ? between(25, 120) : between(20, 80))
    for (const a of p.list) a.spot = null
    p.site = null
    return advance(p)
  }

  // ---- Standing: where each of a party stands, or null if there is no room.
  const free = (p, spots) => (spots.every((s) => vacant(s.x, s.z, 0.6, p) && host.fits(s.x, s.z)) ? spots : null)
  function circle(p, x, z, n, r, turn) {
    const out = []
    for (let i = 0; i < n; i++) {
      const a = turn + (2 * PI * i) / n + 0.25 * (random() - 0.5), q = r * between(0.92, 1.1)
      out.push({ x: x + q * sin(a), z: z + q * cos(a), a: a + PI + 0.3 * (random() - 0.5) })
    }
    return free(p, out)
  }
  // Out of the way of those going by: towards one side of the street.
  function aside(node, x, z) {
    const l = ways.links(node)[0]
    const s = random() < 0.5 ? -1 : 1, k = between(0.35, 1) * max(0, min(node.room, 4.4) - 0.9) * s
    return l ? [x - l.z * k, z + l.x * k] : [x, z]
  }
  function talkers(p, node, x, z) {
    const n = p.list.length
    for (let i = 0; i < 4; i++) {
      const [u, v] = aside(node, x + between(-1, 1), z + between(-1, 1))
      const s = circle(p, u, v, n, n === 2 ? 0.43 : n === 3 ? 0.56 : 0.74, 2 * PI * random())
      if (s) return s
    }
    return null
  }
  function shoppers(p, x, z, r) {
    const list = host.spots(x, z, r)
    for (let i = 0; i < 4 && list.length; i++) {
      const s = list[floor(random() * list.length)]
      if (s.by && parties.has(s.by) && s.by.site === s) continue
      const out = p.list.map((_, j) => {
        const side = (j - (p.list.length - 1) / 2) * 0.72
        return { x: s.x + cos(s.a) * side, z: s.z - sin(s.a) * side, a: s.a + between(-0.2, 0.2) - 0.35 * side }
      })
      if (!free(p, out) || !ways.line(x, z, out[0].x, out[0].z)) continue
      s.by = p
      p.site = s
      return out
    }
    return null
  }
  // One who waits or rests: at the side, with an eye on the street.
  function loiterer(p, node, x, z) {
    for (let i = 0; i < 4; i++) {
      const l = ways.links(node)[floor(random() * ways.links(node).length)]
      if (!l) return null
      const s = random() < 0.5 ? -1 : 1, k = max(0, node.room - between(0.45, 0.8)) * s
      const u = x - l.z * k, v = z + l.x * k
      const spots = free(p, [{ x: u, z: v, a: atan2(l.z * s, -l.x * s) + between(-0.7, 0.7) }])
      if (spots) return spots
    }
    return null
  }
  function stand(p, spots, seconds) {
    p.mode = 'stand'
    p.until = t + seconds
    p.list.forEach((a, i) => (a.spot = spots[i]))
  }
  // A walking party finds something to stop for.
  function pause(p) {
    const lead = p.list[0], n = p.list.length
    const u = random()
    const spots = (u < 0.6 && shoppers(p, lead.x, lead.z, 11)) ||
      (n > 1 ? p.kind !== 'train' && p.kind !== 'parent' && talkers(p, p.to, lead.x, lead.z) : u < 0.8 && loiterer(p, p.to, lead.x, lead.z))
    if (spots && spots.every((s) => ways.line(lead.x, lead.z, s.x, s.z))) return stand(p, spots, p.site ? between(9, 35) : between(20, 75))
    p.site = null
    p.until = t + between(8, 40)
  }

  // ---- Coming and going.
  function person(row, x, z, angle) {
    const a = {
      row, d: row.profile, job: row.job, carry: row.carry, loaded: row.loaded, x, z, angle, face: angle,
      vx: 0, vz: 0, tx: 0, tz: 0, px: 0, pz: 0, speed: 0, r: 0.25, action: 'idle', gaze: 0, nod: 0, close: false, away: false,
      index: 4096 + serial++, next: 0, guest: null, spot: null, fade: 1, pace: row.pace || between(0.95, 1.4), goal: { x, z }, facing: { x, z },
    }
    a.phase = a.index * 2.4
    all.push(a)
    light.push(a)
    // Whoever comes next in this frame must find them there.
    if (street.length < links.length) enter(street.push(a) - 1)
    return a
  }
  function drop(p) {
    parties.delete(p)
    for (const a of p.list) {
      if (a.guest) lower(a, true)
      a.gone = true
      host.forget?.(a)
    }
    remove(all, p)
    remove(light, p)
  }
  function remove(list, p) {
    let k = 0
    for (const a of list) if (a.party !== p) list[k++] = a
    list.length = k
  }
  const rings = () => [...parties].filter((p) => p.kind === 'ring')
  // A party comes into the street at a point of the net. `standing` is the
  // chance of finding them already stopped there.
  function arrive(node, still) {
    const where = {
      x: node.x, z: node.z, name: streets.name(node.x, node.z), busy: node.busy, room: node.room, still, hour, rain: host.rain(),
      ring: still && !hour && node.room > 3 && node.busy > 1 && !host.rain() && rings().every((p) => hypot(p.x - node.x, p.z - node.z) > 90),
    }
    const made = host.party(where, random)
    if (!made?.rows.length) return 0
    const p = {
      kind: made.kind, list: [], side: made.side ?? between(-1, 1), x: node.x, z: node.z, goal: { x: node.x, z: node.z },
      hx: 0, hz: 1, from: null, to: node, look: 0, passed: 0, seed: floor(random() * 1e6), pace: 1,
    }
    const x = node.x + between(-1.5, 1.5), z = node.z + between(-1.5, 1.5)
    // Stand-ins, so that places can be found before anyone is made.
    p.list = made.rows.map(() => ({}))
    let spots = null, seconds = 0
    if (p.kind === 'ring') spots = audience(p, node)
    else if (p.kind === 'play') spots = circle(p, x, z, p.list.length, 1.1, random() * 6)
    else if (still && made.does === 'browse') spots = shoppers(p, x, z, 9)
    else if (still && made.does === 'wait') spots = loiterer(p, node, node.x, node.z)
    else if (still) spots = p.list.length > 1 && made.kind !== 'train' ? talkers(p, node, node.x, node.z) : null
    if (spots) seconds = between(5, 80)
    if (!spots) {
      if (still && p.kind !== 'one' && p.kind !== 'two') return 0
      const s = { x, z }
      across(node, 0, 1, 0, s)
      s.x += x - node.x
      s.z += z - node.z
      spots = p.list.map((_, i) => ({ x: s.x + 0.7 * i, z: s.z, a: 0 }))
      if (!free(p, spots)) return 0
    }
    // A pair may stand some way off the point chosen for them. Never beside
    // Will as he comes.
    if (t - settled < 0.6 && spots.some((s) => hypot(s.x - eye.x, s.z - eye.z) < 5)) return 0
    p.list = made.rows.map((row, i) => person(row, spots[i].x, spots[i].z, spots[i].a))
    for (const a of p.list) a.party = p
    p.pace = min(...p.list.map((a) => a.pace))
    if (p.kind === 'two' || p.kind === 'three' || p.kind === 'parent') p.pace *= 0.9
    parties.add(p)
    if (seconds) {
      stand(p, spots, p.kind === 'ring' ? 1e9 : seconds)
      if (p.kind === 'play') p.mode = 'play'
    } else if (!setOff(p, node)) {
      drop(p)
      return 0
    } else for (const a of p.list) {
      // Already on their way.
      a.angle = a.face = atan2(p.goal.x - a.x, p.goal.z - a.z)
      a.vx = a.tx = p.pace * sin(a.angle)
      a.vz = a.tz = p.pace * cos(a.angle)
      a.speed = p.pace
    }
    const d = hypot(node.x - eye.x, node.z - eye.z)
    if (d > 60 && t - settled > 1) for (const a of p.list) a.fade = 0
    node.have += p.list.length
    present += p.list.length
    return p.list.length
  }
  // Round someone who sings: a half circle, a pace and a half off.
  function audience(p, node) {
    const turn = 2 * PI * random(), out = [{ x: node.x, z: node.z, a: turn }]
    p.x = node.x
    p.z = node.z
    for (let i = 1; i < p.list.length; i++) {
      const row = i % 2, a = turn + (i / (p.list.length - 1) - 0.55) * 2.5 + 0.15 * (random() - 0.5), r = 1.55 + 0.62 * row + 0.15 * random()
      out.push({ x: node.x + r * sin(a), z: node.z + r * cos(a), a: a + PI })
    }
    return free(p, out)
  }
  function populate(limit, ms) {
    const until = performance.now() + ms
    const list = scan ? scan.list : region
    for (let tries = 0; tries < limit && present < wanted - 0.5; tries++) {
      let total = 0, node = null
      for (const p of list) {
        const w = max(0, p.want - p.have + 0.15) * p.want
        total += w
        if (random() * total < w) node = p
      }
      if (!node) return
      const arriving = t - settled < 0.6
      // Nobody turns up where he can see them. When he has only just come,
      // the street is full already, with a clear space about him.
      if (arriving ? hypot(node.x - eye.x, node.z - eye.z) < 6 : !unseen(node.x, node.z)) continue
      const market = node.busy > 1.65 ? 0.46 : node.busy > 1 ? 0.34 : 0.2
      arrive(node, random() < (node.room < 2.6 ? 0.5 : 1) * market)
      if (performance.now() > until) return
    }
  }
  // Too many for the hour, or for where Will has come to. Those he cannot
  // see are gone; the others set off home, away from him, and are gone when
  // he loses sight of them. `now` is for when he has only just come.
  function thin(now) {
    let over = present - 1.12 * wanted - 2
    for (const p of [...parties]) {
      const a = p.list[0], d = hypot(a.x - eye.x, a.z - eye.z)
      const far = d > span.fill + 8
      if (!far && over <= 0 && !p.home) continue
      const held = p.list.some((q) => q.guest)
      if (far || (now ? !p.list.some((q) => q.guest && engaged(q.guest)) : !held && p.list.every((q) => unseen(q.x, q.z)))) {
        present -= p.list.length
        over -= p.list.length
        drop(p)
      } else if (!p.home) {
        over -= p.list.length
        leave(p)
      }
    }
  }
  function leave(p) {
    if (p.kind === 'ring') {
      // The singer has done, and the listeners go their own ways.
      for (const a of p.list.splice(1)) {
        const own = { ...p, kind: 'one', list: [a], goal: { x: a.x, z: a.z }, side: between(-1, 1), pace: a.pace, site: null }
        a.party = own
        parties.add(own)
        own.home = true
        own.until = t + between(0, 9)
      }
      p.kind = 'one'
    }
    if (p.mode === 'play') {
      p.mode = 'stand'
      for (const a of p.list) a.spot = { x: a.x, z: a.z, a: a.angle }
    }
    p.home = true
    if (p.mode === 'stand') p.until = min(p.until, t + between(0, 14))
  }

  // ---- What someone does next, some times a second.
  function think(a) {
    const p = a.party, lead = p.list[0], me = a.guest || a
    let wx = 0, wz = 0, still = false
    if (p.mode === 'walk') {
      if (a === lead) {
        lay(p, me)
        const dx = p.goal.x - me.x, dz = p.goal.z - me.z, d = hypot(dx, dz) || 1
        // Do not run ahead of the others.
        let pace = p.pace
        for (const q of p.list) if (q !== a && hypot(q.x - me.x, q.z - me.z) > 2.6) pace *= 0.6
        wx = (dx / d) * pace
        wz = (dz / d) * pace
      } else {
        const l = lead.guest || lead, i = p.list.indexOf(a)
        let back = 0, side = 0
        if (p.kind === 'train') back = 1.25 * i
        else side = i % 2 ? 0.64 : -0.64
        if (p.kind === 'parent') back = 0.15
        let x = me.x, z = me.z
        for (const k of [0, 1]) {
          x = l.x - p.hx * back - p.hz * side
          z = l.z - p.hz * back + p.hx * side
          if (ways.clear(x, z)) break
          back = 1.05 * i
          side = 0
        }
        const v = min(1.4, hypot(l.vx, l.vz))
        wx = p.hx * v + (x - me.x) * 1.3
        wz = p.hz * v + (z - me.z) * 1.3
        const s = hypot(wx, wz), most = max(0.6, 1.35 * p.pace)
        if (s > most) {
          wx *= most / s
          wz *= most / s
        }
        if (s < 0.12) wx = wz = 0
      }
      a.act = 'walk'
    } else if (p.mode === 'play') [wx, wz] = romp(a, p, me)
    else {
      const s = a.spot, dx = s.x - me.x, dz = s.z - me.z, d = hypot(dx, dz)
      still = d < (a.still ? 0.42 : 0.16)
      if (!still) {
        const v = min(p.pace, 0.3 + 1.5 * d) / d
        wx = dx * v
        wz = dz * v
        a.act = 'walk'
        // Shut out of the place: take it where they are.
        if (d < 1.5 && t - (a.since ??= t) > 6) Object.assign(s, { x: me.x, z: me.z })
      } else {
        a.since = undefined
        a.face = s.a
        a.act = doing(a, p)
      }
      if (t > p.until && a === lead) {
        if (p.home || p.kind === 'one' || p.kind === 'two' || p.kind === 'three' || p.kind === 'train' || p.kind === 'parent') {
          const node = ways.at(floor(me.x / square), floor(me.z / square)) || p.to
          if (!setOff(p, node)) p.until = t + 20
        } else p.until = t + 60
      }
    }
    a.still = still
    let room = steer(a, me, wx, wz)
    a.tx = room[0]
    a.tz = room[1]
    // What the town's own solver is to do with a guest.
    const speed = hypot(a.tx, a.tz)
    if (a.guest) {
      const moving = speed > 0.15
      a.goal.x = moving ? me.x + (a.tx / speed) * 1.9 : me.x
      a.goal.z = moving ? me.z + (a.tz / speed) * 1.9 : me.z
      a.going = moving ? max(0.35, speed) : 0
      a.facing.x = moving ? a.goal.x : me.x + 2 * sin(a.face)
      a.facing.z = moving ? a.goal.z : me.z + 2 * cos(a.face)
    }
    a.action = still ? a.act : speed > 0.2 ? 'walk' : 'idle'
    if (!still) a.gaze = p.kind === 'two' || p.kind === 'three' ? glance(a, p) : 0.5 * sin(t * 0.31 + a.index * 1.7) * (sin(t * 0.17 + a.index) > 0.3 ? 1 : 0)
  }
  // Companions look across to each other as they walk.
  function glance(a, p) {
    const i = p.list.indexOf(a), beat = floor(t / 3.1 + a.index * 0.37) % 3
    return beat === 0 ? (i % 2 ? 1 : -1) * 0.75 : 0
  }
  // Keep a walking party on its way.
  function lay(p, me) {
    const dx = p.goal.x - me.x, dz = p.goal.z - me.z
    if (hypot(dx, dz) < 1.3 || (dx * p.hx + dz * p.hz < 0 && dx * dx + dz * dz < 16)) {
      if (!advance(p)) setOff(p, p.to, -p.hx, -p.hz)
      p.look = t + 0.4
    } else if (t > p.look) {
      p.look = t + 0.7
      // Straight to the point after this one, if the way there is clear.
      const { from, to, hx, hz } = p, x = p.goal.x, z = p.goal.z
      if (hypot(dx, dz) < 7 && advance(p) && !ways.line(me.x, me.z, p.goal.x, p.goal.z)) Object.assign(p, { from, to, hx, hz, goal: { x, z } })
    }
    if (hypot(me.x - p.sx, me.z - p.sz) > 0.5) {
      p.sx = me.x
      p.sz = me.z
      p.stuck = t
    } else if (t - p.stuck > 2.4) {
      p.stuck = t
      p.side = between(-1, 1)
      const node = ways.at(floor(me.x / square), floor(me.z / square)) || p.to
      setOff(p, node, random() < 0.6 ? p.hx : -p.hx, random() < 0.6 ? p.hz : -p.hz)
    }
    if (t > p.until && p.passed > 1 && !p.home) pause(p)
  }
  // Children: one runs, the others after, and now and then they stop.
  function romp(a, p, me) {
    const lead = p.list[0].guest || p.list[0]
    a.act = 'laugh'
    if (p.rest > t) {
      a.face = atan2(p.x - me.x, p.z - me.z)
      return [0, 0]
    }
    if (a === p.list[0]) {
      if (!p.run || hypot(p.run.x - me.x, p.run.z - me.z) < 0.9 || t > p.run.until) {
        if (random() < 0.3) p.rest = t + between(1.5, 6)
        for (let i = 0; i < 6; i++) {
          const u = 2 * PI * random(), r = between(3, 8), x = p.x + r * sin(u), z = p.z + r * cos(u)
          if (!ways.clear(x, z) || !ways.line(me.x, me.z, x, z)) continue
          p.run = { x, z, until: t + 6 }
          break
        }
        if (!p.run) return [0, 0]
      }
      const dx = p.run.x - me.x, dz = p.run.z - me.z, d = hypot(dx, dz) || 1
      return [(2.5 * dx) / d, (2.5 * dz) / d]
    }
    const dx = lead.x - 0.4 * lead.vx - me.x, dz = lead.z - 0.4 * lead.vz - me.z, d = hypot(dx, dz) || 1
    const v = d < 1.1 ? 0 : min(2.7, 1.6 * (d - 0.8))
    return [(v * dx) / d, (v * dz) / d]
  }
  function doing(a, p) {
    const i = p.list.indexOf(a), n = p.list.length
    if (p.kind === 'ring') {
      a.gaze = i ? 0.25 * sin(0.4 * t + a.index) : 0.6 * sin(0.5 * t)
      return i ? (floor(t / 7 + a.index * 0.61) % 5 === 0 ? 'laugh' : 'listen') : 'call'
    }
    const turn = floor(t / 4.3 + p.seed)
    if (p.site) {
      a.gaze = 0
      if (n > 1 && turn % 3 === i) {
        a.gaze = i ? 0.7 : -0.7
        return 'talk'
      }
      return (turn + i) % 7 === 0 ? 'point' : 'browse'
    }
    if (n === 1) {
      const k = floor(t / 3.7 + a.index * 0.43)
      a.gaze = 0.95 * sin(k * 2.7 + a.index)
      return 'idle'
    }
    // One speaks, the others turn to them.
    const speaker = turn % n
    if (i === speaker) {
      a.gaze = 0.2 * sin(t + a.index)
      return (turn * 7 + p.seed) % 9 === 0 ? 'point' : 'talk'
    }
    const to = p.list[speaker], me = a.guest || a, o = to.guest || to
    a.gaze = max(-0.9, min(0.9, turnOf(atan2(o.x - me.x, o.z - me.z) - a.face)))
    return (turn * 5 + i) % 6 === 0 ? 'laugh' : 'listen'
  }

  // ---- Keeping clear of one another, of carts and of walls.
  const out = [0, 0]
  function steer(a, me, wx, wz) {
    let fx = 0, fz = 0
    const w = hypot(wx, wz), p = a.party
    beside(me.x, me.z, 2.9, (q) => {
      if (q === a || q === a.guest) return
      const mind = q.mind || q, mate = mind.party === p
      // The town's solver keeps its own people apart.
      if (a.guest && q.index < 4096) return
      const rx = q.x - me.x, rz = q.z - me.z, d = hypot(rx, rz) || 0.01
      const keep = a.r + (q.r || 0.25) + (mate ? 0.04 : q.index === 0 ? 0.4 : 0.2)
      if (d < keep) {
        const k = (a.still ? 0.5 : 1.7) * (1 - d / keep)
        fx -= (rx / d) * k
        fz -= (rz / d) * k
      }
      if (!w || mate) return
      const ux = wx - (q.vx || 0), uz = wz - (q.vz || 0), s2 = ux * ux + uz * uz
      const near = rx * ux + rz * uz
      if (s2 < 0.02 || near <= 0) return
      const when = near / s2
      if (when > 2.7) return
      let mx = rx - ux * when, mz = rz - uz * when, m = hypot(mx, mz)
      if (m >= keep) return
      // Dead ahead: each passes on their own right.
      if (m < 0.08) {
        mx = wz
        mz = -wx
        m = hypot(mx, mz)
      }
      const k = 1.75 * (1 - min(1, hypot(rx - ux * when, rz - uz * when) / keep) * 0.6) * (1 - when / 2.7) * min(1.6, w)
      fx -= (mx / m) * k
      fz -= (mz / m) * k
    })
    // Not between Will and the eye that looks over his shoulder.
    const will = sim.people[0], lx = eye.x - will.x, lz = eye.z - will.z, l2 = lx * lx + lz * lz
    if (!will.away && l2 > 1 && l2 < 60) {
      const k = max(0.2, min(1.25, ((me.x - will.x) * lx + (me.z - will.z) * lz) / l2))
      const rx = me.x - will.x - k * lx, rz = me.z - will.z - k * lz, d = hypot(rx, rz)
      if (d < 1.15) {
        const s = lz * rx - lx * rz < 0 ? -1 : 1, by = (1.7 * (1.25 - d) * s) / sqrt(l2)
        fx += lz * by
        fz -= lx * by
      }
    }
    for (const m of sim.movers || []) {
      const rx = me.x - m.x, rz = me.z - m.z
      if (abs(rx) > m.l + 6 || abs(rz) > m.l + 6) continue
      const c = cos(m.a), n = sin(m.a), u = rx * c - rz * n, v = rx * n + rz * c
      const ahead = m.l + 0.8 + 3 * max(0, m.speed || 0), wide = m.w + 0.75
      if (v < -m.l - 0.8 || v > ahead || abs(u) > wide) continue
      const s = u < 0 ? -1 : 1, k = 1.6 * (1.15 - abs(u) / wide)
      fx += c * s * k
      fz -= n * s * k
      a.still = false
    }
    let x = wx + fx, z = wz + fz
    if (a.still && hypot(fx, fz) < 0.35) {
      out[0] = out[1] = 0
      return out
    }
    const most = max(0.5, w * 1.2), s = hypot(x, z)
    if (s > most) {
      x *= most / s
      z *= most / s
    }
    // Turn along a wall rather than into it.
    const v = hypot(x, z)
    if (v > 0.1) {
      const step = min(0.75, 0.3 + 0.4 * v)
      if (!ways.clear(me.x + (x / v) * step, me.z + (z / v) * step))
        for (const turn of [0.6, -0.6, 1.1, -1.1, 1.7, -1.7]) {
          const c = cos(turn), n = sin(turn), i = c * x - n * z, j = n * x + c * z
          if (!ways.clear(me.x + (i / v) * step, me.z + (j / v) * step)) continue
          x = i * 0.8
          z = j * 0.8
          break
        }
    }
    out[0] = x
    out[1] = z
    return out
  }
  // Two bodies too close: this one gives half the ground, a step at a time
  // (`move`).
  function part(a) {
    let dx = 0, dz = 0
    a.px = a.pz = 0
    beside(a.x, a.z, 0.5, (q) => {
      if (q === a) return
      const rx = a.x - q.x, rz = a.z - q.z, d = hypot(rx, rz)
      if (d >= 0.47) return
      const k = (q.index < 4096 ? 1 : 0.5) * (0.47 - d)
      if (d > 0.01) {
        dx += (rx / d) * k
        dz += (rz / d) * k
        // Nor may they go on walking into one another.
        const into = -(a.tx * rx + a.tz * rz) / d
        if (into > 0) {
          a.tx += (rx / d) * into
          a.tz += (rz / d) * into
        }
      } else dx += 0.1 * (a.index % 2 ? 1 : -1)
    })
    if ((dx || dz) && ways.clear(a.x + dx, a.z + dz)) {
      a.px = dx
      a.pz = dz
    }
  }
  // Off the open ground, by a stall set up or a cart drawn in: back to it.
  function recover(a) {
    for (let r = 0.5; r < 6; r += 0.5) for (let k = 0; k < 12; k++) {
      const u = (k * PI) / 6 + r, x = a.x + r * sin(u), z = a.z + r * cos(u)
      if (!ways.clear(x, z)) continue
      a.tx = 1.2 * sin(u)
      a.tz = 1.2 * cos(u)
      return
    }
  }
  function move(a, dt) {
    const k = 1 - exp(-5.5 * dt)
    a.vx += (a.tx - a.vx) * k
    a.vz += (a.tz - a.vz) * k
    if (abs(a.vx) + abs(a.vz) < 0.02) {
      a.vx = a.vz = 0
      a.speed *= 1 - k
    } else {
      const x = a.x, z = a.z, nx = x + a.vx * dt, nz = z + a.vz * dt
      if (ways.clear(nx, nz) || !ways.clear(x, z)) {
        a.x = nx
        a.z = nz
      } else if (ways.clear(nx, z)) {
        a.x = nx
        a.vz = 0
      } else if (ways.clear(x, nz)) {
        a.z = nz
        a.vx = 0
      } else a.vx = a.vz = 0
      a.speed += (hypot(a.x - x, a.z - z) / max(dt, 1e-4) - a.speed) * min(1, 12 * dt)
    }
    if (a.px || a.pz) {
      const d = hypot(a.px, a.pz), step = min(1, (0.9 * dt) / d), x = a.x + a.px * step, z = a.z + a.pz * step
      if (ways.clear(x, z)) {
        a.x = x
        a.z = z
      }
      a.px *= 1 - step
      a.pz *= 1 - step
    }
    const to = hypot(a.vx, a.vz) > 0.25 ? atan2(a.vx, a.vz) : a.face
    const off = turnOf(to - a.angle), most = 3.8 * dt
    a.angle += max(-most, min(most, off * (1 - exp(-7 * dt))))
  }

  // ---- Near Will: a guest of the town and back.
  function raise(a) {
    const row = a.row
    row.stops = [{ x: a.x, z: a.z, a: a.angle, seconds: 1, action: 'idle' }]
    row.loaded = a.loaded
    const g = host.admit(row, a)
    if (!g) return false
    Object.assign(g, { x: a.x, z: a.z, vx: a.vx, vz: a.vz, angle: a.angle, speed: a.speed, phase: a.phase, action: a.action, mind: a, look: a.gaze })
    a.guest = g
    light.splice(light.indexOf(a), 1)
    host.hand?.(a, g)
    return true
  }
  function lower(a, leaving = false) {
    const g = a.guest
    a.guest = null
    if (!g.gone) {
      Object.assign(a, { x: g.x, z: g.z, vx: g.vx, vz: g.vz, tx: g.vx, tz: g.vz, angle: g.angle, speed: g.speed, phase: g.feet?.phase ?? g.phase, loaded: g.loaded })
      if (!leaving) host.hand?.(g, a)
      host.dismiss(g)
    }
    if (!leaving) light.push(a)
  }
  // Someone with things on the ground stays in the town until they are up.
  const engaged = (g) => g.order || g.react || g.stay > sim.clock || g.speech?.until > sim.clock || g.shock || g.dropped || host.engaged?.(g)
  function exchange(limit) {
    const will = sim.people[0]
    let guests = 0, last = null, lastAt = 0
    for (const a of [...all]) {
      if (!a.guest) continue
      if (a.guest.gone) {
        // The town sent them home: they are done here.
        a.party.list.splice(a.party.list.indexOf(a), 1)
        a.gone = true
        all.splice(all.indexOf(a), 1)
        if (!a.party.list.length) parties.delete(a.party)
        else if (a.party.mode === 'stand' && a.party.kind !== 'ring') a.party.until = min(a.party.until, t + 4)
        continue
      }
      const d = hypot(a.guest.x - will.x, a.guest.z - will.z), held = engaged(a.guest)
      if ((will.away || d > span.leave) && !held) lower(a)
      else {
        guests++
        if (!held && d > lastAt) {
          last = a
          lastAt = d
        }
      }
    }
    if (will.away) return
    const near = []
    for (const a of light) {
      const d = hypot(a.x - will.x, a.z - will.z)
      if (d < span.near) near.push([d, a])
    }
    near.sort((p, q) => p[0] - q[0])
    // With the guests all taken, somebody much nearer has the place of the
    // one farthest off.
    if (guests >= span.guests && near.length && last && near[0][0] + 1.5 < lastAt) {
      lower(last)
      guests--
    }
    for (const [, a] of near.slice(0, min(limit, span.guests - guests))) if (!raise(a)) return
  }

  // ---- A frame. `at` is where the street is seen from and { dx, dz } the
  // way that eye is turned.
  let nextCount = 0, nextFill = 0
  function update(dt, at, turned) {
    dt = min(dt, 0.1)
    t += dt
    ways.tick(t, at.x, at.z)
    eye.x = at.x
    eye.z = at.z
    if (turned) {
      eye.dx = turned.dx
      eye.dz = turned.dz
    }
    if (host.hour() !== hour) {
      hour = host.hour()
      ways.forget()
      houses.clear()
      centre = ''
      nextCount = 0
      if (settled < 0) settled = t
    }
    // Will has been set down somewhere else.
    if (hypot(at.x - lastX, at.z - lastZ) > 30) {
      settled = t
      nextCount = 0
      for (const p of parties) if (p.list.every((a) => hypot(a.x - at.x, a.z - at.z) > span.fill)) drop(p)
    }
    lastX = at.x
    lastZ = at.z
    const arriving = t - settled < 0.6
    survey(arriving ? 5 : 0.7)
    if (t >= nextCount) {
      nextCount = t + (arriving ? 0.05 : 0.7)
      count()
      thin(arriving)
    }
    gather()
    for (const a of light) {
      if (a.fade < 1) a.fade = min(1, a.fade + 1.4 * dt)
      if (t < a.next) continue
      const d = hypot(a.x - at.x, a.z - at.z)
      a.next = t + (d < 30 ? 0.09 : d < 70 ? 0.15 : 0.26) * (0.9 + 0.2 * ((a.index * 0.618) % 1))
      // Streets go on being built after people are in them, so now and then
      // each makes sure of the very spot.
      a.asked ??= t + 2 * ((a.index * 0.618) % 1)
      let caught = false
      if (t > a.asked) {
        a.asked = t + 2
        caught = !host.fits(a.x, a.z)
        if (caught) ways.stale(a.x, a.z)
      }
      if (caught || !ways.clear(a.x, a.z)) {
        recover(a)
        a.still = false
        if (a.spot) Object.assign(a.spot, { x: a.x + a.tx, z: a.z + a.tz })
      }
      else think(a)
      part(a)
    }
    for (const a of light) move(a, dt)
    for (const a of all) {
      const g = a.guest
      if (!g) continue
      a.x = g.x
      a.z = g.z
      a.vx = g.vx
      a.vz = g.vz
      a.speed = g.speed
      a.angle = g.angle
      if (t < a.next) continue
      a.next = t + 0.08
      think(a)
    }
    if (arriving) populate(500, 5)
    else if (t >= nextFill) {
      nextFill = t + 0.05
      populate(6, 0.5)
    }
    exchange(arriving ? 8 : 1)
  }

  return {
    update,
    // Those who are not guests now, for the drawing.
    get people() {
      return light
    },
    get everyone() {
      return all
    },
    parties, ways, unseen, sight, hides,
    // Put everyone away: the place is being left.
    clear() {
      for (const p of [...parties]) drop(p)
      settled = -1
      hour = -1
      lastX = Infinity
    },
    counts: () => ({ wanted, present, here: all.length, guests: all.length - light.length, points: region.length, tiles: ways.size() }),
  }
}
