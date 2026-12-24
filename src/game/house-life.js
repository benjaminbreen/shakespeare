// The same hands, furniture and fire inside every address.
import { G, $, sin, cos, abs, atan2, max, min, PI, hypot, clamp } from './session.js'
import { scene } from './stage.js'
import { say } from './panels.js'
import { place } from './player.js'
import { streetSound } from '../sound.js'
import { save } from '../world/save.js'
import { clock } from '../world/clock.js'
import { fireWatch, stageOf } from '../things/fire-watch.js'
import { vitality } from '../world/vitality.js'
import { tableware } from '../things/tableware.js'
import { collectFittings, scorch } from '../things/fittings.js'
import { stepFire, gap, accessible, kindle, soak, strength } from '../things/fire.js'
import { showFire } from '../things/firelight.js'
import css from './house-life.css?raw'
import { air } from '../players/wet.js'

const warm = new Set()
const memory = save.section('rooms')
const items = [], lit = [], fuel = []
const nearbyRooms = new Set()
const books = new Map(), dirty = new Set()
let key, changed, elapsed = 0, sources = [], contact = 0, hot = 0

function book(id) {
  if (!books.has(id)) books.set(id, new Map(Object.entries(memory.read(id) || {})))
  return books.get(id)
}

function store(id, f, open, owner) {
  const rows = book(id)
  if (open || f.scorch || f.spent || f.age != null || f.heat > 0 || f.wet > 0)
    rows.set(f.id, { open, owner, scorch: f.scorch, spent: f.spent, age: f.age, heat: f.heat, wet: f.wet })
  else if (!rows.delete(f.id)) return
  dirty.add(id)
}

const fires = fireWatch(save.section('embers'), (id, owner, f) => {
  store(id, f, book(id).get(f.id)?.open, owner)
})
export const burningHouses = () => fires.pins(G.seed)

// Crossing the map, sleeping and doing business can all advance time
// without an intervening render. Convert minutes to the same seconds
// used by stepFire. A paused test clock still accepts deliberate trips.
clock.watch(({ type, before }) => {
  if (type !== 'spend' && type !== 'sleep' && type !== 'set') return
  const seconds = (clock.minutes - before.minutes) * (clock.dayLength || 60) / 24
  if (seconds > 0) {
    fires.advance(seconds)
    air(G.will, seconds)
    tableware.age(seconds)
  }
})

let buttons,
  actions = {}

function track(f) {
  store(key, f, f.open, f.group.root.userData.owner)
  f.saved = changed.get(f.id)
}

export function rememberRooms(leaving = false) {
  if (leaving) {
    stand()
    if (tableware.held) tableware.drop(G)
  }
  tableware.remember()
  for (const id of dirty)
    if (!memory.newer(id) && memory.write(Object.fromEntries(book(id)), id)) dirty.delete(id)
  fires.remember()
}

function prepare(dt) {
  const id = G.place.id + '.' + (G.district?.seed ?? 0)
  if (key !== id) {
    changed = book(id)
    warm.clear()
    lit.length = 0
    G.houseFire = null
    for (const v of changed.values()) if (v.owner && v.age != null) warm.add(v.owner)
    key = id
    hot = contact = 0
  }
  collectFittings(G.place, items, warm)
  for (const f of items) {
    // Only a change of storey can change roomAt for a stationary object.
    const level = G.district?.house?.level
    if (level !== undefined && level !== f.level) {
      f.level = level
      f.room = G.place.roomAt(f.x, f.z)
    }
    const state = changed.get(f.id)
    if (!f.ready || f.saved !== state) {
      f.ready = true
      f.room = G.place.roomAt(f.x, f.z)
      f.saved = state
      if (state) {
        const { scorch: stage, ...saved } = state
        Object.assign(f, saved)
        scorch(f, stage)
      } else {
        f.age = null
        f.heat = f.wet = 0
      }
      if (f.move && f.kind === 'chest') {
        f.angleNow = +!!f.open
        if (f.open) f.move(1)
      }
    }
    if (f.move && f.kind === 'chest' && f.angleNow !== +!!f.open) {
      f.angleNow = clamp(f.angleNow + (f.open ? 1 : -1) * dt * 2.46, 0, 1)
      f.move(f.angleNow ** 2 * (3 - 2 * f.angleNow))
    }
  }
}

