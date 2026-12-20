import { faceVisitor } from '../players/attention.js'
import { makeRoom, reserved } from './space.js'
import { courtPerson } from './costumes.js'
import { contact } from '../inn.js'
import { streetSound } from '../sound.js'
import { Frame } from '../places/craft.js'
import { Group, MeshBasicMaterial } from 'three'

const { sin, cos, hypot, abs, min } = Math
export const eyes = (p, height = 1.52) => ({ x: p.x, z: p.z, y: p.y + height })

// The light is carried by the hand, so it moves with the length of the step.
function lantern(person) {
  const hand = person.limbs[0].wrist,
    lamp = new Group()
  hand.add(lamp)
  const b = new Frame(lamp)
  b.material('horn', new MeshBasicMaterial({ color: 0xffd586 }))
  b.box(0, -0.224, 0, 0.129, 0.184, 0.129, 0xffeda8, null, 'horn')
  for (const s of [-1, 1]) {
    b.box(0, -0.224 + s * 0.098, 0, 0.175, 0.023, 0.175, 0x704019)
    b.box(s * 0.04, -0.075, 0, 0.01, 0.155, 0.01, 0x473026, [0, 0, s * 0.5])
    for (const k of [-1, 1]) b.box(s * 0.067, -0.22, k * 0.067, 0.015, 0.185, 0.015, 0x59371b)
  }
  b.complete()
  return (night, t) => {
    lamp.visible = night
    if (!night) return
    hand.getWorldQuaternion(lamp.quaternion).invert()
    lamp.rotateX(0.08 * sin(t * 4.5))
    lamp.rotateZ(0.19 * sin(t * 3.6))
  }
}

