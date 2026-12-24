// A theft starts with something present in the scene. Only the player
// chooses a mark. Ordinary movement, workers' shifts and passing witnesses
// continue while the hand is out.
import * as T from 'three'
import { save } from '../world/save.js'
import { clock } from '../world/clock.js'
import { toLocal, frame as bankFrame } from '../world/thames.js'
import { streetSound } from '../sound.js'
import { floorAt, placement } from '../audio/environment.js'
import { glints } from '../writing/field/models.js'
import { staging } from './scaffold.js'
import { lot, prize, belongings, tables, onBoards, attention, clearLine } from './fortunes.js'
import { keepsake, filch, filchLook, listenIn } from './filch.js'
import { asides } from './aside.js'
import { measure } from '../players/measure.js'

// Where a purse or other prize hangs from its owner, measured from the
// hips: out, up and forward. Skirts and gowns stand well out from the
// body, and the purse lies on them. A man in doublet and hose is narrow
// below the belt, and hung at the same place the purse stood a hand's
// breadth off his thigh with nothing to hold it there. His hangs close
// under the belt, against the skirts of the doublet.
function hangs(actor) {
  const d = actor.profile
  if (!d || d.female || d.gown || d.outer === 'gown') return [0.233, -0.084, -0.114]
  return [0.172 * measure(d).hipSpan + (d.outfit === 'coat' ? 0.03 : 0.052), -0.028, -0.085]
}

const { abs, min, max, hypot, sin, cos, atan2, PI, exp } = Math
const { smoothstep } = T.MathUtils
const range = (a, b) => hypot(a.x - b.x, a.z - b.z)
const face = (a, b) => atan2(b.x - a.x, b.z - a.z)
const turn = (a, b) => atan2(sin(b - a), cos(b - a))
const vec = () => new T.Vector3()
const eye = (p, h) => ({ x: p.x, y: p.y + h, z: p.z })
const bankPoint = (p) => {
  const [x, z] = toLocal(p.x, p.z)
  return { x, y: p.y - bankFrame.y, z }
}
const stores = save.section('thefts')

// Wall tests in the two-storey houses include open doors, cloth and
// floors. Elsewhere walls and the tops of platforms interrupt sight.
function visible(g, a, b) {
  if (g.place.id === 'bank') return clearLine(bankPoint(a), bankPoint(b), g.place.blocks)
  if (g.district.house && !g.district.house.perception(a, b).sight) return false
  return clearLine(a, b, g.place.blocks)
}

function furnishings(g, seed) {
  if (g.place.heist) return g.place.heist.layout.spots
  const surfaces = g.district?.root.userData.tables || []
  const house = g.district?.house
  const spots = tables(surfaces, seed, g.place.name, (x, z, y) => {
    if (house) {
      // Query the storey the table stands on, independent of Will's.
      const room = house.rooms.find(
        (q) => x > q.x && x < q.X && z > q.z && z < q.Z && y > q.floor + 0.3 && y < q.floor + 1.35,
      )
      if (!room) return false
      return !house.walls.some(
        (w) =>
          !w.off &&
          room.floor + 1.5 > w.y &&
          room.floor + 0.15 < w.Y &&
          x > w.x - 0.3 &&
          x < w.X + 0.3 &&
          z > w.z - 0.3 &&
          z < w.Z + 0.3,
      )
    }
    return g.place.free(x, z, 0.31)
  })
  if (g.city) spots.push(...onBoards(staging, seed, g.place.name))
  return spots
}