function douse(p, r) {
  let out = false
  for (const f of items) {
    if (abs(f.y - p.y) > 1.96 || gap(f, p) > r || G.place.roomAt(p.x, p.z) !== f.room) continue
    if (soak(f)) out = true
    track(f)
  }
  for (const s of sources)
    if (hypot(p.x - s.x, p.y - s.y, p.z - s.z) < r) {
      tableware.snuff(s.id)
      out = true
    }
  fires.observe(key, items)
  if (out) say('The flames die down.')
}

export function startRooms() {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  buttons = document.createElement('div')
  buttons.id = 'houseActions'
  // By the prompt under a finger, and otherwise with the other keys.
  const fingers = matchMedia('(pointer: coarse), (max-width: 690px)')
  const home = () => (fingers.matches ? $('ask').append(buttons) : $('verbs').prepend(buttons))
  fingers.addEventListener('change', home)
  home()
  for (const k of ['C', 'Q', 'X']) {
    const b = document.createElement('button')
    b.hidden = true
    b.onclick = () => {
      b.blur()
      roomKey('Key' + k)
    }
    buttons.append(b)
  }
  tableware.onSpill = (p) => douse(p, 1.74)
  tableware.onStrike = ({ start, tip }) => {
    G.props?.logStrike(start, tip)
    if (!sources.some((s) => s.held && s.kind === 'log')) return
    for (const f of items)
      if (f.room === G.place.roomAt(G.p.x, G.p.z) && gap(f, tip) < 0.3 && abs(f.y - tip.y) < 0.76) ignite(f)
  }
  vitality.onRecover = () => {
    stand()
    if (G.props?.held) G.props.drop()
    if (tableware.held) tableware.drop(G)
    G.thief.reset()
    place(...(G.place.starts.start || G.place.starts.lane))
    say('You come round. Sleep in a bed to recover.')
  }
}

function ignite(f) {
  if (!kindle(f)) return
  track(f)
  fires.observe(key, items)
  streetSound('swish', 0.7, 0, f)
  say('Fire! Throw a full jug or smother the flames.')
}

function updateFire(dt) {
  sources = tableware.flames(G)
  for (const p of sources) p.room = G.place.roomAt(p.x, p.z)
  elapsed += dt
  if (elapsed >= 0.1) {
    fuel.length = 0
    nearbyRooms.clear()
    for (const p of sources) nearbyRooms.add(p.room)
    for (const f of items)
      if (abs(f.x-G.p.x) < 28 && abs(f.z-G.p.z) < 28 &&
          (f.age != null || f.heat || f.wet > 0)) nearbyRooms.add(f.room)
    // Advance a whole room together, even with Will at the edge of
    // the active radius. Never freeze one half of a burning house.
    if (nearbyRooms.size)
      for (const f of items) if (nearbyRooms.has(f.room)) fuel.push(f)
    stepFire(fuel, sources, 0.1, lit)
    // Share the nearest fire with the room's occupants and the sound mix.
    let nearest = 14
    G.houseFire = null
    for (const f of lit) {
      if (!f.group.visible) continue
      const distance = hypot(G.p.x - f.x, G.p.z - f.z, G.p.y + 1 - f.y)
      if (distance < nearest) {
        nearest = distance
        G.houseFire = f
      }
    }
    for (const f of fuel) {
      if (f.age != null || f.spent) scorch(f, stageOf(f))
      track(f)
    }
    // A hot wall or ladder can kindle the boards above. Build that floor
    // on demand, keeping it hidden until Will climbs up.
    for (const f of lit) {
      const lot = f.room
      if (!lot?.storeys || f.age < 1 || f.kind !== 'timber' || f.checked) continue
      f.checked = true
      warm.add(lot.id)
      const n = lot.storeys.findIndex((r, i) => i && !r.roof && lot.viewAt([0, r.y, 0])[1] > f.y + 0.64)
      if (n > 0) G.place.entries.warmFloor(lot, n)
    }
    fires.advance(0.1, key, fires.observe(key, fuel))
    elapsed -= 0.1
  }
  showFire(scene, G.t, G.p, sources, lit)
  if (G.mode || G.ride) return
  const log = sources.some((s) => s.held && s.kind === 'log')
  hot = log ? hot + dt : 0
  if (hot > 1.65) {
    hot = 0.48
    if (vitality.hurt(1, 'log')) say('The log burns your hand. C to drop it.')
  }
  contact = max(0, contact - dt)
  const here = G.place.roomAt(G.p.x, G.p.z)
  for (const f of lit) {
    if (!f.group.visible || f.age == null || f.room !== here || f.y < G.p.y - 0.72 || f.y > G.p.y + 2.24) continue
    if (!contact && f.age > 0.7 && gap(f, G.p) < 0.18 + 0.29 * strength(f)) {
      if (vitality.hurt(f.age < 2.4 ? 1 : 2, 'fire')) {
        contact = 0.92
        if (G.rest) G.rest.rise = true
      }
      break
    }
  }
}

