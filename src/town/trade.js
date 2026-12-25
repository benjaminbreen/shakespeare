import * as T from 'three'
import { wares } from './wares.js'
import { hold, support } from '../play/propModels.js'

const { sin, cos, PI, abs, max, min, exp, floor } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
const v = (...xyz) => new T.Vector3(...xyz)
const vertical = v(0, 1, 0)
const palm = new T.Quaternion(), tilt = new T.Quaternion(), direction = new T.Euler()
const pad = v(), target = v()
function grasp(limb, contact, lift, yaw, roll, mix = 1, frame = null) {
  if (mix <= 0.0001) return
  palm.setFromEuler(direction.set(-lift, yaw, 0, 'YXZ'))
  if (roll) palm.multiply(tilt.setFromAxisAngle(vertical, roll))
  if (frame) palm.premultiply(frame)
  hold(limb, contact, mix, palm, pad.set(-0.019 * limb.d, -0.074, 0.006))
}

function voice(beat, sings) {
  if (sings) return 0.53 + 0.47 * sin(beat * 1.91)
  return smooth(sin(beat * 2.03 + 0.19), -0.74, 0.37)
}

function faceCue(job, slot, sings) {
  const pace = 1 + 0.13 * sin(slot * 3.9)
  const glance = slot * 2.7
  return (t, action, phase = t) => {
    const beat = t * pace + glance
    const syllable = 0.23 + 0.73 * abs(sin(beat * 12) * cos(beat * 5.8))
    const eye = 0.17 * sin(t * 1.67 + glance)
    const animated = 0.49 + 0.51 * cos(beat * 5)
    switch (action) {
      case 'call': {
        const breath = voice(beat, sings)
        return {
          jaw: sings ? (0.61 + syllable * 0.59) * (0.52 + breath * 0.48) : syllable * breath,
          smile: sings ? 0.35 : 0.47,
          brow: 0.21 + 0.63 * animated + 0.82 * breath,
          gaze: 0.45 * sin(t * 2 + glance),
          emotion: 'warm',
        }
      }
      case 'laugh':
        return {
          jaw: 0.54 + 0.41 * cos(beat * 13),
          smile: 1.45,
          brow: 0.32,
          blink: 0.63 * animated,
          emotion: 'warm',
        }
      case 'talk':
        return {
          jaw: syllable * 0.79,
          brow: 0.42 + 0.4 * sin(beat * 1.1),
          smile: 0.34 * cos(glance) + 0.33,
          gaze: eye,
        }
      case 'startle':
        return { jaw: 0.73, brow: 1.96, blink: 1 - smooth(phase, 0.03, 0.14), smile: -0.52, gaze: eye }
      case 'point':
        return { jaw: syllable * 0.54, brow: 1, smile: 0.12, gaze: 0.37 }
      case 'scold':
        return { jaw: syllable, smile: -0.87, brow: -0.8 - animated, emotion: 'wary', gaze: eye }
      case 'listen':
        return { smile: 0.11, brow: 1.21 * animated, gaze: eye }
      case 'bow':
        return { blink: 0.87 * animated, smile: 0.59, emotion: 'warm' }
      case 'work':
        return { brow: -0.57, gaze: 0.31 * sin(beat * 2.91), smile: 0.02 }
      default:
        return { smile: job === 'porter' ? -0.18 : 0.07, gaze: eye + 0.37 * sin(t * 0.69 + glance) }
    }
  }
}