function visualPool(scene, leftOut) {
  // Only draw possessions carried by the detailed figures. A distant
  // street has no extra meshes or animation work.
  const root = new T.Group()
  root.name = 'Loose belongings'
  scene.add(root)
  const finds = glints(T, root)
  const props = new Map(),
    stars = []
  let count = 0
  function start(dt) {
    finds.step(dt)
    for (const prop of props.values()) prop.visible = false
    for (let i = 0; i < count; i++) stars[i](null, 0, 0, 0, false)
    count = 0
  }
  function reset() {
    start(1)
    for (const id of props.keys()) release(id)
  }
  function release(id) {
    const prop = props.get(id)
    if (!prop) return
    prop.removeFromParent()
    prop.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
    props.delete(id)
  }
  function place(spot, t, spark) {
    let prop = props.get(spot.id)
    const { kind, seed } = spot.item
    if (!prop) {
      prop = keepsake(kind, seed)
      props.set(spot.id, prop)
      root.add(prop)
    }
    // Left out with its owner, as when a close view of something hides a passer-by.
    const owner = spot.actor?.root
    prop.visible = !owner || (owner.visible && !leftOut(owner.position))
    prop.position.copy(spot.point)
    const flat = ['letter', 'book', 'silk'].includes(kind)
    if (spot.actor) {
      prop.rotation.set(
        flat ? 1.44 : 0.06,
        spot.actor.root.rotation.y + spot.side * 1.96,
        0.09 * sin(t * 5 + seed),
        'YXZ',
      )
    } else if (spot.cloth || spot.edge) {
      prop.rotation.set(flat ? -1.57 : 0, spot.angle || 0, 0.08 * sin(t * 2.2), 'YXZ')
    } else {
      prop.position.y += prop.userData.halfHeight + 0.008
      prop.rotation.set(0, ((seed % 19) - 9) * 0.043, 0)
    }
    if (spark && prop.visible) {
      const star = (stars[count++] ??= finds.marker())
      star(prop.position, spot.actor ? 0.21 : spot.boxed ? 0.48 : 0.24, t + (seed % 5), spark)
    }
    spot.prop = prop
  }
  return { reset, start, place, release, root, burst: (p) => finds.burst(p, true, 0.52) }
}

// Watching the path of a small stone is also a way to see which people
// heard it. The sound comes from the landing, not the player's hand.
function stone(root) {
  const pebble = new T.Mesh(new T.IcosahedronGeometry(0.044, 1), new T.MeshPhongMaterial({ color: 0xead8a3 }))
  const ring = new T.Mesh(
    new T.RingGeometry(0.94, 1, 48),
    new T.MeshBasicMaterial({ color: 0xffda89, transparent: true, depthWrite: false, side: T.DoubleSide }),
  )
  ring.rotation.x = -PI / 2
  pebble.visible = ring.visible = false
  root.add(pebble, ring)
  return (cast) => {
    pebble.visible = !!cast && cast.t > 0.18 && cast.t < 0.79
    ring.visible = !!cast && cast.t >= 0.68 && cast.t < 1.32
    if (!cast) return
    const q = max(0, min(1, (cast.t - 0.18) / 0.5))
    pebble.position.lerpVectors(cast.from, cast.to, q)
    pebble.position.y += 4.4 * q * (1 - q) + 0.05
    if (ring.visible) {
      const v = (cast.t - 0.68) / 0.64
      ring.position.copy(cast.to)
      ring.position.y += 0.022
      ring.scale.setScalar(0.13 + v * 1.15)
      ring.material.opacity = 0.85 * (1 - v) ** 2
    }
  }
}

