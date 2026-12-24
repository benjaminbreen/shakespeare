// Packing crates. A crate is nailed down. Will can ease the lid up with his
// knife, which takes patience and makes little noise. He can put his boot
// through it, which is quick and brings people to look. By day he can ask
// whoever is minding it, and then he may look and not touch.
//
// What is inside depends on where the crate stands and on the day
// (contents.js), and there is a thought in every one of them. A little of
// it can be carried off, by the same rules as any other theft. One with
// nothing left in it but straw is a place to hide.
//
// They are nailed down again, with something else in them, the next day.
import { G, hypot, sin, cos, atan2, PI } from '../game/session.js'
import { clock } from '../world/clock.js'
import { save } from '../world/save.js'
import { toAtlas, regions } from '../world/atlas.js'
import { nearest as nearestStreet } from '../world/routes.js'
import { stir } from '../london/stir.js'
import { streetSound } from '../sound.js'
import { rest } from '../game/house-life.js'
import { placement } from '../audio/environment.js'
import { tips } from '../game/pointer.js'
import { cam } from '../game/stage.js'
import { vitality } from '../world/vitality.js'
import { physical } from '../things/physical.js'
import { contents, choose, quarterOf, draw } from './contents.js'
import { casing } from './casing.js'
import { pry, stow, lift, kick, blows, wear, stroke } from './poses.js'
import { filch } from '../play/filch.js'

const { min, max, abs, floor, round } = Math
const store = save.section('crates')
const EASE = 5.2, KICK = 1.5, NAILS = [0.17, 0.36, 0.55, 0.74, 0.9]
const minutes = (s) => sin(PI * s)

