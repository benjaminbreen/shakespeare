import { heightAt } from '../world/ground.js'
import { frame } from '../world/thames.js'
import { bridgeZ } from '../bridge/plan.js'
// A small company for the lanes beyond the old market. These routes
// leave the centres of the three long streets and the gateway free.
import { Group, MathUtils } from 'three'
import { distant, leftOut } from '../town/distant.js'
import { makePerson } from '../players.js'
import { resident } from '../town/folk.js'
import { contact } from '../inn.js'
import { rng } from '../motion.js'
import { clock, standing } from '../world/clock.js'

const { sin, cos, PI, atan2, hypot, min, abs } = Math
const { smoothstep } = MathUtils

// Walk, stop, look round at the stalls and turn back. Ease into and
// out of each step at the end of the run without sliding at the turn.
function walk(s, t, dt, p) {
  const { a, b, pace, pause, offset, cross, lane } = s
  const ramp = 0.54
  const duration = (b - a) / pace + ramp
  const leg = duration + pause
  const local = (t + offset) % (2 * leg)
  const back = local >= leg
  const u = min(duration, local % leg), left = duration - u
  const distance = u < ramp ? u * u / (2 * ramp)
    : left < ramp ? duration - ramp - left * left / (2 * ramp) : u - ramp / 2
  const along = back ? b - pace * distance : a + pace * distance
  const turn = smoothstep(local % leg - duration, pause * 0.2, pause * 0.82)
  s.angle = (cross ? PI / 2 : 0) + (back ? 1 - turn : turn) * PI
  s.speed = pace * min(1, u / ramp, left / ramp)
  // Step into the spare strip alongside the walking line for a passerby.
  const dx = (cross ? p.z : p.x) - lane
  const dz = (cross ? p.x : p.z) - along
  if (abs(dz) > 1.7 || s.side == null) s.side = dx > 0 ? -1 : 1
  const give = s.room * s.side * (1 - smoothstep(hypot(dx, dz * 0.55), 0.22, 0.9))
  s.shift += (give - s.shift) * (1 - Math.exp(-8 * dt))
  const across = lane + 0.07 * sin(0.49 * t + offset) + s.shift
  s.x = cross ? along : across
  s.z = cross ? across : along
}

function release(s) {
  if (!s.actor) return
  s.actor.root.removeFromParent()
  // The face and cloth materials are shared with the street cast.
  s.actor.root.traverse((o) => {
    o.geometry?.dispose()
    o.skeleton?.dispose()
  })
  s.shade.removeFromParent()
  s.shade.geometry.dispose()
  s.shade.material.dispose()
  s.actor = s.shade = null
}