export function lightFingers(g, scene) {
  const aside = asides(g, visible)
  const kit = visualPool(scene, (at) => g.town.leftOut(at))
  const arc = stone(kit.root)
  const record = { lifts: 0, losses: 0, chain: 0, best: 0, day: -1, empty: [], ...stores.read() }
  let seed, here, spots, bag, target, action, last, rest, cooldown, cast, gaze, exposure, safe, toast, alarm, cried
  const pockets = new Map(),
    witnesses = new Map()
  const mover = () => g.walker
  const quiet = () => g.writing.field.sneaking()
  const has = (id) => bag.some((spot) => spot.id === id)
  const hasKey = () => has('key') || has('spare')
  const locked = () => !!g.place.heist?.layout.boxed && !hasKey()
  const goods = () => bag.filter((i) => i.item.kind !== 'key')
  const write = () => stores.write(record)
  function reset() {
    aside.clear()
    before()
    kit.reset()
    pockets.clear()
    witnesses.clear()
    here = null
    bag = []
    spots = []
    target = last = cast = action = toast = gaze = null
    rest = cooldown = exposure = safe = alarm = 0
    cried = false
    arc(null)
  }
  function enter() {
    reset()
    here = g.place
    const day = clock.day()
    if (record.day !== day) {
      const played = record.day >= 0
      record.day = day
      record.empty = []
      if (played) write()
    }
    seed = here.heist?.layout.seed ?? lot(g.seed, here.id, day)
    spots = furnishings(g, seed)
    if (here.heist?.layout.boxed) {
      pockets.set('spare', {
        id: 'spare',
        point: vec(),
        side: -1,
        actor: here.heist.guard.actor,
        item: prize(lot(seed, 'spare'), 'key', 'Ned', here.name),
      })
    }
  }
  function empty(id) {
    return !here.heist && record.empty.includes(seed + ':' + id)
  }
  function message(text, danger = false, seconds = 2.2) {
    toast = { text, danger, time: seconds }
  }
  function before() {
    // Return temporary turns to the movement simulation. Its next
    // update can then steer from the last true walking direction.
    for (const w of witnesses.values()) {
      if (w.base != null) w.actor.root.rotation.y = w.base
      w.base = null
    }
  }
  function people() {
    const roster = g.town.portraits()
    for (const a of g.place.household?.people || [])
      roster.push([a, a.name, a.trade, 'house-' + (a.card?.id || a.role || a.name)])
    return roster
  }
  function scout(dt) {
    const { p } = g
    const heat = g.writing.purse().heat
    const limit = [6.25, 5.25, 3.84][g.period] + heat * 0.016
    const head = eye(p, quiet() ? 0.98 : 1.42)
    const viewers = []
    const watching = quiet() || bag.length || action || cast || alarm
    gaze = null
    for (const [actor, name, trade, source] of people()) {
      const at = actor.root.position,
        d = range(p, at)
      if (!actor.root.visible || d > 11 || abs(at.y - p.y) > 2.8) continue
      const id = 'belt-' + source + '-' + name
      let w = witnesses.get(id)
      if (!w || w.actor !== actor) {
        w = { id, name, actor, at, focus: 0 }
        witnesses.set(id, w)
      }
      viewers.push(w)
      // Posed portraits can witness a theft. Only a figure with a
      // moving skeleton has a belt and can turn to investigate.
      if (actor.hips && !pockets.has(id)) {
        const n = lot(seed, id)
        const item = belongings(n, name, trade, here.name)
        pockets.set(id, item && { id, point: vec(), side: n % 2 ? 1 : -1, item, hang: hangs(actor) })
      }
      const spot = pockets.get(id)
      const a = actor.root.rotation.y
      const eyes = eye(at, actor.eye || 1.53 * actor.height)
      const clear = watching && d < limit + 0.6 && visible(g, eyes, head)
      const noise = !quiet() && g.moving > 3 && d < 3.85 && clear
      const lured = cast?.heard?.has(id) && cast.t < cast.until
      const react = alarm > 0 && d < 6 && clear
      if (w.partner) w.interest = 0.72
      else w.interest = max(0, (w.interest || 0) - dt)
      const to = !actor.head ? null : react || noise ? p : lured ? cast.to : w.partner
      const angle = to ? turn(a, face(at, to)) : 0
      if (to || !w.interest) w.focus = turn(0, w.focus + turn(w.focus, angle) * (1 - exp(-dt * 6.3)))
      if (!to && abs(w.focus) < 0.02) w.focus = 0
      if (w.focus) {
        w.base = a
        actor.root.rotation.y = a + w.focus
        actor.head.rotation.y = turn(a + w.focus, face(at, to || p)) * 0.28
      }
      if (react && actor.limbs) {
        const jump = sin(PI * min(1, (1.95 - alarm) / 0.56))
        actor.spine.rotation.x -= 0.17 * jump
        actor.limbs[0].shoulder.rotation.x -= 1.15 * max(0.12, jump)
        actor.limbs[0].elbow.rotation.x -= 0.4 * jump
      }
      const look = actor.root.rotation.y + (actor.head?.rotation.y || 0) * 0.36
      w.seen = clear ? attention(eyes, look, head, limit, !!w.interest) : 0
      // A stranger several streets on doesn't know what happened.
      // Someone who saw the reach keeps watching until Will gets away.
      if (action && w.seen) w.witness = true
      if (last && !action && !w.witness && range(last, p) > 1.8) w.seen = 0
      if (!last && !action) w.witness = false
      if (w.seen && (!gaze || w.seen > gaze.seen)) gaze = w
      if (spot) {
        spot.actor = actor
        spot.live = true
        spot.facing = !!w.seen && !!here.household && id.startsWith('belt-house-')
        actor.hips.localToWorld(spot.point.set(spot.side * spot.hang[0], spot.hang[1], spot.hang[2]))
      }
    }
    if (viewers.length !== witnesses.size) {
      const nearby = new Set(viewers.map((w) => w.id))
      for (const id of witnesses.keys())
        if (!nearby.has(id)) {
          witnesses.delete(id)
          pockets.delete(id)
          kit.release(id)
        }
    }
    return viewers
  }
  function discover() {
    let best = Infinity
    target = null
    const { p, yaw, t } = g,
      heist = here.heist
    const m = mover().motion
    const ready = !g.ride && !m.air && !m.squat && !m.climb && !g.props?.held && !g.will?.carryingWare && !g.rest
    const site = eye(p, 1.05)
    const spare = pockets.get('spare')
    if (spare && locked() && !heist.guard.down) {
      spare.live = true
      spare.actor.hips.localToWorld(spare.point.set(-0.233, -0.084, -0.114))
    }
    function check(spot) {
      if (!spot || empty(spot.id) || has(spot.id) || (spot.actor && !spot.live)) return
      if (spot.item.kind === 'key' && hasKey()) return
      const d = range(spot.point, p)
      if (d > (heist ? 32 : 8.9)) return
      const dy = spot.point.y - p.y
      const flat = spot.deck
      if (spot.actor && (d > 6.5 || abs(dy) > 2.4)) return
      const score = d + (1 - cos(face(p, spot.point) - PI + yaw)) * 0.18
      const inReach =
        ready &&
        !spot.edge &&
        (flat ? abs(dy) < 0.14 : dy > 0.34 && dy < 1.55) &&
        d < (flat ? 1.06 : spot.actor ? 1.32 : 1.46)
      const clear =
        spot.edge ||
        (spot.cloth && heist.hidden) ||
        ((inReach || quiet()) && visible(g, site, eye(spot.point, 0.12)))
      const accessible =
        clear &&
        (!spot.cloth || heist.hidden) &&
        (!spot.actor || (spot.actor.root.visible && range(p, spot.actor.root.position) < 1.52))
      const reach = inReach && accessible && (spot !== spare || heist.guard.option === 'seize')
      if (reach && score < best) {
        target = spot
        best = score
      }
      const show = heist || (quiet() && d < 7.4 && clear)
      const shine =
        action?.spot !== spot && !!show && (!spot.cloth || heist.hidden || quiet()) && (!spot.actor || d < 5)
      kit.place(spot, t, shine ? (reach ? 0.21 : spot.actor ? 0.18 : 0.32) : 0)
      if (spot.edge && m.grip?.kind === 'hang' && m.grip.edge.name === spot.edge && d < 0.47) {
        m.grip.pluck = { ...spot.point, t: m.grip.t }
        bag.push(spot)
        spot.prop.visible = false
        kit.burst(spot.point)
        streetSound('coin', 0.77, 0)
        message('Brass key  ·  The box will open')
      }
    }
    for (const spot of spots) check(spot)
    for (const spot of pockets.values()) check(spot)
    if (heist?.guard.danger || heist?.guard.locked || heist?.done) target = null
  }
  // Someone saw his hand and cried out. If the owner, a guard or the witness
  // can reach him, they have the goods back at once. A step or two further
  // off he has the goods still and must get clear. What is known of it
  // afterwards is kept in src/game/trouble.js.
  function caught(name, viewer = null) {
    const spot = action?.spot || goods().at(-1)
    const lost =
      !viewer ||
      !!here.household ||
      !goods().length ||
      viewer.name === spot.item.owner ||
      range(viewer.at, g.p) < 1.9 ||
      (spot.actor ? range(spot.actor.root.position, g.p) < 1.7 : false)
    record.losses++
    record.chain = 0
    write()
    g.writing.takings([], 0, 'was seen stealing by ' + name)
    const had = goods().length
    action = null
    rest = 2.3
    alarm = 1.95
    exposure = safe = 0
    if (lost) {
      last = null
      bag = []
    } else {
      cried = true
      last = { x: g.p.x, z: g.p.z }
    }
    streetSound('whistle', 0.82, 0)
    message(lost ? 'Caught by ' + name + (had ? '  ·  Goods lost' : '') : name + ' saw you  ·  Get clear', true, 2.4)
    g.trouble?.theft(viewer || { id: 'guard-' + name, name }, spot && { ...spot.item, actor: !!spot.actor || spot.item.pence >= 12 }, lost)
  }
  function keep(clean = true) {
    const secured = goods()
    const items = secured.map((i) => i.item)
    if (!here.heist) for (const s of secured) record.empty.push(seed + ':' + s.id)
    record.lifts += items.length
    record.chain = clean ? record.chain + items.length : 0
    record.best = max(record.chain, record.best)
    const result = g.writing.takings(
      items,
      0,
      'stole ' + items.map((i) => i.entry?.title || i.label).join(', ') + ' in ' + here.name,
    )
    const title = result.leaves[0] || items[0].label
    if (!here.heist)
      message(
        'Kept  ·  ' +
          title +
          (result.coins ? '  +' + result.coins + 'd' : '') +
          (record.chain >= 2 ? '  ·  ' + record.chain + ' unseen' : ''),
        false,
        3.2,
      )
    bag = []
    last = null
    cried = false
    safe = exposure = 0
    write()
    streetSound(result.coins ? 'coin' : 'paper', 0.94, 0)
    return { ...result, items }
  }
  function take(spot) {
    if (action || rest || !spot.prop || (!quiet() && !here.heist && !spot.open) || g.ride) return false
    const variant = spot.boxed ? 'box' : spot.cloth ? 'cloth' : spot.deck ? 'ground' : 'lift'
    action = {
      spot,
      q: 0,
      variant,
      point: spot.prop.position.clone(),
      duration: spot.actor ? 0.76 : spot.boxed ? 1.16 : 0.91,
    }
    mover().vx = mover().vz = 0
    toast = null
    streetSound('bump', 0.52, 0)
    return true
  }
  function reach(dt) {
    const a = action
    const { p } = g
    if (!a) return
    const { spot } = a
    const guard = here.heist?.guard
    if (guard?.locked || (guard?.danger && !a.grabbed)) {
      action = null
      if (!a.grabbed) message('Spotted  ·  Get out of sight', true)
      return
    }
    a.q += dt / a.duration
    if (!a.grabbed) {
      if ((spot.actor && !spot.live) || range(spot.point, p) > 1.79 || (!quiet() && !here.heist && !spot.open)) {
        message('Out of reach')
        action = null
        return
      }
      a.point.copy(spot.prop.position)
      if (a.q >= 0.52) {
        a.grabbed = true
        spot.prop.visible = false
        bag.push(spot)
        streetSound(spot.item.entry ? 'paper' : spot.item.kind === 'silk' ? 'bump' : 'coin', 0.68, 0)
        last = { x: p.x, z: p.z }
        safe = 0
      }
    }
    const s = mover()
    const angle = face(p, a.point)
    s.angle += turn(s.angle, angle) * smoothstep(a.q, 0, 0.18)
    g.will.root.rotation.y = s.angle
    if (a.q >= 1) {
      action = null
      if (!g.first) kit.burst(eye(p, 0.88))
    }
  }
  function escape(dt) {
    if (here.heist || (!action && !bag.length)) return
    // They have cried out already. He keeps what he can carry out of sight.
    if (cried && !action) {
      safe = gaze ? 0 : safe + dt
      exposure = 0
      if (safe > 1.2 && range(last, g.p) > 7) keep(false)
      return
    }
    const heat = g.writing.purse().heat
    const speed = quiet() ? 0.87 : 1.15
    if (gaze) {
      const close = range(gaze.at, g.p) < 1.65
      exposure += dt * (close ? 0.78 : 0.59) * gaze.seen * speed * (1 + heat * 0.007)
      safe = 0
      if (exposure >= 1) return caught(gaze.name, gaze)
    } else {
      exposure = max(0, exposure - dt * 0.93)
      if (!action && quiet() && g.moving < 0.16) safe += dt
      else safe = 0
    }
    if (last && !action && !exposure && (safe >= 2.65 || range(last, g.p) > 4.8)) keep()
  }
  function canToss() {
    const m = mover().motion
    return (
      quiet() &&
      !action &&
      !m.air &&
      !m.climb &&
      !m.squat &&
      !g.ride &&
      !g.props?.held && !g.will?.carryingWare && !g.rest &&
      !here?.heist?.guard.option &&
      !here?.heist?.guard.danger &&
      !here?.heist?.guard.locked &&
      !here?.heist?.done
    )
  }
  function toss() {
    if (!canToss()) return false
    if (cooldown) return true
    const { p, yaw } = g
    const to = p.clone()
    for (let d = 0.3; d <= 5.55; d += 0.15) {
      const x = p.x + d * sin(yaw),
        z = p.z - d * cos(yaw)
      if (
        !g.place.free(x, z, 0.035, 1.45) &&
        ![...witnesses.values()].some((w) => hypot(w.at.x - x, w.at.z - z) < 0.4)
      )
        break
      to.set(x, g.place.groundAt(x, z), z)
    }
    if (range(to, p) < 0.96) {
      message('Aim into open space')
      return true
    }
    cast = { t: 0, from: vec().copy(eye(p, 1.24)), to, until: 4.15 }
    cooldown = 5.45
    streetSound('swish', 0.57, 0)
    return true
  }
  function throwStep(dt, viewers) {
    if (cast) {
      cast.t += dt
      if (cast.t >= 0.68 && !cast.heard) {
        cast.heard = new Set()
        for (const w of viewers) {
          if (
            range(cast.to, w.at) < 5.3 &&
            abs(w.at.y - cast.to.y) < 1.4 &&
            visible(g, eye(w.at, 1.25), eye(cast.to, 0.53))
          )
            cast.heard.add(w.id)
        }
        const turned = here.heist?.guard.distract(cast.to)
        // Will can move or turn during the flight. Locate the impact at
        // the target, including the surface on the far side of a doorway.
        const { x, z } = cast.to
        const room = here.roomAt(x, z)
        const surface = floorAt(g.district, room?.outside ? null : room?.key, x, z, false)
        const { gain, pan } = placement(g.p, g.yaw, cast.to)
        streetSound('pebble', gain, pan, { x, z, surface })
        message(
          turned ? 'Ned turns to look' : cast.heard.size ? 'They turn to look' : 'Out of earshot',
          false,
          1.1,
        )
      }
      if (cast.t > cast.until) cast = null
    }
    arc(cast)
  }
  function update(dt) {
    g.trouble?.update(dt)
    if (here !== g.place || (!here.heist && record.day !== clock.day() && !action && !bag.length)) enter()
    if (g.mode || g.ride) {
      kit.root.visible = !g.ride
      return
    }
    kit.root.visible = true
    kit.start(dt)
    if (toast && (toast.time -= dt) <= 0) toast = null
    cooldown = max(0, cooldown - dt)
    alarm = max(0, alarm - dt)
    rest = max(0, rest - dt)
    if (here.heist?.done) return
    for (const spot of pockets.values()) if (spot) spot.live = false
    const viewers = here.heist ? [] : scout(dt)
    throwStep(dt, viewers)
    if (!here.heist) {
      aside.update(
        dt,
        viewers,
        pockets,
        empty,
        canToss() && !cast && !rest && !bag.length && !toast,
      )
    }
    discover()
    reach(dt)
    escape(dt)
  }
  function pose() {
    if (!here || g.mode || g.ride) return
    if (action) filch(g.will, action.point, action.spot.prop, action.q, action.variant)
    else if (cast && cast.t < 0.54 && !mover().motion.air && !here.heist?.guard.locked)
      filch(g.will, cast.to, null, cast.t / 0.54, 'feint')
    else if (aside.hint?.meter) listenIn(g.will, aside.hint.meter)
  }
  function offers(offer, prior) {
    if (!here || rest || action || !target || g.ride || here.heist?.done) return
    if ((!quiet() && !here.heist) || g.trouble?.line?.danger) return
    // Crouching also reveals gestures and lets Will listen at a shutter.
    // Keep those actions, and let a watched conversation start safely.
    if (/^Watch .*hands$|^Listen (at the hatch|to the bargain)$/.test(prior)) return
    if (here.household && gaze && prior?.startsWith('Talk to ')) return
    // They know what he is, and keep a hand on it.
    if (target.actor && g.trouble?.wary(target.id)) return
    if (
      prior &&
      (target.facing ||
        /peep|let it fall|recall|door|open the|wherry|gallery|passage|clerk’s answer/i.test(prior))
    )
      return
    if (target.boxed && locked()) return
    const spot = target
    const verb = spot.boxed ? 'Unlock and steal' : gaze ? 'Risk taking' : 'Steal'
    offer(verb + ' ' + spot.item.label + (spot.item.pence ? ' · ' + spot.item.pence + 'd' : ''), () =>
      take(spot),
    )
  }
  function hint() {
    if (!here || g.mode || g.ride) return
    if (action) return { text: action.spot.item.label, meter: min(1, action.q) }
    if (here.heist) {
      if (target?.boxed && locked()) return { text: 'Locked  ·  Try Ned’s belt or the gallery' }
      if (target && !target.actor && target.deck) return { text: 'Hidden on the ' + target.deck }
      return
    }
    if (bag.length)
      return {
        text: gaze
          ? 'Break their line of sight'
          : safe > 0.15
            ? 'Keep still…'
            : 'Move away or hide for a moment',
        danger: !!gaze,
        meter: exposure || min(1, safe / (cried ? 1.2 : 2.65)),
      }
    if (quiet() && target?.actor && g.trouble?.wary(target.id))
      return { text: target.item.owner + ' keeps a hand on ' + (target.item.kind === 'purse' ? 'the purse' : 'it') }
    if (aside.hint) return aside.hint
    if (quiet() && target?.facing)
      return { text: 'Get behind ' + target.item.owner + ' or draw their eye away' }
    if (quiet() && target && (target.item.entry || target.actor))
      return {
        text:
          (target.actor ? target.item.owner : '') +
          (target.item.entry ? (target.actor ? '  ·  ' : '') + target.item.entry.title : ''),
        danger: !!gaze,
      }
  }
  function debug() {
    const item = (s) => ({
      id: s.id,
      owner: s.item.owner,
      kind: s.item.kind,
      title: s.item.entry?.title,
      pence: s.item.pence,
      point: [s.point.x, s.point.y, s.point.z],
      foot: s.foot,
      deck: s.deck,
      angle: s.angle,
    })
    return {
      ...g.writing.purse(),
      seed,
      quiet: quiet(),
      seen: gaze?.name,
      exposure,
      cooldown,
      rest,
      safe,
      chain: record.chain,
      taken: bag.map(item),
      action: action?.q,
      focus: target?.id,
      aside: aside.hint?.text,
      nearby: [...spots, ...pockets.values()]
        .filter(
          (s) =>
            s && (!s.actor || s.live) && !has(s.id) && !empty(s.id) && !(s.item.kind === 'key' && hasKey()),
        )
        .map(item),
    }
  }
  reset()
  return {
    reset,
    update,
    before,
    // Out of an opened crate (src/hands), which needs no creeping up on.
    take: (spot) => take(spot),
    offers,
    hint,
    pose,
    toss,
    debug,
    has,
    keep,
    caught,
    // What he holds is taken back. Returns how many things there were.
    drop() {
      const had = goods().length
      if (!here?.heist) bag = []
      last = action = null
      cried = false
      safe = exposure = 0
      return had
    },
    canToss,
    get locked() {
      return locked()
    },
    get listening() {
      return !!aside.hint
    },
    get busy() {
      return !!action
    },
    get subject() {
      return action?.point || (quiet() && target?.point)
    },
    get count() {
      return goods().length
    },
    get open() {
      return has('desk') ? 1 : action?.spot.boxed ? action.q : 0
    },
    get face() {
      return action
        ? filchLook(action.q, action.variant)
        : cast && cast.t < 0.54
          ? filchLook(cast.t / 0.54, 'feint')
          : null
    },
    // What has just come of it, for the game's one line of news.
    get passing() {
      return g.ride ? null : toast
    },
    get status() {
      const guard = here?.heist?.guard
      return {
        // Something could be lifted here, if he went quietly.
        near: !!target?.actor || (!!target && !here?.heist),
        quiet: quiet(),
        exposure: guard?.notice ?? exposure,
        watcher: gaze,
        alert: guard?.danger || !!gaze,
        hidden: here?.heist?.hidden || g.district?.house?.concealed,
        count: goods().length,
        cooldown,
        chain: record.chain,
        focused: action || (!quiet() && !here?.heist) ? null : target,
        cast,
        key: hasKey(),
      }
    },
  }
}
