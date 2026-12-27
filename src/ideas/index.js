// The ideas Will gathers by looking and listening, on one button.
//
//   senses.js   what near him has a thought in it
//   glow.js     the light round it
//   observe.js  a close look at one thing      looks.js  what he sees in it
//   sky.js      the moon, the evening and the rain
//   item.js     a close look at something in a shop
//   listen.js   two people talking             talks.js  what they say
//   shot.js     where the camera stands
//   view.js     the words on the screen
//   memory.js   what he has had already
import { G, max, min, hypot, vec } from '../game/session.js'
import { scene, cam, world as canvas } from '../game/stage.js'
import { tips } from '../game/pointer.js'
import { walled } from '../game/camera.js'
import { say } from '../game/panels.js'
import { tunes } from '../game/hearing.js'
import { smallLife } from '../creatures/small.js'
import { lanternsNear } from '../world/lanterns.js'
import { vitality } from '../world/vitality.js'
import { glow as dark } from '../places/craft.js'
import { near as nearThings } from '../things/labels.js'
import { S } from '../settings.js'
import { readAloud, stopReading, prepare, attend, deskNoise, streetSound } from '../sound.js'
import { memory as remembered } from './memory.js'
import { senses, reachOf } from './senses.js'
import { glows } from './glow.js'
import { observer } from './observe.js'
import { items, facing, isItem } from './item.js'
import { prepare as prepareGoods } from '../things/fine/show.js'
import { listener } from './listen.js'
import { ideasView } from './view.js'
import { subjects, subjectOf } from './looks.js'
import { tend } from './stages/index.js'
import { expect } from './stages/understudy.js'
import { skies } from './sky.js'

const calmer = matchMedia('(prefers-reduced-motion: reduce)')