// Leave the collision capsule at the clear spot beside the furniture.
// The pelvis and camera travel to the seat, then return to that spot.
export function rest(f) {
  const bed = f.kind === 'bed'
  const x = G.p.x - f.x,
    z = G.p.z - f.z
  let a = f.yaw + (f.turn || 0)
  let u = 0
  if (!bed) {
    if (max(f.w, f.d) < 0.69) a = atan2(x, z)
    else {
      if (f.d > f.w) a += PI / 2
      if (!f.fixed && x * sin(a) + z * cos(a) < 0) a += PI
      const edge = max(f.w, f.d) / 2 - 0.22
      u = clamp(x * cos(a) - z * sin(a), -edge, edge)
    }
  }
  const v = bed ? 0.028 : 0.034
  const px = f.x + cos(a) * u + sin(a) * v,
    pz = f.z - sin(a) * u + cos(a) * v
  if (
    f.room?.occupied &&
    f.room.people?.some(({ position: [x, y, z] }) => hypot(px - x, pz - z) < 0.39 && abs(y - G.p.y) < 0.8)
  )
    return say('That place is taken.')
  if (
    G.town.world.folk.some(
      (s) => !s.away && hypot(px - s.x, pz - s.z) < 0.36 && abs((s.root?.position.y ?? 0) - G.p.y) < 1.6,
    )
  )
    return say('That place is taken.')
  G.rest = { f, bed, floor: G.p.y, x: px, z: pz, a, t: 0, mix: 0 }
  G.will.restPose = G.rest
  G.walker.vx = G.walker.vz = 0
  streetSound('bump', 0.65, 0, f)
}
export function stand() {
  G.rest = G.will.restPose = null
}