export function eastPeople(root, seed) {
  const group = new Group()
  group.name = 'Poultry and Cornhill · market day'
  group.visible = false
  root.add(group)
  const random = rng(seed ^ 0x129b8)
  const company = []
  function citizen(kind, until, trade) {
    const index = company.length
    const d = resident({ kind, seed: (seed + 1543 * (index + 1)) & 0x7fffffff, place: 'east', trade })
    d.streetDetail = true
    d.slot = 4600 + index
    const s = { index, d, speed: 0, shift: 0, offset: random() * 93, until }
    company.push(s)
    return s
  }
  function street(kind, lane, a, b, cross = false, until = 20, room = 0.63) {
    Object.assign(citizen(kind, until), {
      lane, a, b, cross, room, pace: 1.02 + 0.46 * random(), pause: 1.75 + 2.6 * random(),
    })
  }
  street('porter', -1.38, 39, 77)
  street('woman', 2.92, 42, 66)
  street('player', -3.85, 47, 72)
  street('woman', 1.42, 65, 124)
  street('porter', -1.31, 80, 128, false, 23)
  street('player', 3.46, 100, 130)
  street('woman', -21.65, 42, 121)
  street('porter', 21.63, 39, 119)
  street('porter', 69.8, 4.6, 17, true)
  street('woman', 101.9, -17, -3.1, true)
  street('player', 133.87, 5.5, 32, true, 23)
  street('porter', 138.02, 21.5, 32.5, true)
  // Less room to step aside between the hall posts and the cart shafts.
  street('woman', 139.34, -17.7, -2.1, true, 20, 0.36)
  street('porter', 140.15, 2, 19.45, true)

  // Keepers stand under the canvas behind each counter. The carters
  // stand alongside the load, away from the shafts and wheels.
  function keeper(kind, trade, x, z, facing) {
    const s = citizen(kind, 18, trade)
    Object.assign(s, { x, z, facing })
    // Keepers work at the counter: an apron, no cloak or gown over it.
    s.d.apron = s.d.female ? 'linen' : 'leather'
    s.d.outer = 'none'
    s.d.carry = s.d.aid = 'none'
    if (s.d.female) {
      s.d.hat = 'coif'
      // The cloth sellers need to see past a tall stack of folded wool.
      s.d.height = Math.max(169, s.d.height)
    }
  }
  keeper('porter', 'Carter', -4.46, 84.38, -2.92)
  keeper('woman', 'Cloth seller', 3.96, 91.11, -PI / 2)
  keeper('porter', 'Fruit seller', -5.48, 113.54, PI / 2)
  keeper('woman', 'Cloth seller', 17.91, 143.34, PI)
  keeper('porter', 'Carter', -7.37, 141.77, -1.41)
  keeper('woman', 'Fruit seller', -21.68, 128.68, PI / 2)

  // Two customers confer in the bay of the market hall. They face
  // one another and take turns speaking, clear of the arcade posts.
  Object.assign(citizen('player', 18), { x: -14, z: 134.43, facing: -1.31, turn: 1 })
  Object.assign(citizen('woman', 18), { x: -15.26, z: 134.74, facing: 1.82, turn: -1 })

  // The grade comes from the same street or bridge surface as Will.
  // These journeys turn before the stall lines and stair mouths.
  street('woman', 68.97, -90, -27, true)
  street('porter', 136.94, -92, -25, true, 22)
  street('player', 134.68, -85, -28, true)
  street('porter', -95.69, -3, 79, false, 20, .35)
  street('woman', -95.13, 13, 119, false, 20, .36)
  street('player', -95.8, 74, 133, false, 22, .34)
  street('woman', -95.92, 24, 59, false, 19, .3)
  for (const z of [8,25,48,58,91,121]) {
    const side = z%2 ? -1 : 1
    keeper(side===1?'woman':'porter',z<55?'Fruit seller':'Cloth seller',-95.5+side*2.21,z-.46,-side*PI/2)
  }
  street('player', -3.86, -158, -98, true, 21)
  street('woman', -5.97, -153, -103, true)
  street('woman', -163.6, -153, -4)
  street('porter', -165.4, -108, 18)
  street('porter', -238.87, -119, -29)
  street('player', -236.19, -86, 17)
  street('woman', -116.61, -232, -173, true, 20, .37)
  street('porter', -62.81, -244, -172, true)
  street('porter', -3.67, -252, -169, true)
  street('woman', -6.18, -249, -183, true, 22)
  street('woman', -257, -114, -62)
  street('player', -256.4, -53, -4)
  for (const [kind,offset,start,end] of [
    ['porter',-1.36,2,61], ['woman',1.14,22,95], ['player',-.68,41,92],
    ['woman',.94,3,38], ['porter',-.85,2,30], ['porter',.51,67,96],
  ]) street(kind, bridgeZ + offset, frame.x+start, frame.x+end,true,21,.44)

  const far = []
  let draw, last
  const clear = () => company.forEach(release)
  root.addEventListener('removed', clear)
  return (t, p) => {
    if (!p || p.z < -215 || p.x < frame.x-38 || p.x > 57 || (p.z<15 && p.x>-43)) {
      if (group.visible) clear()
      group.visible = false
      return
    }
    group.visible = true
    const dt = last == null ? 0.033 : MathUtils.clamp(t - last, 0, 0.1)
    last = t
    const hour = clock.held == null ? clock.hour() : standing[clock.held]
    let next = null
    for (const s of company) {
      s.open = hour >= 6 && hour < s.until
      if (!s.open) { release(s); continue }
      if (s.pace) walk(s, t, dt, p)
      else s.angle = s.facing + 0.17 * sin(t * 0.71 + s.offset)
      s.dist = hypot(s.x - p.x, s.z - p.z)
      if (s.dist > 21) release(s)
      if (!s.actor && s.dist < 14 && (!next || next.dist > s.dist)) next = s
    }
    // One new face per frame at most. Keep the same measurements and
    // clothes on the two instanced meshes farther down the street.
    if (next) {
      next.actor = makePerson(next.d.kind, next.d.slot, next.d)
      group.add(next.actor.root)
      next.shade = contact(group, 0.87, 0.64, 0.012)
    }
    far.length = 0
    for (const s of company) {
      if (!s.open) continue
      const near = s.actor && s.dist < 12.5
      if (s.actor) s.actor.root.visible = s.shade.visible = !!near && !leftOut(s)
      if (!near) {
        if (s.dist < 58) far.push(s)
        continue
      }
      const actor = s.actor
      const ground = heightAt(s.x,s.z)
      actor.root.position.set(s.x, ground + 0.003, s.z)
      actor.root.rotation.y = s.angle
      s.shade.position.set(s.x, ground + 0.012, s.z)
      const angle = atan2(p.x - s.x, p.z - s.z) - s.angle
      const yaw = atan2(sin(angle), cos(angle))
      const sees = s.dist < 4.4 && abs(yaw) < 1.45
      const calling = s.turn ? s.turn * sin(t * 0.93) > 0.19
        : !s.pace && sin(t * 1.29 + s.offset) > (sees ? 0.19 : 0.77)
      actor.update(t + s.offset, dt, s.speed, calling ? 'talk' : 'idle', undefined,
        sees ? { look: { yaw, pitch: atan2(1.61 * (1 - actor.height), s.dist) } } : undefined)
    }
    draw ??= distant(group, company.length, heightAt)
    draw(far, p, t, 0)
  }
}