// Shake out a bolt, inspect the cap of a cup or tip the contents of a
// basket into view. Positions here are relative to the doublet. A hand
// holding the stock follows it through an interruption or change of gait.
// `job` picks the goods and the work (see wares.js). `style` may ask for
// a singer's voice (`sings`) or herbs in an apple basket (`herbs`).
export function business(actor, job = 'local', slot = actor.profile.slot, style = {}) {
  const { spine, head, hips, profile, limbs, height } = actor
  const cargo = wares(actor, job, slot, style)
  const sings = job === 'ballad' || !!style.sings
  const vessel = job === 'goldsmith' || job === 'apothecary'
  const single = job === 'carrier' || vessel || job === 'ballad'
  const fruit = job === 'apple' || job === 'bread'
  const sweep = job === 'sweep'
  const drag = job === 'porter'
  const delivery = drag || job === 'carrier'
  const reach = max(profile.weight * 0.035 + profile.waist * 0.025, 0)
  const pace = 1 + 0.13 * sin(slot * 3.9)
  const hand = cos(slot * 2.7) < 0 ? -1 : 1
  const cue = {},
    intent = {}
  let loaded = !!cargo,
    grip = loaded ? 1 : 0,
    started = false,
    handing = 1,
    lastSpeed, lastHeading, surge = 0, lag = 0,
    bowPhase = 0,
    alarmPhase = 0
  // `sudden`: the goods have been knocked out of their hands (drops.js).
  function setLoaded(value, sudden = false) {
    if (!cargo || (started && !!value === loaded && !sudden)) return
    loaded = !!value
    if (started && delivery && !sudden) handing = 0
    else {
      cargo.visible = loaded
      grip = loaded ? 1 : 0
      handing = 1
    }
    started = true
  }
  function pose(t, dt, speed = 0, action = 'idle', phase = t, weight = 1, side = hand, feet) {
    const age = t * pace + slot * 2.7
    const still = 1 - smooth(speed, 0.12, 1.48)
    const w = clamp(weight)
    // Two stages ease the arms in and out without delaying an actual bump.
    const to = 1 - exp(-max(0.001, dt) * 11.3)
    cue[action] ??= 0
    intent[action] ??= 0
    for (const key in cue) {
      intent[key] += ((key === action ? 1 : 0) - intent[key]) * to
      cue[key] += (intent[key] - cue[key]) * to
    }
    const amt = (name) => w * (cue[name] || 0)
    const work = amt('work') * still,
      chant = amt('call'),
      call = chant * voice(age, sings)
    const talk = amt('talk'),
      listen = amt('listen'),
      point = amt('point')
    const scold = amt('scold'),
      startle = amt('startle'),
      laugh = amt('laugh'),
      bow = amt('bow')
    const beat = sin(age * 5.68),
      sway = sin(t * pace * 2.75 + slot),
      flutter = cos(age * 13.2)
    const offer = 0.5 + 0.5 * sin(age * 3.87 - 0.75)
    const sweepArc = sin(age * 3.9)
    const hit = 1 - w
    bowPhase = action === 'bow' ? phase : bowPhase + dt
    alarmPhase = action === 'startle' ? phase : alarmPhase + dt
    const stoop = 0.5 - 0.5 * cos(min(bowPhase * 4.3, PI * 2))
    const nod = sin(age * 6.35)
    // Talking, one hand is raised for a word, held a moment and let down, and
    // both are quiet before the next: a gesture every five seconds or so. When
    // the words are written the hands follow them instead (players.js).
    const spoke = floor(age / 4.9), into = age - 4.9 * spoke, chance = abs(sin(spoke * 12.99 + slot * 7.23) * 43758.5) % 1
    const raised = chance < 0.2 ? 0 : smooth(into, 0.25, 1.15) * (1 - smooth(into, 2.1, 3.4))
    const tell = actor.scripted ? 0 : talk * raised
    // Somebody listening nods twice now and then.
    const agrees = smooth(sin(age * 0.83 + slot), 0.86, 0.97) * nod
    const emphasis = scold * (0.914 + 0.086 * beat)
    const alarm = startle * (0.707 + 0.293 * exp(-alarmPhase * 1.87))
    const sign = side < 0 ? -1 : 1
    const air = loaded && single ? hand : sign
    // Someone at work with nothing in hand (a seller minding a stall, a
    // woman at a door) wipes her hands on her apron for a spell, then
    // stands with them folded before her and looks about. Held out in
    // front, as for goods, the empty hands worked at the air.
    const empty = !cargo || (!loaded && grip < 0.001)
    // Mostly the same hand. One with goods in the other has only the one.
    const teller = empty && chance > 0.8 ? -air : air
    const spell = smooth(sin(age * 0.47 + 1.7 * slot), 0.15, 0.7)
    const rub = spell * sin(age * 7.6)
    // Move the parcel out to the recipient before opening the hands.
    // An actor returning to view already has the goods for that stop.
    if (handing < 1) {
      handing = min(1, handing + dt / (drag ? 0.79 : 0.61))
      cargo.visible = (handing >= 0.5) === loaded
      grip = loaded ? smooth(handing, 0, 0.49) : 1 - smooth(handing, 0.51, 1)
    } else grip += ((loaded ? 1 : 0) - grip) * to
    const pass = handing < 1 ? sin(PI * handing) ** 2 : 0

    spine.rotation.x +=
      work * (sweep ? 0.22 - 0.076 * sweepArc : empty ? 0.02 + 0.045 * spell : 0.084 + offer * 0.103) +
      0.17 * emphasis -
      0.136 * alarm +
      0.081 * listen +
      0.08 * laugh * (1 + beat) +
      bow * (0.18 + 0.39 * stoop) -
      0.076 * call +
      0.02 * tell +
      0.218 * pass - (drag ? 0.057 * w * grip : 0)
    spine.rotation.y +=
      work * (sweep ? 0.31 * sweepArc : empty ? 0.05 * sway : 0.147 * sway) +
      air * (0.05 * tell - 0.159 * point + 0.15 * listen + 0.122 * alarm) +
      (loaded && single ? 0.078 * hand * w : 0)
    spine.rotation.z +=
      -0.064 * work * sway +
      0.054 * air * emphasis +
      0.057 * air * listen +
      0.069 * laugh * beat -
      0.058 * air * alarm -
      0.049 * call * sway +
      (sings ? 0.047 * chant * sin(age * 3.8) : 0)
    head.rotation.x +=
      work * (sweep ? 0.204 : empty ? 0.03 + 0.2 * spell : 0.248) +
      0.06 * listen * agrees +
      0.061 * emphasis -
      0.156 * alarm -
      0.108 * call +
      0.035 * tell +
      bow * 0.161 * stoop +
      laugh * (-0.232 + 0.088 * flutter) -
      0.077 * point - 0.115 * pass
    if (sings)
      head.rotation.x +=
        chant * (job === 'ballad' ? 0.28 * (1 - voice(age, true)) : -0.09 + 0.05 * sin(age * 3.81))
    head.rotation.y +=
      0.21 * call * sway +
      0.238 * point * air +
      0.106 * listen * air -
      0.081 * work * sway +
      (empty ? 0.36 * work * (1 - spell) * sin(age * 0.83 + slot) : 0) +
      (0.091 + 0.043 * sin(t * 1.9)) * sin(t * 0.81 + slot) * still * amt('idle')
    head.rotation.z +=
      0.124 * listen * air + 0.083 * laugh * beat - 0.086 * air * emphasis - 0.035 * bow * air

    // A free hand can cup the mouth, call someone over or turn a palm out
    // in protest. Leave the other arm available to support a load.
    function gesture(l) {
      const { d } = l
      if (actor.holds?.[d]) return
      const strong = d === air
      const h = strong ? 1 : 0.47
      const pose = (mix, x, y, z, lift, yaw = 0, roll = 0) =>
        grasp(l, target.set(x * d, y, z), lift, yaw * d, roll * d, mix)
      if (empty)
        pose(
          work,
          0.05 + 0.012 * rub,
          0.055 + 0.03 * spell + (strong ? 0.03 : -0.03) * rub,
          0.2 + reach + (strong ? 0.036 : 0.012),
          1.46,
          -0.91,
          0.42,
        )
      else
        pose(
          work,
          0.17 + 0.17 * sway,
          0.135 + 0.116 * offer,
          0.411 + 0.081 * (strong ? offer : 1 - offer),
          1.09,
          -0.22,
          -1.12,
        )
      pose(
        d === teller ? tell : 0,
        0.236,
        0.21 + 0.06 * raised,
        0.35 + 0.02 * raised,
        1.72,
        0.152,
        0.7 + 0.35 * raised,
      )
      pose(
        point,
        strong ? 0.377 : 0.1,
        strong ? 0.486 : 0.26,
        strong ? 0.548 : 0.251,
        strong ? 1.59 : 1.46,
        0.245,
        -1.185,
      )
      pose(
        emphasis,
        0.246 + 0.062 * h * nod,
        0.318 + h * (0.185 + 0.075 * beat),
        0.339 + 0.119 * h,
        2.49,
        -0.13,
        -0.43,
      )
      pose(
        listen * (strong ? 0.7 : 0.91),
        strong ? 0.282 : 0.117,
        strong ? 0.045 : 0.147,
        strong ? 0.094 : 0.236,
        strong ? 0.324 : 1.463,
        -0.91,
        0.42,
      )
      pose(laugh, strong ? 0.092 : 0.26, strong ? 0.207 : 0.121, strong ? 0.242 : 0.178, 1.89, -1.08, 0.52)
      pose(
        bow,
        strong ? 0.036 : 0.317,
        strong ? 0.367 : -0.011,
        strong ? 0.224 : 0.117,
        strong ? 2.033 : 0.892,
        strong ? -1.16 : 0.36,
        strong ? -0.56 : 0.923,
      )
      pose(alarm, 0.389 + 0.057 * h, 0.363 + 0.115 * h, 0.392, 2.41, 0.48, -0.91)
      if (sings && chant > 0.001) {
        // The ballad singer marks the beat with his free hand. The second
        // voice answers, moving from hand on heart to an open invitation.
        const beatHand = 0.5 + 0.5 * sin(age * 3.82)
        if (strong)
          pose(
            chant,
            0.195 + 0.205 * beatHand,
            0.297 + 0.208 * call,
            0.313 + 0.097 * beatHand,
            1.31 + 0.67 * beatHand,
            0.46 * beatHand,
            0.926,
          )
        else pose(chant, 0.068, 0.295 + 0.032 * sway, 0.226, 1.95, -1.183, -0.59)
      } else if (strong) {
        const p = v(d * 0.099, -0.073, 0.126)
          .applyQuaternion(head.quaternion)
          .add(head.position)
        grasp(l, p, 2.68, -d * 0.192, 0.164 * d, call)
      } else pose(call, 0.424, 0.238 + 0.036 * beat, 0.314, 1.36, 0.45, 1.25)
    }

    if (job === 'books') return
    if (!cargo || (!loaded && grip < 0.001)) {
      lastHeading = lastSpeed = undefined
      surge = lag = 0
      for (const l of limbs) gesture(l)
      return
    }
    const at = (x, y, z) =>
      target.set(x, y, z).multiplyScalar(cargo.scale.x).applyQuaternion(cargo.quaternion).add(cargo.position)
    const handle = (l, x, y, z, lift, yaw = 0, roll = 0, mix = grip) => {
      if (mix <= 0.0001) return
      grasp(l, at(x, y, z), lift, yaw * l.d, roll * l.d, mix, cargo.quaternion)
      const curl = sweep ? 1.01 : vessel ? 0.79 : 0.49
      l.grasp?.(0.18 + mix * (curl - 0.18), 0.3 * (1 - mix), job === 'ballad' ? mix : 0)
    }

    if (sweep) {
      // Convert the foot of the broom from paving level into chest space.
      // Its bristles stay in contact through a sweep, then rise for travel.
      const torso = tilt.copy(hips.quaternion).multiply(spine.quaternion)
      const raised = (1 - work) * 0.135 + hit * 0.17 + 0.035 * abs(sweepArc) * work
      const x = hand * (0.228 - work * (0.303 - 0.339 * sweepArc))
      const base = v(x, raised, 0.48 + work * (0.205 + 0.068 * cos(age * 3.9)) + reach)
      const pivot = v(0.156 * hand, 0.307, 0.281 + reach)
        .applyQuaternion(torso)
        .add(hips.position)
      const span = min(1.36 / height, pivot.distanceTo(base))
      const inv = torso.invert()
      cargo.position.copy(base).sub(hips.position).applyQuaternion(inv)
      cargo.quaternion.setFromUnitVectors(vertical, pivot.sub(base).normalize()).premultiply(inv)
      for (const l of limbs) {
        if (l.d === hand) {
          handle(l, 0, span * height, 0, 1.52, -0.58)
        } else {
          gesture(l)
          handle(
            l,
            0,
            (span - 0.238) * height,
            0,
            1.32,
            -0.864,
            0,
            grip * clamp(1 - call - point - scold - tell - startle),
          )
        }
      }
      return
    }
    // A loaded walker keeps the cargo level with both forearms. It
    // lags a turn and comes slightly forward when the walker stops.
    const stride = feet?.phase ?? 0
    const walk = (feet?.energy ?? 0) * grip * (1 - hit)
    const heel = walk * cos(2 * stride - (drag ? 1.19 : 0.88))
    const swayStep = walk * sin(stride - 0.68)
    const heading = actor.root.rotation.y
    const turn = heading - (lastHeading ?? heading)
    const decay = exp(-(drag ? 7.1 : 10.2) * dt)
    lag = clamp(lag * decay + Math.atan2(sin(turn), cos(turn)), -0.52, 0.52)
    surge = clamp(surge * decay + (lastSpeed ?? speed) - speed, -1.4, 1.4)
    lastSpeed = speed
    lastHeading = heading
    const upright = -(vessel ? 0.91 : 0.71) * spine.rotation.x
    const roll = -0.69 * (spine.rotation.z + hips.rotation.z) + 0.026 * swayStep + 0.044 * lag
    const yaw = -0.46 * (spine.rotation.y + hips.rotation.y) - 0.24 * lag
    const advance = 0.028 * surge + 0.009 * heel
    const float = 0.014 * heel - 0.054 * pass
    head.rotation.x += 0.038 * surge + 0.013 * heel
    if (single) {
      const sheet = job === 'ballad',
        cup = vessel
      const x = -hand * (sheet ? 0.186 : 0.199)
      const z = (sheet ? 0.357 : 0.341) + reach + 0.104 * offer * work + 0.032 * call - 0.049 * hit
      const y =
        (sheet ? 0.321 : cup ? 0.224 : 0.182) +
        0.109 * work * offer +
        0.078 * call +
        0.061 * hit +
        0.018 * sway
      cargo.position.set(x - 0.021 * swayStep, y + float, z + advance + 0.132 * pass)
      cargo.rotation.set(
        upright + (sheet ? -0.29 + 0.272 * call : 0.021 * beat),
        hand * (0.19 + 0.29 * sway * work) + yaw,
        0.038 * hand * beat - 0.096 * hand * hit + roll,
      )
      for (const l of limbs) {
        const d = l.d
        if (d === hand) {
          gesture(l)
          if (sheet) handle(l, d * 0.146, -0.039, 0, 1.99, -0.26, 0, grip * clamp(work + chant - call))
          if (cup) handle(l, d * 0.015, 0.174, 0.006, 1.34, -0.882, -0.91, work * grip * (0.5 + 0.5 * offer))
        } else if (sheet) handle(l, d * 0.145, -0.048, 0, 1.922, -0.18, 0.097)
        else if (cup) handle(l, d * 0.013, 0.044, 0, 1.69, -0.214)
        else support(l, cargo, 0, -0.067, -0.002, 0.21, grip)
      }
      return
    }
    const show = work * offer + 0.62 * call + 0.25 * tell
    const lift = drag ? 0.084 * show + 0.066 * hit : 0.121 * show + 0.091 * hit
    cargo.position.set(
      0.023 * sway - 0.019 * air * show - 0.018 * swayStep,
      (drag ? 0.269 : 0.212) + lift + 0.013 * sway + float,
      (drag || fruit ? 0.342 : 0.292) + reach + 0.071 * show - 0.041 * hit + advance + 0.086 * pass,
    )
    cargo.rotation.set(
      upright + 0.089 * show + 0.102 * hit,
      0.112 * sway * show + yaw,
      0.027 * beat + 0.091 * hit * air + roll,
    )
    const free = clamp(call + point + tell + scold + bow + startle + laugh) * (!drag ? 1 : 0)
    cargo.position.x -= air * 0.069 * free
    for (const l of limbs) {
      const d = l.d
      const release = d === air ? free : 0
      if (release) gesture(l)
      const mix = (1 - release) * grip
      // Move the remaining hand under the centre before letting go with
      // the other. Keep the fingers clear of the cloth hanging in front.
      const shift = d === air ? 0 : smooth(free, 0, 0.72)
      if (fruit) support(l, cargo, d * (0.119 - 0.1 * shift), -0.078, 0, 0.71 + 0.11 * shift, mix)
      else if (drag) support(l, cargo, d * 0.15, -0.134, -0.009, 0.85, mix)
      else support(l, cargo, d * (0.161 - 0.136 * shift), -0.073, -0.016, 0.92, mix)
    }
  }
  function dispose() {
    if (!cargo) return
    cargo.removeFromParent()
    for (const mesh of cargo.children) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  return { pose, face: faceCue(job, slot, sings), dispose, cargo, setLoaded }
}