export function advanceRooms(dt) {
  const r = G.rest
  if (r) {
    if (G.ride || vitality.down || r.f.age != null) r.rise = true
    if (G.stickX || G.stickY || ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown'].some((k) => G.keys.has(k)))
      r.rise = true
    r.t = clamp(r.t + ((r.rise ? -1 : 1) * dt) / (r.bed ? 0.69 : 0.41), 0, 1)
    r.mix = r.t * r.t * (3 - 2 * r.t)
    if (r.rise && !r.t) stand()
  }
}

export function finishRooms(dt) {
  prepare(dt)
  if (G.walker.motion.swim && tableware.held) tableware.drop(G)
  tableware.update(G, dt)
  updateFire(dt)
  const { hips } = G.will
  if (G.rest) G.avatarShade.visible = false
  G.will.carryingWare = !!tableware.held
  if (vitality.down && !G.ride) {
    hips.rotation.x = -1.39
    hips.position.y = 0.2
  }
}

function furniture(flame) {
  const { p, yaw } = G
  let best,
    cost = Infinity
  const room = G.place.roomAt(p.x, p.z)
  for (const f of items) {
    if (!f.group.visible || abs(f.x - p.x) > 4 || abs(f.z - p.z) > 4 || !accessible(f, p) || f.room !== room)
      continue
    if (
      f.age == null &&
      (flame ? f.spent || f.wet > 0 || f.kind === 'timber' : !['seat', 'bed', 'chest'].includes(f.kind))
    )
      continue
    const x = f.x - p.x,
      z = f.z - p.z
    const aim = (x * sin(yaw) - z * cos(yaw)) / max(0.01, hypot(x, z))
    const d = gap(f, p)
    if (aim < -0.24 && d > 0.35) continue
    const score = d - 0.64 * aim - (f.age != null ? 2 : flame && f.kind === 'hanging' ? 0.5 : 0)
    if (score < cost) {
      cost = score
      best = f
    }
  }
  return best
}

const material = {
  hanging: 'hanging',
  bed: 'coverlet',
  seat: 'seat',
  chest: 'chest',
  rug: 'rushes',
  table: 'table',
}
export function roomOffers(offer, label, reserved) {
  actions = {}
  const extra = (key, text, fn) => {
    actions[key] = { text, fn }
  }
  const idle = !G.mode && !G.ride && !G.thief.busy && !vitality.down && !G.place.heist?.locked
  if (G.rest && idle) {
    const r = G.rest
    const rise = () => {
      r.rise = true
    }
    if (r.bed) {
      offer('Sleep until morning', () => {
        if (lit.some((f) => f.room === r.f.room)) return say('Put out the fire first.')
        if (r.t < 0.65) return
        r.rise = true
        G.writing.bedtime()
      })
      extra('C', 'Get up', rise)
    } else offer('Stand up', rise)
  } else if (idle && !reserved && !G.props?.held) {
    const flame = sources.find((s) => s.held)
    const f = (!tableware.held || flame) && furniture(flame)
    const original = !!label && !label.startsWith('Examine') && !(label === 'Go to bed' && f?.kind === 'bed')
    let used = original
    const choose = (text, fn) => {
      if (used) extra(actions.C || tableware.held ? 'X' : 'C', text, fn)
      else {
        offer(text, fn)
        used = true
      }
    }
    if (f && f.age != null) choose('Smother flames', () => douse(f, 1.12))
    else if (flame && f) choose('Set fire to ' + material[f.kind], () => ignite(f))
    if (!tableware.held) {
      tableware.offer(G, choose)
      if (f && f.age == null) {
        if (f.kind === 'chest')
          choose(f.open ? 'Close chest' : 'Open chest', () => {
            f.open = !f.open
            track(f)
            streetSound('latch', 0.75, 0, f)
          })
        else choose(f.kind === 'bed' ? 'Lie down' : 'Sit down', () => rest(f))
      }
      tableware.tipOffer(G, (s, fn) => extra('Q', s, fn))
    }
  }
  for (const [i, k] of ['C', 'Q', 'X'].entries()) {
    const el = buttons.children[i],
      text = actions[k]?.text
    if (el.hidden === !!text) el.hidden = !text
    if (text && el.dataset.label !== text) {
      el.dataset.label = text
      el.innerHTML = '<kbd>' + k + '</kbd>' + text
    }
  }
}

export function roomKey(key) {
  if (vitality.down) return true
  if (G.rest && key === 'Space') {
    G.rest.rise = true
    return true
  }
  if (G.ride || G.thief.busy || G.mode || G.place.heist?.locked) return false
  if (tableware.held && (key === 'KeyQ' || key === 'KeyC')) {
    if (key === 'KeyQ') tableware.act(G)
    else tableware.drop(G)
    return true
  }
  const a = actions[key.slice(3)]
  if (!key.startsWith('Key') || !a) return false
  a.fn()
  actions = {}
  return true
}

export function roomState() {
  const upper = G.place.entries?.upper
  return {
    hp: vitality.state(),
    held: tableware.held,
    rest: G.rest?.f.kind,
    x: G.p.x,
    y: G.p.y,
    z: G.p.z,
    floor: upper && { y: upper.y, name: upper.name, level: upper.level, roof: upper.roof },
    wares: tableware.inspect(G),
    sources: sources.map(({ id, x, y, z, kind, held }) => ({ id, x, y, z, kind, held })),
    furniture: items.map(({ kind, x, y, z, yaw, w, d, id, open, angleNow, age, spent }) => ({
      kind,
      x,
      y,
      z,
      yaw,
      w,
      d,
      id,
      open,
      angleNow,
      age,
      spent,
    })),
    prompt: $('use').hidden ? '' : $('use').dataset.s,
    extra: actions && Object.keys(actions).map((k) => [k, actions[k].text]),
  }
}
