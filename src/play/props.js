import * as T from 'three'
import { DT, clamp, delta } from '../lab/encounter.js'
import { ease, arc, effort, liftTime, castTime, lowerTime } from './handling.js'
import { vec } from '../players/geometry.js'
import { propAssets, hold, reachable } from './propModels.js'
import { heightAt } from '../world/ground.js'
import { vitality } from '../world/vitality.js'
import { inside } from '../world/limits.js'
import { physical } from '../things/physical.js'
import { objectsFor } from '../things/scene.js'
import { transfers } from '../things/transfers.js'
import { cityGoods } from './street-tools.js'
import { impacts, propRadius as radius } from './impacts.js'

const { abs, min, max, sin, cos, hypot, PI, atan2, exp } = Math
const { lerp } = T.MathUtils
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
const Y = vec(0, 1, 0),
  Z = vec(0, 0, 1)
const angular = (v, axis = Y) => new T.Quaternion().setFromAxisAngle(axis, v)
const gripY = p => physical[p.kind].carry.grip
const length = p => physical[p.kind].carry.length
function floor(p) {
  const c = abs(cos(p.tilt)),
    s = abs(sin(p.tilt)),
    g = heightAt(p.x, p.z)
  if (p.kind !== 'barrel') return g + length(p) * c + radius(p) * s
  return g + max(0.292 * c + 0.194 * s, 0.264 * c + 0.221 * s, 0.117 * c + 0.236 * s)
}
function orient(p) {
  return angular(p.yaw).multiply(angular(p.tilt, Z)).multiply(angular(p.roll))
}
function makeItems(road, positions, start) {
  return positions.slice(start).map(([kind, a, b], index) => {
    const i = start + index
    const cask = kind === 'barrel'
    const support = positions[i - 1]
    const { x, z } = road.outside({ x: a, z: b }, cask ? 0.31 : 0.14)
    const p = {
      kind,
      x,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: cask ? i * 1.26 : support ? atan2(support[2] - b, a - support[1]) : 0,
      roll: 0,
      tilt: cask ? 0 : kind === 'pike' ? -0.265 : PI - 0.253,
      lean: !cask,
      rolling: false,
      active: false,
      cool: 0,
      ignore: 0,
    }
    p.y = floor(p)
    return p
  })
}
function wake(p, vx, vz, vy = 0) {
  p.vx = vx
  p.vz = vz
  p.vy = vy
  p.active = true
  p.lean = false
  p.changed = true
  if (hypot(vx, vz) > (physical[p.kind].carry.tipSpeed ?? Infinity)) p.rolling = true
  if (p.rolling) p.yaw = atan2(vx, vz)
}

// After a bump the hoop turns with distance travelled. Only fast or
// airborne barrels fall onto their sides. A slow nudge slides the base.
function bounce(a, nx, nz, elasticity) {
  const along = a.vx * nx + a.vz * nz
  if (along >= 0) return
  a.vx -= (1 + elasticity) * along * nx
  a.vz -= (1 + elasticity) * along * nz
}