// Tailoring one figure is the expensive part. Keep the same cast and
// duty roster whether the house is approached on foot or opened at once.
export function* servantSteps({ root, house }, windsor, state) {
  const cast = {}
  function add(role, name, trade, kind, slot, dress, at = house.anchors[role]) {
    const uniform =
      windsor && ['watch', 'porter', 'relief'].includes(role)
        ? 'guard'
        : kind === 'woman'
          ? 'maid'
          : ['man', 'guest', 'usher'].includes(role)
            ? 'courtier'
            : 'servant'
    const m = courtPerson(uniform, slot, {
      name,
      job: trade,
      outdoor: ['porter', 'relief', 'watch'].includes(role),
      ...(uniform === 'guard' ? { armed: role !== 'watch' } : dress),
    })
    m.root.position.fromArray(at)
    m.root.rotation.y = at[3] || 0
    m.root.name = name
    root.add(m.root)
    cast[role] = Object.assign(m, { role, name, trade, at, shade: contact(root) })
    return m
  }
  add('porter', windsor ? 'Robert' : 'Giles', 'At the gate', 'porter', windsor ? 907 : 792, {
    outfit: 'coat',
    hat: 'felt',
  })
  const dayPorter = cast.porter
  yield
  const nightPorter = add(
    'relief',
    windsor ? 'Samuel' : 'Peter',
    'The night watch',
    'porter',
    windsor ? 851 : 611,
    { outfit: 'jerkin', hat: 'bonnet' },
    house.anchors.porter,
  )
  nightPorter.role = 'porter'
  delete cast.relief
  const keepers = [dayPorter, nightPorter]
  yield
  add(
    'keeper',
    windsor ? 'Mistress Kent' : 'Agnes',
    windsor ? 'Keeper of linen' : 'Keeper of the hall',
    'woman',
    windsor ? 642 : 481,
    { apron: 'linen', hat: 'coif' },
  )
  yield
  add(
    'man',
    windsor ? 'A gentleman' : 'The man in velvet',
    'In private conference',
    'player',
    windsor ? 784 : 4,
    { outfit: 'velvet', collar: 'ruff', hat: 'none' },
  )
  yield
  add('clerk', 'A clerk', 'In private conference', 'player', windsor ? 376 : 105, {
    outfit: 'coat',
    collar: 'band',
  })
  yield
  if (windsor) {
    add('usher', 'Nicholas', 'At the back door', 'player', 228, { outfit: 'coat', beard: 'short' })
    yield
    add(
      'chamberer',
      'Joan',
      'A chamberer',
      'woman',
      839,
      { apron: 'linen', hat: 'coif' },
      house.anchors.patrol[0],
    )
    yield
    add('guest', 'Barnaby', 'A gentleman’s man', 'player', 417, { outfit: 'doublet' })
    yield
    add('watch', 'Henry', 'On watch', 'porter', 375, { outfit: 'coat' }, [-33, 4.2, -2.2, 1.57])
  } else add('watch', 'Robin', 'Kitchen boy', 'porter', 64, {}, [-32.5, 0.04, 30, -1.57])
  yield
  const light = lantern(cast.watch)
  // Wait at each end. At Crosby the kitchen boy crosses the same opening
  // Will needs. At Windsor the watch passes the fireplace and the north bays.
  const circuit = windsor ? [-34, -24] : [-50.3, -32.5]
  function update(t, dt, g, talking, service) {
    const p = g.p
    if (!g.mode) {
      state.round += dt
      cast.porter = keepers[Number(g.period === 2)]
      const off = keepers[Number(g.period !== 2)]
      off.root.visible = off.shade.visible = false
    }
    for (const m of Object.values(cast)) {
      const v = m.root.position,
        role = m.role
      let a = m.at[3] || 0,
        speed = 0
      const d = hypot(p.x - v.x, p.z - v.z)
      const speaking = g.focus === m
      const pair = role === 'clerk' || role === 'man'
      m.absent = pair && service?.key === 'essex'
      if (m.absent) {
        m.root.visible = m.shade.visible = false
        continue
      }
      const notices = d < 2.6 && !g.writing?.field.sneaking() && abs(v.y - p.y) < 1.3 && house.perception(eyes(v), eyes(p)).sight
      if (role === 'usher' && state.admitted) {
        v.z += min(1, dt * 5) * (3.88 - v.z)
        v.x += min(1, dt * 5) * (0.77 - v.x)
      }
      if (!g.mode && role === 'keeper' && !windsor) {
        // There is an interval when the keeper turns her back to carry
        // orders to the kitchen. A watchful visitor can take the risk.
        const phase = state.round % 44
        const dx = Math.max(0, min(8.81, phase - 18, 44 - phase))
        const step = Math.max(-dt, min(dt, m.at[0] + dx - v.x))
        v.x += step
        a = phase > 18 && phase < 32 ? 1.57 : m.at[3]
        speed = abs(step) / Math.max(0.001, dt)
      }
      if (!g.mode && role === 'chamberer') {
        const [[, , start], [, , end]] = house.anchors.patrol
        const d = start - end,
          phase = state.round % (2 * d + 10)
        const goal = phase < d + 5 ? start - min(phase, d) : end + min(phase - d - 5, d)
        speed = min(1.2, abs(v.z - goal) / Math.max(dt, 0.001))
        a = goal < v.z ? Math.PI : 0
        v.z += Math.sign(goal - v.z) * speed * dt
      }
      if (role === 'watch' && !g.mode) {
        const left = circuit[0],
          right = circuit[1],
          len = right - left
        const phase = state.round % (2 * len + 10)
        const target = phase < len + 5 ? right - min(phase, len) : left + min(phase - len - 5, len)
        const dx = Math.max(-1.3 * dt, min(1.3 * dt, target - v.x))
        v.x += dx
        // Keep a shoulder clear of Will and the keeper at the screens.
        const side = abs(p.y - v.y) < 1.5 ? Math.max(0, 1 - abs(p.x - v.x) / 1.45) : 0
        const z = m.at[2] + (windsor ? -0.64 : 0.43) * side
        v.z += (z - v.z) * min(1, dt * 6)
        speed = abs(dx) / Math.max(dt, 0.001)
        a = phase < len + 2.5 ? -1.57 : 1.57
      }
      const engaged = speaking || (pair && talking === 'watching') || (notices && !pair && speed < 0.1)
      const guest = engaged ? g.will : pair ? (role === 'clerk' ? cast.man : cast.clerk) : null
      if (role === 'porter' || role === 'guest' || (windsor && role === 'keeper'))
        makeRoom(m, house, g, engaged, dt)
      faceVisitor(m, guest, a, dt, speaking || talking === role)
      m.root.visible = m.shade.visible =
        d < (house.active ? 40 : 24) && (!windsor || abs(p.y - v.y) < 3.3 || !!g.composition)
      if (!m.root.visible) continue
      if (m.sheltered == null || speed > 0 || m.adjustment) {
        const room = house.roomAt(v.x, v.z)
        m.sheltered = !!room && !room.outside
      }
      m.shade.position.set(v.x, v.y + 0.014, v.z)
      const foot = m.update(t, dt, speed, speaking || talking === role ? 'talk' : 'idle')
      if (foot && d < 5 && house.perception(eyes(v), eyes(p)).sound === 'clear')
        streetSound('step', 0.58, Math.tanh((v.x - p.x) * 0.25), { x: v.x, z: v.z, speed })
    }
    light(g.period !== 0, t)
  }
  function sees(m, p, range) {
    const v = m.root.position,
      dx = p.x - v.x,
      dz = p.z - v.z,
      d = hypot(dx, dz)
    if (d > range || abs(p.y - v.y) > 1.5) return false
    const a = m.root.rotation.y
    return (d < 0.85 || dx * sin(a) + dz * cos(a) > 0.28 * d) && house.perception(eyes(v), eyes(p)).sight
  }
  function free(x, z, r) {
    for (const m of Object.values(cast)) {
      if (
        m.absent ||
        m.role === 'watch' ||
        m.role === 'chamberer' ||
        (!windsor && m.role === 'keeper' && abs(m.root.position.x - m.at[0]) > 0.02)
      )
        continue
      const v = m.root.position
      if (abs(house.level - v.y) < 1.65 && (hypot(x - v.x, z - v.z) < r + 0.19 || reserved(m, x, z, r))) return false
    }
    return true
  }
  return { cast, free, sees, update, all: [...Object.values(cast), nightPorter] }
}
