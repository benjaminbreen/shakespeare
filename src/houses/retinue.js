import { Group, Vector3 } from 'three'
import { Frame } from '../places/craft.js'
import { contact } from '../inn.js'
import { streetSound } from '../sound.js'
import { hold } from '../play/propModels.js'
import { courtPerson } from './costumes.js'
import { business, occupation } from './business.js'
import { likenesses } from './likenesses.js'
import { routeAt, roster } from './roll.js'
import { faceVisitor } from '../players/attention.js'
import { eyes } from './staff.js'

const { hypot, abs, sin, cos, min } = Math
const upper = 4.2
// Static portraits in the round. The historical sitters have no rig,
// speech animation, interpolation or update loop.
const stations = {
  presence: [-0.91, upper, -2.44, 2.64],
  closet: [-14.59, upper, 3.05, -1.67],
  window: [-31.88, upper, -4.41, 1.19],
  fire: [-27.32, upper, -1.14, 2.54],
  audience: [-20.98, upper, -2.32, 1.53],
  essex: [-19.12, upper, -2.22, -1.61],
}

function portrait(root, model, key) {
  const queen = key === 'queen'
  const shade = contact(root, queen ? 1.78 : 1.1, queen ? 1.38 : 0.81)
  const name = queen ? 'Elizabeth I' : 'Robert Devereux'
  const trade = queen ? 'Queen of England' : 'Earl of Essex'
  model.name = name
  return {
    root: model,
    name,
    trade,
    kind: key,
    height: 1,
    eye: queen ? 1.54 : 1.65,
    radius: queen ? 0.57 : 0.26,
    shade,
    show(place) {
      model.visible = shade.visible = !!place
      if (!place) return
      model.position.fromArray(place)
      model.rotation.y = place[3]
      shade.position.copy(model.position)
      shade.position.y += 0.014
    },
  }
}

// The service of the table was a sequence. First the linen and salt,
// then dishes which were carried within to the women of the chamber.
function burden(person, linen) {
  const group = new Group()
  person.spine.add(group)
  const b = new Frame(group)
  if (linen) {
    for (let i = 0; i < 3; i++) {
      b.box(0, 0.06 * i, 0, 0.51, 0.058, 0.301, 0xfff4cb, null, 'cloth')
      for (const sign of [-1, 1]) b.box(sign * 0.191, 0.06 * i, 0, 0.015, 0.061, 0.303, 0x40556c)
    }
    b.lathe(
      0.064,
      0.152,
      0,
      [
        [0, 0.061],
        [0.032, 0.058],
        [0.052, 0.043],
        [0.122, 0.087],
        [0.136, 0.089],
      ],
      0xdfb453,
      14,
    )
    b.ball(0.064, 0.29, 0, 0.134, 0.032, 0.128, 0xf6f0d7)
  } else {
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.181],
        [0.016, 0.23],
        [0.048, 0.295],
        [0.062, 0.309],
        [0.069, 0.296],
        [0.025, 0.173],
      ],
      0xe3b862,
      36,
    )
    b.lathe(
      0,
      0.03,
      0,
      [
        [0, 0.22],
        [0.085, 0.196],
        [0.151, 0.119],
        [0.163, 0.059],
        [0.18, 0.049],
      ],
      0xceb578,
      32,
    )
    b.ball(0, 0.225, 0, 0.09, 0.105, 0.09, 0xffc857)
    for (let j = 0; j < 24; j++)
      b.ball(
        0.284 * sin((j * Math.PI) / 12),
        0.064,
        0.284 * cos((j * Math.PI) / 12),
        0.026,
        0.017,
        0.026,
        0xffde89,
      )
  }
  b.complete()
  const target = new Vector3()
  return () => {
    group.position.set(0, 0.15, 0.39)
    group.quaternion.copy(person.spine.getWorldQuaternion(group.quaternion)).invert()
    group.rotateY(person.root.rotation.y)
    for (const l of person.limbs) {
      target.set(l.d * 0.236, -0.022, 0.003)
      hold(l, person.spine.worldToLocal(group.localToWorld(target)), 1)
      l.grasp?.(0.5, 0.1)
    }
  }
}