export function installIdeas() {
  const g = Object.assign(Object.create(G), { aspect: () => cam.aspect, lookingUp: () => G.pitch < -0.05 })
  // The parts read the game's state through this, and write to it.
  Object.defineProperties(g, {
    sense: { get: () => G.sense, set: (v) => (G.sense = v) },
    composition: { get: () => G.composition, set: (v) => (G.composition = v) },
  })
  const memory = remembered()
  const glow = glows((x, z) => G.place.groundAt(x, z))
  const view = ideasView({ press: (code = 'KeyF') => press(code), choose: (n) => look.choose(n) })
  // Aloud, if the voices are on: a line of someone's, or Will's own thought.
  // Returns the seconds it takes.
  const speak = (line, by) => {
    if (!line) return stopReading('talk'), stopReading('thought'), 0
    return readAloud(line, by)
  }
  const dip = (what) => (what === 'hush' ? streetSound('bump', 0.2, 0) : deskNoise(what === 'keep' ? 'dip' : 'page'))
  const parts = []
  let life = null, town = null, target = null, snail = false, wasOn = false
  const follow = (q) => (q.kind === 'look' ? sense.follow(q) : q.m)
  const calm = (q, on) => life?.calm(q.thing, on)
  const keepIdea = (e) => G.writing?.keepIdea({ ...e, place: document.getElementById('place')?.textContent || 'London' })
  const look = observer({ g, memory, view, keepIdea, speak, follow, calm, walled, still: calmer.matches })
  const sense = senses(g, memory, () => [...parts.flatMap((p) => p.offers?.() || []), ...(G.writing?.field?.offers?.() || []), ...tunes(), ...sky.offers()], (s) => ear.with(s))
  g.say = say
  const ear = listener({ g, memory, view, keepIdea, speak, attend, prepare, dip, walled, still: calmer.matches, own: () => [...(G.writing?.talks?.() || []), ...(G.place.household?.talks(G) || [])] })
  const item = items({
    g, view, walled, still: calmer.matches, gives: (m) => sense.can(m),
    think: (key, m) => look.start({ key, kind: 'look', d: hypot(m.x - G.p.x, m.z - G.p.z), m, thing: m.thing, name: subjects[key].name }),
  })
  parts.push(look, ear, item)
  let stood = 0, before = null
  const sky = skies({ g, memory, walled })

  // The small creatures belong to the place he is in.
  function settle() {
    if (town === G.town) return
    town = G.town
    life?.dispose()
    life = null
    sense.clear()
    parts.find((p) => p.on)?.finish({ quick: true })
    ear.clear()
    if (!town?.stands) return
    life = smallLife({
      root: scene,
      ground: (x, z) => G.place.groundAt(x, z),
      free: (x, z, r = 0.1) => town.stands(x, z, r),
      lamps: () => (G.period === 2 ? lanternsNear(G.p.x, G.p.z, 14) : []),
      seed: 1593 + (G.place.id?.length || 0) * 31 + Math.floor(G.t),
    })
    snail = G.district?.id === 'helen'
  }
  // In the water there is nothing to be had but what floats by him.
  const swims = () => !!G.walker?.motion.swim
  const free = (afloat = false) =>
    !G.mode && !G.ride && !G.mount && (!G.rest || G.rest.f.outside) && !G.hands?.busy && !G.hands?.hidden && !G.thief?.busy && !G.place.heist?.locked && !vitality.down &&
    (afloat || !swims()) && !G.walker?.motion.climb && !G.writing?.active()
  const at = vec()
  // Where a thing's label stands in the window, or null.
  function placeOf(m) {
    at.set(m.x, m.y + max(m.tall || 0, m.r) + 0.1, m.z).project(cam)
    if (at.z > 1 || Math.abs(at.x) > 0.94) return null
    return { x: 0.5 + at.x / 2, y: min(0.74, max(0.15, 0.5 - at.y / 2)) }
  }
  // Whether the pointer would find it there.
  const seen = (m) => {
    const box = canvas.getBoundingClientRect()
    at.set(m.x, m.y, m.z).project(cam)
    return tips.at(box.left + ((at.x + 1) / 2) * box.width, box.top + ((1 - at.y) / 2) * box.height) === m.thing
  }
  // Faint enough to be found, not announced. It shows more against a dark
  // street, so it is less there. When he stops and looks about it is plain.
  const strength = (q) => (sense.looking > 0 ? 0.75 : 0.4 * max(0.4, 1 - max(0, q.d - 3) / 8)) * (1 - 0.35 * dark.value) * S.interface.glow

  function update(dt) {
    settle()
    prepareGoods(scene)
    const { p } = G
    const act = parts.find((x) => x.on)
    if (life) {
      // There is always a snail by the green door of the close at St Helen's.
      if (snail && hypot(p.x + 28.6, p.z - 3.3) < 20) {
        snail = false
        life.put('snail', -28.6, 3.3, 0.6, null, true)
      }
      life.update(G.t, dt, { x: p.x, z: p.z, y: p.y, speed: G.moving || 0, yaw: G.yaw, hour: G.period, rain: G.weather === 2 ? 1 : 0 })
    }
    if (act) {
      wasOn = true
      if (!free(act.at?.m.afloat) && !act.sheltered) act.finish({ quick: true })
      else act.update(dt)
      const open = act.on && G.composition?.open
      town.openView?.(open ? Object.assign(open, { keep: act.keep() }) : null)
      view.offer(null)
      target = null
      // The light that drew him goes, and a thin line stays for a while.
      const seen = act.on && act.at
      glow.update(dt, seen && !seen.fine ? [{ key: 'seen', kind: 'look', x: seen.m.x, y: seen.m.y, z: seen.m.z, r: seen.m.r, tall: seen.m.tall, strength: seen.line * S.interface.glow, quiet: true }] : [], G.p)
      tend([], g)
      return
    }
    if (wasOn) town.openView?.(null)
    wasOn = false
    sky.update(dt, free())
    // In a wherry there is only the waterman's whistling to be had.
    const list = free() ? sense.update(dt) : free(true) ? sense.update(dt).filter((q) => q.m?.afloat) : G.ride && !G.mode ? tunes() : []
    for (const x of parts) x.idle?.(dt, free())
    // What the button would act on: the nearest within reach that he can see.
    target = null
    for (const q of list) {
      if (q.d > (q.reach || reachOf(q.m))) continue
      const spot = q.sky || q.far || q.home?.sheltered ? { x: 0.5, y: 0.36 } : placeOf(q.m)
      if (!spot) continue
      // Talk is gone in a minute, so it comes before a thing that will keep.
      const need = q.d - (q.reach || reachOf(q.m)) - (q.talk ? 1.6 : 0) + (q.sky || q.far ? 9 + (q.reach || 0) : 0)
      if (!target || need < target.need) target = Object.assign(q, { spot, need })
    }
    // With no thought to be had, he can look at whatever is for sale where he
    // has stopped.
    stood = G.moving > 0.12 || !free() ? 0 : stood + dt
    if (target || stood < 0.35) before = null
    else {
      if (!before || (before.due -= dt) < 0) before = Object.assign(facing(g, cam, at, seen) || {}, { due: 0.3 })
      const spot = before.m && placeOf(before.m)
      if (spot) target = Object.assign(before, { spot, part: item })
    }
    // An animal he may look at next is got ready.
    expect(target?.m?.body)
    const glowing = []
    for (const q of list) {
      if (q.sky || q.far) continue
      if (glowing.length >= (sense.looking > 0 ? 6 : 4)) break
      // Two who are talking are lit one by one.
      if (q.talk) for (const [i, s] of q.faces.entries()) glowing.push({ key: q.key + i, kind: q.kind, x: s.x, y: s.y - 0.02, z: s.z, r: 0.3, tall: 0.8, strength: strength(q) })
      else glowing.push({ key: q.key, kind: q.kind, x: q.m.x, y: q.m.y, z: q.m.z, r: q.m.r, tall: q.m.tall, strength: strength(q) })
    }
    // What he has picked out to do something with has the thin line too.
    const chosen = G.hands?.mark()
    if (chosen) glowing.splice(5, 9), glowing.push({ key: 'chosen', kind: 'look', x: chosen.x, y: chosen.y, z: chosen.z, r: chosen.r, tall: chosen.tall || 0, strength: 0.85, quiet: true })
    glow.update(dt, glowing, G.p)
    tend(list.filter((q) => q.who && q.kind === 'look' && !q.part).map((q) => ({ who: q.who, name: subjects[q.key].looks[memory.look(q.key, g, q.m)]?.show })), g)
  }
  function press(code = 'KeyF') {
    const act = parts.find((x) => x.on)
    if (act) return act.key(code)
    if (code !== 'KeyF' || !(free() || (target && (G.ride || (target.m?.afloat && free(true)))))) return
    if (target) {
      memory.use()
      return (target.part || look).start(target)
    }
    // Nothing by him: he looks about.
    sense.about()
    sense.update(1)
    if (!sense.list.length) say('Nothing here he hasn’t noticed.')
  }
  return {
    update,
    press,
    // What F would do now, or null, and whether the screen should say so.
    // src/game/prompt.js weighs it against what E would do.
    get near() {
      return target && !G.hidden ? Object.assign(target, { label: target.label || 'Observe ' + target.name }) : null
    },
    label: (on) => view.offer(on && target ? { text: target.label, kind: target.kind, shy: target.shy } : null, target?.spot),
    key: press,
    // For the pointer's register.
    things: (out) => life?.things(out) || out,
    // For the checks and the console.
    state: () => ({
      near: sense.list.map((q) => ({ key: q.key, kind: q.kind, d: +q.d.toFixed(2), who: q.who?.name })),
      target: target?.key || null,
      act: parts.find((x) => x.on)?.state() || null,
      glow: glow.state(),
      life: life?.about(),
    }),
    offer: (q) => look.start(q),
    // Something in a shop, looked at for what it is.
    isItem,
    item: (m) => item.start({ m }),
    // For the checks: one of each kind of thing for sale that stands here.
    // `loose` counts those that cannot be drawn afresh for a close look.
    itemKinds() {
      const out = {}
      for (const m of nearThings(G.p.x, G.p.z, 400)) {
        if (!isItem(m.thing)) continue
        const kind = m.thing.ware || m.thing.state || 'book', was = out[kind], loose = m.again || m.thing.book ? 0 : 1
        if (!was || (was.loose === was.count && !loose)) out[kind] = { name: m.thing.name, face: m.face, at: [m.x, m.y, m.z], count: was?.count || 0, loose: was?.loose || 0 }
        out[kind].count++
        out[kind].loose += loose
      }
      return out
    },
    // For the checks: every thing of a kind, and a window of a trade.
    itemsOf: (kind) => nearThings(G.p.x, G.p.z, 400).filter((m) => isItem(m.thing) && (m.thing.ware || 'book') === kind).map((m) => ({ name: m.thing.name, face: m.face, at: [m.x, m.y, m.z], loose: !m.again })),
    bench: async (...a) => (await import('./bench.js')).bench(scene, { ...G.p }, ...a),
    // For the checks: the thing for sale nearest a point, looked at if `open`.
    nearItem(x, y, z, open = false) {
      const m = nearThings(x, z, 1).filter((m) => isItem(m.thing)).sort((a, b) => hypot(a.x - x, a.y - y, a.z - z) - hypot(b.x - x, b.y - y, b.z - z))[0]
      if (m && open) item.start({ m })
      return m && { name: m.thing.name, face: m.face, box: m.box, r: m.r, at: [m.x, m.y, m.z] }
    },
    // Whether a thing the pointer has found would give him anything, and if
    // so what it is: the subject's key (src/hands).
    gives: (m) => sense.can(m),
    busy: (id) => ear.engaged(id),
    get life() {
      return life
    },
    stands: (x, z) => !!G.town.stands?.(x, z, 0.36),
    g, memory, sense, sky, view, look, ear, subjectOf,
  }
}
