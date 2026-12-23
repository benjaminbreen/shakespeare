// What happens when the people of the surveyed streets meet each other
// and the street: small rules on the town engine's speech, pairs and
// commotions (population.js), and on stir.js for what other layers do.
// Nothing here is scripted; each rule looks at who is near and acts.
//
//   cutpurse   works a crowd; the victim may notice and raise the cry,
//              and bystanders, the watch and Will may give chase
//   noise      people start, look, and talk of it afterwards
//   fall       helpers or laughter, by rank and humour
//   spill      boys and beggars grab what rolled, the owner scolds
//   ball       apprentices kick it about until someone drives them off
//   fight      a ring of watchers, and the watch to part them
//   quarrel    two hawkers at one pitch, until one moves on
//   passing    acquaintances stop to talk; the lesser give way to the
//              gentry and uncover, and step aside for carts
//
// A person's current act is `s.street.act`, read by `plan` every step.
const { hypot, sin, cos, atan2, min, max, floor, PI } = Math

export function rules(api) {
  const { host, live, book, standing, stir, open, unseen, admit, dismiss, row, keep, toward, random } = api
  const { world } = host
  const sim = world.sim
  const pick = (list) => list[floor(random() * list.length)]
  const rank = (s) => standing[s.street.rank] ?? 1
  const young = (s) => ['boy', 'girl', 'errand', 'apprentice'].includes(s.street.kind)
  const watch = (s) => ['watchman', 'constable', 'bellman'].includes(s.street.kind)
  const say = (s, line, action = 'talk', priority = 3, to = null) => world.speak(s, line, 'street', action, 2.8, priority, to)
  const near = (x, z, r, test) => {
    const out = []
    for (const p of live.values()) if (!p.away && hypot(p.x - x, p.z - z) < r && (!test || test(p))) out.push(p)
    return out.sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))
  }
  const act = (s, kind, until, fields = {}) => {
    s.street.act = { kind, until, ...fields }
    s.order = null
    s.stay = 0
  }
  const free = (s) => !s.street.act && !s.busy
  // Remembered happenings, for talk afterwards: { kind, x, z, t, heard }.
  const news = []
  const heard = (kind, x, z, r, t) => news.push({ kind, x, z, t, until: t + 40, heard: new Set(near(x, z, r).map((p) => p.id)) })

  // The cutpurse, the victim and the chase.
  let theft = null
  // Those who stand about in a press: a ballad ring, the Exchange, buyers
  // at a market.
  const crowded = new Set(['listener', 'merchant', 'customer', 'cookmaid', 'idler'])
  function crowd() {
    const will = world.will
    let best = null
    for (const p of live.values()) {
      const k = p.street.kind
      if (!crowded.has(k) && k !== 'ballad' && k !== 'seller' && k !== 'sellerwife') continue
      if (hypot(p.x - will.x, p.z - will.z) > 50) continue
      const around = near(p.x, p.z, 5, (q) => crowded.has(q.street.kind))
      if (around.length >= 3 && (!best || around.length > best.length)) best = around
    }
    return best
  }
  function prowl(t) {
    if (theft || world.period !== 0) return
    if (prowl.next > t) return
    prowl.next = t + 6
    const people = crowd()
    if (!people) return
    const victim = people[floor(random() * people.length)]
    // He comes from out of sight.
    const { graph } = api.posts()
    const from = graph.around(victim.x, victim.z, 22, 45).find((n) => unseen(n.x, n.z) && open(n.x, n.z, 0.3))
    if (!from) return
    const seed = floor(random() * 1e6)
    const r = row({ key: 'cutpurse/' + seed, seed, kind: 'cutpurse', x: from.x, z: from.z, a: 0, extra: { goal: { x: from.x, z: from.z } } })
    const thief = admit(r)
    if (!thief) return
    theft = { thief, victim, stage: 'approach', t, chasers: [] }
    act(thief, 'stalk', t + 60, { target: victim })
  }
  prowl.next = 0
  function fleeFrom(thief, x, z) {
    // Away from the cry, down the narrowest way there is.
    const { graph } = api.posts()
    let best = null,
      score = -Infinity
    for (const n of graph.around(thief.x, thief.z, 25, 60)) {
      const away = (n.x - thief.x) * (thief.x - x) + (n.z - thief.z) * (thief.z - z)
      const s = away / (hypot(n.x - thief.x, n.z - thief.z) * hypot(thief.x - x, thief.z - z) + 1e-6) + (n.width < 3.5 ? 0.5 : 0)
      if (s > score) {
        score = s
        best = n
      }
    }
    return best ? { x: best.x, z: best.z } : { x: thief.x + (thief.x - x) * 3, z: thief.z + (thief.z - z) * 3 }
  }
  function raise(t) {
    const { thief, victim } = theft
    theft.stage = 'chase'
    theft.t = t
    say(victim, pick(book.shout.thief), 'scold', 6)
    act(victim, 'gawp', t + 5, { target: thief, action: 'point' })
    act(thief, 'flee', t + 30, { goal: fleeFrom(thief, victim.x, victim.z), pace: 3.6 })
    stir.emit({ kind: 'chase', x: victim.x, z: victim.z, t, r: 25, by: victim.id, target: thief.id })
    stir.emit({ kind: 'noise', x: victim.x, z: victim.z, t, r: 18, loud: 0.6, by: victim.id })
    world.fuss(victim, 9, [thief])
    heard('chase', victim.x, victim.z, 20, t)
    // Bystanders give chase by their humour; the watch always does.
    for (const p of near(victim.x, victim.z, 30, (q) => q !== thief && q !== victim && !q.street.follow)) {
      const d = hypot(p.x - victim.x, p.z - victim.z)
      const k = p.street.kind
      // A stallholder who sees it cries it too, and keeps the stall.
      if ((k === 'seller' || k === 'sellerwife') && d < 12) {
        say(p, pick(book.shout.stallThief), 'scold', 5)
        act(p, 'gawp', t + 4, { target: thief, action: 'point' })
        continue
      }
      const keen = watch(p) ? 1 : d > 15 || rank(p) >= 6 || p.d.female || k === 'boy' || k === 'girl' ? 0 : p.humour === 'bold' || p.humour === 'quick' ? 0.75 : 0.3
      if (random() < keen) {
        theft.chasers.push(p)
        act(p, 'chase', t + 22, { target: thief, pace: 3.1 + 0.6 * random(), shout: t + 0.5 + random() * 2 })
      } else if (d < 14) act(p, 'gawp', t + 3 + random() * 3, { target: thief, action: random() < 0.6 ? 'point' : 'startle' })
    }
  }
  function caught(t, by) {
    const { thief, victim } = theft
    theft.stage = 'dropped'
    say(thief, pick(book.shout.drop), 'startle', 6)
    act(thief, 'flee', t + 20, { goal: fleeFrom(thief, by.x, by.z), pace: 4 })
    stir.emit({ kind: 'noise', x: thief.x, z: thief.z, t, r: 10, loud: 0.3, by: thief.id })
    // The purse goes back to its owner.
    const bearer = by === world.will ? null : by
    for (const c of theft.chasers) if (c !== bearer && c.street.act?.kind === 'chase') act(c, 'gawp', t + 2, { target: thief, action: 'scold' })
    if (bearer) act(bearer, 'return', t + 25, { target: victim })
    else {
      victim.memory.favour++
      world.deed?.({ what: 'chase', who: victim })
      keep()
      say(victim, 'God bless you, sir! My purse again!', 'bow', 6, world.will)
    }
  }
  function chase(t) {
    if (!theft) return
    const { thief, victim } = theft
    if (thief.away || !live.has(thief.id)) {
      theft = null
      return
    }
    const will = world.will
    if (theft.stage === 'approach') {
      if (victim.away) {
        act(thief, 'flee', t + 20, { goal: fleeFrom(thief, thief.x, thief.z + 1), pace: 1.3 })
        theft.stage = 'gone'
        return
      }
      // Close enough to reach, or as close as the crowd allows.
      const d = hypot(thief.x - victim.x, thief.z - victim.z)
      if (d < 1.5 || (d < 3.2 && t - theft.t > 15) || (d < 4.5 && t - theft.t > 30)) {
        theft.stage = 'lift'
        theft.t = t
      } else if (t - theft.t > 70) theft.stage = 'gone'
      return
    }
    if (theft.stage === 'lift') {
      if (t - theft.t < 2.4) return
      // Does the victim feel it?
      const sharp = victim.humour === 'quick' ? 0.75 : victim.humour === 'proud' ? 0.35 : 0.5
      if (random() < (theft.sure ?? sharp)) raise(t)
      else {
        theft.stage = 'gone'
        theft.t = t
        victim.street.robbed = t + 15 + random() * 10
        act(thief, 'flee', t + 30, { goal: fleeFrom(thief, victim.x, victim.z), pace: 1.25 })
      }
      return
    }
    if (theft.stage === 'chase') {
      let nearest = Infinity
      for (const c of theft.chasers) {
        if (c.away || c.street.act?.kind !== 'chase') continue
        const d = hypot(c.x - thief.x, c.z - thief.z)
        if (d < nearest) nearest = d
        if (d < 1.3) return caught(t, c)
        if (c.street.act.shout < t) {
          c.street.act.shout = t + 4 + random() * 4
          say(c, pick(book.shout.chase), 'point', 4)
        }
      }
      if (hypot(will.x - thief.x, will.z - thief.z) < 1.25) return caught(t, will)
      const act0 = thief.street.act
      if (act0 && hypot(thief.x - act0.goal.x, thief.z - act0.goal.z) < 2) act0.goal = fleeFrom(thief, victim.x, victim.z)
      // Away clear: too far ahead, or round a corner out of sight.
      if ((nearest > 16 && t - theft.t > 4) || t - theft.t > 24) {
        theft.stage = 'gone'
        theft.t = t
        for (const c of theft.chasers) if (c.street.act?.kind === 'chase') {
          act(c, 'gawp', t + 2.5, { target: thief, action: 'scold' })
          if (random() < 0.5) say(c, pick(book.shout.away), 'scold', 3)
        }
      }
      return
    }
    // Gone: put him away once he is out of sight.
    if ((theft.stage === 'gone' || theft.stage === 'dropped') && (unseen(thief.x, thief.z) || t - theft.t > 30)) {
      dismiss(thief)
      theft = null
      // A cutpurse does not work the same street twice in an hour.
      prowl.next = t + 120 + random() * 180
    }
  }

  // Ball, spill, noise, fall and fight from any layer.
  let ball = null,
    ballRest = 0
  function heardStir(e) {
    const t = sim.clock
    if (e.kind === 'noise') {
      const r = e.r ?? 6 + 14 * (e.loud ?? 0.5)
      pending.push(() => {
        world.fuss(e, min(r, 12), [])
        heard('noise', e.x, e.z, r, t)
        if (e.by === 'will' && (e.loud ?? 0.5) > 0.35)
          for (const p of near(e.x, e.z, 4)) {
            p.memory.wrong++
            say(p, pick(book.known.wrong), 'scold', 3, world.will)
          }
      })
    } else if (e.kind === 'spill') pending.push(() => spill(e, t))
    else if (e.kind === 'fall') pending.push(() => fall(e, t))
    else if (e.kind === 'fight') pending.push(() => fight(e, t))
    else if (e.kind === 'ball') {
      // A game in play only learns where the ball now is.
      if (ball?.play) Object.assign(ball, { x: e.x, z: e.z, vx: e.vx || 0, vz: e.vz || 0, t, by: e.by })
      else if (t >= ballRest) {
        ball = { x: e.x, z: e.z, vx: e.vx || 0, vz: e.vz || 0, t, by: e.by }
        pending.push(() => kickabout(t))
      }
    } else if (e.kind === 'chase' && !live.has(e.by) && !live.has(e.target)) {
      // A dog after a cat, a boy after a pig: those near stop and point.
      pending.push(() => {
        for (const p of near(e.x, e.z, min(e.r ?? 12, 14), free).slice(0, 5))
          act(p, 'gawp', t + 2 + random() * 2, { target: { x: e.x, z: e.z }, action: young(p) ? 'laugh' : 'point' })
      })
    }
  }
  // Stir listeners must not emit; act on the next tick instead.
  const pending = []
  const off = stir.on(heardStir)

  function spill(e, t) {
    const until = min(e.until ?? t + 15, t + 18)
    const grabbers = near(e.x, e.z, 18, (p) => free(p) && (young(p) || p.street.rank === 'vagrant')).slice(0, 3)
    for (const [i, p] of grabbers.entries()) {
      const a = (i * 2.1) + random()
      act(p, 'grab', until, { goal: { x: e.x + sin(a) * 0.7, z: e.z + cos(a) * 0.7 }, said: false })
    }
    // The owner, or the nearest householder, scolds them.
    const owner = live.get(e.by) || near(e.x, e.z, 10, (p) => free(p) && !young(p) && p.street.rank !== 'vagrant')[0]
    if (owner && grabbers.length) act(owner, 'scold', t + 5, { target: grabbers[0], line: pick(book.shout.scold), at: t + 1.5 })
    if (e.by === 'will' && owner) owner.memory.wrong++
  }
  function fall(e, t) {
    const who = live.get(e.who) || (e.who === 'will' ? world.will : null)
    const at = who || e
    const high = who && who !== world.will && rank(who) >= 6
    let helpers = 0
    for (const p of near(at.x, at.z, 10, (q) => q !== who && free(q))) {
      const kind = p.street.kind
      const laughs = !high && (young(p) || p.humour === 'merry') && random() < 0.7
      if (!laughs && helpers < 2 && hypot(p.x - at.x, p.z - at.z) < 8 && p.humour !== 'proud' && kind !== 'cutpurse') {
        helpers++
        act(p, 'help', t + 6, { target: at, said: false })
      } else if (laughs) {
        act(p, 'gawp', t + 3, { target: at, action: 'laugh' })
        if (random() < 0.4) say(p, pick(book.shout.laugh), 'laugh', 3)
      } else act(p, 'gawp', t + 2.5, { target: at, action: 'startle' })
    }
    if (who && who !== world.will) {
      who.street.fell = t
      who.street.pushed = e.by === 'will'
    }
    heard('fall', at.x, at.z, 12, t)
  }
  function fight(e, t) {
    const watchers = near(e.x, e.z, 14, free).slice(0, 6)
    for (const [i, p] of watchers.entries()) {
      const a = (i / watchers.length) * 2 * PI
      act(p, 'ring', t + 12, { goal: { x: e.x + sin(a) * 3, z: e.z + cos(a) * 3 }, target: e, action: young(p) ? 'laugh' : 'point' })
    }
    for (const p of near(e.x, e.z, 35, watch).slice(0, 2)) {
      act(p, 'chase', t + 12, { target: { x: e.x, z: e.z }, pace: 2.2, shout: t + 1 })
      say(p, 'Keep the Queen’s peace there!', 'scold', 4)
    }
    heard('fight', e.x, e.z, 16, t)
  }
  function kickabout(t) {
    if (!ball || ball.play || world.period !== 0) return
    ball.play = true
    ball.from = t
    ball.next = t + 0.6
    let n = 0
    for (const p of near(ball.x, ball.z, 20, (q) => free(q) && (young(q) || q.street.kind === 'journeyman'))) {
      if (n >= 4) break
      const keen = p.humour === 'merry' || p.humour === 'bold' ? 0.8 : 0.35
      if (random() > keen) continue
      n++
      act(p, 'kick', t + 30, { said: t + random() * 3 })
    }
    if (!n) ball.play = false
  }
  function ballTick(t) {
    if (!ball?.play) return
    // Between kicks the ball rolls on and slows.
    const age = t - ball.t
    const k = (1 - Math.exp(-1.5 * age)) / 1.5
    const bx = ball.x + ball.vx * k,
      bz = ball.z + ball.vz * k
    const players = [...live.values()].filter((p) => p.street.act?.kind === 'kick')
    for (const p of players) {
      p.street.act.goal = { x: bx, z: bz }
      if (p.street.act.said < t) {
        p.street.act.said = t + 5 + random() * 6
        say(p, pick(book.shout.ball), 'laugh', 2)
      }
    }
    // Whoever reaches the ball kicks it on: to another player, to Will if
    // he stands near, or up the street. The ball's keeper moves it.
    if (t >= ball.next && age > 0.35) {
      const at = players.find((p) => hypot(p.x - bx, p.z - bz) < 0.9)
      if (at) {
        const will = world.will
        const to = players.filter((p) => p !== at && hypot(p.x - bx, p.z - bz) > 3.5)
        const dw = will && !will.away ? hypot(will.x - bx, will.z - bz) : 99
        if (dw > 3.5 && dw < 16) to.push(will, will)
        const aim = to.length && random() < 0.75 ? to[floor(random() * to.length)] : null
        const tx = aim ? aim.x : bx + (bx - at.x) * 9 + (random() - 0.5) * 4,
          tz = aim ? aim.z : bz + (bz - at.z) * 9 + (random() - 0.5) * 4
        const far = hypot(tx - bx, tz - bz)
        const way = Math.atan2(tx - bx, tz - bz) + (random() - 0.5) * 0.45
        const v = min(8, max(3.6, 2.6 + far * 0.45))
        stir.emit({ kind: 'kick', x: bx, z: bz, vx: sin(way) * v, vz: cos(way) * v, t, r: 2, by: at.id })
        ball.next = t + 0.9
      }
    }
    // A householder or the watch drives them off after a while.
    const cop = near(bx, bz, 20, watch)[0]
    const elder = cop || (t - ball.from > 14 ? near(bx, bz, 15, (q) => !young(q) && q.street.kind !== 'journeyman' && free(q) && q.street.post)[0] : null)
    if ((elder && players.length) || !players.length || t - ball.from > 40) {
      if (elder && players.length) {
        say(elder, pick(book.shout.drive), 'scold', 5)
        act(elder, 'gawp', t + 3, { target: players[0], action: 'scold' })
      }
      for (const p of players) act(p, 'scatter', t + 3, { goal: { x: p.x + (p.x - bx) * 2, z: p.z + (p.z - bz) * 2 } })
      ball.play = false
      ball = null
      ballRest = t + 20
    }
  }

  // Two hawkers crying at one pitch quarrel until one moves on.
  const quarrels = new Map(),
    blows = []
  function hawkers(t) {
    const criers = [...live.values()].filter((p) => p.street.pitches && p.street.pitch > t && !p.street.act)
    for (let i = 0; i < criers.length; i++)
      for (let j = i + 1; j < criers.length; j++) {
        const a = criers[i],
          b = criers[j]
        if (hypot(a.x - b.x, a.z - b.z) > 7) continue
        const k = a.id < b.id ? a.id + b.id : b.id + a.id
        if (quarrels.get(k) > t) continue
        const lines = pick(book.shout.quarrel)
        // They must be near enough to talk; walk the newcomer over.
        if (hypot(a.x - b.x, a.z - b.z) > 4) {
          world.order(b, { x: a.x + (b.x - a.x) * 2.6 / hypot(a.x - b.x, a.z - b.z), z: a.z + (b.z - a.z) * 2.6 / hypot(a.x - b.x, a.z - b.z) }, a, 'scold', t + 4)
          continue
        }
        if (!world.pair(a, b, lines, 'street', 4)) continue
        quarrels.set(k, t + 90)
        const end = t + lines.length * 3.03 + 0.5
        // The bolder keeps the pitch.
        const grit = (s) => ({ bold: 3, proud: 2, quick: 1.5, wry: 1, merry: 0.5 })[s.humour] + (s.street.seed % 7) / 10
        const loser = grit(a) >= grit(b) ? b : a
        a.street.pitch = b.street.pitch = end + 6
        act(loser, 'leave', end + 8, { from: end })
        // Two bold ones may come to blows.
        if (a.humour === 'bold' && b.humour === 'bold') blows.push({ at: end, a, b })
      }
    for (let i = blows.length - 1; i >= 0; i--) {
      const { at, a, b } = blows[i]
      if (at > t) continue
      blows.splice(i, 1)
      if (!a.away && !b.away) stir.emit({ kind: 'fight', x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, t, r: 12, by: a.id })
    }
  }

  // People passing: acquaintances stop to talk; the lesser make way.
  function passing(t) {
    const walkers = [...live.values()].filter((p) => p.street.path && !p.street.act && p.speed > 0.4)
    for (const p of walkers) {
      for (const q of walkers) {
        if (q === p || q.id < p.id) continue
        const d = hypot(p.x - q.x, p.z - q.z)
        if (d > 2.6) continue
        // Make way for the gentry, and uncover.
        const [low, high] = rank(p) < rank(q) ? [p, q] : [q, p]
        if (rank(high) >= 6 && rank(low) <= 3 && low.street.follow !== high) {
          const side = (low.x - high.x) * cos(high.angle) - (low.z - high.z) * sin(high.angle) > 0 ? 1 : -1
          const g = { x: low.x + cos(high.angle) * side * 1.1, z: low.z - sin(high.angle) * side * 1.1 }
          act(low, 'yield', t + 2.4, { goal: open(g.x, g.z, 0.3) ? g : { x: low.x, z: low.z }, target: high })
          if (random() < 0.5) say(low, pick(book.shout.yield), 'bow', 2, high)
          continue
        }
        // Neighbours of like standing know each other.
        const key = p.id < q.id ? p.id + q.id : q.id + p.id
        if (quarrels.get(key) > t || abs(rank(p) - rank(q)) > 1 || rank(p) >= 6) continue
        quarrels.set(key, t + 300)
        if (random() > 0.3) continue
        world.pair(p, q, pick(p.street?.district === 'country' ? book.countryMeet : book.meet), 'street', 2)
      }
      // Carts and horses: step aside.
      for (const m of sim.movers || []) {
        if (hypot(m.x - p.x, m.z - p.z) > 3.5 || !(m.speed > 0.3)) continue
        const side = (p.x - m.x) * cos(m.a) - (p.z - m.z) * sin(m.a) > 0 ? 1 : -1
        const g = { x: p.x + cos(m.a) * side * 1.3, z: p.z - sin(m.a) * side * 1.3 }
        if (open(g.x, g.z, 0.3)) act(p, 'yield', t + 2, { goal: g, target: m })
      }
    }
  }
  const abs = Math.abs

  // Talk afterwards of what happened.
  function gossip(t) {
    for (let i = news.length - 1; i >= 0; i--) {
      const n = news[i]
      if (n.until < t) {
        news.splice(i, 1)
        continue
      }
      if (t - n.t < 5) continue
      const lines = book.gossip[n.kind]
      if (!lines) continue
      const witnesses = [...live.values()].filter((p) => n.heard.has(p.id) && free(p) && p.cool < t)
      for (const a of witnesses)
        for (const b of witnesses) {
          if (a === b || hypot(a.x - b.x, a.z - b.z) > 4) continue
          if (world.pair(a, b, pick(lines), 'street', 3)) {
            news.splice(i, 1)
            return
          }
        }
    }
  }

  return {
    // An act in hand decides the step; returns false to leave it to the day.
    plan(s, p, t) {
      const a = s.street.act
      if (!a) return false
      if (a.until < t) {
        s.street.act = null
        return false
      }
      const target = a.target
      switch (a.kind) {
        case 'stalk': {
          // Up close behind the victim, as if listening too.
          const v = target
          p.goal = a.goal ??= { x: 0, z: 0 }
          // Close at the victim's shoulder, on the side he comes from.
          const k = 0.75 / max(0.75, hypot(s.x - v.x, s.z - v.z))
          a.goal.x = v.x + (s.x - v.x) * k
          a.goal.z = v.z + (s.z - v.z) * k
          p.goal = toward(s, a.goal, (a.way ??= {}), t)
          p.facing = hypot(s.x - v.x, s.z - v.z) < 3 ? v : p.goal
          p.pace = 1.2
          p.action = hypot(s.x - p.goal.x, s.z - p.goal.z) > 0.5 ? 'walk' : 'listen'
          return true
        }
        case 'flee':
        case 'scatter':
        case 'leave':
          if (a.kind === 'leave' && a.from > t) return false
          if (a.kind === 'leave') {
            s.street.pitch = 0
            s.street.nextPitch = s.street.u + 40
            s.street.act = null
            s.street.hurry = t + 6
            return false
          }
          p.goal = toward(s, a.goal, (a.way ??= {}), t)
          p.facing = p.goal
          p.pace = a.pace || 2.4
          p.action = 'walk'
          return true
        case 'chase':
        case 'return':
          p.goal = toward(s, target, (a.way ??= {}), t)
          p.facing = p.goal
          p.pace = a.pace || 1.6
          p.action = 'walk'
          if (a.kind === 'return' && hypot(s.x - target.x, s.z - target.z) < 1.4) {
            say(s, pick(book.shout.caught), 'bow', 5, target)
            say(target, 'Bless you, neighbour!', 'bow', 4, s)
            s.street.act = null
          }
          return true
        case 'grab': {
          const d = hypot(s.x - a.goal.x, s.z - a.goal.z)
          p.goal = toward(s, a.goal, (a.way ??= {}), t)
          p.facing = a.goal
          p.pace = 2.3
          p.action = d < 0.5 ? 'work' : 'walk'
          if (d < 0.6 && !a.said) {
            a.said = true
            if (random() < 0.5) say(s, pick(book.shout.grab), 'laugh', 3)
          }
          return true
        }
        case 'kick':
          p.goal = a.goal ? toward(s, a.goal, (a.way ??= {}), t) : s
          p.facing = a.goal || s
          p.pace = 2.7
          p.action = 'walk'
          return true
        case 'help': {
          const g = (a.goal ??= { x: 0, z: 0 })
          const k = 0.9 / max(0.9, hypot(s.x - target.x, s.z - target.z))
          g.x = target.x + (s.x - target.x) * k
          g.z = target.z + (s.z - target.z) * k
          p.goal = g
          p.facing = target
          p.pace = 1.8
          const there = hypot(s.x - target.x, s.z - target.z) < 1.3
          p.action = there ? 'bow' : 'walk'
          if (there && !a.said) {
            a.said = true
            say(s, pick(book.shout.help), 'bow', 3, target)
          }
          return true
        }
        case 'scold':
          p.goal = s
          p.facing = target
          p.action = 'scold'
          if (a.at < t && a.line) {
            say(s, a.line, 'scold', 4, target)
            a.line = null
          }
          return true
        case 'ring':
          p.goal = toward(s, a.goal, (a.way ??= {}), t)
          p.facing = target
          p.pace = 1.6
          p.action = hypot(s.x - a.goal.x, s.z - a.goal.z) > 0.5 ? 'walk' : a.action
          return true
        case 'yield':
          p.goal = a.goal
          p.facing = target
          p.pace = 1.4
          p.action = hypot(s.x - a.goal.x, s.z - a.goal.z) > 0.35 ? 'walk' : 'bow'
          return true
        case 'gawp':
          p.goal = s
          p.facing = target
          p.action = a.action
          return true
      }
      return false
    },
    tick(t) {
      while (pending.length) pending.shift()()
      prowl(t)
      chase(t)
      ballTick(t)
      hawkers(t)
      passing(t)
      gossip(t)
      // A victim who did not feel it finds out later.
      for (const p of live.values()) {
        if (p.street.robbed && p.street.robbed < t) {
          p.street.robbed = 0
          say(p, 'My purse! Where is my purse? I’ve been robbed!', 'startle', 5)
          heard('chase', p.x, p.z, 10, t)
        }
        // Will stood by someone who fell: they are grateful. If it was he
        // who knocked them down, it only makes that good.
        if (p.street.fell && t - p.street.fell > 1.2 && t - p.street.fell < 6 && world.will.speed < 1.5 && hypot(p.x - world.will.x, p.z - world.will.z) < 1.6) {
          p.street.fell = 0
          p.memory.favour++
          world.deed?.({ what: p.street.pushed ? 'amends' : 'helped', who: p })
          keep()
          say(p, 'Thank you, sir. You are kind.', 'bow', 5, world.will)
        }
      }
    },
    // Will knocked into one of them.
    bumped(s, e) {
      const t = sim.clock
      if (theft?.stage === 'chase' && s === theft.thief) return caught(t, world.will)
      if (e.force > 0.62) {
        stir.emit({ kind: 'fall', x: s.x, z: s.z, t, r: 10, by: 'will', who: s.id })
        // A loaded seller drops the goods.
        const food = { apple: 'apples', bread: 'bread', water: 'water' }[s.job]
        if (food && s.loaded) {
          s.loaded = false
          stir.emit({ kind: 'spill', x: s.x, z: s.z, t, r: 10, food, until: t + 20, by: s.id })
        }
      }
    },
    gone(p) {
      if (theft && (p === theft.thief || p === theft.victim)) {
        if (p === theft.thief) theft = null
        else if (theft.stage === 'approach') theft.stage = 'gone'
      }
      for (const q of live.values()) if (q.street.act?.target === p) q.street.act = null
    },
    // For tests: start a theft at once with a sure victim.
    theft: () => theft,
    steal(thief, victim, sure = 1) {
      theft = { thief, victim, stage: 'approach', t: sim.clock, chasers: [], sure }
      act(thief, 'stalk', sim.clock + 60, { target: victim })
    },
    dispose() {
      off()
      pending.length = 0
    },
  }
}