export function crates({ go, start, leave, bodies, scene, free, say }) {
  const state = { day: -1, now: {}, seen: {}, ...store.read() }
  const keep = () => store.write(state)
  const cases = new Map() // the opened ones, by id
  let due = 0, inside = null, since = 0, loose = [], shown = null, seenAt = 0, watched = null, wary = 0

  const far = (a, b) => hypot(a.x - b.x, a.z - b.z)
  const world = () => G.town.world
  const sound = (name, amount, p) => {
    const { gain, pan } = placement(G.p, G.yaw, p)
    streetSound(name, amount * gain, pan, p)
  }

  // ---- What is in it -------------------------------------------------------
  function today() {
    const day = clock.day()
    if (state.day !== day) {
      state.day = day
      state.now = {}
      for (const c of [...cases.values()]) close(c)
    }
    return state.now
  }
  function row(p) {
    const now = today()
    if (now[p.id]) return now[p.id]
    let street = ''
    if (regions[G.place.id] && !regions[G.place.id].inset) {
      street = nearestStreet(toAtlas(G.place.id, p.x, p.z))?.edge.name || ''
    }
    const what = choose(p.id, state.day, quarterOf(G.place.id, street), state.seen, new Set(Object.values(now).map((q) => q.what)))
    // Written down at once: what is in it must not change because he has
    // seen something like it since.
    now[p.id] = { what, left: contents[what].one?.count ?? 0, open: '' }
    keep()
    return now[p.id]
  }

  // ---- Drawing an open one ----------------------------------------------------
  function encase(p, side = 0) {
    const q = row(p), a = (side * PI) / 2 + facing(p)
    // Room for the lid beside it: to his left if it will go there.
    const room = [-1, 1].find((d) => {
      const out = p.r * 1.75
      return G.place.free(p.x + d * cos(a) * out, p.z - d * sin(a) * out, 0.14)
    })
    const c = casing(p, { what: q.what, side, lean: room || 0, broken: q.open === 'broken', left: contents[q.what].one ? q.left : Infinity })
    c.call = () => far(p, G.p) < 6 && sound('mew', 0.5, p)
    p.casing = c
    cases.set(p.id, c)
    p.draw(p.x, p.z, p.leanX, p.leanZ, p.yaw)
    if (q.open) reveal(c, 2)
    return c
  }
  // The way the crate itself is turned.
  const facing = (p) => (p.casing ? p.casing.face() - (p.casing.side * PI) / 2 : p.yaw + (p.angle || 0))
  function reveal(c, k) {
    c.open(k)
    const q = row(c.p), it = contents[q.what]
    const bare = !it.play && !it.one ? q.what === 'straw' : it.one && !q.left && !it.play
    c.card ??= { kind: '', name: '', note: '' }
    c.card.kind = q.open === 'broken' ? 'Broken crate' : 'Open crate'
    c.card.name = bare && q.what !== 'straw' ? 'Not much left' : it.name
    c.look = k >= 2 && (q.what === 'straw' || !it.one || q.left) ? it.look : null
  }
  function close(c) {
    cases.delete(c.p.id)
    if (c.p.casing === c) c.p.casing = null
    if (inside === c) inside = null
    c.dispose()
    if (bodies()?.get(c.p.id) === c.p) c.p.draw(c.p.x, c.p.z, c.p.leanX, c.p.leanZ, c.p.yaw)
  }

  // ---- Standing at it ----------------------------------------------------------
  // The side of the crate he is on, as a quarter turn, and where its middle is.
  const sideOf = (p) => {
    const a = atan2(G.p.x - p.x, G.p.z - p.z) - facing(p)
    return ((round(a / (PI / 2)) % 4) + 4) % 4
  }
  const beside = (p, more = 0) => (x, z) => {
    const a = atan2(x - p.x, z - p.z) - facing(p), d = hypot(x - p.x, z - p.z)
    // Square on to one side or another, at arm's length.
    const off = abs(sin(a)) < abs(cos(a)) ? abs(sin(a)) : abs(cos(a))
    return d * off < 0.13 + more && d < p.r + 0.52 + more && d > p.r + 0.2
  }
  const front = (c) => (x, z) => {
    const a = atan2(x - c.p.x, z - c.p.z) - c.face(), d = hypot(x - c.p.x, z - c.p.z)
    return cos(a) > 0.75 && d < c.p.r + 0.56 && d > c.p.r + 0.2
  }

  const middle = (p) => ({ x: p.x, y: p.y + p.h, z: p.z })

  // ---- Opening it ---------------------------------------------------------------
  function opened(p, how) {
    const q = row(p)
    q.open = how
    state.seen[q.what] = (state.seen[q.what] || 0) + 1
    keep()
    reveal(p.casing, 2)
  }
  const mark = (p) => {
    const c = p.casing
    return { x: p.x, y: p.y + p.h * 0.8, z: p.z, r: p.r + 0.045, tall: 0, thing: c.card, body: p, look: c.look }
  }
  // He looks in as soon as it is open, if there is anything new in it.
  function peer(p) {
    if (!p.casing || !free() || !p.casing.look) return
    const m = mark(p), key = G.ideas.gives(m)
    if (key) G.ideas.offer({ key, kind: 'look', d: far(p, G.p), m, thing: m.thing, name: contents[row(p).what].name.toLowerCase() })
  }
  // Somebody who can see what he is at says so before long.
  function spotted(p, dt, rate) {
    seenAt -= dt
    if (seenAt <= 0) {
      seenAt = 0.3
      watched = G.trouble.watchers({ x: G.p.x, z: G.p.z })[0] || null
    }
    wary = watched ? min(1, wary + dt * rate) : max(0, wary - dt * 0.5)
    return wary >= 1
  }
  function ease(p) {
    const side = sideOf(p)
    const c = p.casing || encase(p, side)
    let nail = 0, lift = 0, done = 0
    wary = seenAt = 0
    watched = null
    start({
      at: middle(p), time: EASE,
      step(q, dt) {
        const push = work(q)
        done = max(0.01, q)
        if (nail < NAILS.length && q > NAILS[nail]) {
          nail++
          sound(nail % 2 ? 'wood' : 'latch', 0.34 + 0.05 * nail, p)
          stir.emit({ kind: 'noise', x: p.x, z: p.z, t: world().sim.clock, loud: 0.18, r: 4, by: 'will' })
        }
        lift += ((nail / NAILS.length) * 0.82 + 0.16 * push * (q < 0.94) - lift) * (1 - Math.exp(-16 * dt))
        c.open(q > 0.95 ? 1 : lift)
        if (spotted(p, dt, 0.42)) {
          const s = watched
          leave()
          G.trouble.crate({ x: p.x, z: p.z }, { by: s })
        }
      },
      pose(q) {
        pry(G.will, c.point(0.08, 1, 1.02), c.point(-0.34, 1.03, 0.55), q, work(q))
      },
      hint: () => ({ text: watched ? watched.name + ' is looking this way' : 'Easing up the nails', meter: done, danger: !!watched }),
      quit() {
        stow()
        sound('wood', 0.4, p)
        close(c)
      },
      done() {
        stow()
        slide(c, () => {
          opened(p, 'eased')
          peer(p)
        })
      },
    })
  }
  // Where he is in the push he is giving it, 0 to 1.
  const work = (q) => (((q - 0.09) / 0.19) % 1 + 1) % 1
  // The lid comes off and is set down against the side.
  // `will` is false when it is somebody else who lifts it.
  function slide(c, then, will = true) {
    let put = false
    start({
      at: middle(c.p), time: 0.62, hold: true,
      step(q) {
        c.open(1 + q)
        if (q > 0.86 && !put) {
          put = true
          sound('crate', 0.42, c.p)
        }
      },
      pose: (q) => will && lift(G.will, c.onLid(0.6, 0.96), c.onLid(-0.6, 0.96), q),
      done: then,
    })
  }
  function stove(p) {
    const c = p.casing || encase(p, sideOf(p)), it = contents[row(p).what], a = c.face()
    c.open(0)
    let hit = 0
    start({
      at: middle(p), time: KICK, hold: true,
      step(q) {
        for (const [i, at] of blows.entries()) {
          const since = (q - at) * KICK
          if (since >= 0 && hit <= i) {
            hit = i + 1
            if (hit === 1) thump(p, 0.8)
            else smash(p, c, it, a)
          }
        }
        const last = q - (hit > 1 ? blows[1] : blows[0])
        c.jolt(hit && last >= 0 ? -0.07 * sin(min(PI, last * 34)) * Math.exp(-last * 9) : 0)
      },
      pose: (q) => kick(G.will, q),
      done() {
        c.jolt(0)
      },
    })
  }
  function thump(p, loud) {
    sound('crate', loud, p)
    sound('thud', loud * 0.7, p)
    stir.emit({ kind: 'noise', x: p.x, z: p.z, t: world().sim.clock, loud: 0.6, r: 12, by: 'will' })
  }
  // The front goes in, and what was behind it comes out.
  function smash(p, c, it, a) {
    const t = world().sim.clock, q = row(p)
    c.stave()
    opened(p, 'broken')
    sound('crate', 1.2, p)
    sound('cask', 0.8, p)
    stir.emit({ kind: 'noise', x: p.x, z: p.z, t, loud: 0.9, r: 18, by: 'crate' })
    const at = c.point(0, 0.62, 1.12)
    const send = (items, v) => stir.emit({ kind: 'drop', x: at.x, y: at.y, z: at.z, items, vx: sin(a) * v, vz: cos(a) * v, vy: 1.1, a, t, by: 'crate' })
    send(['board', 'board', 'board'], 1.4)
    if (it.spill) {
      const [shape, n] = it.spill
      for (let i = 0; i < n; i += 2) send([shape, shape].slice(0, n - i), 1.1 + 0.55 * (i / 2))
      if (it.one) {
        for (let i = 0; i < 2 && q.left > 1; i++) {
          q.left--
          c.take()
        }
        keep()
      }
      if (q.what === 'glasses') sound('coin', 0.7, p)
    }
    world().fuss({ x: p.x, z: p.z }, 7)
    G.trouble.crate({ x: G.p.x, z: G.p.z }, { broken: true })
  }
  // A club or a pike does it in two blows as well.
  stir.on((e) => {
    if (e.kind !== 'struck' || e.body.kind !== 'crate') return
    const p = e.body
    if (bodies()?.get(p.id) !== p || row(p).open) return
    const q = row(p)
    q.blows = (q.blows || 0) + 1
    if (q.blows < 2) return keep()
    const c = p.casing || encase(p, sideOf(p))
    smash(p, c, contents[q.what], c.face())
  })

  // ---- Asking ----------------------------------------------------------------
  // Whoever is minding it: the nearest person with a trade or a stall to
  // stand by, near the crate, in the light, and with no quarrel with him.
  function owner(p) {
    if (world().period === 2 || G.weather === 2) return null
    let best = null, d = 8.5
    for (const s of G.town.onStreet) {
      if (s.away || s.busy || s.journey || s.guest || s.speed > 0.6 || !minds(s)) continue
      const e = far(s, p)
      if (e < d && world().road.line(s, p, 0.02)) {
        d = e
        best = s
      }
    }
    return best
  }
  const minds = (s) => {
    const post = s.street?.post?.type
    if (post) return post === 'stall' || post === 'shop'
    return !s.street && !['boy', 'beggar', 'child'].includes(s.job) && /keeper|seller|wife|monger|er$|ist$|smith|wright|Host/i.test(s.title || s.job || '')
  }
  function ask(p, s) {
    const t = () => world().sim.clock
    if (G.trouble.liked(s) < 0) {
      world().speak(s, 'I know what you are. Keep your hands to yourself.', 'street', 'scold', 3, 6, world().will)
      return
    }
    // They come round to it from their own side, or as near that as there
    // is room for them.
    const a = atan2(s.x - p.x, s.z - p.z)
    let stand = { x: G.p.x, z: G.p.z }
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.6]) {
      const at = { x: p.x + sin(a + turn) * (p.r + 0.5), z: p.z + cos(a + turn) * (p.r + 0.5) }
      if (far(at, G.p) < 0.75 || !G.place.free(at.x, at.z, 0.3)) continue
      let clear = true
      for (const o of bodies().values()) if (o !== p && !o.gone && far(o, at) < o.r + 0.24) clear = false
      if (!clear) continue
      stand = at
      break
    }
    world().speak(s, ['You may look. Mind the nails.', 'If it will bring you to buy. One look.', 'Come, then. It will not bite you.'][floor(draw(p.id) * 3)], 'street', 'talk', 2.6, 6, world().will)
    world().order(s, stand, p, 'work', t() + 14, false, 1.9)
    let c = null, here = 0, nail = 0
    start({
      at: middle(p), time: 99,
      step(q, dt) {
        if (s.away || !bodies()?.has(p.id)) return leave()
        // Near enough will do, if somebody is in the way.
        if (!c && far(s, stand) > 0.5 && !(here < -2 && far(s, p) < p.r + 1.3)) {
          if ((here -= dt) < -9) leave()
          return
        }
        here = max(0, here) + dt
        c ??= encase(p, sideOf(p))
        if (nail < here / 0.38 && here < 1.5) {
          nail++
          sound(nail % 2 ? 'wood' : 'latch', 0.42, p)
        }
        c.open(min(1, here / 1.5))
        if (here < 1.6) return
        shown = { p, c, s, until: t() + 40 }
        slide(c, () => {
          opened(p, 'shown')
          world().order(s, { x: s.x, z: s.z }, world().will, 'idle', t() + 40)
          world().speak(s, contents[row(p).what].owner, 'street', 'talk', 3, 6, world().will)
          peer(p)
        }, false)
      },
      hint: () => (c ? null : { text: s.name + ' is coming over' }),
      quit() {
        if (c) close(c)
        s.order = null
      },
    })
  }
  // They nail it down again when he has gone.
  function minding() {
    if (!shown) return
    const { p, s, until, c } = shown
    if (G.sense) return
    if (cases.get(p.id) !== c) return (shown = null)
    if (far(G.p, p) < 4.2 && world().sim.clock < until && !s.away) return
    const q = row(p)
    q.open = ''
    keep()
    s.order = null
    close(c)
    sound('crate', 0.5, p)
    shown = null
  }

  // ---- What is in it ------------------------------------------------------------
  function take(p) {
    const c = p.casing, q = row(p), it = contents[q.what]
    const prop = c?.take()
    if (!prop) return
    scene.add(prop)
    prop.userData.kind = it.one.kind || 'thing'
    const spot = {
      id: 'crate/' + p.id + '/' + q.left, open: true, point: prop.position.clone(), prop,
      item: { kind: 'goods', label: it.one.label, owner: shown?.p === p ? shown.s.name : '', pence: it.one.pence, seed: 0 },
    }
    if (!G.thief.take(spot)) {
      prop.removeFromParent()
      c.putBack()
      return
    }
    loose.push(prop)
    q.left--
    keep()
    reveal(c, 2)
  }
  function toss(p) {
    const c = p.casing, q = row(p)
    if (!c.take()) return
    q.left--
    keep()
    reveal(c, 2)
    const a = PI - G.yaw
    const aim = G.will.root.position.clone()
    aim.x += sin(a) * 4
    aim.y += 1.2
    aim.z += cos(a) * 4
    let gone = false
    start({
      time: 0.62,
      hold: true,
      step(k) {
        G.walker.angle += atan2(sin(a - G.walker.angle), cos(a - G.walker.angle)) * 0.3
        if (k < 0.52 || gone) return
        gone = true
        const t = world().sim.clock
        streetSound('hurl', 0.5, 0)
        stir.emit({ kind: 'drop', x: G.p.x + sin(a) * 0.4, y: G.p.y + 1.55, z: G.p.z + cos(a) * 0.4, items: ['tennis'], vx: sin(a) * 9, vz: cos(a) * 9, vy: 2.7, t, by: 'crate' })
      },
      pose: (k) => filch(G.will, aim, null, k, 'feint'),
    })
  }
  function roar(p) {
    const c = p.casing, mask = c.goods.head.clone()
    scene.add(mask)
    c.goods.head.visible = false
    let done = false
    start({
      time: 2.8,
      hold: true,
      step(q, dt) {
        // He turns to whoever is watching, and they are behind the eye.
        const s = G.walker, to = q > 0.14 && q < 0.8 ? cam.position : p
        const off = atan2(to.x - G.p.x, to.z - G.p.z) - s.angle
        s.angle += atan2(sin(off), cos(off)) * (1 - Math.exp(-9 * dt))
        if (q < 0.3 || done) return
        done = true
        const t = world().sim.clock
        streetSound('roar', 1, 0)
        stir.emit({ kind: 'noise', x: G.p.x, z: G.p.z, t, loud: 0.6, r: 12, by: 'crate' })
        world().fuss({ x: G.p.x, z: G.p.z }, 9)
        const near = G.town.onStreet.filter((s) => !s.away && far(s, G.p) < 9).sort((a, b) => far(a, G.p) - far(b, G.p))[0]
        if (near) world().speak(near, ['God’s wounds! … It is only a player.', 'Well roared. Now put it back.', 'My heart! Is there no plague enough?'][floor(draw(state.day + near.id) * 3)], 'street', 'laugh', 3, 6, world().will)
      },
      pose: (q) => wear(G.will, mask, q),
      done() {
        mask.removeFromParent()
        c.goods.head.visible = true
      },
    })
  }
  function pet(p) {
    const c = p.casing, at = c.point(0.02, 0.72, 0.05)
    let purr = false
    start({
      at: middle(p), time: 2.4,
      step(q) {
        if (q > 0.3 && !purr) {
          purr = true
          streetSound('purr', 0.6, 0)
        }
      },
      pose: (q) => stroke(G.will, at, q),
    })
  }
  // In among the straw, with the lid pulled over.
  function getIn(p) {
    const c = p.casing
    start({
      time: 0.7, hold: true,
      step(q) {
        c.open(2 - 1.05 * q)
        if (q > 0.35) G.will.root.visible = false
      },
      pose(q) {
        if (q > 0.35) G.will.root.visible = false
      },
      done() {
        inside = c
        since = 0
        sound('crate', 0.45, p)
        say(G.trouble.status ? 'He lies still.' : 'In the dark, with straw down his neck.', { now: true })
      },
    })
  }
  function getOut() {
    const c = inside
    inside = null
    c.open(2)
    sound('crate', 0.4, c.p)
    G.will.root.visible = true
  }

  // ---- The note -------------------------------------------------------------------
  const bareOf = (q) => q.what === 'straw' || (contents[q.what].one && !q.left)
  function verbs(m) {
    const p = m.body, q = row(p), it = contents[q.what], list = []
    if (inside) return { line: '', list: [{ label: 'Climb out', run: getOut }] }
    if (!p.casing) {
      const s = owner(p)
      if (s) list.push({ label: 'Ask to see inside', note: s.name + ' is minding it', run: () => go(m, beside(p, 0.1), () => (owner(p) === s || far(s, p) < 11) && ask(p, s)) })
      list.push(
        { label: 'Ease up the lid', note: 'slow and quiet', run: () => go(m, beside(p), () => ease(p)) },
        { label: 'Kick it in', note: 'quick and loud', run: () => go(m, beside(p), () => stove(p)) },
        { label: 'Sit on it', run: () => go(m, beside(p, 0.1), () => sit(p)) },
      )
      return { line: it.clue, list }
    }
    const c = p.casing, near = front(c)
    if (it.one && q.left) {
      if (it.play === 'throw') list.push({ label: 'Throw a ball', run: () => go(m, near, () => toss(p)) })
      list.push({ label: 'Take ' + (it.one.a || 'a') + ' ' + it.one.label, note: it.one.pence + 'd', run: () => go(m, near, () => take(p)) })
    }
    if (it.play === 'roar') list.push({ label: 'Roar through it', run: () => go(m, near, () => roar(p)) })
    if (it.play === 'stroke') list.push({ label: 'Stroke a kitten', run: () => go(m, near, () => pet(p)) })
    if (bareOf(q) && q.open !== 'broken' && !shown) list.push({ label: 'Get in', note: 'and pull the lid over', run: () => go(m, near, () => getIn(p)) })
    return { line: bareOf(q) && q.what !== 'straw' ? 'Straw, and room for a man.' : it.top, list }
  }
  function sit(p) {
    // On the near edge, with his legs over it.
    const a = (sideOf(p) * PI) / 2 + facing(p), out = 0.95 * p.r - 0.22
    rest({ kind: 'crate', outside: true, x: p.x + sin(a) * out, z: p.z + cos(a) * out, y: p.y + p.h, w: 0.6, d: 0.6, yaw: 0, body: p })
  }

  // For E: a crate in front of him. The first thing on its note, for one
  // that is open, or the note itself for one that is shut.
  function offers(offer) {
    if (inside) return offer('Climb out', getOut)
    let best = null, d = 1.5
    const ahead = PI - G.yaw
    for (const p of bodies()?.values() || []) {
      if (p.kind !== 'crate' || p.held || p.gone) continue
      const e = far(p, G.p) - p.r
      if (e > 1 || cos(atan2(p.x - G.p.x, p.z - G.p.z) - ahead) < 0.5) continue
      if (e < d) {
        d = e
        best = p
      }
    }
    if (!best) return
    const m = { x: best.x, y: best.y + best.h / 2, z: best.z, r: best.r + 0.045, tall: 0, thing: best.casing?.card || best.card || physical.crate.card, body: best }
    const open = !!best.casing, first = open && verbs(m).list[0]
    if (open && G.ideas.near?.m?.body === best) return offer('', null)
    if (open && !first) return
    if (open) return offer(first.label, () => G.hands.run(m, first), best)
    offer('Open the crate', () => tips.open(m), best)
  }

  function update(dt) {
    // The streets behind him are taken down, and the ones ahead put up with
    // whatever he left open in them.
    due -= dt
    if (due <= 0) {
      due = 0.4
      const all = bodies(), now = today()
      for (const c of [...cases.values()]) if (all?.get(c.p.id) !== c.p) close(c)
      for (const id in now) if (now[id].open && now[id].open !== 'shown' && !cases.has(id)) {
        const p = all?.get(id)
        if (p && !p.held && far(p, G.p) < 60) encase(p, now[id].side || 0)
      }
      for (const id in now) if (now[id].open === 'shown' && shown?.p.id !== id) now[id].open = ''
      minding()
    }
    for (const c of cases.values()) if (c.goods.step && c.at >= 2 && !G.sense && far(c.p, G.p) < 14) c.goods.step(G.t, c.call)
    loose = loose.filter((prop) => {
      if (G.thief.busy) return true
      prop.removeFromParent()
      return false
    })
    if (inside && (vitality.down || G.mode === 'speech' || far(inside.p, G.p) > 2.2)) getOut()
    if (inside) {
      // Any key that would move him brings him out of it.
      since += dt
      const going = G.stickX || G.stickY || ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'Space'].some((k) => G.keys.has(k))
      if (going && since > 0.5 && !G.mode) return getOut()
      // The lid goes up a crack, to see out.
      inside.open(0.95 - 0.55 * minutes(0.5) + 0.22 * max(0, sin(G.t * 0.7)) ** 6)
    }
  }
  return {
    verbs, offers, update, owner, row,
    hint: () => (inside && G.trouble.status ? { text: 'Lie still' } : null),
    pose(idle) {
      if (idle) stow()
      if (!inside) return
      G.will.root.visible = false
      G.avatarShade.visible = false
    },
    get hidden() {
      return !!inside
    },
    out: () => inside && getOut(),
    // For the checks and the console.
    state, cases,
    shut(id) {
      if (cases.has(id)) close(cases.get(id))
      delete today()[id]
    },
    set(id, what) {
      today()[id] = { what, left: contents[what].one?.count ?? 0, open: '' }
      keep()
    },
  }
}