export function streetProps(group, world, actor, ui, effect, entries, positions = cityGoods, objects = {}) {
  const { sim, will, folk } = world
  const { root, spine, limbs, height } = actor
  const assets = propAssets(group)
  const state = (will.props ??= { items: [], index: -1, phase: 'free', since: 0, aim: 0 })
  const { items } = state
  const limits = objects.bounds ?? sim.limits
  const beyond = objects.beyond ?? sim.beyond
  const onGround = (x, z, r) => inside(limits, x, z, r) || beyond?.(x, z, r)
  const contacts = impacts(world, {
    scene: objectsFor(objects.root ?? group), bounds: limits,
    ground: objects.ground, memory: objects.memory,
  }, effect, wake, startle)
  const stalls = positions.map((row) => row.join(':'))
  // A street with no goods of its own still keeps what is carried into it.
  const street = objects.placeId ?? stalls[0] ?? group.uuid
  const { moved, flush } = transfers(actor, objects.seed)
  // The City saves the whole simulation, including in-flight objects.
  // Elsewhere keep only the final placement of tools that have moved.
  const placements = objects.inventoryInSnapshot ? null : objects.memory
  const keyAt = i => 'prop/' + stalls[i]
  function baseAt(p) {
    let base = 0
    for (const b of world.road.nearby(p)) {
      if (b.top && p.x > b.x && p.z > b.z && p.x < b.X && p.z < b.Z) base = max(base, b.top)
    }
    return base
  }
  function setDown(p) {
    const barrel = p.kind === 'barrel'
    p.rolling = barrel && abs(p.tilt) > PI / 4
    p.tilt = barrel ? p.rolling ? -PI / 2 : 0 : PI / 2
    p.lean = p.active = false
    p.vx = p.vy = p.vz = p.cool = p.ignore = 0
    p.base = baseAt(p)
    p.y = floor(p) + p.base
  }
  // City saves before road crossings contained only the native slots.
  // Keep any imports after those slots when the layout gains more goods.
  const count = state.nativeCount ?? items.length
  const extra = makeItems(world.road, positions, count)
  items.splice(count, 0, ...extra)
  if (state.index >= count) state.index += extra.length
  state.nativeCount = positions.length
  function slot(key) {
    const home = stalls.indexOf(key)
    if (home !== -1) return home
    const i = items.findIndex((p) => (p.away || p.origin) === key)
    return i < 0 ? items.length : i
  }
  // A returned prop fills its own place. In particular, removing a barrel
  // must not turn the next barrel into the stand for its leaning pike.
  for (let i = 0; i < items.length; i++) {
    const p = items[i]
    if (p.origin && (!moved.has(p.origin) || moved.get(p.origin).street === street))
      moved.set(p.origin, { street, item: p })
    const saved = !p.away && !p.origin && placements?.read(keyAt(i))
    if (saved && onGround(saved.x, saved.z, 0)) setDown(Object.assign(p, saved))
    if (p.away && i < stalls.length && !moved.has(p.away)) {
      // Older saves have no record of the street that received it.
      items[i] = makeItems(world.road, positions, i)[0]
    }
  }
  for (const [key, record] of moved) {
    const i = slot(key)
    if (record.street === street) {
      if (record.item.y == null) setDown(record.item)
      items[i] = record.item
    } else if (i < items.length) {
      items[i] = { away: key }
      if (state.index === i) {
        state.index = -1
        state.queued = false
        state.phase = 'free'
      }
    }
  }
  const drawings = items.map((p, i) => (p.away ? null : assets(p.kind, p.design ?? i)))
  // Small things a street layer lets Will take in one hand: a ball, a bowl,
  // an apple (src/london/loose.js). A hand offers them through `near`, and
  // while it holds one it answers act, drop and the pose of the arm.
  const hands = []
  let holder = null
  function handle(hand) {
    hands.push(hand)
    hand.bind?.({
      actor, spine, limbs, root, sim, will,
      say: (line) => ui.say?.(line), heading: () => ui.heading?.() ?? 0, effect,
      take: () => { holder = hand },
      free: () => { if (holder === hand) holder = null },
    })
    return () => {
      if (holder === hand) {
        hand.drop(true)
        holder = null
      }
      hands.splice(hands.indexOf(hand), 1)
    }
  }
  const hit = new Set()
  // An impact carried into a newly loaded walk can predate its clock.
  let contactTime = null, swished = false
  const current = () => items[state.index]
  function begin(phase) {
    state.phase = phase
    state.since = sim.clock
    hit.clear()
    contactTime = null
    swished = false
  }

  function depict(p, i, attached = false) {
    if (p.away) return
    const { mesh, shade } = drawings[i]
    if (!attached) {
      mesh.position.set(p.x, p.y, p.z)
      mesh.quaternion.copy(orient(p))
    }
    if (p.kind === 'barrel') mesh.children[0].rotation.y = attached ? p.seam || 0 : 0
    const visible = attached || dist(p, will) < 52
    mesh.visible = visible
    const shadow = attached ? mesh.position : p
    shade.visible = visible
    if (!visible) return
    const cask = p.kind === 'barrel',
      lying = abs(abs(p.tilt) - PI / 2) < 0.05
    const altitude = max(0, shadow.y - (attached ? heightAt(shadow.x, shadow.z) : floor(p) + (p.base || 0)))
    shade.position.set(shadow.x, 0.004 + heightAt(shadow.x, shadow.z) + (attached ? 0 : p.base || 0), shadow.z)
    shade.rotation.y = p.yaw
    shade.scale.set(cask ? 0.96 : lying ? 2.4 * length(p) : 0.53, 1, cask ? 0.84 : 0.34)
    shade.material.opacity = 0.96 / (1 + altitude * 3.5)
  }
  items.forEach((p, i) => depict(p, i))
  function near() {
    if (holder) return holder.offer?.() ?? null
    if (actor.carryingWare || actor.restPose || current() || state.phase !== 'free' || (will.y || 0) > 1.1) return null
    let best = Infinity,
      index = -1
    const yaw = ui.heading()
    for (let i = 0; i < items.length; i++) {
      const p = items[i]
      if (p.away) continue
      const d = dist(will, p)
      if (d > 1.72 || p.y - heightAt(will.x, will.z) > 1.49 || hypot(p.vx, p.vz) > 2.46) continue
      const aim = delta(atan2(p.x - will.x, will.z - p.z), yaw)
      if (abs(aim) > 1.92 && d > 0.83) continue
      const score = d + 0.83 * (1 - cos(aim))
      if (
        score >= best ||
        (!world.road.line(will, p, 0.055) &&
          !world.road.nearby(p).some((b) => b.top && p.x > b.x && p.x < b.X && p.z > b.z && p.z < b.Z))
      )
        continue
      best = score
      index = i
    }
    if (index === -1) {
      if (will.handsBusy) return null
      for (const hand of hands) {
        const offer = hand.near?.(yaw)
        if (offer) return offer
      }
      return null
    }
    const p = items[index]
    return [
      'Pick up ' + physical[p.kind].carry.name,
      () => {
        if (current() || dist(will, p) > 1.85) return
        state.index = index
        state.aim = atan2(p.x - will.x, p.z - will.z)
        if (p.kind === 'barrel') p.seam = delta(p.yaw + p.roll, state.aim)
        // Reach low for a tool lying flat. A broom against a wall can
        // already have its grip at the height of the hand.
        const grip = p.y + (gripY(p) ?? 0) * cos(p.tilt) - heightAt(will.x, will.z)
        state.bend = clamp((1.08 - grip / (height || 1)) / 0.78, 0.12, 1)
        begin('lift')
        effect('step', p)
        ui.say(p.kind === 'barrel' ? 'Aim with the camera' : p.kind === 'pike' ? 'Face your target and thrust' : 'Face your target and swing')
      },
    ]
  }

  function act() {
    if (holder) return holder.act()
    if (!current()) return false
    if (state.phase === 'lift') {
      state.queued = true
      return true
    }
    if (state.phase === 'hold') {
      state.aim = PI - ui.heading()
      begin(current().kind === 'barrel' ? 'throw' : 'swing')
    }
    return true
  }
  function release(toss) {
    const p = current()
    const mesh = drawings[state.index].mesh
    const from = mesh.position
    const angle = toss ? state.aim : will.angle
    const x = sin(angle),
      z = cos(angle)
    const reach = toss ? 0.535 : 0.543
    const lowering = state.phase === 'lower'
    const start = lowering ? from : { x: will.x + reach * x, z: will.z + reach * z }
    const clear = onGround(start.x, start.z, radius(p)) && world.road.line(will, start, radius(p) + 0.02)
    p.x = clear ? start.x : will.x
    p.z = clear ? start.z : will.z
    p.tilt = 0
    p.roll = p.seam || 0
    p.seam = 0
    p.yaw = angle
    if (lowering && p.kind !== 'barrel') {
      // Leave a tool pointing along the shaft in Will's hand. Recover
      // its three rotation angles for the rolling and settling solver.
      const shaft = Y.clone().applyQuaternion(mesh.quaternion)
      p.tilt = Math.acos(clamp(shaft.y, -1, 1))
      p.yaw = atan2(shaft.z, -shaft.x)
      const spin = orient(p).invert().multiply(mesh.quaternion)
      p.roll = 2 * atan2(spin.y, spin.w)
    }
    p.y = max(floor(p), from.y)
    p.ignore = sim.clock + 0.36
    p.rolling = toss
    const power = toss ? 7.37 : lowering ? 0.25 : 1.12
    wake(p, power * x + (toss ? 0.34 * will.vx : 0), power * z + (toss ? 0.34 * will.vz : 0), toss ? 2.78 : 0)
    if (toss) {
      effect('hurl', p)
      will.vx -= x * 0.67
      will.vz -= z * 0.67
    }
    state.index = -1
    state.queued = false
  }
  function drop() {
    if (holder) return holder.drop()
    const p = current()
    if (!p) return false
    if (state.phase === 'lower') return true
    if (state.phase === 'hold' && !will.freeFeet) {
      state.bend = p.kind === 'barrel' ? 1 : 0.69
      begin('lower')
      return true
    }
    release(false)
    begin('free')
    return true
  }
  function warp() {
    holder?.drop(true)
    if (current()) release(false)
    begin('free')
  }

  // Cross the same plane as Will. The two walks have different clocks
  // and bearings, so carry elapsed time and rotate the aim and the grip.
  function depart(gate) {
    holder?.drop(true)
    const p = current()
    if (!p) {
      warp()
      return null
    }
    const i = state.index
    const { mesh, shade } = drawings[i]
    const [x, z] = gate.point(mesh.position.x, mesh.position.z)
    const [u, v] = state.phase === 'lift' ? gate.point(p.x, p.z) : [x, z]
    const item = {
      ...p, origin: p.origin ?? stalls[i], design: p.design ?? i,
      x: u, z: v, y: state.phase === 'lift' ? p.y : mesh.position.y,
      yaw: p.yaw + gate.angle, base: 0, active: false, rolling: false, lean: false,
      vx: 0, vy: 0, vz: 0, cool: 0, ignore: 0, touched: null,
    }
    const load = {
      item, phase: state.phase, queued: state.queued, aim: state.aim + gate.angle, bend: state.bend,
      age: sim.clock - state.since, swished, struck: hit.has(entries),
      recoil: contactTime == null ? null : sim.clock - contactTime,
      position: vec(x, mesh.position.y, z),
      rotation: angular(gate.angle).multiply(mesh.quaternion),
    }
    mesh.visible = shade.visible = false
    placements?.forget(keyAt(i))
    items[i] = { away: item.origin }
    state.index = -1
    state.queued = false
    begin('free')
    return load
  }
  function arrive(load) {
    if (!load) return
    const p = load.item
    const i = slot(p.origin)
    items[i] = p
    moved.set(p.origin, { street, item: p })
    const drawing = (drawings[i] ??= assets(p.kind, p.design))
    drawing.mesh.position.copy(load.position)
    drawing.mesh.quaternion.copy(load.rotation)
    state.index = i
    state.aim = load.aim
    state.bend = load.bend
    state.queued = load.queued
    begin(load.phase)
    state.since -= load.age
    swished = load.swished
    if (load.struck && entries) hit.add(entries)
    if (load.recoil != null) contactTime = sim.clock - load.recoil
    depict(p, i, true)
  }

  // A strike or a fast rolling cask gives one physical shove and one
  // spoken response. This never changes the ownership of the purse.
  function startle(s, nx, nz, force, tool) {
    if (s.away || (s.react && sim.clock - s.react.time < 0.69)) return
    // Ignore the little shoves of people moving round the market.
    if (tool || force > .8) vitality.fight()
    const side = Math.sign(sin(atan2(nx, nz) - s.angle)) || 1
    const kind = s.carry
      ? 'books'
      : s.firm
        ? 'brace'
        : ['turn', 'startle', 'recoil', 'protest'][(s.index + s.serial) % 4]
    const kick = (force * (s.firm ? 0.76 : 1.68)) / max(0.66, s.mass)
    s.vx += nx * kick
    s.vz += nz * kick
    s.react = {
      kind,
      force,
      nx,
      nz,
      side,
      rate: 1,
      style: sin(s.index + 2 * s.serial),
      time: sim.clock,
      look: atan2(-nx, -nz),
      target: 0,
    }
    s.serial++
    s.memory.wrong++
    if (tool) world.deed?.({ what: 'fight', who: s })
    s.stay = sim.clock + 0.85
    s.greet = sim.clock + 33
    const lines = tool
      ? ['Those are my best stockings!', 'Softly, Will!', 'Mind my head!']
      : ['A runaway cask!', 'Have a care, Will!', 'Stay it there!']
    world.speak(s, lines[s.index % 3], 'neighbours', s.firm ? 'scold' : 'point', 2.35, 6, will)
    // Whatever they held may go too (town/drops.js).
    objects.startled?.(s, nx, nz, force, tool)
    effect('bump', s)
    sim.kick = 0.022 * force
  }

  // Check contact along the moving shaft, in addition to its tip. The
  // wall test prevents hitting somebody through a shutter.
  function sweep(start, tip, kind = current().kind) {
    // One blow per swing. A haft that struck a door cannot hit the person
    // behind it as the wood gives way.
    if (entries && kind !== 'broom') {
      if (hit.has(entries)) return
      if (entries.impact(start, tip, 0.075, kind, kind === 'pike' ? 8 : 5)) {
        hit.add(entries)
        contactTime = sim.clock
        return
      }
    }
    const x = tip.x - start.x,
      z = tip.z - start.z
    const reach = x * x + z * z || 1
    function touch(target, size) {
      if (hit.has(target) || dist(will, target) > 2.3) return false
      const u = clamp(((target.x - start.x) * x + (target.z - start.z) * z) / reach)
      const h = lerp(start.y, tip.y, u)
      if (
        h > size ||
        hypot(target.x - start.x - u * x, target.z - start.z - u * z) > (target.r || radius(target)) + 0.154
      )
        return false
      if (!world.road.line(will, target, 0.008)) return false
      hit.add(target)
      return true
    }
    for (const s of folk)
      if (!s.away && touch(s, heightAt(s.x, s.z) + (s.y || 0) + s.d.height * 0.01)) {
        const a = atan2(s.x - will.x, s.z - will.z) - 0.61
        startle(s, sin(a), cos(a), 0.95, true)
      }
    contacts.strike(kind, touch)
    for (const p of items)
      if (!p.away && p !== current() && touch(p, p.y + 0.38)) {
        const a = atan2(p.x - will.x, p.z - will.z) - 0.41
        wake(p, sin(a) * 4.62, cos(a) * 4.62, 1.46)
        effect(p.kind === 'barrel' ? 'wood' : 'bump', p)
      }
  }

  // A release starts at the last two solved wrists. Keep the angles in
  // the save so a reload during the follow-through cannot drop the arms.
  function letGo(toss) {
    state.follow = limbs.map(({ shoulder, elbow, wrist }) =>
      [...shoulder.quaternion.toArray(), ...elbow.quaternion.toArray(), ...wrist.quaternion.toArray()])
    release(toss)
    begin(toss ? 'recover' : 'settle')
  }

  const oldJoint = new T.Quaternion(), toChest = new T.Matrix4()
  const point = vec(), local = vec(), correction = vec()
  function recover(t) {
    const toss = state.phase === 'recover'
    const bend = effort(state, t)
    const thrust = toss ? 1 - ease(t, 0.055, 0.38) : 0
    const reach = 1 - ease(t, 0.027, 0.36)
    const follow = arc(t, 0, 0.085, 0.323)
    spine.rotation.x += 0.16 * thrust + 0.985 * bend + (toss ? 0.087 : 0.042) * follow
    actor.head.rotation.x -= 0.14 * thrust + 0.367 * bend
    for (let i = 0; i < limbs.length; i++) {
      const l = limbs[i], from = state.follow?.[i]
      if (!from) continue
      l.shoulder.quaternion.slerp(oldJoint.fromArray(from), reach)
      l.elbow.quaternion.slerp(oldJoint.fromArray(from, 4), reach)
      l.wrist.quaternion.slerp(oldJoint.fromArray(from, 8), reach)
      l.shoulder.rotation.z += l.d * (toss ? 0.15 : 0.118) * follow
      l.shoulder.rotation.x -= (toss ? 0.083 : 0.18) * follow
      l.grasp?.(0.14, reach)
    }
    if (t >= 0.38) {
      state.follow = null
      begin('free')
    }
  }

  // The pelvis has already taken the weight. Reach over the rim, draw
  // the load close while standing up, and lead a throw with the chest.
  function carry() {
    const p = current()
    const t = sim.clock - state.since
    if (state.phase === 'recover' || state.phase === 'settle') return recover(t)
    if (!p) return
    const cask = p.kind === 'barrel',
      lifting = state.phase === 'lift',
      lowering = state.phase === 'lower',
      casting = state.phase === 'throw',
      swinging = state.phase === 'swing',
      pike = p.kind === 'pike'
    const pull = lifting ? ease(t, 0.144, liftTime) : 1
    const down = lowering ? ease(t, 0.021, lowerTime) : 0
    const dip = effort(state, t)
    const load = casting ? arc(t, 0, 0.126, castTime) : 0
    const fling = casting ? clamp((t - 0.112) / (castTime - 0.112)) ** 2.25 : 0
    const wind = swinging ? arc(t, 0, 0.11, 0.252) : 0
    const sweepTime = swinging ? ease(t, 0.128, 0.369) : 0
    const reset = swinging ? ease(t, 0.367, 0.702) : 0
    // The point drops before the thrust. A hard strike recoils through
    // both hands and shoulders, then the shaft settles back on guard.
    const drive = !swinging ? 0 : pike
      ? ease(t, 0.121, 0.28) * (1 - ease(t, 0.329, 0.612))
      : arc(t, 0.107, 0.26, 0.517)
    const align = pike && swinging ? ease(t, 0.091, 0.247) * (1 - ease(t, 0.387, 0.673)) : 0
    const age = sim.clock - contactTime
    const recoil = contactTime == null ? 0 : sin(34 * age) * exp(-13 * age)
    const flex = contactTime == null ? 0 : sin(69 * age) * exp(-16 * age)
    const right = -1
    const chest = swinging ? ease(t, 0.086, 0.314) : 0
    const bodyTurn = pike ? -0.17 * wind + 0.07 * drive : right * (0.5 * wind - 0.71 * chest) * (1 - reset)
    const step = will.feet?.phase ?? 0
    const moving = ease(will.speed || 0, 0.12, 2)
    const balance = moving * sin(step - 0.38)
    const heave = moving * cos(2 * step - 0.82)
    const cradle = pull * (1 - down) * (1 - fling)
    const draw = cask ? -0.075 * cradle - 0.066 * load + 0.16 * fling : 0.225 * drive
    spine.rotation.x += 0.985 * dip + draw - 0.139 * recoil - (pike ? 0.055 * wind : 0)
    spine.rotation.y += bodyTurn + 0.04 * recoil - (cask ? 0 : 0.139 * dip)
    spine.rotation.z += right * (0.085 * wind - 0.141 * drive) + (cask ? 0.029 * balance : 0.083 * dip)
    actor.head.rotation.y -= 0.72 * bodyTurn
    actor.head.rotation.x += -0.367 * dip - 0.73 * draw + 0.106 * recoil - 0.074 * align
    const mesh = drawings[state.index].mesh
    const offset = vec(
      right * (0.275 + 0.091 * wind - 0.181 * drive) - 0.028 * balance,
      0.13 + 0.165 * wind + 0.025 * drive - 0.024 * heave,
      0.303 + 0.124 * drive + 0.039 * balance,
    )
    // Bring the pike across the body with both hands, lower the point
    // and drive it forward as the shoulder follows the rear hand.
    if (pike)
      offset.set(
        -0.22 + 0.046 * drive - 0.017 * balance,
        0.187 + 0.054 * wind + 0.095 * drive + 0.026 * recoil - 0.014 * heave,
        0.19 - 0.096 * wind + 0.056 * drive - 0.112 * recoil + 0.016 * balance,
      )
    const angle = pike
      ? lerp(0.94 + 0.19 * wind, 0.062, align) + 0.035 * flex
      : right * lerp(lerp(1.031 + 0.69 * wind, -0.934, sweepTime), 1.031, reset)
    const pitch = pike
      ? lerp(0.825 + 0.035 * sin(sim.clock * 2.77) + 0.041 * heave, 1.36, align) + 0.067 * flex
      : lerp(0.45 + 0.081 * sin(sim.clock * 2.77) + 0.1 * balance, 1.78, drive) - 0.173 * wind
    // Start at the real grip rather than rotating a long handle about
    // its middle. Both hands follow the shaft throughout the movement.
    const axis = vec(sin(angle) * sin(pitch), cos(pitch), cos(angle) * sin(pitch))
    const target = offset
    const turn = new T.Quaternion()
    if (cask) {
      const path = lifting ? sin(PI * pull) : sin(PI * down)
      target.set(
        0.43 * actor.hips.position.x - 0.018 * balance,
        actor.hips.position.y + 0.187 - 0.043 * load + 0.216 * fling - 0.014 * heave,
        0.405 - 0.057 * load + 0.161 * fling + 0.018 * heave,
      )
      root.localToWorld(target)
      turn.copy(root.quaternion).multiply(angular(0.032 * sin(sim.clock * 2.9) + 0.034 * balance, Z))
      mesh.position.set(p.x, p.y, p.z).lerp(target, pull)
      if (lifting) {
        // Take up slack horizontally first, then raise the base off the stones.
        const approach = ease(t, 0.03, 0.173)
        const near = min(0.904 * height, dist(will, p))
        const w = approach * (1 - pull)
        mesh.position.x += (will.x + sin(will.angle) * near - p.x) * w
        mesh.position.z += (will.z + cos(will.angle) * near - p.z) * w
      }
      if (lowering) {
        mesh.position.x = lerp(mesh.position.x, will.x + 0.597 * sin(will.angle), down)
        mesh.position.z = lerp(mesh.position.z, will.z + 0.597 * cos(will.angle), down)
        mesh.position.y = lerp(mesh.position.y, heightAt(mesh.position.x, mesh.position.z) + 0.314, down)
      }
      mesh.position.y += 0.037 * path
      mesh.quaternion.copy(turn)
      if (lifting) mesh.quaternion.slerp(orient(p).multiply(angular(-(p.seam || 0))), 1 - pull)
    } else {
      spine.localToWorld(target)
      turn.setFromUnitVectors(Y, axis).premultiply(spine.getWorldQuaternion(new T.Quaternion()))
      if (lowering) {
        target.lerp(root.localToWorld(vec(-0.162, 0.541, 0.523)), down)
        turn.slerp(angular(will.angle, Y).multiply(angular(1.38, vec(1, 0, 0))), down)
      }
      if (lifting) {
        const initial = orient(p)
        const start = vec(0, gripY(p), 0).applyQuaternion(initial).add(p)
        target.lerp(start, 1 - pull)
        turn.slerp(initial, 1 - pull)
      }
      mesh.quaternion.copy(turn)
      mesh.position.set(0, -gripY(p), 0).applyQuaternion(turn).add(target)
    }
    spine.updateWorldMatrix(true, false)
    toChest.copy(spine.matrixWorld).invert()
    const rim = lifting ? 1 - ease(t, 0.185, 0.362) : down
    function contact(l) {
      if (cask) point.set(l.d * (0.224 - 0.043 * rim), -0.027 + 0.25 * rim, -0.019 - 0.064 * rim)
      else point.set(-l.d * 0.008, gripY(p) + (pike && l.d !== right ? 0.26 : 0), 0)
      return point.applyQuaternion(mesh.quaternion).add(mesh.position).applyMatrix4(toChest)
    }
    if (lifting || lowering) {
      // Near the end of a reach the length of the arm sets the path.
      // Project both grips, allowing the leading hand to arrive first.
      for (const l of limbs) {
        if (!(cask || pike || l.d === right)) continue
        const taking = lifting ? ease(t, cask ? 0.119 : 0.056, pike && l.d !== right ? 0.223 : 0.165) : 1
        local.copy(contact(l))
        reachable(l, local)
        if (point.distanceToSquared(local) > 1e-10) {
          correction.copy(point).applyMatrix4(spine.matrixWorld)
          mesh.position.addScaledVector(local.applyMatrix4(spine.matrixWorld).sub(correction), taking)
        }
      }
    }
    for (const l of limbs) {
      if (!cask && !pike && l.d !== right) {
        const check = 0.23 * dip + 0.21 * drive + 0.15 * wind
        l.shoulder.rotation.x += 0.36 * dip + drive * 0.48 - wind * 0.29
        l.shoulder.rotation.z += l.d * check
        l.elbow.rotation.x -= 0.61 * drive
        continue
      }
      const delay = l.d === right ? 0 : pike ? 0.046 : 0.012
      const grip = lifting ? ease(t, delay, (pike ? 0.196 : 0.164) + delay) : 1
      hold(l, contact(l), grip)
      l.grasp?.(lerp(0.16, cask ? 0.43 : 1.03, grip * (1 - fling)), cask ? 0.42 : 0)
    }
    depict(p, state.index, true)
    if (lifting && t >= liftTime) {
      begin('hold')
      effect('step', will)
      if (state.queued) {
        state.queued = false
        act()
      }
    }
    if (casting && t >= castTime) letGo(true)
    if (lowering && t >= lowerTime) letGo(false)
    if (swinging) {
      if (!swished && t >= 0.124) {
        effect('swish', will)
        swished = true
      }
      if (t > 0.145 && t < 0.418) {
        const hand = mesh.localToWorld(vec(0, gripY(p), 0))
        const tip = mesh.localToWorld(vec(0, length(p), 0))
        sweep(hand, tip)
      }
      if (t >= 0.702) begin('hold')
    }
  }
  function knock(p, strength) {
    if (strength > 1.12 && p.cool < sim.clock) {
      effect('bump', p)
      p.cool = sim.clock + 0.163
    }
  }
  function wall(p, r) {
    // Stop at the edge of the actual street. The south walk extends
    // hundreds of metres beyond the market rectangle.
    const x = p.x + p.vx * DT, z = p.z + p.vz * DT
    const next = { x: p.x, z: p.z, y: p.y + p.vy * DT }
    if (onGround(x, p.z, r)) next.x = x
    else p.vx *= -0.42
    if (onGround(next.x, z, r)) next.z = z
    else p.vz *= -0.42
    const speed = hypot(p.vx, p.vz)
    if (p.kind === 'barrel' && speed >= 4 && entries?.impact(p, next, r, p.kind, speed)) {
      p.vx *= 0.38
      p.vz *= 0.38
      p.vy = max(0.54, p.vy * -0.18)
      p.roll += 0.16
      // The broken door is still in this tick's collision list.
      return
    }
    p.x = next.x
    p.z = next.z
    for (const b of world.road.nearby(p)) {
      if ((!b.high && p.y - heightAt(p.x, p.z) > 1.54) || (b.top && p.y - floor(p) > b.top - 0.022)) continue
      const dx = p.x - clamp(p.x, b.x, b.X),
        dz = p.z - clamp(p.z, b.z, b.Z)
      const d = hypot(dx, dz)
      if (d >= r) continue
      if (d < 0.00001) {
        const away = world.road.outside(p, r + 0.01)
        p.x = away.x
        p.z = away.z
        p.vx *= -0.5
        p.vz *= -0.5
        continue
      }
      p.x += dx * (r / d - 1)
      p.z += dz * (r / d - 1)
      knock(p, hypot(p.vx, p.vz))
      bounce(p, dx / d, dz / d, 0.46)
    }
  }
  // The long shaft can come to rest beside a wall. Give it the nearest
  // angle that keeps both ends on this side of the wall.
  function settlePike(p) {
    for (let i = 0; i <= 18; i++) {
      const angle = p.yaw + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * PI / 18
      const dx = length(p) * cos(angle), dz = length(p) * sin(angle)
      if (world.road.line({ x: p.x - dx, z: p.z + dz }, { x: p.x + dx, z: p.z - dz }, 0.025)) {
        p.yaw = angle
        return
      }
    }
  }
  function move(p, i) {
    const cask = p.kind === 'barrel',
      r = radius(p)
    if (p.lean) {
      const support = items[i - 1]
      if (!support || support.away || current() === support || dist(p, support) > 0.6 || support.rolling) wake(p, 0, 0)
    }
    // Reuse the walkers' order from the start of this tick. Allow for
    // a step since then, and check the actual separation at contact.
    if (cask || p.lean || p.active) {
      const people = sim.byZ || folk
      let first = 0, end = people.length
      if (sim.byZ) while (first < end) {
        const mid = (first + end) >> 1
        if (people[mid].oldZ < p.z - 1.6) first = mid + 1
        else end = mid
      }
      for (let j = first; j < people.length; j++) {
        const s = people[j]
        if (sim.byZ && s.oldZ > p.z + 1.6) break
        if (s === will || s.away) continue
        const dx = s.x - p.x,
          dz = s.z - p.z
        if (abs(dx) > 1 || abs(dz) > 1) continue
        const feet = heightAt(s.x, s.z) + (s.y || 0)
        if (feet > p.y + r || p.y - r > feet + s.d.height / 100) continue
        const d = hypot(dx, dz),
          overlap = s.r + r - d
        if (overlap <= 0) continue
        const nx = d > 0.0001 ? dx / d : 1,
          nz = d > 0.0001 ? dz / d : 0
        const speed = p.vx * nx + p.vz * nz
        const entry = max(0, -s.vx * nx - s.vz * nz)
        if (speed > 1.52) {
          startle(s, nx, nz, clamp(speed * 0.237, 0.41, 1.14), false)
          bounce(p, nx, nz, 0.21)
          p.vy = max(0.5, p.vy)
        }
        const shove = entry * (cask ? 0.68 : 0.41)
        if (p.lean || entry > 0.04 || p.active || overlap > 0.042) {
          p.x -= nx * overlap
          p.z -= nz * overlap
          const amount = max(0, shove + speed)
          if (amount > 0.1 || p.lean || !p.active) {
            wake(p, p.vx - nx * amount, p.vz - nz * amount, p.vy)
            knock(p, entry)
          }
        }
      }
    }
    if (!p.active) return
    wall(p, r)
    const speed = hypot(p.vx, p.vz)
    if (cask) {
      if (p.rolling) {
        if (speed > 0.21) p.yaw += clamp(delta(atan2(p.vx, p.vz), p.yaw), -0.14, 0.14)
        p.tilt = max(-PI / 2, p.tilt - 5.7 * DT)
        p.roll += (speed * DT) / r
      }
    } else {
      p.tilt += clamp(PI / 2 - p.tilt, -4 * DT, 4 * DT)
      p.yaw += 0.06 * speed
    }
    p.vy -= 14.2 * DT
    p.y += p.vy * DT
    // A thrown cask can land on a chest or on the deck, then roll off.
    p.base = baseAt(p)
    const floorY = floor(p) + p.base
    if (p.y <= floorY) {
      p.y = floorY
      knock(p, -p.vy)
      const hard = p.vy < -1.1
      p.vy = hard ? -p.vy * (cask ? 0.37 : 0.19) : 0
      const loss = cask && p.rolling ? 1.12 : 5.44
      const drag = exp(-loss * DT) * (hard ? 0.81 : 1)
      p.vx *= drag
      p.vz *= drag
      if (!hard && speed < 0.053 && (cask ? !p.rolling || p.tilt <= -1.57 : abs(p.tilt - PI / 2) < 0.01)) {
        p.vx = p.vz = 0
        if (p.kind === 'pike') settlePike(p)
        p.active = false
      }
    }
    // Transfer momentum to a second cask, or tip over a leaning broom.
    for (const q of items) {
      if (q.away || q === p || q === current() || (!cask && q.kind !== 'barrel')) continue
      if (abs(p.y - q.y) > r + radius(q)) continue
      const d = dist(p, q)
      if (d >= r + radius(q) || d < 0.001) continue
      const nx = (q.x - p.x) / d,
        nz = (q.z - p.z) / d
      const impact = nx * (p.vx - q.vx) + nz * (p.vz - q.vz)
      if (impact <= 0.015) continue
      const recoil = q.kind === 'barrel' ? 0.73 : 0.27
      p.vx -= nx * impact * recoil
      p.vz -= nz * impact * recoil
      wake(q, q.vx + nx * impact * 0.73, q.vz + nz * impact * 0.73, q.vy)
      knock(p, impact)
    }
    return true
  }
  let remaining = 0
  function step(dt = DT) {
    carry()
    holder?.pose?.()
    remaining += dt
    const steps = Math.floor(remaining / DT)
    remaining -= steps * DT
    for (let i = 0; i < items.length; i++) {
      const p = items[i]
      if (p.away || p === current()) continue
      let moved = false
      for (let k = 0; k < steps; k++) if (move(p, i)) moved = true
      // Sleeping objects keep their transform and shadow. Only a change
      // in visibility or a physical move requires a new drawing.
      if (moved || drawings[i].mesh.visible !== (dist(p, will) < 52)) depict(p, i)
    }
  }
  function pointed(out) {
    contacts.pointed(out)
    items.forEach((p, i) => {
      if (p.away || !drawings[i].mesh.visible) return
      const { x, y, z } = drawings[i].mesh.position
      const r = radius(p)
      out.push({ x, y, z, r: r + 0.06, tall: p.lean ? length(p) - r : 0, thing: physical[p.kind].card, tool: true })
    })
  }
  function remember() {
    if (placements) for (let i = 0; i < stalls.length; i++) {
      const p = items[i]
      if (p.away || p.origin || p === current() || !p.changed) continue
      placements.remember(keyAt(i), p)
      if (!p.active) p.changed = false
    }
    const saved = contacts.remember()
    return flush() && saved
  }
  function debug() {
    return {
      held: current()?.kind || null,
      cargo: contacts.debug(),
      phase: state.phase,
      items: items.map((p, i) => p.away ? null : { ...p, ...drawings[i].mesh.position }).filter(Boolean),
    }
  }
  return {
    impacts: contacts,
    logStrike(start,tip) {
      hit.clear()
      sweep(start,tip,'club')
      hit.clear()
    },
    onGround,
    pointed,
    remember,
    dispose: contacts.dispose,
    near,
    act,
    drop,
    step,
    handle,
    warp,
    depart,
    arrive,
    debug,
    get held() {
      return current()?.kind || holder?.held || null
    },
  }
}
