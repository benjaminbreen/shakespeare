// Small actions for the fictional household. Time, hands and objects belong
// to the wearer, whether Will walks past, stops to watch or interrupts.
import { Euler, MathUtils, Quaternion, Vector3 } from 'three'
import { hold } from '../play/propModels.js'
import { cup, packet, pouch } from './tokens.js'

const { sin, PI } = Math
const { smoothstep: ease, lerp } = MathUtils
const pose = (x, y, z = 0) => new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'))
const pulse = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d))

// A covered dish or the table linen takes both hands. Armed men keep
// their grip on the staff. A change of duty can change the object carried.
export function occupation({ id, post, role }, service) {
  const key = service.key
  if (role === 'guard' || role === 'soldier' || (post === 'banquet' && key === 'cloth')) return
  if (id === 'finch') return 'seal'
  if (id === 'kit') return 'signet'
  if (
    (key === 'dinner' && id === 'helen') ||
    (key === 'supper' && id === 'joyce') ||
    (key === 'gallery' && id === 'ruth') ||
    (key === 'music' && id === 'isabel')
  )
    return 'wine'
  if (id === 'george') return key === 'music' ? 'wine' : 'petition'
  if (!id.startsWith('visitor-')) return
  if (['courtier', 'lady'].includes(role) && ['supper', 'dinner', 'music', 'gallery'].includes(key))
    return 'wine'
  if (role === 'courtier' || (role === 'servant' && post === 'gate')) return 'petition'
}

// The pouch and paper share the spine's frame. First the fingers pinch the
// corner. Lift straight clear of the mouth of the purse before turning the
// address towards the reader. The other hand catches the weight at the fold.
function papers(person, kind) {
  const { spine, limbs, profile } = person
  const bag = pouch(),
    paper = packet(kind === 'seal')
  const angle = 0.56
  bag.position.set(0.111 + 0.013 * profile.weight, 0.048, 0.161 + 0.021 * profile.weight)
  bag.rotation.set(0, angle, 0)
  spine.add(bag, paper)
  const right = pose(-1.39, -0.92, -0.08).premultiply(pose(0, 0, -0.132))
  const left = pose(-1.39, 0.92, 0.08).premultiply(pose(0, 0, 0.09))
  const pinch = new Vector3(-0.026, -0.088, 0.023)
  const support = new Vector3(0.026, -0.088, 0.023)
  const point = new Vector3(),
    hand = new Quaternion()
  function touch(limb, x, y, rotation, socket, weight) {
    if (!weight) return
    point.set(x, y, 0).applyQuaternion(paper.quaternion).add(paper.position)
    hand.multiplyQuaternions(paper.quaternion, rotation)
    hold(limb, point, weight, hand, socket)
    limb.grasp(0.67, 0, weight)
  }
  return {
    paper,
    bag,
    pose(t, seconds) {
      const reach = pulse(seconds, 0.04, 0.73, 4, 4.63)
      const lift = pulse(seconds, 0.74, 1.32, 3.53, 4)
      const read = pulse(seconds, 1.1, 1.95, 2.83, 3.65)
      // The suitor keeps one hand free. The messenger checks the seal
      // with both hands and the clerk puts a finger to the fold.
      const other = kind === 'petition' ? 0 : pulse(seconds, 1.15, 1.83, 2.94, 3.46)
      const turn = read * sin(t * 2.36 + profile.slot)
      const height = person.head.position.y - (kind === 'seal' ? 0.272 : 0.211)
      const x = kind === 'signet' ? -0.026 : kind === 'petition' ? 0.083 : 0.038
      paper.position.copy(bag.position)
      paper.position.y += -0.031 + 0.139 * lift
      paper.position.x += (x - bag.position.x + 0.014 * turn) * read
      paper.position.y += (height - bag.position.y - 0.108 + 0.005 * turn) * read
      paper.position.z += (0.372 - bag.position.z + 0.007 * sin(t * 1.9)) * read
      paper.rotation.set(
        read * (0.19 + 0.105 * turn),
        lerp(angle, kind === 'signet' ? 0.12 : -0.12, read) + 0.122 * turn,
        read * ((kind === 'petition' ? 0.14 : -0.071) + 0.052 * turn),
        'YXZ',
      )
      touch(limbs[1], 0.07, 0.024, right, pinch, reach)
      touch(limbs[0], -0.07, -0.023, left, support, other)
      return read
    },
  }
}