export function retinue(district, state) {
  const { root, seed, house } = district
  const models = likenesses(root)
  const queen = portrait(root, models.queen, 'queen'),
    essex = portrait(root, models.essex, 'essex')
  const people = [queen, essex]
  const pool = new Map()
  let company = [],
    mark = '',
    player
  function dress(card, service) {
    const { name, trade, role, id } = card
    const dinner = card.post === 'banquet' && ['dinner', 'supper'].includes(service.key) && role === 'guard'
    const cloth = service.key === 'cloth' && card.post === 'banquet'
    const task = occupation(card, service)
    const key = id + '-' + role + '-' + (dinner ? 'dish' : cloth ? 'cloth' : task || '')
    let m = pool.get(key)
    if (!m) {
      const letterPouch = !!task && task !== 'wine'
      m = courtPerson(role, card.seed, { name, job: trade, ...card.details, dinner, letterPouch })
      root.add(m.root)
      m.root.name = name
      m.shade = contact(root, role === 'lady' ? 1.37 : 1.07, 0.82)
      if (dinner || cloth) m.carry = burden(m, cloth)
      else if (task) m.business = business(m, task)
      Object.assign(m, { name, trade })
      pool.set(key, m)
    }
    m.card = card
    m.phase = (card.seed % 149) * 0.33
    const v = routeAt(card.post, state.round, m.phase)
    m.root.position.set(v.x, v.y, v.z)
    m.root.rotation.y = v.face
    return m
  }
  function muster(service) {
    queen.show(stations[service.queen])
    essex.show(service.key === 'essex' ? stations.essex : null)
    const roll = roster(service, seed, state.commission)
    company = roll.map((card) => dress(card, service))
    // Do not accumulate each day's visitors. The shared player materials
    // and contact map belong to the game. Retire only the private meshes.
    const keep = new Set(company)
    for (const [id, m] of pool)
      if (!keep.has(m)) {
        m.root.removeFromParent()
        m.shade.removeFromParent()
        m.shade.geometry.dispose()
        m.shade.material.dispose()
        const old = new Set()
        m.root.traverse((o) => {
          if (o.geometry) old.add(o.geometry)
          if (o.skeleton) old.add(o.skeleton)
        })
        for (const item of old) item.dispose()
        pool.delete(id)
      }
    people.splice(2, people.length - 2, ...company)
  }
  function update(service, t, dt, g) {
    player = g.p
    const stamp = service.n + '-' + service.key + '-' + (state.commission?.end || state.commission?.id || '')
    if (mark !== stamp && (!g.mode || !mark)) {
      mark = stamp
      muster(service)
    }
    // Neither of the two upper rooms is visible from Kitchen Court.
    const upstairs = g.p.y > 1.6 || !!g.composition
    queen.shade.visible = queen.root.visible = upstairs && !!service.queen
    essex.shade.visible = essex.root.visible = upstairs && service.key === 'essex'
    for (const m of company) {
      const { p } = g,
        v = m.root.position
      const dx = p.x - v.x,
        dz = p.z - v.z,
        d = hypot(dx, dz)
      const speaking = g.focus === m || !!m.saying
      const watching = g.focus?.watch === m
      const route = routeAt(m.card.post, state.round, m.phase)
      const near = d < 1.48 && abs(p.y - v.y) < 1.38 && house.perception(eyes(v), eyes(p)).sight
      let speed = 0
      if (!g.mode && !near) {
        const dist = hypot(route.x - v.x, route.z - v.z)
        const u = min(1, (dt * 1.19) / Math.max(0.00001, dist))
        v.x += (route.x - v.x) * u
        v.z += (route.z - v.z) * u
        speed = (dist * u) / Math.max(0.001, dt)
      }
      m.root.visible = m.shade.visible = d < 26 && abs(v.y - p.y) < 3.3
      if (!m.root.visible) continue
      const engaged = (near && !g.writing?.field.sneaking()) || speaking || watching
      faceVisitor(m, m.partner || (engaged ? g.will : null), route.face, dt, speaking)
      if (m.sheltered == null || speed > 0) {
        const room = house.roomAt(v.x, v.z)
        m.sheltered = !!room && !room.outside
      }
      m.shade.position.set(v.x, v.y + 0.015, v.z)
      const { foot, sound } = m.business
        ? m.business.update(t, dt, speed, speaking, watching && g.focus, g.mode && !watching)
        : { foot: m.update(t, dt, speed, speaking ? 'talk' : 'idle') }
      m.carry?.()
      if ((foot || sound) && d < 5 && house.perception(eyes(v), eyes(p)).sound === 'clear') {
        const pan = Math.tanh((dx * cos(g.yaw) + dz * sin(g.yaw)) * -0.3)
        if (foot) streetSound('step', 0.33, pan, { x: v.x, z: v.z, speed })
        if (sound) streetSound(sound, (1 - d / 5) * 0.55, pan)
      }
    }
  }
  // At a change of duty a new occupant can stand where Will is. Let
  // either one step away instead of trapping both until the next watch.
  function free(x, z, r) {
    const blocked = (v, radius) => {
      if (abs(house.level - v.y) >= 1.8) return false
      const d = hypot(x - v.x, z - v.z)
      return d < r + radius && (!player || d < hypot(player.x - v.x, player.z - v.z))
    }
    for (const q of [queen, essex]) {
      const v = q.root.position
      if (q.root.visible && blocked(v, q.radius)) return false
    }
    for (const m of company) {
      const v = m.root.position
      if (blocked(v, 0.16)) return false
    }
    return true
  }
  return {
    people,
    queen,
    essex,
    update,
    free,
    get company() {
      return company
    },
  }
}