// Keep the wine upright even when the wearer leans into a step. During a
// sip rotate about the near lip of the bowl, rather than the centre of the
// stem. The rim follows this particular face as the chin tips back.
function drink(person) {
  const { hips, spine, head, limbs } = person
  const vessel = cup()
  spine.add(vessel)
  const point = new Vector3(),
    rim = new Vector3()
  const frame = new Quaternion(),
    hand = new Quaternion()
  // A short distance from collar to mouth calls for more wrist turn.
  const turn = ease(head.position.y, 0.616, 0.658)
  const upright = pose(-PI / 2, lerp(-1.21, -0.76, turn))
  const socket = new Vector3(-0.032, -0.082, 0)
  return {
    vessel,
    pose(t, seconds) {
      const raise = pulse(seconds, 0.31, 1.64, 2.76, 3.87)
      const tip = pulse(seconds, 1.59, 2.11, 2.39, 2.81)
      head.rotation.x -= 0.172 * tip
      head.rotation.z += 0.043 * raise
      frame.multiplyQuaternions(hips.quaternion, spine.quaternion).invert()
      vessel.quaternion.copy(frame)
      // Start the tilt before the rim reaches the mouth so the fingers
      // clear the standing ruff even on a shallow profile.
      vessel.rotateX(-0.317 * raise - 0.17 * tip)
      rim.set(0, 0.131, -0.048).applyQuaternion(vessel.quaternion)
      point.copy(person.lip).applyQuaternion(head.quaternion).add(head.position).sub(rim)
      const out = 4 * raise * (1 - raise)
      vessel.position.set(0.168, 0.181 + 0.009 * sin(t * 2.67), 0.34).lerp(point, raise)
      // Clear the pleats at the front of the collar on the way up.
      vessel.position.z += (0.066 + 0.067 * raise) * out
      vessel.position.y += 0.033 * out
      hand.multiplyQuaternions(vessel.quaternion, upright)
      hold(limbs[1], point.copy(vessel.position), 1, hand, socket)
      limbs[1].grasp(1.08, 0)
      vessel.level()
      return raise
    },
  }
}

export function business(person, kind) {
  const drinking = kind === 'wine'
  const prop = drinking ? drink(person) : papers(person, kind)
  const seed = person.profile.slot
  let time = 0,
    delay = 0.26 + (seed % 16) * 0.21,
    count = 0
  return {
    ...prop,
    kind,
    raised: 0,
    update(t, dt, speed, speaking, watching, paused = false) {
      // Start at a halt. Finish the movement if someone walks up to speak.
      // A moving bearer can always lower a cup or put the paper away.
      let sound
      if (time === 0 && !paused) {
        if (speed < 0.09 && !speaking) delay -= dt
        if (watching ? !watching.seen : delay <= 0 && !speaking && speed < 0.09) time = dt
      } else if (time) {
        const previous = time
        // Let the onlooker read the seal before the bearer puts it away.
        const pause = watching && !drinking && this.raised > 0.99
        time += dt * (speaking ? 1.6 : pause ? 0.25 : 1)
        if (time >= 4.68) {
          time = 0
          delay = 6.4 + (drinking ? 4 : 0) + ((seed + 3 * ++count) % 7)
        }
        if (!drinking && previous < 0.92 && time >= 0.92) sound = 'paper'
        if (drinking && previous < 1.26 && time >= 1.26) sound = 'cup'
      }
      const look = drinking
        ? pulse(time, 0.03, 0.54, 0.91, 1.54) + pulse(time, 2.78, 3.18, 3.35, 3.91)
        : pulse(time, 0, 0.43, 3.9, 4.52)
      const downward = drinking ? -0.32 : -0.58
      const attention =
        time && !speaking
          ? {
              look: { yaw: look * (drinking ? 0.27 : 0.19 - 0.16 * this.raised), pitch: look * downward },
              jaw: drinking ? 0.18 * pulse(time, 1.26, 1.56, 2.37, 2.78) : 0,
              smile: drinking ? 0.025 : 0.075,
            }
          : undefined
      const foot = person.update(t, dt, speed, speaking ? 'talk' : 'idle', undefined, attention)
      if (!drinking) person.head.rotation.x += (0.21 - 0.12 * this.raised) * look
      this.raised = prop.pose(t, time)
      return { foot, sound }
    },
  }
}
